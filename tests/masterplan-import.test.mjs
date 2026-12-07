// node --test tests/masterplan-import.test.mjs
// "Lấy từ Masterplan": matching, merging and safety rules, with fake rows and people only.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.window = {};
(0, eval)(readFileSync(new URL("../public/js/sheets/masterplan-import.js", import.meta.url), "utf8"));
const M = window.GDG_MASTERPLAN_IMPORT;

const cell = (c) => (c && typeof c === "object" ? c : { value: c ?? "", url: "" });
const sheet = (title, ...rows) => ({ title, rows: rows.map((r) => r.map(cell)) });
const ev = { id: "e1", date: "2026-12-10" };
const people = ["Nguyễn Văn Đạt", "Trần Thị Thùy Dương", "Lê Ánh Dương"].map((name, i) => ({ id: "T" + i, name, active: true }));
const plan = (sheets, workbook = {}, partners = []) => M.buildPlan(sheets, { ev, workbook, partners, people });
const HEAD = ["Giai đoạn", "Hoàn tất", "Đầu việc", "Ban", "Phụ trách", "Quản lí", "Hạn", "Deliverable", "Trạng thái", "Ghi chú", "__GDG_ROW_ID"];

test("updates by row id, adds rows without id, keeps unmatched web rows unless asked", () => {
  const workbook = { checklist: [{ id: "a", title: "Tên cũ", done: false, taskStatus: "Chưa bắt đầu", owner: "" }, { id: "b", title: "Chỉ có trên web" }] };
  const p = plan([sheet("Checklist", HEAD,
    ["Trước sự kiện", false, "Tên mới", "Inno", "Đạt", "Thùy Dương", 46362, { value: "Báo cáo", url: "https://x.test/a" }, "Hoàn tất", "", "a"],
    ["Trước sự kiện", "", "Việc thêm", "PR", "Dương + Đạt", "", "04/12-08/12", "", "Đang làm", "", ""])], workbook);
  const s = p.sections[0];
  assert.deepEqual([s.added.length, s.updated.length, s.missing.length], [1, 1, 1]);
  const [a, n] = s.rows;
  assert.equal(a.title, "Tên mới");
  assert.equal(a.owner, "Nguyễn Văn Đạt");
  assert.equal(a.done, true);
  assert.equal(a.taskStatus, "Hoàn thành");
  assert.equal(a.due, "2026-12-06");
  assert.equal(a.outputUrl, "https://x.test/a");
  assert.equal(n.owner, "Dương, Nguyễn Văn Đạt"); // two people called Dương: left as typed
  assert.equal(n.due, "2026-12-08");
  assert.equal(p.names.get("Dương"), null);
  M.applyPlan(p, { ev, workbook, state: {}, removeMissing: false });
  assert.deepEqual(workbook.checklist.map((r) => r.title), ["Tên mới", "Việc thêm", "Chỉ có trên web"]);
  assert.equal(workbook.customCols.checklist[0].label, "Quản lí");
});

test("a second import changes nothing", () => {
  const sheets = [sheet("Checklist", HEAD, ["Trước sự kiện", false, "Việc", "PR", "Đạt", "Ai đó", "04/12-08/12", "", "Đang làm", { value: "Slide", url: "https://x.test/s" }, ""])];
  const workbook = {};
  M.applyPlan(plan(sheets), { ev, workbook, state: {} });
  const again = plan(sheets, workbook).sections[0];
  assert.deepEqual([again.added.length, again.updated.length, again.missing.length, again.newColumns.length], [0, 0, 0, 0]);
});

test("empty cells and starting statuses never undo work done on the web", () => {
  const old = { id: "a", title: "Việc", done: true, taskStatus: "Hoàn thành", owner: "Lê Ánh Dương", due: "2026-12-01", note: "giữ" };
  const s = plan([sheet("Checklist", HEAD, ["", false, "Việc", "", "Dương", "", "", "", "Chưa bắt đầu", "", "a"])], { checklist: [old] }).sections[0];
  assert.deepEqual(s.rows[0], old);
});

test("\"Anh …\" is not assigned to a member by given name; an empty phase follows the row above", () => {
  const s = plan([sheet("Checklist", HEAD, ["Sau sự kiện", "", "Một", "", "Anh Đạt"], ["", "", "Hai", "", "Đạt"])]).sections[0];
  assert.deepEqual(s.rows.map((r) => [r.owner, r.phase]), [["Anh Đạt", "Sau sự kiện"], ["Nguyễn Văn Đạt", "Sau sự kiện"]]);
});

test("guest list: names, units and ticks become web guests", () => {
  const p = plan([sheet("Danh sách khách mời",
    ["STT", "Nhóm đơn vị", "Đơn vị", "Cá nhân", "Chức vụ", "Email", "Đã gửi email", "Đã inbox", "Cf tham gia", "Người gửi", "Note"],
    [1, "", "Đoàn", "TS. Thử", "Bí thư", "thu@example.com", true, false, false, "Đạt", ""],
    [2, "CLB", "CLB Mẫu", "Không mời đích danh cá nhân", "", "", true, false, true, "", ""],
    [3, "", "Alumni", "Người Giả", "", "", "", true, "ko di dc", "", ""],
    [4, "", "", "", "", "", "", "", "", "", ""])], {}, [{ id: "g", eventId: "e1", name: "Tên khác", contact: "THU@example.com" }, { id: "z", eventId: "e2", name: "Event khác" }]);
  const s = p.sections[0];
  assert.deepEqual(s.rows.map((r) => [r.name, r.status]), [["TS. Thử", "Đã gửi thư mời"], ["CLB Mẫu", "Đã xác nhận"], ["Người Giả", "Từ chối"]]);
  assert.equal(s.rows[0].id, "g");
  const state = { prPartners: [{ id: "z", eventId: "e2", name: "Event khác" }] };
  M.applyPlan(p, { ev, workbook: {}, state });
  assert.equal(state.prPartners.length, 4);
});

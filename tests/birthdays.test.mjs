// node --test tests/birthdays.test.mjs
// Birthday KeepTrack: date parsing, next-birthday maths and sheet import, with fake members only.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../public/js/people/birthdays.js", import.meta.url), "utf8");
const sandbox = { window: {}, Intl, Date, localStorage: undefined, console };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const B = sandbox.window.GDG_BIRTHDAYS;

test("parses the two formats used in the member sheet", () => {
  assert.deepEqual({ ...B.parseDob("26/06/2006") }, { day: 26, month: 6 });
  assert.deepEqual({ ...B.parseDob("2008-12-19") }, { day: 19, month: 12 });
  assert.deepEqual({ ...B.parseDob("6/7/2006") }, { day: 6, month: 7 });
  assert.deepEqual({ ...B.parseDob("29/02/2008") }, { day: 29, month: 2 });
  assert.equal(B.parseDob(""), null);
  assert.equal(B.parseDob("31/02/2006"), null);
  assert.equal(B.parseDob("chưa rõ"), null);
});

test("counts days to the next birthday, wrapping the year and handling 29/02", () => {
  const today = { y: 2026, m: 12, d: 5 };
  assert.equal(B.daysUntil({ day: 5, month: 12 }, today), 0);
  assert.equal(B.daysUntil({ day: 6, month: 12 }, today), 1);
  assert.equal(B.daysUntil({ day: 4, month: 12 }, today), 364);
  assert.equal(B.daysUntil({ day: 1, month: 1 }, today), 27);
  assert.equal(B.daysUntil({ day: 29, month: 2 }, { y: 2027, m: 2, d: 27 }), 1); // 2027: celebrated on 28/02
  assert.equal(B.daysUntil({ day: 29, month: 2 }, { y: 2028, m: 2, d: 27 }), 2); // 2028 is a leap year
});

test("imports names and day/month from sheet rows, never the year", () => {
  const rows = [
    ["STT", "Ban", "Mảng", "Họ và tên", "Gen", "Giới tính", "Khóa", "SĐT", "MSSV", "Ngành", "Trường", "Ngày sinh", "Email"],
    ["1", "Inno", "", "Nguyễn Văn Thử", "5", "Nam", "K70", "", "111", "", "", "", ""],
    ["2", "", "", "Trần Thị Mẫu", "4", "Nữ", "K69", "", "222", "", "", "26/06/2006", "Mau@Example.com"],
    ["3", "", "", "Lê Văn Giả", "6", "Nam", "K71", "", "333", "", "", "2008-12-19", ""],
    ["", "", "", "", "", "", "", "", "", "", "", "", ""],
  ];
  const roster = [{ mssv: "222", ban: "Operation", mang: "Event", gen: "4" }];
  const { list, total, missing } = B.buildList(rows, roster);
  assert.equal(total, 3);
  assert.equal(missing, 1);
  assert.equal(list.length, 2);
  const mau = list.find((e) => e.name === "Trần Thị Mẫu");
  assert.equal(mau.day, 26);
  assert.equal(mau.month, 6);
  assert.equal(mau.ban, "Operation"); // from the web roster: the sheet's Ban cell is empty
  assert.equal(mau.email, "mau@example.com");
  assert.ok(!JSON.stringify(list).includes("2006") && !JSON.stringify(list).includes("2008"), "birth year must not be stored");
});

test("refuses a sheet without the name or birthday columns", () => {
  assert.throws(() => B.buildList([["STT", "Họ và tên"], ["1", "A"]], []), /Ngày sinh/);
});

test("reads the sheet's CSV export, including quoted cells with commas and newlines", () => {
  const rows = B.parseCsv('STT,Họ và tên,Ngày sinh\r\n1,"Nguyễn, Văn ""Thử""",26/06/2006\n2,"Dòng\nhai",\n');
  assert.equal(rows.length, 3);
  assert.deepEqual([...rows[1]], ["1", 'Nguyễn, Văn "Thử"', "26/06/2006"]);
  assert.deepEqual([...rows[2]], ["2", "Dòng\nhai", ""]);
});

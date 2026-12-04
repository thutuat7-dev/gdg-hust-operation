import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SCHEMA_SQL = fs.readFileSync(path.join(ROOT, "db/schema.sql"), "utf8");
const ANALYTICS_SQL = fs.readFileSync(path.join(ROOT, "db/analytics.sql"), "utf8");

function parseQueries(sqlText) {
  const blocks = sqlText.split(/\n(?=--\s*Q\d+:)/);
  const out = {};
  for (const b of blocks) {
    const m = b.match(/^--\s*(Q\d+):/m);
    if (!m) continue;
    const sql = b
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n")
      .trim();
    if (sql) out[m[1]] = sql;
  }
  return out;
}

function createSeededDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA_SQL);

  // Departments
  const insDept = db.prepare("INSERT INTO departments (dept_code, dept_name, color_hex) VALUES (?, ?, ?)");
  for (const row of [
    ["Event", "Ban Sự kiện (Event)", "#4285F4"],
    ["HR", "Ban Nhân sự (HR)", "#34A853"],
    ["PR", "Ban Đối ngoại & PR", "#EA4335"],
    ["Inno", "Ban Đổi mới (Inno)", "#FBBC04"],
    ["Dev", "Ban Developer", "#4285F4"],
    ["Marcom", "Ban Marcom", "#EA4335"],
    ["Operation", "Ban Operation", "#34A853"],
  ]) {
    insDept.run(...row);
  }

  // Members
  const insMem = db.prepare("INSERT INTO members (member_id, full_name, email, dept_code, role, active) VALUES (?, ?, ?, ?, ?, ?)");
  for (const row of [
    ["admin1", "Dương Ninh", "admin@gdghust.dev", "Operation", "admin", 1],
    ["ev1", "Minh Anh", "minhanh@gdghust.dev", "Event", "member", 1],
    ["ev2", "Tuấn Kiệt", "tuankiet@gdghust.dev", "Event", "member", 1],
    ["hr1", "Khánh Linh", "khanhlinh@gdghust.dev", "HR", "member", 1],
    ["pr1", "Quốc Bảo", "quocbao@gdghust.dev", "PR", "member", 1],
    ["pr2", "Gia Hân", "giahan@gdghust.dev", "PR", "member", 1],
    ["tester1", "QA Tester", "qa@gdghust.dev", "Operation", "tester", 1],
  ]) {
    insMem.run(...row);
  }

  // Events
  const insEv = db.prepare("INSERT INTO events (event_id, event_name, start_date, end_date, location, status) VALUES (?, ?, ?, ?, ?, ?)");
  insEv.run("ev_onb", "Onboarding Gen 6.0", "2026-12-01", "2026-12-01", "HUST C2", "Đang chạy");
  insEv.run("ev_hack", "Internal Hackathon 2026", "2026-12-01", "2026-12-15", "HUST B1", "Đang chạy");

  // Tasks (including done with/without output, blocked, overdue, cancelled, multi-assignee)
  const insTask = db.prepare(
    "INSERT INTO tasks (task_id, title, dept_code, event_id, priority, status, audience, due_date, completed_at, doc_url, output_url, source_tab) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  insTask.run("t1", "Chốt hội trường C2", "Event", "ev_onb", "Cao", "Hoàn thành", "person", "2026-11-28", "2026-11-27", "https://docs.google.com/1", "https://drive.google.com/1", "timeline");
  insTask.run("t2", "In backdrop sân khấu", "Event", "ev_hack", "Cao", "Bị chặn", "person", "2020-01-01", null, null, null, "timeline");
  insTask.run("t3", "Chốt danh sách 59 thành viên", "HR", "ev_onb", "Trung bình", "Hoàn thành", "person", "2026-11-30", "2026-11-29", null, "", "keeptrack");
  insTask.run("t4", "Thiết kế slide Onboarding Gen 6.0", "PR", "ev_onb", "Cao", "Đang làm", "person", "2020-01-02", null, null, null, "pr");
  insTask.run("t5", "Mời BGK Demo Day", "PR", "ev_hack", "Trung bình", "Chưa bắt đầu", "person", "2099-12-12", null, null, null, "pr");
  insTask.run("t6", "Việc đã hủy không tính SLA", "Event", "ev_hack", "Thấp", "Hủy", "person", "2020-01-01", null, null, null, null);

  // Task Assignees (M:N: t1 has 2 members, pr2 has 0 tasks for Q10)
  const insAss = db.prepare("INSERT INTO task_assignees (task_id, member_id, member_status) VALUES (?, ?, ?)");
  insAss.run("t1", "ev1", "Hoàn thành");
  insAss.run("t1", "ev2", "Hoàn thành");
  insAss.run("t2", "ev1", "Bị chặn");
  insAss.run("t3", "hr1", "Hoàn thành");
  insAss.run("t4", "pr1", "Đang làm");
  insAss.run("t5", "pr1", "Chưa bắt đầu");
  insAss.run("t5", "ev1", "Chưa bắt đầu");

  // Budget
  const insBg = db.prepare(
    "INSERT INTO event_budget (budget_id, event_id, item_name, category, qty, unit_price, planned_vnd, actual_vnd, payer_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  insBg.run("b1", "ev_onb", "In ấn standee", "In ấn", 2, 150000, 300000, 350000, "ev1", "Đã mua / Chờ hoàn ứng");
  insBg.run("b2", "ev_onb", "Teabreak Gen 6.0", "Ăn uống", 1, 1000000, 1000000, 900000, "hr1", "Đã quyết toán");
  insBg.run("b3", "ev_hack", "Giải thưởng Demo Day", "Giải thưởng", 3, 1000000, 3000000, 0, "admin1", "Chờ duyệt");

  // Risks
  const insRk = db.prepare(
    "INSERT INTO event_risks (risk_id, event_id, area, description, likelihood, impact, owner_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  insRk.run("r1", "ev_hack", "Kỹ thuật", "Mất Wi-Fi hội trường B1", "Trung bình", "Cao", "ev1", "Đang theo dõi");
  insRk.run("r2", "ev_onb", "Hậu cần", "Thiếu micro dự phòng", "Thấp", "Trung bình", "ev2", "Đã kiểm soát");

  // PR Partners
  const insPr = db.prepare(
    "INSERT INTO pr_partners (partner_id, partner_name, organization, role_type, event_id, status) VALUES (?, ?, ?, ?, ?, ?)"
  );
  insPr.run("p1", "Nguyễn Văn A", "Google GDE", "BGK", "ev_hack", "Đã xác nhận");
  insPr.run("p2", "Trần Thị B", "VinUni", "Đối tác", "ev_hack", "Đã gửi mail");
  insPr.run("p3", "Lê Văn C", "TechCorp", "Nhà tài trợ", "ev_hack", "Đã xác nhận");

  // PR Slide Submissions
  const insSub = db.prepare(
    "INSERT INTO pr_slide_submissions (sub_id, title, event_id, author_id, template_id, status, revision_count, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  insSub.run("s1", "Onboarding Gen 6.0 Deck", "ev_onb", "pr1", "gdg-blue", "Đã duyệt", 2, "2026-12-01");
  insSub.run("s2", "Hackathon Kickoff Deck", "ev_hack", "pr1", "gdg-red", "Cần chỉnh sửa", 3, "2026-12-02");

  // Gen 6.0 Recruitment Funnel (387 -> 59)
  const insRec = db.prepare(
    "INSERT INTO recruitment_funnel (cohort_id, generation, dept_code, applications, accepted_members, sub_teams_note) VALUES (?, ?, ?, ?, ?, ?)"
  );
  insRec.run("gen6_dev", "Gen 6.0", "Dev", 292, 36, "Data & AI: 20 · Web: 9 · Mobile: 7");
  insRec.run("gen6_ops", "Gen 6.0", "Operation", 67, 10, "Event: 6 · HR: 2 · PR: 2");
  insRec.run("gen6_mar", "Gen 6.0", "Marcom", 28, 13, "Content: 7 · Photo: 4 · Design: 2");

  return db;
}

test("db/schema.sql creates exactly 11 tables, 6 indexes, and 5 analytical views", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA_SQL);

  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map((r) => r.name);
  const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%' ORDER BY name").all().map((r) => r.name);
  const views = db.prepare("SELECT name FROM sqlite_master WHERE type='view' ORDER BY name").all().map((r) => r.name);

  assert.equal(tables.length, 11);
  assert.equal(indexes.length, 6);
  assert.equal(views.length, 5);
  assert.deepEqual(views, [
    "v_event_budget_variance",
    "v_member_workload",
    "v_pr_review_efficiency",
    "v_recruitment_funnel",
    "v_task_sla_by_dept",
  ]);
  db.close();
});

test("3NF Foreign Keys, ON DELETE CASCADE, and CHECK constraints enforce integrity", () => {
  const db = createSeededDb();

  // FK violation: unknown dept_code
  assert.throws(() => {
    db.prepare("INSERT INTO tasks (task_id, title, dept_code) VALUES ('bad1', 'Invalid dept', 'UNKNOWN')").run();
  }, /FOREIGN KEY/i);

  // CHECK violation: invalid priority
  assert.throws(() => {
    db.prepare("INSERT INTO tasks (task_id, title, dept_code, priority) VALUES ('bad2', 'Bad prio', 'Event', 'Siêu gấp')").run();
  }, /CHECK/i);

  // CHECK violation: invalid role
  assert.throws(() => {
    db.prepare("INSERT INTO members (member_id, full_name, dept_code, role) VALUES ('badm', 'X', 'Event', 'superadmin')").run();
  }, /CHECK/i);

  // CHECK violation: accepted_members > applications
  assert.throws(() => {
    db.prepare("INSERT INTO recruitment_funnel VALUES ('badf', 'Gen 7', 'Dev', 10, 12, '')").run();
  }, /CHECK/i);

  // ON DELETE CASCADE removes child task_assignees rows
  const before = db.prepare("SELECT COUNT(*) AS c FROM task_assignees WHERE task_id = 't1'").get().c;
  assert.equal(before, 2);
  db.prepare("DELETE FROM tasks WHERE task_id = 't1'").run();
  const after = db.prepare("SELECT COUNT(*) AS c FROM task_assignees WHERE task_id = 't1'").get().c;
  assert.equal(after, 0);

  db.close();
});

test("all 15 analytical SQL queries in db/analytics.sql execute and compute exact KPIs", () => {
  const db = createSeededDb();
  const queries = parseQueries(ANALYTICS_SQL);
  assert.equal(Object.keys(queries).length, 15, "Expected Q01..Q15 in db/analytics.sql");

  // Q01: SLA by dept (excludes cancelled task t6)
  const q01 = db.prepare(queries.Q01).all();
  const evSla = q01.find((r) => r.dept_code === "Event");
  assert.equal(evSla.total_tasks, 2);
  assert.equal(evSla.done_tasks, 1);
  assert.equal(evSla.blocked_tasks, 1);
  assert.equal(evSla.completion_rate_pct, 50.0);

  // Q02: Budget variance (ev_onb planned 1.3M vs actual 1.25M => -50K)
  const q02 = db.prepare(queries.Q02).all();
  const onbBg = q02.find((r) => r.event_name === "Onboarding Gen 6.0");
  assert.equal(onbBg.total_planned_vnd, 1300000);
  assert.equal(onbBg.total_actual_vnd, 1250000);
  assert.equal(onbBg.variance_vnd, -50000);

  // Q03: Workload DENSE_RANK (ev1 & pr1 tied at 2 open tasks, ev1 has 3 total_assigned => rank 1, pr1 => rank 2)
  const q03 = db.prepare(queries.Q03).all();
  assert.equal(q03[0].full_name, "Minh Anh");
  assert.equal(q03[0].workload_rank, 1);
  assert.equal(q03[1].full_name, "Quốc Bảo");
  assert.equal(q03[1].workload_rank, 2);
  assert.equal(q03.some((r) => r.full_name === "QA Tester"), false, "Tester excluded from workload view");

  // Q04: Gen 6.0 Recruitment Funnel (387 -> 59)
  const q04 = db.prepare(queries.Q04).all();
  const devFunnel = q04.find((r) => r.dept_name === "Ban Developer");
  const marFunnel = q04.find((r) => r.dept_name === "Ban Marcom");
  assert.equal(devFunnel.acceptance_rate_pct, 12.3);
  assert.equal(devFunnel.app_share_pct, 75.5);
  assert.equal(marFunnel.acceptance_rate_pct, 46.4);

  // Q05: Overdue or blocked tasks (t2 blocked, t4 overdue)
  const q05 = db.prepare(queries.Q05).all();
  assert.deepEqual(q05.map((r) => r.task_id), ["t2", "t4"]);

  // Q06: Deliverable output_url rate (Event 100%, HR 0%)
  const q06 = db.prepare(queries.Q06).all();
  assert.equal(q06.find((r) => r.dept_code === "Event").deliverable_rate_pct, 100.0);
  assert.equal(q06.find((r) => r.dept_code === "HR").deliverable_rate_pct, 0.0);

  // Q07..Q15 smoke + key assertions
  const q07 = db.prepare(queries.Q07).all();
  assert.equal(q07.length, 3);

  const q08 = db.prepare(queries.Q08).all();
  assert.equal(q08.length, 2);

  const q09 = db.prepare(queries.Q09).all();
  assert.equal(q09.length, 2);
  assert.equal(q09.find((r) => r.event_name === "Internal Hackathon 2026").open_risks, 1);

  const q10 = db.prepare(queries.Q10).all();
  assert.deepEqual(q10.map((r) => r.member_id), ["pr2"]);

  const q11 = db.prepare(queries.Q11).all();
  assert.equal(q11[0].priority, "Cao");
  assert.equal(q11[0].total, 3);

  const q12 = db.prepare(queries.Q12).all();
  assert.equal(q12.length, 2);

  const q13 = db.prepare(queries.Q13).all();
  assert.equal(q13[0].status, "Đã xác nhận");
  assert.equal(q13[0].partner_count, 2);

  const q14 = db.prepare(queries.Q14).all();
  assert.deepEqual(q14.map((r) => r.task_id), ["t1", "t5"]);

  const q15 = db.prepare(queries.Q15).all();
  assert.equal(q15.length, 1);
  assert.equal(q15[0].impact, "Cao");

  db.close();
});

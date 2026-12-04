// ============================================================================
// GDG-HUST · Operation — In-Browser 3NF SQLite Analytics & SQL Explorer (`#analytics`)
// - Lazy-loads vendored sql.js 1.10.3 WebAssembly (`vendor/sqljs/sql-wasm.js`)
// - ETL normalizes live Firestore state into 11 3NF tables + 6 indexes + 5 views
// - Powers SQL-backed KPI Dashboard, interactive 15-preset SQL Explorer,
//   Schema/ERD inspector, CSV export, and real binary `.sqlite` database download.
// ============================================================================
(function () {
  "use strict";

  const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE departments (
  dept_code TEXT PRIMARY KEY,
  dept_name TEXT NOT NULL,
  color_hex TEXT NOT NULL CHECK (length(color_hex) = 7)
);

CREATE TABLE members (
  member_id  TEXT PRIMARY KEY,
  full_name  TEXT NOT NULL,
  email      TEXT UNIQUE,
  dept_code  TEXT NOT NULL REFERENCES departments(dept_code) ON UPDATE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('admin', 'lead', 'member', 'tester')),
  active     INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE events (
  event_id    TEXT PRIMARY KEY,
  event_name  TEXT NOT NULL,
  start_date  TEXT,
  end_date    TEXT,
  location    TEXT,
  status      TEXT NOT NULL DEFAULT 'Lên kế hoạch'
);

CREATE TABLE tasks (
  task_id      TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  dept_code    TEXT NOT NULL REFERENCES departments(dept_code) ON UPDATE CASCADE,
  event_id     TEXT REFERENCES events(event_id) ON DELETE SET NULL,
  priority     TEXT NOT NULL DEFAULT 'Trung bình' CHECK (priority IN ('Cao', 'Trung bình', 'Thấp')),
  status       TEXT NOT NULL DEFAULT 'Chưa bắt đầu'
                 CHECK (status IN ('Chưa bắt đầu', 'Đang làm', 'Chờ duyệt', 'Bị chặn', 'Hoàn thành', 'Hủy')),
  audience     TEXT NOT NULL DEFAULT 'person' CHECK (audience IN ('person', 'team')),
  due_date     TEXT,
  completed_at TEXT,
  doc_url      TEXT,
  output_url   TEXT,
  source_tab   TEXT
);

CREATE TABLE task_assignees (
  task_id       TEXT NOT NULL REFERENCES tasks(task_id) ON DELETE CASCADE,
  member_id     TEXT NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  member_status TEXT NOT NULL DEFAULT 'Chưa bắt đầu',
  PRIMARY KEY (task_id, member_id)
);

CREATE TABLE event_timeline (
  row_id      TEXT PRIMARY KEY,
  event_id    TEXT NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
  slot_date   TEXT,
  slot_time   TEXT,
  activity    TEXT NOT NULL,
  dept_code   TEXT REFERENCES departments(dept_code) ON UPDATE CASCADE,
  owner_id    TEXT REFERENCES members(member_id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'Chưa bắt đầu'
);

CREATE TABLE event_budget (
  budget_id    TEXT PRIMARY KEY,
  event_id     TEXT NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
  item_name    TEXT NOT NULL,
  category     TEXT,
  qty          REAL NOT NULL DEFAULT 1 CHECK (qty >= 0),
  unit_price   REAL NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  planned_vnd  REAL NOT NULL DEFAULT 0 CHECK (planned_vnd >= 0),
  actual_vnd   REAL NOT NULL DEFAULT 0 CHECK (actual_vnd >= 0),
  payer_id     TEXT REFERENCES members(member_id) ON DELETE SET NULL,
  status       TEXT NOT NULL DEFAULT 'Chờ duyệt'
);

CREATE TABLE event_risks (
  risk_id     TEXT PRIMARY KEY,
  event_id    TEXT NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
  area        TEXT,
  description TEXT NOT NULL,
  likelihood  TEXT,
  impact      TEXT,
  owner_id    TEXT REFERENCES members(member_id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'Đang theo dõi'
);

CREATE TABLE pr_partners (
  partner_id   TEXT PRIMARY KEY,
  partner_name TEXT NOT NULL,
  organization TEXT,
  role_type    TEXT,
  event_id     TEXT REFERENCES events(event_id) ON DELETE SET NULL,
  status       TEXT NOT NULL DEFAULT 'Đã lên list'
);

CREATE TABLE pr_slide_submissions (
  sub_id         TEXT PRIMARY KEY,
  title          TEXT NOT NULL,
  event_id       TEXT REFERENCES events(event_id) ON DELETE SET NULL,
  author_id      TEXT REFERENCES members(member_id) ON DELETE SET NULL,
  template_id    TEXT,
  status         TEXT NOT NULL DEFAULT 'Chờ duyệt'
                   CHECK (status IN ('Chờ duyệt', 'Cần chỉnh sửa', 'Đã duyệt')),
  revision_count INTEGER NOT NULL DEFAULT 1 CHECK (revision_count >= 1),
  submitted_at   TEXT
);

CREATE TABLE recruitment_funnel (
  cohort_id        TEXT PRIMARY KEY,
  generation       TEXT NOT NULL,
  dept_code        TEXT NOT NULL REFERENCES departments(dept_code) ON UPDATE CASCADE,
  applications     INTEGER NOT NULL CHECK (applications >= 0),
  accepted_members INTEGER NOT NULL CHECK (accepted_members >= 0 AND accepted_members <= applications),
  sub_teams_note   TEXT
);

CREATE INDEX idx_tasks_dept_status   ON tasks(dept_code, status);
CREATE INDEX idx_tasks_event_due     ON tasks(event_id, due_date);
CREATE INDEX idx_assignees_member    ON task_assignees(member_id, member_status);
CREATE INDEX idx_budget_event_status ON event_budget(event_id, status);
CREATE INDEX idx_timeline_event      ON event_timeline(event_id, slot_date);
CREATE INDEX idx_pr_sub_status       ON pr_slide_submissions(status, revision_count);

CREATE VIEW v_task_sla_by_dept AS
SELECT
  d.dept_code,
  d.dept_name,
  d.color_hex,
  COUNT(t.task_id) AS total_tasks,
  SUM(CASE WHEN t.status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done_tasks,
  SUM(CASE WHEN t.status = 'Đang làm' THEN 1 ELSE 0 END) AS doing_tasks,
  SUM(CASE WHEN t.status = 'Bị chặn' THEN 1 ELSE 0 END) AS blocked_tasks,
  SUM(CASE WHEN t.status NOT IN ('Hoàn thành', 'Hủy') AND t.due_date IS NOT NULL AND t.due_date <> '' AND t.due_date < date('now') THEN 1 ELSE 0 END) AS overdue_tasks,
  ROUND(100.0 * SUM(CASE WHEN t.status = 'Hoàn thành' THEN 1 ELSE 0 END) / NULLIF(COUNT(t.task_id), 0), 1) AS completion_rate_pct
FROM departments d
LEFT JOIN tasks t ON t.dept_code = d.dept_code AND t.status <> 'Hủy'
GROUP BY d.dept_code, d.dept_name, d.color_hex;

CREATE VIEW v_event_budget_variance AS
SELECT
  e.event_id,
  e.event_name,
  e.start_date,
  COUNT(b.budget_id) AS line_items,
  COALESCE(SUM(b.planned_vnd), 0) AS total_planned_vnd,
  COALESCE(SUM(b.actual_vnd), 0) AS total_actual_vnd,
  COALESCE(SUM(b.actual_vnd) - SUM(b.planned_vnd), 0) AS variance_vnd,
  ROUND(100.0 * COALESCE(SUM(b.actual_vnd), 0) / NULLIF(SUM(b.planned_vnd), 0), 1) AS spend_ratio_pct,
  SUM(CASE WHEN b.status IN ('Chờ duyệt', 'Đã mua / Chờ hoàn ứng', 'Đã tạm ứng') THEN 1 ELSE 0 END) AS pending_items
FROM events e
LEFT JOIN event_budget b ON b.event_id = e.event_id
GROUP BY e.event_id, e.event_name, e.start_date;

CREATE VIEW v_member_workload AS
WITH member_counts AS (
  SELECT
    m.member_id,
    m.full_name,
    m.dept_code,
    COUNT(t.task_id) AS total_assigned,
    SUM(CASE WHEN t.status NOT IN ('Hoàn thành', 'Hủy') THEN 1 ELSE 0 END) AS open_tasks,
    SUM(CASE WHEN t.status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done_tasks,
    SUM(CASE WHEN t.status = 'Bị chặn' THEN 1 ELSE 0 END) AS blocked_tasks
  FROM members m
  LEFT JOIN task_assignees ta ON ta.member_id = m.member_id
  LEFT JOIN tasks t ON t.task_id = ta.task_id AND t.status <> 'Hủy'
  WHERE m.active = 1 AND m.role <> 'tester'
  GROUP BY m.member_id, m.full_name, m.dept_code
)
SELECT
  *,
  DENSE_RANK() OVER (ORDER BY open_tasks DESC, total_assigned DESC) AS workload_rank
FROM member_counts;

CREATE VIEW v_recruitment_funnel AS
SELECT
  r.generation,
  r.dept_code,
  d.dept_name,
  d.color_hex,
  r.applications,
  r.accepted_members,
  ROUND(100.0 * r.accepted_members / NULLIF(r.applications, 0), 1) AS acceptance_rate_pct,
  ROUND(100.0 * r.applications / NULLIF(SUM(r.applications) OVER (PARTITION BY r.generation), 0), 1) AS app_share_pct,
  ROUND(100.0 * r.accepted_members / NULLIF(SUM(r.accepted_members) OVER (PARTITION BY r.generation), 0), 1) AS member_share_pct,
  r.sub_teams_note
FROM recruitment_funnel r
JOIN departments d ON d.dept_code = r.dept_code;

CREATE VIEW v_pr_review_efficiency AS
SELECT
  status,
  COUNT(sub_id) AS submission_count,
  ROUND(AVG(revision_count), 2) AS avg_revisions,
  MAX(revision_count) AS max_revisions
FROM pr_slide_submissions
GROUP BY status;
`;

  const PRESET_QUERIES = [
    {
      id: "q01",
      label: "Q01 · SLA theo Mảng",
      tag: "VIEW + GROUP BY",
      sql: `SELECT dept_code, dept_name, total_tasks, done_tasks, doing_tasks, blocked_tasks, overdue_tasks, completion_rate_pct
FROM v_task_sla_by_dept
ORDER BY total_tasks DESC;`,
    },
    {
      id: "q02",
      label: "Q02 · Dự trù vs Thực chi",
      tag: "VARIANCE",
      sql: `SELECT event_name, line_items, total_planned_vnd, total_actual_vnd, variance_vnd, spend_ratio_pct, pending_items
FROM v_event_budget_variance
WHERE line_items > 0
ORDER BY total_planned_vnd DESC;`,
    },
    {
      id: "q03",
      label: "Q03 · Workload Rank",
      tag: "WINDOW DENSE_RANK",
      sql: `SELECT workload_rank, full_name, dept_code, open_tasks, done_tasks, blocked_tasks, total_assigned
FROM v_member_workload
WHERE total_assigned > 0
ORDER BY workload_rank ASC, full_name ASC
LIMIT 15;`,
    },
    {
      id: "q04",
      label: "Q04 · Phễu Gen 6.0",
      tag: "WINDOW SUM OVER",
      sql: `SELECT generation, dept_name, applications, accepted_members, acceptance_rate_pct, app_share_pct, member_share_pct, sub_teams_note
FROM v_recruitment_funnel
ORDER BY applications DESC;`,
    },
    {
      id: "q05",
      label: "Q05 · Quá hạn & Bị chặn",
      tag: "MULTI-JOIN",
      sql: `SELECT t.task_id, t.title, t.dept_code, COALESCE(e.event_name, 'Việc chung CLB') AS event_name, t.priority, t.status, t.due_date, GROUP_CONCAT(m.full_name, ', ') AS assignees
FROM tasks t
LEFT JOIN events e ON e.event_id = t.event_id
LEFT JOIN task_assignees ta ON ta.task_id = t.task_id
LEFT JOIN members m ON m.member_id = ta.member_id
WHERE t.status NOT IN ('Hoàn thành', 'Hủy')
  AND (t.status = 'Bị chặn' OR (t.due_date IS NOT NULL AND t.due_date <> '' AND t.due_date < date('now')))
GROUP BY t.task_id, t.title, t.dept_code, e.event_name, t.priority, t.status, t.due_date
ORDER BY CASE WHEN t.status = 'Bị chặn' THEN 0 ELSE 1 END, t.due_date ASC;`,
    },
    {
      id: "q06",
      label: "Q06 · Tỷ lệ nộp KQ",
      tag: "CASE WHEN",
      sql: `SELECT dept_code, COUNT(*) AS completed_tasks,
  SUM(CASE WHEN output_url IS NOT NULL AND trim(output_url) <> '' THEN 1 ELSE 0 END) AS with_output_link,
  ROUND(100.0 * SUM(CASE WHEN output_url IS NOT NULL AND trim(output_url) <> '' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS deliverable_rate_pct
FROM tasks
WHERE status = 'Hoàn thành'
GROUP BY dept_code
ORDER BY deliverable_rate_pct DESC;`,
    },
    {
      id: "q07",
      label: "Q07 · Chi phí theo nhóm",
      tag: "CTE + WINDOW",
      sql: `WITH cat_totals AS (
  SELECT COALESCE(NULLIF(trim(category), ''), 'Khác') AS category, COUNT(*) AS items, SUM(planned_vnd) AS planned_vnd, SUM(actual_vnd) AS actual_vnd
  FROM event_budget GROUP BY COALESCE(NULLIF(trim(category), ''), 'Khác')
)
SELECT category, items, planned_vnd, actual_vnd,
  ROUND(100.0 * planned_vnd / NULLIF(SUM(planned_vnd) OVER (), 0), 1) AS budget_share_pct
FROM cat_totals ORDER BY planned_vnd DESC;`,
    },
    {
      id: "q08",
      label: "Q08 · Chờ hoàn ứng",
      tag: "CASHFLOW",
      sql: `SELECT e.event_name, b.item_name, b.category, b.planned_vnd, b.actual_vnd, COALESCE(m.full_name, 'Chưa gán') AS payer_name, b.status
FROM event_budget b
JOIN events e ON e.event_id = b.event_id
LEFT JOIN members m ON m.member_id = b.payer_id
WHERE b.status IN ('Chờ duyệt', 'Đã tạm ứng', 'Đã mua / Chờ hoàn ứng')
ORDER BY b.planned_vnd DESC;`,
    },
    {
      id: "q09",
      label: "Q09 · Sức khỏe Sự kiện",
      tag: "3-CTE JOIN",
      sql: `WITH task_agg AS (
  SELECT event_id, COUNT(*) AS total_tasks, SUM(CASE WHEN status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done_tasks
  FROM tasks WHERE status <> 'Hủy' GROUP BY event_id
), risk_agg AS (
  SELECT event_id, COUNT(*) AS open_risks FROM event_risks WHERE status <> 'Đã kiểm soát' GROUP BY event_id
), budget_agg AS (
  SELECT event_id, SUM(planned_vnd) AS planned_vnd FROM event_budget GROUP BY event_id
)
SELECT e.event_name, e.start_date, e.status, COALESCE(t.total_tasks, 0) AS total_tasks, COALESCE(t.done_tasks, 0) AS done_tasks, COALESCE(r.open_risks, 0) AS open_risks, COALESCE(b.planned_vnd, 0) AS planned_vnd
FROM events e
LEFT JOIN task_agg t ON t.event_id = e.event_id
LEFT JOIN risk_agg r ON r.event_id = e.event_id
LEFT JOIN budget_agg b ON b.event_id = e.event_id
ORDER BY e.start_date ASC;`,
    },
    {
      id: "q10",
      label: "Q10 · Chưa giao việc",
      tag: "LEFT JOIN + HAVING",
      sql: `SELECT m.member_id, m.full_name, m.dept_code, m.role
FROM members m
LEFT JOIN task_assignees ta ON ta.member_id = m.member_id
WHERE m.active = 1 AND m.role = 'member'
GROUP BY m.member_id, m.full_name, m.dept_code, m.role
HAVING COUNT(ta.task_id) = 0
ORDER BY m.dept_code, m.full_name;`,
    },
    {
      id: "q11",
      label: "Q11 · Ma trận Ưu tiên",
      tag: "PIVOT",
      sql: `SELECT priority, COUNT(*) AS total,
  SUM(CASE WHEN status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done,
  SUM(CASE WHEN status = 'Đang làm' THEN 1 ELSE 0 END) AS in_progress,
  SUM(CASE WHEN status = 'Chưa bắt đầu' THEN 1 ELSE 0 END) AS not_started,
  SUM(CASE WHEN status = 'Bị chặn' THEN 1 ELSE 0 END) AS blocked
FROM tasks WHERE status <> 'Hủy'
GROUP BY priority
ORDER BY CASE priority WHEN 'Cao' THEN 1 WHEN 'Trung bình' THEN 2 ELSE 3 END;`,
    },
    {
      id: "q12",
      label: "Q12 · Duyệt Slide PR",
      tag: "REVIEW LOOP",
      sql: `SELECT status, submission_count, avg_revisions, max_revisions FROM v_pr_review_efficiency ORDER BY submission_count DESC;`,
    },
    {
      id: "q13",
      label: "Q13 · Phễu Đối tác PR",
      tag: "CRM FUNNEL",
      sql: `SELECT status, COUNT(*) AS partner_count, ROUND(100.0 * COUNT(*) / NULLIF(SUM(COUNT(*)) OVER (), 0), 1) AS share_pct
FROM pr_partners GROUP BY status ORDER BY partner_count DESC;`,
    },
    {
      id: "q14",
      label: "Q14 · Việc phối hợp",
      tag: "M:N HAVING > 1",
      sql: `SELECT t.task_id, t.title, t.dept_code, t.status, COUNT(ta.member_id) AS assignee_count, GROUP_CONCAT(m.full_name, ', ') AS team_members
FROM tasks t
JOIN task_assignees ta ON ta.task_id = t.task_id
JOIN members m ON m.member_id = ta.member_id
GROUP BY t.task_id, t.title, t.dept_code, t.status
HAVING COUNT(ta.member_id) > 1
ORDER BY assignee_count DESC;`,
    },
    {
      id: "q15",
      label: "Q15 · Rủi ro chưa đóng",
      tag: "RISK AUDIT",
      sql: `SELECT e.event_name, r.area, r.description, r.likelihood, r.impact, COALESCE(m.full_name, 'Chưa phân công') AS owner_name, r.status
FROM event_risks r
JOIN events e ON e.event_id = r.event_id
LEFT JOIN members m ON m.member_id = r.owner_id
WHERE r.status <> 'Đã kiểm soát'
ORDER BY CASE r.impact WHEN 'Cao' THEN 1 WHEN 'Trung bình' THEN 2 ELSE 3 END;`,
    },
  ];

  const TABLE_DOCS = [
    { name: "departments", pk: "dept_code", fks: [], note: "Bảng chuẩn 3NF danh mục mảng & mã màu Google" },
    { name: "members", pk: "member_id", fks: ["dept_code → departments"], note: "Hồ sơ thành viên, vai trò RBAC & trạng thái hoạt động" },
    { name: "events", pk: "event_id", fks: [], note: "Danh mục sự kiện CLB theo học kỳ" },
    { name: "tasks", pk: "task_id", fks: ["dept_code → departments", "event_id → events"], note: "Đầu việc vận hành, ưu tiên, hạn chót & link bàn giao" },
    { name: "task_assignees", pk: "(task_id, member_id)", fks: ["task_id → tasks", "member_id → members"], note: "Bảng trung gian M:N chuẩn hóa 1NF (tách assignees[])" },
    { name: "event_timeline", pk: "row_id", fks: ["event_id → events", "owner_id → members"], note: "Lịch trình chạy chi tiết từng sự kiện" },
    { name: "event_budget", pk: "budget_id", fks: ["event_id → events", "payer_id → members"], note: "Sổ dự trù, thực chi & trạng thái quyết toán" },
    { name: "event_risks", pk: "risk_id", fks: ["event_id → events", "owner_id → members"], note: "Danh mục quản trị rủi ro & phương án dự phòng" },
    { name: "pr_partners", pk: "partner_id", fks: ["event_id → events"], note: "CRM diễn giả, BGK & nhà tài trợ mảng PR" },
    { name: "pr_slide_submissions", pk: "sub_id", fks: ["event_id → events", "author_id → members"], note: "Lịch sử nộp & vòng duyệt sửa Slide PR (v1 → v2)" },
    { name: "recruitment_funnel", pk: "cohort_id", fks: ["dept_code → departments"], note: "Bảng Fact phễu tuyển thành viên Gen 6.0 (387 → 59)" },
  ];

  const ui = {
    tab: "dashboard",
    sqlText: PRESET_QUERIES[0].sql,
    activePreset: "q01",
    lastResult: null,
    lastError: "",
    lastMs: 0,
  };

  let sqlPromise = null;
  let activeDb = null;

  function loadSqlJs() {
    if (sqlPromise) return sqlPromise;
    sqlPromise = new Promise((resolve, reject) => {
      const boot = () => {
        if (typeof window.initSqlJs !== "function") {
          reject(new Error("Không khởi tạo được initSqlJs"));
          return;
        }
        window
          .initSqlJs({ locateFile: (file) => `vendor/sqljs/${file}` })
          .then(resolve)
          .catch(reject);
      };
      if (typeof window.initSqlJs === "function") {
        boot();
        return;
      }
      const s = document.createElement("script");
      s.src = "vendor/sqljs/sql-wasm.js";
      s.async = true;
      s.onload = boot;
      s.onerror = () => reject(new Error("Không tải được vendor/sqljs/sql-wasm.js"));
      document.head.appendChild(s);
    });
    return sqlPromise;
  }

  function normalizeDept(raw) {
    const k = String(raw || "").trim();
    if (["Event", "HR", "PR", "Inno", "Dev", "Marcom", "Operation"].includes(k)) return k;
    return "Event";
  }

  function normalizeRole(raw, isTester) {
    if (isTester) return "tester";
    const r = String(raw || "member").toLowerCase();
    return ["admin", "lead", "member", "tester"].includes(r) ? r : "member";
  }

  function normalizePriority(raw) {
    const p = String(raw || "").trim();
    return ["Cao", "Trung bình", "Thấp"].includes(p) ? p : "Trung bình";
  }

  function normalizeTaskStatus(raw) {
    const s = String(raw || "").trim();
    return ["Chưa bắt đầu", "Đang làm", "Chờ duyệt", "Bị chặn", "Hoàn thành", "Hủy"].includes(s) ? s : "Chưa bắt đầu";
  }

  function normalizeSubStatus(raw) {
    const s = String(raw || "").trim();
    return ["Chờ duyệt", "Cần chỉnh sửa", "Đã duyệt"].includes(s) ? s : "Chờ duyệt";
  }

  function buildRelationalDb(SQL, state) {
    const db = new SQL.Database();
    db.run(SCHEMA_SQL);

    // 1. Seed 3NF Departments
    const deptRows = [
      ["Event", "Ban Sự kiện (Event)", "#4285F4"],
      ["HR", "Ban Nhân sự (HR)", "#34A853"],
      ["PR", "Ban Đối ngoại & PR", "#EA4335"],
      ["Inno", "Ban Đổi mới (Inno)", "#FBBC04"],
      ["Dev", "Ban Developer", "#4285F4"],
      ["Marcom", "Ban Marcom", "#EA4335"],
      ["Operation", "Ban Operation", "#34A853"],
    ];
    const insDept = db.prepare("INSERT OR IGNORE INTO departments (dept_code, dept_name, color_hex) VALUES (?, ?, ?)");
    deptRows.forEach((r) => insDept.run(r));
    insDept.free();

    // 2. Members
    const memberIds = new Set();
    const usedEmails = new Set();
    const insMember = db.prepare(
      "INSERT OR IGNORE INTO members (member_id, full_name, email, dept_code, role, active) VALUES (?, ?, ?, ?, ?, ?)"
    );
    (state.people || []).forEach((p) => {
      if (!p || !p.id) return;
      const mid = String(p.id);
      const rawEmail = String(p.email || "").trim().toLowerCase();
      const safeEmail = rawEmail && !usedEmails.has(rawEmail) ? rawEmail : null;
      if (safeEmail) usedEmails.add(safeEmail);
      insMember.run([mid, String(p.name || mid), safeEmail, normalizeDept(p.team), normalizeRole(p.role, p.isTester), p.active === false ? 0 : 1]);
      memberIds.add(mid);
    });
    insMember.free();

    // 3. Events
    const eventIds = new Set();
    const insEv = db.prepare(
      "INSERT OR IGNORE INTO events (event_id, event_name, start_date, end_date, location, status) VALUES (?, ?, ?, ?, ?, ?)"
    );
    (state.events || []).forEach((ev) => {
      if (!ev || !ev.id) return;
      const eid = String(ev.id);
      insEv.run([eid, String(ev.name || eid), ev.date || null, ev.endDate || null, ev.location || null, String(ev.status || "Lên kế hoạch")]);
      eventIds.add(eid);
    });
    insEv.free();

    // 4 & 5. Tasks + M:N task_assignees
    const insTask = db.prepare(
      "INSERT OR IGNORE INTO tasks (task_id, title, dept_code, event_id, priority, status, audience, due_date, completed_at, doc_url, output_url, source_tab) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insAss = db.prepare("INSERT OR IGNORE INTO task_assignees (task_id, member_id, member_status) VALUES (?, ?, ?)");
    (state.tasks || []).forEach((t, idx) => {
      if (!t || !t.title) return;
      const tid = String(t.id || `t_${idx + 1}`);
      const eid = t.eventId && eventIds.has(String(t.eventId)) ? String(t.eventId) : null;
      const aud = t.audience === "team" ? "team" : "person";
      insTask.run([
        tid,
        String(t.title),
        normalizeDept(t.team),
        eid,
        normalizePriority(t.priority),
        normalizeTaskStatus(t.status),
        aud,
        t.due || null,
        t.completedAt || null,
        t.docUrl || null,
        t.outputUrl || null,
        t.sourceTab || null,
      ]);
      const rawIds = Array.isArray(t.assignees) && t.assignees.length ? t.assignees : [t.owner, t.support].filter(Boolean);
      const uniqueIds = Array.from(new Set(rawIds.map(String))).filter((pid) => memberIds.has(pid));
      uniqueIds.forEach((pid) => {
        const pSt = (t.progress && t.progress[pid]) || t.status || "Chưa bắt đầu";
        insAss.run([tid, pid, normalizeTaskStatus(pSt)]);
      });
    });
    insTask.free();
    insAss.free();

    // 6, 7, 8. Event Workbooks (Timeline, Budget, Risks)
    const insTl = db.prepare(
      "INSERT OR IGNORE INTO event_timeline (row_id, event_id, slot_date, slot_time, activity, dept_code, owner_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insBg = db.prepare(
      "INSERT OR IGNORE INTO event_budget (budget_id, event_id, item_name, category, qty, unit_price, planned_vnd, actual_vnd, payer_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const insRk = db.prepare(
      "INSERT OR IGNORE INTO event_risks (risk_id, event_id, area, description, likelihood, impact, owner_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const wbs = state.eventWorkbooks || {};
    Object.entries(wbs).forEach(([evId, wb]) => {
      if (!eventIds.has(evId) || !wb) return;
      (wb.timeline || []).forEach((r, i) => {
        if (!r || !r.item) return;
        const ownerId = r.owner && memberIds.has(String(r.owner)) ? String(r.owner) : null;
        insTl.run([`${evId}_tl_${r.id || i}`, evId, r.date || null, r.time || null, String(r.item), r.team ? normalizeDept(r.team) : null, ownerId, String(r.status || "Chưa bắt đầu")]);
      });
      (wb.budget || []).forEach((b, i) => {
        if (!b || !b.item) return;
        const qty = Math.max(0, Number(b.qty) || 0);
        const unitPrice = Math.max(0, Number(b.unitPrice) || 0);
        const planned = Math.max(0, Number(b.planned) || qty * unitPrice);
        const actual = Math.max(0, Number(b.actual) || 0);
        const payerId = b.payer && memberIds.has(String(b.payer)) ? String(b.payer) : null;
        insBg.run([`${evId}_bg_${b.id || i}`, evId, String(b.item), b.category || null, qty, unitPrice, planned, actual, payerId, String(b.status || "Chờ duyệt")]);
      });
      (wb.risks || []).forEach((rk, i) => {
        if (!rk || !rk.risk) return;
        const ownerId = rk.owner && memberIds.has(String(rk.owner)) ? String(rk.owner) : null;
        insRk.run([`${evId}_rk_${rk.id || i}`, evId, rk.area || null, String(rk.risk), rk.likelihood || null, rk.level || rk.impact || null, ownerId, String(rk.status || "Đang theo dõi")]);
      });
    });
    insTl.free();
    insBg.free();
    insRk.free();

    // 9. PR Partners
    const insPr = db.prepare(
      "INSERT OR IGNORE INTO pr_partners (partner_id, partner_name, organization, role_type, event_id, status) VALUES (?, ?, ?, ?, ?, ?)"
    );
    (state.prPartners || []).forEach((pr, i) => {
      if (!pr || !pr.name) return;
      const eid = pr.eventId && eventIds.has(String(pr.eventId)) ? String(pr.eventId) : null;
      insPr.run([String(pr.id || `pr_${i}`), String(pr.name), pr.org || pr.organization || null, pr.role || pr.type || null, eid, String(pr.status || "Đã lên list")]);
    });
    insPr.free();

    // 10. PR Slide Submissions
    const insSub = db.prepare(
      "INSERT OR IGNORE INTO pr_slide_submissions (sub_id, title, event_id, author_id, template_id, status, revision_count, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const subs = (state.adminLinks && Array.isArray(state.adminLinks.prSlideSubmissions)) ? state.adminLinks.prSlideSubmissions : [];
    subs.forEach((s, i) => {
      if (!s || !s.title) return;
      const eid = s.eventId && eventIds.has(String(s.eventId)) ? String(s.eventId) : null;
      const aid = s.authorId && memberIds.has(String(s.authorId)) ? String(s.authorId) : null;
      insSub.run([String(s.id || `sub_${i}`), String(s.title), eid, aid, s.templateId || null, normalizeSubStatus(s.status), Math.max(1, Number(s.revision) || 1), s.submittedAt || null]);
    });
    insSub.free();

    // 11. Gen 6.0 Recruitment Funnel Fact Rows (387 applications -> 59 official members)
    const insRec = db.prepare(
      "INSERT OR IGNORE INTO recruitment_funnel (cohort_id, generation, dept_code, applications, accepted_members, sub_teams_note) VALUES (?, ?, ?, ?, ?, ?)"
    );
    [
      ["gen6_dev", "Gen 6.0", "Dev", 292, 36, "Data & AI: 20 · Web: 9 · Mobile: 7"],
      ["gen6_ops", "Gen 6.0", "Operation", 67, 10, "Event: 6 · HR: 2 · PR: 2"],
      ["gen6_mar", "Gen 6.0", "Marcom", 28, 13, "Content: 7 · Photo: 4 · Design: 2"],
    ].forEach((row) => insRec.run(row));
    insRec.free();

    return db;
  }

  function queryRows(db, sql) {
    const res = db.exec(sql);
    if (!res.length) return { columns: [], rows: [] };
    const { columns, values } = res[0];
    const rows = values.map((vals) => {
      const obj = {};
      columns.forEach((c, i) => {
        obj[c] = vals[i];
      });
      return obj;
    });
    return { columns, rows, rawValues: values };
  }

  function formatVndShort(n) {
    const num = Number(n) || 0;
    if (Math.abs(num) >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M đ`;
    if (Math.abs(num) >= 1000) return `${Math.round(num / 1000).toLocaleString("vi-VN")}K đ`;
    return `${num.toLocaleString("vi-VN")} đ`;
  }

  function downloadCsvFile(columns, rawValues, filename) {
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [columns.map(cell).join(","), ...rawValues.map((r) => r.map(cell).join(","))].join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function downloadSqliteFile(db) {
    const bytes = db.export();
    const blob = new Blob([bytes], { type: "application/x-sqlite3" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gdg-hust-operation-3nf.sqlite";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function runSafeUserSql(db, rawSql) {
    const trimmed = String(rawSql || "").trim();
    if (!trimmed) throw new Error("Hãy nhập câu lệnh SQL (SELECT / WITH / PRAGMA).");
    if (!/^(select|with|pragma|explain)\b/i.test(trimmed)) {
      throw new Error("SQL Explorer chạy ở chế độ chỉ đọc an toàn (chỉ hỗ trợ SELECT, WITH, PRAGMA, EXPLAIN).");
    }
    if (/;\s*(insert|update|delete|drop|alter|create|replace|attach|detach|vacuum|reindex|pragma\s+writable_schema)\b/i.test(trimmed)) {
      throw new Error("Không cho phép câu lệnh ghi dữ liệu trong SQL Explorer.");
    }
    const t0 = performance.now();
    const out = queryRows(db, trimmed);
    const ms = Math.max(0.1, Number((performance.now() - t0).toFixed(2)));
    return { ...out, ms };
  }

  async function render(ctx) {
    const { state, esc, mount, showToast } = ctx;
    if (!mount) return;

    mount.innerHTML = `
      <div class="sqla-loading-card">
        <img src="assets/club/computer.png" alt="" class="px-art" style="height:34px;width:auto;" />
        <strong>Đang nạp SQLite WebAssembly & chuẩn hóa 11 bảng 3NF...</strong>
      </div>`;

    let SQL;
    try {
      SQL = await loadSqlJs();
    } catch (err) {
      mount.innerHTML = `<div class="sqla-err-box">Không nạp được SQLite WebAssembly: ${esc(err?.message || "Lỗi mạng")}</div>`;
      return;
    }

    if (activeDb) {
      try { activeDb.close(); } catch (_e) {}
    }
    activeDb = buildRelationalDb(SQL, state);

    const draw = () => {
      // Live SQL KPI queries
      const slaRes = queryRows(activeDb, "SELECT * FROM v_task_sla_by_dept WHERE total_tasks > 0 ORDER BY total_tasks DESC");
      const budgetRes = queryRows(activeDb, "SELECT * FROM v_event_budget_variance WHERE line_items > 0 ORDER BY total_planned_vnd DESC");
      const workloadRes = queryRows(activeDb, "SELECT * FROM v_member_workload WHERE total_assigned > 0 ORDER BY workload_rank ASC, full_name ASC LIMIT 8");
      const funnelRes = queryRows(activeDb, "SELECT * FROM v_recruitment_funnel ORDER BY applications DESC");
      const summary = queryRows(
        activeDb,
        `SELECT
           (SELECT COUNT(*) FROM tasks WHERE status <> 'Hủy') AS total_tasks,
           (SELECT COUNT(*) FROM tasks WHERE status = 'Hoàn thành') AS done_tasks,
           (SELECT COUNT(*) FROM tasks WHERE status = 'Bị chặn' OR (status NOT IN ('Hoàn thành','Hủy') AND due_date IS NOT NULL AND due_date <> '' AND due_date < date('now'))) AS alert_tasks,
           (SELECT COALESCE(SUM(planned_vnd),0) FROM event_budget) AS total_planned,
           (SELECT COALESCE(SUM(actual_vnd),0) FROM event_budget) AS total_actual,
           (SELECT SUM(applications) FROM recruitment_funnel) AS total_apps,
           (SELECT SUM(accepted_members) FROM recruitment_funnel) AS total_accepted`
      ).rows[0] || {};

      const donePct = summary.total_tasks > 0 ? Math.round((summary.done_tasks / summary.total_tasks) * 100) : 0;
      const acceptPct = summary.total_apps > 0 ? ((100 * summary.total_accepted) / summary.total_apps).toFixed(1) : "0";

      // Run default explorer query if empty
      if (ui.tab === "explorer" && !ui.lastResult && !ui.lastError) {
        try {
          const r = runSafeUserSql(activeDb, ui.sqlText);
          ui.lastResult = r;
          ui.lastMs = r.ms;
        } catch (e) {
          ui.lastError = e.message;
        }
      }

      const tableCounts = TABLE_DOCS.map((t) => {
        const cnt = queryRows(activeDb, `SELECT COUNT(*) AS c FROM ${t.name}`).rows[0]?.c || 0;
        return { ...t, count: cnt };
      });

      mount.innerHTML = `
        <div class="sqla-page">
          <div class="sqla-head">
            <div class="sqla-head-left">
              <img src="assets/club/disk.png" alt="" class="px-art" style="height:30px;width:auto;" />
              <div>
                <h1 class="page-title">Phân tích SQL & CSDL 3NF</h1>
                <span class="sqla-sub-pill">SQLite WebAssembly · 11 bảng 3NF · 5 SQL Views · 6 Indexes</span>
              </div>
            </div>
            <div class="sqla-head-acts">
              <button type="button" class="sqla-btn js-sqla-dl-db">Tải .sqlite</button>
              <button type="button" class="sqla-btn is-primary js-sqla-refresh">Đồng bộ lại ETL</button>
            </div>
          </div>

          <div class="sqla-tabs-bar">
            <div class="segmented" role="tablist">
              <button type="button" class="seg-btn js-sqla-tab ${ui.tab === "dashboard" ? "is-active" : ""}" data-tab="dashboard">Dashboard KPI</button>
              <button type="button" class="seg-btn js-sqla-tab ${ui.tab === "explorer" ? "is-active" : ""}" data-tab="explorer">SQL Explorer (15 câu)</button>
              <button type="button" class="seg-btn js-sqla-tab ${ui.tab === "schema" ? "is-active" : ""}" data-tab="schema">Schema 3NF & ERD</button>
            </div>
          </div>

          ${
            ui.tab === "dashboard"
              ? `
            <div class="sqla-kpi-strip">
              <div class="sqla-kpi is-blue">
                <span>Tiến độ đầu việc</span>
                <strong>${summary.done_tasks || 0}/${summary.total_tasks || 0}</strong>
                <small>${donePct}% hoàn thành</small>
              </div>
              <div class="sqla-kpi is-red">
                <span>Quá hạn / Bị chặn</span>
                <strong>${summary.alert_tasks || 0}</strong>
                <small>Cần gỡ ngay</small>
              </div>
              <div class="sqla-kpi is-yellow">
                <span>Dự trù / Thực chi</span>
                <strong>${formatVndShort(summary.total_actual)}</strong>
                <small>Dự trù: ${formatVndShort(summary.total_planned)}</small>
              </div>
              <div class="sqla-kpi is-green">
                <span>Phễu Gen 6.0</span>
                <strong>${summary.total_accepted || 0}/${summary.total_apps || 0}</strong>
                <small>Tỷ lệ đậu ${acceptPct}%</small>
              </div>
            </div>

            <div class="sqla-grid">
              <!-- Card 1: Department SLA -->
              <section class="sqla-card">
                <header class="sqla-card-head">
                  <h2>Hiệu suất & Đúng hạn theo Mảng</h2>
                  <button type="button" class="sqla-sql-link js-sqla-jump" data-preset="q01">Xem SQL</button>
                </header>
                <div class="sqla-bars">
                  ${
                    slaRes.rows.length
                      ? slaRes.rows
                          .map((r) => {
                            const pct = Number(r.completion_rate_pct) || 0;
                            return `
                              <div class="sqla-bar-row">
                                <div class="sqla-bar-meta">
                                  <strong>${esc(r.dept_code)}</strong>
                                  <span>${r.done_tasks}/${r.total_tasks} xong (${pct}%)${r.overdue_tasks > 0 ? ` · <b>${r.overdue_tasks} trễ</b>` : ""}</span>
                                </div>
                                <div class="sqla-track"><div class="sqla-fill" style="width:${Math.max(4, pct)}%;background:${esc(r.color_hex)};"></div></div>
                              </div>`;
                          })
                          .join("")
                      : `<p class="sqla-empty">Chưa có dữ liệu công việc.</p>`
                  }
                </div>
              </section>

              <!-- Card 2: Recruitment Funnel -->
              <section class="sqla-card">
                <header class="sqla-card-head">
                  <h2>Phễu Tuyển Gen 6.0 (387 → 59)</h2>
                  <button type="button" class="sqla-sql-link js-sqla-jump" data-preset="q04">Xem SQL</button>
                </header>
                <div class="sqla-bars">
                  ${funnelRes.rows
                    .map(
                      (r) => `
                    <div class="sqla-bar-row">
                      <div class="sqla-bar-meta">
                        <strong>${esc(r.dept_name)}</strong>
                        <span>${r.accepted_members}/${r.applications} đơn (đậu ${r.acceptance_rate_pct}%)</span>
                      </div>
                      <div class="sqla-track"><div class="sqla-fill" style="width:${Math.max(6, Number(r.app_share_pct) || 0)}%;background:${esc(r.color_hex)};"></div></div>
                      <div class="sqla-bar-sub">${esc(r.sub_teams_note || "")}</div>
                    </div>`
                    )
                    .join("")}
                </div>
              </section>

              <!-- Card 3: Budget Variance -->
              <section class="sqla-card">
                <header class="sqla-card-head">
                  <h2>Dự trù vs Thực chi Sự kiện</h2>
                  <button type="button" class="sqla-sql-link js-sqla-jump" data-preset="q02">Xem SQL</button>
                </header>
                ${
                  budgetRes.rows.length
                    ? `<div class="sqla-tbl-wrap">
                         <table class="sqla-tbl">
                           <thead><tr><th>Sự kiện</th><th>Dự trù</th><th>Thực chi</th><th>Chênh lệch</th></tr></thead>
                           <tbody>
                             ${budgetRes.rows
                               .map((r) => {
                                 const over = Number(r.variance_vnd) > 0;
                                 return `<tr>
                                   <td><strong>${esc(r.event_name)}</strong></td>
                                   <td>${formatVndShort(r.total_planned_vnd)}</td>
                                   <td>${formatVndShort(r.total_actual_vnd)}</td>
                                   <td class="${over ? "is-neg" : "is-pos"}">${over ? "+" : ""}${formatVndShort(r.variance_vnd)}</td>
                                 </tr>`;
                               })
                               .join("")}
                           </tbody>
                         </table>
                       </div>`
                    : `<p class="sqla-empty">Chưa có dòng ngân sách nào trong Event Workbook.</p>`
                }
              </section>

              <!-- Card 4: Member Workload -->
              <section class="sqla-card">
                <header class="sqla-card-head">
                  <h2>Xếp hạng Khối lượng việc (DENSE_RANK)</h2>
                  <button type="button" class="sqla-sql-link js-sqla-jump" data-preset="q03">Xem SQL</button>
                </header>
                ${
                  workloadRes.rows.length
                    ? `<div class="sqla-tbl-wrap">
                         <table class="sqla-tbl">
                           <thead><tr><th>#</th><th>Thành viên</th><th>Mảng</th><th>Đang mở</th><th>Đã xong</th></tr></thead>
                           <tbody>
                             ${workloadRes.rows
                               .map(
                                 (r) => `<tr>
                                   <td><span class="sqla-rank">${r.workload_rank}</span></td>
                                   <td><strong>${esc(r.full_name)}</strong></td>
                                   <td>${esc(r.dept_code)}</td>
                                   <td>${r.open_tasks}</td>
                                   <td>${r.done_tasks}</td>
                                 </tr>`
                               )
                               .join("")}
                           </tbody>
                         </table>
                       </div>`
                    : `<p class="sqla-empty">Chưa có phân công đầu việc theo thành viên.</p>`
                }
              </section>
            </div>`
              : ui.tab === "explorer"
              ? `
            <div class="sqla-explorer">
              <div class="sqla-presets">
                ${PRESET_QUERIES.map(
                  (p) => `<button type="button" class="sqla-preset-chip ${ui.activePreset === p.id ? "is-active" : ""}" data-preset="${p.id}">
                    <span>${esc(p.label)}</span>
                    <small>${esc(p.tag)}</small>
                  </button>`
                ).join("")}
              </div>

              <div class="sqla-editor-box">
                <textarea id="sqla-editor" class="sqla-textarea" spellcheck="false" rows="6">${esc(ui.sqlText)}</textarea>
                <div class="sqla-editor-foot">
                  <span class="sqla-meta-txt">${
                    ui.lastError
                      ? `<b class="is-neg">Lỗi SQL</b>`
                      : ui.lastResult
                      ? `${ui.lastResult.rows.length} dòng · ${ui.lastMs} ms`
                      : "Nhấn Ctrl/Cmd + Enter để chạy"
                  }</span>
                  <div class="sqla-editor-acts">
                    ${ui.lastResult && ui.lastResult.columns.length ? `<button type="button" class="sqla-btn js-sqla-csv">Xuất CSV</button>` : ""}
                    <button type="button" class="sqla-btn is-primary js-sqla-run">Chạy SQL</button>
                  </div>
                </div>
              </div>

              ${
                ui.lastError
                  ? `<div class="sqla-err-box">${esc(ui.lastError)}</div>`
                  : ui.lastResult && ui.lastResult.columns.length
                  ? `<div class="sqla-card">
                       <div class="sqla-tbl-wrap">
                         <table class="sqla-tbl">
                           <thead><tr>${ui.lastResult.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
                           <tbody>
                             ${
                               ui.lastResult.rawValues.length
                                 ? ui.lastResult.rawValues
                                     .slice(0, 120)
                                     .map((row) => `<tr>${row.map((v) => `<td>${esc(v === null || v === undefined ? "NULL" : String(v))}</td>`).join("")}</tr>`)
                                     .join("")
                                 : `<tr><td colspan="${ui.lastResult.columns.length}" class="sqla-empty">Truy vấn hợp lệ — 0 dòng kết quả.</td></tr>`
                             }
                           </tbody>
                         </table>
                       </div>
                     </div>`
                  : ""
              }
            </div>`
              : `
            <div class="sqla-schema-grid">
              ${tableCounts
                .map(
                  (t) => `
                <article class="sqla-schema-card">
                  <div class="sqla-schema-top">
                    <strong>${esc(t.name)}</strong>
                    <span class="sqla-cnt">${t.count} dòng</span>
                  </div>
                  <div class="sqla-keys">
                    <span class="sqla-key is-pk">PK: ${esc(t.pk)}</span>
                    ${t.fks.map((fk) => `<span class="sqla-key is-fk">FK: ${esc(fk)}</span>`).join("")}
                  </div>
                  <p class="sqla-schema-note">${esc(t.note)}</p>
                  <button type="button" class="sqla-sql-link js-sqla-inspect" data-tbl="${esc(t.name)}">SELECT * LIMIT 25 →</button>
                </article>`
                )
                .join("")}
            </div>`
          }
        </div>
      `;

      // Wire events
      mount.querySelectorAll(".js-sqla-tab").forEach((b) => {
        b.onclick = () => {
          ui.tab = b.dataset.tab;
          draw();
        };
      });

      mount.querySelector(".js-sqla-refresh")?.addEventListener("click", () => {
        if (activeDb) activeDb.close();
        activeDb = buildRelationalDb(SQL, state);
        ui.lastResult = null;
        ui.lastError = "";
        if (typeof showToast === "function") showToast("Đã đồng bộ lại dữ liệu live vào 11 bảng SQL 3NF!");
        draw();
      });

      mount.querySelector(".js-sqla-dl-db")?.addEventListener("click", () => {
        downloadSqliteFile(activeDb);
        if (typeof showToast === "function") showToast("Đã tải gdg-hust-operation-3nf.sqlite (mở được bằng DBeaver / Power BI / Python)!");
      });

      mount.querySelectorAll(".js-sqla-jump").forEach((b) => {
        b.onclick = () => {
          const preset = PRESET_QUERIES.find((p) => p.id === b.dataset.preset);
          if (!preset) return;
          ui.tab = "explorer";
          ui.activePreset = preset.id;
          ui.sqlText = preset.sql;
          ui.lastResult = null;
          ui.lastError = "";
          draw();
        };
      });

      mount.querySelectorAll(".sqla-preset-chip").forEach((b) => {
        b.onclick = () => {
          const preset = PRESET_QUERIES.find((p) => p.id === b.dataset.preset);
          if (!preset) return;
          ui.activePreset = preset.id;
          ui.sqlText = preset.sql;
          try {
            const r = runSafeUserSql(activeDb, ui.sqlText);
            ui.lastResult = r;
            ui.lastMs = r.ms;
            ui.lastError = "";
          } catch (e) {
            ui.lastResult = null;
            ui.lastError = e.message;
          }
          draw();
        };
      });

      const editor = mount.querySelector("#sqla-editor");
      const execNow = () => {
        ui.sqlText = editor ? editor.value : ui.sqlText;
        ui.activePreset = "";
        try {
          const r = runSafeUserSql(activeDb, ui.sqlText);
          ui.lastResult = r;
          ui.lastMs = r.ms;
          ui.lastError = "";
        } catch (e) {
          ui.lastResult = null;
          ui.lastError = e.message;
        }
        draw();
      };
      if (editor) {
        editor.oninput = () => { ui.sqlText = editor.value; };
        editor.onkeydown = (ev) => {
          if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
            ev.preventDefault();
            execNow();
          }
        };
      }
      mount.querySelector(".js-sqla-run")?.addEventListener("click", execNow);
      mount.querySelector(".js-sqla-csv")?.addEventListener("click", () => {
        if (ui.lastResult && ui.lastResult.columns.length) {
          downloadCsvFile(ui.lastResult.columns, ui.lastResult.rawValues, `gdg-hust-${ui.activePreset || "query"}.csv`);
        }
      });

      mount.querySelectorAll(".js-sqla-inspect").forEach((b) => {
        b.onclick = () => {
          const tbl = b.dataset.tbl;
          ui.tab = "explorer";
          ui.activePreset = "";
          ui.sqlText = `SELECT * FROM ${tbl} LIMIT 25;`;
          ui.lastResult = null;
          ui.lastError = "";
          draw();
        };
      });
    };

    draw();
  }

  window.GDG_SQL_ANALYTICS = {
    render,
    SCHEMA_SQL,
    PRESET_QUERIES,
  };
})();

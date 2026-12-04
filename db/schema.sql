-- ============================================================================
-- GDG on Campus · HUST — Operation Hub
-- Normalized 3NF Relational Database Schema (SQLite 3.40+ & PostgreSQL 15+ compatible)
--
-- Normalization Walkthrough:
--   1NF: Atomic columns; multi-valued task assignees[] moved to `task_assignees`.
--   2NF: No partial key dependencies on composite PK `(task_id, member_id)`.
--   3NF: Department attributes (`dept_name`, `color_hex`) extracted to `departments`
--        so `members`/`tasks` depend only on their PK, not transitively on dept_code.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Departments (Lookup table for 3NF)
CREATE TABLE IF NOT EXISTS departments (
  dept_code TEXT PRIMARY KEY,
  dept_name TEXT NOT NULL,
  color_hex TEXT NOT NULL CHECK (length(color_hex) = 7)
);

-- 2. Club Members & Roles
CREATE TABLE IF NOT EXISTS members (
  member_id  TEXT PRIMARY KEY,
  full_name  TEXT NOT NULL,
  email      TEXT UNIQUE,
  dept_code  TEXT NOT NULL REFERENCES departments(dept_code) ON UPDATE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('admin', 'lead', 'member', 'tester')),
  active     INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

-- 3. Club Events
CREATE TABLE IF NOT EXISTS events (
  event_id    TEXT PRIMARY KEY,
  event_name  TEXT NOT NULL,
  start_date  TEXT,
  end_date    TEXT,
  location    TEXT,
  status      TEXT NOT NULL DEFAULT 'Lên kế hoạch'
);

-- 4. Operational Tasks
CREATE TABLE IF NOT EXISTS tasks (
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

-- 5. Task Assignees (M:N Junction Table — resolves 1NF repeating assignees[])
CREATE TABLE IF NOT EXISTS task_assignees (
  task_id       TEXT NOT NULL REFERENCES tasks(task_id) ON DELETE CASCADE,
  member_id     TEXT NOT NULL REFERENCES members(member_id) ON DELETE CASCADE,
  member_status TEXT NOT NULL DEFAULT 'Chưa bắt đầu',
  PRIMARY KEY (task_id, member_id)
);

-- 6. Event Run-of-Show Timeline
CREATE TABLE IF NOT EXISTS event_timeline (
  row_id      TEXT PRIMARY KEY,
  event_id    TEXT NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
  slot_date   TEXT,
  slot_time   TEXT,
  activity    TEXT NOT NULL,
  dept_code   TEXT REFERENCES departments(dept_code) ON UPDATE CASCADE,
  owner_id    TEXT REFERENCES members(member_id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'Chưa bắt đầu'
);

-- 7. Event Budget & Expense Ledger
CREATE TABLE IF NOT EXISTS event_budget (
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

-- 8. Event Risk Register
CREATE TABLE IF NOT EXISTS event_risks (
  risk_id     TEXT PRIMARY KEY,
  event_id    TEXT NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
  area        TEXT,
  description TEXT NOT NULL,
  likelihood  TEXT,
  impact      TEXT,
  owner_id    TEXT REFERENCES members(member_id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'Đang theo dõi'
);

-- 9. PR Partners / Judges / Speakers CRM
CREATE TABLE IF NOT EXISTS pr_partners (
  partner_id   TEXT PRIMARY KEY,
  partner_name TEXT NOT NULL,
  organization TEXT,
  role_type    TEXT,
  event_id     TEXT REFERENCES events(event_id) ON DELETE SET NULL,
  status       TEXT NOT NULL DEFAULT 'Đã lên list'
);

-- 10. PR Slide Studio Review & Revision Log
CREATE TABLE IF NOT EXISTS pr_slide_submissions (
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

-- 11. Recruitment Funnel Fact Table (Gen 6.0 Cohort Analytics)
CREATE TABLE IF NOT EXISTS recruitment_funnel (
  cohort_id        TEXT PRIMARY KEY,
  generation       TEXT NOT NULL,
  dept_code        TEXT NOT NULL REFERENCES departments(dept_code) ON UPDATE CASCADE,
  applications     INTEGER NOT NULL CHECK (applications >= 0),
  accepted_members INTEGER NOT NULL CHECK (accepted_members >= 0 AND accepted_members <= applications),
  sub_teams_note   TEXT
);

-- ============================================================================
-- Composite Indexes for Analytical Queries
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_tasks_dept_status   ON tasks(dept_code, status);
CREATE INDEX IF NOT EXISTS idx_tasks_event_due     ON tasks(event_id, due_date);
CREATE INDEX IF NOT EXISTS idx_assignees_member    ON task_assignees(member_id, member_status);
CREATE INDEX IF NOT EXISTS idx_budget_event_status ON event_budget(event_id, status);
CREATE INDEX IF NOT EXISTS idx_timeline_event      ON event_timeline(event_id, slot_date);
CREATE INDEX IF NOT EXISTS idx_pr_sub_status       ON pr_slide_submissions(status, revision_count);

-- ============================================================================
-- Analytical Views (Reusable Reporting Layer for BI / SQL Explorer)
-- ============================================================================

-- View 1: Task Delivery & SLA Performance by Department
CREATE VIEW IF NOT EXISTS v_task_sla_by_dept AS
SELECT
  d.dept_code,
  d.dept_name,
  d.color_hex,
  COUNT(t.task_id) AS total_tasks,
  SUM(CASE WHEN t.status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done_tasks,
  SUM(CASE WHEN t.status = 'Đang làm' THEN 1 ELSE 0 END) AS doing_tasks,
  SUM(CASE WHEN t.status = 'Bị chặn' THEN 1 ELSE 0 END) AS blocked_tasks,
  SUM(CASE WHEN t.status NOT IN ('Hoàn thành', 'Hủy') AND t.due_date IS NOT NULL AND t.due_date <> '' AND t.due_date < date('now') THEN 1 ELSE 0 END) AS overdue_tasks,
  ROUND(
    100.0 * SUM(CASE WHEN t.status = 'Hoàn thành' THEN 1 ELSE 0 END) / NULLIF(COUNT(t.task_id), 0),
    1
  ) AS completion_rate_pct
FROM departments d
LEFT JOIN tasks t ON t.dept_code = d.dept_code AND t.status <> 'Hủy'
GROUP BY d.dept_code, d.dept_name, d.color_hex;

-- View 2: Event Budget Planned vs Actual Variance
CREATE VIEW IF NOT EXISTS v_event_budget_variance AS
SELECT
  e.event_id,
  e.event_name,
  e.start_date,
  COUNT(b.budget_id) AS line_items,
  COALESCE(SUM(b.planned_vnd), 0) AS total_planned_vnd,
  COALESCE(SUM(b.actual_vnd), 0) AS total_actual_vnd,
  COALESCE(SUM(b.actual_vnd) - SUM(b.planned_vnd), 0) AS variance_vnd,
  ROUND(
    100.0 * COALESCE(SUM(b.actual_vnd), 0) / NULLIF(SUM(b.planned_vnd), 0),
    1
  ) AS spend_ratio_pct,
  SUM(CASE WHEN b.status IN ('Chờ duyệt', 'Đã mua / Chờ hoàn ứng', 'Đã tạm ứng') THEN 1 ELSE 0 END) AS pending_items
FROM events e
LEFT JOIN event_budget b ON b.event_id = e.event_id
GROUP BY e.event_id, e.event_name, e.start_date;

-- View 3: Member Workload Ranking (Window Function DENSE_RANK)
CREATE VIEW IF NOT EXISTS v_member_workload AS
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

-- View 4: Recruitment Selectivity Funnel
CREATE VIEW IF NOT EXISTS v_recruitment_funnel AS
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

-- View 5: PR Slide Review & Revision Loop Metrics
CREATE VIEW IF NOT EXISTS v_pr_review_efficiency AS
SELECT
  status,
  COUNT(sub_id) AS submission_count,
  ROUND(AVG(revision_count), 2) AS avg_revisions,
  MAX(revision_count) AS max_revisions
FROM pr_slide_submissions
GROUP BY status;

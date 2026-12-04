-- ============================================================================
-- GDG on Campus · HUST — 15 Production BA / DA Analytical SQL Queries
-- Demonstrates: JOIN, LEFT JOIN, GROUP BY, HAVING, CTE, CASE WHEN, COALESCE,
--               Window Functions (DENSE_RANK, SUM OVER, RANK), Subqueries.
-- ============================================================================

-- Q01: Hiệu suất hoàn thành & tỷ lệ trễ hạn theo từng Mảng (Department SLA)
SELECT dept_code, dept_name, total_tasks, done_tasks, doing_tasks, blocked_tasks, overdue_tasks, completion_rate_pct
FROM v_task_sla_by_dept
ORDER BY total_tasks DESC;

-- Q02: Đối soát Dự trù vs Thực chi từng Sự kiện (Budget Variance Analysis)
SELECT event_name, line_items, total_planned_vnd, total_actual_vnd, variance_vnd, spend_ratio_pct, pending_items
FROM v_event_budget_variance
WHERE line_items > 0
ORDER BY total_planned_vnd DESC;

-- Q03: Top thành viên đang gánh nhiều việc mở nhất (Workload Bottleneck — Window Function)
SELECT workload_rank, full_name, dept_code, open_tasks, done_tasks, blocked_tasks, total_assigned
FROM v_member_workload
WHERE total_assigned > 0
ORDER BY workload_rank ASC, full_name ASC
LIMIT 15;

-- Q04: Phễu tuyển thành viên Gen 6.0 & độ cạnh tranh từng Ban (Window SUM OVER)
SELECT generation, dept_name, applications, accepted_members, acceptance_rate_pct, app_share_pct, member_share_pct, sub_teams_note
FROM v_recruitment_funnel
ORDER BY applications DESC;

-- Q05: Danh sách đầu việc đang quá hạn hoặc bị chặn cần Admin gỡ ngay
SELECT
  t.task_id,
  t.title,
  t.dept_code,
  COALESCE(e.event_name, 'Việc chung CLB') AS event_name,
  t.priority,
  t.status,
  t.due_date,
  GROUP_CONCAT(m.full_name, ', ') AS assignees
FROM tasks t
LEFT JOIN events e ON e.event_id = t.event_id
LEFT JOIN task_assignees ta ON ta.task_id = t.task_id
LEFT JOIN members m ON m.member_id = ta.member_id
WHERE t.status NOT IN ('Hoàn thành', 'Hủy')
  AND (t.status = 'Bị chặn' OR (t.due_date IS NOT NULL AND t.due_date <> '' AND t.due_date < date('now')))
GROUP BY t.task_id, t.title, t.dept_code, e.event_name, t.priority, t.status, t.due_date
ORDER BY CASE WHEN t.status = 'Bị chặn' THEN 0 ELSE 1 END, t.due_date ASC;

-- Q06: Tỷ lệ việc đã có link bàn giao kết quả (Deliverable Coverage Rate) theo Mảng
SELECT
  dept_code,
  COUNT(*) AS completed_tasks,
  SUM(CASE WHEN output_url IS NOT NULL AND trim(output_url) <> '' THEN 1 ELSE 0 END) AS with_output_link,
  ROUND(100.0 * SUM(CASE WHEN output_url IS NOT NULL AND trim(output_url) <> '' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 1) AS deliverable_rate_pct
FROM tasks
WHERE status = 'Hoàn thành'
GROUP BY dept_code
ORDER BY deliverable_rate_pct DESC;

-- Q07: Chi phí theo nhóm hạng mục ngân sách (Category Spend Share — Window Function)
WITH cat_totals AS (
  SELECT
    COALESCE(NULLIF(trim(category), ''), 'Khác') AS category,
    COUNT(*) AS items,
    SUM(planned_vnd) AS planned_vnd,
    SUM(actual_vnd) AS actual_vnd
  FROM event_budget
  GROUP BY COALESCE(NULLIF(trim(category), ''), 'Khác')
)
SELECT
  category,
  items,
  planned_vnd,
  actual_vnd,
  ROUND(100.0 * planned_vnd / NULLIF(SUM(planned_vnd) OVER (), 0), 1) AS budget_share_pct
FROM cat_totals
ORDER BY planned_vnd DESC;

-- Q08: Danh sách khoản chi chưa quyết toán / đang chờ hoàn ứng (Cashflow Action List)
SELECT
  e.event_name,
  b.item_name,
  b.category,
  b.planned_vnd,
  b.actual_vnd,
  COALESCE(m.full_name, 'Chưa gán') AS payer_name,
  b.status
FROM event_budget b
JOIN events e ON e.event_id = b.event_id
LEFT JOIN members m ON m.member_id = b.payer_id
WHERE b.status IN ('Chờ duyệt', 'Đã tạm ứng', 'Đã mua / Chờ hoàn ứng')
ORDER BY b.planned_vnd DESC;

-- Q09: Tổng quan sức khỏe từng Sự kiện (Multi-Table CTE Join: Tasks + Timeline + Budget + Risks)
WITH task_agg AS (
  SELECT event_id, COUNT(*) AS total_tasks, SUM(CASE WHEN status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done_tasks
  FROM tasks WHERE status <> 'Hủy' GROUP BY event_id
),
risk_agg AS (
  SELECT event_id, COUNT(*) AS open_risks
  FROM event_risks WHERE status <> 'Đã kiểm soát' GROUP BY event_id
),
budget_agg AS (
  SELECT event_id, SUM(planned_vnd) AS planned_vnd
  FROM event_budget GROUP BY event_id
)
SELECT
  e.event_name,
  e.start_date,
  e.status,
  COALESCE(t.total_tasks, 0) AS total_tasks,
  COALESCE(t.done_tasks, 0) AS done_tasks,
  COALESCE(r.open_risks, 0) AS open_risks,
  COALESCE(b.planned_vnd, 0) AS planned_vnd
FROM events e
LEFT JOIN task_agg t ON t.event_id = e.event_id
LEFT JOIN risk_agg r ON r.event_id = e.event_id
LEFT JOIN budget_agg b ON b.event_id = e.event_id
ORDER BY e.start_date ASC;

-- Q10: Thành viên chưa được giao đầu việc nào (Underutilized Capacity Check — LEFT JOIN + HAVING)
SELECT m.member_id, m.full_name, m.dept_code, m.role
FROM members m
LEFT JOIN task_assignees ta ON ta.member_id = m.member_id
WHERE m.active = 1 AND m.role = 'member'
GROUP BY m.member_id, m.full_name, m.dept_code, m.role
HAVING COUNT(ta.task_id) = 0
ORDER BY m.dept_code, m.full_name;

-- Q11: Phân bố đầu việc theo mức độ ưu tiên & trạng thái (Priority × Status Matrix)
SELECT
  priority,
  COUNT(*) AS total,
  SUM(CASE WHEN status = 'Hoàn thành' THEN 1 ELSE 0 END) AS done,
  SUM(CASE WHEN status = 'Đang làm' THEN 1 ELSE 0 END) AS in_progress,
  SUM(CASE WHEN status = 'Chưa bắt đầu' THEN 1 ELSE 0 END) AS not_started,
  SUM(CASE WHEN status = 'Bị chặn' THEN 1 ELSE 0 END) AS blocked
FROM tasks
WHERE status <> 'Hủy'
GROUP BY priority
ORDER BY CASE priority WHEN 'Cao' THEN 1 WHEN 'Trung bình' THEN 2 ELSE 3 END;

-- Q12: Hiệu quả quy trình duyệt Slide PR (Số vòng sửa trung bình theo trạng thái)
SELECT status, submission_count, avg_revisions, max_revisions
FROM v_pr_review_efficiency
ORDER BY submission_count DESC;

-- Q13: Phễu chuyển đổi đối tác / diễn giả / BGK mảng PR theo trạng thái
SELECT
  status,
  COUNT(*) AS partner_count,
  ROUND(100.0 * COUNT(*) / NULLIF(SUM(COUNT(*)) OVER (), 0), 1) AS share_pct
FROM pr_partners
GROUP BY status
ORDER BY partner_count DESC;

-- Q14: Đầu việc phối hợp nhiều thành viên (Cross-Member Collaboration Tasks — HAVING COUNT > 1)
SELECT
  t.task_id,
  t.title,
  t.dept_code,
  t.status,
  COUNT(ta.member_id) AS assignee_count,
  GROUP_CONCAT(m.full_name, ', ') AS team_members
FROM tasks t
JOIN task_assignees ta ON ta.task_id = t.task_id
JOIN members m ON m.member_id = ta.member_id
GROUP BY t.task_id, t.title, t.dept_code, t.status
HAVING COUNT(ta.member_id) > 1
ORDER BY assignee_count DESC, t.task_id;

-- Q15: Rủi ro sự kiện chưa được kiểm soát (Unmitigated Event Risk Audit)
SELECT
  e.event_name,
  r.area,
  r.description,
  r.likelihood,
  r.impact,
  COALESCE(m.full_name, 'Chưa phân công') AS owner_name,
  r.status
FROM event_risks r
JOIN events e ON e.event_id = r.event_id
LEFT JOIN members m ON m.member_id = r.owner_id
WHERE r.status <> 'Đã kiểm soát'
ORDER BY CASE r.impact WHEN 'Cao' THEN 1 WHEN 'Trung bình' THEN 2 ELSE 3 END, e.start_date;

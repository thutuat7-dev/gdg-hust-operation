# Hướng dẫn kết nối `gdg-hust-operation-3nf.sqlite` vào Power BI Desktop

Hướng dẫn 5 phút để nạp trực tiếp file cơ sở dữ liệu 3NF tải từ nút **`Tải .sqlite`** trên trang [`#analytics`](https://gdg-hust.web.app/#analytics) vào **Power BI Desktop** (phục vụ báo cáo Ban Điều Hành & Portfolio Data Analyst).

---

## Cách 1: Nạp trực tiếp bằng Python Script Connector (Khuyên dùng — không cần cài Driver ODBC)

1. Mở trang [`https://gdg-hust.web.app/#analytics`](https://gdg-hust.web.app/#analytics) bằng tài khoản Admin/Tester → bấm **`Tải .sqlite`** (lưu về ví dụ `C:\Data\gdg-hust-operation-3nf.sqlite`).
2. Mở **Power BI Desktop** → **Get Data** → chọn **Python script**.
3. Dán đoạn script sau (thay đường dẫn file `.sqlite` của bạn):

```python
import sqlite3
import pandas as pd

db_path = r"C:\Data\gdg-hust-operation-3nf.sqlite"
conn = sqlite3.connect(db_path)

# Core 3NF Tables
departments        = pd.read_sql_query("SELECT * FROM departments", conn)
members            = pd.read_sql_query("SELECT * FROM members", conn)
events             = pd.read_sql_query("SELECT * FROM events", conn)
tasks              = pd.read_sql_query("SELECT * FROM tasks", conn)
task_assignees     = pd.read_sql_query("SELECT * FROM task_assignees", conn)
event_budget       = pd.read_sql_query("SELECT * FROM event_budget", conn)
event_risks        = pd.read_sql_query("SELECT * FROM event_risks", conn)
recruitment_funnel = pd.read_sql_query("SELECT * FROM recruitment_funnel", conn)

# Pre-aggregated SQL Views
v_task_sla_by_dept      = pd.read_sql_query("SELECT * FROM v_task_sla_by_dept", conn)
v_event_budget_variance = pd.read_sql_query("SELECT * FROM v_event_budget_variance", conn)
v_member_workload       = pd.read_sql_query("SELECT * FROM v_member_workload", conn)
v_recruitment_funnel    = pd.read_sql_query("SELECT * FROM v_recruitment_funnel", conn)

conn.close()
```

4. Tick chọn các bảng cần thiết → bấm **Load**.

## Cách 2: Nạp file `.csv` nhanh (không cần Python)

1. Trong tab **`SQL Explorer (15 câu)`** trên web, chọn từng truy vấn (`Q01`, `Q02`, `Q03`, `Q04`, `Q07`) → bấm **`Xuất CSV`**.
2. Trong Power BI Desktop → **Get Data → Text/CSV** để nạp trực tiếp các bảng tổng hợp.

---

## Thiết lập Model View (Quan hệ 3NF)

Power BI tự động phát hiện hầu hết khóa ngoại; kiểm tra lại các liên kết `1 → *` sau:
- `departments[dept_code]` `1 → *` `members[dept_code]`, `tasks[dept_code]`, `recruitment_funnel[dept_code]`
- `events[event_id]` `1 → *` `tasks[event_id]`, `event_budget[event_id]`, `event_risks[event_id]`
- `tasks[task_id]` `1 → *` `task_assignees[task_id]`
- `members[member_id]` `1 → *` `task_assignees[member_id]`

---

## 6 DAX Measures chuẩn nghiệp vụ (Copy & Paste)

```dax
-- 1. Tỷ lệ hoàn thành công việc (loại trừ việc đã Hủy)
Completion Rate % =
DIVIDE(
    CALCULATE(COUNTROWS(tasks), tasks[status] = "Hoàn thành"),
    CALCULATE(COUNTROWS(tasks), tasks[status] <> "Hủy"),
    0
)

-- 2. Số đầu việc bị chặn hoặc quá hạn
At-Risk Tasks =
CALCULATE(
    COUNTROWS(tasks),
    tasks[status] <> "Hoàn thành",
    tasks[status] <> "Hủy",
    tasks[status] = "Bị chặn" || (NOT ISBLANK(tasks[due_date]) && tasks[due_date] < FORMAT(TODAY(), "yyyy-MM-dd"))
)

-- 3. Chênh lệch Ngân sách (Thực chi - Dự trù)
Budget Variance VND =
SUM(event_budget[actual_vnd]) - SUM(event_budget[planned_vnd])

-- 4. Tỷ lệ giải ngân so với Dự trù
Budget Spend Ratio % =
DIVIDE(SUM(event_budget[actual_vnd]), SUM(event_budget[planned_vnd]), 0)

-- 5. Tỷ lệ chọn lọc Phễu tuyển Gen 6.0
Acceptance Rate % =
DIVIDE(SUM(recruitment_funnel[accepted_members]), SUM(recruitment_funnel[applications]), 0)

-- 6. Số tiền đang chờ duyệt / chờ hoàn ứng
Pending Settlement VND =
CALCULATE(
    SUM(event_budget[planned_vnd]),
    event_budget[status] IN {"Chờ duyệt", "Đã tạm ứng", "Đã mua / Chờ hoàn ứng"}
)
```

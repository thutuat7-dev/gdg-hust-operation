# GDG on Campus · HUST Operation Hub — Database Architecture & 3NF Design

> Tài liệu thiết kế Cơ sở dữ liệu Quan hệ chuẩn **3NF** và lớp phân tích **SQL OLAP** cho hệ thống vận hành **GDG-HUST Operation**.  
> Tương thích trực tiếp **SQLite 3.40+ (WebAssembly / `node:sqlite`)** và **PostgreSQL 15+**.

---

## 1. Kiến trúc Hybrid OLTP + OLAP

Hệ thống sử dụng mô hình **Dual-Layer Data Architecture** để tối ưu cả tốc độ cộng tác thời gian thực lẫn khả năng phân tích SQL chuyên sâu mà vẫn vận hành **0đ chi phí hạ tầng** trên Firebase Spark:

```mermaid
flowchart LR
  UI["Web App (SPA)<br/>Google Sans · Vanilla JS"] -->|Real-time CRUD| FS["Cloud Firestore (OLTP)<br/>NoSQL Document Sync"]
  FS -->|Live State ETL| WASM["SQLite WebAssembly (OLAP)<br/>11 bảng 3NF · 6 Indexes · 5 Views"]
  WASM --> KPI["Dashboard KPI (#analytics)<br/>SLA · Budget Variance · Funnel"]
  WASM --> EXP["SQL Explorer (Read-Only)<br/>15 Preset Queries + Custom SQL"]
  WASM -->|Export .sqlite / .csv| BI["DBeaver · Power BI · Python · PostgreSQL"]
```

- **Lớp OLTP (Cloud Firestore)**: Đồng bộ tức thì trạng thái công việc, chat phòng họp 3D, thông báo chuông và workbook sự kiện cho 59+ thành viên.
- **Lớp OLAP (In-Browser SQLite WASM — `sql.js 1.10.3`)**: Chuẩn hóa toàn bộ dữ liệu document NoSQL thành **11 bảng quan hệ 3NF**, áp dụng đầy đủ ràng buộc `PRIMARY KEY`, `FOREIGN KEY`, `CHECK`, `UNIQUE`, **6 Composite Indexes** và **5 Analytical Views** ngay trên trình duyệt.
- **Tính di động dữ liệu**: Người dùng có thể tải file nhị phân `gdg-hust-operation-3nf.sqlite` hoặc xuất `.csv` từng truy vấn để nạp thẳng vào **Power BI, Looker Studio, DBeaver, PostgreSQL** hoặc **Python (pandas/duckdb)**.

---

## 2. Sơ đồ Thực thể Liên kết (ERD — 11 Bảng chuẩn 3NF)

```mermaid
erDiagram
  departments ||--o{ members : "belongs_to"
  departments ||--o{ tasks : "owns"
  departments ||--o{ event_timeline : "runs"
  departments ||--o{ recruitment_funnel : "recruits"

  events ||--o{ tasks : "contains"
  events ||--o{ event_timeline : "schedules"
  events ||--o{ event_budget : "budgets"
  events ||--o{ event_risks : "tracks"
  events ||--o{ pr_partners : "invites"
  events ||--o{ pr_slide_submissions : "presents"

  tasks ||--o{ task_assignees : "assigned_via"
  members ||--o{ task_assignees : "executes"

  members ||--o{ event_timeline : "owns_slot"
  members ||--o{ event_budget : "pays_for"
  members ||--o{ event_risks : "mitigates"
  members ||--o{ pr_slide_submissions : "authors"

  departments {
    TEXT dept_code PK
    TEXT dept_name
    TEXT color_hex
  }
  members {
    TEXT member_id PK
    TEXT full_name
    TEXT email UK
    TEXT dept_code FK
    TEXT role
    INTEGER active
  }
  events {
    TEXT event_id PK
    TEXT event_name
    TEXT start_date
    TEXT end_date
    TEXT location
    TEXT status
  }
  tasks {
    TEXT task_id PK
    TEXT title
    TEXT dept_code FK
    TEXT event_id FK
    TEXT priority
    TEXT status
    TEXT audience
    TEXT due_date
    TEXT completed_at
    TEXT doc_url
    TEXT output_url
    TEXT source_tab
  }
  task_assignees {
    TEXT task_id PK,FK
    TEXT member_id PK,FK
    TEXT member_status
  }
  event_timeline {
    TEXT row_id PK
    TEXT event_id FK
    TEXT slot_date
    TEXT slot_time
    TEXT activity
    TEXT dept_code FK
    TEXT owner_id FK
    TEXT status
  }
  event_budget {
    TEXT budget_id PK
    TEXT event_id FK
    TEXT item_name
    TEXT category
    REAL qty
    REAL unit_price
    REAL planned_vnd
    REAL actual_vnd
    TEXT payer_id FK
    TEXT status
  }
  event_risks {
    TEXT risk_id PK
    TEXT event_id FK
    TEXT area
    TEXT description
    TEXT likelihood
    TEXT impact
    TEXT owner_id FK
    TEXT status
  }
  pr_partners {
    TEXT partner_id PK
    TEXT partner_name
    TEXT organization
    TEXT role_type
    TEXT event_id FK
    TEXT status
  }
  pr_slide_submissions {
    TEXT sub_id PK
    TEXT title
    TEXT event_id FK
    TEXT author_id FK
    TEXT template_id
    TEXT status
    INTEGER revision_count
    TEXT submitted_at
  }
  recruitment_funnel {
    TEXT cohort_id PK
    TEXT generation
    TEXT dept_code FK
    INTEGER applications
    INTEGER accepted_members
    TEXT sub_teams_note
  }
```

---

## 3. Chuẩn hóa Dữ liệu (1NF → 2NF → 3NF)

| Dạng chuẩn | Vấn đề gốc trên Document NoSQL | Giải pháp chuẩn hóa trong `db/schema.sql` | Dị thường được loại bỏ |
|---|---|---|---|
| **1NF** (Atomic) | Trường `tasks.assignees` lưu mảng `["u1", "u2"]` và object `progress: { u1: "Đang làm" }`. | Tách thành bảng trung gian M:N `task_assignees(task_id, member_id, member_status)` với khóa chính tổ hợp `(task_id, member_id)`. | Không thể `JOIN`/`GROUP BY` theo thành viên nếu giữ mảng lồng nhau. |
| **2NF** (No Partial Dependency) | Nếu lưu `full_name`, `dept_code` của người nhận ngay trong `task_assignees`, các cột này chỉ phụ thuộc một phần vào `member_id`. | Giữ nguyên `member_status` (phụ thuộc đầy đủ vào cặp `(task_id, member_id)`), còn hồ sơ nhân sự nằm riêng trong `members`. | Loại bỏ **Update Anomaly** khi đổi tên/ban của thành viên. |
| **3NF** (No Transitive Dependency) | Nếu lưu `dept_name` và `color_hex` trong `members` & `tasks`, chúng phụ thuộc bắc cầu qua `dept_code`. | Tách bảng tra cứu `departments(dept_code, dept_name, color_hex)` và tham chiếu bằng `FOREIGN KEY ... ON UPDATE CASCADE`. | Loại bỏ **Insertion/Deletion Anomaly** khi cập nhật tên ban hoặc màu nhận diện. |

### Toàn vẹn tham chiếu & Ràng buộc miền giá trị
- **`ON DELETE CASCADE`**: Xóa một `task` tự động dọn `task_assignees`; xóa một `event` tự động dọn `event_timeline`, `event_budget`, `event_risks`.
- **`ON DELETE SET NULL`**: Xóa một `event` không làm mất các đầu việc chung hoặc hồ sơ đối tác PR (`tasks.event_id`, `pr_partners.event_id`).
- **`CHECK` Constraints**: Chặn dữ liệu rác ngay ở tầng DB (`priority IN ('Cao','Trung bình','Thấp')`, `role IN ('admin','lead','member','tester')`, `accepted_members <= applications`, `planned_vnd >= 0`, `revision_count >= 1`).

---

## 4. Chiến lược Đánh chỉ mục (Composite Indexing)

| Index | Bảng & Cột | Mục đích tối ưu truy vấn |
|---|---|---|
| `idx_tasks_dept_status` | `tasks(dept_code, status)` | Tối ưu `v_task_sla_by_dept` & bộ lọc đầu việc theo Mảng × Trạng thái. |
| `idx_tasks_event_due` | `tasks(event_id, due_date)` | Tăng tốc kiểm tra công việc trễ hạn theo từng sự kiện (Q05, Q09). |
| `idx_assignees_member` | `task_assignees(member_id, member_status)` | Tối ưu `JOIN` bảng M:N cho xếp hạng khối lượng việc `DENSE_RANK` (Q03, Q10). |
| `idx_budget_event_status` | `event_budget(event_id, status)` | Tối ưu đối soát dự trù/thực chi và lọc khoản chờ hoàn ứng (Q02, Q08). |
| `idx_timeline_event` | `event_timeline(event_id, slot_date)` | Truy xuất lịch trình chạy sự kiện theo thứ tự ngày giờ. |
| `idx_pr_sub_status` | `pr_slide_submissions(status, revision_count)` | Tối ưu thống kê số vòng duyệt sửa Slide PR (Q12). |

---

## 5. Lớp Báo cáo: 5 Analytical Views & 15 Truy vấn BA/DA

Tất cả định nghĩa nằm trong [`db/schema.sql`](../db/schema.sql) và [`db/analytics.sql`](../db/analytics.sql), được kiểm thử tự động 100% bằng `node:sqlite` tại [`tests/sql-analytics.test.mjs`](../tests/sql-analytics.test.mjs).

### 5 SQL Views tái sử dụng
1. `v_task_sla_by_dept` — Tỷ lệ hoàn thành, việc bị chặn và quá hạn theo từng Mảng.
2. `v_event_budget_variance` — Đối soát Dự trù vs Thực chi, độ lệch (`variance_vnd`) và tỷ lệ giải ngân (`spend_ratio_pct`).
3. `v_member_workload` — CTE + Window Function `DENSE_RANK() OVER (ORDER BY open_tasks DESC, total_assigned DESC)` phát hiện quá tải nhân sự.
4. `v_recruitment_funnel` — Window Function `SUM() OVER (PARTITION BY generation)` tính tỷ lệ chọn lọc & cơ cấu phễu tuyển Gen 6.0 (`387 → 59`).
5. `v_pr_review_efficiency` — Thống kê số vòng duyệt sửa trung bình/lớn nhất của quy trình PR Slide Studio.

### 15 Truy vấn Phân tích (Q01–Q15)
- **Vận hành & SLA**: Q01 (SLA theo Mảng), Q05 (Quá hạn & Bị chặn — Multi-JOIN + `GROUP_CONCAT`), Q06 (Tỷ lệ nộp link kết quả), Q11 (Ma trận Ưu tiên × Trạng thái).
- **Tài chính & Ngân sách**: Q02 (Dự trù vs Thực chi), Q07 (Cơ cấu chi theo nhóm — CTE + `SUM OVER`), Q08 (Danh sách khoản chờ hoàn ứng).
- **Nhân sự & Tuyển dụng**: Q03 (Workload Bottleneck — `DENSE_RANK`), Q04 (Phễu tuyển Gen 6.0 `387 → 59`), Q10 (Thành viên chưa giao việc — `LEFT JOIN` + `HAVING COUNT = 0`), Q14 (Đầu việc phối hợp đa thành viên — `HAVING COUNT > 1`).
- **Quản trị Sự kiện & PR**: Q09 (Sức khỏe Sự kiện — 3-CTE Join), Q12 (Hiệu quả duyệt Slide PR), Q13 (Phễu đối tác PR CRM), Q15 (Kiểm toán rủi ro chưa kiểm soát).

---

## 6. Kiểm thử tự động

Chạy toàn bộ bộ test (bao gồm kiểm chứng 11 bảng, 6 index, 5 view, vi phạm khóa ngoại, `ON DELETE CASCADE`, `CHECK` constraints và kết quả chính xác của cả 15 câu SQL):

```bash
npm run test:sql
# Hoặc chạy toàn bộ test của dự án:
npm test
```

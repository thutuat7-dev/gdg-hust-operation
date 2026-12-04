# GDG-HUST · Operation Hub (Nhiệm kỳ 2026–2027)

Không gian vận hành số nội bộ dành cho **Ban Điều Hành (Inno / Admin)** và **Thành viên Ban Operation Gen 6** (Event · HR · PR · Inno) của **Google Developer Groups on Campus · Đại học Bách khoa Hà Nội (HUST)**.

- Web chính: https://gdg-hust.web.app
- Trang phân tích SQL 3NF trực tiếp (Admin/Tester): https://gdg-hust.web.app/#analytics
- Thiết kế CSDL 3NF, sơ đồ ERD & 15 truy vấn SQL BA/DA: [docs/DATABASE-DESIGN.md](docs/DATABASE-DESIGN.md) · [db/schema.sql](db/schema.sql) · [db/analytics.sql](db/analytics.sql)
- Python EDA Notebook & Power BI / DAX Guide: [analytics/club_eda.ipynb](analytics/club_eda.ipynb) · [analytics/POWERBI-GUIDE.md](analytics/POWERBI-GUIDE.md)
- Bàn giao cho chat hoặc công cụ AI khác: [docs/HANDOFF.md](docs/HANDOFF.md) và [docs/MEETING-HANDOFF.md](docs/MEETING-HANDOFF.md)
- Cấu trúc web giải thích đầy đủ (thư mục, từng file, database, luồng dữ liệu, rủi ro): [docs/CAU-TRUC-WEB.md](docs/CAU-TRUC-WEB.md)
- Cấu trúc mã nguồn chi tiết: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Data Analytics & 3NF SQL Layer (SQLite WASM · Python · Power BI)

Hệ thống vận hành theo kiến trúc **Hybrid OLTP–OLAP**: dữ liệu cộng tác thời gian thực trên **Cloud Firestore** được chuẩn hóa qua pipeline ETL ngay trên trình duyệt bằng **SQLite WebAssembly (`sql.js`)** thành **11 bảng chuẩn 3NF**, **6 Composite Indexes**, **5 SQL Views** và **15 truy vấn phân tích BA/DA** (`CTE`, `DENSE_RANK`, `SUM OVER`, `Multi-JOIN`), hỗ trợ tải trực tiếp file nhị phân `gdg-hust-operation-3nf.sqlite` hoặc `.csv` để nạp vào **Python (`sqlite3` + `pandas` + `plotly`)** và **Power BI**.

![GDG-HUST Operation Executive BI Dashboard](analytics/charts/04_executive_summary_dashboard.png)

<details>
<summary><b>Xem thêm 3 biểu đồ phân tích chuyên sâu (Phễu Gen 6.0 · Ngân sách HK1 · SLA & Tải công việc)</b></summary>

### 1. Phễu tuyển thành viên Gen 6.0 (`387 → 59`, `v_recruitment_funnel`)
![Phễu tuyển Gen 6.0](analytics/charts/01_recruitment_funnel_gen6.png)

### 2. Đối soát Dự trù vs Thực chi & Cơ cấu Hạng mục HK1 (`v_event_budget_variance` & Q07)
![Ngân sách sự kiện HK1](analytics/charts/02_event_budget_variance.png)

### 3. Hiệu suất SLA theo Mảng & Xếp hạng Khối lượng việc (`DENSE_RANK`)
![SLA và tải công việc](analytics/charts/03_operations_sla_workload.png)

</details>

### Tái tạo báo cáo Python từ file `.sqlite` tải trên web
```bash
# Tạo CSDL mẫu 3NF zero-PII (hoặc thay bằng file tải từ nút "Tải .sqlite" tại #analytics)
python3 analytics/build_sample_db.py
python3 analytics/generate_report.py --db analytics/data/gdg-hust-operation-3nf.sqlite

# Chạy toàn bộ bộ kiểm thử tự động (PR Slide parser + 3NF SQL integrity & 15 queries)
npm test
```

## Cấu trúc thư mục

```text
gdg-hust-operation/
├── public/                 # Toàn bộ những gì Firebase Hosting phục vụ (web tĩnh, không cần build)
│   ├── index.html          # Trang duy nhất: nạp CSS, thư viện và các module JS theo thứ tự
│   ├── css/                # base · sheets · office-pinboard · meeting · workflow-night
│   ├── js/
│   │   ├── app.js          # Router, đăng nhập, Việc của tôi, Hộp thư Web, quản trị thành viên
│   │   ├── core/           # Dữ liệu mặc định, đồng bộ Firebase, tiện ích dùng chung
│   │   ├── meeting/        # Họp trong Office: Daily (SFU), P2P (WebRTC + TURN), giao diện họp
│   │   ├── office/         # Văn phòng ảo 2D isometric và khung cảnh bên ngoài
│   │   ├── sheets/         # Sổ hồ sơ sự kiện, HR, PR, PR Slide Studio (22 bố cục), kho tài liệu
│   │   ├── admin/          # Quỹ CLB & SQL Analytics 3NF (#analytics)
│   │   └── ui/             # Icon và minh họa pixel
│   ├── assets/             # Logo, sprite nhân vật, vật phẩm, dữ liệu 3D
│   └── vendor/             # Thư viện bên thứ ba đóng gói sẵn (Firebase, GSAP/Three, Daily, sql.js WASM)
├── db/                     # Schema chuẩn 3NF (11 bảng, 6 index, 5 views) & 15 truy vấn SQL BA/DA
├── analytics/              # Python EDA Notebook (.ipynb), pipeline tạo chart, Power BI/DAX guide & charts
├── firebase/               # Luật bảo mật và chỉ mục Cloud Firestore
├── apps-script/masterplan/ # Google Apps Script đồng bộ Masterplan (triển khai riêng)
├── tests/                  # Unit tests tự động (node:test + node:sqlite) & trang thử cục bộ
├── docs/                   # Thiết kế CSDL 3NF, bàn giao, kiến trúc
├── firebase.json           # Cấu hình Hosting (3 site) + Firestore
└── package.json            # Lệnh serve / test / deploy
```

## Chạy cục bộ

```bash
npm run serve
```

Mở http://localhost:4173 để xem web. Các trang thử nằm ở http://localhost:4173/tests/... khi chạy `npm run serve:repo`.

## Triển khai

```bash
npm run deploy
```

Lệnh này đưa thư mục `public/` lên site `gdg-hust`. Luật Firestore triển khai riêng bằng `npm run deploy:rules`. Khi sửa JS/CSS, tăng số `?v=` của file đó trong `public/index.html` để trình duyệt tải bản mới.

## Họp trong Office

Office là phòng họp: ai đang ở trong Office bấm 🎙 ở thanh dưới thì mọi người khác trong Office đều nghe. 🖥 đưa màn hình lên bảng logo GDG trên tường, người khác bấm vào bảng để xem.

- Khi admin đã lưu link phòng Daily trong bảng 📶, web họp qua máy chủ Daily (tới 20 người nói cùng lúc). Mã ở `public/js/meeting/daily-room.js`.
- Nếu chưa có phòng Daily, Daily báo lỗi, hoặc đã hết phút miễn phí trong tháng, web dùng kết nối trực tiếp WebRTC qua TURN của Metered (`public/js/meeting/live-room.js`). TURN cấu hình bằng thẻ meta `gdg-turn-credentials-url` hoặc `gdg-ice-servers` trong `public/index.html`.
- Bộ đếm phút Daily lưu ở `/op_usage`. Đến 8.000 phút web báo admin, đến 9.500 phút web tự dừng Daily để không phát sinh phí.
- Giao diện họp và bảng 📶 (chỉ admin) ở `public/js/meeting/office-meeting.js`. Tín hiệu kết nối và bộ đếm nằm trong `public/js/core/firebase-sync.js`.

Trình duyệt chỉ phát âm thanh sau lần chạm đầu tiên vào trang. Khi có người nói mà bạn chưa nghe, thanh dưới hiện nút 🔊.

Mục **Thành viên** có soạn email hàng loạt cho danh sách đang lọc hoặc nhóm mới được giao việc. Thư mời họp dùng cùng trình soạn.

# GDG-HUST · Operation Hub (Nhiệm kỳ 2026–2027)

Web quản trị nội bộ dành riêng cho **2 Trưởng ban Operation (Admin)** và **10 thành viên Operation Gen 6** (HR · PR · Event) của **Google Developer Groups on Campus · Đại học Bách khoa Hà Nội**.

## Tính năng chính
- **Đăng nhập Google theo Gmail cá nhân** giới hạn đúng 12 tài khoản (2 Admin + 10 Gen 6).
- **Cá nhân hóa hoàn toàn theo mảng**:
  - **Admin (Trưởng ban Operation)**: Tổng quan điều hành, giao việc (Lưới thẻ / Kanban 4 cột), gửi nhắc việc qua Gmail + thông báo trong app, và **khóa / cấm thành viên truy cập** các sự kiện đã hoàn thành, cột KeepTrack đã chốt, biên bản họp, hoặc chỉnh sửa Sheet.
  - **Mảng HR**: Tổng quan riêng tone xanh lá, **Bảng KeepTrack 117 thành viên toàn CLB** (tick cmt bài, điểm danh họp, tiền áo, thêm cột mới, lọc chưa tick, xuất CSV), và Việc HR của tôi + Ghi chú cá nhân.
  - **Mảng PR**: Tổng quan riêng tone đỏ san hô, **Sheet BGK · Mentor · Khách mời & Support theo sự kiện**, **Biên bản & Báo cáo Cuộc họp CLB** (nằm riêng trong mảng PR, hỗ trợ copy báo cáo sau họp & chuyển Action Items thành Task), và Việc PR của tôi.
  - **Mảng Event**: Tổng quan riêng tone xanh dương, **Mini-Sheet dựng sẵn cho từng sự kiện** (Timeline, Dự trù tài chính tự tính, Ma trận rủi ro, Checklist hậu cần, BGK & Mentor), xuất CSV.

## Chạy cục bộ
Mở trực tiếp `index.html` hoặc chạy:
```bash
python3 -m http.server 4173
```

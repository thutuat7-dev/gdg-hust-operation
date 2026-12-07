# Bàn giao dự án GDG-HUST Operation

Cập nhật ngày 30/11/2026. Dùng thư mục mã nguồn này làm đầu vào cho chat mới. Cấu trúc thư mục xem `docs/ARCHITECTURE.md`. Đây là bản làm việc đang chứa các thay đổi mới nhất của phiên này, kể cả thay đổi chưa commit.

## Mở và chạy

- Web chính: [GDG-HUST Operation](https://gdg-hust.web.app/#home).
- Git remote: [thutuat7-dev/gdg-hust-operation](https://github.com/thutuat7-dev/gdg-hust-operation).
- App HTML/CSS/JavaScript tĩnh, không cần build. Chạy `npm run serve` rồi mở `http://localhost:4173`.
- Cấu hình Firebase trong mã nguồn trỏ tới project thật `gdg-hust-operation`. Khi thử thao tác ghi, dùng dữ liệu giả lập hoặc project Firebase riêng. Không dùng Event thật để thử gửi thông báo.
- Khi người dùng yêu cầu đưa lên web chính, triển khai riêng Hosting bằng `npm run deploy`. Cập nhật tham số phiên bản asset trong `public/index.html` khi sửa JS/CSS. Apps Script có quy trình cập nhật riêng.

## Khi sửa tiếp

| Phần | File và hành vi đang dùng |
| --- | --- |
| Hồ sơ Event và bảng | `public/js/sheets/sheets-events.js`, `public/js/sheets/sheets-shared.js`, `public/css/sheets.css`. Chọn vùng để hiện Gộp/Tách. Ô trống có thể nhận giá trị duy nhất trong vùng trước khi gộp. Hỗ trợ nhiều link đính kèm và gỡ từng link. |
| Phân công | `public/js/app.js`, `public/js/core/hub-features.js`. **Xác nhận kế hoạch** có thể yêu cầu đồng bộ lại ngay ở lượt kế tiếp, mà vẫn giữ luồng tự đồng bộ. **Gửi thông báo giao việc** là hành động riêng, gửi phân công mới. Event đang khóa giữ thông báo đã duyệt tới khi mở khóa. |
| Masterplan | `apps-script/masterplan/Code.gs` và `appsscript.json`. Lịch Apps Script chạy mỗi phút và tự tạo hoặc cập nhật Masterplan cho mọi Event đã mở khóa, kể cả khi chưa bấm xác nhận. Event đang khóa chờ mở khóa. File đã có dùng lại theo ID, hỗ trợ thư mục gốc Gen 06 và thư mục con. Event mới có link thư mục con hợp lệ thì tạo file ở đó. Checklist dùng chung một tab cho ba giai đoạn. Đồng bộ hai chiều áp dụng cho các ô nội dung hỗ trợ. Đổi người phụ trách, thêm/xóa dòng và cấu trúc cột thực hiện trên web. Xung đột cùng ô báo trong tab Tổng quan. |
| Lấy từ Masterplan | `public/js/sheets/masterplan-import.js`. Nút cho admin trong hồ sơ Event: đọc file Google Sheet (chia sẻ bằng link, quyền Người xem) dạng .xlsx, khớp cột theo tên, cho xem trước rồi ghi lên web. Dùng khi nhóm sửa thẳng trên file. Apps Script bỏ qua file chia sẻ bằng link. Kiểm thử: `npm run test:masterplan`. |
| Quỹ CLB | `public/js/admin/fund-admin.js`. Trang admin đọc số dư từ sổ gốc bằng quyền Google Sheets chỉ đọc. Xin quyền bằng nút Kết nối sổ quỹ. |
| Văn phòng | `public/js/office/office.js`, `public/js/office/office-world.js`, `public/css/office-pinboard.css`. Nhân vật ngồi bàn khi rời Tổng quan và giữ trạng thái theo phiên. Màn hình sáng khi có người ngồi. Máy tính mở desktop GDG. Điều hòa, đèn, rèm, thời tiết và tưới cây có trạng thái dùng chung. |

Mẫu trình bày Masterplan dùng bốn màu Google, Roboto, màu phân biệt từng tab, chữ xuống dòng và cột vừa nội dung. Chỉ gộp nhãn nhóm liền nhau khi dữ liệu khớp.

## Tài nguyên đang chạy

- [Thư mục Drive Gen 06](https://drive.google.com/drive/folders/1Qm6inoI-8UG-RBT2ASxG2gi3eB5E9sqA).
- [Masterplan Kiện toàn + Sinh nhật CLB](https://docs.google.com/spreadsheets/d/1DuoCpK5rWeEdKOt0PwccsLjWC1mlv2H9byIJl4EPOWc/edit).
- [Dự án Apps Script](https://script.google.com/home/projects/1cq9Mpk0KkLIU2lgORlPwt4t3yGi1yF0-4Z0qvfDlFYXb_cbbQ7FQFsvM/edit). Quyền và lịch chạy nằm trên tài khoản Google đã thiết lập. Firebase Hosting deploy không cập nhật mã tại đây.
- Lượt chạy Apps Script với file Kiện toàn nằm trong thư mục con đã thành công. Tạo file mới vào thư mục con và xử lý xung đột hai chiều đã có kiểm thử mô phỏng. Chưa xác minh luồng Sheet → web bằng cách sửa dữ liệu thật.

## Câu mở đầu cho chat mới

> Đây là thư mục dự án GDG-HUST Operation. Đọc README.md và docs/HANDOFF.md, sau đó kiểm tra code liên quan. Giữ luồng xác nhận kế hoạch tách khỏi gửi thông báo. Việc cần làm tiếp: …

## Quy tắc cho thành viên

- Timeline chung hiển thị cả Event khóa đã qua và sắp tới. Thành viên chỉ thấy thông tin lịch của Event khóa. Hồ sơ và thông báo giao việc vẫn tuân theo khóa Event.
- Link tài liệu mùa trước và thao tác tạo kế hoạch từ mẫu chỉ hiện cho admin trong web. Bộ xuất Masterplan lọc link tham khảo mùa trước khỏi bản dùng chung. Giữ file gốc của mùa trước và quyền Drive hiện tại.
- Hướng dẫn Office tự mở cho người mới. Nút **Tôi hiểu rồi** ở bước cuối mới đánh dấu hoàn thành. Đóng bằng **✕** thì lần mở trang sau vẫn được mời xem lại.

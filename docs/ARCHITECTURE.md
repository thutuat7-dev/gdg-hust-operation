# Kiến trúc mã nguồn

Web là trang tĩnh HTML/CSS/JS, không có bước build. Mỗi file JS là một IIFE và chỉ mở ra một biến toàn cục `window.GDG_*`. `public/index.html` nạp các file theo thứ tự phụ thuộc: một module chỉ dùng biến của các file nạp trước nó.

## public/js

| Thư mục | File | Biến toàn cục | Việc chính |
| --- | --- | --- | --- |
| `core/` | `members.js`, `data.js` | `GDG_MEMBERS`, `GDG_DATA` | Khung thành viên (không chứa dữ liệu cá nhân), hằng số, mẫu Sổ sự kiện |
| | `hub-features.js` | `GDG_FEATURES` | Công tắc đèn, chat trong ngày, Báo vướng, soạn email |
| | `event-plan.js` | `GDG_EVENT_PLAN` | Mẫu kế hoạch Event |
| | `firebase-sync.js` | `GDG_CLOUD` | Đăng nhập, đồng bộ `/op_slices` (merge 3 chiều), hiện diện `/op_presence`, tín hiệu họp `/op_rtc`, bộ đếm phút Daily `/op_usage`; chọn đường truyền họp Daily hay P2P |
| `meeting/` | `daily-room.js` | `GDG_DAILY_ROOM` | Họp qua máy chủ Daily (SFU), chỉ vào phòng khi có người nói |
| | `live-room.js` | `GDG_LIVE_ROOM` | Họp P2P WebRTC (dự phòng), TURN Metered |
| | `office-meeting.js` | `GDG_OFFICE_MEETING` | Nút họp trên thanh dưới, xem màn hình chiếu, bảng 📶 (admin) |
| `office/` | `office-world.js` | `GDG_OFFICE_WORLD` | Khung cảnh bên ngoài, quán cà phê |
| | `office.js` | `GDG_OFFICE` | Văn phòng isometric: bàn, nhân vật, chat, bắt tay / đấm nhau |
| `sheets/` | `sheets-shared.js`, `sheets-events.js`, `sheets-hr-pr-vault.js` | `GDG_SHEETS_CORE`, `GDG_SHEETS` | Bảng tính, hồ sơ Event, HR, PR, kho Drive |
| `admin/` | `fund-admin.js` | `GDG_FUND_ADMIN` | Quỹ CLB (đọc sổ gốc Google Sheets) |
| `ui/` | `illustrations.js` | `GDG_ART` | Icon SVG, minh họa pixel |
| (gốc `js/`) | `app.js` | — | Router, đăng nhập, Việc của tôi, Hộp thư Web, quản trị; nạp cuối cùng |

## public/css

| File | Phạm vi |
| --- | --- |
| `base.css` | Token màu, chữ, header, nút, modal |
| `sheets.css` | Bảng tính và hồ sơ Event |
| `office-pinboard.css` | Văn phòng, bảng ghim, Hộp thư Web, thanh dưới |
| `meeting.css` | Họp: nút mic/chiếu, xem màn hình, bảng 📶, đồng hồ phút Daily |
| `workflow-night.css` | Việc của tôi, chế độ tắt điện |

## Dữ liệu Firestore

`firebase/firestore.rules` mô tả từng collection: `op_allowlist` (danh sách được vào), `op_slices` (dữ liệu chung, chia theo slice), `op_presence` (ai đang ở Office), `op_rtc` (tín hiệu họp, tự dọn sau 2 giờ), `op_usage` (phút Daily theo tháng, chỉ tăng).

## Quy ước khi sửa

- Thêm file JS mới: đặt vào thư mục đúng khu vực, thêm thẻ `<script>` vào `public/index.html` đúng thứ tự phụ thuộc.
- Sửa JS/CSS nào thì tăng `?v=` của file đó trong `public/index.html`.
- Thử giao diện văn phòng không cần đăng nhập: `npm run serve:repo` rồi mở `/tests/office-fx-test.html`. Trang này dùng người giả, không ghi gì lên cloud.
- Thử engine P2P: `/tests/live-room-test.html`.

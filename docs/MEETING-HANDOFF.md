# Bàn giao GDG-HUST Operation

Cập nhật 01/12/2026. Đây là điểm bắt đầu cho chat mới. Ưu tiên lệnh mới nhất của người dùng.

## Project đang dùng

- Mã thực tế nằm trong thư mục `gdg-hust-operation` bên trong project Codex `web operation`. Dùng working tree hiện tại. Kiểm tra `git status` và giữ các chỉnh sửa đang có.
- Web chính https://gdg-hust.web.app/ · Firebase project `gdg-hust-operation` · Hosting site `gdg-hust`. Chạy tại thư mục mã nguồn. Lệnh triển khai hosting là `npm run fb -- deploy --only hosting:gdg-hust --project gdg-hust-operation`. Nếu sửa JS/CSS, kiểm tra số phiên bản của đường dẫn trong `public/index.html`. Không suy ra rằng ZIP hay bản sao ở thư mục khác mới bằng working tree này.
- Đây là ứng dụng HTML/CSS/JS tĩnh. Điều hướng và luồng task ở `public/js/app.js`. Hồ sơ Event và các bảng ở `public/js/sheets/sheets-events.js`. Bộ chọn người nằm trong `public/js/sheets/sheets-shared.js`. Lưu và nhận dữ liệu Firestore ở `public/js/core/firebase-sync.js`. Apps Script Masterplan nằm trong `apps-script/masterplan/Code.gs`; triển khai hosting không cập nhật Apps Script.

## Việc còn mở

Người dùng báo **giao việc/chọn người vẫn phải bấm hai lần** sau bản sửa v87. Yêu cầu kiểm tra toàn bộ luồng. Vị trí gần nhất là [Phân công on-site của Kiện toàn + Sinh nhật](https://gdg-hust.web.app/#event/hk1-40/onsite), trước đó là Checklist cùng Event. Chưa xác định chính xác là lần bấm mở ô chọn, lần bấm vào tên hay nút gửi; hãy tái hiện cả ba đường đi. Yêu cầu trước đó cũng nói dữ liệu cập nhật chậm.

- Bản v87 đã cập nhật dấu chọn tại chỗ, hoãn áp dụng snapshot bảng khi đang tương tác và bỏ lần vẽ lại do máy chủ xác nhận đúng dữ liệu vừa lưu. Kiểm tra mô phỏng từng qua, nhưng người dùng vẫn gặp lỗi. Cần kiểm tra trên trình duyệt với thao tác thật và xác minh bản lưu sau khi tải lại. Dùng dữ liệu thử để tránh thay đổi phân công thật hoặc gửi thông báo cho thành viên.
- Phân biệt chọn người (lưu nháp), **Xác nhận kế hoạch** (cập nhật Masterplan) và **Gửi thông báo giao việc** (chỉ gửi khi người dùng chủ động bấm). Event khóa vẫn hiện trên Timeline chung, nhưng thành viên không mở hồ sơ và không nhận thông báo giao việc đến lúc mở khóa.
- Bảng Event có dấu × để ẩn cột mặc định hoặc xóa cột tự thêm. Giữ tính năng gộp ô, kéo thứ tự/cỡ cột, và các bảng đang có. Trang Việc của tôi dùng giao diện task cá nhân, Timeline nằm trong Event.

## Họp trong Office (đã deploy, đã commit)

- Office là phòng họp: thanh dưới có 🎙 mic, 🖥 chiếu màn hình; bấm bảng logo GDG trên tường để xem màn hình đang chiếu. Tab Phòng họp/Jitsi cũ đã gỡ.
- Hai đường truyền: **Daily (SFU)** khi admin đã lưu link phòng trong bảng 📶 (`adminLinks.dailyRoomUrl`), dùng cho họp tới 20 người; nếu Daily lỗi tài khoản/phòng hoặc hết phút miễn phí thì tự về **P2P + TURN Metered** (`public/js/meeting/live-room.js`).
- Bộ giữ phút miễn phí: mỗi tab cộng phút vào `/op_usage/{YYYY-MM}_{personId}`; 8.000 phút báo admin, 9.500 phút tự rời Daily. Admin có thể cho vượt trong tháng ở bảng 📶.
- Tab/thiết bị khác của cùng một thành viên không phát tiếng của nhau (tránh vọng).
- Bảng 📶 và mọi thông tin Daily chỉ admin thấy.
- Tương tác nhân vật: 🤝 bắt tay, 🥊 đấm (chỉ người bấm đấm, bên kia bấm 🥊 để đấm lại). Thử cục bộ ở `tests/office-fx-test.html`.
- Thư cần hỗ trợ: admin trả lời ngay trong thư, thành viên nhận thư "[ĐÃ GIẢI ĐÁP]" trong Hộp thư Web.

## Masterplan và tài liệu

Masterplan Kiện toàn + Sinh nhật đã có một lượt nhập Sheet → web, với 9 mốc Timeline, 8 khoản dự trù, 3 rủi ro, 12 mục Checklist, 5 mục on-site và 39 dòng khách mời. Lượt nhập được kiểm tra trên web. Đồng bộ hai chiều của file này còn xung đột do tab/cột/mã dòng trong Sheet đã thay đổi. Nếu sửa tiếp, đọc trạng thái đồng bộ, bảo toàn dữ liệu và bố cục Sheet trước khi ghi. File mùa trước dùng để tham khảo. Kho Drive chung ở `#events/docs`; tài liệu tham khảo theo Event dành cho admin.

# Bàn giao GDG-HUST Operation

Cập nhật 01/12/2026. Đây là điểm bắt đầu cho chat mới. Ưu tiên lệnh mới nhất của người dùng.

## Project đang dùng

- Mã thực tế nằm trong thư mục `gdg-hust-operation` bên trong project Codex `web operation`. Dùng working tree hiện tại. Nhiều thay đổi đã lên Firebase nhưng vẫn chưa commit. Kiểm tra `git status` và giữ các chỉnh sửa đang có.
- Web chính https://gdg-hust.web.app/ · Firebase project `gdg-hust-operation` · Hosting site `gdg-hust`. Chạy tại thư mục mã nguồn. Lệnh triển khai hosting là `npm run fb -- deploy --only hosting:gdg-hust --project gdg-hust-operation`. Nếu sửa JS/CSS, kiểm tra số phiên bản của đường dẫn trong `index.html`. Không suy ra rằng ZIP hay bản sao ở thư mục khác mới bằng working tree này.
- Đây là ứng dụng HTML/CSS/JS tĩnh. Điều hướng và luồng task ở `src/app.js`. Hồ sơ Event và các bảng ở `src/features/sheets-events.js`. Bộ chọn người nằm trong `src/features/sheets-shared.js`. Lưu và nhận dữ liệu Firestore ở `src/core/firebase-sync.js`. Apps Script Masterplan nằm trong `integrations/masterplan/Code.gs`; triển khai hosting không cập nhật Apps Script.

## Việc còn mở

Người dùng báo **giao việc/chọn người vẫn phải bấm hai lần** sau bản sửa v87. Yêu cầu kiểm tra toàn bộ luồng. Vị trí gần nhất là [Phân công on-site của Kiện toàn + Sinh nhật](https://gdg-hust.web.app/#event/hk1-40/onsite), trước đó là Checklist cùng Event. Chưa xác định chính xác là lần bấm mở ô chọn, lần bấm vào tên hay nút gửi; hãy tái hiện cả ba đường đi. Yêu cầu trước đó cũng nói dữ liệu cập nhật chậm.

- Bản v87 đã cập nhật dấu chọn tại chỗ, hoãn áp dụng snapshot bảng khi đang tương tác và bỏ lần vẽ lại do máy chủ xác nhận đúng dữ liệu vừa lưu. Kiểm tra mô phỏng từng qua, nhưng người dùng vẫn gặp lỗi. Cần kiểm tra trên trình duyệt với thao tác thật và xác minh bản lưu sau khi tải lại. Dùng dữ liệu thử để tránh thay đổi phân công thật hoặc gửi thông báo cho thành viên.
- Phân biệt chọn người (lưu nháp), **Xác nhận kế hoạch** (cập nhật Masterplan) và **Gửi thông báo giao việc** (chỉ gửi khi người dùng chủ động bấm). Event khóa vẫn hiện trên Timeline chung, nhưng thành viên không mở hồ sơ và không nhận thông báo giao việc đến lúc mở khóa.
- Bảng Event có dấu × để ẩn cột mặc định hoặc xóa cột tự thêm. Giữ tính năng gộp ô, kéo thứ tự/cỡ cột, và các bảng đang có. Trang Việc của tôi dùng giao diện task cá nhân, Timeline nằm trong Event.

## Họp trong Office (nhánh `feat/office-live-meeting`, đã deploy, chưa commit)

- Đã gỡ tab Phòng họp/Jitsi (`meeting-rooms.js`, route `#rooms`, nút tạo phòng trong biên bản). Office chính là phòng họp: nút **Bật mic** và **Chiếu màn hình** nằm ở thanh dưới. Bấm bảng logo GDG trên tường để xem màn hình đang chiếu. Chi tiết trong README, mục "Họp trong Office".
- Engine mới ở `src/core/live-room.js`: tab có id nhỏ hơn luôn gửi offer, nên không còn xung đột khi hai người bật mic cùng lúc. Bật/tắt mic hay chiếu chỉ thay track, không cần thương lượng lại kết nối. Firestore rules không đổi. Test cục bộ ở `integrations/tests/live-room-test.html`.
- TURN: tài khoản Metered của CLB, app `gdghust` (gói Global 500MB miễn phí, gia hạn hằng tháng; muốn lên 20GB thì thêm thẻ trong dashboard.metered.ca). Link lấy credentials nằm ở meta `gdg-turn-credentials-url` trong `index.html`. Đã deploy và đã kiểm tra relay hoạt động.
- Còn mở: chưa thử mic/chiếu màn hình giữa hai tài khoản thật trên Chrome. Trình duyệt nhúng của app Claude chặn mic và quay màn hình, nên phải thử bằng Chrome thật.
- Sửa đồng bộ: mọi slice ghi bằng transaction gộp 3 chiều kèm thử lại; Hoàn tác chỉ đảo thao tác của mình, không còn ghi đè cả cloud; không vẽ lại trang giữa lúc nhấn và thả chuột ở bất kỳ đâu; bản cập nhật bị hoãn khi đang gõ sẽ được vẽ lại ngay khi người dùng gõ xong.

## Masterplan và tài liệu

Masterplan Kiện toàn + Sinh nhật đã có một lượt nhập Sheet → web, với 9 mốc Timeline, 8 khoản dự trù, 3 rủi ro, 12 mục Checklist, 5 mục on-site và 39 dòng khách mời. Lượt nhập được kiểm tra trên web. Đồng bộ hai chiều của file này còn xung đột do tab/cột/mã dòng trong Sheet đã thay đổi. Nếu sửa tiếp, đọc trạng thái đồng bộ, bảo toàn dữ liệu và bố cục Sheet trước khi ghi. File mùa trước dùng để tham khảo. Kho Drive chung ở `#events/docs`; tài liệu tham khảo theo Event dành cho admin.

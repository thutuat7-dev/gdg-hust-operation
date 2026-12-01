# GDG-HUST · Operation Hub (Nhiệm kỳ 2026–2027)

Không gian vận hành số nội bộ dành cho **Ban Điều Hành (Inno / Admin)** và **Thành viên Ban Operation Gen 6** (Event · HR · PR · Inno) của **Google Developer Groups on Campus · Đại học Bách khoa Hà Nội (HUST)**.

**Tiếp tục bằng chat hoặc công cụ AI khác:** đọc [Bàn giao dự án](integrations/HANDOFF.md).

## Cấu trúc mã nguồn (Modular Feature Architecture)

```text
gdg-hust-operation/
├── index.html                        # Entry shell gọn nhẹ (~5 KB, không nhúng code gộp)
├── styles/
│   ├── base.css                      # Design tokens, typography, header, buttons & modals
│   ├── sheets.css                    # Sổ sự kiện, bảng tính, cột tùy biến & tủ hồ sơ Drive
│   ├── office-pinboard.css           # Phòng làm việc 2D Isometric, Bảng ghim gỗ bần & Hộp thư Web
│   └── workflow-night.css            # Luồng Việc của tôi, Soạn mail theo ngày, Chat hôm nay & Chế độ Tắt điện
├── src/
│   ├── core/
│   │   ├── members.js                # Khởi tạo khung thành viên (Zero-PII trên frontend)
│   │   ├── data.js                   # Hằng số mảng, trạng thái & mẫu Sổ sự kiện mặc định
│   │   ├── firebase-sync.js          # Đồng bộ thời gian thực Firebase Auth + Cloud Firestore
│   │   └── hub-features.js           # Công tắc điện, Lịch sử chat tự xóa qua ngày, Báo vướng & Soạn Email tổng hợp
│   ├── ui/
│   │   └── illustrations.js          # Bộ icon SVG & minh họa Pixel CLB
│   ├── features/
│   │   ├── sheets-shared.js          # Bộ chọn thành viên, đính kèm file & Engine "+ Thêm cột" tùy biến
│   │   ├── sheets-events.js          # Sổ Hồ Sơ Sự Kiện 7 phân hệ (Tổng quan, Drive, Timeline, Dự trù, Rủi ro, Checklist, Khách mời)
│   │   ├── sheets-hr-pr-vault.js     # Sổ tổng "GDG-HUST folder", Bảng HR KeepTrack, Đối ngoại PR & Biên bản họp
│   │   └── office.js                 # Phòng làm việc ảo 2D + Đèn bàn chế độ tối + Hộp chat trong ngày
│   └── app.js                        # Bộ định tuyến (Router), đồng bộ 2 chiều Sự kiện ↔ Việc của tôi & Quản trị Thành viên
├── assets/                           # Logo GDG-HUST & bộ sprite nhân vật/vật phẩm CLB
├── vendor/                           # Thư viện runtime (Firebase SDK & GSAP)
├── firebase.json                     # Cấu hình triển khai Firebase Hosting đa tên miền
└── firestore.rules                   # Quy tắc bảo mật Whitelist RBAC trên Cloud Firestore
```

## Chạy cục bộ

```bash
python3 -m http.server 4173
# Mở http://localhost:4173
```

## Họp trong Office

Office là phòng họp: ai đang ở trong Office bấm **Bật mic** ở thanh dưới thì mọi người khác trong Office đều nghe. **Chiếu màn hình** đưa màn hình lên bảng logo GDG trên tường. Người khác bấm vào bảng để xem, và chỉ người đang xem mới nhận luồng hình. Mã nằm ở `src/core/live-room.js` (kết nối WebRTC), `src/core/firebase-sync.js` (tín hiệu qua `/op_rtc`) và `src/features/office-meeting.js` (giao diện). Trang `integrations/tests/live-room-test.html` chạy thử engine cục bộ.

Kết nối trực tiếp chỉ dùng STUN, nên thường hỏng khi hai người ở hai mạng khác nhau (4G, Wi-Fi trường). Cần một máy chủ TURN để chuyển tiếp. Điền **một** trong hai thẻ meta trong `index.html`:

- `gdg-turn-credentials-url`: địa chỉ HTTPS trả về mảng `iceServers`, ví dụ API credentials của Metered (`https://<app>.metered.live/api/v1/turn/credentials?apiKey=<key>`).
- `gdg-ice-servers`: mảng JSON RTCIceServer viết thẳng, ví dụ `[{"urls":"turn:turn.example.com:3478","username":"u","credential":"p"}]`.

Trình duyệt chỉ phát âm thanh sau lần chạm đầu tiên vào trang. Khi có người nói mà bạn chưa nghe, thanh dưới hiện nút **Bấm để nghe**.

Mục **Thành viên** có soạn email hàng loạt cho danh sách đang lọc hoặc nhóm mới được giao việc. Thư mời họp dùng cùng trình soạn. Gmail điền người nhận vào Bcc và người soạn bấm Gửi trong Gmail.

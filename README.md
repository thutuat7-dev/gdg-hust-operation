# GDG-HUST · Operation Hub (Nhiệm kỳ 2026–2027)

Không gian vận hành số nội bộ dành cho **Ban Điều Hành (Inno / Admin)** và **Thành viên Ban Operation Gen 6** (Event · HR · PR · Inno) của **Google Developer Groups on Campus · Đại học Bách khoa Hà Nội (HUST)**.

- Web chính: https://gdg-hust.web.app
- Bàn giao cho chat hoặc công cụ AI khác: [docs/HANDOFF.md](docs/HANDOFF.md) và [docs/MEETING-HANDOFF.md](docs/MEETING-HANDOFF.md)
- Cấu trúc mã nguồn chi tiết: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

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
│   │   ├── sheets/         # Sổ hồ sơ sự kiện, HR, PR, kho tài liệu
│   │   ├── admin/          # Quỹ CLB
│   │   └── ui/             # Icon và minh họa pixel
│   ├── assets/             # Logo, sprite nhân vật, vật phẩm, dữ liệu 3D
│   └── vendor/             # Thư viện bên thứ ba đóng gói sẵn (Firebase, GSAP/Three, Daily)
├── firebase/               # Luật bảo mật và chỉ mục Cloud Firestore
├── apps-script/masterplan/ # Google Apps Script đồng bộ Masterplan (triển khai riêng)
├── tests/                  # Trang thử chạy cục bộ (không lên Hosting)
├── docs/                   # Bàn giao, kiến trúc
├── firebase.json           # Cấu hình Hosting (3 site) + Firestore
└── package.json            # Lệnh serve / deploy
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

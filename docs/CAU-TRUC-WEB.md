# Cấu trúc web GDG-HUST Operation

Tài liệu này giải thích web CLB được dựng thế nào, từ thư mục, từng file, dữ liệu, đến cách các phần nói chuyện với nhau. Viết cho người không chuyên: đọc từ trên xuống là hiểu được toàn bộ.

Cập nhật: 03/12/2026, theo mã nguồn trên nhánh `feat/office-live-meeting` (giống `main`).

---

## Mục lục

1. [Tóm tắt trong 5 dòng](#1-tóm-tắt-trong-5-dòng)
2. [Công nghệ dùng](#2-công-nghệ-dùng)
3. [Cây thư mục đầy đủ](#3-cây-thư-mục-đầy-đủ)
4. [Trang web được nạp thế nào (`index.html`)](#4-trang-web-được-nạp-thế-nào)
5. [Từng file JavaScript làm gì](#5-từng-file-javascript-làm-gì)
6. [Các file CSS](#6-các-file-css)
7. [Hình ảnh và thư viện có sẵn](#7-hình-ảnh-và-thư-viện-có-sẵn)
8. [Các trang trong web (đường dẫn `#...`)](#8-các-trang-trong-web)
9. [Dữ liệu: `state` trong trình duyệt](#9-dữ-liệu-state-trong-trình-duyệt)
10. [Database: Cloud Firestore](#10-database-cloud-firestore)
11. [Luật bảo mật Firestore](#11-luật-bảo-mật-firestore)
12. [Đăng nhập và phân quyền](#12-đăng-nhập-và-phân-quyền)
13. [Đồng bộ dữ liệu khi lưu](#13-đồng-bộ-dữ-liệu-khi-lưu)
14. [Văn phòng ảo (Office)](#14-văn-phòng-ảo-office)
15. [Họp trong Office: tiếng, cam, màn hình](#15-họp-trong-office)
16. [Tích hợp Google: Masterplan, sổ quỹ, Drive](#16-tích-hợp-google)
17. [PR Slide Studio](#17-pr-slide-studio)
18. [File cấu hình gốc](#18-file-cấu-hình-gốc)
19. [Kiểm thử](#19-kiểm-thử)
20. [Chạy, sửa và đưa lên web](#20-chạy-sửa-và-đưa-lên-web)
21. [Giới hạn và rủi ro cần biết](#21-giới-hạn-và-rủi-ro-cần-biết)
22. [Từ điển thuật ngữ](#22-từ-điển-thuật-ngữ)

---

## 1. Tóm tắt trong 5 dòng

- Web là **trang tĩnh**: HTML + CSS + JavaScript thuần, không React, không bước build. Mở file là chạy.
- **Mọi logic chạy trong trình duyệt** của từng thành viên. CLB không có máy chủ tự viết.
- **Backend là Firebase** (Google): Hosting phát file, Auth lo đăng nhập, **Cloud Firestore** lưu dữ liệu và đẩy thay đổi realtime.
- Firestore là database **NoSQL**: không có bảng, **không có SQL**. Dữ liệu chung của CLB được cắt thành 10 "lát" (slice), mỗi lát là một chuỗi JSON trong một document.
- Dịch vụ phụ: **Daily** (máy chủ họp), **Metered** (TURN dự phòng), **Google Sheets + Apps Script** (Masterplan, sổ quỹ), **Gemini** (tùy chọn, cho slide PR).

```text
 Trình duyệt thành viên (public/: HTML + CSS + JS, chứa toàn bộ logic)
   │  tải web 1 lần        │ đăng nhập         │ đọc / ghi / nghe realtime      │ tiếng, cam, màn hình
   ▼                       ▼                   ▼                                ▼
 Firebase Hosting      Firebase Auth       Cloud Firestore  ◄── mỗi phút ──►  Apps Script ──► Masterplan (Sheets)
                                            (+ luật bảo mật)                  Daily (SFU) · Metered TURN
```

---

## 2. Công nghệ dùng

| Lớp | Công nghệ | Ghi chú |
| --- | --- | --- |
| Giao diện | HTML, CSS, JavaScript (ES2020+) | Mỗi file JS là một IIFE `(function(){ ... })()`, mở ra đúng một biến toàn cục `window.GDG_*` |
| Đồ họa Office | Canvas 2D (vẽ isometric), sprite PNG pixel | `three_gsap_runtime.js` có Three.js + GSAP cho phần 3D/hiệu ứng |
| Lưu trữ & realtime | Cloud Firestore (Firebase SDK bản compat, đóng gói sẵn trong `vendor/`) | Vùng `asia-southeast1` |
| Đăng nhập | Firebase Authentication | Google Sign-In và email/mật khẩu; không cho ẩn danh |
| Phát web | Firebase Hosting | 3 site: `gdg-hust` (chính), `gdghust-ope`, `gdg-hust-operation` |
| Họp | Daily (SFU, `daily-js` 0.95.0) + WebRTC P2P + TURN Metered | Daily tính theo phút-người |
| Tự động hóa Google | Google Apps Script (`apps-script/masterplan/`) | Chạy mỗi phút trên tài khoản Google của CLB |
| AI (tùy chọn) | Gemini API (`gemini-2.5-flash`) | Chỉ dùng trong PR Slide Studio khi admin nhập khóa |
| Công cụ | Node.js (chỉ để kiểm tra, test, chạy `firebase-tools`), Python (`http.server` để chạy thử) | Không cần cài thư viện npm nào |

---

## 3. Cây thư mục đầy đủ

```text
gdg-hust-operation/
├── public/                         ← MỌI THỨ NGƯỜI DÙNG TẢI VỀ (Firebase Hosting phát thư mục này)
│   ├── index.html                  Trang duy nhất. Nạp CSS, thư viện, rồi 20 file JS theo thứ tự
│   ├── .nojekyll                   (dành cho GitHub Pages, không ảnh hưởng Firebase)
│   ├── css/
│   │   ├── base.css                Màu, chữ, header, nút, modal dùng chung          (~2.000 dòng)
│   │   ├── sheets.css              Bảng tính, hồ sơ Event, HR, PR, PR Slide Studio  (~6.300 dòng)
│   │   ├── office-pinboard.css     Văn phòng ảo, bảng ghim, Hộp thư Web, thanh dưới (~4.900 dòng)
│   │   ├── meeting.css             Họp: nút mic/cam/chiếu, xem màn hình, bảng 📶   (~500 dòng)
│   │   ├── workflow-night.css      Trang Việc của tôi, chế độ tắt điện              (~2.800 dòng)
│   │   └── birthdays.css           Thẻ Sinh nhật trong bảng HR và dải nhắc sinh nhật
│   ├── js/
│   │   ├── app.js                  Bộ điều khiển chính: router, đăng nhập, các trang, Hộp thư (~7.600 dòng)
│   │   ├── core/
│   │   │   ├── members.js          Khung danh sách thành viên (rỗng: dữ liệu thật nằm trên Firestore)
│   │   │   ├── data.js             Hằng số và dữ liệu mẫu: trạng thái việc, ban, Event HK1, mẫu Sổ sự kiện
│   │   │   ├── hub-features.js     Tiện ích chung: đèn văn phòng, chat trong ngày, Báo vướng, soạn email
│   │   │   ├── event-plan.js       Mẫu kế hoạch Event (Timeline, Checklist… dựng sẵn theo loại Event)
│   │   │   └── firebase-sync.js    Cầu nối Firebase: đăng nhập, đồng bộ, hiện diện, họp, đếm phút Daily
│   │   ├── meeting/
│   │   │   ├── daily-room.js       Họp qua máy chủ Daily: tiếng, cam, chiếu màn hình
│   │   │   ├── live-room.js        Họp P2P WebRTC (dự phòng khi không có Daily)
│   │   │   ├── meeting-stage.js    Người thuyết trình đứng cạnh bảng, góc nhìn từ bàn khi xem màn hình
│   │   │   └── office-meeting.js   Nút họp trên thanh dưới, cửa sổ xem màn hình, bảng 📶 (admin)
│   │   ├── office/
│   │   │   ├── office.js           Văn phòng ảo isometric: bàn, nhân vật, chat, tương tác (~6.000 dòng)
│   │   │   └── office-world.js     Khung cảnh bên ngoài: sân, quán cà phê, thời tiết
│   │   ├── sheets/
│   │   │   ├── sheets-shared.js    Lõi bảng tính: chọn người, đính kèm link, thêm cột, gộp ô
│   │   │   ├── sheets-events.js    Hồ sơ Event 7 phân hệ (Tổng quan, Drive, Timeline, Dự trù, Rủi ro, Checklist, Khách mời)
│   │   │   ├── sheets-hr-pr-vault.js  Kho tài liệu CLB, HR KeepTrack, đối tác PR, biên bản họp
│   │   │   └── pr-slide-studio.js  Máy in slide PR: kịch bản → slide 16:9 → .pptx cho Canva → duyệt
│   │   ├── admin/
│   │   │   └── fund-admin.js       Trang Quỹ CLB: đọc số dư từ sổ quỹ Google Sheets (chỉ admin)
│   │   ├── people/
│   │   │   └── birthdays.js        Sinh nhật thành viên: nhập từ sheet, nhắc hằng ngày, thẻ trong bảng HR, bánh 🎂 ở Office
│   │   └── ui/
│   │       └── illustrations.js    Icon SVG và minh họa pixel dùng khắp web
│   ├── assets/
│   │   ├── brand.svg, mark.svg, colors.svg   Logo và bảng màu GDG
│   │   ├── club/                   55 sprite pixel: nhân vật, tay, máy tính, thư, mây, vật dụng…
│   │   ├── 3d/                     Bộ giải nén Draco cho mô hình 3D + manifest
│   │   └── pr-slides/              Khung, sticker, doodle, logo, font cho slide PR
│   └── vendor/                     Thư viện bên thứ ba, đóng gói sẵn (không sửa tay)
│       ├── firebase_runtime.js     Firebase SDK (App, Auth, Firestore)        ~730 KB
│       ├── three_gsap_runtime.js   Three.js + GSAP                            ~920 KB
│       ├── daily-js-0.95.0.js      Thư viện Daily                             ~280 KB
│       └── daily-js-LICENSE.txt
├── firebase/
│   ├── firestore.rules             Luật bảo mật database (ai đọc/ghi được gì)
│   └── firestore.indexes.json      Chỉ mục Firestore (hiện trống)
├── apps-script/masterplan/
│   ├── Code.gs                     Đồng bộ Event ↔ file Masterplan trên Google Sheets
│   └── appsscript.json             Cấu hình dự án Apps Script (quyền, múi giờ)
├── tests/                          Trang và script kiểm thử (không lên web)
│   ├── office-fx-test.html         Office thật với người giả và cloud giả
│   ├── live-room-test.html         Kiểm tra engine họp P2P (10 bài)
│   ├── daily-cam-test.html         Gửi/nhận camera qua Daily giữa 2 tab
│   └── pr-slide-parser.test.mjs    Kiểm thử bộ đọc kịch bản slide PR (Node)
├── docs/
│   ├── CAU-TRUC-WEB.md             (file này)
│   ├── ARCHITECTURE.md             Bản tóm tắt kiến trúc
│   ├── HANDOFF.md                  Bàn giao chung, việc còn mở
│   ├── MEETING-HANDOFF.md          Bàn giao phần họp trong Office
│   └── PR-SLIDE-STUDIO.md          Tài liệu PR Slide Studio
├── firebase.json                   Cấu hình Hosting (3 site) + Firestore + Auth
├── .firebaserc                     Project Firebase mặc định
├── package.json                    Các lệnh chạy: serve, test, deploy
├── .gitignore
└── README.md
```

Quy ước đặt chỗ: **thứ gì người dùng cần tải thì nằm trong `public/`**, còn cấu hình, kiểm thử, tài liệu, Apps Script nằm ngoài. Nhờ vậy `firebase.json`, luật bảo mật hay trang thử không bao giờ bị phát công khai.

---

## 4. Trang web được nạp thế nào

Web chỉ có một trang: `public/index.html`. Khi mở, trình duyệt làm theo thứ tự:

1. **Đọc thẻ `<meta>` cấu hình**: `gdg-turn-credentials-url` (link lấy thông tin TURN Metered) và `gdg-ice-servers`.
2. **Nạp 5 file CSS**: `base` → `sheets` → `office-pinboard` → `meeting` → `workflow-night`.
3. **Nạp JavaScript theo đúng thứ tự phụ thuộc.** Một file chỉ dùng được biến của các file nạp trước nó:

| Thứ tự | File | Mở ra biến | Cần các file trước |
| --- | --- | --- | --- |
| 1 | `js/core/members.js` | `GDG_MEMBERS` | – |
| 2 | `js/core/data.js` | `GDG_DATA` | members |
| 3 | `js/ui/illustrations.js` | `GDG_ART` | – |
| 4 | `js/core/hub-features.js` | `GDG_FEATURES` | data |
| 5 | `js/sheets/sheets-shared.js` | `GDG_SHEETS_CORE` (và phần đầu của `GDG_SHEETS`) | data, features |
| 6 | `js/core/event-plan.js` | `GDG_EVENT_PLAN` | data |
| 7 | `js/sheets/sheets-events.js` | (bổ sung vào `GDG_SHEETS`) | sheets-shared, event-plan |
| 8 | `js/sheets/sheets-hr-pr-vault.js` | (bổ sung vào `GDG_SHEETS`) | sheets-events |
| 9 | `js/sheets/pr-slide-studio.js` | `GDG_PR_SLIDE_STUDIO` | sheets |
| 10–12 | `vendor/three_gsap_runtime.js`, `vendor/firebase_runtime.js`, `vendor/daily-js-0.95.0.js` | `THREE`, `gsap`, `firebase`, `Daily` | – |
| 13 | `js/meeting/daily-room.js` | `GDG_DAILY_ROOM` | Daily |
| 14 | `js/meeting/live-room.js` | `GDG_LIVE_ROOM` | – |
| 15 | `js/core/firebase-sync.js` | `GDG_CLOUD` | firebase, daily-room, live-room |
| 16 | `js/office/office-world.js` | `GDG_OFFICE_WORLD` | – |
| 17 | `js/meeting/meeting-stage.js` | `GDG_MEETING_STAGE` | – |
| 18 | `js/meeting/office-meeting.js` | `GDG_OFFICE_MEETING` | cloud |
| 19 | `js/office/office.js` | `GDG_OFFICE` | world, meeting, cloud, features |
| 20 | `js/admin/fund-admin.js` | `GDG_FUND_ADMIN` | firebase |
| 20b | `js/people/birthdays.js` | `GDG_BIRTHDAYS` | firebase (chỉ khi admin nhập từ sheet) |
| 21 | `js/app.js` | (không mở biến, là điểm khởi động) | tất cả |

4. **`app.js` khởi động**: đọc dữ liệu lưu tạm trên máy, kiểm tra phiên đăng nhập, đăng ký các "hook" với `GDG_CLOUD`, rồi vẽ trang theo đường dẫn `#...`.
5. **Mỗi đường dẫn file có số phiên bản**, ví dụ `js/app.js?v=101`. Sửa file nào thì tăng số của file đó. Nhờ vậy trình duyệt biết phải tải bản mới thay vì dùng bản cũ trong bộ nhớ đệm.

---

## 5. Từng file JavaScript làm gì

### 5.1 `js/app.js`: bộ điều khiển chính (~7.600 dòng)

Đây là file lớn nhất, điều phối mọi trang. Các khối chính theo thứ tự trong file:

| Khối | Việc |
| --- | --- |
| Băm mật khẩu SHA-256 | Băm mật khẩu có muối trước khi gửi đăng nhập email |
| Tiện ích | Định dạng ngày giờ Việt Nam, rút gọn tên, mã hóa HTML (`esc`) |
| Lưu trữ & hoàn tác | `loadState`/`saveState` (lưu máy + đẩy cloud), ngăn xếp Hoàn tác (Ctrl+Z) gộp 3 chiều |
| Âm "ting" | Tiếng báo nhẹ khi có thư hoặc tin nhắn |
| Đồng bộ 2 chiều Event ↔ Việc của tôi | Một dòng Timeline/Dự trù/Rủi ro/Checklist/Khách mời có người phụ trách thì tự thành đầu việc của người đó, và ngược lại |
| Toast | Thông báo nổi, có nút Hoàn tác |
| Người & đăng nhập | `getCurrentUser`, người thật đang đăng nhập (`getRealSignedInPerson`), đổi tài khoản xem thử |
| Giao việc & thông báo | Tạo thư giao việc, nhắc việc, soạn sẵn Gmail |
| Hệ thống modal | Hộp thoại tạo/sửa việc, Event, thành viên… |
| Router | Đọc `#đường-dẫn`, chọn trang để vẽ (mục 8) |
| Header & Hộp thư Web | Thanh trên cùng, chuông, phong bì thư pixel, cửa sổ đọc thư, **trả lời thư cần hỗ trợ** |
| Màn hình đăng nhập | Form Gmail/mật khẩu và nút đăng nhập Google |
| Trang chủ | Gắn văn phòng ảo (gọi `GDG_OFFICE`) |
| Kanban & trang theo ban | Thẻ việc, bảng Kanban, trang riêng của HR, PR, Event |
| Việc của tôi (`#mine`) | Việc nhóm theo Event, nhận việc, hoàn thành, báo vướng |
| Trang Event (`#events`) | Dòng thời gian chung, kho Drive |
| Thành viên (`#people`) | Thẻ thành viên, phân quyền vào kho, soạn email hàng loạt |
| Sao lưu | Admin xuất toàn bộ dữ liệu CLB ra file `.json` và khôi phục lại |
| Đổi tài khoản (`#switch`) | Admin xem web dưới tên người khác (chỉ xem, không ghi dưới tên họ) |
| Nối cloud | Đăng ký hook với `GDG_CLOUD`: nhận dữ liệu mới, thông báo Daily, hiện diện Office |

### 5.2 `js/core/firebase-sync.js`: cầu nối với Firebase (~1.850 dòng)

Mọi đọc ghi lên cloud đều đi qua file này. Mở ra `window.GDG_CLOUD`.

| Phần | Việc |
| --- | --- |
| Cấu hình Firebase | `FIREBASE_CONFIG` (khóa công khai của project, bình thường khi nằm trong code) |
| Danh sách lát | `SLICE_IDS` (10 lát), `DEFER_WHILE_EDITING` (lát hoãn cập nhật khi bạn đang gõ) |
| Ghi lát | `writePendingTable`: giao dịch Firestore, gộp 3 chiều, tự thử lại, lưu nháp trên máy nếu mất mạng |
| Nhận lát | `ingestSliceDocs`: nhận bản mới từ người khác, gộp vào `state`, báo `app.js` vẽ lại |
| Hiện diện Office | `publishPresence`, `flushPresenceNow`: ghi vị trí/tư thế/chat; chỉ tab đang thao tác được ghi; không ghi khi đang "xem dưới tên người khác" |
| Họp | Chọn Daily hay P2P (`useDaily`), bật/tắt mic, cam, chiếu màn hình, tín hiệu `/op_rtc` |
| Bộ chặn phí Daily | Đếm phút vào `/op_usage`, cảnh báo 8.000, tự dừng 9.500 |
| Đăng nhập | Google, email/mật khẩu, khôi phục phiên, kiểm tra danh sách được vào (`op_allowlist`) |
| Quản lý tài khoản | Cấp tài khoản thành viên mới, đổi mật khẩu, gửi link đặt lại mật khẩu |
| Nhịp tim | Mỗi 25 giây làm mới hiện diện, beacon chiếu màn hình, danh sách người họp |

### 5.3 `js/core/` còn lại

- **`members.js`**: chỉ tạo khung rỗng `CLUB_ROSTER`, `OPERATION_PROFILES`. Cố ý không chứa thông tin cá nhân nào trong code.
- **`data.js`**: hằng số dùng chung: trạng thái việc (`Chưa bắt đầu`, `Đang làm`, `Bị chặn`, `Hoàn thành`, `Hủy`), mức ưu tiên, các ban, vai trò PR, danh sách Event học kỳ 1, mẫu Sổ sự kiện, dữ liệu mẫu.
- **`hub-features.js`**: công tắc đèn từng khu, chat trong ngày (tự xóa qua ngày), form **Báo vướng / Cần hỗ trợ** (gửi thư cho mọi admin), thông báo tiến độ cho admin, soạn email tổng hợp.
- **`event-plan.js`**: bộ dựng kế hoạch Event từ mẫu theo loại sự kiện (các mốc Timeline, mục Checklist, rủi ro thường gặp).

### 5.4 `js/sheets/`: bảng tính

- **`sheets-shared.js`**: lõi bảng dùng chung: ô chọn nhiều người, đính kèm nhiều link, thêm/ẩn/xóa cột, kéo đổi thứ tự và độ rộng cột, chọn vùng để gộp/tách ô.
- **`sheets-events.js`**: hồ sơ một Event với các tab Tổng quan, Drive, Timeline, Dự trù & Thu chi, Rủi ro, Checklist, Khách mời, On-site. Có Xác nhận kế hoạch (cập nhật Masterplan) và Gửi thông báo giao việc (hai việc tách riêng).
- **`sheets-hr-pr-vault.js`**: kho tài liệu "GDG-HUST folder", bảng HR KeepTrack, đối tác PR, biên bản họp.
- **`pr-slide-studio.js`**: xem mục 17.

### 5.5 `js/office/`: văn phòng ảo

- **`office.js`** (~6.000 dòng): xem mục 14.
- **`office-world.js`**: cảnh bên ngoài tòa nhà: sân, quán cà phê (mỗi ghế một người), thời tiết, cây.

### 5.6 `js/meeting/`: họp

- **`daily-room.js`**: làm việc với Daily: vào/rời phòng, gửi mic, gửi cam (240px, 15 khung/giây), chiếu màn hình, nhận tiếng/hình của người khác, không phát lại tiếng từ tab khác của chính mình.
- **`live-room.js`**: họp P2P: mỗi cặp tab nối thẳng với nhau qua WebRTC, tab có mã nhỏ hơn luôn gửi lời mời, có TURN Metered khi khác mạng.
- **`office-meeting.js`**: nút 🎙 📷 🖥 🔊 🔈 trên thanh dưới, cửa sổ xem màn hình chiếu, viên nhắc "đang họp" khi bạn ra ngoài Office, bảng 📶 chẩn đoán kết nối và đồng hồ phút Daily (chỉ admin).
- **`meeting-stage.js`**: khi có người chiếu màn hình, vẽ người đó đứng cạnh bảng và chỉ tay. Bấm vào bảng thì chuyển sang góc nhìn từ chính bàn của bạn.

### 5.7 `js/people/birthdays.js`: sinh nhật thành viên

- Nằm trong **bảng xanh thống kê của HR** (`#HR/keeptrack`), thẻ "Sinh nhật sắp tới" dưới cơ cấu Ban và các thanh tiến độ. Admin hoặc thành viên HR bấm **Cập nhật từ Sheet**: web xin quyền Google Sheets chỉ đọc (giống trang Quỹ) và đọc sheet thành viên (mặc định `10V-2wQki…`, tab `Main`) theo tên cột "Họ và tên" và "Ngày sinh". Đọc được cả hai kiểu ngày `26/06/2006` và `2008-12-19`. Nút **Cả năm** mở lịch 12 tháng.
- Chỉ lưu tên, ban, mảng, gen, email và **ngày + tháng sinh** (không lưu năm) vào `state.adminLinks.birthdays` (lát `meta`), nên mọi thành viên đều nhận được.
- Mỗi trình duyệt nhắc **một lần mỗi ngày** khi có người sinh nhật hôm nay hoặc trong 3 ngày tới. Người có sinh nhật hôm nay nhận lời chúc riêng.
- Trang Việc của tôi có dải "🎂 sắp sinh nhật" trong 7 ngày tới. Trong Office, tên người có sinh nhật hôm nay có thêm 🎂.
- Đổi sheet nguồn: đặt `state.adminLinks.birthdaySheetUrl`. Kiểm thử: `npm run test:birthdays`, trang `tests/birthdays-panel.html` (thẻ trong bảng HR với người giả).

### 5.8 `js/admin/fund-admin.js` và `js/ui/illustrations.js`

- **`fund-admin.js`**: trang `#fund`. Admin bấm Kết nối sổ quỹ, cấp quyền Google Sheets **chỉ đọc**, web đọc số dư trực tiếp từ sổ gốc. Không lưu số liệu quỹ lên Firestore.
- **`illustrations.js`**: bộ icon SVG và hình pixel dùng chung.

---

## 6. Các file CSS

| File | Phạm vi |
| --- | --- |
| `base.css` | Biến màu, font, khoảng cách; header; nút; ô nhập; modal; toast |
| `sheets.css` | Bảng tính, hồ sơ Event, kho tài liệu, các trang HR/PR, giao diện PR Slide Studio và khung slide 16:9 |
| `office-pinboard.css` | Văn phòng ảo, bảng ghim gỗ bần, thanh dưới (nút emoji), Hộp thư Web và khung trả lời hỗ trợ |
| `meeting.css` | Nút mic/cam/chiếu, cửa sổ xem màn hình, viên "đang họp", bảng 📶, đồng hồ phút Daily |
| `workflow-night.css` | Trang Việc của tôi, soạn mail theo ngày, chat hôm nay, chế độ tắt điện (giao diện tối) |
| `birthdays.css` | Thẻ Sinh nhật trong bảng xanh HR, dải nhắc sinh nhật |

Các file nạp theo thứ tự trên; file sau có thể ghi đè file trước.

---

## 7. Hình ảnh và thư viện có sẵn

- **`assets/club/`** (55 file): nhân vật được ghép từ thân `char_nohand.png` và tay (`arms_down`, `arms_hello`, `arms_hooray`). Web tô lại màu quần theo ban (HR, PR, Event, Admin, CLB). Ngoài ra có máy tính, thư, mây, đồng hồ cát, thùng rác…
- **`assets/pr-slides/`**: khung cong 4 màu, doodle, sticker GDG, logo, font `SVN-Determination-Sans` cho slide PR.
- **`assets/3d/`**: bộ giải nén Draco để nạp mô hình 3D nén.
- **`vendor/`**: thư viện bên thứ ba đóng gói sẵn. Không sửa tay; muốn nâng cấp thì thay cả file.

---

## 8. Các trang trong web

Web dùng **đường dẫn sau dấu `#`** để chuyển trang mà không tải lại (router nằm trong `app.js`, hàm `parseRoute` và `renderApp`).

| Đường dẫn | Trang | Ai thấy |
| --- | --- | --- |
| `#home` | Tổng quan: văn phòng ảo | Mọi người |
| `#mine` | Việc của tôi | Mọi người |
| `#tasks` | Bảng công việc chung (Kanban/danh sách) | Mọi người |
| `#HR`, `#PR`, `#Event` | Trang riêng của từng ban (PR có PR Slide Studio) | Theo ban |
| `#events` | Dòng thời gian Event chung | Mọi người (Event khóa chỉ hiện lịch) |
| `#events/docs` | Kho tài liệu Drive | Mọi người |
| `#event/<mã>/<tab>` | Hồ sơ một Event, ví dụ `#event/hk1-40/onsite` | Admin; member khi Event đã mở khóa |
| `#people` | Thành viên, phân quyền | Admin |
| `#fund` | Quỹ CLB | Admin |
| `#switch` | Đổi tài khoản xem thử | Admin |

---

## 9. Dữ liệu: `state` trong trình duyệt

Khi chạy, toàn bộ dữ liệu CLB nằm trong một biến JavaScript tên `state` trong `app.js`. Mọi trang đọc từ đây, mọi thao tác sửa ở đây rồi gọi `saveState()`.

| Trường trong `state` | Chứa | Nằm ở lát Firestore |
| --- | --- | --- |
| `people` | Thành viên đang hoạt động: mã (`NS-01`…), tên, email, ban, vai trò, chức danh | `people` |
| `clubRoster` | Danh sách thành viên đầy đủ (thông tin cá nhân) | `clubRoster` |
| `tasks` | Đầu việc: tiêu đề, người làm (`owner`, `support`, `assignees`), hạn, trạng thái, link tài liệu, link kết quả, Event liên quan | `tasks` |
| `events` | Event: tên, ngày, trạng thái, khóa/mở | `events` |
| `eventWorkbooks` | Hồ sơ từng Event: các bảng Timeline, Dự trù, Rủi ro, Checklist, Khách mời, On-site | `eventWorkbooks` |
| `hrTracker` | Bảng HR KeepTrack | `hrTracker` |
| `prPartners` | Đối tác PR | `prPartners` |
| `meetings` | Biên bản họp | `meetings` |
| `notifications` | Thư Hộp thư Web: giao việc, nhắc việc, cần hỗ trợ (`support_needed`), đã giải đáp (`support_reply`), tiến độ | `notifications` |
| `adminLinks` | Cài đặt chung: link phòng Daily, cho phép vượt phí tháng này, đèn/môi trường văn phòng, link Canva mẫu, **khóa Gemini**, danh sách slide PR chờ duyệt, kho chung… | `meta` |
| `accessControl`, `personalNotes`, `userPrefs`, `officeMoods`, `gameLeaderboard`, `prResources`, `settings` | Quyền vào kho, ghi chú riêng, tùy chọn từng người, tâm trạng ở Office, bảng xếp hạng game, tài nguyên PR | `meta` |

Ví dụ một đầu việc trong `state.tasks`:

```json
{
  "id": "t-12",
  "title": "In standee Kiện toàn",
  "team": "Event",
  "owner": "NS-07",
  "support": "NS-03",
  "due": "2026-12-10",
  "status": "Đang làm",
  "eventId": "hk1-40",
  "docUrl": "https://docs.google.com/…",
  "outputUrl": ""
}
```

Ngoài `state`, trình duyệt còn giữ trong `localStorage`/`sessionStorage`: phiên đăng nhập, bản nháp bảng chưa gửi được, trạng thái Office của tab, đã xem hướng dẫn chưa. Những thứ này chỉ ở trên máy đó.

---

## 10. Database: Cloud Firestore

### 10.1 Firestore khác database SQL thế nào

| | Database SQL (MySQL, PostgreSQL) | Cloud Firestore (web này) |
| --- | --- | --- |
| Đơn vị lưu | Bảng → dòng → cột | Collection → document → field |
| Ngôn ngữ hỏi | SQL: `SELECT … WHERE …` | Gọi hàm SDK: `collection("op_slices").doc("tasks").get()` |
| Lọc dữ liệu | Database lọc giúp | Web tải cả lát về rồi lọc bằng JavaScript |
| Realtime | Phải tự làm | Có sẵn: `onSnapshot` đẩy thay đổi ngay |
| Ai kiểm tra quyền | Máy chủ backend | Luật `firestore.rules` chạy trên máy chủ Firestore |

**Web này không có SQL và không cần viết SQL.** Muốn "truy vấn" thì viết JavaScript lọc trên `state`, ví dụ:

```js
// Việc chưa xong của NS-07, sắp theo hạn
state.tasks
  .filter((t) => t.owner === "NS-07" && t.status !== "Hoàn thành")
  .sort((a, b) => String(a.due).localeCompare(String(b.due)));
```

### 10.2 Năm collection

| Collection | Mỗi document | Tên document | Ai ghi | Dùng cho |
| --- | --- | --- | --- | --- |
| `op_allowlist` | Một email được vào web: `email`, `personId`, `role` (`admin`/`member`), `active`, `updatedAt` | email viết thường | Admin | Cửa vào |
| `op_slices` | Một lát dữ liệu chung: `sliceId`, `json` (chuỗi JSON ≤ 750.000 ký tự), `updatedAt`, `updatedBy`, `clientId` | tên lát | Mọi thành viên | Gần như toàn bộ nội dung |
| `op_presence` | Một người ở Office: `tabId`, `online`, `atOwnDesk`, `gx`, `gy`, `pose`, `chatId`, `chatText`, `chatFromName`, `chatToId`, `micOn`, `camOn`, `lastSeen` | mã thành viên | Chính người đó | Văn phòng ảo realtime |
| `op_rtc` | Một tín hiệu kết nối họp P2P: `kind` (`offer`/`answer`/`hangup`/`beacon`/`request`), `sdp`, `candidatesJson`… | `sig_A_B`, `ctl_A_B`, `scr_A` | Thành viên | Thiết lập cuộc gọi P2P; tự dọn sau 2 giờ |
| `op_usage` | Số phút Daily trong tháng: `month`, `personId`, `minutes` (chỉ tăng), `updatedAt` | `2026-12_NS-01` | Chính người đó | Bộ chặn phí Daily |

### 10.3 Mười lát trong `op_slices`

`clubRoster`, `people`, `tasks`, `events`, `eventWorkbooks`, `hrTracker`, `prPartners`, `meetings`, `notifications`, `meta`.

Thiết kế "mỗi lát một document" giúp đơn giản: một lần đọc là có cả danh sách, và ghi một lần là xong. Đổi lại, mỗi lát có trần dung lượng, và lần ghi nào cũng gửi lại cả lát (xem mục 21).

---

## 11. Luật bảo mật Firestore

File `firebase/firestore.rules` chạy trên máy chủ Google mỗi lần có đọc/ghi. Các hàm kiểm tra:

| Hàm | Nghĩa |
| --- | --- |
| `isSignedIn()` | Đã đăng nhập bằng Google hoặc email/mật khẩu, có email hợp lệ |
| `isRootOwner()` | Là một trong 4 email chủ CLB ghi cứng trong luật |
| `isAllowlisted()` | Email có trong `op_allowlist` và đang `active` |
| `isAuthorizedMember()` | Là chủ CLB hoặc có trong danh sách được vào |
| `isAuthorizedAdmin()` | Là chủ CLB hoặc có vai trò `admin` trong danh sách |
| `hasExactFields`, `isValid…` | Dữ liệu ghi lên đúng tên trường, đúng kiểu, đúng độ dài |

Quyền theo từng collection:

| Collection | Đọc | Tạo / sửa | Xóa |
| --- | --- | --- | --- |
| `op_allowlist` | Chính email đó, hoặc admin | Admin | Admin (trừ 3 email chủ) |
| `op_slices` | Thành viên | Thành viên, đúng hình dạng | Không ai |
| `op_presence` | Thành viên | Thành viên, đúng hình dạng, `uid` phải là chính mình | Admin hoặc chính chủ |
| `op_rtc` | Thành viên | Thành viên, `kind` hợp lệ | Thành viên |
| `op_usage` | Thành viên | Thành viên; `minutes` chỉ được tăng | Admin |
| Mọi đường khác | Cấm | Cấm | Cấm |

Đưa luật lên bằng `npm run deploy:rules`. Nếu code bắt đầu ghi thêm một trường mới, phải sửa luật và đưa luật lên **trước** khi đưa web lên, nếu không mọi lần ghi sẽ bị từ chối.

---

## 12. Đăng nhập và phân quyền

1. Người dùng chọn **Đăng nhập bằng Google** hoặc nhập **Gmail + mật khẩu**. Với mật khẩu, web băm SHA-256 có muối trước khi gửi.
2. Firebase Auth xác minh và trả về `uid` + email.
3. `firebase-sync.js` đọc `op_allowlist/<email>`. Không có hoặc `active = false` thì không vào được. Luật Firestore cũng chặn mọi đọc ghi của người ngoài danh sách.
4. Web tìm người có email đó trong `state.people`. Đó là "bạn", có `role` admin hoặc member.
5. Phiên được giữ trong `sessionStorage` (đóng trình duyệt là phải đăng nhập lại).

Phân quyền **trong giao diện** (do `app.js` quyết định): admin thấy `#people`, `#fund`, `#switch`, nút giao việc, bảng 📶, ô trả lời thư hỗ trợ; member chỉ thấy việc của mình và Event đã mở khóa.

**Đổi TK (`#switch`)**: admin xem web dưới tên người khác để kiểm tra giao diện của họ. Ở chế độ này web chỉ xem: không ghi vị trí Office dưới tên họ; mic, cam, chiếu màn hình vẫn dùng tài khoản thật của admin.

---

## 13. Đồng bộ dữ liệu khi lưu

Ví dụ: Đạt đổi trạng thái một việc sang "Hoàn thành".

1. `app.js` sửa `state.tasks`, gọi `saveState("…")`.
2. `saveState` lưu bản sao vào `localStorage` và ghi một mốc vào ngăn xếp Hoàn tác.
3. `firebase-sync.js` mở một **giao dịch** trên `op_slices/tasks`:
   - đọc bản trên cloud hiện tại;
   - **gộp 3 chiều**: bản cũ trước khi sửa, bản Đạt vừa sửa, bản mới nhất trên cloud. Chỉ phần Đạt đổi được áp vào, phần người khác vừa đổi được giữ;
   - ghi lại. Nếu giữa chừng có người khác ghi, Firestore báo xung đột và web tự làm lại.
4. Mất mạng: bản nháp nằm trên máy, có mạng lại thì tự gửi.
5. Firestore đẩy bản mới tới mọi máy đang mở (`onSnapshot`).
6. Máy nhận gộp vào `state`. Nếu người đó đang gõ dở hoặc đang bấm chuột, web **hoãn vẽ lại** tới khi họ xong, để không mất chữ và không nuốt cú bấm.

**Hoàn tác (Ctrl+Z)** cũng gộp 3 chiều: chỉ đảo thao tác của chính bạn, không ghi đè thay đổi của người khác.

---

## 14. Văn phòng ảo (Office)

`js/office/office.js` vẽ văn phòng isometric bằng Canvas 2D, vẽ lại liên tục theo nhịp màn hình (`requestAnimationFrame`).

- **Bàn và chỗ ngồi**: `buildDeskRecords` xếp người vào bàn: bàn CLB, bàn trưởng ban, cụm bàn HR/Event/PR, bàn dài Gen 6 cho người còn lại.
- **Nhân vật**: ghép từ sprite thân + tay, tô màu theo ban. Ngồi gõ phím khi ở bàn; đi, chào, tung hoa, nhảy khi ra ngoài.
- **Di chuyển**: bấm sàn để đi, bấm bàn để về chỗ, bấm một người để đi tới cạnh họ và mở thanh hành động.
- **Chat**: nhắn cả phòng hoặc nhắn riêng; bong bóng hiện trên đầu, lịch sử chat trong ngày.
- **Tương tác**: 🤝 bắt tay (hai nhân vật đưa tay nắm và lắc), 🥊 đấm (chỉ người bấm đấm 3 cú, người kia bấm 🥊 để đấm lại). Gửi đi dưới dạng một tin chat công khai có mã `fx_<loại>_<người nhận>_<thời điểm>`, mọi máy nhận được thì tự diễn lại.
- **Cam trên mặt**: nếu người đó bật cam, hình trực tiếp được vẽ vào vòng mặt trắng của nhân vật.
- **Đồ vật**: đèn từng khu, điều hòa, rèm, máy tính mở desktop GDG, tủ sách, mèo, máy chơi game, bảng logo GDG (bấm để xem màn hình chiếu).
- **Bên ngoài** (`office-world.js`): sân và quán cà phê, mỗi ghế một người.
- **Hiện diện**: mỗi người một document trong `op_presence`. Khi bạn đi hay làm hành động, document của bạn đổi và mọi máy thấy ngay. Chỉ tab vừa thao tác được ghi, nên mở 2 tab không làm nhân vật nhảy lung tung. Quá 90 giây không có tín hiệu thì người đó coi như rời Office.

---

## 15. Họp trong Office

Office chính là phòng họp: ai ở trong Office bấm 🎙 thì mọi người trong Office nghe.

**Hai đường truyền** (`firebase-sync.js`, hàm `useDaily`):

| | Daily (SFU), dùng khi admin đã lưu link phòng | P2P WebRTC (dự phòng) |
| --- | --- | --- |
| Cách đi | Mỗi người gửi 1 luồng lên máy chủ Daily, Daily chia cho người khác | Mỗi cặp máy nối thẳng với nhau |
| Hợp với | Tới 20 người, nhiều người nói cùng lúc | Vài người |
| Cam | Có | Không |
| Chi phí | 10.000 phút-người miễn phí/tháng, sau đó tính phí | Miễn phí (TURN Metered gói 500 MB) |
| Tín hiệu | Daily tự lo | Qua `op_rtc` trên Firestore |

**Tự động vào/rời phòng Daily**: chỉ vào khi có người trong Office bật mic, cam hoặc chiếu màn hình; rời sau 90 giây không ai nói. Ngồi im trong Office không tốn phút.

**Bộ chặn phí** (`op_usage`): mỗi tab đếm phút mình ở trong phòng (làm tròn lên), cộng vào document của tháng. Đến 8.000 phút báo admin, đến 9.500 phút web tự rời Daily và chuyển sang P2P. Admin có thể cho dùng tiếp trong tháng ở bảng 📶 (khi đó phần vượt bị tính phí).

**Chống vọng**: tab không phát tiếng (và không nhận hình) từ tab khác của chính tài khoản mình.

**Chiếu màn hình**: người chiếu bấm 🖥; bảng logo GDG trên tường hiện chữ LIVE; người khác bấm bảng để xem (chỉ người đang xem mới nhận luồng hình). `meeting-stage.js` vẽ người thuyết trình đứng cạnh bảng.

---

## 16. Tích hợp Google

- **Masterplan** (`apps-script/masterplan/Code.gs`): chạy mỗi phút trên Google Apps Script với quyền của tài khoản CLB. Nó đọc Event và hồ sơ Event từ Firestore qua REST API, tạo hoặc cập nhật một file Google Sheets "Masterplan" cho mỗi Event đã mở khóa (các tab Timeline, Dự trù & Thu chi, Rủi ro, Checklist, Khách mời…), rồi ghi ngược những ô sửa trong Sheet về Firestore. Xung đột cùng ô được báo trong tab Tổng quan. Đưa web lên **không** cập nhật Apps Script; Apps Script có quy trình cập nhật riêng trên script.google.com.
- **Sổ quỹ** (`fund-admin.js`): admin cấp quyền Google Sheets chỉ đọc, web đọc trực tiếp số dư từ sổ gốc.
- **Drive**: link thư mục và tài liệu được lưu trong dữ liệu Event và kho chung; web chỉ lưu link, không tải file lên.
- **Gmail**: thư giao việc và thư hàng loạt mở sẵn trang soạn Gmail; người dùng tự bấm Gửi.

---

## 17. PR Slide Studio

`js/sheets/pr-slide-studio.js`, gắn trong trang `#PR`. Chi tiết ở `docs/PR-SLIDE-STUDIO.md`.

1. Thành viên PR dán kịch bản sự kiện, hoặc dán link Google Docs/Sheets công khai.
2. Web phân tích kịch bản thành các slide 16:9 theo 22 bố cục mẫu của CLB, xen kẽ để không lặp. Nếu admin đã nhập khóa Gemini, AI dựng và rà lại nội dung (2 lượt); không có khóa thì dùng bộ dựng có sẵn, miễn phí.
3. Sửa chữ trực tiếp trên slide, xuất file `.pptx` (kèm hình CLB) để nhập vào Canva.
4. Nộp link Canva để duyệt: admin **Duyệt OK** (đưa lên kệ "Slide Gen 6", đánh dấu việc hoàn thành) hoặc **Yêu cầu sửa** (mở lại việc, báo thành viên). Mỗi lần nộp lại tăng phiên bản v2, v3…
5. Dữ liệu (danh sách bài nộp, link Canva mẫu, khóa Gemini) lưu trong `state.adminLinks`, tức lát `meta`.

---

## 18. File cấu hình gốc

| File | Nội dung |
| --- | --- |
| `firebase.json` | Auth (Google + email, cấm ẩn danh), Firestore (đường dẫn luật, vùng `asia-southeast1`), Hosting: 3 site cùng phát thư mục `public/`, mọi đường dẫn lạ trả về `index.html`, không cho trình duyệt giữ bộ nhớ đệm (`no-cache`) |
| `.firebaserc` | Project mặc định `gdg-hust-operation` |
| `package.json` | Các lệnh ở mục 20 |
| `.gitignore` | Bỏ qua `.firebase/`, `node_modules/`, `.DS_Store`, `*.log`, `.claude/` |

---

## 19. Kiểm thử

| Kiểm thử | Cách chạy | Kiểm tra gì |
| --- | --- | --- |
| Bộ đọc kịch bản slide PR | `npm run test:pr` | Kịch bản ra đúng số slide, bố cục đa dạng, `.pptx` hợp lệ |
| Cú pháp JS | `npm run check:js` (hoặc `node --check <file>`) | File không lỗi cú pháp |
| Engine họp P2P | `npm run serve:repo`, mở `/tests/live-room-test.html`, bấm Chạy test | 10/10 bài: nối 3 tab, tiếng, chiếu màn hình, tải lại trang |
| Office | Mở `/tests/office-fx-test.html` | Office thật với người giả. Trong console: `GDG_CLOUD.remote("T-02", {...})` giả lập người khác; `GDG_CLOUD.fakeCam("T-02", 200)` giả lập webcam; `GDG_OFFICE.previewFx("fight", "T-01", "T-02")` chạy hiệu ứng |
| Camera qua Daily | Mở `/tests/daily-cam-test.html?who=A&room=<link>` và `?who=B&room=<link>` ở 2 tab | Tab B nhận được hình từ tab A (tốn vài phút-người) |

Các trang thử không cần đăng nhập và không ghi gì lên dữ liệu thật (trừ phút Daily ở bài camera).

---

## 20. Chạy, sửa và đưa lên web

```bash
npm run serve          # chạy thử web tại http://localhost:4173
npm run serve:repo     # chạy cả thư mục để mở được /tests/ (web ở /public/)
npm run test:pr        # kiểm thử slide PR
npm run check:js       # kiểm tra cú pháp các file chính
npm run deploy:rules   # đưa luật Firestore lên
npm run deploy         # đưa web lên gdg-hust.web.app
npm run deploy:all     # đưa web lên cả 3 site
```

Quy trình sửa một tính năng:

1. Tìm file theo bảng mục 5.
2. Sửa, chạy `node --check` cho file đó.
3. Tăng `?v=` của file trong `public/index.html`.
4. Thử bằng `npm run serve` hoặc trang thử trong `tests/`.
5. Nếu ghi thêm trường mới lên Firestore: sửa `firebase/firestore.rules`, `npm run deploy:rules` trước.
6. `npm run deploy`, tải lại trang bằng Cmd+Shift+R.
7. Commit và đẩy lên GitHub (`thutuat7-dev/gdg-hust-operation`, repo riêng tư).

---

## 21. Giới hạn và rủi ro cần biết

| Mức | Vấn đề | Vì sao | Hướng xử lý |
| --- | --- | --- | --- |
| Cao | **Khóa Gemini lộ cho mọi thành viên** | Khóa lưu trong `adminLinks` thuộc lát `meta`, mà mọi thành viên được đọc lát này | Đổi khóa (thu hồi khóa cũ trên Google AI Studio). Chuyển lời gọi Gemini sang một Cloud Function, hoặc giới hạn khóa theo tên miền web |
| Cao | **Thành viên có thể sửa thẳng mọi lát** | Luật chỉ kiểm tra "có trong danh sách" và "đúng hình dạng", không kiểm tra vai trò; phân quyền admin chỉ nằm trong giao diện | Tách quyền ghi theo vai trò trong luật (ví dụ chỉ admin ghi `people`, `events`), hoặc thêm lớp Cloud Functions |
| Trung bình | **Trần dung lượng mỗi lát (~750 KB)** | Một document Firestore tối đa 1 MB; `eventWorkbooks` chứa hồ sơ mọi Event nên phình nhanh nhất | Tách mỗi Event (hoặc mỗi bảng) thành document riêng |
| Trung bình | **Ghi cả lát mỗi lần** | Sửa một ô cũng gửi lại cả lát | Ổn với quy mô CLB; sẽ chậm khi dữ liệu lớn, cùng hướng xử lý như trên |
| Trung bình | **Sao lưu** | Một lần ghi sai có thể hỏng cả một lát | Admin đã có nút xuất `.json`; nên bật thêm Backups/Point-in-time recovery cho Firestore trong Firebase Console |
| Thấp | **`apiKey` Firebase nằm trong code** | Bình thường: khóa này chỉ định danh project, quyền thật nằm ở Auth và luật | Không cần làm gì |
| Thấp | **Link TURN Metered có khóa** | Nằm trong `public/index.html`, ai mở web cũng thấy | Gói miễn phí, hết dung lượng thì chỉ ngừng chạy; giữ repo GitHub ở chế độ riêng tư |
| Thấp | **Chi phí Daily** | Bật cam/chiếu màn hình tốn phút nhiều hơn chỉ nói | Bộ chặn 9.500 phút đã có |

---

## 22. Từ điển thuật ngữ

| Thuật ngữ | Nghĩa |
| --- | --- |
| Frontend | Phần chạy trong trình duyệt. Ở web này gần như mọi thứ là frontend |
| Backend | Phần chạy trên máy chủ. Ở đây là Firebase (thuê sẵn) và Apps Script |
| Serverless | Không tự quản lý máy chủ; dùng dịch vụ có sẵn, trả theo mức dùng |
| IIFE | `(function(){ … })()`: cách đóng gói một file JS để biến bên trong không lẫn sang file khác |
| Router | Phần đọc `#đường-dẫn` và quyết định vẽ trang nào |
| State | Toàn bộ dữ liệu web đang giữ trong bộ nhớ trình duyệt |
| NoSQL / Firestore | Database lưu tài liệu JSON thay vì bảng, không dùng SQL |
| SQL | Ngôn ngữ truy vấn cho database dạng bảng. Web này không dùng |
| Collection / Document / Field | Ngăn tủ / tập hồ sơ / dòng trong hồ sơ của Firestore |
| Slice (lát) | Một document trong `op_slices` chứa cả một mảng dữ liệu chung |
| Realtime / onSnapshot | Trình duyệt "nghe" một document, có thay đổi là được đẩy về ngay |
| Transaction | Đọc rồi ghi như một bước; có người chen vào thì làm lại |
| Gộp 3 chiều | So bản gốc, bản của mình, bản mới nhất để giữ thay đổi của cả hai bên |
| Security rules | Luật chạy trên máy chủ Firestore quyết định ai đọc/ghi được gì |
| Presence | Thông tin "ai đang ở Office, ở đâu, đang làm gì" |
| WebRTC | Công nghệ gọi thoại/video trực tiếp giữa các trình duyệt |
| SFU | Máy chủ họp nhận luồng của mỗi người rồi chia cho người khác (Daily) |
| TURN | Trạm chuyển tiếp giúp hai máy ở hai mạng khác nhau gọi được cho nhau |
| Deploy | Đưa bản mới lên web thật |
| Cache-busting (`?v=`) | Đổi số phiên bản trong đường dẫn để trình duyệt tải file mới |

// ============================================================================
// GDG-HUST · Operation — Realistic 3D Exterior Villa, Outdoor Pergola Café,
// Tall Coconut Palms, Botanical Potted Flowers, Tethered Club Puppy,
// Dynamic Real-Time Sky, Curtains, AC & Club Mini-Comic Bookshelf (`v42`)
// ============================================================================
(function () {
  "use strict";

  // ---------- 1. Six Hilarious Original GDG-HUST Club Mini-Comics ----------
  const CLUB_COMIC_BOOKS = [
    {
      id: "comic-1",
      spineTitle: "Bí Ẩn Bánh Mì 2h Sáng",
      fullTitle: "Tập 1 · Bí Ẩn Chiếc Bánh Mì 2 Giờ Sáng Chạy Onboarding",
      tag: "Chuyện đêm muộn mảng Event",
      color: "#EA4335",
      fg: "#FFFFFF",
      tilt: "-4deg",
      h: 150,
      panels: [
        {
          bg: "#EFF6FF",
          badge: "01:45 SÁNG",
          artLeft: "assets/club/computer.png",
          artRight: "assets/club/sandglass.png",
          speaker: "Team Event",
          line: "Duyệt xong 18 mốc Run-of-Show Onboarding rồi! Để tạm ổ bánh mì trứng lên bàn đi rửa mặt cái đã...",
          caption: "Bàn Event sáng rực màn hình lúc gần 2 giờ sáng.",
        },
        {
          bg: "#FFFBEB",
          badge: "01:47 SÁNG",
          artLeft: "assets/club/cat.png",
          artRight: "assets/club/files.png",
          speaker: "Mèo Đen CLB",
          line: "Meow~ Mùi pate Bách Khoa thơm quá... Không ai tích tên vào cột 'Người sở hữu bánh mì' đúng không?",
          caption: "Một bóng đen rón rén rời chiếc sofa hồng góc PR...",
        },
        {
          bg: "#FEF2F2",
          badge: "01:50 SÁNG",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/trash.png",
          speaker: "Tuấn Nghĩa",
          line: "Ủa alo?! Mới quay đi 2 phút mà trên bàn chỉ còn đúng tờ giấy gói với dấu chân mèo in trên tờ Timeline?!",
          caption: "Hiện trường để lại duy nhất 1 dấu chân tròn xoe.",
        },
        {
          bg: "#F0FDF4",
          badge: "KẾT CỤC",
          artLeft: "assets/club/cat.png",
          artRight: "assets/club/blackHat.png",
          speaker: "Cả ban Operation",
          line: "Từ đó bảng Dự trù sự kiện nào cũng có thêm 1 dòng ngầm: 'Xúc xích hối lộ Hoàng Thượng Mèo CLB'!",
          caption: "Hoàng Thượng nằm phơi bụng ngủ ngon lành tới sáng.",
        },
      ],
    },
    {
      id: "comic-2",
      spineTitle: "Đại Chiến Công Tắc Đèn",
      fullTitle: "Tập 2 · Đại Chiến Công Tắc Điện Gắn Tường Khu BĐH",
      tag: "Hài hước văn phòng ảo",
      color: "#FBBC04",
      fg: "#18191C",
      tilt: "0deg",
      h: 158,
      panels: [
        {
          bg: "#FFFBEB",
          badge: "22:10 TỐI",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/computer.png",
          speaker: "Thùy Dương",
          line: "Tắt bớt đèn góc Inno để bật đèn bàn vàng ấm ngồi duyệt mail cho chill mới được!",
          caption: "Tách! Góc bục BĐH dịu xuống ánh vàng cực thơ.",
        },
        {
          bg: "#EFF6FF",
          badge: "3 GIÂY SAU",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/b1-blue.png",
          speaker: "Thành viên mới vào web",
          line: "Ơ kìa sao góc trên tối thui thế này, hay Bách Khoa lại nhảy aptomat rồi?! Để em bấm bật lại hộ chị!",
          caption: "Tách! Đèn sáng trưng trở lại trên mọi màn hình.",
        },
        {
          bg: "#FEF2F2",
          badge: "10 GIÂY TIẾP",
          artLeft: "assets/club/sandglass.png",
          artRight: "assets/club/char_stand.png",
          speaker: "Cả phòng chat",
          line: "Tách... Tách... Tách... Ủa ai đang chơi nhạc DJ bằng công tắc tổng cạnh cửa ra vào đấy hả trời?!",
          caption: "5 công tắc đồng bộ thời gian thực biến thành sàn disco.",
        },
        {
          bg: "#F0FDF4",
          badge: "HOÀ BÌNH",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/cat.png",
          speaker: "Tâm Thư",
          line: "Ai ngồi khu nào tự quản công tắc khu nấy nha! Ai bấm Điện Tổng lúc đang họp phạt trà sữa cả ban!",
          caption: "Luật bất thành văn số 1 của phòng làm việc GDG-HUST.",
        },
      ],
    },
    {
      id: "comic-3",
      spineTitle: "Cú Tick 23:59 KeepTrack",
      fullTitle: "Tập 3 · 117 Dòng KeepTrack Và Cú Tick Lịch Sử Lúc 23:59",
      tag: "Huyền thoại mảng HR",
      color: "#34A853",
      fg: "#FFFFFF",
      tilt: "4deg",
      h: 144,
      panels: [
        {
          bg: "#F0FDF4",
          badge: "23:45 ĐÊM",
          artLeft: "assets/club/library-green.png",
          artRight: "assets/club/docs.png",
          speaker: "Team HR",
          line: "116/117 thành viên đã tick tương tác bài truyền thông! Còn đúng 1 người cuối cùng đang lặn mất tăm!",
          caption: "Thanh tiến độ dừng ở con số 99% đầy ám ảnh.",
        },
        {
          bg: "#FFFBEB",
          badge: "23:52 ĐÊM",
          artLeft: "assets/club/mail.png",
          artRight: "assets/club/sandglass.png",
          speaker: "Đăng Khoa & An Nhân",
          line: "Copy danh sách chưa tick! Gửi tín hiệu khẩn cấp qua đủ mọi mặt trận trước khi đồng hồ điểm 0h00!",
          caption: "Tiếng 'ting' thông báo vang lên dồn dập trong phòng.",
        },
        {
          bg: "#EFF6FF",
          badge: "23:59:54",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/computer.png",
          speaker: "Nhân vật bí ẩn",
          line: "Em vừa đi đá bóng về tới ký túc xá! Đã cmt bài truyền thông và bấm tick KeepTrack kịp giây cuối!!",
          caption: "Ô vuông thứ 117 bật xanh lá ngay trước mắt cả ban.",
        },
        {
          bg: "#FEF2F2",
          badge: "00:00 TRÒN",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/disk.png",
          speaker: "Mảng HR",
          line: "117/117 — ĐẠT 100% LẦN ĐẦU TIÊN TRONG LỊCH SỬ HỌC KỲ! Xuất file CSV đóng khung treo tường thôi!!",
          caption: "Pháo giấy tung ngập văn phòng ảo ăn mừng kỳ tích.",
        },
      ],
    },
    {
      id: "comic-4",
      spineTitle: "Điệp Vụ Hội Trường C7",
      fullTitle: "Tập 4 · Thương Vụ Mượn Phòng C7 Giữa Cơn Mưa Chiều Bách Khoa",
      tag: "Ký sự chạy sự kiện",
      color: "#4285F4",
      fg: "#FFFFFF",
      tilt: "-3deg",
      h: 152,
      panels: [
        {
          bg: "#EFF6FF",
          badge: "15:30 CHIỀU",
          artLeft: "assets/club/b1-blue.png",
          artRight: "assets/club/cloud2.png",
          speaker: "Khánh Ly & Dạ Ngọc",
          line: "Trời Bách Khoa bất ngờ đổ mưa rào đúng lúc tụi mình ôm tập Đề án chạy từ nhà B1 sang toà C7!",
          caption: "Mưa rơi lộp độp ngoài khung cửa sổ văn phòng.",
        },
        {
          bg: "#FFFBEB",
          badge: "16:05 CHIỀU",
          artLeft: "assets/club/c7-yellow.png",
          artRight: "assets/club/doc.png",
          speaker: "Phòng Quản trị Thiết bị",
          line: "Áo mưa ướt sũng nhưng tập Đề án bọc 3 lớp túi zip vẫn phẳng phiu khô cong không một nếp nhăn!",
          caption: "Kỹ năng Quản trị Rủi ro Plan B được áp dụng ngoài đời thực.",
        },
        {
          bg: "#F0FDF4",
          badge: "16:25 CHIỀU",
          artLeft: "assets/club/print.png",
          artRight: "assets/club/files.png",
          speaker: "Thầy phụ trách",
          line: "Timeline chi tiết thế này thì duyệt luôn hội trường đẹp nhất tầng cho CLB sinh viên làm sự kiện nhé!",
          caption: "Con dấu đỏ đóng 'Cộp!' vang vọng cả hành lang C7.",
        },
        {
          bg: "#FEF2F2",
          badge: "16:30 CHIỀU",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/c7-yellow.png",
          speaker: "Cả nhóm chạy việc",
          line: "Dán ngay link giấy duyệt vào Sổ GDG-HUST folder và kéo rèm ngắm mưa uống trà nóng ăn mừng thôi!",
          caption: "Mọi chuyến chạy mưa vất vả đều trở thành kỷ niệm rực rỡ.",
        },
      ],
    },
    {
      id: "comic-5",
      spineTitle: "Thư Mời Diễn Giả Lúc Nửa Đêm",
      fullTitle: "Tập 5 · Cú Phản Hồi Email Thần Tốc Lúc 00:15 Của Diễn Giả",
      tag: "Chuyện nghề mảng PR",
      color: "#7C3AED",
      fg: "#FFFFFF",
      tilt: "0deg",
      h: 148,
      panels: [
        {
          bg: "#FAF5FF",
          badge: "23:55 ĐÊM",
          artLeft: "assets/club/mail.png",
          artRight: "assets/club/computer.png",
          speaker: "Anh Kiệt & Trọng Đạt",
          line: "Soạn xong thư mời diễn giả Google Developer Expert kỹ từng dấu chấm phẩy! Hẹn sáng mai gửi hay gửi luôn?",
          caption: "Đắn đo 5 lần trước nút Gửi thư mời.",
        },
        {
          bg: "#FFFBEB",
          badge: "00:02 ĐÊM",
          artLeft: "assets/club/hand_cursor.png",
          artRight: "assets/club/mail.png",
          speaker: "Mảng PR",
          line: "Bấm gửi luôn cho nóng! Chắc anh diễn giả đang ngủ ngon, trưa mai check mail là vừa đẹp...",
          caption: "Vừa bấm gửi xong định đứng dậy đi tắt điều hoà.",
        },
        {
          bg: "#EFF6FF",
          badge: "00:04 ĐÊM",
          artLeft: "assets/club/doc2.png",
          artRight: "assets/club/sandglass.png",
          speaker: "Hộp thư đến (Ting!)",
          line: "'Chào GDG-HUST, anh cũng đang code đêm ở công ty đây! Anh xác nhận tham gia làm BGK với các bạn nhé!'",
          caption: "Phản hồi thần tốc trong đúng 120 giây làm cả mảng đứng hình!",
        },
        {
          bg: "#F0FDF4",
          badge: "00:05 ĐÊM",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/library-red.png",
          speaker: "Cả mảng PR",
          line: "Đổi ngay cột Trạng thái mời sang màu xanh 'Đã xác nhận' rồi nhảy điệu Hooray quanh phòng lúc nửa đêm!",
          caption: "Hội cú đêm công nghệ luôn gặp nhau ở tần số 0 giờ sáng.",
        },
      ],
    },
    {
      id: "comic-6",
      spineTitle: "Vị Cứu Tinh 'Quỹ CLB'",
      fullTitle: "Tập 6 · Ánh Hào Quang Của Ô 'Quỹ CLB' Trong Bảng Dự Trù",
      tag: "Tài chính & Hậu cần",
      color: "#0F766E",
      fg: "#FFFFFF",
      tilt: "5deg",
      h: 140,
      panels: [
        {
          bg: "#FFFBEB",
          badge: "CUỐI THÁNG",
          artLeft: "assets/club/sandglass.png",
          artRight: "assets/club/files.png",
          speaker: "Team Hậu cần",
          line: "Standee, thẻ đeo, nước suối, backdrop, quà minigame... nhìn giỏ hàng Shopee mà ví sinh viên run cầm cập!",
          caption: "Nỗi niềm chung những ngày cuối tháng.",
        },
        {
          bg: "#EFF6FF",
          badge: "MỞ TAB DỰ TRÙ",
          artLeft: "assets/club/computer.png",
          artRight: "assets/club/hand_cursor.png",
          speaker: "Trưởng ban",
          line: "Bình tĩnh các em ơi! Nhìn sang cột 'Người trả / Ứng tiền' mới thêm trong bảng Dự trù sự kiện đi kìa!",
          caption: "Con trỏ chuột di tới ô chọn màu vàng lấp lánh...",
        },
        {
          bg: "#F0FDF4",
          badge: "KHOẢNH KHẮC VÀNG",
          artLeft: "assets/club/c7-yellow.png",
          artRight: "assets/club/disk.png",
          speaker: "Ô chọn nhanh",
          line: "[ ✓ Quỹ CLB ] — Thanh toán thẳng từ Quỹ CLB, chỉ cần dán link hoá đơn vào cột bên cạnh là quyết toán xong!",
          caption: "Hai chữ 'Quỹ CLB' toả hào quang chói hơn cả nắng sớm!",
        },
        {
          bg: "#FEF2F2",
          badge: "HAPPY ENDING",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/cat.png",
          speaker: "Toàn bộ Gen 6",
          line: "Chốt đơn hậu cần trong 1 nốt nhạc! Chiều nay sự kiện thành công rực rỡ, ví ai nấy vẫn ấm êm!",
          caption: "Hết Tập 6 — Đón đọc các giai thoại tiếp theo tại kệ sách CLB!",
        },
      ],
    },
  ];

  // ---------- 2. Render Club Bookshelf & Interactive 2-Page Comic Reader Overlay ----------
  function renderClubBookshelfOverlay(opts) {
    const { boardOverlay, esc, selectedId, onSelectBook, onClose } = opts;
    const activeBook = CLUB_COMIC_BOOKS.find((b) => b.id === selectedId) || CLUB_COMIC_BOOKS[0];
    const activeIdx = CLUB_COMIC_BOOKS.indexOf(activeBook);
    const prevBook = CLUB_COMIC_BOOKS[(activeIdx - 1 + CLUB_COMIC_BOOKS.length) % CLUB_COMIC_BOOKS.length];
    const nextBook = CLUB_COMIC_BOOKS[(activeIdx + 1) % CLUB_COMIC_BOOKS.length];

    boardOverlay.innerHTML = `
      <div class="px-board-backdrop" id="px-ov-bg"></div>
      <div class="cbs-modal-card" role="dialog" aria-label="Kệ sách truyện tranh CLB GDG-HUST">
        <button type="button" class="ck-close-btn" id="px-ov-close" aria-label="Đóng kệ sách">✕</button>

        <div class="btb-shelf-showcase cbs-top-shelf">
          <div class="btb-shelf-side-title">
            <span class="btb-kicker">KỆ SÁCH CLB</span>
            <strong>Truyện Vui GDG-HUST</strong>
          </div>
          <div class="btb-shelf-stage">
            <div class="btb-books-row">
              <div class="btb-bookend-art" aria-hidden="true">
                <img src="assets/club/library-green.png" alt="" class="px-art" style="height:38px;width:auto;" />
              </div>
              ${CLUB_COMIC_BOOKS.map(
                (bk, idx) => `
                  <button
                    type="button"
                    class="btb-book-spine cbs-spine-btn ${bk.id === activeBook.id ? "is-open-spine" : ""}"
                    data-book-id="${esc(bk.id)}"
                    style="--sp-bg:${bk.color};--sp-fg:${bk.fg};--sp-tilt:${bk.tilt};--sp-h:${bk.h}px;"
                  >
                    <span class="btb-spine-band"></span>
                    <span class="btb-spine-text">${esc(bk.spineTitle)}</span>
                    <span class="btb-spine-dot">#${idx + 1}</span>
                  </button>
                `
              ).join("")}
              <div class="btb-bookend-art" aria-hidden="true">
                <img src="assets/club/cat.png" alt="" class="px-art" style="height:34px;width:auto;" />
              </div>
            </div>
            <div class="btb-wood-ledge" aria-hidden="true"></div>
          </div>
        </div>

        <div class="cbs-open-book">
          <header class="cbs-book-head">
            <div>
              <span class="cbs-book-tag" style="background:${activeBook.color};color:${activeBook.fg};">${esc(activeBook.tag)}</span>
              <h3 class="cbs-book-title">${esc(activeBook.fullTitle)}</h3>
            </div>
            <div class="cbs-nav-btns">
              <button type="button" class="btn btn-subtle btn-sm" id="cbs-prev-btn">‹ Tập trước</button>
              <button type="button" class="btn btn-yellow btn-sm" id="cbs-next-btn">Tập tiếp ›</button>
            </div>
          </header>

          <div class="cbs-comic-grid">
            ${activeBook.panels
              .map(
                (pn, pIdx) => `
                  <section class="cbs-comic-panel" style="background:${pn.bg};">
                    <div class="cbs-panel-top">
                      <span class="cbs-panel-num">KHUNG ${pIdx + 1}</span>
                      <span class="cbs-panel-time">${esc(pn.badge)}</span>
                    </div>
                    <div class="cbs-panel-stage">
                      <img src="${pn.artLeft}" alt="" class="px-art cbs-stage-img is-left" />
                      <div class="cbs-speech-balloon">
                        <strong>${esc(pn.speaker)}:</strong>
                        <p>“${esc(pn.line)}”</p>
                      </div>
                      <img src="${pn.artRight}" alt="" class="px-art cbs-stage-img is-right" />
                    </div>
                    <div class="cbs-panel-caption">${esc(pn.caption)}</div>
                  </section>
                `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    document.getElementById("px-ov-bg").onclick = onClose;
    document.getElementById("px-ov-close").onclick = onClose;
    document.getElementById("cbs-prev-btn").onclick = () => onSelectBook(prevBook.id);
    document.getElementById("cbs-next-btn").onclick = () => onSelectBook(nextBook.id);
    boardOverlay.querySelectorAll("[data-book-id]").forEach((btn) => {
      btn.onclick = () => onSelectBook(btn.dataset.bookId);
    });
  }

  // ---------- 3. Hand-Painted Botanical Potted Flowers (6 Unique Flower Species!) ----------
  // Directly inspired by the 6 pastel botanical flowerpots reference:
  //   0: Golden Marigolds in Lavender Label Pot
  //   1: Crimson Camellia Twigs in Warm Stone Pot
  //   2: Sakura-Pink Primrose Rosette in Charcoal-Slate Pot
  //   3: Ivory-Cream Jasmine in Rounded Sky-Blue Pot
  //   4: Magenta Cyclamen in Soft Blush Pot
  //   5: Rose-Pink Yellow-Center Cosmos in Dusty-Plum Pot
  function drawFivePetalFlower(g, fx, fy, rPetal, petalCol, centerCol) {
    g.fillStyle = petalCol;
    for (let k = 0; k < 5; k++) {
      const ang = (k * Math.PI * 2) / 5 - Math.PI / 2;
      g.beginPath();
      g.arc(fx + Math.cos(ang) * (rPetal * 0.78), fy + Math.sin(ang) * (rPetal * 0.78), rPetal * 0.68, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = centerCol;
    g.beginPath();
    g.arc(fx, fy, rPetal * 0.44, 0, Math.PI * 2);
    g.fill();
  }

  function drawLeafOval(g, lx, ly, rx, ry, rotRad, fillHex, veinHex) {
    g.save();
    g.translate(lx, ly);
    g.rotate(rotRad);
    g.fillStyle = fillHex;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    if (veinHex) {
      g.strokeStyle = veinHex;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(-rx * 0.7, 0);
      g.lineTo(rx * 0.7, 0);
      g.stroke();
    }
    g.restore();
  }

  function drawBotanicalPottedPlant(g, cx, cy, variantIdx, watered, tick, scale, hasCan) {
    const sc = scale || 1;
    const v = Math.abs(variantIdx || 0) % 6;
    const sway = Math.sin((tick || 0) * 0.045 + v * 1.7) * 1.6;
    const boost = watered ? 1.09 : 1.0;

    const potStyles = [
      { body: "#CDB7D6", shade: "#B59BC0", rim: "#DAC8E2", tag: true }, // 0: Lavender pot + white label
      { body: "#E2DCD2", shade: "#CBC3B6", rim: "#EDE8DF", round: true }, // 1: Warm stone pot
      { body: "#7D8A8D", shade: "#647174", rim: "#94A1A4" }, // 2: Slate-grey pot
      { body: "#8AB6F5", shade: "#6C9CE6", rim: "#A6C8FA", round: true }, // 3: Sky-blue rounded pot
      { body: "#FADCE6", shade: "#F2C2D2", rim: "#FDEAF0" }, // 4: Soft blush-pink pot
      { body: "#AE8A97", shade: "#94707D", rim: "#C2A1AD" }, // 5: Dusty-plum pot
    ][v];

    g.save();
    g.translate(cx, cy);
    g.scale(sc, sc);

    // Soft ground shadow
    g.fillStyle = "rgba(30, 35, 45, 0.16)";
    g.beginPath();
    g.ellipse(0, 2, 16, 6.5, 0, 0, Math.PI * 2);
    g.fill();

    // Optional cute sky-blue watering can beside plant
    if (hasCan) {
      g.save();
      g.translate(21, 1);
      g.fillStyle = "rgba(30, 35, 45, 0.14)";
      g.beginPath();
      g.ellipse(0, 2, 8, 3.5, 0, 0, Math.PI * 2);
      g.fill();
      // Spout
      g.strokeStyle = "#2563EB";
      g.lineWidth = 2.6;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(4, -4);
      g.lineTo(11, -10);
      g.stroke();
      g.fillStyle = "#93C5FD";
      g.beginPath();
      g.ellipse(12, -11, 2.5, 1.6, -0.5, 0, Math.PI * 2);
      g.fill();
      // Handle
      g.strokeStyle = "#3B82F6";
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(-5, -6, 4.2, Math.PI * 0.5, Math.PI * 1.6);
      g.stroke();
      // Can body
      g.fillStyle = "#60A5FA";
      g.strokeStyle = "#1E3A8A";
      g.lineWidth = 1.1;
      g.beginPath();
      g.roundRect(-6, -10, 12, 11, 3);
      g.fill();
      g.stroke();
      g.restore();
    }

    // Ceramic Tapered / Rounded Pot Body
    const topW = 13.5;
    const botW = potStyles.round ? 10.2 : 9.8;
    const potH = 18.5;
    g.beginPath();
    g.moveTo(-topW, -potH);
    if (potStyles.round) {
      g.bezierCurveTo(-topW - 1.2, -potH * 0.35, -botW - 1.5, -1, -botW, 0);
      g.quadraticCurveTo(0, 3.2, botW, 0);
      g.bezierCurveTo(botW + 1.5, -1, topW + 1.2, -potH * 0.35, topW, -potH);
    } else {
      g.lineTo(-botW, 0);
      g.quadraticCurveTo(0, 2.8, botW, 0);
      g.lineTo(topW, -potH);
    }
    g.closePath();
    const potGrad = g.createLinearGradient(-topW, 0, topW, 0);
    potGrad.addColorStop(0, potStyles.rim);
    potGrad.addColorStop(0.55, potStyles.body);
    potGrad.addColorStop(1, potStyles.shade);
    g.fillStyle = potGrad;
    g.fill();
    g.strokeStyle = "rgba(38, 41, 48, 0.55)";
    g.lineWidth = 1.05;
    g.stroke();

    // Pot Top Rim + Rich Warm Terracotta Soil Ellipse
    g.fillStyle = potStyles.rim;
    g.beginPath();
    g.ellipse(0, -potH, topW + 0.6, 4.4, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = v === 1 || v === 4 || v === 5 ? "#A1622F" : "#C97A2B";
    g.beginPath();
    g.ellipse(0, -potH, topW - 1.8, 3.1, 0, 0, Math.PI * 2);
    g.fill();

    // Cute white ceramic label tag on Lavender Pot (`variant 0`)
    if (potStyles.tag) {
      g.fillStyle = "#FFFFFF";
      g.strokeStyle = "#64748B";
      g.lineWidth = 0.85;
      g.beginPath();
      g.roundRect(-6.5, -11.5, 13, 4.6, 1);
      g.fill();
      g.stroke();
    }

    // Species-specific Stems, Leaves & Blossoms!
    g.save();
    g.translate(0, -potH);
    g.scale(boost, boost);

    if (v === 0) {
      // 0: Golden-Orange Marigolds (`Cúc vạn thọ vàng cam`)
      const stalks = [
        { bx: -7, tx: -11 + sway, ty: -18, r: 4.2 },
        { bx: -3.5, tx: -5.5 + sway * 0.8, ty: -24, r: 3.8 },
        { bx: 0.5, tx: 0.5 + sway, ty: -29, r: 4.8 },
        { bx: 4.5, tx: 6.8 + sway * 0.9, ty: -24, r: 4.4 },
        { bx: 7.5, tx: 11.5 + sway * 0.7, ty: -19, r: 3.6 },
      ];
      stalks.forEach((st) => {
        g.strokeStyle = "#65A30D";
        g.lineWidth = 1.55;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(st.bx, 0);
        g.quadraticCurveTo((st.bx + st.tx) * 0.5, st.ty * 0.5, st.tx, st.ty);
        g.stroke();
        // Tiny opposite leaves along stem
        drawLeafOval(g, (st.bx + st.tx) * 0.5 - 2.6, st.ty * 0.48, 3.1, 1.4, -0.45, "#84CC16", null);
        drawLeafOval(g, (st.bx + st.tx) * 0.5 + 2.6, st.ty * 0.58, 3.1, 1.4, 0.45, "#65A30D", null);
        // Cupped green calyx + fluffy golden-orange marigold head
        g.fillStyle = "#65A30D";
        g.beginPath();
        g.arc(st.tx, st.ty + 1.5, st.r * 0.62, 0, Math.PI);
        g.fill();
        for (let p = -2; p <= 2; p++) {
          g.fillStyle = p % 2 === 0 ? "#F59E0B" : "#FBBF24";
          g.beginPath();
          g.ellipse(st.tx + p * 1.25, st.ty - 1.2, st.r * 0.48, st.r * 0.78, p * 0.16, 0, Math.PI * 2);
          g.fill();
        }
      });
    } else if (v === 1) {
      // 1: Crimson-Red Camellia Branching Shrub (`Hải đường / Đào đỏ`)
      const branches = [
        [0, 0, -9 + sway * 0.7, -16, -15 + sway, -31],
        [0, -3, -2 + sway * 0.6, -19, -4 + sway, -33],
        [0, -2, 6 + sway * 0.7, -17, 13 + sway, -29],
        [3, -10, 9 + sway * 0.8, -15, 16 + sway, -21],
      ];
      branches.forEach(([x0, y0, cx1, cy1, x2, y2]) => {
        g.strokeStyle = "#7C4728";
        g.lineWidth = 1.75;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo(cx1, cy1, x2, y2);
        g.stroke();
        // Pointed green leaves + crimson blossoms along twig
        for (let t = 0.32; t <= 0.95; t += 0.3) {
          const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx1 + t * t * x2;
          const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy1 + t * t * y2;
          drawLeafOval(g, px - 2.8, py - 1, 3.4, 1.5, -0.6, "#4D7C0F", null);
          drawLeafOval(g, px + 2.8, py - 2, 3.4, 1.5, 0.6, "#65A30D", null);
          g.fillStyle = "#E11D48";
          g.beginPath();
          g.arc(px + (t > 0.6 ? -1.5 : 1.5), py - 2.4, 2.8, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#FDA4AF";
          g.beginPath();
          g.arc(px + (t > 0.6 ? -2.1 : 1.0), py - 3.1, 1.1, 0, Math.PI * 2);
          g.fill();
        }
      });
    } else if (v === 2) {
      // 2: Pastel Sakura-Pink Primrose with Basal Leaf Rosette (`Anh thảo hồng phấn`)
      const leafAngles = [-2.5, -1.8, -0.5, 0.5, 1.55];
      leafAngles.forEach((ang, li) => {
        const lx = Math.cos(ang) * 7.5;
        const ly = Math.sin(ang) * 3.2 + 1.5;
        drawLeafOval(g, lx, ly, 6.8, 3.6, ang * 0.35, li % 2 === 0 ? "#4D9A2A" : "#65B738", "#A3E635");
      });
      const blooms = [
        { x: -8 + sway, y: -14 },
        { x: -2.5 + sway * 0.9, y: -22 },
        { x: 4.5 + sway, y: -20 },
        { x: 8.5 + sway * 0.8, y: -13 },
      ];
      blooms.forEach((bl) => {
        g.strokeStyle = "#65A30D";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(bl.x * 0.2, -1);
        g.quadraticCurveTo(bl.x * 0.55, bl.y * 0.5, bl.x, bl.y);
        g.stroke();
        drawFivePetalFlower(g, bl.x, bl.y, 4.4, "#F9A8D4", "#E11D48");
      });
    } else if (v === 3) {
      // 3: Ivory-Cream Jasmine in Sky-Blue Rounded Pot (`Trà / Nhài trắng kem`)
      const stems = [
        [-4, 0, -7 + sway, -24],
        [0, 0, 0 + sway * 0.9, -29],
        [5, 0, 8 + sway * 0.8, -22],
      ];
      stems.forEach(([sx0, sy0, sx1, sy1]) => {
        g.strokeStyle = "#8C5230";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(sx0, sy0);
        g.lineTo(sx1, sy1);
        g.stroke();
        drawLeafOval(g, (sx0 + sx1) * 0.5 - 4, sy1 * 0.45, 4.2, 2.2, -0.4, "#65A30D", null);
        drawLeafOval(g, (sx0 + sx1) * 0.5 + 4, sy1 * 0.65, 4.2, 2.2, 0.4, "#15803D", null);
      });
      [
        [-7 + sway, -12],
        [-3 + sway, -21],
        [0.5 + sway, -28],
        [7.5 + sway * 0.8, -19],
      ].forEach(([fx, fy]) => {
        drawFivePetalFlower(g, fx, fy, 4.5, "#FFFBEB", "#FB7185");
      });
    } else if (v === 4) {
      // 4: Magenta Cyclamen with Deep Forest Heart Leaves (`Tiên khách lai hồng`)
      const stems = [
        [-6, -2, -8 + sway, -23],
        [-2, -2, -2 + sway, -26],
        [2.5, -2, 3.5 + sway, -25],
        [6.5, -2, 9 + sway, -21],
      ];
      stems.forEach(([x0, y0, x1, y1]) => {
        g.strokeStyle = "#4D7C0F";
        g.lineWidth = 1.45;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
        // Swept-back cyclamen butterfly petals
        g.fillStyle = "#F472B6";
        g.beginPath();
        g.ellipse(x1 - 2, y1 - 2.5, 2.6, 4.8, -0.25, 0, Math.PI * 2);
        g.ellipse(x1 + 2, y1 - 2.5, 2.6, 4.8, 0.25, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#DB2777";
        g.beginPath();
        g.arc(x1, y1 + 1, 2.2, 0, Math.PI * 2);
        g.fill();
      });
      // Lush dark-emerald patterned foliage mound at rim
      [-8, -3, 3, 8, 0].forEach((lx, idx) => {
        drawLeafOval(g, lx, -3 - (idx % 2) * 3, 5.2, 4.2, (lx * 0.05), idx % 2 === 0 ? "#166534" : "#3F6212", "#86EFAC");
      });
    } else {
      // 5: Rose-Pink Yellow-Center Cosmos (`Đồng tiền / Lưu ly hồng nhụy vàng`)
      const blooms = [
        { bx: -6, x: -9 + sway, y: -15 },
        { bx: -3, x: -5 + sway, y: -23 },
        { bx: 0, x: -1 + sway, y: -29 },
        { bx: 2, x: 4.5 + sway, y: -23 },
        { bx: 5.5, x: 9.5 + sway, y: -17 },
      ];
      blooms.forEach((b) => {
        g.strokeStyle = "#65A30D";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(b.bx, 0);
        g.lineTo(b.x, b.y);
        g.stroke();
        drawLeafOval(g, b.bx - 2.5, -5, 3.4, 1.6, -0.5, "#4D7C0F", null);
        drawLeafOval(g, b.bx + 2.5, -7, 3.4, 1.6, 0.5, "#65A30D", null);
        drawFivePetalFlower(g, b.x, b.y, 4.1, "#F472B6", "#FACC15");
      });
    }

    // Sparkling golden star motes if freshly watered!
    if (watered) {
      g.fillStyle = "#FACC15";
      [
        [-11, -28],
        [11, -25],
      ].forEach(([sx, sy], si) => {
        const pulse = 1.3 + Math.abs(Math.sin((tick || 0) * 0.08 + si)) * 1.2;
        g.beginPath();
        g.arc(sx, sy, pulse, 0, Math.PI * 2);
        g.fill();
      });
    }

    g.restore();
    g.restore();
  }

  // ---------- 4. Dynamic Real-Time Window, Sunbeams, Rain, Stars & Interactive Curtains ----------
  function renderInteriorWindowAndSky(api) {
    const {
      g,
      tick,
      skyPhase,
      curtainsClosed,
      imgBank,
      isoProject,
      drawIsoBox,
      drawIsoTilePoly,
      drawLeftWallQuad,
      drawOnLeftWall,
      DARK_EDGE,
    } = api;

    if (!curtainsClosed) {
      if (skyPhase === "morning") {
        g.save();
        const b0 = isoProject(0.32, 8.40, 96);
        const b1 = isoProject(0.32, 12.10, 96);
        const f1 = isoProject(6.35, 12.65, 0);
        const f0 = isoProject(6.35, 8.75, 0);
        const sunGrad = g.createLinearGradient(b0.x, b0.y, f1.x, f1.y);
        sunGrad.addColorStop(0, "rgba(255, 224, 102, 0.44)");
        sunGrad.addColorStop(0.55, "rgba(255, 236, 153, 0.24)");
        sunGrad.addColorStop(1, "rgba(255, 245, 190, 0)");
        g.beginPath();
        g.moveTo(b0.x, b0.y);
        g.lineTo(b1.x, b1.y);
        g.lineTo(f1.x, f1.y);
        g.lineTo(f0.x, f0.y);
        g.closePath();
        g.fillStyle = sunGrad;
        g.fill();

        drawIsoTilePoly(0.34, 8.45, 5.20, 3.85, "rgba(255, 232, 128, 0.36)", null);
        for (let m = 0; m < 8; m++) {
          const mgx = 0.9 + ((m * 0.62 + tick * 0.008) % 4.3);
          const mgy = 8.7 + ((m * 0.47) % 3.2);
          const mz = 14 + Math.sin(tick * 0.05 + m * 1.4) * 10 + (4.5 - mgx) * 11;
          const mp = isoProject(mgx, mgy, mz);
          g.fillStyle = "rgba(255, 250, 205, 0.85)";
          g.beginPath();
          g.arc(mp.x, mp.y, 1.8, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      } else if (skyPhase === "noon") {
        drawIsoTilePoly(0.34, 8.45, 2.55, 3.65, "rgba(224, 242, 254, 0.34)", null);
      } else if (skyPhase === "afternoon") {
        drawIsoTilePoly(0.34, 8.45, 2.15, 3.65, "rgba(148, 163, 184, 0.16)", null);
      } else {
        drawIsoTilePoly(0.34, 8.45, 2.40, 3.65, "rgba(147, 197, 253, 0.14)", null);
      }
    }

    drawLeftWallQuad(8.35, 12.20, 28, 110, "#334155", DARK_EDGE, 1.5);

    const skyColors = {
      morning: { upper: "#7DD3FC", lower: "#FEF08A" },
      noon: { upper: "#BAE6FD", lower: "#F0F9FF" },
      afternoon: { upper: "#64748B", lower: "#94A3B8" },
      night: { upper: "#0F172A", lower: "#1E293B" },
    }[skyPhase] || { upper: "#BAE6FD", lower: "#F0F9FF" };

    drawLeftWallQuad(8.50, 12.05, 33, 105, skyColors.upper, "#475569", 1.0);
    drawLeftWallQuad(8.50, 12.05, 33, 62, skyColors.lower, null);

    drawOnLeftWall(10.28, 66, () => {
      g.save();
      g.beginPath();
      g.rect(-56, -37, 112, 70);
      g.clip();

      if (skyPhase === "morning") {
        const pulse = Math.sin(tick * 0.06) * 2;
        g.fillStyle = "rgba(253, 224, 71, 0.42)";
        g.beginPath();
        g.arc(-28, -18, 18 + pulse, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#FACC15";
        g.beginPath();
        g.arc(-28, -18, 10.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#FEF9C3";
        g.beginPath();
        g.arc(-28, -18, 6.5, 0, Math.PI * 2);
        g.fill();
      } else if (skyPhase === "noon") {
        const drift = ((tick * 0.25) % 130) - 65;
        if (imgBank.cloud1 && imgBank.cloud1.complete && imgBank.cloud1.naturalWidth) {
          g.imageSmoothingEnabled = false;
          g.drawImage(imgBank.cloud1, drift, -30, 38, 15);
          g.drawImage(imgBank.cloud1, drift - 68, -22, 32, 13);
        }
      } else if (skyPhase === "afternoon") {
        g.fillStyle = "#475569";
        g.beginPath();
        g.roundRect(-52, -36, 104, 14, 6);
        g.fill();
        g.strokeStyle = "rgba(186, 230, 253, 0.82)";
        g.lineWidth = 1.25;
        for (let r = 0; r < 16; r++) {
          const rx = -50 + (((r * 11 - tick * 0.9) % 104 + 104) % 104);
          const ry = -30 + ((r * 17 + tick * 2.6) % 62);
          g.beginPath();
          g.moveTo(rx, ry);
          g.lineTo(rx - 4, ry + 9);
          g.stroke();
        }
      } else {
        for (let s = 0; s < 18; s++) {
          const sx = -50 + ((s * 19 + 7) % 100);
          const sy = -33 + ((s * 13 + 5) % 44);
          const twk = 0.45 + 0.55 * Math.abs(Math.sin(tick * 0.07 + s * 1.9));
          g.fillStyle = `rgba(254, 249, 195, ${twk.toFixed(2)})`;
          g.fillRect(sx, sy, s % 3 === 0 ? 2.4 : 1.6, s % 3 === 0 ? 2.4 : 1.6);
        }
        g.fillStyle = "#FEF08A";
        g.beginPath();
        g.arc(30, -20, 8.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#0F172A";
        g.beginPath();
        g.arc(33.5, -22, 7.5, 0, Math.PI * 2);
        g.fill();
      }

      if (imgBank.b1 && imgBank.b1.complete && imgBank.b1.naturalWidth) {
        g.imageSmoothingEnabled = false;
        g.globalAlpha = skyPhase === "night" ? 0.65 : 0.95;
        g.drawImage(imgBank.b1, -48, -2, 42, 28);
      }
      if (imgBank.c7 && imgBank.c7.complete && imgBank.c7.naturalWidth) {
        g.imageSmoothingEnabled = false;
        g.globalAlpha = skyPhase === "night" ? 0.65 : 0.95;
        g.drawImage(imgBank.c7, 6, -6, 46, 32);
      }
      g.globalAlpha = 1;
      g.imageSmoothingEnabled = true;
      g.restore();
    });

    drawLeftWallQuad(9.65, 9.73, 33, 105, "#334155", null);
    drawLeftWallQuad(10.85, 10.93, 33, 105, "#334155", null);
    drawLeftWallQuad(8.50, 12.05, 84, 87, "#334155", null);
    drawIsoBox(0.30, 8.28, 0.18, 4.00, 25, 3.5, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);

    drawIsoBox(0.32, 8.08, 0.12, 4.40, 111, 2.8, "#64748B", "#475569", "#334155", DARK_EDGE);

    if (curtainsClosed) {
      const foldCount = 16;
      const startGy = 8.22;
      const foldStep = 4.04 / foldCount;
      for (let f = 0; f < foldCount; f++) {
        const cTop = f % 2 === 0 ? "#B8AA96" : "#9E907D";
        const cLeft = f % 2 === 0 ? "#9C8E7B" : "#877A68";
        drawIsoBox(0.33, startGy + f * foldStep, 0.18, foldStep - 0.01, 18, 93, cTop, cLeft, "#786C5C", DARK_EDGE);
      }
      drawLeftWallQuad(10.22, 10.27, 18, 110, "#574C3F", null);
    } else {
      [0, 0.18, 0.36].forEach((off, pIdx) => {
        const cTop = pIdx % 2 === 0 ? "#A89F91" : "#968C7E";
        drawIsoBox(0.32, 8.15 + off, 0.18, 0.17, 14, 97, cTop, "#8C8275", "#786E62", DARK_EDGE);
        drawIsoBox(0.32, 11.82 + off, 0.18, 0.17, 14, 97, cTop, "#8C8275", "#786E62", DARK_EDGE);
      });
    }
  }

  // ---------- 5. Interactive Split Air Conditioner + Animated Cool Airflow Plume ----------
  function renderInteractiveAcUnit(api) {
    const { g, tick, acOn, isoProject, drawIsoBox, DARK_EDGE } = api;

    drawIsoBox(0.30, 0.82, 0.38, 1.32, 98, 17, "#FFFFFF", "#F1F5F9", "#E2E8F0", DARK_EDGE);
    if (acOn) {
      drawIsoBox(0.36, 0.88, 0.34, 1.20, 95.5, 2.5, "#BAE6FD", "#38BDF8", "#0284C7", DARK_EDGE);
    } else {
      drawIsoBox(0.34, 0.88, 0.30, 1.20, 99, 3, "#CBD5E1", "#94A3B8", "#64748B", null);
    }

    const acLed = isoProject(0.68, 1.96, 106);
    g.fillStyle = acOn ? "#06B6D4" : "#94A3B8";
    g.beginPath();
    g.arc(acLed.x, acLed.y, 2.1, 0, Math.PI * 2);
    g.fill();

    if (acOn) {
      g.save();
      for (let s = 0; s < 4; s++) {
        const baseGy = 0.96 + s * 0.33;
        const phase = (tick * 0.045 + s * 0.85) % 1;
        const pStart = isoProject(0.68, baseGy, 95);
        const pMid = isoProject(1.85, baseGy + 0.15 + Math.sin(tick * 0.06 + s) * 0.12, 81);
        const pEnd = isoProject(3.35, baseGy + 0.35, 64);

        const mistGrad = g.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
        mistGrad.addColorStop(0, "rgba(56, 189, 248, 0.48)");
        mistGrad.addColorStop(0.55, "rgba(186, 230, 253, 0.28)");
        mistGrad.addColorStop(1, "rgba(224, 242, 254, 0)");

        g.strokeStyle = mistGrad;
        g.lineWidth = 3.2;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(pStart.x, pStart.y);
        g.quadraticCurveTo(pMid.x, pMid.y, pEnd.x, pEnd.y);
        g.stroke();

        const puffGx = 0.75 + phase * 2.55;
        const puffGy = baseGy + phase * 0.32;
        const puffZ = 95 - phase * 30;
        const puffPt = isoProject(puffGx, puffGy, puffZ);
        g.fillStyle = `rgba(186, 230, 253, ${(0.65 * (1 - phase)).toFixed(2)})`;
        g.beginPath();
        g.arc(puffPt.x, puffPt.y, 2.2 + phase * 2.5, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
  }

  // ---------- 6. Organic Realistic Trees, Tall Coconut Palms & Animated Club Puppy ----------
  function drawOrganicCanopyTree(g, isoProject, tgx, tgy, scale, paletteType, tick, bounceBoost) {
    const base = isoProject(tgx, tgy, 0);
    const sway = Math.sin(tick * 0.04 + tgx * 1.3 + (bounceBoost ? tick * 0.3 : 0)) * 2.2;
    const sc = scale || 1;

    g.save();
    g.translate(base.x, base.y);
    g.scale(sc, sc);

    // Soft tree ground shadow
    g.fillStyle = "rgba(25, 35, 22, 0.20)";
    g.beginPath();
    g.ellipse(4, 3, 28, 12, 0, 0, Math.PI * 2);
    g.fill();

    // Natural branching wooden trunk (curved Y-branches like Reference Image 2!)
    g.strokeStyle = "#5C3D24";
    g.lineCap = "round";
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(0, 1);
    g.quadraticCurveTo(-2, -16, sway * 0.3, -32);
    g.stroke();

    g.lineWidth = 3.8;
    g.beginPath();
    g.moveTo(-1, -18);
    g.quadraticCurveTo(-12, -26, -16 + sway * 0.5, -36);
    g.moveTo(1, -20);
    g.quadraticCurveTo(12, -28, 16 + sway * 0.5, -38);
    g.stroke();

    // Multi-layered soft organic foliage clouds
    const cols =
      paletteType === "golden"
        ? { dark: "#4D7C0F", mid: "#65A30D", light: "#A3E635", bloom: "#FACC15", bloomHi: "#FEF08A" }
        : paletteType === "white_bloom"
        ? { dark: "#2F6F3E", mid: "#479958", light: "#74C686", bloom: "#F8FAFC", bloomHi: "#E2E8F0" }
        : { dark: "#1E6B34", mid: "#2F944A", light: "#5EC274", bloom: "#FB7185", bloomHi: "#FDE047" };

    const puffs = [
      { x: -18 + sway * 0.7, y: -38, rx: 16, ry: 12, c: cols.dark },
      { x: 18 + sway * 0.7, y: -39, rx: 16, ry: 12, c: cols.dark },
      { x: 0 + sway * 0.8, y: -35, rx: 20, ry: 14, c: cols.dark },
      { x: -13 + sway * 0.9, y: -46, rx: 16, ry: 12.5, c: cols.mid },
      { x: 13 + sway * 0.9, y: -47, rx: 16, ry: 12.5, c: cols.mid },
      { x: 0 + sway, y: -53, rx: 18, ry: 13.5, c: cols.mid },
      { x: -6 + sway, y: -57, rx: 12, ry: 9, c: cols.light },
      { x: 8 + sway, y: -54, rx: 11, ry: 8.5, c: cols.light },
    ];
    puffs.forEach((pf) => {
      g.fillStyle = pf.c;
      g.beginPath();
      g.ellipse(pf.x, pf.y, pf.rx, pf.ry, 0, 0, Math.PI * 2);
      g.fill();
    });

    // Delicate blossom clusters across canopy crown
    const blossoms = [
      [-16, -44],
      [-7, -56],
      [4, -59],
      [15, -48],
      [-2, -45],
      [10, -40],
    ];
    blossoms.forEach(([bx, by], bi) => {
      g.fillStyle = bi % 2 === 0 ? cols.bloom : cols.bloomHi;
      g.beginPath();
      g.arc(bx + sway, by, 2.7, 0, Math.PI * 2);
      g.arc(bx + 3 + sway, by + 1.5, 2.1, 0, Math.PI * 2);
      g.fill();
    });

    g.restore();
  }

  // Tall Graceful Tropical Coconut Palm Tree (`trồng thêm cây dừa cao cao ý`)
  function drawTallCoconutPalm(g, isoProject, tgx, tgy, scale, leanDir, tick, bounceBoost) {
    const base = isoProject(tgx, tgy, 0);
    const sc = scale || 1;
    const lean = leanDir || 1;
    const breeze = Math.sin(tick * 0.042 + tgx + (bounceBoost ? tick * 0.28 : 0)) * 3.2;

    g.save();
    g.translate(base.x, base.y);
    g.scale(sc, sc);

    // Palm ground shadow
    g.fillStyle = "rgba(25, 35, 22, 0.18)";
    g.beginPath();
    g.ellipse(lean * 12, 3, 26, 10, 0, 0, Math.PI * 2);
    g.fill();

    // Tall curved segmented coconut trunk (`88px` tall!)
    const topX = lean * 18 + breeze * 0.65;
    const topY = -88;
    const ctrlX = lean * 24 + breeze * 0.3;
    const ctrlY = -44;

    // Trunk base root flare + 14 natural ring segments tapering up
    const segs = 15;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const x0 = (1 - t0) * (1 - t0) * 0 + 2 * (1 - t0) * t0 * ctrlX + t0 * t0 * topX;
      const y0 = (1 - t0) * (1 - t0) * 0 + 2 * (1 - t0) * t0 * ctrlY + t0 * t0 * topY;
      const x1 = (1 - t1) * (1 - t1) * 0 + 2 * (1 - t1) * t1 * ctrlX + t1 * t1 * topX;
      const y1 = (1 - t1) * (1 - t1) * 0 + 2 * (1 - t1) * t1 * ctrlY + t1 * t1 * topY;
      const w = 9.2 - t0 * 4.4;
      g.strokeStyle = i % 2 === 0 ? "#8B5E3C" : "#A47551";
      g.lineWidth = w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }

    // Cluster of 4 ripe brown & fresh green Coconuts nestled right under the fronds!
    const cocoCols = ["#78350F", "#92400E", "#65A30D", "#854D0E"];
    [
      [-5, 3],
      [4, 4],
      [-1, 6],
      [6, 1],
    ].forEach(([cx, cy], ci) => {
      g.fillStyle = cocoCols[ci];
      g.strokeStyle = "#292524";
      g.lineWidth = 0.9;
      g.beginPath();
      g.arc(topX + cx, topY + cy, 4.1, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });

    // 7 Long Graceful Arching Feathery Coconut Fronds (`tàu lá dừa cao rủ cong`)
    const fronds = [
      { dx: -44, dy: 8, cy: -22, col: "#15803D" },
      { dx: 44, dy: 10, cy: -20, col: "#15803D" },
      { dx: -36, dy: -16, cy: -30, col: "#16A34A" },
      { dx: 38, dy: -15, cy: -28, col: "#16A34A" },
      { dx: -24, dy: 24, cy: -8, col: "#22C55E" },
      { dx: 26, dy: 23, cy: -8, col: "#22C55E" },
      { dx: lean * 8, dy: -26, cy: -34, col: "#4ADE80" },
    ];
    fronds.forEach((fr, fi) => {
      const swayTip = Math.sin(tick * 0.055 + fi * 1.1) * 2.5;
      const ex = topX + fr.dx + swayTip;
      const ey = topY + fr.dy + Math.abs(swayTip) * 0.4;
      const mx = topX + fr.dx * 0.52;
      const my = topY + fr.cy;

      // Central frond rib
      g.strokeStyle = "#166534";
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(topX, topY);
      g.quadraticCurveTo(mx, my, ex, ey);
      g.stroke();

      // Feathery leaflets hanging along the arch
      g.strokeStyle = fr.col;
      g.lineWidth = 1.65;
      for (let s = 0.16; s <= 0.96; s += 0.11) {
        const px = (1 - s) * (1 - s) * topX + 2 * (1 - s) * s * mx + s * s * ex;
        const py = (1 - s) * (1 - s) * topY + 2 * (1 - s) * s * my + s * s * ey;
        const droop = (1 - Math.abs(s - 0.55)) * 10.5;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + (fr.dx >= 0 ? 3.5 : -3.5), py + droop);
        g.moveTo(px, py);
        g.lineTo(px + (fr.dx >= 0 ? -2.2 : 2.2), py + droop * 0.72);
        g.stroke();
      }
    });

    g.restore();
  }

  // Blooming Hydrangea / Flower Bush Cluster (Image 2 Corner Garden Beds!)
  function drawHydrangeaCluster(g, isoProject, gx, gy, bloomHexA, bloomHexB, tick) {
    const pt = isoProject(gx, gy, 0);
    const sway = Math.sin(tick * 0.04 + gx) * 0.8;
    g.save();
    g.translate(pt.x, pt.y);

    g.fillStyle = "rgba(25, 35, 22, 0.16)";
    g.beginPath();
    g.ellipse(0, 2, 18, 8, 0, 0, Math.PI * 2);
    g.fill();

    // Rich dark-green foliage cushion
    [
      [-9, -4, 10, 7, "#166534"],
      [9, -4, 10, 7, "#166534"],
      [0, -8, 13, 9, "#15803D"],
      [-5, -9, 9, 7, "#22C55E"],
      [6, -9, 9, 7, "#22C55E"],
    ].forEach(([lx, ly, rx, ry, col]) => {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(lx + sway * 0.5, ly, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    });

    // Clustered hydrangea pom-pom blooms
    [
      [-8, -10, bloomHexA],
      [0, -14, bloomHexB],
      [8, -10, bloomHexA],
      [-3, -7, bloomHexB],
      [5, -7, bloomHexB],
    ].forEach(([bx, by, bCol]) => {
      g.fillStyle = bCol;
      for (let d = 0; d < 4; d++) {
        const a = (d * Math.PI) / 2;
        g.beginPath();
        g.arc(bx + sway + Math.cos(a) * 2.1, by + Math.sin(a) * 1.8, 2.6, 0, Math.PI * 2);
        g.fill();
      }
    });
    g.restore();
  }

  // Adorable Animated Golden Shiba / Corgi Club Puppy + Tether / Held Leash!
  function drawClubPuppy(g, dogScreenPt, leashStartPt, tick, isMoving, isEating, facingRight) {
    // 1. Curved Leash (from Wooden Post OR from Player's Hand to Puppy's Red Collar!)
    if (leashStartPt) {
      const collarX = dogScreenPt.x + (facingRight ? 6 : -6);
      const collarY = dogScreenPt.y - 11;
      const midX = (leashStartPt.x + collarX) * 0.5;
      const sag = Math.min(18, Math.max(5, 16 - Math.hypot(collarX - leashStartPt.x, collarY - leashStartPt.y) * 0.08));
      const midY = Math.max(leashStartPt.y, collarY) + sag;

      g.save();
      g.strokeStyle = "#78350F";
      g.lineWidth = 1.65;
      g.setLineDash([3, 1.5]);
      g.beginPath();
      g.moveTo(leashStartPt.x, leashStartPt.y);
      g.quadraticCurveTo(midX, midY, collarX, collarY);
      g.stroke();
      g.restore();
    }

    // 2. Animated Golden Shiba Puppy
    g.save();
    g.translate(dogScreenPt.x, dogScreenPt.y);
    if (!facingRight) g.scale(-1, 1);

    const trot = isMoving ? Math.sin(tick * 0.35) * 2.6 : 0;
    const bounce = isMoving ? Math.abs(Math.sin(tick * 0.35)) * -2.2 : isEating ? Math.sin(tick * 0.25) * 1.2 : 0;
    const wag = Math.sin(tick * (isEating || isMoving ? 0.42 : 0.22)) * 4;

    // Ground shadow
    g.fillStyle = "rgba(30, 35, 45, 0.2)";
    g.beginPath();
    g.ellipse(0, 1.5, 11, 4.5, 0, 0, Math.PI * 2);
    g.fill();

    // Animated Paws
    g.strokeStyle = "#92400E";
    g.lineWidth = 2.8;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-5, -5 + bounce);
    g.lineTo(-6 - trot, 0);
    g.moveTo(-2, -5 + bounce);
    g.lineTo(-1 + trot, 0);
    g.moveTo(4, -5 + bounce);
    g.lineTo(4 + trot, 0);
    g.moveTo(7, -5 + bounce);
    g.lineTo(8 - trot, 0);
    g.stroke();

    // Fluffy Curled Shiba Tail (wagging!)
    g.strokeStyle = "#D97706";
    g.lineWidth = 3.8;
    g.beginPath();
    g.moveTo(-8, -10 + bounce);
    g.quadraticCurveTo(-14, -17 + bounce + wag * 0.5, -10 + wag * 0.4, -19 + bounce);
    g.stroke();

    // Plump Golden-Tan Body + Cream Belly
    g.fillStyle = "#EA8C28";
    g.strokeStyle = "#262930";
    g.lineWidth = 1.15;
    g.beginPath();
    g.ellipse(0, -9.5 + bounce, 9.5, 6.2, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = "#FEF3C7";
    g.beginPath();
    g.ellipse(3.5, -8 + bounce, 5.2, 3.8, 0, 0, Math.PI * 2);
    g.fill();

    // Red Collar + Tiny Golden Bell
    g.strokeStyle = "#DC2626";
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(4.5, -13.5 + bounce);
    g.lineTo(7.5, -8.5 + bounce);
    g.stroke();
    g.fillStyle = "#FACC15";
    g.beginPath();
    g.arc(7.5, -8 + bounce, 1.8, 0, Math.PI * 2);
    g.fill();

    // Head (Tilts down toward food bowl when `isEating`!)
    const headY = (isEating ? -10.5 : -14.5) + bounce;
    const headX = isEating ? 9.5 : 7.5;

    // Perky Triangular Shiba Ears
    g.fillStyle = "#D97706";
    g.strokeStyle = "#262930";
    g.lineWidth = 1.05;
    g.beginPath();
    g.moveTo(headX - 4, headY - 4);
    g.lineTo(headX - 5.5, headY - 10);
    g.lineTo(headX - 0.5, headY - 5.5);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(headX + 0.5, headY - 5);
    g.lineTo(headX + 2.5, headY - 10.5);
    g.lineTo(headX + 4.5, headY - 4);
    g.closePath();
    g.fill();
    g.stroke();

    // Round Puppy Head + Cream Cheeks + Cute Nose & Eye
    g.fillStyle = "#F59E0B";
    g.beginPath();
    g.arc(headX, headY, 6.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = "#FFFBEB";
    g.beginPath();
    g.ellipse(headX + 2.6, headY + 1.6, 4.0, 3.0, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#18191C";
    g.beginPath();
    g.arc(headX + 2.0, headY - 1.1, 1.15, 0, Math.PI * 2);
    g.arc(headX + 6.0, headY + 0.6, 1.35, 0, Math.PI * 2);
    g.fill();

    g.restore();

    // Floating Pink Hearts `♥` when puppy is eating or being walked!
    if (isEating) {
      const hy = dogScreenPt.y - 26 - ((tick * 0.5) % 12);
      g.save();
      g.fillStyle = "#EC4899";
      g.font = "900 11px 'Google Sans', sans-serif";
      g.textAlign = "center";
      g.fillText("♥", dogScreenPt.x + 4, hy);
      g.restore();
    }
  }

  // ---------- 7. Complete Realistic 3D Exterior Clubhouse, Pergola Café & Garden ----------
  function renderExteriorClubhouseScene(api) {
    const {
      g,
      tick,
      skyPhase,
      allInteriorOff,
      extState,
      courtyardActors,
      speechBubbles,
      clickRipple,
      isoProject,
      drawIsoBox,
      drawIsoTilePoly,
      drawSpriteCrisp,
      drawOnlineHeadNameTag,
      LOGICAL_W,
      LOGICAL_H,
      TILE_W,
      TILE_H,
      DARK_EDGE,
    } = api;

    // 1. Ambient Sky Aura
    g.save();
    if (skyPhase === "night") {
      const nightGrad = g.createLinearGradient(0, 0, 0, LOGICAL_H);
      nightGrad.addColorStop(0, "rgba(15, 23, 42, 0.22)");
      nightGrad.addColorStop(0.55, "rgba(30, 41, 59, 0.08)");
      nightGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      g.fillStyle = nightGrad;
      g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      for (let s = 0; s < 26; s++) {
        const sx = 90 + ((s * 83 + 29) % (LOGICAL_W - 180));
        const sy = 18 + ((s * 37 + 11) % 145);
        const alpha = 0.35 + 0.6 * Math.abs(Math.sin(tick * 0.06 + s));
        g.fillStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
        g.beginPath();
        g.arc(sx, sy, s % 4 === 0 ? 2.1 : 1.4, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(LOGICAL_W - 180, 62, 14, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#FAF6ED";
      g.beginPath();
      g.arc(LOGICAL_W - 173, 57, 12, 0, Math.PI * 2);
      g.fill();
    } else if (skyPhase === "morning") {
      const sunGrad = g.createRadialGradient(210, 68, 8, 210, 68, 220);
      sunGrad.addColorStop(0, "rgba(253, 224, 71, 0.42)");
      sunGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.14)");
      sunGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      g.fillStyle = sunGrad;
      g.fillRect(0, 0, LOGICAL_W, 320);
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(210, 68, 16, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // 2. WIDE ARCHITECTURAL GARDEN DIORAMA PLINTH (`gx: 0.5..17.7, gy: 0.6..13.9`)
    const sh0 = isoProject(0.5, 0.6, -16);
    const sh1 = isoProject(17.9, 0.6, -16);
    const sh2 = isoProject(17.9, 14.1, -16);
    const sh3 = isoProject(0.5, 14.1, -16);
    g.fillStyle = "rgba(30, 35, 45, 0.14)";
    g.beginPath();
    g.moveTo(sh0.x, sh0.y + 8);
    g.lineTo(sh1.x + 12, sh1.y + 10);
    g.lineTo(sh2.x, sh2.y + 18);
    g.lineTo(sh3.x - 12, sh3.y + 10);
    g.closePath();
    g.fill();

    // Architectural Travertine Stone Curb Rim
    drawIsoBox(0.5, 0.6, 17.2, 13.3, -14, 14, "#F2EEE5", "#DFD8C8", "#C8BFA9", DARK_EDGE);

    // Rich Natural Multi-Tone Emerald Lawn
    drawIsoTilePoly(0.92, 0.95, 16.36, 12.55, "#59A83B", "#397223", 0.2, 1.1);
    for (let gx = 1; gx < 17; gx++) {
      for (let gy = 1; gy < 13; gy++) {
        if ((gx + gy) % 2 === 0) {
          drawIsoTilePoly(gx, gy, 1, 1, "rgba(187, 247, 130, 0.12)", null, 0.22);
        }
      }
    }

    // 3A. NATURAL RIVER-PEBBLE BED & ORGANIC WHITE STEPPING STONES (Reference Image 2!)
    // Pebble bed strip leading up to Entrance Steps & branching right to the Wooden Café Deck
    drawIsoTilePoly(7.05, 10.15, 2.70, 3.32, "#6E7885", "rgba(51,65,85,0.45)", 0.3, 0.9);
    drawIsoTilePoly(9.75, 10.45, 3.65, 1.35, "#6E7885", "rgba(51,65,85,0.4)", 0.3, 0.8);

    // Subtle river pebble dots
    g.fillStyle = "rgba(226, 232, 240, 0.28)";
    for (let p = 0; p < 38; p++) {
      const pgx = 7.2 + ((p * 0.43) % 2.4);
      const pgy = 10.4 + ((p * 0.37) % 2.9);
      const ppt = isoProject(pgx, pgy, 0.35);
      g.beginPath();
      g.arc(ppt.x, ppt.y, 1.5, 0, Math.PI * 2);
      g.fill();
    }

    // Irregular Organic Rounded White Limestone Stepping Stones!
    const steppingStones = [
      { gx: 7.78, gy: 12.95, rx: 19, ry: 9, rot: -0.08 },
      { gx: 8.95, gy: 12.55, rx: 18, ry: 8.5, rot: 0.12 },
      { gx: 7.82, gy: 12.02, rx: 20, ry: 9.2, rot: 0.05 },
      { gx: 8.88, gy: 11.55, rx: 19, ry: 8.8, rot: -0.1 },
      { gx: 8.35, gy: 11.08, rx: 24, ry: 9.5, rot: 0 },
      // Branching stepping stones over to Café Deck (`gx: 10.2 .. 12.8`)
      { gx: 10.35, gy: 11.12, rx: 16, ry: 7.8, rot: 0.14 },
      { gx: 11.45, gy: 11.08, rx: 17, ry: 8.0, rot: -0.08 },
      { gx: 12.55, gy: 11.02, rx: 16, ry: 7.8, rot: 0.1 },
    ];
    steppingStones.forEach((st) => {
      const sp = isoProject(st.gx, st.gy, 0.7);
      g.save();
      g.translate(sp.x, sp.y);
      g.rotate(st.rot);
      g.fillStyle = "#D6D1C4";
      g.beginPath();
      g.ellipse(0, 2.2, st.rx, st.ry, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#F8F6F0";
      g.strokeStyle = "#94A3B8";
      g.lineWidth = 0.95;
      g.beginPath();
      g.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    });

    // 3B. RAISED WARM TEAK-WOOD OUTDOOR CAFÉ DECK (`bên ngoài có chỗ ngồi uống cà phê`, Reference Image 2!)
    // Warm golden LED under-step strip glow around teak deck edge
    drawIsoTilePoly(13.20, 4.75, 3.82, 6.42, "rgba(253, 224, 71, 0.34)", null, 0.3);
    drawIsoBox(13.28, 4.82, 3.66, 6.25, 0, 4.5, "#C88E55", "#A9713B", "#8F5D2D", DARK_EDGE);
    // Realistic Teak Wood Plank Seam Lines
    for (let py = 5.15; py < 10.95; py += 0.42) {
      const w0 = isoProject(13.34, py, 4.6);
      const w1 = isoProject(16.88, py, 4.6);
      g.strokeStyle = "rgba(92, 52, 18, 0.28)";
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(w0.x, w0.y);
      g.lineTo(w1.x, w1.y);
      g.stroke();
    }

    // 2 Wide Travertine Entrance Steps in front of Main Door (`gx: 7.15..9.65, gy: 10.15..10.95`)
    drawIsoBox(7.15, 10.15, 2.50, 0.82, 0, 3.5, "#F5F2EA", "#DFD9CC", "#CBC3B3", DARK_EDGE);
    drawIsoBox(7.25, 10.15, 2.30, 0.46, 3.5, 3.5, "#FAF8F3", "#E5DFD2", "#D2CBB9", DARK_EDGE);

    // Click Ripple on Courtyard Floor
    if (clickRipple && Date.now() < clickRipple.expiresAt) {
      const rp = isoProject(clickRipple.gx, clickRipple.gy, 1);
      g.strokeStyle = "#FACC15";
      g.lineWidth = 2.2;
      g.beginPath();
      g.ellipse(rp.x, rp.y, 14, 7, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // Back-Row Organic Trees + Tall Back-Right Coconut Palm (behind house for natural occlusion!)
    const treeBounce = extState.treeBounceUntil > Date.now();
    drawOrganicCanopyTree(g, isoProject, 2.15, 2.55, 1.08, "emerald", tick, treeBounce);
    drawOrganicCanopyTree(g, isoProject, 14.55, 2.15, 1.02, "golden", tick, treeBounce);
    drawTallCoconutPalm(g, isoProject, 16.25, 3.35, 1.04, 1, tick, treeBounce);

    // ========================================================================
    // 4. COMPLETE ENCLOSED 4-WALL 3D ARCHITECTURAL CLUBHOUSE (`gx: 3.6..13.2, gy: 2.2..10.2`)
    // ========================================================================
    drawIsoBox(3.60, 2.20, 9.60, 8.00, 4, 104, "#F6F3EC", "#FAF8F3", "#EAE4D7", DARK_EDGE);
    drawIsoBox(3.52, 2.12, 9.76, 8.16, 0, 6.5, "#E2DDD2", "#D5CEC0", "#C2B9A8", DARK_EDGE);

    const drawFrontLeftQuad = (gx1, gx2, z1, z2, fillCol, strokeCol, lw) => {
      const p0 = isoProject(gx1, 10.21, z2);
      const p1 = isoProject(gx2, 10.21, z2);
      const p2 = isoProject(gx2, 10.21, z1);
      const p3 = isoProject(gx1, 10.21, z1);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillStyle = fillCol;
      g.fill();
      if (strokeCol) {
        g.strokeStyle = strokeCol;
        g.lineWidth = lw || 1.2;
        g.stroke();
      }
    };

    const drawFrontRightQuad = (gy1, gy2, z1, z2, fillCol, strokeCol, lw) => {
      const p0 = isoProject(13.21, gy1, z2);
      const p1 = isoProject(13.21, gy2, z2);
      const p2 = isoProject(13.21, gy2, z1);
      const p3 = isoProject(13.21, gy1, z1);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillStyle = fillCol;
      g.fill();
      if (strokeCol) {
        g.strokeStyle = strokeCol;
        g.lineWidth = lw || 1.2;
        g.stroke();
      }
    };

    const winUpperGlow = allInteriorOff ? "#1E293B" : "#FFF3C4";
    const winLowerGlow = allInteriorOff ? "#0F172A" : "#FDE68A";

    // Panoramic Glass Windows + Warm Interior Silhouettes + Sheer Drape Accents
    drawFrontLeftQuad(4.10, 6.95, 12, 72, winUpperGlow, "#262930", 1.8);
    drawFrontLeftQuad(4.18, 6.87, 13, 38, winLowerGlow, null);
    drawFrontLeftQuad(4.20, 4.48, 13, 71, "rgba(255,253,248,0.65)", null);
    drawFrontLeftQuad(4.65, 5.45, 13, 27, allInteriorOff ? "#334155" : "#E5B976", null);
    drawFrontLeftQuad(5.80, 6.60, 13, 27, allInteriorOff ? "#334155" : "#E5B976", null);
    drawFrontLeftQuad(5.03, 5.10, 12, 72, "#262930", null);
    drawFrontLeftQuad(5.98, 6.05, 12, 72, "#262930", null);
    drawFrontLeftQuad(4.10, 6.95, 52, 55, "#262930", null);

    drawFrontLeftQuad(9.85, 12.70, 12, 72, winUpperGlow, "#262930", 1.8);
    drawFrontLeftQuad(9.93, 12.62, 13, 38, winLowerGlow, null);
    drawFrontLeftQuad(12.32, 12.60, 13, 71, "rgba(255,253,248,0.65)", null);
    drawFrontLeftQuad(10.30, 11.25, 13, 27, allInteriorOff ? "#334155" : "#93C5FD", null);
    drawFrontLeftQuad(11.55, 12.25, 13, 27, allInteriorOff ? "#334155" : "#FCA5A5", null);
    drawFrontLeftQuad(10.78, 10.85, 12, 72, "#262930", null);
    drawFrontLeftQuad(11.73, 11.80, 12, 72, "#262930", null);
    drawFrontLeftQuad(9.85, 12.70, 52, 55, "#262930", null);

    drawFrontRightQuad(2.95, 9.35, 12, 72, winUpperGlow, "#262930", 1.8);
    drawFrontRightQuad(3.03, 9.27, 13, 38, winLowerGlow, null);
    drawFrontRightQuad(3.05, 3.42, 13, 71, "rgba(255,253,248,0.62)", null);
    drawFrontRightQuad(8.90, 9.25, 13, 71, "rgba(255,253,248,0.62)", null);
    drawFrontRightQuad(3.60, 5.20, 13, 28, allInteriorOff ? "#334155" : "#86EFAC", null);
    drawFrontRightQuad(6.40, 8.30, 13, 28, allInteriorOff ? "#334155" : "#FDBA74", null);
    [4.55, 6.15, 7.75].forEach((mGy) => {
      drawFrontRightQuad(mGy, mGy + 0.08, 12, 72, "#262930", null);
    });
    drawFrontRightQuad(2.95, 9.35, 52, 55, "#262930", null);

    // Warm Architectural Wall Sconces flanking Front Entrance!
    [7.12, 9.68].forEach((sx) => {
      const sPt = isoProject(sx, 10.22, 58);
      const sGlow = g.createRadialGradient(sPt.x, sPt.y, 1, sPt.x, sPt.y, 20);
      sGlow.addColorStop(0, "rgba(253, 224, 71, 0.55)");
      sGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
      g.fillStyle = sGlow;
      g.beginPath();
      g.arc(sPt.x, sPt.y, 20, 0, Math.PI * 2);
      g.fill();
      drawFrontLeftQuad(sx - 0.08, sx + 0.08, 54, 63, "#FEF3C7", DARK_EDGE, 1.0);
    });

    // Main Entrance Double Door + Gleaming Golden Door Knob (`gx = 8.40, gy = 10.25, z = 39`)
    drawFrontLeftQuad(7.35, 9.45, 7, 81, "#EA4335", DARK_EDGE, 1.6);
    drawFrontLeftQuad(7.52, 9.28, 7, 77, "#FFF3C4", DARK_EDGE, 1.3);

    const isOpening = extState.doorOpeningUntil > Date.now();
    const swingFrac = isOpening ? Math.min(1, 1 - (extState.doorOpeningUntil - Date.now()) / 420) : 0;
    const leafSpan = 0.86 * (1 - swingFrac * 0.65);

    drawFrontLeftQuad(7.54, 7.54 + leafSpan, 8, 76, "#2563EB", DARK_EDGE, 1.3);
    drawFrontLeftQuad(7.64, 7.54 + Math.max(0.18, leafSpan - 0.10), 18, 69, "#DBEAFE", DARK_EDGE, 0.9);
    drawFrontLeftQuad(9.26 - leafSpan, 9.26, 8, 76, "#2563EB", DARK_EDGE, 1.3);
    drawFrontLeftQuad(9.26 - Math.max(0.18, leafSpan - 0.10), 9.16, 18, 69, "#DBEAFE", DARK_EDGE, 0.9);
    if (!isOpening) {
      drawFrontLeftQuad(8.38, 8.42, 8, 76, "#1E293B", null);
    }

    const knobPt = isoProject(8.40, 10.26, 39);
    const pulseR = 9.5 + Math.sin(tick * 0.1) * 2.2;
    g.save();
    g.strokeStyle = "rgba(250, 204, 21, 0.72)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(knobPt.x, knobPt.y, pulseR, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = "#B45309";
    g.strokeStyle = "#18191C";
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(knobPt.x - 7, knobPt.y - 6, 14, 12, 3);
    g.fill();
    g.stroke();
    [-3.2, 3.2].forEach((dx) => {
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(knobPt.x + dx, knobPt.y, 3.3, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = "#FEF9C3";
      g.beginPath();
      g.arc(knobPt.x + dx - 1, knobPt.y - 1, 1.1, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();

    // Google-Palette Striped Awnings over Front Windows
    const drawFrontLeftAwning = (gxStart, gxEnd, colA, colB) => {
      const stripes = 6;
      const step = (gxEnd - gxStart) / stripes;
      for (let i = 0; i < stripes; i++) {
        const sx1 = gxStart + i * step;
        const sx2 = sx1 + step;
        const c = i % 2 === 0 ? colA : colB;
        const t0 = isoProject(sx1, 10.21, 82);
        const t1 = isoProject(sx2, 10.21, 82);
        const b1 = isoProject(sx2, 10.88, 69);
        const b0 = isoProject(sx1, 10.88, 69);
        g.beginPath();
        g.moveTo(t0.x, t0.y);
        g.lineTo(t1.x, t1.y);
        g.lineTo(b1.x, b1.y);
        g.lineTo(b0.x, b0.y);
        g.closePath();
        g.fillStyle = c;
        g.fill();
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = 1.0;
        g.stroke();
        drawIsoBox(sx1, 10.82, step, 0.08, 64.5, 4.8, c, c, c, DARK_EDGE);
      }
    };
    drawFrontLeftAwning(4.02, 7.02, "#EA4335", "#FBBC04");
    drawFrontLeftAwning(9.78, 12.78, "#4285F4", "#34A853");

    // 4-Color Google Cornice Ribbon & Clean White Architectural Facade Lettering
    drawIsoBox(3.52, 10.12, 2.44, 0.16, 95, 6.5, "#60A5FA", "#4285F4", "#2563EB", DARK_EDGE);
    drawIsoBox(5.96, 10.12, 2.44, 0.16, 95, 6.5, "#F87171", "#EA4335", "#DC2626", DARK_EDGE);
    drawIsoBox(8.40, 10.12, 2.44, 0.16, 95, 6.5, "#FACC15", "#FBBC04", "#D97706", DARK_EDGE);
    drawIsoBox(10.84, 10.12, 2.44, 0.16, 95, 6.5, "#4ADE80", "#34A853", "#16A34A", DARK_EDGE);
    drawIsoBox(13.12, 2.12, 0.16, 4.08, 95, 6.5, "#4ADE80", "#16A34A", "#34A853", DARK_EDGE);
    drawIsoBox(13.12, 6.20, 0.16, 4.08, 95, 6.5, "#60A5FA", "#2563EB", "#4285F4", DARK_EDGE);

    const signAnchor = isoProject(8.40, 10.24, 88);
    g.save();
    g.translate(signAnchor.x, signAnchor.y);
    g.transform(1, TILE_H / TILE_W, 0, 1, 0, 0);
    g.font = "900 12.5px 'Google Sans', sans-serif";
    g.textAlign = "center";
    g.fillStyle = "rgba(100, 116, 139, 0.45)";
    g.fillText("GDG · HUST", 1.5, 1.5);
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = "#334155";
    g.lineWidth = 2.2;
    g.strokeText("GDG · HUST", 0, 0);
    g.fillText("GDG · HUST", 0, 0);
    g.restore();

    const sideSign = isoProject(13.24, 6.15, 88);
    g.save();
    g.translate(sideSign.x, sideSign.y);
    g.transform(1, -TILE_H / TILE_W, 0, 1, 0, 0);
    g.font = "900 10.5px 'Google Sans', sans-serif";
    g.textAlign = "center";
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = "#334155";
    g.lineWidth = 2.0;
    g.strokeText("OPERATION", 0, 0);
    g.fillText("OPERATION", 0, 0);
    g.restore();

    // ========================================================================
    // 5. WARM BEIGE / LIGHT-STONE RECESSED ROOF DECK + 3D `< >` CLUB LOGO (NO BLACK ROOF!)
    // ========================================================================
    drawIsoBox(3.44, 2.04, 9.92, 8.32, 108, 11, "#FAF8F3", "#EDE8DC", "#DCD5C5", DARK_EDGE);
    // Warm Architectural Sandstone-Beige / Light Travertine Roof Deck (`#EAE3D4`, NOT black!)
    drawIsoTilePoly(3.82, 2.42, 9.16, 7.56, "#EAE3D4", "#BDB39E", 119.2, 1.4);
    // Subtle architectural travertine roof seam lines (inspired by Reference Image 2's warm roof!)
    for (let rGy = 3.2; rGy <= 9.4; rGy += 0.85) {
      const rl0 = isoProject(3.92, rGy, 119.3);
      const rl1 = isoProject(12.88, rGy, 119.3);
      g.strokeStyle = "rgba(148, 134, 112, 0.24)";
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(rl0.x, rl0.y);
      g.lineTo(rl1.x, rl1.y);
      g.stroke();
    }

    // Giant 3D Extruded `< >` Club Logo Mark on Warm Beige Roof (ZERO Text on Roof!)
    const logoHop = extState.logoGlowUntil > Date.now() ? Math.abs(Math.sin(tick * 0.28)) * 6 : 0;
    const roofCtr = isoProject(8.40, 6.20, 120);
    const rCx = roofCtr.x;
    const rCy = roofCtr.y - logoHop;

    const drawExtrudedRoofCapsule = (x1, y1, x2, y2, topHex, sideHex, highlightHex) => {
      const thick = 24;
      const extrudeH = 11;
      g.save();
      g.lineCap = "round";

      // Soft warm shadow on beige travertine roof
      g.strokeStyle = "rgba(78, 66, 48, 0.28)";
      g.lineWidth = thick + 4;
      g.beginPath();
      g.moveTo(x1 + 4, y1 + 6);
      g.lineTo(x2 + 4, y2 + 6);
      g.stroke();

      g.strokeStyle = DARK_EDGE;
      g.lineWidth = thick + 3;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();

      for (let dz = 1; dz < extrudeH; dz++) {
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = thick + 3;
        g.beginPath();
        g.moveTo(x1, y1 - dz);
        g.lineTo(x2, y2 - dz);
        g.stroke();

        g.strokeStyle = sideHex;
        g.lineWidth = thick;
        g.beginPath();
        g.moveTo(x1, y1 - dz);
        g.lineTo(x2, y2 - dz);
        g.stroke();
      }

      g.strokeStyle = DARK_EDGE;
      g.lineWidth = thick + 3;
      g.beginPath();
      g.moveTo(x1, y1 - extrudeH);
      g.lineTo(x2, y2 - extrudeH);
      g.stroke();

      g.strokeStyle = topHex;
      g.lineWidth = thick;
      g.beginPath();
      g.moveTo(x1, y1 - extrudeH);
      g.lineTo(x2, y2 - extrudeH);
      g.stroke();

      g.strokeStyle = highlightHex;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x1, y1 - extrudeH - 2);
      g.lineTo(x2, y2 - extrudeH - 2);
      g.stroke();
      g.restore();
    };

    drawExtrudedRoofCapsule(rCx - 28, rCy - 36, rCx - 104, rCy, "#EA4335", "#B91C1C", "rgba(255,255,255,0.28)");
    drawExtrudedRoofCapsule(rCx - 104, rCy, rCx - 28, rCy + 36, "#4285F4", "#1D4ED8", "rgba(255,255,255,0.28)");
    drawExtrudedRoofCapsule(rCx + 28, rCy - 36, rCx + 104, rCy, "#34A853", "#15803D", "rgba(255,255,255,0.28)");
    drawExtrudedRoofCapsule(rCx + 104, rCy, rCx + 28, rCy + 36, "#FBBC04", "#B45309", "rgba(255,255,255,0.42)");

    // ========================================================================
    // 6. DEPTH-SORTED COURTYARD WORLD: CAFÉ LOUNGE, PALMS, FLOWERS, PUPPY & CHARACTERS!
    // ========================================================================
    const extItems = [];

    // 6A. Botanical Potted Flowers flanking Front Entrance & Café Deck (Distinct Flower Species!)
    [
      { gx: 6.72, gy: 10.65, z: 0, variant: 0, sc: 0.96 }, // Golden Marigolds left of door
      { gx: 10.05, gy: 10.65, z: 0, variant: 2, sc: 0.96 }, // Sakura Primrose right of door
      { gx: 13.68, gy: 10.75, z: 4.5, variant: 3, sc: 0.92 }, // Ivory Jasmine on café deck corner
      { gx: 16.58, gy: 5.25, z: 4.5, variant: 5, sc: 0.92 }, // Rose Cosmos on rear café deck
    ].forEach((fp) => {
      extItems.push({
        depth: fp.gx + fp.gy,
        draw: () => {
          const pt = isoProject(fp.gx, fp.gy, fp.z);
          drawBotanicalPottedPlant(g, pt.x, pt.y, fp.variant, false, tick, fp.sc, false);
        },
      });
    });

    // 6B. Hydrangea & Azalea Garden Beds (Purple & White Hydrangeas like Reference Image 2!)
    [
      { gx: 2.35, gy: 9.25, a: "#A855F7", b: "#D8B4FE" },
      { gx: 6.25, gy: 12.65, a: "#F8FAFC", b: "#E2E8F0" },
      { gx: 11.45, gy: 12.45, a: "#A855F7", b: "#F3E8FF" },
      { gx: 15.15, gy: 12.25, a: "#FB7185", b: "#FECDD3" },
    ].forEach((hb) => {
      extItems.push({
        depth: hb.gx + hb.gy,
        draw: () => drawHydrangeaCluster(g, isoProject, hb.gx, hb.gy, hb.a, hb.b, tick),
      });
    });

    // 6C. Tall Front-Left Tropical Coconut Palm Tree + Blooming Corner Tree!
    extItems.push({
      depth: 1.95 + 11.65,
      draw: () => drawTallCoconutPalm(g, isoProject, 1.95, 11.65, 1.12, -1, tick, treeBounce),
    });
    extItems.push({
      depth: 1.85 + 6.85,
      draw: () => drawOrganicCanopyTree(g, isoProject, 1.85, 6.85, 0.95, "white_bloom", tick, treeBounce),
    });

    // 6D. Cozy Wooden Doghouse + Tether Post + Red Food Bowl + Animated Club Puppy!
    extItems.push({
      depth: 3.95 + 11.15,
      draw: () => {
        // Cozy Wooden Doghouse (`gx: 3.55..4.35, gy: 10.75..11.45`)
        drawIsoBox(3.55, 10.75, 0.82, 0.72, 0, 15, "#E8C38E", "#CFA165", "#B5864B", DARK_EDGE);
        // Pitched terracotta doghouse roof
        drawIsoBox(3.48, 10.68, 0.96, 0.86, 15, 5.5, "#EA580C", "#C2410C", "#9A3412", DARK_EDGE);
        drawIsoBox(3.64, 10.82, 0.64, 0.58, 20.5, 4, "#F97316", "#EA580C", "#C2410C", DARK_EDGE);
        // Arched dark doorway opening on front-left of doghouse
        const dhDoor = isoProject(3.96, 11.48, 6);
        g.fillStyle = "#292524";
        g.beginPath();
        g.arc(dhDoor.x, dhDoor.y, 6.5, Math.PI, 0);
        g.lineTo(dhDoor.x + 6.5, dhDoor.y + 6);
        g.lineTo(dhDoor.x - 6.5, dhDoor.y + 6);
        g.closePath();
        g.fill();

        // Wooden Tether Post (`cọc xích cún` at `4.62, 11.55`)
        drawIsoBox(4.56, 11.49, 0.14, 0.14, 0, 15, "#A16207", "#854D0E", "#713F12", DARK_EDGE);
        const ringPt = isoProject(4.63, 11.56, 12);
        g.strokeStyle = "#FACC15";
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(ringPt.x, ringPt.y, 2.5, 0, Math.PI * 2);
        g.stroke();

        // Red Ceramic Dog Food Bowl (`5.08, 11.88`) + Golden Kibble when fed!
        const bowlPt = isoProject(5.08, 11.88, 2);
        g.fillStyle = "#EF4444";
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = 1.1;
        g.beginPath();
        g.ellipse(bowlPt.x, bowlPt.y + 2, 7.5, 3.8, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = Date.now() < extState.dogFedUntil ? "#D97706" : "#FCA5A5";
        g.beginPath();
        g.ellipse(bowlPt.x, bowlPt.y, 5.8, 2.5, 0, 0, Math.PI * 2);
        g.fill();
        if (Date.now() < extState.dogFedUntil) {
          // Tiny white bone treat in bowl!
          g.strokeStyle = "#FFFBEB";
          g.lineWidth = 2.2;
          g.beginPath();
          g.moveTo(bowlPt.x - 3, bowlPt.y - 1);
          g.lineTo(bowlPt.x + 3, bowlPt.y - 1);
          g.stroke();
        }
      },
    });

    // Compute Puppy Live Position & Leash Anchor!
    const isEatingNow = !extState.dogWalkingWithMe && Date.now() < extState.dogFedUntil;
    let dogGx = extState.dogGx || 5.15;
    let dogGy = extState.dogGy || 12.25;
    let dogMoving = false;
    let dogFaceRight = true;
    let leashOriginScreen = isoProject(4.63, 11.56, 12);

    const meActor = (courtyardActors || []).find((a) => a.isMe);
    if (extState.dogWalkingWithMe && meActor) {
      const targetDogGx = meActor.gx - 0.68;
      const targetDogGy = meActor.gy + 0.36;
      const dx = targetDogGx - dogGx;
      const dy = targetDogGy - dogGy;
      if (Math.hypot(dx, dy) > 0.04) {
        dogGx += dx * 0.18;
        dogGy += dy * 0.18;
        dogMoving = true;
        dogFaceRight = dx - dy >= -0.02;
      }
      extState.dogGx = dogGx;
      extState.dogGy = dogGy;
      const meHand = isoProject(meActor.gx, meActor.gy, meActor.pose === "sit_cafe" ? 24 : 30);
      leashOriginScreen = { x: meHand.x - 10, y: meHand.y };
    } else if (isEatingNow) {
      dogGx += (4.82 - dogGx) * 0.2;
      dogGy += (11.96 - dogGy) * 0.2;
      extState.dogGx = dogGx;
      extState.dogGy = dogGy;
      dogFaceRight = true;
    } else {
      // Gentle playful idle circle within tether radius around `(4.95, 12.15)`
      const wanderAngle = tick * 0.018;
      const wGx = 4.95 + Math.cos(wanderAngle) * 0.34;
      const wGy = 12.22 + Math.sin(wanderAngle) * 0.28;
      dogFaceRight = -Math.sin(wanderAngle) - Math.cos(wanderAngle) >= 0;
      dogMoving = Math.abs(Math.sin(tick * 0.03)) > 0.65;
      dogGx += (wGx - dogGx) * 0.12;
      dogGy += (wGy - dogGy) * 0.12;
      extState.dogGx = dogGx;
      extState.dogGy = dogGy;
    }

    extItems.push({
      depth: dogGx + dogGy + 0.1,
      draw: () => {
        const dPt = isoProject(dogGx, dogGy, dogGx >= 13.25 && dogGy >= 4.8 && dogGy <= 11.1 ? 4.5 : 0);
        drawClubPuppy(g, dPt, leashOriginScreen, tick, dogMoving, isEatingNow, dogFaceRight);
      },
    });

    // 6E. OUTDOOR WOODEN PERGOLA CAFÉ LOUNGE (`chỗ ngồi uống cà phê`)
    // (1) Outdoor Espresso & Pastry Counter (`gx: 13.48..14.32, gy: 5.05..6.05`)
    extItems.push({
      depth: 13.85 + 5.55,
      draw: () => {
        drawIsoBox(13.48, 5.08, 0.78, 0.98, 4.5, 17, "#F5EFE6", "#E5D9C5", "#D1C1A8", DARK_EDGE);
        drawIsoBox(13.44, 5.04, 0.86, 1.06, 21.5, 2.5, "#C88E55", "#A9713B", "#8F5D2D", DARK_EDGE);
        // Silver Espresso Machine + Golden Croissant Dome
        drawIsoBox(13.58, 5.18, 0.36, 0.36, 24, 10, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
        drawIsoBox(13.62, 5.66, 0.32, 0.32, 24, 5.5, "#FEF3C7", "#FDE68A", "#F59E0B", DARK_EDGE);
      },
    });

    // Helper to draw a Café Table + Woven Chairs + Steaming Coffee Cups!
    const drawOutdoorCafeSet = (cgx, cgy, hasUmbrella) => {
      // Back/Left Chair (`cgx - 0.72, cgy`)
      drawIsoBox(cgx - 0.90, cgy - 0.24, 0.44, 0.48, 4.5, 8.5, "#E8C38E", "#CFA165", "#B5864B", DARK_EDGE);
      drawIsoBox(cgx - 0.92, cgy - 0.24, 0.10, 0.48, 13, 9.5, "#D9AE74", "#BE9056", "#A3763E", DARK_EDGE);

      // Front/Right Chair (`cgx + 0.48, cgy`)
      drawIsoBox(cgx + 0.46, cgy - 0.24, 0.44, 0.48, 4.5, 8.5, "#E8C38E", "#CFA165", "#B5864B", DARK_EDGE);
      drawIsoBox(cgx + 0.80, cgy - 0.24, 0.10, 0.48, 13, 9.5, "#D9AE74", "#BE9056", "#A3763E", DARK_EDGE);

      // Round/Square Teak Café Table (`cgx, cgy`)
      drawIsoBox(cgx - 0.08, cgy - 0.08, 0.16, 0.16, 4.5, 12, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
      drawIsoBox(cgx - 0.46, cgy - 0.44, 0.92, 0.88, 16.5, 3.2, "#F3D2A2", "#DFB880", "#C79E63", DARK_EDGE);

      // 2 White Porcelain Coffee Cups + Dark Espresso + Rising Warm Steam Wisps!
      [
        [cgx - 0.18, cgy - 0.12],
        [cgx + 0.18, cgy + 0.14],
      ].forEach(([cupX, cupY], ci) => {
        const cpt = isoProject(cupX, cupY, 20.5);
        // Saucer
        g.fillStyle = "#FFFFFF";
        g.strokeStyle = "#64748B";
        g.lineWidth = 0.8;
        g.beginPath();
        g.ellipse(cpt.x, cpt.y + 1, 5.2, 2.6, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        // Cup + Rich Roast Coffee inside
        g.fillStyle = "#FFFDF9";
        g.beginPath();
        g.arc(cpt.x, cpt.y - 1.5, 3.3, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = "#6F4E37";
        g.beginPath();
        g.ellipse(cpt.x, cpt.y - 2.6, 2.4, 1.3, 0, 0, Math.PI * 2);
        g.fill();

        // Rising delicate white coffee steam wisp
        const stOff = ((tick * 0.18 + ci * 9) % 12);
        g.strokeStyle = `rgba(255, 255, 255, ${(0.72 * (1 - stOff / 12)).toFixed(2)})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(cpt.x, cpt.y - 5 - stOff * 0.5);
        g.quadraticCurveTo(cpt.x + Math.sin(tick * 0.08 + ci) * 3, cpt.y - 9 - stOff * 0.7, cpt.x, cpt.y - 13 - stOff);
        g.stroke();
      });

      if (hasUmbrella) {
        drawIsoBox(cgx - 0.05, cgy - 0.05, 0.10, 0.10, 19.5, 34, "#475569", "#334155", "#1E293B", DARK_EDGE);
        const umbSpin = extState.umbrellaSpinUntil > Date.now() ? tick * 0.22 : 0;
        const umbTop = isoProject(cgx, cgy, 56);
        const umbCols = ["#EA4335", "#FBBC04", "#34A853", "#4285F4"];
        for (let q = 0; q < 8; q++) {
          const a0 = umbSpin + (q * Math.PI) / 4;
          const a1 = a0 + Math.PI / 4;
          const pA = { x: umbTop.x + Math.cos(a0) * 44, y: umbTop.y + 10 + Math.sin(a0) * 21 };
          const pB = { x: umbTop.x + Math.cos(a1) * 44, y: umbTop.y + 10 + Math.sin(a1) * 21 };
          g.beginPath();
          g.moveTo(umbTop.x, umbTop.y - 6);
          g.lineTo(pA.x, pA.y);
          g.lineTo(pB.x, pB.y);
          g.closePath();
          g.fillStyle = umbCols[q % 4];
          g.fill();
          g.strokeStyle = DARK_EDGE;
          g.lineWidth = 1.05;
          g.stroke();
        }
      }
    };

    // Café Table #1 (Under Wooden Pergola: `15.35, 6.75`)
    extItems.push({
      depth: 15.35 + 6.75,
      draw: () => drawOutdoorCafeSet(15.35, 6.75, false),
    });

    // Architectural Slatted Teak Pergola Roof (`giàn gỗ pergola` over upper café deck, Reference Image 2!)
    extItems.push({
      depth: 15.45 + 7.65,
      draw: () => {
        // 4 Slim Teak Pergola Posts
        [
          [13.42, 5.02],
          [16.62, 5.02],
          [13.42, 7.62],
          [16.62, 7.62],
        ].forEach(([px, py]) => {
          drawIsoBox(px, py, 0.12, 0.12, 4.5, 58, "#B87E47", "#9C6532", "#7E4F24", DARK_EDGE);
        });
        // Perimeter Pergola Frame + 7 Sun-Filtering Slats
        drawIsoBox(13.38, 4.98, 3.40, 0.14, 62.5, 3.5, "#D9A066", "#B87E47", "#9C6532", DARK_EDGE);
        drawIsoBox(13.38, 7.60, 3.40, 0.14, 62.5, 3.5, "#D9A066", "#B87E47", "#9C6532", DARK_EDGE);
        for (let sx = 13.55; sx <= 16.55; sx += 0.48) {
          drawIsoBox(sx, 4.98, 0.14, 2.76, 65.5, 2.5, "#E6B47C", "#C88E55", "#A9713B", DARK_EDGE);
        }
      },
    });

    // Café Table #2 (Under 4-Color Google Umbrella: `15.20, 9.35`)
    extItems.push({
      depth: 15.20 + 9.35,
      draw: () => drawOutdoorCafeSet(15.20, 9.35, true),
    });

    // Vintage Garden Streetlamp (`16.55, 11.45`)
    extItems.push({
      depth: 16.55 + 11.45,
      draw: () => {
        const lampLit =
          extState.gardenLampManual !== null
            ? extState.gardenLampManual
            : skyPhase === "night" || skyPhase === "afternoon";
        drawIsoBox(16.38, 11.28, 0.34, 0.34, 0, 6, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
        drawIsoBox(16.49, 11.39, 0.12, 0.12, 6, 52, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
        drawIsoBox(
          16.36,
          11.26,
          0.38,
          0.38,
          58,
          12,
          lampLit ? "#FEF08A" : "#E2E8F0",
          lampLit ? "#FACC15" : "#CBD5E1",
          lampLit ? "#EAB308" : "#94A3B8",
          DARK_EDGE
        );
        drawIsoBox(16.32, 11.22, 0.46, 0.46, 70, 4, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
        if (lampLit) {
          const lPt = isoProject(16.55, 11.45, 64);
          const lGrad = g.createRadialGradient(lPt.x, lPt.y, 3, lPt.x, lPt.y, 72);
          lGrad.addColorStop(0, "rgba(253, 224, 71, 0.52)");
          lGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
          g.fillStyle = lGrad;
          g.beginPath();
          g.arc(lPt.x, lPt.y, 72, 0, Math.PI * 2);
          g.fill();
        }
      },
    });

    // 6F. COURTYARD CHARACTERS (Including Parabolic Jump-In from `HELLO [Tên]` Banner + Café Sitting + Walking + Dancing!)
    (courtyardActors || []).forEach((act) => {
      extItems.push({
        depth: act.gx + act.gy + 0.22,
        draw: () => {
          const onDeck = act.gx >= 13.25 && act.gy >= 4.8 && act.gy <= 11.1;
          const groundZ = onDeck ? 4.5 : act.gx >= 7.15 && act.gx <= 9.65 && act.gy <= 10.95 ? 3.5 : 0;
          const landPt = isoProject(act.gx, act.gy, groundZ);

          // Check if this character is mid-jump from the top-left `HELLO [Tên]` banner!
          if (act.jumpProgress !== undefined && act.jumpProgress < 1) {
            const p = Math.max(0, Math.min(1, act.jumpProgress));
            const easeP = 1 - Math.pow(1 - p, 2.2);
            const startX = 64;
            const startY = -12;
            const curX = startX + (landPt.x - startX) * easeP;
            const arcLift = Math.sin(p * Math.PI) * 115;
            const curY = startY + (landPt.y - startY) * p - arcLift;

            // Growing landing shadow on courtyard stone walkway
            g.fillStyle = `rgba(35, 38, 45, ${(0.06 + p * 0.16).toFixed(2)})`;
            g.beginPath();
            g.ellipse(landPt.x, landPt.y + 2, 7 + p * 8, 3.5 + p * 4, 0, 0, Math.PI * 2);
            g.fill();

            if (act.frames) {
              drawSpriteCrisp(act.frames.hooray || act.frames.stand, curX - 31, curY - 80, 62, 88);
            }
            drawOnlineHeadNameTag(curX, curY - 80, act.shortName, act.accentHex, act.isMe, act.personId, tick);
            return;
          }

          // Seated sipping coffee at the Outdoor Café!
          if (act.pose === "sit_cafe" || act.pose === "sit") {
            const seatPt = isoProject(act.gx, act.gy, groundZ + 11);
            const bob = Math.round(Math.sin(tick * 0.08 + act.gx) * 1.1);
            if (act.frames) {
              drawSpriteCrisp(act.frames.typing || act.frames.stand, seatPt.x - 28, seatPt.y - 54 + bob, 56, 64);
            }
            drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, act.shortName, act.accentHex, act.isMe, act.personId, tick);
            return;
          }

          // Standing / Walking / Dancing in the Garden Courtyard!
          g.fillStyle = "rgba(35, 38, 45, 0.2)";
          g.beginPath();
          g.ellipse(landPt.x, landPt.y + 2, 15, 7.5, 0, 0, Math.PI * 2);
          g.fill();

          const isDance = act.pose === "dance";
          const swayX = isDance ? Math.round(Math.sin(tick * 0.34) * 4) : 0;
          const hop =
            act.pose === "hooray" || isDance
              ? Math.abs(Math.sin(tick * (isDance ? 0.3 : 0.25))) * -8.5
              : 0;
          if (act.frames) {
            const sp = isDance
              ? Math.floor(tick / 7) % 2 === 0
                ? act.frames.hello
                : act.frames.hooray
              : act.frames[act.pose] || act.frames.stand;
            drawSpriteCrisp(sp, landPt.x - 31 + swayX, landPt.y - 80 + hop, 62, 88);
          }
          drawOnlineHeadNameTag(landPt.x + swayX, landPt.y - 80 + hop, act.shortName, act.accentHex, act.isMe, act.personId, tick);
        },
      });
    });

    extItems.sort((a, b) => a.depth - b.depth);
    extItems.forEach((it) => it.draw());

    // Afternoon Rain Streaks Across the Garden
    if (skyPhase === "afternoon") {
      g.save();
      g.strokeStyle = "rgba(147, 197, 253, 0.55)";
      g.lineWidth = 1.25;
      for (let r = 0; r < 42; r++) {
        const rx = (((r * 59 - tick * 2.2) % LOGICAL_W) + LOGICAL_W) % LOGICAL_W;
        const ry = ((r * 43 + tick * 6.5) % (LOGICAL_H - 40)) + 20;
        g.beginPath();
        g.moveTo(rx, ry);
        g.lineTo(rx - 6, ry + 14);
        g.stroke();
      }
      g.restore();
    }

    // 7. Live Speech Bubbles in Courtyard (Clean Warm Ivory/Amber Pills — Zero Black Boxes!)
    const now = Date.now();
    const activeBubbles = (speechBubbles || []).filter((b) => now < b.expiresAt && b.isExterior);
    const placedBoxes = [];
    activeBubbles.forEach((b) => {
      const pt = isoProject(b.gx, b.gy, b.z || 96);
      g.font = "700 11.5px 'Google Sans', sans-serif";
      const fullTxt = String(b.text || "").trim();
      if (!fullTxt) return;
      const clipped = fullTxt.length > 46 ? fullTxt.slice(0, 45) + "…" : fullTxt;
      const tw = Math.min(320, Math.ceil(g.measureText(clipped).width) + 22);
      const bh = 27;
      let bx = Math.max(12, Math.min(LOGICAL_W - tw - 12, Math.round(pt.x - tw / 2)));
      let by = Math.max(12, Math.round(pt.y - 26));

      let guard = 0;
      while (guard < 10) {
        const hit = placedBoxes.find(
          (o) => bx < o.bx + o.tw + 8 && bx + tw + 8 > o.bx && by < o.by + o.bh + 5 && by + bh + 5 > o.by
        );
        if (!hit) break;
        by = Math.max(8, hit.by - bh - 6);
        guard++;
      }
      placedBoxes.push({ bx, by, tw, bh });

      g.fillStyle = b.isPrivate ? "#FFF6CC" : "#FFFDF9";
      g.strokeStyle = b.isPrivate ? "#B45309" : DARK_EDGE;
      g.lineWidth = 1.5;
      g.beginPath();
      g.roundRect(bx, by, tw, bh, 7);
      g.fill();
      g.stroke();

      g.fillStyle = "#18191C";
      g.textAlign = "center";
      g.fillText(clipped, bx + tw / 2, by + 17.5);
    });
  }

  function hitTestExteriorClubhouse(sx, sy, isoProject, screenToGrid, extState, courtyardPeers) {
    // 1. Online Colleagues in the Courtyard (Click to Walk Up & Private Chat!)
    if (Array.isArray(courtyardPeers)) {
      for (const peer of courtyardPeers) {
        const pPt = isoProject(peer.gx, peer.gy, peer.gx >= 13.25 && peer.gy >= 4.8 && peer.gy <= 11.1 ? 4.5 : 0);
        if (Math.abs(sx - pPt.x) <= 34 && sy >= pPt.y - 96 && sy <= pPt.y + 12) {
          return { type: "ext_person", rec: peer.rec, gx: peer.gx, gy: peer.gy };
        }
      }
    }

    // 2. Main Entrance Door & Golden Door Knob (`gx: 8.40, gy: 10.25, z: 42`)
    const knobPt = isoProject(8.40, 10.25, 42);
    if (Math.abs(sx - knobPt.x) <= 46 && Math.abs(sy - knobPt.y) <= 48) {
      return { type: "ext_front_door" };
    }

    // 3. Giant 3D `< >` Rooftop Logo (`gx: 8.4, gy: 6.2, z: 125`)
    const roofPt = isoProject(8.4, 6.2, 125);
    if (Math.abs(sx - roofPt.x) <= 110 && Math.abs(sy - roofPt.y) <= 52) {
      return { type: "ext_roof_logo" };
    }

    // 4. Club Puppy (Click to Walk / Toggle Leash!) & Dog Bowl / Doghouse (Click to Feed!)
    const dogGx = (extState && extState.dogGx) || 5.15;
    const dogGy = (extState && extState.dogGy) || 12.25;
    const dogPt = isoProject(dogGx, dogGy, 8);
    if (Math.hypot(sx - dogPt.x, sy - dogPt.y) <= 24) {
      return { type: "ext_dog_walk", gx: dogGx, gy: dogGy };
    }
    const bowlPt = isoProject(5.08, 11.88, 4);
    const housePt = isoProject(3.96, 11.12, 12);
    if (Math.hypot(sx - bowlPt.x, sy - bowlPt.y) <= 22 || Math.hypot(sx - housePt.x, sy - housePt.y) <= 28) {
      return { type: "ext_dog_feed" };
    }

    // 5. Outdoor Café Tables & Chairs (`Table 1` under Pergola & `Table 2` under Umbrella!)
    const umbCanopy = isoProject(15.20, 9.35, 58);
    if (Math.hypot(sx - umbCanopy.x, sy - umbCanopy.y) <= 38) {
      return { type: "ext_umbrella" };
    }
    const cafe1Pt = isoProject(15.35, 6.75, 16);
    if (Math.hypot(sx - cafe1Pt.x, sy - cafe1Pt.y) <= 44) {
      return { type: "ext_cafe_seat", seatGx: 14.68, seatGy: 6.75 };
    }
    const cafe2Pt = isoProject(15.20, 9.35, 16);
    if (Math.hypot(sx - cafe2Pt.x, sy - cafe2Pt.y) <= 44) {
      return { type: "ext_cafe_seat", seatGx: 14.52, seatGy: 9.35 };
    }

    // 6. Garden Streetlamp (`16.55, 11.45`)
    const lampPt = isoProject(16.55, 11.45, 58);
    if (Math.hypot(sx - lampPt.x, sy - lampPt.y) <= 30) {
      return { type: "ext_lamp" };
    }

    // 7. Tall Coconut Palms & Canopy Trees
    const treePts = [
      isoProject(1.95, 11.65, 54),
      isoProject(16.25, 3.35, 54),
      isoProject(2.15, 2.55, 36),
      isoProject(14.55, 2.15, 36),
      isoProject(1.85, 6.85, 34),
    ];
    if (treePts.some((tp) => Math.hypot(sx - tp.x, sy - tp.y) <= 42)) {
      return { type: "ext_tree" };
    }

    // 8. Walkable Courtyard Lawn, Stepping Stones & Wooden Café Deck (outside the 4-wall house footprint!)
    if (typeof screenToGrid === "function") {
      const gr = screenToGrid(sx, sy);
      const insideHouseFootprint = gr.gx >= 3.45 && gr.gx <= 13.25 && gr.gy >= 2.05 && gr.gy <= 10.18;
      if (!insideHouseFootprint && gr.gx >= 1.2 && gr.gx <= 16.8 && gr.gy >= 1.3 && gr.gy <= 13.3) {
        return { type: "ext_ground", gx: gr.gx, gy: gr.gy };
      }
    }
    return null;
  }

  window.GDG_OFFICE_WORLD = {
    CLUB_COMIC_BOOKS,
    renderClubBookshelfOverlay,
    drawBotanicalPottedPlant,
    renderInteriorWindowAndSky,
    renderInteractiveAcUnit,
    renderExteriorClubhouseScene,
    hitTestExteriorClubhouse,
  };
})();

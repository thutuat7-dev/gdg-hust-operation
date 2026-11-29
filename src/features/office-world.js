// ============================================================================
// GDG-HUST · Operation — 3D Exterior Clubhouse & Garden, Dynamic Real-Time Sky,
// Interactive Curtains & Air Conditioner, and Club Mini-Comic Bookshelf (`v41`)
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
          caption: "Nỗi niềm chung những ngày ngày 29 cuối tháng.",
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

        <!-- 1. TACTILE WOODEN BOOKSHELF RACK ("như thiết kế kệ sách của bạn") -->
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
                    title="${esc(bk.fullTitle)}"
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

        <!-- 2. OPEN 2-PAGE ILLUSTRATED 4-PANEL COMIC BOOK READER -->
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

  // ---------- 3. Dynamic Real-Time Window, Sunbeams, Rain, Stars & Interactive Curtains ----------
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

    // 1. Dynamic Floor Light Cast in front of Window (`gy = 8.35..12.20`)
    if (!curtainsClosed) {
      if (skyPhase === "morning") {
        // Blazing Morning Sunbeams (`ban ngoài nắng chói chang chiếu vào bên trong`)!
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

        // Crisp bright floor sun-patch + floating golden dust motes
        drawIsoTilePoly(0.34, 8.45, 5.20, 3.85, "rgba(255, 232, 128, 0.36)", null);
        for (let m = 0; m < 8; m++) {
          const mgx = 0.9 + ((m * 0.62 + (tick * 0.008)) % 4.3);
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

    // 2. Recessed Dark-Slate Aluminum Window Frame
    drawLeftWallQuad(8.35, 12.20, 28, 110, "#334155", DARK_EDGE, 1.5);

    // 3. Sky Backdrop Inside Window Pane (Changes with Real Time!)
    const skyColors = {
      morning: { upper: "#7DD3FC", lower: "#FEF08A" },
      noon: { upper: "#BAE6FD", lower: "#F0F9FF" },
      afternoon: { upper: "#64748B", lower: "#94A3B8" },
      night: { upper: "#0F172A", lower: "#1E293B" },
    }[skyPhase] || { upper: "#BAE6FD", lower: "#F0F9FF" };

    drawLeftWallQuad(8.50, 12.05, 33, 105, skyColors.upper, "#475569", 1.0);
    drawLeftWallQuad(8.50, 12.05, 33, 62, skyColors.lower, null);

    // 4. Live Animated Sky Scene Inside Window (`Sun` / `Breeze Clouds` / `Rain` / `Starry Night` + HUST Skyline)
    drawOnLeftWall(10.28, 66, () => {
      g.save();
      g.beginPath();
      g.rect(-56, -37, 112, 70);
      g.clip();

      if (skyPhase === "morning") {
        // Blazing Golden Sun + Halo Rays!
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
        // Cool Drifting Clouds
        const drift = ((tick * 0.25) % 130) - 65;
        if (imgBank.cloud1 && imgBank.cloud1.complete && imgBank.cloud1.naturalWidth) {
          g.imageSmoothingEnabled = false;
          g.drawImage(imgBank.cloud1, drift, -30, 38, 15);
          g.drawImage(imgBank.cloud1, drift - 68, -22, 32, 13);
        }
      } else if (skyPhase === "afternoon") {
        // Dark Rainclouds + Animated Diagonal Falling Rain Streaks!
        g.fillStyle = "#475569";
        g.beginPath();
        g.roundRect(-52, -36, 104, 14, 6);
        g.fill();
        g.strokeStyle = "rgba(186, 230, 253, 0.82)";
        g.lineWidth = 1.25;
        for (let r = 0; r < 16; r++) {
          const rx = -50 + ((r * 11 - tick * 0.9) % 104 + 104) % 104;
          const ry = -30 + ((r * 17 + tick * 2.6) % 62);
          g.beginPath();
          g.moveTo(rx, ry);
          g.lineTo(rx - 4, ry + 9);
          g.stroke();
        }
      } else {
        // Night Sky Full of Twinkling Stars + Glowing Crescent Moon!
        for (let s = 0; s < 18; s++) {
          const sx = -50 + ((s * 19 + 7) % 100);
          const sy = -33 + ((s * 13 + 5) % 44);
          const twk = 0.45 + 0.55 * Math.abs(Math.sin(tick * 0.07 + s * 1.9));
          g.fillStyle = `rgba(254, 249, 195, ${twk.toFixed(2)})`;
          g.fillRect(sx, sy, s % 3 === 0 ? 2.4 : 1.6, s % 3 === 0 ? 2.4 : 1.6);
        }
        // Crescent Moon
        g.fillStyle = "#FEF08A";
        g.beginPath();
        g.arc(30, -20, 8.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#0F172A";
        g.beginPath();
        g.arc(33.5, -22, 7.5, 0, Math.PI * 2);
        g.fill();
      }

      // HUST B1 & C7 Campus Buildings silhouette outside window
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

    // 5. Architectural Window Mullions & Sill
    drawLeftWallQuad(9.65, 9.73, 33, 105, "#334155", null);
    drawLeftWallQuad(10.85, 10.93, 33, 105, "#334155", null);
    drawLeftWallQuad(8.50, 12.05, 84, 87, "#334155", null);
    drawIsoBox(0.30, 8.28, 0.18, 4.00, 25, 3.5, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);

    // 6. Curtain Rod + Interactive Open / Closed Pleated Curtains!
    drawIsoBox(0.32, 8.08, 0.12, 4.40, 111, 2.8, "#64748B", "#475569", "#334155", DARK_EDGE);

    if (curtainsClosed) {
      // Drawn CLOSED across the entire window (`gy = 8.22 .. 12.28`) in pleated vertical folds!
      const foldCount = 16;
      const startGy = 8.22;
      const foldStep = 4.04 / foldCount;
      for (let f = 0; f < foldCount; f++) {
        const cTop = f % 2 === 0 ? "#B8AA96" : "#9E907D";
        const cLeft = f % 2 === 0 ? "#9C8E7B" : "#877A68";
        drawIsoBox(0.33, startGy + f * foldStep, 0.18, foldStep - 0.01, 18, 93, cTop, cLeft, "#786C5C", DARK_EDGE);
      }
      // Subtle center seam & warm golden curtain tie-buttons
      drawLeftWallQuad(10.22, 10.27, 18, 110, "#574C3F", null);
    } else {
      // Drawn OPEN cleanly gathered on Left & Right edges!
      [0, 0.18, 0.36].forEach((off, pIdx) => {
        const cTop = pIdx % 2 === 0 ? "#A89F91" : "#968C7E";
        drawIsoBox(0.32, 8.15 + off, 0.18, 0.17, 14, 97, cTop, "#8C8275", "#786E62", DARK_EDGE);
        drawIsoBox(0.32, 11.82 + off, 0.18, 0.17, 14, 97, cTop, "#8C8275", "#786E62", DARK_EDGE);
      });
    }
  }

  // ---------- 4. Interactive Split Air Conditioner + Animated Cool Airflow Plume ----------
  function renderInteractiveAcUnit(api) {
    const { g, tick, acOn, isoProject, drawIsoBox, DARK_EDGE } = api;

    // Main Split AC Housing (`gy = 0.82..2.14, z = 98..115`)
    drawIsoBox(0.30, 0.82, 0.38, 1.32, 98, 17, "#FFFFFF", "#F1F5F9", "#E2E8F0", DARK_EDGE);
    // Louver vent blade (tilts open downward when `acOn` is true!)
    if (acOn) {
      drawIsoBox(0.36, 0.88, 0.34, 1.20, 95.5, 2.5, "#BAE6FD", "#38BDF8", "#0284C7", DARK_EDGE);
    } else {
      drawIsoBox(0.34, 0.88, 0.30, 1.20, 99, 3, "#CBD5E1", "#94A3B8", "#64748B", null);
    }

    // Status LED (Glowing Cyan-Green when ON, dim slate when OFF)
    const acLed = isoProject(0.68, 1.96, 106);
    g.fillStyle = acOn ? "#06B6D4" : "#94A3B8";
    g.beginPath();
    g.arc(acLed.x, acLed.y, 2.1, 0, Math.PI * 2);
    g.fill();

    // Animated Cool Mist & Breeze Ribbons billowing out into the room when `acOn` is true!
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

        // Drifting cool frost puff along each stream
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

  // ---------- 5. Complete Enclosed 3D Exterior GDG-HUST Clubhouse & Garden Diorama ----------
  function drawExtrudedIsoPoly(g, isoProject, pts2d, zBottom, heightPx, topCol, sideColA, sideColB, edgeCol) {
    const topPts = pts2d.map(([gx, gy]) => isoProject(gx, gy, zBottom + heightPx));
    const botPts = pts2d.map(([gx, gy]) => isoProject(gx, gy, zBottom));

    // Draw visible front-facing vertical edges (where bottom screen Y > top edge or outward normal faces down)
    for (let i = 0; i < pts2d.length; i++) {
      const next = (i + 1) % pts2d.length;
      const tA = topPts[i];
      const tB = topPts[next];
      const bB = botPts[next];
      const bA = botPts[i];
      // Side quad is visible to isometric camera if its lower edge faces camera (`tB.x < tA.x` or `tB.y > tA.y` depending on winding)
      const midTopY = (tA.y + tB.y) * 0.5;
      const polyCenterY = topPts.reduce((s, p) => s + p.y, 0) / topPts.length;
      if (midTopY >= polyCenterY - 6 || Math.abs(tB.y - tA.y) > 2) {
        g.beginPath();
        g.moveTo(tA.x, tA.y);
        g.lineTo(tB.x, tB.y);
        g.lineTo(bB.x, bB.y);
        g.lineTo(bA.x, bA.y);
        g.closePath();
        g.fillStyle = tB.x >= tA.x ? sideColB : sideColA;
        g.fill();
        if (edgeCol) {
          g.strokeStyle = edgeCol;
          g.lineWidth = 1.1;
          g.stroke();
        }
      }
    }

    // Top face
    g.beginPath();
    topPts.forEach((p, idx) => {
      if (idx === 0) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    });
    g.closePath();
    g.fillStyle = topCol;
    g.fill();
    if (edgeCol) {
      g.strokeStyle = edgeCol;
      g.lineWidth = 1.25;
      g.lineJoin = "round";
      g.stroke();
    }
  }

  function renderExteriorClubhouseScene(api) {
    const {
      g,
      tick,
      skyPhase,
      allInteriorOff,
      extState,
      isoProject,
      drawIsoBox,
      drawIsoTilePoly,
      LOGICAL_W,
      LOGICAL_H,
      TILE_W,
      TILE_H,
      DARK_EDGE,
    } = api;

    // 1. Subtle Ambient Sky Backdrop Wash at Top of Diorama
    g.save();
    if (skyPhase === "night") {
      const nightGrad = g.createLinearGradient(0, 0, 0, LOGICAL_H);
      nightGrad.addColorStop(0, "rgba(15, 23, 42, 0.24)");
      nightGrad.addColorStop(0.55, "rgba(30, 41, 59, 0.08)");
      nightGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      g.fillStyle = nightGrad;
      g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Twinkling Stars + Crescent Moon in the sky above the 3D House!
      for (let s = 0; s < 26; s++) {
        const sx = 90 + ((s * 83 + 29) % (LOGICAL_W - 180));
        const sy = 18 + ((s * 37 + 11) % 155);
        const alpha = 0.35 + 0.6 * Math.abs(Math.sin(tick * 0.06 + s));
        g.fillStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
        g.beginPath();
        g.arc(sx, sy, s % 4 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(LOGICAL_W - 180, 66, 15, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#FAF6ED";
      g.beginPath();
      g.arc(LOGICAL_W - 173, 61, 13, 0, Math.PI * 2);
      g.fill();
    } else if (skyPhase === "morning") {
      // Warm Golden Morning Sun Aura in Top-Left Sky
      const sunGrad = g.createRadialGradient(220, 74, 8, 220, 74, 240);
      sunGrad.addColorStop(0, "rgba(253, 224, 71, 0.45)");
      sunGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.16)");
      sunGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      g.fillStyle = sunGrad;
      g.fillRect(0, 0, LOGICAL_W, 340);
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(220, 74, 18, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // 2. WIDE ARCHITECTURAL GARDEN DIORAMA PLINTH (`gx: 0.6..17.6, gy: 0.6..13.8`)
    // Soft ground drop shadow beneath the entire diorama island
    const sh0 = isoProject(0.6, 0.6, -16);
    const sh1 = isoProject(17.8, 0.6, -16);
    const sh2 = isoProject(17.8, 14.0, -16);
    const sh3 = isoProject(0.6, 14.0, -16);
    g.fillStyle = "rgba(30, 35, 45, 0.12)";
    g.beginPath();
    g.moveTo(sh0.x, sh0.y + 8);
    g.lineTo(sh1.x + 10, sh1.y + 10);
    g.lineTo(sh2.x, sh2.y + 16);
    g.lineTo(sh3.x - 10, sh3.y + 10);
    g.closePath();
    g.fill();

    // Stone Curb Rim + Raised Diorama Base (Villa Image 1 + Nike/Domino's Plinth!)
    drawIsoBox(0.6, 0.6, 17.0, 13.2, -14, 14, "#F1EDE4", "#DDD6C7", "#C6BDA8", DARK_EDGE);

    // Manicured Emerald Garden Lawn with Subtle Mowed Checkerboard Stripes
    drawIsoTilePoly(1.0, 1.0, 16.2, 12.4, "#68B946", "#3F7D27", 0.2, 1.1);
    for (let gx = 1; gx < 17; gx++) {
      for (let gy = 1; gy < 13; gy++) {
        if ((gx + gy) % 2 === 0) {
          drawIsoTilePoly(gx, gy, 1, 1, "rgba(255, 255, 255, 0.065)", null, 0.2);
        }
      }
    }

    // 3. PAVED LIMESTONE GARDEN WALKWAY & SUNNY RIGHT PATIO TERRACE
    // Front stone walkway leading from front curb (`gy = 13.4`) to Entrance Steps (`gy = 10.2`)
    drawIsoTilePoly(7.15, 10.15, 2.50, 3.25, "#E5E0D5", "#94A3B8", 0.4, 1.0);
    for (let wy = 10.5; wy < 13.2; wy += 0.68) {
      drawIsoTilePoly(7.28, wy, 1.08, 0.56, "#F3F0E8", "rgba(100,116,139,0.35)", 0.5, 0.8);
      drawIsoTilePoly(8.44, wy, 1.08, 0.56, "#ECE8DD", "rgba(100,116,139,0.35)", 0.5, 0.8);
    }
    // Right Patio Terrace (`gx: 13.3..16.8, gy: 4.6..11.4`, Domino's Image 3 style!)
    drawIsoTilePoly(13.25, 4.60, 3.45, 6.75, "#EAE4D7", "#94A3B8", 0.4, 1.0);
    for (let px = 13.4; px < 16.4; px += 0.95) {
      for (let py = 4.8; py < 11.0; py += 0.95) {
        drawIsoTilePoly(px, py, 0.84, 0.84, "#F5F2EA", "rgba(100,116,139,0.28)", 0.5, 0.7);
      }
    }

    // 2 Wide Architectural Entrance Steps in front of Main Door (`gx: 7.15..9.65, gy: 10.15..11.05`)
    drawIsoBox(7.15, 10.15, 2.50, 0.90, 0, 3.5, "#F5F2EA", "#DFD9CC", "#CBC3B3", DARK_EDGE);
    drawIsoBox(7.25, 10.15, 2.30, 0.52, 3.5, 3.5, "#FAF8F3", "#E5DFD2", "#D2CBB9", DARK_EDGE);

    // Back-Left Garden Trees (behind the house so house naturally occludes their trunks!)
    const drawGardenTree = (tgx, tgy, scale, blossomCols) => {
      const sway = Math.sin(tick * 0.045 + tgx + (extState.treeBounceUntil > Date.now() ? tick * 0.35 : 0)) * 0.06;
      // Trunk
      drawIsoBox(tgx - 0.14 * scale, tgy - 0.14 * scale, 0.28 * scale, 0.28 * scale, 0, 22 * scale, "#8B5A2B", "#70461F", "#593616", DARK_EDGE);
      // 3-Tier Sculpted Foliage Canopy
      drawIsoBox(tgx - 0.72 * scale + sway, tgy - 0.72 * scale, 1.44 * scale, 1.44 * scale, 18 * scale, 18 * scale, "#57C84D", "#43AD3A", "#318E29", DARK_EDGE);
      drawIsoBox(tgx - 0.54 * scale - sway, tgy - 0.54 * scale, 1.08 * scale, 1.08 * scale, 34 * scale, 15 * scale, "#74DA68", "#57C84D", "#3EA335", DARK_EDGE);
      drawIsoBox(tgx - 0.32 * scale + sway, tgy - 0.32 * scale, 0.64 * scale, 0.64 * scale, 47 * scale, 10 * scale, "#9AE68E", "#74DA68", "#52B848", DARK_EDGE);
      // Google-palette blossoms on tree crown
      if (blossomCols && blossomCols.length) {
        blossomCols.forEach((col, bi) => {
          const bx = tgx + (bi % 2 === 0 ? -0.36 : 0.24) * scale;
          const by = tgy + (bi < 2 ? -0.28 : 0.26) * scale;
          drawIsoBox(bx, by, 0.16 * scale, 0.16 * scale, (36 + (bi % 2) * 11) * scale, 4.5, col, col, "#FFFFFF", DARK_EDGE);
        });
      }
    };

    drawGardenTree(2.15, 2.35, 1.12, ["#EA4335", "#FBBC04"]);
    drawGardenTree(14.85, 2.35, 1.05, ["#4285F4", "#34A853"]);

    // ========================================================================
    // 4. COMPLETE ENCLOSED 4-WALL 3D ARCHITECTURAL CLUBHOUSE (`gx: 3.6..13.2, gy: 2.2..10.2`)
    // ========================================================================
    // Main 4-Wall Solid Building Volume (`z = 4..108`)
    drawIsoBox(3.60, 2.20, 9.60, 8.00, 4, 104, "#F6F3EC", "#FAF8F3", "#ECE7DC", DARK_EDGE);

    // Subtle Crisp Architectural Plinth Molding around base of all walls (`z = 0..7`)
    drawIsoBox(3.52, 2.12, 9.76, 8.16, 0, 6.5, "#E2DDD2", "#D5CEC0", "#C2B9A8", DARK_EDGE);

    // Helper to draw a flush quad on Front-Left Facade (`gy = 10.21`)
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

    // Helper to draw a flush quad on Front-Right Patio Facade (`gx = 13.21`)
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

    // Warm Golden Interior Glow Seen Through Panoramic Windows (Dims if all interior lights are off!)
    const winUpperGlow = allInteriorOff ? "#1E293B" : "#FFF3C4";
    const winLowerGlow = allInteriorOff ? "#0F172A" : "#FDE68A";

    // 4A. Front-Left Left Panoramic Window (`gx: 4.10..6.95, z: 12..72`)
    drawFrontLeftQuad(4.10, 6.95, 12, 72, winUpperGlow, "#1E293B", 1.8);
    drawFrontLeftQuad(4.18, 6.87, 13, 38, winLowerGlow, null);
    // Warm interior desk silhouettes peeking through glass
    drawFrontLeftQuad(4.55, 5.45, 13, 27, allInteriorOff ? "#334155" : "#E5B976", null);
    drawFrontLeftQuad(5.80, 6.60, 13, 27, allInteriorOff ? "#334155" : "#E5B976", null);
    // Window mullions
    drawFrontLeftQuad(5.03, 5.10, 12, 72, "#1E293B", null);
    drawFrontLeftQuad(5.98, 6.05, 12, 72, "#1E293B", null);
    drawFrontLeftQuad(4.10, 6.95, 52, 55, "#1E293B", null);

    // 4B. Front-Left Right Panoramic Window (`gx: 9.85..12.70, z: 12..72`)
    drawFrontLeftQuad(9.85, 12.70, 12, 72, winUpperGlow, "#1E293B", 1.8);
    drawFrontLeftQuad(9.93, 12.62, 13, 38, winLowerGlow, null);
    drawFrontLeftQuad(10.30, 11.25, 13, 27, allInteriorOff ? "#334155" : "#93C5FD", null);
    drawFrontLeftQuad(11.55, 12.35, 13, 27, allInteriorOff ? "#334155" : "#FCA5A5", null);
    drawFrontLeftQuad(10.78, 10.85, 12, 72, "#1E293B", null);
    drawFrontLeftQuad(11.73, 11.80, 12, 72, "#1E293B", null);
    drawFrontLeftQuad(9.85, 12.70, 52, 55, "#1E293B", null);

    // 4C. Front-Right Patio Panoramic Glass Wall (`gy: 2.95..9.35, z: 12..72`)
    drawFrontRightQuad(2.95, 9.35, 12, 72, winUpperGlow, "#1E293B", 1.8);
    drawFrontRightQuad(3.03, 9.27, 13, 38, winLowerGlow, null);
    drawFrontRightQuad(3.60, 5.20, 13, 28, allInteriorOff ? "#334155" : "#86EFAC", null);
    drawFrontRightQuad(6.40, 8.30, 13, 28, allInteriorOff ? "#334155" : "#FDBA74", null);
    [4.55, 6.15, 7.75].forEach((mGy) => {
      drawFrontRightQuad(mGy, mGy + 0.08, 12, 72, "#1E293B", null);
    });
    drawFrontRightQuad(2.95, 9.35, 52, 55, "#1E293B", null);

    // Night/Evening Warm Window Light Spill onto Lawn & Patio!
    if (!allInteriorOff && (skyPhase === "night" || skyPhase === "afternoon")) {
      drawIsoTilePoly(4.1, 10.25, 2.85, 1.45, "rgba(253, 224, 71, 0.22)", null, 0.5);
      drawIsoTilePoly(9.85, 10.25, 2.85, 1.45, "rgba(253, 224, 71, 0.22)", null, 0.5);
      drawIsoTilePoly(13.25, 3.0, 1.55, 6.3, "rgba(253, 224, 71, 0.20)", null, 0.5);
    }

    // 4D. MAIN ENTRANCE DOUBLE DOOR + PULSING GOLDEN DOOR KNOB (`núm cửa` at `gx = 8.40, gy = 10.25, z = 38`)
    // Google-Red Portal Frame (inspired by Google Storefront Reference Image 4!)
    drawFrontLeftQuad(7.35, 9.45, 7, 81, "#EA4335", DARK_EDGE, 1.6);
    drawFrontLeftQuad(7.52, 9.28, 7, 77, "#FFF3C4", DARK_EDGE, 1.3);

    const isOpening = extState.doorOpeningUntil > Date.now();
    const swingFrac = isOpening ? Math.min(1, 1 - (extState.doorOpeningUntil - Date.now()) / 420) : 0;
    const leafSpan = 0.86 * (1 - swingFrac * 0.62);

    // Left & Right Glass-Framed Door Leaves
    drawFrontLeftQuad(7.54, 7.54 + leafSpan, 8, 76, "#2563EB", DARK_EDGE, 1.3);
    drawFrontLeftQuad(7.64, 7.54 + Math.max(0.18, leafSpan - 0.10), 18, 69, "#DBEAFE", DARK_EDGE, 0.9);

    drawFrontLeftQuad(9.26 - leafSpan, 9.26, 8, 76, "#2563EB", DARK_EDGE, 1.3);
    drawFrontLeftQuad(9.26 - Math.max(0.18, leafSpan - 0.10), 9.16, 18, 69, "#DBEAFE", DARK_EDGE, 0.9);

    // Center Door Seam
    if (!isOpening) {
      drawFrontLeftQuad(8.38, 8.42, 8, 76, "#1E293B", null);
    }

    // GLEAMING GOLDEN DOOR KNOB (`núm cửa` — click target!)
    const knobPt = isoProject(8.40, 10.26, 39);
    const pulseR = 9.5 + Math.sin(tick * 0.1) * 2.2;
    g.save();
    g.strokeStyle = "rgba(250, 204, 21, 0.72)";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(knobPt.x, knobPt.y, pulseR, 0, Math.PI * 2);
    g.stroke();

    // Brass escutcheon plate + twin golden spherical knobs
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

    // 4E. COLORFUL STRIPED GOOGLE AWNINGS OVER WINDOWS & PATIO (Reference Images 2 & 4!)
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
        // Scalloped front valance flap
        drawIsoBox(sx1, 10.82, step, 0.08, 64.5, 4.8, c, c, c, DARK_EDGE);
      }
    };
    drawFrontLeftAwning(4.02, 7.02, "#EA4335", "#FBBC04");
    drawFrontLeftAwning(9.78, 12.78, "#4285F4", "#34A853");

    // Front-Right Patio Awning
    const patioCols = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
    for (let i = 0; i < 8; i++) {
      const sy1 = 2.88 + i * 0.82;
      const sy2 = sy1 + 0.82;
      const c = patioCols[i % 4];
      const t0 = isoProject(13.21, sy1, 82);
      const t1 = isoProject(13.21, sy2, 82);
      const b1 = isoProject(13.88, sy2, 69);
      const b0 = isoProject(13.88, sy1, 69);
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
    }

    // 4F. 4-COLOR GOOGLE RIBBON CORNICE BAND & SUBTLE ARCHITECTURAL WALL SIGNAGE (`GDG · HUST`)
    drawIsoBox(3.52, 10.12, 2.44, 0.16, 95, 6.5, "#60A5FA", "#4285F4", "#2563EB", DARK_EDGE);
    drawIsoBox(5.96, 10.12, 2.44, 0.16, 95, 6.5, "#F87171", "#EA4335", "#DC2626", DARK_EDGE);
    drawIsoBox(8.40, 10.12, 2.44, 0.16, 95, 6.5, "#FACC15", "#FBBC04", "#D97706", DARK_EDGE);
    drawIsoBox(10.84, 10.12, 2.44, 0.16, 95, 6.5, "#4ADE80", "#34A853", "#16A34A", DARK_EDGE);

    drawIsoBox(13.12, 2.12, 0.16, 4.08, 95, 6.5, "#4ADE80", "#16A34A", "#34A853", DARK_EDGE);
    drawIsoBox(13.12, 6.20, 0.16, 4.08, 95, 6.5, "#60A5FA", "#2563EB", "#4285F4", DARK_EDGE);

    // Subtle 3D Architectural Wall Sign above Main Entrance (`GDG · HUST`, inspired by Nike/Domino's facade sign!)
    const signAnchor = isoProject(8.40, 10.24, 88);
    g.save();
    g.translate(signAnchor.x, signAnchor.y);
    g.transform(1, TILE_H / TILE_W, 0, 1, 0, 0);
    g.font = "900 12.5px 'Google Sans', sans-serif";
    g.textAlign = "center";
    g.fillStyle = "#18191C";
    g.fillText("GDG · HUST", 1.8, 1.8);
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = "#18191C";
    g.lineWidth = 2.4;
    g.strokeText("GDG · HUST", 0, 0);
    g.fillText("GDG · HUST", 0, 0);
    g.restore();

    // Subtle Secondary Wall Sign on Patio Facade (`OPERATION`)
    const sideSign = isoProject(13.24, 6.15, 88);
    g.save();
    g.translate(sideSign.x, sideSign.y);
    g.transform(1, -TILE_H / TILE_W, 0, 1, 0, 0);
    g.font = "900 10.5px 'Google Sans', sans-serif";
    g.textAlign = "center";
    g.fillStyle = "#18191C";
    g.fillText("OPERATION", 1.5, 1.5);
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = "#18191C";
    g.lineWidth = 2.1;
    g.strokeText("OPERATION", 0, 0);
    g.fillText("OPERATION", 0, 0);
    g.restore();

    // ========================================================================
    // 5. RECESSED ARCHITECTURAL ROOF DECK + GIANT 3D `< >` CLUB LOGO ONLY (NO TEXT ON ROOF!)
    // ========================================================================
    // Outer White/Ivory Roof Parapet Rim (`z = 108..119`)
    drawIsoBox(3.44, 2.04, 9.92, 8.32, 108, 11, "#FAF8F3", "#EDE8DC", "#DCD5C5", DARK_EDGE);
    // Dark Slate Recessed Roof Deck Surface (`z = 119.2`, just like Nike Flagship Reference Image 2!)
    drawIsoTilePoly(3.82, 2.42, 9.16, 7.56, "#262C38", "#181C24", 119.2, 1.4);

    // GIANT 3D EXTRUDED `< >` CLUB LOGO MARK ON ROOF (Exact `assets/mark.svg` 4-Color GDG Capsules, ZERO Text on Roof!)
    const logoHop = extState.logoGlowUntil > Date.now() ? Math.abs(Math.sin(tick * 0.28)) * 6 : 0;
    const roofCtr = isoProject(8.40, 6.20, 120);
    const rCx = roofCtr.x;
    const rCy = roofCtr.y - logoHop;

    const drawExtrudedRoofCapsule = (x1, y1, x2, y2, topHex, sideHex, highlightHex) => {
      const thick = 24;
      const extrudeH = 11;
      g.save();
      g.lineCap = "round";

      // 1. Soft cast shadow on dark slate roof deck
      g.strokeStyle = "rgba(8, 10, 16, 0.56)";
      g.lineWidth = thick + 4;
      g.beginPath();
      g.moveTo(x1 + 4, y1 + 6);
      g.lineTo(x2 + 4, y2 + 6);
      g.stroke();

      // 2. Bottom dark rim outline on roof
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = thick + 3;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();

      // 3. Solid 3D vertical extruded side wall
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

      // 4. Sculpted glossy top face + crisp outline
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

    // Left `<` Bracket: Red Top Arm (`#EA4335`) + Blue Bottom Arm (`#4285F4`, overlapping left vertex cleanly!)
    drawExtrudedRoofCapsule(rCx - 28, rCy - 36, rCx - 104, rCy, "#EA4335", "#B91C1C", "rgba(255,255,255,0.28)");
    drawExtrudedRoofCapsule(rCx - 104, rCy, rCx - 28, rCy + 36, "#4285F4", "#1D4ED8", "rgba(255,255,255,0.28)");

    // Right `>` Bracket: Green Top Arm (`#34A853`) + Yellow Bottom Arm (`#FBBC04`, overlapping right vertex cleanly!)
    drawExtrudedRoofCapsule(rCx + 28, rCy - 36, rCx + 104, rCy, "#34A853", "#15803D", "rgba(255,255,255,0.28)");
    drawExtrudedRoofCapsule(rCx + 104, rCy, rCx + 28, rCy + 36, "#FBBC04", "#B45309", "rgba(255,255,255,0.42)");

    // ========================================================================
    // 6. FOREGROUND GARDEN PROPS (Topiaries, Patio Umbrella, Bench, Lamp Post, Trees!)
    // ========================================================================
    // Potted Double-Sphere Topiary Trees flanking Entrance Steps (Domino's Image 3!)
    [6.72, 10.08].forEach((tx) => {
      drawIsoBox(tx - 0.28, 10.52, 0.56, 0.56, 0, 13, "#E07A5F", "#C86449", "#A84E36", DARK_EDGE);
      drawIsoBox(tx - 0.08, 10.72, 0.16, 0.16, 13, 18, "#784D27", "#5C3A1D", "#472C15", DARK_EDGE);
      drawIsoBox(tx - 0.34, 10.46, 0.68, 0.68, 18, 13, "#57C84D", "#3EA335", "#2E8526", DARK_EDGE);
      drawIsoBox(tx - 0.25, 10.55, 0.50, 0.50, 33, 11, "#74DA68", "#57C84D", "#3EA335", DARK_EDGE);
    });

    // Front Hedgerow Flowering Shrubs along Villa Lawn (Image 1!)
    const shrubs = [
      { gx: 4.3, gy: 11.4, col: "#EA4335" },
      { gx: 5.5, gy: 11.4, col: "#FBBC04" },
      { gx: 11.3, gy: 11.2, col: "#4285F4" },
      { gx: 12.5, gy: 11.2, col: "#34A853" },
    ];
    shrubs.forEach((sh) => {
      drawIsoBox(sh.gx - 0.38, sh.gy - 0.34, 0.76, 0.68, 0, 11, "#62C956", "#46AA3C", "#338A2A", DARK_EDGE);
      drawIsoBox(sh.gx - 0.12, sh.gy - 0.10, 0.20, 0.20, 11, 3.5, sh.col, sh.col, "#FFFFFF", DARK_EDGE);
    });

    // Front Lawn Wooden Park Bench (`gx: 4.55, gy: 12.45`, clean on front grass with zero wall overlap!)
    drawIsoBox(4.25, 12.25, 1.55, 0.62, 0, 8.5, "#E6B87D", "#CE9B5E", "#B38247", DARK_EDGE);
    drawIsoBox(4.25, 12.22, 1.55, 0.12, 8.5, 9.5, "#DFAD70", "#C59255", "#AA793E", DARK_EDGE);

    // Front-Left Foreground Tree (`gx: 2.25, gy: 11.55`)
    drawGardenTree(2.25, 11.55, 0.98, ["#4285F4", "#FBBC04"]);

    // Right Patio Café Table, Chairs & 4-Color Google Patio Umbrella (`gx: 15.15, gy: 7.85`, Domino's Image 3!)
    drawIsoBox(14.35, 7.62, 0.42, 0.42, 0, 9, "#E5BA82", "#CCA068", "#B38750", DARK_EDGE);
    drawIsoBox(15.65, 7.62, 0.42, 0.42, 0, 9, "#E5BA82", "#CCA068", "#B38750", DARK_EDGE);
    drawIsoBox(14.72, 7.38, 0.86, 0.86, 0, 14, "#F0C993", "#D8AF77", "#BF965E", DARK_EDGE);
    // Umbrella pole
    drawIsoBox(15.10, 7.76, 0.10, 0.10, 14, 34, "#475569", "#334155", "#1E293B", DARK_EDGE);
    // 4-Quadrant Google Patio Umbrella Canopy (Spins when clicked!)
    const umbSpin = extState.umbrellaSpinUntil > Date.now() ? (tick * 0.22) : 0;
    const umbTop = isoProject(15.15, 7.81, 52);
    const umbRadiusX = 46;
    const umbRadiusY = 22;
    const umbCols = ["#EA4335", "#FBBC04", "#34A853", "#4285F4"];
    for (let q = 0; q < 8; q++) {
      const a0 = umbSpin + (q * Math.PI) / 4;
      const a1 = a0 + Math.PI / 4;
      const pA = { x: umbTop.x + Math.cos(a0) * umbRadiusX, y: umbTop.y + 10 + Math.sin(a0) * umbRadiusY };
      const pB = { x: umbTop.x + Math.cos(a1) * umbRadiusX, y: umbTop.y + 10 + Math.sin(a1) * umbRadiusY };
      g.beginPath();
      g.moveTo(umbTop.x, umbTop.y - 6);
      g.lineTo(pA.x, pA.y);
      g.lineTo(pB.x, pB.y);
      g.closePath();
      g.fillStyle = umbCols[q % 4];
      g.fill();
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = 1.1;
      g.stroke();
    }

    // Sidewalk Chalkboard A-Frame Sign (`gx: 10.25, gy: 12.05`, Domino's Image 3!)
    drawIsoBox(10.02, 11.82, 0.48, 0.42, 0, 18, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
    drawIsoBox(9.98, 11.78, 0.56, 0.50, 18, 2.5, "#E6B87D", "#CE9B5E", "#B38247", DARK_EDGE);

    // Vintage Black-Iron Garden Streetlamp (`gx: 16.35, gy: 11.05`, Domino's Image 3!)
    const lampLit = extState.gardenLampManual !== null ? extState.gardenLampManual : skyPhase === "night" || skyPhase === "afternoon";
    drawIsoBox(16.18, 10.88, 0.34, 0.34, 0, 6, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
    drawIsoBox(16.29, 10.99, 0.12, 0.12, 6, 52, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
    drawIsoBox(16.16, 10.86, 0.38, 0.38, 58, 12, lampLit ? "#FEF08A" : "#E2E8F0", lampLit ? "#FACC15" : "#CBD5E1", lampLit ? "#EAB308" : "#94A3B8", DARK_EDGE);
    drawIsoBox(16.12, 10.82, 0.46, 0.46, 70, 4, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
    if (lampLit) {
      const lPt = isoProject(16.35, 11.05, 64);
      const lGrad = g.createRadialGradient(lPt.x, lPt.y, 3, lPt.x, lPt.y, 72);
      lGrad.addColorStop(0, "rgba(253, 224, 71, 0.52)");
      lGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
      g.fillStyle = lGrad;
      g.beginPath();
      g.arc(lPt.x, lPt.y, 72, 0, Math.PI * 2);
      g.fill();
    }

    // Afternoon Rain Streaks Across the Garden & Clubhouse!
    if (skyPhase === "afternoon") {
      g.save();
      g.strokeStyle = "rgba(147, 197, 253, 0.55)";
      g.lineWidth = 1.25;
      for (let r = 0; r < 42; r++) {
        const rx = ((r * 59 - tick * 2.2) % LOGICAL_W + LOGICAL_W) % LOGICAL_W;
        const ry = ((r * 43 + tick * 6.5) % (LOGICAL_H - 40)) + 20;
        g.beginPath();
        g.moveTo(rx, ry);
        g.lineTo(rx - 6, ry + 14);
        g.stroke();
      }
      g.restore();
    }
  }

  function hitTestExteriorClubhouse(sx, sy, isoProject) {
    // 1. Main Entrance Door & Golden Door Knob (`gx: 7.35..9.45, gy: 10.22, z: 6..82`)
    const knobPt = isoProject(8.40, 10.25, 42);
    if (Math.abs(sx - knobPt.x) <= 46 && Math.abs(sy - knobPt.y) <= 48) {
      return { type: "ext_front_door" };
    }
    // 2. Giant 3D `< >` Rooftop Logo (`gx: 8.4, gy: 6.2, z: 125`)
    const roofPt = isoProject(8.4, 6.2, 125);
    if (Math.abs(sx - roofPt.x) <= 95 && Math.abs(sy - roofPt.y) <= 52) {
      return { type: "ext_roof_logo" };
    }
    // 3. Patio 4-Color Umbrella (`gx: 15.15, gy: 7.81, z: 50`)
    const umbPt = isoProject(15.15, 7.81, 50);
    if (Math.hypot(sx - umbPt.x, sy - umbPt.y) <= 46) {
      return { type: "ext_umbrella" };
    }
    // 4. Garden Streetlamp (`gx: 16.35, gy: 11.05, z: 62`)
    const lampPt = isoProject(16.35, 11.05, 58);
    if (Math.hypot(sx - lampPt.x, sy - lampPt.y) <= 32) {
      return { type: "ext_lamp" };
    }
    // 5. Garden Trees (`2.15, 2.35`, `14.85, 2.35`, `2.25, 11.55`)
    const treePts = [
      isoProject(2.15, 2.35, 36),
      isoProject(14.85, 2.35, 36),
      isoProject(2.25, 11.55, 36),
    ];
    if (treePts.some((tp) => Math.hypot(sx - tp.x, sy - tp.y) <= 44)) {
      return { type: "ext_tree" };
    }
    return null;
  }

  window.GDG_OFFICE_WORLD = {
    CLUB_COMIC_BOOKS,
    renderClubBookshelfOverlay,
    renderInteriorWindowAndSky,
    renderInteractiveAcUnit,
    renderExteriorClubhouseScene,
    hitTestExteriorClubhouse,
  };
})();

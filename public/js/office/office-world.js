// ============================================================================
// GDG-HUST · Operation — 360° 3D Exterior Villa, Non-Overlapping Café Seating,
// Tall Coconut Palms, Botanical Flowers, Tethered Club Puppy, Dynamic Sky,
// Curtains, AC & Real Flip-Page Open Comic Storybook (`v43`)
// ============================================================================
(function () {
  "use strict";

  // ---------- 1. Six Original GDG-HUST Club Storybooks (Read & Flip Page-by-Page!) ----------
  const CLUB_COMIC_BOOKS = [
    {
      id: "comic-1",
      spineTitle: "Bí Ẩn Bánh Mì 2h Sáng",
      fullTitle: "Tập 1 · Bí Ẩn Chiếc Bánh Mì 2 Giờ Sáng Chạy Onboarding",
      tag: "Chuyện đêm muộn mảng Event",
      color: "#EA4335",
      fg: "#FFFFFF",
      tilt: "-4deg",
      h: 146,
      pages: [
        {
          bg: "#EFF6FF",
          badge: "TRANG 1 · 01:45 SÁNG",
          artLeft: "assets/club/computer.png",
          artRight: "assets/club/sandglass.png",
          speaker: "Team Event trực đêm",
          line: "Duyệt xong trọn bộ 18 mốc Run-of-Show Onboarding rồi anh em ơi! Để tạm ổ bánh mì trứng nóng hổi lên góc bàn đi rửa mặt tỉnh táo cái đã...",
          storyBody: "Đồng hồ góc tường điểm gần 2 giờ sáng. Màn hình máy tính dãy bàn Event vẫn sáng rực bảng phân công chi tiết từng phút cho ngày đón tân thành viên Gen 6.",
          caption: "Ổ bánh mì trứng thơm phức nằm ngay ngắn cạnh tập kịch bản MC.",
        },
        {
          bg: "#FFFBEB",
          badge: "TRANG 2 · 01:47 SÁNG",
          artLeft: "assets/club/cat.png",
          artRight: "assets/club/files.png",
          speaker: "Hoàng Thượng Mèo Đen CLB",
          line: "Meow~ Mùi pate Bách Khoa thơm nức mũi thế này... Ủa nhìn khắp bảng phân việc không thấy ai điền tên vào cột 'Phụ trách giữ bánh mì' đúng không ta?",
          storyBody: "Từ chiếc sofa hồng êm ái góc PR, đôi mắt tròn xoe sáng lên trong bóng tối. Một bóng đen nhỏ nhắn rón rén phóng êm ru qua thảm phòng...",
          caption: "Bước chân không tiếng động của nhân vật quyền lực nhất văn phòng.",
        },
        {
          bg: "#FEF2F2",
          badge: "TRANG 3 · 01:50 SÁNG",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/trash.png",
          speaker: "Tuấn Nghĩa (Đứng hình)",
          line: "Ủa alo cả phòng ơi?! Mới đi rửa mặt đúng 120 giây quay lại mà trên bàn chỉ còn tờ giấy gói với dấu chân mèo in chình ình trên tờ Timeline vậy?!",
          storyBody: "Cả dãy bàn Event bật dậy đeo kính lúp truy tìm thủ phạm. Hiện trường hoàn toàn sạch bóng không còn lấy một vụn vỏ bánh mì giòn.",
          caption: "Bằng chứng duy nhất để lại là một vết chân tròn xoe dính sốt.",
        },
        {
          bg: "#F0FDF4",
          badge: "TRANG 4 · ĐOẠN KẾT",
          artLeft: "assets/club/cat.png",
          artRight: "assets/club/blackHat.png",
          speaker: "Cả ban Operation",
          line: "Thôi xong, đúng chuẩn lỗi không quản trị rủi ro lương thực ban đêm! Từ mai bảng Dự trù sự kiện nào cũng phải thêm dòng 'Xúc xích cống nạp Hoàng Thượng'!",
          storyBody: "Góc sofa đằng xa, Hoàng Thượng Mèo đã nằm phơi bụng lim dim ngủ ngon lành tới tận bình minh như chưa hề có cuộc truy tìm nào xảy ra.",
          caption: "Hết Tập 1 — Lật sang cuốn tiếp theo trên kệ gỗ để đọc tiếp nhé!",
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
      h: 154,
      pages: [
        {
          bg: "#FFFBEB",
          badge: "TRANG 1 · 22:10 TỐI",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/computer.png",
          speaker: "Thùy Dương",
          line: "Tắt bớt công tắc đèn khu Inno để bật đèn bàn vàng ấm ngồi đọc lại mail giao việc trong ngày cho thật chill mới được!",
          storyBody: "Sau một ngày chạy tiến độ hăng say, góc bục Ban Điều Hành chuyển sang ánh đèn bàn vàng dịu cực kỳ thơ mộng và yên tĩnh.",
          caption: "Tách! Ánh đèn vàng ấm áp phủ lên chiếc bàn gỗ.",
        },
        {
          bg: "#EFF6FF",
          badge: "TRANG 2 · 3 GIÂY SAU",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/b1-blue.png",
          speaker: "Thành viên mới vào web",
          line: "Ơ kìa sao góc trên phòng tối thui thế này, hay khu Bách Khoa lại nhảy aptomat rồi?! Để em nhanh tay bấm công tắc bật sáng lại hộ chị!",
          storyBody: "Vì công tắc tường đồng bộ thời gian thực trên mọi máy tính, lòng tốt bất ngờ của cậu em Gen 6 làm cả góc phòng loé sáng trưng trở lại!",
          caption: "Tách! Đèn bật sáng rực trong sự ngơ ngác của khổ chủ.",
        },
        {
          bg: "#FEF2F2",
          badge: "TRANG 3 · 10 GIÂY TIẾP",
          artLeft: "assets/club/sandglass.png",
          artRight: "assets/club/char_stand.png",
          speaker: "Khung chat cả phòng",
          line: "Tách... Tách... Tách... Ủa alo ai đang đứng cạnh cửa ra vào chơi nhạc DJ bằng công tắc Điện Tổng đấy hả trời?!",
          storyBody: "Ba người ở ba đầu cầu Hà Nội cùng thử bấm công tắc một lúc khiến căn phòng nhấp nháy không khác gì sân khấu đại nhạc hội.",
          caption: "5 chiếc công tắc trên tường bỗng chốc hoá thành bàn mixer ánh sáng.",
        },
        {
          bg: "#F0FDF4",
          badge: "TRANG 4 · LẬP LẠI TRẬT TỰ",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/cat.png",
          speaker: "Tâm Thư chốt hạ",
          line: "Thông báo toàn ban: Ai ngồi mảng nào tự quản công tắc mảng nấy nha! Ai bấm Điện Tổng lúc đang họp phạt khao trà sữa cả phòng!",
          storyBody: "Ngay lập tức căn phòng trở lại trật tự êm đềm, mỗi góc sáng đúng gu làm việc của từng mảng.",
          caption: "Đạo luật Ánh Sáng đầu tiên của nhà chung GDG-HUST chính thức ra đời.",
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
      h: 140,
      pages: [
        {
          bg: "#F0FDF4",
          badge: "TRANG 1 · 23:45 ĐÊM",
          artLeft: "assets/club/library-green.png",
          artRight: "assets/club/docs.png",
          speaker: "Team HR căng mắt",
          line: "116 trên 117 thành viên đã hoàn thành tương tác bài truyền thông! Còn đúng 1 ô trống cuối cùng đang lặn mất tăm anh em ơi!",
          storyBody: "Thanh tiến độ màu xanh lá dừng ở con số 99.1% đầy hồi hộp. Cả mảng HR nín thở nhìn đồng hồ đếm ngược về mốc nửa đêm.",
          caption: "Một ô vuông chưa tick duy nhất giữa rừng tích xanh.",
        },
        {
          bg: "#FFFBEB",
          badge: "TRANG 2 · 23:52 ĐÊM",
          artLeft: "assets/club/mail.png",
          artRight: "assets/club/sandglass.png",
          speaker: "Đăng Khoa & An Nhân",
          line: "Bấm nút Copy danh sách chưa tick ngay! Gửi tín hiệu triệu hồi khẩn cấp trước khi đồng hồ điểm 00:00 nào!",
          storyBody: "Những dòng tin nhắn nhắc lịch nhẹ nhàng nhưng thần tốc bay đi trong đêm khuya ký túc xá Bách Khoa.",
          caption: "Còn đúng 8 phút trước giờ khoá sổ lịch sử.",
        },
        {
          bg: "#EFF6FF",
          badge: "TRANG 3 · 23:59:54",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/computer.png",
          speaker: "Nhân vật thứ 117",
          line: "Em vừa chạy bộ từ sân bóng Bách Khoa về phòng! Đã thả tim, bình luận đầy đủ và báo hoàn thành kịp giây thứ 54!!",
          storyBody: "Ngay trước khi kim giây chạm đỉnh, ô vuông cuối cùng trên bảng KeepTrack chuyển sang dấu tích xanh tròn trịa!",
          caption: "Pha ghi bàn phút bù giờ nghẹt thở nhất học kỳ.",
        },
        {
          bg: "#FEF2F2",
          badge: "TRANG 4 · KỶ LỤC 100%",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/disk.png",
          speaker: "Cả mảng HR tung hoa",
          line: "117/117 — ĐẠT 100% LẦN ĐẦU TIÊN TRONG HỌC KỲ! Tải ngay bản CSV lịch sử này lưu vào Két CLB làm kỷ niệm thôi!!",
          storyBody: "Pháo giấy tung ngập màn hình văn phòng ảo khép lại một đêm trực bảng đầy tự hào.",
          caption: "Hết Tập 3 — Huyền thoại 100% KeepTrack của nhà HR.",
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
      h: 148,
      pages: [
        {
          bg: "#EFF6FF",
          badge: "TRANG 1 · 15:30 CHIỀU",
          artLeft: "assets/club/b1-blue.png",
          artRight: "assets/club/cloud2.png",
          speaker: "Khánh Ly & Dạ Ngọc",
          line: "Trời Bách Khoa bất ngờ đổ mưa rào đúng lúc tụi mình ôm tập Đề án giấy chạy từ toà B1 sang văn phòng C7 xin chữ ký duyệt!",
          storyBody: "Ngoài khung cửa sổ văn phòng ảo, bầu trời chiều cũng chuyển mây xám và lất phất những hạt mưa chéo y hệt ngoài đời thực.",
          caption: "Chuyến chạy đua với cơn mưa rào bất chợt giữa sân trường.",
        },
        {
          bg: "#FFFBEB",
          badge: "TRANG 2 · 16:05 CHIỀU",
          artLeft: "assets/club/c7-yellow.png",
          artRight: "assets/club/doc.png",
          speaker: "Tuyệt chiêu Plan B",
          line: "Áo khoác ướt mưa nhưng tập Đề án bọc kỹ 3 lớp bìa nhựa trong suốt vẫn phẳng phiu khô cong không một vết nhăn!",
          storyBody: "Nhờ bảng Quản trị Rủi ro đã ghi rõ phương án dự phòng thời tiết từ hôm trước, bộ hồ sơ trình ký vẫn đẹp chuẩn chỉnh.",
          caption: "Sự chuẩn bị kỹ lưỡng của dân Operation toả sáng đúng lúc.",
        },
        {
          bg: "#F0FDF4",
          badge: "TRANG 3 · 16:25 CHIỀU",
          artLeft: "assets/club/print.png",
          artRight: "assets/club/files.png",
          speaker: "Thầy phụ trách duyệt phòng",
          line: "Kịch bản chương trình và phương án hậu cần chi tiết thế này thì thầy ký duyệt luôn hội trường khang trang nhất cho CLB nhé!",
          storyBody: "Tiếng đóng dấu đỏ vang lên giòn giã giữa buổi chiều mưa làm hai cô gái thở phào sung sướng.",
          caption: "Tờ giấy duyệt hội trường quý hơn vàng đã nằm gọn trong tay.",
        },
        {
          bg: "#FEF2F2",
          badge: "TRANG 4 · ĂN MỪNG NGOÀI SÂN",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/c7-yellow.png",
          speaker: "Cả nhóm chạy việc",
          line: "Lưu ngay link bản scan vào sổ GDG-HUST folder rồi ra bàn gỗ ngoài vườn gọi hai tách cà phê nóng ăn mừng thôi!",
          storyBody: "Cơn mưa tạnh dần nhường chỗ cho nắng chiều dịu nhẹ chiếu xuống khu vườn nhỏ của CLB.",
          caption: "Hết Tập 4 — Mọi vất vả chạy việc đều hoá thành kỷ niệm vui.",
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
      h: 144,
      pages: [
        {
          bg: "#FAF5FF",
          badge: "TRANG 1 · 23:55 ĐÊM",
          artLeft: "assets/club/mail.png",
          artRight: "assets/club/computer.png",
          speaker: "Anh Kiệt & Trọng Đạt",
          line: "Soạn xong thư mời diễn giả Google Developer Expert chỉn chu từng câu chữ rồi! Hẹn sáng mai gửi hay bấm gửi luôn đêm nay nhỉ?",
          storyBody: "Hai thành viên mảng PR đọc đi đọc lại bản nháp lần thứ năm để chắc chắn không sót bất kỳ thông tin sự kiện nào.",
          caption: "Khoảnh khắc hồi hộp quen thuộc trước khi nhấn nút Gửi thư mời.",
        },
        {
          bg: "#FFFBEB",
          badge: "TRANG 2 · 00:02 ĐÊM",
          artLeft: "assets/club/hand_cursor.png",
          artRight: "assets/club/mail.png",
          speaker: "Quyết định táo bạo",
          line: "Bấm gửi luôn cho nóng sốt! Giờ này chắc anh diễn giả ngủ say rồi, sáng mai mở máy đầu ngày đọc được thư CLB mình là vừa đẹp!",
          storyBody: "Lá thư điện tử bay vút đi. Cả hai vươn vai định đứng dậy tắt điều hoà đi ngủ...",
          caption: "Ai ngờ bất ngờ lớn nhất lại đến chỉ sau đúng 120 giây.",
        },
        {
          bg: "#EFF6FF",
          badge: "TRANG 3 · 00:04 ĐÊM",
          artLeft: "assets/club/doc2.png",
          artRight: "assets/club/sandglass.png",
          speaker: "Thông báo Hộp thư đến",
          line: "“Chào GDG-HUST, anh cũng đang thức tối ưu mô hình AI đây! Rất ấn tượng với sự chu đáo của các bạn, anh nhận lời tham gia nhé!”",
          storyBody: "Tiếng chuông thông báo nhẹ nhàng vang lên làm cả hai dụi mắt tưởng mình đang nằm mơ giữa đêm.",
          caption: "Tốc độ phản hồi nhanh kỷ lục trong lịch sử mời diễn giả của CLB!",
        },
        {
          bg: "#F0FDF4",
          badge: "TRANG 4 · NIỀM VUI NỬA ĐÊM",
          artLeft: "assets/club/blackHat.png",
          artRight: "assets/club/library-red.png",
          speaker: "Cả mảng PR reo vang",
          line: "Chuyển ngay trạng thái sang màu xanh 'Đã xác nhận' trên bảng Khách mời rồi bấm nút Nhảy ăn mừng khắp phòng thôi!!",
          storyBody: "Hoá ra hội đam mê công nghệ luôn bắt sóng nhau mạnh nhất vào khung giờ nửa đêm.",
          caption: "Hết Tập 5 — Tinh thần kết nối cộng đồng của GDG-HUST.",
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
      h: 138,
      pages: [
        {
          bg: "#FFFBEB",
          badge: "TRANG 1 · NGÀY CUỐI THÁNG",
          artLeft: "assets/club/sandglass.png",
          artRight: "assets/club/files.png",
          speaker: "Team Hậu cần đặt đồ",
          line: "Standee, dây đeo thẻ, nước suối, backdrop, quà minigame... nhìn tổng giỏ hàng hậu cần sự kiện mà ví sinh viên cuối tháng run bần bật!",
          storyBody: "Ngày 29 cuối tháng, ai nấy vừa nhìn bảng báo giá nhà in vừa nhẩm tính số mì tôm còn lại trong tủ.",
          caption: "Nỗi niềm rất thật mỗi mùa cao điểm chuẩn bị sự kiện lớn.",
        },
        {
          bg: "#EFF6FF",
          badge: "TRANG 2 · MỞ BẢNG DỰ TRÙ",
          artLeft: "assets/club/computer.png",
          artRight: "assets/club/hand_cursor.png",
          speaker: "Trưởng ban mỉm cười",
          line: "Bình tĩnh nào các chiến thần hậu cần! Bấm vào cột 'Người trả / Ứng tiền' trong tab Dự trù sự kiện xem có nút gì mới kìa!",
          storyBody: "Con trỏ chuột di nhẹ tới ô phân công thanh toán vừa được nâng cấp trên hệ thống...",
          caption: "Một nút chọn màu vàng ấm áp hiện ra ngay đầu danh sách.",
        },
        {
          bg: "#F0FDF4",
          badge: "TRANG 3 · KHOẢNH KHẮC VÀNG",
          artLeft: "assets/club/c7-yellow.png",
          artRight: "assets/club/disk.png",
          speaker: "Nút chọn nhanh [Quỹ CLB]",
          line: "“Thanh toán thẳng từ Quỹ CLB — các bạn chỉ cần đi đặt hàng và đính link hoá đơn vào ô bên cạnh là hoàn tất quyết toán!”",
          storyBody: "Hai chữ 'Quỹ CLB' như toả ra ánh hào quang rực rỡ hơn cả nắng sớm chiếu qua khung cửa sổ.",
          caption: "Cả đội hậu cần thở phào nhẹ nhõm trong một nốt nhạc.",
        },
        {
          bg: "#FEF2F2",
          badge: "TRANG 4 · KẾT THÚC CÓ HẬU",
          artLeft: "assets/club/char_stand.png",
          artRight: "assets/club/cat.png",
          speaker: "Toàn thể Gen 6",
          line: "Chốt đơn vật phẩm đúng hạn, sổ sách minh bạch rõ ràng, chiều nay tổ chức sự kiện tưng bừng rồi ra sân dắt cún đi dạo thôi!",
          storyBody: "Mọi khâu vận hành khớp nhau trơn tru để cả câu lạc bộ toàn tâm tạo nên những sự kiện thật đáng nhớ.",
          caption: "Hết trọn bộ 6 tập — Chúc bạn một ngày làm việc thật vui tại GDG-HUST!",
        },
      ],
    },
  ];

  // ---------- 2. Real Flip-Page Open Storybook Overlay (`lật trang nào đọc trang đó`) ----------
  function renderClubBookshelfOverlay(opts) {
    const { boardOverlay, esc, selectedId, pageIndex, flipDir, onSelectBook, onTurnPage, onClose } = opts;
    const activeBook = CLUB_COMIC_BOOKS.find((b) => b.id === selectedId) || CLUB_COMIC_BOOKS[0];
    const activeBookIdx = CLUB_COMIC_BOOKS.indexOf(activeBook);
    const pages = activeBook.pages || [];
    const curPage = Math.max(0, Math.min(pages.length - 1, Number(pageIndex) || 0));
    const pn = pages[curPage] || pages[0];
    const leftFolio = curPage * 2 + 1;
    const rightFolio = curPage * 2 + 2;
    const totalFolios = pages.length * 2;
    const nextBook = CLUB_COMIC_BOOKS[(activeBookIdx + 1) % CLUB_COMIC_BOOKS.length];
    const flipAnimCls = flipDir === "next" ? "is-flipping-next" : flipDir === "prev" ? "is-flipping-prev" : "";

    boardOverlay.innerHTML = `
      <div class="px-board-backdrop" id="px-ov-bg"></div>
      <div class="cbs-modal-card cbs-storybook-modal" role="dialog" aria-label="Kệ sách & Truyện lật trang GDG-HUST">
        <button type="button" class="ck-close-btn" id="px-ov-close" aria-label="Đóng kệ sách">✕</button>

        <!-- 1. Compact Wooden Shelf Strip to Pick Any Book -->
        <div class="btb-shelf-showcase cbs-top-shelf cbs-compact-shelf">
          <div class="btb-shelf-side-title">
            <span class="btb-kicker">KỆ SÁCH CLB</span>
            <strong>Chọn Sách Để Đọc</strong>
            <span>Bấm gáy sách để mở · Bấm mép trang để lật từng trang</span>
          </div>
          <div class="btb-shelf-stage">
            <div class="btb-books-row">
              <div class="btb-bookend-art" aria-hidden="true">
                <img src="assets/club/library-green.png" alt="" class="px-art" style="height:34px;width:auto;" />
              </div>
              ${CLUB_COMIC_BOOKS.map(
                (bk, idx) => `
                  <button
                    type="button"
                    class="btb-book-spine cbs-spine-btn ${bk.id === activeBook.id ? "is-open-spine" : ""}"
                    data-book-id="${esc(bk.id)}"
                    style="--sp-bg:${bk.color};--sp-fg:${bk.fg};--sp-tilt:${bk.tilt};--sp-h:${Math.round(bk.h * 0.84)}px;"
                  >
                    <span class="btb-spine-band"></span>
                    <span class="btb-spine-text">${esc(bk.spineTitle)}</span>
                    <span class="btb-spine-dot">#${idx + 1}</span>
                  </button>
                `
              ).join("")}
              <div class="btb-bookend-art" aria-hidden="true">
                <img src="assets/club/cat.png" alt="" class="px-art" style="height:30px;width:auto;" />
              </div>
            </div>
            <div class="btb-wood-ledge" aria-hidden="true"></div>
          </div>
        </div>

        <!-- 2. REAL TACTILE 2-PAGE OPEN FLIP BOOK (Flip & Read One Spread at a Time!) -->
        <div class="cbs-reading-desk">
          <div class="cbs-physical-book ${flipAnimCls}" style="--book-accent:${activeBook.color};">
            <!--Bookmark Ribbon at Spine Top-->
            <span class="cbs-bookmark-ribbon" style="background:${activeBook.color};" aria-hidden="true"></span>

            <!-- LEFT PAGE: Illustrated Scene Page -->
            <section class="cbs-book-page cbs-page-left" id="cbs-click-prev-zone">
              <header class="cbs-running-head">
                <span class="cbs-genre-pill" style="background:${activeBook.color};color:${activeBook.fg};">${esc(activeBook.tag)}</span>
                <span class="cbs-head-badge">${esc(pn.badge)}</span>
              </header>

              <div class="cbs-illus-canvas" style="background:${pn.bg};">
                <div class="cbs-illus-scene">
                  <img src="${pn.artLeft}" alt="" class="px-art cbs-illus-sprite" />
                  <div class="cbs-illus-sparkle" aria-hidden="true">✦</div>
                  <img src="${pn.artRight}" alt="" class="px-art cbs-illus-sprite" />
                </div>
                <p class="cbs-illus-caption">${esc(pn.caption)}</p>
              </div>

              <footer class="cbs-page-foot">
                <button
                  type="button"
                  class="cbs-turn-btn"
                  id="cbs-prev-page"
                  ${curPage === 0 ? "disabled" : ""}
                >‹ Trang trước</button>
                <span class="cbs-folio-num">Trang ${leftFolio} / ${totalFolios}</span>
              </footer>
            </section>

            <!-- CENTER BOOK SPINE CREASE -->
            <div class="cbs-spine-crease" aria-hidden="true"></div>

            <!-- RIGHT PAGE: Narrative & Dialogue Page + Corner Page Curl -->
            <section class="cbs-book-page cbs-page-right" id="cbs-click-next-zone">
              <header class="cbs-running-head is-right">
                <span class="cbs-running-bookname">${esc(activeBook.fullTitle)}</span>
              </header>

              <div class="cbs-story-prose">
                <div class="cbs-dialogue-card">
                  <span class="cbs-speaker-name">${esc(pn.speaker)}</span>
                  <blockquote class="cbs-quote-line">“${esc(pn.line)}”</blockquote>
                </div>
                <p class="cbs-narrative-p">${esc(pn.storyBody || "")}</p>
              </div>

              <div class="cbs-page-dots" role="tablist" aria-label="Chọn trang sách">
                ${pages
                  .map(
                    (_, i) => `
                      <button
                        type="button"
                        class="cbs-dot-btn ${i === curPage ? "is-current" : ""}"
                        data-goto-page="${i}"
                        aria-label="Trang ${i + 1}"
                      ></button>
                    `
                  )
                  .join("")}
              </div>

              <footer class="cbs-page-foot is-right">
                <span class="cbs-folio-num">Trang ${rightFolio} / ${totalFolios}</span>
                ${
                  curPage < pages.length - 1
                    ? `<button type="button" class="cbs-turn-btn is-primary-turn" id="cbs-next-page">Lật trang tiếp ›</button>`
                    : `<button type="button" class="cbs-turn-btn is-next-book" id="cbs-next-book-btn">Đọc tập #${((activeBookIdx + 1) % CLUB_COMIC_BOOKS.length) + 1} ›</button>`
                }
              </footer>
            </section>
          </div>
        </div>
      </div>
    `;

    document.getElementById("px-ov-bg").onclick = onClose;
    document.getElementById("px-ov-close").onclick = onClose;

    boardOverlay.querySelectorAll("[data-book-id]").forEach((btn) => {
      btn.onclick = () => onSelectBook(btn.dataset.bookId);
    });
    boardOverlay.querySelectorAll("[data-goto-page]").forEach((dot) => {
      dot.onclick = (e) => {
        e.stopPropagation();
        const target = Number(dot.dataset.gotoPage);
        if (target !== curPage) {
          onTurnPage(target, target > curPage ? "next" : "prev");
        }
      };
    });

    const prevBtn = document.getElementById("cbs-prev-page");
    if (prevBtn) {
      prevBtn.onclick = (e) => {
        e.stopPropagation();
        if (curPage > 0) onTurnPage(curPage - 1, "prev");
      };
    }
    const nextBtn = document.getElementById("cbs-next-page");
    if (nextBtn) {
      nextBtn.onclick = (e) => {
        e.stopPropagation();
        if (curPage < pages.length - 1) onTurnPage(curPage + 1, "next");
      };
    }
    const nextBookBtn = document.getElementById("cbs-next-book-btn");
    if (nextBookBtn) {
      nextBookBtn.onclick = (e) => {
        e.stopPropagation();
        onSelectBook(nextBook.id);
      };
    }

    // Clicking the right page body turns forward; clicking the left page body turns back!
    const leftZone = document.getElementById("cbs-click-prev-zone");
    if (leftZone) {
      leftZone.onclick = (e) => {
        if (e.target.closest("button")) return;
        if (curPage > 0) onTurnPage(curPage - 1, "prev");
      };
    }
    const rightZone = document.getElementById("cbs-click-next-zone");
    if (rightZone) {
      rightZone.onclick = (e) => {
        if (e.target.closest("button")) return;
        if (curPage < pages.length - 1) onTurnPage(curPage + 1, "next");
      };
    }
  }

  // ---------- 3. Hand-Painted Botanical Potted Flowers (6 Unique Species!) ----------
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
      { body: "#CDB7D6", shade: "#B59BC0", rim: "#DAC8E2", tag: true },
      { body: "#E2DCD2", shade: "#CBC3B6", rim: "#EDE8DF", round: true },
      { body: "#7D8A8D", shade: "#647174", rim: "#94A1A4" },
      { body: "#8AB6F5", shade: "#6C9CE6", rim: "#A6C8FA", round: true },
      { body: "#FADCE6", shade: "#F2C2D2", rim: "#FDEAF0" },
      { body: "#AE8A97", shade: "#94707D", rim: "#C2A1AD" },
    ][v];

    g.save();
    g.translate(cx, cy);
    g.scale(sc, sc);

    g.fillStyle = "rgba(30, 35, 45, 0.16)";
    g.beginPath();
    g.ellipse(0, 2, 16, 6.5, 0, 0, Math.PI * 2);
    g.fill();

    if (hasCan) {
      g.save();
      g.translate(21, 1);
      g.fillStyle = "rgba(30, 35, 45, 0.14)";
      g.beginPath();
      g.ellipse(0, 2, 8, 3.5, 0, 0, Math.PI * 2);
      g.fill();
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
      g.strokeStyle = "#3B82F6";
      g.lineWidth = 1.8;
      g.beginPath();
      g.arc(-5, -6, 4.2, Math.PI * 0.5, Math.PI * 1.6);
      g.stroke();
      g.fillStyle = "#60A5FA";
      g.strokeStyle = "#1E3A8A";
      g.lineWidth = 1.1;
      g.beginPath();
      g.roundRect(-6, -10, 12, 11, 3);
      g.fill();
      g.stroke();
      g.restore();
    }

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

    g.fillStyle = potStyles.rim;
    g.beginPath();
    g.ellipse(0, -potH, topW + 0.6, 4.4, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = v === 1 || v === 4 || v === 5 ? "#A1622F" : "#C97A2B";
    g.beginPath();
    g.ellipse(0, -potH, topW - 1.8, 3.1, 0, 0, Math.PI * 2);
    g.fill();

    if (potStyles.tag) {
      g.fillStyle = "#FFFFFF";
      g.strokeStyle = "#64748B";
      g.lineWidth = 0.85;
      g.beginPath();
      g.roundRect(-6.5, -11.5, 13, 4.6, 1);
      g.fill();
      g.stroke();
    }

    g.save();
    g.translate(0, -potH);
    g.scale(boost, boost);

    if (v === 0) {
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
        drawLeafOval(g, (st.bx + st.tx) * 0.5 - 2.6, st.ty * 0.48, 3.1, 1.4, -0.45, "#84CC16", null);
        drawLeafOval(g, (st.bx + st.tx) * 0.5 + 2.6, st.ty * 0.58, 3.1, 1.4, 0.45, "#65A30D", null);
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
      const leafAngles = [-2.5, -1.8, -0.5, 0.5, 1.55];
      leafAngles.forEach((ang, li) => {
        const lx = Math.cos(ang) * 7.5;
        const ly = Math.sin(ang) * 3.2 + 1.5;
        drawLeafOval(g, lx, ly, 6.8, 3.6, ang * 0.35, li % 2 === 0 ? "#4D9A2A" : "#65B738", "#A3E635");
      });
      [
        { x: -8 + sway, y: -14 },
        { x: -2.5 + sway * 0.9, y: -22 },
        { x: 4.5 + sway, y: -20 },
        { x: 8.5 + sway * 0.8, y: -13 },
      ].forEach((bl) => {
        g.strokeStyle = "#65A30D";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(bl.x * 0.2, -1);
        g.quadraticCurveTo(bl.x * 0.55, bl.y * 0.5, bl.x, bl.y);
        g.stroke();
        drawFivePetalFlower(g, bl.x, bl.y, 4.4, "#F9A8D4", "#E11D48");
      });
    } else if (v === 3) {
      [
        [-4, 0, -7 + sway, -24],
        [0, 0, 0 + sway * 0.9, -29],
        [5, 0, 8 + sway * 0.8, -22],
      ].forEach(([sx0, sy0, sx1, sy1]) => {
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
      [
        [-6, -2, -8 + sway, -23],
        [-2, -2, -2 + sway, -26],
        [2.5, -2, 3.5 + sway, -25],
        [6.5, -2, 9 + sway, -21],
      ].forEach(([x0, y0, x1, y1]) => {
        g.strokeStyle = "#4D7C0F";
        g.lineWidth = 1.45;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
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
      [-8, -3, 3, 8, 0].forEach((lx, idx) => {
        drawLeafOval(g, lx, -3 - (idx % 2) * 3, 5.2, 4.2, lx * 0.05, idx % 2 === 0 ? "#166534" : "#3F6212", "#86EFAC");
      });
    } else {
      [
        { bx: -6, x: -9 + sway, y: -15 },
        { bx: -3, x: -5 + sway, y: -23 },
        { bx: 0, x: -1 + sway, y: -29 },
        { bx: 2, x: 4.5 + sway, y: -23 },
        { bx: 5.5, x: 9.5 + sway, y: -17 },
      ].forEach((b) => {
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

  // ---------- 3B. Sculpted Atmospheric Sky Clouds (White, Blue, Storm Dark, Night) ----------
  function drawSculptedSkyCloud(g, cx, cy, scale, tone, tick) {
    const sc = scale || 1;
    const bob = Math.sin((tick || 0) * 0.025 + cx * 0.02) * 1.4;
    g.save();
    g.translate(cx, cy + bob);
    g.scale(sc, sc);

    let mainCol = "#FFFFFF";
    let baseShade = "#E2E8F0";
    let strokeCol = "rgba(38, 41, 48, 0.22)";
    if (tone === "blue") {
      mainCol = "#DBEAFE";
      baseShade = "#93C5FD";
      strokeCol = "rgba(37, 99, 235, 0.25)";
    } else if (tone === "storm") {
      mainCol = "#475569";
      baseShade = "#1E293B";
      strokeCol = "rgba(15, 23, 42, 0.55)";
    } else if (tone === "night") {
      mainCol = "rgba(51, 65, 85, 0.72)";
      baseShade = "rgba(15, 23, 42, 0.78)";
      strokeCol = "rgba(148, 163, 184, 0.24)";
    } else if (tone === "warm") {
      mainCol = "#FFFDF9";
      baseShade = "#FDE68A";
      strokeCol = "rgba(180, 83, 9, 0.2)";
    }

    // Soft flat belly shadow
    g.fillStyle = baseShade;
    g.beginPath();
    g.roundRect(-34, -2, 68, 14, 7);
    g.fill();

    // Puffy cumulus domes
    g.fillStyle = mainCol;
    g.strokeStyle = strokeCol;
    g.lineWidth = 1.1;
    g.beginPath();
    g.arc(-18, -3, 13, Math.PI * 0.85, Math.PI * 2.05);
    g.arc(-2, -11, 17, Math.PI * 1.0, Math.PI * 2.02);
    g.arc(17, -4, 13.5, Math.PI * 1.15, Math.PI * 0.18);
    g.lineTo(26, 9);
    g.lineTo(-26, 9);
    g.closePath();
    g.fill();
    g.stroke();

    // Rain streaks tucked directly beneath dark storm clouds
    if (tone === "storm") {
      g.strokeStyle = "rgba(147, 197, 253, 0.72)";
      g.lineWidth = 1.3;
      for (let r = -22; r <= 22; r += 9) {
        const dropOff = ((tick || 0) * 1.8 + Math.abs(r) * 3) % 18;
        g.beginPath();
        g.moveTo(r, 11 + dropOff);
        g.lineTo(r - 4, 21 + dropOff);
        g.stroke();
      }
    }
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
        const driftM = ((tick * 0.18) % 116) - 58;
        drawSculptedSkyCloud(g, driftM + 12, -22, 0.45, "warm", tick);
      } else if (skyPhase === "noon") {
        const drift = ((tick * 0.22) % 130) - 65;
        drawSculptedSkyCloud(g, drift, -24, 0.48, "white", tick);
        drawSculptedSkyCloud(g, drift - 54, -15, 0.42, "blue", tick);
      } else if (skyPhase === "afternoon") {
        const driftR = ((tick * 0.16) % 120) - 60;
        drawSculptedSkyCloud(g, -22 + driftR * 0.3, -24, 0.56, "storm", tick);
        drawSculptedSkyCloud(g, 20 + driftR * 0.3, -21, 0.50, "storm", tick);
        g.strokeStyle = "rgba(186, 230, 253, 0.82)";
        g.lineWidth = 1.25;
        for (let r = 0; r < 16; r++) {
          const rx = -50 + (((r * 11 - tick * 0.9) % 104 + 104) % 104);
          const ry = -18 + ((r * 17 + tick * 2.6) % 52);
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
        drawSculptedSkyCloud(g, -18, -22, 0.42, "night", tick);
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

  // ---------- 6. Four Individual Outdoor Café Chairs (Strict 1-Person-Per-Chair!) ----------
  const EXT_CAFE_CHAIRS = [
    { id: "cafe_0", tableIdx: 0, gx: 14.66, gy: 6.75, side: "left" },
    { id: "cafe_1", tableIdx: 0, gx: 16.04, gy: 6.75, side: "right" },
    { id: "cafe_2", tableIdx: 1, gx: 14.51, gy: 9.35, side: "left" },
    { id: "cafe_3", tableIdx: 1, gx: 15.89, gy: 9.35, side: "right" },
  ];

  function getOccupiedCafeChairIds(courtyardActors, excludePersonId) {
    const occupied = new Set();
    (courtyardActors || []).forEach((act) => {
      if (!act || (excludePersonId && act.personId === excludePersonId)) return;
      if (act.pose !== "sit_cafe" && act.pose !== "sit") return;
      EXT_CAFE_CHAIRS.forEach((ch) => {
        if (Math.hypot(act.gx - ch.gx, act.gy - ch.gy) <= 0.38) {
          occupied.add(ch.id);
        }
      });
    });
    return occupied;
  }

  // ---------- 7. Organic Trees, Tall Coconut Palms & Animated Club Puppy ----------
  function drawOrganicCanopyTree(g, isoProject, tgx, tgy, scale, paletteType, tick, bounceBoost) {
    const base = isoProject(tgx, tgy, 0);
    const sway = Math.sin(tick * 0.04 + tgx * 1.3 + (bounceBoost ? tick * 0.3 : 0)) * 2.2;
    const sc = scale || 1;

    g.save();
    g.translate(base.x, base.y);
    g.scale(sc, sc);

    g.fillStyle = "rgba(25, 35, 22, 0.20)";
    g.beginPath();
    g.ellipse(4, 3, 28, 12, 0, 0, Math.PI * 2);
    g.fill();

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

    const cols =
      paletteType === "golden"
        ? { dark: "#4D7C0F", mid: "#65A30D", light: "#A3E635", bloom: "#FACC15", bloomHi: "#FEF08A" }
        : paletteType === "white_bloom"
        ? { dark: "#2F6F3E", mid: "#479958", light: "#74C686", bloom: "#F8FAFC", bloomHi: "#E2E8F0" }
        : { dark: "#1E6B34", mid: "#2F944A", light: "#5EC274", bloom: "#FB7185", bloomHi: "#FDE047" };

    [
      { x: -18 + sway * 0.7, y: -38, rx: 16, ry: 12, c: cols.dark },
      { x: 18 + sway * 0.7, y: -39, rx: 16, ry: 12, c: cols.dark },
      { x: 0 + sway * 0.8, y: -35, rx: 20, ry: 14, c: cols.dark },
      { x: -13 + sway * 0.9, y: -46, rx: 16, ry: 12.5, c: cols.mid },
      { x: 13 + sway * 0.9, y: -47, rx: 16, ry: 12.5, c: cols.mid },
      { x: 0 + sway, y: -53, rx: 18, ry: 13.5, c: cols.mid },
      { x: -6 + sway, y: -57, rx: 12, ry: 9, c: cols.light },
      { x: 8 + sway, y: -54, rx: 11, ry: 8.5, c: cols.light },
    ].forEach((pf) => {
      g.fillStyle = pf.c;
      g.beginPath();
      g.ellipse(pf.x, pf.y, pf.rx, pf.ry, 0, 0, Math.PI * 2);
      g.fill();
    });

    [
      [-16, -44],
      [-7, -56],
      [4, -59],
      [15, -48],
      [-2, -45],
      [10, -40],
    ].forEach(([bx, by], bi) => {
      g.fillStyle = bi % 2 === 0 ? cols.bloom : cols.bloomHi;
      g.beginPath();
      g.arc(bx + sway, by, 2.7, 0, Math.PI * 2);
      g.arc(bx + 3 + sway, by + 1.5, 2.1, 0, Math.PI * 2);
      g.fill();
    });

    g.restore();
  }

  function drawTallCoconutPalm(g, isoProject, tgx, tgy, scale, leanDir, tick, bounceBoost) {
    const base = isoProject(tgx, tgy, 0);
    const sc = scale || 1;
    const lean = leanDir || 1;
    const breeze = Math.sin(tick * 0.042 + tgx + (bounceBoost ? tick * 0.28 : 0)) * 3.2;

    g.save();
    g.translate(base.x, base.y);
    g.scale(sc, sc);

    g.fillStyle = "rgba(25, 35, 22, 0.18)";
    g.beginPath();
    g.ellipse(lean * 12, 3, 26, 10, 0, 0, Math.PI * 2);
    g.fill();

    const topX = lean * 18 + breeze * 0.65;
    const topY = -88;
    const ctrlX = lean * 24 + breeze * 0.3;
    const ctrlY = -44;

    const segs = 15;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const x0 = (1 - t0) * (1 - t0) * 0 + 2 * (1 - t0) * t0 * ctrlX + t0 * t0 * topX;
      const y0 = (1 - t0) * (1 - t0) * 0 + 2 * (1 - t0) * t0 * ctrlY + t0 * t0 * topY;
      const x1 = (1 - t1) * (1 - t1) * 0 + 2 * (1 - t1) * t1 * ctrlX + t1 * t1 * topX;
      const y1 = (1 - t1) * (1 - t1) * 0 + 2 * (1 - t1) * t1 * ctrlY + t1 * t1 * topY;
      g.strokeStyle = i % 2 === 0 ? "#8B5E3C" : "#A47551";
      g.lineWidth = 9.2 - t0 * 4.4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }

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

    [
      { dx: -44, dy: 8, cy: -22, col: "#15803D" },
      { dx: 44, dy: 10, cy: -20, col: "#15803D" },
      { dx: -36, dy: -16, cy: -30, col: "#16A34A" },
      { dx: 38, dy: -15, cy: -28, col: "#16A34A" },
      { dx: -24, dy: 24, cy: -8, col: "#22C55E" },
      { dx: 26, dy: 23, cy: -8, col: "#22C55E" },
      { dx: lean * 8, dy: -26, cy: -34, col: "#4ADE80" },
    ].forEach((fr, fi) => {
      const swayTip = Math.sin(tick * 0.055 + fi * 1.1) * 2.5;
      const ex = topX + fr.dx + swayTip;
      const ey = topY + fr.dy + Math.abs(swayTip) * 0.4;
      const mx = topX + fr.dx * 0.52;
      const my = topY + fr.cy;

      g.strokeStyle = "#166534";
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(topX, topY);
      g.quadraticCurveTo(mx, my, ex, ey);
      g.stroke();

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

  function drawHydrangeaCluster(g, isoProject, gx, gy, bloomHexA, bloomHexB, tick) {
    const pt = isoProject(gx, gy, 0);
    const sway = Math.sin(tick * 0.04 + gx) * 0.8;
    g.save();
    g.translate(pt.x, pt.y);

    g.fillStyle = "rgba(25, 35, 22, 0.16)";
    g.beginPath();
    g.ellipse(0, 2, 18, 8, 0, 0, Math.PI * 2);
    g.fill();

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

  function drawClubPuppy(g, dogScreenPt, leashStartPt, tick, isMoving, isEating, facingRight) {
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

    g.save();
    g.translate(dogScreenPt.x, dogScreenPt.y);
    if (!facingRight) g.scale(-1, 1);

    const trot = isMoving ? Math.sin(tick * 0.35) * 2.6 : 0;
    const bounce = isMoving ? Math.abs(Math.sin(tick * 0.35)) * -2.2 : isEating ? Math.sin(tick * 0.25) * 1.2 : 0;
    const wag = Math.sin(tick * (isEating || isMoving ? 0.42 : 0.22)) * 4;

    g.fillStyle = "rgba(30, 35, 45, 0.2)";
    g.beginPath();
    g.ellipse(0, 1.5, 11, 4.5, 0, 0, Math.PI * 2);
    g.fill();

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

    g.strokeStyle = "#D97706";
    g.lineWidth = 3.8;
    g.beginPath();
    g.moveTo(-8, -10 + bounce);
    g.quadraticCurveTo(-14, -17 + bounce + wag * 0.5, -10 + wag * 0.4, -19 + bounce);
    g.stroke();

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

    const headY = (isEating ? -10.5 : -14.5) + bounce;
    const headX = isEating ? 9.5 : 7.5;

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

  // ---------- 8. Complete 360° 3D Exterior Clubhouse, Pergola Café & Garden ----------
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
      cameraDepth,
      camZoom,
      drawIsoBox,
      drawIsoTilePoly,
      drawSpriteCrisp,
      drawOnlineHeadNameTag,
      LOGICAL_W,
      LOGICAL_H,
      DARK_EDGE,
    } = api;

    const getDepth = typeof cameraDepth === "function" ? cameraDepth : (gx, gy) => gx + gy;
    const zm = camZoom || 1;

    // 1. Rich Atmospheric Sky + Weather-Specific Drifting Clouds
    g.save();
    if (skyPhase === "night") {
      const nightGrad = g.createLinearGradient(0, 0, 0, LOGICAL_H);
      nightGrad.addColorStop(0, "rgba(15, 23, 42, 0.26)");
      nightGrad.addColorStop(0.55, "rgba(30, 41, 59, 0.09)");
      nightGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
      g.fillStyle = nightGrad;
      g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      for (let s = 0; s < 28; s++) {
        const sx = 90 + ((s * 83 + 29) % (LOGICAL_W - 180));
        const sy = 16 + ((s * 37 + 11) % 148);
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

      drawSculptedSkyCloud(g, 195 + Math.sin(tick * 0.008) * 28, 72, 1.0, "night", tick);
      drawSculptedSkyCloud(g, LOGICAL_W - 260 + Math.cos(tick * 0.007) * 24, 96, 0.88, "night", tick);
    } else if (skyPhase === "afternoon") {
      // Rainy day: cool overcast slate gradient + dark storm clouds (`mây đen`)!
      const stormGrad = g.createLinearGradient(0, 0, 0, LOGICAL_H * 0.65);
      stormGrad.addColorStop(0, "rgba(71, 85, 105, 0.24)");
      stormGrad.addColorStop(0.55, "rgba(100, 116, 139, 0.10)");
      stormGrad.addColorStop(1, "rgba(148, 163, 184, 0)");
      g.fillStyle = stormGrad;
      g.fillRect(0, 0, LOGICAL_W, LOGICAL_H * 0.7);

      const driftA = ((tick * 0.28) % (LOGICAL_W + 240)) - 120;
      const driftB = ((tick * 0.21 + 480) % (LOGICAL_W + 240)) - 120;
      drawSculptedSkyCloud(g, driftA, 62, 1.28, "storm", tick);
      drawSculptedSkyCloud(g, driftA + 74, 74, 0.96, "storm", tick);
      drawSculptedSkyCloud(g, driftB, 52, 1.18, "storm", tick);
      drawSculptedSkyCloud(g, 175 + Math.sin(tick * 0.01) * 18, 86, 1.05, "storm", tick);
      drawSculptedSkyCloud(g, LOGICAL_W - 210 + Math.cos(tick * 0.01) * 16, 78, 1.10, "storm", tick);
    } else if (skyPhase === "morning") {
      const sunGrad = g.createRadialGradient(205, 68, 8, 205, 68, 230);
      sunGrad.addColorStop(0, "rgba(253, 224, 71, 0.44)");
      sunGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.14)");
      sunGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      g.fillStyle = sunGrad;
      g.fillRect(0, 0, LOGICAL_W, 320);
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(205, 68, 16, 0, Math.PI * 2);
      g.fill();

      drawSculptedSkyCloud(g, 330 + Math.sin(tick * 0.012) * 26, 62, 0.96, "warm", tick);
      drawSculptedSkyCloud(g, LOGICAL_W - 245 + Math.cos(tick * 0.01) * 24, 84, 1.05, "white", tick);
    } else {
      // Pleasant cool noon day: soft cerulean sky glow + fluffy WHITE and BLUE clouds (`mây trắng mây xanh`)!
      const coolGrad = g.createLinearGradient(0, 0, 0, 260);
      coolGrad.addColorStop(0, "rgba(186, 230, 253, 0.34)");
      coolGrad.addColorStop(1, "rgba(224, 242, 254, 0)");
      g.fillStyle = coolGrad;
      g.fillRect(0, 0, LOGICAL_W, 260);

      const d1 = ((tick * 0.22) % (LOGICAL_W + 220)) - 110;
      const d2 = ((tick * 0.17 + 390) % (LOGICAL_W + 220)) - 110;
      const d3 = ((tick * 0.26 + 760) % (LOGICAL_W + 220)) - 110;
      drawSculptedSkyCloud(g, d1, 56, 1.08, "white", tick);
      drawSculptedSkyCloud(g, d1 + 64, 72, 0.86, "blue", tick);
      drawSculptedSkyCloud(g, d2, 80, 1.02, "blue", tick);
      drawSculptedSkyCloud(g, d3, 52, 1.12, "white", tick);
    }
    g.restore();

    // 2. LUXURY RESORT ESTATE DIORAMA PLINTH, PERIMETER STONE WALL, CAFÉ DECK
    const shPts = [
      isoProject(0.5, 0.6, -16),
      isoProject(17.9, 0.6, -16),
      isoProject(17.9, 14.1, -16),
      isoProject(0.5, 14.1, -16),
    ];
    g.fillStyle = "rgba(30, 35, 45, 0.14)";
    g.beginPath();
    shPts.forEach((p, idx) => (idx === 0 ? g.moveTo(p.x, p.y + 12) : g.lineTo(p.x, p.y + 12)));
    g.closePath();
    g.fill();

    drawIsoBox(0.5, 0.6, 17.2, 13.3, -14, 14, "#F2EEE5", "#DFD8C8", "#C8BFA9", DARK_EDGE);

    drawIsoTilePoly(0.92, 0.95, 16.36, 12.55, "#59A83B", "#397223", 0.2, 1.1);
    for (let gx = 1; gx < 17; gx++) {
      for (let gy = 1; gy < 13; gy++) {
        if ((gx + gy) % 2 === 0) {
          drawIsoTilePoly(gx, gy, 1, 1, "rgba(187, 247, 130, 0.12)", null, 0.22);
        }
      }
    }

    // 3A. River-Pebble Courtyard & Organic White Stepping Stones
    drawIsoTilePoly(7.05, 10.15, 2.55, 3.35, "#6E7885", "rgba(51,65,85,0.45)", 0.3, 0.9);
    g.fillStyle = "rgba(226, 232, 240, 0.28)";
    for (let p = 0; p < 28; p++) {
      const pgx = 7.2 + ((p * 0.43) % 2.2);
      const pgy = 10.4 + ((p * 0.37) % 2.9);
      const ppt = isoProject(pgx, pgy, 0.35);
      g.beginPath();
      g.arc(ppt.x, ppt.y, 1.5 * zm, 0, Math.PI * 2);
      g.fill();
    }

    [
      { gx: 7.78, gy: 12.95, rx: 19, ry: 9, rot: -0.08 },
      { gx: 8.88, gy: 12.52, rx: 18, ry: 8.5, rot: 0.12 },
      { gx: 7.82, gy: 12.02, rx: 20, ry: 9.2, rot: 0.05 },
      { gx: 8.85, gy: 11.55, rx: 19, ry: 8.8, rot: -0.1 },
      { gx: 8.35, gy: 11.05, rx: 24, ry: 9.5, rot: 0 },
    ].forEach((st) => {
      const sp = isoProject(st.gx, st.gy, 0.7);
      g.save();
      g.translate(sp.x, sp.y);
      g.scale(zm, zm);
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

    // 3B. Raised Warm Teak-Wood Outdoor Café Deck (`13.28..16.94, 4.82..11.07`)
    drawIsoTilePoly(13.20, 4.75, 3.82, 6.42, "rgba(253, 224, 71, 0.34)", null, 0.3);
    drawIsoBox(13.28, 4.82, 3.66, 6.25, 0, 4.5, "#C88E55", "#A9713B", "#8F5D2D", DARK_EDGE);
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

    // 2 Wide Travertine Entrance Steps
    drawIsoBox(7.15, 10.15, 2.50, 0.82, 0, 3.5, "#F5F2EA", "#DFD9CC", "#CBC3B3", DARK_EDGE);
    drawIsoBox(7.25, 10.15, 2.30, 0.46, 3.5, 3.5, "#FAF8F3", "#E5DFD2", "#D2CBB9", DARK_EDGE);

    if (clickRipple && Date.now() < clickRipple.expiresAt) {
      const rp = isoProject(clickRipple.gx, clickRipple.gy, 1);
      g.strokeStyle = "#FACC15";
      g.lineWidth = 2.2;
      g.beginPath();
      g.ellipse(rp.x, rp.y, 14 * zm, 7 * zm, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // ========================================================================
    // 4. LUXURY 2-STORY TROPICAL RESORT VILLA (`gx: 3.6..13.2, gy: 2.2..10.2`)
    //    - Ashlar Stone Pier + Floor-to-Ceiling Panoramic Glass
    //    - Single roof deck with the sculptural `< >` GDG emblem
    // ========================================================================
    const renderCompleteHouseAndRoof = () => {
      // Ground Pavilion Body (`z = 4..88`) + Plinth
      drawIsoBox(3.52, 2.12, 9.76, 8.16, 0, 6.5, "#E2DDD2", "#D5CEC0", "#C2B9A8", DARK_EDGE);
      drawIsoBox(3.60, 2.20, 9.60, 8.00, 4, 84, "#F6F3EC", "#FAF8F3", "#EAE4D7", DARK_EDGE);

      // Hand-chiseled Ashlar Travertine Stone Feature Pier on Front-Left Corner (`3.56..5.02, 8.55..10.24`)
      drawIsoBox(3.56, 8.55, 1.48, 1.69, 4, 86, "#D6D1C6", "#C2BCB0", "#AEA79B", DARK_EDGE);
      for (let sz = 16; sz <= 76; sz += 15) {
        const sA = isoProject(3.55, 10.25, sz);
        const sB = isoProject(5.05, 10.25, sz);
        g.strokeStyle = "rgba(68, 64, 60, 0.25)";
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(sA.x, sA.y);
        g.lineTo(sB.x, sB.y);
        g.stroke();
      }

      const drawWallQuad = (pts3d, fillCol, strokeCol, lw) => {
        const p = pts3d.map(([x, y, z]) => isoProject(x, y, z));
        g.beginPath();
        p.forEach((pt, idx) => (idx === 0 ? g.moveTo(pt.x, pt.y) : g.lineTo(pt.x, pt.y)));
        g.closePath();
        g.fillStyle = fillCol;
        g.fill();
        if (strokeCol) {
          g.strokeStyle = strokeCol;
          g.lineWidth = lw || 1.2;
          g.stroke();
        }
      };

      const winUpperGlow = allInteriorOff ? "#1E293B" : "#FEF3C7";
      const winLowerGlow = allInteriorOff ? "#0F172A" : "#FDE68A";

      // Check which of the 4 exterior walls face the current 3D camera
      const showFrontY = getDepth(8.4, 11.2) > getDepth(8.4, 10.2);
      const showRightX = getDepth(14.2, 6.2) > getDepth(13.2, 6.2);
      const showLeftX = getDepth(2.6, 6.2) > getDepth(3.6, 6.2);
      const showBackY = getDepth(8.4, 1.2) > getDepth(8.4, 2.2);

      // 4A. GROUND-FLOOR FRONT RESORT FACADE (`gy = 10.21`)
      if (showFrontY) {
        const drawFL = (gx1, gx2, z1, z2, fc, sc, lw) =>
          drawWallQuad(
            [
              [gx1, 10.21, z2],
              [gx2, 10.21, z2],
              [gx2, 10.21, z1],
              [gx1, 10.21, z1],
            ],
            fc,
            sc,
            lw
          );

        // Sleek Floor-to-Ceiling Panoramic Living Glass (Left of Atrium & Right Conservatory Wing!)
        drawFL(5.12, 7.05, 9, 73, winUpperGlow, "#1E293B", 1.7);
        drawFL(5.18, 6.98, 10, 36, winLowerGlow, null);
        drawFL(5.40, 6.50, 10, 26, allInteriorOff ? "#334155" : "#E5B976", null);
        drawFL(6.05, 6.12, 9, 73, "#1E293B", null);
        drawFL(5.12, 7.05, 50, 53, "#1E293B", null);

        drawFL(9.75, 12.85, 9, 73, winUpperGlow, "#1E293B", 1.7);
        drawFL(9.82, 12.78, 10, 36, winLowerGlow, null);
        drawFL(10.20, 11.20, 10, 25, allInteriorOff ? "#334155" : "#93C5FD", null);
        drawFL(11.55, 12.35, 10, 25, allInteriorOff ? "#334155" : "#FDBA74", null);
        [10.75, 11.78].forEach((mx) => drawFL(mx, mx + 0.07, 9, 73, "#1E293B", null));
        drawFL(9.75, 12.85, 50, 53, "#1E293B", null);

        // Warm Resort Stone Pillar Wall Sconces
        [4.30, 7.18, 9.60].forEach((sx) => {
          const zS = sx < 5 ? 46 : 56;
          const sPt = isoProject(sx, 10.24, zS);
          const sGlow = g.createRadialGradient(sPt.x, sPt.y, 1, sPt.x, sPt.y, 20 * zm);
          sGlow.addColorStop(0, "rgba(253, 224, 71, 0.58)");
          sGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
          g.fillStyle = sGlow;
          g.beginPath();
          g.arc(sPt.x, sPt.y, 20 * zm, 0, Math.PI * 2);
          g.fill();
          drawFL(sx - 0.08, sx + 0.08, zS - 5, zS + 5, "#FEF3C7", DARK_EDGE, 1.0);
        });

        // Grand Bronze & Glass Entrance Double Door + Gleaming Golden Door Handles
        drawFL(7.38, 9.42, 7, 79, "#1E293B", DARK_EDGE, 1.5);
        drawFL(7.52, 9.28, 7, 75, "#FFFBEB", DARK_EDGE, 1.2);

        const isOpening = extState.doorOpeningUntil > Date.now();
        const swingFrac = isOpening ? Math.min(1, 1 - (extState.doorOpeningUntil - Date.now()) / 420) : 0;
        const leafSpan = 0.86 * (1 - swingFrac * 0.65);

        drawFL(7.54, 7.54 + leafSpan, 8, 74, "#1E40AF", DARK_EDGE, 1.2);
        drawFL(7.64, 7.54 + Math.max(0.18, leafSpan - 0.10), 14, 68, "#DBEAFE", DARK_EDGE, 0.9);
        drawFL(9.26 - leafSpan, 9.26, 8, 74, "#1E40AF", DARK_EDGE, 1.2);
        drawFL(9.26 - Math.max(0.18, leafSpan - 0.10), 9.16, 14, 68, "#DBEAFE", DARK_EDGE, 0.9);
        if (!isOpening) drawFL(8.38, 8.42, 8, 74, "#0F172A", null);

        const knobPt = isoProject(8.40, 10.26, 39);
        const pulseR = (9.5 + Math.sin(tick * 0.1) * 2.2) * zm;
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
        g.roundRect(knobPt.x - 7 * zm, knobPt.y - 6 * zm, 14 * zm, 12 * zm, 3);
        g.fill();
        g.stroke();
        [-3.2, 3.2].forEach((dx) => {
          g.fillStyle = "#FACC15";
          g.beginPath();
          g.arc(knobPt.x + dx * zm, knobPt.y, 3.3 * zm, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        });
        g.restore();

        // Sleek Cantilevered Teak-Wood & Brushed-Bronze Entrance Canopy (NO striped grocery awnings!)
        drawIsoBox(7.05, 10.18, 2.70, 0.85, 76, 4.2, "#EBC992", "#C88E55", "#A9713B", DARK_EDGE);
        drawIsoBox(5.05, 10.18, 2.00, 0.42, 74, 3.2, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
        drawIsoBox(9.75, 10.18, 3.25, 0.42, 74, 3.2, "#334155", "#1E293B", "#0F172A", DARK_EDGE);

        const sL = isoProject(7.40, 10.50, 82);
        const sR = isoProject(9.40, 10.50, 82);
        const sMid = isoProject(8.40, 10.50, 82);
        const ang = Math.atan2(sR.y - sL.y, sR.x - sL.x);
        g.save();
        g.translate(sMid.x, sMid.y);
        g.rotate(ang);
        g.font = `900 ${(10.5 * zm).toFixed(1)}px 'Google Sans', sans-serif`;
        g.textAlign = "center";
        g.fillStyle = "#FEF08A";
        g.strokeStyle = "#1E293B";
        g.lineWidth = 2.0;
        g.strokeText("GDG · HUST VILLA", 0, 0);
        g.fillText("GDG · HUST VILLA", 0, 0);
        g.restore();
      }

      // 4B. RIGHT CONSERVATORY PATIO FACADE (`gx = 13.21`)
      if (showRightX) {
        const drawFR = (gy1, gy2, z1, z2, fc, sc, lw) =>
          drawWallQuad(
            [
              [13.21, gy1, z2],
              [13.21, gy2, z2],
              [13.21, gy2, z1],
              [13.21, gy1, z1],
            ],
            fc,
            sc,
            lw
          );
        drawFR(2.85, 9.55, 9, 73, winUpperGlow, "#1E293B", 1.7);
        drawFR(2.93, 9.47, 10, 36, winLowerGlow, null);
        drawFR(3.55, 5.15, 10, 26, allInteriorOff ? "#334155" : "#86EFAC", null);
        drawFR(6.35, 8.25, 10, 26, allInteriorOff ? "#334155" : "#FDBA74", null);
        [4.50, 6.15, 7.80].forEach((mGy) => drawFR(mGy, mGy + 0.08, 9, 73, "#1E293B", null));
        drawFR(2.85, 9.55, 50, 53, "#1E293B", null);
      }

      // 4C. WEST GARDEN FACADE (`gx = 3.59`)
      if (showLeftX) {
        const drawBL = (gy1, gy2, z1, z2, fc, sc, lw) =>
          drawWallQuad(
            [
              [3.59, gy1, z2],
              [3.59, gy2, z2],
              [3.59, gy2, z1],
              [3.59, gy1, z1],
            ],
            fc,
            sc,
            lw
          );
        drawBL(3.20, 8.15, 12, 74, winUpperGlow, "#1E293B", 1.6);
        drawBL(3.28, 8.07, 13, 38, winLowerGlow, null);
        drawBL(4.85, 4.93, 12, 74, "#1E293B", null);
        drawBL(6.55, 6.63, 12, 74, "#1E293B", null);
        drawBL(3.20, 8.15, 52, 55, "#1E293B", null);
        drawIsoBox(3.12, 2.45, 0.46, 0.72, 46, 15, "#F8FAFC", "#E2E8F0", "#CBD5E1", DARK_EDGE);
      }

      // 4D. NORTH REAR GARDEN FACADE (`gy = 2.19`)
      if (showBackY) {
        const drawBR = (gx1, gx2, z1, z2, fc, sc, lw) =>
          drawWallQuad(
            [
              [gx1, 2.19, z2],
              [gx2, 2.19, z2],
              [gx2, 2.19, z1],
              [gx1, 2.19, z1],
            ],
            fc,
            sc,
            lw
          );
        drawBR(4.45, 7.65, 12, 74, winUpperGlow, "#1E293B", 1.6);
        drawBR(4.53, 7.57, 13, 38, winLowerGlow, null);
        drawBR(6.02, 6.10, 12, 74, "#1E293B", null);
        drawBR(9.20, 12.20, 12, 74, winUpperGlow, "#1E293B", 1.6);
        drawBR(9.28, 12.12, 13, 38, winLowerGlow, null);
        drawBR(10.68, 10.76, 12, 74, "#1E293B", null);
        drawBR(8.05, 8.88, 7, 68, "#475569", DARK_EDGE, 1.3);
        drawBR(8.18, 8.75, 38, 60, "#DBEAFE", DARK_EDGE, 0.9);
      }

      // 5. LOWER CONSERVATORY ROOF DECK (z = 88..95) + CLEAN 4-COLOR GOOGLE ARCHITECTURAL ACCENT TRIM
      drawIsoBox(3.48, 2.08, 9.84, 8.24, 86, 6.5, "#F6F2E8", "#E6DFD0", "#D5CCBA", DARK_EDGE);
      drawIsoTilePoly(3.75, 2.35, 9.30, 7.70, "#EAE3D4", "#BDB39E", 92.6, 1.1);

      // Subtle sleek Google 4-color architectural ribbon along ground fascia
      drawIsoBox(3.48, 10.22, 2.46, 0.14, 84, 3.2, "#60A5FA", "#4285F4", "#2563EB", DARK_EDGE);
      drawIsoBox(5.94, 10.22, 2.46, 0.14, 84, 3.2, "#F87171", "#EA4335", "#DC2626", DARK_EDGE);
      drawIsoBox(8.40, 10.22, 2.46, 0.14, 84, 3.2, "#FACC15", "#FBBC04", "#D97706", DARK_EDGE);
      drawIsoBox(10.86, 10.22, 2.46, 0.14, 84, 3.2, "#4ADE80", "#34A853", "#16A34A", DARK_EDGE);

      // Sculptural `< >` GDG emblem on the single roof deck.
      const logoHop = extState.logoGlowUntil > Date.now() ? Math.abs(Math.sin(tick * 0.28)) * 6 : 0;
      const roofLocalTo3D = (ux, uy, zVal) => {
        const gx = 8.4 + ux / 88 + uy / 42;
        const gy = 6.2 - ux / 88 + uy / 42;
        return isoProject(gx, gy, zVal);
      };

      const draw3DRoofCapsule = (u1, v1, u2, v2, topHex, sideHex, highlightHex) => {
        const thick = 18 * zm;
        const zBaseLogo = 93.05 + logoHop;
        const extrudeSteps = 8;
        g.save();
        g.lineCap = "round";

        const shA = roofLocalTo3D(u1 + 3, v1 + 5, 92.9);
        const shB = roofLocalTo3D(u2 + 3, v2 + 5, 92.9);
        g.strokeStyle = "rgba(78, 66, 48, 0.28)";
        g.lineWidth = thick + 3 * zm;
        g.beginPath();
        g.moveTo(shA.x, shA.y);
        g.lineTo(shB.x, shB.y);
        g.stroke();

        for (let dz = 0; dz <= extrudeSteps; dz++) {
          const pA = roofLocalTo3D(u1, v1, zBaseLogo + dz * 1.1);
          const pB = roofLocalTo3D(u2, v2, zBaseLogo + dz * 1.1);
          g.strokeStyle = DARK_EDGE;
          g.lineWidth = thick + 2.6 * zm;
          g.beginPath();
          g.moveTo(pA.x, pA.y);
          g.lineTo(pB.x, pB.y);
          g.stroke();

          g.strokeStyle = dz === extrudeSteps ? topHex : sideHex;
          g.lineWidth = thick;
          g.beginPath();
          g.moveTo(pA.x, pA.y);
          g.lineTo(pB.x, pB.y);
          g.stroke();

          if (dz === extrudeSteps) {
            g.strokeStyle = highlightHex;
            g.lineWidth = 3.8 * zm;
            g.beginPath();
            g.moveTo(pA.x, pA.y - 1.5 * zm);
            g.lineTo(pB.x, pB.y - 1.5 * zm);
            g.stroke();
          }
        }
        g.restore();
      };

      draw3DRoofCapsule(-24, -30, -88, 0, "#EA4335", "#B91C1C", "rgba(255,255,255,0.28)");
      draw3DRoofCapsule(-88, 0, -24, 30, "#4285F4", "#1D4ED8", "rgba(255,255,255,0.28)");
      draw3DRoofCapsule(24, -30, 88, 0, "#34A853", "#15803D", "rgba(255,255,255,0.28)");
      draw3DRoofCapsule(88, 0, 24, 30, "#FBBC04", "#B45309", "rgba(255,255,255,0.42)");
    };

    // ========================================================================
    // 6. COLLECT ALL COURTYARD PROPS, TREES, CAFÉ CHAIRS, PUPPY & CHARACTERS
    //    AND PARTITION CLEANLY BEHIND vs IN FRONT OF HOUSE AT ANY 360° ANGLE!
    // ========================================================================
    const allWorldItems = [];
    const treeBounce = extState.treeBounceUntil > Date.now();

    // Helper: add an exterior renderable at `(gx, gy)` with optional tie-breaker bias `bias`
    const pushWorldItem = (gx, gy, bias, drawFn) => {
      const clampedHx = Math.max(3.6, Math.min(13.2, gx));
      const clampedHy = Math.max(2.2, Math.min(10.2, gy));
      const dObj = getDepth(gx, gy);
      const dHouseRef = getDepth(clampedHx, clampedHy);
      allWorldItems.push({
        behindHouse: dObj < dHouseRef - 0.02,
        depth: dObj + (bias || 0),
        draw: drawFn,
      });
    };

    // 6A. Garden Trees & Tall Coconut Palms (Placed in wide lawn corners — ZERO roof overlap!)
    pushWorldItem(1.55, 11.45, 0, () =>
      drawTallCoconutPalm(g, isoProject, 1.55, 11.45, 1.10 * zm, -1, tick, treeBounce)
    );
    pushWorldItem(2.25, 12.85, 0, () =>
      drawOrganicCanopyTree(g, isoProject, 2.25, 12.85, 0.94 * zm, "white_bloom", tick, treeBounce)
    );
    pushWorldItem(16.45, 4.25, 0, () =>
      drawTallCoconutPalm(g, isoProject, 16.45, 4.25, 1.05 * zm, 1, tick, treeBounce)
    );
    pushWorldItem(16.25, 1.95, 0, () =>
      drawOrganicCanopyTree(g, isoProject, 16.25, 1.95, 0.98 * zm, "golden", tick, treeBounce)
    );

    // 6B. Botanical Potted Flowers (Distinct Flower Species!)
    [
      { gx: 6.72, gy: 10.65, z: 0, variant: 0, sc: 0.96 },
      { gx: 10.05, gy: 10.65, z: 0, variant: 2, sc: 0.96 },
      { gx: 13.68, gy: 10.75, z: 4.5, variant: 3, sc: 0.92 },
      { gx: 16.58, gy: 5.25, z: 4.5, variant: 5, sc: 0.92 },
    ].forEach((fp) => {
      pushWorldItem(fp.gx, fp.gy, 0, () => {
        const pt = isoProject(fp.gx, fp.gy, fp.z);
        drawBotanicalPottedPlant(g, pt.x, pt.y, fp.variant, false, tick, fp.sc * zm, false);
      });
    });

    // 6C. Hydrangea Clusters
    [
      { gx: 1.75, gy: 8.85, a: "#A855F7", b: "#D8B4FE" },
      { gx: 6.25, gy: 12.65, a: "#F8FAFC", b: "#E2E8F0" },
      { gx: 11.45, gy: 12.45, a: "#A855F7", b: "#F3E8FF" },
      { gx: 15.15, gy: 12.25, a: "#FB7185", b: "#FECDD3" },
    ].forEach((hb) => {
      pushWorldItem(hb.gx, hb.gy, 0, () => drawHydrangeaCluster(g, isoProject, hb.gx, hb.gy, hb.a, hb.b, tick));
    });

    // 6D. Wooden Doghouse + Tether Post + Red Food Bowl + Animated Club Puppy
    pushWorldItem(3.96, 11.12, 0, () => {
      drawIsoBox(3.55, 10.75, 0.82, 0.72, 0, 15, "#E8C38E", "#CFA165", "#B5864B", DARK_EDGE);
      drawIsoBox(3.48, 10.68, 0.96, 0.86, 15, 5.5, "#EA580C", "#C2410C", "#9A3412", DARK_EDGE);
      drawIsoBox(3.64, 10.82, 0.64, 0.58, 20.5, 4, "#F97316", "#EA580C", "#C2410C", DARK_EDGE);
      if (getDepth(3.96, 12.0) > getDepth(3.96, 11.0)) {
        const dhDoor = isoProject(3.96, 11.48, 6);
        g.fillStyle = "#292524";
        g.beginPath();
        g.arc(dhDoor.x, dhDoor.y, 6.5 * zm, Math.PI, 0);
        g.lineTo(dhDoor.x + 6.5 * zm, dhDoor.y + 6 * zm);
        g.lineTo(dhDoor.x - 6.5 * zm, dhDoor.y + 6 * zm);
        g.closePath();
        g.fill();
      }
      drawIsoBox(4.56, 11.49, 0.14, 0.14, 0, 15, "#A16207", "#854D0E", "#713F12", DARK_EDGE);
      const bowlPt = isoProject(5.08, 11.88, 2);
      g.fillStyle = "#EF4444";
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = 1.1;
      g.beginPath();
      g.ellipse(bowlPt.x, bowlPt.y + 2, 7.5 * zm, 3.8 * zm, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = Date.now() < extState.dogFedUntil ? "#D97706" : "#FCA5A5";
      g.beginPath();
      g.ellipse(bowlPt.x, bowlPt.y, 5.8 * zm, 2.5 * zm, 0, 0, Math.PI * 2);
      g.fill();
    });

    const isEatingNow = !extState.dogWalkingWithMe && Date.now() < extState.dogFedUntil;
    let dogGx = extState.dogGx || 5.15;
    let dogGy = extState.dogGy || 12.25;
    let dogMoving = false;
    let dogFaceRight = true;
    let leashOriginScreen = isoProject(4.63, 11.56, 12);

    const meActor = (courtyardActors || []).find((a) => a.isMe);
    if (extState.dogWalkingWithMe && meActor && !meActor.hideOnCanvas) {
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
      const meHand = isoProject(meActor.gx, meActor.gy, meActor.pose === "sit_cafe" ? 22 : 30);
      leashOriginScreen = { x: meHand.x - 10 * zm, y: meHand.y };
    } else if (isEatingNow) {
      dogGx += (4.82 - dogGx) * 0.2;
      dogGy += (11.96 - dogGy) * 0.2;
      extState.dogGx = dogGx;
      extState.dogGy = dogGy;
      dogFaceRight = true;
    } else {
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

    pushWorldItem(dogGx, dogGy, 0.08, () => {
      const dPt = isoProject(dogGx, dogGy, dogGx >= 13.25 && dogGy >= 4.8 && dogGy <= 11.1 ? 4.5 : 0);
      drawClubPuppy(g, dPt, leashOriginScreen, tick, dogMoving, isEatingNow, dogFaceRight);
    });

    // 6E. Outdoor Espresso Counter + Separate Individual Café Chairs & Tables (True Seated Layering!)
    pushWorldItem(13.85, 5.55, 0, () => {
      drawIsoBox(13.48, 5.08, 0.78, 0.98, 4.5, 17, "#F5EFE6", "#E5D9C5", "#D1C1A8", DARK_EDGE);
      drawIsoBox(13.44, 5.04, 0.86, 1.06, 21.5, 2.5, "#C88E55", "#A9713B", "#8F5D2D", DARK_EDGE);
      drawIsoBox(13.58, 5.18, 0.36, 0.36, 24, 10, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
      drawIsoBox(13.62, 5.66, 0.32, 0.32, 24, 5.5, "#FEF3C7", "#FDE68A", "#F59E0B", DARK_EDGE);
    });

    // Draw each of the 4 individual Café Chairs as Cushion + Backrest at its own exact 3D coordinates!
    EXT_CAFE_CHAIRS.forEach((ch) => {
      const backGx = ch.side === "left" ? ch.gx - 0.22 : ch.gx + 0.14;
      const backInFrontOfSeat = getDepth(backGx, ch.gy) > getDepth(ch.gx, ch.gy);

      // Chair base & cushion (always UNDER any character seated on `ch`!)
      pushWorldItem(ch.gx, ch.gy, -0.18, () => {
        if (!backInFrontOfSeat) {
          drawIsoBox(backGx, ch.gy - 0.23, 0.09, 0.46, 13, 10.5, "#D9AE74", "#BE9056", "#A3763E", DARK_EDGE);
        }
        drawIsoBox(ch.gx - 0.22, ch.gy - 0.24, 0.44, 0.48, 4.5, 8.5, "#E8C38E", "#CFA165", "#B5864B", DARK_EDGE);
        // Soft cream seat cushion pad
        drawIsoBox(ch.gx - 0.19, ch.gy - 0.21, 0.38, 0.42, 13, 2.0, "#FFFBEB", "#FDE68A", "#F59E0B", DARK_EDGE);
      });

      // If backrest is closer to camera than seat cushion, draw backrest AFTER seated character (`+0.26`) so character sits INSIDE the chair!
      if (backInFrontOfSeat) {
        pushWorldItem(ch.gx, ch.gy, 0.26, () => {
          drawIsoBox(backGx, ch.gy - 0.23, 0.09, 0.46, 13, 10.5, "#D9AE74", "#BE9056", "#A3763E", DARK_EDGE);
        });
      }
    });

    // Draw Café Tables + Steaming Porcelain Coffee Cups
    const drawCafeTableOnly = (cgx, cgy, hasUmbrella) => {
      drawIsoBox(cgx - 0.08, cgy - 0.08, 0.16, 0.16, 4.5, 12.5, "#334155", "#1E293B", "#0F172A", DARK_EDGE);
      drawIsoBox(cgx - 0.44, cgy - 0.42, 0.88, 0.84, 17, 3.2, "#F3D2A2", "#DFB880", "#C79E63", DARK_EDGE);

      [
        [cgx - 0.20, cgy - 0.06],
        [cgx + 0.20, cgy + 0.06],
      ].forEach(([cupX, cupY], ci) => {
        const cpt = isoProject(cupX, cupY, 21);
        g.fillStyle = "#FFFFFF";
        g.strokeStyle = "#64748B";
        g.lineWidth = 0.8;
        g.beginPath();
        g.ellipse(cpt.x, cpt.y + 1, 5.0 * zm, 2.5 * zm, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = "#FFFDF9";
        g.beginPath();
        g.arc(cpt.x, cpt.y - 1.5 * zm, 3.2 * zm, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = "#6F4E37";
        g.beginPath();
        g.ellipse(cpt.x, cpt.y - 2.5 * zm, 2.3 * zm, 1.2 * zm, 0, 0, Math.PI * 2);
        g.fill();

        const stOff = (tick * 0.18 + ci * 9) % 12;
        g.strokeStyle = `rgba(255, 255, 255, ${(0.72 * (1 - stOff / 12)).toFixed(2)})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(cpt.x, cpt.y - (5 + stOff * 0.5) * zm);
        g.quadraticCurveTo(
          cpt.x + Math.sin(tick * 0.08 + ci) * 3 * zm,
          cpt.y - (9 + stOff * 0.7) * zm,
          cpt.x,
          cpt.y - (13 + stOff) * zm
        );
        g.stroke();
      });

      if (hasUmbrella) {
        drawIsoBox(cgx - 0.05, cgy - 0.05, 0.10, 0.10, 20.2, 34, "#475569", "#334155", "#1E293B", DARK_EDGE);
        const umbSpin = extState.umbrellaSpinUntil > Date.now() ? tick * 0.22 : 0;
        const umbTop = isoProject(cgx, cgy, 56);
        const umbCols = ["#EA4335", "#FBBC04", "#34A853", "#4285F4"];
        for (let q = 0; q < 8; q++) {
          const a0 = umbSpin + (q * Math.PI) / 4;
          const a1 = a0 + Math.PI / 4;
          const pA = { x: umbTop.x + Math.cos(a0) * 44 * zm, y: umbTop.y + (10 + Math.sin(a0) * 21) * zm };
          const pB = { x: umbTop.x + Math.cos(a1) * 44 * zm, y: umbTop.y + (10 + Math.sin(a1) * 21) * zm };
          g.beginPath();
          g.moveTo(umbTop.x, umbTop.y - 6 * zm);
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

    pushWorldItem(15.35, 6.75, 0.05, () => drawCafeTableOnly(15.35, 6.75, false));
    pushWorldItem(15.20, 9.35, 0.05, () => drawCafeTableOnly(15.20, 9.35, true));

    // Slatted Teak Pergola Posts & Overhead Slats
    [
      [13.42, 5.02],
      [16.62, 5.02],
      [13.42, 7.62],
      [16.62, 7.62],
    ].forEach(([px, py]) => {
      pushWorldItem(px, py, 0, () => {
        drawIsoBox(px, py, 0.12, 0.12, 4.5, 58, "#B87E47", "#9C6532", "#7E4F24", DARK_EDGE);
      });
    });
    pushWorldItem(15.10, 6.35, 1.4, () => {
      drawIsoBox(13.38, 4.98, 3.40, 0.14, 62.5, 3.5, "#D9A066", "#B87E47", "#9C6532", DARK_EDGE);
      drawIsoBox(13.38, 7.60, 3.40, 0.14, 62.5, 3.5, "#D9A066", "#B87E47", "#9C6532", DARK_EDGE);
      for (let sx = 13.55; sx <= 16.55; sx += 0.48) {
        drawIsoBox(sx, 4.98, 0.14, 2.76, 65.5, 2.5, "#E6B47C", "#C88E55", "#A9713B", DARK_EDGE);
      }
    });

    // Garden Streetlamp (`16.55, 11.45`)
    pushWorldItem(16.55, 11.45, 0, () => {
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
        const lGrad = g.createRadialGradient(lPt.x, lPt.y, 3, lPt.x, lPt.y, 72 * zm);
        lGrad.addColorStop(0, "rgba(253, 224, 71, 0.52)");
        lGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
        g.fillStyle = lGrad;
        g.beginPath();
        g.arc(lPt.x, lPt.y, 72 * zm, 0, Math.PI * 2);
        g.fill();
      }
    });

    // 6F. Courtyard Characters (Jump-from-Hello-Slot + True Seated Café Pose + Roaming!)
    (courtyardActors || []).forEach((act) => {
      if (act.hideOnCanvas) return;
      pushWorldItem(act.gx, act.gy, 0.06, () => {
        const onDeck = act.gx >= 13.25 && act.gy >= 4.8 && act.gy <= 11.1;
        const groundZ = onDeck ? 4.5 : act.gx >= 7.15 && act.gx <= 9.65 && act.gy <= 10.95 ? 3.5 : 0;
        const landPt = isoProject(act.gx, act.gy, groundZ);
        const cw = 62 * zm;
        const ch = 88 * zm;

        if (act.jumpProgress !== undefined && act.jumpProgress < 1) {
          const p = Math.max(0, Math.min(1, act.jumpProgress));
          const easeP = 1 - Math.pow(1 - p, 2.2);
          const startX = 46;
          const startY = -16;
          const curX = startX + (landPt.x - startX) * easeP;
          const arcLift = Math.sin(p * Math.PI) * 118;
          const curY = startY + (landPt.y - startY) * p - arcLift;

          g.fillStyle = `rgba(35, 38, 45, ${(0.06 + p * 0.16).toFixed(2)})`;
          g.beginPath();
          g.ellipse(landPt.x, landPt.y + 2, (7 + p * 8) * zm, (3.5 + p * 4) * zm, 0, 0, Math.PI * 2);
          g.fill();

          if (act.frames) {
            drawSpriteCrisp(act.frames.hooray || act.frames.stand, curX - cw / 2, curY - ch + 8 * zm, cw, ch);
          }
          drawOnlineHeadNameTag(curX, curY - ch + 8 * zm, act.shortName, act.accentHex, act.isMe, act.personId, tick);
          return;
        }

        // Genuinely Seated IN the Café Chair Cushion (`z = 15` right on the cream cushion!)
        if (act.pose === "sit_cafe" || act.pose === "sit") {
          const seatPt = isoProject(act.gx, act.gy, 15.5);
          const bob = Math.round(Math.sin(tick * 0.08 + act.gx) * 1.0);
          const sw = 54 * zm;
          const sh = 62 * zm;
          if (act.frames) {
            drawSpriteCrisp(act.frames.typing || act.frames.stand, seatPt.x - sw / 2, seatPt.y - sh + 10 * zm + bob, sw, sh);
          }
          drawOnlineHeadNameTag(
            seatPt.x,
            seatPt.y - sh + 10 * zm + bob,
            act.shortName,
            act.accentHex,
            act.isMe,
            act.personId,
            tick
          );
          return;
        }

        g.fillStyle = "rgba(35, 38, 45, 0.2)";
        g.beginPath();
        g.ellipse(landPt.x, landPt.y + 2, 15 * zm, 7.5 * zm, 0, 0, Math.PI * 2);
        g.fill();

        const isDance = act.pose === "dance";
        const swayX = isDance ? Math.round(Math.sin(tick * 0.34) * 4) : 0;
        const hop =
          act.pose === "hooray" || isDance
            ? Math.abs(Math.sin(tick * (isDance ? 0.3 : 0.25))) * -8.5 * zm
            : 0;
        if (act.frames) {
          const sp = isDance
            ? Math.floor(tick / 7) % 2 === 0
              ? act.frames.hello
              : act.frames.hooray
            : act.frames[act.pose] || act.frames.stand;
          drawSpriteCrisp(sp, landPt.x - cw / 2 + swayX, landPt.y - ch + 8 * zm + hop, cw, ch);
        }
        drawOnlineHeadNameTag(
          landPt.x + swayX,
          landPt.y - ch + 8 * zm + hop,
          act.shortName,
          act.accentHex,
          act.isMe,
          act.personId,
          tick
        );
      });
    });

    // Render Back-of-House Items -> Complete 3D House & Roof -> Front-of-House Items!
    const behindHouse = allWorldItems.filter((i) => i.behindHouse).sort((a, b) => a.depth - b.depth);
    const frontOfHouse = allWorldItems.filter((i) => !i.behindHouse).sort((a, b) => a.depth - b.depth);

    behindHouse.forEach((it) => it.draw());
    renderCompleteHouseAndRoof();
    frontOfHouse.forEach((it) => it.draw());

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

    // 7. Courtyard Speech Bubbles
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

  function hitTestExteriorClubhouse(sx, sy, isoProject, screenToGrid, extState, courtyardPeers, camZoom) {
    const zm = camZoom || 1;

    // 1. Online Colleagues in the Courtyard (Click PERSON ONLY to Private Chat!)
    if (Array.isArray(courtyardPeers)) {
      for (const peer of courtyardPeers) {
        const pPt = isoProject(peer.gx, peer.gy, peer.gx >= 13.25 && peer.gy >= 4.8 && peer.gy <= 11.1 ? 4.5 : 0);
        if (Math.abs(sx - pPt.x) <= 34 * zm && sy >= pPt.y - 96 * zm && sy <= pPt.y + 12 * zm) {
          return { type: "ext_person", rec: peer.rec, gx: peer.gx, gy: peer.gy };
        }
      }
    }

    // 2. Main Entrance Door & Golden Door Knob (`gx: 8.40, gy: 10.25, z: 42`)
    const knobPt = isoProject(8.40, 10.25, 42);
    if (Math.abs(sx - knobPt.x) <= 46 * zm && Math.abs(sy - knobPt.y) <= 48 * zm) {
      return { type: "ext_front_door" };
    }

    // 3. Giant 3D `< >` Rooftop Logo
    const roofPt = isoProject(8.4, 6.2, 101);
    if (Math.abs(sx - roofPt.x) <= 110 * zm && Math.abs(sy - roofPt.y) <= 52 * zm) {
      return { type: "ext_roof_logo" };
    }

    // 4. Club Puppy & Dog Bowl / Doghouse
    const dogGx = (extState && extState.dogGx) || 5.15;
    const dogGy = (extState && extState.dogGy) || 12.25;
    const dogPt = isoProject(dogGx, dogGy, 8);
    if (Math.hypot(sx - dogPt.x, sy - dogPt.y) <= 24 * zm) {
      return { type: "ext_dog_walk", gx: dogGx, gy: dogGy };
    }
    const bowlPt = isoProject(5.08, 11.88, 4);
    const housePt = isoProject(3.96, 11.12, 12);
    if (Math.hypot(sx - bowlPt.x, sy - bowlPt.y) <= 22 * zm || Math.hypot(sx - housePt.x, sy - housePt.y) <= 28 * zm) {
      return { type: "ext_dog_feed" };
    }

    // 5. Patio Umbrella Canopy
    const umbCanopy = isoProject(15.20, 9.35, 58);
    if (Math.hypot(sx - umbCanopy.x, sy - umbCanopy.y) <= 36 * zm) {
      return { type: "ext_umbrella" };
    }

    // 6. Individual Café Chairs (`EXT_CAFE_CHAIRS`) & Tables
    for (const ch of EXT_CAFE_CHAIRS) {
      const chPt = isoProject(ch.gx, ch.gy, 14);
      if (Math.hypot(sx - chPt.x, sy - chPt.y) <= 24 * zm) {
        return { type: "ext_cafe_chair", chair: ch };
      }
    }
    const cafe1Pt = isoProject(15.35, 6.75, 18);
    if (Math.hypot(sx - cafe1Pt.x, sy - cafe1Pt.y) <= 34 * zm) {
      return { type: "ext_cafe_table", tableIdx: 0 };
    }
    const cafe2Pt = isoProject(15.20, 9.35, 18);
    if (Math.hypot(sx - cafe2Pt.x, sy - cafe2Pt.y) <= 34 * zm) {
      return { type: "ext_cafe_table", tableIdx: 1 };
    }

    // 7. Garden Streetlamp
    const lampPt = isoProject(16.55, 11.45, 58);
    if (Math.hypot(sx - lampPt.x, sy - lampPt.y) <= 30 * zm) {
      return { type: "ext_lamp" };
    }

    // 8. Tall Coconut Palms & Canopy Trees
    const treePts = [
      isoProject(1.55, 11.45, 54),
      isoProject(2.25, 12.85, 36),
      isoProject(16.45, 4.25, 54),
      isoProject(16.25, 1.95, 36),
    ];
    if (treePts.some((tp) => Math.hypot(sx - tp.x, sy - tp.y) <= 42 * zm)) {
      return { type: "ext_tree" };
    }

    // 9. Walkable Courtyard Lawn, Stepping Stones & Wooden Café Deck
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
    EXT_CAFE_CHAIRS,
    getOccupiedCafeChairIds,
    renderClubBookshelfOverlay,
    drawBotanicalPottedPlant,
    renderInteriorWindowAndSky,
    renderInteractiveAcUnit,
    renderExteriorClubhouseScene,
    hitTestExteriorClubhouse,
  };
})();

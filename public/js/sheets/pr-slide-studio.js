// ============================================================================
// GDG-HUST · PR Slide Studio (Retro Printer + Official EP 1.0/2.0 Club DNA)
// - Runs inside `#PR` (Mảng PR coral hero box)
// - Uses real GDG-HUST frames, official lockup logo, doodles & Design CLB elements
//   extracted directly from OPERATION TRAINING EP 1.0 & EP 2.0 + Design CLB folder.
// - Multi-step AI Creative Pipeline (Gemini AI when configured, or smart local
//   editorial director that structures chapters, 4-color pills, icon agendas,
//   semantic club elements & concise slide copy).
// - Direct inline on-slide editing (`contenteditable`) + 1-click `.pptx` export
//   with embedded PNG club assets ready to import into Canva.
// - Two-way Admin Review & Revision loop (Chờ đánh giá -> Cần chỉnh sửa -> v2 -> OK).
// ============================================================================
(function () {
  "use strict";

  const DESIGN_FOLDER_URL = "https://drive.google.com/drive/folders/1R17EX0CUI819TxS3r4-54jcf73_BMfD6";
  const MASTER_TEMPLATE_URL = "https://docs.google.com/presentation/d/1PAunmjL2CuiIuq2UxCU0IJHVG2zJXFrFo6kPFB5Q0zw/edit";
  const CANVA_IMPORT_URL = "https://www.canva.com/create/presentations/";

  const LOGO_ASSET = "assets/pr-slides/gdg-hust-logo.png";

  const FRAMES = {
    red: "assets/pr-slides/frame-red.png",
    blue: "assets/pr-slides/frame-blue.png",
    green: "assets/pr-slides/frame-green.png",
    yellow: "assets/pr-slides/frame-yellow.png",
    green_alt: "assets/pr-slides/frame-green-alt.png",
  };

  const AGENDA_ICONS = [
    "assets/pr-slides/icon-checklist.png",
    "assets/pr-slides/icon-team.png",
    "assets/pr-slides/icon-map.png",
    "assets/pr-slides/icon-paw.png",
    "assets/club/sandglass.png",
    "assets/club/computer.png",
  ];

  // Real visual elements from Master Template (96 slides), EP 1.0/2.0 & Drive Design CLB folder
  const CLUB_ELEMENTS = {
    sticker_highfive: { id: "sticker_highfive", label: "GDG Sticker · High-Five Team", src: "assets/pr-slides/gdg-sticker-highfive.png", aspect: 613 / 599 },
    sticker_jumper: { id: "sticker_jumper", label: "GDG Sticker · Bứt phá", src: "assets/pr-slides/gdg-sticker-jumper.png", aspect: 365 / 404 },
    sticker_coder: { id: "sticker_coder", label: "GDG Sticker · Dev chào đón", src: "assets/pr-slides/gdg-sticker-coder.png", aspect: 465 / 467 },
    sticker_laptop: { id: "sticker_laptop", label: "GDG Sticker · Laptop </>", src: "assets/pr-slides/gdg-sticker-laptop.png", aspect: 412 / 199 },
    sticker_idea: { id: "sticker_idea", label: "GDG Sticker · Bóng đèn Ý tưởng", src: "assets/pr-slides/gdg-sticker-idea.png", aspect: 184 / 244 },
    sticker_growth: { id: "sticker_growth", label: "GDG Sticker · Mục tiêu & Tăng trưởng", src: "assets/pr-slides/gdg-sticker-growth.png", aspect: 269 / 242 },
    sticker_presenter: { id: "sticker_presenter", label: "GDG Sticker · Thuyết trình số liệu", src: "assets/pr-slides/gdg-sticker-presenter.png", aspect: 384 / 423 },
    doodle_thinker: { id: "doodle_thinker", label: "EP Doodle · Suy nghĩ", src: "assets/pr-slides/doodle-thinker.png", aspect: 509 / 443 },
    doodle_happy: { id: "doodle_happy", label: "EP Doodle · Vui vẻ Q&A", src: "assets/pr-slides/doodle-happy.png", aspect: 432 / 362 },
    b1_blue: { id: "b1_blue", label: "Tòa B1 Bách Khoa (Xanh)", src: "assets/club/b1-blue.png", aspect: 1.08 },
    c7_yellow: { id: "c7_yellow", label: "Tòa C7 Bách Khoa (Vàng)", src: "assets/club/c7-yellow.png", aspect: 1.15 },
    library_red: { id: "library_red", label: "Thư viện TQB (Đỏ)", src: "assets/club/library-red.png", aspect: 1.12 },
    library_green: { id: "library_green", label: "Thư viện TQB (Xanh lá)", src: "assets/club/library-green.png", aspect: 1.12 },
    cat: { id: "cat", label: "Mascot Mèo CLB", src: "assets/club/cat.png", aspect: 1.0 },
    blackhat: { id: "blackhat", label: "Mascot Mũ Đen", src: "assets/club/blackHat.png", aspect: 1.0 },
    hooray: { id: "hooray", label: "Pixel Hooray", src: "assets/club/hooray.png", aspect: 1.0 },
    computer: { id: "computer", label: "Máy tính Pixel Tech", src: "assets/club/computer.png", aspect: 1.05 },
    sandglass: { id: "sandglass", label: "Đồng hồ cát Timeline", src: "assets/club/sandglass.png", aspect: 1.0 },
    mail: { id: "mail", label: "Thư mời / Đối tác", src: "assets/club/mail.png", aspect: 1.05 },
  };

  // Official colors from Master Template #06, EP 1.0/2.0 & Design CLB `colors.svg`
  const GDG_COLORS = {
    blue: { name: "Xanh dương GDG", hex: "#4285F4", vibrant: "#428EFF", soft: "#E8F0FE", text: "#174EA6" },
    red: { name: "Đỏ GDG", hex: "#EA4335", vibrant: "#FF5145", soft: "#FCE8E6", text: "#A50E0E" },
    yellow: { name: "Vàng GDG", hex: "#FBBC04", vibrant: "#FFBB00", soft: "#FEF7E0", text: "#8A5300" },
    green: { name: "Xanh lá GDG", hex: "#34A853", vibrant: "#3EBC5C", soft: "#E6F4EA", text: "#0D652D" },
  };
  const ACCENT_ORDER = ["red", "blue", "yellow", "green"];

  const TEMPLATES = {
    gdg_master_kit: {
      id: "gdg_master_kit",
      name: "Master Template CLB",
      desc: "",
      coverAccent: "red",
      masterStyle: true,
      pixelFont: false,
      dotBackdrop: false,
      ink: "#202124",
      headInk: "#202124",
      muted: "#5F6368",
    },
    gdg_official: {
      id: "gdg_official",
      name: "Operation Training",
      desc: "",
      coverAccent: "blue",
      masterStyle: false,
      pixelFont: false,
      dotBackdrop: false,
      ink: "#000000",
      headInk: "#535353",
      muted: "#5F6368",
    },
    gdg_pixel_town: {
      id: "gdg_pixel_town",
      name: "Pixel Town CLB",
      desc: "",
      coverAccent: "yellow",
      masterStyle: false,
      pixelFont: true,
      dotBackdrop: true,
      ink: "#18191C",
      headInk: "#434343",
      muted: "#535353",
    },
  };

  const LAYOUTS = [
    ["cover", "Bìa"],
    ["agenda", "Agenda"],
    ["bar_chart_stat", "Biểu đồ & Số liệu"],
    ["dept_cards", "Thẻ phân ban"],
    ["framed_projects", "Khung 3 dự án"],
    ["dark_timeline", "Lộ trình Dark Tech"],
    ["hero_pillars", "Hero + 3 mảng"],
    ["action_qr", "Hành động & QR"],
    ["section", "Chương màu"],
    ["split_color", "Chia nửa màu"],
    ["framed_card", "Khung viền màu"],
    ["columns", "Chia cột"],
    ["timeline", "Lộ trình"],
    ["dark_tech", "Nền tối Tech"],
    ["quote", "Trích dẫn"],
    ["roster_grid", "Lưới thẻ"],
    ["stat", "Số liệu"],
    ["pills_split", "Viên thuốc"],
    ["pillars", "Khối ngang"],
    ["content", "Nội dung"],
    ["question", "Câu hỏi"],
    ["closing", "Kết thúc"],
  ];

  const SAMPLE_SCRIPT = `SỰ KIỆN: KIỆN TOÀN & SINH NHẬT GDG ON CAMPUS HUST GEN 6
Thời gian: 18:00 - 20:00 | Địa điểm: Hội trường B1 · ĐHBK Hà Nội
Host: Ban Tổ chức GDG on Campus · HUST

18:00 - 18:30: Check-in & Đón khách mời
- Đón tiếp đại diện Đoàn Thanh niên, cựu thành viên Gen 4–Gen 5 và toàn thể thành viên CLB tại sảnh B1
- Chụp ảnh check-in tại photobooth cùng mascot GDG-HUST và nhận bộ welcome kit
- Giao lưu đầu giờ và quét mã QR nhận tài liệu chương trình

18:30 - 18:55: Khai mạc & Tổng kết hành trình Gen 5
- Nhìn lại 12+ sự kiện nổi bật: Internal Hackathon, Build with AI, Operation Training & Tech Talk
- Kết nối hơn 1.500+ sinh viên Bách Khoa đam mê công nghệ trong năm học vừa qua
- Vinh danh và tri ân những đóng góp bền bỉ của Ban Chủ nhiệm cùng các trưởng ban Gen 5

18:55 - 19:20: Ra mắt Ban Chủ nhiệm & 4 mảng Gen 6
- Công bố quyết định kiện toàn nhân sự Ban Chủ nhiệm nhiệm kỳ Gen 6
- Developer: Xây dựng sản phẩm công nghệ, Workshop kỹ thuật & Hackathon
- Operation: Điều phối sự kiện, Đối ngoại tài trợ & Phát triển nhân sự nội bộ
- Marcom & PR: Truyền thông thương hiệu, thiết kế ấn phẩm & lan tỏa cộng đồng

19:20 - 19:50: Định hướng hoạt động & Sinh nhật CLB
- Vì sao Gen 6 là cột mốc bứt phá mới của GDG on Campus · HUST?
- Cắt bánh sinh nhật, thổi nến và minigame tương tác toàn hội trường
- Chụp ảnh tập thể lưu niệm toàn CLB tại sân khấu chính`;

  const THINKING_STEPS = [
    "Đọc sâu & trích xuất toàn bộ số liệu",
    "Phân rã bảng, mốc & nhóm nội dung",
    "Dàn 22 bố cục Master CLB & kiểm duyệt",
    "Đóng gói 16:9 & PPTX Canva",
  ];

  // Persistent UI state across redraws inside #PR
  const ui = {
    open: false,
    submitOpen: false,
    templateId: "gdg_master_kit",
    eventId: "",
    taskId: "",
    deckTitle: "",
    scriptUrl: "",
    scriptText: "",
    fetchingScript: false,
    slides: [],
    selectedIdx: 0,
    generating: false,
    thinkingStep: -1,
    printPulse: false,
    genNote: "",
    canvaUrl: "",
    submitNote: "",
    lastExportedFile: "",
    exporting: false,
  };

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const xmlEsc = (s) =>
    String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;")
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");

  // ---------- 1. Semantic Element Picker & Smart Club Editorial Engine ----------
  function pickClubElement(text, layout, idx, tpl) {
    const t = String(text || "").toLowerCase();
    const isPixel = !!(tpl && tpl.pixelFont);
    const isMaster = !!(tpl && tpl.masterStyle);
    if (layout === "cover") return isMaster ? "sticker_highfive" : isPixel ? "b1_blue" : "b1_blue";
    if (layout === "stat") return "sticker_presenter";
    if (layout === "closing") return isMaster ? "sticker_highfive" : isPixel ? "hooray" : "doodle_happy";
    if (/\b(ý tưởng|định hướng|mục tiêu|chiến lược|brainstorm|kế hoạch|planning)\b/i.test(t)) return isMaster ? "sticker_idea" : "doodle_thinker";
    if (/\b(tổng kết|tăng trưởng|thành tích|vinh danh|bứt phá|cột mốc|1\.500|12\+)\b/i.test(t)) return isMaster ? "sticker_growth" : "sticker_presenter";
    if (/\b(code|dev|hackathon|ai|kỹ thuật|công nghệ|sản phẩm|app|web|build)\b/i.test(t)) return isMaster ? "sticker_laptop" : isPixel ? "computer" : "sticker_laptop";
    if (/\b(sinh nhật|cắt bánh|tri ân|minigame|giao lưu|chúc mừng|ra mắt|kết nối|hội trường)\b/i.test(t)) return isMaster ? "sticker_jumper" : isPixel ? "hooray" : "doodle_happy";
    if (/\b(check-?in|đón|chào|welcome|onboarding|nhân sự|thành viên|team|ban)\b/i.test(t)) return isMaster ? "sticker_coder" : isPixel ? "b1_blue" : "sticker_coder";
    if (/\b(b1|bách khoa)\b/i.test(t)) return "b1_blue";
    if (/\b(c7|phòng|workshop|seminar|training)\b/i.test(t)) return "c7_yellow";
    if (/\b(thư viện|tài liệu|báo cáo)\b/i.test(t)) return "library_red";
    if (/\b(đối tác|tài trợ|sponsor|mail|pr|truyền thông|thương hiệu|branding|marcom)\b/i.test(t)) return isPixel ? "mail" : "doodle_thinker";
    if (/\b(lịch trình|timeline|thời gian)\b/i.test(t)) return "sandglass";
    const fallbacks = isMaster
      ? ["sticker_coder", "sticker_jumper", "sticker_idea", "sticker_laptop", "sticker_growth", "sticker_highfive"]
      : isPixel
        ? ["b1_blue", "cat", "computer", "c7_yellow", "hooray", "library_green"]
        : ["doodle_thinker", "sticker_coder", "doodle_happy", "sticker_laptop", "b1_blue", "sticker_idea"];
    return fallbacks[idx % fallbacks.length];
  }

  function condenseBullet(raw) {
    let s = String(raw || "").replace(/\s+/g, " ").trim();
    if (s.length > 135) {
      const cut = s.slice(0, 132);
      const lastSpace = cut.lastIndexOf(" ");
      s = (lastSpace > 85 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-]+$/, "") + "…";
    }
    return s;
  }

  function formatBulletRichHtml(text) {
    const s = String(text || "");
    const colonIdx = s.indexOf(":");
    if (colonIdx > 1 && colonIdx <= 42) {
      return `<b>${esc(s.slice(0, colonIdx + 1))}</b>${esc(s.slice(colonIdx + 1))}`;
    }
    return esc(s);
  }

  function extractShortLabel(bullet) {
    const clean = String(bullet || "").trim();
    const colonIdx = clean.indexOf(":");
    if (colonIdx > 1 && colonIdx <= 36) return clean.slice(0, colonIdx).trim();
    const words = clean.split(/\s+/);
    if (words.length <= 7) return clean;
    return words.slice(0, 6).join(" ") + "…";
  }

  function normalizeKey(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/đ/g, "d")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function cleanSpokenMcLine(raw) {
    let s = String(raw || "")
      .replace(/^[-•*+–—▪▸►]+\s*/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!s) return "";
    // Drop placeholders (including Unicode ellipsis `…`), stage cues, logistics, MC audience prompts, empty stubs
    if (/…|\.{3,}|_{3,}/.test(s)) return "";
    if (/^\(?tương tự\)?$/i.test(s)) return "";
    if (/^(ch\s*\d+|câu hỏi\s*\d+|mc\s*(nam|nữ|\d+)?|kỹ thuật|âm thanh|ánh sáng|đạo cụ|hậu cần|nhạc nền|micro|camera|slide|visual|note|lưu ý|ghi chú|bgk chấm điểm)\s*[:\-]?/i.test(s)) {
      return "";
    }
    if (/^mc\s+(giới thiệu|mời|đọc|nhắc|dẫn)|^bàn đón khách|^bánh,\s*nến|^máy ảnh,|^micro,/i.test(s)) return "";
    if (/^\d+\s*[.)]?\s*$/.test(s)) return "";

    // Extract clean Judge / Guest / Speaker introduction: "Xin được trân trọng giới thiệu anh X, Chức vụ"
    const introMatch = s.match(/(?:trân trọng\s+)?giới thiệu(?:\s+và\s+mời[^:]*?)?\s+((?:anh|chị|thầy|cô|ông|bà|ts\.?|pgs\.?|ths\.?)\s+[^.!?\n]+)/i);
    if (introMatch && introMatch[1] && introMatch[1].length <= 120) {
      const cleaned = introMatch[1].replace(/,\s*/, " — ").replace(/[.!]+$/, "").trim();
      return "__PERSON__:" + cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }

    // Extract clean Team/Item entry like "1 (Texhnolyze)"
    const parenTeam = s.match(/^\d+\s*\(([^()]{2,50})\)\s*$/);
    if (parenTeam) return parenTeam[1].trim();

    // Drop pure spoken MC transitions, greetings, stage directions, suspense chatter
    if (
      /^(xin chào|xin được nồng nhiệt|xin được chúc mừng|xin chúc mừng|xin mời|xin kính mời|chào mừng|rất vinh dự|chúc cho chương trình|cảm ơn|hẹn gặp lại|chỉ còn ít phút nữa|đội\s+đã sẵn sàng|đã hết thời gian|thời gian trả lời|không biết các bạn|như vậy là|và bây giờ|và ngay bây giờ|và để tạo nên|ngay lúc này|tiếp sau đây|chúng ta sẽ cùng|một lần nữa|tiến lên sân khấu|trao thưởng$|tri ân$|thứ tự các đội|sau đây là thể lệ chi tiết)/i.test(
        s
      )
    ) {
      // Rescue concrete rule info ONLY on rule-intro lines ("Sau đây là thể lệ chi tiết...")
      if (/thể lệ/i.test(s)) {
        const ruleRescue = s.match(/(thời lượng[^.!?]{6,95})/i);
        if (ruleRescue) {
          const r = ruleRescue[1].trim();
          return r.charAt(0).toUpperCase() + r.slice(1);
        }
      }
      return "";
    }

    // Strip common Vietnamese spoken MC filler openings
    s = s
      .replace(/^(kính thưa|thưa|các bạn thân mến|và không để|đối với\s+\S+\s+thì|sau đây là|và ngày hôm nay|trải qua[^,]{0,40},)[^.,!?:]{0,35}[,!:?\-]\s*/i, "")
      .replace(/^(btc|ban tổ chức|\w+\s+\w+)\s+(rất vinh dự|xin được|xin phép|xin kính mời|trân trọng)\s+(thông báo|giới thiệu|chào đón|công bố|cảm ơn|mời)[^:.,]*[:.,]?\s*/i, "")
      .replace(/:\s*$/, "")
      .trim();

    if (/^(trên tay|phương anh|chúng ta sẽ cùng|và bây giờ|như vậy là)/i.test(s)) return "";
    if (s.length < 4) return "";
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return condenseBullet(s);
  }

  function isBackstageOrFillerHeading(heading) {
    const h = normalizeKey(heading);
    if (!h || h.length < 2) return true;
    return /^(stt|noi dung|note|ghi chu|on dinh|giai lao|nghi giai lao|thu don|setup|tong duyet|chuyen canh|ket|end)$/.test(h);
  }

  function prettifySectionHeading(rawHeading) {
    let h = String(rawHeading || "")
      .replace(/^\d+\s*[.)]\s*/, "")
      .replace(/^#+\s*/, "")
      .replace(/[:\-–—\s]+$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (/^v1$/i.test(h)) return "Vòng 1 · Thuyết trình";
    if (/^v2$/i.test(h)) return "Vòng 2 · Tranh biện";
    if (/^thể lệ v1$/i.test(h)) return "Thể lệ Vòng 1 · Thuyết trình";
    if (/^thể lệ v2$/i.test(h)) return "Thể lệ Vòng 2 · Tranh biện";
    if (/^kết quả v1$/i.test(h)) return "Kết quả Vòng 1 · Top 2 Chung kết";
    if (/^giới thiệu\s+khai mạc$/i.test(h)) return "Khai mạc & Giới thiệu chương trình";
    if (/^giới thiệu\s+bgk$/i.test(h)) return "Hội đồng Ban Giám khảo";
    if (/^giới thiệu\s+đội thi$/i.test(h)) return "Top Đội thi Chung kết";
    return h;
  }

  // Parse Google Docs copied 3-column MC table (`STT \t NỘI DUNG \t NOTE`) OR standard outline script
  function extractStructuredScript(rawScript, fallbackTitle) {
    const clean = String(rawScript || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
    if (!clean) return { title: fallbackTitle || "", subtitle: "", metaLine: "", sections: [], agendaItems: [] };

    const rawLines = clean.split("\n");
    let title = String(fallbackTitle || "").trim();
    let subtitle = "";
    let metaLine = "";
    const sections = [];

    const hasDocTable = /\n\s*STT\s*\n\s*\t\s*NỘI DUNG|\t\d+\.\s+\S/i.test(clean);
    const timeRangeRe = /^(\d{1,2}[:h]\d{0,2}\s*[-–—]\s*\d{1,2}[:h]\d{0,2})\s*[:\-–—]?\s*(.*)$/i;

    if (hasDocTable) {
      // Split header block (before STT table) vs table body
      const sttIdx = rawLines.findIndex((l) => /^\s*STT\s*$/i.test(l));
      const headLines = (sttIdx > 0 ? rawLines.slice(0, sttIdx) : rawLines.slice(0, 6)).map((l) => l.trim()).filter(Boolean);
      for (const hl of headLines) {
        if (/^(kịch bản|script|timeline|agenda)\s*[:\-]?$/i.test(hl)) continue;
        if (/^(sự kiện|chương trình|kịch bản)\s*[:\-]\s*(.+)/i.test(hl)) {
          const ex = hl.replace(/^(sự kiện|chương trình|kịch bản)\s*[:\-]\s*/i, "").trim();
          if (!title && ex) title = ex;
          continue;
        }
        if (/^(mc|host|diễn giả|speaker|btc)\s*[:\-]/i.test(hl)) {
          metaLine = metaLine ? `${metaLine} · ${hl}` : hl;
          continue;
        }
        if (/^(time\/place|time|thời gian|địa điểm|ngày)\s*[:\-]/i.test(hl)) {
          const val = hl.replace(/^(time\/place|time|thời gian|địa điểm|ngày)\s*[:\-]\s*/i, "").trim();
          subtitle = subtitle ? `${subtitle} · ${val}` : val;
          continue;
        }
        if (!title) title = hl;
      }

      // Walk table rows: in Google Docs txt/copy-paste, a new row's Col 1 starts with `\t<Title>` (or after an empty `\t` cell)
      const bodyStart = sttIdx >= 0 ? sttIdx + 1 : 0;
      let cur = null;
      let inCol1 = false;

      for (let i = bodyStart; i < rawLines.length; i++) {
        const raw = rawLines[i];
        const trimmed = raw.trim();
        if (!trimmed) continue;
        if (/^(NỘI DUNG|NOTE|GHI CHÚ|STT|THỜI GIAN|HOẠT ĐỘNG)$/i.test(trimmed)) continue;

        const startsWithTab = /^\t/.test(raw);
        const isNumberedSectionRow = startsWithTab && /^\d+\.\s+[^\d]/.test(trimmed) && trimmed.length <= 75;
        const isNamedSectionRow =
          startsWithTab &&
          !inCol1 &&
          !/^[-•*+–—]/.test(trimmed) &&
          trimmed.length <= 58 &&
          !/[.!?]$/.test(trimmed) &&
          /^(giải lao|công bố|trao giải|trao thưởng|tri ân|bế mạc|khai mạc|check-?in|minigame|giao lưu|chụp ảnh|phần|vòng|v\d)/i.test(trimmed);

        if (isNumberedSectionRow || isNamedSectionRow) {
          if (cur) sections.push(cur);
          cur = { heading: trimmed, timeTag: "", rawLines: [] };
          inCol1 = true;
          continue;
        }

        if (cur && inCol1) {
          // Still inside Column 1 (e.g., 2nd line of heading like "Khai mạc", or time range like "18h-18h10")
          if (startsWithTab) {
            // Reached Column 2 (NỘI DUNG)!
            inCol1 = false;
            cur.rawLines.push(trimmed);
          } else if (timeRangeRe.test(trimmed)) {
            const tm = trimmed.match(timeRangeRe);
            cur.timeTag = tm[1].trim();
            if (tm[2] && tm[2].trim()) cur.heading += " " + tm[2].trim();
          } else if (trimmed.length <= 42 && !/^[-•*+]/.test(trimmed) && !/[.!?]$/.test(trimmed)) {
            cur.heading += " " + trimmed;
          } else {
            inCol1 = false;
            cur.rawLines.push(trimmed);
          }
          continue;
        }

        if (cur) {
          cur.rawLines.push(trimmed);
        }
      }
      if (cur) sections.push(cur);
    } else {
      // Standard outline / Markdown / TSV spreadsheet copy-paste
      let cur = null;
      let expectingListItems = false;

      const isSectionHeading = (line, prevLine) => {
        if (!line) return false;
        if (/^#{1,3}\s+/.test(line)) return true;
        if (timeRangeRe.test(line)) return true;
        if (/^(slide|phần|mục|chương|phase|module|vòng)\s*[\dIVX]+[:.\s-]/i.test(line) && line.length <= 115) return true;
        if (/^[IVX]+\.\s+\S+/.test(line) && line.length <= 95) return true;
        // Top-level numbered heading ONLY when NOT inside an active inline enumeration (e.g., after "Thứ tự:" or "giới thiệu:")
        if (/^\d+[.)]\s+\S+/.test(line) && line.length <= 85 && !expectingListItems) {
          // If previous non-empty line was also a short numbered item without body, treat them as list items inside cur!
          if (cur && cur.rawLines.length > 0 && /^\d+[.)]/.test(prevLine || "")) return false;
          return true;
        }
        return false;
      };

      let prevNonEmpty = "";
      for (let i = 0; i < rawLines.length; i++) {
        const raw = rawLines[i];
        // Handle Google Sheets TSV row copy-paste: `18:00 - 18:30 \t Title \t Content \t Props`
        if (raw.includes("\t")) {
          const cols = raw.split("\t").map((c) => c.trim()).filter(Boolean);
          if (!cols.length || /^(stt|thời gian|hoạt động|nội dung|hậu cần|đạo cụ)$/i.test(cols[0])) continue;
          const tCol = cols.find((c) => timeRangeRe.test(c)) || "";
          const restCols = cols.filter((c) => c !== tCol && !/^\d+$/.test(c));
          if (restCols.length) {
            if (cur) sections.push(cur);
            cur = {
              heading: restCols[0],
              timeTag: tCol ? tCol.match(timeRangeRe)[1] : "",
              rawLines: restCols.slice(1, 2), // Keep audience detail col, drop backstage props/PIC cols
            };
            continue;
          }
        }

        const line = raw.trim();
        if (!line) {
          expectingListItems = false;
          continue;
        }

        // Metadata before first section
        if (!sections.length && !cur) {
          if (/^(sự kiện|chương trình|kịch bản)\s*[:\-]/i.test(line)) {
            const ex = line.replace(/^(sự kiện|chương trình|kịch bản)\s*[:\-]\s*/i, "").trim();
            if (!title && ex) title = ex;
            continue;
          }
          if (/^(thời gian|địa điểm|ngày|time\/place)\s*[:\-]/i.test(line)) {
            const val = line.replace(/^(thời gian|địa điểm|ngày|time\/place)\s*[:\-]\s*/i, "").trim();
            subtitle = subtitle ? `${subtitle} · ${val}` : val;
            continue;
          }
          if (/^(host|mc|diễn giả|speaker|trình bày|btc)\s*[:\-]/i.test(line)) {
            metaLine = line.replace(/^(host|mc|diễn giả|speaker|trình bày|btc)\s*[:\-]\s*/i, "").trim();
            continue;
          }
          if (!title && !isSectionHeading(line, prevNonEmpty)) {
            title = line.replace(/^#+\s*/, "").trim();
            prevNonEmpty = line;
            continue;
          }
        }

        if (isSectionHeading(line, prevNonEmpty)) {
          if (cur) sections.push(cur);
          const cleanHead = line.replace(/^#+\s*/, "").replace(/:$/, "").trim();
          const tm = cleanHead.match(timeRangeRe);
          cur = {
            heading: tm && tm[2] ? tm[2].trim() : cleanHead,
            timeTag: tm ? tm[1].trim() : "",
            rawLines: [],
          };
          expectingListItems = false;
        } else {
          if (!cur) cur = { heading: title || "Nội dung chính", timeTag: "", rawLines: [] };
          cur.rawLines.push(line);
          if (/:$/.test(line)) expectingListItems = true;
        }
        prevNonEmpty = line;
      }
      if (cur) sections.push(cur);
    }

    // Build clean agenda list & distilled audience bullets per section
    const agendaItems = [];
    const seenAgendaKeys = new Set();
    const curatedSections = [];
    const seenGlobalTeamRoster = new Set();

    sections.forEach((sec) => {
      const prettyHeading = prettifySectionHeading(sec.heading);
      const key = normalizeKey(prettyHeading);
      if (!key) return;

      // Record clean agenda milestones (avoid duplicate "Giải lao" etc.)
      if (!seenAgendaKeys.has(key) && !/^(stt|noi dung|note|thu don|setup)$/.test(key)) {
        seenAgendaKeys.add(key);
        agendaItems.push(sec.timeTag ? `${sec.timeTag} — ${prettyHeading}` : prettyHeading);
      }

      // Skip pure operational / break rows from generating empty standalone slides
      if (isBackstageOrFillerHeading(prettyHeading)) return;

      // Check if section contains a clean team/item roster OR judge/speaker list
      const rosterCandidates = [];
      const personCandidates = [];
      const points = [];
      const seenPts = new Set();

      sec.rawLines.forEach((ln) => {
        const teamParen = ln.match(/^\d+\s*\(([^()]{2,45})\)\s*$/);
        const teamNum = ln.match(/^\d+\s*[.)]\s*([^.!?\n]{2,42})$/);
        if (teamParen) {
          rosterCandidates.push(teamParen[1].trim());
          return;
        }
        if (teamNum && !/giới thiệu|trân trọng|chủ nhiệm|trưởng ban|phút|vòng/i.test(teamNum[1])) {
          rosterCandidates.push(teamNum[1].trim());
          return;
        }
        const cleaned = cleanSpokenMcLine(ln);
        if (!cleaned) return;
        if (cleaned.startsWith("__PERSON__:")) {
          const pName = cleaned.slice("__PERSON__:".length);
          if (!personCandidates.some((x) => normalizeKey(x) === normalizeKey(pName))) personCandidates.push(pName);
          return;
        }
        const pk = normalizeKey(cleaned);
        if (!pk || seenPts.has(pk)) return;
        seenPts.add(pk);
        points.push(cleaned);
      });

      // Deduplicate repeated team rosters (e.g., team list appearing in Intro, Rules V1, and Pitching)
      let uniqueRoster = [];
      if (rosterCandidates.length >= 3) {
        const rosterSig = rosterCandidates.map(normalizeKey).sort().join("|");
        if (!seenGlobalTeamRoster.has(rosterSig)) {
          seenGlobalTeamRoster.add(rosterSig);
          uniqueRoster = Array.from(new Set(rosterCandidates));
        }
      }

      // If this is a milestone/ceremony slide (Kết quả / Trao giải / Vinh danh) whose MC lines were pure stage cues,
      // generate a crisp celebratory slide instead of dumping MC chatter or dropping the climax!
      const isAnnouncementMilestone = /kết quả|trao giải|vinh danh|quán quân|tri ân/i.test(prettyHeading);
      let finalBullets = personCandidates.length >= 2 ? personCandidates : uniqueRoster.length >= 3 ? uniqueRoster : points;
      let isCelebrationBanner = false;
      if (!finalBullets.length && isAnnouncementMilestone) {
        isCelebrationBanner = true;
      }
      if (!finalBullets.length && !isCelebrationBanner) return;

      curatedSections.push({
        heading: prettyHeading,
        timeTag: sec.timeTag || "",
        isRoster: uniqueRoster.length >= 3,
        isPeople: personCandidates.length >= 2,
        isCelebrationBanner,
        bullets: finalBullets.slice(0, 12),
        rawNotes: sec.rawLines.slice(0, 2).join(" ").slice(0, 180),
      });
    });

    // Merge consecutive sections that have identical or near-identical normalized titles
    const merged = [];
    curatedSections.forEach((sec) => {
      const k = normalizeKey(sec.heading);
      const existing = merged.find((m) => normalizeKey(m.heading) === k);
      if (existing) {
        sec.bullets.forEach((b) => {
          if (!existing.bullets.some((eb) => normalizeKey(eb) === normalizeKey(b)) && existing.bullets.length < 12) {
            existing.bullets.push(b);
          }
        });
      } else {
        merged.push(sec);
      }
    });

    if (!title) title = (merged[0] && merged[0].heading) || "GDG on Campus · HUST";
    if (!subtitle) subtitle = "GDG on Campus · Hanoi University of Science and Technology";
    if (!metaLine) metaLine = "GDG on Campus · HUST — PR & Operation Team";

    return { title, subtitle, metaLine, sections: merged, agendaItems: agendaItems.slice(0, 6) };
  }

  // Deeply break dense paragraphs/bullets into bite-sized focused sub-slides (2-4 concise points per slide)
  function splitDenseSections(sections) {
    const out = [];
    sections.forEach((sec) => {
      if (!sec) return;
      if (sec.isCelebrationBanner || sec.isRoster || sec.isPeople) {
        out.push({ ...sec, bullets: (sec.bullets || []).slice(0, 6) });
        return;
      }

      // Break long prose lines (> 135 chars) into crisp individual points
      const expandedBullets = [];
      (sec.bullets || []).forEach((raw) => {
        const clean = String(raw || "").trim();
        if (!clean) return;
        if (clean.length > 135 && /[.;]\s+/.test(clean)) {
          clean
            .split(/(?<=[.;])\s+/)
            .map((p) => p.replace(/[.;]\s*$/, "").trim())
            .filter((p) => p.length >= 12)
            .forEach((p) => expandedBullets.push(p));
        } else {
          expandedBullets.push(clean);
        }
      });

      // Split dense sections (>= 5 points, or 4 long points) into 2 focused slides with distinct titles
      const avgLen = expandedBullets.length
        ? expandedBullets.reduce((a, b) => a + b.length, 0) / expandedBullets.length
        : 0;
      if (expandedBullets.length >= 5 || (expandedBullets.length === 4 && avgLen > 78)) {
        const mid = Math.ceil(expandedBullets.length / 2);
        const firstHalf = expandedBullets.slice(0, mid);
        const secondHalf = expandedBullets.slice(mid, mid + 4);
        out.push({
          ...sec,
          bullets: firstHalf.slice(0, 4),
          subIndex: 0,
        });
        if (secondHalf.length) {
          const secondTopic = extractShortLabel(secondHalf[0]);
          const cleanTopic = secondTopic && !/[…\.]{2}|^\d+\s*phút/i.test(secondTopic) ? secondTopic : "";
          const suffix =
            cleanTopic &&
            cleanTopic.length >= 4 &&
            cleanTopic.length <= 28 &&
            normalizeKey(cleanTopic) !== normalizeKey(sec.heading)
              ? cleanTopic
              : "Chi tiết & Lưu ý";
          out.push({
            ...sec,
            heading: `${sec.heading} · ${suffix}`,
            bullets: secondHalf,
            subIndex: 1,
          });
        }
      } else {
        out.push({ ...sec, bullets: expandedBullets.slice(0, 4) });
      }
    });
    return out;
  }

  // Deep prompt analyzer: expands short 1-5 line user prompts into a rich, structured multi-layout club deck
  function expandShortPromptToSections(rawScript, title, subtitle, existingSections) {
    const raw = String(rawScript || "").trim();
    const strippedRaw = String(title || raw.split("\n")[0] || "")
      .replace(/^(hãy\s+|giúp\s+tôi\s+|mình\s+muốn\s+)?(làm|tạo|viết|thiết kế|dựng)\s+(giúp\s+)?(một\s+|1\s+)?(bộ\s+)?slide(\s+(cho|về|giới thiệu))?\s*/i, "")
      .trim();
    // Extract concise cover title & optional date/place metadata from a single-sentence prompt
    const datePlaceMatch = strippedRaw.match(/\b((?:ngày|hôm|lúc)\s+\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?(?:\s+(?:tại|ở)\s+[^,;.\n]+)?)/i);
    const extractedSubtitle =
      subtitle && !/Hanoi University of Science/i.test(subtitle)
        ? subtitle
        : datePlaceMatch
        ? datePlaceMatch[1].replace(/\s+(?:gồm|bao gồm|với các).*$/i, "").trim()
        : "";
    const cleanedTitle =
      strippedRaw
        .replace(/\s+(?:ngày|hôm|lúc)\s+\d{1,2}[\/.-]\d{1,2}.*$/i, "")
        .replace(/\s+(?:gồm|bao gồm|với các nội dung|với nội dung|về các|cho sinh viên).*$/i, "")
        .replace(/[.,;:\-]+$/, "")
        .trim()
        .slice(0, 68) || "GDG on Campus · HUST";
    const lower = `${cleanedTitle} ${raw}`.toLowerCase();

    // Extract concrete topic phrases mentioned in the user's prompt
    const seedPoints = [];
    const seen = new Set();
    const pushPoint = (txt) => {
      const clean = String(txt || "")
        .replace(/^[-•*▪︎+\d.)\s]+/, "")
        .replace(/^(làm|tạo|viết|thiết kế|dựng)\s+(bộ\s+)?slide(\s+(cho|về|giới thiệu))?\s*/i, "")
        .replace(/\s+/g, " ")
        .trim();
      const k = normalizeKey(clean);
      if (clean.length < 6 || clean.length > 130 || !k || seen.has(k) || k === normalizeKey(cleanedTitle)) return;
      seen.add(k);
      seedPoints.push(clean.charAt(0).toUpperCase() + clean.slice(1));
    };

    existingSections.forEach((s) => {
      pushPoint(s.heading);
      (s.bullets || []).forEach(pushPoint);
    });
    raw
      .split(/[\n.!?;]+/)
      .forEach((seg) => {
        if (/(?:gồm|bao gồm|với các nội dung|chủ đề|phần chính)\s*[:\-]?/i.test(seg)) {
          const after = seg.replace(/^.*?(?:gồm|bao gồm|với các nội dung|chủ đề|phần chính)\s*[:\-]?\s*/i, "");
          after.split(/\s*(?:,|\/|\bvà\b)\s*/i).forEach(pushPoint);
        } else if (seg.includes(",") && seg.split(",").length >= 3) {
          seg.split(/\s*(?:,|\bvà\b)\s*/i).forEach(pushPoint);
        } else {
          pushPoint(seg);
        }
      });

    const isTech = /ai|gemini|cloud|code|dev|workshop|codelab|hackathon|agent|web|app|android|flutter|kỹ thuật|công nghệ|product/i.test(lower);
    const isRecruit = /tuyển|member|thành viên|gen\s*\d|ứng tuyển|phỏng vấn|clb|mảng/i.test(lower);
    const isHackathon = /hackathon|demo day|cuộc thi|đội thi|vòng|pitching|giải thưởng/i.test(lower);

    const topics = seedPoints.slice(0, 6);
    const t0 = topics[0] || `Giới thiệu toàn cảnh & mục tiêu của ${cleanedTitle}`;
    const t1 = topics[1] || (isTech ? "Thực hành trực tiếp cùng công nghệ mới từ Google Developers" : "Hoạt động tương tác, thảo luận và kết nối thực tế");
    const t2 = topics[2] || (isRecruit ? "Lộ trình phát triển kỹ năng & dự án thật tại GDG-HUST" : "Chia sẻ kinh nghiệm thực chiến từ mentor & diễn giả");
    const t3 = topics[3] || "Mở rộng mạng lưới cộng đồng sinh viên công nghệ Bách Khoa";

    const expanded = [
      {
        heading: "Bối cảnh & Mục tiêu chương trình",
        timeTag: "MỞ ĐẦU",
        preferredLayout: "split_color",
        callout: cleanedTitle,
        bullets: [
          t0,
          subtitle && !/Hanoi University of Science/i.test(subtitle) ? `Thông tin chính: ${subtitle}` : "Dành cho cộng đồng sinh viên ĐHBK Hà Nội yêu thích công nghệ",
          "Tạo không gian học hỏi cởi mở, ứng dụng nhanh vào thực tế",
        ],
      },
      {
        heading: "3 Trọng tâm nổi bật",
        timeTag: "NỘI DUNG",
        preferredLayout: "columns",
        bullets: [
          `Trọng tâm 1: ${t0}`,
          `Trọng tâm 2: ${t1}`,
          `Trọng tâm 3: ${t2}`,
        ],
      },
      {
        heading: isHackathon ? "Lộ trình các vòng thi" : isRecruit ? "Quy trình gia nhập CLB" : "Lộ trình trải nghiệm sự kiện",
        timeTag: "TIMELINE",
        preferredLayout: "timeline",
        bullets: isHackathon
          ? ["Check-in & Khai mạc", "Thuyết trình & Demo sản phẩm", "Ban Giám khảo phản biện", "Công bố kết quả & Trao giải"]
          : isRecruit
          ? ["Mở đơn đăng ký trực tuyến", "Đánh giá hồ sơ & Bài test nhỏ", "Phỏng vấn trực tiếp cùng Lead", "Chào đón Tân thành viên Gen mới"]
          : ["Check-in & Kết nối cộng đồng", "Keynote chia sẻ kiến thức nền tảng", "Thực hành chuyên sâu & Case study", "Q&A, Minigame & Chụp ảnh kỷ niệm"],
      },
      {
        heading: isTech ? "Điểm nhấn Công nghệ & Thực hành" : "Hoạt động chuyên sâu & Tương tác",
        timeTag: isTech ? "TECH STACK" : "HIGHLIGHT",
        preferredLayout: isTech ? "dark_tech" : "framed_card",
        callout: isTech ? "HANDS-ON · LIVE" : "GDG-HUST",
        bullets: [
          t1,
          t2,
          t3,
          isTech ? "Hỗ trợ trực tiếp 1-1 từ đội ngũ Developer & Mentor CLB" : "Trao đổi trực tiếp, giải đáp mọi thắc mắc ngay tại hội trường",
        ],
      },
      {
        heading: isRecruit ? "Các mảng hoạt động tại GDG-HUST" : "Giá trị & Quyền lợi người tham gia",
        timeTag: "QUYỀN LỢI",
        preferredLayout: "pills_split",
        bullets: isRecruit
          ? [
              "Developer: Web, Mobile, AI/ML & Workshop kỹ thuật",
              "Operation: Tổ chức sự kiện, Đối ngoại & Nhân sự",
              "Marcom & PR: Truyền thông, Design & Media CLB",
              "Cơ hội kết nối trực tiếp hệ sinh thái Google Developers",
            ]
          : [
              "Nắm vững tư duy & kiến thức cập nhật ngay trong buổi học",
              "Nhận tài liệu độc quyền và bộ tài nguyên thực hành từ CLB",
              "Kết nối cùng mentor, diễn giả và cộng đồng sinh viên HUST",
              "Cơ hội nhận quà tặng swag & chứng nhận tham gia từ GDG-HUST",
            ],
      },
      {
        heading: "Quy mô & Dấu ấn cộng đồng",
        timeTag: "IMPACT",
        preferredLayout: "stat",
        statValue: isHackathon ? "100%" : "500+",
        bullets: [
          isHackathon ? "100% sản phẩm demo chạy thực tế ngay trên sân khấu" : "500+ sinh viên Bách Khoa kết nối cùng mạng lưới GDG on Campus HUST",
          "Lan tỏa tinh thần học hỏi, sáng tạo và sẻ chia công nghệ bền vững",
        ],
      },
      {
        heading: "Thông điệp đồng hành",
        timeTag: "KEY MESSAGE",
        preferredLayout: "quote",
        quoteText: `Cùng nhau học hỏi, kiến tạo và bứt phá tại ${cleanedTitle}!`,
        bullets: [],
      },
    ];

    return {
      cleanedTitle,
      extractedSubtitle,
      sections: expanded,
      agendaItems: expanded.slice(0, 5).map((s) => s.heading),
    };
  }

  // Strict final deduplication & diversity guard (runs on BOTH local engine AND Gemini output!)
  const LAYOUT_SURFACE = {
    cover: "framed",
    closing: "framed",
    section: "color",
    hero_pillars: "color",
    split_color: "color",
    framed_card: "framed",
    framed_projects: "framed",
    dark_tech: "dark",
    dark_timeline: "dark",
    bar_chart_stat: "light",
    dept_cards: "light",
    action_qr: "light",
    agenda: "light",
    columns: "light",
    timeline: "light",
    roster_grid: "light",
    stat: "light",
    pills_split: "light",
    pillars: "light",
    quote: "light",
    question: "framed",
    content: "light",
  };

  function dedupeAndPolishDeck(rawSlides) {
    const out = [];
    const seenTitleLayout = new Set();
    rawSlides.forEach((sl) => {
      if (!sl) return;
      const cleanTitle = String(sl.title || "").replace(/[…\.]{4,}|_{3,}/g, "").trim();
      if (!cleanTitle) return;
      const cleanBullets = Array.isArray(sl.bullets)
        ? Array.from(
            new Set(
              sl.bullets
                .map((b) => String(b || "").replace(/[…\.]{4,}|_{3,}/g, "").trim())
                .filter((b) => b.length >= 2)
            )
          ).slice(0, 6)
        : [];
      const tKey = normalizeKey(cleanTitle);
      // Never allow two slides with the exact same title (eliminates redundant Section + Content pairs!)
      if (tKey && seenTitleLayout.has(tKey) && sl.layout !== "cover" && sl.layout !== "closing") {
        const prev = out.find((x) => normalizeKey(x.title) === tKey);
        if (
          prev &&
          prev.layout !== "cover" &&
          prev.layout !== "closing" &&
          cleanBullets.length &&
          (!prev.bullets || !prev.bullets.length)
        ) {
          prev.layout = sl.layout;
          prev.bullets = cleanBullets;
          prev.elementId = sl.elementId || prev.elementId;
        }
        return;
      }
      if (tKey) seenTitleLayout.add(tKey);
      out.push({ ...sl, title: cleanTitle, bullets: cleanBullets });
    });

    // Post-pass visual rhythm polish: never let two adjacent body slides repeat the exact same layout or accent!
    const swapPool = ["split_color", "columns", "framed_card", "timeline", "dark_tech", "pills_split", "content"];
    for (let i = 1; i < out.length - 1; i++) {
      const prev = out[i - 1];
      const cur = out[i];
      if (cur.layout !== "cover" && cur.layout !== "closing" && cur.layout === prev.layout) {
        if (!cur.bullets || !cur.bullets.length) {
          cur.layout = prev.layout === "quote" ? "question" : "quote";
        } else {
          const alt = swapPool.find((l) => l !== prev.layout && l !== out[i + 1]?.layout && (l !== "columns" || cur.bullets.length >= 2));
          if (alt) cur.layout = alt;
        }
      }
      if (cur.accent === prev.accent) {
        const nextAcc = ACCENT_ORDER[(ACCENT_ORDER.indexOf(prev.accent) + 1) % 4];
        cur.accent = nextAcc;
      }
    }
    return out;
  }

  // ---------- 1c. Magazine-Grade Rich Structure Parser (SLIDE N: scripts, data charts, nested dept cards, project tables, dark timelines, QR slides) ----------
  function parseRichSlideBlueprint(rawScript, fallbackTitle, tpl) {
    const raw = String(rawScript || "").replace(/\r\n/g, "\n").trim();
    if (!raw) return null;
    const rawLines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    const slideHeaderRe = /^SLIDE\s*(\d+)\s*[:.\-–—]\s*(.+)$/i;
    const slideMatches = rawLines.filter((l) => slideHeaderRe.test(l));
    if (slideMatches.length < 2) return null;

    // 1. Parse preamble + explicit SLIDE N blocks
    let docTitle = fallbackTitle ? String(fallbackTitle).trim() : "";
    let docDuration = "";
    const blocks = [];
    let curBlock = null;

    rawLines.forEach((line) => {
      // Skip author layout hint lines like "(Gợi ý bố cục: ...)"
      if (/^\(\s*gợi ý/i.test(line)) return;
      const sm = line.match(slideHeaderRe);
      if (sm) {
        if (curBlock) blocks.push(curBlock);
        curBlock = { num: Number(sm[1]), heading: sm[2].trim(), lines: [] };
        return;
      }
      if (!curBlock) {
        if (/^(thời lượng|thời gian|địa điểm)\s*[:\-]/i.test(line)) {
          const val = line.replace(/^(thời lượng(\s+dự kiến)?|thời gian|địa điểm)\s*[:\-]\s*/i, "").trim();
          docDuration = docDuration ? `${docDuration} · ${val}` : val;
        } else if (!docTitle) {
          docTitle = line.replace(/^nội dung slide\s*/i, "").trim();
        }
      } else {
        curBlock.lines.push(line);
      }
    });
    if (curBlock) blocks.push(curBlock);
    if (!blocks.length) return null;

    const slides = [];
    const coverAccent = tpl.coverAccent || "red";

    // Helper: split numbered sub-parts ("1. ...:" / "2. ...:") inside a dense SLIDE block
    const splitSubParts = (block) => {
      const subs = [];
      let curSub = null;
      block.lines.forEach((ln) => {
        const m = ln.match(/^(\d+)\.\s+(.+)$/);
        if (m && m[2].length >= 8 && m[2].length <= 105) {
          if (curSub) subs.push(curSub);
          curSub = { heading: m[2].replace(/:$/, "").trim(), lines: [] };
        } else {
          if (!curSub) curSub = { heading: block.heading, lines: [] };
          curSub.lines.push(ln);
        }
      });
      if (curSub) subs.push(curSub);
      return subs;
    };

    // Helper A: Detect Stat + Proportional Horizontal Bar Chart (`bar_chart_stat`)
    const tryBuildBarChart = (heading, lines, kicker) => {
      const pctLines = [];
      lines.forEach((ln) => {
        const m = ln.match(/^([^:–—-]{2,36})\s*[:–—-]\s*(\d[\d.,]*\s*[^()]*\(\s*~?(\d+(?:[.,]\d+)?)\s*%\s*\))$/);
        if (m && !/tổng số|tỷ lệ|cơ cấu|khóa/i.test(m[1])) {
          const pctNum = parseFloat(m[3].replace(",", ".")) / 100;
          pctLines.push({ label: m[1].trim(), valueText: m[2].trim(), pct: pctNum });
        }
      });
      if (pctLines.length < 2) return null;

      const joined = lines.join(" ");
      const totalM = joined.match(/tổng(?:\s+số)?[^:\d]{0,25}[:\s]*(\d[\d.,]*)\s*([a-zA-ZÀ-ỹ]+)?/i);
      const rateM = joined.match(/tỷ lệ[^()]{0,30}(~?\s*\d+(?:[.,]\d+)?\s*%)/i);
      const statNum = totalM ? totalM[1] : String(pctLines.length);
      const statLabel = totalM && totalM[2] ? `${totalM[2].toUpperCase()} ĐĂNG KÝ` : "TỔNG SỐ LIỆU";
      const statSub = rateM ? `Tỷ lệ chọn lọc ${rateM[1].replace(/\s+/g, "")}` : "";

      // Extract cohort / secondary comparison callout (e.g. Khóa 2008: 285 (~73,6%), Khóa 2007: 83)
      const calloutItems = [];
      let calloutTitle = "";
      const cohortLine = lines.find((l) => /cơ cấu|khóa|so sánh|nổi bật/i.test(l));
      if (cohortLine) {
        calloutTitle = cohortLine.includes(":") ? cohortLine.split(":")[0].trim() : "CƠ CẤU NỔI BẬT";
        const k2008 = cohortLine.match(/khóa\s*(\d{4})[^0-9]{0,28}(\d+)\s*(?:đơn)?\s*(\(~?\d+(?:[.,]\d+)?%\))?/i);
        const k2007 = cohortLine.match(/tiếp theo[^0-9]{0,24}khóa\s*(\d{4})[^0-9]{0,10}(\d+)/i);
        if (k2008) calloutItems.push({ value: `${k2008[2]} đơn ${k2008[3] || ""}`.trim(), label: `Khóa ${k2008[1]} · Chiếm áp đảo` });
        if (k2007) calloutItems.push({ value: `${k2007[2]} đơn`, label: `Khóa ${k2007[1]} · Tiếp theo` });
      }

      const barCols = ["#4285F4", "#34A853", "#EA4335", "#FBBC04"];
      return {
        layout: "bar_chart_stat",
        accent: "blue",
        kicker,
        title: heading,
        subtitle: statSub,
        statNum,
        statLabel,
        statSub,
        chartTitle: `Phân bổ ${statNum} ${totalM && totalM[2] ? totalM[2] : "mục"} theo nhóm`,
        bars: pctLines.slice(0, 4).map((b, i) => ({ ...b, color: barCols[i % 4] })),
        calloutTitle,
        calloutItems,
        bullets: pctLines.map((b) => `${b.label}: ${b.valueText}`),
        elementId: "sticker_presenter",
        notes: "Slide biểu đồ số liệu chuẩn Master Template GDG-HUST.",
      };
    };

    // Helper B: Detect Nested Group / Department Breakdown (`dept_cards`)
    const tryBuildDeptCards = (heading, lines, kicker) => {
      const groups = [];
      let curG = null;
      const gCols = ["#4285F4", "#EA4335", "#34A853"];
      lines.forEach((ln) => {
        const gm = ln.match(/^((?:Ban|Mảng|Nhóm|Team)\s+[^–—:-]{2,32})\s*[–—:-]\s*(\d+)\s*[^()]*(\(\s*\d+(?:[.,]\d+)?\s*%\s*\))?\s*:?$/i);
        if (gm) {
          if (curG) groups.push(curG);
          curG = {
            name: gm[1].trim(),
            count: gm[2].trim(),
            pct: gm[3] ? gm[3].replace(/[()]/g, "").trim() : "",
            color: gCols[groups.length % 3],
            subs: [],
          };
          return;
        }
        const sm = ln.match(/^([^:]{2,36})\s*:\s*(\d[\d.,]*(?:\s*[a-zA-ZÀ-ỹ]+)?)$/);
        if (sm && curG) {
          const val = /^\d+$/.test(sm[2].trim()) ? `${sm[2].trim()} thành viên` : sm[2].trim();
          curG.subs.push([sm[1].trim(), val]);
        }
      });
      if (curG) groups.push(curG);
      if (groups.length < 2) return null;

      return {
        layout: "dept_cards",
        accent: "green",
        kicker,
        title: heading,
        subtitle: "",
        groups: groups.slice(0, 3),
        bullets: groups.map((g) => `${g.name}: ${g.count}${g.pct ? ` (${g.pct})` : ""}`),
        elementId: "sticker_growth",
        notes: "Slide phân bổ cơ cấu các ban chuẩn 3 cột GDG-HUST.",
      };
    };

    // Helper C: Detect Multi-line Project Table (`framed_projects`) + nested milestone spinoff (`dark_timeline`)
    const tryBuildProjectsAndTimeline = (heading, lines, kicker) => {
      // Strip table header lines ("Dự án / Cuộc thi", "Thời gian chính", "Mục tiêu & Quy mô triển khai")
      const cleanLines = lines.filter((l) => !/^(dự án\s*\/\s*cuộc thi|thời gian chính|mục tiêu\s*&\s*quy mô|hạng mục|ghi chú)$/i.test(l));
      const dateLineRe = /^(đầu\s+tháng|cuối\s+tháng|tháng\s+\d|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?(?:\s*[–—-]\s*\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)?)/i;

      const projects = [];
      let curP = null;
      for (let i = 0; i < cleanLines.length; i++) {
        const ln = cleanLines[i];
        const nextLn = cleanLines[i + 1] || "";
        // Detect a project entry: title line followed immediately by a date/time line!
        if (!/^[•\-*]/.test(ln) && ln.length <= 55 && dateLineRe.test(nextLn)) {
          if (curP) projects.push(curP);
          curP = { title: ln, tag: nextLn, descLines: [], milestones: [] };
          i++; // skip date line
          continue;
        }
        if (curP) {
          const ms = ln.match(/^[•\-*]\s*([^:]{4,28})\s*:\s*(.+)$/);
          if (ms && /\d{1,2}\/\d{1,2}/.test(ms[1])) {
            curP.milestones.push({ date: ms[1].trim(), text: ms[2].trim() });
          } else {
            curP.descLines.push(ln.replace(/^[•\-*]\s*/, ""));
          }
        }
      }
      if (curP) projects.push(curP);
      if (projects.length < 2) return null;

      const out = [];
      const pCols = ["#4285F4", "#EA4335", "#34A853"];
      let milestoneProject = null;
      const cards = projects.slice(0, 3).map((p, idxP) => {
        if (p.milestones.length >= 2) milestoneProject = p;
        const fullDesc = p.descLines.join(" ").replace(/:$/, ".").trim();
        const parenM = fullDesc.match(/\(([^()]{10,85})\)/);
        const foot = p.milestones.length >= 2
          ? "Xem lộ trình chi tiết ở slide sau →"
          : parenM
          ? parenM[1]
          : "";
        const cleanDesc = parenM ? fullDesc.replace(parenM[0], "").replace(/\s+\./g, ".").trim() : fullDesc;
        return {
          tag: p.tag,
          title: p.title,
          desc: cleanDesc,
          foot,
          color: pCols[idxP % 3],
        };
      });

      out.push({
        layout: "framed_projects",
        accent: "yellow",
        kicker,
        title: heading,
        subtitle: "",
        cards,
        bullets: cards.map((c) => `${c.title} (${c.tag})`),
        elementId: "sticker_coder",
        notes: "Slide tổng hợp các dự án trọng điểm chuẩn khung vàng GDG-HUST.",
      });

      // Automatically spin off a sleek Dark Carbon Timeline slide for any project with 2+ round milestones!
      if (milestoneProject) {
        const sCols = ["#4285F4", "#FBBC04", "#34A853", "#EA4335"];
        const steps = milestoneProject.milestones.slice(0, 4).map((m, si) => {
          const parts = m.text.split(/\s*[&;]\s+/);
          const headM = m.text.match(/^([^(:;]{4,36})/);
          const sTitle = headM ? headM[1].trim() : `Chặng 0${si + 1}`;
          const rest = m.text.slice(sTitle.length).replace(/^[\s(:;-]+/, "").replace(/\)$/, "").trim();
          const bList = rest ? rest.split(/\s*[;&]\s+/).map((x) => x.replace(/^[()\s]+|[()\s]+$/g, "").trim()).filter(Boolean) : [m.text];
          return {
            date: m.date,
            title: sTitle,
            bullets: bList.length ? bList.slice(0, 2) : parts.slice(0, 2),
            color: sCols[si % 4],
          };
        });
        out.push({
          layout: "dark_timeline",
          accent: "blue",
          kicker: `${milestoneProject.title.toUpperCase()} · ${milestoneProject.tag}`,
          title: `Lộ trình ${milestoneProject.title}`,
          subtitle: "PRODUCT & TEAMWORK",
          steps,
          bullets: steps.map((s) => `${s.date}: ${s.title}`),
          elementId: "sticker_laptop",
          notes: "Slide lộ trình Dark Tech #202124 chuẩn Master Template.",
        });
      }
      return out;
    };

    // Helper D: Detect Flagship Hero + 3 Role Pillars (`hero_pillars`)
    const tryBuildHeroPillars = (heading, lines, kicker) => {
      const joined = lines.join(" ");
      const has3Teams = /(dev|kỹ thuật)/i.test(joined) && /(marcom|truyền thông)/i.test(joined) && /(operation|vận hành|đối ngoại)/i.test(joined);
      const flagshipLine = lines.find((l) => /sự kiện lớn|hackathon|trọng tâm/i.test(l));
      if (!has3Teams || !flagshipLine) return null;

      const heroTitle = flagshipLine.includes(":") ? flagshipLine.split(":").slice(1).join(":").trim() : flagshipLine;
      const timeLine = lines.find((l) => /thời gian|tháng/i.test(l) && l !== flagshipLine) || "";
      const roleLine = lines.find((l) => /vai trò|nòng cốt|phối hợp/i.test(l)) || "";
      const cards = [
        { tag: "DEVELOPER", title: "Mảng Kỹ thuật", desc: "Phát triển nền tảng kỹ thuật, cố vấn đề bài & đảm bảo trải nghiệm thi đấu.", color: "#4285F4" },
        { tag: "MARCOM", title: "Mảng Truyền thông", desc: "Chiến dịch phủ sóng thương hiệu, sản xuất nội dung, hình ảnh & ấn phẩm.", color: "#FBBC04" },
        { tag: "OPERATION", title: "Vận hành & Đối ngoại", desc: "Điều phối sự kiện, kết nối đối tác – nhà tài trợ, diễn giả & nhân sự.", color: "#34A853" },
      ];
      return {
        layout: "hero_pillars",
        accent: "red",
        kicker: heading.toUpperCase(),
        title: heroTitle || heading,
        subtitle: timeLine.replace(/^thời gian(?:\s+triển khai)?\s*[:\-]\s*/i, "").trim(),
        leadCopy: roleLine.replace(/^vai trò[^:]*:\s*/i, "").trim(),
        cards,
        bullets: cards.map((c) => `${c.tag}: ${c.title}`),
        elementId: "sticker_idea",
        notes: "Slide sự kiện trọng tâm full-bleed đỏ chuẩn Master Template.",
      };
    };

    // Helper E: Detect Action + QR Slide (`action_qr`)
    const tryBuildActionQr = (heading, lines, kicker) => {
      const joined = lines.join(" ");
      if (!/(mã\s*qr|vote|bình chọn|đồng phục|link\s+form)/i.test(joined)) return null;
      const schedLine = lines.find((l) => /thời gian|dự kiến|\d{1,2}\/\d{1,2}/i.test(l)) || "";
      const noteLine = lines.find((l) => /chốt lịch|chốt khung giờ|kết quả vote/i.test(l)) || "";
      const acts = lines
        .filter((l) => l !== schedLine && l !== noteLine && !/^hành động/i.test(l))
        .map((l) => l.replace(/^[-•*]\s*/, "").trim())
        .filter((l) => l.length >= 6);
      return {
        layout: "action_qr",
        accent: "blue",
        kicker,
        title: heading,
        subtitle: schedLine.replace(/^thời gian(?:\s+dự kiến)?\s*[:\-]\s*/i, "").trim(),
        scheduleTitle: schedLine.replace(/^thời gian(?:\s+dự kiến)?\s*[:\-]\s*/i, "").trim() || "Theo thông báo BTC",
        scheduleNote: noteLine.replace(/^cách thức(?:\s+chốt lịch)?\s*[:\-]\s*/i, "").trim(),
        qrCaption: "Chèn mã QR vote lịch & đăng ký tại đây",
        bullets: acts.length ? acts.slice(0, 3) : ["Quét mã QR bình chọn ngay sau chương trình", "Q&A trực tiếp cùng Ban Điều Hành"],
        elementId: "b1_blue",
        notes: "Slide hành động kèm khung QR chuẩn GDG-HUST.",
      };
    };

    // 2. Build Slide 1 (Cover) from first block if it's a cover block, else preamble
    let startIdx = 0;
    let coverTitle = docTitle || "GDG on Campus · HUST";
    let coverSub = docDuration || "GDG on Campus · Hanoi University of Science and Technology";
    if (/bìa|cover|chào mừng|welcome/i.test(blocks[0].heading)) {
      const tLine = blocks[0].lines.find((l) => /^tiêu đề/i.test(l));
      const cLine = blocks[0].lines.find((l) => /^nội dung/i.test(l));
      if (tLine) coverTitle = tLine.replace(/^tiêu đề(?:\s+chính)?\s*[:\-]\s*/i, "").trim();
      if (cLine) coverSub = cLine.replace(/^nội dung\s*[:\-]\s*/i, "").trim();
      startIdx = 1;
    }

    slides.push({
      layout: "cover",
      accent: coverAccent,
      kicker: docDuration ? `GDG ON CAMPUS · HUST · ${docDuration}` : "GDG ON CAMPUS · HUST",
      title: tpl.masterStyle ? coverTitle : coverTitle.toUpperCase(),
      subtitle: coverSub,
      bullets: [],
      elementId: "sticker_highfive",
      notes: "Slide bìa chính thức chuẩn khung GDG-HUST.",
    });

    // 3. Build Slide 2 (Agenda) from remaining top-level SLIDE blocks
    const bodyBlocks = blocks.slice(startIdx);
    if (bodyBlocks.length >= 2) {
      slides.push({
        layout: "agenda",
        accent: "green",
        kicker: docDuration || "NỘI DUNG CHƯƠNG TRÌNH",
        title: "AGENDA",
        subtitle: `${bodyBlocks.length} phần chính`,
        bullets: bodyBlocks.slice(0, 6).map((b) => prettifySectionHeading(b.heading)),
        elementId: "sandglass",
        notes: "Tổng quan lịch trình chuẩn lưới Icon 4 màu Google.",
      });
    }

    // 4. Process each SLIDE block deeply into bespoke rich slides!
    const fallbackLayouts = ["split_color", "columns", "framed_card", "timeline", "dark_tech", "pills_split"];
    let fbIdx = 0;

    bodyBlocks.forEach((blk, bIdx) => {
      const prettyBlk = prettifySectionHeading(blk.heading);
      const kicker = `PHẦN 0${bIdx + 1} · ${prettyBlk.slice(0, 28).toUpperCase()}`;
      const subParts = splitSubParts(blk);
      const blockGenerated = [];

      subParts.forEach((sp) => {
        const spHeading = prettifySectionHeading(sp.heading);
        const barSlide = tryBuildBarChart(spHeading, sp.lines, kicker);
        if (barSlide) {
          blockGenerated.push(barSlide);
          return;
        }
        const deptSlide = tryBuildDeptCards(spHeading, sp.lines, kicker);
        if (deptSlide) {
          blockGenerated.push(deptSlide);
          return;
        }
        const projSlides = tryBuildProjectsAndTimeline(spHeading, sp.lines, kicker);
        if (projSlides) {
          projSlides.forEach((ps) => blockGenerated.push(ps));
          return;
        }
        const heroSlide = tryBuildHeroPillars(spHeading, sp.lines, kicker);
        if (heroSlide) {
          blockGenerated.push(heroSlide);
          return;
        }
        const qrSlide = tryBuildActionQr(spHeading, sp.lines, kicker);
        if (qrSlide) {
          blockGenerated.push(qrSlide);
          return;
        }

        // Date-tagged bonding / activity list -> Split Half-Color (White + Solid Green)!
        const cleanPts = sp.lines.map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter((l) => l.length >= 4);
        const isBonding = /gắn kết|nội bộ|sinh nhật|giáng sinh|chụp ảnh/i.test(spHeading + " " + cleanPts.join(" "));
        if (isBonding && cleanPts.length >= 2) {
          blockGenerated.push({
            layout: "split_color",
            accent: "green",
            kicker,
            title: spHeading,
            subtitle: "WORK HARD, BOND HARDER!",
            bullets: cleanPts.slice(0, 4),
            elementId: "doodle_happy",
            notes: "Slide chia nửa màu xanh lá chuẩn Master #54.",
          });
          return;
        }

        const lay = fallbackLayouts[fbIdx++ % fallbackLayouts.length];
        blockGenerated.push({
          layout: lay,
          accent: ACCENT_ORDER[(bIdx + fbIdx) % 4],
          kicker,
          title: spHeading,
          subtitle: lay === "split_color" ? extractShortLabel(cleanPts[0] || spHeading) : "",
          bullets: cleanPts.slice(0, 4),
          elementId: pickClubElement(spHeading, lay, bIdx + fbIdx, tpl),
          notes: "",
        });
      });

      // If one SLIDE block expanded into >= 3 slides (e.g., HK1: 3 Projects + Hackathon Timeline + Bonding), prepend a vibrant full-bleed Chapter divider!
      if (blockGenerated.length >= 3) {
        slides.push({
          layout: "section",
          accent: "blue",
          kicker: `PHẦN 0${bIdx + 1}`,
          title: prettyBlk,
          subtitle: blockGenerated.map((g) => g.title).slice(0, 2).join(" · "),
          bullets: [],
          elementId: "sticker_jumper",
          notes: "Slide chuyển chương full màu chuẩn Master #27.",
        });
      }
      blockGenerated.forEach((g) => slides.push(g));
    });

    // 5. Final Closing Slide
    slides.push({
      layout: "closing",
      accent: "green",
      kicker: "GDG ON CAMPUS · HUST",
      title: "Q&A & CẢM ƠN!",
      subtitle: `Chào mừng đồng hành cùng ${coverTitle}!`,
      bullets: [],
      elementId: "sticker_highfive",
      notes: "Slide kết thúc chuẩn khung xanh lá GDG-HUST.",
    });

    return dedupeAndPolishDeck(slides);
  }

  function parseScriptSmartly(rawScript, fallbackTitle, templateId) {
    const tpl = TEMPLATES[templateId] || TEMPLATES.gdg_master_kit;
    // Fast-track deep structured analyzer for explicit `SLIDE 1:` / `SLIDE 2:` rich blueprints!
    const richDeck = parseRichSlideBlueprint(rawScript, fallbackTitle, tpl);
    if (richDeck && richDeck.length >= 4) return richDeck;
    const extracted = extractStructuredScript(rawScript, fallbackTitle);
    let { title, subtitle, metaLine, sections, agendaItems } = extracted;
    if (!sections.length && !title) return [];

    // 1. Deeply analyze short prompts / briefs (< 3 sections and short raw text) -> rich structured deck!
    const totalBullets = sections.reduce((sum, s) => sum + (s.bullets ? s.bullets.length : 0), 0);
    const isShortPrompt = sections.length <= 2 && totalBullets <= 6 && String(rawScript || "").trim().length < 950;
    if (isShortPrompt) {
      const expanded = expandShortPromptToSections(rawScript, fallbackTitle || title, subtitle, sections);
      title = fallbackTitle ? String(fallbackTitle).trim() : expanded.cleanedTitle;
      if (expanded.extractedSubtitle) subtitle = expanded.extractedSubtitle;
      sections = expanded.sections;
      if (agendaItems.length < 2) agendaItems = expanded.agendaItems;
    } else {
      // 2. Split dense sections into crisp, focused 2-4 bullet sub-slides so nothing is cramped or truncated!
      sections = splitDenseSections(sections);
    }

    const slides = [];
    const coverAccent = tpl.coverAccent || "red";

    // Slide 1: Complete Official Cover
    slides.push({
      layout: "cover",
      accent: coverAccent,
      kicker: metaLine,
      title: tpl.masterStyle ? title : title.toUpperCase(),
      subtitle,
      bullets: [],
      elementId: pickClubElement(title + " " + subtitle, "cover", 0, tpl),
      notes: "Slide bìa mở màn chuẩn khung GDG on Campus · HUST.",
    });

    // Slide 2: Complete AGENDA Icon Grid (only if >= 2 real milestones)
    if (agendaItems.length >= 2) {
      slides.push({
        layout: "agenda",
        accent: coverAccent === "red" ? "green" : "red",
        kicker: "CHƯƠNG TRÌNH",
        title: "AGENDA",
        subtitle: `${agendaItems.length} phần chính`,
        bullets: agendaItems,
        elementId: "sandglass",
        notes: "Tổng quan lịch trình sự kiện chuẩn lưới Icon GDG-HUST.",
      });
    }

    // Slides 3..N-1: Multi-surface visual rhythm director across all 16 GDG-HUST Master Template layouts!
    const paletteCycle = coverAccent === "blue" ? ["green", "yellow", "red", "blue"] : ["blue", "yellow", "green", "red"];
    const fallbackStickers = tpl.masterStyle
      ? ["sticker_coder", "sticker_jumper", "sticker_idea", "sticker_laptop", "sticker_growth", "sticker_highfive"]
      : ["doodle_thinker", "sticker_coder", "doodle_happy", "sticker_laptop", "b1_blue", "sticker_idea"];
    const recentLayouts = [agendaItems.length >= 2 ? "agenda" : "cover"];
    let lastAccent = slides[slides.length - 1].accent;
    let lastElementId = slides[0].elementId;
    let consecutiveLight = agendaItems.length >= 2 ? 1 : 0;
    let usedStat = false;
    let usedQuestion = false;
    let usedDark = false;
    let usedQuote = false;

    const pickAccent = (idx, avoidYellow) => {
      for (let shift = 0; shift < 4; shift++) {
        const cand = paletteCycle[(idx + shift) % 4];
        if (cand !== lastAccent && (!avoidYellow || cand !== "yellow")) return cand;
      }
      return paletteCycle[idx % 4];
    };

    const pickFromCandidates = (candidates) => {
      // Prefer a layout NOT used in the last 3 slides, and break up >2 light slides with a high-contrast surface!
      const needContrast = consecutiveLight >= 2;
      if (needContrast) {
        const contrastFirst = candidates.find((c) => LAYOUT_SURFACE[c] !== "light" && !recentLayouts.slice(-3).includes(c));
        if (contrastFirst) return contrastFirst;
      }
      const fresh = candidates.find((c) => !recentLayouts.slice(-3).includes(c));
      if (fresh) return fresh;
      const nonAdj = candidates.find((c) => c !== recentLayouts[recentLayouts.length - 1]);
      return nonAdj || candidates[0];
    };

    const recordSlide = (slideObj) => {
      slides.push(slideObj);
      recentLayouts.push(slideObj.layout);
      lastAccent = slideObj.accent;
      if (slideObj.elementId) lastElementId = slideObj.elementId;
      consecutiveLight = LAYOUT_SURFACE[slideObj.layout] === "light" ? consecutiveLight + 1 : 0;
    };

    sections.slice(0, 14).forEach((sec, idx) => {
      const secAccent = pickAccent(idx, false);
      const allBullets = sec.bullets || [];
      const combinedText = `${sec.heading} ${allBullets.join(" ")}`;
      let chosenEl = pickClubElement(sec.heading, "content", idx, tpl);
      if (chosenEl === lastElementId) {
        chosenEl = fallbackStickers.find((id) => id !== lastElementId) || fallbackStickers[idx % fallbackStickers.length];
      }
      const displayTitle = tpl.masterStyle ? sec.heading : sec.heading.toUpperCase();

      // 0. Explicit quote / key message section
      if (sec.preferredLayout === "quote" || (sec.quoteText && !usedQuote)) {
        usedQuote = true;
        recordSlide({
          layout: "quote",
          accent: pickAccent(idx, true),
          kicker: sec.timeTag || "THÔNG ĐIỆP",
          title: sec.quoteText || sec.heading,
          subtitle: `${title} · GDG on Campus HUST`,
          bullets: [],
          elementId: "sticker_idea",
          notes: sec.rawNotes || "",
        });
        return;
      }

      // 0b. Celebratory announcement / climax banner (Kết quả / Trao giải) -> Full-bleed vibrant Chapter slide!
      if (sec.isCelebrationBanner) {
        recordSlide({
          layout: "section",
          accent: /trao giải/i.test(sec.heading) && lastAccent !== "yellow" ? "yellow" : secAccent,
          kicker: sec.timeTag || "CHÚC MỪNG",
          title: displayTitle,
          subtitle: sec.timeTag ? `Khung giờ: ${sec.timeTag} · ${title}` : title,
          bullets: [],
          elementId: /trao giải/i.test(sec.heading) ? "sticker_highfive" : "sticker_jumper",
          notes: sec.rawNotes || "",
        });
        return;
      }

      // 0c. Judges / Speakers / Ban Chủ nhiệm list -> Crisp 4-color `pills_split` (<=4) or `roster_grid` (5-6)!
      if (sec.isPeople) {
        const peopleLayout = allBullets.length <= 4 ? "pills_split" : "roster_grid";
        recordSlide({
          layout: peopleLayout,
          accent: secAccent,
          kicker: sec.timeTag || `${allBullets.length} THÀNH VIÊN`,
          title: displayTitle,
          subtitle: "",
          bullets: allBullets.slice(0, 6),
          elementId: chosenEl,
          notes: sec.rawNotes || "",
        });
        return;
      }

      // 1. Roster of 4-6 Teams / Contestants -> Crisp 2x3 Google Card Grid (`roster_grid`)!
      if (sec.isRoster || (allBullets.length >= 4 && allBullets.length <= 6 && allBullets.every((b) => b.length <= 55) && !sec.preferredLayout)) {
        recordSlide({
          layout: "roster_grid",
          accent: secAccent,
          kicker: sec.timeTag || `${allBullets.length} ĐẠI DIỆN`,
          title: displayTitle,
          subtitle: sec.timeTag ? `Khung giờ: ${sec.timeTag}` : "",
          bullets: allBullets.slice(0, 6),
          elementId: chosenEl,
          notes: sec.rawNotes || "",
        });
        return;
      }

      // 2. Striking impact statistic (12+, 1.500+, 97%) -> Big Google Circle Stat Slide!
      const statMatch = sec.statValue
        ? [sec.statValue, sec.statValue]
        : combinedText.match(/\b(\d{1,3}(?:[.,]\d{3})*\+|\d{1,3}%|\d{2,4}\+)/);
      if (statMatch && !usedStat) {
        usedStat = true;
        const statBulletIdx = allBullets.findIndex((b) => b.includes(statMatch[1]));
        const statCaption = statBulletIdx >= 0 ? allBullets[statBulletIdx] : sec.heading;
        recordSlide({
          layout: "stat",
          accent: pickAccent(idx, true),
          kicker: statMatch[1],
          title: displayTitle,
          subtitle: statCaption,
          bullets: allBullets.filter((_, bi) => bi !== statBulletIdx).slice(0, 2),
          elementId: "sticker_presenter",
          notes: sec.rawNotes || "",
        });
        return;
      }

      // 3. Dedicated Question / Key Message slide (only if short & impactful)
      const qIdx = allBullets.findIndex((b) => /\?$/.test(b.trim()) && b.length <= 95);
      if (qIdx >= 0 && allBullets.length <= 3 && !usedQuestion) {
        usedQuestion = true;
        recordSlide({
          layout: "question",
          accent: "green",
          kicker: sec.heading,
          title: allBullets[qIdx],
          subtitle: sec.heading,
          bullets: [],
          elementId: "sticker_idea",
          notes: sec.rawNotes || "",
        });
        return;
      }

      // 4. Semantic + Visual-Rhythm Layout Selection across ALL Master Template styles!
      const isTechSec = /ai|gemini|cloud|code|dev|tech|kỹ thuật|công nghệ|workshop|demo|sản phẩm|kiến trúc|hands-on|coding/i.test(combinedText);
      const isTimelineSec = /lộ trình|quy trình|vòng|bước|giai đoạn|timeline|triển khai|thể lệ|kế hoạch|hành trình/i.test(sec.heading);
      const isJudgesOrRoles = /giám khảo|bgk|ban chủ nhiệm|mảng|vai trò|tiêu chí|quyền lợi|nhiệm vụ/i.test(sec.heading);

      let candidates = [];
      if (sec.preferredLayout) candidates.push(sec.preferredLayout);
      if (isTechSec && !usedDark) candidates.push("dark_tech", "split_color", "framed_card");
      if (isTimelineSec && allBullets.length >= 2) candidates.push("timeline", "framed_card", "columns");
      if (isJudgesOrRoles && allBullets.length >= 3) candidates.push("pills_split", "columns", "pillars");

      // General rich rotation mixing high-contrast surfaces (split_color, framed_card, dark_tech) with editorial layouts (columns, timeline, pills_split, pillars, content)
      if (allBullets.length === 3) {
        candidates.push("columns", "split_color", "framed_card", "pillars", "timeline", "dark_tech", "pills_split", "content");
      } else if (allBullets.length >= 4) {
        candidates.push("framed_card", "timeline", "pills_split", "split_color", "dark_tech", "content");
      } else {
        candidates.push("split_color", "framed_card", "columns", "dark_tech", "content");
      }

      // Deduplicate candidate list while preserving semantic priority
      const uniqueCands = Array.from(new Set(candidates));
      const chosenLayout = pickFromCandidates(uniqueCands);
      if (chosenLayout === "dark_tech") usedDark = true;

      const finalBullets =
        chosenLayout === "pillars"
          ? allBullets.slice(0, 3).map((b) => extractShortLabel(b))
          : chosenLayout === "columns"
          ? allBullets.slice(0, 3)
          : allBullets.slice(0, 4);

      const layoutSubtitle =
        chosenLayout === "pillars"
          ? allBullets.slice(0, 3).map((b) => b.replace(/^[^:]+:\s*/, "")).join(" · ").slice(0, 110)
          : chosenLayout === "split_color"
          ? sec.callout || extractShortLabel(allBullets[0] || sec.heading)
          : chosenLayout === "dark_tech"
          ? sec.callout || (sec.timeTag || "GDG · HANDS-ON")
          : "";

      recordSlide({
        layout: chosenLayout,
        accent: chosenLayout === "split_color" ? pickAccent(idx, false) : secAccent,
        kicker: sec.timeTag || `PHẦN 0${idx + 1}`,
        title: displayTitle,
        subtitle: layoutSubtitle,
        bullets: finalBullets,
        elementId: chosenEl,
        notes: sec.rawNotes || "",
      });
    });

    // Final Slide: Complete Closing & Q&A
    slides.push({
      layout: "closing",
      accent: "green",
      kicker: "GDG ON CAMPUS · HUST",
      title: "QNA & CẢM ƠN!",
      subtitle: `Cảm ơn mọi người đã đồng hành cùng ${title}!`,
      bullets: [],
      elementId: pickClubElement("closing", "closing", 0, tpl),
      notes: "Slide kết thúc chuẩn GDG-HUST.",
    });

    return dedupeAndPolishDeck(slides);
  }

  async function generateSlidesWithGemini(apiKey, scriptText, deckTitle, templateId, onStep) {
    const tpl = TEMPLATES[templateId] || TEMPLATES.gdg_master_kit;
    const validElements = Object.keys(CLUB_ELEMENTS).join(", ");
    const validLayouts = new Set(LAYOUTS.map(([id]) => id));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    async function callGeminiJson(promptText, thinkingBudget, temperature) {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json",
            thinkingConfig: { thinkingBudget },
          },
        }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      // Skip thought parts (part.thought === true) and grab the final JSON output text
      const textPart = parts.find((p) => !p.thought && typeof p.text === "string") || parts[parts.length - 1];
      const raw = textPart?.text || "";
      const parsed = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
      if (!Array.isArray(parsed) || parsed.length < 2) throw new Error("Dữ liệu slide không hợp lệ");
      return parsed;
    }

    // PASS 1: Deep Script Architect (Extended Thinking 8192 tokens) — Extract 100% facts, tables, stats, sub-teams into rich 22-layout Master schema!
    if (typeof onStep === "function") onStep(0);
    const pass1Prompt = [
      "Bạn là Giám đốc Sáng tạo & Kiến trúc sư Thiết kế của CLB Google Developer Groups on Campus · HUST (GDG-HUST).",
      `Nhiệm vụ VÒNG 1: PHÂN TÍCH THẬT SÂU, CHẬM RÃI, KHÔNG BỎ SÓT BẤT KỲ CON SỐ / MỐC NGÀY / NHÓM NHÂN SỰ / DỰ ÁN NÀO từ kịch bản/prompt sau, và dựng thành bộ 10 đến 15 slide đẳng cấp theo "<GDG-HUST> Template Slide" (96 trang chuẩn CLB).`,
      "QUY TẮC BẮT BUỘC:",
      "- Trả về DUY NHẤT một JSON array (không bọc markdown ```).",
      "- KHÔNG BỎ SÓT DỮ LIỆU: Giữ chính xác 100% số liệu, tỷ lệ %, tên ban/mảng, ngày giờ, tên dự án và hành động từ kịch bản gốc.",
      "- CHIA NHỎ NỘI DUNG: Nếu một mục có cả vòng đơn lẫn thành viên chính thức, hoặc có bảng 3 dự án kèm lịch trình vòng thi, BẮT BUỘC tách thành các slide riêng biệt (mỗi slide tập trung 1 cấu trúc trực quan, dễ nhìn!).",
      "- ĐA DẠNG BỐ CỤC TỐI ĐA (KHÔNG lặp layout ở 2 slide liền kề, KHÔNG lặp màu accent liên tiếp, xen kẽ nền trắng / khung màu / full màu / nền tối Carbon #202124):",
      "  + 'cover': slide bìa khung màu CLB.",
      "  + 'agenda': lưới 4..6 thẻ Icon tổng quan chương trình.",
      "  + 'bar_chart_stat': vòng tròn số liệu lớn + biểu đồ thanh ngang tỷ lệ % + khung điểm nhấn. Trường riêng: statNum (VD '387'), statLabel ('ĐƠN ĐĂNG KÝ'), statSub ('Tỷ lệ chọn lọc ~15,2%'), chartTitle, bars ([{label, valueText, pct (0..1), color}]), calloutTitle, calloutItems ([{value, label}]).",
      "  + 'dept_cards': 3 cột phân ban/nhóm có mảng con. Trường riêng: groups ([{name, count, pct, color, subs: [[tenMang, soLuong], ...]}]).",
      "  + 'framed_projects': khung viền vàng/xanh bọc 2..3 thẻ dự án/cuộc thi. Trường riêng: cards ([{tag, title, desc, foot, color}]).",
      "  + 'dark_timeline': nền tối Tech #202124 + 3..4 chặng lộ trình nối nhau (cực hợp Hackathon/quy trình). Trường riêng: steps ([{date, title, bullets: [...], color}]).",
      "  + 'hero_pillars': nền full màu Đỏ/Xanh nổi bật phía trên + 3 thẻ vai trò trắng phía dưới. Trường riêng: leadCopy, cards ([{tag, title, desc, color}]).",
      "  + 'action_qr': khung lịch dự kiến + danh sách hành động bên trái + khung mã QR bên phải. Trường riêng: scheduleTitle, scheduleNote, qrCaption.",
      "  + 'section': trang chuyển chương full-bleed màu nổi bật.",
      "  + 'split_color': nửa trái trắng + nửa phải khối màu đặc Google (rất hợp chuỗi hoạt động gắn kết / điểm nhấn).",
      "  + 'framed_card', 'columns', 'timeline', 'dark_tech', 'stat', 'roster_grid', 'pills_split', 'pillars', 'quote', 'content', 'question', 'closing'.",
      `- Mỗi slide có: layout, accent ('red'|'blue'|'yellow'|'green'), kicker, title, subtitle, bullets (array 0..6), elementId (chọn 1 trong: ${validElements}), notes + các trường dữ liệu riêng của layout tương ứng.`,
      deckTitle ? `Tên bộ slide dự kiến: ${deckTitle}` : "",
      "Kịch bản / Prompt gốc:",
      scriptText.slice(0, 24000),
    ].join("\n");

    const draftSlides = await callGeminiJson(pass1Prompt, 8192, 0.45);
    if (typeof onStep === "function") onStep(1);

    // PASS 2: Brand & Visual Rhythm Director Audit (Extended Thinking 4096 tokens)
    let finalSlides = draftSlides;
    try {
      if (typeof onStep === "function") onStep(2);
      const pass2Prompt = [
        "Bạn là Giám đốc Kiểm duyệt Thiết kế của GDG on Campus · HUST.",
        "Hãy kiểm tra thật kỹ BẢN NHÁP SLIDE JSON bên dưới so với KỊCH BẢN GỐC và trả về BẢN HOÀN THIỆN DUY NHẤT (JSON array):",
        "1. Đối chiếu mọi con số, %, ngày tháng, tên ban/mảng, tên dự án từ KỊCH BẢN GỐC — nếu bản nháp bỏ sót chi tiết nào, BỔ SUNG ĐẦY ĐỦ.",
        "2. Kiểm tra tính đa dạng thị giác: TUYỆT ĐỐI không để 2 slide liền kề trùng layout hoặc trùng màu accent; đảm bảo có đủ tương phản (nền trắng, khung màu, nửa màu, nền tối #202124, full màu).",
        "3. Tinh gọn các câu dài dòng (> 95 ký tự) cho sắc nét kiểu thuyết trình, KHÔNG làm mất thông tin thực tế.",
        "4. Giữ nguyên và hoàn thiện đúng schema JSON cho các layout giàu dữ liệu (bars, groups, cards, steps, calloutItems, scheduleTitle, qrCaption, leadCopy).",
        "KỊCH BẢN GỐC:",
        scriptText.slice(0, 12000),
        "BẢN NHÁP JSON VÒNG 1:",
        JSON.stringify(draftSlides).slice(0, 20000),
      ].join("\n");
      finalSlides = await callGeminiJson(pass2Prompt, 4096, 0.3);
    } catch (_auditErr) {
      // Gracefully keep Pass 1 deep-thought deck if Pass 2 times out
      finalSlides = draftSlides;
    }

    if (typeof onStep === "function") onStep(3);
    const sanitizeColor = (c, fallback) => (typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c.trim()) ? c.trim() : fallback);
    const mapped = finalSlides.slice(0, 18).map((s, idx) => {
      const obj = {
        layout: validLayouts.has(s.layout) ? s.layout : idx === 0 ? "cover" : "content",
        accent: GDG_COLORS[s.accent] ? s.accent : ACCENT_ORDER[idx % 4],
        kicker: String(s.kicker || "GDG-HUST").slice(0, 70),
        title: String(s.title || `Slide ${idx + 1}`).slice(0, 130),
        subtitle: String(s.subtitle || "").slice(0, 170),
        bullets: Array.isArray(s.bullets) ? s.bullets.map((b) => String(b || "").trim()).filter(Boolean).slice(0, 6) : [],
        elementId: CLUB_ELEMENTS[s.elementId] ? s.elementId : pickClubElement(s.title, s.layout, idx, tpl),
        notes: String(s.notes || "").slice(0, 240),
      };
      if (s.statNum) obj.statNum = String(s.statNum).slice(0, 24);
      if (s.statLabel) obj.statLabel = String(s.statLabel).slice(0, 40);
      if (s.statSub) obj.statSub = String(s.statSub).slice(0, 70);
      if (s.chartTitle) obj.chartTitle = String(s.chartTitle).slice(0, 80);
      if (s.calloutTitle) obj.calloutTitle = String(s.calloutTitle).slice(0, 60);
      if (s.leadCopy) obj.leadCopy = String(s.leadCopy).slice(0, 220);
      if (s.scheduleTitle) obj.scheduleTitle = String(s.scheduleTitle).slice(0, 90);
      if (s.scheduleNote) obj.scheduleNote = String(s.scheduleNote).slice(0, 150);
      if (s.qrCaption) obj.qrCaption = String(s.qrCaption).slice(0, 100);
      if (Array.isArray(s.bars)) {
        obj.bars = s.bars.slice(0, 4).map((b, i) => ({
          label: String(b?.label || "").slice(0, 45),
          valueText: String(b?.valueText || "").slice(0, 45),
          pct: Math.max(0.05, Math.min(1, Number(b?.pct) || 0.4)),
          color: sanitizeColor(b?.color, ["#4285F4", "#34A853", "#EA4335", "#FBBC04"][i % 4]),
        }));
      }
      if (Array.isArray(s.calloutItems)) {
        obj.calloutItems = s.calloutItems.slice(0, 2).map((c) => ({
          value: String(c?.value || "").slice(0, 40),
          label: String(c?.label || "").slice(0, 70),
        }));
      }
      if (Array.isArray(s.groups)) {
        obj.groups = s.groups.slice(0, 3).map((g, i) => ({
          name: String(g?.name || "").slice(0, 45),
          count: String(g?.count || "").slice(0, 16),
          pct: String(g?.pct || "").slice(0, 30),
          color: sanitizeColor(g?.color, ["#4285F4", "#EA4335", "#34A853"][i % 3]),
          subs: Array.isArray(g?.subs)
            ? g.subs.slice(0, 4).map((sub) => (Array.isArray(sub) ? [String(sub[0] || "").slice(0, 40), String(sub[1] || "").slice(0, 30)] : [String(sub || "").slice(0, 40), ""]))
            : [],
        }));
      }
      if (Array.isArray(s.cards)) {
        obj.cards = s.cards.slice(0, 3).map((c, i) => ({
          tag: String(c?.tag || "").slice(0, 35),
          title: String(c?.title || "").slice(0, 65),
          desc: String(c?.desc || "").slice(0, 220),
          foot: String(c?.foot || "").slice(0, 90),
          color: sanitizeColor(c?.color, ["#4285F4", "#EA4335", "#34A853"][i % 3]),
        }));
      }
      if (Array.isArray(s.steps)) {
        obj.steps = s.steps.slice(0, 4).map((st, i) => ({
          date: String(st?.date || "").slice(0, 35),
          title: String(st?.title || "").slice(0, 65),
          bullets: Array.isArray(st?.bullets) ? st.bullets.slice(0, 3).map((x) => String(x || "").slice(0, 120)) : [],
          color: sanitizeColor(st?.color, ["#4285F4", "#FBBC04", "#34A853", "#EA4335"][i % 4]),
        }));
      }
      return obj;
    });
    return dedupeAndPolishDeck(mapped);
  }

  // ---------- 2. Pure-JS 16:9 Editable PPTX Exporter WITH Real Embedded Club PNGs ----------
  const CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
      const nameBytes = enc.encode(file.name);
      const dataBytes = file.content instanceof Uint8Array ? file.content : enc.encode(file.content);
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);

      localParts.push(local, dataBytes);

      const central = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(nameBytes, 46);
      centralParts.push(central);

      offset += local.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });
  }

  const assetBytesCache = new Map();
  async function loadAssetBytes(relPath) {
    if (!relPath) return null;
    if (assetBytesCache.has(relPath)) return assetBytesCache.get(relPath);
    try {
      const res = await fetch(relPath);
      if (!res.ok) return null;
      const buf = new Uint8Array(await res.arrayBuffer());
      assetBytesCache.set(relPath, buf);
      return buf;
    } catch {
      return null;
    }
  }

  const hexClean = (h) => String(h || "#000000").replace(/^#/, "").toUpperCase();

  function pptxRect(id, name, x, y, cx, cy, fillHex, lineHex, lineW, prst, roundRadius, dash) {
    const fill = fillHex ? `<a:solidFill><a:srgbClr val="${hexClean(fillHex)}"/></a:solidFill>` : `<a:noFill/>`;
    const dashXml = dash ? `<a:prstDash val="${dash}"/>` : "";
    const ln = lineHex
      ? `<a:ln w="${lineW || 19050}"><a:solidFill><a:srgbClr val="${hexClean(lineHex)}"/></a:solidFill>${dashXml}</a:ln>`
      : `<a:ln><a:noFill/></a:ln>`;
    const avLst = roundRadius ? `<a:gd name="adj" fmla="val ${roundRadius}"/>` : "";
    return `<p:sp>
      <p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(cx)}" cy="${Math.round(cy)}"/></a:xfrm>
        <a:prstGeom prst="${prst || "rect"}"><a:avLst>${avLst}</a:avLst></a:prstGeom>
        ${fill}${ln}
      </p:spPr>
      <p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody>
    </p:sp>`;
  }

  function pptxTextBox(id, name, x, y, cx, cy, paragraphs, opts = {}) {
    const align = opts.align || "l";
    const anchor = opts.anchor || "t";
    const fill = opts.fill ? `<a:solidFill><a:srgbClr val="${hexClean(opts.fill)}"/></a:solidFill>` : `<a:noFill/>`;
    const ln = opts.line
      ? `<a:ln w="${opts.lineW || 19050}"><a:solidFill><a:srgbClr val="${hexClean(opts.line)}"/></a:solidFill></a:ln>`
      : `<a:ln><a:noFill/></a:ln>`;
    const prst = opts.prst || "rect";
    const avLst = opts.roundRadius ? `<a:gd name="adj" fmla="val ${opts.roundRadius}"/>` : "";
    const txBoxAttr = prst === "rect" && !opts.fill && !opts.line ? ' txBox="1"' : "";
    const pXml = paragraphs
      .map((p) => {
        const sz = Math.round((p.size || 18) * 100);
        const bold = p.bold ? ' b="1"' : "";
        const color = hexClean(p.color || "#000000");
        const font = xmlEsc(p.font || "Google Sans");
        const bullet = p.bullet ? `<a:buChar char="•"/>` : `<a:buNone/>`;
        const spcAfter = p.spaceAfter != null ? `<a:spcAft><a:spcPts val="${Math.round(p.spaceAfter * 100)}"/></a:spcAft>` : "";
        const marL = p.bullet ? ' marL="240000" indent="-240000"' : "";
        return `<a:p>
          <a:pPr algn="${p.align || align}"${marL}>${spcAfter}${bullet}</a:pPr>
          <a:r>
            <a:rPr lang="vi-VN" sz="${sz}"${bold} dirty="0">
              <a:solidFill><a:srgbClr val="${color}"/></a:solidFill>
              <a:latin typeface="${font}"/>
              <a:cs typeface="${font}"/>
            </a:rPr>
            <a:t>${xmlEsc(p.text || "")}</a:t>
          </a:r>
        </a:p>`;
      })
      .join("");
    return `<p:sp>
      <p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr${txBoxAttr}/><p:nvPr/></p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(cx)}" cy="${Math.round(cy)}"/></a:xfrm>
        <a:prstGeom prst="${prst}"><a:avLst>${avLst}</a:avLst></a:prstGeom>
        ${fill}${ln}
      </p:spPr>
      <p:txBody>
        <a:bodyPr wrap="square" anchor="${anchor}" lIns="${opts.padX ?? 91440}" rIns="${opts.padX ?? 91440}" tIns="${opts.padY ?? 45720}" bIns="${opts.padY ?? 45720}"/>
        <a:lstStyle/>
        ${pXml || "<a:p/>"}
      </p:txBody>
    </p:sp>`;
  }

  function pptxPic(id, name, rId, x, y, cx, cy) {
    return `<p:pic>
      <p:nvPicPr>
        <p:cNvPr id="${id}" name="${xmlEsc(name)}"/>
        <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
        <p:nvPr/>
      </p:nvPicPr>
      <p:blipFill>
        <a:blip r:embed="${rId}"/>
        <a:stretch><a:fillRect/></a:stretch>
      </p:blipFill>
      <p:spPr>
        <a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(cx)}" cy="${Math.round(cy)}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
      </p:spPr>
    </p:pic>`;
  }

  function buildClubSlideXml(slide, idx, total, tpl, mediaMap) {
    // Widescreen 16:9: 12192000 x 6858000 EMU (13.333" x 7.5")
    const W = 12192000;
    const H = 6858000;
    const acc = GDG_COLORS[slide.accent] || GDG_COLORS.blue;
    const bullets = Array.isArray(slide.bullets) ? slide.bullets.filter(Boolean) : [];
    const shapes = [];
    const rels = [];
    let nextId = 2;
    let nextRel = 2;

    const addImage = (assetPath, name, x, y, cx, cy) => {
      const target = mediaMap.get(assetPath);
      if (!target) return false;
      const rId = `rId${nextRel++}`;
      rels.push({ rId, target });
      shapes.push(pptxPic(nextId++, name, rId, x, y, cx, cy));
      return true;
    };

    const elObj = CLUB_ELEMENTS[slide.elementId] || null;
    const frameKey = slide.layout === "question" ? "green_alt" : slide.layout === "closing" ? "green" : slide.accent || "red";
    const framePath = FRAMES[frameKey] || FRAMES.red;
    let slideBgHex = "FFFFFF";

    if (slide.layout === "cover") {
      if (tpl.masterStyle) {
        // Master Template #12-#19: Bold Google Color Outer Border + Crisp White Inner Stage + Die-Cut Corner Sticker
        slideBgHex = hexClean(acc.hex);
        shapes.push(pptxRect(nextId++, "Inner White Stage", 460000, 420000, W - 920000, H - 840000, "#FFFFFF"));
        addImage(LOGO_ASSET, "GDG-HUST Logo", 900000, 860000, 3800000, 486000);
        shapes.push(
          pptxTextBox(
            nextId++,
            "Cover Title",
            900000,
            1880000,
            7600000,
            2150000,
            [{ text: slide.title, size: 40, bold: true, color: "#202124", spaceAfter: 8 }],
            { anchor: "ctr" }
          )
        );
        if (slide.subtitle) {
          shapes.push(
            pptxTextBox(nextId++, "Cover Subtitle", 900000, 4080000, 7200000, 760000, [
              { text: slide.subtitle, size: 18, bold: true, color: "#5F6368" },
            ])
          );
        }
        if (slide.kicker) {
          shapes.push(
            pptxTextBox(nextId++, "Cover Meta", 900000, 4920000, 6800000, 600000, [
              { text: slide.kicker, size: 14, color: "#5F6368", font: "Consolas" },
            ])
          );
        }
        const coverSticker = elObj || CLUB_ELEMENTS.sticker_highfive;
        addImage(coverSticker.src, coverSticker.label, 8350000, 3150000, 3250000, 3200000);
      } else {
        addImage(framePath, "GDG Frame", 0, 0, W, H);
        addImage(LOGO_ASSET, "GDG-HUST Logo", 920000, 1220000, 3960000, 506000);
        shapes.push(
          pptxTextBox(
            nextId++,
            "Cover Title",
            760000,
            2320000,
            9100000,
            1750000,
            [{ text: slide.title, size: 38, bold: true, color: "#000000", spaceAfter: 8 }],
            { anchor: "ctr" }
          )
        );
        if (slide.subtitle) {
          shapes.push(
            pptxTextBox(nextId++, "Cover Subtitle", 760000, 4050000, 8400000, 820000, [
              { text: slide.subtitle, size: 20, bold: true, color: "#202124" },
            ])
          );
        }
        if (slide.kicker) {
          shapes.push(
            pptxTextBox(nextId++, "Cover Meta", 760000, 4980000, 7200000, 680000, [
              { text: slide.kicker, size: 14, color: "#5F6368", font: "Consolas" },
            ])
          );
        }
      }
    } else if (slide.layout === "section") {
      if (tpl.masterStyle) {
        // Master Template #27-#30: Full-bleed vibrant Google color Chapter slide + white title + die-cut sticker
        slideBgHex = hexClean(acc.hex);
        shapes.push(
          pptxTextBox(
            nextId++,
            "Chapter Title",
            860000,
            1850000,
            6300000,
            2900000,
            [
              { text: slide.title, size: 42, bold: true, color: "#FFFFFF", spaceAfter: 12 },
              ...(slide.subtitle ? [{ text: slide.subtitle, size: 18, color: "#F8FAFC" }] : []),
            ],
            { anchor: "ctr" }
          )
        );
        const chapSticker = elObj || CLUB_ELEMENTS.sticker_jumper;
        const sw = 3200000;
        const sh = Math.min(3400000, Math.round(sw / (chapSticker.aspect || 1)));
        addImage(chapSticker.src, chapSticker.label, 7750000, 1750000, sw, sh);
        shapes.push(pptxRect(nextId++, "Logo Pill", 720000, 5880000, 3950000, 610000, "#FFFFFF", null, 0, "roundRect"));
        addImage(LOGO_ASSET, "GDG-HUST Logo", 860000, 5970000, 3650000, 466000);
      } else {
        addImage(framePath, "GDG Section Frame", 0, 0, W, H);
        addImage(LOGO_ASSET, "GDG-HUST Logo", 920000, 1220000, 3960000, 506000);
        const titleW = elObj ? 6600000 : 9000000;
        shapes.push(
          pptxTextBox(
            nextId++,
            "Section Title",
            760000,
            2550000,
            titleW,
            2150000,
            [
              { text: slide.title, size: 40, bold: true, color: "#000000", spaceAfter: 10 },
              ...(slide.subtitle ? [{ text: slide.subtitle, size: 17, color: "#5F6368" }] : []),
            ],
            { anchor: "ctr" }
          )
        );
        if (elObj) {
          const ew = 2650000;
          const eh = Math.round(ew / (elObj.aspect || 1.1));
          addImage(elObj.src, elObj.label, 7450000, 1780000, ew, Math.min(eh, 2700000));
        }
      }
    } else if (slide.layout === "stat") {
      // Master Template #43 / #56: Headline + explanation left, giant Google Blue/Green Stat Circle + Presenter sticker right!
      shapes.push(
        pptxTextBox(nextId++, "Stat Title", 760000, 1150000, 5300000, 950000, [
          { text: slide.title, size: 30, bold: true, color: "#202124" },
        ])
      );
      shapes.push(
        pptxTextBox(
          nextId++,
          "Stat Copy",
          760000,
          2250000,
          5000000,
          3100000,
          [
            ...(slide.subtitle ? [{ text: slide.subtitle, size: 18, bold: true, color: "#3C4043", spaceAfter: 14 }] : []),
            ...bullets.map((b) => ({ text: b, size: 15, color: "#5F6368", bullet: true, spaceAfter: 10 })),
          ]
        )
      );
      shapes.push(
        pptxTextBox(
          nextId++,
          "Stat Circle",
          7350000,
          1280000,
          3850000,
          3850000,
          [
            { text: slide.kicker || "100%", size: 48, bold: true, color: "#FFFFFF", align: "ctr", spaceAfter: 4 },
            { text: "GDG-HUST IMPACT", size: 12, bold: true, color: "#E8F0FE", align: "ctr" },
          ],
          { fill: acc.hex, prst: "ellipse", align: "ctr", anchor: "ctr" }
        )
      );
      const pres = elObj || CLUB_ELEMENTS.sticker_presenter;
      addImage(pres.src, pres.label, 5450000, 3250000, 2350000, 2580000);
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else if (slide.layout === "roster_grid") {
      // Clean 2x3 Google-styled Card Grid (perfect for Top 6 Teams / Judges / Ban Chủ nhiệm)
      shapes.push(pptxTextBox(nextId++, "Roster Head", 480000, 450000, 10800000, 620000, [{ text: slide.title, size: 28, bold: true, color: "#202124" }]));
      shapes.push(pptxRect(nextId++, "Header Rule", 380000, 1180000, 11200000, 16000, "#5F6368"));
      const cardColors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
      const items = bullets.slice(0, 6);
      const cols = items.length <= 4 ? 2 : 3;
      const cardW = cols === 2 ? 5200000 : 3420000;
      const cardH = 1750000;
      const gapX = cols === 2 ? 420000 : 310000;
      const gapY = 340000;
      items.forEach((b, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = 660000 + col * (cardW + gapX);
        const cy = 1650000 + row * (cardH + gapY);
        const barCol = cardColors[i % 4];
        shapes.push(pptxRect(nextId++, `Card ${i + 1}`, cx, cy, cardW, cardH, "#F8FAFC", barCol, 22000, "roundRect"));
        shapes.push(
          pptxTextBox(
            nextId++,
            `Badge ${i + 1}`,
            cx + 180000,
            cy + 200000,
            620000,
            420000,
            [{ text: `0${i + 1}`, size: 14, bold: true, color: "#FFFFFF", align: "ctr" }],
            { fill: barCol, prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }
          )
        );
        shapes.push(
          pptxTextBox(
            nextId++,
            `Name ${i + 1}`,
            cx + 180000,
            cy + 700000,
            cardW - 360000,
            900000,
            [{ text: b, size: 17, bold: true, color: "#202124" }],
            { anchor: "t" }
          )
        );
      });
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else if (slide.layout === "bar_chart_stat") {
      // Magazine-grade Master #43/#56: Big Stat Circle Left + Proportional Google Horizontal Bar Chart + Highlight Callout Right!
      const IN = 914400;
      const emu = (v) => Math.round(v * IN);
      shapes.push(pptxTextBox(nextId++, "BCS Kicker", emu(0.6), emu(0.42), emu(8.5), emu(0.36), [{ text: (slide.kicker || "TỔNG QUAN SỐ LIỆU").toUpperCase(), size: 12, bold: true, color: acc.hex }]));
      shapes.push(pptxTextBox(nextId++, "BCS Title", emu(0.6), emu(0.76), emu(10.5), emu(0.62), [{ text: slide.title, size: 28, bold: true, color: "#202124" }]));
      shapes.push(pptxRect(nextId++, "BCS Rule", emu(0.6), emu(1.48), emu(12.1), emu(0.025), "#DADCE0"));

      const statNum = slide.statNum || slide.kicker || "100%";
      const statCap = slide.statLabel || "CHỈ SỐ NỔI BẬT";
      const statSub = slide.statSub || slide.subtitle || "";
      shapes.push(
        pptxTextBox(
          nextId++,
          "BCS Circle",
          emu(0.72),
          emu(1.86),
          emu(3.6),
          emu(3.6),
          [
            { text: statNum, size: 58, bold: true, color: "#FFFFFF", align: "ctr", spaceAfter: 2 },
            { text: statCap, size: 14, bold: true, color: "#E8F0FE", align: "ctr", spaceAfter: 6 },
            ...(statSub ? [{ text: statSub, size: 13, bold: true, color: "#FFFFFF", align: "ctr" }] : []),
          ],
          { fill: acc.hex, prst: "ellipse", align: "ctr", anchor: "ctr" }
        )
      );
      const pres = elObj || CLUB_ELEMENTS.sticker_presenter;
      addImage(pres.src, pres.label, emu(3.55), emu(3.82), emu(1.98), emu(2.1));

      const bars = Array.isArray(slide.bars) && slide.bars.length
        ? slide.bars.slice(0, 4)
        : bullets.slice(0, 3).map((b, i) => ({
            label: b.split(":")[0].trim(),
            valueText: b.split(":").slice(1).join(":").trim() || b,
            pct: Math.max(0.15, 0.8 - i * 0.25),
            color: ["#4285F4", "#34A853", "#EA4335", "#FBBC04"][i % 4],
          }));
      shapes.push(pptxRect(nextId++, "BCS Chart Card", emu(5.75), emu(1.8), emu(6.98), emu(2.8), "#F8F9FA", "#DADCE0", 15000, "roundRect", 6000));
      shapes.push(pptxTextBox(nextId++, "BCS Chart Title", emu(6.02), emu(1.96), emu(6.4), emu(0.38), [{ text: slide.chartTitle || "Phân bổ chi tiết", size: 15.5, bold: true, color: "#202124" }]));
      const barColors = ["#4285F4", "#34A853", "#EA4335", "#FBBC04"];
      bars.forEach((b, i) => {
        const by = 2.48 + i * 0.66;
        const bCol = b.color || barColors[i % 4];
        const pct = Math.max(0.08, Math.min(1, Number(b.pct) || 0.4));
        shapes.push(pptxTextBox(nextId++, `Bar Lbl ${i}`, emu(6.02), emu(by), emu(3.2), emu(0.3), [{ text: b.label || "", size: 13.5, bold: true, color: "#202124" }]));
        shapes.push(pptxTextBox(nextId++, `Bar Val ${i}`, emu(9.15), emu(by), emu(3.25), emu(0.3), [{ text: b.valueText || "", size: 13, bold: true, color: bCol, align: "r" }], { align: "r" }));
        shapes.push(pptxRect(nextId++, `Bar Track ${i}`, emu(6.02), emu(by + 0.32), emu(6.38), emu(0.22), "#E2E8F0", null, 0, "roundRect", 50000));
        shapes.push(pptxRect(nextId++, `Bar Fill ${i}`, emu(6.02), emu(by + 0.32), emu(Math.max(0.45, 6.38 * pct)), emu(0.22), bCol, null, 0, "roundRect", 50000));
      });

      const callouts = Array.isArray(slide.calloutItems) && slide.calloutItems.length ? slide.calloutItems.slice(0, 2) : [];
      if (callouts.length) {
        shapes.push(pptxRect(nextId++, "BCS Cohort Card", emu(5.75), emu(4.82), emu(6.98), emu(1.6), "#FEF7E0", "#FBBC04", 22000, "roundRect", 6000));
        shapes.push(pptxTextBox(nextId++, "BCS Cohort Head", emu(6.02), emu(4.96), emu(6.4), emu(0.34), [{ text: (slide.calloutTitle || "ĐIỂM NHẤN NỔI BẬT").toUpperCase(), size: 11.5, bold: true, color: "#8A5300" }]));
        callouts.forEach((ci, idxC) => {
          const cx = 6.02 + idxC * 3.45;
          shapes.push(pptxTextBox(nextId++, `Cohort ${idxC}`, emu(cx), emu(5.34), emu(3.15), emu(0.95), [
            { text: ci.value || "", size: 22, bold: true, color: "#202124", spaceAfter: 2 },
            { text: ci.label || "", size: 12.5, color: "#3C4043" },
          ]));
        });
      }
      addImage(LOGO_ASSET, "GDG-HUST Logo", emu(0.55), emu(6.72), emu(3.8), emu(0.48));
    } else if (slide.layout === "dept_cards") {
      // Magazine-grade Master #50/#53: 3 Color-Topped Nested Breakdown Cards (e.g., Dev 36 / Marcom 13 / Ops 10)
      const IN = 914400;
      const emu = (v) => Math.round(v * IN);
      shapes.push(pptxTextBox(nextId++, "DC Kicker", emu(0.6), emu(0.42), emu(8.5), emu(0.36), [{ text: (slide.kicker || "PHÂN BỔ CƠ CẤU").toUpperCase(), size: 12, bold: true, color: "#34A853" }]));
      shapes.push(pptxTextBox(nextId++, "DC Title", emu(0.6), emu(0.76), emu(10.5), emu(0.62), [{ text: slide.title, size: 28, bold: true, color: "#202124" }]));
      shapes.push(pptxRect(nextId++, "DC Rule", emu(0.6), emu(1.48), emu(12.1), emu(0.025), "#DADCE0"));
      const groups = Array.isArray(slide.groups) && slide.groups.length
        ? slide.groups.slice(0, 3)
        : bullets.slice(0, 3).map((b, i) => ({
            name: b.split(":")[0].trim(),
            count: `0${i + 1}`,
            pct: "",
            color: ["#4285F4", "#EA4335", "#34A853"][i % 3],
            subs: [[b, ""]],
          }));
      const pal = [
        { hex: "#4285F4", soft: "#E8F0FE", ink: "#174EA6" },
        { hex: "#EA4335", soft: "#FCE8E6", ink: "#A50E0E" },
        { hex: "#34A853", soft: "#E6F4EA", ink: "#0D652D" },
      ];
      const gw = groups.length === 2 ? 5.85 : 3.85;
      const gStep = groups.length === 2 ? 6.24 : 4.14;
      groups.forEach((g, idxG) => {
        const p = pal[idxG % 3];
        const colHex = g.color || p.hex;
        const x = 0.6 + idxG * gStep;
        shapes.push(pptxRect(nextId++, `DC Card ${idxG}`, emu(x), emu(1.82), emu(gw), emu(4.56), idxG === groups.length - 1 ? "#F1F3F4" : "#F8F9FA", "#DADCE0", 16000, "roundRect", 6000));
        shapes.push(pptxRect(nextId++, `DC Top ${idxG}`, emu(x), emu(1.82), emu(gw), emu(0.16), colHex));
        shapes.push(pptxTextBox(nextId++, `DC Name ${idxG}`, emu(x + 0.24), emu(2.14), emu(gw - 0.48), emu(0.42), [{ text: g.name || "", size: 19, bold: true, color: "#202124" }]));
        shapes.push(pptxTextBox(nextId++, `DC Num ${idxG}`, emu(x + 0.24), emu(2.64), emu(1.45), emu(0.8), [{ text: String(g.count || ""), size: 40, bold: true, color: colHex }]));
        if (g.pct) {
          shapes.push(pptxTextBox(nextId++, `DC Pct ${idxG}`, emu(x + 1.65), emu(2.84), emu(gw - 1.9), emu(0.42), [{ text: g.pct, size: 12, bold: true, color: p.ink, align: "ctr" }], { fill: p.soft, prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }));
        }
        shapes.push(pptxRect(nextId++, `DC Div ${idxG}`, emu(x + 0.24), emu(3.62), emu(gw - 0.48), emu(0.02), "#DADCE0"));
        (g.subs || []).slice(0, 4).forEach((sub, si) => {
          const sy = 3.84 + si * 0.66;
          shapes.push(pptxRect(nextId++, `DC Sub ${idxG}_${si}`, emu(x + 0.24), emu(sy), emu(gw - 0.48), emu(0.54), "#FFFFFF", "#DADCE0", 12000, "roundRect", 10000));
          shapes.push(pptxRect(nextId++, `DC SubBar ${idxG}_${si}`, emu(x + 0.24), emu(sy), emu(0.09), emu(0.54), colHex));
          shapes.push(pptxTextBox(nextId++, `DC SubL ${idxG}_${si}`, emu(x + 0.44), emu(sy + 0.08), emu(gw - 1.8), emu(0.36), [{ text: sub[0] || "", size: 13.5, bold: true, color: "#202124" }], { anchor: "ctr" }));
          if (sub[1]) {
            shapes.push(pptxTextBox(nextId++, `DC SubR ${idxG}_${si}`, emu(x + gw - 1.62), emu(sy + 0.08), emu(1.26), emu(0.36), [{ text: sub[1], size: 12.5, bold: true, color: p.ink, align: "r" }], { align: "r", anchor: "ctr" }));
          }
        });
      });
      const gr = elObj || CLUB_ELEMENTS.sticker_growth;
      addImage(gr.src, gr.label, emu(11.42), emu(0.42), emu(1.25), emu(1.02));
      addImage(LOGO_ASSET, "GDG-HUST Logo", emu(0.55), emu(6.72), emu(3.8), emu(0.48));
    } else if (slide.layout === "framed_projects") {
      // Magazine-grade Master #44: Vibrant Yellow/Blue Outer Frame + 3 Structured Project Cards
      const IN = 914400;
      const emu = (v) => Math.round(v * IN);
      slideBgHex = hexClean(acc.hex);
      shapes.push(pptxRect(nextId++, "FP Stage", emu(0.38), emu(0.34), emu(12.57), emu(6.82), "#FFFFFF", null, 0, "roundRect", 3000));
      shapes.push(pptxTextBox(nextId++, "FP Kicker", emu(0.78), emu(0.62), emu(8.8), emu(0.34), [{ text: (slide.kicker || "DỰ ÁN TRỌNG ĐIỂM").toUpperCase(), size: 11.5, bold: true, color: acc.text }]));
      shapes.push(pptxTextBox(nextId++, "FP Title", emu(0.78), emu(0.94), emu(10.2), emu(0.58), [{ text: slide.title, size: 27, bold: true, color: "#202124" }]));
      const coder = elObj || CLUB_ELEMENTS.sticker_coder;
      addImage(coder.src, coder.label, emu(11.42), emu(0.54), emu(1.12), emu(1.12));

      const cards = Array.isArray(slide.cards) && slide.cards.length
        ? slide.cards.slice(0, 3)
        : bullets.slice(0, 3).map((b, i) => ({
            tag: `MỤC 0${i + 1}`,
            title: b.split(":")[0].trim(),
            desc: b.split(":").slice(1).join(":").trim() || b,
            foot: "",
          }));
      const cPal = [
        { hex: "#4285F4", soft: "#E8F0FE", ink: "#174EA6" },
        { hex: "#EA4335", soft: "#FCE8E6", ink: "#A50E0E" },
        { hex: "#34A853", soft: "#E6F4EA", ink: "#0D652D" },
      ];
      const cw = cards.length === 2 ? 5.65 : 3.74;
      const cStep = cards.length === 2 ? 6.02 : 3.98;
      cards.forEach((c, i) => {
        const p = cPal[i % 3];
        const cx = 0.78 + i * cStep;
        shapes.push(pptxRect(nextId++, `FP Card ${i}`, emu(cx), emu(1.86), emu(cw), emu(4.28), "#F8F9FA", c.color || p.hex, 24000, "roundRect", 7000));
        if (c.tag) {
          shapes.push(pptxTextBox(nextId++, `FP Tag ${i}`, emu(cx + 0.22), emu(2.12), emu(2.65), emu(0.36), [{ text: c.tag.toUpperCase(), size: 10.5, bold: true, color: p.ink, align: "ctr" }], { fill: p.soft, prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }));
        }
        shapes.push(pptxTextBox(nextId++, `FP CTitle ${i}`, emu(cx + 0.22), emu(2.62), emu(cw - 0.44), emu(0.74), [{ text: c.title || "", size: 19, bold: true, color: "#202124" }]));
        shapes.push(pptxTextBox(nextId++, `FP CDesc ${i}`, emu(cx + 0.22), emu(3.42), emu(cw - 0.44), emu(1.78), [{ text: c.desc || "", size: 13, color: "#3C4043" }]));
        if (c.foot) {
          shapes.push(pptxRect(nextId++, `FP CLine ${i}`, emu(cx + 0.22), emu(5.32), emu(cw - 0.44), emu(0.02), "#DADCE0"));
          shapes.push(pptxTextBox(nextId++, `FP CFoot ${i}`, emu(cx + 0.22), emu(5.44), emu(cw - 0.44), emu(0.56), [{ text: c.foot, size: 11.8, bold: true, color: p.ink }]));
        }
      });
      addImage(LOGO_ASSET, "GDG-HUST Logo", emu(0.78), emu(6.46), emu(3.55), emu(0.46));
    } else if (slide.layout === "dark_timeline") {
      // Magazine-grade Master #68/#69: Dark Carbon #202124 + 3 Connected Numbered Milestone Cards
      const IN = 914400;
      const emu = (v) => Math.round(v * IN);
      slideBgHex = "202124";
      shapes.push(pptxTextBox(nextId++, "DTL Kicker", emu(0.65), emu(0.5), emu(7.4), emu(0.36), [{ text: `// ${(slide.kicker || "TECH ROADMAP").toUpperCase()}`, size: 12, bold: true, color: "#8AB4F8", font: "Roboto Mono" }]));
      shapes.push(pptxTextBox(nextId++, "DTL Title", emu(0.65), emu(0.88), emu(7.8), emu(0.66), [{ text: slide.title, size: 30, bold: true, color: "#FFFFFF" }]));
      const lap = elObj || CLUB_ELEMENTS.sticker_laptop;
      addImage(lap.src, lap.label, emu(8.25), emu(0.54), emu(1.36), emu(0.66));
      shapes.push(pptxTextBox(nextId++, "DTL Badge", emu(9.78), emu(0.72), emu(2.85), emu(0.44), [{ text: (slide.subtitle || "PRODUCT & TEAMWORK").toUpperCase(), size: 11, bold: true, color: "#202124", align: "ctr", font: "Roboto Mono" }], { fill: "#34A853", prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }));

      shapes.push(pptxRect(nextId++, "DTL Track", emu(1.4), emu(2.32), emu(10.5), emu(0.06), "#3C4043", null, 0, "roundRect", 50000));
      const steps = Array.isArray(slide.steps) && slide.steps.length
        ? slide.steps.slice(0, 4)
        : bullets.slice(0, 3).map((b, i) => ({
            date: `CHẶNG 0${i + 1}`,
            title: b.split(":")[0].trim(),
            bullets: [b.split(":").slice(1).join(":").trim() || b],
          }));
      const sCols = ["#4285F4", "#FBBC04", "#34A853", "#EA4335"];
      const count = Math.max(2, steps.length);
      const sw = count === 4 ? 2.86 : count === 2 ? 5.85 : 3.84;
      const sStep = count === 4 ? 3.08 : count === 2 ? 6.24 : 4.12;
      steps.forEach((st, i) => {
        const col = st.color || sCols[i % 4];
        const x = 0.65 + i * sStep;
        const darkInk = col === "#FBBC04" ? "#202124" : "#FFFFFF";
        shapes.push(pptxTextBox(nextId++, `DTL Node ${i}`, emu(x + sw / 2 - 0.38), emu(1.96), emu(0.76), emu(0.76), [{ text: `0${i + 1}`, size: 17, bold: true, color: darkInk, align: "ctr" }], { fill: col, prst: "ellipse", align: "ctr", anchor: "ctr" }));
        shapes.push(pptxRect(nextId++, `DTL Card ${i}`, emu(x), emu(2.98), emu(sw), emu(3.32), "#292A2D", col, 22000, "roundRect", 7000));
        if (st.date) {
          shapes.push(pptxTextBox(nextId++, `DTL Date ${i}`, emu(x + 0.22), emu(3.18), emu(Math.min(2.35, sw - 0.44)), emu(0.34), [{ text: st.date, size: 11, bold: true, color: darkInk, align: "ctr", font: "Roboto Mono" }], { fill: col, prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }));
        }
        shapes.push(pptxTextBox(nextId++, `DTL STitle ${i}`, emu(x + 0.22), emu(3.66), emu(sw - 0.44), emu(0.64), [{ text: st.title || "", size: 16.5, bold: true, color: "#FFFFFF" }]));
        const sPts = Array.isArray(st.bullets) && st.bullets.length ? st.bullets : [];
        shapes.push(pptxTextBox(nextId++, `DTL SBody ${i}`, emu(x + 0.22), emu(4.38), emu(sw - 0.44), emu(1.78), sPts.map((pt) => ({ text: pt, size: 12.5, color: "#E8EAED", bullet: true, spaceAfter: 8 }))));
      });
      shapes.push(pptxTextBox(nextId++, "DTL Foot", emu(0.65), emu(6.72), emu(6.2), emu(0.38), [{ text: "GDG on Campus · Hanoi University of Science and Technology", size: 11, color: "#9AA0A6" }]));
    } else if (slide.layout === "hero_pillars") {
      // Magazine-grade Master #30/#55: Full-Bleed Vibrant Red/Blue Hero Top + 3 Crisp White Role Cards Bottom
      const IN = 914400;
      const emu = (v) => Math.round(v * IN);
      slideBgHex = hexClean(acc.hex);
      shapes.push(pptxTextBox(nextId++, "HP Kicker", emu(0.65), emu(0.56), emu(3.8), emu(0.4), [{ text: (slide.kicker || "TRỌNG TÂM NĂM HỌC").toUpperCase(), size: 11.5, bold: true, color: "#FFFFFF", align: "ctr" }], { fill: acc.text, prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }));
      shapes.push(pptxTextBox(nextId++, "HP Title", emu(0.65), emu(1.18), emu(9.1), emu(1.45), [
        { text: slide.title, size: 40, bold: true, color: "#FFFFFF", spaceAfter: 6 },
        ...(slide.subtitle ? [{ text: slide.subtitle, size: 17.5, bold: true, color: "#FEF08A" }] : []),
      ]));
      if (slide.leadCopy) {
        shapes.push(pptxTextBox(nextId++, "HP Lead", emu(0.65), emu(2.74), emu(8.9), emu(0.86), [{ text: slide.leadCopy, size: 15.5, color: "#FFFFFF" }]));
      }
      const idea = elObj || CLUB_ELEMENTS.sticker_idea;
      addImage(idea.src, idea.label, emu(10.45), emu(0.84), emu(2.1), emu(2.8));

      const cards = Array.isArray(slide.cards) && slide.cards.length
        ? slide.cards.slice(0, 3)
        : bullets.slice(0, 3).map((b, i) => ({
            tag: ["DEVELOPER", "MARCOM", "OPERATION"][i % 3],
            title: b.split(":")[0].trim(),
            desc: b.split(":").slice(1).join(":").trim() || b,
          }));
      const rCols = ["#4285F4", "#FBBC04", "#34A853"];
      cards.forEach((c, i) => {
        const col = c.color || rCols[i % 3];
        const x = 0.65 + i * 4.12;
        shapes.push(pptxRect(nextId++, `HP Card ${i}`, emu(x), emu(3.86), emu(3.84), emu(2.42), "#FFFFFF", null, 0, "roundRect", 7000));
        shapes.push(pptxRect(nextId++, `HP Bar ${i}`, emu(x), emu(3.86), emu(3.84), emu(0.14), col));
        shapes.push(pptxTextBox(nextId++, `HP Tag ${i}`, emu(x + 0.24), emu(4.14), emu(1.75), emu(0.32), [{ text: (c.tag || "").toUpperCase(), size: 10.5, bold: true, color: col === "#FBBC04" ? "#202124" : "#FFFFFF", align: "ctr" }], { fill: col, prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }));
        shapes.push(pptxTextBox(nextId++, `HP RTitle ${i}`, emu(x + 0.24), emu(4.56), emu(3.36), emu(0.42), [{ text: c.title || "", size: 17.5, bold: true, color: "#202124" }]));
        shapes.push(pptxTextBox(nextId++, `HP RDesc ${i}`, emu(x + 0.24), emu(5.02), emu(3.36), emu(1.12), [{ text: c.desc || "", size: 12.5, color: "#3C4043" }]));
      });
      shapes.push(pptxRect(nextId++, "HP Logo Pill", emu(0.65), emu(6.52), emu(4.1), emu(0.58), "#FFFFFF", null, 0, "roundRect", 50000));
      addImage(LOGO_ASSET, "GDG-HUST Logo", emu(0.88), emu(6.59), emu(3.65), emu(0.45));
    } else if (slide.layout === "action_qr") {
      // Magazine-grade Master #45/#53: Split Schedule & Actions Left + Google-Framed QR Placeholder Right
      const IN = 914400;
      const emu = (v) => Math.round(v * IN);
      shapes.push(pptxTextBox(nextId++, "QR Kicker", emu(0.62), emu(0.44), emu(8.5), emu(0.36), [{ text: (slide.kicker || "HÀNH ĐỘNG TIẾP THEO").toUpperCase(), size: 12, bold: true, color: "#4285F4" }]));
      shapes.push(pptxTextBox(nextId++, "QR Title", emu(0.62), emu(0.8), emu(10.5), emu(0.62), [{ text: slide.title, size: 28, bold: true, color: "#202124" }]));
      shapes.push(pptxRect(nextId++, "QR Rule", emu(0.62), emu(1.52), emu(12.1), emu(0.025), "#DADCE0"));

      shapes.push(pptxRect(nextId++, "QR Sched", emu(0.62), emu(1.86), emu(7.1), emu(1.48), "#E8F0FE", "#4285F4", 20000, "roundRect", 7000));
      shapes.push(pptxTextBox(nextId++, "QR Sched Txt", emu(0.88), emu(1.98), emu(6.55), emu(1.24), [
        { text: "THỜI GIAN DỰ KIẾN", size: 11, bold: true, color: "#174EA6", spaceAfter: 3 },
        { text: slide.scheduleTitle || slide.subtitle || "Theo thông báo BTC", size: 21, bold: true, color: "#202124", spaceAfter: 4 },
        ...(slide.scheduleNote ? [{ text: slide.scheduleNote, size: 12.5, color: "#3C4043" }] : []),
      ]));

      const actCols = ["#34A853", "#EA4335", "#FBBC04"];
      bullets.slice(0, 3).forEach((b, i) => {
        const ay = 3.68 + i * 1.1;
        shapes.push(pptxRect(nextId++, `QR Act ${i}`, emu(0.62), emu(ay), emu(7.1), emu(0.96), "#F8F9FA", "#DADCE0", 15000, "roundRect", 7000));
        shapes.push(pptxTextBox(nextId++, `QR Num ${i}`, emu(0.84), emu(ay + 0.21), emu(0.54), emu(0.54), [{ text: String(i + 1), size: 15, bold: true, color: "#FFFFFF", align: "ctr" }], { fill: actCols[i % 3], prst: "ellipse", align: "ctr", anchor: "ctr" }));
        shapes.push(pptxTextBox(nextId++, `QR ActTxt ${i}`, emu(1.54), emu(ay + 0.14), emu(5.96), emu(0.72), [{ text: b, size: 14, bold: true, color: "#202124" }], { anchor: "ctr" }));
      });

      shapes.push(pptxRect(nextId++, "QR Outer", emu(8.12), emu(1.86), emu(4.6), emu(4.5), "#F8F9FA", "#4285F4", 26000, "roundRect", 8000));
      shapes.push(pptxTextBox(nextId++, "QR Head", emu(8.42), emu(2.08), emu(4.0), emu(0.4), [{ text: "QUÉT MÃ QR TẠI ĐÂY", size: 15, bold: true, color: "#174EA6", align: "ctr" }], { align: "ctr" }));
      shapes.push(pptxRect(nextId++, "QR Dashed", emu(8.92), emu(2.64), emu(3.0), emu(2.65), "#FFFFFF", "#4285F4", 24000, "roundRect", 6000, "dash"));
      addImage(CLUB_ELEMENTS.b1_blue.src, "B1 HUST", emu(9.88), emu(3.1), emu(1.08), emu(1.2));
      shapes.push(pptxTextBox(nextId++, "QR Hint", emu(9.1), emu(4.42), emu(2.64), emu(0.74), [{ text: slide.qrCaption || "Chèn mã QR bình chọn\n& đăng ký tại đây", size: 11.5, bold: true, color: "#5F6368", align: "ctr" }], { align: "ctr", anchor: "ctr" }));
      addImage(LOGO_ASSET, "GDG-HUST Logo", emu(0.62), emu(6.72), emu(3.8), emu(0.48));
    } else if (slide.layout === "split_color") {
      // Master Template #54: Left crisp white copy + Right 45% solid Google vibrant color hero block + sticker
      const splitX = 6700000;
      shapes.push(pptxRect(nextId++, "Right Color Panel", splitX, 0, W - splitX, H, acc.hex));
      shapes.push(
        pptxTextBox(nextId++, "Split Kicker", 680000, 720000, 5400000, 380000, [
          { text: (slide.kicker || "ĐIỂM NHẤN").toUpperCase(), size: 12, bold: true, color: acc.hex },
        ])
      );
      shapes.push(
        pptxTextBox(nextId++, "Split Title", 680000, 1140000, 5500000, 1100000, [
          { text: slide.title, size: 30, bold: true, color: "#202124" },
        ])
      );
      shapes.push(
        pptxTextBox(
          nextId++,
          "Split Bullets",
          680000,
          2360000,
          5500000,
          3400000,
          (bullets.length ? bullets.slice(0, 4) : ["Nội dung trọng tâm của phần này"]).map((b) => ({
            text: b,
            size: 16,
            color: "#3C4043",
            bullet: true,
            spaceAfter: 12,
          }))
        )
      );
      const rightTxtColor = slide.accent === "yellow" ? "#202124" : "#FFFFFF";
      shapes.push(
        pptxTextBox(
          nextId++,
          "Right Feature Copy",
          splitX + 480000,
          960000,
          W - splitX - 960000,
          2300000,
          [
            { text: slide.subtitle || slide.title, size: 28, bold: true, color: rightTxtColor, align: "ctr", spaceAfter: 8 },
          ],
          { align: "ctr", anchor: "ctr" }
        )
      );
      const art = elObj || CLUB_ELEMENTS.sticker_coder;
      const aw = 2650000;
      const ah = Math.min(2650000, Math.round(aw / (art.aspect || 1.0)));
      addImage(art.src, art.label, splitX + Math.round((W - splitX - aw) / 2), 3680000, aw, ah);
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else if (slide.layout === "framed_card") {
      // Master Template #43 / #44 / #45: Bold Google 4-color outer border wrapping crisp white 2-col card
      slideBgHex = hexClean(acc.hex);
      shapes.push(pptxRect(nextId++, "Framed Inner Card", 460000, 420000, W - 920000, H - 840000, "#FFFFFF"));
      shapes.push(
        pptxTextBox(nextId++, "Frame Title", 900000, 820000, 9600000, 820000, [
          { text: slide.title, size: 30, bold: true, color: "#202124" },
        ])
      );
      const leftItems = bullets.slice(0, Math.ceil(bullets.length / 2));
      const rightItems = bullets.slice(Math.ceil(bullets.length / 2), 4);
      shapes.push(
        pptxTextBox(
          nextId++,
          "Frame Col Left",
          900000,
          1850000,
          4800000,
          3600000,
          (leftItems.length ? leftItems : ["Nội dung trọng tâm 1"]).map((b) => ({
            text: b,
            size: 16,
            color: "#3C4043",
            bullet: true,
            spaceAfter: 12,
          }))
        )
      );
      if (rightItems.length) {
        shapes.push(
          pptxTextBox(
            nextId++,
            "Frame Col Right",
            6050000,
            1850000,
            4800000,
            3000000,
            rightItems.map((b) => ({
              text: b,
              size: 16,
              color: "#3C4043",
              bullet: true,
              spaceAfter: 12,
            }))
          )
        );
      }
      const art = elObj || CLUB_ELEMENTS.sticker_growth;
      addImage(art.src, art.label, 9050000, 4250000, 2100000, Math.min(1850000, Math.round(2100000 / (art.aspect || 1.0))));
      addImage(LOGO_ASSET, "GDG-HUST Logo", 900000, 5660000, 3550000, 454000);
    } else if (slide.layout === "columns") {
      // Master Template #49 / #50 / #53: Bold headline + 2 or 3 editorial columns with colored Google top bars
      shapes.push(pptxTextBox(nextId++, "Columns Head", 640000, 520000, 10800000, 740000, [{ text: slide.title, size: 30, bold: true, color: "#202124" }]));
      const items = bullets.length ? bullets.slice(0, 3) : ["Trụ cột 1: Nội dung", "Trụ cột 2: Thực hành", "Trụ cột 3: Kết nối"];
      const count = Math.max(2, items.length);
      const gap = 360000;
      const totalW = 10900000;
      const colW = Math.round((totalW - gap * (count - 1)) / count);
      const colColors = ["#4285F4", "#EA4335", "#34A853", "#FBBC04"];
      items.forEach((b, i) => {
        const cx = 640000 + i * (colW + gap);
        const parts = String(b).split(/\s*[:—–-]\s+/);
        const sub = parts.length > 1 && parts[0].length <= 42 ? parts[0] : `Điểm 0${i + 1}`;
        const body = parts.length > 1 && parts[0].length <= 42 ? parts.slice(1).join(" — ") : b;
        const cardFill = i === count - 1 ? "#F1F3F4" : "#FFFFFF";
        shapes.push(pptxRect(nextId++, `Col Card ${i + 1}`, cx, 1600000, colW, 3850000, cardFill, "#E2E8F0", 12700, "roundRect"));
        shapes.push(pptxRect(nextId++, `Col Top ${i + 1}`, cx, 1600000, colW, 130000, colColors[i % 4]));
        shapes.push(
          pptxTextBox(nextId++, `Col Body ${i + 1}`, cx + 240000, 1980000, colW - 480000, 3200000, [
            { text: sub, size: 19, bold: true, color: colColors[i % 4], spaceAfter: 12 },
            { text: body, size: 15, color: "#3C4043" },
          ])
        );
      });
      const art = elObj || CLUB_ELEMENTS.sticker_idea;
      addImage(art.src, art.label, 10250000, 5600000, 1280000, 1050000);
      addImage(LOGO_ASSET, "GDG-HUST Logo", 640000, 6020000, 3650000, 466000);
    } else if (slide.layout === "timeline") {
      // Master Template #77 / #81 / #84: Horizontal connected Google 4-color flow steps
      shapes.push(pptxTextBox(nextId++, "Timeline Head", 640000, 520000, 10800000, 740000, [{ text: slide.title, size: 30, bold: true, color: "#202124" }]));
      const items = bullets.length ? bullets.slice(0, 4) : ["Bước 1", "Bước 2", "Bước 3", "Bước 4"];
      const count = items.length;
      const gap = 300000;
      const totalW = 10900000;
      const boxW = Math.round((totalW - gap * (count - 1)) / count);
      const stepColors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
      shapes.push(pptxRect(nextId++, "Timeline Track", 900000, 2240000, 10300000, 45000, "#CBD5E1"));
      items.forEach((b, i) => {
        const cx = 640000 + i * (boxW + gap);
        const col = stepColors[i % 4];
        shapes.push(
          pptxTextBox(
            nextId++,
            `Step Node ${i + 1}`,
            cx + Math.round((boxW - 760000) / 2),
            1880000,
            760000,
            760000,
            [{ text: `0${i + 1}`, size: 20, bold: true, color: "#FFFFFF", align: "ctr" }],
            { fill: col, prst: "ellipse", align: "ctr", anchor: "ctr" }
          )
        );
        shapes.push(pptxRect(nextId++, `Step Card ${i + 1}`, cx, 2900000, boxW, 2550000, "#F8FAFC", col, 19050, "roundRect"));
        shapes.push(
          pptxTextBox(nextId++, `Step Text ${i + 1}`, cx + 180000, 3150000, boxW - 360000, 2100000, [
            { text: b, size: 15, bold: true, color: "#202124", align: "ctr" },
          ], { align: "ctr", anchor: "ctr" })
        );
      });
      addImage(LOGO_ASSET, "GDG-HUST Logo", 640000, 6020000, 3650000, 466000);
    } else if (slide.layout === "dark_tech") {
      // Master Template #68 / #69 / #71: Google Carbon #202124 dark spotlight slide with bright Google accents
      slideBgHex = "202124";
      shapes.push(
        pptxTextBox(nextId++, "Dark Kicker", 720000, 620000, 6200000, 380000, [
          { text: `// ${(slide.kicker || "GDG-HUST TECH SPOTLIGHT").toUpperCase()}`, size: 13, bold: true, color: "#8AB4F8", font: "Roboto Mono" },
        ])
      );
      shapes.push(
        pptxTextBox(nextId++, "Dark Title", 720000, 1060000, 7400000, 960000, [
          { text: slide.title, size: 32, bold: true, color: "#FFFFFF" },
        ])
      );
      const pillCols = ["#4285F4", "#34A853", "#FBBC04", "#EA4335"];
      (bullets.length ? bullets.slice(0, 4) : ["Công nghệ cốt lõi & Demo trực tiếp"]).forEach((b, i) => {
        const cy = 2250000 + i * 860000;
        shapes.push(pptxRect(nextId++, `Dark Accent Bar ${i + 1}`, 720000, cy + 80000, 110000, 520000, pillCols[i % 4]));
        shapes.push(
          pptxTextBox(nextId++, `Dark Item ${i + 1}`, 980000, cy, 7100000, 720000, [
            { text: b, size: 16, color: "#E8EAED" },
          ], { anchor: "ctr" })
        );
      });
      shapes.push(
        pptxTextBox(
          nextId++,
          "Dark Callout Circle",
          8600000,
          720000,
          2650000,
          1200000,
          [{ text: slide.subtitle || "HANDS-ON · LIVE", size: 14, bold: true, color: "#202124", align: "ctr" }],
          { fill: "#34A853", prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr" }
        )
      );
      const art = elObj || CLUB_ELEMENTS.sticker_laptop;
      const aw = 3000000;
      const ah = Math.min(2700000, Math.round(aw / (art.aspect || 1.2)));
      addImage(art.src, art.label, 8550000, 2650000, aw, ah);
      shapes.push(
        pptxTextBox(nextId++, "Dark Foot", 720000, 6100000, 5600000, 380000, [
          { text: "GDG on Campus · Hanoi University of Science and Technology", size: 11, color: "#9AA0A6" },
        ])
      );
    } else if (slide.layout === "quote") {
      // Master Template #58: Centered editorial big quote with Google accent highlight
      shapes.push(pptxRect(nextId++, "Quote Top Bar", 5350000, 1280000, 1500000, 95000, acc.hex));
      shapes.push(
        pptxTextBox(
          nextId++,
          "Quote Headline",
          1150000,
          1650000,
          9900000,
          2900000,
          [{ text: `“${slide.title}”`, size: 38, bold: true, color: "#202124", align: "ctr" }],
          { align: "ctr", anchor: "ctr" }
        )
      );
      if (slide.subtitle || slide.kicker) {
        shapes.push(
          pptxTextBox(
            nextId++,
            "Quote Attr",
            2200000,
            4680000,
            7800000,
            620000,
            [{ text: `— ${slide.subtitle || slide.kicker}`, size: 17, bold: true, color: acc.hex, align: "ctr" }],
            { align: "ctr" }
          )
        );
      }
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else if (slide.layout === "question") {
      addImage(FRAMES.green_alt, "GDG Question Frame", 0, 0, W, H);
      shapes.push(
        pptxTextBox(
          nextId++,
          "Question Highlight",
          1650000,
          2250000,
          8900000,
          2150000,
          [
            { text: slide.title, size: 36, bold: true, color: "#000000", align: "ctr", spaceAfter: 10 },
            ...(slide.subtitle ? [{ text: slide.subtitle, size: 16, color: acc.hex, bold: true, align: "ctr" }] : []),
          ],
          { align: "ctr", anchor: "ctr" }
        )
      );
      addImage(LOGO_ASSET, "GDG-HUST Logo", 7250000, 5460000, 3850000, 492000);
    } else if (slide.layout === "closing") {
      if (tpl.masterStyle) {
        slideBgHex = hexClean(GDG_COLORS.green.hex);
        shapes.push(pptxRect(nextId++, "Inner White Stage", 460000, 420000, W - 920000, H - 840000, "#FFFFFF"));
        addImage(LOGO_ASSET, "GDG-HUST Logo", 900000, 860000, 3800000, 486000);
        shapes.push(
          pptxTextBox(
            nextId++,
            "Closing Title",
            900000,
            2150000,
            6600000,
            2450000,
            [
              { text: slide.title, size: 44, bold: true, color: "#202124", spaceAfter: 12 },
              ...(slide.subtitle ? [{ text: slide.subtitle, size: 18, color: "#5F6368" }] : []),
            ],
            { anchor: "ctr" }
          )
        );
        const closeSticker = elObj || CLUB_ELEMENTS.sticker_highfive;
        addImage(closeSticker.src, closeSticker.label, 8150000, 2450000, 3300000, 3250000);
      } else {
        addImage(FRAMES.green, "GDG Closing Frame", 0, 0, W, H);
        addImage(LOGO_ASSET, "GDG-HUST Logo", 920000, 1220000, 3960000, 506000);
        shapes.push(
          pptxTextBox(
            nextId++,
            "Closing Title",
            760000,
            2450000,
            5000000,
            2300000,
            [
              { text: slide.title, size: 42, bold: true, color: "#000000", spaceAfter: 12 },
              ...(slide.subtitle ? [{ text: slide.subtitle, size: 16, color: "#5F6368" }] : []),
            ],
            { anchor: "ctr" }
          )
        );
        const closeAsset = elObj ? elObj.src : CLUB_ELEMENTS.doodle_happy.src;
        addImage(closeAsset, "Closing Doodle", 5750000, 2120000, 2950000, 2480000);
      }
    } else if (slide.layout === "agenda") {
      // Exact EP 1.0 / EP 2.0 Agenda Icon Grid
      shapes.push(pptxTextBox(nextId++, "Agenda Head", 480000, 450000, 10800000, 620000, [{ text: slide.title, size: 28, bold: true, color: "#535353" }]));
      shapes.push(pptxRect(nextId++, "Header Rule", 380000, 1180000, 11200000, 16000, "#5F6368"));
      const items = bullets.slice(0, 6);
      items.forEach((item, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const ix = 760000 + col * 5550000;
        const iy = 1850000 + row * 1850000;
        addImage(AGENDA_ICONS[i % AGENDA_ICONS.length], `Icon ${i + 1}`, ix, iy, 1180000, 1280000);
        shapes.push(
          pptxTextBox(
            nextId++,
            `Agenda Item ${i + 1}`,
            ix + 1420000,
            iy + 100000,
            3750000,
            1150000,
            [{ text: item, size: 20, bold: true, color: "#434343" }],
            { anchor: "ctr" }
          )
        );
      });
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else if (slide.layout === "pills_split") {
      // Exact EP 2.0 page 6 (Job Description + 4 Google colored rounded capsules)
      shapes.push(
        pptxTextBox(
          nextId++,
          "Split Title",
          560000,
          1700000,
          4600000,
          2900000,
          [{ text: slide.title, size: 34, bold: true, color: "#535353", align: "ctr" }],
          { align: "ctr", anchor: "ctr" }
        )
      );
      shapes.push(pptxRect(nextId++, "Vertical Divider", 5760000, 760000, 18000, 4750000, "#757575"));
      const pillColors = ["#FBBC04", "#EA4335", "#4285F4", "#34A853"];
      const items = bullets.slice(0, 4);
      const pillH = items.length <= 3 ? 1220000 : 1040000;
      const gap = 240000;
      const startY = Math.round((H - 800000 - (items.length * pillH + (items.length - 1) * gap)) / 2) + 220000;
      items.forEach((b, i) => {
        shapes.push(
          pptxTextBox(
            nextId++,
            `Pill ${i + 1}`,
            6400000,
            startY + i * (pillH + gap),
            4850000,
            pillH,
            [{ text: b, size: 17, bold: true, color: "#FFFFFF", align: "ctr" }],
            { fill: pillColors[i % 4], prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr", padX: 220000 }
          )
        );
      });
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else if (slide.layout === "pillars") {
      // Exact EP 2.0 page 9 (Header + 3 horizontal pills + centered doodle)
      shapes.push(pptxTextBox(nextId++, "Pillars Head", 480000, 450000, 10800000, 620000, [{ text: slide.title, size: 28, bold: true, color: "#535353" }]));
      shapes.push(pptxRect(nextId++, "Header Rule", 380000, 1180000, 11200000, 16000, "#5F6368"));
      const pillColors = ["#34A853", "#EA4335", "#4285F4", "#FBBC04"];
      const items = bullets.slice(0, 4);
      const count = Math.max(1, items.length);
      const totalSpan = 10400000;
      const gap = 420000;
      const pillW = Math.round((totalSpan - gap * (count - 1)) / count);
      items.forEach((b, i) => {
        shapes.push(
          pptxTextBox(
            nextId++,
            `Pillar ${i + 1}`,
            900000 + i * (pillW + gap),
            1680000,
            pillW,
            1320000,
            [{ text: b, size: 18, bold: true, color: "#FFFFFF", align: "ctr" }],
            { fill: pillColors[i % 4], prst: "roundRect", roundRadius: 50000, align: "ctr", anchor: "ctr", padX: 160000 }
          )
        );
      });
      if (slide.subtitle) {
        shapes.push(
          pptxTextBox(nextId++, "Pillars Sub", 900000, 3200000, 10400000, 620000, [
            { text: slide.subtitle, size: 14, color: "#5F6368", align: "ctr" },
          ], { align: "ctr" })
        );
      }
      const dAsset = elObj ? elObj.src : CLUB_ELEMENTS.doodle_thinker.src;
      addImage(dAsset, "Center Doodle", 4950000, 4200000, 2300000, 2000000);
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    } else {
      // Exact EP 2.0 page 11 (Clean header + rule + spacious bullets left + real club element right)
      shapes.push(pptxTextBox(nextId++, "Content Head", 480000, 450000, 10800000, 620000, [{ text: slide.title, size: 28, bold: true, color: "#535353" }]));
      shapes.push(pptxRect(nextId++, "Header Rule", 380000, 1180000, 11200000, 16000, "#5F6368"));
      shapes.push(
        pptxTextBox(
          nextId++,
          "Content Bullets",
          860000,
          1850000,
          6400000,
          3900000,
          (bullets.length ? bullets : ["Nhấn trực tiếp để bổ sung nội dung..."]).map((b) => ({
            text: b,
            size: 17,
            color: "#434343",
            bullet: true,
            spaceAfter: 14,
          }))
        )
      );
      const art = elObj || CLUB_ELEMENTS.doodle_thinker;
      const aw = 3400000;
      const ah = Math.min(3400000, Math.round(aw / (art.aspect || 1.1)));
      addImage(art.src, art.label, 7750000, 2050000, aw, ah);
      addImage(LOGO_ASSET, "GDG-HUST Logo", 460000, 6100000, 3850000, 492000);
    }

    const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${slideBgHex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapes.join("\n")}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  ${rels
    .map(
      (r) =>
        `<Relationship Id="${r.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${r.target}"/>`
    )
    .join("\n  ")}
</Relationships>`;

    return { slideXml, relsXml };
  }

  async function createPptxBlob(slides, templateId) {
    const tpl = TEMPLATES[templateId] || TEMPLATES.gdg_official;

    // Collect all unique real PNG assets referenced across slides
    const neededAssets = new Set([LOGO_ASSET]);
    slides.forEach((sl) => {
      if (sl.layout === "cover") {
        if (tpl.masterStyle) neededAssets.add(CLUB_ELEMENTS.sticker_highfive.src);
        else neededAssets.add(FRAMES[sl.accent] || FRAMES.red);
      }
      if (sl.layout === "section") {
        if (tpl.masterStyle) neededAssets.add(CLUB_ELEMENTS.sticker_jumper.src);
        else neededAssets.add(FRAMES[sl.accent] || FRAMES.blue);
      }
      if (sl.layout === "stat") neededAssets.add(CLUB_ELEMENTS.sticker_presenter.src);
      if (sl.layout === "question") neededAssets.add(FRAMES.green_alt);
      if (sl.layout === "closing") {
        if (tpl.masterStyle) neededAssets.add(CLUB_ELEMENTS.sticker_highfive.src);
        else {
          neededAssets.add(FRAMES.green);
          neededAssets.add(CLUB_ELEMENTS.doodle_happy.src);
        }
      }
      if (sl.layout === "agenda") AGENDA_ICONS.forEach((p) => neededAssets.add(p));
      if (sl.layout === "content" || sl.layout === "pillars") neededAssets.add(CLUB_ELEMENTS.doodle_thinker.src);
      if (sl.layout === "split_color") neededAssets.add(CLUB_ELEMENTS.sticker_coder.src);
      if (sl.layout === "framed_card") neededAssets.add(CLUB_ELEMENTS.sticker_growth.src);
      if (sl.layout === "columns") neededAssets.add(CLUB_ELEMENTS.sticker_idea.src);
      if (sl.layout === "dark_tech" || sl.layout === "dark_timeline") neededAssets.add(CLUB_ELEMENTS.sticker_laptop.src);
      if (sl.layout === "bar_chart_stat") neededAssets.add(CLUB_ELEMENTS.sticker_presenter.src);
      if (sl.layout === "dept_cards") neededAssets.add(CLUB_ELEMENTS.sticker_growth.src);
      if (sl.layout === "framed_projects") neededAssets.add(CLUB_ELEMENTS.sticker_coder.src);
      if (sl.layout === "hero_pillars") neededAssets.add(CLUB_ELEMENTS.sticker_idea.src);
      if (sl.layout === "action_qr") neededAssets.add(CLUB_ELEMENTS.b1_blue.src);
      if (sl.elementId && CLUB_ELEMENTS[sl.elementId]) neededAssets.add(CLUB_ELEMENTS[sl.elementId].src);
    });

    const mediaMap = new Map();
    const mediaFiles = [];
    let imgCounter = 1;
    await Promise.all(
      Array.from(neededAssets).map(async (relPath) => {
        const bytes = await loadAssetBytes(relPath);
        if (bytes && bytes.length > 0) {
          const mediaName = `img${imgCounter++}.png`;
          mediaMap.set(relPath, mediaName);
          mediaFiles.push({ name: `ppt/media/${mediaName}`, content: bytes });
        }
      })
    );

    const files = [];
    const slideOverrides = slides
      .map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`)
      .join("");

    files.push({
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides}
</Types>`,
    });

    files.push({
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`,
    });

    const sldIdLst = slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("");
    files.push({
      name: "ppt/presentation.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdLst}</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
    });

    const slideRels = slides
      .map((_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`)
      .join("");
    files.push({
      name: "ppt/_rels/presentation.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${slideRels}
</Relationships>`,
    });

    files.push({
      name: "ppt/slideMasters/slideMaster1.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`,
    });

    files.push({
      name: "ppt/slideMasters/_rels/slideMaster1.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`,
    });

    files.push({
      name: "ppt/slideLayouts/slideLayout1.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`,
    });

    files.push({
      name: "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`,
    });

    files.push({
      name: "ppt/theme/theme1.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="GDG-HUST">
  <a:themeElements>
    <a:clrScheme name="GDG-HUST">
      <a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="535353"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="4285F4"/></a:accent1><a:accent2><a:srgbClr val="EA4335"/></a:accent2>
      <a:accent3><a:srgbClr val="FBBC04"/></a:accent3><a:accent4><a:srgbClr val="34A853"/></a:accent4>
      <a:accent5><a:srgbClr val="428EFF"/></a:accent5><a:accent6><a:srgbClr val="FF5145"/></a:accent6>
      <a:hlink><a:srgbClr val="1A73E8"/></a:hlink><a:folHlink><a:srgbClr val="5F6368"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="GDG-HUST">
      <a:majorFont><a:latin typeface="Google Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Google Sans"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="GDG-HUST">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="38100"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`,
    });

    mediaFiles.forEach((m) => files.push(m));

    slides.forEach((slide, i) => {
      const { slideXml, relsXml } = buildClubSlideXml(slide, i, slides.length, tpl, mediaMap);
      files.push({ name: `ppt/slides/slide${i + 1}.xml`, content: slideXml });
      files.push({ name: `ppt/slides/_rels/slide${i + 1}.xml.rels`, content: relsXml });
    });

    return buildZipBlob(files);
  }

  // ---------- 3. Live 16:9 Direct-Editable Official Club Slide Renderer ----------
  function renderSlidePreviewHtml(slide, idx, total, templateId) {
    const tpl = TEMPLATES[templateId] || TEMPLATES.gdg_master_kit;
    const acc = GDG_COLORS[slide.accent] || GDG_COLORS.blue;
    const bullets = Array.isArray(slide.bullets) ? slide.bullets : [];
    const elObj = CLUB_ELEMENTS[slide.elementId] || null;
    const pixelCls = tpl.pixelFont ? "is-pixel-theme" : "";
    const dotBgCls = tpl.dotBackdrop ? "has-dot-bg" : "";

    // 1. COVER SLIDE (Master Template #12-#19 Colored Border + Corner Sticker, OR EP 1.0/2.0 Semicircle Frame)
    if (slide.layout === "cover") {
      if (tpl.masterStyle) {
        const coverEl = elObj || CLUB_ELEMENTS.sticker_highfive;
        return `
          <div class="prs-canvas-16x9 prs-master-frame ${pixelCls}" style="background:${acc.hex};">
            <div class="prs-master-inner">
              <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo" />
              <div class="prs-master-cover-body">
                <div class="prs-master-cover-copy">
                  <h3 class="prs-ep-hero-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập tiêu đề sự kiện...">${esc(slide.title)}</h3>
                  <p class="prs-ep-hero-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn nhập phụ đề / thời gian / địa điểm...">${esc(slide.subtitle || "")}</p>
                  <div class="prs-cover-mono prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="Host / Ban Tổ chức GDG-HUST">${esc(slide.kicker || "GDG on Campus · HUST")}</div>
                </div>
                <img src="${coverEl.src}" alt="" class="prs-master-corner-sticker" />
              </div>
            </div>
          </div>`;
      }
      const frameSrc = FRAMES[slide.accent] || FRAMES.red;
      return `
        <div class="prs-canvas-16x9 prs-tpl-framed ${pixelCls}" style="background-image:url('${frameSrc}');">
          <div class="prs-framed-stage">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo" />
            <div class="prs-cover-main">
              <h3 class="prs-ep-hero-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="NHẬP TIÊU ĐỀ SỰ KIỆN...">${esc(slide.title)}</h3>
              <p class="prs-ep-hero-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn để nhập phụ đề / thời gian / địa điểm...">${esc(slide.subtitle || "")}</p>
            </div>
            <div class="prs-cover-speaker">
              ${elObj ? `<img src="${elObj.src}" alt="" class="prs-cover-badge-art" />` : ""}
              <div class="prs-cover-mono prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="Host / Ban Tổ chức GDG-HUST">${esc(slide.kicker || "GDG on Campus · HUST")}</div>
            </div>
          </div>
        </div>`;
    }

    // 2. SECTION / CHAPTER DIVIDER (Master #27-#30 Solid Vibrant Color + Flight Path + Die-Cut Sticker, OR EP Frame)
    if (slide.layout === "section") {
      if (tpl.masterStyle) {
        const chapEl = elObj || CLUB_ELEMENTS.sticker_jumper;
        return `
          <div class="prs-canvas-16x9 prs-master-chapter ${pixelCls}" style="background:${acc.hex};">
            <svg class="prs-master-curve" viewBox="0 0 800 450" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-20,380 C180,310 380,370 590,220 C700,145 770,155 830,130" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.2" />
              <circle cx="590" cy="220" r="5" fill="#FFFFFF" opacity="0.85" />
            </svg>
            <div class="prs-master-chap-row">
              <div class="prs-master-chap-copy">
                <h3 class="prs-master-chap-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Tiêu đề chương...">${esc(slide.title)}</h3>
                <p class="prs-master-chap-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn thêm mô tả ngắn...">${esc(slide.subtitle || "")}</p>
              </div>
              <img src="${chapEl.src}" alt="" class="prs-master-chap-art" />
            </div>
            <div class="prs-master-logo-pill">
              <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            </div>
          </div>`;
      }
      const frameSrc = FRAMES[slide.accent] || FRAMES.blue;
      return `
        <div class="prs-canvas-16x9 prs-tpl-framed ${pixelCls}" style="background-image:url('${frameSrc}');">
          <div class="prs-framed-stage prs-section-stage">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo" />
            <div class="prs-section-row">
              <div class="prs-section-copy">
                <h3 class="prs-ep-section-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="TIÊU ĐỀ PHẦN...">${esc(slide.title)}</h3>
                <p class="prs-ep-section-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn thêm mô tả ngắn (tùy chọn)...">${esc(slide.subtitle || "")}</p>
              </div>
              ${elObj ? `<img src="${elObj.src}" alt="" class="prs-section-art" />` : ""}
            </div>
          </div>
        </div>`;
    }

    // 3. BIG STAT CIRCLE SLIDE (Master Template #43 & #56: Big Google Circle + Presenter Sticker!)
    if (slide.layout === "stat") {
      const presEl = elObj || CLUB_ELEMENTS.sticker_presenter;
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-stat-row">
            <div class="prs-stat-left">
              <h3 class="prs-stat-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Tiêu đề thành tích...">${esc(slide.title)}</h3>
              <p class="prs-stat-lead prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Mô tả ý nghĩa con số nổi bật...">${esc(slide.subtitle || "")}</p>
              ${
                bullets.length
                  ? `<ul class="prs-ep-bullets is-compact">
                       ${bullets.map((b, i) => `<li class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}">${formatBulletRichHtml(b)}</li>`).join("")}
                     </ul>`
                  : ""
              }
            </div>
            <div class="prs-stat-right">
              <img src="${presEl.src}" alt="" class="prs-stat-presenter" />
              <div class="prs-stat-circle" style="background:${acc.hex};">
                <span class="prs-stat-num prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="97%">${esc(slide.kicker || "100%")}</span>
                <span class="prs-stat-cap">GDG-HUST IMPACT</span>
              </div>
            </div>
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3a-1. BAR CHART & STAT SLIDE (Big Google Circle + Real Proportional Horizontal Bars + Cohort Callout)
    if (slide.layout === "bar_chart_stat") {
      const presEl = elObj || CLUB_ELEMENTS.sticker_presenter;
      const barColors = ["#4285F4", "#34A853", "#EA4335", "#FBBC04"];
      const bars = Array.isArray(slide.bars) && slide.bars.length
        ? slide.bars.slice(0, 4)
        : bullets.slice(0, 3).map((b, i) => ({
            label: b.split(":")[0].trim(),
            valueText: b.split(":").slice(1).join(":").trim() || b,
            pct: Math.max(0.18, 0.82 - i * 0.25),
            color: barColors[i % 4],
          }));
      const callouts = Array.isArray(slide.calloutItems) ? slide.calloutItems.slice(0, 2) : [];
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean prs-bcs-slide ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header is-rich">
            <span class="prs-rich-kicker" style="color:${acc.hex};">${esc(slide.kicker || "TỔNG QUAN SỐ LIỆU")}</span>
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title">${esc(slide.title)}</h3>
          </div>
          <div class="prs-bcs-grid">
            <div class="prs-bcs-left">
              <div class="prs-bcs-circle" style="background:${acc.hex};">
                <span class="prs-bcs-num prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker">${esc(slide.statNum || "100%")}</span>
                <span class="prs-bcs-cap">${esc(slide.statLabel || "ĐƠN ĐĂNG KÝ")}</span>
                ${slide.statSub ? `<span class="prs-bcs-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle">${esc(slide.statSub)}</span>` : ""}
              </div>
              <img src="${presEl.src}" alt="" class="prs-bcs-presenter" />
            </div>
            <div class="prs-bcs-right">
              <div class="prs-bcs-card">
                <div class="prs-bcs-card-head">${esc(slide.chartTitle || "Phân bổ chi tiết")}</div>
                <div class="prs-bcs-bars">
                  ${bars
                    .map((b, i) => {
                      const col = b.color || barColors[i % 4];
                      const wPct = Math.max(8, Math.min(100, Math.round((Number(b.pct) || 0.4) * 100)));
                      return `
                        <div class="prs-bcs-bar-item">
                          <div class="prs-bcs-bar-meta">
                            <strong>${esc(b.label || "")}</strong>
                            <span style="color:${col};">${esc(b.valueText || "")}</span>
                          </div>
                          <div class="prs-bcs-track"><div class="prs-bcs-fill" style="width:${wPct}%;background:${col};"></div></div>
                        </div>`;
                    })
                    .join("")}
                </div>
              </div>
              ${
                callouts.length
                  ? `<div class="prs-bcs-cohort">
                       <div class="prs-bcs-cohort-head">${esc(slide.calloutTitle || "ĐIỂM NHẤN NỔI BẬT")}</div>
                       <div class="prs-bcs-cohort-cols">
                         ${callouts.map((c) => `<div><strong>${esc(c.value || "")}</strong><span>${esc(c.label || "")}</span></div>`).join("")}
                       </div>
                     </div>`
                  : ""
              }
            </div>
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3a-2. NESTED DEPARTMENT / GROUP BREAKDOWN CARDS (3 Color-Topped Cards with Sub-team Rows)
    if (slide.layout === "dept_cards") {
      const grEl = elObj || CLUB_ELEMENTS.sticker_growth;
      const pal = [
        { hex: "#4285F4", soft: "#E8F0FE", ink: "#174EA6" },
        { hex: "#EA4335", soft: "#FCE8E6", ink: "#A50E0E" },
        { hex: "#34A853", soft: "#E6F4EA", ink: "#0D652D" },
      ];
      const groups = Array.isArray(slide.groups) && slide.groups.length
        ? slide.groups.slice(0, 3)
        : bullets.slice(0, 3).map((b, i) => ({
            name: b.split(":")[0].trim(),
            count: `0${i + 1}`,
            pct: "",
            subs: [[b, ""]],
          }));
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean prs-dc-slide ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header is-rich">
            <span class="prs-rich-kicker" style="color:#34A853;">${esc(slide.kicker || "PHÂN BỔ CƠ CẤU")}</span>
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title">${esc(slide.title)}</h3>
            <img src="${grEl.src}" alt="" class="prs-rich-head-art" />
          </div>
          <div class="prs-dc-grid" style="grid-template-columns:repeat(${groups.length}, minmax(0, 1fr));">
            ${groups
              .map((g, gi) => {
                const p = pal[gi % 3];
                const col = g.color || p.hex;
                return `
                  <div class="prs-dc-card ${gi === groups.length - 1 ? "is-tint" : ""}" style="border-top-color:${col};">
                    <div class="prs-dc-name">${esc(g.name || "")}</div>
                    <div class="prs-dc-stat-row">
                      <span class="prs-dc-count" style="color:${col};">${esc(g.count || "")}</span>
                      ${g.pct ? `<span class="prs-dc-pct" style="background:${p.soft};color:${p.ink};">${esc(g.pct)}</span>` : ""}
                    </div>
                    <div class="prs-dc-subs">
                      ${(g.subs || [])
                        .slice(0, 4)
                        .map(
                          (sub) => `
                        <div class="prs-dc-sub" style="border-left-color:${col};">
                          <strong>${esc(sub[0] || "")}</strong>
                          ${sub[1] ? `<span style="color:${p.ink};">${esc(sub[1])}</span>` : ""}
                        </div>`
                        )
                        .join("")}
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3a-3. FRAMED 3-PROJECT SHOWCASE (Master #44 Vibrant Outer Border + 3 Crisp Project Cards)
    if (slide.layout === "framed_projects") {
      const coderEl = elObj || CLUB_ELEMENTS.sticker_coder;
      const cPal = [
        { hex: "#4285F4", soft: "#E8F0FE", ink: "#174EA6" },
        { hex: "#EA4335", soft: "#FCE8E6", ink: "#A50E0E" },
        { hex: "#34A853", soft: "#E6F4EA", ink: "#0D652D" },
      ];
      const cards = Array.isArray(slide.cards) && slide.cards.length
        ? slide.cards.slice(0, 3)
        : bullets.slice(0, 3).map((b, i) => ({
            tag: `MỤC 0${i + 1}`,
            title: b.split(":")[0].trim(),
            desc: b.split(":").slice(1).join(":").trim() || b,
            foot: "",
          }));
      return `
        <div class="prs-canvas-16x9 prs-master-frame ${pixelCls}" style="background:${acc.hex};">
          <div class="prs-master-inner prs-fp-inner">
            <div class="prs-fp-head">
              <div>
                <span class="prs-rich-kicker" style="color:${acc.text};">${esc(slide.kicker || "DỰ ÁN TRỌNG ĐIỂM")}</span>
                <h3 class="prs-fc-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title">${esc(slide.title)}</h3>
              </div>
              <img src="${coderEl.src}" alt="" class="prs-fp-art" />
            </div>
            <div class="prs-fp-grid" style="grid-template-columns:repeat(${cards.length}, minmax(0, 1fr));">
              ${cards
                .map((c, ci) => {
                  const p = cPal[ci % 3];
                  return `
                    <div class="prs-fp-card" style="border-color:${c.color || p.hex};">
                      ${c.tag ? `<span class="prs-fp-tag" style="background:${p.soft};color:${p.ink};">${esc(c.tag)}</span>` : ""}
                      <h4 class="prs-fp-ctitle">${esc(c.title || "")}</h4>
                      <p class="prs-fp-cdesc">${esc(c.desc || "")}</p>
                      ${c.foot ? `<div class="prs-fp-cfoot" style="color:${p.ink};">${esc(c.foot)}</div>` : ""}
                    </div>`;
                })
                .join("")}
            </div>
            <div class="prs-ep-clean-foot is-tight">
              <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
              <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
            </div>
          </div>
        </div>`;
    }

    // 3a-4. DARK CARBON TECH TIMELINE (Master #68/#69 #202124 + 3 Connected Milestone Cards)
    if (slide.layout === "dark_timeline") {
      const lapEl = elObj || CLUB_ELEMENTS.sticker_laptop;
      const sCols = ["#4285F4", "#FBBC04", "#34A853", "#EA4335"];
      const steps = Array.isArray(slide.steps) && slide.steps.length
        ? slide.steps.slice(0, 4)
        : bullets.slice(0, 3).map((b, i) => ({
            date: `CHẶNG 0${i + 1}`,
            title: b.split(":")[0].trim(),
            bullets: [b.split(":").slice(1).join(":").trim() || b],
          }));
      return `
        <div class="prs-canvas-16x9 prs-dark-tech prs-dtl-slide ${pixelCls}">
          <div class="prs-dt-top">
            <div class="prs-dt-head">
              <span class="prs-dt-kicker">// ${esc(slide.kicker || "TECH ROADMAP")}</span>
              <h3 class="prs-dt-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title">${esc(slide.title)}</h3>
            </div>
            <div class="prs-dtl-top-right">
              <img src="${lapEl.src}" alt="" class="prs-dtl-lap" />
              <span class="prs-dt-badge prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle">${esc(slide.subtitle || "PRODUCT & TEAMWORK")}</span>
            </div>
          </div>
          <div class="prs-dtl-wrap">
            <div class="prs-dtl-track" aria-hidden="true"></div>
            <div class="prs-dtl-steps" style="grid-template-columns:repeat(${steps.length}, minmax(0, 1fr));">
              ${steps
                .map((st, si) => {
                  const col = st.color || sCols[si % 4];
                  const darkInk = col === "#FBBC04" ? "#202124" : "#FFFFFF";
                  return `
                    <div class="prs-dtl-step">
                      <span class="prs-dtl-node" style="background:${col};color:${darkInk};">0${si + 1}</span>
                      <div class="prs-dtl-card" style="border-color:${col};">
                        ${st.date ? `<span class="prs-dtl-date" style="background:${col};color:${darkInk};">${esc(st.date)}</span>` : ""}
                        <h4 class="prs-dtl-stitle">${esc(st.title || "")}</h4>
                        <ul class="prs-dtl-bullets">
                          ${(st.bullets || []).map((pt) => `<li>${esc(pt)}</li>`).join("")}
                        </ul>
                      </div>
                    </div>`;
                })
                .join("")}
            </div>
          </div>
          <div class="prs-dt-foot">
            <span>GDG on Campus · Hanoi University of Science and Technology</span>
            <span>${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3a-5. FULL-BLEED HERO + 3 WHITE ROLE PILLARS (Master #30/#55)
    if (slide.layout === "hero_pillars") {
      const ideaEl = elObj || CLUB_ELEMENTS.sticker_idea;
      const rCols = ["#4285F4", "#FBBC04", "#34A853"];
      const cards = Array.isArray(slide.cards) && slide.cards.length
        ? slide.cards.slice(0, 3)
        : bullets.slice(0, 3).map((b, i) => ({
            tag: ["DEVELOPER", "MARCOM", "OPERATION"][i % 3],
            title: b.split(":")[0].trim(),
            desc: b.split(":").slice(1).join(":").trim() || b,
          }));
      return `
        <div class="prs-canvas-16x9 prs-hp-slide ${pixelCls}" style="background:${acc.hex};">
          <div class="prs-hp-top">
            <div class="prs-hp-copy">
              <span class="prs-hp-kicker">${esc(slide.kicker || "TRỌNG TÂM NĂM HỌC")}</span>
              <h3 class="prs-hp-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title">${esc(slide.title)}</h3>
              <p class="prs-hp-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle">${esc(slide.subtitle || "")}</p>
              ${slide.leadCopy ? `<p class="prs-hp-lead">${esc(slide.leadCopy)}</p>` : ""}
            </div>
            <img src="${ideaEl.src}" alt="" class="prs-hp-art" />
          </div>
          <div class="prs-hp-cards" style="grid-template-columns:repeat(${cards.length}, minmax(0, 1fr));">
            ${cards
              .map((c, ci) => {
                const col = c.color || rCols[ci % 3];
                return `
                  <div class="prs-hp-card" style="border-top-color:${col};">
                    <span class="prs-hp-tag" style="background:${col};color:${col === "#FBBC04" ? "#202124" : "#FFFFFF"};">${esc(c.tag || "")}</span>
                    <h4>${esc(c.title || "")}</h4>
                    <p>${esc(c.desc || "")}</p>
                  </div>`;
              })
              .join("")}
          </div>
          <div class="prs-hp-foot">
            <div class="prs-master-logo-pill"><img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" /></div>
            <span class="prs-hp-page">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3a-6. SPLIT ACTION & FRAMED QR CODE SLIDE (Master #45/#53)
    if (slide.layout === "action_qr") {
      const actCols = ["#34A853", "#EA4335", "#FBBC04"];
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean prs-aqr-slide ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header is-rich">
            <span class="prs-rich-kicker" style="color:#4285F4;">${esc(slide.kicker || "HÀNH ĐỘNG NGAY")}</span>
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title">${esc(slide.title)}</h3>
          </div>
          <div class="prs-aqr-grid">
            <div class="prs-aqr-left">
              <div class="prs-aqr-sched">
                <span>THỜI GIAN DỰ KIẾN</span>
                <strong class="prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle">${esc(slide.scheduleTitle || slide.subtitle || "Theo thông báo BTC")}</strong>
                ${slide.scheduleNote ? `<p>${esc(slide.scheduleNote)}</p>` : ""}
              </div>
              <div class="prs-aqr-list">
                ${bullets
                  .slice(0, 3)
                  .map(
                    (b, i) => `
                  <div class="prs-aqr-item">
                    <span class="prs-aqr-num" style="background:${actCols[i % 3]};">${i + 1}</span>
                    <div class="prs-aqr-txt prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}">${formatBulletRichHtml(b)}</div>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="prs-aqr-right">
              <div class="prs-aqr-qrhead">QUÉT MÃ QR TẠI ĐÂY</div>
              <div class="prs-aqr-qrbox">
                <img src="${CLUB_ELEMENTS.b1_blue.src}" alt="" class="prs-aqr-art" />
                <span>${esc(slide.qrCaption || "Chèn mã QR bình chọn & đăng ký tại đây")}</span>
              </div>
            </div>
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3b. SPLIT HALF-COLOR BLOCK (Master Template #54: White Left Copy + Solid Google Color Right Feature)
    if (slide.layout === "split_color") {
      const art = elObj || CLUB_ELEMENTS.sticker_coder;
      const isYellow = slide.accent === "yellow";
      return `
        <div class="prs-canvas-16x9 prs-split-color ${pixelCls}">
          <div class="prs-sc-left">
            <span class="prs-sc-kicker prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="NHÃN MỤC" style="color:${acc.hex};">${esc(slide.kicker || "TRỌNG TÂM")}</span>
            <h3 class="prs-sc-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Tiêu đề phần...">${esc(slide.title)}</h3>
            <ul class="prs-ep-bullets is-compact">
              ${bullets
                .slice(0, 4)
                .map((b, i) => `<li class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập ý chính...">${formatBulletRichHtml(b)}</li>`)
                .join("")}
            </ul>
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm ý</button>
            <div class="prs-ep-clean-foot is-tight">
              <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            </div>
          </div>
          <div class="prs-sc-right ${isYellow ? "is-dark-ink" : ""}" style="background:${acc.hex};">
            <p class="prs-sc-callout prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Thông điệp nổi bật...">${esc(slide.subtitle || slide.title)}</p>
            <img src="${art.src}" alt="" class="prs-sc-art" />
            <span class="prs-sc-page">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3c. FRAMED COLOR CARD (Master Template #43 / #44 / #45: Bold Google Color Outer Border + Clean 2-Col White Stage)
    if (slide.layout === "framed_card") {
      const art = elObj || CLUB_ELEMENTS.sticker_growth;
      const half = Math.ceil(bullets.length / 2);
      const leftB = bullets.slice(0, half);
      const rightB = bullets.slice(half, 4);
      return `
        <div class="prs-canvas-16x9 prs-master-frame ${pixelCls}" style="background:${acc.hex};">
          <div class="prs-master-inner prs-fc-inner">
            <div class="prs-fc-head">
              <h3 class="prs-fc-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Tiêu đề nổi bật...">${esc(slide.title)}</h3>
              <span class="prs-fc-tag prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="GDG-HUST" style="background:${acc.soft};color:${acc.text};">${esc(slide.kicker || "GDG-HUST")}</span>
            </div>
            <div class="prs-fc-cols">
              <ul class="prs-ep-bullets is-compact">
                ${leftB.map((b, i) => `<li class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}">${formatBulletRichHtml(b)}</li>`).join("")}
              </ul>
              <ul class="prs-ep-bullets is-compact">
                ${rightB.map((b, i) => `<li class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${half + i}">${formatBulletRichHtml(b)}</li>`).join("")}
              </ul>
            </div>
            <div class="prs-fc-foot">
              <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
              <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm ý</button>
              <img src="${art.src}" alt="" class="prs-fc-sticker" />
            </div>
          </div>
        </div>`;
    }

    // 3d. MULTI-COLUMN EDITORIAL (Master Template #49 / #50 / #53: 2-3 Crisp Google-Barred Columns)
    if (slide.layout === "columns") {
      const colColors = ["#4285F4", "#EA4335", "#34A853", "#FBBC04"];
      const items = bullets.slice(0, 3);
      const art = elObj || CLUB_ELEMENTS.sticker_idea;
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header">
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="TIÊU ĐỀ...">${esc(slide.title)}</h3>
          </div>
          <div class="prs-cols-grid ${items.length <= 2 ? "is-two" : "is-three"}">
            ${items
              .map((b, i) => {
                const col = colColors[i % 4];
                const tint = i === items.length - 1 ? "is-tint" : "";
                return `
                  <div class="prs-col-card ${tint}" style="border-top-color:${col};">
                    <span class="prs-col-idx" style="color:${col};">0${i + 1}</span>
                    <div class="prs-col-txt prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập nội dung cột...">${formatBulletRichHtml(b)}</div>
                  </div>`;
              })
              .join("")}
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm cột</button>
            <img src="${art.src}" alt="" class="prs-col-mini-art" />
          </div>
        </div>`;
    }

    // 3e. VISUAL TIMELINE / PROCESS FLOW (Master Template #77 / #81 / #84: Connected 4-Color Horizontal Steps)
    if (slide.layout === "timeline") {
      const stepColors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
      const items = bullets.slice(0, 4);
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header">
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="LỘ TRÌNH THỰC HIỆN">${esc(slide.title)}</h3>
          </div>
          <div class="prs-tl-wrap">
            <div class="prs-tl-track" aria-hidden="true"></div>
            <div class="prs-tl-steps" style="grid-template-columns:repeat(${Math.max(2, items.length)}, minmax(0, 1fr));">
              ${items
                .map((b, i) => {
                  const col = stepColors[i % 4];
                  return `
                    <div class="prs-tl-step">
                      <span class="prs-tl-node" style="background:${col};">0${i + 1}</span>
                      <div class="prs-tl-card" style="border-color:${col};">
                        <div class="prs-tl-txt prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Bước ${i + 1}...">${formatBulletRichHtml(b)}</div>
                      </div>
                    </div>`;
                })
                .join("")}
            </div>
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm bước</button>
            <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3f. DARK TECHNICAL SPOTLIGHT (Master Template #68 / #69 / #71: Google Carbon #202124 Dark Mode Slide)
    if (slide.layout === "dark_tech") {
      const barColors = ["#4285F4", "#34A853", "#FBBC04", "#EA4335"];
      const art = elObj || CLUB_ELEMENTS.sticker_laptop;
      return `
        <div class="prs-canvas-16x9 prs-dark-tech ${pixelCls}">
          <div class="prs-dt-top">
            <div class="prs-dt-head">
              <span class="prs-dt-kicker prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="TECH SPOTLIGHT">// ${esc(slide.kicker || "GDG-HUST TECH")}</span>
              <h3 class="prs-dt-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Tiêu đề kỹ thuật / chuyên sâu...">${esc(slide.title)}</h3>
            </div>
            <span class="prs-dt-badge prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="LIVE DEMO">${esc(slide.subtitle || "GDG · HANDS-ON")}</span>
          </div>
          <div class="prs-dt-body">
            <div class="prs-dt-list">
              ${bullets
                .slice(0, 4)
                .map(
                  (b, i) => `
                <div class="prs-dt-item" style="border-left-color:${barColors[i % 4]};">
                  <span class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập nội dung kỹ thuật...">${formatBulletRichHtml(b)}</span>
                </div>`
                )
                .join("")}
              <button type="button" class="prs-inline-add-bullet is-dark js-sl-add-bullet" contenteditable="false">+ Thêm ý</button>
            </div>
            <div class="prs-dt-art-wrap">
              <img src="${art.src}" alt="" class="prs-dt-art" />
            </div>
          </div>
          <div class="prs-dt-foot">
            <span>GDG on Campus · Hanoi University of Science and Technology</span>
            <span>${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 3g. EDITORIAL ACCENT QUOTE (Master Template #58: Centered Big Typography + Colored Accent Bar)
    if (slide.layout === "quote") {
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean prs-quote-slide ${pixelCls} ${dotBgCls}">
          <div class="prs-quote-stage">
            <span class="prs-quote-bar" style="background:${acc.hex};"></span>
            <h3 class="prs-quote-text prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập câu thông điệp hoặc trích dẫn ấn tượng...">“${esc(slide.title.replace(/^[“"]|[”"]$/g, ""))}”</h3>
            <p class="prs-quote-attr prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="— GDG on Campus · HUST" style="color:${acc.hex};">${esc(slide.subtitle || slide.kicker || "GDG on Campus · HUST")}</p>
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
          </div>
        </div>`;
    }

    // 4. QUESTION / KEY HIGHLIGHT (EP 2.0 page 15 / Master #58)
    if (slide.layout === "question") {
      return `
        <div class="prs-canvas-16x9 prs-tpl-framed ${pixelCls}" style="background-image:url('${FRAMES.green_alt}');">
          <div class="prs-question-stage">
            <h3 class="prs-ep-question-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập câu hỏi mở hoặc thông điệp trọng tâm...">${esc(slide.title)}</h3>
            <p class="prs-ep-question-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn thêm nhãn chủ đề..." style="color:${acc.hex};">${esc(slide.subtitle || "")}</p>
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo prs-logo-br" />
          </div>
        </div>`;
    }

    // 5. CLOSING / Q&A (Master Green Frame + High-Five Sticker, OR EP Green Semicircle Frame + Happy Doodle)
    if (slide.layout === "closing") {
      if (tpl.masterStyle) {
        const closeEl = elObj || CLUB_ELEMENTS.sticker_highfive;
        return `
          <div class="prs-canvas-16x9 prs-master-frame ${pixelCls}" style="background:${GDG_COLORS.green.hex};">
            <div class="prs-master-inner">
              <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo" />
              <div class="prs-master-cover-body">
                <div class="prs-master-cover-copy">
                  <h3 class="prs-ep-section-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="QNA & WRAP-UPS">${esc(slide.title)}</h3>
                  <p class="prs-ep-section-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Cảm ơn mọi người đã tham gia!">${esc(slide.subtitle || "")}</p>
                </div>
                <img src="${closeEl.src}" alt="" class="prs-master-corner-sticker" />
              </div>
            </div>
          </div>`;
      }
      const closeEl = elObj || CLUB_ELEMENTS.doodle_happy;
      return `
        <div class="prs-canvas-16x9 prs-tpl-framed ${pixelCls}" style="background-image:url('${FRAMES.green}');">
          <div class="prs-framed-stage">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo" />
            <div class="prs-closing-row">
              <div class="prs-closing-copy">
                <h3 class="prs-ep-section-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="QNA & WRAP-UPS">${esc(slide.title)}</h3>
                <p class="prs-ep-section-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Cảm ơn mọi người đã tham gia!">${esc(slide.subtitle || "")}</p>
              </div>
              <img src="${closeEl.src}" alt="" class="prs-closing-art" />
            </div>
          </div>
        </div>`;
    }

    // 5. AGENDA ICON GRID (Exact EP 1.0 page 3 & EP 2.0 page 3)
    if (slide.layout === "agenda") {
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header">
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="AGENDA">${esc(slide.title || "AGENDA")}</h3>
          </div>
          <div class="prs-ep-agenda-grid">
            ${bullets
              .slice(0, 6)
              .map(
                (b, i) => `
              <div class="prs-ep-agenda-item">
                <img src="${AGENDA_ICONS[i % AGENDA_ICONS.length]}" alt="" class="prs-ep-agenda-icon" />
                <div class="prs-ep-agenda-txt prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập mục chương trình...">${esc(b)}</div>
              </div>`
              )
              .join("")}
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm mục</button>
          </div>
        </div>`;
    }

    // 5b. ROSTER CARD GRID (2x3 / 2x2 Google Color-Coded Cards for Teams / Judges / Ban Chủ nhiệm)
    if (slide.layout === "roster_grid") {
      const cardColors = tpl.pixelFont
        ? ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"]
        : ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
      const colsCls = bullets.length <= 4 ? "is-two" : "is-three";
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header">
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="DANH SÁCH ĐỘI THI / NHÂN SỰ">${esc(slide.title)}</h3>
          </div>
          <div class="prs-roster-grid ${colsCls}">
            ${bullets
              .slice(0, 6)
              .map((b, i) => {
                const col = cardColors[i % 4];
                return `
                  <div class="prs-roster-card" style="border-color:${col};">
                    <span class="prs-roster-num" style="background:${col};">0${i + 1}</span>
                    <div class="prs-roster-name prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập tên...">${esc(b)}</div>
                  </div>`;
              })
              .join("")}
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm thẻ</button>
          </div>
        </div>`;
    }

    // 6. PILLS SPLIT (Exact EP 2.0 page 6: Left Title | Vertical Rule | 4 Google Color Capsules)
    if (slide.layout === "pills_split") {
      const pillColors = tpl.pixelFont
        ? ["#FFBB00", "#FF5145", "#428EFF", "#3EBC5C"]
        : ["#FBBC04", "#EA4335", "#4285F4", "#34A853"];
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-split-wrap">
            <div class="prs-ep-split-left">
              <h3 class="prs-ep-split-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập tiêu đề...">${esc(slide.title)}</h3>
            </div>
            <div class="prs-ep-split-line" aria-hidden="true"></div>
            <div class="prs-ep-split-pills">
              ${bullets
                .slice(0, 4)
                .map(
                  (b, i) => `
                <div class="prs-ep-pill prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập ý chính..." style="background:${pillColors[i % 4]};">${esc(b)}</div>`
                )
                .join("")}
              <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm viên thuốc</button>
            </div>
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
          </div>
        </div>`;
    }

    // 7. HORIZONTAL PILLARS + CENTER DOODLE (Exact EP 2.0 page 9: WHAT IS SPONSORSHIP?)
    if (slide.layout === "pillars") {
      const pillColors = tpl.pixelFont
        ? ["#3EBC5C", "#FF5145", "#428EFF", "#FFBB00"]
        : ["#34A853", "#EA4335", "#4285F4", "#FBBC04"];
      const art = elObj || CLUB_ELEMENTS.doodle_thinker;
      return `
        <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
          <div class="prs-ep-header">
            <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="TIÊU ĐỀ...">${esc(slide.title)}</h3>
          </div>
          <div class="prs-ep-pillars-body">
            <div class="prs-ep-pillars-row">
              ${bullets
                .slice(0, 4)
                .map(
                  (b, i) => `
                <div class="prs-ep-pillar-pill prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Từ khóa..." style="background:${pillColors[i % 4]};">${esc(b)}</div>`
                )
                .join("")}
            </div>
            <p class="prs-ep-pillars-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn để thêm chú thích ngắn...">${esc(slide.subtitle || "")}</p>
            <img src="${art.src}" alt="" class="prs-ep-pillars-doodle" />
          </div>
          <div class="prs-ep-clean-foot">
            <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm khối</button>
          </div>
        </div>`;
    }

    // 8. DEFAULT CONTENT SLIDE (Exact EP 2.0 page 11: Header + Rule + Spacious Bullets + Real Club Artwork Right)
    const art = elObj || CLUB_ELEMENTS.doodle_thinker;
    return `
      <div class="prs-canvas-16x9 prs-tpl-clean ${pixelCls} ${dotBgCls}">
        <div class="prs-ep-header">
          <h3 class="prs-ep-head-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="TIÊU ĐỀ SLIDE...">${esc(slide.title)}</h3>
        </div>
        <div class="prs-ep-content-row">
          <div class="prs-ep-content-left">
            <ul class="prs-ep-bullets">
              ${bullets
                .map(
                  (b, i) =>
                    `<li class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${i}" data-placeholder="Nhập nội dung ý...">${formatBulletRichHtml(b)}</li>`
                )
                .join("")}
            </ul>
            <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm ý</button>
          </div>
          <div class="prs-ep-content-right">
            <img src="${art.src}" alt="${esc(art.label)}" class="prs-ep-content-art" />
          </div>
        </div>
        <div class="prs-ep-clean-foot">
          <img src="${LOGO_ASSET}" alt="GDG on Campus HUST" class="prs-gdg-logo is-foot" />
          <span class="prs-ep-page-num">${idx + 1} / ${total}</span>
        </div>
      </div>`;
  }

  // ---------- 4. Clean Audience-Ready Timeline -> Script Importer ----------
  function buildScriptFromEvent(state, eventId) {
    const ev = (state.events || []).find((e) => e.id === eventId);
    if (!ev) return "";
    const wb = (state.eventWorkbooks && state.eventWorkbooks[eventId]) || {};
    const timeline = Array.isArray(wb.timeline) ? wb.timeline.filter((r) => String(r.item || "").trim()) : [];
    const lines = [`SỰ KIỆN: ${ev.name}`];
    if (ev.date) lines.push(`Thời gian: ${ev.date}${ev.location ? " | Địa điểm: " + ev.location : ""}`);
    lines.push("Host: GDG on Campus · HUST");
    lines.push("");

    // Filter out backstage setup/teardown rows & NEVER dump logistics props ("bàn ghế, micro, dao cắt") onto slides!
    const audienceRows = timeline.filter((r) => !/^(setup|thu dọn|bàn giao địa điểm|tổng duyệt)/i.test(String(r.item || "").trim()));
    if (audienceRows.length) {
      // Group cleanly into 3-5 cohesive presentation chapters when an event has many micro-slots
      if (audienceRows.length > 5) {
        const groupSize = Math.ceil(audienceRows.length / 4);
        for (let g = 0; g < audienceRows.length; g += groupSize) {
          const slice = audienceRows.slice(g, g + groupSize);
          const firstTime = slice[0]?.time || "";
          const headTitle = slice[0].item.replace(/\s*\([^)]*\)\s*/g, " ").trim();
          lines.push(`${firstTime ? firstTime + ": " : ""}${headTitle}`);
          slice.forEach((row) => {
            const label = row.time ? `${row.time}: ${row.item}` : row.item;
            lines.push(`- ${label}`);
            if (row.note && !/chốt|xác nhận|chuẩn bị|kiểm tra|dự phòng/i.test(row.note)) {
              lines.push(`- ${row.note}`);
            }
          });
          lines.push("");
        }
      } else {
        audienceRows.forEach((row) => {
          lines.push(`${row.time ? row.time + ": " : ""}${row.item}`);
          if (row.note && !/chốt|xác nhận|chuẩn bị|kiểm tra|dự phòng/i.test(row.note)) {
            lines.push(`- ${row.note}`);
          } else {
            lines.push(`- Nội dung trọng tâm: ${row.item}`);
          }
          lines.push("");
        });
      }
    } else {
      lines.push("1. Khai mạc & Giới thiệu chương trình\n- Đón tiếp đại biểu, khách mời và toàn thể thành viên CLB\n");
      lines.push("2. Nội dung chính sự kiện\n- Điểm nhấn hoạt động và giao lưu kết nối cộng đồng GDG-HUST\n");
    }
    return lines.join("\n").trim();
  }

  // Optional direct import from a public Google Docs / Google Sheets URL
  async function fetchScriptFromGoogleUrl(rawUrl) {
    const safe = normalizeHttpUrl(rawUrl);
    if (!safe) throw new Error("Link kịch bản cần bắt đầu bằng https://");
    const docMatch = safe.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
    const sheetMatch = safe.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    let exportUrl = "";
    if (docMatch) exportUrl = `https://docs.google.com/document/d/${docMatch[1]}/export?format=txt`;
    else if (sheetMatch) exportUrl = `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=tsv`;
    else throw new Error("Hãy dán link Google Docs hoặc Google Sheets kịch bản.");

    const res = await fetch(exportUrl, { mode: "cors" });
    if (!res.ok) throw new Error("Không đọc tự động được file này (có thể đang để quyền riêng tư).");
    const txt = await res.text();
    if (!txt || /<!doctype html|<html/i.test(txt.slice(0, 200))) {
      throw new Error("File đang giới hạn quyền truy cập — hãy mở Link, bấm Ctrl+A → Ctrl+C rồi dán vào ô kịch bản!");
    }
    return txt.trim();
  }

  function normalizeHttpUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password ? u.href : "";
    } catch {
      return "";
    }
  }

  function getSubmissions(state) {
    const arr = state?.adminLinks?.prSlideSubmissions;
    return Array.isArray(arr) ? arr : [];
  }

  // ---------- 5. Main Mount inside `#PR` Coral Hero ----------
  function render(ctx, hostEl) {
    if (!hostEl) return;
    const { state, me, saveState, showToast, openModal, onResourcesUpdated } = ctx;
    const isAdmin = me && me.role === "admin";
    const submissions = getSubmissions(state);
    const canvaTemplateUrl = String(state?.adminLinks?.prCanvaTemplateUrl || "").trim();
    const geminiKey = String(state?.adminLinks?.prGeminiApiKey || "").trim();
    const events = (state.events || []).filter((e) => e && e.status !== "Hủy" && (isAdmin || !e.lockedForMembers));
    const myPrTasks = (state.tasks || []).filter(
      (t) =>
        t &&
        t.status !== "Hoàn thành" &&
        t.status !== "Hủy" &&
        (t.team === "PR" || (Array.isArray(t.assignees) && t.assignees.includes(me.id)) || t.owner === me.id)
    );

    const redraw = () => render(ctx, hostEl);
    const activeSlide = ui.slides[ui.selectedIdx] || null;
    const todayVN = window.GDG_FEATURES?.formatTodayDisplayVN
      ? window.GDG_FEATURES.formatTodayDisplayVN()
      : new Date().toLocaleDateString("vi-VN");
    const hasPrintedDeck = ui.slides.length > 0;
    const showPaperFull = hasPrintedDeck || ui.submitOpen || submissions.length > 0;
    const lcdText = ui.generating
      ? `{ ${THINKING_STEPS[Math.min(3, Math.max(0, ui.thinkingStep))]}... }`
      : hasPrintedDeck
        ? `{ ${ui.slides.length} Slides }`
        : "{ Slide Printer }";
    const animateFeed = ui.printPulse;
    if (ui.printPulse) ui.printPulse = false;

    const pxIcon = (name) => `<img src="assets/club/${name}" alt="" class="prs-px-ico px-art" />`;

    hostEl.innerHTML = `
      <div class="prs-printer-wrap ${ui.generating ? "is-printing" : ""}" aria-labelledby="prs-studio-title">
        <!-- RETRO PRINTER CHASSIS (Matches GDG-HUST Design System) -->
        <div class="prs-printer-chassis">
          <div class="prs-printer-top-bevel" aria-hidden="true"></div>

          <!-- LCD Display -->
          <div class="prs-lcd-row">
            <button type="button" class="prs-lcd-bezel js-prs-toggle" title="Mở hoặc thu gọn máy in Slide">
              <span id="prs-studio-title" class="prs-lcd-screen">${esc(lcdText)}</span>
            </button>
          </div>

          <!-- Front Strip: 4-Color LEDs, Brand, 2 Clean Pixel Keys & Card Slot -->
          <div class="prs-front-panel">
            <div class="prs-brand-mark">
              <span class="prs-led-row" aria-hidden="true">
                <i style="background:#428EFF"></i><i style="background:#FF5145"></i><i style="background:#FFBB00"></i><i style="background:#3EBC5C"></i>
              </span>
              <span class="prs-model-name">GDG-PR 6000</span>
            </div>

            <div class="prs-front-keys">
              <button type="button" class="prs-key-btn ${ui.open ? "is-pressed" : ""} js-prs-toggle">
                ${pxIcon("print.png")}<span>${ui.open ? "Thu gọn" : "Tạo Slide"}</span>
              </button>
              <button type="button" class="prs-key-btn is-mint ${ui.submitOpen ? "is-pressed" : ""} js-prs-toggle-submit">
                ${pxIcon("mail.png")}<span>Nộp Canva</span>
              </button>
              ${
                isAdmin
                  ? `<button type="button" class="prs-key-btn is-icon js-prs-config" title="Cài đặt">${pxIcon("computer.png")}</button>`
                  : ""
              }
            </div>

            <div class="prs-card-slot" aria-hidden="true"><span></span></div>
          </div>

          <!-- CLEAN MINIMAL CONSOLE -->
          ${
            ui.open
              ? `
            <div class="prs-chassis-deck">
              <div class="prs-step1-grid is-three">
                <div class="field">
                  <label for="prs-deck-title">Tên slide</label>
                  <input id="prs-deck-title" type="text" value="${esc(ui.deckTitle)}" placeholder="VD: Kiện toàn GDG-HUST Gen 6" />
                </div>
                <div class="field">
                  <label for="prs-event-import">Sự kiện</label>
                  <select id="prs-event-import" class="js-prs-event-import">
                    <option value="">Chọn sự kiện…</option>
                    ${events.map((e) => `<option value="${esc(e.id)}" ${ui.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
                  </select>
                </div>
                <div class="field">
                  <label for="prs-template-sel">Mẫu CLB</label>
                  <select id="prs-template-sel">
                    ${Object.values(TEMPLATES)
                      .map((t) => `<option value="${t.id}" ${ui.templateId === t.id ? "selected" : ""}>${esc(t.name)}</option>`)
                      .join("")}
                  </select>
                </div>
              </div>

              <div class="field">
                <label for="prs-script-url">Link kịch bản (Google Docs / Sheets)</label>
                <div class="prs-script-link-row">
                  <input id="prs-script-url" type="url" value="${esc(ui.scriptUrl)}" placeholder="https://docs.google.com/document/d/..." />
                  <button type="button" class="prs-key-btn js-prs-fetch-script" ${ui.fetchingScript ? "disabled" : ""}>
                    ${pxIcon("doc.png")}<span>${ui.fetchingScript ? "Đang đọc…" : "Đọc link"}</span>
                  </button>
                </div>
              </div>

              <div class="field">
                <div class="prs-label-row">
                  <label for="prs-script">Kịch bản</label>
                  <button type="button" class="prs-text-link js-prs-sample">Dùng mẫu</button>
                </div>
                <textarea id="prs-script" rows="5" placeholder="Dán kịch bản MC hoặc dàn ý chương trình vào đây...">${esc(ui.scriptText)}</textarea>
              </div>

              <div class="prs-print-action-bar">
                <button type="button" class="prs-print-trigger js-prs-generate" ${ui.generating ? "disabled" : ""}>
                  ${pxIcon("print.png")}<span>${ui.generating ? THINKING_STEPS[Math.min(3, Math.max(0, ui.thinkingStep))] + "…" : "In Slide"}</span>
                </button>
                ${
                  ui.generating
                    ? `<div class="prs-step-dots" role="status" aria-live="polite">
                         ${THINKING_STEPS.map((st, sIdx) => `<span class="${sIdx < ui.thinkingStep ? "is-done" : sIdx === ui.thinkingStep ? "is-active" : ""}">${esc(st)}</span>`).join("")}
                       </div>`
                    : ""
                }
              </div>
            </div>`
              : ""
          }
        </div>

        <!-- PAPER EXIT SLOT & RECEIPT PAPER -->
        <div class="prs-paper-bay">
          <div class="prs-paper-slot-lip" aria-hidden="true"></div>

          <div class="prs-receipt-paper ${animateFeed ? "is-feeding" : ""} ${showPaperFull ? "is-expanded" : "is-peek"}">
            ${
              !showPaperFull
                ? `
              <div class="prs-paper-peek-row">
                <span class="prs-chevrons" aria-hidden="true">&gt;&gt;&gt;&gt;&gt;</span>
                <span class="prs-peek-copy">GDG-PR 6000 · Bấm <b>Tạo Slide</b> để in</span>
                <span class="prs-chevrons" aria-hidden="true">&lt;&lt;&lt;&lt;&lt;</span>
              </div>`
                : `
              <!-- SHEET HEADER -->
              <div class="prs-paper-header">
                <span class="prs-chevrons" aria-hidden="true">&gt;&gt;&gt;&gt;&gt;</span>
                <div class="prs-paper-title-block">
                  <span class="prs-paper-tag">GDG-HUST · PR SLIDE</span>
                  <h3>${esc(hasPrintedDeck ? ui.deckTitle || "Bản in Slide" : "Quản lý Slide PR")}</h3>
                </div>
                <span class="prs-chevrons" aria-hidden="true">&lt;&lt;&lt;&lt;&lt;</span>
              </div>

              <!-- PRINTED SLIDE WORKSPACE -->
              ${
                hasPrintedDeck
                  ? `
                <div class="prs-ticket-divider" aria-hidden="true"></div>
                <div class="prs-paper-section">
                  <div class="prs-paper-sec-head">
                    <strong>${ui.slides.length} trang · 16:9</strong>
                    <div class="prs-inline-tools">
                      <button type="button" class="btn btn-subtle btn-sm js-prs-export-pptx" ${ui.exporting ? "disabled" : ""}>
                        ${pxIcon("disk.png")}<span>${ui.exporting ? "Đang xuất…" : "Tải .pptx"}</span>
                      </button>
                      <button type="button" class="btn btn-yellow btn-sm js-prs-export-canva" ${ui.exporting ? "disabled" : ""}>
                        ${pxIcon("files.png")}<span>Mở Canva ↗</span>
                      </button>
                    </div>
                  </div>

                  <div class="prs-workspace">
                    <aside class="prs-thumbs" aria-label="Danh sách trang">
                      ${ui.slides
                        .map((sl, i) => {
                          const acc = GDG_COLORS[sl.accent] || GDG_COLORS.blue;
                          return `
                            <button type="button" class="prs-thumb ${i === ui.selectedIdx ? "is-active" : ""}" data-idx="${i}">
                              <span class="prs-thumb-num" style="background:${acc.hex};">${i + 1}</span>
                              <span class="prs-thumb-txt">${esc(sl.title || "Slide " + (i + 1))}</span>
                            </button>`;
                        })
                        .join("")}
                      <button type="button" class="prs-thumb is-add js-prs-add-slide">+ Thêm trang</button>
                    </aside>

                    <div class="prs-editor-col">
                      ${
                        activeSlide
                          ? `
                        <div class="prs-canvas-bar" aria-label="Chỉnh nhanh trang">
                          <div class="prs-dot-picker" role="group" aria-label="Màu chủ đạo">
                            ${Object.entries(GDG_COLORS)
                              .map(
                                ([k, v]) =>
                                  `<button type="button" class="prs-dot-btn ${activeSlide.accent === k ? "is-on" : ""}" data-accent="${k}" style="background:${v.hex};" title="${esc(v.name)}"></button>`
                              )
                              .join("")}
                          </div>
                          <select class="prs-mini-sel js-sl-layout" aria-label="Bố cục">
                            ${LAYOUTS.map(([id, lb]) => `<option value="${id}" ${activeSlide.layout === id ? "selected" : ""}>${esc(lb)}</option>`).join("")}
                          </select>
                          <select class="prs-mini-sel js-sl-element" aria-label="Sticker CLB">
                            <option value="">Không sticker</option>
                            ${Object.values(CLUB_ELEMENTS)
                              .map((el) => `<option value="${el.id}" ${activeSlide.elementId === el.id ? "selected" : ""}>${esc(el.label)}</option>`)
                              .join("")}
                          </select>
                          <div class="prs-canvas-mini-tools">
                            <button type="button" class="prs-mini-icon js-sl-up" title="Lên" ${ui.selectedIdx === 0 ? "disabled" : ""}>↑</button>
                            <button type="button" class="prs-mini-icon js-sl-down" title="Xuống" ${ui.selectedIdx === ui.slides.length - 1 ? "disabled" : ""}>↓</button>
                            <button type="button" class="prs-mini-icon is-danger js-sl-del" title="Xóa" ${ui.slides.length <= 1 ? "disabled" : ""}>×</button>
                          </div>
                        </div>
                        ${renderSlidePreviewHtml(activeSlide, ui.selectedIdx, ui.slides.length, ui.templateId)}`
                          : ""
                      }
                    </div>
                  </div>
                </div>`
                  : ""
              }

              <!-- SUBMISSION SLIP -->
              ${
                hasPrintedDeck || ui.submitOpen
                  ? `
                <div class="prs-ticket-divider" aria-hidden="true"></div>
                <div class="prs-paper-section">
                  <div class="prs-paper-sec-head">
                    <strong>${pxIcon("mail.png")} Nộp bản Canva</strong>
                    <span class="prs-paper-date">${esc(todayVN)}</span>
                  </div>
                  <form class="prs-submit-form js-prs-submit-form">
                    <div class="prs-step1-grid">
                      <div class="field">
                        <label for="prs-canva-url">Link Canva *</label>
                        <input id="prs-canva-url" type="url" required value="${esc(ui.canvaUrl)}" placeholder="https://www.canva.com/design/..." />
                      </div>
                      <div class="field">
                        <label for="prs-submit-event">Sự kiện</label>
                        <select id="prs-submit-event">
                          <option value="">Không gắn</option>
                          ${events.map((e) => `<option value="${esc(e.id)}" ${ui.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
                        </select>
                      </div>
                    </div>
                    <div class="prs-step1-grid">
                      <div class="field">
                        <label for="prs-submit-task">Đầu việc</label>
                        <select id="prs-submit-task">
                          <option value="">Không gắn</option>
                          ${myPrTasks.map((t) => `<option value="${esc(t.id)}" ${ui.taskId === t.id ? "selected" : ""}>${esc(t.title)}</option>`).join("")}
                        </select>
                      </div>
                      <div class="field">
                        <label for="prs-submit-note">Ghi chú</label>
                        <input id="prs-submit-note" type="text" value="${esc(ui.submitNote)}" maxlength="200" placeholder="Ghi chú ngắn cho Lead..." />
                      </div>
                    </div>
                    <div class="prs-gen-row">
                      <button type="submit" class="btn btn-green btn-sm">Xác nhận nộp</button>
                    </div>
                  </form>
                </div>`
                  : ""
              }

              <!-- SUBMISSIONS & REVIEW LIST -->
              ${
                submissions.length > 0
                  ? `
                <div class="prs-ticket-divider" aria-hidden="true"></div>
                <div class="prs-paper-section">
                  <div class="prs-paper-sec-head">
                    <strong>${pxIcon("files.png")} Slide đã nộp (${submissions.length})</strong>
                  </div>
                  <div class="prs-sub-list">
                    ${submissions
                      .map((sub) => {
                        const ev = sub.eventId && (state.events || []).find((e) => e.id === sub.eventId);
                        const isApproved = sub.status === "Đã duyệt";
                        const needsFix = sub.status === "Cần chỉnh sửa";
                        const rev = Math.max(1, Number(sub.revision) || 1);
                        const badgeCls = isApproved ? "badge-green" : needsFix ? "badge-red" : "badge-yellow";
                        const badgeText = isApproved ? "Đã duyệt" : needsFix ? "Cần sửa" : "Chờ duyệt";
                        const stateCls = isApproved ? "is-approved" : needsFix ? "is-needs-fix" : "is-pending";
                        const canResubmit = needsFix && (sub.authorId === me.id || isAdmin);
                        const history = Array.isArray(sub.reviewHistory) ? sub.reviewHistory : [];
                        return `
                          <article class="prs-sub-item ${stateCls}">
                            <div class="prs-sub-main">
                              <div class="prs-sub-top">
                                <strong>${esc(sub.title)}</strong>
                                <span class="prs-rev-pill">v${rev}</span>
                                <span class="badge ${badgeCls}">${esc(badgeText)}</span>
                              </div>
                              <div class="prs-sub-meta">
                                <b>${esc(sub.authorName || "PR")}</b>
                                ${ev ? ` · ${esc(ev.name)}` : ""}
                                · ${esc(sub.submittedDate || "")}
                                ${sub.note ? ` · ${esc(sub.note)}` : ""}
                              </div>
                              ${
                                needsFix && sub.reviewFeedback
                                  ? `<div class="prs-fix-callout">
                                       <strong>Cần sửa (${esc(sub.reviewedBy || "Lead")}):</strong>
                                       <span>${esc(sub.reviewFeedback)}</span>
                                     </div>`
                                  : ""
                              }
                              ${
                                history.length > 1
                                  ? `<details class="prs-rev-history">
                                       <summary>Lịch sử (${history.length})</summary>
                                       <ul>
                                         ${history
                                           .map(
                                             (h) =>
                                               `<li><b>v${h.revision || 1}</b> · ${esc(h.at || "")} · <b>${esc(h.by || "")}</b>: ${esc(h.text || "")}</li>`
                                           )
                                           .join("")}
                                       </ul>
                                     </details>`
                                  : ""
                              }
                            </div>
                            <div class="prs-sub-acts">
                              <a href="${esc(sub.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm">Canva ↗</a>
                              ${
                                sub.scriptUrl
                                  ? `<a href="${esc(sub.scriptUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm">Kịch bản ↗</a>`
                                  : ""
                              }
                              ${
                                canResubmit
                                  ? `<button type="button" class="btn btn-blue btn-sm js-prs-resubmit" data-id="${esc(sub.id)}">Nộp bản sửa</button>`
                                  : ""
                              }
                              ${
                                isAdmin && !isApproved
                                  ? `<button type="button" class="btn btn-green btn-sm js-prs-approve" data-id="${esc(sub.id)}">Duyệt OK</button>
                                     <button type="button" class="btn btn-red btn-sm js-prs-request-fix" data-id="${esc(sub.id)}">Yêu cầu sửa</button>`
                                  : ""
                              }
                              ${
                                isAdmin || sub.authorId === me.id
                                  ? `<button type="button" class="btn btn-subtle btn-sm js-prs-del-sub" data-id="${esc(sub.id)}" title="Xóa">×</button>`
                                  : ""
                              }
                            </div>
                          </article>`;
                      })
                      .join("")}
                  </div>
                </div>`
                  : ""
              }
            `
            }
          </div>
          <div class="prs-paper-zigzag" aria-hidden="true"></div>
        </div>
      </div>
    `;

    // ---------- Event Bindings ----------
    hostEl.querySelectorAll(".js-prs-toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.open = !ui.open;
        redraw();
      });
    });

    hostEl.querySelector(".js-prs-toggle-submit")?.addEventListener("click", () => {
      ui.submitOpen = !ui.submitOpen;
      if (ui.submitOpen) ui.printPulse = true;
      redraw();
    });

    hostEl.querySelector(".js-prs-config")?.addEventListener("click", () => {
      if (typeof openModal !== "function") return;
      openModal(
        "Cài đặt Studio Slide PR (Admin)",
        `
          <div class="form-stack">
            <div class="field">
              <label for="prs-cfg-canva">Link Template Canva gốc của CLB (tùy chọn)</label>
              <input id="prs-cfg-canva" type="url" value="${esc(canvaTemplateUrl)}" placeholder="https://www.canva.com/design/..." />
              <p class="sheet-plain-meta">Nếu điền, nút Mở Canva sẽ ưu tiên mở thẳng Template Canva gốc này.</p>
            </div>
            <div class="field">
              <label for="prs-cfg-gemini">Gemini API Key (tùy chọn — để AI biên tập sâu hơn từ kịch bản dài)</label>
              <input id="prs-cfg-gemini" type="password" value="${esc(geminiKey)}" placeholder="Để trống vẫn dùng bộ dựng slide thông minh chuẩn EP 1.0/2.0 miễn phí" />
              <p class="sheet-plain-meta">Khi có Gemini API Key, AI sẽ biên tập lại câu chữ sắc nét hơn và tự chọn bố cục + Element CLB cho từng trang.</p>
            </div>
          </div>
        `,
        "Lưu cài đặt",
        (form, dialog) => {
          form.onsubmit = (ev) => {
            ev.preventDefault();
            const rawCanva = form.querySelector("#prs-cfg-canva").value.trim();
            const safeCanva = rawCanva ? normalizeHttpUrl(rawCanva) : "";
            if (rawCanva && !safeCanva) {
              showToast("Link Template Canva cần bắt đầu bằng https://");
              return;
            }
            state.adminLinks ||= {};
            state.adminLinks.prCanvaTemplateUrl = safeCanva;
            state.adminLinks.prGeminiApiKey = form.querySelector("#prs-cfg-gemini").value.trim();
            saveState("Đã lưu cài đặt Studio Slide PR");
            dialog.close();
            redraw();
          };
        }
      );
    });

    const titleInp = hostEl.querySelector("#prs-deck-title");
    const tplSel = hostEl.querySelector("#prs-template-sel");
    const scriptUrlInp = hostEl.querySelector("#prs-script-url");
    const scriptTa = hostEl.querySelector("#prs-script");
    if (titleInp) titleInp.oninput = () => { ui.deckTitle = titleInp.value; };
    if (tplSel) tplSel.onchange = () => { ui.templateId = tplSel.value; redraw(); };
    if (scriptUrlInp) scriptUrlInp.oninput = () => { ui.scriptUrl = scriptUrlInp.value; };
    if (scriptTa) scriptTa.oninput = () => { ui.scriptText = scriptTa.value; };

    hostEl.querySelector(".js-prs-fetch-script")?.addEventListener("click", async () => {
      const rawUrl = String(ui.scriptUrl || "").trim();
      if (!rawUrl) {
        showToast("Hãy dán link Google Docs hoặc Google Sheets kịch bản trước.");
        scriptUrlInp?.focus();
        return;
      }
      ui.fetchingScript = true;
      redraw();
      try {
        const fetched = await fetchScriptFromGoogleUrl(rawUrl);
        ui.scriptText = fetched;
        ui.genNote = "✓ Đã đọc kịch bản từ Link! Bấm IN BỘ SLIDE để dựng thiết kế hoàn chỉnh.";
        showToast("Đã đọc thành công kịch bản từ Google Docs/Sheets!");
      } catch (err) {
        ui.genNote = "Đã gắn link kịch bản gốc (nếu file đang hạn chế quyền, mở link bấm Ctrl+A → Ctrl+C rồi dán vào ô bên dưới).";
        showToast(err?.message || "File đang giới hạn quyền — hãy copy nội dung dán vào ô kịch bản nhé!");
      } finally {
        ui.fetchingScript = false;
        redraw();
      }
    });

    hostEl.querySelector(".js-prs-event-import")?.addEventListener("change", (ev) => {
      const evId = ev.target.value;
      ui.eventId = evId;
      if (!evId) return;
      const found = events.find((e) => e.id === evId);
      if (found) {
        ui.deckTitle = found.name;
        ui.scriptText = buildScriptFromEvent(state, evId);
        ui.genNote = `Đã nạp timeline từ "${found.name}". Bấm IN BỘ SLIDE để dựng thiết kế CLB!`;
        redraw();
      }
    });

    hostEl.querySelector(".js-prs-sample")?.addEventListener("click", () => {
      ui.deckTitle = "Kiện toàn & Sinh nhật GDG on Campus HUST Gen 6";
      ui.scriptText = SAMPLE_SCRIPT;
      ui.genNote = "Đã điền kịch bản mẫu — bấm IN BỘ SLIDE để xem thiết kế chuẩn EP 1.0/2.0!";
      redraw();
    });

    // Multi-step AI Creative Thinking & Deck Printing
    hostEl.querySelector(".js-prs-generate")?.addEventListener("click", async () => {
      const text = String(ui.scriptText || "").trim();
      if (!text) {
        showToast("Hãy dán kịch bản hoặc chọn Timeline sự kiện trước khi in slide.");
        scriptTa?.focus();
        return;
      }
      ui.generating = true;
      ui.thinkingStep = 0;
      ui.genNote = "";
      redraw();

      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      try {
        let slides = null;
        if (geminiKey) {
          try {
            slides = await generateSlidesWithGemini(geminiKey, text, ui.deckTitle, ui.templateId, (stepIdx) => {
              ui.thinkingStep = stepIdx;
              redraw();
            });
            ui.thinkingStep = 3;
            redraw();
            await wait(300);
            const uniqueLayouts = new Set(slides.map((s) => s.layout)).size;
            ui.genNote = `Gemini Deep AI (2 vòng) · ${slides.length} slide · ${uniqueLayouts} bố cục CLB`;
          } catch (_err) {
            slides = parseScriptSmartly(text, ui.deckTitle, ui.templateId);
            const uniqueLayouts = new Set(slides.map((s) => s.layout)).size;
            ui.genNote = `${slides.length} slide · ${uniqueLayouts} bố cục CLB`;
          }
        } else {
          // Deliberate 4-step visible creative pipeline so user sees deep analysis -> diverse layout -> club assets -> print
          for (let step = 0; step < THINKING_STEPS.length; step++) {
            ui.thinkingStep = step;
            redraw();
            await wait(step === 0 ? 520 : step === 1 ? 620 : step === 2 ? 620 : 480);
          }
          slides = parseScriptSmartly(text, ui.deckTitle, ui.templateId);
          const uniqueLayouts = new Set(slides.map((s) => s.layout)).size;
          ui.genNote = `${slides.length} slide · ${uniqueLayouts} bố cục CLB`;
        }
        ui.slides = slides;
        ui.selectedIdx = 0;
        ui.printPulse = true;
        if (!ui.deckTitle && slides[0]?.title) ui.deckTitle = slides[0].title;
      } finally {
        ui.generating = false;
        ui.thinkingStep = -1;
        redraw();
      }
    });

    hostEl.querySelectorAll(".prs-thumb").forEach((btn) => {
      btn.onclick = () => {
        ui.selectedIdx = Number(btn.dataset.idx) || 0;
        redraw();
      };
    });

    hostEl.querySelector(".js-prs-add-slide")?.addEventListener("click", () => {
      ui.slides.splice(ui.selectedIdx + 1, 0, {
        layout: "content",
        accent: ACCENT_ORDER[ui.slides.length % 4],
        kicker: "NỘI DUNG MỚI",
        title: "TIÊU ĐỀ TRANG MỚI",
        subtitle: "",
        bullets: ["Ý chính 1: Nhấn trực tiếp để chỉnh sửa nội dung", "Ý chính 2: Đổi Element CLB ở thanh trên cùng"],
        elementId: "doodle_thinker",
        notes: "",
      });
      ui.selectedIdx = ui.selectedIdx + 1;
      redraw();
    });

    const exportPptx = async (openCanvaAfter) => {
      if (!ui.slides.length || ui.exporting) return;
      ui.exporting = true;
      redraw();
      try {
        const blob = await createPptxBlob(ui.slides, ui.templateId);
        const safeName = (ui.deckTitle || "GDG-HUST-Slide")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9_-]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 52) || "GDG-HUST-Slide";
        const fileName = `${safeName}.pptx`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        ui.lastExportedFile = fileName;
        if (openCanvaAfter) {
          window.open(canvaTemplateUrl || CANVA_IMPORT_URL, "_blank", "noopener,noreferrer");
          showToast(`Đã xuất ${fileName} (kèm khung & Element CLB) và mở Canva!`);
        } else {
          showToast(`Đã tải ${fileName} (kèm khung & Element CLB) — sẵn sàng đưa lên Canva!`);
        }
      } finally {
        ui.exporting = false;
        redraw();
      }
    };
    hostEl.querySelector(".js-prs-export-pptx")?.addEventListener("click", () => exportPptx(false));
    hostEl.querySelector(".js-prs-export-canva")?.addEventListener("click", () => exportPptx(true));

    const pushInboxNotif = (recipient, taskId, eventId, taskTitle, message) => {
      if (!recipient || !recipient.id || recipient.id === me.id) return;
      state.notifications ||= [];
      state.notifications.unshift({
        id: `nt-prs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipientId: recipient.id,
        recipientName: recipient.name || "",
        recipientEmail: recipient.email || "",
        senderId: me.id,
        senderName: me.name,
        senderTitle: isAdmin ? "Admin / Lead PR" : "Mảng PR",
        taskId: taskId || "",
        eventId: eventId || "",
        taskTitle: taskTitle || "Slide PR",
        message,
        createdAt: new Date().toISOString(),
        read: false,
        emailSentVia: "Hộp thư Web",
      });
    };

    if (activeSlide) {
      hostEl.querySelector(".js-sl-layout")?.addEventListener("change", (e) => {
        activeSlide.layout = e.target.value;
        if (
          ["agenda", "pills_split", "pillars", "content", "split_color", "framed_card", "columns", "timeline", "dark_tech", "roster_grid", "bar_chart_stat", "dept_cards", "framed_projects", "dark_timeline", "hero_pillars", "action_qr"].includes(activeSlide.layout) &&
          (!activeSlide.bullets || !activeSlide.bullets.length)
        ) {
          activeSlide.bullets = ["Ý chính 1", "Ý chính 2", "Ý chính 3"];
        }
        redraw();
      });
      hostEl.querySelector(".js-sl-element")?.addEventListener("change", (e) => {
        activeSlide.elementId = e.target.value;
        redraw();
      });
      hostEl.querySelectorAll(".prs-dot-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const accKey = btn.dataset.accent;
          if (!GDG_COLORS[accKey]) return;
          activeSlide.accent = accKey;
          redraw();
        });
      });

      // Direct inline editing right on the printed 16:9 slide surface
      hostEl.querySelectorAll(".prs-canvas-16x9 .prs-editable").forEach((el) => {
        el.addEventListener("paste", (e) => {
          e.preventDefault();
          const plain = (e.clipboardData || window.clipboardData)?.getData("text/plain") || "";
          document.execCommand("insertText", false, plain.replace(/\r?\n/g, " "));
        });
        el.addEventListener("input", () => {
          const field = el.dataset.edit;
          const val = String(el.textContent || "").replace(/\s+/g, " ").trim();
          if (field === "kicker") activeSlide.kicker = val.slice(0, 80);
          else if (field === "title") {
            activeSlide.title = val.slice(0, 140);
            const curThumb = hostEl.querySelector(`.prs-thumb[data-idx="${ui.selectedIdx}"] .prs-thumb-txt`);
            if (curThumb) curThumb.textContent = activeSlide.title || `Slide ${ui.selectedIdx + 1}`;
          } else if (field === "subtitle") activeSlide.subtitle = val.slice(0, 180);
          else if (field === "bullet") {
            const bIdx = Number(el.dataset.bidx);
            if (!Number.isNaN(bIdx) && bIdx >= 0) {
              activeSlide.bullets ||= [];
              activeSlide.bullets[bIdx] = val.slice(0, 220);
            }
          }
        });
        el.addEventListener("keydown", (e) => {
          const field = el.dataset.edit;
          if (field === "bullet") {
            const bIdx = Number(el.dataset.bidx);
            if (e.key === "Enter") {
              e.preventDefault();
              activeSlide.bullets ||= [];
              const insertAt = Number.isNaN(bIdx) ? activeSlide.bullets.length : bIdx + 1;
              activeSlide.bullets.splice(insertAt, 0, "");
              redraw();
              const nextEl = hostEl.querySelector(`.prs-canvas-16x9 [data-edit="bullet"][data-bidx="${insertAt}"]`);
              nextEl?.focus();
            } else if (e.key === "Backspace" && !String(el.textContent || "").trim() && (activeSlide.bullets || []).length > 1) {
              e.preventDefault();
              activeSlide.bullets.splice(bIdx, 1);
              const focusIdx = Math.max(0, bIdx - 1);
              redraw();
              const prevEl = hostEl.querySelector(`.prs-canvas-16x9 [data-edit="bullet"][data-bidx="${focusIdx}"]`);
              prevEl?.focus();
            }
          } else if (e.key === "Enter") {
            e.preventDefault();
            el.blur();
          }
        });
      });

      hostEl.querySelectorAll(".js-sl-add-bullet").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeSlide.bullets ||= [];
          const newIdx = activeSlide.bullets.length;
          activeSlide.bullets.push("");
          redraw();
          const newEl = hostEl.querySelector(`.prs-canvas-16x9 [data-edit="bullet"][data-bidx="${newIdx}"]`);
          newEl?.focus();
        });
      });

      hostEl.querySelector(".js-sl-up")?.addEventListener("click", () => {
        if (ui.selectedIdx <= 0) return;
        const [item] = ui.slides.splice(ui.selectedIdx, 1);
        ui.slides.splice(ui.selectedIdx - 1, 0, item);
        ui.selectedIdx--;
        redraw();
      });
      hostEl.querySelector(".js-sl-down")?.addEventListener("click", () => {
        if (ui.selectedIdx >= ui.slides.length - 1) return;
        const [item] = ui.slides.splice(ui.selectedIdx, 1);
        ui.slides.splice(ui.selectedIdx + 1, 0, item);
        ui.selectedIdx++;
        redraw();
      });
      hostEl.querySelector(".js-sl-del")?.addEventListener("click", () => {
        if (ui.slides.length <= 1) return;
        ui.slides.splice(ui.selectedIdx, 1);
        ui.selectedIdx = Math.max(0, Math.min(ui.selectedIdx, ui.slides.length - 1));
        redraw();
      });
    }

    const canvaInp = hostEl.querySelector("#prs-canva-url");
    const subEvSel = hostEl.querySelector("#prs-submit-event");
    const subTaskSel = hostEl.querySelector("#prs-submit-task");
    const subNoteInp = hostEl.querySelector("#prs-submit-note");
    if (canvaInp) canvaInp.oninput = () => { ui.canvaUrl = canvaInp.value; };
    if (subEvSel) subEvSel.onchange = () => { ui.eventId = subEvSel.value; };
    if (subTaskSel) subTaskSel.onchange = () => { ui.taskId = subTaskSel.value; };
    if (subNoteInp) subNoteInp.oninput = () => { ui.submitNote = subNoteInp.value; };

    hostEl.querySelector(".js-prs-submit-form")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const safeUrl = normalizeHttpUrl(ui.canvaUrl);
      if (!safeUrl) {
        showToast("Hãy dán link Canva hoặc Google Slides hợp lệ (bắt đầu bằng https://).");
        canvaInp?.focus();
        return;
      }
      const evObj = ui.eventId && (state.events || []).find((e) => e.id === ui.eventId);
      const title = String(ui.deckTitle || (evObj ? `Slide ${evObj.name}` : "Slide PR GDG-HUST")).trim().slice(0, 140);
      const cleanNote = String(ui.submitNote || "").trim().slice(0, 200);
      const entry = {
        id: "prs-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        title,
        url: safeUrl,
        scriptUrl: normalizeHttpUrl(ui.scriptUrl) || "",
        eventId: ui.eventId || "",
        taskId: ui.taskId || "",
        authorId: me.id,
        authorName: me.name,
        note: cleanNote,
        submittedDate: todayVN,
        status: "Chờ đánh giá",
        revision: 1,
        reviewFeedback: "",
        reviewedBy: "",
        reviewedAt: "",
        reviewHistory: [
          {
            at: todayVN,
            by: me.name,
            type: "submit",
            revision: 1,
            text: cleanNote || "Nộp bản Canva đầu tiên để Lead đánh giá",
          },
        ],
      };
      state.adminLinks ||= {};
      state.adminLinks.prSlideSubmissions = [entry, ...getSubmissions(state)].slice(0, 60);

      if (ui.taskId) {
        const task = (state.tasks || []).find((t) => t.id === ui.taskId);
        if (task) {
          task.outputUrl = safeUrl;
          task.status = "Chờ duyệt";
          task.progress ||= {};
          task.progress[me.id] = { ...(task.progress[me.id] || {}), status: "Chờ duyệt", outputUrl: safeUrl, updatedAt: new Date().toISOString() };
        }
      }

      const admins = (state.people || []).filter((p) => p && p.active && p.role === "admin" && p.id !== me.id);
      admins.forEach((adm) => {
        pushInboxNotif(
          adm,
          ui.taskId || "",
          ui.eventId || "",
          title,
          `[PR Slide] ${me.name} vừa nộp Slide "${title}" (v1 · chờ duyệt): ${safeUrl}`
        );
      });

      ui.canvaUrl = "";
      ui.submitNote = "";
      ui.taskId = "";
      saveState(`Đã gửi Slide "${title}" tới Lead đánh giá!`);
      redraw();
    });

    hostEl.querySelectorAll(".js-prs-approve").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const sub = getSubmissions(state).find((s) => s.id === id);
        if (!sub) return;
        sub.status = "Đã duyệt";
        sub.reviewedBy = me.name;
        sub.reviewedAt = todayVN;
        sub.reviewFeedback = "";
        sub.reviewHistory = Array.isArray(sub.reviewHistory) ? sub.reviewHistory : [];
        sub.reviewHistory.push({
          at: todayVN,
          by: me.name,
          type: "approve",
          revision: Math.max(1, Number(sub.revision) || 1),
          text: "Đánh giá ổn — chốt OK & đưa lên Giá sách Slide Gen 6",
        });

        if (sub.taskId) {
          const task = (state.tasks || []).find((t) => t.id === sub.taskId);
          if (task) {
            task.outputUrl = sub.url;
            task.status = "Hoàn thành";
            task.progress ||= {};
            if (sub.authorId) {
              task.progress[sub.authorId] = {
                ...(task.progress[sub.authorId] || {}),
                status: "Hoàn thành",
                outputUrl: sub.url,
                updatedAt: new Date().toISOString(),
              };
            }
          }
        }

        state.prResources ||= {};
        const key = "prs-approved-" + sub.id;
        state.prResources[key] = {
          category: "Slide Gen 6",
          title: sub.title,
          url: sub.url,
          note: `Nộp bởi ${sub.authorName}${sub.note ? " · " + sub.note : ""}`,
        };

        const author = (state.people || []).find((p) => p && p.id === sub.authorId) || { id: sub.authorId, name: sub.authorName };
        pushInboxNotif(
          author,
          sub.taskId || "",
          sub.eventId || "",
          sub.title,
          `[PR Slide] ${me.name} đã duyệt OK bộ Slide "${sub.title}" và lưu lên Kệ Gen 6.`
        );

        saveState(`Đã đánh giá ổn & đưa "${sub.title}" lên Giá sách Slide Gen 6!`);
        if (typeof onResourcesUpdated === "function") onResourcesUpdated();
        else redraw();
      };
    });

    hostEl.querySelectorAll(".js-prs-request-fix").forEach((btn) => {
      btn.onclick = () => {
        if (typeof openModal !== "function") return;
        const id = btn.dataset.id;
        const sub = getSubmissions(state).find((s) => s.id === id);
        if (!sub) return;
        openModal(
          `Yêu cầu chỉnh sửa lại · ${sub.title}`,
          `
            <div class="form-stack">
              <p class="sheet-plain-meta">Bài nộp v${Math.max(1, Number(sub.revision) || 1)} của <b>${esc(sub.authorName || "Thành viên PR")}</b> — <a href="${esc(sub.url)}" target="_blank" rel="noopener noreferrer">Mở link Canva kiểm tra ↗</a></p>
              <div class="field">
                <label for="prs-fix-feedback">Nội dung cần chỉnh sửa / fix lại *</label>
                <textarea id="prs-fix-feedback" rows="4" required placeholder="VD: Slide 3 hơi nhiều chữ, ảnh bìa chưa đúng bảng màu GDG, em chỉnh lại trên Canva rồi gửi lại bản v2 nhé!">${esc(sub.reviewFeedback || "")}</textarea>
              </div>
            </div>
          `,
          "Gửi yêu cầu fix lại",
          (form, dialog) => {
            form.onsubmit = (ev) => {
              ev.preventDefault();
              const feedback = String(form.querySelector("#prs-fix-feedback")?.value || "").trim().slice(0, 500);
              if (!feedback) {
                showToast("Hãy nhập góp ý cụ thể để thành viên biết cần fix phần nào.");
                return;
              }
              sub.status = "Cần chỉnh sửa";
              sub.reviewFeedback = feedback;
              sub.reviewedBy = me.name;
              sub.reviewedAt = todayVN;
              sub.reviewHistory = Array.isArray(sub.reviewHistory) ? sub.reviewHistory : [];
              sub.reviewHistory.push({
                at: todayVN,
                by: me.name,
                type: "fix",
                revision: Math.max(1, Number(sub.revision) || 1),
                text: feedback,
              });

              if (sub.taskId) {
                const task = (state.tasks || []).find((t) => t.id === sub.taskId);
                if (task) {
                  task.status = "Đang làm";
                  task.progress ||= {};
                  if (sub.authorId) {
                    task.progress[sub.authorId] = {
                      ...(task.progress[sub.authorId] || {}),
                      status: "Đang làm",
                      reviewNote: feedback,
                      updatedAt: new Date().toISOString(),
                    };
                  }
                }
              }

              const author = (state.people || []).find((p) => p && p.id === sub.authorId) || { id: sub.authorId, name: sub.authorName };
              pushInboxNotif(
                author,
                sub.taskId || "",
                sub.eventId || "",
                sub.title,
                `[PR Slide] ${me.name} yêu cầu chỉnh sửa Slide "${sub.title}": "${feedback}"`
              );

              saveState(`Đã gửi yêu cầu fix lại cho ${sub.authorName || "thành viên PR"}!`);
              dialog.close();
              redraw();
            };
          }
        );
      };
    });

    hostEl.querySelectorAll(".js-prs-resubmit").forEach((btn) => {
      btn.onclick = () => {
        if (typeof openModal !== "function") return;
        const id = btn.dataset.id;
        const sub = getSubmissions(state).find((s) => s.id === id);
        if (!sub) return;
        const nextRev = Math.max(1, Number(sub.revision) || 1) + 1;
        openModal(
          `Nộp lại bản đã fix (v${nextRev}) · ${sub.title}`,
          `
            <div class="form-stack">
              ${
                sub.reviewFeedback
                  ? `<div class="prs-fix-callout"><strong>Yêu cầu sửa (${esc(sub.reviewedBy || "Lead")}):</strong> <span>${esc(sub.reviewFeedback)}</span></div>`
                  : ""
              }
              <div class="field">
                <label for="prs-resub-url">Link Canva / Google Slides sau khi fix *</label>
                <input id="prs-resub-url" type="url" required value="${esc(sub.url)}" placeholder="https://www.canva.com/design/..." />
              </div>
              <div class="field">
                <label for="prs-resub-note">Tóm tắt những điểm em đã sửa *</label>
                <textarea id="prs-resub-note" rows="3" required placeholder="VD: Em đã rút gọn chữ Slide 3 và chỉnh lại bố cục bìa theo màu GDG rồi ạ!"></textarea>
              </div>
            </div>
          `,
          `Gửi lại bản v${nextRev}`,
          (form, dialog) => {
            form.onsubmit = (ev) => {
              ev.preventDefault();
              const safeUrl = normalizeHttpUrl(form.querySelector("#prs-resub-url")?.value);
              const fixNote = String(form.querySelector("#prs-resub-note")?.value || "").trim().slice(0, 260);
              if (!safeUrl) {
                showToast("Link Canva cần bắt đầu bằng https://");
                return;
              }
              if (!fixNote) {
                showToast("Hãy ghi ngắn gọn các điểm đã chỉnh sửa để Lead kiểm tra nhanh.");
                return;
              }
              sub.url = safeUrl;
              sub.revision = nextRev;
              sub.status = "Chờ đánh giá";
              sub.note = fixNote;
              sub.submittedDate = todayVN;
              sub.reviewHistory = Array.isArray(sub.reviewHistory) ? sub.reviewHistory : [];
              sub.reviewHistory.push({
                at: todayVN,
                by: me.name,
                type: "resubmit",
                revision: nextRev,
                text: fixNote,
              });

              if (sub.taskId) {
                const task = (state.tasks || []).find((t) => t.id === sub.taskId);
                if (task) {
                  task.outputUrl = safeUrl;
                  task.status = "Chờ duyệt";
                  task.progress ||= {};
                  task.progress[me.id] = { ...(task.progress[me.id] || {}), status: "Chờ duyệt", outputUrl: safeUrl, updatedAt: new Date().toISOString() };
                }
              }

              const admins = (state.people || []).filter((p) => p && p.active && p.role === "admin" && p.id !== me.id);
              admins.forEach((adm) => {
                pushInboxNotif(
                  adm,
                  sub.taskId || "",
                  sub.eventId || "",
                  sub.title,
                  `[PR Slide] ${me.name} nộp lại bản sửa v${nextRev} cho Slide "${sub.title}" (${fixNote}): ${safeUrl}`
                );
              });

              saveState(`Đã gửi bản fix v${nextRev} cho Lead đánh giá lại!`);
              dialog.close();
              redraw();
            };
          }
        );
      };
    });

    hostEl.querySelectorAll(".js-prs-del-sub").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        state.adminLinks ||= {};
        state.adminLinks.prSlideSubmissions = getSubmissions(state).filter((s) => s.id !== id);
        saveState("Đã xóa bản nộp slide");
        redraw();
      };
    });
  }

  window.GDG_PR_SLIDE_STUDIO = {
    render,
    parseScriptSmartly,
    createPptxBlob,
    CLUB_ELEMENTS,
  };
})();

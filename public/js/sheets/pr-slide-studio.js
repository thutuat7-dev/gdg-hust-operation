// ============================================================================
// GDG-HUST · PR Slide Studio (AI Script -> Club Template Deck -> PPTX -> Canva -> Submit)
// - Runs inside `#PR` (Mảng PR)
// - Generates structured GDG-HUST slide decks from MC scripts / event timelines
//   using Gemini AI (when admin configures a key) or instant built-in Vietnamese parser.
// - Live 16:9 interactive preview & quick editor.
// - Exports real 16:9 editable `.pptx` (pure JS OpenXML ZIP) ready to import into Canva.
// - Tracks Canva submissions, notifies admins in Web Inbox, and lets admins approve
//   straight onto the Gen 6 Slide Bookshelf.
// ============================================================================
(function () {
  "use strict";

  const DESIGN_FOLDER_URL = "https://drive.google.com/drive/folders/1R17EX0CUI819TxS3r4-54jcf73_BMfD6";
  const CANVA_IMPORT_URL = "https://www.canva.com/create/presentations/";

  const GDG_COLORS = {
    blue: { name: "Xanh dương GDG", hex: "#4285F4", soft: "#E8F0FE", text: "#174EA6" },
    red: { name: "Đỏ GDG", hex: "#EA4335", soft: "#FCE8E6", text: "#A50E0E" },
    yellow: { name: "Vàng GDG", hex: "#FBBC04", soft: "#FEF7E0", text: "#8A5300" },
    green: { name: "Xanh lá GDG", hex: "#34A853", soft: "#E6F4EA", text: "#0D652D" },
  };
  const ACCENT_ORDER = ["blue", "red", "yellow", "green"];

  const TEMPLATES = {
    gdg_studio: {
      id: "gdg_studio",
      name: "GDG Studio Kem & 4 màu (Chuẩn CLB)",
      desc: "Nền kem ấm, khung viền đen rõ nét, dải 4 màu Google — đúng phong cách Gen 6 & Operation Training.",
      bg: "#FFFDF6",
      surface: "#FFFFFF",
      ink: "#18191C",
      muted: "#475569",
      border: "#18191C",
      dark: false,
    },
    gdg_dark: {
      id: "gdg_dark",
      name: "GDG Dark Tech (Hackathon / Build with AI)",
      desc: "Nền tối hiện đại, điểm nhấn 4 màu Google nổi bật — hợp Hackathon, Workshop kỹ thuật & Demo Day.",
      bg: "#0F172A",
      surface: "#1E293B",
      ink: "#F8FAFC",
      muted: "#CBD5E1",
      border: "#38BDF8",
      dark: true,
    },
    gdg_clean: {
      id: "gdg_clean",
      name: "GDG Minimalist Trắng Sạch (Sharing / Seminar)",
      desc: "Nền trắng thoáng mắt, thẻ pastel nhẹ nhàng — hợp buổi chia sẻ, Onboarding & Training nội bộ.",
      bg: "#FFFFFF",
      surface: "#F8FAFC",
      ink: "#1E293B",
      muted: "#64748B",
      border: "#CBD5E1",
      dark: false,
    },
  };

  const LAYOUTS = [
    ["cover", "Bìa mở đầu"],
    ["agenda", "Agenda / Timeline"],
    ["content", "Nội dung chính"],
    ["two_col", "2 cột song song"],
    ["highlight", "Điểm nhấn / Key Point"],
    ["closing", "Kết thúc & Q&A"],
  ];

  const SAMPLE_SCRIPT = `SỰ KIỆN: KIỆN TOÀN & SINH NHẬT GDG ON CAMPUS HUST GEN 6
Thời gian: 18:00 - 20:00 | Địa điểm: Hội trường B1 · ĐHBK Hà Nội

18:00 - 18:30: Check-in & Đón khách mời
- Đón tiếp đại diện Đoàn Thanh niên, cựu thành viên Gen 4–Gen 5 và toàn thể thành viên CLB
- Chụp ảnh check-in tại photobooth cùng mascot GDG-HUST

18:30 - 18:55: Khai mạc & Báo cáo tổng kết nhiệm kỳ Gen 5
- Nhìn lại 12+ sự kiện nổi bật: Internal Hackathon, Build with AI, Tech Talk & Workshop
- Kết nối hơn 1.500+ sinh viên Bách Khoa yêu công nghệ
- Tri ân những đóng góp của Ban Chủ nhiệm và các trưởng ban Gen 5

18:55 - 19:20: Công bố quyết định Kiện toàn & Ra mắt Ban Chủ nhiệm Gen 6
- Đọc quyết định chuẩn y nhân sự Ban Chủ nhiệm nhiệm kỳ mới
- Ra mắt 4 mảng nòng cốt: Operation, Developer, Marcom, Innovation
- Chủ nhiệm mới phát biểu định hướng hoạt động HK1 2026–2027

19:20 - 19:50: Cắt bánh sinh nhật & Giao lưu kết nối
- Thổi nến chúc mừng sinh nhật GDG on Campus · HUST
- Minigame tương tác nhanh & chụp ảnh tập thể toàn CLB`;

  // Persistent UI state across redraws inside #PR
  const ui = {
    open: false,
    submitOpen: false,
    templateId: "gdg_studio",
    eventId: "",
    taskId: "",
    deckTitle: "",
    scriptText: "",
    slides: [],
    selectedIdx: 0,
    generating: false,
    printPulse: false,
    genNote: "",
    canvaUrl: "",
    submitNote: "",
    lastExportedFile: "",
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

  // ---------- 1. Script -> Slides Engine (Local Smart Parser + Optional Gemini AI) ----------
  function parseScriptLocally(rawScript, fallbackTitle) {
    const clean = String(rawScript || "").replace(/\r\n/g, "\n").trim();
    if (!clean) return [];
    const lines = clean.split("\n").map((l) => l.trim());

    let title = String(fallbackTitle || "").trim();
    let subtitle = "GDG on Campus · Hanoi University of Science and Technology";
    const sections = [];
    let current = null;

    const isHeaderLine = (line) => {
      if (!line) return false;
      if (/^#{1,3}\s+/.test(line)) return true;
      if (/^\d{1,2}[:h]\d{2}\s*[-–—]/.test(line)) return true;
      if (/^(phần|mục|slide|chương|bước|hoạt động|nội dung)\s*[\dIVX]+[:.\s-]/i.test(line)) return true;
      if (/^([IVX]+\.|\d+[.)])\s+\S+/.test(line) && line.length <= 120) return true;
      if (line.endsWith(":") && line.length <= 95 && !/^[-•*+]/.test(line)) return true;
      return false;
    };

    const stripBullet = (line) => line.replace(/^[-•*+–—▪▸►]+\s*/, "").replace(/^\d+[.)]\s*/, "").trim();

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) {
        if (current && current.bullets.length > 0) {
          sections.push(current);
          current = null;
        }
        continue;
      }
      if (/^sự kiện\s*[:\-]/i.test(line) && sections.length === 0 && !current) {
        const extracted = line.replace(/^sự kiện\s*[:\-]\s*/i, "").trim();
        if (!title && extracted) title = extracted;
        continue;
      }
      if (/^(thời gian|địa điểm|ngày|host|mc)\s*[:\-]/i.test(line) && sections.length === 0 && !current) {
        subtitle = subtitle.includes("Hanoi University") ? line : `${subtitle} · ${line}`;
        continue;
      }
      if (!title && i === 0 && !isHeaderLine(line)) {
        title = line.replace(/^#+\s*/, "").trim();
        continue;
      }

      if (isHeaderLine(line)) {
        if (current) sections.push(current);
        const cleanHead = line.replace(/^#+\s*/, "").replace(/:$/, "").trim();
        const timeMatch = cleanHead.match(/^(\d{1,2}[:h]\d{2}(?:\s*[-–—]\s*\d{1,2}[:h]\d{2})?)\s*[:\-–—]?\s*(.*)$/i);
        current = {
          heading: timeMatch && timeMatch[2] ? timeMatch[2].trim() : cleanHead,
          timeTag: timeMatch ? timeMatch[1].trim() : "",
          bullets: [],
        };
      } else {
        if (!current) {
          current = { heading: title ? "Nội dung chính" : line.slice(0, 72), timeTag: "", bullets: [] };
          if (!title) {
            title = line.slice(0, 90);
            continue;
          }
        }
        const b = stripBullet(line);
        if (b) current.bullets.push(b);
      }
    }
    if (current) sections.push(current);
    if (!title) title = (sections[0] && sections[0].heading) || "GDG on Campus · HUST";

    const slides = [];
    // Slide 1: Cover
    slides.push({
      layout: "cover",
      accent: "blue",
      kicker: "GDG ON CAMPUS · HUST",
      title,
      subtitle,
      bullets: [],
      elementHint: "Dùng logo GDG-HUST + nền chấm bi / tòa nhà B1 hoặc C7 trong thư mục Design CLB",
      notes: "Slide mở màn khi ổn định hội trường và giới thiệu chương trình.",
    });

    // Slide 2: Agenda if >= 3 sections
    if (sections.length >= 3) {
      slides.push({
        layout: "agenda",
        accent: "yellow",
        kicker: "AGENDA · LỊCH TRÌNH",
        title: "Nội dung chương trình",
        subtitle: `${sections.length} phần chính`,
        bullets: sections.slice(0, 7).map((sec, idx) =>
          sec.timeTag ? `${sec.timeTag}  |  ${sec.heading}` : `0${idx + 1}. ${sec.heading}`
        ),
        elementHint: "Dùng icon đồng hồ cát (sandglass) / cột mốc 4 màu Google",
        notes: "MC điểm qua nhanh các mốc chính của chương trình.",
      });
    }

    // Content slides from each section (splitting long bullet lists automatically)
    sections.forEach((sec, idx) => {
      const accent = ACCENT_ORDER[(idx + 1) % ACCENT_ORDER.length];
      const allBullets = sec.bullets.length ? sec.bullets : [sec.heading];
      const chunks = [];
      for (let k = 0; k < allBullets.length; k += 5) {
        chunks.push(allBullets.slice(k, k + 5));
      }
      chunks.forEach((chunk, cIdx) => {
        let layout = "content";
        if (chunk.length >= 4) layout = "two_col";
        else if (chunk.length <= 2 && /\d+[+%kK]|\b(ra mắt|chúc mừng|vinh danh|công bố|minigame|quán quân)\b/i.test(sec.heading + " " + chunk.join(" "))) {
          layout = "highlight";
        }
        slides.push({
          layout,
          accent,
          kicker: sec.timeTag ? `MỐC ${sec.timeTag}` : `PHẦN ${String(idx + 1).padStart(2, "0")}`,
          title: chunks.length > 1 ? `${sec.heading} (${cIdx + 1}/${chunks.length})` : sec.heading,
          subtitle: "",
          bullets: chunk,
          elementHint:
            layout === "highlight"
              ? "Chèn khung nổi bật + ảnh hoạt động CLB hoặc sticker hooray/cat"
              : layout === "two_col"
                ? "Chia 2 thẻ song song kèm icon vector từ thư mục SVG trong Design CLB"
                : "Đặt text bên trái, chừa 35% bên phải để chèn ảnh sự kiện trên Canva",
          notes: sec.timeTag ? `Khung giờ dự kiến: ${sec.timeTag}` : "",
        });
      });
    });

    // Final slide: Closing & Q&A
    slides.push({
      layout: "closing",
      accent: "green",
      kicker: "THANK YOU · Q&A",
      title: "Cảm ơn mọi người đã tham gia!",
      subtitle: "GDG on Campus · Hanoi University of Science and Technology",
      bullets: ["Quét mã QR để check-out & gửi feedback", "Theo dõi Fanpage GDG on Campus · HUST"],
      elementHint: "Đặt QR code góc phải + bộ sticker đám mây & logo GDG-HUST",
      notes: "Mời khách mời & thành viên lên sân khấu chụp ảnh tập thể.",
    });

    return slides;
  }

  async function generateSlidesWithGemini(apiKey, scriptText, deckTitle, templateName) {
    const prompt = [
      "Bạn là chuyên gia thiết kế slide cho CLB Google Developer Groups on Campus · HUST (GDG-HUST).",
      `Hãy chuyển kịch bản sau thành bộ slide thuyết trình tiếng Việt ngắn gọn, súc tích, chuẩn phong cách "${templateName}".`,
      "Quy tắc bắt buộc:",
      "- Trả về DUY NHẤT một JSON array (không bọc markdown ```), gồm 5 đến 14 slide.",
      "- Mỗi phần tử có đúng các trường: layout ('cover'|'agenda'|'content'|'two_col'|'highlight'|'closing'), accent ('blue'|'red'|'yellow'|'green'), kicker (string ngắn <=35 ký tự), title (string <=75 ký tự), subtitle (string <=90 ký tự), bullets (array 0..5 chuỗi ngắn gọn, mỗi ý <=110 ký tự), elementHint (gợi ý hình/sticker CLB ngắn gọn), notes (ghi chú MC ngắn).",
      "- Slide đầu tiên là 'cover', slide cuối cùng là 'closing'.",
      deckTitle ? `Tên dự kiến: ${deckTitle}` : "",
      "Kịch bản gốc:",
      scriptText.slice(0, 12000),
    ].join("\n");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim());
    if (!Array.isArray(parsed) || parsed.length < 2) throw new Error("Dữ liệu slide không hợp lệ");
    const validLayouts = new Set(LAYOUTS.map(([id]) => id));
    return parsed.slice(0, 18).map((s, idx) => ({
      layout: validLayouts.has(s.layout) ? s.layout : idx === 0 ? "cover" : "content",
      accent: GDG_COLORS[s.accent] ? s.accent : ACCENT_ORDER[idx % 4],
      kicker: String(s.kicker || "GDG-HUST").slice(0, 50),
      title: String(s.title || `Slide ${idx + 1}`).slice(0, 110),
      subtitle: String(s.subtitle || "").slice(0, 140),
      bullets: Array.isArray(s.bullets) ? s.bullets.map((b) => String(b || "").trim()).filter(Boolean).slice(0, 6) : [],
      elementHint: String(s.elementHint || "").slice(0, 160),
      notes: String(s.notes || "").slice(0, 240),
    }));
  }

  // ---------- 2. Pure-JS 16:9 Editable PPTX Exporter (Canva-ready OpenXML ZIP) ----------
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
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach(({ name, content }) => {
      const nameBytes = enc.encode(name);
      const dataBytes = typeof content === "string" ? enc.encode(content) : content;
      const crc = crc32(dataBytes);

      const lh = new ArrayBuffer(30);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // STORE (no compression)
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x21, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localParts.push(new Uint8Array(lh), nameBytes, dataBytes);

      const ch = new ArrayBuffer(46);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x21, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralParts.push(new Uint8Array(ch), nameBytes);

      offset += 30 + nameBytes.length + dataBytes.length;
    });

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], {
      type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    });
  }

  function hexNoHash(hex) {
    return String(hex || "#18191C").replace(/^#/, "").toUpperCase();
  }

  function pptRect(id, name, x, y, cx, cy, fillHex, lineHex, lineW, radius) {
    const geom = radius ? 'prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 6500"/></a:avLst>' : 'prst="rect"><a:avLst/>';
    const fill = fillHex ? `<a:solidFill><a:srgbClr val="${hexNoHash(fillHex)}"/></a:solidFill>` : "<a:noFill/>";
    const ln = lineHex
      ? `<a:ln w="${lineW || 19050}"><a:solidFill><a:srgbClr val="${hexNoHash(lineHex)}"/></a:solidFill></a:ln>`
      : "<a:ln><a:noFill/></a:ln>";
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(cx)}" cy="${Math.round(cy)}"/></a:xfrm><a:prstGeom ${geom}</a:prstGeom>${fill}${ln}</p:spPr></p:sp>`;
  }

  function pptTextBox(id, name, x, y, cx, cy, paragraphs, opts = {}) {
    const algn = opts.align || "l";
    const anchor = opts.vAlign || "t";
    const pXml = paragraphs
      .map((p) => {
        const sz = Math.round((p.size || 18) * 100);
        const bold = p.bold ? ' b="1"' : "";
        const col = hexNoHash(p.color || "#18191C");
        const spcAfter = p.spaceAfter != null ? `<a:spcAft><a:spcPts val="${Math.round(p.spaceAfter * 100)}"/></a:spcAft>` : "";
        const text = p.prefix ? `${p.prefix}${p.text}` : p.text;
        return `<a:p><a:pPr algn="${p.align || algn}">${spcAfter}</a:pPr><a:r><a:rPr lang="vi-VN" sz="${sz}"${bold} dirty="0"><a:solidFill><a:srgbClr val="${col}"/></a:solidFill><a:latin typeface="Arial"/><a:ea typeface="Arial"/></a:rPr><a:t>${xmlEsc(text)}</a:t></a:r></a:p>`;
      })
      .join("");
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(cx)}" cy="${Math.round(cy)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="${anchor}"/><a:lstStyle/>${pXml}</p:txBody></p:sp>`;
  }

  function buildSlideXml(slide, idx, total, tpl) {
    const W = 12192000; // 13.333 in (16:9 widescreen)
    const H = 6858000;  // 7.5 in
    const acc = GDG_COLORS[slide.accent] || GDG_COLORS.blue;
    const shapes = [];
    let sid = 2;

    // 4-color GDG ribbon at top
    const segW = Math.round(W / 4);
    ["#4285F4", "#EA4335", "#FBBC04", "#34A853"].forEach((c, i) => {
      shapes.push(pptRect(sid++, `Ribbon${i}`, i * segW, 0, segW, 130000, c, null, 0, false));
    });

    if (slide.layout === "cover" || slide.layout === "closing") {
      // Main card container
      shapes.push(pptRect(sid++, "HeroCard", 680000, 820000, W - 1360000, H - 1780000, tpl.surface, tpl.border, 25400, true));
      // Accent bar inside left of card
      shapes.push(pptRect(sid++, "HeroBar", 680000, 820000, 180000, H - 1780000, acc.hex, null, 0, false));
      // Kicker pill
      shapes.push(pptRect(sid++, "KickerBg", 1180000, 1250000, 3400000, 440000, tpl.dark ? acc.hex : acc.soft, acc.hex, 12700, true));
      shapes.push(
        pptTextBox(sid++, "KickerTxt", 1240000, 1290000, 3280000, 360000, [
          { text: slide.kicker || "GDG ON CAMPUS · HUST", size: 13, bold: true, color: tpl.dark ? "#FFFFFF" : acc.text },
        ])
      );
      // Big Title
      shapes.push(
        pptTextBox(sid++, "CoverTitle", 1180000, 1920000, W - 2360000, 1750000, [
          { text: slide.title, size: 38, bold: true, color: tpl.ink },
        ])
      );
      // Subtitle
      if (slide.subtitle) {
        shapes.push(
          pptTextBox(sid++, "CoverSub", 1180000, 3780000, W - 2360000, 700000, [
            { text: slide.subtitle, size: 18, color: tpl.muted },
          ])
        );
      }
      if (slide.bullets && slide.bullets.length) {
        shapes.push(
          pptTextBox(
            sid++,
            "ClosingBullets",
            1180000,
            4580000,
            W - 2360000,
            1100000,
            slide.bullets.map((b) => ({ prefix: "•  ", text: b, size: 15, color: tpl.ink, spaceAfter: 6 }))
          )
        );
      }
    } else if (slide.layout === "two_col") {
      // Header kicker + title
      shapes.push(pptRect(sid++, "TagBg", 640000, 420000, 2600000, 360000, tpl.dark ? acc.hex : acc.soft, acc.hex, 12700, true));
      shapes.push(
        pptTextBox(sid++, "TagTxt", 700000, 455000, 2480000, 300000, [
          { text: slide.kicker || "NỘI DUNG", size: 12, bold: true, color: tpl.dark ? "#FFFFFF" : acc.text },
        ])
      );
      shapes.push(
        pptTextBox(sid++, "SlideTitle", 640000, 860000, W - 1280000, 760000, [
          { text: slide.title, size: 28, bold: true, color: tpl.ink },
        ])
      );
      const mid = Math.ceil((slide.bullets || []).length / 2);
      const leftB = (slide.bullets || []).slice(0, mid);
      const rightB = (slide.bullets || []).slice(mid);
      const colW = Math.round((W - 1580000) / 2);
      shapes.push(pptRect(sid++, "LeftCard", 640000, 1780000, colW, 4220000, tpl.surface, tpl.border, 19050, true));
      shapes.push(pptRect(sid++, "RightCard", 640000 + colW + 300000, 1780000, colW, 4220000, tpl.surface, acc.hex, 19050, true));
      shapes.push(
        pptTextBox(
          sid++,
          "LeftTxt",
          840000,
          2020000,
          colW - 400000,
          3760000,
          leftB.map((b) => ({ prefix: "▪  ", text: b, size: 17, color: tpl.ink, spaceAfter: 14 }))
        )
      );
      shapes.push(
        pptTextBox(
          sid++,
          "RightTxt",
          840000 + colW + 300000,
          2020000,
          colW - 400000,
          3760000,
          (rightB.length ? rightB : ["Chèn hình ảnh / biểu đồ / element CLB tại đây trên Canva"]).map((b) => ({
            prefix: "▪  ",
            text: b,
            size: 17,
            color: rightB.length ? tpl.ink : tpl.muted,
            spaceAfter: 14,
          }))
        )
      );
    } else if (slide.layout === "highlight") {
      shapes.push(pptRect(sid++, "HighCard", 640000, 560000, W - 1280000, 5440000, tpl.dark ? "#1E293B" : acc.soft, acc.hex, 28575, true));
      shapes.push(
        pptTextBox(sid++, "HighKicker", 1040000, 920000, W - 2080000, 420000, [
          { text: slide.kicker || "ĐIỂM NHẤN", size: 14, bold: true, color: tpl.dark ? acc.hex : acc.text, align: "ctr" },
        ])
      );
      shapes.push(
        pptTextBox(sid++, "HighTitle", 1040000, 1520000, W - 2080000, 1400000, [
          { text: slide.title, size: 34, bold: true, color: tpl.ink, align: "ctr" },
        ])
      );
      if (slide.bullets && slide.bullets.length) {
        shapes.push(
          pptTextBox(
            sid++,
            "HighBody",
            1440000,
            3180000,
            W - 2880000,
            2400000,
            slide.bullets.map((b) => ({ prefix: "★  ", text: b, size: 20, color: tpl.ink, align: "ctr", spaceAfter: 16 }))
          )
        );
      }
    } else {
      // Standard content or agenda: 65% left content card + 35% right visual placeholder for Canva elements
      shapes.push(pptRect(sid++, "TagBg", 640000, 420000, 2800000, 360000, tpl.dark ? acc.hex : acc.soft, acc.hex, 12700, true));
      shapes.push(
        pptTextBox(sid++, "TagTxt", 700000, 455000, 2680000, 300000, [
          { text: slide.kicker || "GDG-HUST", size: 12, bold: true, color: tpl.dark ? "#FFFFFF" : acc.text },
        ])
      );
      shapes.push(
        pptTextBox(sid++, "SlideTitle", 640000, 860000, W - 1280000, 760000, [
          { text: slide.title, size: 28, bold: true, color: tpl.ink },
        ])
      );
      const isAgenda = slide.layout === "agenda";
      const mainW = isAgenda ? W - 1280000 : 7200000;
      shapes.push(pptRect(sid++, "BodyCard", 640000, 1780000, mainW, 4220000, tpl.surface, tpl.border, 19050, true));
      shapes.push(
        pptTextBox(
          sid++,
          "BodyTxt",
          860000,
          2020000,
          mainW - 440000,
          3760000,
          (slide.bullets || []).map((b, bIdx) => ({
            prefix: isAgenda ? "" : `${bIdx + 1}.  `,
            text: b,
            size: isAgenda ? 17 : 18,
            color: tpl.ink,
            spaceAfter: 14,
          }))
        )
      );
      if (!isAgenda) {
        const rightX = 640000 + mainW + 280000;
        const rightW = W - rightX - 640000;
        shapes.push(pptRect(sid++, "MediaBox", rightX, 1780000, rightW, 4220000, tpl.dark ? "#172033" : acc.soft, acc.hex, 19050, true));
        shapes.push(
          pptTextBox(
            sid++,
            "MediaHint",
            rightX + 200000,
            2900000,
            rightW - 400000,
            1800000,
            [
              { text: "KHU VỰC HÌNH / ELEMENT CLB", size: 12, bold: true, color: tpl.dark ? acc.hex : acc.text, align: "ctr", spaceAfter: 10 },
              { text: slide.elementHint || "Kéo ảnh sự kiện hoặc sticker từ kho Design CLB khi chỉnh trên Canva", size: 13, color: tpl.muted, align: "ctr" },
            ],
            { vAlign: "ctr" }
          )
        );
      }
    }

    // Footer bar
    shapes.push(
      pptTextBox(sid++, "FooterLeft", 640000, H - 560000, 8200000, 340000, [
        { text: "GDG on Campus · HUST  |  PR Slide Studio", size: 11, color: tpl.muted },
      ])
    );
    shapes.push(
      pptTextBox(sid++, "FooterRight", W - 2000000, H - 560000, 1360000, 340000, [
        { text: `${idx + 1} / ${total}`, size: 11, bold: true, color: tpl.muted, align: "r" },
      ])
    );

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="${hexNoHash(tpl.bg)}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapes.join("\n      ")}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  function createPptxBlob(slides, templateId) {
    const tpl = TEMPLATES[templateId] || TEMPLATES.gdg_studio;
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

    const sldIdList = slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("");
    files.push({
      name: "ppt/presentation.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${sldIdList}</p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
    });

    const presRels = slides
      .map((_, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`)
      .join("");
    files.push({
      name: "ppt/_rels/presentation.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${presRels}
</Relationships>`,
    });

    files.push({
      name: "ppt/slideMasters/slideMaster1.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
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
  <p:cSld name="Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree></p:cSld>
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
      <a:dk1><a:srgbClr val="18191C"/></a:dk1><a:lt1><a:srgbClr val="FFFDF6"/></a:lt1>
      <a:dk2><a:srgbClr val="334155"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="4285F4"/></a:accent1><a:accent2><a:srgbClr val="EA4335"/></a:accent2>
      <a:accent3><a:srgbClr val="FBBC04"/></a:accent3><a:accent4><a:srgbClr val="34A853"/></a:accent4>
      <a:accent5><a:srgbClr val="6366F1"/></a:accent5><a:accent6><a:srgbClr val="0EA5E9"/></a:accent6>
      <a:hlink><a:srgbClr val="1A73E8"/></a:hlink><a:folHlink><a:srgbClr val="5F6368"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="GDG-HUST">
      <a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>
      <a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont>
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

    slides.forEach((slide, i) => {
      files.push({
        name: `ppt/slides/slide${i + 1}.xml`,
        content: buildSlideXml(slide, i, slides.length, tpl),
      });
      files.push({
        name: `ppt/slides/_rels/slide${i + 1}.xml.rels`,
        content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`,
      });
    });

    return buildZipBlob(files);
  }

  // ---------- 3. Live 16:9 Direct-Editable HTML Slide Renderer ----------
  function renderEditableBullets(bullets, startIdx, tplInk, extraClass) {
    const items = bullets
      .map(
        (b, offset) =>
          `<li class="prs-editable" contenteditable="true" spellcheck="false" data-edit="bullet" data-bidx="${startIdx + offset}" data-placeholder="Nhập nội dung ý...">${esc(b)}</li>`
      )
      .join("");
    return `
      <ul class="prs-prev-list ${extraClass || ""}" style="color:${tplInk};">
        ${items}
      </ul>
      <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false" title="Thêm 1 gạch đầu dòng mới">+ Thêm ý</button>`;
  }

  function renderSlidePreviewHtml(slide, idx, total, templateId) {
    const tpl = TEMPLATES[templateId] || TEMPLATES.gdg_studio;
    const acc = GDG_COLORS[slide.accent] || GDG_COLORS.blue;
    const bullets = Array.isArray(slide.bullets) ? slide.bullets : [];
    let inner = "";

    if (slide.layout === "cover" || slide.layout === "closing") {
      inner = `
        <div class="prs-prev-hero" style="background:${tpl.surface};border-color:${tpl.border};border-left:10px solid ${acc.hex};">
          <span class="prs-prev-kicker prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="GDG ON CAMPUS · HUST" style="background:${tpl.dark ? acc.hex : acc.soft};color:${tpl.dark ? "#FFFFFF" : acc.text};border-color:${acc.hex};">${esc(slide.kicker || "GDG ON CAMPUS · HUST")}</span>
          <h3 class="prs-prev-hero-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập tiêu đề slide..." style="color:${tpl.ink};">${esc(slide.title)}</h3>
          <p class="prs-prev-sub prs-editable" contenteditable="true" spellcheck="false" data-edit="subtitle" data-placeholder="Nhấn để thêm thời gian / địa điểm / phụ đề..." style="color:${tpl.muted};">${esc(slide.subtitle || "")}</p>
          ${bullets.length || slide.layout === "closing" ? renderEditableBullets(bullets, 0, tpl.ink) : ""}
        </div>`;
    } else if (slide.layout === "two_col") {
      const mid = Math.max(1, Math.ceil(bullets.length / 2));
      const leftB = bullets.slice(0, mid);
      const rightB = bullets.slice(mid);
      inner = `
        <div class="prs-prev-head">
          <span class="prs-prev-kicker prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="NỘI DUNG" style="background:${tpl.dark ? acc.hex : acc.soft};color:${tpl.dark ? "#FFFFFF" : acc.text};border-color:${acc.hex};">${esc(slide.kicker || "NỘI DUNG")}</span>
          <h3 class="prs-prev-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập tiêu đề slide..." style="color:${tpl.ink};">${esc(slide.title)}</h3>
        </div>
        <div class="prs-prev-2col">
          <div class="prs-prev-box" style="background:${tpl.surface};border-color:${tpl.border};">
            ${renderEditableBullets(leftB, 0, tpl.ink)}
          </div>
          <div class="prs-prev-box" style="background:${tpl.surface};border-color:${acc.hex};">
            ${
              rightB.length
                ? renderEditableBullets(rightB, mid, tpl.ink)
                : `<p class="prs-prev-empty-hint" style="color:${tpl.muted};">Chèn hình ảnh / element CLB trên Canva hoặc bấm bên dưới để thêm ý cột phải</p>
                   <button type="button" class="prs-inline-add-bullet js-sl-add-bullet" contenteditable="false">+ Thêm ý cột phải</button>`
            }
          </div>
        </div>`;
    } else if (slide.layout === "highlight") {
      inner = `
        <div class="prs-prev-highlight" style="background:${tpl.dark ? "#1E293B" : acc.soft};border-color:${acc.hex};">
          <span class="prs-prev-kicker prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="ĐIỂM NHẤN" style="background:${acc.hex};color:#FFFFFF;border-color:${acc.hex};">${esc(slide.kicker || "ĐIỂM NHẤN")}</span>
          <h3 class="prs-prev-hero-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập thông điệp nổi bật..." style="color:${tpl.ink};text-align:center;">${esc(slide.title)}</h3>
          ${renderEditableBullets(bullets, 0, tpl.ink, "is-center")}
        </div>`;
    } else {
      const isAgenda = slide.layout === "agenda";
      inner = `
        <div class="prs-prev-head">
          <span class="prs-prev-kicker prs-editable" contenteditable="true" spellcheck="false" data-edit="kicker" data-placeholder="GDG-HUST" style="background:${tpl.dark ? acc.hex : acc.soft};color:${tpl.dark ? "#FFFFFF" : acc.text};border-color:${acc.hex};">${esc(slide.kicker || "GDG-HUST")}</span>
          <h3 class="prs-prev-title prs-editable" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="Nhập tiêu đề slide..." style="color:${tpl.ink};">${esc(slide.title)}</h3>
        </div>
        <div class="prs-prev-content-grid ${isAgenda ? "is-full" : ""}">
          <div class="prs-prev-box" style="background:${tpl.surface};border-color:${tpl.border};">
            ${renderEditableBullets(bullets, 0, tpl.ink)}
          </div>
          ${
            isAgenda
              ? ""
              : `<div class="prs-prev-media-slot" style="background:${tpl.dark ? "#172033" : acc.soft};border-color:${acc.hex};color:${tpl.muted};">
                   <strong style="color:${tpl.dark ? acc.hex : acc.text};">🖼 Element / Ảnh CLB</strong>
                   <span class="prs-editable" contenteditable="true" spellcheck="false" data-edit="hint" data-placeholder="Ghi chú ảnh / sticker chèn trên Canva...">${esc(slide.elementHint || "Kéo ảnh hoặc sticker từ kho Design CLB trên Canva")}</span>
                 </div>`
          }
        </div>`;
    }

    return `
      <div class="prs-canvas-16x9" style="background:${tpl.bg};border-color:${tpl.border};">
        <div class="prs-ribbon" aria-hidden="true">
          <span style="background:#4285F4"></span><span style="background:#EA4335"></span>
          <span style="background:#FBBC04"></span><span style="background:#34A853"></span>
        </div>
        <div class="prs-canvas-body">${inner}</div>
        <div class="prs-canvas-foot" style="color:${tpl.muted};">
          <span>GDG on Campus · HUST</span>
          <strong>${idx + 1} / ${total}</strong>
        </div>
      </div>`;
  }

  // ---------- 4. Timeline -> Script Importer ----------
  function buildScriptFromEvent(state, eventId) {
    const ev = (state.events || []).find((e) => e.id === eventId);
    if (!ev) return "";
    const wb = (state.eventWorkbooks && state.eventWorkbooks[eventId]) || {};
    const timeline = Array.isArray(wb.timeline) ? wb.timeline.filter((r) => String(r.item || "").trim()) : [];
    const lines = [`SỰ KIỆN: ${ev.name}`];
    if (ev.date) lines.push(`Thời gian: ${ev.date}${ev.location ? " | Địa điểm: " + ev.location : ""}`);
    lines.push("");
    if (timeline.length) {
      timeline.forEach((row) => {
        lines.push(`${row.time ? row.time + ": " : ""}${row.item}`);
        if (row.props) lines.push(`- Đạo cụ / Kỹ thuật: ${row.props}`);
        if (row.note) lines.push(`- Lưu ý: ${row.note}`);
        lines.push("");
      });
    } else {
      lines.push("1. Khai mạc & Giới thiệu chương trình\n- Đón tiếp đại biểu & thành viên CLB\n");
      lines.push("2. Nội dung chính sự kiện\n- Cập nhật từ bảng Timeline của sự kiện\n");
    }
    return lines.join("\n").trim();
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

  // ---------- 5. Main Mount inside `#PR` ----------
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
      ? "{ PRINTING SLIDES... }"
      : hasPrintedDeck
        ? `{ ${ui.slides.length} SLIDES READY }`
        : "{ Slide Printer }";
    const animateFeed = ui.printPulse;
    if (ui.printPulse) ui.printPulse = false;

    hostEl.innerHTML = `
      <div class="prs-printer-wrap ${ui.generating ? "is-printing" : ""}" aria-labelledby="prs-studio-title">
        <!-- RETRO PRINTER CHASSIS (Mounted right inside PR Coral Hero) -->
        <div class="prs-printer-chassis">
          <div class="prs-printer-top-bevel" aria-hidden="true"></div>

          <!-- LCD Display Bezel -->
          <div class="prs-lcd-row">
            <button type="button" class="prs-lcd-bezel js-prs-toggle" title="Bấm để mở hoặc thu gọn bảng điều khiển máy in Slide">
              <span id="prs-studio-title" class="prs-lcd-screen">${esc(lcdText)}</span>
            </button>
          </div>

          <!-- Brand Emblem, Card Slot, 4-Color LEDs & Physical Action Keys -->
          <div class="prs-front-panel">
            <div class="prs-brand-mark">
              <span class="prs-led-row" aria-hidden="true">
                <i style="background:#4285F4"></i><i style="background:#EA4335"></i><i style="background:#FBBC04"></i><i style="background:#34A853"></i>
              </span>
              <span class="prs-model-name">GDG-PR 6000</span>
            </div>

            <div class="prs-front-keys">
              <button type="button" class="prs-key-btn ${ui.open ? "is-pressed" : ""} js-prs-toggle">
                ${ui.open ? "▲ Thu gọn bàn phím" : "⌨ Nhập kịch bản & In Slide"}
              </button>
              <button type="button" class="prs-key-btn is-mint ${ui.submitOpen ? "is-pressed" : ""} js-prs-toggle-submit">
                📤 Nộp link Canva
              </button>
              ${
                isAdmin
                  ? `<button type="button" class="prs-key-btn js-prs-config" title="Cài đặt AI & Template Canva CLB">⚙</button>`
                  : ""
              }
            </div>

            <div class="prs-card-slot" aria-hidden="true"><span></span></div>
          </div>

          <!-- ON-BODY CONSOLE: Script Input, Template Selector & PRINT Button -->
          ${
            ui.open
              ? `
            <div class="prs-chassis-deck">
              <div class="prs-deck-toolbar">
                <select class="select-clean js-prs-event-import" aria-label="Nạp nhanh kịch bản từ Timeline Event">
                  <option value="">📥 Nạp kịch bản từ Timeline Event…</option>
                  ${events.map((e) => `<option value="${esc(e.id)}" ${ui.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
                </select>
                <button type="button" class="prs-key-btn js-prs-sample">📋 Dùng kịch bản mẫu</button>
                <a href="${DESIGN_FOLDER_URL}" target="_blank" rel="noopener noreferrer" class="prs-key-btn">🎨 Kho Design CLB ↗</a>
                ${canvaTemplateUrl ? `<a href="${esc(canvaTemplateUrl)}" target="_blank" rel="noopener noreferrer" class="prs-key-btn">📐 Template Canva ↗</a>` : ""}
              </div>

              <div class="prs-step1-grid">
                <div class="field">
                  <label for="prs-deck-title">Tên bộ Slide</label>
                  <input id="prs-deck-title" type="text" value="${esc(ui.deckTitle)}" placeholder="VD: Slide Kiện toàn & Sinh nhật GDG-HUST Gen 6" />
                </div>
                <div class="field">
                  <label for="prs-template-sel">Template thiết kế GDG-HUST</label>
                  <select id="prs-template-sel">
                    ${Object.values(TEMPLATES)
                      .map((t) => `<option value="${t.id}" ${ui.templateId === t.id ? "selected" : ""}>${esc(t.name)}</option>`)
                      .join("")}
                  </select>
                </div>
              </div>
              <p class="prs-tpl-desc">${esc((TEMPLATES[ui.templateId] || TEMPLATES.gdg_studio).desc)}</p>

              <div class="field">
                <label for="prs-script">Kịch bản / Dàn ý chương trình (mỗi phần hoặc khung giờ cách dòng)</label>
                <textarea id="prs-script" rows="6" placeholder="Dán kịch bản MC, agenda sự kiện hoặc dàn ý từng mục vào đây rồi bấm IN SLIDE...">${esc(ui.scriptText)}</textarea>
              </div>

              <div class="prs-print-action-bar">
                <button type="button" class="prs-print-trigger js-prs-generate" ${ui.generating ? "disabled" : ""}>
                  ${ui.generating ? "⏳ ĐANG IN SLIDE..." : geminiKey ? "🖨 IN SLIDE BẰNG GEMINI AI" : "🖨 IN BỘ SLIDE THEO TEMPLATE CLB"}
                </button>
                ${ui.genNote ? `<span class="prs-gen-note">${esc(ui.genNote)}</span>` : ""}
              </div>
            </div>`
              : ""
          }
        </div>

        <!-- DARK PAPER EXIT SLOT & SLIDING PRINTED RECEIPT PAPER -->
        <div class="prs-paper-bay">
          <div class="prs-paper-slot-lip" aria-hidden="true"></div>

          <div class="prs-receipt-paper ${animateFeed ? "is-feeding" : ""} ${showPaperFull ? "is-expanded" : "is-peek"}">
            ${
              !showPaperFull
                ? `
              <div class="prs-paper-peek-row">
                <span class="prs-chevrons" aria-hidden="true">&gt;&gt;&gt;&gt;&gt;</span>
                <span class="prs-peek-copy">Đưa kịch bản lên thân máy <b>GDG-PR 6000</b> rồi bấm <b>IN SLIDE</b> — bản thiết kế chuẩn CLB sẽ in trượt ra tại đây!</span>
                <span class="prs-chevrons" aria-hidden="true">&lt;&lt;&lt;&lt;&lt;</span>
              </div>`
                : `
              <!-- PRINTED SHEET HEADER -->
              <div class="prs-paper-header">
                <span class="prs-chevrons" aria-hidden="true">&gt;&gt;&gt;&gt;&gt;&gt;</span>
                <div class="prs-paper-title-block">
                  <span class="prs-paper-tag">#GDG-HUST · PR SLIDE OUTPUT</span>
                  <h3>${esc(hasPrintedDeck ? ui.deckTitle || "Bản in Slide GDG-HUST" : "Phiếu nộp & Lưu trữ Slide PR")}</h3>
                </div>
                <span class="prs-chevrons" aria-hidden="true">&lt;&lt;&lt;&lt;&lt;&lt;</span>
              </div>

              <!-- PRINTED DECK PREVIEW & CANVA HANDOFF -->
              ${
                hasPrintedDeck
                  ? `
                <div class="prs-ticket-divider" aria-hidden="true"></div>
                <div class="prs-paper-section">
                  <div class="prs-paper-sec-head">
                    <strong>📄 Bản thảo đã in (${ui.slides.length} slide · 16:9 · ${esc(todayVN)})</strong>
                    <div class="prs-inline-tools">
                      <button type="button" class="btn btn-subtle btn-sm js-prs-add-slide">+ Thêm trang</button>
                      <button type="button" class="btn btn-subtle btn-sm js-prs-export-pptx">⬇ Chỉ tải .pptx</button>
                      <button type="button" class="btn btn-yellow btn-sm js-prs-export-canva">🎨 Xuất .pptx &amp; Mở Canva chỉnh sửa ↗</button>
                    </div>
                  </div>

                  ${
                    ui.lastExportedFile
                      ? `<div class="prs-canva-guide">
                           <strong>✓ Đã xuất file "${esc(ui.lastExportedFile)}" và mở Canva!</strong>
                           Trên Canva, chọn <b>Tải lên (Upload)</b> → thả file <code>.pptx</code> vừa tải để kéo thêm element từ <a href="${DESIGN_FOLDER_URL}" target="_blank" rel="noopener noreferrer">Design CLB</a>. Sửa ưng ý rồi bấm <b>Chia sẻ → Sao chép liên kết</b> dán vào phiếu nộp bên dưới để Lead đánh giá!
                         </div>`
                      : ""
                  }

                  <div class="prs-workspace">
                    <aside class="prs-thumbs" aria-label="Danh sách slide">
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
                    </aside>

                    <div class="prs-editor-col">
                      ${
                        activeSlide
                          ? `
                        <div class="prs-canvas-bar" aria-label="Thanh chỉnh nhanh trên slide">
                          <span class="prs-canvas-tip">✎ Nhấn trực tiếp vào chữ trên slide để sửa</span>
                          <div class="prs-canvas-mini-tools">
                            <div class="prs-dot-picker" role="group" aria-label="Đổi màu điểm nhấn GDG">
                              ${Object.entries(GDG_COLORS)
                                .map(
                                  ([k, v]) =>
                                    `<button type="button" class="prs-dot-btn ${activeSlide.accent === k ? "is-on" : ""}" data-accent="${k}" style="background:${v.hex};" title="${esc(v.name)}"></button>`
                                )
                                .join("")}
                            </div>
                            <select class="prs-mini-sel js-sl-layout" aria-label="Đổi bố cục slide" title="Đổi bố cục slide">
                              ${LAYOUTS.map(([id, lb]) => `<option value="${id}" ${activeSlide.layout === id ? "selected" : ""}>${esc(lb)}</option>`).join("")}
                            </select>
                            <button type="button" class="prs-mini-icon js-sl-up" title="Đưa trang lên trên" ${ui.selectedIdx === 0 ? "disabled" : ""}>↑</button>
                            <button type="button" class="prs-mini-icon js-sl-down" title="Đưa trang xuống dưới" ${ui.selectedIdx === ui.slides.length - 1 ? "disabled" : ""}>↓</button>
                            <button type="button" class="prs-mini-icon is-danger js-sl-del" title="Xóa trang này" ${ui.slides.length <= 1 ? "disabled" : ""}>✕</button>
                          </div>
                        </div>
                        ${renderSlidePreviewHtml(activeSlide, ui.selectedIdx, ui.slides.length, ui.templateId)}
                        <div class="prs-canva-handoff-strip">
                          <span>Chỉnh chữ trực tiếp ngay trên slide → Bấm <b>Xuất .pptx &amp; Mở Canva chỉnh sửa</b> để tinh chỉnh hình ảnh, rồi dán link Canva xác nhận nộp bên dưới.</span>
                          ${canvaTemplateUrl ? `<a href="${esc(canvaTemplateUrl)}" target="_blank" rel="noopener noreferrer" class="prs-strip-link">Mở Template Canva CLB ↗</a>` : ""}
                        </div>`
                          : ""
                      }
                    </div>
                  </div>
                </div>`
                  : ""
              }

              <!-- CANVA SUBMISSION SLIP -->
              ${
                hasPrintedDeck || ui.submitOpen
                  ? `
                <div class="prs-ticket-divider" aria-hidden="true"></div>
                <div class="prs-paper-section">
                  <div class="prs-paper-sec-head">
                    <strong>✅ Xác nhận hoàn thành &amp; Gửi Lead đánh giá</strong>
                    <span class="prs-paper-date">(${esc(todayVN)})</span>
                  </div>
                  <form class="prs-submit-form js-prs-submit-form">
                    <div class="prs-step1-grid">
                      <div class="field">
                        <label for="prs-canva-url">Link Canva / Google Slides đã chỉnh sửa *</label>
                        <input id="prs-canva-url" type="url" required value="${esc(ui.canvaUrl)}" placeholder="https://www.canva.com/design/... hoặc https://docs.google.com/presentation/..." />
                      </div>
                      <div class="field">
                        <label for="prs-submit-event">Thuộc Sự kiện (tùy chọn)</label>
                        <select id="prs-submit-event">
                          <option value="">— Không gắn sự kiện cụ thể —</option>
                          ${events.map((e) => `<option value="${esc(e.id)}" ${ui.eventId === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
                        </select>
                      </div>
                    </div>
                    <div class="prs-step1-grid">
                      <div class="field">
                        <label for="prs-submit-task">Gắn vào Đầu việc đang mở (chờ Lead duyệt mới hoàn thành)</label>
                        <select id="prs-submit-task">
                          <option value="">— Chỉ nộp vào danh sách Slide PR —</option>
                          ${myPrTasks.map((t) => `<option value="${esc(t.id)}" ${ui.taskId === t.id ? "selected" : ""}>${esc(t.title)}</option>`).join("")}
                        </select>
                      </div>
                      <div class="field">
                        <label for="prs-submit-note">Ghi chú cho Lead / Admin</label>
                        <input id="prs-submit-note" type="text" value="${esc(ui.submitNote)}" maxlength="200" placeholder="VD: Em đã hoàn thiện trên Canva, nhờ anh/chị đánh giá ạ!" />
                      </div>
                    </div>
                    <div class="prs-gen-row">
                      <button type="submit" class="btn btn-green">✓ Xác nhận hoàn thành &amp; Gửi đánh giá</button>
                      <span class="prs-gen-note">Lead đánh giá ổn mới chốt OK lên Kệ Gen 6; nếu chưa đạt sẽ gửi góp ý để chỉnh sửa lại.</span>
                    </div>
                  </form>
                </div>`
                  : ""
              }

              <!-- PRINTED SUBMISSIONS & REVIEW LOG -->
              ${
                submissions.length > 0
                  ? `
                <div class="prs-ticket-divider" aria-hidden="true"></div>
                <div class="prs-paper-section">
                  <div class="prs-paper-sec-head">
                    <strong>📚 Danh sách Slide đã nộp &amp; Đánh giá (${submissions.length})</strong>
                  </div>
                  <div class="prs-sub-list">
                    ${submissions
                      .map((sub) => {
                        const ev = sub.eventId && (state.events || []).find((e) => e.id === sub.eventId);
                        const isApproved = sub.status === "Đã duyệt";
                        const needsFix = sub.status === "Cần chỉnh sửa";
                        const rev = Math.max(1, Number(sub.revision) || 1);
                        const badgeCls = isApproved ? "badge-green" : needsFix ? "badge-red" : "badge-yellow";
                        const badgeText = isApproved ? "Đã duyệt · OK" : needsFix ? "Cần chỉnh sửa" : "Chờ đánh giá";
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
                                Người nộp: <b>${esc(sub.authorName || "Thành viên PR")}</b>
                                ${ev ? ` · Sự kiện: <b>${esc(ev.name)}</b>` : ""}
                                · ${esc(sub.submittedDate || "")}
                                ${sub.note ? ` · “${esc(sub.note)}”` : ""}
                              </div>
                              ${
                                needsFix && sub.reviewFeedback
                                  ? `<div class="prs-fix-callout">
                                       <strong>🔧 Yêu cầu fix từ ${esc(sub.reviewedBy || "Lead/Admin")}${sub.reviewedAt ? ` (${esc(sub.reviewedAt)})` : ""}:</strong>
                                       <span>${esc(sub.reviewFeedback)}</span>
                                     </div>`
                                  : ""
                              }
                              ${
                                isApproved && sub.reviewedBy
                                  ? `<div class="prs-ok-callout">
                                       ✓ <b>${esc(sub.reviewedBy)}</b> đã đánh giá ổn${sub.reviewedAt ? ` (${esc(sub.reviewedAt)})` : ""} &amp; lưu lên Kệ Slide Gen 6${sub.reviewFeedback ? ` — “${esc(sub.reviewFeedback)}”` : ""}.
                                     </div>`
                                  : ""
                              }
                              ${
                                history.length > 1
                                  ? `<details class="prs-rev-history">
                                       <summary>Lịch sử đánh giá &amp; chỉnh sửa (${history.length} lượt)</summary>
                                       <ul>
                                         ${history
                                           .map(
                                             (h) =>
                                               `<li><b>v${h.revision || 1}</b> · ${esc(h.at || "")} · <b>${esc(h.by || "")}</b> (${h.type === "fix" ? "Yêu cầu fix" : h.type === "approve" ? "Đánh giá OK" : "Nộp bản sửa"}): ${esc(h.text || "")}</li>`
                                           )
                                           .join("")}
                                       </ul>
                                     </details>`
                                  : ""
                              }
                            </div>
                            <div class="prs-sub-acts">
                              <a href="${esc(sub.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-subtle btn-sm">Mở Canva ↗</a>
                              ${
                                canResubmit
                                  ? `<button type="button" class="btn btn-blue btn-sm js-prs-resubmit" data-id="${esc(sub.id)}">🔄 Nộp bản đã fix</button>`
                                  : ""
                              }
                              ${
                                isAdmin && !isApproved
                                  ? `<button type="button" class="btn btn-green btn-sm js-prs-approve" data-id="${esc(sub.id)}">✓ Đánh giá ổn · OK</button>
                                     <button type="button" class="btn btn-red btn-sm js-prs-request-fix" data-id="${esc(sub.id)}">🔧 Yêu cầu fix lại</button>`
                                  : ""
                              }
                              ${
                                isAdmin || sub.authorId === me.id
                                  ? `<button type="button" class="btn btn-subtle btn-sm js-prs-del-sub" data-id="${esc(sub.id)}" title="Xóa bản nộp">✕</button>`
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

    // Bind events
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
              <p class="sheet-plain-meta">Nếu điền, các bạn PR sẽ có thêm nút mở nhanh Template Canva gốc ngay trong Studio.</p>
            </div>
            <div class="field">
              <label for="prs-cfg-gemini">Gemini API Key (tùy chọn — để AI viết lại nội dung sâu hơn)</label>
              <input id="prs-cfg-gemini" type="password" value="${esc(geminiKey)}" placeholder="Để trống vẫn dùng tốt bộ tách kịch bản tự động miễn phí" />
              <p class="sheet-plain-meta">Nếu không điền, Studio vẫn tự tách kịch bản tiếng Việt và xuất .pptx chuẩn template CLB hoàn toàn miễn phí.</p>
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
    const scriptTa = hostEl.querySelector("#prs-script");
    if (titleInp) titleInp.oninput = () => { ui.deckTitle = titleInp.value; };
    if (tplSel) tplSel.onchange = () => { ui.templateId = tplSel.value; redraw(); };
    if (scriptTa) scriptTa.oninput = () => { ui.scriptText = scriptTa.value; };

    hostEl.querySelector(".js-prs-event-import")?.addEventListener("change", (ev) => {
      const evId = ev.target.value;
      ui.eventId = evId;
      if (!evId) return;
      const found = events.find((e) => e.id === evId);
      if (found) {
        ui.deckTitle = `Slide ${found.name}`;
        ui.scriptText = buildScriptFromEvent(state, evId);
        ui.genNote = `Đã nạp timeline từ "${found.name}". Bấm Tạo bộ Slide để xem ngay!`;
        redraw();
      }
    });

    hostEl.querySelector(".js-prs-sample")?.addEventListener("click", () => {
      ui.deckTitle = "Kiện toàn & Sinh nhật GDG on Campus HUST Gen 6";
      ui.scriptText = SAMPLE_SCRIPT;
      ui.genNote = "Đã điền kịch bản mẫu — bấm Tạo bộ Slide để xem thử!";
      redraw();
    });

    hostEl.querySelector(".js-prs-generate")?.addEventListener("click", async () => {
      const text = String(ui.scriptText || "").trim();
      if (!text) {
        showToast("Hãy dán kịch bản hoặc chọn Timeline sự kiện trước khi tạo slide.");
        scriptTa?.focus();
        return;
      }
      ui.generating = true;
      ui.genNote = "";
      redraw();
      try {
        let slides = null;
        if (geminiKey) {
          try {
            const tplName = (TEMPLATES[ui.templateId] || TEMPLATES.gdg_studio).name;
            slides = await generateSlidesWithGemini(geminiKey, text, ui.deckTitle, tplName);
            ui.genNote = `Gemini AI đã tạo ${slides.length} slide theo template CLB.`;
          } catch (_err) {
            slides = parseScriptLocally(text, ui.deckTitle);
            ui.genNote = `Đã tạo ${slides.length} slide bằng bộ dàn trang tự động (Gemini tạm bận).`;
          }
        } else {
          await new Promise((r) => setTimeout(r, 260));
          slides = parseScriptLocally(text, ui.deckTitle);
          ui.genNote = `Đã in xong ${slides.length} slide chuẩn template CLB — xem bản in ngay bên dưới!`;
        }
        ui.slides = slides;
        ui.selectedIdx = 0;
        ui.printPulse = true;
        if (!ui.deckTitle && slides[0]?.title) ui.deckTitle = slides[0].title;
      } finally {
        ui.generating = false;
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
        title: "Tiêu đề trang mới",
        subtitle: "",
        bullets: ["Ý chính 1", "Ý chính 2"],
        elementHint: "Chèn hình ảnh hoặc sticker từ kho Design CLB trên Canva",
        notes: "",
      });
      ui.selectedIdx = ui.selectedIdx + 1;
      redraw();
    });

    const exportPptx = (openCanvaAfter) => {
      if (!ui.slides.length) return;
      const blob = createPptxBlob(ui.slides, ui.templateId);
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
        showToast(`Đã xuất ${fileName} & mở Canva — tải file lên Canva để tinh chỉnh rồi dán link nộp!`);
      } else {
        showToast(`Đã tải ${fileName} — có thể đưa lên Canva chỉnh sửa bất cứ lúc nào!`);
      }
      redraw();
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
          if (field === "kicker") activeSlide.kicker = val.slice(0, 60);
          else if (field === "title") {
            activeSlide.title = val.slice(0, 140);
            const curThumb = hostEl.querySelector(`.prs-thumb[data-idx="${ui.selectedIdx}"] .prs-thumb-txt`);
            if (curThumb) curThumb.textContent = activeSlide.title || `Slide ${ui.selectedIdx + 1}`;
          } else if (field === "subtitle") activeSlide.subtitle = val.slice(0, 180);
          else if (field === "hint") activeSlide.elementHint = val.slice(0, 180);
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

      // Attach Canva outputUrl to linked task and set to "Chờ duyệt" (ONLY Admin approval marks Hoàn thành)
      if (ui.taskId) {
        const task = (state.tasks || []).find((t) => t.id === ui.taskId);
        if (task) {
          task.outputUrl = safeUrl;
          task.status = "Chờ duyệt";
          task.progress ||= {};
          task.progress[me.id] = { ...(task.progress[me.id] || {}), status: "Chờ duyệt", outputUrl: safeUrl, updatedAt: new Date().toISOString() };
        }
      }

      // Notify admins in Web Inbox
      const admins = (state.people || []).filter((p) => p && p.active && p.role === "admin" && p.id !== me.id);
      admins.forEach((adm) => {
        pushInboxNotif(
          adm,
          ui.taskId || "",
          ui.eventId || "",
          title,
          `🎨 ${me.name} vừa gửi xác nhận hoàn thành Slide "${title}" (v1 · chờ Lead đánh giá): ${safeUrl}`
        );
      });

      ui.canvaUrl = "";
      ui.submitNote = "";
      ui.taskId = "";
      saveState(`Đã gửi Slide "${title}" tới Lead đánh giá!`);
      redraw();
    });

    // Admin approves: marks OK, moves linked task to Hoàn thành, publishes to Gen 6 bookshelf & notifies author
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

        // Mark linked task as Hoàn thành only when Admin approves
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

        // Auto-add to Gen 6 Slide Bookshelf in state.prResources
        state.prResources ||= {};
        const key = "prs-approved-" + sub.id;
        state.prResources[key] = {
          category: "Slide Gen 6",
          title: sub.title,
          url: sub.url,
          note: `Nộp bởi ${sub.authorName}${sub.note ? " · " + sub.note : ""}`,
        };

        // Notify author in Web Inbox
        const author = (state.people || []).find((p) => p && p.id === sub.authorId) || { id: sub.authorId, name: sub.authorName };
        pushInboxNotif(
          author,
          sub.taskId || "",
          sub.eventId || "",
          sub.title,
          `✅ ${me.name} đã đánh giá ổn & chốt OK bộ Slide "${sub.title}" (đã lưu lên Kệ Slide Gen 6)!`
        );

        saveState(`Đã đánh giá ổn & đưa "${sub.title}" lên Giá sách Slide Gen 6!`);
        if (typeof onResourcesUpdated === "function") onResourcesUpdated();
        else redraw();
      };
    });

    // Admin rejects / requests fix: sets "Cần chỉnh sửa", moves task back to "Đang làm", sends feedback to author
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

              // Re-open linked task so it doesn't stay completed or waiting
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

              // Notify author in Web Inbox
              const author = (state.people || []).find((p) => p && p.id === sub.authorId) || { id: sub.authorId, name: sub.authorName };
              pushInboxNotif(
                author,
                sub.taskId || "",
                sub.eventId || "",
                sub.title,
                `🔧 ${me.name} đánh giá Slide "${sub.title}" chưa đạt và yêu cầu fix lại: "${feedback}"`
              );

              saveState(`Đã gửi yêu cầu fix lại cho ${sub.authorName || "thành viên PR"}!`);
              dialog.close();
              redraw();
            };
          }
        );
      };
    });

    // Member submits fixed revision (v2, v3...) -> status returns to "Chờ đánh giá" & notifies Admins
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
                  ? `<div class="prs-fix-callout"><strong>🔧 Yêu cầu từ ${esc(sub.reviewedBy || "Lead/Admin")}:</strong> <span>${esc(sub.reviewFeedback)}</span></div>`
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
                  `🔄 ${me.name} vừa nộp lại bản fix v${nextRev} cho Slide "${sub.title}" (${fixNote}): ${safeUrl}`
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
    parseScriptLocally,
    createPptxBlob,
  };
})();

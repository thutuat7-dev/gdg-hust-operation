import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(REPO_ROOT, "public");
const STUDIO_PATH = path.join(PUBLIC_DIR, "js/sheets/pr-slide-studio.js");

function loadStudioModule() {
  const code = fs.readFileSync(STUDIO_PATH, "utf8");
  const sandbox = {
    window: {},
    document: {
      createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
      querySelector: () => null,
      querySelectorAll: () => [],
    },
    console,
    URL,
    Blob,
    Uint8Array,
    DataView,
    ArrayBuffer,
    TextEncoder,
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(code, sandbox, { filename: "pr-slide-studio.js" });
  return sandbox.window.GDG_PR_SLIDE_STUDIO;
}

const studio = loadStudioModule();

test("exposes expected PR Slide Studio API", () => {
  assert.equal(typeof studio.parseScriptSmartly, "function");
  assert.equal(typeof studio.createPptxBlob, "function");
  assert.equal(typeof studio.render, "function");
  assert.ok(studio.CLUB_ELEMENTS && Object.keys(studio.CLUB_ELEMENTS).length >= 10);
});

test("every club asset referenced in CLUB_ELEMENTS exists on disk", () => {
  for (const [id, item] of Object.entries(studio.CLUB_ELEMENTS)) {
    assert.ok(item.src, `CLUB_ELEMENTS.${id} missing src`);
    const absPath = path.join(PUBLIC_DIR, item.src);
    assert.ok(fs.existsSync(absPath), `Missing club asset on disk: ${item.src}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 500, `Club asset looks empty/corrupt: ${item.src} (${stat.size}B)`);
  }
});

test("parses Google Docs 3-column MC script with zero duplicate slide titles and clean roster", () => {
  const mcScript = [
    "STT\tTHỜI GIAN\tNỘI DUNG\tNOTE",
    "1\t07:45 - 08:15\tỔn định chỗ ngồi & Check-in\tMC nhắc ổn định chỗ ngồi, chuẩn bị micro và backdrop.",
    "2\t08:15 - 08:30\tKhai mạc Demo Day\tLời chào mừng Ban Giám khảo, Khách mời và các đội thi vòng Chung kết ……..",
    "3\t08:30 - 08:45\tGiới thiệu Ban Giám khảo\t- Anh Nguyễn Minh Quân - Engineering Manager, Google Cloud",
    "- Chị Trần Thu Hà - Senior Product Manager, TechCorp",
    "- Thầy Lê Văn Hùng - Giảng viên ĐHBK Hà Nội",
    "4\t08:45 - 10:30\tThuyết trình các đội thi\t- Đội 1: EcoRoute AI - Tối ưu lộ trình xanh",
    "- Đội 2: MedGuard - Cảnh báo tương tác thuốc",
    "- Đội 3: StudyFlow - Trợ lý học tập cá nhân hóa",
    "- Đội 4: SignBridge - Phiên dịch ngôn ngữ ký hiệu",
    "5\t10:30 - 11:00\tTrao giải & Bế mạc\tCông bố Top 3 đội xuất sắc nhất, trao giải thưởng và chụp ảnh kỷ niệm.",
  ].join("\n");

  const slides = studio.parseScriptSmartly(
    mcScript,
    "Solution Challenge Demo Day 2026",
    "gdg_master_kit"
  );

  assert.ok(slides.length >= 4, `Expected >= 4 slides, got ${slides.length}`);
  assert.equal(slides[0].layout, "cover");
  assert.equal(slides[slides.length - 1].layout, "closing");

  // Zero duplicate normalized titles across the deck
  const seenTitles = new Set();
  for (const s of slides) {
    const key = String(s.title || "")
      .toLowerCase()
      .replace(/đ/g, "d")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    assert.ok(key.length > 0, "Slide title must not be empty");
    assert.ok(!seenTitles.has(key), `Duplicate slide title detected: "${s.title}"`);
    seenTitles.add(key);

    // No raw MC ellipsis placeholders leaked into visible slide content
    const visibleText = [s.title, s.subtitle, s.kicker, ...(s.bullets || [])].join(" ");
    assert.ok(!visibleText.includes("……"), `Raw ellipsis leaked into slide "${s.title}"`);
  }

  // Should contain a roster_grid or cleanly structured team/judge slides
  const hasRoster = slides.some((s) => s.layout === "roster_grid" || s.layout === "pills_split" || /đội|giám khảo|agenda/i.test(s.title));
  assert.ok(hasRoster, "Expected judge/team/agenda slides from MC script");
});

test("detects Big Stat metrics (12+, 1.500+) into stat layout", () => {
  const metricScript = [
    "# Quy mô GDG-HUST 2026",
    "Tổng cộng 1.500+ sinh viên tham gia hơn 12+ sự kiện công nghệ trong năm học.",
    "",
    "# Lịch trình",
    "08:30 - Check-in & Networking",
    "09:00 - Keynote mở màn",
    "10:30 - Workshop thực hành & Q&A",
  ].join("\n");

  const slides = studio.parseScriptSmartly(
    metricScript,
    "GDG-HUST Recap 2026",
    "gdg_master_kit"
  );

  const statSlide = slides.find((s) => s.layout === "stat");
  assert.ok(statSlide, "Expected at least one stat slide for numeric KPI section");
  assert.match(String(statSlide.kicker || ""), /(1\.500\+|12\+)/);

  const agendaSlide = slides.find((s) => s.layout === "agenda");
  assert.ok(agendaSlide, "Expected an agenda slide for timestamped schedule");
  assert.ok(Array.isArray(agendaSlide.bullets) && agendaSlide.bullets.length >= 2);
});

test("handles Google Sheets TSV schedule rows cleanly across all 3 club themes", () => {
  const tsv = [
    "Thời gian\tHoạt động\tGhi chú",
    "08:00 - 08:30\tĐón khách & Check-in\tPhát lanyard tại sảnh",
    "08:30 - 09:15\tKeynote: Gemini & Cloud AI\tDiễn giả GDE",
    "09:15 - 10:30\tCodelab thực hành trực tiếp\tChia nhóm 4 người",
    "10:30 - 11:00\tMini game & Tổng kết\tTrao swag CLB",
  ].join("\n");

  for (const tplId of ["gdg_master_kit", "gdg_official", "gdg_pixel_town"]) {
    const slides = studio.parseScriptSmartly(tsv, "Build with AI 2026", tplId);
    assert.ok(slides.length >= 3, `Template ${tplId} should generate >= 3 slides`);
    assert.equal(slides[0].layout, "cover");
    assert.ok(slides.some((s) => s.layout === "agenda"), `Template ${tplId} expected agenda slide`);
  }
});

test("expands short 1-sentence prompt into a rich, diverse multi-layout club deck", () => {
  const prompt =
    "Làm slide Workshop Build with AI ngày 20/12 tại B1 Bách Khoa gồm giới thiệu Gemini 2.5, xây dựng AI Agent, thực hành live coding và Q&A";
  const slides = studio.parseScriptSmartly(prompt, "", "gdg_master_kit");

  assert.ok(slides.length >= 9, `Expected >= 9 slides from short prompt, got ${slides.length}`);
  assert.equal(slides[0].layout, "cover");
  assert.equal(slides[0].title, "Workshop Build with AI");
  assert.match(slides[0].subtitle, /20\/12/);
  assert.equal(slides[slides.length - 1].layout, "closing");

  const uniqueLayouts = new Set(slides.map((s) => s.layout));
  assert.ok(uniqueLayouts.size >= 7, `Expected >= 7 unique layouts, got ${uniqueLayouts.size}`);

  for (let i = 1; i < slides.length; i++) {
    assert.notEqual(
      slides[i].layout,
      slides[i - 1].layout,
      `Adjacent duplicate layout "${slides[i].layout}" at slides ${i} and ${i + 1}`
    );
    assert.notEqual(
      slides[i].accent,
      slides[i - 1].accent,
      `Adjacent duplicate accent "${slides[i].accent}" at slides ${i} and ${i + 1}`
    );
  }
});

test("splits dense multi-point sections into focused sub-slides with zero duplicate titles", () => {
  const denseScript = [
    "SỰ KIỆN: GDG HUST Tech Summit 2026",
    "Thời gian: 08:30 - 11:30 | Địa điểm: Hội trường C2",
    "",
    "# Quy định & Thể lệ tham dự",
    "- Đăng ký nhóm từ 3 đến 4 thành viên thuộc các trường đại học tại Hà Nội",
    "- Nộp bản mô tả ý tưởng và slide giới thiệu trước 23:59 ngày 15/12",
    "- Mỗi đội có 7 phút trình bày trực tiếp và 3 phút demo sản phẩm thực tế",
    "- Ban Giám khảo chấm điểm dựa trên tính sáng tạo, kỹ thuật và tác động xã hội",
    "- Giải pháp bắt buộc tích hợp ít nhất một công nghệ từ hệ sinh thái Google",
    "- Top 3 đội xuất sắc nhất nhận học bổng Cloud Credits và mentoring 1-1",
    "",
    "# Quyền lợi thành viên",
    "- Nhận chứng nhận tham gia chính thức từ GDG on Campus HUST",
    "- Giao lưu trực tiếp với kỹ sư Google và diễn giả đầu ngành",
    "- Bộ swag độc quyền gồm áo thun, sticker và sổ tay CLB",
  ].join("\n");

  const slides = studio.parseScriptSmartly(denseScript, "GDG HUST Tech Summit 2026", "gdg_master_kit");
  const ruleSlides = slides.filter((s) => /quy định|thể lệ/i.test(s.title));
  assert.ok(ruleSlides.length >= 2, `Expected dense 6-bullet section to split into >= 2 slides, got ${ruleSlides.length}`);
  ruleSlides.forEach((s) => {
    assert.ok(s.bullets.length <= 4, `Split slide "${s.title}" should have <= 4 bullets, got ${s.bullets.length}`);
  });
});

test("exports valid PPTX ZIP blob across all 6 new Master Template layouts", async () => {
  const sampleDeck = [
    { layout: "cover", accent: "red", kicker: "GDG-HUST", title: "Demo Deck", subtitle: "HUST", bullets: [], elementId: "sticker_highfive" },
    { layout: "split_color", accent: "blue", kicker: "TRỌNG TÂM", title: "Mục tiêu", subtitle: "Bứt phá công nghệ", bullets: ["Ý 1", "Ý 2"], elementId: "sticker_coder" },
    { layout: "framed_card", accent: "yellow", kicker: "CLB", title: "Điểm nhấn", subtitle: "", bullets: ["A", "B", "C", "D"], elementId: "sticker_growth" },
    { layout: "columns", accent: "green", kicker: "3 CỘT", title: "Cấu trúc", subtitle: "", bullets: ["Dev: Code", "Ops: Event", "PR: Media"], elementId: "sticker_idea" },
    { layout: "timeline", accent: "blue", kicker: "LỘ TRÌNH", title: "4 Bước", subtitle: "", bullets: ["B1", "B2", "B3", "B4"], elementId: "sandglass" },
    { layout: "dark_tech", accent: "red", kicker: "TECH", title: "Gemini & Agents", subtitle: "LIVE DEMO", bullets: ["Tool calling", "Streaming"], elementId: "sticker_laptop" },
    { layout: "quote", accent: "blue", kicker: "THÔNG ĐIỆP", title: "Cùng kiến tạo tương lai!", subtitle: "GDG-HUST", bullets: [], elementId: "sticker_idea" },
    { layout: "closing", accent: "green", kicker: "GDG-HUST", title: "QNA & CẢM ƠN!", subtitle: "Hẹn gặp lại", bullets: [], elementId: "sticker_highfive" },
  ];

  const blob = await studio.createPptxBlob(sampleDeck, "gdg_master_kit");
  assert.ok(blob instanceof Blob);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.ok(bytes.length > 4000, `Expected non-trivial PPTX archive, got ${bytes.length}B`);
  // ZIP magic bytes: PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
});

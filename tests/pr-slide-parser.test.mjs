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

test("turns full Onboarding Gen 6.0 SLIDE-blueprint script into 11 unique-layout magazine slides + valid PPTX", async () => {
  const onboardingScript = `NỘI DUNG SLIDE ONBOARDING GEN 6.0 (GDG ON CAMPUS HUST)
Thời lượng dự kiến: 18h00 – 18h45 (45 phút)

SLIDE 1: BÌA CHƯƠNG TRÌNH
Tiêu đề chính: ONBOARDING GEN 6.0 – WELCOME TO GDG ON CAMPUS HUST
Nội dung: Chào mừng 59 thành viên chính thức gia nhập đại gia đình GDG-HUST nhiệm kỳ 2026–2027.
SLIDE 2: TỔNG KẾT TUYỂN THÀNH VIÊN & VÒNG PROBATION
(Gợi ý bố cục: Chia 2 phần trái/phải hoặc 2 slide liên tiếp cho số liệu vòng đơn và số liệu thành viên chính thức)

1. Tổng quan Vòng Đơn (Thu hút ứng viên):
Tổng số đơn đăng ký: 387 đơn (Tỷ lệ chọn lọc chung ~ 15,2%)
Phân bổ theo Ban (Vòng đơn):
Developer: 292 đơn (75,5%)
Operation: 67 đơn (17,3%)
Marcom: 28 đơn (7,2%)
Cơ cấu năm sinh: Khóa 2008 chiếm áp đảo với 285 đơn (~73,6%), tiếp theo là khóa 2007 (83 đơn).
2. Chân dung 59 Thành viên chính thức vượt qua Probation:
Ban Developer – 36 thành viên (61,0%):
Data & AI: 20
Web: 9
Mobile: 7
Ban Marcom – 13 thành viên (22,0%):
Content: 7
Photo: 4
Design: 2
Ban Operation – 10 thành viên (17,0%):
Event (Sự kiện): 6
HR (Nhân sự): 2
PR (Đối ngoại): 2
SLIDE 3: KẾ HOẠCH HOẠT ĐỘNG HỌC KỲ 1 (THÁNG 12/2026)
1. Ba dự án & cuộc thi chuyên môn trọng điểm:
Dự án / Cuộc thi
Thời gian chính
Mục tiêu & Quy mô triển khai
Web Portfolio CLB
Đầu tháng 12/2026
Xây dựng website chính thức giới thiệu hình ảnh, dự án và dấu ấn hoạt động của GDG-HUST.
Internal Hackathon 2026
01/12 – 15/12/2026
Cuộc thi phát triển sản phẩm nội bộ giúp thành viên rèn tư duy làm sản phẩm & teamwork:
• 01/12 – 06/12: Vòng 1 (Ý tưởng, slide, docs) & Sharing Vibecoding (04/12)
• 07/12 – 13/12: Vòng 2 (Code sản phẩm & Mentoring; hạn nộp 22h00 ngày 13/12)
• 15/12/2026: Demo Day (Chung kết & bảo vệ sản phẩm)
MiniHack HUST x VinUni
19/12/2026
Giải đấu Hackathon giao lưu liên trường tổ chức tại VinUniversity (Tuyển chọn 3–5 đội thi đại diện GDG-HUST).
2. Chuỗi hoạt động nội bộ & gắn kết cuối năm:
Chụp ảnh CLB (Gen 6): 12/12 – 13/12/2026.
Lễ Kiện toàn & Sinh nhật CLB: Dự kiến cuối tháng 12/2026 (điều chỉnh lịch để tránh trùng MiniHack 19/12).
Sự kiện Giáng sinh CLB: 22/12/2026.
SLIDE 4: TRỌNG TÂM HỌC KỲ 2 (THÁNG 3 – THÁNG 5/2027)
Sự kiện lớn nhất năm: HACKATHON VIETNAM 2027
Thời gian triển khai: Từ tháng 3 đến tháng 5/2027.
Vai trò Gen 6.0: Là lực lượng nòng cốt phối hợp cùng Ban Điều Hành và các Gen trước trên cả 3 mảng Kỹ thuật (Dev), Truyền thông (Marcom) và Vận hành – Đối ngoại (Operation).
SLIDE 5: KẾ HOẠCH CHỤP ẢNH GEN 6.0 & Q&A
Thời gian dự kiến: Hai ngày cuối tuần 12/12 – 13/12/2026.
Cách thức chốt lịch: Chốt khung giờ chính thức dựa trên kết quả vote của toàn thể thành viên Gen 6.
Hành động ngay sau buổi Onboarding:
Quét mã QR / truy cập link vote lịch chụp và cập nhật thông tin áo/đồng phục CLB.
Giải đáp thắc mắc (Q&A) trực tiếp cùng Ban Điều Hành và Head các ban.`;

  const slides = studio.parseScriptSmartly(onboardingScript, "", "gdg_master_kit");
  assert.equal(slides.length, 11, `Expected 11 slides, got ${slides.length}`);
  const uniqueLayouts = new Set(slides.map((s) => s.layout));
  assert.equal(uniqueLayouts.size, 11, `Expected all 11 slides to use distinct layouts, got ${Array.from(uniqueLayouts).join(", ")}`);

  const barSlide = slides.find((s) => s.layout === "bar_chart_stat");
  assert.ok(barSlide && barSlide.statNum === "387" && barSlide.bars.length === 3);
  const deptSlide = slides.find((s) => s.layout === "dept_cards");
  assert.ok(deptSlide && deptSlide.groups.length === 3 && deptSlide.groups[0].count === "36");
  const projSlide = slides.find((s) => s.layout === "framed_projects");
  assert.ok(projSlide && projSlide.cards.length === 3);
  const dtlSlide = slides.find((s) => s.layout === "dark_timeline");
  assert.ok(dtlSlide && dtlSlide.steps.length === 3);
  const heroSlide = slides.find((s) => s.layout === "hero_pillars");
  assert.ok(heroSlide && /HACKATHON VIETNAM 2027/i.test(heroSlide.title) && heroSlide.cards.length === 3);
  const qrSlide = slides.find((s) => s.layout === "action_qr");
  assert.ok(qrSlide && /12\/12/.test(qrSlide.scheduleTitle));

  const blob = await studio.createPptxBlob(slides, "gdg_master_kit");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.ok(bytes.length > 8000);
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
});

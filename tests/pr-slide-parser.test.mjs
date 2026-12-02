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

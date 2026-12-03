# PR Slide Printer (`GDG-PR 6000`)

Module: [`public/js/sheets/pr-slide-studio.js`](../public/js/sheets/pr-slide-studio.js) · Styles: [`public/css/sheets.css`](../public/css/sheets.css) · Tests: [`tests/pr-slide-parser.test.mjs`](../tests/pr-slide-parser.test.mjs)

## 1. Overview
PR Slide Printer is mounted inside the PR tab hero (`#pr-slide-studio-host`) so PR members can turn an event script (pasted directly or imported via a public Google Docs / Google Sheets link) into an on-brand **GDG on Campus · HUST** 16:9 slide deck, edit text directly on each slide, export `.pptx` with embedded club PNG graphics for Canva, and submit for Lead/Admin review.

## 2. Official Club Templates & Assets
All graphics live in `public/assets/pr-slides/` and were extracted from official GDG-HUST templates (`<GDG-HUST> Template Slide`, `OPERATION TRAINING EP 1.0`, `OPERATION TRAINING EP 2.0`, and Drive `Design CLB`):

| Template ID | Vibe & Layout Language |
| --- | --- |
| `gdg_master_kit` | **Master Kit 2026** — colored rounded outer frame, bold Google 4-color chapters with curved flight path, Big Stat Circle slides, die-cut stickers |
| `gdg_official` | **Operation Training EP 1.0/2.0** — iconic curved semicircle frames (`frame-red/blue/green/yellow.png`) + vector doodles (`doodle-thinker/happy.png`) |
| `gdg_pixel_town` | **Pixel Town** — `SVN-Determination-Sans.otf` display typography + dot-grid backdrop + 8-bit club sprites |

### Visual Design Rules
- **Zero Unicode emojis** in the printer UI — use 8-bit club pixel sprites from `public/assets/club/*.png` (`class="px-art"`).
- **Typography**: `Google Sans` (`var(--font-sans)`) across controls; `GDG Determination` for Pixel Town display titles.
- **Google 4-Color Palette**: Blue `#428EFF`, Red `#FF5145`, Yellow `#FFBB00`, Green `#3EBC5C`.

## 3. Script Parsing & Visual Rhythm Pipeline (`parseScriptSmartly`)
1. **Google Docs / Sheets Import**: `fetchScriptFromGoogleUrl` reads public Docs/Sheets export URLs (`export?format=txt` / `export?format=tsv`) and preserves the source link (`scriptUrl`) on the submission card.
2. **Deep Prompt Expansion (`expandShortPromptToSections`)**: Short 1–5 line prompts are deeply analyzed (extracting cover title, date/place, event archetype, and core topics) and expanded into a complete 9–11 slide deck rather than a 3-slide stub.
3. **Dense Section Splitting (`splitDenseSections`)**: Sections with 5+ bullets or long prose paragraphs are automatically broken into crisp, focused 2–4 point sub-slides with distinct sub-titles.
4. **Anti-Repetition Visual Rhythm Director (22 Official Club Layouts)**: Alternates across **22 official `<GDG-HUST> Template Slide` layouts** — including 6 data-driven magazine layouts (`bar_chart_stat`, `dept_cards`, `framed_projects`, `dark_timeline`, `hero_pillars`, `action_qr`) plus `cover`, `agenda`, `section`, `split_color`, `framed_card`, `columns`, `timeline`, `dark_tech`, `quote`, `roster_grid`, `stat`, `pills_split`, `pillars`, `content`, `question`, `closing`.
5. **2-Pass Gemini Deep Thinking Creative Director**: When a Gemini API Key is configured, runs `gemini-2.5-flash` with `thinkingConfig.thinkingBudget = 8192` (Pass 1: Deep Script Architect & Structured Data Extraction) followed by `thinkingBudget = 4096` (Pass 2: Brand & Fact Audit against original script).
6. **Deduplication & Polish Guard (`dedupeAndPolishDeck`)**:
   - Guarantees zero duplicate normalized slide titles across both local and Gemini-assisted generation.
   - Preserves `cover` and `closing` layouts and resolves any adjacent layout/accent repetition.

## 4. Export & Admin Review Loop
- **Direct Inline Editing**: Click any title, subtitle, kicker, or bullet on the 16:9 canvas (`contenteditable="true"`).
- **Canva `.pptx` Export**: `createPptxBlob` generates a valid OOXML `.pptx` zip in-browser with real embedded `ppt/media/*.png` club assets.
- **Review / Revision Workflow**:
  - Member submits Canva link → status `Chờ duyệt` (`v1`) + notifies Admins via `state.notifications`.
  - Admin either clicks **Duyệt OK** (publishes to `Slide Gen 6` bookshelf & marks linked task `Hoàn thành`) or **Yêu cầu sửa** with feedback (reopens linked task to `Đang làm`, notifies member).
  - Member submits fixed link → bumps version (`v2`, `v3`, ...) and logs history under `reviewHistory`.

## 5. Verification
```bash
npm run test:pr
```

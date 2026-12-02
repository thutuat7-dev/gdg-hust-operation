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

## 3. Script Parsing Pipeline (`parseScriptSmartly`)
1. **Google Docs / Sheets Import**: `fetchScriptFromGoogleUrl` reads public Docs/Sheets export URLs (`export?format=txt` / `export?format=tsv`) and preserves the source link (`scriptUrl`) on the submission card.
2. **Structured Extraction (`extractStructuredScript`)**:
   - Detects 3-column MC tables (`STT | NỘI DUNG | NOTE`) and Sheets TSV rows.
   - Strips spoken MC chatter, `"…….."` placeholders, and stage/logistics notes (`micro`, `bàn ghế`, `check-in ổn định`).
   - Automatically picks bespoke slide layouts: `cover`, `agenda`, `roster_grid` (2×3 team/contestant grid), `pills_split` (judges/speakers), `stat` (Big Circle KPI for `12+`, `1.500+`, `%`), `section` (award/climax banners), `content`, and `closing`.
3. **Deduplication Guard (`dedupeAndPolishDeck`)**:
   - Guarantees zero duplicate normalized slide titles across both local and Gemini-assisted generation.
   - Preserves `cover` and `closing` layouts from ever being overwritten by body sections.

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

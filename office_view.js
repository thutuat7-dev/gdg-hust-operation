(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  // ============================================================================
  // GDG-HUST ISOMETRIC PIXEL ROLEPLAY OFFICE ("NHẬP VAI VÀO CÔNG TY")
  // - Cozy Borderless Isometric Pixel-Art Room (Zero harsh black 3D outlines!)
  // - All 12 Characters wear Official `blackHat` Top Hat + Official Pixel Hands/Arms
  //   (`char_nohand`, `char_stand`, `arms_down`, `arms_hello`, `arms_hooray`)
  // - 1 Official `GDG on Campus · HUST` Wall Logo + 1 Official `HUST` Bách Khoa Emblem
  // - Wall Titles Painted Directly on Wall Boards (Zero floating pill clutter!)
  // - True Single-Body RPG Movement:
  //     * Walking away IMMEDIATELY vacates your own desk (no duplicate clone!)
  //     * Actions/Popups ONLY appear AFTER your character physically arrives!
  //     * Deep Personal Workspace (`không gian sâu`) ONLY opens when clicking YOURSELF!
  //     * Admin walking to a member -> Arrival opens Quick Assign / Nudge / Chat card
  //     * Member walking to an online member -> Arrival opens Wave & Live Quick Chat!
  //     * Bottom 12-member status bar hidden for regular members!
  // ============================================================================

  const PRESENCE_KEY = "gdg-hust-ope-px-presence-v17";
  const PRESENCE_TTL = 45000;
  const TAB_ID = "tabpx_" + Math.random().toString(36).slice(2, 10);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_px_office_v17");
    }
  } catch (_e) {
    presenceBus = null;
  }

  // 4 Department Palettes (Soft Pixel Rugs + Vibrant Department Shorts/Hatband on `blackHat`)
  const ZONE_PALETTES = {
    admin: {
      title: "Trưởng Ban",
      rugFill: "#FFF3C4",
      rugEdge: "#F2D479",
      rugDot: "#F7E297",
      accentHex: "#FFBB00",
      rgb: [255, 187, 0],
      chipBg: "#FFF5CC",
      badgeCls: "badge-yellow",
    },
    HR: {
      title: "Mảng HR",
      rugFill: "#E1F6E8",
      rugEdge: "#9CE0B2",
      rugDot: "#C5EDD2",
      accentHex: "#3EBC5C",
      rgb: [62, 188, 92],
      chipBg: "#E6F7EB",
      badgeCls: "badge-green",
    },
    Event: {
      title: "Mảng Event",
      rugFill: "#E2EEFF",
      rugEdge: "#99C2FF",
      rugDot: "#C8DFFF",
      accentHex: "#428EFF",
      rgb: [66, 142, 255],
      chipBg: "#E8F2FF",
      badgeCls: "badge-blue",
    },
    PR: {
      title: "Mảng PR",
      rugFill: "#FFE8E5",
      rugEdge: "#FFA8A0",
      rugDot: "#FFD1CC",
      accentHex: "#FF5145",
      rgb: [255, 81, 69],
      chipBg: "#FFECEA",
      badgeCls: "badge-red",
    },
  };

  // Isometric Grid Coordinates (gx: 0..18 along right wall, gy: 0..14 along left wall)
  const ZONE_RUGS = [
    { key: "admin", gx: 2.2, gy: 2.3, gw: 5.2, gh: 3.4, label: "PHÒNG TRƯỞNG BAN" },
    { key: "HR", gx: 2.2, gy: 7.4, gw: 5.2, gh: 3.4, label: "MẢNG HR" },
    { key: "Event", gx: 8.8, gy: 2.1, gw: 8.2, gh: 6.4, label: "MẢNG EVENT" },
    { key: "PR", gx: 9.0, gy: 9.8, gw: 5.2, gh: 3.2, label: "MẢNG PR" },
  ];

  const DESK_SLOTS = {
    admin: [
      { code: "L-01", gx: 3.5, gy: 3.9 },
      { code: "L-02", gx: 6.0, gy: 3.9 },
    ],
    HR: [
      { code: "HR-01", gx: 3.5, gy: 9.0 },
      { code: "HR-02", gx: 6.0, gy: 9.0 },
    ],
    Event: [
      { code: "E-01", gx: 10.0, gy: 3.4 },
      { code: "E-02", gx: 12.8, gy: 3.4 },
      { code: "E-03", gx: 15.6, gy: 3.4 },
      { code: "E-04", gx: 10.0, gy: 6.9 },
      { code: "E-05", gx: 12.8, gy: 6.9 },
      { code: "E-06", gx: 15.6, gy: 6.9 },
    ],
    PR: [
      { code: "PR-01", gx: 10.3, gy: 11.2 },
      { code: "PR-02", gx: 12.8, gy: 11.2 },
    ],
  };

  // Wall & Corner Interactive Stations (Labels painted directly onto the walls — zero floating pills!)
  const WALL_STATIONS = [
    { id: "vault", title: "KÉT QUYỀN", gx: 1.5, gy: 1.3, standGx: 2.5, standGy: 2.1 },
    { id: "roadmap", title: "LỊCH SỰ KIỆN", gx: 0.4, gy: 4.3, standGx: 1.6, standGy: 4.5 },
    { id: "keeptrack", title: "TỦ KEEPTRACK", gx: 0.7, gy: 7.0, standGx: 1.8, standGy: 7.2 },
    { id: "kanban", title: "BẢNG VIỆC & THÔNG BÁO", gx: 12.8, gy: 0.4, standGx: 12.6, standGy: 1.7 },
    { id: "pr_hub", title: "GÓC HỌP & MÈO CLB", gx: 15.8, gy: 10.8, standGx: 14.8, standGy: 10.9 },
  ];

  const QUICK_CHAT_PRESETS = [
    "Chào cậu nhé! Hôm nay chạy việc mượt nha!",
    "Đang làm đầu việc gì thế cậu ơi?",
    "Rảnh ghé góc sofa họp nhanh 5 phút nhé!",
    "Cố lên nha, xong sớm đi trà chanh Bách Khoa!",
  ];

  const runtime = {
    activeCleanup: null,
    simulatedOnline: {},
    meAtOwnDesk: true,
    meGx: null,
    meGy: null,
    mePose: "stand", // 'stand' | 'walk1' | 'walk2' | 'hello' | 'hooray'
    colleagueWaveCode: null,
    inDeepWorkspace: false, // TRUE ONLY when at own desk & zoomed into personal workspace!
    arrivedTarget: null, // { type: 'desk', code } | { type: 'station', id } | null
    panelTab: "personal",
    speechBubbles: [], // [{ gx, gy, author, text, expiresAt }]
    clickRipple: null, // { gx, gy, expiresAt }
  };

  // ---------- Online Presence ----------
  function getOnlineSet(currentMeId) {
    const now = Date.now();
    let map = {};
    try {
      const raw = localStorage.getItem(PRESENCE_KEY);
      if (raw) map = JSON.parse(raw) || {};
    } catch (_e) {
      map = {};
    }
    const cleaned = {};
    Object.keys(map).forEach((k) => {
      if (map[k] && map[k].personId && now - (map[k].ts || 0) < PRESENCE_TTL) {
        cleaned[k] = map[k];
      }
    });
    if (currentMeId && runtime.simulatedOnline[currentMeId] !== false) {
      cleaned[TAB_ID] = { personId: currentMeId, ts: now };
    }
    try {
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(cleaned));
    } catch (_e) {}

    const set = new Set();
    Object.values(cleaned).forEach((v) => set.add(v.personId));
    if (currentMeId && runtime.simulatedOnline[currentMeId] !== false) {
      set.add(currentMeId);
    }
    Object.keys(runtime.simulatedOnline).forEach((pid) => {
      if (runtime.simulatedOnline[pid] === true) set.add(pid);
      else if (runtime.simulatedOnline[pid] === false) set.delete(pid);
    });
    return set;
  }

  function clearTabPresence() {
    try {
      const raw = localStorage.getItem(PRESENCE_KEY);
      if (!raw) return;
      const map = JSON.parse(raw) || {};
      delete map[TAB_ID];
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(map));
      if (presenceBus) presenceBus.postMessage({ type: "sync" });
    } catch (_e) {}
  }
  window.addEventListener("beforeunload", clearTabPresence);

  function shortNameOf(name) {
    const parts = String(name || "").trim().split(/\s+/);
    return parts.length <= 2 ? parts.join(" ") : parts.slice(-2).join(" ");
  }

  function getZoneKey(person) {
    if (!person || person.role === "admin") return "admin";
    if (person.team === "HR") return "HR";
    if (person.team === "PR") return "PR";
    return "Event";
  }

  function isTaskAssignedToPerson(task, person) {
    if (!task || !person) return false;
    if (Array.isArray(task.assignees) && task.assignees.includes(person.id)) return true;
    return task.owner === person.id || task.support === person.id;
  }

  function canAccessPropData(me, propId) {
    if (!me) return false;
    if (me.role === "admin") return true;
    if (propId === "vault") return false;
    if (propId === "keeptrack") return me.team === "HR";
    if (propId === "pr_hub") return me.team === "PR";
    return true;
  }

  function getOpenTasksForPerson(state, person) {
    return state.tasks.filter((t) => {
      if (t.status === "Hoàn thành" || t.status === "Hủy") return false;
      if (person.role === "admin") return isTaskAssignedToPerson(t, person);
      if (t.audience === "team" && t.team === person.team) {
        const st = t.progress && t.progress[person.id];
        return st !== "Hoàn thành";
      }
      if (Array.isArray(t.assignees) && t.assignees.length > 1 && t.assignees.includes(person.id)) {
        const st = t.progress && t.progress[person.id];
        return st ? st !== "Hoàn thành" : true;
      }
      return isTaskAssignedToPerson(t, person);
    });
  }

  // ---------- Exported SVG Avatar (`blackHat` Top Hat + Pixel Hands for ALL 12 Members!) ----------
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 48;
    const zk = getZoneKey(person);
    const pal = ZONE_PALETTES[zk];
    return `
      <svg viewBox="0 0 36 40" width="${sz}" height="${sz}" aria-hidden="true" style="display:block;shape-rendering:crispEdges;">
        <rect x="1" y="1" width="34" height="38" rx="5" fill="${pal.chipBg}" />
        <!-- Iconic Pixel Top Hat (All Members!) -->
        <rect x="12" y="3" width="12" height="8" fill="#18191C" />
        <rect x="19" y="4" width="3" height="1" fill="#FFFFFF" />
        <rect x="21" y="4" width="1" height="4" fill="#FFFFFF" />
        <rect x="13" y="9" width="6" height="1.2" fill="${pal.accentHex}" />
        <rect x="20" y="9" width="2" height="1.2" fill="#FFFFFF" />
        <rect x="8" y="11" width="20" height="2" fill="#18191C" />
        <!-- Pixel White Face + | | Eyes -->
        <rect x="11" y="13" width="14" height="8" fill="#18191C" />
        <rect x="12" y="14" width="12" height="6" fill="#FFFFFF" />
        <rect x="15" y="15.5" width="2" height="3" fill="#18191C" />
        <rect x="19" y="15.5" width="2" height="3" fill="#18191C" />
        <!-- Curved Pixel Arms + White Cuffed Hands -->
        <rect x="6" y="23" width="4" height="8" fill="#18191C" />
        <rect x="7" y="30" width="3" height="2" fill="#FFFFFF" />
        <rect x="26" y="23" width="4" height="8" fill="#18191C" />
        <rect x="26" y="30" width="3" height="2" fill="#FFFFFF" />
        <!-- GDG Pixel Hoodie -->
        <rect x="10" y="21" width="16" height="10" fill="#18191C" />
        <rect x="13" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="17" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="21" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="15" y="27" width="2" height="1.5" fill="#FF5145" />
        <rect x="14" y="28.5" width="2" height="1.5" fill="#428EFF" />
        <rect x="19" y="27" width="2" height="1.5" fill="#3EBC5C" />
        <rect x="20" y="28.5" width="2" height="1.5" fill="#FFBB00" />
        <!-- Department-Colored Shorts + Pixel Boots -->
        <rect x="12" y="31" width="12" height="4" fill="${pal.accentHex}" />
        <rect x="17" y="32.5" width="2" height="2.5" fill="#18191C" />
        <rect x="12" y="35.5" width="4.5" height="2.5" fill="#18191C" />
        <rect x="19.5" y="35.5" width="4.5" height="2.5" fill="#18191C" />
      </svg>
    `;
  }

  // ---------- Composite Official 600x600 Club Character + Arm Layers per Department ----------
  const tintedFrameCache = {};

  function buildDepartmentFrames(zk, imgBank) {
    const cacheKey = zk;
    if (tintedFrameCache[cacheKey]) return tintedFrameCache[cacheKey];

    const nohandImg = imgBank.nohand;
    const standImg = imgBank.stand;
    const downImg = imgBank.down;
    const helloImg = imgBank.hello;
    const hoorayImg = imgBank.hooray;

    if (!nohandImg || !nohandImg.complete || !nohandImg.naturalWidth) {
      return null;
    }

    const pal = ZONE_PALETTES[zk];
    const [tr, tg, tb] = pal.rgb;

    // Crop window on 600x600 artboard tightly framing hat + wide arms + boots: x=170..430 (260), y=118..498 (380)
    const CX = 170;
    const CY = 118;
    const CW = 260;
    const CH = 380;

    function makeComposite(baseImg, armOverlayImg, cropH, legShift) {
      const c = document.createElement("canvas");
      c.width = CW;
      c.height = cropH || CH;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;

      if (legShift) {
        // Upper body steady, shift left/right boots oppositely for crisp pixel walk animation!
        g.drawImage(baseImg, CX, CY, CW, 305, 0, 0, CW, 305);
        g.drawImage(baseImg, CX + CW / 2, CY + 305, CW / 2, 75, CW / 2 - legShift, 305, CW / 2, 75);
        g.drawImage(baseImg, CX, CY + 305, CW / 2, 75, legShift, 305, CW / 2, 75);
      } else {
        g.drawImage(baseImg, CX, CY, CW, cropH || CH, 0, 0, CW, cropH || CH);
      }

      if (armOverlayImg && armOverlayImg.complete && armOverlayImg.naturalWidth) {
        g.drawImage(armOverlayImg, CX, CY, CW, cropH || CH, 0, 0, CW, cropH || CH);
      }

      // Recolor red shorts (`R > 165, G < 105, B < 105`) + hatband (`y: 74..92` white pixels) to department color!
      const imgData = g.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let py = 0; py < c.height; py++) {
        for (let px = 0; px < c.width; px++) {
          const i = (py * c.width + px) * 4;
          if (d[i + 3] < 40) continue;
          const r = d[i];
          const gr = d[i + 1];
          const b = d[i + 2];
          // Shorts region
          if (r > 165 && gr < 105 && b < 105 && py > 210) {
            d[i] = tr;
            d[i + 1] = tg;
            d[i + 2] = tb;
          }
          // Hatband stripe on Top Hat (around py 74..88, px 95..148)
          if (py >= 72 && py <= 90 && px >= 95 && px <= 145 && r > 235 && gr > 235 && b > 235) {
            d[i] = tr;
            d[i + 1] = tg;
            d[i + 2] = tb;
          }
        }
      }
      g.putImageData(imgData, 0, 0);
      return c;
    }

    const frames = {
      stand: makeComposite(standImg && standImg.naturalWidth ? standImg : nohandImg, standImg ? null : downImg, CH, 0),
      walk1: makeComposite(standImg && standImg.naturalWidth ? standImg : nohandImg, null, CH, -5),
      walk2: makeComposite(standImg && standImg.naturalWidth ? standImg : nohandImg, null, CH, 5),
      typing: makeComposite(nohandImg, downImg, 292, 0), // Upper body + `hug_sth_below` typing hands on desk!
      hello: makeComposite(nohandImg, helloImg, CH, 0),
      hooray: makeComposite(nohandImg, hoorayImg, CH, 0),
      seatedHello: makeComposite(nohandImg, helloImg, 292, 0),
    };

    tintedFrameCache[cacheKey] = frames;
    return frames;
  }

  // ============================================================================
  // MAIN RENDER ENTRY: COZY ISOMETRIC PIXEL ROLEPLAY OFFICE (#home)
  // ============================================================================
  function renderVirtualOfficeSection(ctx, mountEl) {
    if (!mountEl) return;

    if (runtime.activeCleanup) {
      runtime.activeCleanup();
      runtime.activeCleanup = null;
    }

    const {
      state,
      me,
      esc,
      formatShortDateVN,
      badgeClass,
      saveState,
      pushUndo,
      showToast,
      openTaskEdit,
      nudgeTaskById,
    } = ctx;

    const gsap = window.gsap;

    function buildDeskRecords() {
      const onlineSet = getOnlineSet(me.id);
      const admins = state.people.filter((p) => p.role === "admin");
      const hr = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
      const ev = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
      const pr = state.people.filter((p) => p.role !== "admin" && p.team === "PR");

      const list = [];
      function pushGroup(arr, slots, zoneKey) {
        slots.forEach((slot, idx) => {
          const person = arr[idx];
          if (!person) return;
          const openTasks = getOpenTasksForPerson(state, person);
          const hasUrgent = openTasks.some(
            (t) => t.priority === "Cao" || t.status === "Bị chặn" || !t.due
          );
          list.push({
            code: slot.code,
            gx: slot.gx,
            gy: slot.gy,
            zoneKey,
            pal: ZONE_PALETTES[zoneKey],
            person,
            isOnline: onlineSet.has(person.id),
            openTasks,
            hasUrgent,
          });
        });
      }
      pushGroup(admins, DESK_SLOTS.admin, "admin");
      pushGroup(hr, DESK_SLOTS.HR, "HR");
      pushGroup(ev, DESK_SLOTS.Event, "Event");
      pushGroup(pr, DESK_SLOTS.PR, "PR");
      return list;
    }

    let deskRecords = buildDeskRecords();
    const myRecord = deskRecords.find((r) => r.person.id === me.id) || deskRecords[0];

    if (runtime.meGx == null || runtime.meGy == null) {
      runtime.meGx = myRecord.gx;
      runtime.meGy = myRecord.gy + 0.85;
      runtime.meAtOwnDesk = true;
    }

    const isMeOnlineInit = myRecord.isOnline;

    mountEl.innerHTML = `
      <section class="px-office-shell" aria-label="Văn phòng Pixel GDG-HUST Operation">
        <!-- Preloaded Official Club Sprites from @[Design] -->
        <div class="hidden" aria-hidden="true">
          <img id="sp-nohand" src="assets/club/char_nohand.png" alt="" />
          <img id="sp-stand" src="assets/club/char_stand.png" alt="" />
          <img id="sp-down" src="assets/club/arms_down.png" alt="" />
          <img id="sp-hello" src="assets/club/arms_hello.png" alt="" />
          <img id="sp-hooray" src="assets/club/arms_hooray.png" alt="" />
          <img id="sp-cat" src="assets/club/cat.png" alt="" />
          <img id="sp-pc" src="assets/club/computer.png" alt="" />
          <img id="sp-files" src="assets/club/files.png" alt="" />
          <img id="sp-doc" src="assets/club/doc.png" alt="" />
          <img id="sp-hand" src="assets/club/hand_cursor.png" alt="" />
          <img id="sp-brand" src="assets/brand.svg" alt="" />
          <img id="sp-hust" src="assets/club/hust_official.png" alt="" />
        </div>

        <!-- Soft Minimalist Pixel Header -->
        <div class="px-office-topbar">
          <div class="px-office-title-wrap">
            <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:36px;width:auto;" />
            <div>
              <h1 class="px-office-heading">Phòng Làm Việc GDG-HUST · Chào ${esc(shortNameOf(me.name))}</h1>
              <p id="px-office-sub" class="px-office-sub"></p>
            </div>
          </div>

          <div class="px-office-actions">
            <button type="button" id="px-btn-toggle-me" class="px-soft-btn ${isMeOnlineInit ? "is-online" : ""}">
              <i style="background:${isMeOnlineInit ? "#3EBC5C" : "#94A3B8"};"></i>
              <span id="px-toggle-me-txt">${isMeOnlineInit ? "Đang Online tại phòng" : "Đang Rời phòng (+Vào lại)"}</span>
            </button>
            <button type="button" id="px-btn-wave-room" class="px-soft-btn">
              <img src="assets/club/hooray.png" alt="" class="px-art" style="height:13px;width:auto;" />
              <span>Chào cả phòng</span>
            </button>
            <button type="button" id="px-btn-go-mine" class="px-soft-btn px-soft-accent">
              <span>Về bàn của tôi (${esc(myRecord.code)})</span>
            </button>
          </div>
        </div>

        <!-- Borderless Cozy Isometric Pixel Viewport -->
        <div id="px-stage-wrap" class="px-stage-wrap">
          <div id="px-zoom-layer" class="px-zoom-layer">
            <canvas id="px-office-canvas" width="1180" height="572" class="px-office-canvas"></canvas>
          </div>

          <!-- Subtle Hover Label (Only appears on hover, ZERO permanent floating pills!) -->
          <div id="px-hover-tag" class="px-hover-tag hidden" role="tooltip"></div>

          <!-- Arrival-Triggered Contextual Drawer / Card (Opens ONLY after walking to target!) -->
          <aside id="px-context-panel" class="px-context-panel hidden" aria-live="polite"></aside>

          <!-- Subtle Roleplay Guide Hint -->
          <div id="px-rpg-hint" class="px-rpg-hint">
            Bấm bất kỳ đâu để đi bộ tới đó · Bấm vào bàn của chính bạn (${esc(myRecord.code)}) để mở Không gian làm việc sâu
          </div>
        </div>

        <!-- Admin-Only Compact Presence Switcher (Hidden 100% for regular members!) -->
        ${
          me.role === "admin"
            ? `<div id="px-admin-dock" class="px-admin-dock" aria-label="Điều phối trạng thái bàn (Chỉ Admin thấy)"></div>`
            : ""
        }
      </section>
    `;

    const stageWrap = document.getElementById("px-stage-wrap");
    const zoomLayer = document.getElementById("px-zoom-layer");
    const canvas = document.getElementById("px-office-canvas");
    const g = canvas.getContext("2d");
    const hoverTag = document.getElementById("px-hover-tag");
    const contextPanel = document.getElementById("px-context-panel");
    const rpgHint = document.getElementById("px-rpg-hint");
    const subEl = document.getElementById("px-office-sub");
    const btnToggleMe = document.getElementById("px-btn-toggle-me");
    const txtToggleMe = document.getElementById("px-toggle-me-txt");
    const btnWaveRoom = document.getElementById("px-btn-wave-room");
    const btnGoMine = document.getElementById("px-btn-go-mine");
    const adminDockEl = document.getElementById("px-admin-dock");

    const imgBank = {
      nohand: document.getElementById("sp-nohand"),
      stand: document.getElementById("sp-stand"),
      down: document.getElementById("sp-down"),
      hello: document.getElementById("sp-hello"),
      hooray: document.getElementById("sp-hooray"),
      cat: document.getElementById("sp-cat"),
      pc: document.getElementById("sp-pc"),
      files: document.getElementById("sp-files"),
      doc: document.getElementById("sp-doc"),
      hand: document.getElementById("sp-hand"),
      brand: document.getElementById("sp-brand"),
      hust: document.getElementById("sp-hust"),
    };

    // ---------- Isometric Projection Math ----------
    // Origin (gx=0, gy=0, gz=0) is the back-top corner where Left Wall & Right Wall meet!
    const ORIGIN_X = 548;
    const ORIGIN_Y = 136;
    const TILE_W = 34; // half-tile X step
    const TILE_H = 16.4; // half-tile Y step

    function isoProject(gx, gy, gz) {
      return {
        x: Math.round(ORIGIN_X + (gx - gy) * TILE_W),
        y: Math.round(ORIGIN_Y + (gx + gy) * TILE_H - (gz || 0)),
      };
    }

    function screenToGrid(sx, sy) {
      const dx = (sx - ORIGIN_X) / TILE_W;
      const dy = (sy - ORIGIN_Y) / TILE_H;
      return {
        gx: (dy + dx) * 0.5,
        gy: (dy - dx) * 0.5,
      };
    }

    // ---------- Pixel Drawing Primitives (Soft Pastel Edges, Zero Harsh Black Outlines!) ----------
    function drawIsoTilePoly(gx, gy, gw, gh, fillStyle, strokeStyle) {
      const p0 = isoProject(gx, gy, 0);
      const p1 = isoProject(gx + gw, gy, 0);
      const p2 = isoProject(gx + gw, gy + gh, 0);
      const p3 = isoProject(gx, gy + gh, 0);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillStyle = fillStyle;
      g.fill();
      if (strokeStyle) {
        g.strokeStyle = strokeStyle;
        g.lineWidth = 1.5;
        g.stroke();
      }
    }

    function drawIsoBox(gx, gy, gw, gh, zBottom, heightPx, topCol, leftCol, rightCol) {
      const t0 = isoProject(gx, gy, zBottom + heightPx);
      const t1 = isoProject(gx + gw, gy, zBottom + heightPx);
      const t2 = isoProject(gx + gw, gy + gh, zBottom + heightPx);
      const t3 = isoProject(gx, gy + gh, zBottom + heightPx);

      const b1 = isoProject(gx + gw, gy, zBottom);
      const b2 = isoProject(gx + gw, gy + gh, zBottom);
      const b3 = isoProject(gx, gy + gh, zBottom);

      // Left-front face (t3 -> t2 -> b2 -> b3)
      g.beginPath();
      g.moveTo(t3.x, t3.y);
      g.lineTo(t2.x, t2.y);
      g.lineTo(b2.x, b2.y);
      g.lineTo(b3.x, b3.y);
      g.closePath();
      g.fillStyle = leftCol;
      g.fill();

      // Right-front face (t2 -> t1 -> b1 -> b2)
      g.beginPath();
      g.moveTo(t2.x, t2.y);
      g.lineTo(t1.x, t1.y);
      g.lineTo(b1.x, b1.y);
      g.lineTo(b2.x, b2.y);
      g.closePath();
      g.fillStyle = rightCol;
      g.fill();

      // Top face
      g.beginPath();
      g.moveTo(t0.x, t0.y);
      g.lineTo(t1.x, t1.y);
      g.lineTo(t2.x, t2.y);
      g.lineTo(t3.x, t3.y);
      g.closePath();
      g.fillStyle = topCol;
      g.fill();
    }

    // Draw skewed wall quad on Left Wall (gx = 0, spanning gy1..gy2, z1..z2)
    function drawLeftWallQuad(gy1, gy2, z1, z2, fillCol, borderCol) {
      const p0 = isoProject(0.18, gy1, z2);
      const p1 = isoProject(0.18, gy2, z2);
      const p2 = isoProject(0.18, gy2, z1);
      const p3 = isoProject(0.18, gy1, z1);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillStyle = fillCol;
      g.fill();
      if (borderCol) {
        g.strokeStyle = borderCol;
        g.lineWidth = 2;
        g.stroke();
      }
    }

    // Draw skewed wall quad on Right Wall (gy = 0, spanning gx1..gx2, z1..z2)
    function drawRightWallQuad(gx1, gx2, z1, z2, fillCol, borderCol) {
      const p0 = isoProject(gx1, 0.18, z2);
      const p1 = isoProject(gx2, 0.18, z2);
      const p2 = isoProject(gx2, 0.18, z1);
      const p3 = isoProject(gx1, 0.18, z1);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillStyle = fillCol;
      g.fill();
      if (borderCol) {
        g.strokeStyle = borderCol;
        g.lineWidth = 2;
        g.stroke();
      }
    }

    // Skewed Text / Image onto Isometric Left or Right Wall!
    function drawOnLeftWall(gyCenter, zCenter, drawFn) {
      const anchor = isoProject(0.22, gyCenter, zCenter);
      g.save();
      g.translate(anchor.x, anchor.y);
      // Along +gy, screen vector is (-TILE_W, +TILE_H); going left-to-right from gy2 to gy1 is (+TILE_W, -TILE_H)
      const slope = -TILE_H / TILE_W; // -0.5147
      g.transform(1, slope, 0, 1, 0, 0);
      drawFn();
      g.restore();
    }

    function drawOnRightWall(gxCenter, zCenter, drawFn) {
      const anchor = isoProject(gxCenter, 0.22, zCenter);
      g.save();
      g.translate(anchor.x, anchor.y);
      const slope = TILE_H / TILE_W; // +0.5147
      g.transform(1, slope, 0, 1, 0, 0);
      drawFn();
      g.restore();
    }

    // ---------- Speech Bubble Helper ----------
    function pushSpeechBubble(gx, gy, author, text, durationMs) {
      runtime.speechBubbles = runtime.speechBubbles.filter((b) => b.author !== author);
      runtime.speechBubbles.push({
        gx,
        gy,
        author,
        text,
        expiresAt: Date.now() + (durationMs || 4800),
      });
    }

    // ---------- Deep Personal Workspace Zoom (`không gian sâu` — ONLY for SELF!) ----------
    function enterDeepPersonalWorkspace() {
      runtime.inDeepWorkspace = true;
      runtime.meAtOwnDesk = true;
      runtime.meGx = myRecord.gx;
      runtime.meGy = myRecord.gy + 0.85;
      runtime.arrivedTarget = { type: "self", code: myRecord.code };

      const deskScreen = isoProject(myRecord.gx, myRecord.gy, 22);
      const pctX = ((deskScreen.x / canvas.width) * 100).toFixed(1);
      const pctY = ((deskScreen.y / canvas.height) * 100).toFixed(1);
      zoomLayer.style.transformOrigin = `${pctX}% ${pctY}%`;
      gsap.to(zoomLayer, {
        scale: 1.95,
        x: -110,
        duration: 0.65,
        ease: "power3.out",
      });
      rpgHint.textContent = "Đang ở Không gian làm việc riêng của bạn · Nhấn Esc hoặc '← Ra văn phòng chung' để đi dạo";
      renderContextPanel(true);
    }

    function exitDeepWorkspace() {
      if (runtime.inDeepWorkspace) {
        runtime.inDeepWorkspace = false;
        gsap.to(zoomLayer, {
          scale: 1,
          x: 0,
          y: 0,
          duration: 0.55,
          ease: "power3.out",
        });
      }
      runtime.arrivedTarget = null;
      contextPanel.classList.add("hidden");
      rpgHint.textContent = `Bấm bất kỳ đâu để đi bộ tới đó · Bấm vào bàn của chính bạn (${myRecord.code}) để mở Không gian làm việc sâu`;
    }

    // ---------- True Single-Body RPG Walk Engine ----------
    let walkTween = null;

    function walkCharacterTo(destGx, destGy, onArrive) {
      const meNow = deskRecords.find((d) => d.person.id === me.id);
      if (meNow && !meNow.isOnline) {
        // Auto-join room when clicking to walk!
        runtime.simulatedOnline[me.id] = true;
        syncHeaderAndDock();
      }

      // Close any previous arrival panel or deep workspace BEFORE walking!
      if (runtime.inDeepWorkspace) {
        runtime.inDeepWorkspace = false;
        gsap.to(zoomLayer, { scale: 1, x: 0, y: 0, duration: 0.45, ease: "power2.out" });
      }
      runtime.arrivedTarget = null;
      contextPanel.classList.add("hidden");

      // CRITICAL: Immediately vacate own desk when walking away -> ZERO duplicate character!
      if (runtime.meAtOwnDesk) {
        runtime.meGx = myRecord.gx;
        runtime.meGy = myRecord.gy + 0.72;
        runtime.meAtOwnDesk = false;
      }

      const clampedGx = Math.max(1.2, Math.min(16.8, destGx));
      const clampedGy = Math.max(1.2, Math.min(13.2, destGy));
      runtime.clickRipple = { gx: clampedGx, gy: clampedGy, expiresAt: Date.now() + 700 };

      const dist = Math.hypot(clampedGx - runtime.meGx, clampedGy - runtime.meGy);
      if (walkTween) walkTween.kill();

      if (dist < 0.22) {
        runtime.meGx = clampedGx;
        runtime.meGy = clampedGy;
        runtime.mePose = "stand";
        if (onArrive) onArrive();
        return;
      }

      const dur = Math.min(1.45, Math.max(0.28, dist * 0.12));
      let stepTick = 0;

      walkTween = gsap.to(runtime, {
        meGx: clampedGx,
        meGy: clampedGy,
        duration: dur,
        ease: "power1.inOut",
        onUpdate: () => {
          stepTick++;
          runtime.mePose = Math.floor(stepTick / 6) % 2 === 0 ? "walk1" : "walk2";
        },
        onComplete: () => {
          runtime.mePose = "stand";
          if (onArrive) onArrive();
        },
      });
    }

    // ---------- Handle Clicking Desks, Stations & Floor ----------
    function triggerGoToDesk(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      // CASE 1: Clicking YOUR OWN Desk -> Walk home, sit down, & enter Deep Personal Workspace!
      if (rec.person.id === me.id) {
        if (runtime.meAtOwnDesk && runtime.inDeepWorkspace) return;
        walkCharacterTo(rec.gx, rec.gy + 0.72, () => {
          enterDeepPersonalWorkspace();
        });
        return;
      }

      // CASE 2: Clicking ANOTHER Teammate's Desk -> Walk over to stand beside them; DO NOT enter Deep Workspace!
      const visitGx = rec.gx - 0.85;
      const visitGy = rec.gy + 0.65;

      walkCharacterTo(visitGx, visitGy, () => {
        const freshRec = deskRecords.find((r) => r.code === code);
        if (!freshRec) return;

        if (me.role === "admin") {
          // Admin arrives at member's desk -> Open Contextual Admin Action Card!
          runtime.mePose = "hello";
          setTimeout(() => {
            if (runtime.mePose === "hello") runtime.mePose = "stand";
          }, 1100);
          if (freshRec.isOnline) {
            runtime.colleagueWaveCode = code;
            setTimeout(() => {
              runtime.colleagueWaveCode = null;
            }, 1200);
          }
          runtime.arrivedTarget = { type: "admin_visit_desk", code };
          renderContextPanel(true);
        } else {
          // Regular Member arrives at colleague's desk!
          if (freshRec.isOnline) {
            // Both online -> Wave & open Live Quick Chat / Social Card!
            runtime.mePose = "hello";
            runtime.colleagueWaveCode = code;
            setTimeout(() => {
              if (runtime.mePose === "hello") runtime.mePose = "stand";
              runtime.colleagueWaveCode = null;
            }, 1300);
            pushSpeechBubble(
              runtime.meGx,
              runtime.meGy,
              shortNameOf(me.name),
              `Chào ${shortNameOf(freshRec.person.name)} nhé!`
            );
            runtime.arrivedTarget = { type: "member_chat_desk", code };
            renderContextPanel(true);
          } else {
            // Colleague is offline -> Just show natural RPG empty-desk speech bubble!
            pushSpeechBubble(
              runtime.meGx,
              runtime.meGy,
              shortNameOf(me.name),
              `Bàn ${freshRec.code} của ${shortNameOf(freshRec.person.name)} đang trống (chưa online)!`
            );
          }
        }
      });
    }

    function triggerGoToStation(stationId) {
      const st = WALL_STATIONS.find((s) => s.id === stationId);
      if (!st) return;

      walkCharacterTo(st.standGx, st.standGy, () => {
        if (stationId === "pr_hub") {
          pushSpeechBubble(15.9, 10.8, "Mèo CLB", "Meow! Chúc Ban Operation Gen 6 chạy sự kiện rực rỡ!");
        }
        if (!canAccessPropData(me, stationId)) {
          const msgMap = {
            vault: "Két Phân Quyền chỉ dành cho Trưởng ban (Admin)!",
            keeptrack: "Tủ KeepTrack 117 TV chỉ dành cho mảng HR và Admin!",
            pr_hub: "Hồ sơ BGK & Biên bản họp chỉ dành cho mảng PR và Admin!",
          };
          pushSpeechBubble(runtime.meGx, runtime.meGy, "Hệ thống", msgMap[stationId] || "Mục này đang khóa quyền xem");
          return;
        }
        runtime.arrivedTarget = { type: "station", id: stationId };
        renderContextPanel(true);
      });
    }

    function sendLiveChatToColleague(rec, textMsg, useHooray) {
      const clean = String(textMsg || "").trim();
      if (!clean || !rec) return;

      runtime.mePose = useHooray ? "hooray" : "hello";
      runtime.colleagueWaveCode = rec.code;
      setTimeout(() => {
        runtime.mePose = "stand";
        runtime.colleagueWaveCode = null;
      }, 1400);

      pushSpeechBubble(runtime.meGx, runtime.meGy, shortNameOf(me.name), clean, 5500);
      if (rec.isOnline) {
        setTimeout(() => {
          pushSpeechBubble(
            rec.gx,
            rec.gy,
            shortNameOf(rec.person.name),
            "Okela cậu ơi! Đã nhận tín hiệu nha!",
            4500
          );
        }, 650);
      }

      if (!Array.isArray(state.notifications)) state.notifications = [];
      state.notifications.unshift({
        id: "chat-" + Date.now(),
        recipientId: rec.person.id,
        recipientEmail: "",
        message: `[Chat tại bàn ${rec.code}] ${shortNameOf(me.name)}: "${clean}"`,
        emailSentVia: "Phòng làm việc Pixel",
        read: false,
        createdAt: new Date().toISOString(),
      });
      saveState(`Đã nhắn nhanh cho ${shortNameOf(rec.person.name)}`);
    }

    function statusToneCls(st) {
      if (st === "Hoàn thành" || st === "Đã xác nhận") return "tone-st-done";
      if (st === "Đang làm" || st === "Đang chuẩn bị") return "tone-st-doing";
      if (st === "Bị chặn" || st === "Hủy") return "tone-st-blocked";
      if (st === "Chờ chốt ngày" || st === "Dự kiến") return "tone-st-wait";
      return "tone-st-todo";
    }

    // ---------- Render Arrival-Triggered Contextual Panel ----------
    function renderContextPanel(animateIn) {
      const target = runtime.arrivedTarget;
      if (!target) {
        contextPanel.classList.add("hidden");
        return;
      }
      contextPanel.classList.remove("hidden");
      if (animateIn && gsap) {
        gsap.fromTo(
          contextPanel,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.26, ease: "power2.out" }
        );
      }

      // 1. SELF DEEP WORKSPACE (`không gian sâu` — ONLY when clicking yourself!)
      if (target.type === "self") {
        const rec = deskRecords.find((r) => r.code === target.code) || myRecord;
        const tab = runtime.panelTab || "personal";
        const personalTasks =
          me.role === "admin"
            ? state.tasks.filter((t) => isTaskAssignedToPerson(t, me) || (t.status !== "Hoàn thành" && t.status !== "Hủy"))
            : state.tasks.filter((t) => isTaskAssignedToPerson(t, me));
        const sharedTasks =
          me.role === "admin"
            ? state.tasks.filter((t) => t.audience === "team" && t.status !== "Hoàn thành")
            : state.tasks.filter((t) => t.team === me.team && t.audience === "team");
        const activeList = tab === "personal" ? personalTasks : sharedTasks;

        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <button type="button" class="px-back-btn" id="px-close-panel">← Ra văn phòng chung</button>
            <span class="badge ${rec.pal.badgeCls}">Không gian riêng · ${esc(rec.code)}</span>
          </div>

          <div class="px-profile-strip">
            ${renderPixelCharacterSvg(me, 46)}
            <div style="min-width:0;flex:1;">
              <strong style="font-size:15px;display:block;">${esc(me.name)}</strong>
              <span style="font-size:12px;color:var(--ink-secondary);">Bàn làm việc cá nhân · ${esc(rec.pal.title)}</span>
            </div>
          </div>

          <form id="px-self-add-form" class="px-inline-form">
            <input id="px-self-title" type="text" required placeholder="+ Ghi thêm đầu việc mới tại bàn của bạn..." />
            <div style="display:flex;gap:6px;">
              <input id="px-self-due" type="date" class="date-pick-inp" title="Chọn hạn hoàn thành" />
              <label class="fg-urgent-toggle"><input id="px-self-urg" type="checkbox" /><span>Gấp</span></label>
              <button type="submit" class="btn btn-yellow btn-sm">Thêm</button>
            </div>
          </form>

          <div class="fg-seg-bar" role="tablist">
            <button type="button" class="fg-seg-tab ${tab === "personal" ? "is-active" : ""}" data-tab="personal">Việc của tôi (${personalTasks.length})</button>
            <button type="button" class="fg-seg-tab ${tab === "shared" ? "is-active" : ""}" data-tab="shared">Việc chung (${sharedTasks.length})</button>
          </div>

          <div class="fg-task-scroll">
            ${
              activeList.length === 0
                ? `<div class="fg-empty-note">Bàn làm việc đang thông thoáng, chưa có việc tồn đọng!</div>`
                : activeList
                    .map((t) => {
                      const eff =
                        (t.audience === "team" || (Array.isArray(t.assignees) && t.assignees.length > 1)) &&
                        me.role === "member" &&
                        t.progress &&
                        t.progress[me.id]
                          ? t.progress[me.id]
                          : t.status;
                      const done = eff === "Hoàn thành";
                      return `
                        <div class="fg-task-item ${done ? "is-done" : ""}">
                          <div class="fg-task-row-top">
                            <div style="display:flex;align-items:center;gap:6px;">
                              <input type="checkbox" class="tick-box js-px-tick" data-tid="${esc(t.id)}" data-pid="${esc(me.id)}" ${done ? "checked" : ""} />
                              <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                            </div>
                            <span class="fg-due-txt">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa chốt hạn"}</span>
                          </div>
                          <div class="fg-task-title js-px-open" data-tid="${esc(t.id)}">${esc(t.title)}</div>
                          <div class="fg-task-row-foot">
                            <select class="fg-status-select ${statusToneCls(eff)} js-px-status" data-tid="${esc(t.id)}" data-pid="${esc(me.id)}">
                              ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                                .map((s) => `<option value="${s}" ${eff === s ? "selected" : ""}>${s}</option>`)
                                .join("")}
                            </select>
                          </div>
                        </div>`;
                    })
                    .join("")
            }
          </div>
        `;

        document.getElementById("px-close-panel").addEventListener("click", exitDeepWorkspace);
        bindPanelTaskControls(me.id);
        const selfForm = document.getElementById("px-self-add-form");
        const dueInp = document.getElementById("px-self-due");
        if (dueInp) dueInp.addEventListener("click", () => dueInp.showPicker && dueInp.showPicker());
        selfForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const titleVal = document.getElementById("px-self-title").value.trim();
          if (!titleVal) return;
          pushUndo(`Đã thêm "${titleVal}"`);
          state.tasks.unshift({
            id: `T-${Date.now().toString().slice(-5)}`,
            title: titleVal,
            team: me.role === "admin" ? "Event" : me.team || "Event",
            audience: "person",
            assignees: [me.id],
            owner: me.id,
            support: "",
            due: dueInp.value || "",
            priority: document.getElementById("px-self-urg").checked ? "Cao" : "Trung bình",
            eventId: "",
            status: "Chưa bắt đầu",
            detail: "Tạo trong Không gian làm việc riêng",
            progress: {},
          });
          saveState();
          syncHeaderAndDock();
          renderContextPanel(false);
        });
        return;
      }

      // 2. MEMBER ARRIVED AT ONLINE COLLEAGUE'S DESK -> WAVE & QUICK CHAT!
      if (target.type === "member_chat_desk") {
        const rec = deskRecords.find((r) => r.code === target.code);
        if (!rec) return;
        const person = rec.person;

        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <span class="badge ${rec.pal.badgeCls}">Đang đứng cạnh bàn ${esc(rec.code)}</span>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>

          <div class="px-profile-strip">
            ${renderPixelCharacterSvg(person, 44)}
            <div style="min-width:0;flex:1;">
              <strong style="font-size:14.5px;display:block;">${esc(person.name)}</strong>
              <span style="font-size:12px;color:#187935;font-weight:700;">● Đang cùng Online tại văn phòng</span>
            </div>
          </div>

          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-yellow btn-sm" style="flex:1;" id="px-act-wave">
              <img src="assets/club/hello.png" alt="" class="px-art" style="height:13px;width:auto;" />
              <span>Vẫy tay chào</span>
            </button>
            <button type="button" class="btn btn-green btn-sm" style="flex:1;" id="px-act-hooray">
              <img src="assets/club/hooray.png" alt="" class="px-art" style="height:13px;width:auto;" />
              <span>Tung Hooray!</span>
            </button>
          </div>

          <form id="px-live-chat-form" class="px-inline-form">
            <label style="font-size:11px;font-weight:800;color:var(--ink-secondary);">CHAT NHANH TẠI BÀN</label>
            <div style="display:flex;gap:6px;">
              <input id="px-chat-inp" type="text" required placeholder="Gõ lời nhắn cho ${esc(shortNameOf(person.name))}..." style="flex:1;" />
              <button type="submit" class="btn btn-blue btn-sm">Gửi</button>
            </div>
          </form>

          <div style="display:grid;gap:5px;">
            <span style="font-size:10.5px;font-weight:800;color:var(--ink-muted);">CÂU NHẮN NHANH:</span>
            ${QUICK_CHAT_PRESETS.map(
              (msg) => `<button type="button" class="px-preset-chat js-preset-chat" data-msg="${esc(msg)}">“${esc(msg)}”</button>`
            ).join("")}
          </div>
        `;

        document.getElementById("px-close-panel").addEventListener("click", exitDeepWorkspace);
        document.getElementById("px-act-wave").addEventListener("click", () => {
          sendLiveChatToColleague(rec, `Hello ${shortNameOf(person.name)} nha!`, false);
        });
        document.getElementById("px-act-hooray").addEventListener("click", () => {
          sendLiveChatToColleague(rec, `Hooray! Cùng chiến hết mình nhé ${shortNameOf(person.name)}!`, true);
        });
        document.getElementById("px-live-chat-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const inp = document.getElementById("px-chat-inp");
          sendLiveChatToColleague(rec, inp.value, false);
          inp.value = "";
        });
        contextPanel.querySelectorAll(".js-preset-chat").forEach((btn) => {
          btn.addEventListener("click", () => sendLiveChatToColleague(rec, btn.dataset.msg, false));
        });
        return;
      }

      // 3. ADMIN ARRIVED AT MEMBER'S DESK -> CONTEXTUAL DISPATCH, TASKS & CHAT (NO Deep Isolation!)
      if (target.type === "admin_visit_desk") {
        const rec = deskRecords.find((r) => r.code === target.code);
        if (!rec) return;
        const person = rec.person;
        const memberTasks = state.tasks.filter((t) => isTaskAssignedToPerson(t, person));
        const deptPeers = state.people.filter(
          (p) => p.role === "member" && p.id !== person.id && p.team === person.team
        );

        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <span class="badge ${rec.pal.badgeCls}">Đứng cạnh bàn ${esc(rec.code)}</span>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>

          <div class="px-profile-strip">
            ${renderPixelCharacterSvg(person, 44)}
            <div style="min-width:0;flex:1;">
              <strong style="font-size:14.5px;display:block;">${esc(person.name)}</strong>
              <span style="font-size:11.5px;color:var(--ink-secondary);">${esc(rec.pal.title)} · ${rec.isOnline ? "Đang ngồi bàn" : "Đang rời bàn"}</span>
            </div>
          </div>

          ${
            rec.isOnline
              ? `<form id="px-admin-chat-form" style="display:flex;gap:6px;">
                   <input id="px-admin-chat-inp" type="text" placeholder="Chat / vẫy chào ${esc(shortNameOf(person.name))}..." style="flex:1;height:31px;padding:0 9px;border:1.5px solid var(--border-strong);border-radius:6px;font-size:12px;" />
                   <button type="submit" class="btn btn-sm">Chào</button>
                 </form>`
              : ""
          }

          <form id="px-admin-assign-form" class="px-inline-form">
            <label style="font-size:10.5px;font-weight:900;color:var(--ink-secondary);">GIAO VIỆC TẠI CHỖ CHO ${esc(shortNameOf(person.name).toUpperCase())}</label>
            <input id="px-adm-title" type="text" required placeholder="+ Nhập tên công việc cần giao..." />
            ${
              deptPeers.length > 0
                ? `<div class="mp-inline-peers">
                     <span style="font-size:10.5px;font-weight:800;color:var(--ink-muted);">Chọn làm cùng (${esc(person.team)}):</span>
                     <div class="mp-chip-wrap">
                       ${deptPeers
                         .map(
                           (p) =>
                             `<label class="mp-mini-chip"><input type="checkbox" class="js-adm-co" value="${esc(p.id)}" /><span>${esc(shortNameOf(p.name))}</span></label>`
                         )
                         .join("")}
                     </div>
                   </div>`
                : ""
            }
            <div style="display:flex;gap:6px;">
              <input id="px-adm-due" type="date" class="date-pick-inp" style="flex:1;" title="Chọn hạn chót" />
              <label class="fg-urgent-toggle"><input id="px-adm-urg" type="checkbox" /><span>Gấp</span></label>
              <button type="submit" class="btn btn-blue btn-sm">Giao</button>
            </div>
          </form>

          <div style="font-size:11px;font-weight:900;color:var(--ink-secondary);">VIỆC ĐANG PHỤ TRÁCH (${memberTasks.length})</div>
          <div class="fg-task-scroll">
            ${
              memberTasks.length === 0
                ? `<div class="fg-empty-note">Chưa có đầu việc riêng tại bàn này.</div>`
                : memberTasks
                    .map((t) => {
                      const eff =
                        (t.audience === "team" || (Array.isArray(t.assignees) && t.assignees.length > 1)) &&
                        t.progress &&
                        t.progress[person.id]
                          ? t.progress[person.id]
                          : t.status;
                      const done = eff === "Hoàn thành";
                      return `
                        <div class="fg-task-item ${done ? "is-done" : ""}">
                          <div class="fg-task-row-top">
                            <span class="badge ${rec.pal.badgeCls}">${esc(t.team)}</span>
                            <span class="fg-due-txt">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa gán hạn"}</span>
                          </div>
                          <div class="fg-task-title js-px-open" data-tid="${esc(t.id)}">${esc(t.title)}</div>
                          <div class="fg-task-row-foot">
                            <select class="fg-status-select ${statusToneCls(eff)} js-px-status" data-tid="${esc(t.id)}" data-pid="${esc(person.id)}">
                              ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                                .map((s) => `<option value="${s}" ${eff === s ? "selected" : ""}>${s}</option>`)
                                .join("")}
                            </select>
                            ${
                              !done
                                ? `<button type="button" class="fg-mail-btn js-px-nudge" data-tid="${esc(t.id)}">${ICONS.mail}<span>Nhắc</span></button>`
                                : ""
                            }
                          </div>
                        </div>`;
                    })
                    .join("")
            }
          </div>
        `;

        document.getElementById("px-close-panel").addEventListener("click", exitDeepWorkspace);
        bindPanelTaskControls(person.id);

        const chatF = document.getElementById("px-admin-chat-form");
        if (chatF) {
          chatF.addEventListener("submit", (e) => {
            e.preventDefault();
            const inp = document.getElementById("px-admin-chat-inp");
            sendLiveChatToColleague(rec, inp.value || `Chào ${shortNameOf(person.name)} nhé!`, false);
            inp.value = "";
          });
        }

        const admForm = document.getElementById("px-admin-assign-form");
        const dueInp = document.getElementById("px-adm-due");
        if (dueInp) dueInp.addEventListener("click", () => dueInp.showPicker && dueInp.showPicker());
        admForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const titleVal = document.getElementById("px-adm-title").value.trim();
          if (!titleVal) return;
          const coIds = Array.from(admForm.querySelectorAll(".js-adm-co:checked")).map((c) => c.value);
          const assignees = [person.id, ...coIds];
          pushUndo(`Đã giao "${titleVal}" cho ${shortNameOf(person.name)}`);
          state.tasks.unshift({
            id: `T-${Date.now().toString().slice(-5)}`,
            title: titleVal,
            team: person.team || "Event",
            audience: "person",
            assignees,
            owner: assignees[0],
            support: assignees[1] || "",
            due: dueInp.value || "",
            priority: document.getElementById("px-adm-urg").checked ? "Cao" : "Trung bình",
            eventId: "",
            status: "Chưa bắt đầu",
            detail: `Trưởng ban đi tới bàn ${rec.code} giao trực tiếp`,
            progress: {},
          });
          saveState();
          pushSpeechBubble(runtime.meGx, runtime.meGy, shortNameOf(me.name), `Mình vừa giao việc "${titleVal}" nhé!`);
          syncHeaderAndDock();
          renderContextPanel(false);
        });
        return;
      }

      // 4. ARRIVED AT A WALL STATION (`roadmap`, `kanban`, `keeptrack`, `pr_hub`, `vault`)
      const sid = target.id;
      if (sid === "roadmap") {
        const evList = state.events.filter((e) => me.role === "admin" || (!e.lockedForMembers && me.canViewEvents !== false));
        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <a href="#events" class="fg-link-pill">Mở Hộp Hồ Sơ →</a>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>
          <strong style="font-size:15px;">Bảng Lịch Sự Kiện Trên Tường (${evList.length})</strong>
          <div class="fg-task-scroll">
            ${evList
              .map(
                (ev) => `
                <a href="#event/${esc(ev.id)}/overview" class="fg-task-item" style="text-decoration:none;color:inherit;">
                  <div class="fg-task-row-top">
                    <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                    <span class="fg-due-txt">${esc(ev.date ? formatShortDateVN(ev.date) : "Dự kiến")}</span>
                  </div>
                  <div class="fg-task-title">${esc(ev.name)}</div>
                </a>`
              )
              .join("")}
          </div>
        `;
      } else if (sid === "kanban") {
        const visibleTasks =
          me.role === "admin"
            ? state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy")
            : state.tasks.filter(
                (t) =>
                  t.status !== "Hoàn thành" &&
                  t.status !== "Hủy" &&
                  (isTaskAssignedToPerson(t, me) || (t.audience === "team" && t.team === me.team))
              );
        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <a href="${me.role === "admin" ? "#tasks" : "#mine"}" class="fg-link-pill">Mở Bảng Lớn →</a>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>
          <strong style="font-size:15px;">Bảng Việc & Thông Báo Tường (${visibleTasks.length})</strong>
          <div class="fg-task-scroll">
            ${visibleTasks
              .map(
                (t) => `
                <div class="fg-task-item js-px-open" data-tid="${esc(t.id)}">
                  <div class="fg-task-row-top">
                    <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                    <span class="fg-due-txt">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa gán hạn"}</span>
                  </div>
                  <div class="fg-task-title">${esc(t.title)}</div>
                </div>`
              )
              .join("")}
          </div>
        `;
      } else if (sid === "keeptrack") {
        const c1 = (state.hrTracker.columns || [])[0];
        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <a href="#HR/keeptrack" class="fg-link-pill">Mở Sheet 117 TV →</a>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>
          <strong style="font-size:15px;">Tủ KeepTrack Nhân Sự (${state.clubRoster.length} TV)</strong>
          <div class="fg-task-scroll">
            ${state.clubRoster
              .slice(0, 14)
              .map((m) => {
                const checked = c1 && state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][c1.id];
                return `
                  <label class="fg-task-item" style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                    <div>
                      <div class="fg-task-title">${esc(m.name)}</div>
                      <div class="fg-due-txt">${esc(m.ban)} · ${esc(m.mssv)}</div>
                    </div>
                    ${c1 ? `<input type="checkbox" class="tick-box js-px-kt" data-mid="${esc(m.id)}" data-cid="${esc(c1.id)}" ${checked ? "checked" : ""} />` : ""}
                  </label>`;
              })
              .join("")}
          </div>
        `;
        contextPanel.querySelectorAll(".js-px-kt").forEach((cb) => {
          cb.addEventListener("change", () => {
            if (!state.hrTracker.checks[cb.dataset.mid]) state.hrTracker.checks[cb.dataset.mid] = {};
            state.hrTracker.checks[cb.dataset.mid][cb.dataset.cid] = cb.checked;
            saveState("Đã lưu KeepTrack");
          });
        });
      } else if (sid === "pr_hub") {
        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <a href="#PR/partners" class="fg-link-pill">Mở Đối Tác & Họp →</a>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>
          <strong style="font-size:15px;">Góc Họp & BGK (${state.prPartners.length} đối tác)</strong>
          <div class="fg-task-scroll">
            ${state.prPartners
              .map(
                (p) => `
                <div class="fg-task-item">
                  <div class="fg-task-row-top">
                    <span class="badge badge-red">${esc(p.role)}</span>
                    <span class="badge ${badgeClass(p.status)}">${esc(p.status)}</span>
                  </div>
                  <div class="fg-task-title">${esc(p.name)}</div>
                  <div class="fg-due-txt">${esc(p.org)}</div>
                </div>`
              )
              .join("")}
          </div>
        `;
      } else {
        const lockedEvs = state.events.filter((e) => e.lockedForMembers).length;
        contextPanel.innerHTML = `
          <div class="px-panel-head">
            <a href="#people" class="fg-link-pill">Quản Lý Thẻ TV →</a>
            <button type="button" class="px-back-btn" id="px-close-panel">Đóng ✕</button>
          </div>
          <strong style="font-size:15px;">Két Phân Quyền Admin</strong>
          <div class="fg-task-scroll">
            <div class="fg-task-item"><div class="fg-task-title">Sự kiện đang khóa TV: ${lockedEvs}/${state.events.length}</div></div>
          </div>
        `;
      }

      const closeBtn = document.getElementById("px-close-panel");
      if (closeBtn) closeBtn.addEventListener("click", exitDeepWorkspace);
      bindPanelTaskControls(me.id);
    }

    function bindPanelTaskControls(defaultPid) {
      contextPanel.querySelectorAll(".fg-seg-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          runtime.panelTab = btn.dataset.tab;
          renderContextPanel(false);
        });
      });

      contextPanel.querySelectorAll(".js-px-tick").forEach((cb) => {
        cb.addEventListener("change", () => {
          const task = state.tasks.find((t) => t.id === cb.dataset.tid);
          if (!task) return;
          const nextSt = cb.checked ? "Hoàn thành" : "Đang làm";
          pushUndo(`${cb.checked ? "Hoàn thành" : "Mở lại"}: "${task.title}"`);
          const pid = cb.dataset.pid || defaultPid;
          const pObj = state.people.find((p) => p.id === pid);
          if ((task.audience === "team" || (Array.isArray(task.assignees) && task.assignees.length > 1)) && pObj && pObj.role === "member") {
            if (!task.progress) task.progress = {};
            task.progress[pid] = nextSt;
          } else {
            task.status = nextSt;
          }
          saveState();
          syncHeaderAndDock();
          renderContextPanel(false);
        });
      });

      contextPanel.querySelectorAll(".js-px-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const task = state.tasks.find((t) => t.id === sel.dataset.tid);
          if (!task) return;
          pushUndo(`Đổi "${task.title}" → ${sel.value}`);
          const pid = sel.dataset.pid || defaultPid;
          const pObj = state.people.find((p) => p.id === pid);
          if ((task.audience === "team" || (Array.isArray(task.assignees) && task.assignees.length > 1)) && pObj && pObj.role === "member") {
            if (!task.progress) task.progress = {};
            task.progress[pid] = sel.value;
          } else {
            task.status = sel.value;
          }
          saveState();
          syncHeaderAndDock();
          renderContextPanel(false);
        });
      });

      contextPanel.querySelectorAll(".js-px-open").forEach((el) => {
        el.addEventListener("click", () => openTaskEdit && openTaskEdit(el.dataset.tid));
      });

      contextPanel.querySelectorAll(".js-px-nudge").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (nudgeTaskById) nudgeTaskById(btn.dataset.tid);
        });
      });
    }

    function syncHeaderAndDock() {
      deskRecords = buildDeskRecords();
      const onlineCount = deskRecords.filter((d) => d.isOnline).length;
      const myNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;

      if (subEl) {
        subEl.innerHTML =
          me.role === "admin"
            ? `Đang có <strong>${onlineCount}</strong> thành viên trong phòng · Bấm đến bàn đồng đội để giao việc/chào hỏi, bấm bàn mình (${esc(myRecord.code)}) để mở góc làm việc sâu.`
            : `Đang có <strong>${onlineCount}</strong> bạn cùng online · Bấm đi bộ sang bàn bạn đang online để vẫy chào & chat nhanh, bấm bàn của bạn (${esc(myRecord.code)}) để làm việc riêng.`;
      }

      if (btnToggleMe && txtToggleMe) {
        btnToggleMe.classList.toggle("is-online", myNow.isOnline);
        btnToggleMe.querySelector("i").style.background = myNow.isOnline ? "#3EBC5C" : "#94A3B8";
        txtToggleMe.textContent = myNow.isOnline ? "Đang Online tại phòng" : "Đang Rời phòng (+Vào lại)";
      }

      if (adminDockEl && me.role === "admin") {
        adminDockEl.innerHTML =
          `<span class="px-dock-title">Trạng thái 12 bàn (Admin):</span>` +
          deskRecords
            .map(
              (rec) => `
              <div class="px-admin-pill ${rec.isOnline ? "is-on" : ""}">
                <button type="button" class="px-adm-walk js-adm-walk" data-code="${esc(rec.code)}" title="Đi bộ tới bàn ${esc(rec.code)}">
                  <i style="background:${rec.isOnline ? rec.pal.accentHex : "#CBD5E1"};"></i>
                  <span>${esc(shortNameOf(rec.person.name))} (${esc(rec.code)})</span>
                </button>
                <button type="button" class="px-adm-seat js-adm-seat" data-pid="${esc(rec.person.id)}">${rec.isOnline ? "Rời" : "+Vào"}</button>
              </div>`
            )
            .join("");

        adminDockEl.querySelectorAll(".js-adm-walk").forEach((b) => {
          b.addEventListener("click", () => triggerGoToDesk(b.dataset.code));
        });
        adminDockEl.querySelectorAll(".js-adm-seat").forEach((b) => {
          b.addEventListener("click", () => {
            const pid = b.dataset.pid;
            const cur = getOnlineSet(me.id).has(pid);
            runtime.simulatedOnline[pid] = !cur;
            if (pid === me.id && !runtime.simulatedOnline[pid]) exitDeepWorkspace();
            if (presenceBus) presenceBus.postMessage({ type: "sync" });
            syncHeaderAndDock();
          });
        });
      }
    }

    // ---------- Canvas Hit-Testing ----------
    function hitTestCanvas(sx, sy) {
      // 1. Check desks
      for (let i = deskRecords.length - 1; i >= 0; i--) {
        const rec = deskRecords[i];
        const center = isoProject(rec.gx, rec.gy, 22);
        if (Math.abs(sx - center.x) < 48 && Math.abs(sy - center.y) < 42) {
          return { type: "desk", code: rec.code, label: `${shortNameOf(rec.person.name)} (${rec.code})` };
        }
      }
      // 2. Check wall & corner stations
      const stationScreenBoxes = [
        { id: "roadmap", gx: 0.3, gy: 4.3, gz: 68, hw: 62, hh: 48, label: "Bảng Lịch Sự Kiện" },
        { id: "keeptrack", gx: 0.7, gy: 7.1, gz: 36, hw: 44, hh: 42, label: "Tủ Sách KeepTrack" },
        { id: "vault", gx: 1.5, gy: 1.3, gz: 38, hw: 42, hh: 40, label: "Két Phân Quyền Admin" },
        { id: "kanban", gx: 12.8, gy: 0.3, gz: 68, hw: 86, hh: 48, label: "Bảng Việc & Thông Báo" },
        { id: "pr_hub", gx: 15.8, gy: 10.8, gz: 26, hw: 56, hh: 42, label: "Góc Họp & Mèo CLB" },
      ];
      for (let i = 0; i < stationScreenBoxes.length; i++) {
        const sb = stationScreenBoxes[i];
        const pt = isoProject(sb.gx, sb.gy, sb.gz);
        if (Math.abs(sx - pt.x) < sb.hw && Math.abs(sy - pt.y) < sb.hh) {
          return { type: "station", id: sb.id, label: sb.label };
        }
      }
      // 3. Check walkable isometric floor
      const grid = screenToGrid(sx, sy);
      if (grid.gx >= 0.8 && grid.gx <= 17.4 && grid.gy >= 0.8 && grid.gy <= 13.5) {
        return { type: "floor", gx: grid.gx, gy: grid.gy };
      }
      return null;
    }

    function eventToCanvasCoords(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        sx: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        sy: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
        relX: ((e.clientX - stageWrap.getBoundingClientRect().left) / Math.max(1, stageWrap.clientWidth)) * 100,
        relY: ((e.clientY - stageWrap.getBoundingClientRect().top) / Math.max(1, stageWrap.clientHeight)) * 100,
      };
    }

    canvas.addEventListener("pointermove", (e) => {
      if (runtime.inDeepWorkspace) {
        hoverTag.classList.add("hidden");
        return;
      }
      const { sx, sy, relX, relY } = eventToCanvasCoords(e);
      const hit = hitTestCanvas(sx, sy);
      if (hit && (hit.type === "desk" || hit.type === "station")) {
        canvas.style.cursor = "pointer";
        hoverTag.textContent = hit.label;
        hoverTag.style.left = `${Math.min(90, Math.max(10, relX)).toFixed(1)}%`;
        hoverTag.style.top = `${Math.max(8, relY - 3).toFixed(1)}%`;
        hoverTag.classList.remove("hidden");
      } else if (hit && hit.type === "floor") {
        canvas.style.cursor = "pointer";
        hoverTag.classList.add("hidden");
      } else {
        canvas.style.cursor = "default";
        hoverTag.classList.add("hidden");
      }
    });

    canvas.addEventListener("pointerleave", () => hoverTag.classList.add("hidden"));

    canvas.addEventListener("click", (e) => {
      const { sx, sy } = eventToCanvasCoords(e);
      const hit = hitTestCanvas(sx, sy);
      if (!hit) return;
      if (hit.type === "desk") triggerGoToDesk(hit.code);
      else if (hit.type === "station") triggerGoToStation(hit.id);
      else if (hit.type === "floor") walkCharacterTo(hit.gx, hit.gy);
    });

    // Header Controls
    btnToggleMe.addEventListener("click", () => {
      const cur = getOnlineSet(me.id).has(me.id);
      runtime.simulatedOnline[me.id] = !cur;
      if (cur) exitDeepWorkspace();
      else {
        runtime.meAtOwnDesk = true;
        runtime.meGx = myRecord.gx;
        runtime.meGy = myRecord.gy + 0.85;
      }
      if (presenceBus) presenceBus.postMessage({ type: "sync" });
      syncHeaderAndDock();
    });

    btnGoMine.addEventListener("click", () => triggerGoToDesk(myRecord.code));

    btnWaveRoom.addEventListener("click", () => {
      walkCharacterTo(8.0, 6.8, () => {
        runtime.mePose = "hooray";
        setTimeout(() => {
          runtime.mePose = "stand";
        }, 1600);
        pushSpeechBubble(
          runtime.meGx,
          runtime.meGy,
          shortNameOf(me.name),
          "Hooray! Chào cả nhà GDG-HUST Operation nha!"
        );
      });
    });

    const onKeyDown = (e) => {
      if (e.key === "Escape" && (runtime.inDeepWorkspace || runtime.arrivedTarget)) {
        exitDeepWorkspace();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    if (presenceBus) {
      presenceBus.onmessage = () => {
        if (document.body.contains(canvas)) syncHeaderAndDock();
      };
      presenceBus.postMessage({ type: "hello" });
    }

    // ---------- Cozy Isometric Pixel-Art Render Loop ----------
    let rafId = null;

    function drawPixelBookshelfOnLeftWall(gyStart, zBase) {
      drawIsoBox(0.18, gyStart, 0.55, 2.0, zBase, 6, "#E3C391", "#CFA972", "#BD965E");
      const colors = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C", "#6366F1"];
      for (let i = 0; i < 5; i++) {
        drawIsoBox(0.22, gyStart + 0.2 + i * 0.32, 0.38, 0.24, zBase + 6, 15 + (i % 2) * 4, colors[i], colors[i], "#D9D9D9");
      }
    }

    function drawPixelBookshelfOnRightWall(gxStart, zBase) {
      drawIsoBox(gxStart, 0.18, 2.1, 0.55, zBase, 6, "#E3C391", "#BD965E", "#CFA972");
      const colors = ["#FF5145", "#428EFF", "#3EBC5C", "#FFBB00", "#EC4899"];
      for (let i = 0; i < 5; i++) {
        drawIsoBox(gxStart + 0.22 + i * 0.34, 0.22, 0.26, 0.38, zBase + 6, 15 + (i % 2) * 4, colors[i], "#D9D9D9", colors[i]);
      }
    }

    function renderPixelDesk(rec, tick) {
      const { gx, gy, pal, person } = rec;
      const isSelf = person.id === me.id;
      // CRITICAL: Your own desk is ONLY occupied when you are online AND actually sitting at your desk (`meAtOwnDesk`)!
      const isOccupiedNow = isSelf ? rec.isOnline && runtime.meAtOwnDesk : rec.isOnline;
      const showUrgent = rec.hasUrgent && (me.role === "admin" || isSelf);

      // 1. Soft Pixel Desk Pad Shadow
      drawIsoTilePoly(gx - 0.85, gy - 0.75, 1.75, 1.65, "rgba(120, 105, 85, 0.10)", null);

      // 2. Isometric Honey-Wood Desk Legs & Tabletop (Warm Pixel Wood, NO black borders!)
      const topCol = person.role === "admin" ? "#F7DFB2" : "#FFFDF8";
      const sideL = person.role === "admin" ? "#DFBE86" : "#EAE2D3";
      const sideR = person.role === "admin" ? "#CFA96E" : "#DCD1BE";
      drawIsoBox(gx - 0.68, gy - 0.52, 0.14, 0.14, 0, 20, sideL, sideL, sideR);
      drawIsoBox(gx + 0.52, gy - 0.52, 0.14, 0.14, 0, 20, sideL, sideL, sideR);
      drawIsoBox(gx - 0.68, gy + 0.18, 0.14, 0.14, 0, 20, sideL, sideL, sideR);
      drawIsoBox(gx + 0.32, gy - 0.45, 0.36, 0.72, 0, 20, "#FFFFFF", "#EDEFF2", "#DFE3E8"); // White drawer unit

      // Soft Pastel Privacy Partition behind desk
      drawIsoBox(gx - 0.72, gy - 0.58, 1.44, 0.10, 20, 18, pal.rugFill, pal.rugEdge, pal.rugDot);

      // Desk Tabletop
      drawIsoBox(gx - 0.72, gy - 0.54, 1.44, 0.84, 20, 5, topCol, sideL, sideR);

      // 3. Monitor (`computer.png` when occupied!) vs Folded Laptop (when empty!)
      const deskTopPt = isoProject(gx + 0.18, gy - 0.34, 26);
      if (isOccupiedNow) {
        if (imgBank.pc && imgBank.pc.complete && imgBank.pc.naturalWidth) {
          g.drawImage(imgBank.pc, deskTopPt.x - 16, deskTopPt.y - 26, 33, 29);
        } else {
          drawIsoBox(gx - 0.10, gy - 0.44, 0.56, 0.10, 25, 18, pal.accentHex, "#334155", "#475569");
        }
      } else {
        // Sleek Closed Silver Pixel Laptop
        drawIsoBox(gx - 0.24, gy - 0.28, 0.46, 0.34, 25, 3, "#E2E8F0", "#CBD5E1", "#94A3B8");
      }

      // Urgent Lamp / Red Sticky Note (RBAC protected!)
      if (showUrgent) {
        const pulse = 0.75 + Math.sin(tick * 0.09) * 0.25;
        g.save();
        g.globalAlpha = pulse;
        drawIsoBox(gx - 0.58, gy - 0.36, 0.18, 0.18, 25, 12, "#FF5145", "#E03126", "#C81E14");
        g.restore();
      }

      // 4. Pixel Swivel Chair + Seated Official `blackHat` Character (ONLY if `isOccupiedNow`!)
      const chairGx = gx - 0.06;
      const chairGy = gy + (isOccupiedNow ? 0.48 : 0.26);
      drawIsoBox(chairGx - 0.26, chairGy - 0.22, 0.52, 0.46, 6, 5, "#FFFFFF", "#E5E7EB", "#D1D5DB");

      if (isOccupiedNow) {
        const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
        const seatScreen = isoProject(chairGx, chairGy, 12);
        const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.2);
        if (frames) {
          const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
          g.drawImage(sprite, seatScreen.x - 30, seatScreen.y - 56 + bob, 60, 68);
        }
        // Chair backrest softly cradling behind seated character
        drawIsoBox(chairGx - 0.24, chairGy + 0.18, 0.48, 0.10, 11, 14, pal.rugEdge, pal.accentHex, pal.rugEdge);
      } else {
        // Empty chair backrest
        drawIsoBox(chairGx - 0.24, chairGy + 0.14, 0.48, 0.10, 11, 16, pal.rugEdge, pal.accentHex, pal.rugEdge);
      }
    }

    function renderRoamerCharacter(tick) {
      const meRecNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;
      if (!meRecNow.isOnline || runtime.meAtOwnDesk) return;

      const frames = buildDepartmentFrames(meRecNow.zoneKey, imgBank);
      const footPt = isoProject(runtime.meGx, runtime.meGy, 0);

      // Pixel ground shadow oval
      g.fillStyle = "rgba(60, 50, 40, 0.18)";
      g.beginPath();
      g.ellipse(footPt.x, footPt.y + 2, 16, 8, 0, 0, Math.PI * 2);
      g.fill();

      if (frames) {
        const sprite = frames[runtime.mePose] || frames.stand;
        const hop = runtime.mePose === "hooray" ? Math.abs(Math.sin(tick * 0.25)) * -8 : 0;
        g.drawImage(sprite, footPt.x - 33, footPt.y - 84 + hop, 66, 92);
      }

      // Small Golden Pixel Crown Indicator (`BẠN`) above your roaming character
      const bounce = Math.round(Math.sin(tick * 0.12) * 2);
      g.fillStyle = "#FFBB00";
      g.fillRect(footPt.x - 15, footPt.y - 102 + bounce, 30, 13);
      g.fillStyle = "#1E1F22";
      g.font = "900 9px 'Google Sans', sans-serif";
      g.textAlign = "center";
      g.fillText("BẠN", footPt.x, footPt.y - 92 + bounce);
    }

    function renderFrame(ts) {
      if (!document.body.contains(canvas)) return;
      rafId = requestAnimationFrame(renderFrame);
      const tick = Math.floor((ts || 0) / 16);

      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Warm Cream Pixel Studio Plinth & Subtle Pixel Tile Checkerboard (NO black outlines!)
      drawIsoBox(0, 0, 18, 14, -8, 8, "#F7F1E5", "#E5D8C3", "#D9C9B0");
      for (let ix = 0; ix < 18; ix++) {
        for (let iy = 0; iy < 14; iy++) {
          if ((ix + iy) % 2 === 0) {
            drawIsoTilePoly(ix, iy, 1, 1, "#F2E9D9", null);
          }
        }
      }

      // 2. 2 Cutaway Isometric Pixel Walls (Warm Ivory + Honey Wood Wainscoting, NO black beams!)
      drawIsoBox(0, 0, 0.22, 14, 0, 128, "#F2E7D5", "#EFE5D4", "#FFFDF9"); // Left Wall
      drawIsoBox(0, 0, 18, 0.22, 0, 128, "#F2E7D5", "#FFFDF9", "#F7F2E7"); // Right Wall
      // Warm Honey-Wood Baseboard Trim along both walls
      drawLeftWallQuad(0.2, 13.9, 0, 10, "#E3C391", null);
      drawRightWallQuad(0.2, 17.9, 0, 10, "#D8B57E", null);

      // 3A. LEFT WALL: Official HUST Bách Khoa Logo + Wall Event Calendar (`LỊCH SỰ KIỆN` on wall!) + Shelves
      drawPixelBookshelfOnLeftWall(1.0, 74);
      drawPixelBookshelfOnLeftWall(11.4, 66);

      // Wall Event Schedule Board (`LỊCH SỰ KIỆN` painted directly on top of the wall board!)
      drawLeftWallQuad(2.9, 5.9, 34, 108, "#FFFDF9", "#D4C5AE");
      drawLeftWallQuad(2.9, 5.9, 90, 108, "#FFE484", null);
      drawOnLeftWall(4.4, 98, () => {
        g.fillStyle = "#1E1F22";
        g.font = "900 11px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("LỊCH SỰ KIỆN", 0, 4);
      });
      drawLeftWallQuad(3.3, 5.4, 72, 81, "#428EFF", null);
      drawLeftWallQuad(3.1, 4.9, 57, 66, "#FF5145", null);
      drawLeftWallQuad(3.5, 5.6, 42, 51, "#3EBC5C", null);

      // OFFICIAL HUST BÁCH KHOA LOGO (`assets/club/hust_official.png`) ON LEFT WALL!
      drawLeftWallQuad(8.4, 10.7, 36, 114, "#FFFDF9", "#E3C391");
      drawOnLeftWall(9.55, 75, () => {
        if (imgBank.hust && imgBank.hust.complete && imgBank.hust.naturalWidth) {
          g.imageSmoothingEnabled = true;
          g.drawImage(imgBank.hust, -28, -36, 56, 74);
          g.imageSmoothingEnabled = false;
        }
      });

      // Mint KeepTrack Cabinet against Left Wall (`KEEPTRACK` painted on wall above it!)
      drawOnLeftWall(7.1, 74, () => {
        g.fillStyle = "#0D6625";
        g.font = "900 10px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("TỦ KEEPTRACK", 0, 0);
      });
      drawIsoBox(0.28, 6.3, 1.05, 1.65, 0, 48, "#BCEBD0", "#95DBAE", "#7ECFA0");
      // Potted Pixel Plant next to KeepTrack
      drawIsoBox(0.45, 8.1, 0.55, 0.55, 0, 16, "#FFFDF8", "#EAE2D3", "#DCD1BE");
      drawIsoBox(0.38, 8.03, 0.68, 0.68, 16, 18, "#52CC70", "#3EBC5C", "#2EA048");

      // 3B. RIGHT WALL: 1 Single `GDG on Campus · HUST` Logo + Tall Bookcase + Wall Kanban (`BẢNG VIỆC & THÔNG BÁO` on wall!)
      drawRightWallQuad(3.4, 8.2, 52, 108, "#FFFFFF", "#E2D6C3");
      drawOnRightWall(5.8, 80, () => {
        if (imgBank.brand && imgBank.brand.complete && imgBank.brand.naturalWidth) {
          g.imageSmoothingEnabled = true;
          g.drawImage(imgBank.brand, -74, -18, 148, 34);
          g.imageSmoothingEnabled = false;
        }
      });

      // Tall Honey-Oak Bookcase between GDG Logo & Kanban
      drawIsoBox(8.7, 0.24, 1.85, 0.65, 0, 78, "#E3C391", "#CFA972", "#BD965E");
      [18, 42, 62].forEach((bz, tierIdx) => {
        const bCols = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"];
        for (let b = 0; b < 4; b++) {
          const col = bCols[(b + tierIdx) % 4];
          drawIsoBox(8.92 + b * 0.36, 0.34, 0.26, 0.42, bz, 14, col, col, "#FFFFFF");
        }
      });

      // Wall Kanban & Notification Board (`BẢNG VIỆC & THÔNG BÁO` painted directly on top of board!)
      drawRightWallQuad(10.9, 15.1, 34, 110, "#FFFDF9", "#D4C5AE");
      drawRightWallQuad(10.9, 15.1, 92, 110, "#DCEBFF", null);
      drawOnRightWall(13.0, 100, () => {
        g.fillStyle = "#124AB0";
        g.font = "900 11px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("BẢNG VIỆC & THÔNG BÁO", 0, 4);
      });
      ["#FFBB00", "#428EFF", "#FF5145", "#3EBC5C"].forEach((col, cIdx) => {
        const gx0 = 11.2 + cIdx * 0.92;
        drawRightWallQuad(gx0, gx0 + 0.72, 68, 84, col, null);
        drawRightWallQuad(gx0, gx0 + 0.72, 46, 62, col, null);
      });

      drawPixelBookshelfOnRightWall(15.4, 70);

      // 3C. Back Corner Safe Vault (`KÉT ADMIN` painted above)
      drawOnRightWall(1.7, 74, () => {
        g.fillStyle = "#704B00";
        g.font = "900 10px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("KÉT ADMIN", 0, 0);
      });
      drawIsoBox(0.9, 0.6, 1.35, 1.25, 0, 50, "#D6E6DE", "#BBD2C7", "#A5C0B3");
      drawIsoBox(1.35, 1.82, 0.42, 0.10, 18, 18, "#FFBB00", "#E5A500", "#CC9200");

      // 4. 4 Soft Pastel Pixel Department Rugs
      ZONE_RUGS.forEach((zr) => {
        const pal = ZONE_PALETTES[zr.key];
        drawIsoTilePoly(zr.gx, zr.gy, zr.gw, zr.gh, pal.rugFill, pal.rugEdge);
      });

      // Click Walk Target Ripple (`hand_cursor.png` or pixel ring!)
      if (runtime.clickRipple && Date.now() < runtime.clickRipple.expiresAt) {
        const rp = isoProject(runtime.clickRipple.gx, runtime.clickRipple.gy, 0);
        g.strokeStyle = "#428EFF";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(rp.x, rp.y, 14, 7, 0, 0, Math.PI * 2);
        g.stroke();
      }

      // 5. Depth-Sorted Render of all 12 Desks, PR Lounge + Club Cat, and Single Roaming Character!
      const renderables = [];

      deskRecords.forEach((rec) => {
        renderables.push({
          depth: rec.gx + rec.gy,
          draw: () => renderPixelDesk(rec, tick),
        });
      });

      // PR Lounge Sofa + Round Table + Official `cat.png` Mascot
      renderables.push({
        depth: 15.8 + 10.8,
        draw: () => {
          drawIsoBox(15.1, 9.9, 1.8, 0.95, 0, 16, "#FFB4AC", "#FF988E", "#F28277");
          drawIsoBox(16.5, 9.9, 0.4, 0.95, 16, 16, "#FF988E", "#F28277", "#E06D62");
          drawIsoBox(14.9, 11.2, 0.85, 0.85, 0, 14, "#F5DFB8", "#DFC292", "#CDAE7A");
          const catPt = isoProject(15.7, 10.3, 20);
          if (imgBank.cat && imgBank.cat.complete && imgBank.cat.naturalWidth) {
            g.drawImage(imgBank.cat, catPt.x - 18, catPt.y - 30, 36, 33);
          }
        },
      });

      // Roaming `me` Character (ONLY drawn here when `me` is NOT sitting at `myDesk`!)
      if (!runtime.meAtOwnDesk) {
        renderables.push({
          depth: runtime.meGx + runtime.meGy + 0.15,
          draw: () => renderRoamerCharacter(tick),
        });
      }

      renderables.sort((a, b) => a.depth - b.depth);
      renderables.forEach((item) => item.draw());

      // 5B. Crisp Unobstructed Desk Name Tags (Drawn after desks so front-row desks never clip labels!)
      g.font = "800 10.5px 'Google Sans', sans-serif";
      g.textAlign = "center";
      g.lineJoin = "round";
      deskRecords.forEach((rec) => {
        const isSelf = rec.person.id === me.id;
        const tagPt = isoProject(rec.gx + 0.06, rec.gy + 0.82, 0);
        const labelTxt = `${rec.code} · ${shortNameOf(rec.person.name)}`;
        g.strokeStyle = "rgba(247, 241, 229, 0.94)";
        g.lineWidth = 3.2;
        g.strokeText(labelTxt, tagPt.x, tagPt.y + 7);
        g.fillStyle = isSelf ? "#18191C" : "#374151";
        g.fillText(labelTxt, tagPt.x, tagPt.y + 7);
      });

      // 6. Live Overhead Pixel Speech Bubbles
      const now = Date.now();
      runtime.speechBubbles = runtime.speechBubbles.filter((b) => now < b.expiresAt);
      runtime.speechBubbles.forEach((b) => {
        const pt = isoProject(b.gx, b.gy, 98);
        g.font = "700 12px 'Google Sans', sans-serif";
        const fullTxt = `${b.author}: ${b.text}`;
        const tw = Math.min(310, g.measureText(fullTxt).width + 22);
        const bx = Math.max(12, Math.min(canvas.width - tw - 12, pt.x - tw / 2));
        const by = Math.max(14, pt.y - 26);

        g.fillStyle = "#FFFDF9";
        g.strokeStyle = "#494E56";
        g.lineWidth = 1.5;
        g.beginPath();
        g.roundRect(bx, by, tw, 28, 7);
        g.fill();
        g.stroke();

        g.fillStyle = "#1E1F22";
        g.textAlign = "center";
        g.fillText(fullTxt.length > 44 ? fullTxt.slice(0, 43) + "…" : fullTxt, bx + tw / 2, by + 18);
      });
    }

    syncHeaderAndDock();
    if (runtime.inDeepWorkspace) {
      enterDeepPersonalWorkspace();
    } else if (runtime.arrivedTarget) {
      renderContextPanel(false);
    }
    rafId = requestAnimationFrame(renderFrame);

    runtime.activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (walkTween) walkTween.kill();
      window.removeEventListener("keydown", onKeyDown);
    };
  }

  function resetOfficeEntrance() {
    clearTabPresence();
    runtime.meAtOwnDesk = true;
    runtime.meGx = null;
    runtime.meGy = null;
    runtime.inDeepWorkspace = false;
    runtime.arrivedTarget = null;
    runtime.speechBubbles = [];
    runtime.panelTab = "personal";
  }

  function isPersonOnlineNow(personId, currentMeId) {
    return getOnlineSet(currentMeId).has(personId);
  }

  function getDeskCodeForPerson(state, personId) {
    const admins = state.people.filter((p) => p.role === "admin");
    const hr = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
    const ev = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
    const pr = state.people.filter((p) => p.role !== "admin" && p.team === "PR");
    let i = admins.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.admin[i]) return DESK_SLOTS.admin[i].code;
    i = hr.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.HR[i]) return DESK_SLOTS.HR[i].code;
    i = ev.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.Event[i]) return DESK_SLOTS.Event[i].code;
    i = pr.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.PR[i]) return DESK_SLOTS.PR[i].code;
    return "STUDIO";
  }

  window.GDG_OFFICE = {
    renderVirtualOfficeSection,
    renderPixelCharacterSvg,
    resetOfficeEntrance,
    isPersonOnlineNow,
    getDeskCodeForPerson,
  };
})();

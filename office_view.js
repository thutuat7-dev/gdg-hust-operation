// ============================================================================
// GDG-HUST · Operation (v18) — Cozy Pixel-Art Roleplay Office (`#home`)
// - Exact Official HUST Wordmark (`assets/club/hust_official.png`) + 1 GDG Logo
// - Crisp Subtle Dark Pixel Outlines (`#24272D`, 1.2–2px)
// - Raised Head Dais (`Thùy Dương` L-01 & `Tâm Thư` L-02) elevated & facing members
// - Dedicated Official Club Account Desk (`CLB-01` · `gdgoc.hust@gmail.com`)
// - Long 4-Seat Gen 6 Co-Working Table (`G6-01..G6-04+`) auto-seating newly added accounts!
// - Small Overhead Name Pills ONLY on Online Characters (Zero floor text clutter!)
// - Zero Camera Pan/Zoom + Lightweight Overhead Greeting Pill (`#px-overhead-pop`)
// - Collision-Free Vertically Stacked Speech Bubbles (Never overlap on replies!)
// - Spiral Wall Calendar Overlay (Image 2) & Torn-Notebook Pinned Note Overlay (Image 3)
// ============================================================================
(function () {
  "use strict";

  const PRESENCE_KEY = "gdg_hust_op_presence_v18";
  const PRESENCE_TTL = 1000 * 60 * 30;
  const TAB_ID = "tab_" + Math.random().toString(36).slice(2, 9);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_office_v18_bus");
    }
  } catch (_e) {
    presenceBus = null;
  }

  // ---------- Department Color Palettes ----------
  const ZONE_PALETTES = {
    admin: {
      title: "Trưởng ban",
      rugFill: "#FFF6D6",
      rugEdge: "#E5BE42",
      accentHex: "#FFBB00",
      rgb: [255, 187, 0],
      chipBg: "#FFF5CC",
      badgeCls: "badge-yellow",
    },
    club: {
      title: "Tài khoản CLB",
      rugFill: "#EEF4FF",
      rugEdge: "#428EFF",
      accentHex: "#428EFF",
      rgb: [66, 142, 255],
      chipBg: "#E8F1FF",
      badgeCls: "badge-blue",
    },
    HR: {
      title: "Mảng HR",
      rugFill: "#E6F8EC",
      rugEdge: "#56C271",
      accentHex: "#3EBC5C",
      rgb: [62, 188, 92],
      chipBg: "#E6F7EB",
      badgeCls: "badge-green",
    },
    Event: {
      title: "Mảng Event",
      rugFill: "#E8F2FF",
      rugEdge: "#6BA5FF",
      accentHex: "#428EFF",
      rgb: [66, 142, 255],
      chipBg: "#E8F2FF",
      badgeCls: "badge-blue",
    },
    PR: {
      title: "Mảng PR",
      rugFill: "#FFE9E6",
      rugEdge: "#FF8B80",
      accentHex: "#FF5145",
      rgb: [255, 81, 69],
      chipBg: "#FFECEA",
      badgeCls: "badge-red",
    },
    gen6: {
      title: "Bàn dài Gen 6",
      rugFill: "#F5EFE2",
      rugEdge: "#C9B38C",
      accentHex: "#3EBC5C",
      rgb: [62, 188, 92],
      chipBg: "#F3EFE6",
      badgeCls: "badge-green",
    },
  };

  // Fixed Core Seat Assignments (13 Core Desks + Dynamic 4+ Seat Gen 6 Long Table!)
  const FIXED_CORE_IDS = new Set([
    "NS-01",
    "NS-02",
    "CLB-01",
    "NS-19",
    "NS-20",
    "NS-10",
    "NS-11",
    "NS-12",
    "NS-13",
    "NS-14",
    "NS-15",
    "NS-23",
    "NS-24",
  ]);

  const HEAD_SLOTS = [
    { code: "L-01", personId: "NS-01", gx: 3.3, gy: 3.1, zBase: 16, isHeadFacingOut: true },
    { code: "L-02", personId: "NS-02", gx: 5.6, gy: 3.1, zBase: 16, isHeadFacingOut: true },
  ];

  const CLUB_SLOT = {
    code: "CLB-01",
    personId: "CLB-01",
    gx: 8.1,
    gy: 2.8,
    zBase: 6,
    isClubHub: true,
  };

  const DEPT_SLOTS = {
    HR: [
      { code: "HR-01", personId: "NS-19", gx: 3.3, gy: 7.4, zBase: 0 },
      { code: "HR-02", personId: "NS-20", gx: 5.6, gy: 7.4, zBase: 0 },
    ],
    Event: [
      { code: "E-01", personId: "NS-10", gx: 10.6, gy: 3.5, zBase: 0 },
      { code: "E-02", personId: "NS-11", gx: 13.3, gy: 3.5, zBase: 0 },
      { code: "E-03", personId: "NS-12", gx: 16.0, gy: 3.5, zBase: 0 },
      { code: "E-04", personId: "NS-13", gx: 10.6, gy: 6.8, zBase: 0 },
      { code: "E-05", personId: "NS-14", gx: 13.3, gy: 6.8, zBase: 0 },
      { code: "E-06", personId: "NS-15", gx: 16.0, gy: 6.8, zBase: 0 },
    ],
    PR: [
      { code: "PR-01", personId: "NS-23", gx: 10.8, gy: 11.2, zBase: 0 },
      { code: "PR-02", personId: "NS-24", gx: 13.4, gy: 11.2, zBase: 0 },
    ],
  };

  // Base 4 Seats on the Gen 6 Long Co-Working Table (`gx: 2.4..8.3, gy: 11.2..12.5`)
  const GEN6_BASE_SEATS = [
    { code: "G6-01", gx: 3.1, gy: 11.85, side: "front" },
    { code: "G6-02", gx: 4.5, gy: 11.85, side: "front" },
    { code: "G6-03", gx: 5.9, gy: 11.85, side: "front" },
    { code: "G6-04", gx: 7.3, gy: 11.85, side: "front" },
    // Extra overflow seats on the opposite side of the long table if >4 new members are added!
    { code: "G6-05", gx: 3.1, gy: 11.15, side: "back" },
    { code: "G6-06", gx: 4.5, gy: 11.15, side: "back" },
    { code: "G6-07", gx: 5.9, gy: 11.15, side: "back" },
    { code: "G6-08", gx: 7.3, gy: 11.15, side: "back" },
  ];

  const WALL_STATIONS = [
    { id: "vault", title: "KÉT ADMIN", gx: 1.5, gy: 1.2, standGx: 2.2, standGy: 1.8 },
    { id: "roadmap", title: "LỊCH SỰ KIỆN", gx: 0.4, gy: 4.2, standGx: 1.5, standGy: 4.4 },
    { id: "keeptrack", title: "TỦ KEEPTRACK", gx: 0.7, gy: 6.9, standGx: 1.7, standGy: 7.0 },
    { id: "kanban", title: "BẢNG VIỆC & THÔNG BÁO", gx: 13.3, gy: 0.4, standGx: 13.1, standGy: 1.6 },
    { id: "pr_hub", title: "GÓC MÈO CLB", gx: 16.2, gy: 11.2, standGx: 15.1, standGy: 11.3 },
  ];

  // ---------- Persistent Runtime State ----------
  const runtime = {
    activeCleanup: null,
    lastUserId: null,
    simulatedOnline: {}, // { personId: boolean }
    meAtOwnDesk: true,
    meGx: 3.3,
    meGy: 3.8,
    mePose: "stand", // 'stand' | 'walk1' | 'walk2' | 'hello' | 'hooray'
    colleagueWaveCode: null,
    overheadTarget: null, // { type: 'self' | 'colleague', code } | null
    boardModal: null, // { mode: 'calendar' | 'note', calYear: 2026, calMonth: 11 } | null
    inlineAssignForCode: null,
    speechBubbles: [], // [{ id, gx, gy, z, author, text, expiresAt, createdAt }]
    clickRipple: null,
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

  function shortNameOf(personOrName) {
    if (personOrName && typeof personOrName === "object") {
      if (personOrName.id === "CLB-01" || personOrName.isClubAccount) return "GDG-HUST";
      personOrName = personOrName.name;
    }
    const parts = String(personOrName || "").trim().split(/\s+/);
    return parts.length <= 2 ? parts.join(" ") : parts.slice(-2).join(" ");
  }

  function getZoneKey(person) {
    if (!person) return "Event";
    if (person.id === "CLB-01" || person.isClubAccount) return "club";
    if (person.role === "admin") return "admin";
    if (person.team === "HR") return "HR";
    if (person.team === "PR") return "PR";
    return "Event";
  }

  function isOpenTask(t) {
    return t && t.status !== "Hoàn thành" && t.status !== "Hủy";
  }

  function getAssignees(task) {
    if (!task || task.audience === "team") return [];
    if (Array.isArray(task.assignees) && task.assignees.length) return task.assignees;
    return [task.owner, task.support].filter(Boolean);
  }

  function getTasksForPerson(state, person) {
    if (!person) return [];
    return (state.tasks || []).filter((t) => {
      if (!isOpenTask(t)) return false;
      if (person.role === "admin") {
        return getAssignees(t).includes(person.id) || t.owner === person.id;
      }
      if (t.audience === "team") return t.team === person.team;
      return getAssignees(t).includes(person.id);
    });
  }

  // ---------- Exported SVG Avatar (Top Hat + Pixel Hands for ALL Members!) ----------
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 48;
    const zk = getZoneKey(person);
    const pal = ZONE_PALETTES[zk] || ZONE_PALETTES.Event;
    return `
      <svg viewBox="0 0 36 40" width="${sz}" height="${sz}" aria-hidden="true" style="display:block;shape-rendering:crispEdges;">
        <rect x="1" y="1" width="34" height="38" rx="5" fill="${pal.chipBg}" stroke="#23262B" stroke-width="1.2" />
        <rect x="12" y="3" width="12" height="8" fill="#18191C" />
        <rect x="19" y="4" width="3" height="1" fill="#FFFFFF" />
        <rect x="21" y="4" width="1" height="4" fill="#FFFFFF" />
        <rect x="13" y="9" width="6" height="1.2" fill="${pal.accentHex}" />
        <rect x="20" y="9" width="2" height="1.2" fill="#FFFFFF" />
        <rect x="8" y="11" width="20" height="2" fill="#18191C" />
        <rect x="11" y="13" width="14" height="8" fill="#18191C" />
        <rect x="12" y="14" width="12" height="6" fill="#FFFFFF" />
        <rect x="15" y="15.5" width="2" height="3" fill="#18191C" />
        <rect x="19" y="15.5" width="2" height="3" fill="#18191C" />
        <!-- Curved Pixel Arms + White Cuffed Hands -->
        <rect x="6" y="23" width="4" height="8" fill="#18191C" />
        <rect x="7" y="30" width="3" height="2" fill="#FFFFFF" />
        <rect x="26" y="23" width="4" height="8" fill="#18191C" />
        <rect x="26" y="30" width="3" height="2" fill="#FFFFFF" />
        <rect x="10" y="21" width="16" height="10" fill="#18191C" />
        <rect x="13" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="17" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="21" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="15" y="27" width="2" height="1.5" fill="#FF5145" />
        <rect x="14" y="28.5" width="2" height="1.5" fill="#428EFF" />
        <rect x="19" y="27" width="2" height="1.5" fill="#3EBC5C" />
        <rect x="20" y="28.5" width="2" height="1.5" fill="#FFBB00" />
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
    const pal = ZONE_PALETTES[zk] || ZONE_PALETTES.Event;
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

    const [tr, tg, tb] = pal.rgb;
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
        g.drawImage(baseImg, CX, CY, CW, 305, 0, 0, CW, 305);
        g.drawImage(baseImg, CX + CW / 2, CY + 305, CW / 2, 75, CW / 2 - legShift, 305, CW / 2, 75);
        g.drawImage(baseImg, CX, CY + 305, CW / 2, 75, legShift, 305, CW / 2, 75);
      } else {
        g.drawImage(baseImg, CX, CY, CW, cropH || CH, 0, 0, CW, cropH || CH);
      }

      if (armOverlayImg && armOverlayImg.complete && armOverlayImg.naturalWidth) {
        g.drawImage(armOverlayImg, CX, CY, CW, cropH || CH, 0, 0, CW, cropH || CH);
      }

      const imgData = g.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let py = 0; py < c.height; py++) {
        for (let px = 0; px < c.width; px++) {
          const i = (py * c.width + px) * 4;
          if (d[i + 3] < 40) continue;
          const r = d[i];
          const gr = d[i + 1];
          const b = d[i + 2];
          if (r > 165 && gr < 105 && b < 105 && py > 210) {
            d[i] = tr;
            d[i + 1] = tg;
            d[i + 2] = tb;
          } else if (py >= 72 && py <= 90 && px >= 88 && px <= 145 && r > 215 && gr > 215 && b > 215) {
            d[i] = tr;
            d[i + 1] = tg;
            d[i + 2] = tb;
          }
        }
      }
      g.putImageData(imgData, 0, 0);
      return c;
    }

    const standBase = standImg && standImg.complete && standImg.naturalWidth ? standImg : nohandImg;
    const frames = {
      stand: makeComposite(standBase, standBase === nohandImg ? downImg : null, CH, 0),
      walk1: makeComposite(standBase, standBase === nohandImg ? downImg : null, CH, 6),
      walk2: makeComposite(standBase, standBase === nohandImg ? downImg : null, CH, -6),
      hello: makeComposite(nohandImg, helloImg, CH, 0),
      hooray: makeComposite(nohandImg, hoorayImg, CH, 0),
      typing: makeComposite(nohandImg, downImg, 292, 0),
      seatedHello: makeComposite(nohandImg, helloImg, 292, 0),
    };

    tintedFrameCache[cacheKey] = frames;
    return frames;
  }

  // ---------- Build All Desk & Long-Table Records Dynamically ----------
  function buildDeskRecords(state, me) {
    const people = (state.people || []).filter((p) => p.active);
    const byId = {};
    people.forEach((p) => {
      byId[p.id] = p;
    });

    const onlineSet = getOnlineSet(me.id);
    const records = [];

    function pushSlot(slot, person, zoneKeyOverride) {
      if (!person) return;
      const openTasks = getTasksForPerson(state, person);
      const urgentTasks = openTasks.filter((t) => t.status === "Bị chặn" || t.priority === "Cao");
      const zk = zoneKeyOverride || getZoneKey(person);
      records.push({
        code: slot.code,
        gx: slot.gx,
        gy: slot.gy,
        zBase: slot.zBase || 0,
        isHeadFacingOut: Boolean(slot.isHeadFacingOut),
        isClubHub: Boolean(slot.isClubHub),
        isGen6Table: Boolean(slot.isGen6Table),
        gen6Side: slot.side || "front",
        zoneKey: zk,
        person,
        isOnline: onlineSet.has(person.id),
        openCount: openTasks.length,
        urgentCount: urgentTasks.length,
        openTasks,
      });
    }

    // 1. 2 Elevated Head Desks (Thùy Dương L-01 & Tâm Thư L-02)
    HEAD_SLOTS.forEach((s) => pushSlot(s, byId[s.personId], "admin"));

    // 2. Dedicated Official Club Desk (CLB-01 · gdgoc.hust@gmail.com)
    if (byId[CLUB_SLOT.personId]) {
      pushSlot(CLUB_SLOT, byId[CLUB_SLOT.personId], "club");
    }

    // 3. Department Desks (HR 2, Event 6, PR 2)
    ["HR", "Event", "PR"].forEach((tm) => {
      DEPT_SLOTS[tm].forEach((s) => pushSlot(s, byId[s.personId], tm));
    });

    // 4. Dynamic Gen 6 Long Co-Working Table!
    // ANY active person added beyond the 13 fixed core IDs automatically gets seated at the Gen 6 Long Table!
    const extraPeople = people.filter((p) => !FIXED_CORE_IDS.has(p.id));
    extraPeople.forEach((p, idx) => {
      const baseSeat = GEN6_BASE_SEATS[idx] || {
        code: `G6-0${idx + 1}`,
        gx: 3.1 + ((idx % 4) * 1.4),
        gy: idx % 2 === 0 ? 11.85 : 11.15,
        side: idx % 2 === 0 ? "front" : "back",
      };
      pushSlot(
        {
          code: baseSeat.code,
          gx: baseSeat.gx,
          gy: baseSeat.gy,
          zBase: 0,
          isGen6Table: true,
          side: baseSeat.side,
        },
        p,
        getZoneKey(p)
      );
    });

    return records;
  }

  // ==========================================================================
  // MAIN OFFICE RENDERER (`#home`)
  // ==========================================================================
  function renderVirtualOfficeSection(ctx, mountEl) {
    if (!mountEl) return;
    if (runtime.activeCleanup) {
      runtime.activeCleanup();
      runtime.activeCleanup = null;
    }

    const { state, me, esc } = ctx;
    let deskRecords = buildDeskRecords(state, me);
    const myRecord = deskRecords.find((r) => r.person.id === me.id) || deskRecords[0];

    if (runtime.lastUserId !== me.id) {
      runtime.lastUserId = me.id;
      runtime.meAtOwnDesk = true;
      runtime.meGx = myRecord.gx;
      runtime.meGy = myRecord.isHeadFacingOut ? myRecord.gy + 0.65 : myRecord.gy + 0.65;
      runtime.mePose = "stand";
      runtime.overheadTarget = null;
      runtime.inlineAssignForCode = null;
    }

    const onlineCount = deskRecords.filter((r) => r.isOnline).length;
    const unreadMailCount = (state.notifications || []).filter(
      (n) =>
        !n.read &&
        (me.role === "admin" ||
          n.recipientId === me.id ||
          (n.recipientEmail && me.email && n.recipientEmail.toLowerCase() === me.email.toLowerCase()) ||
          (n.recipientTeam && n.recipientTeam === me.team))
    ).length;

    mountEl.innerHTML = `
      <section class="px-office-shell" aria-label="Văn phòng GDG-HUST">
        <!-- Preloaded Club Pixel Sprites & Official HUST Wordmark (Auto-inlined by bundler!) -->
        <div class="hidden" aria-hidden="true">
          <img id="sp-nohand" src="assets/club/char_nohand.png" alt="" />
          <img id="sp-stand" src="assets/club/char_stand.png" alt="" />
          <img id="sp-down" src="assets/club/arms_down.png" alt="" />
          <img id="sp-hello" src="assets/club/arms_hello.png" alt="" />
          <img id="sp-hooray" src="assets/club/arms_hooray.png" alt="" />
          <img id="sp-cat" src="assets/club/cat.png" alt="" />
          <img id="sp-pc" src="assets/club/computer.png" alt="" />
          <img id="sp-mail" src="assets/club/mail.png" alt="" />
          <img id="sp-hand" src="assets/club/hand_cursor.png" alt="" />
          <img id="sp-brand" src="assets/brand.svg" alt="" />
          <img id="sp-hust" src="assets/club/hust_official.png" alt="" />
        </div>

        <!-- Compact Cozy Header Bar -->
        <div class="px-office-topbar">
          <div class="px-office-welcome">
            <div class="px-mini-avatar">${renderPixelCharacterSvg(me, 36)}</div>
            <div>
              <h1 class="px-office-h1">Phòng Làm Việc GDG-HUST · ${esc(shortNameOf(me))}</h1>
              <p id="px-office-sub" class="px-office-sub">
                Đang có <strong>${onlineCount}</strong> thành viên Online · Bấm đồng đội để chào nhanh trên đầu, bấm bảng tường để mở Lịch lò xo / Giấy Note.
              </p>
            </div>
          </div>

          <div class="px-office-actions">
            <button type="button" id="px-btn-open-mail" class="px-soft-btn px-mail-trigger">
              <img src="assets/club/mail.png" alt="" style="width:16px;height:14px;image-rendering:pixelated;" />
              <span>Hộp thư việc mới</span>
              ${unreadMailCount > 0 ? `<span class="px-mail-pill">${unreadMailCount}</span>` : ""}
            </button>
            <button type="button" id="px-btn-toggle-me" class="px-soft-btn">
              <span class="px-live-dot ${myRecord.isOnline ? "is-on" : ""}"></span>
              <span id="px-toggle-me-txt">${myRecord.isOnline ? "Đang Online" : "Vào ca"}</span>
            </button>
            <button type="button" id="px-btn-wave-room" class="px-soft-btn">
              <span>Chào cả phòng</span>
            </button>
            <button type="button" id="px-btn-go-mine" class="px-soft-btn px-soft-accent">
              <span>Về ghế (${esc(myRecord.code)})</span>
            </button>
          </div>
        </div>

        <!-- Isometric Pixel Viewport (Crisp subtle dark border, ZERO camera pan/zoom!) -->
        <div id="px-stage-wrap" class="px-stage-wrap">
          <canvas id="px-office-canvas" width="1180" height="580" class="px-office-canvas"></canvas>

          <!-- Subtle Hover Tooltip -->
          <div id="px-hover-tag" class="px-hover-tag hidden" role="tooltip"></div>

          <!-- Lightweight Overhead Micro-Bar right above a Character's Head (Non-intrusive!) -->
          <div id="px-overhead-pop" class="px-overhead-pop hidden" aria-live="polite"></div>

          <!-- Centered Board Overlay: Spiral Calendar (Image 2) & Torn-Notebook Pinned Note (Image 3) -->
          <div id="px-board-overlay" class="px-board-overlay hidden" role="dialog" aria-modal="true"></div>
        </div>

        <!-- Admin-Only Compact Presence Switcher (Completely hidden for regular members!) -->
        ${
          me.role === "admin"
            ? `<div id="px-admin-dock" class="px-admin-dock" aria-label="Điều phối trạng thái bàn (Chỉ Admin thấy)"></div>`
            : ""
        }
      </section>
    `;

    const stageWrap = document.getElementById("px-stage-wrap");
    const canvas = document.getElementById("px-office-canvas");
    const g = canvas.getContext("2d");
    const hoverTag = document.getElementById("px-hover-tag");
    const overheadPop = document.getElementById("px-overhead-pop");
    const boardOverlay = document.getElementById("px-board-overlay");
    const subEl = document.getElementById("px-office-sub");
    const btnOpenMail = document.getElementById("px-btn-open-mail");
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
      mail: document.getElementById("sp-mail"),
      hand: document.getElementById("sp-hand"),
      brand: document.getElementById("sp-brand"),
      hust: document.getElementById("sp-hust"),
    };

    // ---------- Isometric Projection Math ----------
    const ORIGIN_X = 540;
    const ORIGIN_Y = 136;
    const TILE_W = 33.5;
    const TILE_H = 16.2;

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
        gx: (dy + dx) / 2,
        gy: (dy - dx) / 2,
      };
    }

    function canvasPtToPercent(cx, cy) {
      return {
        leftPct: (cx / canvas.width) * 100,
        topPct: (cy / canvas.height) * 100,
      };
    }

    // ---------- Isometric Primitives with Subtle Dark Pixel Edges (`#252830`) ----------
    const DARK_EDGE = "#262930";

    function drawIsoTilePoly(gx, gy, gw, gh, fillStyle, strokeStyle, zOff, lineW) {
      const z = zOff || 0;
      const p0 = isoProject(gx, gy, z);
      const p1 = isoProject(gx + gw, gy, z);
      const p2 = isoProject(gx + gw, gy + gh, z);
      const p3 = isoProject(gx, gy + gh, z);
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
        g.lineWidth = lineW || 1.3;
        g.stroke();
      }
    }

    function drawIsoBox(gx, gy, gw, gh, zBottom, heightPx, topCol, leftCol, rightCol, outlineCol) {
      const t0 = isoProject(gx, gy, zBottom + heightPx);
      const t1 = isoProject(gx + gw, gy, zBottom + heightPx);
      const t2 = isoProject(gx + gw, gy + gh, zBottom + heightPx);
      const t3 = isoProject(gx, gy + gh, zBottom + heightPx);

      const b1 = isoProject(gx + gw, gy, zBottom);
      const b2 = isoProject(gx + gw, gy + gh, zBottom);
      const b3 = isoProject(gx, gy + gh, zBottom);

      // Left-front face
      g.beginPath();
      g.moveTo(t3.x, t3.y);
      g.lineTo(t2.x, t2.y);
      g.lineTo(b2.x, b2.y);
      g.lineTo(b3.x, b3.y);
      g.closePath();
      g.fillStyle = leftCol;
      g.fill();

      // Right-front face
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

      if (outlineCol) {
        g.strokeStyle = outlineCol;
        g.lineWidth = 1.15;
        g.lineJoin = "round";
        // Outer silhouette + crisp top rim
        g.beginPath();
        g.moveTo(t0.x, t0.y);
        g.lineTo(t1.x, t1.y);
        g.lineTo(b1.x, b1.y);
        g.lineTo(b2.x, b2.y);
        g.lineTo(b3.x, b3.y);
        g.lineTo(t3.x, t3.y);
        g.closePath();
        g.stroke();

        g.beginPath();
        g.moveTo(t3.x, t3.y);
        g.lineTo(t2.x, t2.y);
        g.lineTo(t1.x, t1.y);
        g.moveTo(t2.x, t2.y);
        g.lineTo(b2.x, b2.y);
        g.stroke();
      }
    }

    function drawLeftWallQuad(gy1, gy2, z1, z2, fillCol, borderCol, lineW) {
      const p0 = isoProject(0.22, gy1, z2);
      const p1 = isoProject(0.22, gy2, z2);
      const p2 = isoProject(0.22, gy2, z1);
      const p3 = isoProject(0.22, gy1, z1);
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
        g.lineWidth = lineW || 1.4;
        g.stroke();
      }
    }

    function drawRightWallQuad(gx1, gx2, z1, z2, fillCol, borderCol, lineW) {
      const p0 = isoProject(gx1, 0.22, z2);
      const p1 = isoProject(gx2, 0.22, z2);
      const p2 = isoProject(gx2, 0.22, z1);
      const p3 = isoProject(gx1, 0.22, z1);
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
        g.lineWidth = lineW || 1.4;
        g.stroke();
      }
    }

    function drawOnLeftWall(gyCenter, zCenter, drawFn) {
      const anchor = isoProject(0.24, gyCenter, zCenter);
      g.save();
      g.translate(anchor.x, anchor.y);
      const slope = -TILE_H / TILE_W;
      g.transform(1, slope, 0, 1, 0, 0);
      drawFn();
      g.restore();
    }

    function drawOnRightWall(gxCenter, zCenter, drawFn) {
      const anchor = isoProject(gxCenter, 0.24, zCenter);
      g.save();
      g.translate(anchor.x, anchor.y);
      const slope = TILE_H / TILE_W;
      g.transform(1, slope, 0, 1, 0, 0);
      drawFn();
      g.restore();
    }

    // ---------- Overhead Small Name Pill ONLY on Online Characters! ----------
    function drawOnlineHeadNameTag(cx, topHatY, labelText, accentHex, isMe) {
      g.save();
      g.font = "800 9.5px 'Google Sans', sans-serif";
      const textW = Math.ceil(g.measureText(labelText).width);
      const pw = textW + 18;
      const ph = 15;
      const px = Math.round(cx - pw / 2);
      const py = Math.round(topHatY - ph - 4);

      g.fillStyle = isMe ? "#FFF8DB" : "rgba(255, 253, 249, 0.94)";
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = 1.15;
      g.beginPath();
      g.roundRect(px, py, pw, ph, 5);
      g.fill();
      g.stroke();

      // Tiny colored online indicator dot
      g.fillStyle = accentHex || "#3EBC5C";
      g.beginPath();
      g.arc(px + 6.5, py + ph / 2, 2.6, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "#18191C";
      g.textAlign = "left";
      g.fillText(labelText, px + 12, py + 10.8);
      g.restore();
    }

    // ---------- Hit Testing ----------
    function getDeskScreenCenter(rec) {
      return isoProject(rec.gx, rec.gy, (rec.zBase || 0) + 22);
    }

    function hitTestCanvas(sx, sy) {
      // 1. Check all desks (including Head, Club, Dept & Gen 6 seats)
      let bestDesk = null;
      let bestDist = 42;
      deskRecords.forEach((rec) => {
        const pt = getDeskScreenCenter(rec);
        const d = Math.hypot(sx - pt.x, sy - pt.y);
        if (d < bestDist) {
          bestDist = d;
          bestDesk = rec;
        }
      });
      if (bestDesk) return { type: "desk", rec: bestDesk };

      // 2. Check empty Gen 6 Long Table area
      const gen6Center = isoProject(5.2, 11.7, 16);
      if (Math.abs(sx - gen6Center.x) < 110 && Math.abs(sy - gen6Center.y) < 34) {
        return { type: "gen6_table" };
      }

      // 3. Check Wall Interactive Boards & Cabinets
      for (const st of WALL_STATIONS) {
        let zCheck = 52;
        if (st.id === "roadmap" || st.id === "kanban") zCheck = 72;
        if (st.id === "pr_hub") zCheck = 18;
        const pt = isoProject(st.gx, st.gy, zCheck);
        if (Math.hypot(sx - pt.x, sy - pt.y) < 54) {
          return { type: "station", station: st };
        }
      }

      const gr = screenToGrid(sx, sy);
      if (gr.gx >= 0.9 && gr.gx <= 17.6 && gr.gy >= 0.9 && gr.gy <= 14.0) {
        return { type: "floor", gx: gr.gx, gy: gr.gy };
      }
      return null;
    }

    // ---------- Non-Overlapping Speech Bubbles ----------
    function pushSpeechBubble(gx, gy, z, author, text) {
      runtime.speechBubbles.push({
        id: "sb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        gx,
        gy,
        z: z || 96,
        author,
        text,
        createdAt: Date.now(),
        expiresAt: Date.now() + 5600,
      });
      if (runtime.speechBubbles.length > 8) {
        runtime.speechBubbles.shift();
      }
    }

    // ---------- Position & Render Overhead Micro-Bar (`#px-overhead-pop`) ----------
    function updateOverheadPopPosition() {
      if (!runtime.overheadTarget || overheadPop.classList.contains("hidden")) return;
      const rec = deskRecords.find((r) => r.code === runtime.overheadTarget.code);
      if (!rec) {
        overheadPop.classList.add("hidden");
        return;
      }
      const headPt = isoProject(rec.gx, rec.gy, (rec.zBase || 0) + 88);
      const pct = canvasPtToPercent(headPt.x, headPt.y);
      const clampedLeft = Math.max(16, Math.min(84, pct.leftPct));
      const clampedTop = Math.max(8, Math.min(78, pct.topPct));
      overheadPop.style.left = `${clampedLeft}%`;
      overheadPop.style.top = `${clampedTop}%`;
    }

    function closeOverheadPop() {
      runtime.overheadTarget = null;
      runtime.inlineAssignForCode = null;
      overheadPop.classList.add("hidden");
      overheadPop.innerHTML = "";
    }

    function openOverheadPop(type, code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;
      runtime.overheadTarget = { type, code };
      overheadPop.classList.remove("hidden");

      if (type === "self") {
        overheadPop.innerHTML = `
          <div class="px-oh-bar">
            <button type="button" class="px-oh-pill px-oh-primary" id="oh-self-notes">
              📌 Việc của tôi (${rec.openCount})
            </button>
            <button type="button" class="px-oh-pill" id="oh-self-mail">
              ✉️ Hộp thư
            </button>
            <button type="button" class="px-oh-pill" id="oh-self-hooray" title="Tung Hooray">
              🎉
            </button>
            <button type="button" class="px-oh-close" id="oh-btn-x" aria-label="Đóng">✕</button>
          </div>
        `;
        updateOverheadPopPosition();

        document.getElementById("oh-btn-x").onclick = (e) => {
          e.stopPropagation();
          closeOverheadPop();
        };
        document.getElementById("oh-self-notes").onclick = (e) => {
          e.stopPropagation();
          closeOverheadPop();
          openBoardModal("note");
        };
        document.getElementById("oh-self-mail").onclick = (e) => {
          e.stopPropagation();
          closeOverheadPop();
          if (ctx.openEnvelopeMail) ctx.openEnvelopeMail();
        };
        document.getElementById("oh-self-hooray").onclick = (e) => {
          e.stopPropagation();
          pushSpeechBubble(rec.gx, rec.gy, (rec.zBase || 0) + 92, shortNameOf(me), "Cố lên nào cả nhà GDG-HUST! 🎉");
        };
        return;
      }

      // Colleague Overhead Non-Intrusive Bar!
      const isOnline = rec.isOnline;
      const showAssignForm = me.role === "admin" && runtime.inlineAssignForCode === code;

      overheadPop.innerHTML = `
        <div class="px-oh-bar">
          <span class="px-oh-who">${esc(shortNameOf(rec.person))}</span>
          ${
            isOnline
              ? `
                <button type="button" class="px-oh-pill" id="oh-col-wave">👋 Chào</button>
                <button type="button" class="px-oh-pill" id="oh-col-yay">🎉</button>
              `
              : `<span class="px-oh-off">Vắng mặt</span>`
          }
          ${
            me.role === "admin"
              ? `<button type="button" class="px-oh-pill px-oh-primary" id="oh-adm-assign">+ Giao việc</button>`
              : ""
          }
          <button type="button" class="px-oh-close" id="oh-btn-x" aria-label="Đóng">✕</button>
        </div>
        ${
          isOnline
            ? `<form id="oh-quick-chat-form" class="px-oh-chat-row">
                 <input id="oh-chat-inp" type="text" placeholder="Nhắn nhanh ${esc(shortNameOf(rec.person))}..." autocomplete="off" />
                 <button type="submit" class="px-oh-send">Gửi</button>
               </form>`
            : ""
        }
        ${
          showAssignForm
            ? `<form id="oh-assign-form" class="px-oh-assign-card">
                 <input id="oh-task-title" type="text" required placeholder="Tên việc giao cho ${esc(shortNameOf(rec.person))}..." />
                 <div style="display:flex;gap:5px;align-items:center;">
                   <input id="oh-task-due" type="date" style="flex:1;height:26px;font-size:11px;border:1px solid #C8BFA8;border-radius:5px;padding:0 5px;" />
                   <button type="submit" class="px-oh-send" style="height:26px;padding:0 10px;">Giao ngay</button>
                 </div>
               </form>`
            : ""
        }
      `;
      updateOverheadPopPosition();

      document.getElementById("oh-btn-x").onclick = (e) => {
        e.stopPropagation();
        closeOverheadPop();
      };

      const btnWave = document.getElementById("oh-col-wave");
      if (btnWave) {
        btnWave.onclick = (e) => {
          e.stopPropagation();
          runtime.mePose = "hello";
          runtime.colleagueWaveCode = code;
          pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), `Chào ${shortNameOf(rec.person)} nhé! 👋`);
          setTimeout(() => {
            pushSpeechBubble(rec.gx, rec.gy, (rec.zBase || 0) + 92, shortNameOf(rec.person), `Chào ${shortNameOf(me)} nha! ✨`);
          }, 420);
          setTimeout(() => {
            runtime.mePose = "stand";
            runtime.colleagueWaveCode = null;
          }, 1300);
        };
      }

      const btnYay = document.getElementById("oh-col-yay");
      if (btnYay) {
        btnYay.onclick = (e) => {
          e.stopPropagation();
          runtime.mePose = "hooray";
          runtime.colleagueWaveCode = code;
          pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), `Tung hoa cho ${shortNameOf(rec.person)}! 🎉`);
          setTimeout(() => {
            runtime.mePose = "stand";
            runtime.colleagueWaveCode = null;
          }, 1200);
        };
      }

      const chatForm = document.getElementById("oh-quick-chat-form");
      if (chatForm) {
        chatForm.onsubmit = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const inp = document.getElementById("oh-chat-inp");
          const msg = inp.value.trim();
          if (!msg) return;
          inp.value = "";
          // My speech bubble + optional friendly reply bubble stacked cleanly without overlap!
          pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), msg);
          state.notifications.unshift({
            id: "nt-chat-" + Date.now(),
            recipientId: rec.person.id,
            recipientEmail: rec.person.email || "",
            senderName: me.name,
            senderTitle: me.title || "Thành viên Operation",
            taskId: "",
            taskTitle: "Lời nhắn tại phòng làm việc",
            message: `${shortNameOf(me)} nhắn tại bàn: "${msg}"`,
            createdAt: new Date().toISOString(),
            read: false,
            emailSentVia: "Chat trực tiếp tại Văn phòng GDG-HUST",
          });
          ctx.saveState();
          setTimeout(() => {
            pushSpeechBubble(
              rec.gx,
              rec.gy,
              (rec.zBase || 0) + 92,
              shortNameOf(rec.person),
              "Okela mình nhận được rồi nhé! 👍"
            );
          }, 650);
        };
      }

      const btnAssign = document.getElementById("oh-adm-assign");
      if (btnAssign) {
        btnAssign.onclick = (e) => {
          e.stopPropagation();
          runtime.inlineAssignForCode = runtime.inlineAssignForCode === code ? null : code;
          openOverheadPop("colleague", code);
        };
      }

      const assignForm = document.getElementById("oh-assign-form");
      if (assignForm) {
        assignForm.onsubmit = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const title = document.getElementById("oh-task-title").value.trim();
          const due = document.getElementById("oh-task-due").value;
          if (!title) return;
          const teamCode = ["HR", "PR", "Event"].includes(rec.person.team) ? rec.person.team : "Event";
          const nextNum =
            state.tasks.reduce((mx, item) => {
              const m = /^t(\d+)$/.exec(item.id);
              return m ? Math.max(mx, Number(m[1])) : mx;
            }, 0) + 1;
          const newTask = {
            id: `t${nextNum}`,
            title,
            team: teamCode,
            priority: "Cao",
            status: "Chưa bắt đầu",
            eventId: "",
            audience: "individual",
            due,
            assignees: [rec.person.id],
            owner: rec.person.id,
            support: "",
            detail: "",
            progress: {},
            lastNudgedAt: new Date().toISOString(),
          };
          ctx.pushUndo(`Đã giao việc "${title}" cho ${shortNameOf(rec.person)}`);
          state.tasks.unshift(newTask);
          state.notifications.unshift({
            id: "nt-assign-" + Date.now(),
            recipientId: rec.person.id,
            recipientEmail: rec.person.email || "",
            senderName: me.name,
            senderTitle: me.title || "Trưởng ban Operation",
            taskId: newTask.id,
            taskTitle: title,
            message: `${shortNameOf(me)} vừa giao bạn công việc mới: "${title}"${due ? ` (Hạn ${ctx.formatShortDateVN(due)})` : ""} — Mở Hộp thư kiểm tra nhé!`,
            createdAt: new Date().toISOString(),
            read: false,
            emailSentVia: "Giao trực tiếp tại bàn + Hộp thư CLB",
          });
          ctx.saveState();
          deskRecords = buildDeskRecords(state, me);
          runtime.inlineAssignForCode = null;
          pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), `Mình vừa gửi phiếu việc "${title}" nhé!`);
          openOverheadPop("colleague", code);
        };
      }
    }

    // ========================================================================
    // CENTERED OVERLAYS: SPIRAL WALL CALENDAR (Image 2) & TORN NOTE (Image 3)
    // ========================================================================
    function closeBoardModal() {
      runtime.boardModal = null;
      boardOverlay.classList.add("hidden");
      boardOverlay.innerHTML = "";
    }

    function openBoardModal(mode) {
      if (!runtime.boardModal) {
        runtime.boardModal = { mode: mode || "calendar", calYear: 2026, calMonth: 11 }; // Dec 2026 (0-indexed 11)
      } else {
        runtime.boardModal.mode = mode || runtime.boardModal.mode;
      }
      boardOverlay.classList.remove("hidden");
      renderBoardModal();
    }

    function renderBoardModal() {
      if (!runtime.boardModal) return;
      const { mode, calYear, calMonth } = runtime.boardModal;

      const switcherHtml = `
        <div class="px-board-tabs">
          <button type="button" class="px-btab ${mode === "calendar" ? "is-active" : ""}" data-bmode="calendar">
            📅 Lịch Lò Xo Sự Kiện
          </button>
          <button type="button" class="px-btab ${mode === "note" ? "is-active" : ""}" data-bmode="note">
            📌 Giấy Note Việc & Thông Báo
          </button>
          <button type="button" class="px-btab-close" id="px-board-close" aria-label="Đóng">✕</button>
        </div>
      `;

      if (mode === "calendar") {
        // Build Spiral-Bound Monthly Calendar (Matching Reference Image 2 `MAR workshop program`!)
        const monthShortNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
        const firstDay = new Date(calYear, calMonth, 1);
        const startDow = (firstDay.getDay() + 6) % 7; // Monday = 0 .. Sunday = 6
        const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

        const ymPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
        const eventsByDay = {};
        (state.events || []).forEach((ev) => {
          if (!ev.date || !ev.date.startsWith(ymPrefix)) return;
          const dNum = Number(ev.date.slice(8, 10));
          if (!eventsByDay[dNum]) eventsByDay[dNum] = [];
          eventsByDay[dNum].push(ev);
        });

        const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;
        let cellsHtml = "";
        for (let c = 0; c < totalCells; c++) {
          const dayNum = c - startDow + 1;
          if (dayNum < 1 || dayNum > daysInMonth) {
            cellsHtml += `<div class="sp-cal-cell is-empty"></div>`;
          } else {
            const dayEvs = eventsByDay[dayNum] || [];
            const hasEv = dayEvs.length > 0;
            const firstEv = dayEvs[0];
            const isDone = firstEv && firstEv.status === "Hoàn thành";
            cellsHtml += `
              <div class="sp-cal-cell ${hasEv ? "has-event" : ""}" ${hasEv ? `data-open-ev="${esc(firstEv.id)}"` : ""}>
                <span class="sp-day-num ${hasEv ? (isDone ? "hl-green" : "hl-red") : ""}">${dayNum}</span>
                ${dayEvs
                  .map(
                    (ev) => `
                    <div class="sp-ev-title">${esc(ev.name)}</div>
                    ${
                      ev.status === "Hoàn thành"
                        ? `<span class="sp-rubber-stamp">ĐÃ XONG</span>`
                        : `<span class="sp-rubber-stamp is-upcoming">SẮP TỚI</span>`
                    }
                  `
                  )
                  .join("")}
              </div>
            `;
          }
        }

        // 16 Twin Spiral Wire Rings along the top!
        const ringsHtml = Array.from({ length: 16 })
          .map(() => `<span class="sp-wire-ring"></span>`)
          .join("");

        boardOverlay.innerHTML = `
          <div class="px-board-backdrop" id="px-board-bg"></div>
          <div class="px-board-stage">
            ${switcherHtml}
            <div class="sp-calendar-sheet">
              <div class="sp-spiral-bar" aria-hidden="true">${ringsHtml}</div>

              <div class="sp-cal-header">
                <div class="sp-cal-title-group">
                  <span class="sp-cal-big-month">${monthShortNames[calMonth]}</span>
                  <div class="sp-cal-subtitle">
                    <strong>gdg-hust</strong>
                    <span>lịch sự kiện ${calYear}</span>
                  </div>
                </div>
                <div class="sp-cal-nav">
                  <button type="button" class="sp-month-btn" id="cal-prev-m">‹ Tháng trước</button>
                  <button type="button" class="sp-month-btn" id="cal-next-m">Tháng sau ›</button>
                </div>
              </div>

              <div class="sp-cal-weekdays">
                <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span>
              </div>
              <div class="sp-cal-grid">
                ${cellsHtml}
              </div>
              <div class="sp-cal-foot">
                <span>Bấm trực tiếp vào ô ngày có dấu đỏ để mở Hồ sơ Sự kiện chi tiết</span>
                <a href="#events" class="sp-foot-link">Mở toàn bộ Hộp Hồ Sơ ↗</a>
              </div>
            </div>
          </div>
        `;
      } else {
        // Torn-Notebook Pinned Paper Note Overlay (Matching Reference Image 3 `Things to Notice`!)
        const myTasks = getTasksForPerson(state, me);
        const visibleTasks =
          me.role === "admin"
            ? (state.tasks || []).filter(isOpenTask).slice(0, 8)
            : myTasks.slice(0, 8);
        const upcomingEvs = (state.events || [])
          .filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy")
          .slice(0, 3);

        const holesHtml = Array.from({ length: 11 })
          .map(() => `<span class="tn-tear-hole"></span>`)
          .join("");

        boardOverlay.innerHTML = `
          <div class="px-board-backdrop" id="px-board-bg"></div>
          <div class="px-board-stage">
            ${switcherHtml}
            <div class="tn-pinned-paper">
              <div class="tn-pushpin" aria-hidden="true"></div>
              <div class="tn-tear-strip" aria-hidden="true">${holesHtml}</div>

              <h2 class="tn-heading">Bảng Việc & Thông Báo CLB</h2>
              <p class="tn-sub">
                ${
                  me.role === "admin"
                    ? "Tổng hợp đầu việc đang chạy toàn Ban Operation — bấm vào trạng thái để đổi nhanh"
                    : `Đầu việc đang mở của ${esc(shortNameOf(me))} & Mảng ${esc(me.team)}`
                }
              </p>

              <!-- Quick Notice Strip -->
              <div class="tn-notice-banner">
                <span>📣</span>
                <div>
                  <strong>Nhắc lịch tháng 12:</strong>
                  ${
                    upcomingEvs.length
                      ? upcomingEvs.map((e) => `${esc(e.name)} (${e.date ? ctx.formatShortDateVN(e.date) : "Chờ chốt"})`).join(" · ")
                      : "Tất cả sự kiện đang đúng tiến độ!"
                  }
                </div>
              </div>

              <!-- Quick Add Task on Torn Paper -->
              <form id="tn-quick-add-form" class="tn-add-row">
                <input id="tn-new-title" type="text" required placeholder="${
                  me.role === "admin" ? "+ Ghim thêm đầu việc mới cho Ban..." : "+ Tự ghi thêm đầu việc cá nhân của bạn..."
                }" />
                <button type="submit" class="tn-pin-btn">Ghim việc</button>
              </form>

              <div class="tn-items-list">
                ${
                  visibleTasks.length === 0
                    ? `<div class="tn-empty">Hiện chưa có đầu việc nào đang mở — quá tuyệt vời! ✨</div>`
                    : visibleTasks
                        .map((t) => {
                          const st =
                            me.role === "member" && t.progress && t.progress[me.id]
                              ? t.progress[me.id]
                              : t.status;
                          const icon = st === "Đang làm" ? "⚡" : st === "Bị chặn" ? "🚨" : "📌";
                          return `
                            <div class="tn-item-row">
                              <span class="tn-item-ico">${icon}</span>
                              <div class="tn-item-main">
                                <div class="tn-item-title">${esc(t.title)}</div>
                                <div class="tn-item-meta">
                                  <span class="badge ${ZONE_PALETTES[t.team] ? ZONE_PALETTES[t.team].badgeCls : "badge-yellow"}">${esc(t.team)}</span>
                                  ${t.due ? `<span>Hạn: ${esc(ctx.formatShortDateVN(t.due))}</span>` : ""}
                                </div>
                              </div>
                              <button type="button" class="tn-status-chip ${st === "Đang làm" ? "is-doing" : ""}" data-cycle-task="${esc(t.id)}">
                                ${esc(st)} ↻
                              </button>
                            </div>
                          `;
                        })
                        .join("")
                }
              </div>
            </div>
          </div>
        `;
      }

      document.getElementById("px-board-bg").onclick = closeBoardModal;
      document.getElementById("px-board-close").onclick = closeBoardModal;

      boardOverlay.querySelectorAll("[data-bmode]").forEach((btn) => {
        btn.onclick = () => openBoardModal(btn.dataset.bmode);
      });

      const prevBtn = document.getElementById("cal-prev-m");
      if (prevBtn) {
        prevBtn.onclick = () => {
          runtime.boardModal.calMonth--;
          if (runtime.boardModal.calMonth < 0) {
            runtime.boardModal.calMonth = 11;
            runtime.boardModal.calYear--;
          }
          renderBoardModal();
        };
      }
      const nextBtn = document.getElementById("cal-next-m");
      if (nextBtn) {
        nextBtn.onclick = () => {
          runtime.boardModal.calMonth++;
          if (runtime.boardModal.calMonth > 11) {
            runtime.boardModal.calMonth = 0;
            runtime.boardModal.calYear++;
          }
          renderBoardModal();
        };
      }

      boardOverlay.querySelectorAll("[data-open-ev]").forEach((cell) => {
        cell.onclick = () => {
          const eid = cell.dataset.openEv;
          closeBoardModal();
          window.location.hash = `#event/${eid}/overview`;
        };
      });

      const addForm = document.getElementById("tn-quick-add-form");
      if (addForm) {
        addForm.onsubmit = (e) => {
          e.preventDefault();
          const title = document.getElementById("tn-new-title").value.trim();
          if (!title) return;
          const teamCode = ["HR", "PR", "Event"].includes(me.team) ? me.team : "Event";
          const nextNum =
            state.tasks.reduce((mx, item) => {
              const m = /^t(\d+)$/.exec(item.id);
              return m ? Math.max(mx, Number(m[1])) : mx;
            }, 0) + 1;
          ctx.pushUndo(`Đã ghim việc "${title}"`);
          state.tasks.unshift({
            id: `t${nextNum}`,
            title,
            team: teamCode,
            priority: "Trung bình",
            status: "Đang làm",
            eventId: "",
            audience: "individual",
            due: "",
            assignees: [me.id],
            owner: me.id,
            support: "",
            detail: "",
            progress: {},
            lastNudgedAt: "",
          });
          ctx.saveState();
          deskRecords = buildDeskRecords(state, me);
          renderBoardModal();
        };
      }

      boardOverlay.querySelectorAll("[data-cycle-task]").forEach((btn) => {
        btn.onclick = () => {
          const task = (state.tasks || []).find((t) => t.id === btn.dataset.cycleTask);
          if (!task) return;
          const cur =
            me.role === "member" && task.progress && task.progress[me.id]
              ? task.progress[me.id]
              : task.status;
          const next =
            cur === "Chưa bắt đầu" ? "Đang làm" : cur === "Đang làm" ? "Hoàn thành" : "Chưa bắt đầu";
          ctx.pushUndo(`Đã đổi "${task.title}" → ${next}`);
          if (me.role === "member" && (task.audience === "team" || getAssignees(task).length > 1)) {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = next;
          } else {
            task.status = next;
          }
          ctx.saveState();
          deskRecords = buildDeskRecords(state, me);
          renderBoardModal();
        };
      });
    }

    // ---------- Single-Body RPG Character Movement (ZERO Camera Zoom/Move!) ----------
    let walkTween = null;

    function walkCharacterTo(destGx, destGy, onArrive) {
      const gsap = window.gsap;
      closeOverheadPop();

      // Immediately vacate own desk when walking away -> ZERO duplicate character!
      if (runtime.meAtOwnDesk) {
        runtime.meGx = myRecord.gx;
        runtime.meGy = myRecord.gy + 0.65;
        runtime.meAtOwnDesk = false;
      }

      const clampedGx = Math.max(1.2, Math.min(17.2, destGx));
      const clampedGy = Math.max(1.2, Math.min(13.6, destGy));
      runtime.clickRipple = { gx: clampedGx, gy: clampedGy, expiresAt: Date.now() + 650 };

      const dist = Math.hypot(clampedGx - runtime.meGx, clampedGy - runtime.meGy);
      if (walkTween) walkTween.kill();

      if (!gsap || dist < 0.22) {
        runtime.meGx = clampedGx;
        runtime.meGy = clampedGy;
        runtime.mePose = "stand";
        if (onArrive) onArrive();
        return;
      }

      const dur = Math.min(1.25, Math.max(0.24, dist * 0.1));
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

    function triggerGoToDesk(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      // Clicking YOUR OWN Desk -> Walk back, sit down, & show lightweight overhead pill (NO camera zoom!)
      if (rec.person.id === me.id) {
        if (runtime.meAtOwnDesk) {
          openOverheadPop("self", rec.code);
          return;
        }
        walkCharacterTo(rec.gx, rec.gy + 0.62, () => {
          runtime.meAtOwnDesk = true;
          runtime.mePose = "stand";
          openOverheadPop("self", rec.code);
        });
        return;
      }

      // Clicking a Colleague's Desk -> Walk over beside them & show lightweight overhead greeting bar!
      const visitGx = Math.max(1.3, rec.gx - 0.82);
      const visitGy = Math.min(13.5, rec.gy + 0.58);

      walkCharacterTo(visitGx, visitGy, () => {
        const freshRec = deskRecords.find((r) => r.code === code);
        if (!freshRec) return;
        if (freshRec.isOnline) {
          runtime.mePose = "hello";
          runtime.colleagueWaveCode = code;
          setTimeout(() => {
            if (runtime.mePose === "hello") runtime.mePose = "stand";
            runtime.colleagueWaveCode = null;
          }, 1050);
        }
        openOverheadPop("colleague", code);
      });
    }

    function triggerGoToStation(st) {
      walkCharacterTo(st.standGx, st.standGy, () => {
        if (st.id === "roadmap") {
          openBoardModal("calendar");
        } else if (st.id === "kanban") {
          openBoardModal("note");
        } else if (st.id === "keeptrack") {
          if (me.role === "admin" || me.team === "HR") {
            window.location.hash = "#HR/keeptrack";
          } else {
            pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Tủ hồ sơ KeepTrack của mảng HR!");
          }
        } else if (st.id === "vault") {
          if (me.role === "admin") {
            window.location.hash = "#people";
          } else {
            pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Két phân quyền dành riêng cho Admin CLB!");
          }
        } else if (st.id === "pr_hub") {
          pushSpeechBubble(16.0, 11.1, 56, "Mèo GDG", "Meow~ Chúc bạn chạy deadline vui vẻ nha! 🐾");
        }
      });
    }

    // ---------- Canvas Pointer Listeners ----------
    canvas.addEventListener("pointermove", (ev) => {
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      const hit = hitTestCanvas(sx, sy);

      if (!hit || hit.type === "floor") {
        canvas.style.cursor = hit ? "pointer" : "default";
        hoverTag.classList.add("hidden");
        return;
      }

      canvas.style.cursor = "pointer";
      hoverTag.classList.remove("hidden");
      hoverTag.style.left = `${ev.clientX - rect.left}px`;
      hoverTag.style.top = `${ev.clientY - rect.top - 10}px`;

      if (hit.type === "desk") {
        const r = hit.rec;
        hoverTag.innerHTML = `<strong>${esc(shortNameOf(r.person))}</strong> (${esc(r.code)}) · ${
          r.isOnline ? "<span style='color:#168039'>Đang ngồi làm việc</span>" : "<span style='color:#6B7280'>Đang vắng mặt</span>"
        }`;
      } else if (hit.type === "gen6_table") {
        hoverTag.innerHTML = `<strong>Bàn dài Gen 6 (4+ ghế)</strong> · Thêm thành viên mới sẽ tự động xếp chỗ tại đây`;
      } else if (hit.type === "station") {
        hoverTag.innerHTML = `<strong>${esc(hit.station.title)}</strong> · Bấm để xem`;
      }
    });

    canvas.addEventListener("pointerleave", () => {
      hoverTag.classList.add("hidden");
    });

    canvas.addEventListener("click", (ev) => {
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      const hit = hitTestCanvas(sx, sy);
      if (!hit) {
        closeOverheadPop();
        return;
      }

      if (hit.type === "desk") {
        triggerGoToDesk(hit.rec.code);
      } else if (hit.type === "gen6_table") {
        walkCharacterTo(5.2, 12.6, () => {
          pushSpeechBubble(
            runtime.meGx,
            runtime.meGy,
            92,
            shortNameOf(me),
            "Bàn dài Gen 6 sẵn sàng đón các thành viên mới!"
          );
        });
      } else if (hit.type === "station") {
        triggerGoToStation(hit.station);
      } else if (hit.type === "floor") {
        walkCharacterTo(hit.gx, hit.gy, null);
      }
    });

    // ---------- Header & Admin Dock Controls ----------
    function syncHeaderAndDock() {
      deskRecords = buildDeskRecords(state, me);
      const onTotal = deskRecords.filter((d) => d.isOnline).length;
      const meRecNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;

      if (subEl) {
        subEl.innerHTML = `Đang có <strong>${onTotal}</strong> thành viên Online · Bấm đồng đội để chào nhanh trên đầu, bấm bảng tường để mở Lịch lò xo / Giấy Note.`;
      }
      if (btnToggleMe && txtToggleMe) {
        const dot = btnToggleMe.querySelector(".px-live-dot");
        if (dot) dot.classList.toggle("is-on", meRecNow.isOnline);
        txtToggleMe.textContent = meRecNow.isOnline ? "Đang Online" : "Vào ca";
      }

      if (me.role === "admin" && adminDockEl) {
        adminDockEl.innerHTML = `
          <span class="px-dock-title">Trạng thái bàn (Admin):</span>
          ${deskRecords
            .map((r) => {
              const pal = ZONE_PALETTES[r.zoneKey] || ZONE_PALETTES.Event;
              return `
                <div class="px-admin-pill ${r.isOnline ? "is-on" : ""}">
                  <button type="button" class="px-adm-walk" data-dock-visit="${esc(r.code)}">
                    <i style="background:${r.isOnline ? pal.accentHex : "#C5C9D0"};"></i>
                    <span>${esc(shortNameOf(r.person))} (${esc(r.code)})</span>
                  </button>
                  <button type="button" class="px-adm-seat" data-dock-toggle="${esc(r.code)}">
                    ${r.isOnline ? "Rời" : "+Vào"}
                  </button>
                </div>
              `;
            })
            .join("")}
        `;

        adminDockEl.querySelectorAll("[data-dock-visit]").forEach((btn) => {
          btn.onclick = () => triggerGoToDesk(btn.dataset.dockVisit);
        });
        adminDockEl.querySelectorAll("[data-dock-toggle]").forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const rec = deskRecords.find((d) => d.code === btn.dataset.dockToggle);
            if (!rec) return;
            const nextState = !rec.isOnline;
            runtime.simulatedOnline[rec.person.id] = nextState;
            if (rec.person.id === me.id && nextState) {
              runtime.meAtOwnDesk = true;
            }
            if (presenceBus) presenceBus.postMessage({ type: "sync" });
            syncHeaderAndDock();
          };
        });
      }
    }

    if (btnOpenMail) {
      btnOpenMail.onclick = () => {
        if (ctx.openEnvelopeMail) ctx.openEnvelopeMail();
      };
    }

    btnToggleMe.onclick = () => {
      const meRecNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;
      const next = !meRecNow.isOnline;
      runtime.simulatedOnline[me.id] = next;
      if (next) {
        runtime.meAtOwnDesk = true;
        pushSpeechBubble(myRecord.gx, myRecord.gy, (myRecord.zBase || 0) + 92, shortNameOf(me), "Mình vừa vào ca làm việc nhé! ✨");
      } else {
        closeOverheadPop();
      }
      if (presenceBus) presenceBus.postMessage({ type: "sync" });
      syncHeaderAndDock();
    };

    btnWaveRoom.onclick = () => {
      const meRecNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;
      if (!meRecNow.isOnline) {
        runtime.simulatedOnline[me.id] = true;
        syncHeaderAndDock();
      }
      runtime.mePose = "hooray";
      const gx = runtime.meAtOwnDesk ? myRecord.gx : runtime.meGx;
      const gy = runtime.meAtOwnDesk ? myRecord.gy : runtime.meGy;
      pushSpeechBubble(gx, gy, (myRecord.zBase || 0) + 92, shortNameOf(me), "Hooray! Chào cả nhà GDG-HUST nhé! 🎉");
      setTimeout(() => {
        runtime.mePose = "stand";
      }, 1300);
    };

    btnGoMine.onclick = () => {
      triggerGoToDesk(myRecord.code);
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        closeOverheadPop();
        closeBoardModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    if (presenceBus) {
      presenceBus.onmessage = () => syncHeaderAndDock();
    }

    // ========================================================================
    // ISOMETRIC PIXEL-ART SCENE RENDER LOOP
    // ========================================================================
    let rafId = null;

    function drawPixelBookshelfOnLeftWall(gyStart, zBottom) {
      drawIsoBox(0.24, gyStart, 0.45, 1.45, zBottom, 4, "#F3DFBA", "#E0C493", "#CFAF78", DARK_EDGE);
      const bookColors = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"];
      for (let i = 0; i < 4; i++) {
        const col = bookColors[i % 4];
        drawIsoBox(0.28, gyStart + 0.14 + i * 0.3, 0.34, 0.22, zBottom + 4, 12 + (i % 2) * 3, col, col, "#FFFDF7", DARK_EDGE);
      }
    }

    function drawPixelBookshelfOnRightWall(gxStart, zBottom) {
      drawIsoBox(gxStart, 0.24, 1.45, 0.45, zBottom, 4, "#F3DFBA", "#E0C493", "#CFAF78", DARK_EDGE);
      const bookColors = ["#3EBC5C", "#428EFF", "#FFBB00", "#FF5145"];
      for (let i = 0; i < 4; i++) {
        const col = bookColors[i % 4];
        drawIsoBox(gxStart + 0.14 + i * 0.3, 0.28, 0.22, 0.34, zBottom + 4, 12 + (i % 2) * 3, col, "#FFFDF7", col, DARK_EDGE);
      }
    }

    // Render Individual Desk Pod (Supports Elevated Head Desks Facing Outward + Club Desk + Dept Desks!)
    function renderPixelDesk(rec, tick) {
      const { gx, gy, zBase, person, zoneKey, isOnline, isHeadFacingOut, isClubHub } = rec;
      const pal = ZONE_PALETTES[zoneKey] || ZONE_PALETTES.Event;
      const isSelf = person.id === me.id;
      const isOccupiedNow = isOnline && (!isSelf || runtime.meAtOwnDesk);

      // HEAD DESKS (`L-01` Thùy Dương & `L-02` Tâm Thư):
      // Elevated at `zBase = 16` AND chair is BEHIND the desk (`gy - 0.38`) so character faces OUTWARD toward members!
      if (isHeadFacingOut) {
        const chairGx = gx;
        const chairGy = gy - 0.36;
        // Executive Chair Backrest + Seat behind desk
        drawIsoBox(chairGx - 0.26, chairGy - 0.18, 0.52, 0.12, zBase + 10, 18, pal.accentHex, "#D99B00", "#B88200", DARK_EDGE);
        drawIsoBox(chairGx - 0.26, chairGy - 0.10, 0.52, 0.44, zBase + 5, 5, "#FFFDF7", "#EAE2D0", "#D5C9B4", DARK_EDGE);

        if (isOccupiedNow) {
          const frames = buildDepartmentFrames(zoneKey, imgBank);
          const seatScreen = isoProject(chairGx, chairGy + 0.08, zBase + 14);
          const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.1);
          if (frames) {
            const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
            g.drawImage(sprite, seatScreen.x - 30, seatScreen.y - 56 + bob, 60, 68);
          }
          // Overhead Small Name Pill ONLY because Online!
          drawOnlineHeadNameTag(seatScreen.x, seatScreen.y - 56 + bob, shortNameOf(person), pal.accentHex, isSelf);
        }

        // Executive Honey-Gold Desk IN FRONT of Head character (so Head looks over desk toward the club!)
        drawIsoBox(gx - 0.68, gy + 0.08, 0.14, 0.64, zBase, 18, "#E8C68E", "#D4AE72", "#C0995C", DARK_EDGE);
        drawIsoBox(gx + 0.54, gy + 0.08, 0.14, 0.64, zBase, 18, "#E8C68E", "#D4AE72", "#C0995C", DARK_EDGE);
        drawIsoBox(gx - 0.74, gy + 0.04, 1.48, 0.76, zBase + 18, 5, "#FFF3D1", "#F2DC9C", "#E2C67B", DARK_EDGE);

        // Laptop / PC on front-right of Head Desk so Head's face is 100% clear!
        if (isOccupiedNow) {
          drawIsoBox(gx + 0.20, gy + 0.22, 0.42, 0.30, zBase + 23, 3, "#FFFFFF", "#CBD5E1", "#94A3B8", DARK_EDGE);
          drawIsoBox(gx + 0.20, gy + 0.48, 0.42, 0.06, zBase + 26, 12, "#428EFF", "#1E293B", "#334155", DARK_EDGE);
        } else {
          drawIsoBox(gx - 0.22, gy + 0.24, 0.44, 0.32, zBase + 23, 3, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
        }
        return;
      }

      // DEDICATED CLUB ACCOUNT DESK (`CLB-01` · `gdgoc.hust@gmail.com`) OR REGULAR MEMBER DESKS:
      drawIsoBox(gx - 0.64, gy - 0.48, 0.12, 0.74, zBase, 18, "#E8DFD1", "#D8CEBE", "#C7BCAE", DARK_EDGE);
      drawIsoBox(gx + 0.52, gy - 0.48, 0.12, 0.74, zBase, 18, "#E8DFD1", "#D8CEBE", "#C7BCAE", DARK_EDGE);
      drawIsoBox(
        gx - 0.70,
        gy - 0.54,
        1.40,
        0.86,
        zBase + 18,
        5,
        isClubHub ? "#EEF5FF" : "#FFFDF9",
        isClubHub ? "#D4E5FF" : "#F2ECE1",
        isClubHub ? "#B8D3FF" : "#E5DDD0",
        DARK_EDGE
      );

      // Google 4-color stripe + Mail icon on Official Club Hub Desk (`CLB-01`)
      if (isClubHub) {
        ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"].forEach((c, idx) => {
          drawIsoTilePoly(gx - 0.56 + idx * 0.28, gy + 0.20, 0.26, 0.10, c, null, zBase + 23.5);
        });
      }

      const deskTopPt = isoProject(gx + 0.22, gy - 0.34, zBase + 25);
      if (isOccupiedNow) {
        if (imgBank.pc && imgBank.pc.complete && imgBank.pc.naturalWidth) {
          g.drawImage(imgBank.pc, deskTopPt.x - 15, deskTopPt.y - 25, 31, 27);
        } else {
          drawIsoBox(gx - 0.08, gy - 0.44, 0.52, 0.10, zBase + 23, 16, pal.accentHex, "#334155", "#475569", DARK_EDGE);
        }
      } else {
        drawIsoBox(gx - 0.22, gy - 0.28, 0.44, 0.32, zBase + 23, 3, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
      }

      const chairGx = gx - 0.06;
      const chairGy = gy + (isOccupiedNow ? 0.48 : 0.26);
      drawIsoBox(chairGx - 0.25, chairGy - 0.20, 0.50, 0.44, zBase + 5, 5, "#FFFFFF", "#E5E7EB", "#D1D5DB", DARK_EDGE);

      if (isOccupiedNow) {
        const frames = buildDepartmentFrames(zoneKey, imgBank);
        const seatScreen = isoProject(chairGx, chairGy, zBase + 12);
        const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.1);
        if (frames) {
          const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
          g.drawImage(sprite, seatScreen.x - 29, seatScreen.y - 55 + bob, 58, 66);
        }
        drawIsoBox(chairGx - 0.23, chairGy + 0.18, 0.46, 0.10, zBase + 10, 14, pal.rugEdge, pal.accentHex, pal.rugEdge, DARK_EDGE);
        // Overhead Small Name Pill ONLY on Online Character!
        drawOnlineHeadNameTag(seatScreen.x, seatScreen.y - 55 + bob, shortNameOf(person), pal.accentHex, isSelf);
      } else {
        drawIsoBox(chairGx - 0.23, chairGy + 0.14, 0.46, 0.10, zBase + 10, 15, pal.rugEdge, pal.accentHex, pal.rugEdge, DARK_EDGE);
      }
    }

    // Render Long 4-Seat Gen 6 Co-Working Table + Any Assigned Gen 6 Characters!
    function renderGen6LongTable(tick) {
      const gen6Recs = deskRecords.filter((r) => r.isGen6Table);
      const seatMap = {};
      gen6Recs.forEach((r) => {
        seatMap[r.code] = r;
      });

      // Back-side overflow seats (if >4 new accounts were added!) rendered behind table
      GEN6_BASE_SEATS.slice(4).forEach((s) => {
        const rec = seatMap[s.code];
        if (!rec) return;
        const isSelf = rec.person.id === me.id;
        const isOcc = rec.isOnline && (!isSelf || runtime.meAtOwnDesk);
        drawIsoBox(s.gx - 0.22, s.gy - 0.28, 0.44, 0.36, 4, 5, "#FFFFFF", "#E5E7EB", "#D1D5DB", DARK_EDGE);
        if (isOcc) {
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const pt = isoProject(s.gx, s.gy - 0.12, 12);
          const bob = Math.round(Math.sin(tick * 0.07 + s.gx) * 1.1);
          if (frames) g.drawImage(frames.typing, pt.x - 28, pt.y - 54 + bob, 56, 64);
          drawOnlineHeadNameTag(pt.x, pt.y - 54 + bob, shortNameOf(rec.person), "#3EBC5C", isSelf);
        }
      });

      // Long Continuous Honey-Oak Co-Working Table (`gx: 2.35..8.05, gy: 11.15..12.05`)
      drawIsoBox(2.5, 11.25, 0.18, 0.72, 0, 17, "#D9B882", "#C6A26B", "#B38E56", DARK_EDGE);
      drawIsoBox(7.7, 11.25, 0.18, 0.72, 0, 17, "#D9B882", "#C6A26B", "#B38E56", DARK_EDGE);
      drawIsoBox(2.35, 11.15, 5.7, 0.92, 17, 5, "#FBF2DF", "#DFC699", "#CEB181", DARK_EDGE);

      // 4 Base Workstations & Swivel Chairs along the Long Gen 6 Table (`G6-01 .. G6-04`)
      for (let i = 0; i < 4; i++) {
        const slot = GEN6_BASE_SEATS[i];
        const rec = seatMap[slot.code] || null;
        const isSelf = rec && rec.person.id === me.id;
        const isOcc = Boolean(rec && rec.isOnline && (!isSelf || runtime.meAtOwnDesk));

        // Laptop on table
        if (isOcc) {
          const pcPt = isoProject(slot.gx + 0.08, 11.45, 24);
          if (imgBank.pc && imgBank.pc.complete && imgBank.pc.naturalWidth) {
            g.drawImage(imgBank.pc, pcPt.x - 13, pcPt.y - 22, 27, 24);
          }
        } else {
          drawIsoBox(slot.gx - 0.18, 11.42, 0.36, 0.26, 22, 2.5, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
        }

        // Chair in front of table
        const cGy = isOcc ? 12.22 : 12.08;
        drawIsoBox(slot.gx - 0.22, cGy - 0.18, 0.44, 0.38, 4, 5, "#FFFFFF", "#E5E7EB", "#D1D5DB", DARK_EDGE);

        if (isOcc && rec) {
          const pal = ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.gen6;
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const seatPt = isoProject(slot.gx, cGy, 11);
          const bob = Math.round(Math.sin(tick * 0.07 + slot.gx) * 1.1);
          if (frames) {
            const sp = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
            g.drawImage(sp, seatPt.x - 28, seatPt.y - 54 + bob, 56, 64);
          }
          drawIsoBox(slot.gx - 0.20, cGy + 0.16, 0.40, 0.09, 9, 13, pal.rugEdge, pal.accentHex, pal.rugEdge, DARK_EDGE);
          drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, isSelf);
        } else {
          drawIsoBox(slot.gx - 0.20, cGy + 0.14, 0.40, 0.09, 9, 14, "#A7D9B5", "#3EBC5C", "#2EA048", DARK_EDGE);
        }
      }
    }

    function renderRoamerCharacter(tick) {
      const meRecNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;
      if (!meRecNow.isOnline || runtime.meAtOwnDesk) return;

      const pal = ZONE_PALETTES[meRecNow.zoneKey] || ZONE_PALETTES.Event;
      const frames = buildDepartmentFrames(meRecNow.zoneKey, imgBank);
      const footPt = isoProject(runtime.meGx, runtime.meGy, 0);

      g.fillStyle = "rgba(35, 38, 45, 0.2)";
      g.beginPath();
      g.ellipse(footPt.x, footPt.y + 2, 15, 7.5, 0, 0, Math.PI * 2);
      g.fill();

      const hop = runtime.mePose === "hooray" ? Math.abs(Math.sin(tick * 0.25)) * -8 : 0;
      if (frames) {
        const sprite = frames[runtime.mePose] || frames.stand;
        g.drawImage(sprite, footPt.x - 31, footPt.y - 80 + hop, 62, 88);
      }

      drawOnlineHeadNameTag(footPt.x, footPt.y - 80 + hop, shortNameOf(me), pal.accentHex, true);
    }

    function renderFrame(ts) {
      if (!document.body.contains(canvas)) return;
      rafId = requestAnimationFrame(renderFrame);
      const tick = Math.floor((ts || 0) / 16);

      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Isometric Floor Plinth with Crisp Subtle Dark Edge (`DARK_EDGE`)
      drawIsoBox(0, 0, 18.2, 14.2, -8, 8, "#F7F1E4", "#E3D5BE", "#D3C2A6", DARK_EDGE);
      for (let ix = 0; ix < 18; ix++) {
        for (let iy = 0; iy < 14; iy++) {
          if ((ix + iy) % 2 === 0) {
            drawIsoTilePoly(ix, iy, 1, 1, "#F1E8D7", null);
          }
        }
      }

      // 2. Two Cutaway Isometric Pixel Walls with Subtle Dark Trim
      drawIsoBox(0, 0, 0.22, 14.2, 0, 126, "#EFE3CE", "#EAE0CE", "#FFFDF9", DARK_EDGE); // Left Wall
      drawIsoBox(0, 0, 18.2, 0.22, 0, 126, "#EFE3CE", "#FFFDF9", "#F7F1E5", DARK_EDGE); // Right Wall
      drawLeftWallQuad(0.22, 14.1, 0, 9, "#DFBE89", null);
      drawRightWallQuad(0.22, 18.1, 0, 9, "#D4B179", null);

      // 3A. LEFT WALL: Bookshelf + `LỊCH SỰ KIỆN` + `TỦ KEEPTRACK` + EXACT UPLOADED HUST WORDMARK LOGO!
      drawPixelBookshelfOnLeftWall(0.8, 72);

      // `LỊCH SỰ KIỆN` Wall Calendar Board
      drawLeftWallQuad(2.6, 5.6, 34, 108, "#FFFDF9", DARK_EDGE, 1.4);
      drawLeftWallQuad(2.6, 5.6, 90, 108, "#FFE078", DARK_EDGE, 1.1);
      drawOnLeftWall(4.1, 98, () => {
        g.fillStyle = "#18191C";
        g.font = "900 10.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("LỊCH SỰ KIỆN", 0, 4);
      });
      drawLeftWallQuad(3.0, 5.2, 72, 81, "#FF5145", null);
      drawLeftWallQuad(2.9, 4.8, 57, 66, "#428EFF", null);
      drawLeftWallQuad(3.3, 5.3, 42, 51, "#3EBC5C", null);

      // `TỦ KEEPTRACK`
      drawOnLeftWall(6.9, 72, () => {
        g.fillStyle = "#0D5E22";
        g.font = "900 9.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("TỦ KEEPTRACK", 0, 0);
      });
      drawIsoBox(0.28, 6.1, 0.95, 1.55, 0, 46, "#BCEBD0", "#95DBAE", "#7ECFA0", DARK_EDGE);

      // OFFICIAL UPLOADED HUST WORDMARK (`HUST ĐẠI HỌC BÁCH KHOA HÀ NỘI`) ON LEFT WALL!
      drawLeftWallQuad(8.3, 12.1, 44, 106, "#FFFFFF", DARK_EDGE, 1.5);
      drawOnLeftWall(10.2, 75, () => {
        if (imgBank.hust && imgBank.hust.complete && imgBank.hust.naturalWidth) {
          g.imageSmoothingEnabled = true;
          // Exact 2.56 : 1 landscape proportion (`112 x 44`)
          g.drawImage(imgBank.hust, -56, -22, 112, 44);
          g.imageSmoothingEnabled = false;
        }
      });

      drawPixelBookshelfOnLeftWall(12.4, 62);

      // 3B. RIGHT WALL: `KÉT ADMIN` + Single `GDG on Campus · HUST` Logo + Tall Bookcase + `BẢNG VIỆC & THÔNG BÁO`
      drawOnRightWall(1.55, 72, () => {
        g.fillStyle = "#5C3D00";
        g.font = "900 9.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("KÉT ADMIN", 0, 0);
      });
      drawIsoBox(0.85, 0.55, 1.25, 1.15, 0, 48, "#D6E6DE", "#BBD2C7", "#A5C0B3", DARK_EDGE);
      drawIsoBox(1.28, 1.68, 0.38, 0.10, 17, 16, "#FFBB00", "#E5A500", "#CC9200", DARK_EDGE);

      // Single Official `GDG on Campus · HUST` Signboard
      drawRightWallQuad(3.3, 8.2, 52, 108, "#FFFFFF", DARK_EDGE, 1.5);
      drawOnRightWall(5.75, 80, () => {
        if (imgBank.brand && imgBank.brand.complete && imgBank.brand.naturalWidth) {
          g.imageSmoothingEnabled = true;
          g.drawImage(imgBank.brand, -74, -17, 148, 34);
          g.imageSmoothingEnabled = false;
        }
      });

      // Tall Honey-Oak Bookcase
      drawIsoBox(8.7, 0.24, 1.8, 0.62, 0, 76, "#E3C391", "#CFA972", "#BD965E", DARK_EDGE);
      [18, 41, 60].forEach((bz, tierIdx) => {
        const bCols = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"];
        for (let b = 0; b < 4; b++) {
          const col = bCols[(b + tierIdx) % 4];
          drawIsoBox(8.9 + b * 0.35, 0.32, 0.25, 0.40, bz, 13, col, col, "#FFFFFF", DARK_EDGE);
        }
      });

      // `BẢNG VIỆC & THÔNG BÁO` Wall Board
      drawRightWallQuad(11.0, 15.4, 34, 110, "#FFFDF9", DARK_EDGE, 1.4);
      drawRightWallQuad(11.0, 15.4, 92, 110, "#DCEBFF", DARK_EDGE, 1.1);
      drawOnRightWall(13.2, 100, () => {
        g.fillStyle = "#103F96";
        g.font = "900 10.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("BẢNG VIỆC & THÔNG BÁO", 0, 4);
      });
      ["#FFBB00", "#428EFF", "#FF5145", "#3EBC5C"].forEach((col, cIdx) => {
        const gx0 = 11.35 + cIdx * 0.94;
        drawRightWallQuad(gx0, gx0 + 0.72, 68, 84, col, DARK_EDGE, 0.9);
        drawRightWallQuad(gx0, gx0 + 0.72, 46, 62, col, DARK_EDGE, 0.9);
      });

      drawPixelBookshelfOnRightWall(15.8, 68);

      // 4A. RAISED EXECUTIVE PLATFORM / DAIS for the 2 Heads (`Thùy Dương` & `Tâm Thư`, z = +16px!)
      drawIsoBox(2.0, 1.8, 4.9, 2.85, 0, 8, "#EAD3A8", "#D7B882", "#C4A36B", DARK_EDGE); // Lower step
      drawIsoBox(2.0, 1.8, 4.7, 2.55, 8, 8, "#FFF5D9", "#E5C68E", "#D2B177", DARK_EDGE); // Upper dais z=16

      // 4B. Dedicated Club Account Platform (`CLB-01` · `gdgoc.hust@gmail.com`, z = +6px)
      drawIsoBox(7.2, 2.0, 1.85, 1.85, 0, 6, "#EAF2FF", "#C4DAFF", "#A8C6FA", DARK_EDGE);

      // 4C. Department & Gen 6 Pastel Rugs (Subtle crisp borders, ZERO coarse floor labels!)
      drawIsoTilePoly(2.1, 6.2, 4.7, 2.8, "#E6F8EC", "#3EBC5C", 0, 1.3); // HR
      drawIsoTilePoly(9.6, 2.2, 7.6, 6.1, "#E8F2FF", "#428EFF", 0, 1.3); // Event
      drawIsoTilePoly(9.6, 9.8, 5.1, 3.1, "#FFE9E6", "#FF5145", 0, 1.3); // PR
      drawIsoTilePoly(2.0, 10.4, 6.4, 2.7, "#F5EFE2", "#8C7A5B", 0, 1.3); // Gen 6 Long Table Rug

      // Subtle Rug Corner Badge ONLY on Gen 6 Table so user immediately spots it!
      const g6TagPt = isoProject(2.55, 10.65, 1);
      g.fillStyle = "#5B4D36";
      g.font = "800 9.5px 'Google Sans', sans-serif";
      g.textAlign = "left";
      g.fillText("BÀN DÀI GEN 6", g6TagPt.x, g6TagPt.y);

      if (runtime.clickRipple && Date.now() < runtime.clickRipple.expiresAt) {
        const rp = isoProject(runtime.clickRipple.gx, runtime.clickRipple.gy, 0);
        g.strokeStyle = "#428EFF";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(rp.x, rp.y, 13, 6.5, 0, 0, Math.PI * 2);
        g.stroke();
      }

      // 5. Depth-Sorted Render of Desks, Gen 6 Long Table, PR Cat Lounge & Single Roamer!
      const renderables = [];

      deskRecords
        .filter((r) => !r.isGen6Table)
        .forEach((rec) => {
          renderables.push({
            depth: rec.gx + rec.gy + (rec.isHeadFacingOut ? -0.5 : 0),
            draw: () => renderPixelDesk(rec, tick),
          });
        });

      renderables.push({
        depth: 5.2 + 11.8,
        draw: () => renderGen6LongTable(tick),
      });

      renderables.push({
        depth: 16.0 + 11.1,
        draw: () => {
          drawIsoBox(15.3, 10.2, 1.75, 0.92, 0, 15, "#FFB4AC", "#FF988E", "#F28277", DARK_EDGE);
          drawIsoBox(16.65, 10.2, 0.4, 0.92, 15, 15, "#FF988E", "#F28277", "#E06D62", DARK_EDGE);
          drawIsoBox(15.1, 11.45, 0.82, 0.82, 0, 13, "#F5DFB8", "#DFC292", "#CDAE7A", DARK_EDGE);
          const catPt = isoProject(15.9, 10.6, 19);
          if (imgBank.cat && imgBank.cat.complete && imgBank.cat.naturalWidth) {
            g.drawImage(imgBank.cat, catPt.x - 18, catPt.y - 30, 36, 33);
          }
        },
      });

      if (!runtime.meAtOwnDesk) {
        renderables.push({
          depth: runtime.meGx + runtime.meGy + 0.15,
          draw: () => renderRoamerCharacter(tick),
        });
      }

      renderables.sort((a, b) => a.depth - b.depth);
      renderables.forEach((item) => item.draw());

      // 6. Collision-Free Vertically Stacked Overhead Speech Bubbles!
      const now = Date.now();
      runtime.speechBubbles = runtime.speechBubbles.filter((b) => now < b.expiresAt);
      const placedBoxes = [];
      if (!overheadPop.classList.contains("hidden")) {
        const cRect = canvas.getBoundingClientRect();
        const oRect = overheadPop.getBoundingClientRect();
        if (cRect.width > 0 && cRect.height > 0) {
          const sx = canvas.width / cRect.width;
          const sy = canvas.height / cRect.height;
          placedBoxes.push({
            bx: (oRect.left - cRect.left) * sx - 4,
            by: (oRect.top - cRect.top) * sy - 4,
            tw: oRect.width * sx + 8,
            bh: oRect.height * sy + 8,
          });
        }
      }

      runtime.speechBubbles.forEach((b) => {
        const pt = isoProject(b.gx, b.gy, b.z || 96);
        g.font = "700 11.5px 'Google Sans', sans-serif";
        const fullTxt = `${b.author}: ${b.text}`;
        const clipped = fullTxt.length > 44 ? fullTxt.slice(0, 43) + "…" : fullTxt;
        const tw = Math.min(310, Math.ceil(g.measureText(clipped).width) + 22);
        const bh = 27;
        let bx = Math.max(12, Math.min(canvas.width - tw - 12, Math.round(pt.x - tw / 2)));
        let by = Math.max(12, Math.round(pt.y - 26));

        // Stack upward above any colliding bubble so replies NEVER overlap!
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

        g.fillStyle = "#FFFDF9";
        g.strokeStyle = DARK_EDGE;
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

    syncHeaderAndDock();
    if (runtime.boardModal) {
      boardOverlay.classList.remove("hidden");
      renderBoardModal();
    }
    rafId = requestAnimationFrame(renderFrame);

    runtime.activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (walkTween) walkTween.kill();
      window.removeEventListener("keydown", onKeyDown);
    };
  }

  function resetOfficeEntrance() {
    runtime.lastUserId = null;
    runtime.meAtOwnDesk = true;
    runtime.overheadTarget = null;
    runtime.boardModal = null;
  }

  window.GDG_OFFICE = {
    renderVirtualOfficeSection,
    resetOfficeEntrance,
    renderPixelCharacterSvg,
    getOnlineSet,
  };
})();

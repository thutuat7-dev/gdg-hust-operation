// ============================================================================
// GDG-HUST · Operation (v19) — Pixel-Art Roleplay Office + Cat Chase Mini-Game
// - Minimalist Greeting Banner: ONLY "HELLO [tên], chúc bạn ngày làm việc với GDG-HUST vui vẻ!" + Club Pixel Stickers
// - Uniform Desk Proportions across ALL desks (`1.36 x 0.78`):
//     * CLB-01 (`gdgoc.hust@gmail.com`): Highest dais (`z=20`), Gray desk, facing outward toward members
//     * L-01 & L-02 (`Thùy Dương` & `Tâm Thư`): 1 step lower (`z=10`), Yellow desks, facing outward toward members
//     * Member Desks (`z=0`) + 4-Seat Gen 6 Long Table (`G6-01..G6-04+`) auto-seating newly added accounts
// - Corner Mini-Dock (`#px-mini-dock`) for Chat & Assign — ZERO occlusion of center chat sightline!
// - Separate Overlays (NO cross-tabs!):
//     * `LỊCH SỰ KIỆN` -> Club-Themed Illustrated Pixel Release Calendar (Image 1 style + Club Stickers, 0 Emojis)
//     * `BẢNG VIỆC` -> Cute Personalized Club Pixel Note Window (0 Emojis, 0 Helper Prose)
// - Club Cat (`cat.png`) -> Playable Chrome-Dino Style "Cat Chasing Your GDG Character" Jump Game!
// ============================================================================
(function () {
  "use strict";

  const PRESENCE_KEY = "gdg_hust_op_presence_v19";
  const PRESENCE_TTL = 1000 * 60 * 30;
  const TAB_ID = "tab_" + Math.random().toString(36).slice(2, 9);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_office_v19_bus");
    }
  } catch (_e) {
    presenceBus = null;
  }

  const ZONE_PALETTES = {
    club: {
      title: "CLB GDG-HUST",
      rugFill: "#ECEFF3",
      rugEdge: "#6B7280",
      accentHex: "#6B7280",
      rgb: [107, 114, 128],
      chipBg: "#F1F3F6",
      noteHeader: "#CFD5DF",
      badgeCls: "badge-blue",
    },
    admin: {
      title: "Trưởng ban",
      rugFill: "#FFF6D6",
      rugEdge: "#E5BE42",
      accentHex: "#FFBB00",
      rgb: [255, 187, 0],
      chipBg: "#FFF5CC",
      noteHeader: "#FFE078",
      badgeCls: "badge-yellow",
    },
    HR: {
      title: "Mảng HR",
      rugFill: "#E6F8EC",
      rugEdge: "#56C271",
      accentHex: "#3EBC5C",
      rgb: [62, 188, 92],
      chipBg: "#E6F7EB",
      noteHeader: "#A9E8BE",
      badgeCls: "badge-green",
    },
    Event: {
      title: "Mảng Event",
      rugFill: "#E8F2FF",
      rugEdge: "#6BA5FF",
      accentHex: "#428EFF",
      rgb: [66, 142, 255],
      chipBg: "#E8F2FF",
      noteHeader: "#B6D5FF",
      badgeCls: "badge-blue",
    },
    PR: {
      title: "Mảng PR",
      rugFill: "#FFE9E6",
      rugEdge: "#FF8B80",
      accentHex: "#FF5145",
      rgb: [255, 81, 69],
      chipBg: "#FFECEA",
      noteHeader: "#FFB8B1",
      badgeCls: "badge-red",
    },
    gen6: {
      title: "Bàn dài Gen 6",
      rugFill: "#F5EFE2",
      rugEdge: "#C9B38C",
      accentHex: "#3EBC5C",
      rgb: [62, 188, 92],
      chipBg: "#F3EFE6",
      noteHeader: "#FFE078",
      badgeCls: "badge-green",
    },
  };

  const FIXED_CORE_IDS = new Set([
    "CLB-01",
    "NS-01",
    "NS-02",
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

  // 1. HIGHEST DAIS (`zBase = 20`, Gray Desk, Facing Outward toward Members!)
  const CLUB_SLOT = {
    code: "CLB-01",
    personId: "CLB-01",
    gx: 5.5,
    gy: 2.35,
    zBase: 20,
    isFacingOut: true,
    deskTheme: "gray",
  };

  // 2. ONE STEP LOWER (`zBase = 10`, Yellow Desks, Same Size, Facing Outward toward Members!)
  const HEAD_SLOTS = [
    { code: "L-01", personId: "NS-01", gx: 3.3, gy: 3.85, zBase: 10, isFacingOut: true, deskTheme: "yellow" },
    { code: "L-02", personId: "NS-02", gx: 7.7, gy: 3.85, zBase: 10, isFacingOut: true, deskTheme: "yellow" },
  ];

  // 3. MEMBER FLOOR (`zBase = 0`, Same Exact Desk Size!)
  const DEPT_SLOTS = {
    HR: [
      { code: "HR-01", personId: "NS-19", gx: 3.3, gy: 7.55, zBase: 0 },
      { code: "HR-02", personId: "NS-20", gx: 5.6, gy: 7.55, zBase: 0 },
    ],
    Event: [
      { code: "E-01", personId: "NS-10", gx: 10.7, gy: 3.55, zBase: 0 },
      { code: "E-02", personId: "NS-11", gx: 13.35, gy: 3.55, zBase: 0 },
      { code: "E-03", personId: "NS-12", gx: 16.0, gy: 3.55, zBase: 0 },
      { code: "E-04", personId: "NS-13", gx: 10.7, gy: 6.85, zBase: 0 },
      { code: "E-05", personId: "NS-14", gx: 13.35, gy: 6.85, zBase: 0 },
      { code: "E-06", personId: "NS-15", gx: 16.0, gy: 6.85, zBase: 0 },
    ],
    PR: [
      { code: "PR-01", personId: "NS-23", gx: 10.8, gy: 11.2, zBase: 0 },
      { code: "PR-02", personId: "NS-24", gx: 13.4, gy: 11.2, zBase: 0 },
    ],
  };

  // 4. LONG 4-SEAT GEN 6 TABLE (`G6-01..G6-04` + overflow `G6-05..08`)
  const GEN6_BASE_SEATS = [
    { code: "G6-01", gx: 3.1, gy: 11.85, side: "front" },
    { code: "G6-02", gx: 4.5, gy: 11.85, side: "front" },
    { code: "G6-03", gx: 5.9, gy: 11.85, side: "front" },
    { code: "G6-04", gx: 7.3, gy: 11.85, side: "front" },
    { code: "G6-05", gx: 3.1, gy: 11.15, side: "back" },
    { code: "G6-06", gx: 4.5, gy: 11.15, side: "back" },
    { code: "G6-07", gx: 5.9, gy: 11.15, side: "back" },
    { code: "G6-08", gx: 7.3, gy: 11.15, side: "back" },
  ];

  const WALL_STATIONS = [
    { id: "vault", title: "KÉT ADMIN", gx: 1.4, gy: 1.1, standGx: 2.1, standGy: 1.7 },
    { id: "roadmap", title: "LỊCH SỰ KIỆN", gx: 0.4, gy: 4.2, standGx: 1.5, standGy: 4.4 },
    { id: "keeptrack", title: "TỦ KEEPTRACK", gx: 0.7, gy: 6.9, standGx: 1.7, standGy: 7.0 },
    { id: "kanban", title: "BẢNG VIỆC & THÔNG BÁO", gx: 13.3, gy: 0.4, standGx: 13.1, standGy: 1.6 },
    { id: "water_cooler", title: "BÌNH UỐNG NƯỚC CLB · BẤM LẤY NƯỚC", gx: 15.85, gy: 0.65, standGx: 15.8, standGy: 1.65 },
    { id: "tea_bar", title: "QUẦY TRÀ BÁNH CLB", gx: 17.25, gy: 1.25, standGx: 16.5, standGy: 2.0 },
    { id: "cat_game", title: "GHẾ GAME MÈO GDG · NGỒI CHƠI GAME", gx: 16.0, gy: 10.8, standGx: 15.58, standGy: 10.68 },
  ];

  const WALL_PLANTS = [
    { id: "pl_l1", title: "CHẬU CÂY XANH · BẤM ĐỂ TƯỚI CÂY", gx: 0.62, gy: 2.05, standGx: 1.45, standGy: 2.25, flowerCol: "#FF5145" },
    { id: "pl_l2", title: "CHẬU CÂY MONSTERA · BẤM ĐỂ TƯỚI CÂY", gx: 0.62, gy: 7.95, standGx: 1.5, standGy: 8.05, flowerCol: "#FFBB00" },
    { id: "pl_l3", title: "CHẬU CÂY & BÌNH TƯỚI · BẤM ĐỂ TƯỚI CÂY", gx: 0.68, gy: 13.45, standGx: 1.6, standGy: 13.2, flowerCol: "#428EFF", hasCan: true },
    { id: "pl_r1", title: "CHẬU CÂY BÁCH KHOA · BẤM ĐỂ TƯỚI CÂY", gx: 2.75, gy: 0.62, standGx: 2.85, standGy: 1.45, flowerCol: "#FFBB00" },
    { id: "pl_r2", title: "CHẬU CÂY CỬA SỔ · BẤM ĐỂ TƯỚI CÂY", gx: 10.65, gy: 0.62, standGx: 10.65, standGy: 1.5, flowerCol: "#FF5145" },
  ];

  // ---------- Persistent Runtime State ----------
  const runtime = {
    activeCleanup: null,
    gameCleanup: null,
    liveSyncCallback: null,
    voiceSyncCallback: null,
    poseResetTimer: null,
    lastUserId: null,
    simulatedOnline: {},
    remoteAnim: {}, // { personId: { gx, gy } }
    wateredPlants: {}, // { plantId: boolean }
    waterSpray: null, // { gx, gy, expiresAt }
    coolerBubbleUntil: 0,
    meAtOwnDesk: true,
    meGx: 3.3,
    meGy: 4.6,
    mePose: "stand",
    colleagueWaveCode: null,
    dockTarget: null, // { code } | null (null = Room Mode "Cả phòng")
    assignOpenForCode: null,
    activeOverlay: null, // 'calendar' | 'note' | 'cat_game' | null
    calYear: 2026,
    calMonth: 11, // Dec 2026
    hiScore: 0,
    speechBubbles: [],
    clickRipple: null,
  };

  function pushMyCloudPresence(me, extra, immediate) {
    if (!me || !me.id || !window.GDG_CLOUD || !window.GDG_CLOUD.publishPresence) return;
    window.GDG_CLOUD.publishPresence(
      Object.assign(
        {
          personId: me.id,
          tabId: (window.GDG_CLOUD && window.GDG_CLOUD.CLIENT_ID) || TAB_ID,
          online: true,
          atOwnDesk: runtime.meAtOwnDesk,
          gx: runtime.meGx,
          gy: runtime.meGy,
          pose: runtime.mePose,
        },
        extra || {}
      ),
      Boolean(immediate)
    );
  }

  function isRemotePeerAtDesk(personId) {
    if (!window.GDG_CLOUD || !window.GDG_CLOUD.getRemotePeer) return true;
    const rem = window.GDG_CLOUD.getRemotePeer(personId);
    if (!rem) return true;
    return rem.atOwnDesk !== false;
  }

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
    if (currentMeId) {
      cleaned[TAB_ID] = { personId: currentMeId, ts: now };
    }
    try {
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(cleaned));
    } catch (_e) {}

    const set = new Set();
    Object.values(cleaned).forEach((v) => set.add(v.personId));
    if (window.GDG_CLOUD && typeof window.GDG_CLOUD.getLiveOnlineIds === "function") {
      window.GDG_CLOUD.getLiveOnlineIds().forEach((pid) => set.add(pid));
    }
    if (currentMeId) set.add(currentMeId);
    Object.keys(runtime.simulatedOnline).forEach((pid) => {
      if (runtime.simulatedOnline[pid] === true) set.add(pid);
      else if (runtime.simulatedOnline[pid] === false && pid !== currentMeId) set.delete(pid);
    });
    return set;
  }

  function clearTabPresence() {
    try {
      if (runtime.lastUserId && window.GDG_CLOUD && window.GDG_CLOUD.markOffline) {
        window.GDG_CLOUD.markOffline(runtime.lastUserId);
      }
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

  // ---------- Exported SVG Avatar ----------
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

  // ---------- Composite Official 600x600 Club Character + Arm Layers ----------
  const tintedFrameCache = {};

  function buildDepartmentFrames(zk, imgBank) {
    const pal = ZONE_PALETTES[zk] || ZONE_PALETTES.Event;
    if (tintedFrameCache[zk]) return tintedFrameCache[zk];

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

    tintedFrameCache[zk] = frames;
    return frames;
  }

  // ---------- Build Desk Records ----------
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
      const zk = zoneKeyOverride || getZoneKey(person);
      records.push({
        code: slot.code,
        gx: slot.gx,
        gy: slot.gy,
        zBase: slot.zBase || 0,
        isFacingOut: Boolean(slot.isFacingOut),
        deskTheme: slot.deskTheme || "white",
        isGen6Table: Boolean(slot.isGen6Table),
        gen6Side: slot.side || "front",
        zoneKey: zk,
        person,
        isOnline: onlineSet.has(person.id),
        openCount: openTasks.length,
        openTasks,
      });
    }

    if (byId[CLUB_SLOT.personId]) {
      pushSlot(CLUB_SLOT, byId[CLUB_SLOT.personId], "club");
    }
    HEAD_SLOTS.forEach((s) => pushSlot(s, byId[s.personId], "admin"));
    ["HR", "Event", "PR"].forEach((tm) => {
      DEPT_SLOTS[tm].forEach((s) => pushSlot(s, byId[s.personId], tm));
    });

    const extraPeople = people.filter(
      (p) => !FIXED_CORE_IDS.has(p.id) && (!p.isTester || me.id === p.id || onlineSet.has(p.id))
    );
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
    if (runtime.gameCleanup) {
      runtime.gameCleanup();
      runtime.gameCleanup = null;
    }

    const { state, me, esc } = ctx;
    runtime.simulatedOnline[me.id] = true; // Auto-online on entry!
    let deskRecords = buildDeskRecords(state, me);
    const myRecord = deskRecords.find((r) => r.person.id === me.id) || deskRecords[0];

    if (runtime.lastUserId !== me.id) {
      runtime.lastUserId = me.id;
      runtime.meAtOwnDesk = true;
      runtime.meGx = myRecord.gx;
      runtime.meGy = myRecord.gy + 0.68;
      runtime.mePose = "stand";
      runtime.dockTarget = null;
      runtime.assignOpenForCode = null;
    }

    // Broadcast immediate presence on entry to both same-browser tabs and Cloud Firestore!
    if (presenceBus) {
      try {
        presenceBus.postMessage({ type: "sync", fromId: me.id });
      } catch (_e) {}
    }
    pushMyCloudPresence(me, {}, true);

    const helloName = shortNameOf(me);

    mountEl.innerHTML = `
      <section class="px-office-shell" aria-label="Văn phòng GDG-HUST">
        <!-- Preloaded Club Pixel Sprites & Stickers -->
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
          <img id="sp-disk" src="assets/club/disk.png" alt="" />
          <img id="sp-files" src="assets/club/files.png" alt="" />
          <img id="sp-sand" src="assets/club/sandglass.png" alt="" />
          <img id="sp-trash" src="assets/club/trash.png" alt="" />
          <img id="sp-cloud1" src="assets/club/cloud1.png" alt="" />
          <img id="sp-cloud2" src="assets/club/cloud2.png" alt="" />
          <img id="sp-b1" src="assets/club/b1-blue.png" alt="" />
          <img id="sp-c7" src="assets/club/c7-yellow.png" alt="" />
          <img id="sp-libg" src="assets/club/library-green.png" alt="" />
          <img id="sp-brand" src="assets/brand.svg" alt="" />
          <img id="sp-hust" src="assets/club/hust_official.png" alt="" />
        </div>

        <!-- Clean Greeting Strip ONLY + Playful Club Pixel Stickers (Zero Extra Buttons!) -->
        <div class="px-hello-banner">
          <div class="px-hello-left">
            <div class="px-mini-avatar">${renderPixelCharacterSvg(me, 36)}</div>
            <h1 class="px-hello-title">
              HELLO <span class="px-hello-accent">${esc(helloName)}</span>, chúc bạn ngày làm việc với GDG-HUST vui vẻ!
            </h1>
          </div>
          <div class="px-hello-stickers" aria-hidden="true">
            <img src="assets/club/cloud1.png" alt="" class="px-art" style="height:18px;" />
            <img src="assets/club/b1-blue.png" alt="" class="px-art" style="height:30px;" />
            <img src="assets/club/c7-yellow.png" alt="" class="px-art" style="height:30px;" />
            <img src="assets/club/disk.png" alt="" class="px-art" style="height:24px;" />
            <img src="assets/club/sandglass.png" alt="" class="px-art" style="height:24px;" />
            <img src="assets/club/doc.png" alt="" class="px-art" style="height:22px;" />
          </div>
        </div>

        <!-- Isometric Pixel Viewport -->
        <div id="px-stage-wrap" class="px-stage-wrap">
          <canvas id="px-office-canvas" width="1180" height="678" class="px-office-canvas"></canvas>

          <div id="px-hover-tag" class="px-hover-tag hidden" role="tooltip"></div>

          <!-- Always-Visible Bottom Chat, 4 Actions, Private/Room Switcher & Live Voice Mic Bar -->
          <div id="px-mini-dock" class="px-mini-dock" aria-live="polite"></div>

          <!-- Single-Purpose Modal Overlay: Calendar OR Note OR Cat Chase Runner Game -->
          <div id="px-board-overlay" class="px-board-overlay hidden" role="dialog" aria-modal="true"></div>
        </div>

        ${
          me.role === "admin"
            ? `<div id="px-admin-dock" class="px-admin-dock" aria-label="Điều phối trạng thái bàn"></div>`
            : ""
        }
      </section>
    `;

    const canvas = document.getElementById("px-office-canvas");
    const g = canvas.getContext("2d");
    const hoverTag = document.getElementById("px-hover-tag");
    const miniDock = document.getElementById("px-mini-dock");
    const boardOverlay = document.getElementById("px-board-overlay");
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
      disk: document.getElementById("sp-disk"),
      files: document.getElementById("sp-files"),
      sand: document.getElementById("sp-sand"),
      trash: document.getElementById("sp-trash"),
      cloud1: document.getElementById("sp-cloud1"),
      cloud2: document.getElementById("sp-cloud2"),
      b1: document.getElementById("sp-b1"),
      c7: document.getElementById("sp-c7"),
      libg: document.getElementById("sp-libg"),
      brand: document.getElementById("sp-brand"),
      hust: document.getElementById("sp-hust"),
    };

    const ORIGIN_X = 520;
    const ORIGIN_Y = 136;
    const TILE_W = 33.5;
    const TILE_H = 16.0;
    const DARK_EDGE = "#262930";

    function isoProject(gx, gy, gz) {
      return {
        x: Math.round(ORIGIN_X + (gx - gy) * TILE_W),
        y: Math.round(ORIGIN_Y + (gx + gy) * TILE_H - (gz || 0)),
      };
    }

    function screenToGrid(sx, sy) {
      const dx = (sx - ORIGIN_X) / TILE_W;
      const dy = (sy - ORIGIN_Y) / TILE_H;
      return { gx: (dy + dx) / 2, gy: (dy - dx) / 2 };
    }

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

      g.beginPath();
      g.moveTo(t3.x, t3.y);
      g.lineTo(t2.x, t2.y);
      g.lineTo(b2.x, b2.y);
      g.lineTo(b3.x, b3.y);
      g.closePath();
      g.fillStyle = leftCol;
      g.fill();

      g.beginPath();
      g.moveTo(t2.x, t2.y);
      g.lineTo(t1.x, t1.y);
      g.lineTo(b1.x, b1.y);
      g.lineTo(b2.x, b2.y);
      g.closePath();
      g.fillStyle = rightCol;
      g.fill();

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
      g.transform(1, -TILE_H / TILE_W, 0, 1, 0, 0);
      drawFn();
      g.restore();
    }

    function drawOnRightWall(gxCenter, zCenter, drawFn) {
      const anchor = isoProject(gxCenter, 0.24, zCenter);
      g.save();
      g.translate(anchor.x, anchor.y);
      g.transform(1, TILE_H / TILE_W, 0, 1, 0, 0);
      drawFn();
      g.restore();
    }

    function isPersonSpeakingMic(personId) {
      if (!personId || !window.GDG_CLOUD || typeof window.GDG_CLOUD.getVoiceState !== "function") return false;
      const vs = window.GDG_CLOUD.getVoiceState();
      return Boolean(vs && Array.isArray(vs.activeSpeakers) && vs.activeSpeakers.includes(personId));
    }

    function drawOnlineHeadNameTag(cx, topHatY, labelText, accentHex, isMe, personId, tick) {
      g.save();
      g.font = "800 9.5px 'Google Sans', sans-serif";
      const speaking = isPersonSpeakingMic(personId);
      const micBadgeW = speaking ? 30 : 0;
      const textW = Math.ceil(g.measureText(labelText).width);
      const pw = textW + 18 + micBadgeW;
      const ph = 15;
      const px = Math.round(cx - pw / 2);
      const py = Math.round(topHatY - ph - 4);

      g.fillStyle = isMe ? "#FFF8DB" : "rgba(255, 253, 249, 0.96)";
      g.strokeStyle = speaking ? "#E0241A" : DARK_EDGE;
      g.lineWidth = speaking ? 1.6 : 1.15;
      g.beginPath();
      g.roundRect(px, py, pw, ph, 5);
      g.fill();
      g.stroke();

      g.fillStyle = accentHex || "#3EBC5C";
      g.beginPath();
      g.arc(px + 6.5, py + ph / 2, 2.6, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "#18191C";
      g.textAlign = "left";
      g.fillText(labelText, px + 12, py + 10.8);

      if (speaking) {
        const pulseOn = Math.floor((tick || 0) / 10) % 2 === 0;
        const bx = px + 14 + textW;
        const by = py + 2;
        g.fillStyle = pulseOn ? "#FF5145" : "#D92117";
        g.beginPath();
        g.roundRect(bx, by, 26, 11, 3);
        g.fill();
        g.fillStyle = "#FFFFFF";
        g.font = "900 7.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("MIC", bx + 13, by + 8.3);
      }
      g.restore();
    }

    function getDeskScreenCenter(rec) {
      return isoProject(rec.gx, rec.gy, (rec.zBase || 0) + 22);
    }

    function getSeatedCharacterScreenPoint(rec) {
      if (rec.isGen6Table) {
        const slotIdx = GEN6_BASE_SEATS.findIndex((s) => s.code === rec.code);
        if (slotIdx >= 4) {
          return isoProject(rec.gx, rec.gy - 0.12, 12);
        }
        return isoProject(rec.gx, 12.22, 11);
      }
      if (rec.isFacingOut) {
        return isoProject(rec.gx, rec.gy - 0.26, (rec.zBase || 0) + 13);
      }
      return isoProject(rec.gx - 0.06, rec.gy + 0.46, (rec.zBase || 0) + 12);
    }

    function hitTestCanvas(sx, sy) {
      // 1. Hit-test ROAMING or SOFA-SEATED online colleagues first (anywhere on the floor/sofa + overhead name pill!)
      for (const rec of deskRecords) {
        if (rec.person.id === me.id || !rec.isOnline) continue;
        if (!isRemotePeerAtDesk(rec.person.id)) {
          const rem = window.GDG_CLOUD && window.GDG_CLOUD.getRemotePeer(rec.person.id);
          const anim = runtime.remoteAnim[rec.person.id] || rem || { gx: rec.gx, gy: rec.gy };
          const isSofaSit = Boolean(rem && rem.pose === "sit");
          const footPt = isoProject(anim.gx, anim.gy, isSofaSit ? 14 : 0);
          const topSpan = isSofaSit ? 78 : 104;
          if (Math.abs(sx - footPt.x) <= 34 && sy >= footPt.y - topSpan && sy <= footPt.y + 12) {
            return { type: "person", rec };
          }
        }
      }

      // 2. Hit-test PR Cat Mascot + PLAY badge + Pink Game Sofa so clicking the Game Lounge walks to sofa & plays!
      const catPt = isoProject(16.32, 10.55, 20);
      const sofaPt = isoProject(15.85, 10.65, 12);
      if (Math.hypot(sx - catPt.x, sy - (catPt.y - 18)) < 52 || Math.hypot(sx - sofaPt.x, sy - sofaPt.y) < 48) {
        return { type: "station", station: WALL_STATIONS.find((s) => s.id === "cat_game") };
      }

      // 3. Hit-test YOUR OWN roaming character if standing/sitting away from own desk!
      if (!runtime.meAtOwnDesk) {
        const isSofaSit = runtime.mePose === "sit";
        const myFoot = isoProject(runtime.meGx, runtime.meGy, isSofaSit ? 14 : 0);
        const topSpan = isSofaSit ? 78 : 102;
        if (Math.abs(sx - myFoot.x) <= 32 && sy >= myFoot.y - topSpan && sy <= myFoot.y + 10) {
          const meRec = deskRecords.find((r) => r.person.id === me.id) || myRecord;
          return { type: "self_roamer", rec: meRec };
        }
      }

      // 4. Hit-test SEATED characters at desks (body + Top Hat + overhead name pill!)
      for (const rec of deskRecords) {
        const isSelf = rec.person.id === me.id;
        const isOcc = rec.isOnline && (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id));
        if (!isOcc) continue;
        const seatPt = getSeatedCharacterScreenPoint(rec);
        if (Math.abs(sx - seatPt.x) <= 34 && sy >= seatPt.y - 78 && sy <= seatPt.y + 14) {
          return { type: "person", rec };
        }
      }

      // 5. Hit-test individual desks & Gen 6 seat positions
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

      const gen6Center = isoProject(5.2, 11.7, 16);
      if (Math.abs(sx - gen6Center.x) < 108 && Math.abs(sy - gen6Center.y) < 32) {
        return { type: "gen6_table" };
      }

      for (const pl of WALL_PLANTS) {
        const pt = isoProject(pl.gx, pl.gy, 22);
        if (Math.hypot(sx - pt.x, sy - pt.y) < 32) {
          return { type: "plant", plant: pl };
        }
      }

      for (const st of WALL_STATIONS) {
        let zCheck = 52;
        if (st.id === "roadmap" || st.id === "kanban") zCheck = 72;
        if (st.id === "water_cooler" || st.id === "tea_bar") zCheck = 30;
        if (st.id === "cat_game") zCheck = 18;
        const pt = isoProject(st.gx, st.gy, zCheck);
        if (Math.hypot(sx - pt.x, sy - pt.y) < 50) {
          return { type: "station", station: st };
        }
      }

      const gr = screenToGrid(sx, sy);
      if (gr.gx >= 0.9 && gr.gx <= 17.6 && gr.gy >= 0.9 && gr.gy <= 14.0) {
        return { type: "floor", gx: gr.gx, gy: gr.gy };
      }
      return null;
    }

    function pushSpeechBubble(gx, gy, z, author, text, isPrivate) {
      runtime.speechBubbles.push({
        id: "sb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        gx,
        gy,
        z: z || 96,
        author,
        text,
        isPrivate: Boolean(isPrivate),
        expiresAt: Date.now() + 5600,
      });
      if (runtime.speechBubbles.length > 8) runtime.speechBubbles.shift();
    }

    // ========================================================================
    // ALWAYS-VISIBLE BOTTOM QUICK CHAT, 4 ACTIONS, PRIVATE DM & LIVE MIC BAR
    // ========================================================================
    let lastBottomDockSig = "";
    let lastAdminDockSig = "";

    function getMySpeechAnchor() {
      const meRecNow = deskRecords.find((r) => r.person.id === me.id) || myRecord;
      if (runtime.meAtOwnDesk && meRecNow) {
        return {
          gx: meRecNow.gx,
          gy: meRecNow.gy,
          z: (meRecNow.zBase || 0) + 100,
        };
      }
      const isSofaSit = runtime.mePose === "sit";
      return {
        gx: runtime.meGx,
        gy: runtime.meGy,
        z: isSofaSit ? 96 : 112,
      };
    }

    function emitMyActionOrChat(msgText, poseName, durationMs, targetPerson) {
      const anchor = getMySpeechAnchor();
      const baseReturnPose = runtime.mePose === "sit" ? "sit" : "stand";
      const nextPose = poseName || runtime.mePose || "stand";

      if (runtime.poseResetTimer) {
        clearTimeout(runtime.poseResetTimer);
        runtime.poseResetTimer = null;
      }

      if (runtime.meAtOwnDesk && (nextPose === "hello" || nextPose === "hooray" || nextPose === "dance")) {
        const meRecNow = deskRecords.find((r) => r.person.id === me.id) || myRecord;
        if (meRecNow) runtime.colleagueWaveCode = meRecNow.code;
      } else {
        runtime.mePose = nextPose;
      }

      const cid = "ch_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      const toId = targetPerson ? targetPerson.id : "";
      if (msgText) {
        pushSpeechBubble(anchor.gx, anchor.gy, anchor.z, shortNameOf(me), msgText, Boolean(toId));
      }

      pushMyCloudPresence(
        me,
        {
          pose: runtime.meAtOwnDesk ? "hello" : nextPose,
          chatId: msgText ? cid : undefined,
          chatText: msgText || undefined,
          chatFromName: msgText ? shortNameOf(me) : undefined,
          chatToId: msgText ? toId : undefined,
        },
        true
      );

      if (presenceBus && msgText) {
        try {
          presenceBus.postMessage({
            type: "chat_signal",
            fromId: me.id,
            fromName: shortNameOf(me),
            toId,
            text: msgText,
          });
        } catch (_e) {}
      }

      runtime.poseResetTimer = setTimeout(() => {
        runtime.poseResetTimer = null;
        if (runtime.meAtOwnDesk) {
          const meRecNow = deskRecords.find((r) => r.person.id === me.id) || myRecord;
          if (meRecNow && runtime.colleagueWaveCode === meRecNow.code) {
            runtime.colleagueWaveCode = null;
          }
          runtime.mePose = "stand";
        } else {
          runtime.mePose = baseReturnPose;
        }
        pushMyCloudPresence(me, {}, true);
      }, durationMs || 1350);
    }

    function clearDockTarget() {
      runtime.dockTarget = null;
      runtime.assignOpenForCode = null;
      renderBottomDock({ force: true });
    }

    function openMiniDock(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec || rec.person.id === me.id) {
        clearDockTarget();
        return;
      }
      runtime.dockTarget = { code };
      renderBottomDock({ force: true, focusChat: true });
    }

    function renderBottomDock(opts) {
      if (!miniDock) return;
      const options = opts || {};

      // Never clobber an active input while user is mid-typing unless forced by explicit mode switch!
      const activeEl = document.activeElement;
      const typingInsideDock =
        !options.force &&
        activeEl &&
        miniDock.contains(activeEl) &&
        (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT");
      if (typingInsideDock) return;

      const prevChatInp = document.getElementById("md-chat-inp");
      const savedDraft = prevChatInp ? prevChatInp.value : "";

      miniDock.classList.remove("hidden");

      const targetCode = runtime.dockTarget ? runtime.dockTarget.code : "";
      const targetRec = targetCode
        ? deskRecords.find((r) => r.code === targetCode && r.person.id !== me.id) || null
        : null;
      if (!targetRec && runtime.dockTarget) {
        runtime.dockTarget = null;
      }
      const targetPerson = targetRec ? targetRec.person : null;
      const targetShort = targetPerson ? shortNameOf(targetPerson) : "";

      const peersList = deskRecords.filter((r) => r.person.id !== me.id);
      const showAssign = Boolean(targetRec && me.role === "admin" && runtime.assignOpenForCode === targetRec.code);

      const voiceState =
        window.GDG_CLOUD && typeof window.GDG_CLOUD.getVoiceState === "function"
          ? window.GDG_CLOUD.getVoiceState()
          : { micOn: false, targetPersonId: "", needsAudioUnlock: false, activeSpeakers: [] };

      const micActive = Boolean(voiceState.micOn);
      const peersOnlineKey = peersList.map((r) => `${r.code}:${r.isOnline ? 1 : 0}`).join(",");
      const nextDockSig = [
        targetRec ? targetRec.code : "",
        showAssign ? "1" : "0",
        micActive ? "1" : "0",
        String(voiceState.connectedPeers || 0),
        voiceState.targetPersonId || "",
        voiceState.needsAudioUnlock ? "1" : "0",
        peersOnlineKey,
      ].join("|");

      if (!options.force && nextDockSig === lastBottomDockSig && miniDock.children.length > 0) {
        return;
      }
      lastBottomDockSig = nextDockSig;

      const peerHearBadge =
        micActive && voiceState.connectedPeers > 0 ? ` (${voiceState.connectedPeers} nghe)` : "";
      let micBtnLabel = targetPerson ? `Gọi ${targetShort}` : "Bật Mic";
      if (micActive) {
        if (voiceState.targetPersonId) {
          const calledRec = deskRecords.find((r) => r.person.id === voiceState.targetPersonId);
          micBtnLabel = `Đang gọi ${calledRec ? shortNameOf(calledRec.person) : ""}${peerHearBadge} · Tắt`;
        } else {
          micBtnLabel = `Mic phòng${peerHearBadge} · Tắt`;
        }
      }

      miniDock.innerHTML = `
        ${
          voiceState.needsAudioUnlock
            ? `<button type="button" id="md-unlock-audio" class="px-audio-unlock-banner">
                 <img src="assets/club/mail.png" alt="" class="px-art" style="height:14px;width:auto;" />
                 <span>Đồng đội đang bật Mic nói — Bấm để bật loa nghe ngay!</span>
               </button>`
            : ""
        }
        ${
          showAssign
            ? `<form id="md-assign-form" class="px-md-assign-pop">
                 <input id="md-task-title" type="text" required placeholder="Giao việc mới cho ${esc(targetShort)}..." />
                 <input id="md-task-due" type="date" aria-label="Hạn" />
                 <button type="submit" class="px-md-btn px-md-yellow">Giao ngay</button>
               </form>`
            : ""
        }
        <div class="px-md-bar ${targetRec ? "is-private-mode" : ""}">
          <!-- Room vs Private Colleague Selector -->
          <div class="px-md-target-wrap">
            <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:17px;width:auto;" />
            <select id="md-target-select" class="px-md-target-select" aria-label="Chọn người nhận chat">
              <option value="" ${!targetRec ? "selected" : ""}>Cả phòng</option>
              ${peersList
                .map(
                  (r) =>
                    `<option value="${esc(r.code)}" ${targetRec && targetRec.code === r.code ? "selected" : ""}>Chat riêng: ${esc(
                      shortNameOf(r.person)
                    )}${r.isOnline ? " (Online)" : ""}</option>`
                )
                .join("")}
            </select>
            ${
              targetRec
                ? `<button type="button" class="px-md-reset-room" id="md-btn-room-reset" title="Quay về chat cả phòng">× Cả phòng</button>`
                : ""
            }
          </div>

          <!-- Wave Greeting (Room-wide or Private) -->
          <button type="button" class="px-md-btn px-md-wave-btn" id="md-btn-wave" title="${
            targetRec ? `Chào ${esc(targetShort)}` : "Chào tất cả mọi người"
          }">
            <img src="assets/club/hello.png" alt="" class="px-art" style="height:14px;width:auto;" />
            <span>${targetRec ? `Chào ${esc(targetShort)}` : "Chào tất cả"}</span>
          </button>

          <!-- 4 Playful Club Pixel Actions (Zero Emojis!) -->
          <div class="px-md-actions-group" role="group" aria-label="Hành động vui">
            <button type="button" class="px-md-btn px-md-act" id="md-act-yay" title="Tung hoa chúc mừng">
              <img src="assets/club/hooray.png" alt="" class="px-art" style="height:14px;width:auto;" />
              <span>Tung hoa</span>
            </button>
            <button type="button" class="px-md-btn px-md-act" id="md-act-dance" title="Nhảy vui vẻ">
              <img src="assets/club/char_stand.png" alt="" class="px-art" style="height:14px;width:auto;" />
              <span>Nhảy</span>
            </button>
            <button type="button" class="px-md-btn px-md-act" id="md-act-tea" title="Mời trà & chill nhạc">
              <img src="assets/club/disk.png" alt="" class="px-art" style="height:14px;width:auto;" />
              <span>Mời trà</span>
            </button>
            <button type="button" class="px-md-btn px-md-act" id="md-act-rush" title="Cổ vũ chạy deadline">
              <img src="assets/club/sandglass.png" alt="" class="px-art" style="height:14px;width:auto;" />
              <span>Chạy ĐL</span>
            </button>
          </div>

          <!-- Quick Chat Form (Bubble shows ONLY message text, no name prefix!) -->
          <form id="md-chat-form" class="px-md-chat-inline">
            <input
              id="md-chat-inp"
              type="text"
              placeholder="${targetRec ? `Nhắn riêng ${esc(targetShort)}...` : "Nhắn cả phòng..."}"
              autocomplete="off"
            />
            <button type="submit" class="px-md-send">Gửi</button>
          </form>

          <!-- Live WebRTC Voice Mic Button + Real-Time Volume Meter -->
          <button
            type="button"
            class="px-md-btn px-md-mic ${micActive ? "is-live" : ""}"
            id="md-btn-mic"
            title="${micActive ? "Bấm để tắt Micro" : "Bật Micro nói chuyện trực tiếp để trao đổi / giao việc"}"
          >
            <svg width="12" height="13" viewBox="0 0 12 14" fill="none" aria-hidden="true">
              <rect x="4" y="1" width="4" height="7" rx="2" fill="currentColor"/>
              <path d="M2 6.5C2 8.7 3.8 10.5 6 10.5C8.2 10.5 10 8.7 10 6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
              <path d="M6 10.6V13M3.8 13H8.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            ${
              micActive
                ? `<span class="px-mic-meter" aria-hidden="true"><i id="md-mic-meter-fill" style="height:28%;"></i></span>`
                : ""
            }
            <span>${esc(micBtnLabel)}</span>
          </button>

          ${
            targetRec && me.role === "admin"
              ? `<button type="button" class="px-md-btn px-md-yellow" id="md-btn-assign">
                   <img src="assets/club/doc2.png" alt="" class="px-art" style="height:13px;width:auto;" />
                   <span>+ Giao</span>
                 </button>`
              : ""
          }
        </div>
      `;

      const chatInp = document.getElementById("md-chat-inp");
      if (chatInp && savedDraft) {
        chatInp.value = savedDraft;
      }
      if (chatInp && options.focusChat) {
        chatInp.focus();
      }

      const unlockBtn = document.getElementById("md-unlock-audio");
      if (unlockBtn) {
        unlockBtn.onclick = () => {
          if (window.GDG_CLOUD && window.GDG_CLOUD.unlockBlockedAudio) {
            window.GDG_CLOUD.unlockBlockedAudio();
          }
          renderBottomDock({ force: true });
        };
      }

      const targetSel = document.getElementById("md-target-select");
      if (targetSel) {
        targetSel.onchange = () => {
          const pickedCode = targetSel.value;
          if (!pickedCode) {
            clearDockTarget();
          } else {
            runtime.dockTarget = { code: pickedCode };
            runtime.assignOpenForCode = null;
            renderBottomDock({ force: true, focusChat: true });
          }
        };
      }

      const resetRoomBtn = document.getElementById("md-btn-room-reset");
      if (resetRoomBtn) {
        resetRoomBtn.onclick = clearDockTarget;
      }

      const btnWave = document.getElementById("md-btn-wave");
      if (btnWave) {
        btnWave.onclick = () => {
          const waveTxt = targetPerson ? `Chào ${targetShort} nha!` : "Chào cả phòng nha!";
          emitMyActionOrChat(waveTxt, "hello", 1250, targetPerson);
        };
      }

      const actYay = document.getElementById("md-act-yay");
      if (actYay) {
        actYay.onclick = () => {
          const txt = targetPerson ? `Tung hoa cho ${targetShort} nè!` : "Tung hoa chúc mừng nè!";
          emitMyActionOrChat(txt, "hooray", 1450, targetPerson);
        };
      }

      const actDance = document.getElementById("md-act-dance");
      if (actDance) {
        actDance.onclick = () => {
          const txt = targetPerson ? `Quẩy lên nào ${targetShort} ơi!` : "Quẩy lên anh em GDG ơi!";
          if (runtime.meAtOwnDesk) {
            runtime.meAtOwnDesk = false;
            runtime.meGx = myRecord.gx;
            runtime.meGy = myRecord.gy + 0.68;
          }
          emitMyActionOrChat(txt, "dance", 2300, targetPerson);
        };
      }

      const actTea = document.getElementById("md-act-tea");
      if (actTea) {
        actTea.onclick = () => {
          const txt = targetPerson ? `Mời ${targetShort} tách trà chiều nha!` : "Mời cả phòng tách trà tỉnh táo nha!";
          emitMyActionOrChat(txt, "hello", 1400, targetPerson);
        };
      }

      const actRush = document.getElementById("md-act-rush");
      if (actRush) {
        actRush.onclick = () => {
          const txt = targetPerson ? `Cùng chạy deadline nào ${targetShort}!` : "Tập trung chạy deadline cháy máy nào!";
          emitMyActionOrChat(txt, "hooray", 1500, targetPerson);
        };
      }

      const chatForm = document.getElementById("md-chat-form");
      if (chatForm) {
        chatForm.onsubmit = (e) => {
          e.preventDefault();
          const inp = document.getElementById("md-chat-inp");
          const msg = inp ? inp.value.trim() : "";
          if (!msg) return;
          inp.value = "";
          emitMyActionOrChat(msg, runtime.mePose === "sit" ? "sit" : "hello", 1100, targetPerson);
          inp.focus();
        };
      }

      const btnMic = document.getElementById("md-btn-mic");
      if (btnMic) {
        btnMic.onclick = async () => {
          if (!window.GDG_CLOUD || typeof window.GDG_CLOUD.toggleVoiceMic !== "function") return;
          if (micActive) {
            window.GDG_CLOUD.stopVoiceMic();
            if (ctx.showToast) ctx.showToast("Đã tắt Micro.");
            renderBottomDock({ force: true });
            return;
          }
          const res = await window.GDG_CLOUD.toggleVoiceMic(
            me.id,
            shortNameOf(me),
            targetPerson ? targetPerson.id : ""
          );
          if (!res || !res.ok) {
            if (ctx.showToast) ctx.showToast((res && res.message) || "Chưa bật được Micro.");
          } else if (ctx.showToast) {
            ctx.showToast(
              targetPerson
                ? `Đang bật Mic gọi trực tiếp ${targetShort} (người online sẽ nghe thấy giọng bạn)!`
                : "Đang bật Mic nói với cả phòng!"
            );
          }
          renderBottomDock({ force: true });
        };
      }

      const btnAssign = document.getElementById("md-btn-assign");
      if (btnAssign && targetRec) {
        btnAssign.onclick = () => {
          runtime.assignOpenForCode = runtime.assignOpenForCode === targetRec.code ? null : targetRec.code;
          renderBottomDock({ force: true });
          const ttl = document.getElementById("md-task-title");
          if (ttl) ttl.focus();
        };
      }

      const assignForm = document.getElementById("md-assign-form");
      if (assignForm && targetRec) {
        assignForm.onsubmit = (e) => {
          e.preventDefault();
          const title = document.getElementById("md-task-title").value.trim();
          const due = document.getElementById("md-task-due").value;
          if (!title) return;
          const teamCode = ["HR", "PR", "Event"].includes(targetRec.person.team) ? targetRec.person.team : "Event";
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
            assignees: [targetRec.person.id],
            owner: targetRec.person.id,
            support: "",
            detail: "",
            progress: {},
            lastNudgedAt: new Date().toISOString(),
          };
          ctx.pushUndo(`Đã giao "${title}" cho ${shortNameOf(targetRec.person)}`);
          state.tasks.unshift(newTask);
          if (targetRec.person.id !== me.id) {
            state.notifications.unshift({
              id: "nt-assign-" + Date.now(),
              recipientId: targetRec.person.id,
              recipientEmail: targetRec.person.email || "",
              senderId: me.id,
              senderName: me.name,
              senderTitle: me.title || "Trưởng ban Operation",
              taskId: newTask.id,
              taskTitle: title,
              message: `${shortNameOf(me)} vừa giao bạn công việc mới: "${title}"${due ? ` (Hạn ${ctx.formatShortDateVN(due)})` : ""}`,
              createdAt: new Date().toISOString(),
              read: false,
              emailSentVia: "Giao tại bàn GDG-HUST",
            });
          }
          ctx.saveState();
          deskRecords = buildDeskRecords(state, me);
          runtime.assignOpenForCode = null;
          emitMyActionOrChat(`Đã gửi việc "${title}" vào thư nhé!`, "hello", 1300, targetRec.person);
          renderBottomDock({ force: true });
        };
      }
    }

    // ========================================================================
    // SINGLE-PURPOSE OVERLAYS:
    //   1) `calendar` -> Club Illustrated Pixel Release Calendar (Image 1!)
    //   2) `note`     -> Cute Personalized Club Pixel Note Window (0 Emojis!)
    //   3) `cat_game` -> Chrome-Dino Style Cat Chase Runner Mini-Game!
    // ========================================================================
    function closeOverlay() {
      if (runtime.gameCleanup) {
        runtime.gameCleanup();
        runtime.gameCleanup = null;
      }
      runtime.activeOverlay = null;
      boardOverlay.classList.add("hidden");
      boardOverlay.innerHTML = "";
    }

    function openOverlay(mode) {
      if (runtime.gameCleanup) {
        runtime.gameCleanup();
        runtime.gameCleanup = null;
      }
      runtime.activeOverlay = mode;
      boardOverlay.classList.remove("hidden");
      if (mode === "calendar") renderClubReleaseCalendar();
      else if (mode === "note") renderClubPixelNote();
      else if (mode === "cat_game") renderCatChaseMiniGame();
    }

    // 1. CLUB-THEMED ILLUSTRATED PIXEL RELEASE CALENDAR (Inspired by NANATOUR Poster + Club Pixel Kit!)
    function renderClubReleaseCalendar() {
      const { calYear, calMonth } = runtime;
      const firstDay = new Date(calYear, calMonth, 1);
      const startSun = firstDay.getDay(); // SUN = 0 .. SAT = 6 (matches Reference Image 1!)
      const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

      const ymPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
      const eventsByDay = {};
      (state.events || []).forEach((ev) => {
        if (!ev.date || !ev.date.startsWith(ymPrefix)) return;
        const dNum = Number(ev.date.slice(8, 10));
        if (!eventsByDay[dNum]) eventsByDay[dNum] = [];
        eventsByDay[dNum].push(ev);
      });

      // Decorative Club Pixel Stickers placed into quiet non-event cells (just like NANATOUR poster!)
      const cellStickers = {
        2: "assets/club/c7-yellow.png",
        5: "assets/club/disk.png",
        9: "assets/club/b1-blue.png",
        13: "assets/club/computer.png",
        17: "assets/club/library-green.png",
        21: "assets/club/mail.png",
        25: "assets/club/sandglass2.png",
        28: "assets/club/cat.png",
      };

      const totalCells = Math.ceil((startSun + daysInMonth) / 7) * 7;
      let cellsHtml = "";
      for (let c = 0; c < totalCells; c++) {
        const dayNum = c - startSun + 1;
        if (dayNum < 1 || dayNum > daysInMonth) {
          cellsHtml += `<div class="rc-cell is-out">${
            c === 0
              ? `<span class="rc-big-month-num">${calMonth + 1}</span>`
              : ""
          }</div>`;
        } else {
          const dayEvs = eventsByDay[dayNum] || [];
          const hasEv = dayEvs.length > 0;
          const firstEv = dayEvs[0];
          const fillTone = hasEv
            ? firstEv.status === "Hoàn thành"
              ? "rc-ev-green"
              : dayNum % 2 === 0
              ? "rc-ev-red"
              : "rc-ev-blue"
            : "";
          const decoSrc = !hasEv && cellStickers[dayNum] ? cellStickers[dayNum] : "";

          cellsHtml += `
            <div class="rc-cell ${fillTone}" ${hasEv ? `data-open-ev="${esc(firstEv.id)}"` : ""}>
              <span class="rc-day-num">${dayNum}</span>
              ${
                hasEv
                  ? dayEvs
                      .map(
                        (ev) => `
                        <div class="rc-ev-ring">${esc(ev.name)}</div>
                      `
                      )
                      .join("")
                  : decoSrc
                  ? `<img src="${decoSrc}" alt="" class="px-art rc-cell-sticker" aria-hidden="true" />`
                  : ""
              }
            </div>
          `;
        }
      }

      const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

      boardOverlay.innerHTML = `
        <div class="px-board-backdrop" id="px-ov-bg"></div>
        <div class="rc-poster-card">
          <button type="button" class="rc-close-x" id="px-ov-close" aria-label="Đóng">X</button>

          <!-- Illustrated Club Poster Header (Matches Reference Image 1!) -->
          <div class="rc-poster-head">
            <div>
              <div class="rc-kicker-row">
                <img src="assets/brand.svg" alt="GDG-HUST" style="height:24px;width:auto;" />
              </div>
              <div class="rc-big-headline">
                <span class="rc-hl-pink">GDG-HUST</span>
                <span class="rc-hl-band">EVENT CALENDAR · T${calMonth + 1}/${calYear}</span>
              </div>
              <div class="rc-month-switcher">
                <button type="button" class="rc-m-btn" id="rc-prev-m">‹ Tháng trước</button>
                <button type="button" class="rc-m-btn" id="rc-next-m">Tháng sau ›</button>
              </div>
            </div>

            <!-- Club Pixel Art Diorama Collage in Top-Right Corner -->
            <div class="rc-diorama" aria-hidden="true">
              <img src="assets/club/cloud1.png" alt="" class="px-art" style="height:20px;align-self:flex-end;" />
              <div style="display:flex;align-items:flex-end;gap:8px;">
                <img src="assets/club/b1-blue.png" alt="" class="px-art" style="height:48px;" />
                <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:44px;" />
                <img src="assets/club/cat.png" alt="" class="px-art" style="height:30px;" />
              </div>
            </div>
          </div>

          <!-- Weekday Pills Row -->
          <div class="rc-weekdays-row">
            ${weekdays
              .map(
                (w, idx) =>
                  `<span class="rc-wd-pill ${idx === 0 ? "is-sun" : idx === 6 ? "is-sat" : ""}">${w}</span>`
              )
              .join("")}
          </div>

          <!-- Illustrated Blue-Grid Calendar Body -->
          <div class="rc-grid">
            ${cellsHtml}
          </div>
        </div>
      `;

      document.getElementById("px-ov-bg").onclick = closeOverlay;
      document.getElementById("px-ov-close").onclick = closeOverlay;
      document.getElementById("rc-prev-m").onclick = () => {
        runtime.calMonth--;
        if (runtime.calMonth < 0) {
          runtime.calMonth = 11;
          runtime.calYear--;
        }
        renderClubReleaseCalendar();
      };
      document.getElementById("rc-next-m").onclick = () => {
        runtime.calMonth++;
        if (runtime.calMonth > 11) {
          runtime.calMonth = 0;
          runtime.calYear++;
        }
        renderClubReleaseCalendar();
      };
      boardOverlay.querySelectorAll("[data-open-ev]").forEach((cell) => {
        cell.onclick = () => {
          const eid = cell.dataset.openEv;
          closeOverlay();
          window.location.hash = `#event/${eid}/overview`;
        };
      });
    }

    // 2. CUTE PERSONALIZED CLUB PIXEL NOTE WINDOW (`BẢNG VIỆC & THÔNG BÁO` — 0 Emojis, 0 Helper Text!)
    function renderClubPixelNote() {
      const zk = getZoneKey(me);
      const pal = ZONE_PALETTES[zk] || ZONE_PALETTES.Event;
      const myTasks = getTasksForPerson(state, me);
      const visibleTasks =
        me.role === "admin"
          ? (state.tasks || []).filter(isOpenTask).slice(0, 8)
          : myTasks.slice(0, 8);

      boardOverlay.innerHTML = `
        <div class="px-board-backdrop" id="px-ov-bg"></div>
        <div class="px-note-win" style="--note-head:${pal.noteHeader};--note-accent:${pal.accentHex};">
          <!-- Pixel OS Tab Header -->
          <div class="px-note-titlebar">
            <div class="px-note-tab">
              <img src="assets/club/files.png" alt="" class="px-art" style="height:16px;width:auto;" />
              <span>NOTE · ${esc(shortNameOf(me).toUpperCase())}</span>
            </div>
            <div class="px-win-squares" aria-hidden="true">
              <i style="background:#428EFF"></i>
              <i style="background:#FF5145"></i>
              <i style="background:#FFBB00"></i>
              <i style="background:#3EBC5C"></i>
            </div>
            <button type="button" class="px-win-x" id="px-ov-close" aria-label="Đóng">X</button>
          </div>

          <div class="px-note-body">
            <!-- Decorative Club Pixel Stickers -->
            <div class="px-note-deco-strip">
              <div style="display:flex;align-items:center;gap:8px;">
                <img src="assets/club/doc.png" alt="" class="px-art" style="height:22px;" />
                <strong style="font-size:16px;">Bảng Việc (${visibleTasks.length})</strong>
              </div>
              <div style="display:flex;align-items:center;gap:6px;" aria-hidden="true">
                <img src="assets/club/disk.png" alt="" class="px-art" style="height:20px;" />
                <img src="assets/club/sandglass.png" alt="" class="px-art" style="height:20px;" />
                <img src="assets/club/mouse.png" alt="" class="px-art" style="height:20px;" />
              </div>
            </div>

            <form id="px-note-add-form" class="px-note-add-row">
              <input id="px-note-inp" type="text" required placeholder="+ Thêm đầu việc mới..." />
              <button type="submit" class="px-note-submit">
                <img src="assets/club/hand_cursor.png" alt="" class="px-art" style="height:14px;" />
                <span>Ghim</span>
              </button>
            </form>

            <div class="px-note-list">
              ${
                visibleTasks.length === 0
                  ? `<div class="px-note-empty">
                       <img src="assets/club/hooray.png" alt="" class="px-art" style="height:28px;" />
                       <span>Đã hoàn thành hết đầu việc!</span>
                     </div>`
                  : visibleTasks
                      .map((t) => {
                        const st =
                          me.role === "member" && t.progress && t.progress[me.id]
                            ? t.progress[me.id]
                            : t.status;
                        const icoSrc =
                          st === "Đang làm"
                            ? "assets/club/sandglass2.png"
                            : st === "Bị chặn"
                            ? "assets/club/map.png"
                            : "assets/club/doc2.png";
                        const tPal = ZONE_PALETTES[t.team] || ZONE_PALETTES.Event;
                        const assigneeText =
                          t.audience === "team"
                            ? `Cả mảng ${t.team}`
                            : getAssignees(t)
                                .map((pid) => (state.people || []).find((p) => p.id === pid))
                                .filter(Boolean)
                                .map((p) => shortNameOf(p))
                                .join(", ");
                        return `
                          <div class="px-note-card" style="border-left:4px solid ${tPal.accentHex};">
                            <img src="${icoSrc}" alt="" class="px-art" style="height:20px;width:auto;flex-shrink:0;" />
                            <div class="px-note-card-main">
                              <div class="px-note-card-title">${esc(t.title)}</div>
                              <div class="px-note-card-sub">
                                <span class="badge ${tPal.badgeCls}">${esc(t.team)}</span>
                                ${assigneeText ? `<span>· ${esc(assigneeText)}</span>` : ""}
                                ${t.due ? `<span>· ${esc(ctx.formatShortDateVN(t.due))}</span>` : ""}
                                ${
                                  t.docUrl
                                    ? `<a href="${esc(t.docUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-doc" style="margin-left:4px;">Mở file ↗</a>`
                                    : ""
                                }
                              </div>
                            </div>
                            <button type="button" class="px-note-st-btn ${st === "Đang làm" ? "is-doing" : ""}" data-cycle-tid="${esc(t.id)}">
                              ${esc(st)}
                            </button>
                            ${
                              me.role === "admin"
                                ? `<button type="button" class="px-note-del-btn" data-del-tid="${esc(t.id)}" title="Xóa đầu việc này">×</button>`
                                : ""
                            }
                          </div>
                        `;
                      })
                      .join("")
              }
            </div>
          </div>
        </div>
      `;

      document.getElementById("px-ov-bg").onclick = closeOverlay;
      document.getElementById("px-ov-close").onclick = closeOverlay;

      boardOverlay.querySelectorAll("[data-del-tid]").forEach((delBtn) => {
        delBtn.onclick = (e) => {
          e.stopPropagation();
          const tid = delBtn.dataset.delTid;
          const idx = (state.tasks || []).findIndex((t) => t.id === tid);
          if (idx < 0) return;
          const removed = state.tasks[idx];
          ctx.pushUndo(`Đã xóa việc "${removed.title}"`);
          state.tasks.splice(idx, 1);
          state.notifications = (state.notifications || []).filter((n) => n.taskId !== tid);
          ctx.saveState(`Đã xóa việc "${removed.title}"`);
          deskRecords = buildDeskRecords(state, me);
          renderClubPixelNote();
        };
      });

      document.getElementById("px-note-add-form").onsubmit = (e) => {
        e.preventDefault();
        const title = document.getElementById("px-note-inp").value.trim();
        if (!title) return;
        const teamCode = ["HR", "PR", "Event"].includes(me.team) ? me.team : "Event";
        const nextNum =
          state.tasks.reduce((mx, item) => {
            const m = /^t(\d+)$/.exec(item.id);
            return m ? Math.max(mx, Number(m[1])) : mx;
          }, 0) + 1;
        ctx.pushUndo(`Đã thêm "${title}"`);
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
        renderClubPixelNote();
      };

      boardOverlay.querySelectorAll("[data-cycle-tid]").forEach((btn) => {
        btn.onclick = () => {
          const task = (state.tasks || []).find((t) => t.id === btn.dataset.cycleTid);
          if (!task) return;
          const cur =
            me.role === "member" && task.progress && task.progress[me.id]
              ? task.progress[me.id]
              : task.status;
          const next =
            cur === "Chưa bắt đầu" ? "Đang làm" : cur === "Đang làm" ? "Hoàn thành" : "Chưa bắt đầu";
          ctx.pushUndo(`Đã chuyển "${task.title}" → ${next}`);
          if (me.role === "member" && (task.audience === "team" || getAssignees(task).length > 1)) {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = next;
          } else {
            task.status = next;
          }
          ctx.saveState();
          deskRecords = buildDeskRecords(state, me);
          renderClubPixelNote();
        };
      });
    }

    // 3. PLAYABLE CHROME-DINO STYLE MINI-GAME + LIVE MEMBER LEADERBOARD!
    function renderCatChaseMiniGame() {
      const zk = getZoneKey(me);
      if (!state.gameLeaderboard) {
        state.gameLeaderboard = {
          "NS-10": { score: 128, updatedAt: "2026-11-28T04:00:00Z" },
          "NS-19": { score: 104, updatedAt: "2026-11-28T04:05:00Z" },
          "NS-23": { score: 86, updatedAt: "2026-11-28T04:10:00Z" },
          "NS-02": { score: 75, updatedAt: "2026-11-28T04:12:00Z" },
          "NS-11": { score: 52, updatedAt: "2026-11-28T04:15:00Z" },
          "NS-14": { score: 41, updatedAt: "2026-11-28T04:18:00Z" },
        };
      }

      boardOverlay.innerHTML = `
        <div class="px-board-backdrop" id="px-ov-bg"></div>
        <div class="px-game-win px-game-with-lb">
          <div class="px-note-titlebar" style="background:#FFE078;">
            <div class="px-note-tab" style="background:#FFFFFF;">
              <img src="assets/club/cat.png" alt="" class="px-art" style="height:17px;width:auto;" />
              <span>GDG-HUST RUN · MÈO ĐUỔI DEADLINE</span>
            </div>
            <div class="px-win-squares" aria-hidden="true">
              <i style="background:#428EFF"></i>
              <i style="background:#FF5145"></i>
              <i style="background:#FFBB00"></i>
              <i style="background:#3EBC5C"></i>
            </div>
            <button type="button" class="px-win-x" id="px-ov-close" aria-label="Đóng">X</button>
          </div>

          <div class="px-game-cabinet">
            <!-- Left: Playable Pixel Runner Stage -->
            <div class="px-game-stage">
              <canvas id="px-dino-canvas" width="600" height="236" class="px-dino-canvas"></canvas>
              <div class="px-game-bar">
                <span><strong>Space / ↑</strong> nhảy · <strong>↓</strong> cúi né chim</span>
                <span id="px-my-best-pill" class="px-best-pill"></span>
                <button type="button" class="px-md-btn px-md-yellow" id="px-game-restart">Chơi lại</button>
              </div>
            </div>

            <!-- Right: Club Member Leaderboard -->
            <aside class="px-lb-panel" aria-label="Bảng xếp hạng thành viên">
              <div class="px-lb-head">
                <div style="display:flex;align-items:center;gap:6px;">
                  <img src="assets/club/hooray.png" alt="" class="px-art" style="height:16px;width:auto;" />
                  <strong>BẢNG XẾP HẠNG CLB</strong>
                </div>
                <img src="assets/club/disk.png" alt="" class="px-art" style="height:17px;width:auto;" />
              </div>
              <div id="px-lb-list" class="px-lb-list"></div>
            </aside>
          </div>
        </div>
      `;

      document.getElementById("px-ov-bg").onclick = closeOverlay;
      document.getElementById("px-ov-close").onclick = closeOverlay;

      const gc = document.getElementById("px-dino-canvas");
      const gg = gc.getContext("2d");
      const lbListEl = document.getElementById("px-lb-list");
      const myBestPillEl = document.getElementById("px-my-best-pill");
      const GROUND_Y = 196;

      let gameRaf = null;
      let score = 0;
      const BASE_SPEED = 3.2; // Gentle slow start!
      let speed = BASE_SPEED;
      let gameOver = false;
      let brokeRecordThisRun = false;
      let tick = 0;
      let lastRenderedBest = -1;
      let isDucking = false;

      function getSortedLeaderboard() {
        const activePeople = (state.people || []).filter((p) => p.active);
        const rows = activePeople.map((p) => {
          const entry = state.gameLeaderboard[p.id];
          const sc = entry && typeof entry.score === "number" ? entry.score : 0;
          return { person: p, score: sc };
        });
        rows.sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (a.person.id === me.id) return -1;
          if (b.person.id === me.id) return 1;
          return a.person.name.localeCompare(b.person.name, "vi");
        });
        return rows;
      }

      function renderLeaderboardDom() {
        const rows = getSortedLeaderboard();
        const topClubScore = rows.length ? rows[0].score : 0;
        runtime.hiScore = Math.max(runtime.hiScore, topClubScore);

        const myIdx = rows.findIndex((r) => r.person.id === me.id);
        const myBest = myIdx >= 0 ? rows[myIdx].score : 0;
        if (myBestPillEl) {
          myBestPillEl.textContent = `Hạng #${myIdx + 1} · Kỷ lục: ${String(myBest).padStart(4, "0")}`;
        }

        if (!lbListEl) return;
        lbListEl.innerHTML = rows
          .map((row, idx) => {
            const rank = idx + 1;
            const isMe = row.person.id === me.id;
            const pZone = getZoneKey(row.person);
            const pPal = ZONE_PALETTES[pZone] || ZONE_PALETTES.Event;
            const rankCls =
              rank === 1
                ? "rk-gold"
                : rank === 2
                ? "rk-silver"
                : rank === 3
                ? "rk-bronze"
                : "";

            return `
              <div class="px-lb-row ${isMe ? "is-me" : ""}">
                <span class="px-lb-rank ${rankCls}">#${rank}</span>
                <div class="px-lb-ava">${renderPixelCharacterSvg(row.person, 24)}</div>
                <div class="px-lb-info">
                  <div class="px-lb-name">
                    <i class="px-lb-dot" style="background:${pPal.accentHex};"></i>
                    <span>${esc(shortNameOf(row.person))}</span>
                    ${isMe ? `<span class="px-lb-me-tag">BẠN</span>` : ""}
                  </div>
                </div>
                <span class="px-lb-score">${String(row.score).padStart(5, "0")}</span>
              </div>
            `;
          })
          .join("");
      }

      function syncMyBestScore(currentIntScore, persistNow) {
        const prevEntry = state.gameLeaderboard[me.id];
        const prevBest = prevEntry ? prevEntry.score : 0;
        if (currentIntScore > prevBest) {
          brokeRecordThisRun = true;
          state.gameLeaderboard[me.id] = {
            score: currentIntScore,
            updatedAt: new Date().toISOString(),
          };
          if (currentIntScore > runtime.hiScore) runtime.hiScore = currentIntScore;
          if (persistNow || currentIntScore - lastRenderedBest >= 5) {
            lastRenderedBest = currentIntScore;
            ctx.saveState();
            renderLeaderboardDom();
          }
        } else if (persistNow && brokeRecordThisRun) {
          ctx.saveState();
          renderLeaderboardDom();
        }
      }

      renderLeaderboardDom();

      const player = { x: 138, y: GROUND_Y, vy: 0, jumps: 0 };
      const catXBase = 42;
      let obstacles = [];
      let nextSpawn = 55;
      const clouds = [
        { x: 110, y: 34, img: imgBank.cloud1 },
        { x: 390, y: 50, img: imgBank.cloud2 },
      ];
      const buildings = [
        { x: 220, img: imgBank.b1, w: 64, h: 42 },
        { x: 500, img: imgBank.c7, w: 72, h: 36 },
      ];

      function resetGame() {
        score = 0;
        speed = BASE_SPEED;
        gameOver = false;
        brokeRecordThisRun = false;
        isDucking = false;
        tick = 0;
        lastRenderedBest = -1;
        player.y = GROUND_Y;
        player.vy = 0;
        player.jumps = 0;
        obstacles = [];
        nextSpawn = 58;
      }

      function doJump() {
        if (gameOver) {
          resetGame();
          return;
        }
        if (player.jumps < 2) {
          isDucking = false;
          player.vy = -10.6;
          player.jumps++;
        }
      }

      const onGameKey = (e) => {
        if (e.code === "Space" || e.code === "ArrowUp" || e.key === "w" || e.key === "W") {
          e.preventDefault();
          doJump();
        } else if (e.code === "ArrowDown" || e.key === "s" || e.key === "S") {
          e.preventDefault();
          isDucking = true;
          if (player.y < GROUND_Y) player.vy += 3.5;
        }
      };
      const onGameKeyUp = (e) => {
        if (e.code === "ArrowDown" || e.key === "s" || e.key === "S") {
          isDucking = false;
        }
      };
      window.addEventListener("keydown", onGameKey);
      window.addEventListener("keyup", onGameKeyUp);
      gc.addEventListener("pointerdown", doJump);
      document.getElementById("px-game-restart").onclick = resetGame;

      const obstacleBank = [
        { img: imgBank.sand, w: 25, h: 32 },
        { img: imgBank.files, w: 30, h: 28 },
        { img: imgBank.trash, w: 26, h: 32 },
        { img: imgBank.pc, w: 32, h: 28 },
      ];

      // Crisp 2-Frame Flapping Pixel Bird Renderer!
      function drawPixelBird(bx, by, flapUp) {
        gg.save();
        gg.translate(Math.round(bx), Math.round(by));
        // Pixel beak (left-pointing)
        gg.fillStyle = "#FFBB00";
        gg.fillRect(0, 8, 6, 4);
        // Head & body
        gg.fillStyle = "#1E5ED6";
        gg.fillRect(6, 5, 10, 9);
        gg.fillRect(14, 7, 13, 9);
        // Tail feathers
        gg.fillStyle = "#FF5145";
        gg.fillRect(27, 6, 5, 4);
        gg.fillRect(27, 12, 4, 3);
        // Eye
        gg.fillStyle = "#FFFFFF";
        gg.fillRect(8, 7, 3, 3);
        gg.fillStyle = "#18191C";
        gg.fillRect(8, 7, 1.5, 2);
        // Flapping pixel wing (up vs down!)
        gg.fillStyle = "#18191C";
        if (flapUp) {
          gg.fillRect(14, 0, 9, 7);
          gg.fillStyle = "#6BA5FF";
          gg.fillRect(15, 1, 7, 5);
        } else {
          gg.fillRect(14, 14, 9, 7);
          gg.fillStyle = "#6BA5FF";
          gg.fillRect(15, 15, 7, 5);
        }
        gg.restore();
      }

      function stepGame() {
        if (!document.body.contains(gc)) return;
        gameRaf = requestAnimationFrame(stepGame);
        gg.imageSmoothingEnabled = false;
        gg.clearRect(0, 0, gc.width, gc.height);

        gg.fillStyle = "#FCF8EE";
        gg.fillRect(0, 0, gc.width, gc.height);

        clouds.forEach((cl) => {
          if (!gameOver) cl.x -= speed * 0.22;
          if (cl.x < -80) cl.x = gc.width + 40;
          if (cl.img && cl.img.complete && cl.img.naturalWidth) {
            gg.drawImage(cl.img, cl.x, cl.y, 58, 22);
          }
        });

        gg.globalAlpha = 0.35;
        buildings.forEach((b) => {
          if (!gameOver) b.x -= speed * 0.45;
          if (b.x < -100) b.x = gc.width + 60;
          if (b.img && b.img.complete && b.img.naturalWidth) {
            gg.drawImage(b.img, b.x, GROUND_Y - b.h, b.w, b.h);
          }
        });
        gg.globalAlpha = 1;

        gg.fillStyle = "#24272D";
        gg.fillRect(0, GROUND_Y, gc.width, 2.5);
        for (let gx = -((tick * Math.round(speed)) % 28); gx < gc.width; gx += 28) {
          gg.fillStyle = "#C5B99F";
          gg.fillRect(gx, GROUND_Y + 7, 12, 2);
        }

        if (!gameOver) {
          tick++;
          // Score ticks gently at slow speed, faster as speed ramps up!
          score += 0.08 + speed * 0.022;
          const intSc = Math.floor(score);
          syncMyBestScore(intSc, false);

          // Progressive Slow-to-Fast Difficulty Curve: 3.2 -> 11.8!
          speed = Math.min(11.8, BASE_SPEED + score * 0.026 + Math.pow(score / 115, 1.3));

          player.y += player.vy;
          player.vy += 0.6;
          if (player.y >= GROUND_Y) {
            player.y = GROUND_Y;
            player.vy = 0;
            player.jumps = 0;
          }

          nextSpawn--;
          if (nextSpawn <= 0) {
            // Spawn Flying Pixel Birds starting from score >= 14 (more frequent as score grows!)
            const birdChance = score < 14 ? 0.15 : Math.min(0.46, 0.24 + score * 0.0018);
            if (Math.random() < birdChance) {
              const birdAltitudes = [GROUND_Y - 28, GROUND_Y - 52, GROUND_Y - 82];
              const by = birdAltitudes[Math.floor(Math.random() * birdAltitudes.length)];
              obstacles.push({
                kind: "bird",
                x: gc.width + 24,
                y: by,
                w: 32,
                h: 20,
                speedBoost: 1.16,
              });
            } else {
              const pick = obstacleBank[Math.floor(Math.random() * obstacleBank.length)];
              obstacles.push({
                kind: "ground",
                x: gc.width + 20,
                y: GROUND_Y - pick.h,
                w: pick.w,
                h: pick.h,
                img: pick.img,
                speedBoost: 1,
              });
            }
            const minGap = Math.max(28, Math.round(74 - speed * 4.2));
            nextSpawn = minGap + Math.floor(Math.random() * 38);
          }

          obstacles.forEach((ob) => {
            ob.x -= speed * (ob.speedBoost || 1);
          });
          obstacles = obstacles.filter((ob) => ob.x > -60);

          const charHeight = isDucking && player.y >= GROUND_Y ? 36 : 54;
          const px1 = player.x + 11;
          const px2 = player.x + 33;
          const py1 = player.y - charHeight + 6;
          const py2 = player.y - 4;

          for (const ob of obstacles) {
            const ox1 = ob.x + 4;
            const ox2 = ob.x + ob.w - 4;
            const oy1 = ob.y + 3;
            const oy2 = ob.y + ob.h - 2;
            if (px2 > ox1 && px1 < ox2 && py2 > oy1 && py1 < oy2) {
              gameOver = true;
              syncMyBestScore(Math.floor(score), true);
              break;
            }
          }
        }

        obstacles.forEach((ob) => {
          if (ob.kind === "bird") {
            drawPixelBird(ob.x, ob.y, Math.floor(tick / 8) % 2 === 0);
          } else if (ob.img && ob.img.complete && ob.img.naturalWidth) {
            gg.drawImage(ob.img, ob.x, ob.y, ob.w, ob.h);
          } else {
            gg.fillStyle = "#FF5145";
            gg.fillRect(ob.x, ob.y, ob.w, ob.h);
          }
        });

        const myFrames = buildDepartmentFrames(zk, imgBank);
        if (myFrames) {
          const sp =
            player.y < GROUND_Y
              ? myFrames.hooray
              : Math.floor(tick / 6) % 2 === 0
              ? myFrames.walk1
              : myFrames.walk2;
          const drawH = isDucking && player.y >= GROUND_Y ? 42 : 62;
          const drawW = isDucking && player.y >= GROUND_Y ? 50 : 46;
          gg.drawImage(sp, player.x, player.y - drawH + 2, drawW, drawH);
        }

        const catHop = gameOver ? 0 : Math.abs(Math.sin(tick * 0.24)) * -9;
        const catX = gameOver ? player.x - 28 : catXBase + Math.sin(tick * 0.05) * 6;
        if (imgBank.cat && imgBank.cat.complete && imgBank.cat.naturalWidth) {
          gg.drawImage(imgBank.cat, catX, GROUND_Y - 36 + catHop, 40, 36);
        }

        gg.fillStyle = "#18191C";
        gg.font = "900 12.5px monospace";
        gg.textAlign = "right";
        const spdMult = (speed / BASE_SPEED).toFixed(1);
        const topStr = String(runtime.hiScore).padStart(5, "0");
        const scStr = String(Math.floor(score)).padStart(5, "0");
        gg.fillText(`SPD ${spdMult}x   TOP ${topStr}   ${scStr}`, gc.width - 14, 24);

        if (brokeRecordThisRun && !gameOver) {
          gg.fillStyle = "#168039";
          gg.font = "800 11px 'Google Sans', sans-serif";
          gg.textAlign = "left";
          gg.fillText("★ KỶ LỤC CÁ NHÂN MỚI!", 14, 24);
        }

        if (gameOver) {
          gg.fillStyle = "rgba(255, 253, 248, 0.94)";
          gg.strokeStyle = "#18191C";
          gg.lineWidth = 2;
          gg.beginPath();
          gg.roundRect(gc.width / 2 - 150, 62, 300, 76, 8);
          gg.fill();
          gg.stroke();

          gg.fillStyle = "#E0241A";
          gg.font = "900 15px 'Google Sans', sans-serif";
          gg.textAlign = "center";
          gg.fillText("MEOW! MÈO BẮT KỊP RỒI!", gc.width / 2, 89);
          gg.fillStyle = brokeRecordThisRun ? "#168039" : "#374151";
          gg.font = "800 12px 'Google Sans', sans-serif";
          gg.fillText(
            brokeRecordThisRun
              ? `Kỷ lục mới ${Math.floor(score)} điểm! Bấm Space để chơi tiếp`
              : "Bấm Space hoặc Click để chạy tiếp",
            gc.width / 2,
            114
          );
        }
      }

      gameRaf = requestAnimationFrame(stepGame);
      runtime.gameCleanup = () => {
        if (gameRaf) cancelAnimationFrame(gameRaf);
        syncMyBestScore(Math.floor(score), true);
        window.removeEventListener("keydown", onGameKey);
        window.removeEventListener("keyup", onGameKeyUp);
      };
    }

    // ---------- Single-Body RPG Character Movement ----------
    let walkTween = null;

    function walkCharacterTo(destGx, destGy, onArrive) {
      const gsap = window.gsap;
      if (runtime.poseResetTimer) {
        clearTimeout(runtime.poseResetTimer);
        runtime.poseResetTimer = null;
      }

      if (runtime.meAtOwnDesk) {
        runtime.meGx = myRecord.gx;
        runtime.meGy = myRecord.gy + 0.68;
        runtime.meAtOwnDesk = false;
      }

      const clampedGx = Math.max(1.2, Math.min(17.2, destGx));
      const clampedGy = Math.max(1.2, Math.min(13.6, destGy));
      runtime.clickRipple = { gx: clampedGx, gy: clampedGy, expiresAt: Date.now() + 620 };

      const dist = Math.hypot(clampedGx - runtime.meGx, clampedGy - runtime.meGy);
      if (walkTween) walkTween.kill();

      if (!gsap || dist < 0.22) {
        runtime.meGx = clampedGx;
        runtime.meGy = clampedGy;
        runtime.mePose = "stand";
        pushMyCloudPresence(me, {}, true);
        if (onArrive) onArrive();
        return;
      }

      const dur = Math.min(1.2, Math.max(0.24, dist * 0.1));
      let stepTick = 0;
      pushMyCloudPresence(me, {}, true);

      walkTween = gsap.to(runtime, {
        meGx: clampedGx,
        meGy: clampedGy,
        duration: dur,
        ease: "power1.inOut",
        onUpdate: () => {
          stepTick++;
          runtime.mePose = Math.floor(stepTick / 6) % 2 === 0 ? "walk1" : "walk2";
          pushMyCloudPresence(me, {}, false);
        },
        onComplete: () => {
          runtime.mePose = "stand";
          pushMyCloudPresence(me, {}, true);
          if (onArrive) onArrive();
        },
      });
    }

    function triggerGoToDesk(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      // Clicking YOUR OWN Desk -> Walk back, sit down, & open your personalized Club Pixel Note!
      if (rec.person.id === me.id) {
        if (runtime.meAtOwnDesk) {
          openOverlay("note");
          return;
        }
        walkCharacterTo(rec.gx, rec.gy + 0.62, () => {
          runtime.meAtOwnDesk = true;
          runtime.mePose = "stand";
          pushMyCloudPresence(me, {}, true);
          openOverlay("note");
        });
        return;
      }

      // Clicking a Colleague (either their character anywhere in the room OR their desk):
      // 1) Switch bottom dock IMMEDIATELY (0ms delay!) to Private Chat with this colleague!
      // 2) Simultaneously walk your character over beside where that colleague actually is!
      let targetGx = rec.gx - 0.82;
      let targetGy = rec.gy + 0.58;
      if (rec.isOnline && !isRemotePeerAtDesk(rec.person.id)) {
        const remLoc = runtime.remoteAnim[rec.person.id] ||
          (window.GDG_CLOUD && window.GDG_CLOUD.getRemotePeer(rec.person.id));
        if (remLoc && Number.isFinite(remLoc.gx) && Number.isFinite(remLoc.gy)) {
          targetGx = remLoc.gx - 0.78;
          targetGy = remLoc.gy + 0.35;
        }
      }
      const visitGx = Math.max(1.3, Math.min(17.0, targetGx));
      const visitGy = Math.max(1.3, Math.min(13.5, targetGy));

      walkCharacterTo(visitGx, visitGy, null);
      openMiniDock(code);
    }

    function triggerWaterPlant(pl) {
      walkCharacterTo(pl.standGx, pl.standGy, () => {
        runtime.mePose = "hello";
        runtime.wateredPlants[pl.id] = true;
        runtime.waterSpray = { gx: pl.gx + 0.25, gy: pl.gy + 0.25, expiresAt: Date.now() + 1800 };
        pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Tưới chút nước cho cây CLB xanh tươi!");
        setTimeout(() => {
          if (runtime.mePose === "hello") runtime.mePose = "stand";
        }, 1200);
      });
    }

    function triggerGoToStation(st) {
      if (st.id === "cat_game") {
        // Walk right over to the Pink Game Sofa beside the Cat, sit down on the sofa, & launch the game!
        const seatGx = 15.58;
        const seatGy = 10.68;
        if (!runtime.meAtOwnDesk && runtime.mePose === "sit" && Math.hypot(runtime.meGx - seatGx, runtime.meGy - seatGy) < 0.35) {
          openOverlay("cat_game");
          return;
        }
        walkCharacterTo(seatGx, seatGy, () => {
          runtime.meAtOwnDesk = false;
          runtime.meGx = seatGx;
          runtime.meGy = seatGy;
          runtime.mePose = "sit";
          pushMyCloudPresence(me, { pose: "sit", atOwnDesk: false, gx: seatGx, gy: seatGy }, true);
          setTimeout(() => {
            openOverlay("cat_game");
          }, 130);
        });
        return;
      }
      walkCharacterTo(st.standGx, st.standGy, () => {
        if (st.id === "roadmap") openOverlay("calendar");
        else if (st.id === "kanban") openOverlay("note");
        else if (st.id === "water_cooler") {
          runtime.coolerBubbleUntil = Date.now() + 2000;
          pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Làm cốc nước mát tỉnh táo chạy deadline!");
        } else if (st.id === "tea_bar") {
          pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Pha tách trà thơm tiếp sức cả phòng!");
        } else if (st.id === "keeptrack") {
          if (me.role === "admin" || me.team === "HR") window.location.hash = "#HR/keeptrack";
          else pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Tủ hồ sơ KeepTrack của mảng HR!");
        } else if (st.id === "vault") {
          if (me.role === "admin") window.location.hash = "#people";
          else pushSpeechBubble(runtime.meGx, runtime.meGy, 92, shortNameOf(me), "Két phân quyền dành cho Admin!");
        }
      });
    }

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

      if (hit.type === "person" || hit.type === "desk") {
        const r = hit.rec;
        hoverTag.innerHTML = `<strong>${esc(shortNameOf(r.person))}</strong> (${esc(r.code)})`;
      } else if (hit.type === "self_roamer") {
        hoverTag.innerHTML = `<strong>${esc(shortNameOf(me))}</strong> (Ghi chú của tôi)`;
      } else if (hit.type === "plant") {
        hoverTag.innerHTML = `<strong>${esc(hit.plant.title)}</strong>`;
      } else if (hit.type === "gen6_table") {
        hoverTag.innerHTML = `<strong>Bàn dài Gen 6</strong>`;
      } else if (hit.type === "station") {
        hoverTag.innerHTML = `<strong>${esc(hit.station.title)}</strong>`;
      }
    });

    canvas.addEventListener("pointerleave", () => hoverTag.classList.add("hidden"));

    canvas.addEventListener("click", (ev) => {
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      const hit = hitTestCanvas(sx, sy);
      if (!hit) return;
      if (hit.type === "person" || hit.type === "desk") triggerGoToDesk(hit.rec.code);
      else if (hit.type === "self_roamer") openOverlay("note");
      else if (hit.type === "plant") triggerWaterPlant(hit.plant);
      else if (hit.type === "gen6_table") walkCharacterTo(5.2, 12.6, null);
      else if (hit.type === "station") triggerGoToStation(hit.station);
      else if (hit.type === "floor") walkCharacterTo(hit.gx, hit.gy, null);
    });

    function syncAdminDock() {
      deskRecords = buildDeskRecords(state, me);
      renderBottomDock({ force: false });
      if (me.role === "admin" && adminDockEl) {
        const nextAdminSig = deskRecords.map((r) => `${r.code}:${r.isOnline ? 1 : 0}`).join("|");
        if (nextAdminSig === lastAdminDockSig && adminDockEl.children.length > 0) return;
        lastAdminDockSig = nextAdminSig;
        adminDockEl.innerHTML = `
          <span class="px-dock-title">Trạng thái bàn:</span>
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
            runtime.simulatedOnline[rec.person.id] = !rec.isOnline;
            if (presenceBus) presenceBus.postMessage({ type: "sync" });
            syncAdminDock();
          };
        });
      }
    }

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (runtime.activeOverlay) {
          closeOverlay();
        } else if (runtime.dockTarget || runtime.assignOpenForCode) {
          clearDockTarget();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    if (presenceBus) {
      presenceBus.onmessage = (ev) => {
        const d = ev && ev.data;
        if (d && d.type === "chat_signal" && d.fromId && d.fromId !== me.id) {
          // If private DM (`d.toId`), ONLY show on the intended recipient's screen!
          if (!d.toId || d.toId === me.id) {
            const senderRec = deskRecords.find((r) => r.person.id === d.fromId);
            if (senderRec) {
              runtime.colleagueWaveCode = senderRec.code;
              pushSpeechBubble(
                senderRec.gx,
                senderRec.gy,
                (senderRec.zBase || 0) + 92,
                d.fromName || shortNameOf(senderRec.person),
                d.text || "Chào bạn nha!",
                Boolean(d.toId)
              );
              setTimeout(() => {
                if (runtime.colleagueWaveCode === senderRec.code) runtime.colleagueWaveCode = null;
              }, 1300);
            }
          }
        }
        syncAdminDock();
      };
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

    // UNIFORM DESK RENDERER (`gw = 1.36, gh = 0.78` IDENTICAL FOR EVERYONE!)
    function renderPixelDesk(rec, tick) {
      const { gx, gy, zBase, person, zoneKey, isOnline, isFacingOut, deskTheme } = rec;
      const pal = ZONE_PALETTES[zoneKey] || ZONE_PALETTES.Event;
      const isSelf = person.id === me.id;
      const isOccupiedNow = isOnline && (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(person.id));

      // Identical tabletop color themes:
      // - `gray`   -> Official Club Desk (`CLB-01`, highest tier `z=20`)
      // - `yellow` -> 2 Head Desks (`L-01`, `L-02`, middle tier `z=10`)
      // - `white`  -> Member Desks (`z=0`)
      let topCol = "#FFFDF9";
      let leftCol = "#F0EAE0";
      let rightCol = "#E2D9CB";
      let legTop = "#E8DFD1";
      let legLeft = "#D8CEBE";
      let legRight = "#C7BCAE";

      if (deskTheme === "gray") {
        topCol = "#D8DCE3";
        leftCol = "#BCC3CE";
        rightCol = "#9FA8B6";
        legTop = "#B5BCC7";
        legLeft = "#9BA3B0";
        legRight = "#848D9B";
      } else if (deskTheme === "yellow") {
        topCol = "#FFEC99";
        leftCol = "#F5D55B";
        rightCol = "#E3BC36";
        legTop = "#E8C68E";
        legLeft = "#D4AE72";
        legRight = "#C0995C";
      }

      // FACING OUTWARD TOWARD MEMBERS (`CLB-01` & `L-01, L-02`):
      // Chair is behind desk (`gy - 0.36`), identical desk size `1.36 x 0.78` in front!
      if (isFacingOut) {
        const chairGx = gx;
        const chairGy = gy - 0.34;
        drawIsoBox(chairGx - 0.24, chairGy - 0.16, 0.48, 0.10, zBase + 10, 15, pal.accentHex, pal.rugEdge, pal.accentHex, DARK_EDGE);
        drawIsoBox(chairGx - 0.25, chairGy - 0.08, 0.50, 0.42, zBase + 5, 5, "#FFFDF9", "#E5E7EB", "#D1D5DB", DARK_EDGE);

        if (isOccupiedNow) {
          const frames = buildDepartmentFrames(zoneKey, imgBank);
          const seatScreen = isoProject(chairGx, chairGy + 0.08, zBase + 13);
          const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.1);
          if (frames) {
            const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
            g.drawImage(sprite, seatScreen.x - 29, seatScreen.y - 55 + bob, 58, 66);
          }
          drawOnlineHeadNameTag(seatScreen.x, seatScreen.y - 55 + bob, shortNameOf(person), pal.accentHex, isSelf, person.id, tick);
        }

        // Exact `1.36 x 0.78` Desk in front!
        drawIsoBox(gx - 0.62, gy + 0.08, 0.12, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
        drawIsoBox(gx + 0.50, gy + 0.08, 0.12, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
        drawIsoBox(gx - 0.68, gy + 0.04, 1.36, 0.78, zBase + 18, 5, topCol, leftCol, rightCol, DARK_EDGE);

        if (isOccupiedNow) {
          const pcPt = isoProject(gx + 0.28, gy + 0.36, zBase + 25);
          if (imgBank.pc && imgBank.pc.complete && imgBank.pc.naturalWidth) {
            g.drawImage(imgBank.pc, pcPt.x - 14, pcPt.y - 24, 29, 25);
          }
        } else {
          drawIsoBox(gx - 0.21, gy + 0.24, 0.42, 0.30, zBase + 23, 3, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
        }
        return;
      }

      // MEMBER DESKS (`z = 0`, Exact same `1.36 x 0.78` desk size!):
      drawIsoBox(gx - 0.62, gy - 0.46, 0.12, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
      drawIsoBox(gx + 0.50, gy - 0.46, 0.12, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
      drawIsoBox(gx - 0.68, gy - 0.50, 1.36, 0.78, zBase + 18, 5, topCol, leftCol, rightCol, DARK_EDGE);

      const deskTopPt = isoProject(gx + 0.22, gy - 0.32, zBase + 25);
      if (isOccupiedNow) {
        if (imgBank.pc && imgBank.pc.complete && imgBank.pc.naturalWidth) {
          g.drawImage(imgBank.pc, deskTopPt.x - 15, deskTopPt.y - 25, 30, 26);
        }
      } else {
        drawIsoBox(gx - 0.21, gy - 0.26, 0.42, 0.30, zBase + 23, 3, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
      }

      const chairGx = gx - 0.06;
      const chairGy = gy + (isOccupiedNow ? 0.46 : 0.25);
      drawIsoBox(chairGx - 0.25, chairGy - 0.20, 0.50, 0.42, zBase + 5, 5, "#FFFFFF", "#E5E7EB", "#D1D5DB", DARK_EDGE);

      if (isOccupiedNow) {
        const frames = buildDepartmentFrames(zoneKey, imgBank);
        const seatScreen = isoProject(chairGx, chairGy, zBase + 12);
        const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.1);
        if (frames) {
          const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
          g.drawImage(sprite, seatScreen.x - 29, seatScreen.y - 55 + bob, 58, 66);
        }
        drawIsoBox(chairGx - 0.23, chairGy + 0.18, 0.46, 0.10, zBase + 10, 14, pal.rugEdge, pal.accentHex, pal.rugEdge, DARK_EDGE);
        drawOnlineHeadNameTag(seatScreen.x, seatScreen.y - 55 + bob, shortNameOf(person), pal.accentHex, isSelf, person.id, tick);
      } else {
        drawIsoBox(chairGx - 0.23, chairGy + 0.14, 0.46, 0.10, zBase + 10, 15, pal.rugEdge, pal.accentHex, pal.rugEdge, DARK_EDGE);
      }
    }

    function renderGen6LongTable(tick) {
      const gen6Recs = deskRecords.filter((r) => r.isGen6Table);
      const seatMap = {};
      gen6Recs.forEach((r) => {
        seatMap[r.code] = r;
      });

      GEN6_BASE_SEATS.slice(4).forEach((s) => {
        const rec = seatMap[s.code];
        if (!rec) return;
        const isSelf = rec.person.id === me.id;
        const isOcc = rec.isOnline && (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id));
        drawIsoBox(s.gx - 0.22, s.gy - 0.28, 0.44, 0.36, 4, 5, "#FFFFFF", "#E5E7EB", "#D1D5DB", DARK_EDGE);
        if (isOcc) {
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const pt = isoProject(s.gx, s.gy - 0.12, 12);
          const bob = Math.round(Math.sin(tick * 0.07 + s.gx) * 1.1);
          if (frames) g.drawImage(frames.typing, pt.x - 28, pt.y - 54 + bob, 56, 64);
          drawOnlineHeadNameTag(pt.x, pt.y - 54 + bob, shortNameOf(rec.person), "#3EBC5C", isSelf, rec.person.id, tick);
        }
      });

      drawIsoBox(2.5, 11.25, 0.18, 0.72, 0, 17, "#D9B882", "#C6A26B", "#B38E56", DARK_EDGE);
      drawIsoBox(7.7, 11.25, 0.18, 0.72, 0, 17, "#D9B882", "#C6A26B", "#B38E56", DARK_EDGE);
      drawIsoBox(2.35, 11.15, 5.7, 0.86, 17, 5, "#FBF2DF", "#DFC699", "#CEB181", DARK_EDGE);

      for (let i = 0; i < 4; i++) {
        const slot = GEN6_BASE_SEATS[i];
        const rec = seatMap[slot.code] || null;
        const isSelf = rec && rec.person.id === me.id;
        const isOcc = Boolean(
          rec && rec.isOnline && (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id))
        );

        if (isOcc) {
          const pcPt = isoProject(slot.gx + 0.08, 11.45, 24);
          if (imgBank.pc && imgBank.pc.complete && imgBank.pc.naturalWidth) {
            g.drawImage(imgBank.pc, pcPt.x - 13, pcPt.y - 22, 27, 24);
          }
        } else {
          drawIsoBox(slot.gx - 0.18, 11.40, 0.36, 0.26, 22, 2.5, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
        }

        const cGy = isOcc ? 12.22 : 12.06;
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
          drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, isSelf, rec.person.id, tick);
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

      // Seated on the Pink Game Sofa (`pose === "sit"`)!
      if (runtime.mePose === "sit") {
        const seatPt = isoProject(runtime.meGx, runtime.meGy, 14);
        const bob = Math.round(Math.sin(tick * 0.08) * 1.2);
        if (frames) {
          g.drawImage(frames.typing, seatPt.x - 29, seatPt.y - 54 + bob, 58, 66);
        }
        drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, shortNameOf(me), pal.accentHex, true, me.id, tick);
        return;
      }

      const footPt = isoProject(runtime.meGx, runtime.meGy, 0);

      g.fillStyle = "rgba(35, 38, 45, 0.2)";
      g.beginPath();
      g.ellipse(footPt.x, footPt.y + 2, 15, 7.5, 0, 0, Math.PI * 2);
      g.fill();

      const isDance = runtime.mePose === "dance";
      const swayX = isDance ? Math.round(Math.sin(tick * 0.34) * 4) : 0;
      const hop =
        runtime.mePose === "hooray" || isDance
          ? Math.abs(Math.sin(tick * (isDance ? 0.3 : 0.25))) * -8.5
          : 0;
      if (frames) {
        const sprite = isDance
          ? Math.floor(tick / 7) % 2 === 0
            ? frames.hello
            : frames.hooray
          : frames[runtime.mePose] || frames.stand;
        g.drawImage(sprite, footPt.x - 31 + swayX, footPt.y - 80 + hop, 62, 88);
      }
      drawOnlineHeadNameTag(footPt.x + swayX, footPt.y - 80 + hop, shortNameOf(me), pal.accentHex, true, me.id, tick);
    }

    function renderFrame(ts) {
      if (!document.body.contains(canvas)) return;
      rafId = requestAnimationFrame(renderFrame);
      const tick = Math.floor((ts || 0) / 16);

      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Isometric Floor Plinth
      drawIsoBox(0, 0, 18.2, 14.2, -8, 8, "#F7F1E4", "#E3D5BE", "#D3C2A6", DARK_EDGE);
      for (let ix = 0; ix < 18; ix++) {
        for (let iy = 0; iy < 14; iy++) {
          if ((ix + iy) % 2 === 0) drawIsoTilePoly(ix, iy, 1, 1, "#F1E8D7", null);
        }
      }

      // 2. Cutaway Isometric Pixel Walls
      drawIsoBox(0, 0, 0.22, 14.2, 0, 126, "#EFE3CE", "#EAE0CE", "#FFFDF9", DARK_EDGE);
      drawIsoBox(0, 0, 18.2, 0.22, 0, 126, "#EFE3CE", "#FFFDF9", "#F7F1E5", DARK_EDGE);
      drawLeftWallQuad(0.22, 14.1, 0, 9, "#DFBE89", null);
      drawRightWallQuad(0.22, 18.1, 0, 9, "#D4B179", null);

      // 3A. LEFT WALL: Shelf + `LỊCH SỰ KIỆN` + `TỦ KEEPTRACK` + Official HUST Wordmark
      drawPixelBookshelfOnLeftWall(0.8, 72);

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

      drawOnLeftWall(6.9, 72, () => {
        g.fillStyle = "#0D5E22";
        g.font = "900 9.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("TỦ KEEPTRACK", 0, 0);
      });
      drawIsoBox(0.28, 6.1, 0.95, 1.55, 0, 46, "#BCEBD0", "#95DBAE", "#7ECFA0", DARK_EDGE);

      drawLeftWallQuad(8.3, 12.1, 44, 106, "#FFFFFF", DARK_EDGE, 1.5);
      drawOnLeftWall(10.2, 75, () => {
        if (imgBank.hust && imgBank.hust.complete && imgBank.hust.naturalWidth) {
          g.imageSmoothingEnabled = true;
          g.drawImage(imgBank.hust, -56, -22, 112, 44);
          g.imageSmoothingEnabled = false;
        }
      });

      drawPixelBookshelfOnLeftWall(12.4, 62);

      // 3B. RIGHT WALL: `KÉT ADMIN` + Single `GDG on Campus · HUST` Logo + Bookcase + `BẢNG VIỆC & THÔNG BÁO`
      drawOnRightWall(1.5, 72, () => {
        g.fillStyle = "#5C3D00";
        g.font = "900 9.5px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("KÉT ADMIN", 0, 0);
      });
      drawIsoBox(0.85, 0.55, 1.2, 1.1, 0, 46, "#D6E6DE", "#BBD2C7", "#A5C0B3", DARK_EDGE);
      drawIsoBox(1.25, 1.62, 0.36, 0.10, 16, 15, "#FFBB00", "#E5A500", "#CC9200", DARK_EDGE);

      drawRightWallQuad(3.3, 8.2, 52, 108, "#FFFFFF", DARK_EDGE, 1.5);
      drawOnRightWall(5.75, 80, () => {
        if (imgBank.brand && imgBank.brand.complete && imgBank.brand.naturalWidth) {
          g.imageSmoothingEnabled = true;
          g.drawImage(imgBank.brand, -74, -17, 148, 34);
          g.imageSmoothingEnabled = false;
        }
      });

      drawIsoBox(8.7, 0.24, 1.8, 0.62, 0, 76, "#E3C391", "#CFA972", "#BD965E", DARK_EDGE);
      [18, 41, 60].forEach((bz, tierIdx) => {
        const bCols = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"];
        for (let b = 0; b < 4; b++) {
          const col = bCols[(b + tierIdx) % 4];
          drawIsoBox(8.9 + b * 0.35, 0.32, 0.25, 0.40, bz, 13, col, col, "#FFFFFF", DARK_EDGE);
        }
      });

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

      drawPixelBookshelfOnRightWall(15.8, 80);

      // Cute Pixel Wall Clock on Right Wall (`gx = 9.6, z = 96`)
      drawOnRightWall(9.6, 96, () => {
        g.fillStyle = "#FFFDF9";
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(0, 0, 12, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = "#FF5145";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -7);
        g.moveTo(0, 0);
        g.lineTo(5, 2);
        g.stroke();
      });

      // 4A. STEPPED 2-TIER DAIS:
      //   - Step 1 (`z = 10px`): Wide platform holding `L-01` (Thùy Dương) & `L-02` (Tâm Thư) Yellow Desks!
      //   - Step 2 (`z = 20px`): Highest center dais holding `CLB-01` (`gdgoc.hust@gmail.com`) Gray Desk!
      drawIsoBox(2.15, 1.55, 6.75, 3.45, 0, 10, "#FFF5D9", "#E5C68E", "#D2B177", DARK_EDGE); // Tier 1 (`z=10`)
      drawIsoBox(4.35, 1.55, 2.30, 2.05, 10, 10, "#ECEFF4", "#C8D0DC", "#B0BAC8", DARK_EDGE); // Highest Tier 2 (`z=20` for CLB-01!)

      // 4B. Department & Gen 6 Rugs
      drawIsoTilePoly(2.1, 6.3, 4.7, 2.75, "#E6F8EC", "#3EBC5C", 0, 1.3);
      drawIsoTilePoly(9.7, 2.25, 7.5, 6.05, "#E8F2FF", "#428EFF", 0, 1.3);
      drawIsoTilePoly(9.7, 9.8, 5.0, 3.1, "#FFE9E6", "#FF5145", 0, 1.3);
      drawIsoTilePoly(2.0, 10.4, 6.4, 2.7, "#F5EFE2", "#8C7A5B", 0, 1.3);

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

      // 5. Depth-Sorted Render of Wall Plants, Water Cooler, Tea Bar, Desks, Gen 6 Table, Cat & Roamer!
      const renderables = [];

      // 5A. Lush Potted Wall Plants + Watering Can (Click any plant to walk over & water it!)
      WALL_PLANTS.forEach((pl) => {
        renderables.push({
          depth: pl.gx + pl.gy,
          draw: () => {
            const watered = Boolean(runtime.wateredPlants[pl.id]);
            const sway = Math.sin(tick * 0.05 + pl.gx + pl.gy) * 0.04;
            // Terracotta / Cream Pixel Pot
            drawIsoBox(pl.gx - 0.28, pl.gy - 0.28, 0.56, 0.56, 0, 14, "#E9966B", "#D87E52", "#C06A40", DARK_EDGE);
            drawIsoBox(pl.gx - 0.32, pl.gy - 0.32, 0.64, 0.64, 14, 4, "#F3A87E", "#DF8A5E", "#C87449", DARK_EDGE);
            // Tiered Lush Pixel Foliage
            const leafH = watered ? 22 : 17;
            drawIsoBox(pl.gx - 0.34 + sway, pl.gy - 0.34, 0.68, 0.68, 18, leafH, "#57D175", "#3EBC5C", "#2B9B46", DARK_EDGE);
            drawIsoBox(pl.gx - 0.22 - sway, pl.gy - 0.22, 0.44, 0.44, 18 + leafH - 3, 11, "#7CE395", "#52CC70", "#38B056", DARK_EDGE);
            // Blooming Pixel Flowers after watering!
            if (watered) {
              drawIsoBox(pl.gx - 0.16, pl.gy - 0.16, 0.16, 0.16, 18 + leafH + 8, 5, pl.flowerCol, pl.flowerCol, "#FFFDF9", DARK_EDGE);
              drawIsoBox(pl.gx + 0.06, pl.gy + 0.04, 0.14, 0.14, 18 + leafH + 6, 4, "#FFE078", "#FFBB00", "#FFFDF9", DARK_EDGE);
            }
            // Cute Sky-Blue Pixel Watering Can beside front-left plant!
            if (pl.hasCan) {
              drawIsoBox(pl.gx + 0.42, pl.gy - 0.12, 0.34, 0.34, 0, 11, "#6BA5FF", "#428EFF", "#2B6ED9", DARK_EDGE);
              drawIsoBox(pl.gx + 0.72, pl.gy - 0.04, 0.18, 0.12, 5, 5, "#93C5FD", "#60A5FA", "#3B82F6", DARK_EDGE);
            }
          },
        });
      });

      // 5B. Office Water Cooler Dispenser (`Bình uống nước nóng lạnh`) along Right Wall (`gx: 15.65, gy: 0.55`)
      renderables.push({
        depth: 15.85 + 0.65,
        draw: () => {
          // White Dispenser Body
          drawIsoBox(15.55, 0.38, 0.68, 0.62, 0, 32, "#FFFFFF", "#F1F5F9", "#CBD5E1", DARK_EDGE);
          // Drip Tray + Hot (Red) & Cold (Blue) Pixel Taps
          drawIsoBox(15.65, 0.98, 0.46, 0.10, 16, 3, "#94A3B8", "#64748B", "#475569", DARK_EDGE);
          drawIsoBox(15.72, 0.96, 0.10, 0.08, 22, 4, "#FF5145", "#E03126", "#B91C1C", null);
          drawIsoBox(15.92, 0.96, 0.10, 0.08, 22, 4, "#428EFF", "#2563EB", "#1D4ED8", null);
          // Clear Sky-Blue 20L Water Jug on Top!
          drawIsoBox(15.66, 0.48, 0.46, 0.44, 32, 20, "#BAE6FD", "#7DD3FC", "#38BDF8", DARK_EDGE);
          drawIsoBox(15.76, 0.58, 0.26, 0.24, 52, 4, "#E0F2FE", "#BAE6FD", "#7DD3FC", DARK_EDGE);
          // Bubbling animation when someone grabs water!
          if (Date.now() < runtime.coolerBubbleUntil) {
            const bPt = isoProject(15.88, 0.7, 40 + ((tick % 14) * 0.8));
            g.fillStyle = "#FFFFFF";
            g.fillRect(bPt.x - 2, bPt.y - 2, 4, 4);
          }
          // Stack of Paper Cups beside dispenser
          drawIsoBox(16.28, 0.48, 0.20, 0.20, 18, 12, "#FFFDF9", "#E2E8F0", "#CBD5E1", DARK_EDGE);
        },
      });

      // 5C. Cozy Tea/Snack Stand + Club Pixel Trash Bin (`trash.png`) at Right Wall Corner (`gx: 17.1, gy: 1.0`)
      renderables.push({
        depth: 17.2 + 1.2,
        draw: () => {
          drawIsoBox(16.85, 0.52, 0.95, 0.75, 0, 22, "#F5DFB8", "#DFC292", "#CDAE7A", DARK_EDGE);
          // Yellow Kettle & Green Matcha Mug
          drawIsoBox(17.02, 0.68, 0.28, 0.26, 22, 10, "#FFE078", "#FFBB00", "#D99B00", DARK_EDGE);
          drawIsoBox(17.42, 0.76, 0.20, 0.20, 22, 7, "#86EFAC", "#3EBC5C", "#168039", DARK_EDGE);
          const trPt = isoProject(17.55, 1.75, 0);
          if (imgBank.trash && imgBank.trash.complete && imgBank.trash.naturalWidth) {
            g.drawImage(imgBank.trash, trPt.x - 11, trPt.y - 24, 22, 26);
          }
        },
      });

      deskRecords
        .filter((r) => !r.isGen6Table)
        .forEach((rec) => {
          renderables.push({
            depth: rec.gx + rec.gy - (rec.zBase || 0) * 0.04,
            draw: () => renderPixelDesk(rec, tick),
          });
        });

      renderables.push({
        depth: 5.2 + 11.8,
        draw: () => renderGen6LongTable(tick),
      });

      // PR Lounge Pink Game Sofa + Interactive Club Cat (`cat.png` — Walk over, sit down & play!)
      renderables.push({
        depth: 15.8 + 10.5, // 26.30 -> behind seated sofa player (`~26.91`)!
        draw: () => {
          drawIsoBox(15.3, 10.2, 1.78, 0.92, 0, 15, "#FFB4AC", "#FF988E", "#F28277", DARK_EDGE);
          drawIsoBox(16.68, 10.2, 0.4, 0.92, 15, 15, "#FF988E", "#F28277", "#E06D62", DARK_EDGE);
          const catPt = isoProject(16.32, 10.55, 19);
          const catBounce = Math.round(Math.sin(tick * 0.08) * 1.5);
          if (imgBank.cat && imgBank.cat.complete && imgBank.cat.naturalWidth) {
            g.drawImage(imgBank.cat, catPt.x - 18, catPt.y - 30 + catBounce, 36, 33);
          }
          // Tiny PLAY pixel tag over Cat
          g.fillStyle = "#FFE078";
          g.strokeStyle = DARK_EDGE;
          g.lineWidth = 1;
          g.beginPath();
          g.roundRect(catPt.x - 17, catPt.y - 45 + catBounce, 34, 12, 4);
          g.fill();
          g.stroke();
          g.fillStyle = "#18191C";
          g.font = "900 8.5px 'Google Sans', sans-serif";
          g.textAlign = "center";
          g.fillText("PLAY", catPt.x, catPt.y - 36.2 + catBounce);
        },
      });

      // Front Coffee Table in front of Game Sofa (`depth: 27.35`)
      renderables.push({
        depth: 15.5 + 11.85,
        draw: () => {
          drawIsoBox(15.1, 11.45, 0.82, 0.82, 0, 13, "#F5DFB8", "#DFC292", "#CDAE7A", DARK_EDGE);
        },
      });

      if (!runtime.meAtOwnDesk) {
        renderables.push({
          depth: runtime.meGx + runtime.meGy + (runtime.mePose === "sit" ? 0.65 : 0.15),
          draw: () => renderRoamerCharacter(tick),
        });
      }

      // Render Remote Online Colleagues who are walking, dancing, or sitting on the Game Sofa!
      if (window.GDG_CLOUD && typeof window.GDG_CLOUD.getRemotePeer === "function") {
        deskRecords.forEach((rec) => {
          if (rec.person.id === me.id || !rec.isOnline) return;
          const rem = window.GDG_CLOUD.getRemotePeer(rec.person.id);
          if (!rem || rem.atOwnDesk !== false) return;

          if (!runtime.remoteAnim[rec.person.id]) {
            runtime.remoteAnim[rec.person.id] = { gx: rem.gx, gy: rem.gy };
          }
          const anim = runtime.remoteAnim[rec.person.id];
          anim.gx += (rem.gx - anim.gx) * 0.22;
          anim.gy += (rem.gy - anim.gy) * 0.22;
          const moving = Math.hypot(rem.gx - anim.gx, rem.gy - anim.gy) > 0.07;
          const isSofaSit = rem.pose === "sit" && !moving;

          renderables.push({
            depth: anim.gx + anim.gy + (isSofaSit ? 0.64 : 0.14),
            draw: () => {
              const pal = ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.Event;
              const frames = buildDepartmentFrames(rec.zoneKey, imgBank);

              if (isSofaSit) {
                const seatPt = isoProject(anim.gx, anim.gy, 14);
                const bob = Math.round(Math.sin(tick * 0.08 + anim.gx) * 1.2);
                if (frames) {
                  g.drawImage(frames.typing, seatPt.x - 29, seatPt.y - 54 + bob, 58, 66);
                }
                drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, false, rec.person.id, tick);
                return;
              }

              const footPt = isoProject(anim.gx, anim.gy, 0);
              g.fillStyle = "rgba(35, 38, 45, 0.2)";
              g.beginPath();
              g.ellipse(footPt.x, footPt.y + 2, 15, 7.5, 0, 0, Math.PI * 2);
              g.fill();

              let poseKey = rem.pose || "stand";
              if (moving && poseKey !== "hello" && poseKey !== "hooray" && poseKey !== "dance") {
                poseKey = Math.floor(tick / 6) % 2 === 0 ? "walk1" : "walk2";
              }
              const isDance = poseKey === "dance";
              const swayX = isDance ? Math.round(Math.sin(tick * 0.34) * 4) : 0;
              const hop =
                poseKey === "hooray" || isDance
                  ? Math.abs(Math.sin(tick * (isDance ? 0.3 : 0.25))) * -8.5
                  : 0;
              if (frames) {
                const sp = isDance
                  ? Math.floor(tick / 7) % 2 === 0
                    ? frames.hello
                    : frames.hooray
                  : frames[poseKey] || frames.stand;
                g.drawImage(sp, footPt.x - 31 + swayX, footPt.y - 80 + hop, 62, 88);
              }
              drawOnlineHeadNameTag(footPt.x + swayX, footPt.y - 80 + hop, shortNameOf(rec.person), pal.accentHex, false, rec.person.id, tick);
            },
          });
        });
      }

      renderables.sort((a, b) => a.depth - b.depth);
      renderables.forEach((item) => item.draw());

      // Animated Watering Droplets when watering any wall plant!
      if (runtime.waterSpray && Date.now() < runtime.waterSpray.expiresAt) {
        const spPt = isoProject(runtime.waterSpray.gx, runtime.waterSpray.gy, 42);
        for (let d = 0; d < 5; d++) {
          const dropX = spPt.x - 10 + d * 5;
          const dropY = spPt.y + ((tick * 2 + d * 7) % 22);
          g.fillStyle = "#38BDF8";
          g.fillRect(dropX, dropY, 3, 5);
        }
      }

      // 6. Vertically Stacked Collision-Free Speech Bubbles (Message Text ONLY — Zero Sender Name Prefix!)
      const now = Date.now();
      runtime.speechBubbles = runtime.speechBubbles.filter((b) => now < b.expiresAt);
      const placedBoxes = [];

      runtime.speechBubbles.forEach((b) => {
        const pt = isoProject(b.gx, b.gy, b.z || 96);
        g.font = "700 11.5px 'Google Sans', sans-serif";
        const fullTxt = String(b.text || "").trim();
        if (!fullTxt) return;
        const clipped = fullTxt.length > 46 ? fullTxt.slice(0, 45) + "…" : fullTxt;
        const tw = Math.min(320, Math.ceil(g.measureText(clipped).width) + 22);
        const bh = 27;
        let bx = Math.max(12, Math.min(canvas.width - tw - 12, Math.round(pt.x - tw / 2)));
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

    const onStorageSync = (ev) => {
      if (!ev || ev.key === PRESENCE_KEY) {
        syncAdminDock();
      }
    };
    window.addEventListener("storage", onStorageSync);

    runtime.liveSyncCallback = (freshChats) => {
      syncAdminDock();
      if (Array.isArray(freshChats) && freshChats.length > 0) {
        freshChats.forEach((peer) => {
          if (!peer || !peer.personId || peer.personId === me.id || !peer.chatText) return;
          // Private chat (`chatToId` set) ONLY pops on the intended recipient's screen!
          if (peer.chatToId && peer.chatToId !== me.id) return;
          const senderRec = deskRecords.find((r) => r.person.id === peer.personId);
          if (!senderRec) return;
          runtime.colleagueWaveCode = senderRec.code;
          const isSofaSit = peer.atOwnDesk === false && peer.pose === "sit";
          const bubbleGx = peer.atOwnDesk === false ? peer.gx : senderRec.gx;
          const bubbleGy = peer.atOwnDesk === false ? peer.gy : senderRec.gy;
          const bubbleZ =
            peer.atOwnDesk === false ? (isSofaSit ? 96 : 112) : (senderRec.zBase || 0) + 100;
          pushSpeechBubble(
            bubbleGx,
            bubbleGy,
            bubbleZ,
            peer.chatFromName || shortNameOf(senderRec.person),
            peer.chatText,
            Boolean(peer.chatToId)
          );
          setTimeout(() => {
            if (runtime.colleagueWaveCode === senderRec.code) runtime.colleagueWaveCode = null;
          }, 1350);
        });
      }
    };

    runtime.voiceSyncCallback = () => {
      renderBottomDock({ force: false });
    };

    syncAdminDock();
    renderBottomDock({ force: true });
    if (runtime.activeOverlay) {
      openOverlay(runtime.activeOverlay);
    }
    rafId = requestAnimationFrame(renderFrame);

    runtime.activeCleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (walkTween) walkTween.kill();
      if (runtime.poseResetTimer) {
        clearTimeout(runtime.poseResetTimer);
        runtime.poseResetTimer = null;
      }
      runtime.liveSyncCallback = null;
      runtime.voiceSyncCallback = null;
      if (runtime.gameCleanup) {
        runtime.gameCleanup();
        runtime.gameCleanup = null;
      }
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("storage", onStorageSync);
    };
  }

  function resetOfficeEntrance(prevUserId) {
    const outgoing = prevUserId || runtime.lastUserId;
    if (outgoing) {
      delete runtime.simulatedOnline[outgoing];
      if (window.GDG_CLOUD && window.GDG_CLOUD.markOffline) {
        window.GDG_CLOUD.markOffline(outgoing);
      }
    }
    runtime.lastUserId = null;
    runtime.meAtOwnDesk = true;
    runtime.mePose = "stand";
    runtime.dockTarget = null;
    runtime.activeOverlay = null;
  }

  function notifyCloudLiveUpdate(freshChats) {
    if (typeof runtime.liveSyncCallback === "function") {
      runtime.liveSyncCallback(freshChats || []);
    }
  }

  function notifyVoiceUpdate(_voiceState, _blockedSpeakerName) {
    if (typeof runtime.voiceSyncCallback === "function") {
      runtime.voiceSyncCallback();
    }
  }

  window.GDG_OFFICE = {
    renderVirtualOfficeSection,
    resetOfficeEntrance,
    notifyCloudLiveUpdate,
    notifyVoiceUpdate,
    renderPixelCharacterSvg,
    getOnlineSet,
  };
})();

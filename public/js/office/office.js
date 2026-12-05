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
    Inno: {
      title: "Mảng Inno",
      rugFill: "#FFF6D6",
      rugEdge: "#E5BE42",
      accentHex: "#FFBB00",
      rgb: [255, 187, 0],
      chipBg: "#FFF5CC",
      noteHeader: "#FFE078",
      badgeCls: "badge-yellow",
    },
    gen6: {
      title: "Bàn chung CLB",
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

  // 1. HIGHEST DAIS (`zBase = 20`, Executive Slate-Silver Desk, Facing Outward toward Members!)
  const CLUB_SLOT = {
    code: "CLB-01",
    personId: "CLB-01",
    gx: 5.45,
    gy: 2.35,
    zBase: 20,
    isFacingOut: true,
    deskTheme: "gray",
  };

  // 2. ONE STEP LOWER (`zBase = 10`, Warm GDG-Yellow Executive Desks, Facing Outward toward Members!)
  const HEAD_SLOTS = [
    { code: "L-01", personId: "NS-01", gx: 3.45, gy: 3.85, zBase: 10, isFacingOut: true, deskTheme: "yellow" },
    { code: "L-02", personId: "NS-02", gx: 7.45, gy: 3.85, zBase: 10, isFacingOut: true, deskTheme: "yellow" },
  ];

  // 3. CONJOINED DEPARTMENT CUBICLE PODS (`zBase = 0` — Joined by Department like Reference Image 3!)
  const DEPT_SLOTS = {
    HR: [
      { code: "HR-01", personId: "NS-19", gx: 3.35, gy: 7.55, zBase: 0, podIdx: 0 },
      { code: "HR-02", personId: "NS-20", gx: 4.79, gy: 7.55, zBase: 0, podIdx: 1 },
    ],
    Event: [
      // Back row of 6-desk island (seated facing inward toward central blue partition spine)
      { code: "E-01", personId: "NS-10", gx: 10.95, gy: 3.74, zBase: 0, isFacingOut: true, podIdx: 0 },
      { code: "E-02", personId: "NS-11", gx: 12.39, gy: 3.74, zBase: 0, isFacingOut: true, podIdx: 1 },
      { code: "E-03", personId: "NS-12", gx: 13.83, gy: 3.74, zBase: 0, isFacingOut: true, podIdx: 2 },
      // Front row of 6-desk island (abutting central blue partition spine)
      { code: "E-04", personId: "NS-13", gx: 10.95, gy: 5.22, zBase: 0, isFacingOut: false, podIdx: 3 },
      { code: "E-05", personId: "NS-14", gx: 12.39, gy: 5.22, zBase: 0, isFacingOut: false, podIdx: 4 },
      { code: "E-06", personId: "NS-15", gx: 13.83, gy: 5.22, zBase: 0, isFacingOut: false, podIdx: 5 },
    ],
    PR: [
      { code: "PR-01", personId: "NS-23", gx: 10.72, gy: 10.85, zBase: 0, podIdx: 0 },
      { code: "PR-02", personId: "NS-24", gx: 12.16, gy: 10.85, zBase: 0, podIdx: 1 },
    ],
  };

  // 4. LONG SHARED CLUB COLLABORATION TABLE (`B-01..B-10+` — seats Gen 5, Gen 6 & any newly added members!)
  const GEN6_BASE_SEATS = [
    { code: "G6-01", gx: 3.1, gy: 11.85, seatGy: 12.22, side: "front" },
    { code: "G6-02", gx: 4.5, gy: 11.85, seatGy: 12.22, side: "front" },
    { code: "G6-03", gx: 5.9, gy: 11.85, seatGy: 12.22, side: "front" },
    { code: "G6-04", gx: 7.3, gy: 11.85, seatGy: 12.22, side: "front" },
    { code: "G6-05", gx: 3.1, gy: 11.15, seatGy: 11.01, side: "back" },
    { code: "G6-06", gx: 4.5, gy: 11.15, seatGy: 11.01, side: "back" },
    { code: "G6-07", gx: 5.9, gy: 11.15, seatGy: 11.01, side: "back" },
    { code: "G6-08", gx: 7.3, gy: 11.15, seatGy: 11.01, side: "back" },
    { code: "G6-09", gx: 2.02, gy: 11.62, seatGy: 11.62, side: "end_left" },
    { code: "G6-10", gx: 8.38, gy: 11.62, seatGy: 11.62, side: "end_right" },
  ];

  function buildSharedTableSeat(idx) {
    if (GEN6_BASE_SEATS[idx]) return GEN6_BASE_SEATS[idx];
    const extraIdx = idx - GEN6_BASE_SEATS.length;
    const isBack = extraIdx % 2 === 1;
    const col = Math.floor(extraIdx / 2);
    const gx = Number((2.55 + (col % 6) * 1.05).toFixed(2));
    const rowShift = Math.floor(col / 6) * 0.65;
    const gy = isBack ? Number((10.38 - rowShift).toFixed(2)) : Number((12.82 + rowShift).toFixed(2));
    return {
      code: `G6-${String(idx + 1).padStart(2, "0")}`,
      gx,
      gy,
      seatGy: isBack ? gy - 0.1 : gy + 0.14,
      side: isBack ? "back" : "front",
    };
  }

  const WALL_STATIONS = [
    { id: "vault", title: "Két Admin", gx: 1.4, gy: 1.1, standGx: 2.1, standGy: 1.7 },
    { id: "roadmap", title: "Lịch sự kiện", gx: 0.4, gy: 4.2, standGx: 1.5, standGy: 4.4 },
    { id: "keeptrack", title: "Tủ KeepTrack", gx: 0.7, gy: 6.8, standGx: 1.75, standGy: 7.0 },
    { id: "printer_hub", title: "Kho Drive", gx: 7.85, gy: 7.55, standGx: 7.85, standGy: 8.55 },
    { id: "kanban", title: "Bảng ghim", gx: 13.3, gy: 0.4, standGx: 13.1, standGy: 1.6 },
    { id: "water_cooler", title: "Bình nước", gx: 15.85, gy: 0.65, standGx: 15.8, standGy: 1.65 },
    { id: "tea_bar", title: "Quầy trà bánh", gx: 17.25, gy: 1.25, standGx: 16.5, standGy: 2.0 },
    { id: "cat_game", title: "Sofa Game Mèo", gx: 16.0, gy: 10.8, standGx: 15.58, standGy: 10.68 },
  ];

  const WALL_PLANTS = [
    { id: "pl_l1", title: "Cúc vạn thọ", gx: 0.62, gy: 2.05, standGx: 1.45, standGy: 2.25, variant: 0 },
    { id: "pl_l2", title: "Hải đường đỏ", gx: 0.62, gy: 7.95, standGx: 1.5, standGy: 8.05, variant: 1 },
    { id: "pl_l3", title: "Nhài trắng kem", gx: 0.68, gy: 13.45, standGx: 1.6, standGy: 13.2, variant: 3, hasCan: true },
    { id: "pl_r1", title: "Tiên khách lai", gx: 2.75, gy: 0.62, standGx: 2.85, standGy: 1.45, variant: 4 },
    { id: "pl_r2", title: "Đồng tiền hồng", gx: 10.65, gy: 0.62, standGx: 10.65, standGy: 1.5, variant: 5 },
  ];

  // 5 Wall-Mounted Light Switches (Synced live across ALL machines via Firestore `meta` slice!)
  const WALL_LIGHT_SWITCHES = [
    {
      id: "master",
      wall: "right",
      gx: 8.48,
      gy: 0.31,
      z: 54,
      accent: "#F59E0B",
      shortTag: "ĐIỆN TỔNG",
      label: "Công tắc Điện Tổng cả phòng",
    },
    {
      id: "inno",
      wall: "right",
      gx: 3.22,
      gy: 0.31,
      z: 58,
      accent: "#FFBB00",
      shortTag: "INNO",
      label: "Công tắc đèn Khu Inno · BĐH",
    },
    {
      id: "event",
      wall: "right",
      gx: 10.62,
      gy: 0.31,
      z: 68,
      accent: "#428EFF",
      shortTag: "EVENT",
      label: "Công tắc đèn Khu Event",
    },
    {
      id: "hr",
      wall: "left",
      gx: 0.31,
      gy: 7.96,
      z: 70,
      accent: "#3EBC5C",
      shortTag: "HR",
      label: "Công tắc đèn Khu HR & Bàn chung",
    },
    {
      id: "pr",
      wall: "right",
      gx: 16.50,
      gy: 0.31,
      z: 48,
      accent: "#FF5145",
      shortTag: "PR",
      label: "Công tắc đèn Khu PR & Sofa",
    },
  ];

  // ---------- Persistent Runtime State ----------
  const runtime = {
    activeCleanup: null,
    goToDeskForWork: null,
    gameCleanup: null,
    liveSyncCallback: null,
    voiceSyncCallback: null,
    poseResetTimer: null,
    lastUserId: null,
    hasJumpedInForUser: {},
    jumpDropStart: 0,
    simulatedOnline: {},
    remoteAnim: {}, // { personId: { gx, gy } }
    extRemoteAnim: {}, // { personId: { gx, gy } }
    seenOfficeActions: new Map(),
    offeredTours: new Set(),
    wateredPlants: {}, // { plantId: boolean }
    waterSpray: null, // { gx, gy, expiresAt }
    coolerBubbleUntil: 0,
    exteriorMode: true,
    extMeGx: 8.40,
    extMeGy: 12.15,
    extMePose: "stand",
    selectedComicId: "comic-1",
    selectedComicPage: 0,
    comicFlipDir: "",
    camYaw: 0,
    camPitch: 1.0,
    camZoom: 1.0,
    camPanX: 0,
    camPanY: 0,
    orbitDragMode: false,
    extState: {
      doorOpeningUntil: 0,
      logoGlowUntil: 0,
      umbrellaSpinUntil: 0,
      treeBounceUntil: 0,
      gardenLampManual: null,
      dogFedUntil: 0,
      dogWalkingWithMe: false,
      dogGx: 5.15,
      dogGy: 12.25,
    },
    trashTossUntil: 0,
    coatBounceUntil: 0,
    meAtOwnDesk: false,
    meGx: 9.54,
    meGy: 1.38,
    mePose: "stand",
    colleagueWaveCode: null,
    dockTarget: null, // { code } | null (null = Room Mode "Cả phòng")
    assignOpenForCode: null,
    activeOverlay: null, // 'calendar' | 'note' | 'cat_game' | 'bookshelf' | null
    calYear: 2026,
    calMonth: 11, // Dec 2026
    hiScore: 0,
    speechBubbles: [],
    fxList: [], // character-to-character interactions (handshake / play fight)
    clickRipple: null,
  };

  const DESK_SEAT_KEY = "gdg_work_desk_v1:";

  function rememberDeskSeat(personId, seated) {
    try {
      if (seated) sessionStorage.setItem(DESK_SEAT_KEY + personId, "1");
      else sessionStorage.removeItem(DESK_SEAT_KEY + personId);
    } catch (_err) {}
  }

  function hasRememberedDeskSeat(personId) {
    try { return sessionStorage.getItem(DESK_SEAT_KEY + personId) === "1"; }
    catch (_err) { return false; }
  }

  function setDeskPose(person, record) {
    runtime.exteriorMode = false;
    runtime.meGx = record.gx;
    runtime.meGy = record.gy + 0.62;
    runtime.meAtOwnDesk = true;
    runtime.mePose = "sit";
    rememberDeskSeat(person.id, true);
    pushMyCloudPresence(person, {}, true);
  }

  function pushMyCloudPresence(me, extra, immediate) {
    if (!me || !me.id || !window.GDG_CLOUD || !window.GDG_CLOUD.publishPresence) return;
    const isExt = Boolean(runtime.exteriorMode);
    const defaultPose = isExt
      ? runtime.extMePose === "sit_cafe"
        ? "sit"
        : runtime.extMePose
      : runtime.mePose;
    window.GDG_CLOUD.publishPresence(
      Object.assign(
        {
          personId: me.id,
          tabId: (window.GDG_CLOUD && window.GDG_CLOUD.CLIENT_ID) || TAB_ID,
          online: true,
          atOwnDesk: isExt ? false : runtime.meAtOwnDesk,
          gx: isExt ? runtime.extMeGx : runtime.meGx,
          gy: isExt ? runtime.extMeGy + 16 : runtime.meGy,
          pose: defaultPose,
        },
        extra || {}
      ),
      Boolean(immediate)
    );
  }

  function isRemotePeerOutside(personId) {
    if (!window.GDG_CLOUD || !window.GDG_CLOUD.getRemotePeer) return false;
    const rem = window.GDG_CLOUD.getRemotePeer(personId);
    return Boolean(rem && rem.atOwnDesk === false && Number.isFinite(rem.gy) && rem.gy >= 16);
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
      if (!isOpenTask(t) || !window.GDG_FEATURES.canSeeTaskEvent(state, t, person)) return false;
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

    // The base can load before the separate arms. Wait for the image requests
    // to settle before building and caching any department's poses.
    if (![nohandImg, standImg, downImg, helloImg, hoorayImg].every((img) => img?.complete)) return null;
    const hasImage = (img) => Boolean(img?.naturalWidth);
    if (!hasImage(nohandImg) && !hasImage(standImg)) return null;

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

    const standBase = hasImage(standImg) ? standImg : nohandImg;
    const standArms = standBase === nohandImg && hasImage(downImg) ? downImg : null;
    const pose = (arms, height) => hasImage(nohandImg) && hasImage(arms)
      ? makeComposite(nohandImg, arms, height, 0)
      : makeComposite(standBase, standArms, height, 0);
    const frames = {
      stand: makeComposite(standBase, standArms, CH, 0),
      walk1: makeComposite(standBase, standArms, CH, 6),
      walk2: makeComposite(standBase, standArms, CH, -6),
      hello: pose(helloImg, CH),
      hooray: pose(hoorayImg, CH),
      typing: pose(downImg, 292),
      seatedHello: pose(helloImg, 292),
      // Body without arms: interactions draw their own arms (handshake / punches)
      bare: hasImage(nohandImg) ? makeComposite(nohandImg, null, CH, 0) : makeComposite(standBase, standArms, CH, 0),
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
        podIdx: slot.podIdx !== undefined ? slot.podIdx : -1,
        isGen6Table: Boolean(slot.isGen6Table),
        gen6Side: slot.side || "front",
        gen6SeatGy: Number.isFinite(slot.seatGy) ? slot.seatGy : slot.side === "back" ? slot.gy - 0.12 : 12.22,
        zoneKey: zk,
        person,
        isOnline: onlineSet.has(person.id),
        openCount: openTasks.length,
        openTasks,
      });
    }

    const assignedIds = new Set();
    const pushAssigned = (slot, person, zoneKeyOverride) => {
      if (!person || assignedIds.has(person.id)) return;
      assignedIds.add(person.id);
      pushSlot(slot, person, zoneKeyOverride);
    };

    if (byId[CLUB_SLOT.personId]) {
      pushAssigned(CLUB_SLOT, byId[CLUB_SLOT.personId], "club");
    }
    HEAD_SLOTS.forEach((s) => pushAssigned(s, byId[s.personId], "admin"));
    const vacantDeptSlots = [];
    ["HR", "Event", "PR"].forEach((tm) => {
      DEPT_SLOTS[tm].forEach((s) => {
        if (byId[s.personId]) pushAssigned(s, byId[s.personId], tm);
        else vacantDeptSlots.push({ slot: s, team: tm });
      });
    });

    // Newly added members (Gen 5, Gen 6, or any new account): fill any vacant matching department desk first,
    // then auto-seat everyone remaining around the shared long table (expanding seats dynamically — nobody is ever deskless!).
    const remainingPeople = people.filter(
      (p) => !assignedIds.has(p.id) && (!p.isTester || me.id === p.id || onlineSet.has(p.id))
    );
    const overflowPeople = [];
    remainingPeople.forEach((p) => {
      const matchIdx = vacantDeptSlots.findIndex((v) => v.team === p.team);
      if (matchIdx >= 0) {
        const picked = vacantDeptSlots.splice(matchIdx, 1)[0];
        pushAssigned(picked.slot, p, picked.team);
      } else {
        overflowPeople.push(p);
      }
    });

    overflowPeople.forEach((p, idx) => {
      const baseSeat = buildSharedTableSeat(idx);
      pushAssigned(
        {
          code: baseSeat.code,
          gx: baseSeat.gx,
          gy: baseSeat.gy,
          seatGy: baseSeat.seatGy,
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
    if (window.GDG_OFFICE_MEETING) window.GDG_OFFICE_MEETING.setContext(ctx);
    runtime.simulatedOnline[me.id] = true; // Auto-online on entry!
    let deskRecords = buildDeskRecords(state, me);
    const fixedFurniture = [
      { ...CLUB_SLOT, zoneKey: "club" },
      ...HEAD_SLOTS.map((slot) => ({ ...slot, zoneKey: "admin" })),
      ...Object.entries(DEPT_SLOTS).flatMap(([zoneKey, slots]) => slots.map((slot) => ({ ...slot, zoneKey }))),
    ];
    const myRecord = deskRecords.find((r) => r.person.id === me.id) || deskRecords[0];

    if (runtime.lastUserId !== me.id) {
      runtime.lastUserId = me.id;
      runtime.exteriorMode = true;
      runtime.meAtOwnDesk = false;
      runtime.extMeGx = 8.40;
      runtime.extMeGy = 12.15;
      runtime.extMePose = "stand";
      runtime.meGx = 9.54;
      runtime.meGy = 1.38;
      runtime.mePose = "stand";
      runtime.dockTarget = null;
      runtime.assignOpenForCode = null;
    }

    if (myRecord?.person.id === me.id && hasRememberedDeskSeat(me.id)) {
      setDeskPose(me, myRecord);
    }
    let justTriggeredLaunch = false;
    if (runtime.exteriorMode && !runtime.hasJumpedInForUser[me.id]) {
      runtime.hasJumpedInForUser[me.id] = true;
      runtime.jumpDropStart = performance.now();
      runtime.clickRipple = { gx: runtime.extMeGx, gy: runtime.extMeGy, expiresAt: Date.now() + 1250 };
      justTriggeredLaunch = true;
    }

    // Broadcast immediate presence on entry to both same-browser tabs and Cloud Firestore!
    if (presenceBus) {
      try {
        presenceBus.postMessage({ type: "sync", fromId: me.id });
      } catch (_e) {}
    }
    pushMyCloudPresence(me, {}, true);
    // Admin "Đổi TK" preview: this tab only watches, it never moves or speaks as that member.
    if (
      window.GDG_CLOUD &&
      typeof window.GDG_CLOUD.isViewingAsOther === "function" &&
      window.GDG_CLOUD.isViewingAsOther() &&
      runtime.viewAsNoticeFor !== me.id &&
      ctx &&
      typeof ctx.showToast === "function"
    ) {
      runtime.viewAsNoticeFor = me.id;
      ctx.showToast(`Đang xem Office dưới tên ${shortNameOf(me)}: chỉ xem thử, mọi người không thấy bạn di chuyển hay chat dưới tên này.`);
    }

    const helloName = shortNameOf(me);
    const launchSlotAlreadyEmpty = !justTriggeredLaunch;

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

        <!-- Clean Greeting Strip: Character Launches From Beside HELLO Into Courtyard, Leaving Slot Empty! -->
        <div class="px-hello-banner">
          <div class="px-hello-left">
            <div
              id="px-hello-launch-slot"
              class="px-hello-launch-slot ${launchSlotAlreadyEmpty ? "is-launched-empty" : ""}"
              aria-hidden="true"
            >${
              launchSlotAlreadyEmpty
                ? ""
                : `<canvas id="px-hello-launch-canvas" width="52" height="72" class="px-hello-launch-canvas"></canvas>`
            }</div>
            <h1 class="px-hello-title">
              HELLO <span class="px-hello-accent">${esc(helloName)}</span>, chúc bạn ngày làm việc với GDG-HUST vui vẻ!
            </h1>
          </div>
          <button type="button" id="px-open-computer" class="px-computer-launch" aria-label="Mở máy tính GDG" title="Mở máy tính GDG">
            <img src="assets/club/computer.png" alt="" />
          </button>
          <div class="px-hello-stickers" aria-hidden="true">
            <img src="assets/club/cloud1.png" alt="" class="px-art" style="height:18px;" />
            <img src="assets/club/b1-blue.png" alt="" class="px-art" style="height:30px;" />
            <img src="assets/club/c7-yellow.png" alt="" class="px-art" style="height:30px;" />
            <img src="assets/club/disk.png" alt="" class="px-art" style="height:24px;" />
            <img src="assets/club/sandglass.png" alt="" class="px-art" style="height:24px;" />
            <img src="assets/club/doc.png" alt="" class="px-art" style="height:22px;" />
          </div>
        </div>

        <!-- Isometric & Multi-Angle 360° 3D Viewport (2x Retina Canvas) -->
        <div id="px-stage-wrap" class="px-stage-wrap">
          <canvas id="px-office-canvas" width="2360" height="1356" class="px-office-canvas"></canvas>

          <!-- Minimalist Rotating 3D Compass (Drag directly on scene to rotate 360°; tap compass to reset view) -->
          <button
            type="button"
            id="px-cam-compass"
            class="px-cam-compass"
            title="Kéo trực tiếp trên màn hình để xoay 3D 360° · Bấm la bàn để về góc chuẩn"
            aria-label="Đặt lại góc nhìn 3D"
          >
            <svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">
              <circle cx="14" cy="14" r="11.5" fill="none" stroke="rgba(38,41,48,0.22)" stroke-width="1.3" />
              <g id="px-cam-needle" style="transform-origin:14px 14px;">
                <polygon points="14,3.8 17.2,14 10.8,14" fill="#EA4335" stroke="#18191C" stroke-width="1.1" stroke-linejoin="round" />
                <polygon points="14,24.2 17.2,14 10.8,14" fill="#E2E8F0" stroke="#18191C" stroke-width="1.1" stroke-linejoin="round" />
              </g>
            </svg>
          </button>

          <button type="button" id="px-tour-start" class="px-tour-start">? Khám phá Office</button>
          <div id="px-tour-marker" class="px-tour-marker" aria-hidden="true" hidden>↓</div>
          <aside id="px-tour-card" class="px-tour-card" aria-label="Hướng dẫn Office" hidden>
            <small id="px-tour-progress"></small>
            <strong id="px-tour-title" aria-live="polite"></strong>
            <p id="px-tour-copy"></p>
            <div class="px-tour-actions">
              <button type="button" id="px-tour-stop" aria-label="Đóng hướng dẫn">✕</button>
              <button type="button" id="px-tour-next">Tiếp</button>
              <button type="button" id="px-tour-try" hidden>Thử</button>
            </div>
          </aside>
          <div id="px-hover-tag" class="px-hover-tag hidden" role="tooltip"></div>

          <!-- Compact Persistent Shared Cloud Chat Drawer -->
          <div id="px-chat-backlog-panel" class="px-chat-backlog-panel hidden" role="region" aria-label="Lịch sử trò chuyện"></div>

          <!-- Always-Visible Bottom Chat, 3 Actions, Private/Room Switcher & Today Backlog Toggle -->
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
    const chatBacklogEl = document.getElementById("px-chat-backlog-panel");
    const boardOverlay = document.getElementById("px-board-overlay");
    const adminDockEl = document.getElementById("px-admin-dock");

    if (window.GDG_FEATURES) {
      window.GDG_FEATURES.ensureOfficeLights(state);
      if (window.GDG_FEATURES.ensureOfficeEnv) {
        window.GDG_FEATURES.ensureOfficeEnv(state);
      }
    }

    function syncDockVisibilityForMode() {
      if (miniDock) miniDock.classList.remove("hidden");
      if (runtime.exteriorMode) {
        if (adminDockEl) adminDockEl.classList.add("hidden");
      } else {
        if (adminDockEl) adminDockEl.classList.remove("hidden");
      }
      renderChatBacklogPanel();
      renderBottomDock({ force: true });
    }

    function renderChatBacklogPanel() {
      if (!chatBacklogEl) return;
      if (!runtime.chatLogOpen) {
        chatBacklogEl.classList.add("hidden");
        return;
      }
      chatBacklogEl.classList.remove("hidden");
      const F = window.GDG_FEATURES;
      const items = F ? F.getVisibleSessionChats(me) : [];

      chatBacklogEl.innerHTML = `
        <div class="px-cbl-head">
          <div>
            <strong>💬 Lịch sử phiên này (${items.length})</strong>
          </div>
          <button type="button" class="px-cbl-close" id="px-cbl-close-btn" aria-label="Đóng lịch sử chat">✕</button>
        </div>
        <div class="px-cbl-body" id="px-cbl-scroll">
          ${
            items.length === 0
              ? `<div class="px-cbl-empty">Chưa có tin nhắn nào — hãy gõ nhắn bên dưới để trò chuyện cùng mọi người nhé!</div>`
              : items
                  .map((m) => {
                    const isMine = m.fromId === me.id;
                    const dmBadge = m.toId
                      ? `<span class="px-cbl-dm-tag">Riêng ${esc(isMine ? `→ ${m.toName || "bạn"}` : "cho bạn")}</span>`
                      : "";
                    return `
                      <div class="px-cbl-row ${isMine ? "is-mine" : ""} ${m.toId ? "is-dm" : ""}">
                        <div class="px-cbl-meta">
                          <span class="px-cbl-author">${esc(isMine ? "Bạn" : m.fromName)}</span>
                          ${dmBadge}
                          <span class="px-cbl-time">${esc(m.time || "")}</span>
                        </div>
                        <div class="px-cbl-text">${esc(m.text)}</div>
                      </div>
                    `;
                  })
                  .join("")
          }
        </div>
      `;

      const closeBtn = document.getElementById("px-cbl-close-btn");
      if (closeBtn) {
        closeBtn.onclick = () => {
          runtime.chatLogOpen = false;
          renderChatBacklogPanel();
          renderBottomDock({ force: true });
        };
      }
      const scr = document.getElementById("px-cbl-scroll");
      if (scr) scr.scrollTop = scr.scrollHeight;
    }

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

    const LOGICAL_W = 1180;
    const LOGICAL_H = 678;
    const RENDER_DPR = 2;
    const ORIGIN_X = 520;
    const ORIGIN_Y = 136;
    const PIVOT_GX = 9.0;
    const PIVOT_GY = 7.0;
    const CENTER_X = 587; // ORIGIN_X + (9 - 7) * 33.5
    const CENTER_Y = 392; // ORIGIN_Y + (9 + 7) * 16.0
    const TILE_W = 33.5;
    const TILE_H = 16.0;
    const DARK_EDGE = "#262930";

    function isoProject(gx, gy, gz) {
      const yaw = runtime.camYaw || 0;
      const pitch = runtime.camPitch || 1.0;
      const zm = runtime.camZoom || 1.0;
      const dx = gx - PIVOT_GX;
      const dy = gy - PIVOT_GY;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      const rx = dx * c - dy * s;
      const ry = dx * s + dy * c;
      const isoX = (rx - ry) * TILE_W * zm;
      const isoY = ((rx + ry) * TILE_H * pitch - (gz || 0)) * zm;
      return {
        x: Math.round((CENTER_X + runtime.camPanX + isoX) * 2) / 2,
        y: Math.round((CENTER_Y + runtime.camPanY + isoY) * 2) / 2,
      };
    }

    function screenToGrid(sx, sy) {
      const yaw = runtime.camYaw || 0;
      const pitch = runtime.camPitch || 1.0;
      const zm = runtime.camZoom || 1.0;
      const ux = (sx - CENTER_X - runtime.camPanX) / (TILE_W * zm);
      const uy = (sy - CENTER_Y - runtime.camPanY) / (TILE_H * pitch * zm);
      const rx = (uy + ux) / 2;
      const ry = (uy - ux) / 2;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      return {
        gx: PIVOT_GX + (rx * c + ry * s),
        gy: PIVOT_GY + (-rx * s + ry * c),
      };
    }

    function cameraDepth(gx, gy) {
      const yaw = runtime.camYaw || 0;
      const dx = gx - PIVOT_GX;
      const dy = gy - PIVOT_GY;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      return dx * c - dy * s + (dx * s + dy * c);
    }

    function pointInIsoQuad(sx, sy, q0, q1, q2, q3) {
      const pts = [q0, q1, q2, q3];
      let hasPos = false;
      let hasNeg = false;
      for (let i = 0; i < 4; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % 4];
        const cross = (b.x - a.x) * (sy - a.y) - (b.y - a.y) * (sx - a.x);
        if (cross > 0.5) hasPos = true;
        else if (cross < -0.5) hasNeg = true;
        if (hasPos && hasNeg) return false;
      }
      return true;
    }

    function drawSpriteCrisp(img, dx, dy, dw, dh) {
      if (!img) return;
      const isCanvas = typeof img.getContext === "function";
      if (isCanvas) {
        if (!img.width || !img.height) return;
      } else if (!img.complete || !img.naturalWidth) {
        return;
      }
      g.save();
      g.imageSmoothingEnabled = false;
      g.drawImage(img, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
      g.restore();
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
      const t = [
        isoProject(gx, gy, zBottom + heightPx),
        isoProject(gx + gw, gy, zBottom + heightPx),
        isoProject(gx + gw, gy + gh, zBottom + heightPx),
        isoProject(gx, gy + gh, zBottom + heightPx),
      ];
      const b = [
        isoProject(gx, gy, zBottom),
        isoProject(gx + gw, gy, zBottom),
        isoProject(gx + gw, gy + gh, zBottom),
        isoProject(gx, gy + gh, zBottom),
      ];

      // Draw any of the 4 vertical faces that face the current 3D camera angle!
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        if (t[j].x < t[i].x - 0.05) {
          g.beginPath();
          g.moveTo(t[i].x, t[i].y);
          g.lineTo(t[j].x, t[j].y);
          g.lineTo(b[j].x, b[j].y);
          g.lineTo(b[i].x, b[i].y);
          g.closePath();
          g.fillStyle = t[i].y > t[j].y ? leftCol : rightCol;
          g.fill();
          if (outlineCol) {
            g.strokeStyle = outlineCol;
            g.lineWidth = 1.15;
            g.lineJoin = "round";
            g.stroke();
          }
        }
      }

      // Top face
      g.beginPath();
      g.moveTo(t[0].x, t[0].y);
      g.lineTo(t[1].x, t[1].y);
      g.lineTo(t[2].x, t[2].y);
      g.lineTo(t[3].x, t[3].y);
      g.closePath();
      g.fillStyle = topCol;
      g.fill();
      if (outlineCol) {
        g.strokeStyle = outlineCol;
        g.lineWidth = 1.15;
        g.lineJoin = "round";
        g.stroke();
      }
    }

    function drawLeftWallQuad(gy1, gy2, z1, z2, fillCol, borderCol, lineW) {
      const p0 = isoProject(0.30, gy1, z2);
      const p1 = isoProject(0.30, gy2, z2);
      const p2 = isoProject(0.30, gy2, z1);
      const p3 = isoProject(0.30, gy1, z1);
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
        g.lineWidth = lineW || 1.25;
        g.stroke();
      }
    }

    function drawRightWallQuad(gx1, gx2, z1, z2, fillCol, borderCol, lineW) {
      const p0 = isoProject(gx1, 0.30, z2);
      const p1 = isoProject(gx2, 0.30, z2);
      const p2 = isoProject(gx2, 0.30, z1);
      const p3 = isoProject(gx1, 0.30, z1);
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
        g.lineWidth = lineW || 1.25;
        g.stroke();
      }
    }

    function drawOnLeftWall(gyCenter, zCenter, drawFn) {
      const anchor = isoProject(0.32, gyCenter, zCenter);
      let p1 = isoProject(0.32, gyCenter + 0.5, zCenter);
      let p2 = isoProject(0.32, gyCenter - 0.5, zCenter);
      if (p2.x < p1.x) {
        const tmp = p1;
        p1 = p2;
        p2 = tmp;
      }
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const zm = runtime.camZoom || 1.0;
      g.save();
      g.translate(anchor.x, anchor.y);
      g.transform(dx / TILE_W, dy / TILE_W, 0, zm, 0, 0);
      drawFn();
      g.restore();
    }

    function drawOnRightWall(gxCenter, zCenter, drawFn) {
      const anchor = isoProject(gxCenter, 0.32, zCenter);
      let p1 = isoProject(gxCenter - 0.5, 0.32, zCenter);
      let p2 = isoProject(gxCenter + 0.5, 0.32, zCenter);
      if (p2.x < p1.x) {
        const tmp = p1;
        p1 = p2;
        p2 = tmp;
      }
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const zm = runtime.camZoom || 1.0;
      g.save();
      g.translate(anchor.x, anchor.y);
      g.transform(dx / TILE_W, dy / TILE_W, 0, zm, 0, 0);
      drawFn();
      g.restore();
    }

    const PRESENTER_SPOT = { gx: 3.46, gy: 1.66, z: 10 };

    function getBoardShareInfo() {
      if (runtime.exteriorMode) return null;
      return window.GDG_OFFICE_MEETING && typeof window.GDG_OFFICE_MEETING.getBoardState === "function"
        ? window.GDG_OFFICE_MEETING.getBoardState()
        : null;
    }

    function isPresentingAtBoard(pid) {
      if (!pid || runtime.exteriorMode) return false;
      const share = getBoardShareInfo();
      return Boolean(share && share.personId === pid && !inFx(pid));
    }

    // Logo board doubles as the meeting screen: live frames when available, else a LIVE card.
    function drawLiveScreenBoard(share, tick) {
      drawRightWallQuad(3.96, 7.64, 54, 102, "#111827", "#CBD5E1", 0.9);
      drawOnRightWall(5.80, 78, () => {
        const halfW = 1.84 * TILE_W;
        const halfH = 24;
        const v = share.video;
        if (v && v.videoWidth && v.videoHeight) {
          const scale = Math.min((halfW * 2) / v.videoWidth, (halfH * 2) / v.videoHeight);
          const w = v.videoWidth * scale;
          const h = v.videoHeight * scale;
          g.imageSmoothingEnabled = true;
          try {
            g.drawImage(v, -w / 2, -h / 2, w, h);
          } catch (_e) {}
        } else {
          g.fillStyle = "#F8FAFC";
          g.textAlign = "center";
          g.font = "800 8.6px 'Google Sans', sans-serif";
          g.fillText(share.isMe ? "Bạn đang trình bày" : `${share.name} đang trình bày`, 0, -2);
          g.fillStyle = "#FFE078";
          g.font = "700 7.4px 'Google Sans', sans-serif";
          g.fillText("Bấm bảng để xem từ bàn", 0, 10);
        }
        const pulseOn = Math.floor((tick || 0) / 12) % 2 === 0;
        g.fillStyle = pulseOn ? "#FF5145" : "#D92117";
        g.beginPath();
        g.roundRect(-halfW + 3, -halfH + 3, 24, 10, 3);
        g.fill();
        g.fillStyle = "#FFFFFF";
        g.font = "900 7px 'Google Sans', sans-serif";
        g.textAlign = "center";
        g.fillText("LIVE", -halfW + 15, -halfH + 10.5);
      });
    }

    function isPersonSpeakingMic(personId) {
      if (!personId || !window.GDG_CLOUD || typeof window.GDG_CLOUD.getVoiceState !== "function") return false;
      const vs = window.GDG_CLOUD.getVoiceState();
      return Boolean(vs && Array.isArray(vs.activeSpeakers) && vs.activeSpeakers.includes(personId));
    }

    // Webcam on: paint the live video inside the character's white face. Every character sprite is
    // drawn with its top at `topHatY` and its face centred ~28.5px below that (seated or standing).
    function drawCamFace(personId, cx, topHatY) {
      const cloud = window.GDG_CLOUD;
      const video = cloud && typeof cloud.getCamVideo === "function" ? cloud.getCamVideo(personId) : null;
      if (!video || !video.videoWidth) return;
      const r = 8.5;
      const fx = Math.round(cx);
      const fy = Math.round(topHatY + 28.5);
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const side = Math.min(vw, vh);
      const sx = (vw - side) / 2;
      const sy = Math.max(0, (vh - side) / 2 - side * 0.06); // a touch higher: faces sit above centre
      const mirror = personId === me.id;
      g.save();
      g.beginPath();
      g.arc(fx, fy, r, 0, Math.PI * 2);
      g.closePath();
      g.fillStyle = "#FFFFFF";
      g.fill();
      g.clip();
      g.imageSmoothingEnabled = true;
      if (mirror) {
        g.translate(fx * 2, 0);
        g.scale(-1, 1);
      }
      try {
        g.drawImage(video, sx, sy, side, side, fx - r, fy - r, r * 2, r * 2);
      } catch (_e) {}
      g.restore();
      g.save();
      g.beginPath();
      g.arc(fx, fy, r, 0, Math.PI * 2);
      g.lineWidth = 1.6;
      g.strokeStyle = "#18191C";
      g.stroke();
      g.restore();
    }

    function drawOnlineHeadNameTag(cx, topHatY, labelText, accentHex, isMe, personId, tick) {
      drawCamFace(personId, cx, topHatY);
      // Birthday today: a cake in front of the name (same list as the #people "Sinh nhật" tab).
      if (window.GDG_BIRTHDAYS && personId && window.GDG_BIRTHDAYS.todayPersonIds(state).has(personId)) {
        labelText = "🎂 " + labelText;
      }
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

    function getComputerScreenPoint(rec) {
      if (rec.isGen6Table) return isoProject(rec.gx, rec.gen6Side === "back" ? 11.77 : 11.43, 28);
      return rec.isFacingOut
        ? isoProject(rec.gx + 0.31, rec.gy + 0.58, rec.zBase + 34)
        : isoProject(rec.gx - 0.23, rec.gy - 0.20, rec.zBase + 33);
    }

    function getDeskScreenCenter(rec) {
      return isoProject(rec.gx, rec.gy, (rec.zBase || 0) + 22);
    }

    function getSeatedCharacterScreenPoint(rec) {
      if (rec.isGen6Table) {
        const seatGy = Number.isFinite(rec.gen6SeatGy) ? rec.gen6SeatGy : rec.gen6Side === "back" ? rec.gy - 0.12 : 12.22;
        return isoProject(rec.gx, seatGy, rec.gen6Side === "back" ? 12 : 11);
      }
      if (rec.isFacingOut) {
        return isoProject(rec.gx, rec.gy - 0.26, (rec.zBase || 0) + 13);
      }
      return isoProject(rec.gx - 0.06, rec.gy + 0.46, (rec.zBase || 0) + 12);
    }

    function getCourtyardPeers() {
      const out = [];
      if (!window.GDG_CLOUD || typeof window.GDG_CLOUD.getRemotePeer !== "function") return out;
      deskRecords.forEach((rec) => {
        if (rec.person.id === me.id || !rec.isOnline) return;
        const rem = window.GDG_CLOUD.getRemotePeer(rec.person.id);
        if (!rem || rem.atOwnDesk !== false || !Number.isFinite(rem.gy) || rem.gy < 16) return;
        const extGy = rem.gy - 16;
        if (!runtime.extRemoteAnim[rec.person.id]) {
          runtime.extRemoteAnim[rec.person.id] = { gx: rem.gx, gy: extGy };
        }
        const anim = runtime.extRemoteAnim[rec.person.id];
        anim.gx += (rem.gx - anim.gx) * 0.22;
        anim.gy += (extGy - anim.gy) * 0.22;
        const moving = Math.hypot(rem.gx - anim.gx, extGy - anim.gy) > 0.07;
        out.push({
          rec,
          gx: anim.gx,
          gy: anim.gy,
          pose: rem.pose || "stand",
          moving,
        });
      });
      return out;
    }

    function hitTestLeftWallRect(sx, sy, gy1, gy2, z1, z2) {
      if (cameraDepth(1.0, 7.0) < cameraDepth(0.0, 7.0)) return false;
      return pointInIsoQuad(
        sx,
        sy,
        isoProject(0.30, gy1, z2),
        isoProject(0.30, gy2, z2),
        isoProject(0.30, gy2, z1),
        isoProject(0.30, gy1, z1)
      );
    }

    function hitTestRightWallRect(sx, sy, gx1, gx2, z1, z2) {
      if (cameraDepth(9.0, 1.0) < cameraDepth(9.0, 0.0)) return false;
      return pointInIsoQuad(
        sx,
        sy,
        isoProject(gx1, 0.30, z2),
        isoProject(gx2, 0.30, z2),
        isoProject(gx2, 0.30, z1),
        isoProject(gx1, 0.30, z1)
      );
    }

    function hitTestCanvas(sx, sy) {
      const zm = runtime.camZoom || 1.0;

      if (runtime.exteriorMode && window.GDG_OFFICE_WORLD) {
        return window.GDG_OFFICE_WORLD.hitTestExteriorClubhouse(
          sx,
          sy,
          isoProject,
          screenToGrid,
          runtime.extState,
          getCourtyardPeers(),
          zm
        );
      }

      // 1. Hit-test ROAMING or SOFA-SEATED online colleagues inside the room first!
      for (const rec of deskRecords) {
        if (rec.person.id === me.id || !rec.isOnline || isRemotePeerOutside(rec.person.id)) continue;
        if (!isRemotePeerAtDesk(rec.person.id)) {
          const rem = window.GDG_CLOUD && window.GDG_CLOUD.getRemotePeer(rec.person.id);
          const anim = runtime.remoteAnim[rec.person.id] || rem || { gx: rec.gx, gy: rec.gy };
          const isSofaSit = Boolean(rem && rem.pose === "sit");
          const footPt = isoProject(anim.gx, anim.gy, isSofaSit ? 14 : 0);
          const topSpan = (isSofaSit ? 78 : 104) * zm;
          if (Math.abs(sx - footPt.x) <= 32 * zm && sy >= footPt.y - topSpan && sy <= footPt.y + 12 * zm) {
            return { type: "person", rec };
          }
        }
      }

      // 2. Hit-test PR Cat Mascot + PLAY badge + Pink Game Sofa
      const catPt = isoProject(16.32, 10.55, 20);
      const sofaPt = isoProject(15.85, 10.65, 12);
      if (Math.hypot(sx - catPt.x, sy - (catPt.y - 18 * zm)) < 50 * zm || Math.hypot(sx - sofaPt.x, sy - sofaPt.y) < 46 * zm) {
        return { type: "station", station: WALL_STATIONS.find((s) => s.id === "cat_game") };
      }

      // 3A. Hit-test LIVE PRESENTER standing beside the logo screen board
      const activeShare = getBoardShareInfo();
      if (activeShare && activeShare.personId && !inFx(activeShare.personId)) {
        const pFoot = isoProject(PRESENTER_SPOT.gx, PRESENTER_SPOT.gy, PRESENTER_SPOT.z);
        if (Math.abs(sx - pFoot.x) <= 28 * zm && sy >= pFoot.y - 96 * zm && sy <= pFoot.y + 10 * zm) {
          const pRec = deskRecords.find((r) => r.person.id === activeShare.personId);
          if (pRec) {
            return pRec.person.id === me.id ? { type: "logo_board" } : { type: "person", rec: pRec };
          }
        }
      }

      // 3. Hit-test YOUR OWN roaming character if standing/sitting away from own desk!
      if (!runtime.meAtOwnDesk && !isPresentingAtBoard(me.id)) {
        const isSofaSit = runtime.mePose === "sit";
        const myFoot = isoProject(runtime.meGx, runtime.meGy, isSofaSit ? 14 : 0);
        const topSpan = (isSofaSit ? 78 : 102) * zm;
        if (Math.abs(sx - myFoot.x) <= 30 * zm && sy >= myFoot.y - topSpan && sy <= myFoot.y + 10 * zm) {
          const meRec = deskRecords.find((r) => r.person.id === me.id) || myRecord;
          return { type: "self_roamer", rec: meRec };
        }
      }

      let nearestComputer;
      let computerDistance = 14 * zm;
      for (const rec of deskRecords) {
        const screen = getComputerScreenPoint(rec);
        const distance = Math.hypot(sx - screen.x, sy - screen.y);
        if (distance < computerDistance) {
          computerDistance = distance;
          nearestComputer = rec;
        }
      }
      if (nearestComputer) return { type: "computer", rec: nearestComputer };

      // 4. Hit-test SEATED characters at desks (STRICTLY the person's sprite/hat/name pill -> Private Chat!)
      for (const rec of deskRecords) {
        const isSelf = rec.person.id === me.id;
        const isOcc =
          rec.isOnline &&
          (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id)) &&
          !inFx(rec.person.id) &&
          !isPresentingAtBoard(rec.person.id);
        if (!isOcc) continue;
        const seatPt = getSeatedCharacterScreenPoint(rec);
        if (Math.abs(sx - seatPt.x) <= 29 * zm && sy >= seatPt.y - 76 * zm && sy <= seatPt.y + 10 * zm) {
          return { type: "person", rec };
        }
      }

      // 5. Hit-test individual desks & Gen 6 seat positions (Walk to desk ONLY — NEVER opens Private Chat!)
      let bestDesk = null;
      let bestDist = 42 * zm;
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
      if (Math.abs(sx - gen6Center.x) < 108 * zm && Math.abs(sy - gen6Center.y) < 32 * zm) {
        return { type: "gen6_table" };
      }

      // 5B. Hit-test Wall-Mounted Light Switches
      for (const sw of WALL_LIGHT_SWITCHES) {
        if (sw.wall === "left" && cameraDepth(1.0, 7.0) < cameraDepth(0.0, 7.0)) continue;
        if (sw.wall === "right" && cameraDepth(9.0, 1.0) < cameraDepth(9.0, 0.0)) continue;
        const pt = isoProject(sw.gx, sw.gy, sw.z);
        if (Math.hypot(sx - pt.x, sy - pt.y) <= 22 * zm) {
          return { type: "light_switch", sw };
        }
      }

      // 5C. Hit-test Interactive Wall Props (360° camera-aware!)
      if (hitTestLeftWallRect(sx, sy, 0.72, 2.25, 90, 120)) {
        return { type: "aircon" };
      }
      if (hitTestLeftWallRect(sx, sy, 12.38, 13.92, 56, 88)) {
        return { type: "bookshelf", standGx: 1.45, standGy: 12.85 };
      }
      if (hitTestRightWallRect(sx, sy, 15.78, 17.32, 76, 108)) {
        return { type: "bookshelf", standGx: 16.35, standGy: 1.55 };
      }
      if (hitTestRightWallRect(sx, sy, 9.15, 9.95, 94, 118)) {
        return { type: "wall_clock" };
      }
      if (hitTestRightWallRect(sx, sy, 3.85, 7.75, 50, 106)) {
        return { type: "logo_board" };
      }
      if (
        hitTestRightWallRect(sx, sy, 3.20, 3.76, 98, 118) ||
        hitTestRightWallRect(sx, sy, 7.84, 8.40, 98, 118)
      ) {
        return { type: "wall_sconce" };
      }

      const coatPt = isoProject(10.32, 0.65, 26);
      if (Math.hypot(sx - coatPt.x, sy - coatPt.y) <= 20 * zm) {
        return { type: "coat_rack" };
      }
      const trashPt = isoProject(17.55, 1.75, 12);
      if (Math.hypot(sx - trashPt.x, sy - trashPt.y) <= 20 * zm) {
        return { type: "trash_bin" };
      }
      const cartPt = isoProject(9.52, 4.65, 16);
      if (Math.hypot(sx - cartPt.x, sy - cartPt.y) <= 26 * zm) {
        return { type: "binder_cart" };
      }

      for (const pl of WALL_PLANTS) {
        const pt = isoProject(pl.gx, pl.gy, 22);
        if (Math.hypot(sx - pt.x, sy - pt.y) < 32 * zm) {
          return { type: "plant", plant: pl };
        }
      }

      if (hitTestLeftWallRect(sx, sy, 8.08, 12.35, 14, 115)) {
        return { type: "window_curtain" };
      }
      if (hitTestRightWallRect(sx, sy, 8.82, 10.24, 0, 90)) {
        return { type: "exit_door" };
      }

      for (const st of WALL_STATIONS) {
        let zCheck = 52;
        if (st.id === "roadmap" || st.id === "kanban") zCheck = 72;
        if (st.id === "water_cooler" || st.id === "tea_bar") zCheck = 30;
        if (st.id === "printer_hub") zCheck = 26;
        if (st.id === "cat_game") zCheck = 18;
        const pt = isoProject(st.gx, st.gy, zCheck);
        if (Math.hypot(sx - pt.x, sy - pt.y) < 52 * zm) {
          return { type: "station", station: st };
        }
      }

      const gr = screenToGrid(sx, sy);
      if (gr.gx >= 0.9 && gr.gx <= 17.6 && gr.gy >= 0.9 && gr.gy <= 14.0) {
        return { type: "floor", gx: gr.gx, gy: gr.gy };
      }
      return null;
    }

    function pushSpeechBubble(gx, gy, z, author, text, isPrivate, isExteriorOverride) {
      runtime.speechBubbles.push({
        id: "sb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        gx,
        gy,
        z: z || 96,
        author,
        text,
        isPrivate: Boolean(isPrivate),
        isExterior: isExteriorOverride !== undefined ? Boolean(isExteriorOverride) : Boolean(runtime.exteriorMode),
        expiresAt: Date.now() + 5600,
      });
      if (runtime.speechBubbles.length > 8) runtime.speechBubbles.shift();
    }

    // ========================================================================
    // ALWAYS-VISIBLE BOTTOM QUICK CHAT (Default = Room Chat; Click Person = DM!)
    // ========================================================================
    let lastBottomDockSig = "";
    let lastAdminDockSig = "";

    function getDeskSpeechAnchor(rec) {
      if (!rec) return { gx: 5.8, gy: 7.0, z: 88 };
      if (rec.isGen6Table) {
        const isBack = rec.gen6Side === "back";
        const seatGy = Number.isFinite(rec.gen6SeatGy) ? rec.gen6SeatGy : isBack ? rec.gy - 0.10 : 12.22;
        return {
          gx: rec.gx,
          gy: seatGy,
          z: isBack ? 86 : 85,
        };
      }
      if (rec.isFacingOut) {
        return {
          gx: rec.gx,
          gy: rec.gy - 0.26,
          z: (rec.zBase || 0) + 89,
        };
      }
      return {
        gx: rec.gx - 0.06,
        gy: rec.gy + 0.46,
        z: (rec.zBase || 0) + 88,
      };
    }

    function getMySpeechAnchor() {
      if (runtime.exteriorMode) {
        const isCafeSit = runtime.extMePose === "sit_cafe";
        return {
          gx: runtime.extMeGx,
          gy: runtime.extMeGy,
          z: isCafeSit ? 90 : 108,
          isExterior: true,
        };
      }
      if (isPresentingAtBoard(me.id)) {
        return {
          gx: PRESENTER_SPOT.gx,
          gy: PRESENTER_SPOT.gy,
          z: PRESENTER_SPOT.z + 98,
          isExterior: false,
        };
      }
      const meRecNow = deskRecords.find((r) => r.person.id === me.id) || myRecord;
      if (runtime.meAtOwnDesk && meRecNow) {
        const seatAnc = getDeskSpeechAnchor(meRecNow);
        return {
          gx: seatAnc.gx,
          gy: seatAnc.gy,
          z: seatAnc.z,
          isExterior: false,
        };
      }
      const isSofaSit = runtime.mePose === "sit";
      return {
        gx: runtime.meGx,
        gy: runtime.meGy,
        z: isSofaSit ? 96 : 112,
        isExterior: false,
      };
    }

    function emitMyActionOrChat(msgText, poseName, durationMs, targetPerson, cidOverride) {
      const anchor = getMySpeechAnchor();
      const isExt = Boolean(runtime.exteriorMode);
      const baseReturnPose = isExt
        ? runtime.extMePose === "sit_cafe"
          ? "sit_cafe"
          : "stand"
        : runtime.mePose === "sit"
        ? "sit"
        : "stand";
      const nextPose = poseName || (isExt ? runtime.extMePose : runtime.mePose) || "stand";

      if (runtime.poseResetTimer) {
        clearTimeout(runtime.poseResetTimer);
        runtime.poseResetTimer = null;
      }

      if (isExt) {
        runtime.extMePose = nextPose === "sit" ? "sit_cafe" : nextPose;
      } else if (runtime.meAtOwnDesk && (nextPose === "hello" || nextPose === "hooray" || nextPose === "dance")) {
        const meRecNow = deskRecords.find((r) => r.person.id === me.id) || myRecord;
        if (meRecNow) runtime.colleagueWaveCode = meRecNow.code;
      } else {
        runtime.mePose = nextPose;
      }

      const cid = cidOverride || "ch_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      const toId = targetPerson ? targetPerson.id : "";
      if (msgText) {
        window.GDG_FEATURES.recordSessionChat(me.id, { id: cid, ts: Date.now(), fromId: me.id, fromName: shortNameOf(me), toId, toName: targetPerson ? shortNameOf(targetPerson) : "", text: msgText });
        pushSpeechBubble(anchor.gx, anchor.gy, anchor.z, shortNameOf(me), msgText, Boolean(toId), anchor.isExterior);
      }

      pushMyCloudPresence(
        me,
        {
          pose: !isExt && runtime.meAtOwnDesk ? "hello" : nextPose === "sit_cafe" ? "sit" : nextPose,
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
            id: cid,
            ts: Date.now(),
            fromId: me.id,
            fromName: shortNameOf(me),
            toId,
            text: msgText,
            isExterior: isExt,
            gx: anchor.gx,
            gy: anchor.gy,
          });
        } catch (_e) {}
      }

      runtime.poseResetTimer = setTimeout(() => {
        runtime.poseResetTimer = null;
        if (isExt) {
          runtime.extMePose = baseReturnPose;
        } else if (runtime.meAtOwnDesk) {
          const meRecNow = deskRecords.find((r) => r.person.id === me.id) || myRecord;
          if (meRecNow && runtime.colleagueWaveCode === meRecNow.code) {
            runtime.colleagueWaveCode = null;
          }
          runtime.mePose = "stand";
        } else {
          runtime.mePose = baseReturnPose;
        }
        pushMyCloudPresence(me, msgText ? { chatId: "", chatText: "", chatFromName: "", chatToId: "" } : {}, true);
      }, durationMs || 1350);
    }

    // ---------- Character interactions: everyone in the Office sees them ----------
    // Sent as a public chat whose id carries the kind and target: fx_{kind}_{targetId}_{stamp}.
    const FX_KINDS = { hand: 2600, fight: 1500 }; // a fight press = 3 punches by the presser only
    const FX_PAIR_MEMORY_MS = 8000; // a counter-punch soon after keeps both standing where they were
    const fxPairSpots = {}; // "idA|idB" -> { stage, leftId, until }
    let lastFxAt = 0;

    function personAnchor(pid) {
      if (pid === me.id) return getMySpeechAnchor();
      const rec = deskRecords.find((r) => r.person.id === pid);
      if (!rec) return null;
      if (rec.isOnline && !isRemotePeerAtDesk(pid)) {
        const rem = runtime.remoteAnim[pid] || (window.GDG_CLOUD && window.GDG_CLOUD.getRemotePeer(pid));
        if (rem && Number.isFinite(rem.gx) && Number.isFinite(rem.gy)) {
          return { gx: rem.gx, gy: rem.gy, z: 110, isExterior: rem.gy >= 16 };
        }
      }
      return { gx: rec.gx, gy: rec.gy, z: (rec.zBase || 0) + 100, isExterior: false };
    }

    function startFx(kind, fromId, toId) {
      if (!FX_KINDS[kind] || !fromId || !toId || fromId === toId) return;
      const now = Date.now();
      const key = [fromId, toId].sort().join("|");
      const prev = fxPairSpots[key] && fxPairSpots[key].until > now ? fxPairSpots[key] : null;
      const stage = prev ? prev.stage : computeFxStage(fromId, toId);
      if (!stage) return;
      const leftId = prev ? prev.leftId : fromId;
      // One action per person at a time: a counter-punch replaces the punch it answers.
      runtime.fxList = runtime.fxList.filter((f) => ![f.fromId, f.toId].some((id) => id === fromId || id === toId));
      const dur = FX_KINDS[kind];
      runtime.fxList.push({ kind, fromId, toId, start: now, dur, stage, leftId });
      fxPairSpots[key] = { stage, leftId, until: now + dur + FX_PAIR_MEMORY_MS };
      if (runtime.fxList.length > 6) runtime.fxList.shift();
    }

    // Local-only preview (nothing is sent): GDG_OFFICE.previewFx("fight", "NS-01", "CLB-01")
    runtime.previewFx = (kind, fromId, toId) => startFx(kind, fromId || me.id, toId);
    if (/\/tests\/office-fx-test/.test(location.pathname)) {
      window.__officeFxDebug = { runtime, fxStage, personAnchor, drawFxPair, isoProject }; // local test harness only
    }

    function parseFxChatId(chatId) {
      const m = /^fx_(hand|fight)_(.+)_[a-z0-9]+$/.exec(String(chatId || ""));
      return m ? { kind: m[1], toId: m[2] } : null;
    }

    function sendInteraction(kind, targetPerson) {
      if (!targetPerson || targetPerson.id === me.id) return;
      if (Date.now() - lastFxAt < 1200) return;
      lastFxAt = Date.now();
      const short = shortNameOf(targetPerson);
      const text =
        kind === "fight"
          ? ["🥊 Oánh nhau với " + short + " nào!", "🥊 " + short + " ăn chưởng nè!", "🥊 Solo với " + short + " không?"][
              Math.floor(Math.random() * 3)
            ]
          : ["🤝 Bắt tay " + short + " cái nè!", "🤝 Hợp tác vui vẻ nha " + short + "!", "🤝 Chốt kèo với " + short + "!"][
              Math.floor(Math.random() * 3)
            ];
      const cid = ("fx_" + kind + "_" + targetPerson.id + "_" + Date.now().toString(36)).slice(0, 64);
      startFx(kind, me.id, targetPerson.id);
      // Public (no DM target) so the whole Office sees it.
      emitMyActionOrChat(text, kind === "fight" ? "hooray" : "hello", FX_KINDS[kind], null, cid);
    }

    // Is this person acting out an interaction right now? (Then the normal sprite is hidden.)
    function activeFxFor(pid) {
      const now = Date.now();
      return runtime.fxList.find((f) => now < f.start + f.dur && (f.fromId === pid || f.toId === pid) && fxStage(f)) || null;
    }

    function inFx(pid) {
      return Boolean(activeFxFor(pid));
    }

    function fxStage(f) {
      return (f && f.stage) || null;
    }

    // Where the pair stands: next to the target (the spot a visitor walks to), side by side on screen.
    function computeFxStage(fromId, toId) {
      const a = personAnchor(fromId);
      const b = personAnchor(toId);
      if (!a || !b || a.isExterior || b.isExterior) return null;
      let gx;
      let gy;
      const rec = deskRecords.find((r) => r.person.id === toId);
      // Standing somewhere in the room: act it out right there. Seated (or offline at a desk): step out in front of the desk.
      const targetRoaming =
        toId === me.id ? !runtime.meAtOwnDesk : Boolean(rec && rec.isOnline && !isRemotePeerAtDesk(toId));
      if (!targetRoaming && rec) {
        gx = Math.max(1.3, Math.min(17.0, rec.gx - 0.82));
        gy = Math.max(1.3, Math.min(13.5, rec.gy + 0.58));
      } else {
        gx = b.gx;
        gy = b.gy;
      }
      return { gx, gy };
    }

    // Chunky pixel arm: black sleeve from shoulder to hand, white hand (bigger when it is a fist).
    function drawPixelArm(sx, sy, hx, hy, fist) {
      const steps = Math.max(1, Math.ceil(Math.hypot(hx - sx, hy - sy)));
      g.fillStyle = "#18191C";
      for (let i = 0; i <= steps; i++) {
        const k = i / steps;
        const w = 6 - k * 1.5;
        g.fillRect(Math.round(sx + (hx - sx) * k - w / 2), Math.round(sy + (hy - sy) * k - w / 2), Math.round(w), Math.round(w));
      }
      const hs = fist ? 6 : 4;
      g.fillStyle = "#18191C";
      g.fillRect(Math.round(hx - hs / 2 - 1), Math.round(hy - hs / 2 - 1), hs + 2, hs + 2);
      g.fillStyle = "#FFFFFF";
      g.fillRect(Math.round(hx - hs / 2), Math.round(hy - hs / 2), hs, hs);
    }

    function drawImpactStar(x, y, size) {
      const r = Math.round(size);
      g.fillStyle = "#18191C";
      g.fillRect(x - r - 1, y - 2, r * 2 + 2, 4);
      g.fillRect(x - 2, y - r - 1, 4, r * 2 + 2);
      g.fillStyle = "#FBBC04";
      g.fillRect(x - r, y - 1, r * 2, 2);
      g.fillRect(x - 1, y - r, 2, r * 2);
      g.fillStyle = "#FFFFFF";
      g.fillRect(x - 1, y - 1, 2, 2);
    }

    // One participant: bare body sprite + arms posed for this frame. dir = +1 faces right.
    function drawFxFigure(pid, fx, fy, dir, arms, tick) {
      const rec = deskRecords.find((r) => r.person.id === pid);
      const person = pid === me.id ? me : rec && rec.person;
      if (!person) return;
      const zoneKey = rec ? rec.zoneKey : myRecord && myRecord.zoneKey;
      const pal = ZONE_PALETTES[zoneKey] || ZONE_PALETTES.Event;
      const frames = buildDepartmentFrames(zoneKey, imgBank);
      const footY = fy;
      g.fillStyle = "rgba(35, 38, 45, 0.2)";
      g.beginPath();
      g.ellipse(fx, footY + 2, 15, 7.5, 0, 0, Math.PI * 2);
      g.fill();
      const top = footY - 80 + arms.bodyDy;
      if (frames) drawSpriteCrisp(frames.bare || frames.stand, fx - 31, top, 62, 88);
      const shY = top + 36.4;
      const near = { x: fx + dir * 10.5, y: shY };
      const far = { x: fx - dir * 10.5, y: shY };
      // Far arm first (behind the body edge), then the arm toward the partner.
      drawPixelArm(far.x, far.y, far.x + arms.far.dx * dir, far.y + arms.far.dy, arms.far.fist);
      drawPixelArm(near.x, near.y, arms.near.x, arms.near.y, arms.near.fist);
      drawOnlineHeadNameTag(fx, top, shortNameOf(person), pal.accentHex, pid === me.id, pid, tick);
    }

    function drawFxPair(f, tick) {
      const st = fxStage(f);
      if (!st) return;
      const now = Date.now();
      const el = now - f.start;
      const t = el / f.dur;
      const base = isoProject(st.gx, st.gy, 0);
      const gap = f.kind === "fight" ? 22 : 23;
      const fromLeft = f.leftId !== f.toId;
      const fromX0 = fromLeft ? base.x - gap : base.x + gap;
      const toX0 = fromLeft ? base.x + gap : base.x - gap;
      const fromDir = fromLeft ? 1 : -1;
      const toDir = -fromDir;
      const y = base.y;
      if (f.kind === "hand") {
        // Reach out (0-12%), pump up and down, let go (last 12%).
        const reach = t < 0.12 ? t / 0.12 : t > 0.88 ? (1 - t) / 0.12 : 1;
        const pump = t > 0.12 && t < 0.88 ? Math.round(Math.sin(el / 85) * 3) : 0;
        const meetX = base.x;
        const meetY = y - 32 + pump;
        const handFor = (fx, dir) => {
          const sx = fx + dir * 10.5;
          const restX = sx + dir * 2;
          const restY = y - 20;
          return { x: restX + (meetX - dir * 2 - restX) * reach, y: restY + (meetY - restY) * reach, fist: false };
        };
        const bob = pump > 1 ? 1 : 0;
        const hang = { dx: -2, dy: 22, fist: false };
        drawFxFigure(f.fromId, fromX0, y, fromDir, { bodyDy: bob, near: handFor(fromX0, fromDir), far: hang }, tick);
        drawFxFigure(f.toId, toX0, y, toDir, { bodyDy: bob, near: handFor(toX0, toDir), far: hang }, tick);
        return;
      }
      // Play fight: only the one who pressed punches (3 jabs at the face); the other keeps a guard
      // up and flinches on each hit. They punch back by pressing 🥊 themselves.
      const PERIOD = f.dur / 3;
      const u = (el % PERIOD) / PERIOD;
      const ext = u < 0.3 ? u / 0.3 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
      const hop = (k) => -Math.round(Math.abs(Math.sin(el / 140 + k)) * 3);
      const shY = (top) => top + 36.4;
      // Fists up at chest height (faces stay visible); a punch lands on the other's face.
      const guard = (fx, dir, top) => ({ x: fx + dir * 13, y: shY(top) + 3, fist: true });
      const farGuard = { dx: 7, dy: 6, fist: true };
      const hit = ext > 0.85;
      const toX = toX0 + toDir * -1 * (hit ? 4 : 0); // knocked back away from the puncher
      const fromX = fromX0;
      const fromTop = y - 80 + hop(0);
      const toTop = y - 80 + hop(1.4) - (hit ? 1 : 0);
      const g0 = guard(fromX, fromDir, fromTop);
      const tx = toX - fromDir * 7;
      const ty = toTop + 25;
      const punchArm = { x: g0.x + (tx - g0.x) * ext, y: g0.y + (ty - g0.y) * ext, fist: true };
      drawFxFigure(f.fromId, fromX, y, fromDir, { bodyDy: hop(0), near: punchArm, far: farGuard }, tick);
      drawFxFigure(f.toId, toX, y, toDir, { bodyDy: hop(1.4) - (hit ? 1 : 0), near: guard(toX, toDir, toTop), far: farGuard }, tick);
      if (hit) {
        drawImpactStar(Math.round(toX - fromDir * 6), Math.round(toTop + 18), 5 + Math.round((ext - 0.85) * 20));
      }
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

      const activeEl = document.activeElement;
      const typingInsideDock =
        !options.force &&
        activeEl &&
        miniDock.contains(activeEl) &&
        activeEl.tagName === "INPUT";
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

      const showAssign = Boolean(targetRec && me.role === "admin" && runtime.assignOpenForCode === targetRec.code);
      const todayChatsCount =
        window.GDG_FEATURES && window.GDG_FEATURES.getVisibleSessionChats
          ? window.GDG_FEATURES.getVisibleSessionChats(me).length
          : 0;
      const nextDockSig = [
        targetRec ? targetRec.code : "",
        showAssign ? "1" : "0",
        runtime.chatLogOpen ? "L1" : "L0",
        String(todayChatsCount),
        window.GDG_OFFICE_MEETING ? window.GDG_OFFICE_MEETING.dockSignature() : "",
      ].join("|");

      if (!options.force && nextDockSig === lastBottomDockSig && miniDock.children.length > 0) {
        return;
      }
      lastBottomDockSig = nextDockSig;

      // Default = Clean Room Chat (ZERO dropdown selector!).
      // Private mode ONLY appears when the user clicks directly on a colleague!
      miniDock.innerHTML = `
        ${
          showAssign
            ? `<form id="md-assign-form" class="px-md-assign-pop">
                 <input id="md-task-title" type="text" required placeholder="Giao việc mới cho ${esc(targetShort)} (báo qua Hộp thư Web)..." />
                 <input id="md-task-due" type="date" aria-label="Hạn" />
                 <button type="submit" class="px-md-btn px-md-yellow">Giao việc</button>
               </form>`
            : ""
        }
        <div class="px-md-bar ${targetRec ? "is-private-mode" : ""}">
          ${
            targetRec
              ? `<div class="px-md-target-wrap">
                   <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:15px;width:auto;" />
                   <span class="px-md-dm-lbl">Riêng: <strong>${esc(targetShort)}</strong></span>
                   <button type="button" class="px-md-reset-room" id="md-btn-room-reset" aria-label="Quay về chat cả phòng">✕</button>
                 </div>`
              : ""
          }

          ${window.GDG_OFFICE_MEETING ? window.GDG_OFFICE_MEETING.dockHtml() : ""}

          <button type="button" class="px-md-btn px-md-wave-btn px-md-emo" id="md-btn-wave"
            title="${targetRec ? `Chào ${esc(targetShort)}` : "Chào tất cả"}" aria-label="${targetRec ? `Chào ${esc(targetShort)}` : "Chào tất cả"}">👋</button>

          <div class="px-md-actions-group" role="group" aria-label="Hành động vui">
            <button type="button" class="px-md-btn px-md-act px-md-emo" id="md-act-yay" title="Tung hoa" aria-label="Tung hoa">🎉</button>
            <button type="button" class="px-md-btn px-md-act px-md-emo" id="md-act-dance" title="Nhảy" aria-label="Nhảy">💃</button>
            ${
              targetRec
                ? `<button type="button" class="px-md-btn px-md-act px-md-emo" id="md-act-hand" title="Bắt tay ${esc(targetShort)}" aria-label="Bắt tay ${esc(targetShort)}">🤝</button>
                   <button type="button" class="px-md-btn px-md-act px-md-emo px-md-fight" id="md-act-fight" title="Oánh nhau vui với ${esc(targetShort)}" aria-label="Oánh nhau vui với ${esc(targetShort)}">🥊</button>`
                : ""
            }
          </div>

          <form id="md-chat-form" class="px-md-chat-inline">
            <input
              id="md-chat-inp"
              type="text"
              placeholder="${targetRec ? `Nhắn riêng ${esc(targetShort)}...` : "Nhắn cả phòng..."}"
              autocomplete="off"
            />
            <button type="submit" class="px-md-send">Gửi</button>
          </form>

          <button
            type="button"
            class="px-md-btn px-md-log-btn ${runtime.chatLogOpen ? "is-active" : ""}"
            id="md-btn-chatlog"
          >
            <span title="Lịch sử chat" aria-label="Lịch sử chat">💬${todayChatsCount > 0 ? ` ${todayChatsCount}` : ""}</span>
          </button>

          ${
            targetRec && me.role === "admin"
              ? `<button type="button" class="px-md-btn px-md-yellow px-md-emo" id="md-btn-assign" title="Giao việc" aria-label="Giao việc">📝</button>`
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

      if (window.GDG_OFFICE_MEETING) window.GDG_OFFICE_MEETING.bindDock(me);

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

      const actHand = document.getElementById("md-act-hand");
      if (actHand) actHand.onclick = () => sendInteraction("hand", targetPerson);
      const actFight = document.getElementById("md-act-fight");
      if (actFight) actFight.onclick = () => sendInteraction("fight", targetPerson);

      const actDance = document.getElementById("md-act-dance");
      if (actDance) {
        actDance.onclick = () => {
          const txt = targetPerson ? `Quẩy lên nào ${targetShort} ơi!` : "Quẩy lên anh em GDG ơi!";
          if (runtime.exteriorMode) {
            runtime.extMePose = "stand";
          } else if (runtime.meAtOwnDesk) {
            rememberDeskSeat(me.id, false);
            runtime.meAtOwnDesk = false;
            runtime.meGx = myRecord.gx;
            runtime.meGy = myRecord.gy + 0.68;
          }
          emitMyActionOrChat(txt, "dance", 2300, targetPerson);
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
          renderChatBacklogPanel();
          renderBottomDock({ force: true, focusChat: true });
        };
      }

      const btnChatLog = document.getElementById("md-btn-chatlog");
      if (btnChatLog) {
        btnChatLog.onclick = () => {
          runtime.chatLogOpen = !runtime.chatLogOpen;
          renderChatBacklogPanel();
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
          const teamCode = ["HR", "PR", "Event", "Inno"].includes(targetRec.person.team) ? targetRec.person.team : "Event";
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
          if (window.GDG_FEATURES && window.GDG_FEATURES.markTaskAssignedToday) {
            window.GDG_FEATURES.markTaskAssignedToday(newTask, [targetRec.person.id], me.id);
          }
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
              emailSentVia: "Hộp thư Web",
            });
          }
          ctx.saveState(
            `Đã gửi vào Hộp thư Web cho ${shortNameOf(targetRec.person)}! (Xem & gửi Gmail tổng hợp ở tab Thành viên)`
          );
          deskRecords = buildDeskRecords(state, me);
          runtime.assignOpenForCode = null;
          emitMyActionOrChat(`Mình vừa gửi việc "${title}" vào Hộp thư Web nhé!`, "hello", 1300, targetRec.person);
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
      if (mode === "computer") renderOfficeComputer();
      else if (mode === "calendar") renderClubReleaseCalendar();
      else if (mode === "note") renderClubPixelNote();
      else if (mode === "cat_game") renderCatChaseMiniGame();
      else if (mode === "bookshelf" && window.GDG_OFFICE_WORLD) {
        window.GDG_OFFICE_WORLD.renderClubBookshelfOverlay({
          boardOverlay,
          esc,
          selectedId: runtime.selectedComicId,
          pageIndex: runtime.selectedComicPage || 0,
          flipDir: runtime.comicFlipDir || "",
          onSelectBook: (bookId) => {
            runtime.selectedComicId = bookId;
            runtime.selectedComicPage = 0;
            runtime.comicFlipDir = "next";
            openOverlay("bookshelf");
          },
          onTurnPage: (nextPage, dir) => {
            runtime.selectedComicPage = Math.max(0, Number(nextPage) || 0);
            runtime.comicFlipDir = dir || "next";
            openOverlay("bookshelf");
          },
          onClose: closeOverlay,
        });
        runtime.comicFlipDir = "";
      }
    }
    function renderOfficeComputer() {
      const time = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      boardOverlay.innerHTML = `
        <button type="button" class="px-board-backdrop px-computer-dismiss" aria-label="Đóng máy tính"></button>
        <section class="px-computer-desktop" role="dialog" aria-modal="true" aria-labelledby="px-computer-title">
          <header class="px-computer-titlebar">
            <strong id="px-computer-title">Máy tính GDG</strong>
            <button type="button" class="px-computer-close" aria-label="Đóng máy tính">✕</button>
          </header>
          <nav class="px-computer-apps" aria-label="Ứng dụng trên máy tính">
            <a href="#mine"><img alt="" src="assets/club/doc.png" />Việc của mình</a>
            <a href="#events"><img alt="" src="assets/club/files.png" />Hồ sơ Event</a>
            <a href="#people"><img alt="" src="assets/club/library-green.png" />Thành viên</a>
            <button type="button" data-computer-note><img alt="" src="assets/club/c7-yellow.png" />Ghi chú</button>
          </nav>
          <footer class="px-computer-taskbar" aria-label="Thanh tác vụ">
            <a href="#home" class="px-computer-home"><img alt="" src="assets/brand.svg" />GDG</a>
            <a href="#mine" aria-label="Việc của mình" title="Việc của mình"><img alt="" src="assets/club/doc.png" /></a>
            <a href="#events" aria-label="Hồ sơ Event" title="Hồ sơ Event"><img alt="" src="assets/club/files.png" /></a>
            <span class="px-computer-clock" aria-label="Giờ hiện tại: ${time}">${time}</span>
          </footer>
        </section>`;
      const close = boardOverlay.querySelector(".px-computer-close");
      close.onclick = closeOverlay;
      boardOverlay.querySelector(".px-computer-dismiss").onclick = closeOverlay;
      boardOverlay.querySelector("[data-computer-note]").onclick = () => openOverlay("note");
      boardOverlay.querySelectorAll("a").forEach((link) => { link.onclick = closeOverlay; });
      close.focus();
    }

    function openMyComputer() {
      goToDeskForWork(me.id);
      openOverlay("computer");
    }

    mountEl.querySelector("#px-open-computer").onclick = openMyComputer;

    if (window.GDG_OFFICE) {
      window.GDG_OFFICE.openCorkboard = () => openOverlay("note");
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

    // 2. REALISTIC NATURAL OAK & CORK TASK PINBOARD (`BẢNG GHIM THÔNG BÁO & CÔNG VIỆC`)
    function renderClubPixelNote() {
      const myTasks = getTasksForPerson(state, me);
      const visibleTasks =
        me.role === "admin" || me.canViewAllTeams
          ? (state.tasks || []).filter(isOpenTask).slice(0, 9)
          : myTasks.slice(0, 9);

      const noteThemes = [
        { cls: "ck-note-yellow", pinCls: "ck-pin-red", tilt: "-1.1deg", fastType: "pin" },
        { cls: "ck-note-lined", pinCls: "ck-tape-cream", tilt: "0.8deg", fastType: "tape" },
        { cls: "ck-note-mint", pinCls: "ck-pin-blue", tilt: "-0.7deg", fastType: "pin" },
        { cls: "ck-note-pink", pinCls: "ck-pin-green", tilt: "1.0deg", fastType: "pin" },
        { cls: "ck-note-sky", pinCls: "ck-tape-cream", tilt: "-0.9deg", fastType: "tape" },
        { cls: "ck-note-cream", pinCls: "ck-pin-yellow", tilt: "0.7deg", fastType: "pin" },
      ];

      function computeTaskWorkHref(t) {
        if (me.role === "admin") {
          if (t && t.eventId) {
            return `#event/${t.eventId}/${t.sourceTab || "checklist"}`;
          }
          return "#events";
        }
        return "#mine";
      }

      boardOverlay.innerHTML = `
        <div class="px-board-backdrop" id="px-ov-bg"></div>
        <div class="ck-corkboard-frame is-realistic-cork" role="region" aria-label="Bảng ghim thông báo và công việc">
          <div class="ck-wood-miter-tl" aria-hidden="true"></div>
          <div class="ck-wood-miter-tr" aria-hidden="true"></div>
          <div class="ck-wood-miter-bl" aria-hidden="true"></div>
          <div class="ck-wood-miter-br" aria-hidden="true"></div>

          <div class="ck-cork-surface">
            <!-- Subtle Pinned Polaroid/Vinyl Club Stickers on Board Margin -->
            <div class="ck-deco-sticker ck-deco-tl" aria-hidden="true">
              <span class="ck-mini-pin" style="background:#EF4444;"></span>
              <img src="assets/club/b1-blue.png" alt="" class="px-art" />
            </div>
            <div class="ck-deco-sticker ck-deco-tr" aria-hidden="true">
              <span class="ck-mini-pin" style="background:#3B82F6;"></span>
              <img src="assets/club/cat.png" alt="" class="px-art" />
            </div>

            <!-- Close Button -->
            <button type="button" class="ck-close-btn" id="px-ov-close" aria-label="Đóng bảng ghim">✕</button>

            <!-- Top Clipped Paper Header + Quick-Pin Slip -->
            <div class="ck-top-row">
              <div class="ck-clipped-banner">
                <span class="ck-metal-clip" aria-hidden="true"></span>
                <div class="ck-banner-kicker">
                  <i style="background:#4285F4"></i><i style="background:#EA4335"></i><i style="background:#FBBC04"></i><i style="background:#34A853"></i>
                  <span>GDG ON CAMPUS · HUST</span>
                </div>
                <h2 class="ck-banner-title">Bảng Ghim Công Việc (${visibleTasks.length})</h2>
                <div class="ck-banner-sub">Bấm vào bất kỳ tờ giấy note nào để vào thẳng trang làm việc &amp; nộp kết quả</div>
              </div>

              <form id="px-note-add-form" class="ck-quick-pin-card">
                <span class="ck-tape-strip" aria-hidden="true"></span>
                <label for="px-note-inp" class="ck-quick-lbl">GHIM NHANH VIỆC MỚI LÊN BẢNG</label>
                <div class="ck-quick-row">
                  <input id="px-note-inp" type="text" required placeholder="Gõ tên việc cần ghim..." />
                  <button type="submit" class="ck-pin-submit">+ Ghim</button>
                </div>
              </form>
            </div>

            <!-- Realistic Pinned Sticky Notes Grid -->
            <div class="ck-notes-grid">
              ${
                visibleTasks.length === 0
                  ? `<div class="ck-empty-sheet">
                       <span class="ck-metal-clip" aria-hidden="true"></span>
                       <img src="assets/club/hooray.png" alt="" class="px-art" style="height:34px;width:auto;" />
                       <strong>Bảng ghim hiện không còn việc tồn!</strong>
                       <span>Tất cả đầu việc của bạn đã được hoàn thành.</span>
                     </div>`
                  : visibleTasks
                      .map((t, idx) => {
                        const th = noteThemes[idx % noteThemes.length];
                        const st =
                          me.role === "member" && t.progress && t.progress[me.id]
                            ? t.progress[me.id]
                            : t.status;
                        const tPal = ZONE_PALETTES[t.team] || ZONE_PALETTES.Event;
                        const assigneeText =
                          t.audience === "team"
                            ? `Cả mảng ${t.team}`
                            : getAssignees(t)
                                .map((pid) => (state.people || []).find((p) => p.id === pid))
                                .filter(Boolean)
                                .map((p) => shortNameOf(p))
                                .join(", ");
                        const workHref = computeTaskWorkHref(t);
                        const evObj = t.eventId ? (state.events || []).find((e) => e.id === t.eventId) : null;

                        const fastenerHtml =
                          th.fastType === "tape"
                            ? `<span class="ck-washi-top" aria-hidden="true"></span>`
                            : `<span class="ck-thumbtack ${th.pinCls}" aria-hidden="true"></span>`;

                        return `
                          <article
                            class="ck-sticky-note ${th.cls}"
                            style="--ck-tilt:${th.tilt};--ck-dept:${tPal.accentHex};"
                            data-jump-href="${esc(workHref)}"
                            data-jump-tid="${esc(t.id)}"
                            tabindex="0"
                            role="link"
                            title="Bấm để mở trang làm việc cho đầu việc này"
                          >
                            ${fastenerHtml}
                            ${
                              me.role === "admin"
                                ? `<button type="button" class="ck-note-del" data-del-tid="${esc(t.id)}" title="Gỡ tờ note này">×</button>`
                                : ""
                            }

                            <div class="ck-note-meta-top">
                              <span class="ck-dept-tag">
                                <i style="background:${tPal.accentHex};"></i>
                                <span>${esc(t.team)}</span>
                              </span>
                              ${t.due ? `<span class="ck-due-tag">Hạn ${esc(ctx.formatShortDateVN(t.due))}</span>` : ""}
                            </div>

                            <h3 class="ck-note-title">${esc(t.title)}</h3>

                            <div class="ck-note-who">
                              ${assigneeText ? `<span>Phụ trách: <strong>${esc(assigneeText)}</strong></span>` : `<span style="color:#92400E;">Chưa phân người</span>`}
                              ${evObj ? `<span class="ck-ev-line">${esc(evObj.name)}</span>` : ""}
                            </div>

                            <div class="ck-note-footer">
                              <button
                                type="button"
                                class="ck-st-chip ${st === "Đang làm" ? "is-doing" : ""}"
                                data-cycle-tid="${esc(t.id)}"
                                title="Bấm để đổi nhanh tiến độ"
                              >${esc(st)}</button>

                              <div class="ck-note-links">
                                ${
                                  t.docUrl
                                    ? `<a href="${esc(t.docUrl)}" target="_blank" rel="noopener noreferrer" class="ck-doc-chip" data-stop-jump="1">Mở file ↗</a>`
                                    : ""
                                }
                                <span class="ck-go-work">Bắt đầu →</span>
                              </div>
                            </div>
                          </article>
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

      // Stop propagation on direct Google Doc/Sheet chip so it opens in a new tab cleanly
      boardOverlay.querySelectorAll("[data-stop-jump]").forEach((linkEl) => {
        linkEl.addEventListener("click", (e) => e.stopPropagation());
      });

      // Clicking a Sticky Note jumps straight to the Task Workspace!
      boardOverlay.querySelectorAll("[data-jump-href]").forEach((cardEl) => {
        const go = () => {
          const href = cardEl.dataset.jumpHref || "#mine";
          closeOverlay();
          window.location.hash = href;
        };
        cardEl.addEventListener("click", go);
        cardEl.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            go();
          }
        });
      });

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
        const teamCode = ["HR", "PR", "Event", "Inno"].includes(me.team) ? me.team : "Event";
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
        btn.onclick = (e) => {
          e.stopPropagation();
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

    // ---------- Single-Body RPG Character Movement (Interior & Courtyard!) ----------
    let walkTween = null;
    let extWalkTween = null;
    let doorEntryTimer = null;
    let deskBlurTimer = null;

    function walkExteriorTo(destGx, destGy, onArrive) {
      const gsap = window.gsap;
      if (runtime.poseResetTimer) {
        clearTimeout(runtime.poseResetTimer);
        runtime.poseResetTimer = null;
      }

      const clampedGx = Math.max(1.3, Math.min(16.7, destGx));
      const clampedGy = Math.max(1.4, Math.min(13.2, destGy));
      runtime.clickRipple = { gx: clampedGx, gy: clampedGy, expiresAt: Date.now() + 620 };

      const dist = Math.hypot(clampedGx - runtime.extMeGx, clampedGy - runtime.extMeGy);
      if (extWalkTween) extWalkTween.kill();

      if (!gsap || dist < 0.2) {
        runtime.extMeGx = clampedGx;
        runtime.extMeGy = clampedGy;
        runtime.extMePose = "stand";
        pushMyCloudPresence(me, {}, true);
        if (onArrive) onArrive();
        return;
      }

      const dur = Math.min(1.15, Math.max(0.22, dist * 0.095));
      let stepTick = 0;
      runtime.extMePose = "walk1";
      pushMyCloudPresence(me, {}, true);

      extWalkTween = gsap.to(runtime, {
        extMeGx: clampedGx,
        extMeGy: clampedGy,
        duration: dur,
        ease: "power1.inOut",
        onUpdate: () => {
          stepTick++;
          runtime.extMePose = Math.floor(stepTick / 6) % 2 === 0 ? "walk1" : "walk2";
          pushMyCloudPresence(me, {}, false);
        },
        onComplete: () => {
          runtime.extMePose = "stand";
          pushMyCloudPresence(me, {}, true);
          if (onArrive) onArrive();
        },
      });
    }

    function walkCharacterTo(destGx, destGy, onArrive) {
      const gsap = window.gsap;
      if (runtime.poseResetTimer) {
        clearTimeout(runtime.poseResetTimer);
        runtime.poseResetTimer = null;
      }

      if (runtime.meAtOwnDesk) {
        rememberDeskSeat(me.id, false);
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

    function sitAtOwnDesk(record) {
      setDeskPose(me, record);
    }

    function goToDeskForWork(personId) {
      if (personId !== me.id || runtime.lastUserId !== me.id || !canvas.isConnected ||
          (!runtime.exteriorMode && runtime.meAtOwnDesk)) return;
      const record = deskRecords.find((item) => item.person.id === me.id);
      if (!record) return;
      walkTween?.kill();
      extWalkTween?.kill();
      clearTimeout(doorEntryTimer);
      clearTimeout(runtime.poseResetTimer);
      runtime.poseResetTimer = null;
      runtime.clickRipple = null;
      if (runtime.exteriorMode) {
        runtime.exteriorMode = false;
        runtime.extMePose = "stand";
        runtime.extState.dogWalkingWithMe = false;
        runtime.extState.doorOpeningUntil = 0;
        syncDockVisibilityForMode();
      }
      sitAtOwnDesk(record);
    }

    function cancelDeskBlur() {
      clearTimeout(deskBlurTimer);
    }

    function onOfficeBlur() {
      cancelDeskBlur();
      deskBlurTimer = setTimeout(() => {
        if (!document.hasFocus()) goToDeskForWork(me.id);
      }, 350);
    }

    function onOfficeVisibilityChange() {
      cancelDeskBlur();
      if (document.hidden) goToDeskForWork(me.id);
    }

    // STRICT SEPARATION:
    // 1) `triggerClickPerson(code)` -> ONLY when clicking directly on a person's character! Opens Private Chat + walks beside them.
    // 2) `triggerWalkToDeskOnly(code)` -> When clicking a desk! Walks to the desk ONLY (NEVER opens Private Chat!).
    function triggerClickPerson(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;
      if (rec.person.id === me.id) {
        openOverlay("note");
        return;
      }

      let targetGx = rec.gx - 0.82;
      let targetGy = rec.gy + 0.58;
      if (rec.isOnline && !isRemotePeerAtDesk(rec.person.id)) {
        const remLoc =
          runtime.remoteAnim[rec.person.id] ||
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

    function triggerWalkToDeskOnly(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      // Clicking YOUR OWN Desk -> Walk back, sit down, & open your personalized Club Pixel Note!
      if (rec.person.id === me.id) {
        if (runtime.meAtOwnDesk) {
          openOverlay("note");
          return;
        }
        walkCharacterTo(rec.gx, rec.gy + 0.62, () => {
          sitAtOwnDesk(rec);
          openOverlay("note");
        });
        return;
      }

      // Clicking someone else's desk -> ONLY walk over to that desk; NEVER open Private Chat!
      const visitGx = Math.max(1.3, Math.min(17.0, rec.gx));
      const visitGy = Math.max(1.3, Math.min(13.5, rec.gy + 0.62));
      walkCharacterTo(visitGx, visitGy, null);
    }

    function renderSharedOfficeActions() {
      const actions = state.adminLinks?.officeActions || {};
      const now = Date.now();
      for (const [key, action] of Object.entries(actions)) {
        if (!action?.id || runtime.seenOfficeActions.get(key) === action.id) continue;
        runtime.seenOfficeActions.set(key, action.id);
        const plant = WALL_PLANTS.find((item) => item.id === key);
        if (plant) runtime.wateredPlants[plant.id] = true;
        if (now - action.at > 4500 || action.at > now + 10000) continue;
        if (plant) {
          runtime.waterSpray = { gx: plant.gx + 0.25, gy: plant.gy + 0.25, expiresAt: now + 1800 };
        }
        const actor = deskRecords.find((item) => item.person.id === action.personId);
        if (!actor) continue;
        const peer = action.personId === me.id ? getMySpeechAnchor() :
          window.GDG_CLOUD?.getRemotePeer?.(action.personId);
        const onFloor = peer && peer.atOwnDesk === false && peer.gy < 16;
        const seatAnc = getDeskSpeechAnchor(actor);
        const gx = action.personId === me.id || onFloor ? peer.gx : seatAnc.gx;
        const gy = action.personId === me.id || onFloor ? peer.gy : seatAnc.gy;
        pushSpeechBubble(gx, gy, peer?.z || seatAnc.z, shortNameOf(actor.person), action.text);
      }
    }

    function shareOfficeAction(key, text) {
      const action = { id: crypto.randomUUID(), personId: me.id, text, at: Date.now() };
      (state.adminLinks.officeActions ||= {})[key] = action;
      renderSharedOfficeActions();
      ctx.saveState();
      if (presenceBus) presenceBus.postMessage({ type: "office_action", key, action });
    }

    function triggerWaterPlant(pl) {
      walkCharacterTo(pl.standGx, pl.standGy, () => {
        runtime.mePose = "hello";
        shareOfficeAction(pl.id, `Đã tưới ${pl.title}.`);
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
        else if (st.id === "printer_hub") {
          window.location.hash = "#events/docs";
        } else if (st.id === "water_cooler") {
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

    // ---------- Seamless Direct-Drag 360° 3D Orbit + Single Minimalist Compass ----------
    let camTween = null;
    function syncCompassVisual() {
      const needle = document.getElementById("px-cam-needle");
      if (needle) {
        const deg = (((runtime.camYaw || 0) * 180) / Math.PI).toFixed(1);
        needle.style.transform = `rotate(${deg}deg)`;
      }
    }
    function animateCameraTo(targetProps) {
      const gsap = window.gsap;
      if (camTween) camTween.kill();
      if (gsap) {
        camTween = gsap.to(
          runtime,
          Object.assign(
            {
              duration: 0.36,
              ease: "power2.out",
              onUpdate: syncCompassVisual,
              onComplete: syncCompassVisual,
            },
            targetProps
          )
        );
      } else {
        Object.assign(runtime, targetProps);
        syncCompassVisual();
      }
    }

    const compassBtn = document.getElementById("px-cam-compass");
    if (compassBtn) {
      compassBtn.onclick = () => {
        animateCameraTo({ camYaw: 0, camPitch: 1.0, camZoom: 1.0, camPanX: 0, camPanY: 0 });
      };
    }

    let orbitSession = null;
    let suppressNextCanvasClick = false;

    canvas.addEventListener("contextmenu", (ev) => {
      if (orbitSession && orbitSession.moved) {
        ev.preventDefault();
      }
    });

    canvas.addEventListener("dblclick", () => {
      animateCameraTo({ camYaw: 0, camPitch: 1.0, camZoom: 1.0, camPanX: 0, camPanY: 0 });
    });

    canvas.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 && ev.button !== 2 && ev.button !== 1) return;
      if (camTween) camTween.kill();
      orbitSession = {
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        startYaw: runtime.camYaw || 0,
        startPitch: runtime.camPitch || 1.0,
        moved: false,
      };
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (_e) {}
    });

    // Zero black hover tooltip boxes anywhere — direct drag (>6px) orbits 3D 360°, click (<=6px) interacts!
    canvas.addEventListener("pointermove", (ev) => {
      if (orbitSession && ev.pointerId === orbitSession.pointerId) {
        const dx = ev.clientX - orbitSession.startX;
        const dy = ev.clientY - orbitSession.startY;
        if (!orbitSession.moved && Math.hypot(dx, dy) > 6) {
          orbitSession.moved = true;
          canvas.style.cursor = "grabbing";
        }
        if (orbitSession.moved) {
          runtime.camYaw = orbitSession.startYaw + dx * 0.0075;
          runtime.camPitch = Math.max(0.72, Math.min(1.30, orbitSession.startPitch + dy * 0.0022));
          syncCompassVisual();
        }
        if (hoverTag) hoverTag.classList.add("hidden");
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / rect.width) * LOGICAL_W;
      const sy = ((ev.clientY - rect.top) / rect.height) * LOGICAL_H;
      const hit = hitTestCanvas(sx, sy);
      canvas.style.cursor = hit ? "pointer" : "default";
      if (hoverTag) hoverTag.classList.add("hidden");
    });

    const endOrbitPointer = (ev) => {
      if (!orbitSession || ev.pointerId !== orbitSession.pointerId) return;
      if (orbitSession.moved) {
        suppressNextCanvasClick = true;
        setTimeout(() => {
          suppressNextCanvasClick = false;
        }, 90);
      }
      try {
        canvas.releasePointerCapture(ev.pointerId);
      } catch (_e) {}
      orbitSession = null;
      canvas.style.cursor = "default";
    };
    canvas.addEventListener("pointerup", endOrbitPointer);
    canvas.addEventListener("pointercancel", endOrbitPointer);

    canvas.addEventListener(
      "wheel",
      (ev) => {
        if (!ev.ctrlKey && !ev.metaKey && !ev.altKey) return;
        ev.preventDefault();
        const delta = ev.deltaY < 0 ? 0.07 : -0.07;
        runtime.camZoom = Math.max(0.76, Math.min(1.42, (runtime.camZoom || 1.0) + delta));
      },
      { passive: false }
    );

    canvas.addEventListener("pointerleave", () => {
      if (hoverTag) hoverTag.classList.add("hidden");
    });

    function broadcastEnvSync() {
      if (presenceBus) {
        try {
          presenceBus.postMessage({
            type: "env_sync",
            officeEnv: state.adminLinks && state.adminLinks.officeEnv,
          });
        } catch (_e) {}
      }
    }

    function pickFreeExteriorCafeChair(preferredChair, preferredTableIdx) {
      const W = window.GDG_OFFICE_WORLD;
      if (!W || !Array.isArray(W.EXT_CAFE_CHAIRS)) return null;
      const peerActors = getCourtyardPeers().map((peer) => ({
        personId: peer.rec.person.id,
        gx: peer.gx,
        gy: peer.gy,
        pose: peer.pose === "sit" && !peer.moving ? "sit_cafe" : peer.pose,
      }));
      const occupied = W.getOccupiedCafeChairIds(peerActors, me.id);
      if (preferredChair && !occupied.has(preferredChair.id)) {
        return preferredChair;
      }
      const tbl =
        preferredChair && Number.isFinite(preferredChair.tableIdx)
          ? preferredChair.tableIdx
          : preferredTableIdx;
      if (Number.isFinite(tbl)) {
        const sameTableFree = W.EXT_CAFE_CHAIRS.find((c) => c.tableIdx === tbl && !occupied.has(c.id));
        if (sameTableFree) return sameTableFree;
      }
      return W.EXT_CAFE_CHAIRS.find((c) => !occupied.has(c.id)) || null;
    }

    const tourStart = document.getElementById("px-tour-start");
    const tourCard = document.getElementById("px-tour-card");
    const tourMarker = document.getElementById("px-tour-marker");
    const tourNext = document.getElementById("px-tour-next");
    const tourTry = document.getElementById("px-tour-try");
    const tourKey = "gdg-office-tour-v1-" + me.id;
    let tourIndex = -1;
    let lastTourTarget = null;
    let lastTourTick = -Infinity;
    let cameraFocusedForTourStep = false;
    const tourSteps = [
      { title: "Chào mừng đến với GDG-HUST!", copy: "Nhiều đồ vật trong Office có thể chạm để tương tác. Bấm tay nắm cửa để vào thử nhé.", hit: "ext_front_door", point: () => [8.40, 10.25, 42], outside: true },
      { title: "Trò chuyện cùng phòng", copy: "Chạm khung nhập bên dưới. Bạn có thể nhắn cho cả phòng hoặc mở lịch sử của phiên này.", element: "md-chat-inp" },
      { title: "Đọc sách", copy: "Chạm giá sách trên tường rồi chọn một cuốn để lật trang.", hit: "bookshelf", point: () => [0, 13.15, 72] },
      { title: "Chơi cùng mèo", copy: "Chạm mèo cạnh ghế hồng để mở trò chơi. Đóng trò chơi để tiếp tục.", hit: "station", station: "cat_game", point: () => [16.32, 10.55, 22] },
      { title: "Nhắn riêng", copy: "Chạm vào nhân vật của một bạn đang online để mở khung nhắn riêng. Nếu đang vắng, bạn có thể bỏ qua.", hit: "person", person: true },
      { title: "Kéo rèm", copy: "Chạm cửa sổ lớn để đóng hoặc mở rèm.", hit: "window_curtain", point: () => [0, 10.2, 63] },
      { title: "Đổi bầu trời", copy: "Chạm đồng hồ trên tường để chuyển chế độ bầu trời của Office.", hit: "wall_clock", point: () => [9.55, 0, 106] },
      { title: "Bật hoặc tắt đèn", copy: "Chạm công tắc trên tường để đổi ánh sáng trong khu vực.", hit: "light_switch", points: () => WALL_LIGHT_SWITCHES.map(({ gx, gy, z }) => [gx, gy, z]) },
      { title: "Xem nhiệm vụ của bạn", copy: "Chạm bảng ghim để mở các việc được giao và kiểm tra hạn.", hit: "station", station: "kanban" },
      { title: "Xem lịch sự kiện", copy: "Chạm bảng lịch để xem những sự kiện sắp tới.", hit: "station", station: "roadmap" },
      { title: "Ra sân", copy: "Chạm cửa từ phía trong để ra sân gặp cún.", hit: "exit_door", point: () => [9.53, 0, 45] },
      { title: "Dắt cún đi dạo", copy: "Chạm vào cún để đón cún. Khi cún đi theo, chạm vào một chỗ trống trong sân để cùng di chuyển.", hit: "ext_dog_walk", point: () => [runtime.extState.dogGx || 5.15, runtime.extState.dogGy || 12.25, 8], outside: true },
      { title: "Cho cún đi dạo", copy: "Bấm một điểm trống trong sân. Khi muốn đưa cún về, chạm lại vào cún.", hit: "ext_ground", point: () => [7.05, 12.85, 0], outside: true },
      { title: "Bạn hiểu cách dùng chưa?", copy: "Ngoài ra, bạn có thể bấm máy tính để mở Việc của mình, bật điều hòa, tưới cây cùng cả phòng và xem lịch ở tab Event. Nếu cần xem lại, nút Khám phá Office luôn có ở Tổng quan." },
    ];

    function showTourStep(index) {
      tourIndex = index;
      cameraFocusedForTourStep = false;
      lastTourTick = -Infinity;
      lastTourTarget = null;
      tourMarker.hidden = true;
      const step = tourSteps[index];
      tourCard.hidden = !step;
      tourStart.hidden = Boolean(step);
      if (!step || step.element || !step.hit) {
        animateCameraTo({ camZoom: 1.0, camPanX: 0, camPanY: 0 });
      }
      if (!step) return;
      document.getElementById("px-tour-progress").textContent = `${index + 1} / ${tourSteps.length}`;
      document.getElementById("px-tour-title").textContent = step.title;
      document.getElementById("px-tour-copy").textContent = step.copy;
      tourNext.hidden = ["ext_front_door", "exit_door"].includes(step.hit);
      tourNext.textContent = index === tourSteps.length - 1 ? "Tôi hiểu rồi" : "Bỏ qua";
      tourTry.hidden = true;
      tourTry.textContent = step.hit === "ext_front_door" ? "Vào Office" : step.hit === "exit_door" ? "Ra sân" : "Thử";
    }

    function closeTour() {
      showTourStep(-1);
    }

    function advanceTour() {
      if (tourIndex === tourSteps.length - 1) {
        try { localStorage.setItem(tourKey, "1"); } catch (_e) {}
        closeTour();
      } else if (tourIndex >= 0) showTourStep(tourIndex + 1);
    }

    function isTourHit(step, hit) {
      return Boolean(step && hit && step.hit === hit.type &&
        (!step.station || step.station === hit.station?.id) &&
        (!step.person || hit.rec?.person.id !== me.id));
    }

    function drawTourMarker(ts) {
      if (ts - lastTourTick < 70) return;
      lastTourTick = ts;
      const step = tourSteps[tourIndex];
      if (!step) return;
      const blocked = Boolean(runtime.activeOverlay);
      tourCard.hidden = blocked;
      tourMarker.hidden = true;
      lastTourTarget = null;
      tourTry.hidden = true;
      if (blocked || Boolean(step.outside) !== runtime.exteriorMode) return;
      if (step.hit === "ext_ground" && !runtime.extState.dogWalkingWithMe) return;
      const wrap = canvas.parentElement.getBoundingClientRect();
      const rect = canvas.getBoundingClientRect();
      let target;
      if (step.element) {
        const el = document.getElementById(step.element);
        if (!el) return;
        const box = el.getBoundingClientRect();
        target = { x: box.left + box.width / 2 - wrap.left, y: box.top - wrap.top + 6 };
      } else {
        const st = WALL_STATIONS.find((item) => item.id === step.station);
        let candidates = step.points?.().map((p) => isoProject(...p)) ||
          (step.point ? [isoProject(...step.point())] : st ? [isoProject(st.gx, st.gy, 72)] : []);
        if (step.person) {
          candidates = deskRecords.filter((rec) => rec.isOnline && rec.person.id !== me.id && !isRemotePeerOutside(rec.person.id))
            .map((rec) => {
              const actor = runtime.remoteAnim[rec.person.id] || window.GDG_CLOUD?.getRemotePeer(rec.person.id) || rec;
              const foot = isRemotePeerAtDesk(rec.person.id) ? getSeatedCharacterScreenPoint(rec) : isoProject(actor.gx, actor.gy, 0);
              return { x: foot.x, y: foot.y - 40 * runtime.camZoom };
            });
        }
        for (const candidate of candidates) {
          for (const [dx, dy] of [[0, 0], [0, 12], [0, -12], [14, 0], [-14, 0]]) {
            const x = candidate.x + dx;
            const y = candidate.y + dy;
            const hit = hitTestCanvas(x, y);
            if (!isTourHit(step, hit)) continue;
            if (!cameraFocusedForTourStep && !orbitSession?.moved) {
              const camZoom = 1.43;
              const scale = camZoom / runtime.camZoom;
              const focus = {
                camZoom,
                camPanX: LOGICAL_W * .55 - CENTER_X - (x - CENTER_X - runtime.camPanX) * scale,
                camPanY: LOGICAL_H * .47 - CENTER_Y - (y - CENTER_Y - runtime.camPanY) * scale,
              };
              cameraFocusedForTourStep = true;
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) Object.assign(runtime, focus);
              else animateCameraTo(focus);
            }
            if (x < 0 || x > LOGICAL_W || y < 0 || y > LOGICAL_H) continue;
            lastTourTarget = hit;
            target = { x: rect.left - wrap.left + x * rect.width / LOGICAL_W, y: rect.top - wrap.top + y * rect.height / LOGICAL_H };
            break;
          }
          if (target) break;
        }
      }
      if (!target) return;
      tourTry.hidden = false;
      tourMarker.style.left = target.x + "px";
      tourMarker.style.top = target.y + "px";
      tourMarker.hidden = false;
    }

    tourStart.onclick = () => showTourStep(runtime.exteriorMode ? 0 : 1);
    document.getElementById("px-tour-stop").onclick = closeTour;
    tourNext.onclick = advanceTour;
    tourTry.onclick = () => {
      const step = tourSteps[tourIndex];
      if (step?.element) {
        const field = document.getElementById(step.element);
        if (!field) return;
        field.focus();
        if (tourSteps[tourIndex] === step) advanceTour();
      } else if (lastTourTarget) {
        handleOfficeHit(lastTourTarget);
      }
    };
    function completeChatTourStep(event) {
      if (event.target.id === tourSteps[tourIndex]?.element) advanceTour();
    }
    miniDock.addEventListener("focusin", completeChatTourStep);
    miniDock.addEventListener("click", completeChatTourStep);
    try {
      if (!localStorage.getItem(tourKey) && !runtime.offeredTours.has(me.id)) {
        runtime.offeredTours.add(me.id);
        showTourStep(runtime.exteriorMode ? 0 : 1);
      }
    } catch (_e) {}

    canvas.addEventListener("click", (ev) => {
      if (suppressNextCanvasClick) {
        suppressNextCanvasClick = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / rect.width) * LOGICAL_W;
      const sy = ((ev.clientY - rect.top) / rect.height) * LOGICAL_H;
      const hit = hitTestCanvas(sx, sy);
      if (hit) handleOfficeHit(hit);
    });

    function handleOfficeHit(hit) {
      const step = tourSteps[tourIndex];
      if (isTourHit(step, hit) && !["ext_front_door", "exit_door", "ext_dog_walk"].includes(hit.type) &&
          (hit.type !== "ext_ground" || runtime.extState.dogWalkingWithMe)) advanceTour();
      // Exterior 3D Clubhouse, Café (1-Person-Per-Chair!), Puppy & Courtyard Social Interactions
      if (runtime.exteriorMode) {
        if (hit.type === "ext_front_door") {
          walkExteriorTo(8.40, 10.55, () => {
            runtime.extState.doorOpeningUntil = Date.now() + 420;
            clearTimeout(doorEntryTimer);
            doorEntryTimer = setTimeout(() => {
              runtime.exteriorMode = false;
              runtime.meAtOwnDesk = false;
              runtime.meGx = 9.54;
              runtime.meGy = 1.38;
              runtime.mePose = "stand";
              pushMyCloudPresence(me, {}, true);
              syncDockVisibilityForMode();
              if (tourSteps[tourIndex]?.hit === "ext_front_door") advanceTour();
            }, 340);
          });
        } else if (hit.type === "ext_person" && hit.rec) {
          // Click ONLY on a colleague's character in courtyard -> open Private Chat & walk beside them!
          openMiniDock(hit.rec.code);
          walkExteriorTo(hit.gx - 0.72, hit.gy + 0.35, null);
        } else if (hit.type === "ext_cafe_chair" || hit.type === "ext_cafe_table") {
          const chosenChair = pickFreeExteriorCafeChair(
            hit.type === "ext_cafe_chair" ? hit.chair : null,
            hit.type === "ext_cafe_table" ? hit.tableIdx : undefined
          );
          if (!chosenChair) {
            walkExteriorTo(14.05, 8.15, () => {
              pushSpeechBubble(
                runtime.extMeGx,
                runtime.extMeGy,
                104,
                shortNameOf(me),
                "4 ghế cà phê đã có người ngồi hết rồi, đứng chill cạnh bàn nhé!",
                false,
                true
              );
            });
            return;
          }
          walkExteriorTo(chosenChair.gx, chosenChair.gy, () => {
            // Re-verify chair is still unoccupied on arrival so two people NEVER overlap!
            const finalChair = pickFreeExteriorCafeChair(chosenChair, chosenChair.tableIdx);
            if (!finalChair) {
              runtime.extMePose = "stand";
              pushMyCloudPresence(me, { pose: "stand" }, true);
              return;
            }
            runtime.extMeGx = finalChair.gx;
            runtime.extMeGy = finalChair.gy;
            runtime.extMePose = "sit_cafe";
            pushMyCloudPresence(me, { gx: finalChair.gx, gy: finalChair.gy + 16, pose: "sit" }, true);
            pushSpeechBubble(
              runtime.extMeGx,
              runtime.extMeGy,
              92,
              shortNameOf(me),
              "Ngồi ghế nhâm nhi ly cà phê sân vườn chill quá!",
              false,
              true
            );
          });
        } else if (hit.type === "ext_dog_feed") {
          walkExteriorTo(5.55, 12.15, () => {
            runtime.extMePose = "hello";
            runtime.extState.dogWalkingWithMe = false;
            runtime.extState.dogFedUntil = Date.now() + 6500;
            pushSpeechBubble(
              runtime.extMeGx,
              runtime.extMeGy,
              108,
              shortNameOf(me),
              "Cho cún vàng ăn hạt thơm ngon nè!",
              false,
              true
            );
            setTimeout(() => {
              if (runtime.extMePose === "hello") runtime.extMePose = "stand";
            }, 1100);
          });
        } else if (hit.type === "ext_dog_walk") {
          if (runtime.extState.dogWalkingWithMe) {
            walkExteriorTo(5.35, 12.05, () => {
              runtime.extState.dogWalkingWithMe = false;
              pushSpeechBubble(
                runtime.extMeGx,
                runtime.extMeGy,
                108,
                shortNameOf(me),
                "Ngoan nha, buộc dây về chuồng nghỉ ngơi nè!",
                false,
                true
              );
            });
          } else {
            walkExteriorTo(hit.gx + 0.55, hit.gy + 0.25, () => {
              runtime.extState.dogWalkingWithMe = true;
              if (tourSteps[tourIndex]?.hit === "ext_dog_walk") advanceTour();
              pushSpeechBubble(
                runtime.extMeGx,
                runtime.extMeGy,
                108,
                shortNameOf(me),
                "Tháo xích dắt cún đi dạo quanh vườn thôi!",
                false,
                true
              );
            });
          }
        } else if (hit.type === "ext_ground") {
          walkExteriorTo(hit.gx, hit.gy, null);
        } else if (hit.type === "ext_roof_logo") {
          runtime.extState.logoGlowUntil = Date.now() + 1400;
        } else if (hit.type === "ext_umbrella") {
          runtime.extState.umbrellaSpinUntil = Date.now() + 1600;
        } else if (hit.type === "ext_lamp") {
          const skyNow =
            window.GDG_FEATURES && window.GDG_FEATURES.getEffectiveSkyPhase
              ? window.GDG_FEATURES.getEffectiveSkyPhase(state)
              : "noon";
          const curLit =
            runtime.extState.gardenLampManual !== null
              ? runtime.extState.gardenLampManual
              : skyNow === "night" || skyNow === "afternoon";
          runtime.extState.gardenLampManual = !curLit;
        } else if (hit.type === "ext_tree") {
          runtime.extState.treeBounceUntil = Date.now() + 1200;

        }
        return;
      }

      if (hit.type === "light_switch") {
        if (window.GDG_FEATURES && window.GDG_FEATURES.toggleOfficeLightZone) {
          const off = window.GDG_FEATURES.toggleOfficeLightZone(state, hit.sw.id);
          shareOfficeAction("light:" + hit.sw.id, off ? "Đã tắt đèn." : "Đã bật đèn.");
          if (presenceBus) {
            try {
              presenceBus.postMessage({
                type: "lights_sync",
                officeLights: state.adminLinks && state.adminLinks.officeLights,
              });
            } catch (_e) {}
          }
        }
        return;
      }
      if (hit.type === "window_curtain") {
        if (window.GDG_FEATURES && window.GDG_FEATURES.toggleOfficeCurtains) {
          const closed = window.GDG_FEATURES.toggleOfficeCurtains(state);
          broadcastEnvSync();
          shareOfficeAction("curtains", closed ? "Đã kéo rèm." : "Đã mở rèm.");
        }
        return;
      }
      if (hit.type === "logo_board") {
        if (window.GDG_OFFICE_MEETING) window.GDG_OFFICE_MEETING.openBoard(ctx);
        return;
      }
      if (hit.type === "aircon") {
        if (window.GDG_FEATURES && window.GDG_FEATURES.toggleOfficeAc) {
          const on = window.GDG_FEATURES.toggleOfficeAc(state);
          broadcastEnvSync();
          shareOfficeAction("ac", on ? "Đã bật điều hòa 24°C." : "Đã tắt điều hòa.");
        }
        return;
      }
      if (hit.type === "bookshelf") {
        walkCharacterTo(hit.standGx || 1.45, hit.standGy || 12.85, null);
        openOverlay("bookshelf");
        return;
      }
      if (hit.type === "wall_clock") {
        if (window.GDG_FEATURES && window.GDG_FEATURES.cycleOfficeSkyMode) {
          const nextMode = window.GDG_FEATURES.cycleOfficeSkyMode(state);
          broadcastEnvSync();
          const modeLabels = {
            auto: "Bầu trời: Theo giờ thực",
            morning: "Bầu trời: Sáng nắng chói",
            noon: "Bầu trời: Trưa mát mẻ",
            afternoon: "Bầu trời: Chiều mưa rơi",
            night: "Bầu trời: Tối đầy sao",
          };
          shareOfficeAction("sky", modeLabels[nextMode] || modeLabels.auto);
        }
        return;
      }
      if (hit.type === "exit_door") {
        walkCharacterTo(9.54, 1.18, () => {
          runtime.exteriorMode = true;
          runtime.extMeGx = 8.40;
          runtime.extMeGy = 10.95;
          runtime.extMePose = "stand";
          pushMyCloudPresence(me, {}, true);
          syncDockVisibilityForMode();
          if (tourSteps[tourIndex]?.hit === "exit_door") advanceTour();
        });
        return;
      }
      if (hit.type === "wall_sconce") {
        if (window.GDG_FEATURES && window.GDG_FEATURES.toggleOfficeLightZone) {
          const off = window.GDG_FEATURES.toggleOfficeLightZone(state, "inno");
          shareOfficeAction("light:inno", off ? "Đã tắt đèn." : "Đã bật đèn.");
          if (presenceBus) {
            try {
              presenceBus.postMessage({
                type: "lights_sync",
                officeLights: state.adminLinks && state.adminLinks.officeLights,
              });
            } catch (_e) {}
          }
        }
        return;
      }
      if (hit.type === "coat_rack") {
        runtime.coatBounceUntil = Date.now() + 750;
        const anc = getMySpeechAnchor();
        pushSpeechBubble(anc.gx, anc.gy, anc.z, shortNameOf(me), "Cây treo đồ lắc lư vui ghê!");
        return;
      }
      if (hit.type === "trash_bin") {
        runtime.trashTossUntil = Date.now() + 720;
        const anc = getMySpeechAnchor();
        pushSpeechBubble(anc.gx, anc.gy, anc.z, shortNameOf(me), "Ném giấy nháp 3 điểm trúng sọt!");
        return;
      }
      if (hit.type === "binder_cart") {
        window.location.hash = "#events";
        return;
      }
      if (hit.type === "computer") openMyComputer();
      else if (hit.type === "person") triggerClickPerson(hit.rec.code);
      else if (hit.type === "desk") triggerWalkToDeskOnly(hit.rec.code);
      else if (hit.type === "self_roamer") openOverlay("note");
      else if (hit.type === "plant") triggerWaterPlant(hit.plant);
      else if (hit.type === "gen6_table") walkCharacterTo(5.2, 12.6, null);
      else if (hit.type === "station") triggerGoToStation(hit.station);
      else if (hit.type === "floor") walkCharacterTo(hit.gx, hit.gy, null);
    }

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
          btn.onclick = () => triggerWalkToDeskOnly(btn.dataset.dockVisit);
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
        if (window.GDG_OFFICE_MEETING && window.GDG_OFFICE_MEETING.isViewerOpen && window.GDG_OFFICE_MEETING.isViewerOpen()) {
          window.GDG_OFFICE_MEETING.closeViewer();
        } else if (runtime.activeOverlay) {
          closeOverlay();
        } else if (runtime.dockTarget || runtime.assignOpenForCode) {
          clearDockTarget();
        }
        return;
      }
      if (runtime.activeOverlay === "bookshelf" && window.GDG_OFFICE_WORLD) {
        const activeBook =
          window.GDG_OFFICE_WORLD.CLUB_COMIC_BOOKS.find((b) => b.id === runtime.selectedComicId) ||
          window.GDG_OFFICE_WORLD.CLUB_COMIC_BOOKS[0];
        const maxPage = (activeBook && activeBook.pages ? activeBook.pages.length : 1) - 1;
        if (e.key === "ArrowRight" && runtime.selectedComicPage < maxPage) {
          e.preventDefault();
          runtime.selectedComicPage++;
          runtime.comicFlipDir = "next";
          openOverlay("bookshelf");
        } else if (e.key === "ArrowLeft" && runtime.selectedComicPage > 0) {
          e.preventDefault();
          runtime.selectedComicPage--;
          runtime.comicFlipDir = "prev";
          openOverlay("bookshelf");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    if (presenceBus) {
      presenceBus.onmessage = (ev) => {
        const d = ev && ev.data;
        if (d?.type === "office_action" && d.action?.id && typeof d.key === "string") {
          const actions = state.adminLinks.officeActions ||= {};
          if (!actions[d.key] || actions[d.key].at <= d.action.at) actions[d.key] = d.action;
          renderSharedOfficeActions();
          return;
        }
        if (d && d.type === "lights_sync" && d.officeLights) {
          if (!state.adminLinks || typeof state.adminLinks !== "object") state.adminLinks = {};
          state.adminLinks.officeLights = d.officeLights;
          return;
        }
        if (d && d.type === "env_sync" && d.officeEnv) {
          if (!state.adminLinks || typeof state.adminLinks !== "object") state.adminLinks = {};
          state.adminLinks.officeEnv = d.officeEnv;
          return;
        }
        if (d && d.type === "chat_signal" && d.fromId && d.fromId !== me.id) {
          if (!d.toId || d.toId === me.id) {
            window.GDG_FEATURES.recordSessionChat(me.id, { ...d, id: d.id, ts: d.ts });
            renderChatBacklogPanel();
            const senderRec = deskRecords.find((r) => r.person.id === d.fromId);
            if (senderRec) {
              runtime.colleagueWaveCode = senderRec.code;
              const seatAnc = getDeskSpeechAnchor(senderRec);
              const bGx = d.isExterior && Number.isFinite(d.gx) ? d.gx : seatAnc.gx;
              const bGy = d.isExterior && Number.isFinite(d.gy) ? d.gy : seatAnc.gy;
              const bZ = d.isExterior ? 104 : seatAnc.z;
              pushSpeechBubble(
                bGx,
                bGy,
                bZ,
                d.fromName || shortNameOf(senderRec.person),
                d.text || "Chào bạn nha!",
                Boolean(d.toId),
                Boolean(d.isExterior)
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
    // ISOMETRIC HIGH-CRAFT ARCHITECTURAL & PIXEL-SPRITE SCENE RENDER LOOP
    // ========================================================================
    let rafId = null;

    function drawPixelBookshelfOnLeftWall(gyStart, zBottom) {
      drawIsoBox(0.32, gyStart, 0.44, 1.35, zBottom, 4, "#F3DFBA", "#E0C493", "#CFAF78", DARK_EDGE);
      const bookColors = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"];
      for (let i = 0; i < 4; i++) {
        const col = bookColors[i % 4];
        drawIsoBox(0.36, gyStart + 0.12 + i * 0.28, 0.32, 0.21, zBottom + 4, 12 + (i % 2) * 3, col, col, "#FFFDF7", DARK_EDGE);
      }
    }

    function drawPixelBookshelfOnRightWall(gxStart, zBottom) {
      drawIsoBox(gxStart, 0.32, 1.35, 0.44, zBottom, 4, "#F3DFBA", "#E0C493", "#CFAF78", DARK_EDGE);
      const bookColors = ["#3EBC5C", "#428EFF", "#FFBB00", "#FF5145"];
      for (let i = 0; i < 4; i++) {
        const col = bookColors[i % 4];
        drawIsoBox(gxStart + 0.12 + i * 0.28, 0.36, 0.21, 0.32, zBottom + 4, 12 + (i % 2) * 3, col, "#FFFDF7", col, DARK_EDGE);
      }
    }

    // 5-Star Wheeled Ergonomic Swivel Chair (Base + Contoured Seat + Armrests)
    function drawSwivelChairSeatAndBase(cGx, cGy, zBase, accentHex, includeBackBehind) {
      const cCenter = isoProject(cGx, cGy, zBase + 1);
      // Soft floor caster shadow
      g.fillStyle = "rgba(28, 32, 40, 0.15)";
      g.beginPath();
      g.ellipse(cCenter.x, cCenter.y + 1, 13, 6.2, 0, 0, Math.PI * 2);
      g.fill();

      // 5-Star Swivel Legs + Caster Wheels
      const spokes = [
        [-10, 2],
        [10, 2],
        [-6, 5.5],
        [6, 5.5],
        [0, -4.5],
      ];
      g.strokeStyle = "#2A2E37";
      g.lineWidth = 1.8;
      spokes.forEach(([dx, dy]) => {
        g.beginPath();
        g.moveTo(cCenter.x, cCenter.y - 1.5);
        g.lineTo(cCenter.x + dx, cCenter.y + dy);
        g.stroke();
        g.fillStyle = "#181B20";
        g.beginPath();
        g.arc(cCenter.x + dx, cCenter.y + dy + 1.1, 1.6, 0, Math.PI * 2);
        g.fill();
      });

      // Pneumatic Cylinder Stem
      const stemTop = isoProject(cGx, cGy, zBase + 6.5);
      g.strokeStyle = "#374151";
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(cCenter.x, cCenter.y - 1);
      g.lineTo(stemTop.x, stemTop.y);
      g.stroke();

      // Backrest behind seat (for outward-facing desks: CLB-01, L-01/02, E-01..03, Gen6 back)
      if (includeBackBehind) {
        drawIsoBox(cGx - 0.23, cGy - 0.18, 0.46, 0.09, zBase + 9, 15, "#323844", "#232832", "#1B1F27", DARK_EDGE);
        drawIsoBox(cGx - 0.21, cGy - 0.17, 0.42, 0.07, zBase + 23.5, 2.8, accentHex, accentHex, accentHex, DARK_EDGE);
      }

      // Contoured Dark Charcoal Cushion Seat + Chrome Side Armrests
      drawIsoBox(cGx - 0.24, cGy - 0.17, 0.48, 0.38, zBase + 6, 4.2, "#353B47", "#282D37", "#1F232B", DARK_EDGE);
      drawIsoBox(cGx - 0.27, cGy - 0.11, 0.05, 0.25, zBase + 10, 4.5, "#D1D5DB", "#9CA3AF", "#6B7280", DARK_EDGE);
      drawIsoBox(cGx + 0.22, cGy - 0.11, 0.05, 0.25, zBase + 10, 4.5, "#D1D5DB", "#9CA3AF", "#6B7280", DARK_EDGE);
    }

    function drawSwivelChairFrontBackrest(cGx, cGy, zBase, accentHex) {
      drawIsoBox(cGx - 0.23, cGy + 0.15, 0.46, 0.09, zBase + 9.5, 14.5, "#363C49", "#262B35", "#1D2129", DARK_EDGE);
      drawIsoBox(cGx - 0.21, cGy + 0.16, 0.42, 0.07, zBase + 23.5, 2.8, accentHex, accentHex, accentHex, DARK_EDGE);
    }

    // Detailed Cubicle Partition Segments (Reference Image 3 — Acoustic Putty Wall + Dept Rail + Sticky Notes!)
    function drawCubicleSpineSegment(gxStart, gw, gySpine, heightPx, railHex, seedIdx) {
      drawIsoBox(gxStart, gySpine, gw, 0.11, 0, heightPx, "#EAE3D5", "#DFD6C5", "#CFC4B0", DARK_EDGE);
      drawIsoBox(gxStart, gySpine, gw, 0.11, heightPx, 3.2, railHex, railHex, "#FFFDF9", DARK_EDGE);

      // Pinned Sticky Notes on Front Face of Cubicle Partition
      const notePalette = ["#FFE078", "#FFB4AC", "#93C5FD", "#86EFAC"];
      const n1 = notePalette[seedIdx % 4];
      const n2 = notePalette[(seedIdx + 2) % 4];
      const pA = isoProject(gxStart + 0.26, gySpine + 0.115, heightPx - 7);
      const pB = isoProject(gxStart + 0.44, gySpine + 0.115, heightPx - 7);
      const pC = isoProject(gxStart + 0.44, gySpine + 0.115, heightPx - 14);
      const pD = isoProject(gxStart + 0.26, gySpine + 0.115, heightPx - 14);
      g.beginPath();
      g.moveTo(pA.x, pA.y);
      g.lineTo(pB.x, pB.y);
      g.lineTo(pC.x, pC.y);
      g.lineTo(pD.x, pD.y);
      g.closePath();
      g.fillStyle = n1;
      g.fill();
      g.strokeStyle = "rgba(38,41,48,0.45)";
      g.lineWidth = 0.7;
      g.stroke();

      if (seedIdx % 2 === 0) {
        const qA = isoProject(gxStart + 0.56, gySpine + 0.115, heightPx - 9);
        const qB = isoProject(gxStart + 0.73, gySpine + 0.115, heightPx - 9);
        const qC = isoProject(gxStart + 0.73, gySpine + 0.115, heightPx - 15.5);
        const qD = isoProject(gxStart + 0.56, gySpine + 0.115, heightPx - 15.5);
        g.beginPath();
        g.moveTo(qA.x, qA.y);
        g.lineTo(qB.x, qB.y);
        g.lineTo(qC.x, qC.y);
        g.lineTo(qD.x, qD.y);
        g.closePath();
        g.fillStyle = n2;
        g.fill();
        g.stroke();
      }
    }

    function drawCubicleSideWing(gxWing, gyStart, gh, heightPx, railHex, showPoster) {
      drawIsoBox(gxWing, gyStart, 0.09, gh, 0, heightPx, "#EAE3D5", "#E4DCCB", "#D2C7B4", DARK_EDGE);
      drawIsoBox(gxWing, gyStart, 0.09, gh, heightPx, 3.0, railHex, railHex, "#FFFDF9", DARK_EDGE);
      if (showPoster) {
        const s0 = isoProject(gxWing + 0.095, gyStart + 0.18, heightPx - 5);
        const s1 = isoProject(gxWing + 0.095, gyStart + 0.56, heightPx - 5);
        const s2 = isoProject(gxWing + 0.095, gyStart + 0.56, heightPx - 18);
        const s3 = isoProject(gxWing + 0.095, gyStart + 0.18, heightPx - 18);
        g.beginPath();
        g.moveTo(s0.x, s0.y);
        g.lineTo(s1.x, s1.y);
        g.lineTo(s2.x, s2.y);
        g.lineTo(s3.x, s3.y);
        g.closePath();
        g.fillStyle = "#FFFDF9";
        g.fill();
        g.strokeStyle = "rgba(38,41,48,0.45)";
        g.lineWidth = 0.8;
        g.stroke();
      }
    }

    // Rich Workstation Props (Beveled Retro-Modern Monitor on Riser + Glowing Code Screen + Keyboard + Ring Binders + Lamp/Mug!)
    function drawComputerGlow(point) {
      g.save();
      const glow = g.createRadialGradient(point.x, point.y, 2, point.x, point.y, 17);
      glow.addColorStop(0, "#8fd9ffee");
      glow.addColorStop(1, "#8fd9ff00");
      g.fillStyle = glow;
      g.fillRect(point.x - 17, point.y - 17, 34, 34);
      g.restore();
    }

    function drawWorkstationProps(gx, gy, zTop, isFacingOut, isActive, accentHex, seedIdx, tick) {
      const binderPairs = [
        ["#FF5145", "#428EFF"],
        ["#3EBC5C", "#FFBB00"],
        ["#428EFF", "#FFBB00"],
        ["#FF5145", "#3EBC5C"],
      ];
      const [bCol1, bCol2] = binderPairs[Math.abs(seedIdx) % 4];

      if (isFacingOut) {
        // Keyboard closer to seated person + Monitor facing them (sculpted back shell visible to camera!)
        drawIsoBox(gx + 0.08, gy + 0.14, 0.44, 0.16, zTop, 1.8, "#F3F0E8", "#DFD9CC", "#CCC4B4", DARK_EDGE);
        // Riser + Sculpted Studio Monitor Housing
        drawIsoBox(gx + 0.10, gy + 0.36, 0.42, 0.28, zTop, 3.5, "#E6E1D5", "#D6CFC0", "#C5BCAE", DARK_EDGE);
        drawIsoBox(gx + 0.13, gy + 0.38, 0.36, 0.24, zTop + 3.5, 13.5, "#F5F2EA", "#E4DFD3", "#D2CBB9", DARK_EDGE);
        // Tiny 4-color GDG emblem dots on monitor back
        const embPt = isoProject(gx + 0.31, gy + 0.63, zTop + 11);
        if (isActive) drawComputerGlow(embPt);
        g.fillStyle = "#428EFF";
        g.fillRect(embPt.x - 3, embPt.y - 2, 2.2, 2.2);
        g.fillStyle = "#FF5145";
        g.fillRect(embPt.x + 0.5, embPt.y - 2, 2.2, 2.2);
        g.fillStyle = "#FFBB00";
        g.fillRect(embPt.x - 3, embPt.y + 1, 2.2, 2.2);
        g.fillStyle = "#3EBC5C";
        g.fillRect(embPt.x + 0.5, embPt.y + 1, 2.2, 2.2);

        // Standing Ring Binders + Mug on opposite side of desk
        drawIsoBox(gx - 0.56, gy + 0.44, 0.12, 0.24, zTop, 11.5, bCol1, bCol1, "#FFFDF9", DARK_EDGE);
        drawIsoBox(gx - 0.43, gy + 0.44, 0.12, 0.24, zTop, 11.5, bCol2, bCol2, "#FFFDF9", DARK_EDGE);
        drawIsoBox(gx - 0.22, gy + 0.26, 0.12, 0.12, zTop, 5.2, "#FFFDF9", "#E5E7EB", accentHex, DARK_EDGE);
        return;
      }

      // Front-facing workstation (Monitor Screen glows toward seated member & camera — Reference Image 3!)
      // 1) Monitor Riser Stand + Beveled Monitor Casing
      const mGx = gx - 0.46;
      const mGy = gy - 0.47;
      drawIsoBox(mGx, mGy, 0.46, 0.28, zTop, 3.6, "#E6E1D5", "#D6CFC0", "#C5BCAE", DARK_EDGE);
      drawIsoBox(mGx + 0.03, mGy + 0.02, 0.40, 0.24, zTop + 3.6, 14, "#F6F3EC", "#E5E0D4", "#D2CBB9", DARK_EDGE);

      // Dark Glass CRT/Flat Screen Face + Glowing Green/Blue Code Lines!
      const s0 = isoProject(mGx + 0.06, mGy + 0.265, zTop + 15.6);
      const s1 = isoProject(mGx + 0.40, mGy + 0.265, zTop + 15.6);
      const s2 = isoProject(mGx + 0.40, mGy + 0.265, zTop + 5.6);
      const s3 = isoProject(mGx + 0.06, mGy + 0.265, zTop + 5.6);
      if (isActive) drawComputerGlow({ x: (s0.x + s2.x) / 2, y: (s0.y + s2.y) / 2 });
      g.beginPath();
      g.moveTo(s0.x, s0.y);
      g.lineTo(s1.x, s1.y);
      g.lineTo(s2.x, s2.y);
      g.lineTo(s3.x, s3.y);
      g.closePath();
      g.fillStyle = isActive ? "#205EB1" : "#1B222C";
      g.fill();

      // Glowing code/sheet scanlines inside screen
      const lineCols = isActive
        ? ["#4ADE80", "#86EFAC", "#60A5FA", "#FACC15"]
        : ["#475569", "#64748B", "#334155", "#475569"];
      for (let ln = 0; ln < 4; ln++) {
        const zLine = zTop + 13.8 - ln * 2.1;
        const frac = isActive ? 0.55 + (((seedIdx + ln + Math.floor(tick / 20)) % 3) * 0.14) : 0.48 + (ln % 2) * 0.18;
        const lA = isoProject(mGx + 0.09, mGy + 0.268, zLine);
        const lB = isoProject(mGx + 0.09 + 0.28 * frac, mGy + 0.268, zLine);
        g.strokeStyle = lineCols[ln % 4];
        g.lineWidth = 1.35;
        g.beginPath();
        g.moveTo(lA.x, lA.y);
        g.lineTo(lB.x, lB.y);
        g.stroke();
      }

      // 2) Mechanical Keyboard + Mousepad in front of monitor
      drawIsoBox(mGx + 0.04, gy - 0.14, 0.42, 0.16, zTop, 1.8, "#F5F2EA", "#E2DDD0", "#CFC8B8", DARK_EDGE);
      drawIsoBox(mGx + 0.50, gy - 0.13, 0.13, 0.14, zTop, 1.2, "#CBD5E1", "#94A3B8", "#64748B", DARK_EDGE);

      // 3) Standing Ring Binders + File Organizer Tray on right side of desk
      drawIsoBox(gx + 0.30, gy - 0.48, 0.12, 0.25, zTop, 12, bCol1, bCol1, "#FFFDF9", DARK_EDGE);
      drawIsoBox(gx + 0.43, gy - 0.48, 0.12, 0.25, zTop, 12, bCol2, bCol2, "#FFFDF9", DARK_EDGE);
      // White spine label ticks
      drawIsoBox(gx + 0.31, gy - 0.25, 0.09, 0.02, zTop + 7, 3, "#FFFFFF", "#FFFFFF", "#FFFFFF", null);
      drawIsoBox(gx + 0.44, gy - 0.25, 0.09, 0.02, zTop + 7, 3, "#FFFFFF", "#FFFFFF", "#FFFFFF", null);

      // 4) Articulated Desk Lamp OR Coffee Mug + Sticky Note Pad
      if (seedIdx % 2 === 0) {
        const lampBase = isoProject(gx + 0.52, gy - 0.04, zTop + 1);
        const lampJoint = isoProject(gx + 0.58, gy - 0.08, zTop + 11);
        const lampShade = isoProject(gx + 0.44, gy - 0.12, zTop + 15);
        g.fillStyle = "#D4AF37";
        g.beginPath();
        g.ellipse(lampBase.x, lampBase.y, 4.5, 2.4, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = 1.1;
        g.stroke();
        g.strokeStyle = "#525866";
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(lampBase.x, lampBase.y);
        g.lineTo(lampJoint.x, lampJoint.y);
        g.lineTo(lampShade.x, lampShade.y);
        g.stroke();
        drawIsoBox(gx + 0.36, gy - 0.18, 0.16, 0.14, zTop + 13.5, 3.6, "#84CC16", "#65A30D", "#4D7C0F", DARK_EDGE);
      } else {
        drawIsoBox(gx + 0.44, gy - 0.08, 0.12, 0.12, zTop, 5.2, "#FFFDF9", accentHex, accentHex, DARK_EDGE);
        drawIsoBox(gx + 0.22, gy - 0.06, 0.16, 0.14, zTop, 1.2, "#FFE078", "#F5C842", "#D9A926", DARK_EDGE);
      }
    }

    // CONJOINED & EXECUTIVE WORKSTATION RENDERER (`gw = 1.44, gh = 0.76`)
    function renderPixelDesk(rec, tick) {
      const { gx, gy, zBase, person, zoneKey, isOnline, isFacingOut, deskTheme, podIdx } = rec;
      const pal = ZONE_PALETTES[zoneKey] || ZONE_PALETTES.Event;
      const isSelf = person?.id === me.id;
      const isOccupiedNow =
        Boolean(person) &&
        isOnline &&
        (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(person.id)) &&
        !inFx(person.id) &&
        !isPresentingAtBoard(person.id);
      const isPodDesk = Number.isInteger(podIdx) && podIdx >= 0;
      const deskW = isPodDesk ? 1.44 : 1.38;
      const halfW = deskW / 2;
      const seedIdx = podIdx >= 0 ? podIdx : Math.round(gx * 3 + gy);

      // Tabletop palettes:
      // - `gray`   -> Official Club Desk (`CLB-01`, highest tier `z=20`)
      // - `yellow` -> 2 Head Desks (`L-01`, `L-02`, middle tier `z=10`)
      // - `white`  -> Conjoined Department Cubicle Desks (`z=0`, warm studio-ivory surface)
      let topCol = "#FAF7F0";
      let leftCol = "#EAE3D4";
      let rightCol = "#D8CEBC";
      let legTop = "#DED6C6";
      let legLeft = "#CBC1AE";
      let legRight = "#B8AD99";

      if (deskTheme === "gray") {
        topCol = "#DCE1E8";
        leftCol = "#C0C7D2";
        rightCol = "#A3ACB9";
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

      // FACING OUTWARD (`CLB-01`, `L-01, L-02`, AND Back Row `E-01..E-03` of Event Cubicle Island!):
      if (isFacingOut) {
        const chairGx = gx;
        const chairGy = gy - 0.34;
        drawSwivelChairSeatAndBase(chairGx, chairGy, zBase, pal.accentHex, true);

        if (isOccupiedNow) {
          const frames = buildDepartmentFrames(zoneKey, imgBank);
          const seatScreen = isoProject(chairGx, chairGy + 0.08, zBase + 13);
          const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.1);
          if (frames) {
            const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
            drawSpriteCrisp(sprite, seatScreen.x - 29, seatScreen.y - 55 + bob, 58, 66);
          }
          drawOnlineHeadNameTag(seatScreen.x, seatScreen.y - 55 + bob, shortNameOf(person), pal.accentHex, isSelf, person.id, tick);
        }

        // Desk Legs + Conjoined/Executive Tabletop (`gy + 0.04 .. gy + 0.80`)
        drawIsoBox(gx - halfW + 0.05, gy + 0.08, 0.10, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
        drawIsoBox(gx + halfW - 0.15, gy + 0.08, 0.10, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
        drawIsoBox(gx - halfW, gy + 0.04, deskW, 0.76, zBase + 18, 4.8, topCol, leftCol, rightCol, DARK_EDGE);

        drawWorkstationProps(gx, gy, zBase + 22.8, true, isOccupiedNow, pal.accentHex, seedIdx, tick);
        return;
      }

      // FRONT-FACING CONJOINED CUBICLE WORKSTATIONS (`HR-01..02`, `E-04..06`, `PR-01..02`):
      // Desktop (`gy - 0.54 .. gy + 0.22`) seamlessly abuts the department cubicle spine behind it!
      drawIsoBox(gx - halfW + 0.05, gy - 0.48, 0.10, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
      drawIsoBox(gx + halfW - 0.15, gy - 0.48, 0.10, 0.66, zBase, 18, legTop, legLeft, legRight, DARK_EDGE);
      drawIsoBox(gx - halfW, gy - 0.54, deskW, 0.76, zBase + 18, 4.8, topCol, leftCol, rightCol, DARK_EDGE);

      drawWorkstationProps(gx, gy, zBase + 22.8, false, isOccupiedNow, pal.accentHex, seedIdx, tick);

      const chairGx = gx - 0.06;
      const chairGy = gy + (isOccupiedNow ? 0.46 : 0.27);
      drawSwivelChairSeatAndBase(chairGx, chairGy, zBase, pal.accentHex, false);

      if (isOccupiedNow) {
        const frames = buildDepartmentFrames(zoneKey, imgBank);
        const seatScreen = isoProject(chairGx, chairGy, zBase + 12);
        const bob = Math.round(Math.sin(tick * 0.07 + gx) * 1.1);
        if (frames) {
          const sprite = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
          drawSpriteCrisp(sprite, seatScreen.x - 29, seatScreen.y - 55 + bob, 58, 66);
        }
        drawSwivelChairFrontBackrest(chairGx, chairGy, zBase, pal.accentHex);
        drawOnlineHeadNameTag(seatScreen.x, seatScreen.y - 55 + bob, shortNameOf(person), pal.accentHex, isSelf, person.id, tick);
      } else {
        drawSwivelChairFrontBackrest(chairGx, chairGy, zBase, pal.accentHex);
      }
    }

    // SHARED CLUB COLLABORATION TABLE (Seats Gen 5, Gen 6 & ALL newly added members dynamically!)
    function renderGen6LongTable(tick) {
      const gen6Recs = deskRecords.filter((r) => r.isGen6Table);
      const seatMap = {};
      gen6Recs.forEach((r) => {
        seatMap[r.code] = r;
      });
      const baseCodes = new Set(GEN6_BASE_SEATS.slice(0, 8).map((s) => s.code));
      const extraBackRecs = gen6Recs.filter((r) => !baseCodes.has(r.code) && r.gen6Side === "back");
      const extraFrontRecs = gen6Recs.filter((r) => !baseCodes.has(r.code) && r.gen6Side !== "back");

      // Extra back overflow rows (if > 10 people share the long table)
      extraBackRecs.forEach((rec) => {
        const isSelf = rec.person.id === me.id;
        const isOcc =
          rec.isOnline &&
          (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id)) &&
          !inFx(rec.person.id) &&
          !isPresentingAtBoard(rec.person.id);
        const pal = ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.gen6;
        drawSwivelChairSeatAndBase(rec.gx, rec.gen6SeatGy, 0, pal.accentHex, true);
        if (isOcc) {
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const pt = isoProject(rec.gx, rec.gen6SeatGy, 12);
          const bob = Math.round(Math.sin(tick * 0.07 + rec.gx) * 1.1);
          if (frames) drawSpriteCrisp(frames.typing, pt.x - 28, pt.y - 54 + bob, 56, 64);
          drawOnlineHeadNameTag(pt.x, pt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, isSelf, rec.person.id, tick);
        }
      });

      // Back-side swivel chairs (`G6-05..08`)
      GEN6_BASE_SEATS.slice(4, 8).forEach((s) => {
        const rec = seatMap[s.code];
        if (!rec) return;
        const isSelf = rec.person.id === me.id;
        const isOcc =
          rec.isOnline &&
          (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id)) &&
          !inFx(rec.person.id) &&
          !isPresentingAtBoard(rec.person.id);
        const pal = ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.gen6;
        drawSwivelChairSeatAndBase(s.gx, s.gy - 0.14, 0, pal.accentHex, true);
        if (isOcc) {
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const pt = isoProject(s.gx, s.gy - 0.10, 12);
          const bob = Math.round(Math.sin(tick * 0.07 + s.gx) * 1.1);
          if (frames) drawSpriteCrisp(frames.typing, pt.x - 28, pt.y - 54 + bob, 56, 64);
          drawOnlineHeadNameTag(pt.x, pt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, isSelf, rec.person.id, tick);
        }
      });

      // Architectural Matte-Black Steel Block Legs + Beveled Honey-Oak Planked Conference Top
      drawIsoBox(2.58, 11.24, 0.22, 0.72, 0, 17.5, "#32363F", "#23272E", "#181B20", DARK_EDGE);
      drawIsoBox(7.62, 11.24, 0.22, 0.72, 0, 17.5, "#32363F", "#23272E", "#181B20", DARK_EDGE);
      drawIsoBox(2.32, 11.12, 5.76, 0.92, 17.5, 4.8, "#EBC992", "#D9B074", "#C49A5D", DARK_EDGE);

      // Subtle wood-plank seam lines along the conference table
      [11.42, 11.72].forEach((seamGy) => {
        const l0 = isoProject(2.38, seamGy, 22.4);
        const l1 = isoProject(8.02, seamGy, 22.4);
        g.strokeStyle = "rgba(146, 102, 46, 0.28)";
        g.lineWidth = 0.8;
        g.beginPath();
        g.moveTo(l0.x, l0.y);
        g.lineTo(l1.x, l1.y);
        g.stroke();
      });

      // Centerpiece Ceramic Succulents + Shared Red/Blue Notebooks
      drawIsoBox(5.10, 11.42, 0.22, 0.22, 22.3, 4.5, "#F8FAFC", "#E2E8F0", "#CBD5E1", DARK_EDGE);
      drawIsoBox(5.12, 11.44, 0.18, 0.18, 26.8, 5.5, "#4ADE80", "#22C55E", "#16A34A", DARK_EDGE);

      for (const slot of GEN6_BASE_SEATS.slice(4, 8)) {
        const rec = seatMap[slot.code];
        if (!rec?.isOnline || !(rec.person.id === me.id ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id))) continue;
        drawIsoBox(slot.gx - 0.18, 11.60, 0.36, 0.22, 22.3, 1.4, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
        drawComputerGlow(getComputerScreenPoint(rec));
        drawIsoBox(slot.gx - 0.17, 11.75, 0.34, 0.04, 23.7, 9.5, "#75C9FF", "#3179D1", "#334155", DARK_EDGE);
      }

      for (let i = 0; i < 4; i++) {
        const slot = GEN6_BASE_SEATS[i];
        const rec = seatMap[slot.code] || null;
        const isSelf = rec && rec.person.id === me.id;
        const isOcc = Boolean(
          rec &&
            rec.isOnline &&
            (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id)) &&
            !inFx(rec.person.id) &&
            !isPresentingAtBoard(rec.person.id)
        );

        // Open Silver Laptop with Dark Screen OR Closed Laptop + Notebook & Mug
        if (isOcc || i === 1) {
          drawIsoBox(slot.gx - 0.18, 11.42, 0.36, 0.24, 22.3, 1.4, "#E2E8F0", "#CBD5E1", "#94A3B8", DARK_EDGE);
          if (isOcc) drawComputerGlow(getComputerScreenPoint(rec));
          drawIsoBox(slot.gx - 0.17, 11.40, 0.34, 0.04, 23.7, 9.5,
            isOcc ? "#75C9FF" : "#1E293B", isOcc ? "#3179D1" : "#0F172A", "#334155", DARK_EDGE);
        } else {
          const nbCol = i % 2 === 0 ? "#EF4444" : "#3B82F6";
          drawIsoBox(slot.gx - 0.16, 11.46, 0.28, 0.22, 22.3, 1.8, nbCol, nbCol, "#FFFDF9", DARK_EDGE);
        }

        const cGy = isOcc ? 12.22 : 12.08;
        const pal = rec ? ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.gen6 : ZONE_PALETTES.gen6;
        drawSwivelChairSeatAndBase(slot.gx, cGy, 0, pal.accentHex, false);

        if (isOcc && rec) {
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const seatPt = isoProject(slot.gx, cGy, 11);
          const bob = Math.round(Math.sin(tick * 0.07 + slot.gx) * 1.1);
          if (frames) {
            const sp = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
            drawSpriteCrisp(sp, seatPt.x - 28, seatPt.y - 54 + bob, 56, 64);
          }
          drawSwivelChairFrontBackrest(slot.gx, cGy, 0, pal.accentHex);
          drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, isSelf, rec.person.id, tick);
        } else {
          drawSwivelChairFrontBackrest(slot.gx, cGy, 0, "#3EBC5C");
        }
      }

      // Render end-of-table & overflow seats (`G6-09`, `G6-10`, `G6-11+`) so EVERY added member always has a visible seat!
      extraFrontRecs.forEach((rec) => {
        const isSelf = rec.person.id === me.id;
        const isOcc =
          rec.isOnline &&
          (isSelf ? runtime.meAtOwnDesk : isRemotePeerAtDesk(rec.person.id)) &&
          !inFx(rec.person.id) &&
          !isPresentingAtBoard(rec.person.id);
        const pal = ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.gen6;
        const cGy = rec.gen6SeatGy;
        drawSwivelChairSeatAndBase(rec.gx, cGy, 0, pal.accentHex, false);
        if (isOcc) {
          const frames = buildDepartmentFrames(rec.zoneKey, imgBank);
          const seatPt = isoProject(rec.gx, cGy, 11);
          const bob = Math.round(Math.sin(tick * 0.07 + rec.gx) * 1.1);
          if (frames) {
            const sp = runtime.colleagueWaveCode === rec.code ? frames.seatedHello : frames.typing;
            drawSpriteCrisp(sp, seatPt.x - 28, seatPt.y - 54 + bob, 56, 64);
          }
          drawSwivelChairFrontBackrest(rec.gx, cGy, 0, pal.accentHex);
          drawOnlineHeadNameTag(seatPt.x, seatPt.y - 54 + bob, shortNameOf(rec.person), pal.accentHex, isSelf, rec.person.id, tick);
        } else {
          drawSwivelChairFrontBackrest(rec.gx, cGy, 0, pal.accentHex);
        }
      });
    }

    function renderRoamerCharacter(tick) {
      const meRecNow = deskRecords.find((d) => d.person.id === me.id) || myRecord;
      if (!meRecNow.isOnline || runtime.meAtOwnDesk || inFx(me.id) || isPresentingAtBoard(me.id)) return;

      const pal = ZONE_PALETTES[meRecNow.zoneKey] || ZONE_PALETTES.Event;
      const frames = buildDepartmentFrames(meRecNow.zoneKey, imgBank);

      // Seated on the Corner Game Lounge Sofa (`pose === "sit"`)!
      if (runtime.mePose === "sit") {
        const seatPt = isoProject(runtime.meGx, runtime.meGy, 14);
        const bob = Math.round(Math.sin(tick * 0.08) * 1.2);
        if (frames) {
          drawSpriteCrisp(frames.typing, seatPt.x - 29, seatPt.y - 54 + bob, 58, 66);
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
        drawSpriteCrisp(sprite, footPt.x - 31 + swayX, footPt.y - 80 + hop, 62, 88);
      }
      drawOnlineHeadNameTag(footPt.x + swayX, footPt.y - 80 + hop, shortNameOf(me), pal.accentHex, true, me.id, tick);
    }

    // Architectural Cylindrical Wall Sconce + Warm Golden Light Cone (Dims when Inno zone light is OFF!)
    function drawRightWallSconce(gxPos) {
      const innoOff =
        window.GDG_FEATURES && window.GDG_FEATURES.isZoneLightOff
          ? window.GDG_FEATURES.isZoneLightOff(state, "inno")
          : false;
      if (!innoOff) {
        const topPt = isoProject(gxPos, 0.31, 108);
        const coneLeft = isoProject(gxPos - 0.65, 0.31, 56);
        const coneRight = isoProject(gxPos + 0.65, 0.31, 56);
        const grad = g.createLinearGradient(topPt.x, topPt.y, topPt.x, coneRight.y);
        grad.addColorStop(0, "rgba(255, 210, 105, 0.42)");
        grad.addColorStop(1, "rgba(255, 210, 105, 0)");
        g.beginPath();
        g.moveTo(topPt.x, topPt.y + 2);
        g.lineTo(coneLeft.x, coneLeft.y);
        g.lineTo(coneRight.x, coneRight.y);
        g.closePath();
        g.fillStyle = grad;
        g.fill();
      }

      // White & Brushed-Brass Cylindrical Sconce Fixture
      drawIsoBox(gxPos - 0.11, 0.30, 0.22, 0.18, 105, 10, "#FFFFFF", "#F1ECE1", "#DFD6C5", DARK_EDGE);
      if (!innoOff) {
        drawIsoBox(gxPos - 0.08, 0.30, 0.16, 0.14, 103, 2.5, "#FFE082", "#FFCA28", "#FFB300", null);
      }
    }

    // Tactile Architectural Wall Light Switch Plate (Mounted directly on Left or Right Wall!)
    function drawWallSwitchFixture(sw, isOff) {
      const isMaster = sw.id === "master";
      const drawPlate = () => {
        const pw = isMaster ? 18 : 14;
        const ph = isMaster ? 22 : 19;
        // Soft drop shadow on wall
        g.fillStyle = "rgba(15, 23, 42, 0.28)";
        g.beginPath();
        g.roundRect(-pw / 2 + 1.5, -ph / 2 + 1.8, pw, ph, 3);
        g.fill();

        // Warm ivory wall faceplate
        g.fillStyle = isOff ? "#E2E8F0" : "#FFFDF8";
        g.strokeStyle = "#1E293B";
        g.lineWidth = 1.3;
        g.beginPath();
        g.roundRect(-pw / 2, -ph / 2, pw, ph, 3);
        g.fill();
        g.stroke();

        // Colored top zone stripe so user immediately knows which zone switch it is
        g.fillStyle = sw.accent;
        g.fillRect(-pw / 2 + 2, -ph / 2 + 2, pw - 4, 2.5);

        // Rocker switch paddle(s) (1 rocker for zone, 2 rockers for master!)
        if (isMaster) {
          [-3.2, 3.2].forEach((rx) => {
            g.fillStyle = isOff ? "#94A3B8" : "#FFFFFF";
            g.strokeStyle = "#334155";
            g.lineWidth = 0.9;
            g.beginPath();
            g.roundRect(rx - 2.3, -3.5, 4.6, 8.5, 1.2);
            g.fill();
            g.stroke();
            // Rocker press shadow at bottom (ON) or top (OFF)
            g.fillStyle = isOff ? "#475569" : "#CBD5E1";
            g.fillRect(rx - 1.8, isOff ? -3 : 2.8, 3.6, 1.6);
          });
        } else {
          g.fillStyle = isOff ? "#94A3B8" : "#FFFFFF";
          g.strokeStyle = "#334155";
          g.lineWidth = 0.95;
          g.beginPath();
          g.roundRect(-3.2, -3.5, 6.4, 8.5, 1.3);
          g.fill();
          g.stroke();
          g.fillStyle = isOff ? "#475569" : "#CBD5E1";
          g.fillRect(-2.6, isOff ? -3 : 2.8, 5.2, 1.6);
        }

        // Glowing Night-Locator Status LED (Green = ON, Warm Amber Glow = OFF so visible in dark!)
        g.fillStyle = isOff ? "#FBBF24" : "#22C55E";
        g.beginPath();
        g.arc(0, ph / 2 - 2.8, 1.8, 0, Math.PI * 2);
        g.fill();
      };

      if (sw.wall === "left") {
        drawOnLeftWall(sw.gy, sw.z, drawPlate);
      } else {
        drawOnRightWall(sw.gx, sw.z, drawPlate);
      }
    }

    function renderFrame(ts) {
      if (!document.body.contains(canvas)) return;
      rafId = requestAnimationFrame(renderFrame);
      const tick = Math.floor((ts || 0) / 16);
      if (!runtime.exteriorMode) renderSharedOfficeActions();
      drawTourMarker(ts);

      g.setTransform(RENDER_DPR, 0, 0, RENDER_DPR, 0, 0);
      g.imageSmoothingEnabled = true;
      g.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      const env =
        window.GDG_FEATURES && window.GDG_FEATURES.ensureOfficeEnv
          ? window.GDG_FEATURES.ensureOfficeEnv(state)
          : { curtainsClosed: false, acOn: false, skyMode: "auto" };
      const skyPhase =
        window.GDG_FEATURES && window.GDG_FEATURES.getEffectiveSkyPhase
          ? window.GDG_FEATURES.getEffectiveSkyPhase(state)
          : "noon";
      const lightsEarly =
        window.GDG_FEATURES && window.GDG_FEATURES.ensureOfficeLights
          ? window.GDG_FEATURES.ensureOfficeLights(state)
          : { inno: false, event: false, hr: false, pr: false };
      const allInteriorOff = Boolean(lightsEarly.inno && lightsEarly.event && lightsEarly.hr && lightsEarly.pr);

      if (runtime.exteriorMode && window.GDG_OFFICE_WORLD) {
        const meRecExt = deskRecords.find((d) => d.person.id === me.id) || myRecord;
        const mePalExt = ZONE_PALETTES[meRecExt.zoneKey] || ZONE_PALETTES.Event;
        const meFramesExt = buildDepartmentFrames(meRecExt.zoneKey, imgBank);
        const jumpElapsed = runtime.jumpDropStart ? (ts || performance.now()) - runtime.jumpDropStart : 9999;

        // First 240ms: real character stands right beside `HELLO [Tên]` in `#px-hello-launch-slot`;
        // after 240ms: `#px-hello-launch-slot` becomes 100% empty (`trống không luôn`) as that character leaps into the yard!
        const launchSlotEl = document.getElementById("px-hello-launch-slot");
        const holdingInHelloSlot = jumpElapsed >= 0 && jumpElapsed < 240;
        if (launchSlotEl) {
          if (holdingInHelloSlot) {
            const lc = document.getElementById("px-hello-launch-canvas");
            if (lc && meFramesExt && meFramesExt.stand) {
              const lg = lc.getContext("2d");
              lg.clearRect(0, 0, lc.width, lc.height);
              lg.imageSmoothingEnabled = false;
              lg.drawImage(meFramesExt.stand, 2, 2, 48, 68);
            }
          } else if (!launchSlotEl.classList.contains("is-launched-empty")) {
            launchSlotEl.innerHTML = "";
            launchSlotEl.classList.add("is-launched-empty");
          }
        }

        const jumpProgress = holdingInHelloSlot
          ? 0
          : Math.min(1, Math.max(0, (jumpElapsed - 240) / 820));

        const peersOutside = getCourtyardPeers();

        // Guard against simultaneous café chair collision: if both sit on the same chair, nudge `me` to a free chair!
        if (
          runtime.extMePose === "sit_cafe" &&
          Array.isArray(window.GDG_OFFICE_WORLD.EXT_CAFE_CHAIRS)
        ) {
          const sameSeatPeer = peersOutside.find(
            (p) =>
              p.pose === "sit" &&
              !p.moving &&
              Math.hypot(p.gx - runtime.extMeGx, p.gy - runtime.extMeGy) <= 0.32 &&
              String(p.rec.person.id) < String(me.id)
          );
          if (sameSeatPeer) {
            const altChair = pickFreeExteriorCafeChair(null, undefined);
            if (altChair) {
              runtime.extMeGx = altChair.gx;
              runtime.extMeGy = altChair.gy;
              pushMyCloudPresence(me, { gx: altChair.gx, gy: altChair.gy + 16, pose: "sit" }, true);
            } else {
              runtime.extMePose = "stand";
              runtime.extMeGx = 14.05;
              runtime.extMeGy = 8.15;
              pushMyCloudPresence(me, { gx: 14.05, gy: 8.15 + 16, pose: "stand" }, true);
            }
          }
        }

        const courtyardActors = [
          {
            isMe: true,
            personId: me.id,
            shortName: shortNameOf(me),
            accentHex: mePalExt.accentHex,
            frames: meFramesExt,
            gx: runtime.extMeGx,
            gy: runtime.extMeGy,
            pose: runtime.extMePose || "stand",
            jumpProgress,
            hideOnCanvas: holdingInHelloSlot,
          },
        ];

        peersOutside.forEach((peer) => {
          const pPal = ZONE_PALETTES[peer.rec.zoneKey] || ZONE_PALETTES.Event;
          let poseKey = peer.pose || "stand";
          if (peer.moving && poseKey !== "hello" && poseKey !== "hooray" && poseKey !== "dance") {
            poseKey = Math.floor(tick / 6) % 2 === 0 ? "walk1" : "walk2";
          }
          courtyardActors.push({
            isMe: false,
            personId: peer.rec.person.id,
            shortName: shortNameOf(peer.rec.person),
            accentHex: pPal.accentHex,
            frames: buildDepartmentFrames(peer.rec.zoneKey, imgBank),
            gx: peer.gx,
            gy: peer.gy,
            pose: poseKey === "sit" && !peer.moving ? "sit_cafe" : poseKey,
            jumpProgress: 1,
          });
        });

        runtime.speechBubbles = runtime.speechBubbles.filter((b) => Date.now() < b.expiresAt);

        window.GDG_OFFICE_WORLD.renderExteriorClubhouseScene({
          g,
          tick,
          skyPhase,
          allInteriorOff,
          extState: runtime.extState,
          courtyardActors,
          speechBubbles: runtime.speechBubbles,
          clickRipple: runtime.clickRipple,
          isoProject,
          cameraDepth,
          camZoom: runtime.camZoom || 1.0,
          drawIsoBox,
          drawIsoTilePoly,
          drawSpriteCrisp,
          drawOnlineHeadNameTag,
          LOGICAL_W,
          LOGICAL_H,
          TILE_W,
          TILE_H,
          DARK_EDGE,
        });
        return;
      }

      // Ensure `#px-hello-launch-slot` is always empty when inside the room
      const launchSlotInRoom = document.getElementById("px-hello-launch-slot");
      if (launchSlotInRoom && !launchSlotInRoom.classList.contains("is-launched-empty")) {
        launchSlotInRoom.innerHTML = "";
        launchSlotInRoom.classList.add("is-launched-empty");
      }

      // 1. Thick Architectural Floor Slab & Subtle Studio Parquet Tile Grid
      drawIsoBox(0, 0, 18.25, 14.25, -10, 10, "#F5EFE3", "#DDD0B8", "#C8B79B", DARK_EDGE);
      for (let ix = 0; ix < 18; ix++) {
        for (let iy = 0; iy < 14; iy++) {
          if ((ix + iy) % 2 === 0) {
            drawIsoTilePoly(ix, iy, 1, 1, "#EFE7D6", null);
          }
        }
      }
      // Subtle ambient wall-base floor shadow strip
      drawIsoTilePoly(0.30, 0.30, 0.36, 13.85, "rgba(68, 56, 40, 0.06)", null);
      drawIsoTilePoly(0.30, 0.30, 17.85, 0.36, "rgba(68, 56, 40, 0.06)", null);

      // 2. 360°-Aware Cutaway L-Walls (Automatically drops a wall to a 9px cutaway rim when orbiting behind it!)
      const showLeftWallFull = cameraDepth(1.0, 7.0) >= cameraDepth(0.0, 7.0);
      const showRightWallFull = cameraDepth(9.0, 1.0) >= cameraDepth(9.0, 0.0);

      if (showLeftWallFull) {
        drawIsoBox(0, 0, 0.30, 13.55, 0, 128, "#EAE0CF", "#E3D6C1", "#FCF9F2", DARK_EDGE);
        drawIsoBox(0, 13.55, 0.30, 0.40, 0, 92, "#EAE0CF", "#E3D6C1", "#FCF9F2", DARK_EDGE);
        drawIsoBox(0, 13.95, 0.30, 0.30, 0, 54, "#EAE0CF", "#E3D6C1", "#FCF9F2", DARK_EDGE);
        drawLeftWallQuad(0.30, 13.55, 0, 8, "#D8B57C", DARK_EDGE, 0.9);
      } else {
        drawIsoBox(0, 0, 0.30, 14.25, 0, 9, "#EAE0CF", "#E3D6C1", "#FCF9F2", DARK_EDGE);
      }

      if (showRightWallFull) {
        drawIsoBox(0, 0, 17.45, 0.30, 0, 128, "#EAE0CF", "#FCF9F2", "#F5EEE2", DARK_EDGE);
        drawIsoBox(17.45, 0, 0.45, 0.30, 0, 96, "#EAE0CF", "#FCF9F2", "#F5EEE2", DARK_EDGE);
        drawIsoBox(17.90, 0, 0.35, 0.30, 0, 58, "#EAE0CF", "#FCF9F2", "#F5EEE2", DARK_EDGE);
        drawRightWallQuad(0.30, 17.45, 0, 8, "#CCA76D", DARK_EDGE, 0.9);
      } else {
        drawIsoBox(0, 0, 18.25, 0.30, 0, 9, "#EAE0CF", "#FCF9F2", "#F5EEE2", DARK_EDGE);
      }

      // 3A. LEFT WALL DETAILS (Rendered when Left Wall is upright):
      if (showLeftWallFull) {
        if (window.GDG_OFFICE_WORLD) {
          window.GDG_OFFICE_WORLD.renderInteractiveAcUnit({
            g,
            tick,
            acOn: Boolean(env.acOn),
            isoProject,
            drawIsoBox,
            DARK_EDGE,
          });
        }

        drawLeftWallQuad(2.65, 5.55, 34, 110, "#FFFDF9", DARK_EDGE, 1.4);
        drawLeftWallQuad(2.65, 5.55, 92, 110, "#FFE078", DARK_EDGE, 1.1);
        drawOnLeftWall(4.1, 100, () => {
          g.fillStyle = "#18191C";
          g.font = "900 10px 'Google Sans', sans-serif";
          g.textAlign = "center";
          g.fillText("LỊCH SỰ KIỆN", 0, 3.5);
        });
        drawLeftWallQuad(2.95, 5.15, 74, 83, "#FF5145", null);
        drawLeftWallQuad(2.88, 4.78, 59, 68, "#428EFF", null);
        drawLeftWallQuad(3.25, 5.25, 44, 53, "#3EBC5C", null);

        drawOnLeftWall(6.75, 84, () => {
          g.fillStyle = "#0D5E22";
          g.font = "900 9.2px 'Google Sans', sans-serif";
          g.textAlign = "center";
          g.fillText("TỦ KEEPTRACK", 0, 0);
        });

        if (window.GDG_OFFICE_WORLD) {
          window.GDG_OFFICE_WORLD.renderInteriorWindowAndSky({
            g,
            tick,
            skyPhase,
            curtainsClosed: Boolean(env.curtainsClosed),
            imgBank,
            isoProject,
            drawIsoBox,
            drawIsoTilePoly,
            drawLeftWallQuad,
            drawOnLeftWall,
            DARK_EDGE,
          });
        }

        drawPixelBookshelfOnLeftWall(12.45, 62);
      }

      // Dual Stepped Honey-Oak Filing Wardrobes for `TỦ KEEPTRACK` (3D Floor Furniture!)
      drawIsoBox(0.32, 5.82, 0.88, 0.92, 0, 66, "#E6B87D", "#D19E5F", "#BA8748", DARK_EDGE);
      drawIsoBox(0.32, 6.76, 0.88, 0.90, 0, 52, "#EBC189", "#D7A66A", "#C08F52", DARK_EDGE);
      drawIsoBox(0.42, 6.92, 0.56, 0.54, 52, 10, "#BCEBD0", "#86EFAC", "#4ADE80", DARK_EDGE);
      [16, 32, 48].forEach((dz) => {
        const d0 = isoProject(1.21, 5.92, dz);
        const d1 = isoProject(1.21, 6.64, dz);
        g.strokeStyle = "#7C582B";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(d0.x, d0.y);
        g.lineTo(d1.x, d1.y);
        g.stroke();
      });
      [15, 31].forEach((dz) => {
        const d0 = isoProject(1.21, 6.86, dz);
        const d1 = isoProject(1.21, 7.56, dz);
        g.strokeStyle = "#7C582B";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(d0.x, d0.y);
        g.lineTo(d1.x, d1.y);
        g.stroke();
      });

      // 3B. RIGHT / BACK WALL DETAILS:
      drawIsoBox(0.88, 0.55, 1.18, 1.06, 0, 46, "#D6E6DE", "#BBD2C7", "#A5C0B3", DARK_EDGE);
      drawIsoBox(1.26, 1.58, 0.36, 0.10, 16, 15, "#FFBB00", "#E5A500", "#CC9200", DARK_EDGE);

      if (showRightWallFull) {
        drawOnRightWall(1.46, 66, () => {
          g.fillStyle = "#5C3D00";
          g.font = "900 9.2px 'Google Sans', sans-serif";
          g.textAlign = "center";
          g.fillText("KÉT ADMIN", 0, 0);
        });

        drawRightWallSconce(3.48);
        drawRightWallSconce(8.12);
        drawRightWallQuad(3.85, 7.75, 50, 106, "#FFFFFF", DARK_EDGE, 1.6);
        drawRightWallQuad(3.96, 7.64, 54, 102, "#FCFBF7", "#CBD5E1", 0.9);
        const boardShare = window.GDG_OFFICE_MEETING ? window.GDG_OFFICE_MEETING.getBoardState() : null;
        if (boardShare) {
          drawLiveScreenBoard(boardShare, tick);
        } else {
          drawOnRightWall(5.80, 78, () => {
            if (imgBank.brand && imgBank.brand.complete && imgBank.brand.naturalWidth) {
              g.imageSmoothingEnabled = true;
              g.drawImage(imgBank.brand, -70, -16, 140, 32);
            }
          });
        }

        drawRightWallQuad(8.85, 10.22, 0, 90, "#CBD5E1", DARK_EDGE, 1.5);
        drawRightWallQuad(8.92, 9.65, 0, 87, "#6E2E3A", DARK_EDGE, 1.2);
        drawRightWallQuad(9.65, 10.16, 0, 87, "#94A3B8", null);
        drawRightWallQuad(9.14, 9.42, 56, 72, "#F8FAFC", DARK_EDGE, 0.9);
        drawRightWallQuad(9.48, 9.58, 40, 44, "#E2E8F0", DARK_EDGE, 0.7);
        drawOnRightWall(9.54, 106, () => {
          g.fillStyle = "#5C4033";
          g.beginPath();
          g.roundRect(-12, -12, 24, 24, 5);
          g.fill();
          g.fillStyle = "#FFFDF5";
          g.strokeStyle = DARK_EDGE;
          g.lineWidth = 1.3;
          g.beginPath();
          g.arc(0, 0, 8.8, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.strokeStyle = "#FF5145";
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -5.5);
          g.moveTo(0, 0);
          g.lineTo(4.5, 2);
          g.stroke();
        });

        drawIsoBox(10.95, 0.28, 4.45, 0.12, 32, 80, "#DFB67C", "#CE9F62", "#B7884B", "#6B4423");
        drawRightWallQuad(11.12, 15.23, 37, 107, "#BE8E5A", "#8B5E34", 1.0);
        const wallNotes = [
          { gx1: 11.32, gx2: 12.16, z1: 73, z2: 96, col: "#FFF49C", pin: "#EF4444" },
          { gx1: 11.38, gx2: 12.22, z1: 44, z2: 67, col: "#D7F8E3", pin: "#3B82F6" },
          { gx1: 12.56, gx2: 13.78, z1: 45, z2: 98, col: "#FFFDF8", pin: "#D97706" },
          { gx1: 14.08, gx2: 14.94, z1: 72, z2: 95, col: "#FFE4E8", pin: "#16A34A" },
          { gx1: 14.02, gx2: 14.90, z1: 43, z2: 66, col: "#E0EEFF", pin: "#F59E0B" },
        ];
        wallNotes.forEach((wn) => {
          drawRightWallQuad(wn.gx1 + 0.04, wn.gx2 + 0.04, wn.z1 - 2, wn.z2 - 2, "rgba(58, 32, 10, 0.24)", null);
          drawRightWallQuad(wn.gx1, wn.gx2, wn.z1, wn.z2, wn.col, "rgba(92, 61, 30, 0.22)", 0.6);
          const midGx = (wn.gx1 + wn.gx2) / 2;
          drawRightWallQuad(midGx - 0.05, midGx + 0.05, wn.z2 - 3.5, wn.z2 - 0.5, wn.pin, null);
        });
        drawOnRightWall(13.17, 88, () => {
          g.fillStyle = "#334155";
          g.font = "800 7px 'Google Sans', sans-serif";
          g.textAlign = "center";
          g.fillText("BẢNG GHIM", 0, 0);
        });

        drawPixelBookshelfOnRightWall(15.85, 82);
      }

      // 4A. STEPPED 2-TIER EXECUTIVE DAIS (`CLB-01` & `L-01, L-02`):
      drawIsoBox(2.15, 1.55, 6.75, 3.45, 0, 10, "#FFF5D9", "#E5C68E", "#D2B177", DARK_EDGE); // Tier 1 (`z=10`)
      drawIsoBox(4.35, 1.55, 2.30, 2.05, 10, 10, "#ECEFF4", "#C8D0DC", "#B0BAC8", DARK_EDGE); // Tier 2 (`z=20`)

      // 4B. Department Zone Rugs (Clean Colored Borders — Zero Department Name Clutter!)
      drawIsoTilePoly(2.25, 6.55, 3.65, 2.20, "#E6F8EC", "#3EBC5C", 0, 1.25); // HR 2-Desk Pod Rug
      drawIsoTilePoly(9.15, 2.85, 5.85, 3.55, "#E8F2FF", "#428EFF", 0, 1.25); // Event 6-Desk Island + Cart Rug
      drawIsoTilePoly(9.65, 9.85, 3.65, 2.20, "#FFE9E6", "#FF5145", 0, 1.25); // PR 2-Desk Pod Rug
      drawIsoTilePoly(2.05, 10.45, 6.35, 2.65, "#F5EFE2", "#8C7A5B", 0, 1.25); // Gen 6 Conference Rug
      drawIsoTilePoly(6.85, 6.75, 2.15, 1.85, "#F6EFE2", "#C9AE82", 0, 1.1); // Central Copier/Drive Island Mat

      if (runtime.clickRipple && Date.now() < runtime.clickRipple.expiresAt) {
        const rp = isoProject(runtime.clickRipple.gx, runtime.clickRipple.gy, 0);
        g.strokeStyle = "#428EFF";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(rp.x, rp.y, 13, 6.5, 0, 0, Math.PI * 2);
        g.stroke();
      }

      // 5. 360° Camera-Depth-Sorted Render of Architectural Furniture, Conjoined Cubicle Partitions, Desks & Characters!
      const renderables = [];
      // 5A-0. Green Cactus / Coat Rack beside Office Doorway (`gx: 10.32, gy: 0.65`, bounces when clicked!)
      renderables.push({
        depth: cameraDepth(10.32, 0.65),
        draw: () => {
          const hop = Date.now() < runtime.coatBounceUntil ? Math.abs(Math.sin(tick * 0.35)) * 6 : 0;
          drawIsoBox(10.16, 0.50, 0.34, 0.34, hop, 3, "#65A30D", "#4D7C0F", "#3F6212", DARK_EDGE);
          drawIsoBox(10.27, 0.61, 0.12, 0.12, 3 + hop, 46, "#84CC16", "#65A30D", "#4D7C0F", DARK_EDGE);
          drawIsoBox(10.12, 0.61, 0.16, 0.10, 26 + hop, 8, "#84CC16", "#65A30D", "#4D7C0F", DARK_EDGE);
          drawIsoBox(10.38, 0.61, 0.16, 0.10, 34 + hop, 8, "#84CC16", "#65A30D", "#4D7C0F", DARK_EDGE);
        },
      });

      // 5A. Hand-Painted Botanical Potted Wall Flowers (5 Unique Flower Species!)
      WALL_PLANTS.forEach((pl, pIdx) => {
        renderables.push({
          depth: cameraDepth(pl.gx, pl.gy),
          draw: () => {
            const watered = Boolean(runtime.wateredPlants[pl.id]);
            const pt = isoProject(pl.gx, pl.gy, 0);
            if (window.GDG_OFFICE_WORLD && window.GDG_OFFICE_WORLD.drawBotanicalPottedPlant) {
              window.GDG_OFFICE_WORLD.drawBotanicalPottedPlant(
                g,
                pt.x,
                pt.y,
                pl.variant !== undefined ? pl.variant : pIdx,
                watered,
                tick,
                1.05 * (runtime.camZoom || 1.0),
                Boolean(pl.hasCan)
              );
            }
          },
        });
      });

      // 5B. Office Water Cooler Dispenser (`gx: 15.85, gy: 0.65`)
      renderables.push({
        depth: cameraDepth(15.85, 0.65),
        draw: () => {
          drawIsoBox(15.55, 0.38, 0.68, 0.62, 0, 32, "#FFFFFF", "#F1F5F9", "#CBD5E1", DARK_EDGE);
          drawIsoBox(15.65, 0.98, 0.46, 0.10, 15, 9, "#1E293B", "#0F172A", "#334155", DARK_EDGE);
          drawIsoBox(15.72, 0.99, 0.10, 0.08, 21, 4, "#FF5145", "#E03126", "#B91C1C", null);
          drawIsoBox(15.92, 0.99, 0.10, 0.08, 21, 4, "#428EFF", "#2563EB", "#1D4ED8", null);
          drawIsoBox(15.66, 0.48, 0.46, 0.44, 32, 20, "#93C5FD", "#60A5FA", "#3B82F6", DARK_EDGE);
          drawIsoBox(15.76, 0.58, 0.26, 0.24, 52, 4, "#DBEAFE", "#93C5FD", "#60A5FA", DARK_EDGE);
          if (Date.now() < runtime.coolerBubbleUntil) {
            const bPt = isoProject(15.88, 0.7, 40 + ((tick % 14) * 0.8));
            g.fillStyle = "#FFFFFF";
            g.fillRect(bPt.x - 2, bPt.y - 2, 4, 4);
          }
          drawIsoBox(16.28, 0.48, 0.20, 0.20, 18, 12, "#FFFDF9", "#E2E8F0", "#CBD5E1", DARK_EDGE);
        },
      });

      // 5C. Cozy Tea/Snack Stand + Club Pixel Trash Bin (`gx: 17.1, gy: 1.0`)
      renderables.push({
        depth: cameraDepth(17.2, 1.2),
        draw: () => {
          drawIsoBox(16.85, 0.52, 0.95, 0.75, 0, 22, "#F5DFB8", "#DFC292", "#CDAE7A", DARK_EDGE);
          drawIsoBox(17.02, 0.68, 0.28, 0.26, 22, 10, "#FFE078", "#FFBB00", "#D99B00", DARK_EDGE);
          drawIsoBox(17.42, 0.76, 0.20, 0.20, 22, 7, "#86EFAC", "#3EBC5C", "#168039", DARK_EDGE);
          const trPt = isoProject(17.55, 1.75, 0);
          drawSpriteCrisp(imgBank.trash, trPt.x - 11, trPt.y - 24, 22, 26);
          if (Date.now() < runtime.trashTossUntil) {
            const p = 1 - (runtime.trashTossUntil - Date.now()) / 720;
            const bx = trPt.x - 52 * (1 - p);
            const by = trPt.y - 16 - Math.sin(p * Math.PI) * 44;
            g.fillStyle = "#FFFFFF";
            g.strokeStyle = DARK_EDGE;
            g.lineWidth = 1.2;
            g.beginPath();
            g.arc(bx, by, 4.5, 0, Math.PI * 2);
            g.fill();
            g.stroke();
          }
        },
      });

      // 5D. CONJOINED CUBICLE PARTITIONS & ROLLING BINDER CART:
      [3.35, 4.79].forEach((cGx, idx) => {
        renderables.push({
          depth: cameraDepth(cGx, 6.94),
          draw: () => drawCubicleSpineSegment(cGx - 0.72, 1.44, 6.89, 31, "#3EBC5C", idx),
        });
      });
      renderables.push({
        depth: cameraDepth(2.56, 7.30),
        draw: () => drawCubicleSideWing(2.54, 6.89, 0.88, 29, "#3EBC5C", false),
      });
      renderables.push({
        depth: cameraDepth(5.55, 7.45),
        draw: () => drawCubicleSideWing(5.51, 6.89, 0.88, 29, "#3EBC5C", true),
      });

      [10.95, 12.39, 13.83].forEach((cGx, idx) => {
        renderables.push({
          depth: cameraDepth(cGx, 4.61),
          draw: () => drawCubicleSpineSegment(cGx - 0.72, 1.44, 4.55, 33, "#428EFF", idx + 1),
        });
      });
      renderables.push({
        depth: cameraDepth(10.16, 4.15),
        draw: () => drawCubicleSideWing(10.14, 3.78, 0.78, 30, "#428EFF", false),
      });
      renderables.push({
        depth: cameraDepth(10.16, 5.05),
        draw: () => drawCubicleSideWing(10.14, 4.66, 0.78, 30, "#428EFF", true),
      });
      renderables.push({
        depth: cameraDepth(14.58, 4.15),
        draw: () => drawCubicleSideWing(14.55, 3.78, 0.78, 30, "#428EFF", false),
      });
      renderables.push({
        depth: cameraDepth(14.58, 5.08),
        draw: () => drawCubicleSideWing(14.55, 4.66, 0.78, 30, "#428EFF", true),
      });

      renderables.push({
        depth: cameraDepth(9.52, 4.65),
        draw: () => {
          drawIsoBox(9.26, 4.22, 0.52, 0.86, 2, 24, "#DFD8C8", "#CFC6B4", "#BEB39F", DARK_EDGE);
          for (let b = 0; b < 4; b++) {
            drawIsoBox(9.30, 4.28 + b * 0.19, 0.42, 0.15, 15, 9.5, "#EF4444", "#DC2626", "#FFFDF9", DARK_EDGE);
            drawIsoBox(9.30, 4.28 + b * 0.19, 0.42, 0.15, 4, 9.5, "#3B82F6", "#2563EB", "#FFFDF9", DARK_EDGE);
          }
          drawIsoBox(9.25, 4.20, 0.54, 0.88, 25, 2.5, "#EAE3D5", "#D6CEBC", "#C4B9A5", DARK_EDGE);
          drawIsoBox(9.41, 4.46, 0.22, 0.22, 27.5, 4.5, "#E09F67", "#C8854D", "#B0703B", DARK_EDGE);
          drawIsoBox(9.43, 4.48, 0.18, 0.18, 32, 4.5, "#84CC16", "#65A30D", "#4D7C0F", DARK_EDGE);
        },
      });

      [10.72, 12.16].forEach((cGx, idx) => {
        renderables.push({
          depth: cameraDepth(cGx, 10.24),
          draw: () => drawCubicleSpineSegment(cGx - 0.72, 1.44, 10.19, 31, "#FF5145", idx + 2),
        });
      });
      renderables.push({
        depth: cameraDepth(9.92, 10.60),
        draw: () => drawCubicleSideWing(9.91, 10.19, 0.88, 29, "#FF5145", false),
      });
      renderables.push({
        depth: cameraDepth(12.92, 10.75),
        draw: () => drawCubicleSideWing(12.88, 10.19, 0.88, 29, "#FF5145", true),
      });

      // 5E. CENTRAL SHARED LASER COPIER / PRINTER & DRIVE VAULT ISLAND (`printer_hub` at `gx: 7.85, gy: 7.55`)
      renderables.push({
        depth: cameraDepth(7.85, 7.55),
        draw: () => {
          drawIsoBox(7.15, 7.02, 1.42, 1.05, 0, 19, "#E8BA7E", "#D4A162", "#BD8B4C", DARK_EDGE);
          drawIsoBox(8.08, 7.62, 0.36, 0.36, 19, 9, "#428EFF", "#2563EB", "#1D4ED8", DARK_EDGE);
          drawIsoBox(8.12, 7.20, 0.34, 0.34, 19, 7, "#FFFDF9", "#E2E8F0", "#CBD5E1", DARK_EDGE);
          drawIsoBox(7.24, 7.12, 0.78, 0.76, 19, 15, "#F8FAFC", "#E2E8F0", "#CBD5E1", DARK_EDGE);
          drawIsoBox(7.26, 7.15, 0.74, 0.70, 34, 3.5, "#94A3B8", "#64748B", "#475569", DARK_EDGE);
          drawIsoBox(7.32, 7.78, 0.24, 0.08, 34.5, 2, "#22C55E", "#16A34A", "#15803D", null);
          drawIsoBox(8.02, 7.30, 0.24, 0.38, 25, 2, "#FFFFFF", "#F1F5F9", "#CBD5E1", DARK_EDGE);

          const lblPt = isoProject(7.72, 7.45, 45);
          g.fillStyle = "rgba(255, 253, 249, 0.94)";
          g.strokeStyle = DARK_EDGE;
          g.lineWidth = 1;
          g.beginPath();
          g.roundRect(lblPt.x - 28, lblPt.y - 10, 56, 13, 4);
          g.fill();
          g.stroke();
          g.fillStyle = "#1E3A8A";
          g.font = "900 7.8px 'Google Sans', sans-serif";
          g.textAlign = "center";
          g.fillText("KHO DRIVE", lblPt.x, lblPt.y - 0.8);
        },
      });

      // 5F. All Individual & Conjoined Department Desks
      const occupiedFurniture = new Map(deskRecords.filter((r) => !r.isGen6Table).map((record) => [record.code, record]));
      fixedFurniture
        .map((slot) => occupiedFurniture.get(slot.code) || slot)
        .forEach((rec) => {
          renderables.push({
            depth: cameraDepth(rec.gx, rec.gy) - (rec.zBase || 0) * 0.04,
            draw: () => renderPixelDesk(rec, tick),
          });
        });

      // 5G. Gen 6 Honey-Oak Collaboration Conference Table
      renderables.push({
        depth: cameraDepth(5.2, 11.8),
        draw: () => renderGen6LongTable(tick),
      });

      // 5H. Corner L-Shaped Lounge Sofa + GDG Cushions + Interactive Club Cat
      renderables.push({
        depth: cameraDepth(15.8, 10.45),
        draw: () => {
          drawIsoBox(15.22, 10.12, 2.02, 0.90, 0, 13, "#F5B8AE", "#EAA094", "#D98B7E", DARK_EDGE);
          drawIsoBox(15.22, 10.02, 2.02, 0.24, 13, 12, "#EAA094", "#D98B7E", "#C6786B", DARK_EDGE);
          drawIsoBox(16.44, 10.98, 0.80, 0.86, 0, 13, "#F5B8AE", "#EAA094", "#D98B7E", DARK_EDGE);
          drawIsoBox(16.98, 10.24, 0.26, 1.60, 13, 12, "#EAA094", "#D98B7E", "#C6786B", DARK_EDGE);
          drawIsoBox(15.36, 10.26, 0.28, 0.24, 13, 6, "#FFE078", "#F5C842", "#D9A926", DARK_EDGE);
          drawIsoBox(16.66, 11.36, 0.24, 0.28, 13, 6, "#93C5FD", "#60A5FA", "#3B82F6", DARK_EDGE);

          const catPt = isoProject(16.32, 10.55, 19);
          const catBounce = Math.round(Math.sin(tick * 0.08) * 1.5);
          drawSpriteCrisp(imgBank.cat, catPt.x - 18, catPt.y - 30 + catBounce, 36, 33);

          g.fillStyle = "#FFE078";
          g.strokeStyle = DARK_EDGE;
          g.lineWidth = 1.1;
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

      renderables.push({
        depth: cameraDepth(15.55, 11.82),
        draw: () => {
          drawIsoBox(15.12, 11.38, 0.96, 0.72, 0, 9, "#D4B07B", "#C09A63", "#AB854E", DARK_EDGE);
          drawIsoBox(15.08, 11.34, 1.04, 0.80, 9, 3.5, "#BAE6FD", "#7DD3FC", "#38BDF8", DARK_EDGE);
        },
      });

      if (!runtime.meAtOwnDesk) {
        renderables.push({
          depth: cameraDepth(runtime.meGx, runtime.meGy) + (runtime.mePose === "sit" ? 0.65 : 0.15),
          draw: () => renderRoamerCharacter(tick),
        });
      }

      // Render Remote Online Colleagues who are walking, dancing, or sitting inside the Office!
      if (window.GDG_CLOUD && typeof window.GDG_CLOUD.getRemotePeer === "function") {
        deskRecords.forEach((rec) => {
          if (rec.person.id === me.id || !rec.isOnline || inFx(rec.person.id) || isPresentingAtBoard(rec.person.id)) return;
          const rem = window.GDG_CLOUD.getRemotePeer(rec.person.id);
          if (!rem || rem.atOwnDesk !== false || (Number.isFinite(rem.gy) && rem.gy >= 16)) return;

          if (!runtime.remoteAnim[rec.person.id]) {
            runtime.remoteAnim[rec.person.id] = { gx: rem.gx, gy: rem.gy };
          }
          const anim = runtime.remoteAnim[rec.person.id];
          anim.gx += (rem.gx - anim.gx) * 0.22;
          anim.gy += (rem.gy - anim.gy) * 0.22;
          const moving = Math.hypot(rem.gx - anim.gx, rem.gy - anim.gy) > 0.07;
          const isSofaSit = rem.pose === "sit" && !moving;

          renderables.push({
            depth: cameraDepth(anim.gx, anim.gy) + (isSofaSit ? 0.64 : 0.14),
            draw: () => {
              const pal = ZONE_PALETTES[rec.zoneKey] || ZONE_PALETTES.Event;
              const frames = buildDepartmentFrames(rec.zoneKey, imgBank);

              if (isSofaSit) {
                const seatPt = isoProject(anim.gx, anim.gy, 14);
                const bob = Math.round(Math.sin(tick * 0.08 + anim.gx) * 1.2);
                if (frames) {
                  drawSpriteCrisp(frames.typing, seatPt.x - 29, seatPt.y - 54 + bob, 58, 66);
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
                drawSpriteCrisp(sp, footPt.x - 31 + swayX, footPt.y - 80 + hop, 62, 88);
              }
              drawOnlineHeadNameTag(footPt.x + swayX, footPt.y - 80 + hop, shortNameOf(rec.person), pal.accentHex, false, rec.person.id, tick);
            },
          });
        });
      }

      // Live Screen-Share Presenter standing on the dais beside the logo board, pointing & gesturing!
      const livePresenterShare = getBoardShareInfo();
      if (
        livePresenterShare &&
        livePresenterShare.personId &&
        !inFx(livePresenterShare.personId) &&
        window.GDG_MEETING_STAGE &&
        typeof window.GDG_MEETING_STAGE.drawPresenterFigure === "function"
      ) {
        const pid = livePresenterShare.personId;
        const pRec = deskRecords.find((r) => r.person.id === pid) || null;
        const pZone = pRec ? pRec.zoneKey : "Event";
        const pPal = ZONE_PALETTES[pZone] || ZONE_PALETTES.Event;
        const pLabel = pRec ? shortNameOf(pRec.person) : livePresenterShare.name || "Thành viên";
        renderables.push({
          depth: cameraDepth(PRESENTER_SPOT.gx, PRESENTER_SPOT.gy) + 0.25,
          draw: () => {
            const footPt = isoProject(PRESENTER_SPOT.gx, PRESENTER_SPOT.gy, PRESENTER_SPOT.z);
            const boardAim = isoProject(4.35, 0.35, 76);
            const frames = buildDepartmentFrames(pZone, imgBank);
            window.GDG_MEETING_STAGE.drawPresenterFigure(g, {
              x: footPt.x,
              y: footPt.y,
              scale: runtime.camZoom || 1.0,
              side: -1,
              frames,
              accentHex: pPal.accentHex,
              label: pLabel,
              isMe: pid === me.id,
              personId: pid,
              speaking: isPersonSpeakingMic(pid),
              timeSec: (ts || performance.now()) / 1000,
              targetPoint: boardAim,
              pointerLen: 20,
              drawNameTag: (cx, topY) => drawOnlineHeadNameTag(cx, topY, pLabel, pPal.accentHex, pid === me.id, pid, tick),
            });
          },
        });
      }

      // Handshakes / play fights: the two characters act it out where they stand.
      runtime.fxList = runtime.fxList.filter((f) => Date.now() < f.start + f.dur);
      runtime.fxList.forEach((f) => {
        const st = fxStage(f);
        if (!st) return;
        renderables.push({ depth: 1e9, draw: () => drawFxPair(f, tick) }); // in front of furniture so the gesture reads
      });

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

      // 5Z. PER-ZONE WALL-SWITCH LIGHTING (Dims ONLY switched-off zones inside the 3D Room, NEVER the whole page!)
      const lights =
        window.GDG_FEATURES && window.GDG_FEATURES.ensureOfficeLights
          ? window.GDG_FEATURES.ensureOfficeLights(state)
          : { inno: false, event: false, hr: false, pr: false };
      const anyZoneOff = Boolean(lights.inno || lights.event || lights.hr || lights.pr);
      const allZonesOff = Boolean(lights.inno && lights.event && lights.hr && lights.pr);

      const getPointZoneId = (gx, gy) => {
        if (gx <= 8.95) return gy <= 5.15 ? "inno" : "hr";
        return gy <= 7.65 ? "event" : "pr";
      };

      if (anyZoneOff) {
        const DARK_VEIL = "rgba(12, 19, 38, 0.54)";
        g.save();

        // Clip strictly to the 3D Isometric Room silhouette so the outer canvas & page stay 100% bright!
        const rTop = isoProject(0, 0, 128);
        const rRightTop = isoProject(18.25, 0, 128);
        const rRightBot = isoProject(18.25, 0, -10);
        const rFrontBot = isoProject(18.25, 14.25, -10);
        const rLeftBot = isoProject(0, 14.25, -10);
        const rLeftTop = isoProject(0, 14.25, 128);
        g.beginPath();
        g.moveTo(rTop.x, rTop.y);
        g.lineTo(rRightTop.x, rRightTop.y);
        g.lineTo(rRightBot.x, rRightBot.y);
        g.lineTo(rFrontBot.x, rFrontBot.y);
        g.lineTo(rLeftBot.x, rLeftBot.y);
        g.lineTo(rLeftTop.x, rLeftTop.y);
        g.closePath();
        g.clip();

        if (allZonesOff) {
          // Seamless full-room shade inside the clipped 3D office room only!
          g.fillStyle = DARK_VEIL;
          g.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        } else {
          // Composite all switched-off wall + floor polygons onto an opaque offscreen mask first
          // so touching wall/floor faces NEVER double-multiply alpha!
          if (!runtime.shadeCanvas) {
            runtime.shadeCanvas = document.createElement("canvas");
            runtime.shadeCanvas.width = LOGICAL_W;
            runtime.shadeCanvas.height = LOGICAL_H;
          }
          const sg = runtime.shadeCanvas.getContext("2d");
          sg.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
          sg.fillStyle = "#0C1326";

          const fillPolyOnMask = (pts) => {
            sg.beginPath();
            pts.forEach((p, idx) => {
              if (idx === 0) sg.moveTo(p.x, p.y);
              else sg.lineTo(p.x, p.y);
            });
            sg.closePath();
            sg.fill();
          };
          const maskLeftWall = (gy1, gy2, z1, z2) => {
            fillPolyOnMask([
              isoProject(0, gy1, z2),
              isoProject(0, gy2, z2),
              isoProject(0.30, gy2, z1),
              isoProject(0.30, gy1, z1),
            ]);
          };
          const maskRightWall = (gx1, gx2, z1, z2) => {
            fillPolyOnMask([
              isoProject(gx1, 0, z2),
              isoProject(gx2, 0, z2),
              isoProject(gx2, 0.30, z1),
              isoProject(gx1, 0.30, z1),
            ]);
          };
          const maskFloor = (gx, gy, gw, gh) => {
            fillPolyOnMask([
              isoProject(gx, gy, 0),
              isoProject(gx + gw, gy, 0),
              isoProject(gx + gw, gy + gh, 0),
              isoProject(gx, gy + gh, 0),
            ]);
          };

          if (lights.inno) {
            maskLeftWall(0, 5.15, 0, 128);
            maskRightWall(0, 8.95, 0, 128);
            maskFloor(0, 0, 8.95, 5.15);
          }
          if (lights.hr) {
            maskLeftWall(5.15, 13.55, 0, 128);
            maskLeftWall(13.55, 13.95, 0, 92);
            maskLeftWall(13.95, 14.25, 0, 54);
            maskFloor(0, 5.15, 8.95, 9.10);
          }
          if (lights.event) {
            maskRightWall(8.95, 17.45, 0, 128);
            maskRightWall(17.45, 17.90, 0, 96);
            maskRightWall(17.90, 18.25, 0, 58);
            maskFloor(8.95, 0, 9.30, 7.65);
          }
          if (lights.pr) {
            maskFloor(8.95, 7.65, 9.30, 6.60);
          }

          g.save();
          g.globalAlpha = 0.54;
          g.drawImage(runtime.shadeCanvas, 0, 0, LOGICAL_W, LOGICAL_H);
          g.restore();
        }

        // Warm golden desk lamp & soft monitor screen glow ONLY inside zones whose lights are OFF!
        g.globalCompositeOperation = "screen";
        const drawWarmLampPool = (lx, ly, radius, intensity) => {
          const grad = g.createRadialGradient(lx, ly, 4, lx, ly, radius);
          grad.addColorStop(0, `rgba(255, 222, 130, ${intensity})`);
          grad.addColorStop(0.45, `rgba(255, 182, 72, ${(intensity * 0.42).toFixed(2)})`);
          grad.addColorStop(1, "rgba(255, 160, 48, 0)");
          g.fillStyle = grad;
          g.beginPath();
          g.arc(lx, ly, radius, 0, Math.PI * 2);
          g.fill();
        };

        if (lights.inno) {
          const daisGlow = isoProject(5.4, 2.5, 34);
          drawWarmLampPool(daisGlow.x, daisGlow.y, 118, 0.34);
        }
        if (lights.pr) {
          const sofaGlow = isoProject(16.05, 10.65, 28);
          drawWarmLampPool(sofaGlow.x, sofaGlow.y, 112, 0.38);
        }

        deskRecords.forEach((rec) => {
          if (!rec.isOnline) return;
          const deskZone = getPointZoneId(rec.gx, rec.gy);
          if (!lights[deskZone]) return;
          const dPt = isoProject(rec.gx, rec.gy, (rec.zBase || 0) + 32);
          drawWarmLampPool(dPt.x, dPt.y - 6, 94, 0.52);
          const monGrad = g.createRadialGradient(dPt.x, dPt.y - 12, 2, dPt.x, dPt.y - 12, 34);
          monGrad.addColorStop(0, "rgba(147, 197, 253, 0.38)");
          monGrad.addColorStop(1, "rgba(59, 130, 246, 0)");
          g.fillStyle = monGrad;
          g.beginPath();
          g.arc(dPt.x, dPt.y - 12, 34, 0, Math.PI * 2);
          g.fill();
        });

        if (!runtime.meAtOwnDesk && lights[getPointZoneId(runtime.meGx, runtime.meGy)]) {
          const roamPt = isoProject(runtime.meGx, runtime.meGy, 38);
          drawWarmLampPool(roamPt.x, roamPt.y, 88, 0.44);
        }
        g.restore();
      }

      // Render the 5 Wall-Mounted Light Switches on upright walls
      WALL_LIGHT_SWITCHES.forEach((sw) => {
        if (sw.wall === "left" && !showLeftWallFull) return;
        if (sw.wall === "right" && !showRightWallFull) return;
        const swOff = sw.id === "master" ? allZonesOff : Boolean(lights[sw.id]);
        drawWallSwitchFixture(sw, swOff);
      });

      // 6. Vertically Stacked Collision-Free Speech Bubbles (Interior Only — Zero Sender Name Prefix!)
      const now = Date.now();
      runtime.speechBubbles = runtime.speechBubbles.filter((b) => now < b.expiresAt);
      const placedBoxes = [];

      runtime.speechBubbles
        .filter((b) => !b.isExterior)
        .forEach((b) => {
          const pt = isoProject(b.gx, b.gy, b.z || 96);
          g.font = "700 11.5px 'Google Sans', sans-serif";
          const fullTxt = String(b.text || "").trim();
          if (!fullTxt) return;
          const clipped = fullTxt.length > 46 ? fullTxt.slice(0, 45) + "…" : fullTxt;
          const tw = Math.min(320, Math.ceil(g.measureText(clipped).width) + 22);
          const bh = 27;
          let bx = Math.max(12, Math.min(LOGICAL_W - tw - 12, Math.round(pt.x - tw / 2)));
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
          const fx = parseFxChatId(peer.chatId);
          if (fx) {
            startFx(fx.kind, peer.personId, fx.toId);
            if (fx.toId === me.id && ctx && typeof ctx.showToast === "function") {
              const who = peer.chatFromName || "Ai đó";
              ctx.showToast(
                fx.kind === "fight"
                  ? `🥊 ${who} vừa đấm bạn! Bấm vào ${who} rồi bấm 🥊 để đấm lại.`
                  : `🤝 ${who} vừa bắt tay bạn!`
              );
            }
          }
          if (peer.chatToId && peer.chatToId !== me.id) return;
          const senderRec = deskRecords.find((r) => r.person.id === peer.personId);
          if (!senderRec) return;
          runtime.colleagueWaveCode = senderRec.code;
          const peerOutside = peer.atOwnDesk === false && Number.isFinite(peer.gy) && peer.gy >= 16;
          const isSofaSit = peer.atOwnDesk === false && peer.pose === "sit";
          const peerPresenting = !peerOutside && isPresentingAtBoard(peer.personId);
          const seatAnc = getDeskSpeechAnchor(senderRec);
          const bubbleGx = peerPresenting ? PRESENTER_SPOT.gx : peer.atOwnDesk === false ? peer.gx : seatAnc.gx;
          const bubbleGy = peerPresenting
            ? PRESENTER_SPOT.gy
            : peerOutside
              ? peer.gy - 16
              : peer.atOwnDesk === false
                ? peer.gy
                : seatAnc.gy;
          const bubbleZ = peerPresenting
            ? PRESENTER_SPOT.z + 98
            : peer.atOwnDesk === false
              ? isSofaSit
                ? 94
                : 110
              : seatAnc.z;
          pushSpeechBubble(
            bubbleGx,
            bubbleGy,
            bubbleZ,
            peer.chatFromName || shortNameOf(senderRec.person),
            peer.chatText,
            Boolean(peer.chatToId),
            peerOutside
          );
          setTimeout(() => {
            if (runtime.colleagueWaveCode === senderRec.code) runtime.colleagueWaveCode = null;
          }, 1350);
        });
      }
      renderChatBacklogPanel();
      renderBottomDock({ force: false });
    };

    runtime.voiceSyncCallback = () => {
      renderBottomDock({ force: false });
    };

    let savedCamBeforePov = null;
    if (window.GDG_MEETING_STAGE && typeof window.GDG_MEETING_STAGE.setProvider === "function") {
      window.GDG_MEETING_STAGE.setProvider(() => {
        const meRecLive = deskRecords.find((r) => r.person.id === me.id) || myRecord;
        const shareNow = getBoardShareInfo();
        const lightsNow =
          window.GDG_FEATURES && window.GDG_FEATURES.ensureOfficeLights
            ? window.GDG_FEATURES.ensureOfficeLights(state)
            : { inno: false, event: false, hr: false, pr: false };
        return {
          me,
          myRecord: meRecLive,
          deskRecords,
          presenterId: shareNow ? shareNow.personId : "",
          ZONE_PALETTES,
          getFrames: (zk) => buildDepartmentFrames(zk, imgBank),
          isSpeaking: (pid) => isPersonSpeakingMic(pid),
          shortNameOf,
          lights: lightsNow,
          speechBubbles: runtime.speechBubbles,
          getPersonPos(rec) {
            if (!rec || !rec.person) return { gx: 5.8, gy: 8, outside: false };
            const pid = rec.person.id;
            if (pid === me.id) {
              return {
                gx: runtime.meAtOwnDesk ? rec.gx : runtime.meGx,
                gy: runtime.meAtOwnDesk ? rec.gy : runtime.meGy,
                outside: Boolean(runtime.exteriorMode),
              };
            }
            const rem = window.GDG_CLOUD && window.GDG_CLOUD.getRemotePeer ? window.GDG_CLOUD.getRemotePeer(pid) : null;
            if (!rem || rem.atOwnDesk !== false) return { gx: rec.gx, gy: rec.gy, outside: false };
            if (Number.isFinite(rem.gy) && rem.gy >= 16) return { gx: rec.gx, gy: rec.gy, outside: true };
            const anim = runtime.remoteAnim[pid];
            return {
              gx: anim ? anim.gx : Number.isFinite(rem.gx) ? rem.gx : rec.gx,
              gy: anim ? anim.gy : Number.isFinite(rem.gy) ? rem.gy : rec.gy,
              outside: false,
            };
          },
          onPovOpen() {
            savedCamBeforePov = {
              camYaw: runtime.camYaw || 0,
              camPitch: runtime.camPitch || 1.0,
              camZoom: runtime.camZoom || 1.0,
              camPanX: runtime.camPanX || 0,
              camPanY: runtime.camPanY || 0,
            };
            animateCameraTo({ camZoom: Math.min(1.28, (runtime.camZoom || 1.0) + 0.18), camPanY: 28 });
          },
          onPovClose() {
            if (savedCamBeforePov) {
              const restore = savedCamBeforePov;
              savedCamBeforePov = null;
              animateCameraTo(restore);
            }
          },
        };
      });
    }

    syncAdminDock();
    renderChatBacklogPanel();
    renderBottomDock({ force: true });
    syncDockVisibilityForMode();
    if (runtime.activeOverlay) {
      openOverlay(runtime.activeOverlay);
    }
    rafId = requestAnimationFrame(renderFrame);
    runtime.goToDeskForWork = goToDeskForWork;
    document.addEventListener("visibilitychange", onOfficeVisibilityChange);
    window.addEventListener("blur", onOfficeBlur);
    window.addEventListener("focus", cancelDeskBlur);

    runtime.activeCleanup = () => {
      if (window.GDG_OFFICE_MEETING && window.GDG_OFFICE_MEETING.closeViewer) {
        window.GDG_OFFICE_MEETING.closeViewer();
      }
      if (window.GDG_MEETING_STAGE && window.GDG_MEETING_STAGE.setProvider) {
        window.GDG_MEETING_STAGE.setProvider(null);
      }
      runtime.goToDeskForWork = null;
      document.removeEventListener("visibilitychange", onOfficeVisibilityChange);
      window.removeEventListener("blur", onOfficeBlur);
      window.removeEventListener("focus", cancelDeskBlur);
      cancelDeskBlur();
      clearTimeout(doorEntryTimer);
      if (rafId) cancelAnimationFrame(rafId);
      if (walkTween) walkTween.kill();
      if (extWalkTween) extWalkTween.kill();
      if (camTween) camTween.kill();
      Object.assign(runtime, { camZoom: 1.0, camPanX: 0, camPanY: 0 });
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

  function leaveOfficeForWork(person, state) {
    if (runtime.goToDeskForWork) runtime.goToDeskForWork(person.id);
    else if (runtime.lastUserId !== person.id || !hasRememberedDeskSeat(person.id)) {
      const desk = buildDeskRecords(state, person).find((record) => record.person.id === person.id);
      if (desk) {
        runtime.lastUserId = person.id;
        setDeskPose(person, desk);
      }
    }
    runtime.activeCleanup?.();
    runtime.activeCleanup = null;
  }

  function resetOfficeEntrance(prevUserId) {
    const outgoing = prevUserId || runtime.lastUserId;
    runtime.activeCleanup?.();
    runtime.activeCleanup = null;
    if (outgoing) {
      rememberDeskSeat(outgoing, false);
      delete runtime.simulatedOnline[outgoing];
      delete runtime.hasJumpedInForUser[outgoing];
      if (window.GDG_CLOUD && window.GDG_CLOUD.markOffline) {
        window.GDG_CLOUD.markOffline(outgoing);
      }
    }
    runtime.lastUserId = null;
    runtime.exteriorMode = true;
    runtime.meAtOwnDesk = false;
    runtime.extMeGx = 8.40;
    runtime.extMeGy = 12.15;
    runtime.extMePose = "stand";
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
    if (window.GDG_OFFICE_MEETING) window.GDG_OFFICE_MEETING.onVoiceUpdate();
    if (typeof runtime.voiceSyncCallback === "function") {
      runtime.voiceSyncCallback();
    }
  }

  window.GDG_OFFICE = {
    previewFx: (kind, fromId, toId) => runtime.previewFx && runtime.previewFx(kind, fromId, toId),
    renderVirtualOfficeSection,
    leaveOfficeForWork,
    resetOfficeEntrance,
    notifyCloudLiveUpdate,
    notifyVoiceUpdate,
    renderPixelCharacterSvg,
    getOnlineSet,
  };
})();

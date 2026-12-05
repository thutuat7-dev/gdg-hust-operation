(function () {
  "use strict";

  const DATA = window.GDG_DATA;
  const ART = window.GDG_ART;
  const SHEETS = window.GDG_SHEETS;
  const { ICONS } = ART;

  const {
    TASK_STATUSES,
    TASK_PRIORITIES,
    EVENT_STATUSES,
    TEAMS,
    SEED_PROFILES,
    CLUB_ROSTER,
    HK1_EVENTS,
    createDefaultEventWorkbook,
    SEED_TASKS,
    SEED_HR_TRACKER,
    SEED_PR_PARTNERS,
    SEED_MEETINGS,
    SEED_NOTIFICATIONS,
  } = DATA;

  const STORAGE_KEY = "gdg-hust-ope-v22";
  const ADMIN_MASTER_KEY = "gdg-admin-master-v40";
  const ADMIN_SWITCH_ID_KEY = "gdg-admin-switch-id-v40";
  const AUTH_SALT = "gdg-hust-ope-2026:";
  try {
    localStorage.removeItem("gdg-hust-ope-v12");
  } catch (_e) {}
  const IS_LOCAL_DEV =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const SHEET_URL_RE = /^https:\/\/docs\.google\.com\/spreadsheets\/d\//;

  // ---------- Salted SHA-256 Password Hashing ----------
  function sha256PureJs(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const a = hash[0];
        const e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  async function hashPassword(pw) {
    const input = AUTH_SALT + String(pw || "");
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    const utf8 = unescape(encodeURIComponent(input));
    return sha256PureJs(utf8);
  }

  // ---------- Utilities ----------
  function deepClone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normText(str) {
    return String(str || "").toLocaleLowerCase("vi");
  }

  function todayIsoVN() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const map = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });
    return `${map.year}-${map.month}-${map.day}`;
  }

  function daysLeft(isoDate) {
    if (!isoDate) return null;
    const today = todayIsoVN();
    const d1 = new Date(`${today}T00:00:00+07:00`).getTime();
    const d2 = new Date(`${isoDate}T00:00:00+07:00`).getTime();
    if (Number.isNaN(d2)) return null;
    return Math.round((d2 - d1) / 86400000);
  }

  function formatDateVN(iso) {
    if (!iso) return "Chưa chốt";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatShortDateVN(iso) {
    if (!iso) return "Chưa chốt";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}`;
  }

  function formatRangeVN(startIso, endIso) {
    if (!startIso) return "Chưa chốt";
    if (!endIso || endIso === startIso) return formatDateVN(startIso);
    return `${formatShortDateVN(startIso)} – ${formatDateVN(endIso)}`;
  }

  // Vietnamese GivenName[0] + FamilyName[0] (e.g., Ninh Thị Thùy Dương -> DN)
  function getInitials(fullName) {
    const words = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "GD";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[words.length - 1].charAt(0) + words[0].charAt(0)).toUpperCase();
  }

  function getShortName(fullName) {
    const words = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    if (words.length <= 2) return words.join(" ");
    return words.slice(-2).join(" ");
  }

  function badgeClass(status) {
    switch (status) {
      case "Hoàn thành":
      case "Đã xác nhận":
      case "Đã kiểm soát":
      case "Đã duyệt":
      case "Đã quyết toán":
        return "badge-green";
      case "Đang làm":
      case "Đang chuẩn bị":
      case "Theo kế hoạch":
      case "Đã gửi thư mời":
      case "Đã tạm ứng":
      case "Đang liên hệ":
        return "badge-blue";
      case "Bị chặn":
      case "Hủy":
      case "Từ chối":
      case "Đang xảy ra":
      case "Cao":
        return "badge-red";
      case "Chờ chốt ngày":
      case "Dự kiến":
      case "Tạm dừng":
      case "Đang trao đổi":
      case "Chờ duyệt":
      case "Đang theo dõi":
      case "Trung bình":
        return "badge-yellow";
      default:
        return "badge-neutral";
    }
  }

  function statusSelectTone(status) {
    if (window.GDG_SHEETS && window.GDG_SHEETS.statusSelectTone) {
      return window.GDG_SHEETS.statusSelectTone(status);
    }
    return "tone-st-todo";
  }

  function dateToneClass(status) {
    switch (status) {
      case "Hoàn thành":
      case "Đã xác nhận":
        return "date-green";
      case "Chờ chốt ngày":
      case "Dự kiến":
        return "date-yellow";
      case "Bị chặn":
        return "date-red";
      default:
        return "";
    }
  }

  function teamBadgeClass(teamCode) {
    if (teamCode === "HR") return "badge-green";
    if (teamCode === "PR") return "badge-red";
    if (teamCode === "Event") return "badge-blue";
    return "badge-yellow";
  }

  // ---------- Persistence, Live System Status (#1) & Undo Freedom (#3) ----------
  function createSeedState() {
    const workbooks = {};
    HK1_EVENTS.forEach((ev) => {
      workbooks[ev.id] = createDefaultEventWorkbook(ev);
    });
    return {
      people: deepClone(SEED_PROFILES),
      clubRoster: deepClone(CLUB_ROSTER),
      tasks: deepClone(SEED_TASKS),
      events: deepClone(HK1_EVENTS),
      eventWorkbooks: workbooks,
      hrTracker: deepClone(SEED_HR_TRACKER),
      prPartners: deepClone(SEED_PR_PARTNERS),
      meetings: deepClone(SEED_MEETINGS),
      notifications: deepClone(SEED_NOTIFICATIONS),
      accessControl: {
        hrKeepTrackReadOnly: false,
        prSheetReadOnly: false,
      },
      personalNotes: {},
      officeMoods: {},
      userPrefs: {},
      gameLeaderboard: {},
      adminLinks: {},
      settings: {
        googleClientId: "",
        emailWebhookUrl: "",
      },
    };
  }

  function loadState() {
    try {
      // Only restore cached state if this browser tab has an active authenticated session!
      if (!sessionStorage.getItem(STORAGE_KEY)) {
        return createSeedState();
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.clubRoster)) {
        return createSeedState();
      }
      if (!parsed.accessControl) parsed.accessControl = { hrKeepTrackReadOnly: false, prSheetReadOnly: false };
      if (!parsed.personalNotes) parsed.personalNotes = {};
      if (!parsed.officeMoods) parsed.officeMoods = {};
      if (!parsed.userPrefs) parsed.userPrefs = {};
      if (!parsed.gameLeaderboard) parsed.gameLeaderboard = {};
      if (!parsed.adminLinks) parsed.adminLinks = {};
      if (!parsed.settings) parsed.settings = { googleClientId: "", emailWebhookUrl: "" };
      return parsed;
    } catch (_err) {
      return createSeedState();
    }
  }

  function normalizeInnoProfiles(st) {
    if (!st || !Array.isArray(st.people)) return;
    st.people.forEach((p) => {
      if (p && (p.id === "NS-01" || p.id === "NS-02") && (!p.team || p.team === "Chung")) {
        p.team = "Inno";
      }
    });
  }

  // ---------- Gentle Web Audio Chime ("Ting" nhẹ nhàng cho Tin nhắn & Thông báo) ----------
  const SOUND_MUTE_KEY = "gdg_sound_muted_v35";
  let sharedAudioCtx = null;

  function isSoundMuted() {
    try {
      return localStorage.getItem(SOUND_MUTE_KEY) === "1";
    } catch (_e) {
      return false;
    }
  }

  function ensureGentleAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!sharedAudioCtx) {
      try {
        sharedAudioCtx = new AudioCtor();
      } catch (_e) {
        return null;
      }
    }
    if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playGentleTing(kind) {
    if (isSoundMuted()) return;
    const ctx = ensureGentleAudioContext();
    if (!ctx) return;

    const playBellNote = (freqHz, startOffsetSec, durationSec, peakGain) => {
      try {
        const t0 = ctx.currentTime + startOffsetSec;
        const oscMain = ctx.createOscillator();
        const oscSoft = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscMain.type = "sine";
        oscMain.frequency.setValueAtTime(freqHz, t0);

        oscSoft.type = "triangle";
        oscSoft.frequency.setValueAtTime(freqHz * 2, t0);

        const softGain = ctx.createGain();
        softGain.gain.setValueAtTime(0.14, t0);

        gainNode.gain.setValueAtTime(0.0001, t0);
        gainNode.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.012);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

        oscMain.connect(gainNode);
        oscSoft.connect(softGain);
        softGain.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscMain.start(t0);
        oscSoft.start(t0);
        oscMain.stop(t0 + durationSec + 0.02);
        oscSoft.stop(t0 + durationSec + 0.02);
      } catch (_e) {
        // ignore audio scheduling edge cases
      }
    };

    if (kind === "mail") {
      playBellNote(659.25, 0, 0.36, 0.075);
      playBellNote(987.77, 0.085, 0.44, 0.065);
    } else {
      // Soft airy two-note "ting" for incoming chat messages
      playBellNote(783.99, 0, 0.3, 0.068);
      playBellNote(1174.66, 0.07, 0.38, 0.058);
    }
  }
  window.GDG_PLAY_TING = playGentleTing;

  function renderSoundToggleBtn() {
    const btn = document.getElementById("sound-toggle-btn");
    if (!btn) return;
    const muted = isSoundMuted();
    btn.classList.toggle("is-sound-muted", muted);
    btn.title = muted
      ? "Đang tắt tiếng thông báo — bấm để bật lại tiếng 'ting'"
      : "Đang bật tiếng 'ting' khi có tin nhắn & thông báo mới (bấm để tắt)";
    btn.innerHTML = muted
      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  }

  // ---------- 2-Way Sync: Event Tabs (Timeline / Dự trù / Rủi ro / Checklist / Khách mời / Drive) <-> Member Tasks ----------
  function resolveWorkbookOwnerIds(st, rawOwnerStr) {
    const tokens = String(rawOwnerStr || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0 || !st || !Array.isArray(st.people)) return [];
    const ids = [];
    tokens.forEach((tok) => {
      const found = st.people.find(
        (p) =>
          p &&
          !p.isTester &&
          !p.isClubAccount &&
          (p.name === tok || getShortName(p.name) === tok)
      );
      if (found && !ids.includes(found.id)) ids.push(found.id);
    });
    return ids;
  }

  function inferWorkbookRowTeam(st, rawTeam, assigneeIds) {
    if (["Event", "HR", "PR", "Inno"].includes(rawTeam)) return rawTeam;
    if (assigneeIds && assigneeIds.length > 0 && st && Array.isArray(st.people)) {
      const firstP = st.people.find((p) => p && p.id === assigneeIds[0]);
      if (firstP) {
        if (firstP.id === "NS-01" || firstP.id === "NS-02" || firstP.team === "Inno") return "Inno";
        if (["Event", "HR", "PR"].includes(firstP.team)) return firstP.team;
      }
    }
    return "Event";
  }

  function syncEventWorkbooksToTasks(st, notifyAdminUser) {
    if (!st || !Array.isArray(st.events)) return false;
    if (!Array.isArray(st.tasks)) st.tasks = [];
    if (!st.eventWorkbooks) st.eventWorkbooks = {};

    let mutated = false;

    // 1. One-time seamless migration: any legacy task tied to an event without `sourceRef` moves into that event's Checklist!
    st.tasks.forEach((legacyTask) => {
      if (!legacyTask || legacyTask.sourceRef || !legacyTask.eventId) return;
      const ev = st.events.find((e) => e.id === legacyTask.eventId);
      if (!ev) return;
      if (!st.eventWorkbooks[ev.id]) {
        st.eventWorkbooks[ev.id] = createDefaultEventWorkbook(ev);
      }
      const wb = st.eventWorkbooks[ev.id];
      if (!Array.isArray(wb.checklist)) wb.checklist = [];

      const ownerNames =
        legacyTask.audience === "team"
          ? st.people
              .filter((p) => p && p.active && !p.isTester && !p.isClubAccount && p.team === legacyTask.team)
              .map((p) => p.name)
              .join(", ")
          : (Array.isArray(legacyTask.assignees) && legacyTask.assignees.length > 0
              ? legacyTask.assignees
              : [legacyTask.owner, legacyTask.support].filter(Boolean)
            )
              .map((pid) => {
                const p = st.people.find((x) => x && x.id === pid);
                return p ? p.name : "";
              })
              .filter(Boolean)
              .join(", ");

      if (!ownerNames) return;

      const existingCk = wb.checklist.find(
        (c) => c && normText(c.title || "") === normText(legacyTask.title || "")
      );
      if (existingCk) {
        if (!existingCk.id) existingCk.id = `${ev.id}-ck-mig-${legacyTask.id}`;
        if (!existingCk.owner) existingCk.owner = ownerNames;
        if (!existingCk.docUrl && legacyTask.docUrl) existingCk.docUrl = legacyTask.docUrl;
        if (!existingCk.outputUrl && legacyTask.outputUrl) existingCk.outputUrl = legacyTask.outputUrl;
        legacyTask.sourceRef = `${ev.id}:checklist:${existingCk.id}`;
        legacyTask.sourceTab = "checklist";
        legacyTask.sourceLabel = "Checklist";
      } else {
        const newCkId = `${ev.id}-ck-mig-${legacyTask.id}`;
        wb.checklist.push({
          id: newCkId,
          done: legacyTask.status === "Hoàn thành",
          taskStatus: legacyTask.status || "Chưa bắt đầu",
          title: legacyTask.title,
          team: legacyTask.team || "Event",
          owner: ownerNames,
          due: legacyTask.due || ev.date || "",
          docUrl: legacyTask.docUrl || "",
          outputUrl: legacyTask.outputUrl || "",
          note: legacyTask.detail || "",
        });
        legacyTask.sourceRef = `${ev.id}:checklist:${newCkId}`;
        legacyTask.sourceTab = "checklist";
        legacyTask.sourceLabel = "Checklist";
      }
      mutated = true;
    });

    // 2. Scan all Event Workbooks & Guests to project assigned rows directly into `st.tasks`!
    const activeRefs = new Set();
    const byRef = new Map();
    st.tasks.forEach((t) => {
      if (t && t.sourceRef) byRef.set(t.sourceRef, t);
    });

    let maxTaskNum = st.tasks.reduce((mx, item) => {
      const m = /^t(\d+)$/.exec((item && item.id) || "");
      return m ? Math.max(mx, Number(m[1])) : mx;
    }, 0);

    const upsertProjectedTask = (spec) => {
      activeRefs.add(spec.sourceRef);
      const existing = byRef.get(spec.sourceRef);
      const prevIds = existing ? getTaskAssigneeIds(existing) : [];
      const evDone = Boolean(
        st.events.find((e) => e && e.id === spec.eventId && e.status === "Hoàn thành")
      );
      const effectiveSpecStatus = evDone ? "Hoàn thành" : spec.status;

      if (existing) {
        if (evDone && existing.progress) {
          Object.keys(existing.progress).forEach((k) => {
            existing.progress[k] = "Hoàn thành";
          });
        }
        Object.assign(existing, {
          title: spec.title,
          team: spec.team,
          priority: spec.priority,
          status: effectiveSpecStatus,
          eventId: spec.eventId,
          sourceTab: spec.sourceTab,
          sourceLabel: spec.sourceLabel,
          docUrl: spec.docUrl,
          outputUrl: spec.outputUrl || existing.outputUrl || "",
          audience: "person",
          due: spec.due,
          assignees: spec.assignees,
          owner: spec.assignees[0] || "",
          support: spec.assignees[1] || "",
          detail: spec.detail,
        });
      } else {
        maxTaskNum += 1;
        const created = {
          id: `t${maxTaskNum}`,
          sourceRef: spec.sourceRef,
          sourceTab: spec.sourceTab,
          sourceLabel: spec.sourceLabel,
          title: spec.title,
          team: spec.team,
          priority: spec.priority,
          status: effectiveSpecStatus,
          eventId: spec.eventId,
          docUrl: spec.docUrl,
          outputUrl: spec.outputUrl || "",
          audience: "person",
          due: spec.due,
          assignees: spec.assignees,
          owner: spec.assignees[0] || "",
          support: spec.assignees[1] || "",
          detail: spec.detail,
          progress: {},
          lastNudgedAt: "",
        };
        st.tasks.unshift(created);
        byRef.set(spec.sourceRef, created);
        mutated = true;
      }

      if (notifyAdminUser) {
        const newlyAdded = spec.assignees.filter((pid) => !prevIds.includes(pid));
        publishTaskAssignment(st, notifyAdminUser, byRef.get(spec.sourceRef), newlyAdded);
        if (newlyAdded.length) mutated = true;
      }

    };

    st.events.forEach((ev) => {
      if (!ev || ev.status === "Hủy") return;
      const wb = st.eventWorkbooks[ev.id];
      if (!wb) return;

      // (a) Timeline
      (wb.timeline || []).forEach((row, idx) => {
        if (!row) return;
        if (!row.id) row.id = `${ev.id}-tl-${idx}`;
        const combinedOwners = [row.owner, row.supportOwner].filter(Boolean).join(", ");
        const assignees = resolveWorkbookOwnerIds(st, combinedOwners);
        const cleanItem = String(row.item || "").trim();
        if (assignees.length === 0 || !cleanItem) return;
        const tlMetaParts = [];
        if (row.time) tlMetaParts.push(`Khung giờ: ${row.time}`);
        if (row.location) tlMetaParts.push(`Địa điểm: ${row.location}`);
        if (row.props) tlMetaParts.push(`Đạo cụ/KT: ${row.props}`);
        if (row.supportOwner) tlMetaParts.push(`Hỗ trợ: ${row.supportOwner}`);
        if (row.note) tlMetaParts.push(`Ghi chú: ${row.note}`);
        upsertProjectedTask({
          sourceRef: `${ev.id}:timeline:${row.id}`,
          sourceTab: "timeline",
          sourceLabel: "Timeline",
          evName: ev.name,
          eventId: ev.id,
          title: `${row.time ? `[${row.time}] ` : ""}${cleanItem}`,
          team: inferWorkbookRowTeam(st, row.team, assignees),
          priority: "Trung bình",
          status: ["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"].includes(row.status)
            ? row.status
            : "Chưa bắt đầu",
          due: row.date || row.due || ev.date || "",
          docUrl: window.GDG_EVENT_PLAN.isPreviousSeasonLink(row.docUrl) ? "" : row.docUrl || "",
          outputUrl: row.outputUrl || "",
          assignees,
          detail:
            tlMetaParts.length > 0
              ? tlMetaParts.join(" · ")
              : `Phụ trách mốc chương trình (${row.time || "theo kịch bản"}) của sự kiện ${ev.name}`,
        });
      });

      // (b) Dự trù / Thu chi (Budget)
      (wb.budget || []).forEach((row, idx) => {
        if (!row) return;
        if (!row.id) row.id = `${ev.id}-bg-${idx}`;
        const assignees = resolveWorkbookOwnerIds(st, row.owner);
        const cleanItem = String(row.item || "").trim();
        if (assignees.length === 0 || !cleanItem) return;
        const estVnd = ((Number(row.qty) || 0) * (Number(row.unitPrice) || 0)).toLocaleString("vi-VN") + " đ";
        const mappedStatus =
          row.status === "Đã quyết toán" || row.doneByMember
            ? "Hoàn thành"
            : row.status === "Đã tạm ứng" || row.status === "Đã duyệt" || row.status === "Đã mua / Chờ hoàn ứng"
            ? "Đang làm"
            : "Chưa bắt đầu";
        const bgParts = [
          `SL: ${row.qty || 1}${row.unit ? " " + row.unit : ""}`,
          `Dự trù: ${estVnd}`,
        ];
        if (row.vendor) bgParts.push(`Nguồn hàng: ${row.vendor}`);
        if (row.payer) bgParts.push(`Người trả/ứng: ${row.payer}`);
        if (row.note) bgParts.push(`Ghi chú: ${row.note}`);
        upsertProjectedTask({
          sourceRef: `${ev.id}:budget:${row.id}`,
          sourceTab: "budget",
          sourceLabel: "Dự trù / Thu chi",
          evName: ev.name,
          eventId: ev.id,
          title: `[Dự trù · ${row.category || "Hậu cần"}] ${cleanItem}`,
          team: inferWorkbookRowTeam(st, "", assignees),
          priority: "Trung bình",
          status: mappedStatus,
          due: row.due || ev.date || "",
          docUrl: window.GDG_EVENT_PLAN.isPreviousSeasonLink(row.docUrl) ? "" : row.docUrl || "",
          outputUrl: row.outputUrl || "",
          assignees,
          detail: bgParts.join(" · "),
        });
      });

      // (c) Rủi ro (Risks)
      (wb.risks || []).forEach((row, idx) => {
        if (!row) return;
        if (!row.id) row.id = `${ev.id}-rk-${idx}`;
        const assignees = resolveWorkbookOwnerIds(st, row.owner);
        const cleanRisk = String(row.risk || "").trim();
        if (assignees.length === 0 || !cleanRisk) return;
        const mappedStatus =
          row.status === "Đã kiểm soát"
            ? "Hoàn thành"
            : row.status === "Đang xảy ra"
            ? "Bị chặn"
            : "Đang làm";
        const rkParts = [];
        if (row.area) rkParts.push(`Khâu: ${row.area}`);
        rkParts.push(`Phòng ngừa: ${row.prevention || "—"}`);
        rkParts.push(`Plan B: ${row.planB || "—"}`);
        if (row.note) rkParts.push(`Ghi chú: ${row.note}`);
        upsertProjectedTask({
          sourceRef: `${ev.id}:risks:${row.id}`,
          sourceTab: "risks",
          sourceLabel: "Trực Rủi ro",
          evName: ev.name,
          eventId: ev.id,
          title: `[Trực Rủi ro] ${cleanRisk}`,
          team: inferWorkbookRowTeam(st, "", assignees),
          priority: row.level === "Cao" ? "Cao" : "Trung bình",
          status: mappedStatus,
          due: row.due || ev.date || "",
          docUrl: window.GDG_EVENT_PLAN.isPreviousSeasonLink(row.docUrl) ? "" : row.docUrl || "",
          outputUrl: row.outputUrl || "",
          assignees,
          detail: rkParts.join(" · "),
        });
      });

      for (const section of ["checklist", "onsite"]) {
        (wb[section] || []).forEach((row, idx) => {
          if (!row) return;
          if (!row.id) row.id = `${ev.id}-${section}-${idx}`;
          const assignees = resolveWorkbookOwnerIds(st, row.owner);
          const cleanTitle = String(row.title || "").trim();
          if (assignees.length === 0 || !cleanTitle) return;
          const mappedStatus = row.done
            ? "Hoàn thành"
            : ["Chưa bắt đầu", "Đang làm", "Bị chặn"].includes(row.taskStatus)
            ? row.taskStatus
            : "Chưa bắt đầu";
          const ckParts = [];
          if (row.phase) ckParts.push(`Giai đoạn: ${row.phase}`);
          if (row.spec) ckParts.push(`Quy cách/SL: ${row.spec}`);
          if (row.location) ckParts.push(`Khu vực: ${row.location}`);
          if (row.time) ckParts.push(`Ca trực: ${row.time}`);
          if (row.note) ckParts.push(row.note);
          upsertProjectedTask({
            sourceRef: `${ev.id}:${section}:${row.id}`,
            sourceTab: section,
            sourceLabel: section === "onsite" ? "Phân công on-site" : "Checklist",
            evName: ev.name,
            eventId: ev.id,
            title: cleanTitle,
            team: inferWorkbookRowTeam(st, row.team, assignees),
            priority: ["Cao", "Trung bình", "Thấp"].includes(row.priority) ? row.priority : "Trung bình",
            status: mappedStatus,
            due: row.date || row.due || ev.date || "",
            docUrl: window.GDG_EVENT_PLAN.isPreviousSeasonLink(row.docUrl) ? "" : row.docUrl || "",
            outputUrl: row.outputUrl || "",
            assignees,
            detail: ckParts.join(" · "),
          });
        });
      }

      // (e) Tài liệu Drive (Docs)
      (wb.docs || []).forEach((doc, idx) => {
        if (!doc) return;
        if (window.GDG_EVENT_PLAN.isPreviousSeasonDoc(doc)) return;
        if (!doc.id) doc.id = `${ev.id}-doc-${idx}`;
        const assignees = resolveWorkbookOwnerIds(st, doc.owner);
        const cleanTitle = String(doc.title || "").trim();
        if (assignees.length === 0 || !cleanTitle) return;
        upsertProjectedTask({
          sourceRef: `${ev.id}:docs:${doc.id}`,
          sourceTab: "docs",
          sourceLabel: "Tài liệu Drive",
          evName: ev.name,
          eventId: ev.id,
          title: `[Tài liệu] ${cleanTitle}`,
          team: inferWorkbookRowTeam(st, doc.team, assignees),
          priority: "Trung bình",
          status: doc.done ? "Hoàn thành" : doc.taskStatus || "Đang làm",
          due: doc.due || ev.date || "",
          docUrl: doc.url || "",
          outputUrl: doc.outputUrl || "",
          assignees,
          detail: doc.note || "Thực hiện trực tiếp trên tài liệu Google Drive đính kèm.",
        });
      });

      // (f) Khách mời / BGK & Mentor (PR Partners)
      (st.prPartners || [])
        .filter((p) => p && p.eventId === ev.id)
        .forEach((p, idx) => {
          if (!p.id) p.id = `${ev.id}-pr-${idx}`;
          const assignees = resolveWorkbookOwnerIds(st, p.prOwner);
          const cleanName = String(p.name || "").trim();
          if (assignees.length === 0 || !cleanName) return;
          const mappedStatus =
            p.status === "Đã xác nhận"
              ? "Hoàn thành"
              : p.status === "Từ chối"
              ? "Bị chặn"
              : p.status === "Đã gửi thư mời" || p.status === "Đang trao đổi"
              ? "Đang làm"
              : "Chưa bắt đầu";
          const prParts = [];
          if (p.contact) prParts.push(`Liên hệ: ${p.contact}`);
          if (p.hospitality) prParts.push(`Đón tiếp/Quà: ${p.hospitality}`);
          prParts.push(p.note || "Theo dõi thư mời & xác nhận tham dự.");
          upsertProjectedTask({
            sourceRef: `${ev.id}:guests:${p.id}`,
            sourceTab: "guests",
            sourceLabel: "Khách mời / BGK",
            evName: ev.name,
            eventId: ev.id,
            title: `[Mời ${p.role || "Khách mời"}] ${cleanName}${p.org ? ` — ${p.org}` : ""}`,
            team: "PR",
            priority: "Cao",
            status: mappedStatus,
            due: ev.date || "",
            docUrl: p.docUrl || "",
            outputUrl: p.outputUrl || "",
            assignees,
            detail: prParts.join(" · "),
          });
        });
    });

    // 3. Remove projected tasks whose row was deleted or unassigned in the Event Workbook!
    const beforeLen = st.tasks.length;
    st.tasks = st.tasks.filter((t) => !t.sourceRef || activeRefs.has(t.sourceRef));
    if (st.tasks.length !== beforeLen) mutated = true;

    return mutated;
  }

  function reverseSyncTaskToWorkbook(st, task) {
    if (!st || !task || !task.sourceRef) return;
    const parts = String(task.sourceRef).split(":");
    if (parts.length < 3) return;
    const evId = parts[0];
    const kind = parts[1];
    const rowId = parts.slice(2).join(":");

    const ids = getTaskAssigneeIds(task);
    let overallStatus = task.status;
    if (ids.length > 1 && task.progress) {
      const states = ids.map((pid) => task.progress[pid] || task.status || "Chưa bắt đầu");
      if (states.every((s) => s === "Hoàn thành")) overallStatus = "Hoàn thành";
      else if (states.some((s) => s === "Bị chặn")) overallStatus = "Bị chặn";
      else if (states.some((s) => s === "Đang làm" || s === "Hoàn thành")) overallStatus = "Đang làm";
      else overallStatus = "Chưa bắt đầu";
      task.status = overallStatus;
    }

    if (kind === "guests") {
      const pObj = (st.prPartners || []).find((p) => p && p.id === rowId);
      if (!pObj) return;
      if (task.outputUrl !== undefined) pObj.outputUrl = task.outputUrl;
      if (overallStatus === "Hoàn thành") pObj.status = "Đã xác nhận";
      else if (overallStatus === "Bị chặn") pObj.status = "Từ chối";
      else if (overallStatus === "Đang làm" && pObj.status === "Đã lên list") pObj.status = "Đang trao đổi";
      return;
    }

    const wb = st.eventWorkbooks && st.eventWorkbooks[evId];
    if (!wb) return;

    if (kind === "timeline") {
      const row = (wb.timeline || []).find((r) => r && r.id === rowId);
      if (row) {
        row.status = overallStatus;
        if (task.outputUrl !== undefined) row.outputUrl = task.outputUrl;
      }
    } else if (kind === "budget") {
      const row = (wb.budget || []).find((r) => r && r.id === rowId);
      if (row) {
        if (task.outputUrl !== undefined) row.outputUrl = task.outputUrl;
        row.doneByMember = overallStatus === "Hoàn thành";
        if (overallStatus === "Hoàn thành") row.status = "Đã quyết toán";
        else if (overallStatus === "Đang làm" && row.status === "Chờ duyệt") row.status = "Đã tạm ứng";
      }
    } else if (kind === "risks") {
      const row = (wb.risks || []).find((r) => r && r.id === rowId);
      if (row) {
        if (task.outputUrl !== undefined) row.outputUrl = task.outputUrl;
        row.status =
          overallStatus === "Hoàn thành"
            ? "Đã kiểm soát"
            : overallStatus === "Bị chặn"
            ? "Đang xảy ra"
            : "Đang theo dõi";
      }
    } else if (kind === "checklist" || kind === "onsite") {
      const row = (wb[kind] || []).find((r) => r && r.id === rowId);
      if (row) {
        if (task.outputUrl !== undefined) row.outputUrl = task.outputUrl;
        row.done = overallStatus === "Hoàn thành";
        row.taskStatus = overallStatus;
      }
    } else if (kind === "docs") {
      const doc = (wb.docs || []).find((d) => d && d.id === rowId);
      if (doc) {
        if (task.outputUrl !== undefined) doc.outputUrl = task.outputUrl;
        doc.done = overallStatus === "Hoàn thành";
        doc.taskStatus = overallStatus;
      }
    }
  }

  let state = loadState();
  if (state.adminLinks) delete state.adminLinks.dailyChatLog;
  normalizeInnoProfiles(state);
  const undoStack = [];
  let syncTimer = null;

  function flashSyncStatus(text) {
    const wrap = document.getElementById("sync-status");
    const txtEl = document.getElementById("sync-text");
    if (!wrap || !txtEl) return;
    wrap.classList.add("is-saving");
    txtEl.textContent = "Đang lưu...";
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      wrap.classList.remove("is-saving");
      txtEl.textContent = text || "Đã lưu";
    }, 280);
  }

  function saveState(toastMessage) {
    const savedJson = JSON.stringify(state);
    // Remember what the latest undoable action produced, so undo can revert only that action.
    if (undoStack.length) undoStack[undoStack.length - 1].afterJson = savedJson;
    try {
      localStorage.setItem(STORAGE_KEY, savedJson);
    } catch (_err) {
      // ignore storage quota
    }
    if (window.GDG_CLOUD && window.GDG_CLOUD.pushState) {
      const cur = getCurrentUser();
      if (!cur || !cur.isTester) {
        window.GDG_CLOUD.pushState(state, cur ? cur.id : "system", false);
      }
    }
    flashSyncStatus(window.GDG_CLOUD && window.GDG_CLOUD.isConnected() ? "Đồng bộ Live" : "Đã lưu");
    if (toastMessage) {
      showToast(toastMessage);
    }
  }

  // Heuristic #3: User Control & Freedom — 1-Click Undo Snapshot
  function pushUndo(actionLabel, undoLabel) {
    undoStack.push({
      label: actionLabel,
      snapshot: deepClone(state),
    });
    if (undoStack.length > 15) undoStack.shift();
    showToast(actionLabel, true, undoLabel);
  }

  function performUndo() {
    if (undoStack.length === 0) {
      showToast("Không có thao tác nào cần hoàn tác");
      return;
    }
    const last = undoStack.pop();
    const merge = window.GDG_CLOUD && window.GDG_CLOUD.mergeChange;
    if (last.afterJson && merge) {
      // 3-way: revert only what this action changed and keep edits other members made since.
      const after = JSON.parse(last.afterJson);
      const before = last.snapshot;
      const current = state;
      const next = {};
      new Set([...Object.keys(before), ...Object.keys(after), ...Object.keys(current)]).forEach((key) => {
        const value = merge(after[key], before[key], current[key]);
        if (value !== undefined) next[key] = value;
      });
      state = next;
    } else {
      state = last.snapshot;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // ignore
    }
    if (window.GDG_CLOUD && window.GDG_CLOUD.pushState) {
      const cur = getCurrentUser();
      window.GDG_CLOUD.pushState(state, cur ? cur.id : "system", false);
    }
    flashSyncStatus("Đã hoàn tác");
    showToast(`Đã hoàn tác: ${last.label}`, false);
    renderApp();
  }

  // ---------- Toast (Supports Inline Undo Button!) ----------
  let toastTimer = null;
  function showToast(message, withUndo, undoLabel = "Hoàn tác") {
    const el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = `
      <span>${esc(message)}</span>
      ${
        withUndo && undoStack.length > 0
          ? `<button type="button" id="toast-undo-trigger" class="toast-undo-btn">${ICONS.undo}<span>${esc(undoLabel)}</span></button>`
          : ""
      }
    `;
    el.classList.add("is-visible");
    const undoBtn = document.getElementById("toast-undo-trigger");
    if (undoBtn) {
      undoBtn.addEventListener("click", () => performUndo());
    }
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, withUndo ? 5500 : 3200);
  }

  // ---------- People & Auth ----------
  function getPersonById(id) {
    return state.people.find((p) => p.id === id) || null;
  }

  function getPersonName(id) {
    const found = getPersonById(id);
    return found ? found.name : "";
  }

  function findAccountByEmail(emailInput) {
    const clean = String(emailInput || "").trim().toLowerCase();
    if (!clean) return null;
    return (
      state.people.find(
        (p) =>
          (p.email || "").toLowerCase() === clean ||
          (Array.isArray(p.altEmails) && p.altEmails.some((a) => String(a || "").toLowerCase() === clean))
      ) || null
    );
  }

  function getCurrentUser() {
    const uid = sessionStorage.getItem(STORAGE_KEY);
    if (!uid) return null;
    const person = getPersonById(uid);
    if (!person || !person.active) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return person;
  }

  function getRealSignedInPerson() {
    const email = window.GDG_CLOUD && window.GDG_CLOUD.getAuthEmail ? String(window.GDG_CLOUD.getAuthEmail() || "").toLowerCase() : "";
    if (!email) return null;
    return state.people.find((p) => p && p.active && String(p.email || "").trim().toLowerCase() === email) || null;
  }

  function isAdminMasterSession(me) {
    if (IS_LOCAL_DEV) return true;
    if (me && me.role === "admin") return true;
    if (window.GDG_CLOUD && typeof window.GDG_CLOUD.isRootOwnerSession === "function" && window.GDG_CLOUD.isRootOwnerSession()) {
      return true;
    }
    try {
      return sessionStorage.getItem(ADMIN_MASTER_KEY) === "1";
    } catch (_e) {
      return false;
    }
  }

  function switchActiveAccount(targetPersonId, destHash) {
    const target = getPersonById(targetPersonId);
    if (!target || !target.active) return;
    const cur = getCurrentUser();
    const prevId = cur && cur.id ? cur.id : null;
    if (prevId && prevId !== target.id) {
      window.GDG_FEATURES.clearSessionChats();
      if (window.GDG_OFFICE && window.GDG_OFFICE.resetOfficeEntrance) {
        window.GDG_OFFICE.resetOfficeEntrance(prevId);
      }
      if (window.GDG_CLOUD && window.GDG_CLOUD.markOffline) {
        try {
          window.GDG_CLOUD.markOffline(prevId);
        } catch (_e) {}
      }
    }
    try {
      if ((cur && cur.role === "admin") || target.role === "admin") {
        sessionStorage.setItem(ADMIN_MASTER_KEY, "1");
      }
      sessionStorage.setItem(STORAGE_KEY, target.id);
      sessionStorage.setItem(ADMIN_SWITCH_ID_KEY, target.id);
    } catch (_e) {}
    profileOpen = false;
    notifOpen = false;
    mobileMenuOpen = false;
    const nextHash = destHash || "#home";
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    showToast(`Đã đăng nhập tài khoản: ${target.name}`);
    renderApp();
  }

  // ---------- Domain Helpers ----------
  function isOpenTask(task) {
    return task.status !== "Hoàn thành" && task.status !== "Hủy";
  }

  function getTaskAssigneeIds(task) {
    if (!task || task.audience === "team") return [];
    if (Array.isArray(task.assignees) && task.assignees.length > 0) {
      return Array.from(new Set(task.assignees.filter(Boolean)));
    }
    return Array.from(new Set([task.owner, task.support].filter(Boolean)));
  }

  function isAssignedTo(task, person) {
    if (!person || !task) return false;
    if (task.audience === "team") return task.team === person.team;
    return getTaskAssigneeIds(task).includes(person.id);
  }

  function getMemberEffectiveStatus(task, person) {
    const ids = getTaskAssigneeIds(task);
    if ((task.audience === "team" || ids.length > 1) && person && task.progress && task.progress[person.id]) {
      return task.progress[person.id];
    }
    return task.status;
  }

  function getTeamMembers(teamCode, activeOnly) {
    return state.people.filter((p) => {
      if (!p || p.isTester || p.isClubAccount || p.id === "CLB-01") return false;
      if (activeOnly && !p.active) return false;
      if (teamCode === "Inno") {
        return p.team === "Inno" || p.id === "NS-01" || p.id === "NS-02";
      }
      return p.team === teamCode;
    });
  }

  function getTeamCompletion(task) {
    const members = getTeamMembers(task.team, true);
    const total = members.length;
    const done = members.filter((m) => (task.progress && task.progress[m.id]) === "Hoàn thành").length;
    return { done, total };
  }

  function getTaskFlags(task) {
    if (!isOpenTask(task)) return [];
    const list = [];
    if (task.audience !== "team" && getTaskAssigneeIds(task).length === 0) list.push("Thiếu người");
    if (!task.due) list.push("Thiếu hạn");
    const left = daysLeft(task.due);
    if (left !== null && left < 0) list.push("Quá hạn");
    if (task.status === "Bị chặn") list.push("Bị chặn");
    return list;
  }

  function getVisibleTasks(me) {
    return state.tasks.filter((task) =>
      window.GDG_FEATURES.canSeeTaskEvent(state, task, me) &&
      (me.role === "admin" || me.canViewAllTeams || isAssignedTo(task, me))
    );
  }

  function deleteTasksByIds(taskIds) {
    const idSet = new Set((taskIds || []).filter(Boolean));
    if (idSet.size === 0) return 0;
    const targets = state.tasks.filter((t) => idSet.has(t.id));
    if (targets.length === 0) return 0;

    const label =
      targets.length === 1
        ? `Đã xóa việc "${targets[0].title}"`
        : `Đã xóa ${targets.length} đầu việc`;
    pushUndo(label);
    state.tasks = state.tasks.filter((t) => !idSet.has(t.id));
    state.notifications = (state.notifications || []).filter((n) => !idSet.has(n.taskId));
    saveState(`${label} (Bấm Ctrl+Z hoặc Hoàn tác nếu nhầm)`);
    return targets.length;
  }

  // Personalized Task View Mode Persistence per Member (`state.userPrefs[me.id].taskViewMode`)
  function getUserTaskViewMode(me, route) {
    const allowed = me && me.role === "admin" ? ["sheet", "kanban", "clipboard", "cards"] : ["kanban", "clipboard", "cards"];
    const saved =
      me &&
      state.userPrefs &&
      state.userPrefs[me.id] &&
      state.userPrefs[me.id].taskViewMode;
    if (saved && allowed.includes(saved)) {
      return saved;
    }
    if (me && me.role === "admin") return "sheet";
    return route === "mine" ? "clipboard" : "kanban";
  }

  function setUserTaskViewMode(me, mode) {
    if (!me || !["sheet", "kanban", "clipboard", "cards"].includes(mode)) return;
    if (!state.userPrefs) state.userPrefs = {};
    if (!state.userPrefs[me.id]) state.userPrefs[me.id] = {};
    state.userPrefs[me.id].taskViewMode = mode;
    filters.taskViewMode = mode;
    saveState();
  }

  function sortEventsChronologically(list) {
    return [...list].sort((a, b) => {
      if (!a.date && !b.date) return a.name.localeCompare(b.name, "vi");
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date.localeCompare(b.date);
    });
  }

  function getUpcomingEvents() {
    return sortEventsChronologically(
      state.events.filter((ev) => ev.status !== "Hoàn thành" && ev.status !== "Hủy")
    );
  }

  // Admin answers a member's "Cần hỗ trợ" letter: the member gets a reply letter in the web
  // inbox, and every admin's copy of the request is marked answered.
  function answerSupportRequest(req, answerText, me) {
    if (!req || !me || me.role !== "admin" || !req.senderId) return null;
    const asker = getPersonById(req.senderId);
    const senderTitle = me.title || "Trưởng ban Operation";
    const nowIso = new Date().toISOString();
    const linkedTask = req.taskId ? state.tasks.find((t) => t.id === req.taskId) : null;
    const taskName = linkedTask ? linkedTask.title : String(req.taskTitle || "").replace(/^\[CẦN HỖ TRỢ\]\s*/, "") || "yêu cầu hỗ trợ";
    const question = (linkedTask && linkedTask.blockerNote) || "";
    state.notifications.unshift({
      id: `nt-reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: "support_reply",
      recipientId: req.senderId,
      recipientEmail: (asker && asker.email) || "",
      recipientName: (asker && asker.name) || req.senderName || "",
      recipientTeam: "",
      senderId: me.id,
      senderName: me.name,
      senderTitle,
      taskId: req.taskId || "",
      eventId: (linkedTask && linkedTask.eventId) || "",
      taskTitle: `[ĐÃ GIẢI ĐÁP] ${taskName}`,
      message: `${senderTitle} (${me.name}) đã giải đáp hỗ trợ bạn ở "${taskName}".`,
      questionText: question,
      answerText,
      createdAt: nowIso,
      read: false,
      emailSentVia: "Hộp thư Web",
    });
    // The same request was sent to every admin: mark all copies answered.
    state.notifications.forEach((x) => {
      if (
        x &&
        x.kind === "support_needed" &&
        x.senderId === req.senderId &&
        (x.taskId || "") === (req.taskId || "") &&
        Math.abs(Date.parse(x.createdAt || 0) - Date.parse(req.createdAt || 0)) < 60000
      ) {
        x.answeredAt = nowIso;
        x.answeredBy = me.name;
        x.answerText = answerText;
        if (x.recipientId === me.id) x.read = true;
      }
    });
    req.answeredAt = nowIso;
    req.answeredBy = me.name;
    req.answerText = answerText;
    saveState(`Đã gửi giải đáp cho ${getShortName((asker && asker.name) || req.senderName || "thành viên")}`);
    return true;
  }

  function getMyNotifications(me) {
    if (!me) return [];
    const myEmail = (me.email || "").trim().toLowerCase();
    const myName = (me.name || "").trim();
    return state.notifications.filter((n) => {
      if (!n || String(n.id || "").startsWith("nt-chat-")) return false;
      const task = n.taskId && state.tasks.find((item) => item.id === n.taskId);
      if (!window.GDG_FEATURES.canSeeTaskEvent(state, task || n, me)) return false;
      // NEVER show notifications triggered/sent by yourself!
      if (n.senderId && n.senderId === me.id) return false;
      if (n.senderName && myName && String(n.senderName).trim() === myName) return false;
      return (
        n.recipientId === me.id ||
        (n.recipientEmail && myEmail && n.recipientEmail.toLowerCase() === myEmail) ||
        (n.recipientTeam && n.recipientTeam === me.team)
      );
    });
  }

  function buildGmailComposeUrl(toEmails, subject, body) {
    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to: toEmails,
      su: subject,
      body: body,
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }

  function getAssignmentRecipients(task) {
    return task.audience === "team"
      ? getTeamMembers(task.team, true).map((person) => person.id)
      : getTaskAssigneeIds(task);
  }

  function syncTaskAssigneesToWorkbook(task) {
    if (!task.sourceRef) return;
    const [eventId, kind, ...rowParts] = task.sourceRef.split(":");
    const rowId = rowParts.join(":");
    const workbook = state.eventWorkbooks?.[eventId];
    if (workbook) workbook.planDraft = true;
    const names = getAssignmentRecipients(task).map((id) => getPersonById(id)?.name).filter(Boolean).join(", ");
    if (kind === "guests") {
      const guest = state.prPartners?.find((row) => row.id === rowId);
      if (guest) guest.prOwner = names;
      return;
    }
    const item = state.eventWorkbooks?.[eventId]?.[kind]?.find((row) => row.id === rowId);
    if (!item) return;
    item.owner = names;
    if (kind === "timeline") item.supportOwner = "";
  }

  function publishTaskAssignment(st, sender, task, recipientIds, sendNow = false) {
    const recipients = st.people.filter((p) => recipientIds.includes(p.id) && p.id !== sender.id);
    if (!recipients.length) return;
    if (task.eventId && !sendNow) {
      task.pendingAssignments ||= {};
      recipients.forEach((p) => { task.pendingAssignments[p.id] = sender.id; });
      return;
    }

    const now = new Date().toISOString();
    const event = st.events.find((item) => item.id === task.eventId);
    const senderTitle = sender.title || "Ban Operation";
    window.GDG_FEATURES.markTaskAssignedToday(task, recipients.map((p) => p.id), sender.id);
    recipients.forEach((p) => {
      st.notifications.unshift({
        id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        recipientId: p.id,
        recipientName: p.name,
        recipientEmail: p.email || "",
        senderId: sender.id,
        senderName: sender.name,
        senderTitle,
        taskId: task.id,
        eventId: task.eventId || "",
        taskTitle: task.title,
        kind: "assignment",
        message: `${sender.name} vừa giao bạn việc "${task.title}"${event ? ` · ${event.name}` : ""}${task.due ? ` · Hạn ${formatDateVN(task.due)}` : ""}`,
        createdAt: now,
        read: false,
        emailSentVia: "Hộp thư Web",
      });
    });
  }

  function releaseEventAssignments(me, eventId, approve = false) {
    let sent = 0;
    let held = 0;
    state.tasks.forEach((task) => {
      if (task.eventId !== eventId || !task.pendingAssignments) return;
      const pending = task.pendingAssignments;
      const recipients = isOpenTask(task) ? new Set(getAssignmentRecipients(task)) : new Set();
      const locked = window.GDG_FEATURES.isTaskEventLocked(state, task);
      for (const [personId, entry] of Object.entries(pending)) {
        if (!recipients.has(personId)) {
          delete pending[personId];
          continue;
        }
        if (!approve && !entry?.approved) continue;
        const senderId = typeof entry === "string" ? entry : entry.senderId;
        if (locked) {
          pending[personId] = { senderId, approved: true };
          held++;
          continue;
        }
        const sender = state.people.find((p) => p.id === senderId) || me;
        publishTaskAssignment(state, sender, task, [personId], true);
        delete pending[personId];
        sent++;
      }
      if (!Object.keys(pending).length) delete task.pendingAssignments;
    });
    return { sent, held };
  }

  function dispatchTaskNotification(me, task, isNudge) {
    if (!isNudge) {
      publishTaskAssignment(state, me, task, getAssignmentRecipients(task));
      return null;
    }
    if (window.GDG_FEATURES.isTaskEventLocked(state, task) || Object.keys(task.pendingAssignments || {}).length > 0) {
      showToast("Hãy gửi giao việc và mở khóa Event trước khi nhắc việc.");
      return null;
    }
    const senderTitle = me.title || (me.role === "admin" ? "Trưởng ban Operation" : "Ban Operation");
    const recipients = [];

    if (task.audience === "team") {
      getTeamMembers(task.team, true).forEach((m) => recipients.push(m));
    } else {
      getTaskAssigneeIds(task).forEach((pid) => {
        const p = getPersonById(pid);
        if (p) recipients.push(p);
      });
    }

    if (recipients.length === 0) return null;

    const dueStr = task.due ? formatDateVN(task.due) : "Chưa chốt hạn";
    const subject = isNudge
      ? `[GDG-HUST Operation] Nhắc việc từ ${senderTitle}: ${task.title}`
      : `[GDG-HUST Operation] ${senderTitle} vừa giao bạn công việc mới`;

    const bodyText =
      `Chào ${recipients.map((r) => r.name).join(", ")},\n\n` +
      `${senderTitle} (${me.name}) vừa ${isNudge ? "nhắc tiến độ công việc" : "giao công việc mới"} trên GDG-HUST Operation:\n` +
      `- Công việc: ${task.title}\n` +
      `- Mảng: ${task.team} · Ưu tiên: ${task.priority || "Trung bình"}\n` +
      `- Hạn hoàn thành: ${dueStr}\n` +
      (task.docUrl ? `- Tài liệu làm việc (Google Docs/Sheets): ${task.docUrl}\n` : "") +
      (task.detail ? `- Đầu ra: ${task.detail}\n` : "") +
      `\nKiểm tra & cập nhật tiến độ tại: ${window.location.origin}${window.location.pathname}#mine\n\n` +
      `GDG on Campus · HUST Operation`;

    const nowIso = new Date().toISOString();
    recipients.forEach((rec) => {
      if (!rec || rec.id === me.id) return; // Never spam your own mailbox when you assign a task!
      state.notifications.unshift({
        id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipientId: rec.id,
        recipientEmail: rec.email || "",
        recipientName: rec.name,
        recipientTeam: task.audience === "team" ? task.team : "",
        senderId: me.id,
        senderName: me.name,
        senderTitle,
        taskId: task.id,
        eventId: task.eventId || "",
        taskTitle: task.title,
        message: `${senderTitle} (${me.name}) ${
          isNudge ? "nhắc công việc" : "vừa giao việc mới"
        }: "${task.title}"${task.due ? ` · Hạn ${dueStr}` : ""}`,
        createdAt: nowIso,
        read: false,
        emailSentVia: "Hộp thư Web",
      });
    });

    task.lastNudgedAt = nowIso;
    saveState();

    const emails = recipients.map((r) => r.email).filter(Boolean).join(",");
    return {
      recipients,
      emails,
      subject,
      bodyText,
      gmailUrl: buildGmailComposeUrl(emails, subject, bodyText),
    };
  }

  // ---------- Modal System ----------
  const modal = document.getElementById("modal");
  const modalForm = document.getElementById("modal-form");

  function openModal(title, bodyHtml, submitLabel, onMount, customFootHtml) {
    const footHtml =
      customFootHtml !== undefined
        ? customFootHtml
        : `
          <button type="button" class="btn js-close-modal">Hủy</button>
          ${submitLabel ? `<button type="submit" class="btn btn-primary">${esc(submitLabel)}</button>` : ""}
        `;

    modalForm.innerHTML = `
      <div class="modal-ribbon" aria-hidden="true">
        <span class="seg-blue"></span>
        <span class="seg-red"></span>
        <span class="seg-yellow"></span>
        <span class="seg-green"></span>
      </div>
      <div class="modal-head">
        <h2 id="modal-title" class="modal-title">${esc(title)}</h2>
        <button type="button" class="icon-btn js-close-modal" aria-label="Đóng (Esc)">${ICONS.close}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-foot">${footHtml}</div>
    `;
    modalForm.onsubmit = null;
    modal.showModal();
    modalForm.querySelectorAll(".js-close-modal").forEach((btn) => {
      btn.addEventListener("click", () => modal.close());
    });
    if (onMount) onMount(modalForm, modal);
  }

  // Heuristic #10: Step-by-Step Onboarding Guide, First-Login Welcome & Visual Glossary (`?`)
  function showHelpGuideModal(me, opts) {
    const options = opts || {};
    const isFirstVisit = !!options.isFirstVisit;

    // Logged-out view (Login help + Gmail Password Reset)
    if (!me) {
      openModal(
        "Hướng dẫn đăng nhập & Lấy lại mật khẩu",
        `
          <div class="form-stack">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:48px;width:auto;" />
              <div style="font-size:13px;color:var(--ink-secondary);">
                Chào mừng bạn đến với không gian vận hành số của <strong>GDG on Campus · HUST (Operation Gen 6)</strong>.
              </div>
            </div>
            <div class="help-grid">
              <div class="help-step">
                <span class="help-num" style="background:#FFE078;">1</span>
                <div>Đăng nhập bằng đúng <strong>Gmail CLB đã đăng ký</strong> trong danh sách Operation Gen 6 và mật khẩu cá nhân.</div>
              </div>
              <div class="help-step">
                <span class="help-num" style="background:#E6F7EB;">2</span>
                <div>Tài khoản trải nghiệm góp ý nhanh: nhập <code>tester</code> và mật khẩu <code>123456</code>.</div>
              </div>
              <div class="help-step">
                <span class="help-num" style="background:#E8F2FF;">3</span>
                <div>Quên mật khẩu? Điền Gmail CLB bên dưới và bấm <strong>Gửi link Gmail</strong> hoặc nhắn Trưởng ban Operation.</div>
              </div>
            </div>
            <div style="border:1.5px solid var(--ink);border-radius:var(--radius-px);background:#FFFDF9;padding:12px;">
              <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">QUÊN MẬT KHẨU? ĐẶT LẠI QUA GMAIL</div>
              <div style="display:flex;gap:8px;">
                <input id="reset-pw-email" type="email" placeholder="Nhập Gmail CLB của bạn..." style="flex:1;" />
                <button type="button" id="btn-send-pw-reset" class="btn btn-primary btn-sm">Gửi link Gmail</button>
              </div>
              <div id="reset-pw-msg" style="font-size:12px;margin-top:6px;color:var(--ink-secondary);"></div>
            </div>
          </div>
        `,
        null,
        () => {
          const sendBtn = document.getElementById("btn-send-pw-reset");
          if (sendBtn) {
            sendBtn.onclick = async () => {
              const em = (document.getElementById("reset-pw-email").value || "").trim();
              const msgEl = document.getElementById("reset-pw-msg");
              if (!em || !em.includes("@")) {
                msgEl.textContent = "Vui lòng nhập đúng địa chỉ Gmail đã đăng ký.";
                return;
              }
              sendBtn.disabled = true;
              msgEl.textContent = "Đang gửi email đặt lại mật khẩu...";
              const r =
                window.GDG_CLOUD && window.GDG_CLOUD.sendPasswordResetGmail
                  ? await window.GDG_CLOUD.sendPasswordResetGmail(em)
                  : { ok: false };
              sendBtn.disabled = false;
              msgEl.textContent = r.ok
                ? "Đã gửi! Hãy kiểm tra hộp thư đến (hoặc mục Quảng cáo/Spam) trong Gmail của bạn."
                : "Không gửi được lúc này, hãy kiểm tra lại Gmail hoặc nhắn Trưởng ban Operation.";
            };
          }
        },
        `<button type="button" class="btn btn-primary js-close-modal">Đã hiểu</button>`
      );
      return;
    }

    const shortName = getShortName(me.name);
    const isAdmin = me.role === "admin";
    const memberSteps = [
      {
        num: "Bước 1",
        tone: "blue",
        icon: "assets/club/mail.png",
        title: "Nhận việc & Kiểm tra danh sách cần làm",
        desc: "Bấm vào mục <strong>Việc của tôi</strong> ngay trên thanh menu trên cùng (cạnh <em>Tổng quan</em>), hoặc xem nhanh trên <strong>Bảng Ghim gỗ</strong> / <strong>Phong bì thư</strong> để biết đầu việc mới và hạn chót.",
      },
      {
        num: "Bước 2",
        tone: "yellow",
        icon: "assets/club/doc.png",
        title: "Bấm mở File đính kèm để bắt đầu làm",
        desc: "Ngay trên thẻ việc trong <strong>Việc của tôi</strong>, bấm nút <strong>1. Mở Google Docs / Sheets để làm ↗</strong>. Hệ thống sẽ mở file mẫu của Admin và tự chuyển việc sang trạng thái <em>Đang làm</em>.",
      },
      {
        num: "Bước 3",
        tone: "red",
        icon: "assets/club/files.png",
        title: "Dán link sản phẩm bàn giao (nếu làm ra file mới)",
        desc: "Khi viết nội dung, thiết kế Canva hoặc tạo trang tính xong, dán link kết quả vào ô <strong>2. Link kết quả bàn giao</strong> ngay trên thẻ việc rồi bấm <strong>Lưu link</strong> (không cần mở hộp thoại phức tạp).",
      },
      {
        num: "Bước 4",
        tone: "green",
        icon: "assets/club/hooray.png",
        title: "Bấm 1 chạm ✓ Hoàn thành (hoặc Báo vướng)",
        desc: "Làm xong chỉ cần bấm nút xanh <strong>✓ Hoàn thành</strong> ngay trên thẻ (hoặc bấm <strong>⚠ Báo vướng</strong> nếu cần Lead hỗ trợ). Mọi thao tác đều <strong>tự động lưu</strong>; lỡ bấm nhầm ấn <code>Ctrl + Z</code> để hoàn tác!",
      },
    ];

    const adminSteps = [
      {
        num: "Bước 1",
        tone: "yellow",
        icon: "assets/club/c7-yellow.png",
        title: "Mở đúng Sự kiện cần triển khai trong Hộp Hồ Sơ",
        desc: "Vào mục <strong>Event</strong>, bấm mở sự kiện cần làm (VD: <em>Onboarding Gen 6, Chụp ảnh CLB, Secret Santa...</em>) và cất sẵn các link Google Docs / Sheets mẫu vào tab <strong>2. Tài liệu Drive</strong>.",
      },
      {
        num: "Bước 2",
        tone: "blue",
        icon: "assets/club/computer.png",
        title: "Lên Timeline · Dự trù · Checklist & Chọn tên Phụ trách ngay trên dòng",
        desc: "Ở bất kỳ tab nào của sự kiện (<strong>Timeline, Dự trù / Thu chi, Rủi ro, Checklist, Khách mời</strong>), chỉ cần bấm chọn tên thành viên ở cột <strong>Phụ trách</strong> là dòng đó <strong>tự động thành công việc giao cho các em</strong> (không cần tạo lại ở ngoài!).",
      },
      {
        num: "Bước 3",
        tone: "green",
        icon: "assets/club/doc2.png",
        title: "Đồng bộ 2 chiều & Xem ngay link KQ nộp trên đúng dòng đó",
        desc: "Khi các em vào <strong>Việc của tôi</strong> dán link sản phẩm / hóa đơn và bấm Hoàn thành, dòng tương ứng trong <em>Timeline / Dự trù / Checklist</em> của Admin tự nhảy sang Hoàn thành kèm nút xanh <strong>KQ nộp ↗</strong>.",
      },
      {
        num: "Bước 4",
        tone: "red",
        icon: "assets/club/mail.png",
        title: "Chuông 'Ting' tin nhắn nhẹ nhàng & Phân quyền",
        desc: "Khi có người nhắn tin trong phòng hoặc có thông báo mới sẽ có tiếng <strong>'ting'</strong> nhẹ (bật/tắt bằng nút <strong>Loa</strong> cạnh nút Hướng dẫn); vào <strong>Thành viên</strong> để phân quyền hoặc khóa sự kiện đã xong.",
      },
    ];

    const glossaryItems = [
      {
        badge: "Quan trọng nhất",
        badgeTone: "blue",
        term: "1. Việc của tôi (Menu trên cùng)",
        explain: "Là <strong>bàn làm việc chính của mỗi thành viên</strong>. Gom toàn bộ việc cá nhân và việc chung mảng của bạn thành các thẻ 3 bước: <em>Mở file làm → Dán link nộp → Bấm ✓ Hoàn thành</em>. Khi bối rối chưa biết làm gì trước, cứ vào thẳng mục này!",
      },
      {
        badge: "Phòng Tổng quan",
        badgeTone: "yellow",
        term: "2. Bảng Ghim gỗ & Phòng 3D",
        explain: "Phòng sinh hoạt chung trực quan của Ban Operation. Trên tường bên phải có <strong>Bảng Ghim gỗ</strong> dán giấy nhớ các việc đang mở — bấm vào tờ giấy nhớ bất kỳ sẽ dẫn bạn tới thẳng trang làm việc của đầu việc đó.",
      },
      {
        badge: "Thông báo",
        badgeTone: "red",
        term: "3. Phong bì thư (Góc phải trên cùng)",
        explain: "Hộp thư nhận thông báo khi Admin giao việc mới hoặc nhắc hạn. Khi có số đỏ trên phong bì, bạn bấm vào để đọc thư và nhảy thẳng tới công việc được giao.",
      },
      {
        badge: "Lưu trữ link",
        badgeTone: "green",
        term: "4. Sổ GDG-HUST folder (Kho Tài Liệu Drive)",
        explain: "Nằm trong mục <strong>Sự kiện → Kho Tài Liệu Drive</strong>. Đây là quyển sổ cái cất toàn bộ link Google Drive của CLB, tách sẵn 4 mác màu (<em>Drive Folder, Google Sheet, Google Docs, Slide &amp; Form</em>) để không còn phải lục tin nhắn cũ tìm link.",
      },
      {
        badge: "Theo sự kiện",
        badgeTone: "blue",
        term: "5. Hộp Hồ Sơ Sự Kiện & Mini-Sheet",
        explain: "Mỗi sự kiện (như <em>Secret Santa, Workshop, TechTalk...</em>) có một hồ sơ riêng gồm: <strong>Timeline kịch bản, Dự trù thu chi, Quản trị rủi ro, Checklist hậu cần</strong> và ngăn tài liệu Drive riêng của sự kiện đó.",
      },
      {
        badge: "Bảng chuyên môn",
        badgeTone: "green",
        term: "6. KeepTrack (HR) · BGK & Mentor / Biên bản họp (PR)",
        explain: "Các bảng làm việc trực tiếp trên web theo đặc thù mảng: <strong>HR KeepTrack</strong> dùng để tick điểm danh/tương tác 117 thành viên CLB; <strong>BGK &amp; Mentor</strong> dùng cho PR theo dõi tiến độ mời diễn giả, đối tác và ghi biên bản họp.",
      },
      {
        badge: "An toàn dữ liệu",
        badgeTone: "yellow",
        term: "7. Tự động lưu đám mây & Hoàn tác (Ctrl + Z)",
        explain: "Web tự động lưu ngay tức thì mỗi khi bạn gõ hoặc bấm nút (không sợ mất bài khi tắt tab). Nếu lỡ tay bấm nhầm, chỉ cần bấm nút <strong>Hoàn tác</strong> ở góc dưới màn hình hoặc nhấn <code>Ctrl + Z</code>.",
      },
    ];

    const stepsToShow = isAdmin ? adminSteps : memberSteps;

    openModal(
      isFirstVisit
        ? `Chào mừng ${shortName}! Hướng dẫn bắt đầu làm việc`
        : "Hướng dẫn từng bước & Giải thích thuật ngữ",
      `
        <div class="guide-modal-wrap">
          ${
            isFirstVisit
              ? `<div class="guide-welcome-banner">
                   <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:42px;width:auto;" />
                   <div>
                     <strong>Xin chào ${esc(me.name)} (${esc(me.role === "admin" ? `Core Team · ${me.team}` : me.canViewAllTeams ? "Tài khoản Tester" : `Thành viên mảng ${me.team}`)})!</strong>
                     <span>Chỉ cần xem qua 4 bước ngắn bên dưới là bạn nắm trọn cách nhận việc và nộp bài trên Web. Bạn luôn mở lại bảng này bất cứ lúc nào bằng nút <strong>? Hướng dẫn</strong> ở góc trên cùng.</span>
                   </div>
                 </div>`
              : ""
          }

          <div class="guide-tabs-bar" role="tablist">
            <button type="button" class="guide-tab-btn is-active" data-gtab="steps">
              <span>1. Luồng làm việc từng bước</span>
            </button>
            <button type="button" class="guide-tab-btn" data-gtab="glossary">
              <span>2. Giải thích các mục dễ nhầm (${glossaryItems.length})</span>
            </button>
          </div>

          <!-- TAB 1: STEP-BY-STEP WORKFLOW -->
          <div class="guide-tab-panel" data-gpanel="steps">
            <div class="guide-steps-list">
              ${stepsToShow
                .map(
                  (st) => `
                  <div class="guide-step-card tone-${st.tone}">
                    <div class="guide-step-badge-col">
                      <span class="guide-step-num">${st.num}</span>
                      <img src="${st.icon}" alt="" class="px-art guide-step-ico" />
                    </div>
                    <div class="guide-step-body">
                      <h4>${st.title}</h4>
                      <p>${st.desc}</p>
                    </div>
                  </div>`
                )
                .join("")}
            </div>

            <div class="guide-shortcuts-box">
              <div class="guide-shortcuts-title">PHÍM TẮT TIỆN LỢI</div>
              <div class="guide-shortcuts-grid">
                <div class="kbd-row"><span>Hoàn tác thao tác nhầm</span><span class="kbd-key">Ctrl + Z</span></div>
                <div class="kbd-row"><span>Mở lại hướng dẫn này</span><span class="kbd-key">?</span></div>
                <div class="kbd-row"><span>Tìm kiếm nhanh</span><span class="kbd-key">/</span></div>
                <div class="kbd-row"><span>Đóng hộp thoại</span><span class="kbd-key">Esc</span></div>
              </div>
            </div>
          </div>

          <!-- TAB 2: VISUAL GLOSSARY OF CONFUSING ITEMS -->
          <div class="guide-tab-panel hidden" data-gpanel="glossary">
            <div class="guide-glossary-list">
              ${glossaryItems
                .map(
                  (g) => `
                  <div class="guide-glossary-card">
                    <div class="guide-glossary-head">
                      <strong>${g.term}</strong>
                      <span class="guide-mini-tag tone-${g.badgeTone}">${g.badge}</span>
                    </div>
                    <p>${g.explain}</p>
                  </div>`
                )
                .join("")}
            </div>
          </div>
        </div>
      `,
      null,
      (mForm, mDialog) => {
        const initialTab = options.initialTab === "glossary" ? "glossary" : "steps";
        const switchTab = (tabKey) => {
          mForm.querySelectorAll("[data-gtab]").forEach((b) => {
            b.classList.toggle("is-active", b.dataset.gtab === tabKey);
          });
          mForm.querySelectorAll("[data-gpanel]").forEach((p) => {
            p.classList.toggle("hidden", p.dataset.gpanel !== tabKey);
          });
        };
        mForm.querySelectorAll("[data-gtab]").forEach((btn) => {
          btn.addEventListener("click", () => switchTab(btn.dataset.gtab));
        });
        switchTab(initialTab);

        const goWorkBtn = document.getElementById("guide-go-work-btn");
        if (goWorkBtn) {
          goWorkBtn.addEventListener("click", () => {
            mDialog.close();
            window.location.hash = isAdmin ? "#events" : "#mine";
          });
        }
      },
      isAdmin
        ? `<button type="button" id="guide-go-work-btn" class="btn">Mở Hộp Hồ Sơ Sự Kiện →</button>
           <button type="button" class="btn btn-primary js-close-modal">Đã hiểu</button>`
        : `<button type="button" class="btn js-close-modal">Đóng</button>
           <button type="button" id="guide-go-work-btn" class="btn btn-primary">Bắt đầu vào Việc của tôi ngay →</button>`
    );
  }

  function showEmailDispatchModal(dispatchInfo) {
    if (!dispatchInfo) return;
    openModal(
      "Đã tạo thông báo nhắc việc",
      `
        <div class="form-stack">
          <div style="display:flex;align-items:center;gap:12px;padding:11px 13px;border-radius:var(--radius-px);background:var(--g-green-soft);border:1.5px solid var(--ink);">
            <img src="assets/club/mail.png" alt="" class="px-art" style="height:34px;width:auto;" />
            <div style="font-size:13px;">
              <strong style="display:block;color:var(--g-green-ink);">Đã gửi thông báo vào hệ thống</strong>
              <span style="color:var(--ink-secondary);">${esc(dispatchInfo.recipients.map((r) => `${r.name} (${r.email || "chưa có Gmail"})`).join(", "))}</span>
            </div>
          </div>
          <div class="field">
            <label>Tiêu đề Email</label>
            <input readonly value="${esc(dispatchInfo.subject)}" />
          </div>
          <div class="field">
            <label>Nội dung nhắc việc</label>
            <textarea readonly rows="5">${esc(dispatchInfo.bodyText)}</textarea>
          </div>
        </div>
      `,
      null,
      () => {
        const copyBtn = document.getElementById("copy-reminder-btn");
        if (copyBtn) {
          copyBtn.addEventListener("click", () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(`${dispatchInfo.subject}\n\n${dispatchInfo.bodyText}`).then(() => {
                showToast("Đã copy nội dung nhắc việc");
              });
            }
          });
        }
      },
      `
        <button type="button" id="copy-reminder-btn" class="btn">${ICONS.copy}<span>Copy nội dung</span></button>
        <a href="${esc(dispatchInfo.gmailUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-blue">${ICONS.mail}<span>Mở Gmail gửi</span></a>
      `
    );
  }

  // ---------- Router & Filter State ----------
  const filters = {
    route: "home",
    taskQuery: "",
    taskStatus: "all",
    taskTeam: "all",
    taskScope: "all",
    taskViewMode: "kanban",
    mineFilter: "todo",
    mineTeamFilter: "all",
    mineEventFilter: "all",
    eventQuery: "",
    eventMonth: "all",
    eventStatus: "all",
    eventViewMode: "folders",
    selectedBlueprintEventId: "",
    peopleQuery: "",
    peopleTeam: "all",
    peopleGen: "all",
    peopleTab: "operation",
    hrTab: "keeptrack",
    prTab: "production",
    prShelf: "folder",
    eventTeamTab: "workspaces",
  };

  let mobileMenuOpen = false;
  let notifOpen = false;
  let profileOpen = false;

  function parseRoute(me) {
    const rawHash = (window.location.hash || "#home").replace(/^#/, "");
    const parts = rawHash.split("/");
    const base = parts[0] || "home";
    const sub = parts[1] || "";
    const sub2 = parts[2] || "";

    if (base === "event" && sub && sub2 === "docs") {
      filters.eventViewMode = "docs";
      return { route: "events", sub: "docs" };
    }
    if (base === "event" && sub) {
      return { route: "event", eventId: sub, eventTab: sub2 || "" };
    }
    if (base === "docs") {
      filters.eventViewMode = "docs";
      return { route: "events", sub: "docs" };
    }
    if (base === "events" || base === "Event" || base === "tasks" || base === "issues") {
      if (sub === "docs") filters.eventViewMode = "docs";
      else filters.eventViewMode = "timeline";
      return { route: "events", sub: sub === "docs" ? "docs" : "" };
    }
    if (base === "mine") return { route: "mine", sub };
    if (base === "home") return { route: base, sub: "" };
    if (base === "meetings") {
      if (me.role === "admin" || me.team === "PR" || me.canViewAllTeams) {
        filters.prTab = "meetings";
        return { route: "PR", sub: "meetings" };
      }
      return { route: "home", sub: "" };
    }
    if (base === "switch" || base === "accounts") {
      return isAdminMasterSession(me) ? { route: "switch", sub: "" } : { route: "home", sub: "" };
    }
    if (base === "fund") return { route: me.role === "admin" ? "fund" : "home", sub: "" };
    if (base === "analytics" || base === "sql") {
      return (me.role === "admin" || me.canViewAllTeams) ? { route: "analytics", sub } : { route: "home", sub: "" };
    }
    if (base === "people") {
      return me.role === "admin" ? { route: "people", sub } : { route: "home", sub: "" };
    }
    if (["HR", "PR"].includes(base)) {
      if (me.role === "admin" || me.team === base || me.canViewAllTeams) {
        if (base === "HR") filters.hrTab = "keeptrack";
        if (base === "PR") filters.prTab = ["partners", "meetings"].includes(sub) ? sub : "production";
        return { route: base, sub };
      }
      return { route: "home", sub: "" };
    }
    return { route: "home", sub: "" };
  }

  // ---------- Header, Notifications & Frameless Avatar Dropdown ----------
  function getMyOpenWorkflowCount(me) {
    if (!me || me.role === "admin") return 0;
    if (me.canViewAllTeams) {
      return (state.tasks || []).filter((t) => isOpenTask(t)).length;
    }
    return getVisibleTasks(me).filter(
      (t) => t.status !== "Hủy" && getMemberEffectiveStatus(t, me) !== "Hoàn thành"
    ).length;
  }

  function getNavItems(me, _issueCount) {
    if (me.role === "admin") {
      const pendingMailPeople =
        window.GDG_FEATURES && window.GDG_FEATURES.countPeopleWithPendingTodayEmail
          ? window.GDG_FEATURES.countPeopleWithPendingTodayEmail(state)
          : 0;
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "events", href: "#events", label: "Event", dot: "dot-blue", colorKey: "events" },
        { route: "HR", href: "#HR", label: "HR", dot: "dot-green", colorKey: "HR" },
        { route: "PR", href: "#PR", label: "PR", dot: "dot-red", colorKey: "PR" },
        { route: "people", href: "#people", label: "Thành viên", badge: pendingMailPeople, colorKey: "people" },
        { route: "fund", href: "#fund", label: "Quỹ CLB", colorKey: "home" },
        { route: "analytics", href: "#analytics", label: "SQL KPI", dot: "dot-yellow", colorKey: "home" },
      ];
    }

    const myOpenCount = getMyOpenWorkflowCount(me);

    if (me.canViewAllTeams) {
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "mine", href: "#mine", label: "Việc của tôi", badge: myOpenCount, colorKey: "tasks" },
        { route: "events", href: "#events", label: "Event", dot: "dot-blue", colorKey: "events" },
        { route: "HR", href: "#HR/keeptrack", label: "HR", dot: "dot-green", colorKey: "HR" },
        { route: "PR", href: "#PR", label: "PR", dot: "dot-red", colorKey: "PR" },
        { route: "analytics", href: "#analytics", label: "SQL KPI", dot: "dot-yellow", colorKey: "home" },
      ];
    }

    if (me.team === "HR") {
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "mine", href: "#mine", label: "Việc của tôi", badge: myOpenCount, colorKey: "tasks" },
        { route: "HR", subMatch: "keeptrack", href: "#HR/keeptrack", label: "KeepTrack", dot: "dot-green", colorKey: "HR" },
        { route: "events", href: "#events", label: "Event", dot: "dot-blue", colorKey: "events" },
      ];
    }

    if (me.team === "PR") {
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "mine", href: "#mine", label: "Việc của tôi", badge: myOpenCount, colorKey: "tasks" },
        { route: "PR", subMatch: "production", href: "#PR", label: "PR", dot: "dot-red", colorKey: "PR" },
        { route: "PR", subMatch: "meetings", href: "#PR/meetings", label: "Biên bản họp", colorKey: "PR" },
        { route: "events", href: "#events", label: "Event", dot: "dot-blue", colorKey: "events" },
      ];
    }

    return [
      { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
      { route: "mine", href: "#mine", label: "Việc của tôi", badge: myOpenCount, colorKey: "tasks" },
      { route: "events", href: "#events", label: "Event", dot: "dot-blue", colorKey: "events" },
    ];
  }

  function renderNavTab(item, activeRoute) {
    let isActive = item.route === activeRoute || (item.route === "events" && activeRoute === "event");
    if (item.subMatch && activeRoute === item.route) {
      if (item.route === "HR") isActive = filters.hrTab === item.subMatch;
      if (item.route === "PR") isActive = filters.prTab === item.subMatch;
    }
    const activeCls = isActive ? `is-active-${item.colorKey || "home"}` : "";
    const dotHtml = item.dot ? `<span class="nav-dot ${item.dot}" aria-hidden="true"></span>` : "";
    const badgeHtml =
      typeof item.badge === "number" && item.badge > 0
        ? `<span class="nav-count">${item.badge}</span>`
        : "";
    return `<a href="${esc(item.href)}" class="nav-tab ${activeCls}">${dotHtml}<span>${esc(item.label)}</span>${badgeHtml}</a>`;
  }

  // ---------- Pixel GDG Mail Envelope (Unread ONLY) -> Separate Pixel Letter Window ----------
  let openedLetterNotif = null;

  function closeEnvelopeMailOverlay() {
    const root = document.getElementById("envelope-overlay-root");
    if (!root) return;
    root.classList.add("hidden");
    root.innerHTML = "";
    openedLetterNotif = null;
    notifOpen = false;
    const bell = document.getElementById("notif-bell-btn");
    if (bell) bell.setAttribute("aria-expanded", "false");
  }

  function openEnvelopeMailOverlay(me) {
    if (!me) return;
    const root = document.getElementById("envelope-overlay-root");
    if (!root) return;

    openedLetterNotif = null;
    root.classList.remove("hidden");
    notifOpen = true;
    const bell = document.getElementById("notif-bell-btn");
    if (bell) bell.setAttribute("aria-expanded", "true");

    const slipThemes = [
      { bg: "#FFF9DC", head: "#FFBB00", tilt: "-5deg", dy: "-16px" },
      { bg: "#FFEBEA", head: "#FF5145", tilt: "-1.5deg", dy: "-34px" },
      { bg: "#E8F2FF", head: "#428EFF", tilt: "2.5deg", dy: "-28px" },
      { bg: "#E6F8EC", head: "#3EBC5C", tilt: "6deg", dy: "-12px" },
    ];

    let showReadHistory = false;

    function renderMailScreen() {
      const allMyNotifs = getMyNotifications(me);
      const unreadNotifs = allMyNotifs.filter((n) => !n.read);
      const recentReadNotifs = allMyNotifs.filter((n) => n.read).slice(0, 6);

      // SCREEN 2: Separate Retro Pixel OS Letter Window (Opened when clicking a slip!)
      if (openedLetterNotif) {
        const n = openedLetterNotif;
        const linkedTask = n.taskId ? state.tasks.find((t) => t.id === n.taskId) : null;
        const curSt = linkedTask
          ? me.role === "member"
            ? getMemberEffectiveStatus(linkedTask, me)
            : linkedTask.status
          : "";
        const teamCode = linkedTask ? linkedTask.team : me.team || "Event";
        const isSupportReq = n.kind === "support_needed";
        const isSupportReply = n.kind === "support_reply";
        const canAnswer = isSupportReq && me.role === "admin" && Boolean(n.senderId);
        const targetHref =
          linkedTask && linkedTask.eventId
            ? `#event/${linkedTask.eventId}/${linkedTask.sourceTab || "overview"}`
            : me.role === "admin"
            ? "#events"
            : "#mine";

        root.innerHTML = `
          <div class="env-backdrop" id="env-backdrop-close"></div>
          <div class="px-letter-window" role="document">
            <div class="px-letter-titlebar">
              <button type="button" class="px-win-back" id="px-letter-back">
                <img src="assets/club/arrow.png" alt="" class="px-art" style="width:12px;height:14px;transform:rotate(-90deg);" />
                <span>Quay lại (${unreadNotifs.length})</span>
              </button>
              <div class="px-win-squares" aria-hidden="true">
                <i style="background:#428EFF"></i>
                <i style="background:#FF5145"></i>
                <i style="background:#FFBB00"></i>
                <i style="background:#3EBC5C"></i>
              </div>
              <button type="button" class="px-win-x" id="env-btn-close" aria-label="Đóng">X</button>
            </div>

            <div class="px-letter-paper">
              <img src="assets/club/disk.png" alt="" class="px-art px-letter-deco-1" aria-hidden="true" />
              <img src="assets/club/sandglass2.png" alt="" class="px-art px-letter-deco-2" aria-hidden="true" />

              <div class="px-letter-sender-row">
                <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:40px;width:auto;" />
                <div>
                  <div class="px-letter-from">${esc(n.senderName || "GDG-HUST Operation")}</div>
                  <div class="px-letter-meta">
                    ${isSupportReq ? `<span class="badge badge-red">⚠ CẦN HỖ TRỢ</span>` : ""}
                    <span class="badge ${teamBadgeClass(teamCode)}">${esc(teamCode)}</span>
                    ${linkedTask && linkedTask.due ? `<span>Hạn: ${esc(formatShortDateVN(linkedTask.due))}</span>` : ""}
                  </div>
                </div>
              </div>

              <h3 class="px-letter-subject">${esc(n.taskTitle || (linkedTask ? linkedTask.title : "Thông báo mới"))}</h3>
              <div class="px-letter-content">${esc(n.message)}</div>
              ${
                isSupportReply && n.answerText
                  ? `<div class="px-letter-answer">
                       ${n.questionText ? `<div class="px-letter-answer-q">Bạn hỏi: “${esc(n.questionText)}”</div>` : ""}
                       <div class="px-letter-answer-a"><strong>Giải đáp:</strong> ${esc(n.answerText)}</div>
                     </div>`
                  : ""
              }
              ${
                canAnswer && n.answeredAt
                  ? `<div class="px-letter-answer">
                       <div class="px-letter-answer-q">✓ ${esc(n.answeredBy || "Admin")} đã giải đáp lúc ${esc(formatShortDateVN(String(n.answeredAt).slice(0, 10)))}:</div>
                       <div class="px-letter-answer-a">${esc(n.answerText || "")}</div>
                     </div>`
                  : ""
              }
              ${
                canAnswer && !n.answeredAt
                  ? `<form class="px-letter-reply" id="px-letter-reply">
                       <label for="px-letter-reply-text">Giải đáp cho ${esc(getShortName(n.senderName || "bạn ấy"))}</label>
                       <textarea id="px-letter-reply-text" rows="3" maxlength="1200" placeholder="Viết câu trả lời / hướng xử lý…" required></textarea>
                       <div class="px-letter-reply-actions">
                         <button type="submit" class="btn btn-sm btn-green">Gửi giải đáp</button>
                       </div>
                     </form>`
                  : ""
              }

              <div class="px-letter-foot">
                ${
                  isSupportReply
                    ? `${
                        linkedTask
                          ? `<a href="${esc(targetHref)}" class="btn btn-sm btn-yellow" id="env-admin-jump"><span>Mở đầu việc →</span></a>`
                          : ""
                      }
                      <button type="button" class="btn btn-primary btn-sm" id="px-letter-ok">Đã rõ, cảm ơn!</button>`
                    : me.role === "admin" && linkedTask
                    ? `
                      <a href="${esc(targetHref)}" class="btn btn-sm btn-yellow" id="env-admin-jump">
                        <span>Mở Sự kiện / Đầu việc này →</span>
                      </a>
                      ${
                        linkedTask.outputUrl
                          ? `<a href="${esc(linkedTask.outputUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-green">Mở KQ thành viên nộp ↗</a>`
                          : ""
                      }
                      <button type="button" class="btn btn-primary btn-sm" id="px-letter-ok">Đã nắm thông tin</button>
                    `
                    : linkedTask
                    ? `
                      ${
                        linkedTask.docUrl
                          ? `<a href="${esc(linkedTask.docUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-yellow">
                               <span>${esc((window.GDG_DATA.detectGoogleDocKind ? window.GDG_DATA.detectGoogleDocKind(linkedTask.docUrl).cta : "Mở tài liệu ↗"))}</span>
                             </a>`
                          : ""
                      }
                      <button type="button" class="btn btn-sm ${curSt === "Đang làm" ? "btn-blue" : ""}" id="env-act-doing">
                        <img src="assets/club/hand_cursor.png" alt="" class="px-art" style="height:15px;width:auto;" />
                        <span>${curSt === "Đang làm" ? "Đang làm" : "Nhận việc"}</span>
                      </button>
                      <button type="button" class="btn btn-sm ${curSt === "Hoàn thành" ? "btn-green" : ""}" id="env-act-done">
                        <img src="assets/club/doc.png" alt="" class="px-art" style="height:14px;width:auto;" />
                        <span>${curSt === "Hoàn thành" ? "Đã xong" : "Hoàn thành"}</span>
                      </button>
                    `
                    : `<button type="button" class="btn btn-primary btn-sm" id="px-letter-ok">Đã rõ</button>`
                }
              </div>
            </div>
          </div>
        `;

        document.getElementById("env-backdrop-close").onclick = closeEnvelopeMailOverlay;
        document.getElementById("env-btn-close").onclick = closeEnvelopeMailOverlay;
        const jumpEl = document.getElementById("env-admin-jump");
        if (jumpEl) {
          jumpEl.onclick = () => closeEnvelopeMailOverlay();
        }
        document.getElementById("px-letter-back").onclick = () => {
          openedLetterNotif = null;
          renderMailScreen();
        };
        const replyForm = document.getElementById("px-letter-reply");
        if (replyForm) {
          replyForm.onsubmit = (e) => {
            e.preventDefault();
            const text = String(document.getElementById("px-letter-reply-text").value || "").trim();
            if (!text) return;
            if (!answerSupportRequest(n, text, me)) return;
            renderMailScreen();
          };
        }
        const okBtn = document.getElementById("px-letter-ok");
        if (okBtn) {
          okBtn.onclick = () => {
            openedLetterNotif = null;
            if (unreadNotifs.length === 0 && !showReadHistory) closeEnvelopeMailOverlay();
            else renderMailScreen();
          };
        }
        const btnDoing = document.getElementById("env-act-doing");
        if (btnDoing && linkedTask) {
          btnDoing.onclick = () => {
            applyMemberStatusUpdate(linkedTask, "Đang làm");
            saveState("Đã nhận việc!");
            renderApp();
            renderMailScreen();
          };
        }
        const btnDone = document.getElementById("env-act-done");
        if (btnDone && linkedTask) {
          btnDone.onclick = () => {
            applyMemberStatusUpdate(linkedTask, "Hoàn thành");
            if (window.GDG_FEATURES && window.GDG_FEATURES.notifyAdminsInWebProgress) {
              window.GDG_FEATURES.notifyAdminsInWebProgress(state, me, linkedTask, "done");
            }
            saveState("Đã hoàn thành công việc!");
            renderApp();
            renderMailScreen();
          };
        }
        return;
      }

      // SCREEN 1: Crisp Pixel 4-Color GDG Envelope (Unread Slips + Toggle Recent Read Slips!)
      const activePool = showReadHistory ? recentReadNotifs : unreadNotifs.slice(0, 6);

      root.innerHTML = `
        <div class="env-backdrop" id="env-backdrop-close"></div>
        <div class="px-env-stage" role="document">
          <button type="button" class="px-env-x" id="env-btn-close" aria-label="Đóng">X</button>

          <img src="assets/club/cloud1.png" alt="" class="px-art px-env-cloud-l" aria-hidden="true" />
          <img src="assets/club/cloud2.png" alt="" class="px-art px-env-cloud-r" aria-hidden="true" />

          <div class="px-env-box">
            <!-- Pixel Stepped Back Collar -->
            <div class="px-env-collar">
              <span class="px-flap-red"></span>
              <span class="px-flap-yellow"></span>
            </div>

            <!-- Slips Jumping Out -->
            <div class="px-env-slips">
              ${
                activePool.length === 0
                  ? `<div class="px-env-clean-card">
                       <img src="assets/club/mail.png" alt="" class="px-art" style="height:44px;width:auto;" />
                       <strong>${showReadHistory ? "Chưa có lịch sử thư" : "Chưa có thư Web mới"}</strong>
                     </div>`
                  : activePool
                      .map((n, idx) => {
                        const isSupport = n.kind === "support_needed";
                        const th = isSupport
                          ? { bg: "#FFEBEA", head: "#DC2626", tilt: slipThemes[idx % slipThemes.length].tilt, dy: slipThemes[idx % slipThemes.length].dy }
                          : slipThemes[idx % slipThemes.length];
                        const linkedTask = n.taskId ? state.tasks.find((t) => t.id === n.taskId) : null;
                        const isReply = n.kind === "support_reply";
                        const team = isSupport ? (n.answeredAt ? "ĐÃ GIẢI ĐÁP" : "HỖ TRỢ!") : isReply ? "GIẢI ĐÁP" : linkedTask ? linkedTask.team : me.team || "GDG";
                        const title = n.taskTitle || (linkedTask ? linkedTask.title : n.message);
                        return `
                          <button
                            type="button"
                            class="px-unread-slip"
                            data-open-nid="${esc(n.id)}"
                            style="--slip-bg:${th.bg};--slip-head:${th.head};--slip-tilt:${th.tilt};--slip-dy:${th.dy};--slip-delay:${idx * 0.06}s;"
                          >
                            <span class="px-slip-top">
                              <span>${esc(team)}</span>
                              <span>${n.read ? "ĐÃ ĐỌC" : "MỚI"}</span>
                            </span>
                            <strong class="px-slip-ttl">${esc(title)}</strong>
                            <span class="px-slip-sender">${esc(getShortName(n.senderName || "Admin"))}</span>
                          </button>
                        `;
                      })
                      .join("")
              }
            </div>

            <!-- Authentic 4-Color GDG Pixel Envelope Pocket -->
            <div class="px-env-pocket">
              <span class="px-edge-blue"></span>
              <div class="px-pocket-cream">
                <svg viewBox="0 0 28 14" width="64" height="32" style="shape-rendering:crispEdges;" aria-hidden="true">
                  <rect x="4" y="2" width="6" height="3" fill="#FF5145" />
                  <rect x="1" y="5" width="3" height="4" fill="#428EFF" />
                  <rect x="4" y="9" width="6" height="3" fill="#428EFF" />
                  <rect x="18" y="2" width="6" height="3" fill="#3EBC5C" />
                  <rect x="24" y="5" width="3" height="4" fill="#3EBC5C" />
                  <rect x="18" y="9" width="6" height="3" fill="#FFBB00" />
                </svg>
                <div class="px-pocket-quick" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
                  ${
                    unreadNotifs.length > 0 && !showReadHistory
                      ? `<button type="button" class="px-pocket-pill" id="env-mark-all">Đọc hết (${unreadNotifs.length})</button>`
                      : ""
                  }
                  ${
                    recentReadNotifs.length > 0
                      ? `<button type="button" class="px-pocket-pill" id="env-toggle-history">${
                          showReadHistory ? `Thư mới (${unreadNotifs.length})` : `Xem thư gần đây (${recentReadNotifs.length})`
                        }</button>`
                      : ""
                  }
                </div>
              </div>
              <span class="px-edge-green"></span>
            </div>
          </div>
        </div>
      `;

      document.getElementById("env-backdrop-close").onclick = closeEnvelopeMailOverlay;
      document.getElementById("env-btn-close").onclick = closeEnvelopeMailOverlay;

      const histBtn = document.getElementById("env-toggle-history");
      if (histBtn) {
        histBtn.onclick = () => {
          showReadHistory = !showReadHistory;
          renderMailScreen();
        };
      }

      root.querySelectorAll("[data-open-nid]").forEach((btn) => {
        btn.onclick = () => {
          const found = state.notifications.find((item) => item.id === btn.dataset.openNid);
          if (!found) return;
          found.read = true;
          saveState();
          renderNotificationsPopover(me);
          openedLetterNotif = found;
          renderMailScreen();
        };
      });

      const markAll = document.getElementById("env-mark-all");
      if (markAll) {
        markAll.onclick = () => {
          unreadNotifs.forEach((n) => {
            n.read = true;
          });
          saveState("Đã đánh dấu đọc hết thư mới");
          renderNotificationsPopover(me);
          closeEnvelopeMailOverlay();
        };
      }
    }

    renderMailScreen();
  }

  function renderNotificationsPopover(me) {
    const badgeEl = document.getElementById("notif-badge");
    const list = getMyNotifications(me);
    const unread = list.filter((n) => !n.read).length;

    badgeEl.textContent = String(unread);
    badgeEl.classList.toggle("hidden", unread === 0);
  }

  function renderProfilePopover(me) {
    const trigger = document.getElementById("profile-menu-btn");
    const pop = document.getElementById("profile-popover");
    const roleLabel =
      me.role === "admin"
        ? "Admin Operation"
        : me.isTester
        ? "Tester · Xem 3 Mảng"
        : `Mảng ${me.team} · Gen ${me.gen}`;
    const avatarBg =
      me.role === "admin"
        ? "var(--g-yellow-card)"
        : me.team === "HR"
        ? "var(--g-green-card)"
        : me.team === "PR"
        ? "var(--g-red-card)"
        : "var(--g-blue-card)";

    trigger.innerHTML = `
      <span class="avatar-px" style="background:${avatarBg};">${esc(getInitials(me.name))}</span>
      <span class="profile-short-name">${esc(getShortName(me.name))}</span>
    `;

    pop.innerHTML = `
      <div style="padding:12px 14px;border-bottom:2px solid var(--ink);background:#faf6ee;display:grid;gap:3px;">
        <strong style="font-size:13.5px;line-height:1.3;">${esc(me.name)}</strong>
        <span style="font-size:12px;color:var(--ink-muted);word-break:break-all;">${esc(me.email || "")}</span>
        <div style="margin-top:4px;"><span class="badge ${me.role === "admin" ? "badge-yellow" : teamBadgeClass(me.team)}">${esc(roleLabel)}</span></div>
      </div>
      <div class="menu-list">
        ${
          isAdminMasterSession(me)
            ? `<button type="button" id="menu-switch-account" class="menu-item" role="menuitem">
                 ${ICONS.users || ICONS.settings}<span>Chuyển nhanh tất cả tài khoản</span>
               </button>`
            : ""
        }
        ${
          undoStack.length > 0
            ? `<button type="button" id="menu-undo" class="menu-item" role="menuitem">
                 ${ICONS.undo}<span>Hoàn tác vừa xong</span>
               </button>`
            : ""
        }
        ${
          me.role === "admin"
            ? `<button type="button" id="menu-backup-json" class="menu-item" role="menuitem">
                 ${ICONS.download || ICONS.settings}<span>Sao lưu dữ liệu (.json)</span>
               </button>
               <button type="button" id="menu-restore-json" class="menu-item" role="menuitem">
                 ${ICONS.upload || ICONS.settings}<span>Khôi phục bản sao lưu</span>
               </button>`
            : ""
        }
        <button type="button" id="menu-logout" class="menu-item is-danger" role="menuitem">
          ${ICONS.logOut}<span>Đăng xuất</span>
        </button>
      </div>
    `;

    const swAccBtn = document.getElementById("menu-switch-account");
    if (swAccBtn) {
      swAccBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        window.location.hash = "#switch";
        renderApp();
      });
    }

    const undoMenuBtn = document.getElementById("menu-undo");
    if (undoMenuBtn) {
      undoMenuBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        performUndo();
      });
    }

    const bkpBtn = document.getElementById("menu-backup-json");
    if (bkpBtn) {
      bkpBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        exportClubBackupJson();
      });
    }

    const rstBtn = document.getElementById("menu-restore-json");
    if (rstBtn) {
      rstBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        const inp = document.getElementById("backup-file-input");
        if (inp) inp.click();
      });
    }

    const cfgBtn = document.getElementById("menu-oauth-cfg");
    if (cfgBtn) {
      cfgBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        showIntegrationSettingsModal();
      });
    }

    document.getElementById("menu-logout").addEventListener("click", async () => {
      const prevId = me && me.id ? me.id : null;
      window.GDG_FEATURES.clearSessionChats();
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(ADMIN_MASTER_KEY);
      sessionStorage.removeItem(ADMIN_SWITCH_ID_KEY);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_e) {}
      if (window.GDG_OFFICE && window.GDG_OFFICE.resetOfficeEntrance) {
        window.GDG_OFFICE.resetOfficeEntrance(prevId);
      }
      if (window.GDG_CLOUD && window.GDG_CLOUD.signOutMember) {
        await window.GDG_CLOUD.signOutMember(prevId);
      }
      state = createSeedState();
      profileOpen = false;
      notifOpen = false;
      mobileMenuOpen = false;
      pop.classList.add("hidden");
      showToast("Đã đăng xuất an toàn");
      renderApp();
    });
  }

  function renderHeader(me, activeRoute) {
    const header = document.getElementById("site-header");
    const footer = document.getElementById("site-footer");
    if (!me) {
      header.classList.add("hidden");
      footer.classList.add("hidden");
      return;
    }

    header.classList.remove("hidden");
    footer.classList.remove("hidden");

    const footerAdminLinks = document.getElementById("footer-admin-links");
    const footerInner = document.getElementById("footer-inner");
    if (footerAdminLinks) {
      footerAdminLinks.classList.toggle("hidden", me.role !== "admin");
      if (me.role === "admin" && state.adminLinks) {
        const rmLink = document.getElementById("footer-roadmap-link");
        const shLink = document.getElementById("footer-sheet-link");
        if (rmLink && state.adminLinks.roadmapUrl) {
          rmLink.href = state.adminLinks.roadmapUrl;
          rmLink.classList.remove("hidden");
        }
        if (shLink && state.adminLinks.memberSheetUrl) {
          shLink.href = state.adminLinks.memberSheetUrl;
          shLink.classList.remove("hidden");
        }
      }
    }
    if (footerInner) {
      footerInner.classList.toggle("is-member-footer", me.role !== "admin");
    }

    const issueCount =
      me.role === "admin" ? state.tasks.filter((t) => getTaskFlags(t).length > 0).length : 0;

    const navItems = getNavItems(me, issueCount);
    document.getElementById("nav-desktop").innerHTML = navItems
      .map((it) => renderNavTab(it, activeRoute))
      .join("");

    const drawer = document.getElementById("mobile-drawer");
    drawer.innerHTML = navItems.map((it) => renderNavTab(it, activeRoute)).join("");
    drawer.classList.toggle("hidden", !mobileMenuOpen);
    document.getElementById("mobile-menu-btn").setAttribute("aria-expanded", mobileMenuOpen ? "true" : "false");

    drawer.querySelectorAll("a.nav-tab").forEach((link) => {
      link.addEventListener("click", () => {
        mobileMenuOpen = false;
        drawer.classList.add("hidden");
      });
    });

    renderNotificationsPopover(me);
    renderProfilePopover(me);

    const swHeaderBtn = document.getElementById("account-switch-btn");
    if (swHeaderBtn) {
      const canSwitch = isAdminMasterSession(me);
      swHeaderBtn.classList.toggle("hidden", !canSwitch);
      const isViewingAsMember = canSwitch && me.role !== "admin";
      swHeaderBtn.classList.toggle("is-impersonating", isViewingAsMember);
      swHeaderBtn.classList.toggle("is-active-route", activeRoute === "switch");
      swHeaderBtn.textContent = isViewingAsMember ? `⇄ Đổi TK (Đang xem: ${getShortName(me.name)})` : "⇄ Đổi TK";
    }
  }

  // ---------- Pixel-Framed Login View: Gmail/Tester Form + Direct Google Sign-In ----------
  function renderLoginView() {
    renderHeader(null, "login");
    const appEl = document.getElementById("app");

    appEl.innerHTML = `
      <div class="login-shell">
        <section class="login-box" aria-labelledby="login-heading" style="max-width:420px;padding:24px 28px 26px;">
          <div class="login-head" style="gap:13px;margin-bottom:18px;">
            <img src="assets/brand.svg" alt="Google Developer Groups On Campus · HUST" style="height:20px;width:auto;opacity:0.95;" />
            ${ART.loginClubScene()}
            ${ART.loginDoodleBadge()}
            <h1 id="login-heading" class="login-title" style="margin:0;font-size:23px;font-weight:800;letter-spacing:0.01em;">operation</h1>
          </div>

          <form id="secure-login-form" class="form-stack" novalidate style="gap:11px;">
            <div class="field">
              <label for="login-gmail-input">Gmail / Tài khoản</label>
              <input
                id="login-gmail-input"
                name="email"
                type="text"
                autocomplete="username"
                placeholder="tenban@gmail.com"
                required
              />
            </div>

            <div class="field">
              <label for="login-password-input">Mật khẩu</label>
              <div class="pw-wrap">
                <input
                  id="login-password-input"
                  name="password"
                  type="password"
                  autocomplete="current-password"
                  placeholder="Nhập mật khẩu..."
                  required
                />
                <button id="toggle-login-pw" type="button" class="pw-eye-btn" aria-label="Hiện hoặc ẩn mật khẩu">${ICONS.eye}</button>
              </div>
            </div>

            <div id="login-error" class="form-alert hidden" role="alert"></div>

            <button id="login-submit-btn" type="submit" class="btn btn-primary" style="width:100%;height:42px;font-size:14.5px;justify-content:center;gap:8px;margin-top:2px;">
              <span id="login-submit-label">Đăng nhập</span>
              ${ICONS.arrowRight}
            </button>

            <div style="display:flex;align-items:center;gap:10px;margin:2px 0;">
              <span style="flex:1;border-top:1.5px dashed rgba(30,35,45,0.2);"></span>
              <span style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">hoặc</span>
              <span style="flex:1;border-top:1.5px dashed rgba(30,35,45,0.2);"></span>
            </div>

            <button id="google-login-btn" type="button" class="btn btn-subtle" style="width:100%;height:42px;font-size:14px;justify-content:center;gap:9px;background:#FFFFFF;border:2px solid var(--ink);box-shadow:2.5px 2.5px 0 var(--ink);">
              ${ART.googleGIcon()}
              <span id="google-login-label">Đăng nhập bằng Google</span>
            </button>
            ${
              IS_LOCAL_DEV
                ? `<button id="local-dev-all-accounts-btn" type="button" class="btn btn-yellow btn-sm" style="width:100%;justify-content:center;margin-top:4px;">
                     ⇄ Vào nhanh giao diện tất cả tài khoản (Localhost)
                   </button>`
                : ""
            }
          </form>
        </section>
      </div>
    `;

    const pwInput = document.getElementById("login-password-input");
    const togglePwBtn = document.getElementById("toggle-login-pw");
    togglePwBtn.addEventListener("click", () => {
      const isText = pwInput.type === "text";
      pwInput.type = isText ? "password" : "text";
      togglePwBtn.innerHTML = isText ? ICONS.eye : ICONS.eyeOff;
    });

    const errBox = document.getElementById("login-error");
    const submitBtn = document.getElementById("login-submit-btn");
    const submitLabel = document.getElementById("login-submit-label");
    const googleBtn = document.getElementById("google-login-btn");
    const googleLabel = document.getElementById("google-login-label");

    function completeSignedInUser(found) {
      window.GDG_FEATURES.clearSessionChats();
      sessionStorage.setItem(STORAGE_KEY, found.id);
      if (found.role === "admin") {
        sessionStorage.setItem(ADMIN_MASTER_KEY, "1");
      }
      sessionStorage.removeItem(ADMIN_SWITCH_ID_KEY);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_e) {}
      if (window.GDG_OFFICE && window.GDG_OFFICE.resetOfficeEntrance) {
        window.GDG_OFFICE.resetOfficeEntrance();
      }
      const curHash = window.location.hash || "";
      if (curHash !== "#switch" && curHash !== "#accounts") {
        window.location.hash = "#home";
      }
      showToast(`Xin chào ${found.name}!`);
      renderApp();
    }

    const localDevBtn = document.getElementById("local-dev-all-accounts-btn");
    if (localDevBtn) {
      localDevBtn.addEventListener("click", () => {
        const firstAdm = state.people.find((p) => p && p.active && p.role === "admin") || state.people[0];
        if (!firstAdm) return;
        sessionStorage.setItem(ADMIN_MASTER_KEY, "1");
        sessionStorage.setItem(STORAGE_KEY, firstAdm.id);
        window.location.hash = "#switch";
        renderApp();
      });
    }

    document.getElementById("secure-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById("login-gmail-input");
      let rawUser = emailInput.value.trim().toLowerCase();
      const pwVal = pwInput.value;

      if (!rawUser) {
        errBox.textContent = "Hãy điền địa chỉ Gmail hoặc tài khoản.";
        errBox.classList.remove("hidden");
        emailInput.focus();
        return;
      }
      if (!pwVal) {
        errBox.textContent = "Hãy nhập mật khẩu.";
        errBox.classList.remove("hidden");
        pwInput.focus();
        return;
      }

      // Support short `tester` or `tester@gmail.com` alias -> `tester@gdghust.vn`
      const authEmail =
        rawUser === "tester" || rawUser === "tester@gmail.com"
          ? "tester@gdghust.vn"
          : rawUser;

      errBox.classList.add("hidden");
      submitBtn.disabled = true;
      submitLabel.textContent = "Đang đăng nhập...";

      const inputHash = await hashPassword(pwVal);
      const authResult =
        window.GDG_CLOUD && window.GDG_CLOUD.signInMember
          ? await window.GDG_CLOUD.signInMember(authEmail, pwVal, inputHash)
          : { ok: false, code: "OFFLINE" };

      submitBtn.disabled = false;
      submitLabel.textContent = "Đăng nhập";

      if (!authResult.ok) {
        errBox.textContent =
          authResult.code === "TOO_MANY_ATTEMPTS"
            ? "Nhập sai quá nhiều lần, vui lòng đợi ít phút hoặc dùng nút Đăng nhập bằng Google."
            : "Tài khoản hoặc mật khẩu chưa chính xác (hoặc dùng nút Đăng nhập bằng Google bên dưới).";
        errBox.classList.remove("hidden");
        pwInput.focus();
        return;
      }

      const found = findAccountByEmail(authEmail);
      if (!found || !found.active) {
        errBox.textContent = "Tài khoản này chưa được cấp quyền hoặc đang tạm khóa.";
        errBox.classList.remove("hidden");
        return;
      }
      completeSignedInUser(found);
    });

    googleBtn.addEventListener("click", async () => {
      errBox.classList.add("hidden");
      googleBtn.disabled = true;
      googleLabel.textContent = "Đang kết nối Google...";

      const authResult =
        window.GDG_CLOUD && window.GDG_CLOUD.signInWithGoogle
          ? await window.GDG_CLOUD.signInWithGoogle()
          : { ok: false, code: "SDK_UNAVAILABLE" };

      googleBtn.disabled = false;
      googleLabel.textContent = "Đăng nhập bằng Google";

      if (!authResult.ok) {
        if (authResult.code === "CANCELLED" || authResult.code === "REDIRECTING") {
          return;
        }
        if (authResult.code === "NOT_ALLOWLISTED") {
          errBox.textContent = `Tài khoản Google "${authResult.email || ""}" chưa được cấp quyền truy cập Ban Operation. Vui lòng nhờ Admin CLB thêm Gmail này vào danh sách thành viên!`;
        } else if (String(authResult.code || "").includes("unauthorized-domain")) {
          errBox.textContent = "Tên miền hiện tại đang đồng bộ ủy quyền Google OAuth, vui lòng thử lại sau vài giây.";
        } else {
          errBox.textContent = "Không thể xác thực qua Google lúc này. Hãy cho phép cửa sổ bật lên (Popup) và thử lại.";
        }
        errBox.classList.remove("hidden");
        return;
      }

      const found = findAccountByEmail(authResult.email);
      if (!found) {
        errBox.textContent = `Gmail "${authResult.email}" chưa được gắn với hồ sơ thành viên Operation. Nhờ Admin bấm 'Cấp thẻ tài khoản' cho Gmail này nhé!`;
        errBox.classList.remove("hidden");
        return;
      }
      if (!found.active) {
        errBox.textContent = "Thẻ thành viên của bạn đang tạm khóa. Vui lòng liên hệ Trưởng ban Operation.";
        errBox.classList.remove("hidden");
        return;
      }
      completeSignedInUser(found);
    });
  }

  function showChangePasswordModal(me) {
    const account = state.people.find((p) => p.id === me.id);
    if (!account) return;
    openModal(
      "Đổi mật khẩu cá nhân",
      `
        <div class="form-stack">
          <div style="font-size:13px;color:var(--ink-secondary);">${esc(account.name)} · <strong>${esc(account.email)}</strong></div>
          <div class="field">
            <label for="f-old-pw">Mật khẩu hiện tại *</label>
            <input id="f-old-pw" type="password" required />
          </div>
          <div class="field">
            <label for="f-new-pw">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
            <input id="f-new-pw" type="password" required />
          </div>
          <div class="field">
            <label for="f-confirm-pw">Nhập lại mật khẩu mới *</label>
            <input id="f-confirm-pw" type="password" required />
          </div>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      "Lưu mật khẩu",
      (mForm, mDialog) => {
        mForm.onsubmit = async (e) => {
          e.preventDefault();
          const oldPw = document.getElementById("f-old-pw").value;
          const newPw = document.getElementById("f-new-pw").value;
          const cfPw = document.getElementById("f-confirm-pw").value;
          const errEl = document.getElementById("form-error");

          if (newPw.length < 6) {
            errEl.textContent = "Mật khẩu mới quá ngắn: Hãy đặt tối thiểu 6 ký tự để đảm bảo an toàn.";
            errEl.classList.remove("hidden");
            return;
          }
          if (newPw !== cfPw) {
            errEl.textContent = "Xác nhận mật khẩu chưa khớp: Hãy nhập giống hệt ô mật khẩu mới ở trên.";
            errEl.classList.remove("hidden");
            return;
          }

          const oldHash = await hashPassword(oldPw);
          const newHash = await hashPassword(newPw);

          if (window.GDG_CLOUD && window.GDG_CLOUD.changeMemberPassword) {
            const res = await window.GDG_CLOUD.changeMemberPassword(account.email, oldPw, oldHash, newHash);
            if (!res.ok) {
              errEl.textContent = res.message || "Mật khẩu hiện tại không khớp.";
              errEl.classList.remove("hidden");
              return;
            }
          }
          saveState("Đã cập nhật mật khẩu mới an toàn");
          mDialog.close();
        };
      }
    );
  }

  function showIntegrationSettingsModal() {
    openModal(
      "Cấu hình OAuth & Email tự động",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-cfg-gid">Google OAuth 2.0 Client ID</label>
            <input id="f-cfg-gid" value="${esc(state.settings.googleClientId || "")}" placeholder="xxxx.apps.googleusercontent.com" />
          </div>
          <div class="field">
            <label for="f-cfg-hook">Webhook gửi Email tự động (Apps Script / Make)</label>
            <input id="f-cfg-hook" type="url" value="${esc(state.settings.emailWebhookUrl || "")}" placeholder="https://script.google.com/macros/s/.../exec" />
          </div>
        </div>
      `,
      "Lưu cấu hình",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          state.settings.googleClientId = document.getElementById("f-cfg-gid").value.trim();
          state.settings.emailWebhookUrl = document.getElementById("f-cfg-hook").value.trim();
          saveState("Đã lưu cấu hình tích hợp");
          mDialog.close();
        };
      }
    );
  }

  // ---------- Home View (#home) — Clean 2D Spatial Virtual Office ----------
  function renderHomeView(me) {
    const appEl = document.getElementById("app");
    appEl.innerHTML = `<div id="virtual-office-mount"></div>`;

    const mount = document.getElementById("virtual-office-mount");
    if (mount && window.GDG_OFFICE) {
      window.GDG_OFFICE.renderVirtualOfficeSection(
        {
          state,
          me,
          esc,
          formatShortDateVN,
          formatDateVN,
          badgeClass,
          saveState,
          pushUndo,
          showToast,
          renderApp,
          openEnvelopeMail: () => openEnvelopeMailOverlay(me),
          openTaskForPerson: (teamCode, ownerId) => showAdminTaskModal(me, null, teamCode, null, ownerId),
          openTaskEdit: (tid) => {
            if (me.role === "admin") showAdminTaskModal(me, tid);
            else showMemberTaskModal(me, tid);
          },
          nudgeTaskById: (tid) => {
            const task = state.tasks.find((t) => t.id === tid);
            if (!task) return;
            const info = dispatchTaskNotification(me, task, true);
            if (info) {
              renderNotificationsPopover(me);
              showEmailDispatchModal(info);
            }
          },
        },
        mount
      );
    }

    bindActionButtons(me);
  }

  // ---------- Tactile Kanban Card, Ruled Clipboard Pad & Bespoke Department Views ----------
  function renderTaskCard(task, me) {
    const flags = getTaskFlags(task);
    const displayStatus = me.role === "member" ? getMemberEffectiveStatus(task, me) : task.status;
    const ownerObj = getPersonById(task.owner);
    const linkedEv = task.eventId ? state.events.find((e) => e.id === task.eventId) : null;
    const left = daysLeft(task.due);

    let dueText = "Chưa chốt hạn";
    let dueDanger = false;
    if (task.due) {
      if (left !== null && left < 0 && isOpenTask(task)) {
        dueText = `Trễ ${Math.abs(left)} ngày`;
        dueDanger = true;
      } else if (left === 0 && isOpenTask(task)) {
        dueText = "Hạn hôm nay";
      } else {
        dueText = formatShortDateVN(task.due);
      }
    }

    let assigneeHtml = "";
    let teamBarHtml = "";
    const assigneeIds = getTaskAssigneeIds(task);
    if (task.audience === "team") {
      const { done, total } = getTeamCompletion(task);
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      assigneeHtml = `<span class="assignee-chip"><span class="mini-avatar">${esc(task.team.charAt(0))}</span><span>Cả mảng ${esc(task.team)} (${done}/${total})</span></span>`;
      teamBarHtml = `<div class="progress-mini"><div class="progress-mini-bar" style="width:${pct}%"></div></div>`;
    } else if (assigneeIds.length > 0) {
      assigneeHtml = `<div style="display:flex;flex-wrap:wrap;gap:4px;">${assigneeIds
        .map((pid) => {
          const p = getPersonById(pid);
          if (!p) return "";
          return `<span class="assignee-chip"><span class="mini-avatar">${esc(getInitials(p.name))}</span><span>${esc(getShortName(p.name))}</span></span>`;
        })
        .join("")}</div>`;
    } else {
      assigneeHtml = `<span style="color:var(--g-red-ink);font-weight:700;font-size:12px;">Chưa gán người</span>`;
    }

    const canEdit = me.role === "admin" || isAssignedTo(task, me);
    const hasRecipient = task.audience === "team" || assigneeIds.length > 0;
    const canNudge = me.role === "admin" && isOpenTask(task) && hasRecipient;
    const tapeColor =
      task.team === "HR"
        ? "#3EBC5C"
        : task.team === "PR"
        ? "#FF5145"
        : task.team === "Inno"
        ? "#FFBB00"
        : "#428EFF";

    return `
      <article class="task-item postit-card ${canEdit ? "js-edit-task" : ""}" data-task-id="${esc(task.id)}" ${canEdit ? 'role="button" tabindex="0"' : ""}>
        <div class="postit-top-strip" style="background:${tapeColor};"></div>
        <div>
          <div class="task-item-head">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span class="badge ${teamBadgeClass(task.team)}">${esc(task.team)}</span>
              ${
                task.priority === "Cao"
                  ? `<span class="badge badge-red">Gấp</span>`
                  : flags.includes("Thiếu hạn") || flags.includes("Thiếu người")
                  ? `<span class="badge badge-yellow">${esc(flags[0])}</span>`
                  : ""
              }
            </div>
            ${
              canEdit
                ? `<select class="kanban-quick-status ${statusSelectTone(displayStatus)} js-quick-card-status" data-task-id="${esc(task.id)}" aria-label="Đổi trạng thái nhanh">
                    ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                      .map((st) => `<option value="${st}" ${displayStatus === st ? "selected" : ""}>${st}</option>`)
                      .join("")}
                  </select>`
                : `<span class="badge ${badgeClass(displayStatus)}">${esc(displayStatus)}</span>`
            }
          </div>

          <h3 class="task-item-title" style="white-space:normal;word-break:break-word;">${esc(task.title)}</h3>
          ${task.detail ? `<p class="task-item-desc" style="white-space:pre-wrap;word-break:break-word;-webkit-line-clamp:unset;display:block;">${esc(task.detail)}</p>` : ""}
          ${linkedEv ? `<div class="postit-ev-chip">Sự kiện: ${esc(linkedEv.name)}</div>` : ""}
          ${
            task.docUrl || task.outputUrl
              ? `<div class="task-doc-pills-row">
                   ${
                     task.docUrl
                       ? (() => {
                           const dm = window.GDG_DATA.detectGoogleDocKind
                             ? window.GDG_DATA.detectGoogleDocKind(task.docUrl)
                             : { cta: "Mở tài liệu ↗", cls: "gw-badge-doc" };
                           return `<a href="${esc(task.docUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge ${dm.cls} task-doc-open-link">${esc(dm.cta)}</a>`;
                         })()
                       : ""
                   }
                   ${
                     task.outputUrl
                       ? `<a href="${esc(task.outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet task-doc-open-link">✓ Kết quả nộp ↗</a>`
                       : ""
                   }
                 </div>`
              : ""
          }
          ${teamBarHtml}
        </div>

        <div class="task-item-foot">
          ${assigneeHtml}
          <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
            <span style="font-size:11.5px;${dueDanger ? "color:var(--g-red-ink);font-weight:700;" : "font-weight:600;color:var(--ink-muted);"}">${esc(dueText)}</span>
            ${
              canNudge
                ? `<button type="button" class="px-icon-btn js-nudge-task" style="width:26px;height:26px;" data-task-id="${esc(task.id)}" title="Gửi nhắc việc">${ICONS.mail}</button>`
                : ""
            }
            ${
              me.role === "admin"
                ? `<button type="button" class="px-icon-btn is-del-task-btn js-delete-task" style="width:26px;height:26px;" data-task-id="${esc(task.id)}" title="Xóa công việc">${ICONS.trash}</button>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  // Ruled Clipboard Checklist View (Inspired by "Goals to Achieve" & "FIM's Secret Lab"!)
  function renderClipboardChecklistHtml(list, me, boardTitle) {
    return `
      <div class="ruled-clipboard-board">
        <div class="clipboard-metal-clip" aria-hidden="true"></div>
        <div class="clipboard-header-band">
          <div>
            <div class="clipboard-kicker">GDG-HUST OPERATION · CHECKLIST PAD</div>
            <h2 class="clipboard-heading">${esc(boardTitle)} (${list.length})</h2>
          </div>
          <span class="clipboard-stamp">GEN 6 · HUST</span>
        </div>

        <div class="clipboard-ruled-sheet">
          ${list
            .map((task) => {
              const effStatus = me.role === "member" ? getMemberEffectiveStatus(task, me) : task.status;
              const isDone = effStatus === "Hoàn thành";
              const canTick = me.role === "admin" || isAssignedTo(task, me);
              const assigneeNames = getTaskAssigneeIds(task)
                .map((pid) => getPersonById(pid))
                .filter(Boolean)
                .map((p) => getShortName(p.name))
                .join(", ");
              return `
                <div class="clipboard-line-row ${isDone ? "is-done" : ""}">
                  <label class="clipboard-tick-wrap" title="Đánh dấu hoàn thành">
                    <input type="checkbox" class="tick-box js-clipboard-tick" data-task-id="${esc(task.id)}" ${isDone ? "checked" : ""} ${canTick ? "" : "disabled"} />
                  </label>
                  <div class="clipboard-line-main js-edit-task" data-task-id="${esc(task.id)}" role="button" tabindex="0">
                    <span class="clipboard-line-title" style="white-space:normal;word-break:break-word;">${esc(task.title)}</span>
                    <span class="clipboard-line-sub">
                      <span class="badge ${teamBadgeClass(task.team)}">${esc(task.team)}</span>
                      <span>${assigneeNames ? esc(assigneeNames) : task.audience === "team" ? `Cả mảng ${esc(task.team)}` : "Chưa gán"}</span>
                      <span>· ${task.due ? "Hạn " + esc(formatShortDateVN(task.due)) : "Chưa chốt hạn"}</span>
                      ${
                        task.docUrl
                          ? (() => {
                              const dm = window.GDG_DATA.detectGoogleDocKind
                                ? window.GDG_DATA.detectGoogleDocKind(task.docUrl)
                                : { short: "Tài liệu", cls: "gw-badge-doc" };
                              return `<a href="${esc(task.docUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge ${dm.cls}" style="margin-left:4px;">${esc(dm.short)} ↗</a>`;
                            })()
                          : ""
                      }
                      ${
                        task.outputUrl
                          ? `<a href="${esc(task.outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet" style="margin-left:4px;">✓ Đã nộp ↗</a>`
                          : ""
                      }
                    </span>
                  </div>
                  <span class="badge ${badgeClass(effStatus)}">${esc(effStatus)}</span>
                  ${
                    me.role === "admin"
                      ? `<button type="button" class="px-icon-btn is-del-task-btn js-delete-task" style="width:26px;height:26px;flex-shrink:0;" data-task-id="${esc(task.id)}" title="Xóa công việc">${ICONS.trash}</button>`
                      : ""
                  }
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function renderTaskSectionInto(me, route, mountEl) {
    const isTeamRoute = ["HR", "PR", "Event"].includes(route);
    const scopeMembers = isTeamRoute ? getTeamMembers(route, true) : [];
    const issueCount =
      me.role === "admin" ? state.tasks.filter((t) => getTaskFlags(t).length > 0).length : 0;

    const activeMode = getUserTaskViewMode(me, route);

    const statusOptions = [
      { id: "all", label: "Tất cả" },
      { id: "open", label: "Đang mở" },
      ...(me.role === "admin" && route === "tasks"
        ? [{ id: "issues", label: `Cần xử lý (${issueCount})` }]
        : []),
      { id: "soon", label: "Sắp tới hạn" },
      { id: "done", label: "Hoàn thành" },
    ];

    mountEl.innerHTML = `
      <div class="filter-bar">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
          <div class="search-field">
            <span class="search-field-icon">${ICONS.search}</span>
            <input
              id="task-search-input"
              type="search"
              value="${esc(filters.taskQuery)}"
              placeholder="Tìm công việc (/)"
            />
            <button id="task-clear-btn" type="button" class="search-clear ${filters.taskQuery ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
          </div>

          <div class="segmented" role="tablist">
            ${statusOptions
              .map(
                (opt) =>
                  `<button type="button" class="seg-btn js-status-seg ${filters.taskStatus === opt.id ? "is-active" : ""}" data-status="${esc(opt.id)}">${esc(opt.label)}</button>`
              )
              .join("")}
          </div>

          ${
            route === "tasks"
              ? `<select id="task-team-select" class="select-clean" aria-label="Lọc theo mảng">
                  <option value="all" ${filters.taskTeam === "all" ? "selected" : ""}>Tất cả mảng</option>
                  <option value="Event" ${filters.taskTeam === "Event" ? "selected" : ""}>Mảng Event</option>
                  <option value="HR" ${filters.taskTeam === "HR" ? "selected" : ""}>Mảng HR</option>
                  <option value="PR" ${filters.taskTeam === "PR" ? "selected" : ""}>Mảng PR</option>
                  <option value="Inno" ${filters.taskTeam === "Inno" ? "selected" : ""}>Mảng Inno</option>
                </select>`
              : ""
          }

          ${
            isTeamRoute
              ? `<select id="task-scope-select" class="select-clean" aria-label="Lọc theo người nhận">
                  <option value="all" ${filters.taskScope === "all" ? "selected" : ""}>Mọi phân công</option>
                  <option value="team" ${filters.taskScope === "team" ? "selected" : ""}>Giao cả mảng</option>
                  ${scopeMembers.map((m) => `<option value="${esc(m.id)}" ${filters.taskScope === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}
                </select>`
              : ""
          }
        </div>

        <div class="segmented" aria-label="Chế độ trình bày">
          ${
            me.role === "admin"
              ? `<button type="button" class="seg-btn js-view-mode ${activeMode === "sheet" ? "is-active" : ""}" data-mode="sheet">${ICONS.checkSquare}<span>Bảng Sheet</span></button>`
              : ""
          }
          <button type="button" class="seg-btn js-view-mode ${activeMode === "kanban" ? "is-active" : ""}" data-mode="kanban">${ICONS.kanban}<span>Tường Kanban</span></button>
          <button type="button" class="seg-btn js-view-mode ${activeMode === "clipboard" ? "is-active" : ""}" data-mode="clipboard">${ICONS.checkSquare}<span>Sổ Clipboard</span></button>
          <button type="button" class="seg-btn js-view-mode ${activeMode === "cards" ? "is-active" : ""}" data-mode="cards">${ICONS.grid}<span>Thẻ Ghim</span></button>
        </div>
      </div>

      <section id="task-results" aria-live="polite"></section>
    `;

    function teamToneClassForSheet(teamCode) {
      if (teamCode === "HR") return "tone-tm-green";
      if (teamCode === "PR") return "tone-tm-red";
      if (teamCode === "Inno") return "tone-tm-yellow";
      return "tone-tm-blue";
    }

    function prioToneClassForSheet(prio) {
      if (prio === "Cao") return "tone-st-blocked";
      if (prio === "Thấp") return "tone-st-done";
      return "tone-st-wait";
    }

    function buildAssigneeSelectHtml(selectCls, taskIdAttr, currentVal, assignableMembers) {
      return `
        <select class="${selectCls}" ${taskIdAttr}>
          <option value="" ${currentVal === "" ? "selected" : ""}>— Chưa gán —</option>
          <optgroup label="Giao cả mảng">
            <option value="team:Event" data-team="Event" ${currentVal === "team:Event" ? "selected" : ""}>Cả mảng Event</option>
            <option value="team:HR" data-team="HR" ${currentVal === "team:HR" ? "selected" : ""}>Cả mảng HR</option>
            <option value="team:PR" data-team="PR" ${currentVal === "team:PR" ? "selected" : ""}>Cả mảng PR</option>
            <option value="team:Inno" data-team="Inno" ${currentVal === "team:Inno" ? "selected" : ""}>Cả mảng Inno</option>
          </optgroup>
          <optgroup label="Giao đích danh thành viên">
            ${assignableMembers
              .map((m) => {
                const mTeam = m.id === "NS-01" || m.id === "NS-02" ? "Inno" : m.team;
                return `<option value="person:${esc(m.id)}" data-team="${esc(mTeam)}" ${
                  currentVal === `person:${m.id}` ? "selected" : ""
                }>${esc(getShortName(m.name))} (${esc(mTeam)})</option>`;
              })
              .join("")}
          </optgroup>
          ${
            currentVal.startsWith("multi:")
              ? `<option value="${esc(currentVal)}" selected>${esc(currentVal.slice(6))}</option>`
              : ""
          }
        </select>
      `;
    }

    // Floating Popovers for Multi-Line Wrapping Sheet Cells (Who / Event / Doc URL)
    let activeTaskSheetPop = null;
    function closeTaskSheetPop() {
      if (activeTaskSheetPop) {
        activeTaskSheetPop.remove();
        activeTaskSheetPop = null;
      }
    }

    function positionFloatingSheetPop(popEl, anchorBtn, widthPx) {
      const rect = anchorBtn.getBoundingClientRect();
      const top = rect.bottom + window.scrollY + 5;
      const left = Math.min(
        window.scrollX + window.innerWidth - (widthPx + 18),
        Math.max(12, rect.left + window.scrollX)
      );
      popEl.style.top = `${top}px`;
      popEl.style.left = `${left}px`;
    }

    function renderAdminTaskSheetHtml(list) {
      const defaultTeam = isTeamRoute
        ? route
        : filters.taskTeam && filters.taskTeam !== "all"
        ? filters.taskTeam
        : "Event";
      const defaultWho = isTeamRoute ? `team:${route}` : "";
      const assignableMembers = state.people.filter(
        (p) => p.active && !p.isTester && !p.isClubAccount && p.id !== "CLB-01"
      );

      const doneTotal = list.filter((t) => t.status === "Hoàn thành").length;

      // Gather all known Google Docs / Sheets / Drive links for 1-click autocomplete
      const knownDocOptions = [];
      const seenUrls = new Set();
      if (state.adminLinks && Array.isArray(state.adminLinks.sharedVault)) {
        state.adminLinks.sharedVault.forEach((d) => {
          if (d && d.url && !seenUrls.has(d.url)) {
            seenUrls.add(d.url);
            knownDocOptions.push({ url: d.url, label: `[Kho CLB] ${d.title || ""}` });
          }
        });
      }
      (state.events || []).forEach((ev) => {
        const wb = state.eventWorkbooks && state.eventWorkbooks[ev.id];
        if (wb && Array.isArray(wb.docs)) {
          wb.docs.forEach((d) => {
            if (d && d.url && !seenUrls.has(d.url)) {
              seenUrls.add(d.url);
              knownDocOptions.push({ url: d.url, label: `[${ev.name}] ${d.title || ""}` });
            }
          });
        }
      });

      return `
        <datalist id="ts-doc-datalist">
          ${knownDocOptions
            .map((o) => `<option value="${esc(o.url)}">${esc(o.label)}</option>`)
            .join("")}
        </datalist>

        <div class="sheet-card task-sheet-card is-colorful-sheet">
          <div class="ts-rainbow-bar" aria-hidden="true">
            <span style="background:#4285F4"></span>
            <span style="background:#EA4335"></span>
            <span style="background:#FBBC04"></span>
            <span style="background:#34A853"></span>
          </div>

          <div class="task-sheet-toolbar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:14px;">Bảng Sheet Điều Phối Công Việc (${doneTotal}/${list.length} hoàn thành)</strong>
              <span class="ts-legend-pills">
                <i class="tone-tm-blue">Event</i>
                <i class="tone-tm-green">HR</i>
                <i class="tone-tm-red">PR</i>
                <i class="tone-tm-yellow">Inno</i>
              </span>
              <a href="#events/docs" class="btn btn-subtle btn-sm" style="padding:3px 9px;font-size:11.5px;">Kho Tài Liệu Drive ↗</a>
            </div>
            <div id="ts-bulk-bar" class="ts-bulk-bar hidden">
              <span id="ts-bulk-count" style="font-size:12px;font-weight:800;">Đã chọn 0</span>
              <button type="button" id="ts-bulk-del-btn" class="btn btn-sm btn-danger-soft">${ICONS.trash}<span>Xóa mục đã chọn</span></button>
            </div>
          </div>

          <div class="sheet-scroll">
            <table class="sheet-table task-sheet-table is-multiline-sheet">
              <thead>
                <tr>
                  <th style="width:36px;min-width:36px;text-align:center;">
                    <input type="checkbox" id="ts-check-all" class="tick-box" aria-label="Chọn tất cả" />
                  </th>
                  <th style="min-width:230px;">Tên công việc &amp; Đầu ra</th>
                  <th style="min-width:86px;width:86px;">Mảng</th>
                  <th style="min-width:136px;">Giao cho ai</th>
                  <th style="min-width:134px;">Sự kiện</th>
                  <th style="min-width:116px;">Tài liệu</th>
                  <th style="min-width:118px;width:118px;">Hạn chót</th>
                  <th style="min-width:110px;width:110px;">Ưu tiên</th>
                  <th style="min-width:124px;width:124px;">Tiến độ</th>
                  <th style="min-width:86px;width:86px;text-align:right;">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                <!-- Quick-Add Spreadsheet Row: Multi-Line Textarea + Instant Enter -->
                <tr class="tsheet-quick-row">
                  <td style="text-align:center;"><span class="ts-plus-pill">+</span></td>
                  <td>
                    <textarea
                      id="ts-new-title"
                      rows="1"
                      class="cell-textarea ts-new-title-inp"
                      placeholder="+ Nhập đầu việc mới (tự xuống dòng) rồi nhấn Enter..."
                    ></textarea>
                  </td>
                  <td>
                    <select id="ts-new-team" class="sheet-sel ts-pill-sel ${teamToneClassForSheet(defaultTeam)}">
                      ${["Event", "HR", "PR", "Inno"]
                        .map((tm) => `<option value="${tm}" ${defaultTeam === tm ? "selected" : ""}>${tm}</option>`)
                        .join("")}
                    </select>
                  </td>
                  <td>
                    ${buildAssigneeSelectHtml("sheet-sel", 'id="ts-new-who"', defaultWho, assignableMembers)}
                  </td>
                  <td>
                    <select id="ts-new-ev" class="sheet-sel">
                      <option value="">— Chung —</option>
                      ${state.events
                        .map((ev) => `<option value="${esc(ev.id)}">${esc(ev.name)}</option>`)
                        .join("")}
                    </select>
                  </td>
                  <td>
                    <input
                      id="ts-new-doc"
                      type="url"
                      list="ts-doc-datalist"
                      class="sheet-inp"
                      placeholder="+ Link Doc/Sheet..."
                    />
                  </td>
                  <td>
                    <input id="ts-new-due" type="date" class="sheet-inp" aria-label="Hạn mới" />
                  </td>
                  <td>
                    <select id="ts-new-prio" class="sheet-sel ts-pill-sel tone-st-wait">
                      <option value="Trung bình" selected>Trung bình</option>
                      <option value="Cao">Cao (Gấp)</option>
                      <option value="Thấp">Thấp</option>
                    </select>
                  </td>
                  <td colspan="2">
                    <button type="button" id="ts-new-submit" class="btn btn-primary btn-sm" style="width:100%;justify-content:center;">
                      Giao ngay ↵
                    </button>
                  </td>
                </tr>

                ${
                  list.length === 0
                    ? `<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--ink-muted);">Chưa có công việc nào khớp bộ lọc — gõ ngay ở dòng trên cùng để tạo việc mới!</td></tr>`
                    : list
                        .map((task) => {
                          const ids = getTaskAssigneeIds(task);
                          const left = daysLeft(task.due);
                          const isOverdue = left !== null && left < 0 && isOpenTask(task);
                          const isSoon = left !== null && left >= 0 && left <= 3 && isOpenTask(task);
                          const teamDoneInfo = task.audience === "team" ? getTeamCompletion(task) : null;
                          const isDone = task.status === "Hoàn thành";
                          const docMeta = task.docUrl && window.GDG_DATA.detectGoogleDocKind
                            ? window.GDG_DATA.detectGoogleDocKind(task.docUrl)
                            : null;
                          const tmTone = teamToneClassForSheet(task.team);
                          const prTone = prioToneClassForSheet(task.priority || "Trung bình");
                          const evObj = task.eventId ? state.events.find((e) => e.id === task.eventId) : null;

                          // Multi-line wrapping Assignee Pills!
                          let whoPillsHtml = "";
                          if (task.audience === "team") {
                            whoPillsHtml = `<span class="mp-person-pill ${tmTone}">Cả mảng ${esc(task.team)}${
                              teamDoneInfo ? ` (${teamDoneInfo.done}/${teamDoneInfo.total})` : ""
                            }</span>`;
                          } else if (ids.length > 0) {
                            whoPillsHtml = ids
                              .map((pid) => {
                                const pObj = getPersonById(pid);
                                if (!pObj) return "";
                                const pTm = pObj.id === "NS-01" || pObj.id === "NS-02" ? "Inno" : pObj.team;
                                return `<span class="mp-person-pill ${teamToneClassForSheet(pTm)}">${esc(
                                  getShortName(pObj.name)
                                )}</span>`;
                              })
                              .join("");
                          } else {
                            whoPillsHtml = `<span class="ts-unassigned-chip">+ Chọn người nhận</span>`;
                          }

                          const dueStateCls = isOverdue
                            ? "is-overdue-inp"
                            : isSoon
                            ? "is-soon-inp"
                            : "";

                          return `
                            <tr class="tsheet-row ts-dept-${esc(task.team || "Event")} ${isDone ? "is-done-row" : ""}" data-row-tid="${esc(task.id)}">
                              <td style="text-align:center;">
                                <input type="checkbox" class="tick-box js-ts-check" data-task-id="${esc(task.id)}" aria-label="Chọn việc" />
                              </td>
                              <td>
                                <textarea
                                  rows="1"
                                  class="cell-textarea ts-title-ta js-ts-title ${isDone ? "is-strike" : ""}"
                                  data-task-id="${esc(task.id)}"
                                >${esc(task.title)}</textarea>
                                ${
                                  task.detail
                                    ? `<div class="ts-detail-sub">${esc(task.detail)}</div>`
                                    : ""
                                }
                              </td>
                              <td>
                                <select class="sheet-sel ts-pill-sel ${tmTone} js-ts-team" data-task-id="${esc(task.id)}">
                                  ${["Event", "HR", "PR", "Inno"]
                                    .map((tm) => `<option value="${tm}" ${task.team === tm ? "selected" : ""}>${tm}</option>`)
                                    .join("")}
                                </select>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  class="ts-wrap-cell-btn js-ts-who-pop"
                                  data-task-id="${esc(task.id)}"
                                  title="Bấm để chọn 1 người, nhiều người hoặc cả mảng"
                                >
                                  ${whoPillsHtml}
                                </button>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  class="ts-wrap-cell-btn ts-ev-cell-btn ${evObj ? "has-ev" : ""} js-ts-ev-pop"
                                  data-task-id="${esc(task.id)}"
                                  title="Bấm để đổi sự kiện gắn kèm"
                                >
                                  ${
                                    evObj
                                      ? `<span class="ts-ev-tag">${esc(evObj.name)}</span>`
                                      : `<span class="ts-ev-none">— Chung —</span>`
                                  }
                                </button>
                              </td>
                              <td>
                                <div class="ts-doc-badges-col">
                                  ${
                                    task.docUrl && docMeta
                                      ? `<a href="${esc(task.docUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge ${docMeta.cls} ts-doc-wrap-badge" title="${esc(docMeta.cta)}">${esc(docMeta.short)} ↗</a>`
                                      : ""
                                  }
                                  ${
                                    task.outputUrl
                                      ? `<a href="${esc(task.outputUrl)}" target="_blank" rel="noopener noreferrer" class="gw-badge gw-badge-sheet ts-doc-wrap-badge" title="Mở file kết quả thành viên bàn giao">KQ nộp ↗</a>`
                                      : ""
                                  }
                                  <button
                                    type="button"
                                    class="ts-doc-edit-btn js-ts-doc-pop"
                                    data-task-id="${esc(task.id)}"
                                    title="Dán hoặc sửa link Google Doc / Sheet"
                                  >${task.docUrl ? "✎ Sửa link" : "+ Gắn file"}</button>
                                </div>
                              </td>
                              <td>
                                <input
                                  type="date"
                                  class="sheet-inp ts-due-inp js-ts-due ${dueStateCls}"
                                  data-task-id="${esc(task.id)}"
                                  value="${esc(task.due || "")}"
                                />
                              </td>
                              <td>
                                <select class="sheet-sel ts-pill-sel ${prTone} js-ts-prio" data-task-id="${esc(task.id)}">
                                  ${TASK_PRIORITIES.map(
                                    (pr) =>
                                      `<option value="${esc(pr)}" ${(task.priority || "Trung bình") === pr ? "selected" : ""}>${esc(
                                        pr
                                      )}</option>`
                                  ).join("")}
                                </select>
                              </td>
                              <td>
                                <select class="sheet-sel ts-pill-sel ${statusSelectTone(task.status)} js-ts-status" data-task-id="${esc(task.id)}">
                                  ${TASK_STATUSES.map(
                                    (st) =>
                                      `<option value="${esc(st)}" ${task.status === st ? "selected" : ""}>${esc(
                                        st
                                      )}</option>`
                                  ).join("")}
                                </select>
                              </td>
                              <td style="text-align:right;white-space:nowrap;">
                                <div class="ts-row-actions">
                                  <button type="button" class="px-icon-btn js-nudge-task" style="width:26px;height:26px;" data-task-id="${esc(task.id)}" title="Nhắc việc">${ICONS.mail}</button>
                                  <button type="button" class="px-icon-btn js-open-task-modal" style="width:26px;height:26px;" data-task-id="${esc(task.id)}" title="Chi tiết đầy đủ">${ICONS.edit}</button>
                                  <button type="button" class="px-icon-btn is-del-task-btn js-delete-task" style="width:26px;height:26px;" data-task-id="${esc(task.id)}" title="Xóa công việc này">${ICONS.trash}</button>
                                </div>
                              </td>
                            </tr>
                          `;
                        })
                        .join("")
                }
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function updateTaskResults() {
      closeTaskSheetPop();
      const q = normText(filters.taskQuery.trim());
      let list = getVisibleTasks(me);

      if (route === "mine") {
        list = me.canViewAllTeams
          ? list.filter((t) => t.audience === "team")
          : list.filter((t) => isAssignedTo(t, me) && (me.role === "admin" || t.team === me.team));
      } else if (isTeamRoute) {
        list = list.filter((t) => t.team === route);
      }

      if (route === "tasks" && filters.taskTeam !== "all") {
        list = list.filter((t) => t.team === filters.taskTeam);
      }
      if (isTeamRoute && filters.taskScope !== "all") {
        if (filters.taskScope === "team") list = list.filter((t) => t.audience === "team");
        else list = list.filter((t) => t.audience === "team" || t.owner === filters.taskScope || t.support === filters.taskScope);
      }

      if (filters.taskStatus === "open") {
        list = list.filter((t) => {
          const st = me.role === "member" ? getMemberEffectiveStatus(t, me) : t.status;
          return st !== "Hoàn thành" && st !== "Hủy";
        });
      } else if (filters.taskStatus === "issues") {
        list = list.filter((t) => getTaskFlags(t).length > 0);
      } else if (filters.taskStatus === "soon") {
        list = list.filter((t) => {
          const left = daysLeft(t.due);
          return isOpenTask(t) && left !== null && left >= 0 && left <= 3;
        });
      } else if (filters.taskStatus === "done") {
        list = list.filter((t) => {
          const st = me.role === "member" ? getMemberEffectiveStatus(t, me) : t.status;
          return st === "Hoàn thành";
        });
      }

      if (q) {
        list = list.filter((t) => {
          const ev = t.eventId ? state.events.find((e) => e.id === t.eventId) : null;
          return [t.title, t.detail, t.team, getPersonName(t.owner), getPersonName(t.support), ev ? ev.name : ""]
            .map(normText)
            .join(" ")
            .includes(q);
        });
      }

      const resultsEl = document.getElementById("task-results");
      if (!resultsEl) return;

      const modeNow = getUserTaskViewMode(me, route);

      if (modeNow === "sheet" && me.role === "admin") {
        resultsEl.innerHTML = renderAdminTaskSheetHtml(list);
        if (SHEETS && SHEETS.bindAutoGrowTextareas) {
          SHEETS.bindAutoGrowTextareas(resultsEl);
        }

        const newTitleInp = document.getElementById("ts-new-title");
        const newTeamSel = document.getElementById("ts-new-team");
        const newWhoSel = document.getElementById("ts-new-who");
        const newEvSel = document.getElementById("ts-new-ev");
        const newDocInp = document.getElementById("ts-new-doc");
        const newDueInp = document.getElementById("ts-new-due");
        const newPrioSel = document.getElementById("ts-new-prio");
        const newSubmitBtn = document.getElementById("ts-new-submit");

        if (newTeamSel) {
          newTeamSel.addEventListener("change", () => {
            ["tone-tm-blue", "tone-tm-green", "tone-tm-red", "tone-tm-yellow"].forEach((c) =>
              newTeamSel.classList.remove(c)
            );
            newTeamSel.classList.add(teamToneClassForSheet(newTeamSel.value));
          });
        }
        if (newPrioSel) {
          newPrioSel.addEventListener("change", () => {
            ["tone-st-blocked", "tone-st-wait", "tone-st-done"].forEach((c) =>
              newPrioSel.classList.remove(c)
            );
            newPrioSel.classList.add(prioToneClassForSheet(newPrioSel.value));
          });
        }

        if (newWhoSel && newTeamSel) {
          newWhoSel.addEventListener("change", () => {
            const opt = newWhoSel.options[newWhoSel.selectedIndex];
            const tm = opt && opt.dataset ? opt.dataset.team : "";
            if (tm && ["Event", "HR", "PR", "Inno"].includes(tm)) {
              newTeamSel.value = tm;
              newTeamSel.dispatchEvent(new Event("change"));
            }
          });
        }

        const submitQuickSheetRow = () => {
          const title = newTitleInp ? newTitleInp.value.trim() : "";
          if (!title) {
            if (newTitleInp) newTitleInp.focus();
            return;
          }
          const whoVal = newWhoSel ? newWhoSel.value : "";
          let team = newTeamSel ? newTeamSel.value : "Event";
          let audience = "person";
          let assignees = [];
          if (whoVal.startsWith("team:")) {
            team = whoVal.slice(5);
            audience = "team";
          } else if (whoVal.startsWith("person:")) {
            const pid = whoVal.slice(7);
            assignees = [pid];
            const pObj = getPersonById(pid);
            if (pObj) {
              const pTm = pObj.id === "NS-01" || pObj.id === "NS-02" ? "Inno" : pObj.team;
              if (["Event", "HR", "PR", "Inno"].includes(pTm)) team = pTm;
            }
          }

          const nextNum =
            state.tasks.reduce((mx, item) => {
              const m = /^t(\d+)$/.exec(item.id);
              return m ? Math.max(mx, Number(m[1])) : mx;
            }, 0) + 1;

          const newTask = {
            id: `t${nextNum}`,
            title,
            team,
            priority: newPrioSel ? newPrioSel.value : "Trung bình",
            status: "Chưa bắt đầu",
            eventId: newEvSel ? newEvSel.value : "",
            docUrl: newDocInp ? newDocInp.value.trim() : "",
            outputUrl: "",
            audience,
            due: newDueInp ? newDueInp.value : "",
            assignees,
            owner: assignees[0] || "",
            support: "",
            detail: "",
            progress: {},
            lastNudgedAt: "",
          };

          pushUndo(`Đã giao việc "${title}"`);
          state.tasks.unshift(newTask);
          const workbook = state.eventWorkbooks?.[newTask.eventId];
          if (workbook) workbook.planDraft = true;
          dispatchTaskNotification(me, newTask, false);
          saveState(newTask.eventId
            ? "Đã lưu phân công. Bấm Gửi thông báo giao việc khi bạn sẵn sàng."
            : `Đã giao việc "${title}"!`);
          renderHeader(me, route);
          updateTaskResults();
          const refocused = document.getElementById("ts-new-title");
          if (refocused) refocused.focus();
        };

        if (newTitleInp) {
          newTitleInp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" && !ev.shiftKey) {
              ev.preventDefault();
              submitQuickSheetRow();
            }
          });
        }
        if (newDocInp) {
          newDocInp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              submitQuickSheetRow();
            }
          });
        }
        if (newSubmitBtn) {
          newSubmitBtn.addEventListener("click", submitQuickSheetRow);
        }

        // Inline Multi-Line Title Editing
        resultsEl.querySelectorAll(".js-ts-title").forEach((inp) => {
          inp.addEventListener("change", () => {
            const t = state.tasks.find((x) => x.id === inp.dataset.taskId);
            const nextTitle = inp.value.trim();
            if (!t || !nextTitle || t.title === nextTitle) return;
            pushUndo(`Đổi tên việc "${t.title}"`);
            t.title = nextTitle;
            saveState();
          });
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" && !ev.shiftKey) {
              ev.preventDefault();
              inp.blur();
            }
          });
        });

        resultsEl.querySelectorAll(".js-ts-team").forEach((sel) => {
          sel.addEventListener("change", () => {
            const t = state.tasks.find((x) => x.id === sel.dataset.taskId);
            if (!t) return;
            pushUndo(`Đổi mảng việc "${t.title}" → ${sel.value}`);
            t.team = sel.value;
            saveState();
            updateTaskResults();
          });
        });

        // Instant Multi-Member & Whole-Team Popover on "Giao cho ai" Cell!
        resultsEl.querySelectorAll(".js-ts-who-pop").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            closeTaskSheetPop();
            const t = state.tasks.find((x) => x.id === btn.dataset.taskId);
            if (!t) return;

            const pop = document.createElement("div");
            pop.className = "mp-floating-popover ts-sheet-pop";
            document.body.appendChild(pop);
            activeTaskSheetPop = pop;
            pop.addEventListener("click", (e) => e.stopPropagation());

            const allPool = state.people.filter(
              (p) => p.active && !p.isTester && !p.isClubAccount && p.id !== "CLB-01"
            );
            let tabNow = ["Event", "HR", "PR", "Inno"].includes(t.team) ? t.team : "Event";
            const pickedIds = new Set(getTaskAssigneeIds(t));
            let pickedTeam = t.audience === "team" ? t.team : "";

            function drawWhoPop() {
              const inDept = (d) =>
                d === "Inno"
                  ? allPool.filter((p) => p.team === "Inno" || p.id === "NS-01" || p.id === "NS-02")
                  : d === "all"
                  ? allPool
                  : allPool.filter((p) => p.team === d);
              const tabs = [
                { id: "Event", label: `Event (${inDept("Event").length})`, dot: "dot-blue" },
                { id: "HR", label: `HR (${inDept("HR").length})`, dot: "dot-green" },
                { id: "PR", label: `PR (${inDept("PR").length})`, dot: "dot-red" },
                { id: "Inno", label: `Inno (${inDept("Inno").length})`, dot: "dot-yellow" },
                { id: "all", label: "Tất cả", dot: "" },
              ];
              const listPpl = inDept(tabNow);

              pop.innerHTML = `
                <div class="mp-pop-head">
                  <span>GIAO CHO AI (CHỌN NHIỀU NGƯỜI HOẶC CẢ MẢNG)</span>
                  <button type="button" class="mp-close-x">✕</button>
                </div>
                <div class="ts-pop-team-row">
                  ${["Event", "HR", "PR", "Inno"]
                    .map(
                      (tm) => `
                      <button type="button" class="mp-choice-chip ${teamToneClassForSheet(tm)} ${
                        pickedTeam === tm ? "is-picked" : ""
                      }" data-whole-team="${tm}">
                        <span>Cả mảng ${tm}</span>
                      </button>`
                    )
                    .join("")}
                </div>
                <div class="mp-dept-tabs">
                  ${tabs
                    .map(
                      (tb) => `
                      <button type="button" class="mp-dept-tab ${tabNow === tb.id ? "is-active" : ""}" data-dept="${tb.id}">
                        ${tb.dot ? `<span class="nav-dot ${tb.dot}"></span>` : ""}
                        <span>${esc(tb.label)}</span>
                      </button>`
                    )
                    .join("")}
                </div>
                <div class="mp-people-grid">
                  ${listPpl
                    .map((p) => {
                      const pTm = p.id === "NS-01" || p.id === "NS-02" ? "Inno" : p.team;
                      const isChecked = !pickedTeam && pickedIds.has(p.id);
                      return `
                        <button type="button" class="mp-choice-chip ${teamToneClassForSheet(pTm)} ${
                        isChecked ? "is-picked" : ""
                      }" data-pid="${esc(p.id)}">
                          <span class="mp-check-mark">${isChecked ? "✓" : "+"}</span>
                          <span>${esc(p.name)}</span>
                        </button>`;
                    })
                    .join("")}
                </div>
                <div class="mp-pop-foot">
                  <button type="button" class="text-link-btn js-who-clear">Bỏ gán người</button>
                  <button type="button" class="btn btn-primary btn-sm js-who-done" style="padding:3px 11px;">${t.eventId ? "Lưu vào kế hoạch" : "Xác nhận giao việc"}</button>
                </div>
              `;

              pop.querySelector(".mp-close-x").onclick = () => {
                closeTaskSheetPop();
                updateTaskResults();
              };
              pop.querySelector(".js-who-done").onclick = () => {
                const previous = getAssignmentRecipients(t);
                const ids = pickedTeam ? [] : Array.from(pickedIds);
                t.audience = pickedTeam ? "team" : "person";
                t.assignees = ids;
                t.owner = ids[0] || "";
                t.support = ids[1] || "";
                if (pickedTeam) t.team = pickedTeam;
                else if (ids.length === 1) {
                  const person = getPersonById(ids[0]);
                  const team = ["NS-01", "NS-02"].includes(ids[0]) ? "Inno" : person?.team;
                  if (["Event", "HR", "PR", "Inno"].includes(team)) t.team = team;
                }
                syncTaskAssigneesToWorkbook(t);
                const added = getAssignmentRecipients(t).filter((id) => !previous.includes(id));
                publishTaskAssignment(state, me, t, added);
                closeTaskSheetPop();
                saveState(added.length && t.eventId
                  ? "Đã lưu phân công. Bấm Gửi thông báo giao việc khi bạn sẵn sàng."
                  : "Đã lưu người nhận việc.");
                renderHeader(me, route);
                updateTaskResults();
              };
              pop.querySelector(".js-who-clear").onclick = () => {
                pickedTeam = "";
                pickedIds.clear();
                drawWhoPop();
              };
              pop.querySelectorAll("[data-whole-team]").forEach((wBtn) => {
                wBtn.onclick = () => {
                  pickedTeam = wBtn.dataset.wholeTeam;
                  pickedIds.clear();
                  drawWhoPop();
                };
              });
              pop.querySelectorAll(".mp-dept-tab").forEach((tBtn) => {
                tBtn.onclick = () => {
                  tabNow = tBtn.dataset.dept;
                  drawWhoPop();
                };
              });
              pop.querySelectorAll("[data-pid]").forEach((pBtn) => {
                pBtn.onclick = () => {
                  const pid = pBtn.dataset.pid;
                  pickedTeam = "";
                  if (pickedIds.has(pid)) pickedIds.delete(pid);
                  else pickedIds.add(pid);
                  drawWhoPop();
                };
              });
            }

            drawWhoPop();
            positionFloatingSheetPop(pop, btn, 330);
          });
        });

        // Instant Event Picker Popover on "Sự kiện" Cell!
        resultsEl.querySelectorAll(".js-ts-ev-pop").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            closeTaskSheetPop();
            const t = state.tasks.find((x) => x.id === btn.dataset.taskId);
            if (!t) return;

            const pop = document.createElement("div");
            pop.className = "mp-floating-popover ts-sheet-pop";
            document.body.appendChild(pop);
            activeTaskSheetPop = pop;
            pop.addEventListener("click", (e) => e.stopPropagation());

            pop.innerHTML = `
              <div class="mp-pop-head">
                <span>CHỌN SỰ KIỆN GẮN KÈM</span>
                <button type="button" class="mp-close-x">✕</button>
              </div>
              <div class="ts-ev-pop-list">
                <button type="button" class="ts-ev-pop-opt ${!t.eventId ? "is-picked" : ""}" data-ev="">
                  — Không gắn sự kiện (Việc chung) —
                </button>
                ${state.events
                  .map(
                    (eItem) => `
                    <button type="button" class="ts-ev-pop-opt ${t.eventId === eItem.id ? "is-picked" : ""}" data-ev="${esc(eItem.id)}">
                      <strong>${esc(eItem.name)}</strong>
                      <span>${esc(formatShortDateVN(eItem.date))}</span>
                    </button>`
                  )
                  .join("")}
              </div>
            `;

            pop.querySelector(".mp-close-x").onclick = closeTaskSheetPop;
            pop.querySelectorAll("[data-ev]").forEach((optBtn) => {
              optBtn.onclick = () => {
                t.eventId = optBtn.dataset.ev;
                saveState();
                closeTaskSheetPop();
                updateTaskResults();
              };
            });
            positionFloatingSheetPop(pop, btn, 290);
          });
        });

        // Instant Google Doc / Sheet Link Popover on "Tài liệu" Cell!
        resultsEl.querySelectorAll(".js-ts-doc-pop").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            closeTaskSheetPop();
            const t = state.tasks.find((x) => x.id === btn.dataset.taskId);
            if (!t) return;

            const pop = document.createElement("div");
            pop.className = "mp-floating-popover ts-sheet-pop";
            document.body.appendChild(pop);
            activeTaskSheetPop = pop;
            pop.addEventListener("click", (e) => e.stopPropagation());

            pop.innerHTML = `
              <div class="mp-pop-head">
                <span>GẮN LINK GOOGLE DOC / SHEET / DRIVE</span>
                <button type="button" class="mp-close-x">✕</button>
              </div>
              <div style="padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
                <input
                  id="ts-pop-doc-inp"
                  type="url"
                  list="ts-doc-datalist"
                  class="sheet-inp"
                  value="${esc(t.docUrl || "")}"
                  placeholder="Dán link Google Docs, Sheets, Drive Folder..."
                />
                <div style="display:flex;justify-content:space-between;gap:6px;">
                  <button type="button" class="text-link-btn" id="ts-pop-doc-clear">Xóa link</button>
                  <button type="button" class="btn btn-primary btn-sm" id="ts-pop-doc-save">Lưu link ✓</button>
                </div>
              </div>
            `;

            pop.querySelector(".mp-close-x").onclick = closeTaskSheetPop;
            const dInp = document.getElementById("ts-pop-doc-inp");
            const saveDocFn = () => {
              t.docUrl = dInp ? dInp.value.trim() : "";
              saveState("Đã lưu link tài liệu cho công việc!");
              closeTaskSheetPop();
              updateTaskResults();
            };
            document.getElementById("ts-pop-doc-save").onclick = saveDocFn;
            document.getElementById("ts-pop-doc-clear").onclick = () => {
              t.docUrl = "";
              saveState("Đã gỡ link tài liệu");
              closeTaskSheetPop();
              updateTaskResults();
            };
            if (dInp) {
              dInp.focus();
              dInp.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveDocFn();
                }
              });
            }
            positionFloatingSheetPop(pop, btn, 310);
          });
        });

        document.addEventListener("click", closeTaskSheetPop, { once: true });

        resultsEl.querySelectorAll(".js-ts-due").forEach((inp) => {
          inp.addEventListener("change", () => {
            const t = state.tasks.find((x) => x.id === inp.dataset.taskId);
            if (!t) return;
            t.due = inp.value;
            saveState();
            renderHeader(me, route);
            updateTaskResults();
          });
        });

        resultsEl.querySelectorAll(".js-ts-prio").forEach((sel) => {
          sel.addEventListener("change", () => {
            const t = state.tasks.find((x) => x.id === sel.dataset.taskId);
            if (!t) return;
            t.priority = sel.value;
            saveState();
            updateTaskResults();
          });
        });

        resultsEl.querySelectorAll(".js-ts-status").forEach((sel) => {
          sel.addEventListener("change", () => {
            const t = state.tasks.find((x) => x.id === sel.dataset.taskId);
            if (!t) return;
            pushUndo(`Chuyển "${t.title}" → ${sel.value}`);
            t.status = sel.value;
            saveState();
            renderHeader(me, route);
            updateTaskResults();
          });
        });

        resultsEl.querySelectorAll(".js-open-task-modal").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            showAdminTaskModal(me, btn.dataset.taskId);
          });
        });

        // Bulk Checkboxes & Bulk Delete
        const checkAll = document.getElementById("ts-check-all");
        const rowChecks = Array.from(resultsEl.querySelectorAll(".js-ts-check"));
        const bulkBar = document.getElementById("ts-bulk-bar");
        const bulkCountEl = document.getElementById("ts-bulk-count");
        const bulkDelBtn = document.getElementById("ts-bulk-del-btn");

        const refreshBulkBar = () => {
          const picked = rowChecks.filter((c) => c.checked).map((c) => c.dataset.taskId);
          if (bulkBar) bulkBar.classList.toggle("hidden", picked.length === 0);
          if (bulkCountEl) bulkCountEl.textContent = `Đã chọn ${picked.length} đầu việc`;
          return picked;
        };

        if (checkAll) {
          checkAll.addEventListener("change", () => {
            rowChecks.forEach((c) => {
              c.checked = checkAll.checked;
            });
            refreshBulkBar();
          });
        }
        rowChecks.forEach((c) => c.addEventListener("change", refreshBulkBar));
        if (bulkDelBtn) {
          bulkDelBtn.addEventListener("click", () => {
            const picked = refreshBulkBar();
            if (picked.length > 0) {
              deleteTasksByIds(picked);
              renderHeader(me, route);
              updateTaskResults();
            }
          });
        }
      } else if (list.length === 0) {
        resultsEl.innerHTML = `
          <div class="surface-card empty-box">
            ${filters.taskStatus === "issues" && !q ? ART.allClearArt() : ART.emptyStateArt()}
            <span>${filters.taskStatus === "issues" && !q ? "Mọi đầu việc đều ổn định và đúng hạn" : "Không tìm thấy công việc phù hợp"}</span>
          </div>
        `;
      } else if (modeNow === "kanban") {
        const colDefs = [
          { status: "Chưa bắt đầu", capClass: "kcap-yellow", tint: "#FFFDF6" },
          { status: "Đang làm", capClass: "kcap-blue", tint: "#F7FAFF" },
          { status: "Bị chặn", capClass: "kcap-red", tint: "#FFF8F7" },
          { status: "Hoàn thành", capClass: "kcap-green", tint: "#F6FCF8" },
        ];
        resultsEl.innerHTML = `
          <div class="kanban-board studio-kanban">
            ${colDefs
              .map((col) => {
                const items = list.filter((t) => {
                  const st = me.role === "member" ? getMemberEffectiveStatus(t, me) : t.status;
                  return st === col.status;
                });
                return `
                  <div class="kanban-col" style="background:${col.tint};">
                    <div class="kanban-cap ${col.capClass}">
                      <span>${esc(col.status)}</span>
                      <span class="kanban-count-pill">${items.length}</span>
                    </div>
                    <div class="kanban-cards-stack">
                      ${
                        items.length === 0
                          ? `<div class="kanban-empty-slot">Trống</div>`
                          : items.map((t) => renderTaskCard(t, me)).join("")
                      }
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      } else if (modeNow === "clipboard") {
        const title =
          route === "mine"
            ? `Sổ đầu việc của ${getShortName(me.name)}`
            : isTeamRoute
            ? `Sổ đầu việc Mảng ${route}`
            : "Sổ Checklist Toàn Ban Operation";
        resultsEl.innerHTML = renderClipboardChecklistHtml(list, me, title);
      } else {
        resultsEl.innerHTML = `<div class="cards-grid">${list.map((t) => renderTaskCard(t, me)).join("")}</div>`;
      }

      // Bind inline quick status dropdowns & clipboard checkboxes
      resultsEl.querySelectorAll(".js-quick-card-status").forEach((sel) => {
        sel.addEventListener("click", (e) => e.stopPropagation());
        sel.addEventListener("change", (e) => {
          e.stopPropagation();
          const task = state.tasks.find((t) => t.id === sel.dataset.taskId);
          if (!task) return;
          pushUndo(`Đã chuyển "${task.title}" → ${sel.value}`);
          if ((task.audience === "team" || getTaskAssigneeIds(task).length > 1) && me.role === "member") {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = sel.value;
          } else {
            task.status = sel.value;
          }
          saveState();
          updateTaskResults();
        });
      });

      resultsEl.querySelectorAll(".js-clipboard-tick").forEach((cb) => {
        cb.addEventListener("change", () => {
          const task = state.tasks.find((t) => t.id === cb.dataset.taskId);
          if (!task) return;
          const nextSt = cb.checked ? "Hoàn thành" : "Đang làm";
          pushUndo(`${cb.checked ? "Hoàn thành" : "Mở lại"}: "${task.title}"`);
          if ((task.audience === "team" || getTaskAssigneeIds(task).length > 1) && me.role === "member") {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = nextSt;
          } else {
            task.status = nextSt;
          }
          saveState();
          updateTaskResults();
        });
      });

      bindActionButtons(me);
    }

    const searchInput = document.getElementById("task-search-input");
    const clearBtn = document.getElementById("task-clear-btn");
    searchInput.addEventListener("input", () => {
      filters.taskQuery = searchInput.value;
      clearBtn.classList.toggle("hidden", !filters.taskQuery);
      updateTaskResults();
    });
    clearBtn.addEventListener("click", () => {
      filters.taskQuery = "";
      searchInput.value = "";
      clearBtn.classList.add("hidden");
      updateTaskResults();
    });

    const teamSel = document.getElementById("task-team-select");
    if (teamSel) {
      teamSel.addEventListener("change", () => {
        filters.taskTeam = teamSel.value;
        updateTaskResults();
      });
    }
    const scopeSel = document.getElementById("task-scope-select");
    if (scopeSel) {
      scopeSel.addEventListener("change", () => {
        filters.taskScope = scopeSel.value;
        updateTaskResults();
      });
    }

    mountEl.querySelectorAll(".js-status-seg").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.taskStatus = btn.dataset.status;
        mountEl.querySelectorAll(".js-status-seg").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateTaskResults();
      });
    });

    mountEl.querySelectorAll(".js-view-mode").forEach((btn) => {
      btn.addEventListener("click", () => {
        setUserTaskViewMode(me, btn.dataset.mode);
        mountEl.querySelectorAll(".js-view-mode").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateTaskResults();
      });
    });

    updateTaskResults();
  }

  function renderPrProduction(me, mount) {
    const labels = ["Element CLB", "Nguồn in quanh Bách Khoa", "Tài liệu PR", "Slide Gen 5", "Slide Gen 6"];
    const defaults = {
      // Design CLB (Element thiết kế CLB)
      "default-design-0": {
        category: labels[0],
        title: "Design CLB · Kho Element thiết kế (SVG, AI, Font, Logo)",
        url: "https://drive.google.com/drive/folders/1R17EX0CUI819TxS3r4-54jcf73_BMfD6",
        note: "Thư mục gốc bộ nhận diện và element thiết kế của GDG on Campus · HUST",
      },
      "default-design-1": {
        category: labels[0],
        title: "SVG · Element Vector CLB",
        url: "https://drive.google.com/drive/folders/1vER_hBP_gzuvqELSzByXK0jPN6W2SZKR",
        note: "File SVG chèn trực tiếp vào Canva / Slide",
      },
      "default-design-2": {
        category: labels[0],
        title: "Font chữ chuẩn CLB",
        url: "https://drive.google.com/drive/folders/1Dexxcz-v-djfZWkcWezFh7h_bo1z4pS_",
        note: "Bộ font thiết kế chính thức của GDG-HUST",
      },
      "default-design-3": {
        category: labels[0],
        title: "AI · File thiết kế gốc & Bảng màu",
        url: "https://drive.google.com/drive/folders/1x1Ccrz9TwVvVXIiOyaKTDSKBQYbzUcn2",
        note: "File Adobe Illustrator gốc của CLB",
      },
      "default-design-4": {
        category: labels[0],
        title: "<GDG-HUST> Master Template Slide (96 trang chuẩn CLB)",
        url: "https://docs.google.com/presentation/d/1PAunmjL2CuiIuq2UxCU0IJHVG2zJXFrFo6kPFB5Q0zw/edit",
        note: "Bản sao mở quyền xem · Đầy đủ Title, Chapter, Stat, Chart, Sticker Library & Icons chuẩn GDG-HUST",
      },
      // Nhà in quanh Bách Khoa
      "default-2-0": { category: labels[1], title: "In Bách Khoa · In màu A5–A0", url: "https://inbachkhoa.com.vn/in-mau/" },
      "default-2-1": { category: labels[1], title: "In Hoa Hồng · In tài liệu và đóng quyển", url: "https://inhoahong.com/in-photocopy-ma-chu-vang-tai-dai-hoc-bkhn/" },
      // Tài liệu PR tham khảo chung
      "default-prdoc-0": {
        category: labels[2],
        title: "Kho bản sao Slide tham khảo PR (mở quyền xem)",
        url: "https://drive.google.com/drive/folders/1zKBe2BLA1eElEynAe4t_QpXiV69kk0V6",
        note: "Bản sao các slide bị hạn chế quyền để thành viên PR xem tham khảo thiết kế",
      },
      // Giá sách Slide Gen 5 (đầy đủ quyền xem cho thành viên PR)
      "default-g5-0": {
        category: labels[3],
        title: "OPERATION TRAINING EP 1.0 (Gen 5)",
        url: "https://docs.google.com/presentation/d/1hF5yo9kRJw_dSE0-2WBfj29fbaMV0e7f9nV_U82v4eg/edit",
        note: "Slide đào tạo Operation Gen 5 · Phần 1",
      },
      "default-g5-1": {
        category: labels[3],
        title: "OPERATION TRAINING EP 2.0 (Gen 5)",
        url: "https://docs.google.com/presentation/d/1S64a2QKDHRKFPUuvuqblOJIoF0lWgF17WQUNtBPKeQE/edit",
        note: "Bản sao PR mở quyền xem · Operation Training Ep 2.0",
      },
      "default-g5-2": {
        category: labels[3],
        title: "Sharing Session 1 · Hackathon & Pitching",
        url: "https://docs.google.com/presentation/d/1ey4o0jkTH4p2snSNGiFLU6ccTboUDyij7ULMinDsC4o/edit",
        note: "Slide Sharing Session & Training Pitching Gen 5",
      },
      "default-g5-3": {
        category: labels[3],
        title: "Template Thuyết trình Dự án (Gen 5)",
        url: "https://docs.google.com/presentation/d/1InMcZD2MNpHCqo6YyjI8S9gQznhKYas-pl6rkdKk_o8/edit",
        note: "Mẫu slide thuyết trình dự án Internal Hackathon",
      },
      "default-g5-4": {
        category: labels[3],
        title: "Internal Hackathon 2026 · Slide chính",
        url: "https://drive.google.com/file/d/1sl7v1s4XXyAoDdviJ826x2IZf-H-sSYq/view",
        note: "File PPTX chính thức của Internal Hackathon 2026",
      },
      "default-g5-5": {
        category: labels[3],
        title: "Internal Hackathon 2026 · Slide DemoDay",
        url: "https://drive.google.com/file/d/1jx88oWhjQ15uXTsqm17b37Og9Chzt5PX/view",
        note: "Bản sao PR mở quyền xem · Slide DemoDay Hackathon",
      },
      "default-g5-6": {
        category: labels[3],
        title: "[BwAI26] Hướng dẫn nhận Cloud Credits",
        url: "https://docs.google.com/presentation/d/112lk5ey75klsP3cCjcxwhUnpHOmiWLnhEZVs8MQ7oJU/edit",
        note: "Slide sự kiện Build with AI 26",
      },
      // Giá sách Slide Gen 6 (đầy đủ quyền xem cho thành viên PR)
      "default-g6-master": {
        category: labels[4],
        title: "<GDG-HUST> Template Slide (96 trang gốc)",
        url: "https://docs.google.com/presentation/d/1PAunmjL2CuiIuq2UxCU0IJHVG2zJXFrFo6kPFB5Q0zw/edit",
        note: "Master Template Slide chính thức của CLB (Logo, Title, Chapter, Stat, Sticker Library)",
      },
      "default-g6-0": {
        category: labels[4],
        title: "FM GDG-HUST Gen 06",
        url: "https://docs.google.com/presentation/d/1m3p6VS-YAohumIp0Pm_O0GbqO0V9eUmmk-8EyircgNY/edit",
        note: "Bản sao PR mở quyền xem · Slide First Meeting Gen 6",
      },
      "default-g6-1": {
        category: labels[4],
        title: "Internal Hackathon 2026 Win · Slide",
        url: "https://drive.google.com/file/d/1WVQ8fm4NygwATp1NGv_UmaPcCgMTboAZ/view",
        note: "Slide mẫu từ thư mục Internal Hackathon Gen 6",
      },
      "default-g6-2": {
        category: labels[4],
        title: "OPERATION TRAINING EP 1.0 (Gen 6)",
        url: "https://docs.google.com/presentation/d/1xGNIvJeFQP6_eD4IeNUPLdlBs6iEo--7x9Crzfs-HAI/edit",
        note: "Bản sao PR mở quyền xem · Probation Gen 6",
      },
      "default-g6-3": {
        category: labels[4],
        title: "OPERATION TRAINING EP 2.0 (Gen 6)",
        url: "https://docs.google.com/presentation/d/189lodTbM0N_f0H1uK2VcDe-uBPboOhzKa8z5oZN21HI/edit",
        note: "Bản sao PR mở quyền xem · Probation Gen 6",
      },
    };
    const saved = { ...defaults, ...state.prResources };
    const normalizeUrl = (value) => {
      try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
      } catch {
        return "";
      }
    };
    const resourceKey = (value) => value.split(/[?#]/)[0].replace(/\/(?:edit|view)\/?$/, "").replace(/\/$/, "");
    const rows = Object.entries(saved).filter(([, row]) => normalizeUrl(row?.url) &&
      labels.includes(row.category) &&
      (!/^Design [12] · /.test(row.title) || row.title === "Design 1 · Bộ nhận diện CLB"));
    const { renderMasterGdgFolderBook, detectDocMeta } = window.GDG_SHEETS_CORE;
    const entries = rows.map(([id, row], index) => ({
      ...row,
      title: row.title === "Design 1 · Bộ nhận diện CLB" ? "Design CLB" : row.title,
      sourceType: "pr_resource", origIdx: index, id, canDelete: true, canEdit: true,
      meta: detectDocMeta(row.url),
    }));
    const groups = [
      ["folder", "Design CLB", "Element CLB", "yellow", "#FBBC04", false],
      ["printing", "Nhà in", "Nguồn in quanh Bách Khoa", "coral", "#EA4335", false],
      ["other", "Tài liệu PR", "Tài liệu PR", "blue", "#4285F4", true],
    ];
    const slideGroups = ["Slide Gen 5", "Slide Gen 6"];
    const groupId = (category) => slideGroups.includes(category) ? "slides" :
      groups.find((group) => group[2] === category)?.[0] || "other";
    const sections = groups.map(([id, label, category, color, dot, withShelf]) => {
      const items = entries.filter((entry) => entry.category === category);
      return {
        id, label, count: items.length, cls: `mtag-${color}`, dot, wordBold: label, items,
        shelfTitle: withShelf ? label : "",
        shelfItems: items.filter((entry) => entry.meta.kind !== "folder"),
      };
    }).filter(({ id, count }) => id !== "other" || count);
    const slideShelves = slideGroups.map((category) => ({
      label: category.replace("Slide ", ""),
      items: entries.filter((entry) => entry.category === category && entry.meta.kind !== "folder"),
    }));
    sections.splice(1, 0, {
      id: "slides", label: "Giá sách slide", wordBold: "Giá sách slide", cls: "mtag-green", dot: "#34A853",
      count: slideShelves.reduce((total, shelf) => total + shelf.items.length, 0),
      items: [], shelves: slideShelves,
    });
    const shelf = filters.prShelf;
    const savedKeys = new Set(rows.map(([, row]) => resourceKey(row.url)));
    const canManage = me.role === "admin";
    const redraw = () => renderPrProduction(me, mount);
    function editResource(id) {
      const current = saved[id];
      const one = current ? { ...current, title: entries.find((entry) => entry.id === id)?.title || current.title } :
        { category: labels[0], title: "", url: "", note: "" };
      openModal(current ? "Sửa nguồn PR" : "Thêm nguồn PR", `
        <div class="form-stack">
          <label>Tên nguồn <input name="title" required maxlength="160" value="${esc(one.title)}"></label>
          <label>Nhóm <select name="category">
            ${labels.map((label) => `<option ${label === one.category ? "selected" : ""}>${esc(label)}</option>`).join("")}
          </select></label>
          <label>Đường dẫn <input name="url" type="url" required maxlength="2048" value="${esc(one.url)}"></label>
          <label>Ghi chú <textarea name="note" maxlength="300">${esc(one.note || "")}</textarea></label>
        </div>`, "Lưu nguồn", (form, dialog) => {
        form.onsubmit = (event) => {
          event.preventDefault();
          const fields = new FormData(form);
          const url = normalizeUrl(fields.get("url"));
          const title = fields.get("title").trim();
          if (!title || !url) return showToast("Nhập tên và đường dẫn HTTP hoặc HTTPS.");
          if (rows.some(([other, row]) => other !== id && resourceKey(row.url) === resourceKey(url))) {
            return showToast("Link này đã có trong kho PR.");
          }
          (state.prResources ||= {})[id || crypto.randomUUID()] = {
            title, url, category: fields.get("category"), note: fields.get("note").trim(),
          };
          filters.prShelf = groupId(fields.get("category"));
          saveState("Đã lưu nguồn PR");
          dialog.close();
          redraw();
        };
      });
    }
    function importResources() {
      openModal("Thêm nhiều nguồn PR", `
        <label>Danh sách nguồn
          <textarea name="sources" rows="8" required maxlength="20000"
            placeholder="Mỗi dòng: Nhóm [Tab] Tên nguồn [Tab] Đường dẫn"></textarea>
        </label>
        <p class="sheet-plain-meta">Dán 3 cột từ bảng tính theo thứ tự Nhóm, Tên nguồn, Link. Nhóm: ${labels.map(esc).join(", ")}.</p>
      `, "Lưu danh sách", (form, dialog) => {
        form.onsubmit = (event) => {
          event.preventDefault();
          const lines = form.elements.sources.value.trim().split(/\r?\n/).filter((line) => line.trim());
          const pending = [];
          const keys = new Set(savedKeys);
          for (const [index, line] of lines.entries()) {
            const [category, title, rawUrl] = line.split("\t").map((part) => part.trim());
            const url = normalizeUrl(rawUrl);
            if (!labels.includes(category) || !title || title.length > 160 || !url || url.length > 2048) {
              return showToast(`Dòng ${index + 1} cần đúng nhóm, tên và link HTTP hoặc HTTPS.`);
            }
            const key = resourceKey(url);
            if (keys.has(key)) continue;
            keys.add(key);
            pending.push({ category, title, url, note: "" });
          }
          if (!pending.length) return showToast("Các link này đã có trong kho PR.");
          state.prResources ||= {};
          pending.forEach((row) => { state.prResources[crypto.randomUUID()] = row; });
          filters.prShelf = groupId(pending[0].category);
          saveState(`Đã lưu ${pending.length} nguồn PR`);
          dialog.close();
          redraw();
        };
      });
    }
    const events = new Map(state.events.map((event) => [event.id, event]));
    const deadlineDays = getVisibleTasks(me)
      .filter((task) => isOpenTask(task) &&
        getMemberEffectiveStatus(task, me) !== "Hoàn thành" &&
        !events.get(task.eventId)?.lockedForMembers &&
        (task.team === "PR" || getTaskAssigneeIds(task).some((id) => getPersonById(id)?.team === "PR")))
      .map((task) => daysLeft(task.due))
      .filter((days) => days !== null);
    const nextDeadline = deadlineDays.filter((days) => days >= 0).sort((a, b) => a - b)[0];
    const deadlineSummary = nextDeadline === undefined ? "Chưa có deadline sắp tới" :
      nextDeadline === 0 ? "Deadline gần nhất là hôm nay" : `Còn ${nextDeadline} ngày đến deadline gần nhất`;
    const deadlineCards = [
      ["calendar", "Đến hạn hôm nay", deadlineDays.filter((days) => days === 0).length, "c7-yellow.png"],
      ["upcoming", "Hạn trong 7 ngày tới", deadlineDays.filter((days) => days > 0 && days <= 7).length, "sandglass.png"],
      ["late", "Quá hạn", deadlineDays.filter((days) => days < 0).length, "mail.png"],
    ];
    mount.innerHTML = `
      <section class="dossier-hero dossier-coral pr-deadline-hero" aria-labelledby="pr-title">
        <div class="dossier-hero-top">
          <div class="pr-deadline-heading">
            <img src="assets/club/library-red.png" alt="" class="px-art" />
            <div><h1 id="pr-title" class="page-title">Mảng PR</h1>
              <p class="dossier-sub">${deadlineSummary}</p></div>
          </div>
          <div class="pr-deadline-actions">
            <a href="#mine" class="btn btn-subtle btn-sm">Việc của tôi →</a>
            ${canManage ? '<button type="button" id="pr-create-production-task" class="btn btn-red btn-sm">+ Giao việc PR</button>' : ""}
          </div>
        </div>
        <dl class="pr-deadline-cards">
          ${deadlineCards.map(([tone, label, count, sticker]) => `
            <div data-tone="${tone}">
              <dt>${label}</dt>
              <dd>${count}</dd>
              <img src="assets/club/${sticker}" alt="" class="px-art" />
            </div>`).join("")}
        </dl>
        <div id="pr-slide-studio-host" class="prs-hero-host"></div>
      </section>
      <section class="sheet-card" aria-labelledby="pr-production-resources">
        <h2 id="pr-production-resources" class="sheet-plain-meta">Kho tài liệu PR</h2>
        ${canManage ? `<div class="gw-quick-add-bar">
          <button type="button" id="pr-add-resource" class="btn btn-blue btn-sm">+ Thêm nguồn</button>
          <button type="button" id="pr-import-resources" class="btn btn-subtle btn-sm">Thêm nhiều nguồn</button>
        </div>` : ""}
        ${renderMasterGdgFolderBook(esc, {
          activeTab: shelf, sections, isAdmin: canManage, canDelete: canManage,
          coverSubline: "Kho tài liệu PR",
        })}
      </section>
    `;
    if (window.GDG_PR_SLIDE_STUDIO && typeof window.GDG_PR_SLIDE_STUDIO.render === "function") {
      window.GDG_PR_SLIDE_STUDIO.render(
        {
          state,
          me,
          saveState,
          showToast,
          openModal,
          onResourcesUpdated: redraw,
        },
        mount.querySelector("#pr-slide-studio-host")
      );
    }
    mount.querySelector("#pr-create-production-task")?.addEventListener("click", () => showAdminTaskModal(me, null, "PR"));
    mount.querySelectorAll(".js-mbk-tab").forEach((button) => {
      button.onclick = () => {
        filters.prShelf = button.dataset.tab;
        redraw();
      };
    });
    if (canManage) {
      mount.querySelector("#pr-add-resource").onclick = () => editResource();
      mount.querySelector("#pr-import-resources").onclick = importResources;
      mount.querySelectorAll(".js-pocket-edit").forEach((button) => {
        button.onclick = () => editResource(entries[Number(button.dataset.idx)].id);
      });
      mount.querySelectorAll(".js-pocket-del").forEach((button) => {
        button.onclick = () => {
          const { id } = entries[Number(button.dataset.idx)];
          pushUndo("Đã bỏ liên kết khỏi kho PR");
          (state.prResources ||= {})[id] = null;
          saveState();
          redraw();
        };
      });
    }

  }

  // ---------- Bespoke Department Studios (#HR, #PR, #Event) & Tasks (#tasks, #mine) ----------
  function renderTaskOrDeptPage(me, route) {
    const appEl = document.getElementById("app");
    const ctx = buildSheetContext(me);

    // 1. #HR — Green Manila Personnel Dossier + Club Breakdown Mosaic (FIM's Secret Lab + Google Mosaic!)
    if (route === "HR") {
      const roster = state.clubRoster || [];
      const cols = (state.hrTracker && state.hrTracker.columns) || [];
      const banStats = [
        { name: "Operation", color: "#34A853", count: roster.filter((m) => m.ban === "Operation").length },
        { name: "Developer", color: "#4285F4", count: roster.filter((m) => m.ban === "Developer").length },
        { name: "Marcom", color: "#EA4335", count: roster.filter((m) => m.ban === "Marcom").length },
        { name: "Inno / BĐH", color: "#F5B400", count: roster.filter((m) => m.ban === "Inno").length },
      ];

      appEl.innerHTML = `
        <section class="dossier-hero dossier-green px-decorated-hero">
          <div class="dossier-file-tab">HỒ SƠ NHÂN SỰ · KEEPTRACK CLB</div>
          <img src="assets/club/cloud2.png" alt="" class="px-art px-deco-float" style="top:12px;right:195px;height:22px;" aria-hidden="true" />
          <div class="dossier-hero-top">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="assets/club/library-green.png" alt="" class="px-art" style="height:40px;width:auto;" />
              <h1 class="page-title">Mảng HR · KeepTrack ${roster.length} Thành viên</h1>
              <img src="assets/club/docs.png" alt="" class="px-art" style="height:26px;width:auto;" />
            </div>
            ${me.role === "admin" ? `<a href="#events" class="btn btn-green"><span>Phân việc theo Sự kiện →</span></a>` : ""}
          </div>

          <!-- Google Geometric Mosaic Stats Strip -->
          <div class="hr-mosaic-strip">
            <div class="hr-ban-bars">
              <div class="mosaic-card-label">Cơ cấu ${roster.length} thành viên theo Ban</div>
              <div class="stacked-google-bar">
                ${banStats
                  .map(
                    (b) =>
                      `<span style="width:${Math.max(8, (b.count / Math.max(1, roster.length)) * 100).toFixed(1)}%;background:${b.color};" title="${esc(b.name)}: ${b.count}"></span>`
                  )
                  .join("")}
              </div>
              <div class="ban-legend-row">
                ${banStats
                  .map(
                    (b) =>
                      `<span><i style="background:${b.color};"></i>${esc(b.name)}: <strong>${b.count}</strong></span>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="hr-col-meters">
              ${cols
                .slice(0, 3)
                .map((col, idx) => {
                  const done = roster.filter((m) => state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][col.id]).length;
                  const pct = roster.length ? Math.round((done / roster.length) * 100) : 0;
                  const ringColors = ["#34A853", "#4285F4", "#F5B400"];
                  return `
                    <div class="hr-meter-pill">
                      <div class="meter-pct" style="color:${ringColors[idx % 3]};">${pct}%</div>
                      <div style="min-width:0;">
                        <div class="meter-title">${esc(col.label)}</div>
                        <div class="meter-sub">${done}/${roster.length} hoàn tất</div>
                      </div>
                    </div>`;
                })
                .join("")}
            </div>
          </div>
        </section>

        <div id="hr-tab-body" class="dossier-clean-body"></div>
      `;

      SHEETS.renderHrKeepTrackPanel(ctx, document.getElementById("hr-tab-body"));
      bindActionButtons(me);
      return;
    }

    if (route === "PR") {
      appEl.innerHTML = `
        ${filters.prTab !== "production" ? `<section class="dossier-hero dossier-coral">
          <div class="dossier-hero-top"><h1 class="page-title">Mảng PR</h1></div>
        </section>` : ""}
        <div id="pr-tab-body" class="dossier-clean-body"></div>
      `;
      const body = document.getElementById("pr-tab-body");
      if (filters.prTab === "meetings") SHEETS.renderMeetingsPanel(ctx, body);
      else if (filters.prTab === "partners") SHEETS.renderPrPartnersPanel(ctx, body);
      else renderPrProduction(me, body);
      bindActionButtons(me);
      return;
    }

    // 3. #Event — Solo Centered Alternating Vertical Timeline
    if (route === "Event") {
      renderEventsPage(me);
      return;
    }

    if (route === "mine") {
      renderStreamlinedMyWorkflowPage(me, appEl);
      bindActionButtons(me);
      return;
    }

    // Fallback: redirect any legacy route to Events Dossier Box
    renderEventsPage(me);
  }

  // ---------- Event-Grouped Streamlined Member Task Execution Hub (`#mine`) ----------
  function renderStreamlinedMyWorkflowPage(me, appEl) {
    const isTester = !!me.canViewAllTeams;
    const baseTasks = getVisibleTasks(me).filter((t) => t.status !== "Hủy");

    const teamFiltered =
      isTester && filters.mineTeamFilter && filters.mineTeamFilter !== "all"
        ? baseTasks.filter((t) => t.team === filters.mineTeamFilter)
        : baseTasks;

    const curFilter = filters.mineFilter || "todo";

    // Build Event Filter Chips scoped to the active Todo/Done/All tab so completed events don't clutter "Việc cần làm"!
    const statusPoolForChips =
      curFilter === "done"
        ? teamFiltered.filter((t) => getMemberEffectiveStatus(t, me) === "Hoàn thành")
        : curFilter === "all"
        ? teamFiltered
        : teamFiltered.filter((t) => getMemberEffectiveStatus(t, me) !== "Hoàn thành");

    const eventCountsMap = new Map();
    let nonEventCount = 0;
    statusPoolForChips.forEach((t) => {
      if (t.eventId) {
        eventCountsMap.set(t.eventId, (eventCountsMap.get(t.eventId) || 0) + 1);
      } else {
        nonEventCount += 1;
      }
    });

    const sortedEventsWithTasks = sortEventsChronologically(state.events).filter((ev) =>
      eventCountsMap.has(ev.id)
    );

    if (
      filters.mineEventFilter &&
      filters.mineEventFilter !== "all" &&
      ((filters.mineEventFilter === "__general__" && nonEventCount === 0) ||
        (filters.mineEventFilter !== "__general__" && !eventCountsMap.has(filters.mineEventFilter)))
    ) {
      filters.mineEventFilter = "all";
    }
    const curEventFilter = filters.mineEventFilter || "all";
    const eventFiltered =
      curEventFilter === "all"
        ? teamFiltered
        : curEventFilter === "__general__"
        ? teamFiltered.filter((t) => !t.eventId)
        : teamFiltered.filter((t) => t.eventId === curEventFilter);

    const sortedAll = [...eventFiltered].sort((a, b) => {
      const aDone = getMemberEffectiveStatus(a, me) === "Hoàn thành" ? 1 : 0;
      const bDone = getMemberEffectiveStatus(b, me) === "Hoàn thành" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });

    const todoTasks = sortedAll.filter((t) => getMemberEffectiveStatus(t, me) !== "Hoàn thành");
    const doneTasks = sortedAll.filter((t) => getMemberEffectiveStatus(t, me) === "Hoàn thành");
    const urgentTasks = todoTasks.filter((t) => {
      const left = daysLeft(t.due);
      const eff = getMemberEffectiveStatus(t, me);
      return eff === "Bị chặn" || t.priority === "Cao" || (left !== null && left <= 2);
    });
    const progressPct = sortedAll.length > 0 ? Math.round((doneTasks.length / sortedAll.length) * 100) : 0;

    const shownTasks =
      curFilter === "done"
        ? doneTasks
        : curFilter === "urgent"
        ? urgentTasks
        : curFilter === "all"
        ? sortedAll
        : todoTasks;

    // Group `shownTasks` cleanly by Event!
    const eventGroups = [];
    const groupedMap = new Map();
    shownTasks.forEach((t) => {
      const key = t.eventId || "__general__";
      if (!groupedMap.has(key)) groupedMap.set(key, []);
      groupedMap.get(key).push(t);
    });
    sortEventsChronologically(state.events).forEach((ev) => {
      if (groupedMap.has(ev.id)) {
        eventGroups.push({
          key: ev.id,
          evObj: ev,
          title: ev.name,
          dateLabel: formatRangeVN(ev.date, ev.endDate),
          items: groupedMap.get(ev.id),
        });
      }
    });
    if (groupedMap.has("__general__")) {
      eventGroups.push({
        key: "__general__",
        evObj: null,
        title: "Việc chung CLB",
        dateLabel: "",
        items: groupedMap.get("__general__"),
      });
    }

    function applyMemberStatusUpdate(task, nextStatus, optionalOutputUrl) {
      if (!task) return;
      pushUndo(`Đã cập nhật "${task.title}" → ${nextStatus}`);
      if (typeof optionalOutputUrl === "string" && optionalOutputUrl.trim() !== (task.outputUrl || "")) {
        task.outputUrl = optionalOutputUrl.trim();
      }
      const assigneeIds = getTaskAssigneeIds(task);
      const isShared = task.audience === "team" || assigneeIds.length > 1;
      if (isShared) {
        if (!task.progress) task.progress = {};
        task.progress[me.id] = nextStatus;
        if (nextStatus === "Hoàn thành") {
          assigneeIds.forEach((pid) => {
            task.progress[pid] = "Hoàn thành";
          });
        } else if (task.status === "Hoàn thành") {
          assigneeIds.forEach((pid) => {
            if (task.progress[pid] === "Hoàn thành") task.progress[pid] = nextStatus;
          });
        }
      }
      task.status = nextStatus;
      if (nextStatus === "Hoàn thành") {
        task.completedAt = new Date().toISOString();
        task.completedBy = me.id;
      } else {
        delete task.completedAt;
      }
      reverseSyncTaskToWorkbook(state, task);
    }

    function getWorkspaceShortcutForTask(task) {
      if (task.eventId) {
        const ev = state.events.find((e) => e.id === task.eventId);
        const tabKey = task.sourceTab || "overview";
        if (tabKey === "docs") return { href: "#events/docs", label: "Kho tài liệu" };
        if (ev) {
          return {
            href: `#event/${ev.id}/${tabKey}`,
            label: task.sourceLabel || "Mở sự kiện",
          };
        }
      }
      if (task.team === "HR") return { href: "#HR/keeptrack", label: "Bảng HR" };
      if (task.team === "PR") return { href: "#PR/partners", label: "Bảng PR" };
      return { href: "#events/docs", label: "Kho tài liệu" };
    }

    function renderSingleWorkflowTaskCard(t) {
      const effSt = getMemberEffectiveStatus(t, me);
      const isDone = effSt === "Hoàn thành";
      const isDoing = effSt === "Đang làm";
      const isBlocked = effSt === "Bị chặn";
      const evObj = t.eventId ? state.events.find((e) => e.id === t.eventId) : null;
      const docMeta =
        t.docUrl && window.GDG_DATA.detectGoogleDocKind
          ? window.GDG_DATA.detectGoogleDocKind(t.docUrl)
          : null;
      const wsLink = getWorkspaceShortcutForTask(t);

      const left = daysLeft(t.due);
      let dueCls = "is-normal";
      let dueText = t.due ? formatShortDateVN(t.due) : "";
      if (t.due && !isDone) {
        if (left !== null && left < 0) {
          dueCls = "is-overdue";
          dueText = `Trễ ${Math.abs(left)} ngày · ${formatShortDateVN(t.due)}`;
        } else if (left === 0) {
          dueCls = "is-soon";
          dueText = "Hạn hôm nay";
        } else if (left !== null && left <= 3) {
          dueCls = "is-soon";
          dueText = `Còn ${left} ngày · ${formatShortDateVN(t.due)}`;
        } else {
          dueText = `Hạn ${formatShortDateVN(t.due)}`;
        }
      }

      // Only show assignee metadata when shared with a team or multiple teammates (avoid repeating your own name!)
      const assigneeIds = getTaskAssigneeIds(t);
      const sharedLabel =
        t.audience === "team"
          ? `Cả mảng ${t.team}`
          : assigneeIds.length > 1
          ? assigneeIds
              .map((pid) => getPersonById(pid))
              .filter(Boolean)
              .map((p) => getShortName(p.name))
              .join(", ")
          : isTester && assigneeIds.length === 1
          ? getShortName((getPersonById(assigneeIds[0]) || {}).name || "")
          : "";

      const metaParts = [];
      if (dueText) metaParts.push(`<span class="wf-due-inline ${dueCls}">${esc(dueText)}</span>`);
      if (t.sourceLabel && evObj) {
        metaParts.push(
          `<a href="#event/${esc(evObj.id)}/${esc(t.sourceTab || "overview")}" class="wf-meta-link">${esc(t.sourceLabel)} ↗</a>`
        );
      }
      if (isTester || t.team !== me.team) {
        metaParts.push(`<span class="wf-team-tag dept-${esc(t.team)}">${esc(t.team)}</span>`);
      }
      if (sharedLabel) metaParts.push(`<span>${esc(sharedLabel)}</span>`);

      return `
        <article class="wf-task-row dept-${esc(t.team)} ${isDone ? "is-done" : ""} ${isBlocked ? "is-blocked" : ""}" data-wf-card="${esc(t.id)}">
          <div class="wf-row-main">
            <button
              type="button"
              class="wf-check-btn ${isDone ? "is-checked" : ""} js-wf-set-status"
              data-tid="${esc(t.id)}"
              data-st="${isDone ? "Đang làm" : "Hoàn thành"}"
              aria-label="${isDone ? "Mở lại việc" : "Đánh dấu hoàn thành"}"
              title="${isDone ? "Mở lại việc" : "Đánh dấu hoàn thành"}"
            >
              ${isDone ? `<span class="wf-check-mark"></span>` : ""}
            </button>

            <div class="wf-row-body">
              <div class="wf-row-title-line">
                <h3 class="wf-row-title ${isDone ? "is-strike" : ""}">${esc(t.title)}</h3>
                ${isDone ? `<span class="wf-flag is-done-flag">Đã hoàn thành</span>` : ""}
                ${!isDone && t.priority === "Cao" ? `<span class="wf-flag is-urgent">Gấp</span>` : ""}
                ${isBlocked ? `<span class="wf-flag is-blocked">Bị chặn</span>` : ""}
                ${isDoing ? `<span class="wf-flag is-doing">Đang làm</span>` : ""}
              </div>

              ${
                metaParts.length
                  ? `<div class="wf-row-meta">${metaParts.join(`<span class="wf-meta-sep">·</span>`)}</div>`
                  : ""
              }

              ${t.detail ? `<p class="wf-row-note">${esc(t.detail)}</p>` : ""}
            </div>

            <div class="wf-row-actions">
              ${
                t.docUrl && docMeta
                  ? `<a href="${esc(t.docUrl)}" target="_blank" rel="noopener noreferrer" class="wf-act-btn is-open js-wf-open-doc" data-tid="${esc(t.id)}">Mở ${esc(docMeta.short)} ↗</a>`
                  : `<a href="${esc(wsLink.href)}" class="wf-act-btn is-ghost">${esc(wsLink.label)} ↗</a>`
              }

              ${
                t.outputUrl
                  ? `<a href="${esc(t.outputUrl)}" target="_blank" rel="noopener noreferrer" class="wf-act-btn is-submitted">Đã nộp ↗</a>
                     <button type="button" class="wf-act-btn is-ghost js-wf-toggle-link" data-tid="${esc(t.id)}" title="Sửa link kết quả">Sửa link</button>`
                  : `<button type="button" class="wf-act-btn is-ghost js-wf-toggle-link" data-tid="${esc(t.id)}">Nộp link</button>`
              }

              ${
                isDone
                  ? `<button type="button" class="wf-act-btn is-ghost js-wf-set-status" data-tid="${esc(t.id)}" data-st="Đang làm">Mở lại</button>`
                  : `${
                      !isDoing
                        ? `<button type="button" class="wf-act-btn is-ghost js-wf-set-status" data-tid="${esc(t.id)}" data-st="Đang làm">Làm ngay</button>`
                        : ""
                    }
                     <button type="button" class="wf-act-btn is-warn ${isBlocked ? "is-on" : ""} js-wf-set-status" data-tid="${esc(t.id)}" data-st="Bị chặn">Báo vướng</button>
                     <button type="button" class="wf-act-btn is-done-cta js-wf-set-status" data-tid="${esc(t.id)}" data-st="Hoàn thành">Hoàn thành</button>`
              }
            </div>
          </div>

          <div class="wf-link-drawer hidden" data-wf-drawer="${esc(t.id)}">
            <input
              id="wf-out-${esc(t.id)}"
              type="url"
              class="wf-out-inp js-wf-out-inp"
              data-tid="${esc(t.id)}"
              value="${esc(t.outputUrl || "")}"
              placeholder="Dán link Docs / Sheets / Canva / Drive kết quả..."
            />
            <button type="button" class="wf-act-btn is-save js-wf-save-out" data-tid="${esc(t.id)}">${isDone ? "Lưu link" : "Nộp & Hoàn thành"}</button>
          </div>
        </article>
      `;
    }

    const myNoteText = (state.personalNotes && state.personalNotes[me.id]) || "";

    appEl.innerHTML = `
      ${window.GDG_BIRTHDAYS ? window.GDG_BIRTHDAYS.stripHtml(state, esc, me.role === "admin") : ""}
      <div class="wf-page-head">
        <div class="wf-head-left">
          <img src="assets/club/computer.png" alt="" class="px-art" style="height:32px;width:auto;" />
          <h1 class="page-title">Việc Của Tôi</h1>
        </div>
        ${
          sortedAll.length > 0
            ? `<div class="wf-head-progress" aria-label="Tiến độ hoàn thành ${progressPct}%">
                 <div class="wf-progress-track">
                   <div class="wf-progress-fill" style="width:${progressPct}%;"></div>
                 </div>
                 <span class="wf-progress-pct">${doneTasks.length}/${sortedAll.length} xong</span>
               </div>`
            : ""
        }
      </div>

      <!-- Unified 1-Line KeepTrack Toolbar -->
      <div class="wf-toolbar">
        <div class="segmented" role="tablist">
          <button type="button" class="seg-btn ${curFilter === "todo" ? "is-active" : ""}" data-wf-filter="todo">Cần làm (${todoTasks.length})</button>
          ${
            urgentTasks.length > 0
              ? `<button type="button" class="seg-btn wf-seg-urgent ${curFilter === "urgent" ? "is-active" : ""}" data-wf-filter="urgent">Gấp (${urgentTasks.length})</button>`
              : ""
          }
          <button type="button" class="seg-btn ${curFilter === "done" ? "is-active" : ""}" data-wf-filter="done">Đã xong (${doneTasks.length})</button>
          <button type="button" class="seg-btn ${curFilter === "all" ? "is-active" : ""}" data-wf-filter="all">Tất cả (${sortedAll.length})</button>
        </div>

        <div class="wf-toolbar-selects">
          ${
            sortedEventsWithTasks.length > 0 || nonEventCount > 0
              ? `<select class="select-clean wf-compact-sel" id="wf-ev-select" aria-label="Lọc theo sự kiện">
                   <option value="all" ${curEventFilter === "all" ? "selected" : ""}>Tất cả sự kiện (${statusPoolForChips.length})</option>
                   ${sortedEventsWithTasks
                     .map(
                       (ev) => `<option value="${esc(ev.id)}" ${curEventFilter === ev.id ? "selected" : ""}>${esc(ev.name)} (${eventCountsMap.get(ev.id) || 0})</option>`
                     )
                     .join("")}
                   ${
                     nonEventCount > 0
                       ? `<option value="__general__" ${curEventFilter === "__general__" ? "selected" : ""}>Việc chung CLB (${nonEventCount})</option>`
                       : ""
                   }
                 </select>`
              : ""
          }
          ${
            isTester
              ? `<select class="select-clean wf-compact-sel" id="wf-team-select" aria-label="Lọc theo mảng">
                   ${[
                     { k: "all", lbl: "Mọi mảng" },
                     { k: "Event", lbl: "Event" },
                     { k: "HR", lbl: "HR" },
                     { k: "PR", lbl: "PR" },
                     { k: "Inno", lbl: "Inno" },
                   ]
                     .map((tm) => `<option value="${tm.k}" ${(filters.mineTeamFilter || "all") === tm.k ? "selected" : ""}>${tm.lbl}</option>`)
                     .join("")}
                 </select>`
              : ""
          }
        </div>
      </div>

      <!-- Event-Grouped Task List -->
      <div class="wf-event-groups-stack">
        ${
          eventGroups.length === 0
            ? `<div class="wf-empty-card">
                 <img src="assets/club/hooray.png" alt="" class="px-art" style="height:40px;width:auto;" />
                 <strong>${
                   curFilter === "done"
                     ? "Chưa có việc nào hoàn thành."
                     : curFilter === "urgent"
                     ? "Không có đầu việc gấp hay trễ hạn."
                     : "Xong hết rồi! Không còn đầu việc tồn đọng."
                 }</strong>
               </div>`
            : eventGroups
                .map(
                  (grp) => `
                  <section class="wf-event-group-box">
                    <header class="wf-event-group-head">
                      <div class="wf-event-group-title">
                        <span class="wf-ev-dot"></span>
                        <h2>${esc(grp.title)}</h2>
                        ${grp.dateLabel ? `<span class="wf-ev-date-chip">${esc(grp.dateLabel)}</span>` : ""}
                        <span class="wf-ev-cnt-chip">${grp.items.length} việc</span>
                      </div>
                      ${
                        grp.evObj
                          ? `<a href="#event/${esc(grp.evObj.id)}/overview" class="wf-ev-open-link">Sự kiện ↗</a>`
                          : ""
                      }
                    </header>
                    <div class="wf-cards-list">
                      ${grp.items.map((t) => renderSingleWorkflowTaskCard(t)).join("")}
                    </div>
                  </section>
                `
                )
                .join("")
        }
      </div>

      <!-- Collapsible Personal Scratchpad -->
      <details class="wf-scratch-fold" ${myNoteText.trim() ? "open" : ""}>
        <summary class="wf-scratch-sum">
          <img src="assets/club/text.png" alt="" class="px-art" style="height:18px;width:auto;" />
          <span>Sổ nháp cá nhân</span>
        </summary>
        <textarea id="personal-note-input" placeholder="Ghi chú nhanh của riêng bạn...">${esc(myNoteText)}</textarea>
      </details>
    `;

    // Wire filter buttons & dropdowns
    appEl.querySelectorAll("[data-wf-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.mineFilter = btn.dataset.wfFilter;
        renderStreamlinedMyWorkflowPage(me, appEl);
        bindActionButtons(me);
      });
    });

    const evSelect = document.getElementById("wf-ev-select");
    if (evSelect) {
      evSelect.addEventListener("change", () => {
        filters.mineEventFilter = evSelect.value;
        renderStreamlinedMyWorkflowPage(me, appEl);
        bindActionButtons(me);
      });
    }

    const teamSelect = document.getElementById("wf-team-select");
    if (teamSelect) {
      teamSelect.addEventListener("change", () => {
        filters.mineTeamFilter = teamSelect.value;
        renderStreamlinedMyWorkflowPage(me, appEl);
        bindActionButtons(me);
      });
    }

    // Toggle inline link submission drawer
    appEl.querySelectorAll(".js-wf-toggle-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = btn.dataset.tid;
        const drawer = appEl.querySelector(`.wf-link-drawer[data-wf-drawer="${tid}"]`);
        if (!drawer) return;
        const willOpen = drawer.classList.contains("hidden");
        drawer.classList.toggle("hidden", !willOpen);
        if (willOpen) {
          const inp = drawer.querySelector(".js-wf-out-inp");
          if (inp) inp.focus();
        }
      });
    });

    // Clicking "Mở file để bắt đầu làm" auto-marks "Chưa bắt đầu" -> "Đang làm"
    appEl.querySelectorAll(".js-wf-open-doc").forEach((linkEl) => {
      linkEl.addEventListener("click", () => {
        const tid = linkEl.dataset.tid;
        const task = state.tasks.find((item) => item.id === tid);
        if (!task) return;
        const curSt = getMemberEffectiveStatus(task, me);
        if (curSt === "Chưa bắt đầu") {
          applyMemberStatusUpdate(task, "Đang làm");
          saveState(`Đã mở file làm việc & chuyển "${task.title}" sang Đang làm`);
          setTimeout(() => renderApp(), 120);
        }
      });
    });

    // Inline save output URL -> auto-mark "Hoàn thành" & immediately reverse-sync to Event Workbook + Admin!
    const saveOutputFromInput = (tid) => {
      const task = state.tasks.find((item) => item.id === tid);
      const inp = appEl.querySelector(`.js-wf-out-inp[data-tid="${tid}"]`);
      if (!task || !inp) return;
      const val = (inp.value || "").trim();
      const wasDone = getMemberEffectiveStatus(task, me) === "Hoàn thành";
      if (val && !wasDone) {
        applyMemberStatusUpdate(task, "Hoàn thành", val);
        if (window.GDG_FEATURES && window.GDG_FEATURES.notifyAdminsInWebProgress) {
          window.GDG_FEATURES.notifyAdminsInWebProgress(state, me, task, "done");
        }
        saveState(`Đã nộp link & tự cập nhật Hoàn thành "${task.title}"!`);
      } else {
        pushUndo(`Đã lưu link kết quả "${task.title}"`);
        task.outputUrl = val;
        reverseSyncTaskToWorkbook(state, task);
        if (val && window.GDG_FEATURES && window.GDG_FEATURES.notifyAdminsInWebProgress) {
          window.GDG_FEATURES.notifyAdminsInWebProgress(state, me, task, "output");
        }
        saveState(val ? "Đã cập nhật link kết quả!" : "Đã xóa link kết quả");
      }
      renderApp();
    };

    appEl.querySelectorAll(".js-wf-save-out").forEach((btn) => {
      btn.addEventListener("click", () => saveOutputFromInput(btn.dataset.tid));
    });

    appEl.querySelectorAll(".js-wf-out-inp").forEach((inp) => {
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          saveOutputFromInput(inp.dataset.tid);
        }
      });
    });

    // 1-Click Status Update (and when clicking "Báo vướng", prompt & alert all Admins in Web Mail!)
    appEl.querySelectorAll(".js-wf-set-status").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = btn.dataset.tid;
        const nextSt = btn.dataset.st;
        const task = state.tasks.find((item) => item.id === tid);
        if (!task || !nextSt) return;
        const inp = appEl.querySelector(`.js-wf-out-inp[data-tid="${tid}"]`);
        const typedUrl = inp ? (inp.value || "").trim() : undefined;

        if (nextSt === "Bị chặn" && window.GDG_FEATURES && window.GDG_FEATURES.openMemberBlockerModal) {
          window.GDG_FEATURES.openMemberBlockerModal(
            { state, esc, openModal, saveState, showToast, renderApp },
            me,
            task,
            typedUrl,
            (targetTask, outVal) => {
              applyMemberStatusUpdate(targetTask, "Bị chặn", outVal);
            }
          );
          return;
        }

        applyMemberStatusUpdate(task, nextSt, typedUrl);
        if (nextSt === "Hoàn thành" && window.GDG_FEATURES && window.GDG_FEATURES.notifyAdminsInWebProgress) {
          window.GDG_FEATURES.notifyAdminsInWebProgress(state, me, task, "done");
        }
        saveState(
          nextSt === "Hoàn thành"
            ? `Tuyệt vời! Đã hoàn thành "${task.title}"`
            : `Đã đổi tiến độ sang "${nextSt}"`
        );
        renderApp();
      });
    });

    // Personal scratchpad auto-save
    const noteInp = document.getElementById("personal-note-input");
    if (noteInp) {
      noteInp.addEventListener("input", () => {
        if (!state.personalNotes) state.personalNotes = {};
        state.personalNotes[me.id] = noteInp.value;
        saveState();
      });
    }
  }

  // ---------- Events Page (#events & #events/docs) — Unified Single Timeline Hub + Drive Vault ----------
  function renderEventsPage(me) {
    const appEl = document.getElementById("app");
    const isDocsMode = filters.eventViewMode === "docs";

    const sharedCnt =
      state.adminLinks && Array.isArray(state.adminLinks.sharedVault)
        ? state.adminLinks.sharedVault.filter((d) => me.role === "admin" || d.visibility !== "admin").length
        : 0;
    const evDocsCnt = (state.events || []).reduce((sum, ev) => {
      if (me.role !== "admin" && (ev.lockedForMembers || me.canViewEvents === false)) return sum;
      const wb = state.eventWorkbooks && state.eventWorkbooks[ev.id];
      const arr = wb && Array.isArray(wb.docs) ? wb.docs : [];
      return sum + arr.filter((d) => me.role === "admin" || (d.visibility !== "admin" && !window.GDG_EVENT_PLAN.isPreviousSeasonDoc(d))).length;
    }, 0);
    const totalDocsCnt = sharedCnt + evDocsCnt;

    appEl.innerHTML = `
      <div class="page-bar px-page-banner">
        <div class="px-banner-title-row">
          <img src="assets/club/b1-blue.png" alt="" class="px-art" style="height:36px;width:auto;" />
          <h1 class="page-title">${isDocsMode ? "Kho Tài Liệu Drive · Docs & Sheets CLB" : "Timeline Sự Kiện CLB"}</h1>
          <img src="assets/club/map.png" alt="" class="px-art" style="height:26px;width:auto;" />
          <img src="assets/club/cloud1.png" alt="" class="px-art" style="height:18px;width:auto;" />
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="segmented" aria-label="Chế độ xem sự kiện & tài liệu">
            <button type="button" class="seg-btn js-ev-viewmode ${!isDocsMode ? "is-active" : ""}" data-vmode="timeline">
              <span>Timeline Sự Kiện (${state.events.length})</span>
            </button>
            <button type="button" class="seg-btn js-ev-viewmode ${isDocsMode ? "is-active" : ""}" data-vmode="docs">
              <span>Kho Tài Liệu Drive (${totalDocsCnt})</span>
            </button>
          </div>
          ${
            me.role === "admin" && !isDocsMode
              ? `<button type="button" class="btn btn-primary js-add-event">${ICONS.plus}<span>Tạo sự kiện mới</span></button>`
              : ""
          }
        </div>
      </div>

      ${
        isDocsMode
          ? `<section id="event-docs-vault-mount"></section>`
          : `
            <div class="filter-bar">
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
                <div class="segmented" role="tablist" aria-label="Lọc trạng thái sự kiện">
                  ${[
                    { id: "all", label: "Tất cả" },
                    { id: "upcoming", label: "Sắp tới" },
                    { id: "done", label: "Hoàn thành" },
                    { id: "pending", label: "Chờ chốt" },
                  ]
                    .map(
                      (opt) =>
                        `<button type="button" class="seg-btn js-ev-seg ${filters.eventStatus === opt.id ? "is-active" : ""}" data-status="${esc(opt.id)}">${esc(opt.label)}</button>`
                    )
                    .join("")}
                </div>

                <div class="search-field">
                  <span class="search-field-icon">${ICONS.search}</span>
                  <input id="event-search-input" type="search" value="${esc(filters.eventQuery)}" placeholder="Tìm sự kiện (/)" />
                  <button id="event-clear-btn" type="button" class="search-clear ${filters.eventQuery ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
                </div>
              </div>
            </div>

            <section id="event-results" aria-live="polite"></section>
          `
      }
    `;

    appEl.querySelectorAll(".js-ev-viewmode").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.eventViewMode = btn.dataset.vmode;
        window.location.hash = btn.dataset.vmode === "docs" ? "#events/docs" : "#events";
        renderEventsPage(me);
      });
    });

    if (isDocsMode) {
      const vaultMount = document.getElementById("event-docs-vault-mount");
      if (vaultMount && SHEETS.renderClubDocumentVault) {
        SHEETS.renderClubDocumentVault(buildSheetContext(me), vaultMount);
      }
      bindActionButtons(me);
      return;
    }

    const nodeStickers = [
      "assets/club/b1-blue.png",
      "assets/club/c7-yellow.png",
      "assets/club/library-green.png",
      "assets/club/computer.png",
      "assets/club/disk.png",
      "assets/club/map.png",
      "assets/club/mail.png",
      "assets/club/sandglass2.png",
      "assets/club/print.png",
      "assets/club/files.png",
    ];
    const accentCycle = ["#1E5ED6", "#E03126", "#D99B00", "#168039"];

    function updateEventResults() {
      const q = normText(filters.eventQuery.trim());
      let list = sortEventsChronologically(state.events);

      if (filters.eventStatus === "upcoming") {
        list = list.filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy");
      } else if (filters.eventStatus === "done") {
        list = list.filter((e) => e.status === "Hoàn thành");
      } else if (filters.eventStatus === "pending") {
        list = list.filter((e) => e.status === "Chờ chốt ngày" || e.status === "Dự kiến");
      }

      if (q) {
        list = list.filter((e) => {
          const canOpen = me.role === "admin" || (!e.lockedForMembers && me.canViewEvents !== false);
          return [e.name, e.phase, e.type, canOpen ? e.note : ""].map(normText).join(" ").includes(q);
        });
      }

      const resultsEl = document.getElementById("event-results");
      if (list.length === 0) {
        resultsEl.innerHTML = `<div class="surface-card empty-box">${ART.emptyStateArt()}<span>Không có sự kiện nào khớp bộ lọc</span></div>`;
        return;
      }

      resultsEl.innerHTML = `
        <div class="solo-vtimeline">
          <div class="solo-vtl-spine" aria-hidden="true"></div>
          ${list
            .map((ev, idx) => {
              const sideCls = idx % 2 === 0 ? "is-left" : "is-right";
              const locked = Boolean(ev.lockedForMembers);
              const canOpen = me.role === "admin" || (!locked && me.canViewEvents !== false);
              const wb = (state.eventWorkbooks && state.eventWorkbooks[ev.id]) || createDefaultEventWorkbook(ev);
              const est = (wb.budget || []).reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
              const ckArr = Array.isArray(wb.checklist) ? wb.checklist : [];
              const doneCk = ckArr.filter((c) => c.done || c.taskStatus === "Hoàn thành").length;
              const ckPct = ckArr.length ? Math.round((doneCk / ckArr.length) * 100) : 0;
              const sticker = nodeStickers[idx % nodeStickers.length];
              const col =
                ev.status === "Hoàn thành"
                  ? "#168039"
                  : ev.status === "Chờ chốt ngày" || ev.status === "Dự kiến"
                  ? "#C98A00"
                  : accentCycle[idx % accentCycle.length];
              const shortD = ev.date ? formatShortDateVN(ev.date) : "TBD";
              const [dd, mm] = shortD.includes("/") ? shortD.split("/") : [shortD, ""];

              return `
                <article class="solo-vtl-item ${sideCls}" style="--vtl-col:${col};">
                  <div class="solo-vtl-center-badge">
                    <span class="solo-vtl-dd">${esc(dd)}</span>
                    ${mm ? `<span class="solo-vtl-mm">T${esc(mm)}</span>` : ""}
                  </div>

                  <div class="solo-vtl-branch">
                    <div class="solo-vtl-connector" aria-hidden="true">
                      <span class="solo-vtl-dot"></span>
                      <span class="solo-vtl-dash"></span>
                      <span class="solo-vtl-icon-circle">
                        <img src="${sticker}" alt="" class="px-art" />
                      </span>
                    </div>

                    <div class="solo-vtl-card">
                      <div class="solo-vtl-card-head">
                        <span class="solo-vtl-step">MỐC ${idx + 1} · ${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                        <div style="display:flex;align-items:center;gap:6px;">
                          ${locked ? `<span class="badge badge-neutral">${ICONS.lock}<span>Đã khóa TV</span></span>` : ""}
                          <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                          ${
                            me.role === "admin"
                              ? `<button type="button" class="efolder-lock-btn js-toggle-ev-lock" data-event-id="${esc(ev.id)}" title="${locked ? "Mở khóa cho thành viên" : "Khóa với thành viên"}">
                                   ${locked ? ICONS.lock : ICONS.unlock}
                                 </button>`
                              : ""
                          }
                        </div>
                      </div>
                      <h3 class="solo-vtl-title">
                        ${canOpen ? `<a href="#event/${esc(ev.id)}/timeline">${esc(ev.name)}</a>` : esc(ev.name)}
                      </h3>
                      ${ev.phase ? `<div class="solo-vtl-phase">${esc(ev.phase)}</div>` : ""}
                      ${canOpen && ev.note ? `<p class="solo-vtl-desc">${esc(ev.note)}</p>` : ""}

                      ${canOpen ? `<div class="solo-vtl-pills">
                        <a href="#event/${esc(ev.id)}/timeline" class="solo-mod-pill smp-blue">Timeline (${(wb.timeline || []).length})</a>
                        <a href="#event/${esc(ev.id)}/budget" class="solo-mod-pill smp-yellow">Dự trù ${(est / 1000000).toFixed(2)}M đ</a>
                        <a href="#event/${esc(ev.id)}/risks" class="solo-mod-pill smp-red">Rủi ro (${(wb.risks || []).length})</a>
                        <a href="#event/${esc(ev.id)}/checklist" class="solo-mod-pill smp-green">Checklist ${ckPct}%</a>
                      </div>` : ""}
                    </div>
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      `;

      resultsEl.querySelectorAll(".js-toggle-ev-lock").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const ev = state.events.find((item) => item.id === btn.dataset.eventId);
          if (!ev) return;
          pushUndo(ev.lockedForMembers ? `Đã mở khóa "${ev.name}"` : `Đã khóa "${ev.name}"`);
          ev.lockedForMembers = !ev.lockedForMembers;
          if (!ev.lockedForMembers) releaseEventAssignments(me, ev.id);
          saveState();
          updateEventResults();
        });
      });

      bindActionButtons(me);
    }

    const searchInput = document.getElementById("event-search-input");
    const clearBtn = document.getElementById("event-clear-btn");
    searchInput.addEventListener("input", () => {
      filters.eventQuery = searchInput.value;
      clearBtn.classList.toggle("hidden", !filters.eventQuery);
      updateEventResults();
    });
    clearBtn.addEventListener("click", () => {
      filters.eventQuery = "";
      searchInput.value = "";
      clearBtn.classList.add("hidden");
      updateEventResults();
    });

    appEl.querySelectorAll(".js-ev-seg").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.eventStatus = btn.dataset.status;
        appEl.querySelectorAll(".js-ev-seg").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateEventResults();
      });
    });

    bindActionButtons(me);
    updateEventResults();
  }

  // ---------- People & Vault Access Control (#people) — Personalized Club ID Badges! ----------
  function renderPeoplePage(me) {
    const lockedEventsCount = state.events.filter((e) => e.lockedForMembers).length;
    const hrLocked = !!(state.accessControl && state.accessControl.hrKeepTrackReadOnly);
    const prLocked = !!(state.accessControl && state.accessControl.prSheetReadOnly);

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="page-bar px-page-banner">
        <div class="px-banner-title-row">
          <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:36px;width:auto;" />
          <h1 class="page-title">Thẻ Thành Viên & Két Phân Quyền</h1>
          <img src="assets/club/files.png" alt="" class="px-art" style="height:24px;width:auto;" />
          <img src="assets/club/mouse.png" alt="" class="px-art" style="height:24px;width:auto;" />
        </div>
        <button type="button" id="add-op-member-btn" class="btn btn-primary">${ICONS.plus}<span>Cấp thẻ tài khoản</span></button>
      </div>

      <!-- SAMS Vault Switchboard -->
      <section class="vault-switchboard" aria-label="Két phân quyền dữ liệu">
        <div class="vault-tile vt-yellow">
          <div>
            <div class="vt-label">KÉT SỰ KIỆN HOÀN THÀNH</div>
            <div class="vt-val">Đang khóa ${lockedEventsCount}/${state.events.length} hồ sơ</div>
          </div>
          <button type="button" id="lock-completed-events-btn" class="btn btn-sm">Khóa sự kiện xong</button>
        </div>

        <div class="vault-tile vt-green">
          <div>
            <div class="vt-label">QUYỀN SỬA HR KEEPTRACK</div>
            <div class="vt-val">${hrLocked ? "Chỉ xem (Đã khóa TV)" : "Mở cho thành viên HR"}</div>
          </div>
          <button type="button" id="toggle-hr-ro" class="btn btn-sm ${hrLocked ? "btn-danger-soft" : ""}">
            ${hrLocked ? ICONS.lock : ICONS.unlock}<span>${hrLocked ? "Mở sửa" : "Khóa sửa"}</span>
          </button>
        </div>

        <div class="vault-tile vt-red">
          <div>
            <div class="vt-label">QUYỀN SỬA SHEET PR & HỌP</div>
            <div class="vt-val">${prLocked ? "Chỉ xem (Đã khóa TV)" : "Mở cho thành viên PR"}</div>
          </div>
          <button type="button" id="toggle-pr-ro" class="btn btn-sm ${prLocked ? "btn-danger-soft" : ""}">
            ${prLocked ? ICONS.lock : ICONS.unlock}<span>${prLocked ? "Mở sửa" : "Khóa sửa"}</span>
          </button>
        </div>
      </section>

      <div class="folder-tab-strip">
        <button type="button" class="diecut-tab tab-c-blue js-ppl-tab ${filters.peopleTab === "operation" ? "is-active" : ""}" data-tab="operation">Thẻ ID Ban Operation (${state.people.length})</button>
        <button type="button" class="diecut-tab tab-c-green js-ppl-tab ${filters.peopleTab === "all" ? "is-active" : ""}" data-tab="all">Danh bạ toàn CLB (${state.clubRoster.length})</button>
        <button type="button" class="diecut-tab tab-c-yellow js-ppl-tab ${filters.peopleTab === "birthdays" ? "is-active" : ""}" data-tab="birthdays">🎂 Sinh nhật${
          window.GDG_BIRTHDAYS && window.GDG_BIRTHDAYS.upcoming(state, 7).length ? ` (${window.GDG_BIRTHDAYS.upcoming(state, 7).length} sắp tới)` : ""
        }</button>
      </div>

      <div class="dossier-clean-body">
        <div class="filter-bar">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
            <div class="search-field">
              <span class="search-field-icon">${ICONS.search}</span>
              <input id="people-search-input" type="search" value="${esc(filters.peopleQuery)}" placeholder="Tìm thành viên (/)" />
              <button id="people-clear-btn" type="button" class="search-clear ${filters.peopleQuery ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
            </div>

            <div class="segmented ${filters.peopleTab === "birthdays" ? "hidden" : ""}">
              ${(filters.peopleTab === "operation" ? ["all", "Inno", "Event", "HR", "PR", "Chung"] : ["all", "Operation", "Developer", "Marcom", "Inno"])
                .map(
                  (t) =>
                    `<button type="button" class="seg-btn js-ppl-seg ${filters.peopleTeam === t ? "is-active" : ""}" data-team="${esc(t)}">${t === "all" ? "Tất cả" : t === "Chung" ? "Tài khoản CLB" : t}</button>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <section id="people-results" aria-live="polite"></section>
      </div>
    `;

    appEl.querySelectorAll(".js-ppl-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.peopleTab = btn.dataset.tab;
        filters.peopleTeam = "all";
        filters.peopleGen = "all";
        renderPeoplePage(me);
      });
    });

    document.getElementById("add-op-member-btn").addEventListener("click", () => showAdminPersonModal(null));
    document.getElementById("lock-completed-events-btn").addEventListener("click", () => {
      pushUndo("Đã khóa tất cả sự kiện hoàn thành");
      state.events.forEach((ev) => {
        if (ev.status === "Hoàn thành") ev.lockedForMembers = true;
      });
      saveState();
      renderPeoplePage(me);
    });
    document.getElementById("toggle-hr-ro").addEventListener("click", () => {
      pushUndo(state.accessControl.hrKeepTrackReadOnly ? "Đã mở sửa HR KeepTrack" : "Đã khóa sửa HR KeepTrack");
      state.accessControl.hrKeepTrackReadOnly = !state.accessControl.hrKeepTrackReadOnly;
      saveState();
      renderPeoplePage(me);
    });
    document.getElementById("toggle-pr-ro").addEventListener("click", () => {
      pushUndo(state.accessControl.prSheetReadOnly ? "Đã mở sửa Sheet PR" : "Đã khóa sửa Sheet PR");
      state.accessControl.prSheetReadOnly = !state.accessControl.prSheetReadOnly;
      saveState();
      renderPeoplePage(me);
    });

    function updatePeopleResults() {
      const q = normText(filters.peopleQuery.trim());
      const resultsEl = document.getElementById("people-results");

      if (filters.peopleTab === "birthdays" && window.GDG_BIRTHDAYS) {
        const bctx = { state, me, esc, saveState, showToast };
        resultsEl.innerHTML = window.GDG_BIRTHDAYS.panelHtml(bctx, filters.peopleQuery);
        window.GDG_BIRTHDAYS.bindPanel(bctx, () => renderPeoplePage(me));
        return;
      }

      if (filters.peopleTab === "operation") {
        let list = state.people;
        if (filters.peopleTeam !== "all") list = list.filter((p) => p.team === filters.peopleTeam);
        if (q) list = list.filter((p) => [p.name, p.email, p.id, p.mssv, p.team, `gen ${p.gen}`].map(normText).join(" ").includes(q));

        const F = window.GDG_FEATURES;
        const pendingPeopleCnt = F ? F.countPeopleWithPendingTodayEmail(state) : 0;
        const todayDisplay = F ? F.formatTodayDisplayVN() : "hôm nay";
        const todayKey = F ? F.getTodayKeyVN() : "";
        const pendingPeople = state.people.filter((person) => F?.getPendingTodayTasksForPerson(state, person.id).length);

        resultsEl.innerHTML = `
          ${
            pendingPeopleCnt > 0
              ? `<div class="ppl-daily-mail-summary">
                   <div>
                     <strong>📩 Có ${pendingPeopleCnt} thành viên đang có đầu việc chưa gửi mail!</strong>
                     <span>Chỉ tính các việc giao hôm nay (${esc(todayDisplay)}) hoặc chưa từng gửi đi — gửi xong sẽ tự ẩn, không lặp lại việc cũ.</span>
                   </div>
                   <button type="button" class="btn btn-yellow js-bulk-task-mail">Soạn mail nhắc chung</button>
                 </div>`
              : ""
          }
          <button type="button" class="btn btn-sm js-bulk-group-mail">Soạn email hàng loạt</button>
          <div class="id-badges-grid">
            ${list
              .map((p) => {
                const openLoad = state.tasks.filter(
                  (t) => isOpenTask(t) && getTaskAssigneeIds(t).includes(p.id)
                ).length;
                const pendingTodayTasks =
                  F && !p.isClubAccount && !p.isTester ? F.getPendingTodayTasksForPerson(state, p.id) : [];
                const isOnline =
                  window.GDG_OFFICE && window.GDG_OFFICE.isPersonOnlineNow
                    ? window.GDG_OFFICE.isPersonOnlineNow(p.id, me.id)
                    : p.id === me.id;
                const deskCode =
                  window.GDG_OFFICE && window.GDG_OFFICE.getDeskCodeForPerson
                    ? window.GDG_OFFICE.getDeskCodeForPerson(state, p.id)
                    : "DESK";
                const bandCls =
                  p.team === "Inno" || p.role === "admin"
                    ? "idband-yellow"
                    : p.team === "HR"
                    ? "idband-green"
                    : p.team === "PR"
                    ? "idband-red"
                    : "idband-blue";
                const headerBandLabel = p.isClubAccount
                  ? "TÀI KHOẢN CLB GDG-HUST"
                  : p.role === "admin" && p.team === "Inno"
                  ? "TRƯỞNG BAN · MẢNG INNO"
                  : p.role === "admin"
                  ? "TRƯỞNG BAN OPERATION"
                  : "MẢNG " + esc(p.team.toUpperCase());
                const portraitHtml =
                  window.GDG_OFFICE && window.GDG_OFFICE.renderPixelCharacterSvg
                    ? window.GDG_OFFICE.renderPixelCharacterSvg(p, 52)
                    : `<span class="avatar-px">${esc(getInitials(p.name))}</span>`;

                return `
                  <article class="club-id-card ${pendingTodayTasks.length > 0 ? "has-pending-mail" : ""} js-edit-person" data-person-id="${esc(p.id)}" role="button" tabindex="0">
                    <div class="id-lanyard-slot" aria-hidden="true"></div>
                    <div class="id-header-band ${bandCls}">
                      <span>${headerBandLabel}</span>
                      <span class="id-desk-code">${esc(deskCode)}</span>
                    </div>

                    <div class="id-card-body">
                      <div class="id-portrait-frame">
                        ${portraitHtml}
                      </div>
                      <div class="id-info-col">
                        <div class="id-person-name">${esc(p.name)}</div>
                        <div class="id-person-mail">${esc(p.email || "Chưa cập nhật Gmail")}</div>
                        <div class="id-meta-line">Gen ${esc(p.gen)} · ${p.active ? "Đang hoạt động" : "Tạm khóa"}</div>
                      </div>
                    </div>

                    ${
                      pendingTodayTasks.length > 0
                        ? (() => {
                            const todayOnlyCnt = pendingTodayTasks.filter((t) => t.assignedDateByPerson?.[p.id] === todayKey).length;
                            const label =
                              todayOnlyCnt === pendingTodayTasks.length
                                ? `📩 Mới giao ${pendingTodayTasks.length} việc hôm nay`
                                : `📩 ${pendingTodayTasks.length} việc chưa gửi mail`;
                            return `<div class="id-daily-mail-alert">
                             <div class="id-dma-text">
                               <strong>${label}</strong>
                               <span>Chỉ gom các việc chưa gửi mail cho ${esc(getShortName(p.name))}?</span>
                             </div>
                             <div class="id-dma-actions">
                               <button type="button" class="btn btn-yellow btn-sm js-compose-person-mail" data-person-id="${esc(p.id)}">
                                 ✉ Xem &amp; Gửi Mail
                               </button>
                               <button type="button" class="id-dma-dismiss js-dismiss-person-mail" data-person-id="${esc(p.id)}" title="Đánh dấu không cần gửi Gmail cho các việc này">Bỏ qua</button>
                             </div>
                           </div>`;
                          })()
                        : ""
                    }

                    <div class="id-card-foot">
                      <span class="id-online-chip ${isOnline ? "is-on" : ""}">
                        <i style="background:${isOnline ? "#34A853" : "#C4C9D4"};"></i>
                        ${isOnline ? "Online" : "Offline"}
                      </span>
                      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                        <span class="badge ${openLoad > 0 ? "badge-yellow" : "badge-neutral"}">${openLoad} việc mở</span>
                        <button type="button" class="id-mini-act-btn js-switch-into-person" data-person-id="${esc(p.id)}" title="Đăng nhập thẳng vào tài khoản của ${esc(p.name)}">↪ Vào TK</button>
                        ${
                          !p.isClubAccount && !p.isTester
                            ? `<button type="button" class="id-mini-act-btn js-quick-assign-person" data-person-id="${esc(p.id)}" data-team="${esc(p.team)}" title="Giao việc nhanh cho ${esc(p.name)}">+ Giao</button>
                               <button type="button" class="id-mini-act-btn js-compose-person-mail" data-person-id="${esc(p.id)}" title="Soạn & kiểm tra Email gửi ${esc(p.name)}">✉ Mail</button>`
                            : ""
                        }
                      </div>
                    </div>
                  </article>`;
              })
              .join("")}
          </div>`;

        const emailCtx = { openModal, esc };
        resultsEl.querySelector(".js-bulk-group-mail")?.addEventListener("click", () => {
          F.openBulkEmailComposer(emailCtx, list);
        });
        resultsEl.querySelector(".js-bulk-task-mail")?.addEventListener("click", () => {
          const taskUrl = new URL(location.href);
          taskUrl.hash = "mine";
          F.openBulkEmailComposer(emailCtx, pendingPeople, {
            subject: "[GDG-HUST Operation] Nhắc việc mới · " + todayDisplay,
            body: `Chào mọi người,\n\nMọi người kiểm tra các việc mới được giao trong mục Việc của tôi nhé.\n\n${taskUrl.href}`,
            hint: "Sau khi mở bản soạn Gmail, hệ thống tự đánh dấu các việc chưa gửi của nhóm đã chọn là đã gửi mail.",
            onSent: (selectedPersonIds) => {
              if (F.markPendingEmailsSentForPeople && selectedPersonIds.length > 0) {
                F.markPendingEmailsSentForPeople(state, selectedPersonIds, saveState);
                renderHeader(me, "people");
                updatePeopleResults();
              }
            },
          });
        });
        resultsEl.querySelectorAll(".js-compose-person-mail").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const person = getPersonById(btn.dataset.personId);
            if (person && window.GDG_FEATURES && window.GDG_FEATURES.openPersonEmailComposerModal) {
              window.GDG_FEATURES.openPersonEmailComposerModal(
                { state, esc, openModal, saveState, showToast, formatDateVN, renderApp },
                me,
                person
              );
            }
          });
        });

        resultsEl.querySelectorAll(".js-dismiss-person-mail").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            if (window.GDG_FEATURES && window.GDG_FEATURES.dismissPendingTodayEmailForPerson) {
              window.GDG_FEATURES.dismissPendingTodayEmailForPerson(state, btn.dataset.personId, saveState);
              renderHeader(me, "people");
              updatePeopleResults();
            }
          });
        });

        resultsEl.querySelectorAll(".js-switch-into-person").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            switchActiveAccount(btn.dataset.personId, "#home");
          });
        });

        resultsEl.querySelectorAll(".js-quick-assign-person").forEach((btn) => {
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const tm = ["Event", "HR", "PR", "Inno"].includes(btn.dataset.team) ? btn.dataset.team : "Event";
            showAdminTaskModal(me, null, tm, null, btn.dataset.personId, null);
          });
        });
      } else {
        const rosterAll = Array.isArray(state.clubRoster) ? state.clubRoster : [];
        const parseGenNum = (m) => {
          const match = String(m?.gen ?? "").match(/\d+/);
          return match ? Number(match[0]) : 0;
        };
        const isGen6Member = (m) => parseGenNum(m) === 6;
        const normalizeBan = (m) => {
          const raw = String(m?.ban || "").trim().toLowerCase();
          if (raw.includes("dev")) return "Developer";
          if (raw.includes("op")) return "Operation";
          if (raw.includes("mar")) return "Marcom";
          if (raw.includes("inno") || raw.includes("bđh")) return "Inno";
          return "Khác";
        };
        const banBadgeCls = (m) => {
          const k = normalizeBan(m);
          if (k === "Operation") return "badge-green";
          if (k === "Developer") return "badge-blue";
          if (k === "Marcom") return "badge-red";
          if (k === "Inno") return "badge-yellow";
          return "badge-neutral";
        };

        const gen6List = rosterAll.filter(isGen6Member);
        const otherGenList = rosterAll.filter((m) => !isGen6Member(m));

        const otherGenCounts = new Map();
        otherGenList.forEach((m) => {
          const gNum = parseGenNum(m);
          const lbl = gNum ? `Gen ${gNum}` : "Khác";
          otherGenCounts.set(lbl, (otherGenCounts.get(lbl) || 0) + 1);
        });
        const otherGenChips = Array.from(otherGenCounts.entries())
          .sort((a, b) => b[0].localeCompare(a[0], "vi", { numeric: true }))
          .map(([lbl, cnt]) => `<span class="crd-gen-chip">${esc(lbl)}: <b>${cnt}</b></span>`)
          .join("");

        const buildBanBreakdown = (items) => {
          const total = items.length;
          const core = [
            { key: "Developer", label: "Developer", color: "#4285F4", soft: "#E8F0FE" },
            { key: "Operation", label: "Operation", color: "#34A853", soft: "#E6F4EA" },
            { key: "Marcom", label: "Marcom", color: "#EA4335", soft: "#FCE8E6" },
          ];
          const extraInno = items.filter((m) => normalizeBan(m) === "Inno").length;
          const extraOther = items.filter((m) => normalizeBan(m) === "Khác").length;
          const groups = core.map((g) => {
            const count = items.filter((m) => normalizeBan(m) === g.key).length;
            return { ...g, count, pct: total ? Math.round((count / total) * 100) : 0 };
          });
          if (extraInno > 0) {
            groups.push({
              key: "Inno",
              label: "Inno / BĐH",
              color: "#FBBC04",
              soft: "#FEF7E0",
              count: extraInno,
              pct: total ? Math.round((extraInno / total) * 100) : 0,
            });
          }
          if (extraOther > 0) {
            groups.push({
              key: "Khác",
              label: "Khác",
              color: "#94A3B8",
              soft: "#F1F5F9",
              count: extraOther,
              pct: total ? Math.round((extraOther / total) * 100) : 0,
            });
          }
          return { total, groups };
        };

        const renderDonutSvg = (breakdown) => {
          const r = 34;
          const c = 2 * Math.PI * r;
          let offset = 0;
          const segs = breakdown.total
            ? breakdown.groups
                .filter((g) => g.count > 0)
                .map((g) => {
                  const len = (g.count / breakdown.total) * c;
                  const dash = `${len.toFixed(2)} ${(c - len).toFixed(2)}`;
                  const curOffset = offset;
                  offset += len;
                  return `<circle cx="44" cy="44" r="${r}" fill="none" stroke="${g.color}" stroke-width="11" stroke-dasharray="${dash}" stroke-dashoffset="${(-curOffset).toFixed(2)}" transform="rotate(-90 44 44)"><title>${esc(g.label)}: ${g.count} (${g.pct}%)</title></circle>`;
                })
                .join("")
            : "";
          return `
            <svg viewBox="0 0 88 88" class="crd-donut" aria-hidden="true">
              <circle cx="44" cy="44" r="${r}" fill="none" stroke="#EFECE4" stroke-width="11"></circle>
              ${segs}
              <text x="44" y="42" text-anchor="middle" class="crd-donut-num">${breakdown.total}</text>
              <text x="44" y="55" text-anchor="middle" class="crd-donut-lbl">thành viên</text>
            </svg>`;
        };

        const renderDashCard = (cardKey, title, badgeText, accentColor, items, extraFooterHtml) => {
          const bd = buildBanBreakdown(items);
          const isActive = filters.peopleGen === cardKey;
          const shareOfClub = rosterAll.length ? Math.round((bd.total / rosterAll.length) * 100) : 0;
          return `
            <article class="crd-card ${isActive ? "is-active" : ""} js-crd-gen-filter" data-gen="${cardKey}" role="button" tabindex="0" style="--crd-accent:${accentColor};" title="Bấm để lọc danh sách theo ${esc(title)}">
              <div class="crd-card-head">
                <div>
                  <h3 class="crd-card-title">${esc(title)}</h3>
                  <span class="crd-card-sub">${cardKey === "all" ? "Tỉ lệ cơ cấu 3 ban toàn CLB" : `${shareOfClub}% tổng quân số CLB`}</span>
                </div>
                <span class="crd-card-pill">${esc(badgeText)}</span>
              </div>
              <div class="crd-card-body">
                ${renderDonutSvg(bd)}
                <div class="crd-rows">
                  ${bd.groups
                    .map(
                      (g) => `
                      <div class="crd-row">
                        <div class="crd-row-top">
                          <span class="crd-row-name"><i style="background:${g.color};"></i>${esc(g.label)}</span>
                          <span class="crd-row-val"><strong>${g.count}</strong> <em>(${g.pct}%)</em></span>
                        </div>
                        <div class="crd-bar-track"><span style="width:${g.pct}%;background:${g.color};"></span></div>
                      </div>`
                    )
                    .join("")}
                </div>
              </div>
              ${extraFooterHtml ? `<div class="crd-card-foot">${extraFooterHtml}</div>` : ""}
            </article>`;
        };

        const dashHtml = `
          <section class="crd-dashboard" aria-label="Dashboard thống kê thành viên toàn CLB">
            <div class="crd-dash-bar">
              <div class="crd-dash-heading">
                <span class="crd-dots" aria-hidden="true">
                  <i style="background:#4285F4"></i><i style="background:#34A853"></i><i style="background:#EA4335"></i><i style="background:#FBBC04"></i>
                </span>
                <strong>Dashboard cơ cấu thành viên CLB</strong>
                <span class="crd-dash-hint">Bấm vào từng thẻ để lọc nhanh bảng bên dưới</span>
              </div>
              <div class="segmented">
                ${[
                  ["all", `Tất cả (${rosterAll.length})`],
                  ["gen6", `Chỉ Gen 6 (${gen6List.length})`],
                  ["other", `Các Gen còn lại (${otherGenList.length})`],
                ]
                  .map(
                    ([k, lb]) =>
                      `<button type="button" class="seg-btn js-crd-gen-filter ${filters.peopleGen === k ? "is-active" : ""}" data-gen="${k}">${esc(lb)}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="crd-grid">
              ${renderDashCard("all", "Tổng toàn CLB", `${rosterAll.length} TV`, "#4285F4", rosterAll, "")}
              ${renderDashCard("gen6", "Riêng Gen 6", `${gen6List.length} TV`, "#34A853", gen6List, '<span class="crd-gen-chip is-g6">Khóa mới Gen 6</span>')}
              ${renderDashCard(
                "other",
                "Các Gen còn lại",
                `${otherGenList.length} TV`,
                "#FBBC04",
                otherGenList,
                otherGenChips || '<span class="crd-gen-chip">Chưa có dữ liệu Gen khác</span>'
              )}
            </div>
          </section>`;

        let list = rosterAll;
        if (filters.peopleGen === "gen6") list = gen6List;
        else if (filters.peopleGen === "other") list = otherGenList;
        if (filters.peopleTeam !== "all") list = list.filter((m) => normalizeBan(m) === filters.peopleTeam || m.ban === filters.peopleTeam);
        if (q) list = list.filter((m) => [m.name, m.email, m.schoolEmail, m.mssv, m.ban, m.mang, `gen ${m.gen}`].map(normText).join(" ").includes(q));

        resultsEl.innerHTML = `
          ${dashHtml}
          <div class="sheet-card">
            <div class="sheet-scroll">
              <table class="sheet-table">
                <thead>
                  <tr>
                    <th style="width:52px;">STT</th>
                    <th>Họ và tên</th>
                    <th>Ban · Mảng</th>
                    <th>Gen</th>
                    <th>MSSV</th>
                    <th>Gmail</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    list.length
                      ? list
                          .map(
                            (m, idx) => `
                            <tr>
                              <td>${esc(m.stt || idx + 1)}</td>
                              <td><strong>${esc(m.name)}</strong></td>
                              <td><span class="badge ${banBadgeCls(m)}">${esc(m.ban)}${m.mang ? " · " + esc(m.mang) : ""}</span></td>
                              <td>G${esc(m.gen)} ${esc(m.khoa || "")}</td>
                              <td>${esc(m.mssv)}</td>
                              <td style="color:var(--ink-secondary);">${esc(m.email || "—")}</td>
                            </tr>`
                          )
                          .join("")
                      : '<tr><td colspan="6" style="text-align:center;color:var(--ink-secondary);padding:20px;">Không có thành viên nào khớp bộ lọc hiện tại.</td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>`;

        resultsEl.querySelectorAll(".js-crd-gen-filter").forEach((el) => {
          const applyGen = () => {
            filters.peopleGen = el.dataset.gen || "all";
            updatePeopleResults();
          };
          el.addEventListener("click", applyGen);
          if (el.tagName !== "BUTTON") {
            el.addEventListener("keydown", (ev) => {
              if (ev.key === "Enter" || ev.key === " ") {
                ev.preventDefault();
                applyGen();
              }
            });
          }
        });
      }

      bindActionButtons(me);
    }

    const searchInput = document.getElementById("people-search-input");
    const clearBtn = document.getElementById("people-clear-btn");
    searchInput.addEventListener("input", () => {
      filters.peopleQuery = searchInput.value;
      clearBtn.classList.toggle("hidden", !filters.peopleQuery);
      updatePeopleResults();
    });
    clearBtn.addEventListener("click", () => {
      filters.peopleQuery = "";
      searchInput.value = "";
      clearBtn.classList.add("hidden");
      updatePeopleResults();
    });
    appEl.querySelectorAll(".js-ppl-seg").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.peopleTeam = btn.dataset.team;
        appEl.querySelectorAll(".js-ppl-seg").forEach((b) => b.classList.toggle("is-active", b === btn));
        updatePeopleResults();
      });
    });

    updatePeopleResults();
  }

  // ---------- Form Modals (Heuristics #5, #6, #9: Smart Filtering, Date Bounds, Recovery) ----------
  function showAdminTaskModal(me, taskId, defaultTeam, prefillFromMeeting, defaultOwnerId, prefillFromDoc) {
    const existing = taskId ? state.tasks.find((t) => t.id === taskId) : null;
    const docPrefTeam =
      prefillFromDoc && prefillFromDoc.doc && ["Event", "HR", "PR", "Inno"].includes(prefillFromDoc.doc.team)
        ? prefillFromDoc.doc.team
        : "";
    const task = existing
      ? deepClone(existing)
      : {
          id: "",
          title: prefillFromMeeting
            ? prefillFromMeeting.actionItem.text
            : prefillFromDoc && prefillFromDoc.doc
            ? `Triển khai: ${prefillFromDoc.doc.title}`
            : "",
          team: prefillFromMeeting
            ? prefillFromMeeting.actionItem.team || "PR"
            : docPrefTeam || defaultTeam || "Event",
          audience: "person",
          assignees: prefillFromMeeting && prefillFromMeeting.actionItem.ownerId
            ? [prefillFromMeeting.actionItem.ownerId]
            : defaultOwnerId
            ? [defaultOwnerId]
            : [],
          owner: prefillFromMeeting ? prefillFromMeeting.actionItem.ownerId || "" : defaultOwnerId || "",
          support: "",
          due: prefillFromMeeting
            ? prefillFromMeeting.actionItem.due || ""
            : prefillFromDoc && prefillFromDoc.ev
            ? prefillFromDoc.ev.date || ""
            : "",
          priority: "Trung bình",
          eventId: prefillFromDoc && prefillFromDoc.ev ? prefillFromDoc.ev.id : "",
          docUrl: prefillFromDoc && prefillFromDoc.doc ? prefillFromDoc.doc.url || "" : "",
          outputUrl: "",
          status: "Chưa bắt đầu",
          detail: prefillFromMeeting
            ? `Từ biên bản họp: ${prefillFromMeeting.meeting.title}`
            : prefillFromDoc && prefillFromDoc.doc && prefillFromDoc.doc.note
            ? prefillFromDoc.doc.note
            : "",
          progress: {},
        };

    const pickedSet = new Set(getTaskAssigneeIds(task));
    let activePickerTab = ["Event", "HR", "PR", "Inno"].includes(task.team) ? task.team : "Event";

    openModal(
      existing ? "Chỉnh sửa công việc" : "Giao việc mới",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-task-title">Tên công việc *</label>
            <input id="f-task-title" required value="${esc(task.title)}" placeholder="VD: Viết kịch bản MC Giáng sinh trên Google Docs" />
          </div>

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-team">Mảng chuyên môn</label>
              <select id="f-task-team">
                ${["Event", "HR", "PR", "Inno"].map((tm) => `<option value="${tm}" ${task.team === tm ? "selected" : ""}>Mảng ${tm}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-task-priority">Mức ưu tiên</label>
              <select id="f-task-priority">
                ${TASK_PRIORITIES.map((pr) => `<option value="${esc(pr)}" ${(task.priority || "Trung bình") === pr ? "selected" : ""}>${esc(pr)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-status">Trạng thái</label>
              <select id="f-task-status">
                ${TASK_STATUSES.map((st) => `<option value="${esc(st)}" ${task.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-task-event">Gắn với sự kiện</label>
              <select id="f-task-event">
                <option value="">— Không gắn sự kiện —</option>
                ${state.events.map((ev) => `<option value="${esc(ev.id)}" ${task.eventId === ev.id ? "selected" : ""}>${esc(ev.name)} (${esc(formatShortDateVN(ev.date))})</option>`).join("")}
              </select>
            </div>
          </div>

          <!-- Google Docs / Sheets Working File Link + Quick Event Doc Suggestions! -->
          <div class="field">
            <label for="f-task-doc-url">Link tài liệu làm việc (Google Docs / Google Sheets / Drive / Canva)</label>
            <input id="f-task-doc-url" type="url" value="${esc(task.docUrl || "")}" placeholder="Dán link Google Docs hoặc Google Sheets để thành viên bấm mở làm việc..." />
            <div id="f-task-doc-suggestions" class="gw-modal-doc-chips"></div>
          </div>
          ${
            task.outputUrl
              ? `<div style="padding:8px 11px;background:#E6F7EB;border:1.5px solid #1E8E3E;border-radius:8px;font-size:12.5px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                   <span><strong>File kết quả thành viên đã nộp:</strong></span>
                   <a href="${esc(task.outputUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-green btn-sm">Mở file bàn giao ↗</a>
                 </div>`
              : ""
          }

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-audience">Hình thức giao</label>
              <select id="f-task-audience">
                <option value="person" ${task.audience !== "team" ? "selected" : ""}>Chọn thành viên phụ trách</option>
                <option value="team" ${task.audience === "team" ? "selected" : ""}>Giao chung cả mảng</option>
              </select>
            </div>
            <div class="field">
              <label for="f-task-due">Hạn hoàn thành (Chọn lịch)</label>
              <input id="f-task-due" type="date" value="${esc(task.due)}" />
            </div>
          </div>

          <!-- Smart Multi-Member Department Picker! -->
          <div id="assignment-people" class="mp-modal-box ${task.audience === "team" ? "hidden" : ""}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <label style="font-size:12px;font-weight:800;">Phụ trách thực hiện (Có thể chọn nhiều thành viên cùng lúc)</label>
              <span id="mp-selected-count" style="font-size:11.5px;font-weight:800;color:var(--g-blue-ink);"></span>
            </div>
            <div class="mp-dept-tabs" id="mp-task-tabs"></div>
            <div class="mp-people-grid" id="mp-task-chips"></div>
          </div>

          <div class="field">
            <label for="f-task-detail">Đầu ra cần bàn giao</label>
            <textarea id="f-task-detail" placeholder="Mô tả ngắn gọn kết quả mong muốn...">${esc(task.detail)}</textarea>
          </div>

          <div style="padding:9px 11px;border-radius:8px;background:#FFFBEB;border:1.4px dashed #D97706;font-size:12px;color:#92400E;">
            <strong>Thông báo Hộp thư Web tự động:</strong> Việc này sẽ tự báo vào Hộp thư Web của thành viên và gom vào <em>Email tổng hợp trong ngày</em> ở tab <strong>Thành viên</strong> (không tự động gửi Gmail khi bạn chưa duyệt!).
          </div>

          <label class="check-line">
            <input id="f-send-notify" type="checkbox" />
            <span>Mở khung tự soạn &amp; đọc lại Email để gửi ngay bây giờ</span>
          </label>

          ${
            existing
              ? `<div style="padding-top:6px;border-top:1.5px dashed rgba(30,35,45,0.16);display:flex;justify-content:flex-end;">
                   <button type="button" id="btn-modal-del-task" class="btn btn-sm btn-danger-soft">${ICONS.trash}<span>Xóa công việc này</span></button>
                 </div>`
              : ""
          }

          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      existing ? "Lưu thay đổi" : "Giao việc",
      (mForm, mDialog) => {
        const modalDelBtn = document.getElementById("btn-modal-del-task");
        if (modalDelBtn && existing) {
          modalDelBtn.onclick = () => {
            deleteTasksByIds([existing.id]);
            mDialog.close();
            renderApp();
          };
        }
        const teamSel = document.getElementById("f-task-team");
        const evSel = document.getElementById("f-task-event");
        const docUrlInp = document.getElementById("f-task-doc-url");
        const docSugEl = document.getElementById("f-task-doc-suggestions");
        const audienceSel = document.getElementById("f-task-audience");
        const peopleGroup = document.getElementById("assignment-people");
        const tabsEl = document.getElementById("mp-task-tabs");
        const chipsEl = document.getElementById("mp-task-chips");
        const countEl = document.getElementById("mp-selected-count");
        const dueInp = document.getElementById("f-task-due");

        function drawEventDocSuggestions() {
          if (!docSugEl || !docUrlInp) return;
          const selEvId = evSel ? evSel.value : "";
          const wb = selEvId && state.eventWorkbooks ? state.eventWorkbooks[selEvId] : null;
          const evDocs = wb && Array.isArray(wb.docs) ? wb.docs.filter((d) => d && d.url) : [];
          if (evDocs.length === 0) {
            docSugEl.innerHTML = "";
            return;
          }
          docSugEl.innerHTML =
            `<span style="font-size:11px;color:var(--ink-secondary);font-weight:700;">Chọn nhanh từ Kho sự kiện:</span>` +
            evDocs
              .slice(0, 6)
              .map((d, i) => {
                const dm = window.GDG_DATA.detectGoogleDocKind
                  ? window.GDG_DATA.detectGoogleDocKind(d.url)
                  : { short: "Link", cls: "gw-badge-doc" };
                return `<button type="button" class="gw-sug-chip ${dm.cls}" data-doc-i="${i}">${esc(dm.short)}: ${esc(d.title)}</button>`;
              })
              .join("");
          docSugEl.querySelectorAll("[data-doc-i]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const picked = evDocs[Number(btn.dataset.docI)];
              if (picked) docUrlInp.value = picked.url;
            });
          });
        }

        drawEventDocSuggestions();
        if (evSel) evSel.addEventListener("change", drawEventDocSuggestions);

        if (dueInp) {
          dueInp.addEventListener("click", () => {
            if (dueInp.showPicker) {
              try { dueInp.showPicker(); } catch (_e) {}
            }
          });
        }

        function drawTaskMemberPicker() {
          const allAssignable = state.people.filter(
            (p) => !p.isTester && !p.isClubAccount && p.id !== "CLB-01" && (p.active || pickedSet.has(p.id))
          );
          const countInDept = (dept) =>
            dept === "Inno"
              ? allAssignable.filter((p) => p.team === "Inno" || p.id === "NS-01" || p.id === "NS-02").length
              : allAssignable.filter((p) => p.team === dept).length;

          const deptTabs = [
            { id: "Event", label: `Event (${countInDept("Event")})`, dot: "dot-blue" },
            { id: "HR", label: `HR (${countInDept("HR")})`, dot: "dot-green" },
            { id: "PR", label: `PR (${countInDept("PR")})`, dot: "dot-red" },
            { id: "Inno", label: `Inno (${countInDept("Inno")})`, dot: "dot-yellow" },
            { id: "all", label: "Tất cả", dot: "" },
          ];
          tabsEl.innerHTML = deptTabs
            .map(
              (t) => `
              <button type="button" class="mp-dept-tab ${activePickerTab === t.id ? "is-active" : ""}" data-dept="${t.id}">
                ${t.dot ? `<span class="nav-dot ${t.dot}"></span>` : ""}
                <span>${esc(t.label)}</span>
              </button>`
            )
            .join("");

          const members = allAssignable.filter((p) => {
            if (activePickerTab === "all") return true;
            if (activePickerTab === "Inno") return p.team === "Inno" || p.id === "NS-01" || p.id === "NS-02";
            return p.team === activePickerTab;
          });

          chipsEl.innerHTML = members
            .map((m) => {
              const checked = pickedSet.has(m.id);
              const tone =
                m.team === "HR"
                  ? "tone-tm-green"
                  : m.team === "PR"
                  ? "tone-tm-red"
                  : m.team === "Inno" || m.id === "NS-01" || m.id === "NS-02"
                  ? "tone-tm-yellow"
                  : "tone-tm-blue";
              return `
                <button type="button" class="mp-choice-chip ${tone} ${checked ? "is-picked" : ""}" data-pid="${esc(m.id)}">
                  <span class="mp-check-mark">${checked ? "✓" : "+"}</span>
                  <span>${esc(m.name)}</span>
                </button>`;
            })
            .join("");

          const pickedNames = Array.from(pickedSet)
            .map((id) => getPersonById(id))
            .filter(Boolean)
            .map((p) => getShortName(p.name));
          countEl.textContent = pickedNames.length
            ? `Đã chọn (${pickedNames.length}): ${pickedNames.join(", ")}`
            : "Chưa chọn ai";

          tabsEl.querySelectorAll(".mp-dept-tab").forEach((btn) => {
            btn.addEventListener("click", () => {
              activePickerTab = btn.dataset.dept;
              drawTaskMemberPicker();
            });
          });
          chipsEl.querySelectorAll(".mp-choice-chip").forEach((btn) => {
            btn.addEventListener("click", () => {
              const pid = btn.dataset.pid;
              if (pickedSet.has(pid)) pickedSet.delete(pid);
              else pickedSet.add(pid);
              drawTaskMemberPicker();
            });
          });
        }

        drawTaskMemberPicker();

        teamSel.addEventListener("change", () => {
          activePickerTab = teamSel.value;
          drawTaskMemberPicker();
        });

        audienceSel.addEventListener("change", () => {
          peopleGroup.classList.toggle("hidden", audienceSel.value === "team");
        });

        mForm.onsubmit = (e) => {
          e.preventDefault();
          const title = document.getElementById("f-task-title").value.trim();
          const team = teamSel.value;
          const priority = document.getElementById("f-task-priority").value;
          const status = document.getElementById("f-task-status").value;
          const eventId = document.getElementById("f-task-event").value;
          const docUrl = (document.getElementById("f-task-doc-url").value || "").trim();
          const audience = audienceSel.value;
          const due = document.getElementById("f-task-due").value;
          const assignees = audience === "team" ? [] : Array.from(pickedSet);
          const owner = assignees[0] || "";
          const support = assignees[1] || "";
          const detail = document.getElementById("f-task-detail").value.trim();
          const sendNotify = document.getElementById("f-send-notify").checked;

          if (!title) {
            const errEl = document.getElementById("form-error");
            errEl.textContent = "Thiếu tên công việc: Vui lòng nhập tiêu đề công việc trước khi lưu.";
            errEl.classList.remove("hidden");
            document.getElementById("f-task-title").focus();
            return;
          }

          pushUndo(existing ? `Đã sửa việc "${title}"` : `Đã giao việc "${title}"`);

          const previousRecipients = existing ? getAssignmentRecipients(existing) : [];
          let savedTask = existing;
          if (existing) {
            const resetProgress = existing.audience !== audience || existing.team !== team;
            Object.assign(existing, {
              title,
              team,
              priority,
              status,
              eventId,
              docUrl,
              audience,
              due,
              assignees,
              owner,
              support,
              detail,
              progress: resetProgress ? {} : existing.progress || {},
            });
          } else {
            const nextNum =
              state.tasks.reduce((mx, item) => {
                const m = /^t(\d+)$/.exec(item.id);
                return m ? Math.max(mx, Number(m[1])) : mx;
              }, 0) + 1;
            savedTask = {
              id: `t${nextNum}`,
              title,
              team,
              priority,
              status,
              eventId,
              docUrl,
              outputUrl: "",
              audience,
              due,
              assignees,
              owner,
              support,
              detail,
              progress: {},
              lastNudgedAt: "",
            };
            state.tasks.unshift(savedTask);
            if (prefillFromMeeting && prefillFromMeeting.actionItem) {
              prefillFromMeeting.actionItem.convertedTaskId = savedTask.id;
            }
          }

          if (existing) syncTaskAssigneesToWorkbook(savedTask);
          const workbook = state.eventWorkbooks?.[savedTask.eventId];
          if (workbook) workbook.planDraft = true;
          const newRecipients = getAssignmentRecipients(savedTask).filter((id) => !previousRecipients.includes(id));
          publishTaskAssignment(state, me, savedTask, newRecipients);
          const waitingForUnlock = Boolean(savedTask.eventId);
          saveState(waitingForUnlock && newRecipients.length
            ? `Đã lưu phân công "${title}". Bấm Gửi thông báo giao việc khi bạn sẵn sàng.`
            : `Đã lưu công việc "${title}"`);
          mDialog.close();
          renderApp();

          if (!waitingForUnlock && sendNotify && newRecipients.length > 0 && window.GDG_FEATURES && window.GDG_FEATURES.openPersonEmailComposerModal) {
            const firstPerson = getPersonById(newRecipients[0]);
            if (firstPerson) {
              window.GDG_FEATURES.openPersonEmailComposerModal(
                { state, esc, openModal, saveState, showToast, formatDateVN, renderApp },
                me,
                firstPerson
              );
            }
          }
        };
      }
    );
  }

  function showMemberTaskModal(me, taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!window.GDG_FEATURES.canSeeTaskEvent(state, task, me)) return;
    if (!task) return;
    const currentStatus = getMemberEffectiveStatus(task, me);
    const memberStatuses = TASK_STATUSES.slice(0, 4);
    const docMeta =
      task.docUrl && window.GDG_DATA.detectGoogleDocKind
        ? window.GDG_DATA.detectGoogleDocKind(task.docUrl)
        : null;

    openModal(
      "Cập nhật tiến độ & Nộp link kết quả",
      `
        <div class="form-stack">
          <div style="padding:12px 14px;border-radius:var(--radius-px);background:#faf6ee;border:1.5px solid var(--ink);">
            <span class="badge ${teamBadgeClass(task.team)}">${esc(task.team)}</span>
            <div style="font-weight:700;font-size:15px;margin-top:6px;">${esc(task.title)}</div>
            ${task.detail ? `<p style="margin:4px 0 0;font-size:13px;color:var(--ink-secondary);">${esc(task.detail)}</p>` : ""}
            ${
              task.docUrl && docMeta
                ? `<div style="margin-top:10px;padding-top:9px;border-top:1px dashed rgba(30,35,45,0.2);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                     <span style="font-size:12px;font-weight:700;">Tài liệu làm việc Admin đính kèm:</span>
                     <a href="${esc(task.docUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-yellow">${esc(docMeta.cta)}</a>
                   </div>`
                : ""
            }
          </div>
          <div class="field">
            <label for="f-member-status">Trạng thái thực hiện của bạn</label>
            <select id="f-member-status">
              ${memberStatuses.map((st) => `<option value="${esc(st)}" ${currentStatus === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label for="f-member-output-url">Link file kết quả bàn giao (Google Docs / Sheets / Slide / Canva — nếu có)</label>
            <input id="f-member-output-url" type="url" value="${esc(task.outputUrl || "")}" placeholder="Dán link Google Docs / Sheets sản phẩm của bạn..." />
          </div>
        </div>
      `,
      "Lưu tiến độ",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const nextStatus = document.getElementById("f-member-status").value;
          const outUrl = (document.getElementById("f-member-output-url").value || "").trim();
          pushUndo(`Đã đổi trạng thái "${task.title}" sang ${nextStatus}`);
          if (outUrl !== (task.outputUrl || "")) {
            task.outputUrl = outUrl;
          }
          if (task.audience === "team" || getTaskAssigneeIds(task).length > 1) {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = nextStatus;
          } else {
            task.status = nextStatus;
          }
          reverseSyncTaskToWorkbook(state, task);
          saveState("Đã cập nhật tiến độ & link bàn giao!");
          mDialog.close();
          renderApp();
        };
      }
    );
  }

  function showAdminEventModal(eventId) {
    const existing = eventId ? state.events.find((ev) => ev.id === eventId) : null;
    const ev = existing
      ? deepClone(existing)
      : { name: "", date: "", endDate: "", status: "Chưa bắt đầu", type: "Key event", phase: "", note: "", url: "", driveFolderUrl: "", lockedForMembers: false };

    openModal(
      existing ? "Cài đặt sự kiện & Kho Drive" : "Thêm sự kiện mới",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-ev-name">Tên sự kiện *</label>
            <input id="f-ev-name" required value="${esc(ev.name)}" placeholder="VD: Workshop Gemini API Gen 6" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-ev-date">Ngày bắt đầu</label>
              <input id="f-ev-date" type="date" value="${esc(ev.date)}" />
            </div>
            <div class="field">
              <label for="f-ev-end">Ngày kết thúc</label>
              <input id="f-ev-end" type="date" value="${esc(ev.endDate)}" min="${esc(ev.date || "")}" />
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-ev-status">Trạng thái</label>
              <select id="f-ev-status">
                ${EVENT_STATUSES.map((st) => `<option value="${esc(st)}" ${ev.status === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-ev-phase">Giai đoạn học kỳ</label>
              <input id="f-ev-phase" value="${esc(ev.phase)}" placeholder="VD: Chuỗi sự kiện Tháng 12" />
            </div>
          </div>
          <div class="field">
            <label for="f-ev-folder">Link Folder Google Drive tổng hợp của sự kiện (tùy chọn)</label>
            <input id="f-ev-folder" type="url" value="${esc(ev.driveFolderUrl || "")}" placeholder="https://drive.google.com/drive/folders/..." />
          </div>
          <div class="field">
            <label for="f-ev-url">Link Masterplan / Google Sheet chính (tùy chọn)</label>
            <input id="f-ev-url" type="url" value="${esc(ev.url)}" placeholder="https://docs.google.com/spreadsheets/d/..." />
          </div>
          <div class="field">
            <label for="f-ev-note">Ghi chú vận hành</label>
            <textarea id="f-ev-note">${esc(ev.note)}</textarea>
          </div>
          <label class="check-line">
            <input id="f-ev-locked" type="checkbox" ${ev.lockedForMembers ? "checked" : ""} />
            <span>Khóa quyền truy cập Mini-Sheet sự kiện này đối với thành viên</span>
          </label>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      "Lưu sự kiện",
      (mForm, mDialog) => {
        const startInp = document.getElementById("f-ev-date");
        const endInp = document.getElementById("f-ev-end");
        [startInp, endInp].forEach((inp) => {
          if (!inp) return;
          inp.addEventListener("click", () => {
            if (inp.showPicker) {
              try { inp.showPicker(); } catch (_e) {}
            }
          });
        });
        startInp.addEventListener("change", () => {
          endInp.min = startInp.value || "";
          if (endInp.value && startInp.value && endInp.value < startInp.value) {
            endInp.value = startInp.value;
          }
        });

        mForm.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("f-ev-name").value.trim();
          const date = startInp.value;
          const endDate = endInp.value || date;
          const status = document.getElementById("f-ev-status").value;
          const phase = document.getElementById("f-ev-phase").value.trim();
          const driveFolderUrl = (document.getElementById("f-ev-folder").value || "").trim();
          const url = (document.getElementById("f-ev-url").value || "").trim();
          const note = document.getElementById("f-ev-note").value.trim();
          const lockedForMembers = document.getElementById("f-ev-locked").checked;
          const errEl = document.getElementById("form-error");

          if (!name) {
            errEl.textContent = "Chưa có tên sự kiện: Vui lòng nhập tên sự kiện trước khi lưu.";
            errEl.classList.remove("hidden");
            document.getElementById("f-ev-name").focus();
            return;
          }
          if (date && endDate && endDate < date) {
            errEl.textContent = "Ngày kết thúc đang sớm hơn ngày bắt đầu: Hãy chọn ngày kết thúc từ ngày bắt đầu trở đi.";
            errEl.classList.remove("hidden");
            endInp.focus();
            return;
          }

          pushUndo(existing ? `Đã cập nhật sự kiện "${name}"` : `Đã thêm sự kiện "${name}"`);
          if (existing) {
            window.GDG_EVENT_PLAN.rescheduleAnniversaryTimeline(state.eventWorkbooks?.[existing.id], existing.id, existing.date, date);
            const justUnlocked = existing.lockedForMembers && !lockedForMembers;
            const workbook = state.eventWorkbooks?.[existing.id];
            if (workbook && (existing.name !== name || existing.date !== date || existing.endDate !== endDate ||
                existing.status !== status || existing.phase !== phase || existing.note !== note)) workbook.planDraft = true;
            Object.assign(existing, { name, date, endDate, status, phase, driveFolderUrl, url, note, lockedForMembers });
            syncEventWorkbooksToTasks(state, null);
            if (justUnlocked) releaseEventAssignments(getCurrentUser(), existing.id);
          } else {
            const newEv = { id: `ev-${Date.now()}`, name, date, endDate, status, type: "Key event", phase, driveFolderUrl, url, note, lockedForMembers };
            state.events.push(newEv);
            const workbook = createDefaultEventWorkbook(newEv);
            if (date && status !== "Hoàn thành") {
              // New dated events start with the full draft instead of the short generic sample.
              workbook.timeline = [];
              workbook.budget = [];
              workbook.checklist = [];
              window.GDG_EVENT_PLAN.applyPlan(newEv, workbook);
            }
            state.eventWorkbooks[newEv.id] = workbook;
          }
          saveState();
          mDialog.close();
          renderApp();
        };
      }
    );
  }

  function showAdminPersonModal(personId) {
    const existing = personId ? state.people.find((p) => p.id === personId) : null;
    const p = existing
      ? deepClone(existing)
      : { name: "", email: "", role: "member", team: "Event", gen: 6, mssv: "", khoa: "K71", active: true };

    openModal(
      existing ? "Phân quyền tài khoản" : "Thêm tài khoản Operation",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-p-name">Họ và tên *</label>
            <input id="f-p-name" required value="${esc(p.name)}" placeholder="VD: Nguyễn Văn A" />
          </div>
          <div class="field">
            <label for="f-p-email">Gmail đăng nhập *</label>
            <input id="f-p-email" type="email" required value="${esc(p.email)}" placeholder="tenban@gmail.com" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-p-team">Mảng</label>
              <select id="f-p-team">
                ${["Event", "HR", "PR", "Inno", "Chung"].map((tm) => `<option value="${tm}" ${p.team === tm ? "selected" : ""}>${tm === "Chung" ? "Tài khoản CLB / Chung" : `Mảng ${tm}`}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-p-role">Vai trò</label>
              <select id="f-p-role">
                <option value="member" ${p.role !== "admin" ? "selected" : ""}>Thành viên</option>
                <option value="admin" ${p.role === "admin" ? "selected" : ""}>Quản trị (Admin)</option>
              </select>
            </div>
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-p-gen">Gen</label>
              <input id="f-p-gen" type="number" value="${esc(p.gen)}" />
            </div>
            <div class="field">
              <label for="f-p-mssv">MSSV</label>
              <input id="f-p-mssv" value="${esc(p.mssv || "")}" />
            </div>
          </div>
          <div style="padding:10px 12px;background:#EEF6FF;border:1.5px dashed #1967D2;border-radius:8px;font-size:12.5px;color:#0E4A9E;">
            Thành viên sẽ bấm <strong>Đăng nhập bằng Google</strong> bằng đúng địa chỉ Gmail ở trên để vào thẳng bàn làm việc (không cần mật khẩu).
          </div>
          <label class="check-line">
            <input id="f-p-active" type="checkbox" ${p.active ? "checked" : ""} />
            <span>Cho phép đăng nhập Google vào hệ thống</span>
          </label>
          <label class="check-line">
            <input id="f-p-edit-sheets" type="checkbox" ${p.canEditSheets !== false ? "checked" : ""} />
            <span>Cho phép chỉnh sửa dữ liệu Sheet mảng & Mini-Sheet</span>
          </label>
          <label class="check-line">
            <input id="f-p-view-events" type="checkbox" ${p.canViewEvents !== false ? "checked" : ""} />
            <span>Cho phép xem Mini-Sheet sự kiện đang mở</span>
          </label>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      "Lưu quyền truy cập",
      (mForm, mDialog) => {
        mForm.onsubmit = async (e) => {
          e.preventDefault();
          const name = document.getElementById("f-p-name").value.trim();
          const email = document.getElementById("f-p-email").value.trim().toLowerCase();
          const err = document.getElementById("form-error");

          if (!name || !email || !email.includes("@")) {
            err.textContent = "Thông tin chưa hợp lệ: Hãy nhập đầy đủ Họ tên và địa chỉ Gmail Google đúng định dạng.";
            err.classList.remove("hidden");
            return;
          }

          const duplicate = state.people.find(
            (item) => item.id !== (existing && existing.id) && (item.email || "").toLowerCase() === email
          );
          if (duplicate) {
            err.textContent = `Gmail ${email} đã được gắn cho ${duplicate.name}.`;
            err.classList.remove("hidden");
            return;
          }

          pushUndo(existing ? `Đã cập nhật quyền của ${name}` : `Đã cấp quyền Google cho ${name}`);

          const previousEmail = existing ? existing.email : "";
          const payload = {
            name,
            email,
            emailPending: false,
            team: document.getElementById("f-p-team").value,
            role: document.getElementById("f-p-role").value,
            gen: Number(document.getElementById("f-p-gen").value) || 6,
            mssv: document.getElementById("f-p-mssv").value.trim(),
            active: document.getElementById("f-p-active").checked,
            canEditSheets: document.getElementById("f-p-edit-sheets").checked,
            canViewEvents: document.getElementById("f-p-view-events").checked,
          };

          let savedPerson = existing;
          if (existing) {
            Object.assign(existing, payload);
          } else {
            savedPerson = {
              id: `OP-${Date.now().toString().slice(-4)}`,
              title: payload.role === "admin" ? "Quản trị Operation" : `Thành viên ${payload.team} · Gen ${payload.gen}`,
              khoa: "K71",
              ...payload,
            };
            state.people.push(savedPerson);
          }
          saveState();
          if (window.GDG_CLOUD && window.GDG_CLOUD.syncMemberAllowlist) {
            await window.GDG_CLOUD.syncMemberAllowlist(savedPerson, previousEmail);
          }
          mDialog.close();
          showToast(existing ? `Đã cập nhật quyền Google cho ${name}` : `Đã cấp quyền đăng nhập Google cho ${email}!`);
          renderApp();
        };
      }
    );
  }

  // ---------- 1-Click Club Data Backup (.json) & Restore ----------
  function exportClubBackupJson() {
    const me = getCurrentUser();
    if (!me || me.role !== "admin") return;
    const stamp = todayIsoVN();
    const payload = {
      exportedAt: new Date().toISOString(),
      club: "GDG on Campus HUST · Operation",
      version: "v22",
      data: deepClone(state),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gdg-hust-operation-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast("Đã tải bản sao lưu toàn bộ dữ liệu CLB (.json)");
  }

  function importClubBackupJson(file) {
    const me = getCurrentUser();
    if (!me || me.role !== "admin" || !file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const incoming = parsed && parsed.data && Array.isArray(parsed.data.people) ? parsed.data : parsed;
        if (!incoming || !Array.isArray(incoming.people) || !Array.isArray(incoming.events)) {
          showToast("File sao lưu không đúng định dạng GDG-HUST Operation");
          return;
        }
        pushUndo("Đã khôi phục dữ liệu từ bản sao lưu");
        state = Object.assign(createSeedState(), incoming);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_e) {}
        if (window.GDG_CLOUD && window.GDG_CLOUD.pushState) {
          window.GDG_CLOUD.pushState(state, me.id, true);
        }
        if (window.GDG_CLOUD && window.GDG_CLOUD.syncAllAllowlist) {
          window.GDG_CLOUD.syncAllAllowlist(state.people);
        }
        showToast("Đã khôi phục & đồng bộ bản sao lưu lên Cloud!");
        renderApp();
      } catch (_err) {
        showToast("Không đọc được file JSON, vui lòng kiểm tra lại file");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  // Heuristic #5: Confirm Destructive Reset + Allow Undo!
  function confirmResetDemoData() {
    openModal(
      "Khôi phục dữ liệu mẫu ban đầu?",
      `
        <div class="form-stack">
          <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">
            Toàn bộ chỉnh sửa hiện tại trên trình duyệt sẽ quay về trạng thái gốc của học kỳ. Bạn vẫn có thể bấm <strong>Hoàn tác</strong> ngay sau khi khôi phục nếu đổi ý.
          </p>
        </div>
      `,
      "Khôi phục dữ liệu gốc",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          pushUndo("Đã khôi phục dữ liệu gốc");
          state = createSeedState();
          saveState();
          mDialog.close();
          renderApp();
        };
      }
    );
  }

  // ---------- Delegated Interactive Bindings ----------
  function bindActionButtons(me) {
    document.querySelectorAll(".js-open-guide").forEach((btn) => {
      btn.onclick = () => showHelpGuideModal(me);
    });

    document.querySelectorAll(".js-open-corkboard").forEach((btn) => {
      btn.onclick = () => {
        if (window.GDG_OFFICE && typeof window.GDG_OFFICE.openCorkboard === "function") {
          window.GDG_OFFICE.openCorkboard();
        }
      };
    });

    document.querySelectorAll(".js-add-task").forEach((btn) => {
      btn.onclick = () => showAdminTaskModal(me, null, btn.dataset.defaultTeam || "HR");
    });

    document.querySelectorAll(".js-edit-task").forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest(".js-nudge-task, .js-delete-task, select, a")) return;
        if (me.role === "admin") showAdminTaskModal(me, el.dataset.taskId);
        else showMemberTaskModal(me, el.dataset.taskId);
      };
      el.onkeydown = (e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".js-nudge-task, .js-delete-task, select, a")) {
          e.preventDefault();
          if (me.role === "admin") showAdminTaskModal(me, el.dataset.taskId);
          else showMemberTaskModal(me, el.dataset.taskId);
        }
      };
    });

    document.querySelectorAll(".js-delete-task").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (me.role !== "admin") return;
        const tid = btn.dataset.taskId;
        if (deleteTasksByIds([tid]) > 0) {
          renderApp();
        }
      };
    });

    document.querySelectorAll(".js-nudge-task").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const task = state.tasks.find((t) => t.id === btn.dataset.taskId);
        if (!task) return;
        const dispatchInfo = dispatchTaskNotification(me, task, true);
        if (dispatchInfo) {
          renderNotificationsPopover(me);
          showEmailDispatchModal(dispatchInfo);
        } else {
          showToast("Công việc chưa có người phụ trách để gửi nhắc");
        }
      };
    });

    document.querySelectorAll(".js-add-event").forEach((btn) => {
      btn.onclick = () => showAdminEventModal(null);
    });

    document.querySelectorAll(".js-edit-event").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        showAdminEventModal(btn.dataset.eventId);
      };
    });

    document.querySelectorAll(".js-edit-person").forEach((el) => {
      el.onclick = () => showAdminPersonModal(el.dataset.personId);
      el.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showAdminPersonModal(el.dataset.personId);
        }
      };
    });
  }

  function buildSheetContext(me) {
    return {
      state,
      me,
      esc,
      normText,
      formatDateVN,
      formatRangeVN,
      badgeClass,
      saveState,
      pushUndo,
      showToast,
      openModal,
      renderApp,
      bindActionButtons,
      confirmEventPlan: (eventId) => {
        const event = state.events.find((item) => item.id === eventId);
        const workbook = state.eventWorkbooks?.[eventId];
        if (me.role !== "admin" || !event || !workbook || event.status === "Hủy") return;
        syncEventWorkbooksToTasks(state, null);
        workbook.planDraft = false;
        workbook.planPublishedAt = new Date().toISOString();
        saveState(event.lockedForMembers
          ? "Đã xác nhận kế hoạch. Masterplan sẽ cập nhật khi Event mở khóa."
          : "Đã xác nhận kế hoạch. Masterplan sẽ cập nhật ở lượt đồng bộ tiếp theo.");
        renderApp();
      },
      sendEventAssignments: (eventId) => {
        const event = state.events.find((item) => item.id === eventId);
        if (me.role !== "admin" || !event || event.status === "Hủy") return;
        syncEventWorkbooksToTasks(state, null);
        const previouslyAssigned = new Map();
        for (const note of state.notifications) {
          if (!note.taskId || !note.recipientId || (note.kind && note.kind !== "assignment")) continue;
          if (!previouslyAssigned.has(note.taskId)) previouslyAssigned.set(note.taskId, new Set());
          previouslyAssigned.get(note.taskId).add(note.recipientId);
        }
        for (const task of state.tasks) {
          if (task.eventId !== eventId || !isOpenTask(task)) continue;
          const recipients = getAssignmentRecipients(task).filter((id) =>
            !previouslyAssigned.get(task.id)?.has(id) && !task.assignedDateByPerson?.[id] && !task.pendingAssignments?.[id]);
          publishTaskAssignment(state, me, task, recipients);
        }
        const { sent, held } = releaseEventAssignments(me, eventId, true);
        saveState(held ? `Đã xếp ${held} lượt giao việc, sẽ gửi khi mở khóa Event.` :
          sent ? `Đã gửi ${sent} thông báo giao việc.` : "Chưa có phân công mới cần gửi.");
        renderApp();
      },
      syncEventWorkbook: (notifyNewAssignees) => {
        syncEventWorkbooksToTasks(state, notifyNewAssignees ? me : null);
        renderNotificationsPopover(me);
      },
      openTaskModalFromAction: (meeting, actionItem) => {
        showAdminTaskModal(me, null, actionItem.team || "PR", { meeting, actionItem });
      },
      openTaskModalFromDoc: (evObj, docItem) => {
        const tm = docItem && ["Event", "HR", "PR", "Inno"].includes(docItem.team) ? docItem.team : "Event";
        showAdminTaskModal(me, null, tm, null, "", { ev: evObj, doc: docItem });
      },
    };
  }

  // ---------- Multi-Account Instant Switcher Page (`#switch` — Admin Only) ----------
  const switchFilterState = { team: "all", query: "" };

  function renderAccountSwitcherPage(me) {
    const appEl = document.getElementById("app");
    const allActive = (state.people || []).filter((p) => p && p.active);

    const groups = [
      { id: "all", label: `Tất cả (${allActive.length})` },
      { id: "Inno", label: "Inno · BĐH" },
      { id: "Event", label: "Mảng Event" },
      { id: "HR", label: "Mảng HR" },
      { id: "PR", label: "Mảng PR" },
      { id: "special", label: "Tester & TK CLB" },
    ];

    appEl.innerHTML = `
      <div class="page-bar px-page-banner">
        <div class="px-banner-title-row">
          <img src="assets/club/computer.png" alt="" class="px-art" style="height:34px;width:auto;" />
          <h1 class="page-title">Đăng Nhập &amp; Chuyển Nhanh Tất Cả Tài Khoản (${allActive.length})</h1>
        </div>
        <a href="#home" class="btn btn-subtle btn-sm">← Về Tổng quan</a>
      </div>

      <div class="filter-bar">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
          <div class="search-field">
            <span class="search-field-icon">${ICONS.search}</span>
            <input id="sw-acc-search" type="search" value="${esc(switchFilterState.query)}" placeholder="Tìm tên hoặc Gmail..." />
          </div>
          <div class="segmented">
            ${groups
              .map(
                (g) =>
                  `<button type="button" class="seg-btn js-sw-grp ${switchFilterState.team === g.id ? "is-active" : ""}" data-grp="${g.id}">${esc(g.label)}</button>`
              )
              .join("")}
          </div>
        </div>
      </div>

      <div id="sw-accounts-grid" class="sw-accounts-grid"></div>
    `;

    function drawSwitchCards() {
      const q = normText(switchFilterState.query.trim());
      const gridEl = document.getElementById("sw-accounts-grid");
      if (!gridEl) return;

      const filtered = allActive.filter((p) => {
        if (switchFilterState.team === "special") {
          if (!p.isTester && !p.isClubAccount) return false;
        } else if (switchFilterState.team !== "all") {
          if (p.isTester || p.isClubAccount || p.team !== switchFilterState.team) return false;
        }
        if (q) {
          const hay = [p.name, p.email, p.team, p.title, p.id].map(normText).join(" ");
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      gridEl.innerHTML = filtered
        .map((p) => {
          const isCurrent = p.id === me.id;
          const avatarBg =
            p.role === "admin"
              ? "var(--g-yellow-card)"
              : p.team === "HR"
              ? "var(--g-green-card)"
              : p.team === "PR"
              ? "var(--g-red-card)"
              : "var(--g-blue-card)";
          const roleBadge =
            p.role === "admin"
              ? "Admin · BĐH"
              : p.isTester
              ? "Tester · Xem 4 mảng"
              : p.isClubAccount
              ? "Tài khoản chung CLB"
              : `Mảng ${p.team} · Gen ${p.gen}`;
          const openCnt =
            p.role === "admin" || p.isClubAccount
              ? 0
              : (state.tasks || []).filter((t) => isOpenTask(t) && isAssignedTo(t, p)).length;

          return `
            <article class="sw-acc-card ${isCurrent ? "is-current-acc" : ""}">
              <div class="sw-acc-top">
                <span class="avatar-px sw-acc-avatar" style="background:${avatarBg};">${esc(getInitials(p.name))}</span>
                <div class="sw-acc-info">
                  <div class="sw-acc-name-row">
                    <strong>${esc(p.name)}</strong>
                    ${isCurrent ? `<span class="badge badge-green">Đang dùng</span>` : ""}
                  </div>
                  <div class="sw-acc-mail">${esc(p.email || p.id)}</div>
                  <div class="sw-acc-tags">
                    <span class="badge ${p.role === "admin" ? "badge-yellow" : teamBadgeClass(p.team)}">${esc(roleBadge)}</span>
                    ${p.role !== "admin" && !p.isClubAccount ? `<span class="badge badge-neutral">${openCnt} việc cần làm</span>` : ""}
                  </div>
                </div>
              </div>

              <div class="sw-acc-actions">
                <button
                  type="button"
                  class="btn ${isCurrent ? "btn-subtle" : "btn-primary"} btn-sm js-do-switch-acc"
                  data-pid="${esc(p.id)}"
                  data-dest="#home"
                >
                  <span>${isCurrent ? "Vào Tổng quan →" : "Đăng nhập →"}</span>
                </button>
                ${
                  p.role !== "admin"
                    ? `<button
                         type="button"
                         class="btn btn-yellow btn-sm js-do-switch-acc"
                         data-pid="${esc(p.id)}"
                         data-dest="#mine"
                       >
                         <span>Xem Việc của tôi</span>
                       </button>`
                    : ""
                }
              </div>
            </article>
          `;
        })
        .join("");

      gridEl.querySelectorAll(".js-do-switch-acc").forEach((btn) => {
        btn.addEventListener("click", () => {
          switchActiveAccount(btn.dataset.pid, btn.dataset.dest || "#home");
        });
      });
    }

    const sInp = document.getElementById("sw-acc-search");
    if (sInp) {
      sInp.addEventListener("input", () => {
        switchFilterState.query = sInp.value;
        drawSwitchCards();
      });
    }
    appEl.querySelectorAll(".js-sw-grp").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchFilterState.team = btn.dataset.grp;
        appEl.querySelectorAll(".js-sw-grp").forEach((b) => b.classList.toggle("is-active", b === btn));
        drawSwitchCards();
      });
    });

    drawSwitchCards();
  }

  // ---------- Main Router & Bootstrap ----------
  function renderApp() {
    normalizeInnoProfiles(state);
    syncEventWorkbooksToTasks(state, null);
    renderSoundToggleBtn();
    const me = getCurrentUser();
    if (!me) {
      renderLoginView();
      return;
    }

    const parsed = parseRoute(me);
    if (parsed.route !== "home") window.GDG_OFFICE?.leaveOfficeForWork(me, state);
    if (parsed.route === "mine" && parsed.sub === "soon") {
      filters.route = "mine";
      filters.taskStatus = "soon";
    } else if (filters.route !== parsed.route) {
      filters.route = parsed.route;
      filters.taskQuery = "";
      filters.taskStatus = "all";
      filters.taskTeam = "all";
      filters.taskScope = "all";
    }

    renderHeader(me, parsed.route);

    if (parsed.route === "home") renderHomeView(me);
    else if (parsed.route === "switch") renderAccountSwitcherPage(me);
    else if (parsed.route === "event") SHEETS.renderEventWorkspace(buildSheetContext(me), parsed.eventId, parsed.eventTab);
    else if (parsed.route === "events") renderEventsPage(me);
    else if (parsed.route === "people") {
      if (parsed.sub === "birthdays") filters.peopleTab = "birthdays";
      renderPeoplePage(me);
    }
    else if (parsed.route === "fund") window.GDG_FUND_ADMIN.render({
      state, me, esc, formatDate: formatDateVN, badgeClass, mount: document.getElementById("app"),
    });
    else if (parsed.route === "analytics" && window.GDG_SQL_ANALYTICS) window.GDG_SQL_ANALYTICS.render({
      state, me, esc, mount: document.getElementById("app"), showToast,
    });
    else renderTaskOrDeptPage(me, parsed.route);

    // Birthday reminder: at most once a day per browser, as soon as the birthday list has synced.
    if (window.GDG_BIRTHDAYS) window.GDG_BIRTHDAYS.maybeRemind({ state, me, showToast });

    // Auto-open Step-by-Step Onboarding Guide on the very first login of each account!
    const guideSeenKey = `gdg_guide_seen_v34_${me.id}`;
    let hasSeenGuide = false;
    try {
      hasSeenGuide = !!localStorage.getItem(guideSeenKey);
    } catch (_err) {
      hasSeenGuide = true;
    }
    if (!hasSeenGuide && parsed.route !== "home") {
      try {
        localStorage.setItem(guideSeenKey, "1");
      } catch (_err) {
        // ignore storage quota errors
      }
      setTimeout(() => {
        if (getCurrentUser() && modal && !modal.open) {
          showHelpGuideModal(me, { isFirstVisit: true });
        }
      }, 220);
    }
  }

  // Static Header Icons & Global Listeners
  renderSoundToggleBtn();
  const soundToggleBtnEl = document.getElementById("sound-toggle-btn");
  if (soundToggleBtnEl) {
    soundToggleBtnEl.addEventListener("click", () => {
      const nextMuted = !isSoundMuted();
      try {
        localStorage.setItem(SOUND_MUTE_KEY, nextMuted ? "1" : "0");
      } catch (_e) {}
      renderSoundToggleBtn();
      if (!nextMuted) {
        ensureGentleAudioContext();
        playGentleTing("chat");
        showToast("Đã bật tiếng 'ting' thông báo tin nhắn & nhắc việc!");
      } else {
        showToast("Đã tắt tiếng thông báo");
      }
    });
  }

  document.getElementById("help-btn").innerHTML = `${ICONS.help}<span class="help-btn-lbl">Hướng dẫn</span>`;
  document.getElementById("mobile-menu-btn").innerHTML = ICONS.menu;

  const accSwitchBtnEl = document.getElementById("account-switch-btn");
  if (accSwitchBtnEl) {
    accSwitchBtnEl.addEventListener("click", () => {
      const curHash = (window.location.hash || "").replace(/^#/, "");
      window.location.hash = curHash === "switch" || curHash === "accounts" ? "#home" : "#switch";
      renderApp();
    });
  }

  document.getElementById("help-btn").addEventListener("click", () => showHelpGuideModal(getCurrentUser()));
  document.getElementById("footer-help-btn").addEventListener("click", () => showHelpGuideModal(getCurrentUser()));

  document.getElementById("mobile-menu-btn").addEventListener("click", () => {
    mobileMenuOpen = !mobileMenuOpen;
    document.getElementById("mobile-drawer").classList.toggle("hidden", !mobileMenuOpen);
    document.getElementById("mobile-menu-btn").setAttribute("aria-expanded", mobileMenuOpen ? "true" : "false");
  });

  document.getElementById("notif-bell-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    profileOpen = false;
    document.getElementById("profile-popover").classList.add("hidden");
    document.getElementById("profile-menu-btn").setAttribute("aria-expanded", "false");
    const envRoot = document.getElementById("envelope-overlay-root");
    if (envRoot && !envRoot.classList.contains("hidden")) {
      closeEnvelopeMailOverlay();
    } else {
      openEnvelopeMailOverlay(getCurrentUser());
    }
  });

  document.getElementById("profile-menu-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    profileOpen = !profileOpen;
    notifOpen = false;
    document.getElementById("notif-popover").classList.add("hidden");
    document.getElementById("notif-bell-btn").setAttribute("aria-expanded", "false");
    document.getElementById("profile-popover").classList.toggle("hidden", !profileOpen);
    document.getElementById("profile-menu-btn").setAttribute("aria-expanded", profileOpen ? "true" : "false");
  });

  document.addEventListener("click", (e) => {
    if (notifOpen && !e.target.closest(".notif-wrap")) {
      notifOpen = false;
      document.getElementById("notif-popover").classList.add("hidden");
      document.getElementById("notif-bell-btn").setAttribute("aria-expanded", "false");
    }
    if (profileOpen && !e.target.closest(".profile-wrap")) {
      profileOpen = false;
      document.getElementById("profile-popover").classList.add("hidden");
      document.getElementById("profile-menu-btn").setAttribute("aria-expanded", "false");
    }
  });

  // Heuristic #3 & #7: Global Keyboard Shortcuts (/, N, Ctrl+Z, ?, Esc)
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const inEditable = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);

    if (e.key === "Escape") {
      closeEnvelopeMailOverlay();
      if (notifOpen || profileOpen || mobileMenuOpen) {
        notifOpen = false;
        profileOpen = false;
        mobileMenuOpen = false;
        document.getElementById("notif-popover").classList.add("hidden");
        document.getElementById("profile-popover").classList.add("hidden");
        document.getElementById("mobile-drawer").classList.add("hidden");
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !inEditable) {
      e.preventDefault();
      performUndo();
      return;
    }

    if (inEditable || modal.open) return;

    if (e.key === "/") {
      const searchEl = document.querySelector("#app input[type='search']");
      if (searchEl) {
        e.preventDefault();
        searchEl.focus();
      }
    } else if (e.key === "?") {
      e.preventDefault();
      showHelpGuideModal(getCurrentUser());
    } else if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const primaryAdd =
        document.getElementById("ev-primary-add") ||
        document.getElementById("hr-add-col") ||
        document.getElementById("pr-add-partner") ||
        document.getElementById("add-meeting-btn") ||
        document.getElementById("add-op-member-btn") ||
        document.querySelector("#app .js-add-event") ||
        document.querySelector("#app .js-add-task");
      if (primaryAdd) {
        e.preventDefault();
        primaryAdd.click();
      }
    }
  });

  const footerBkpBtn = document.getElementById("footer-backup-btn");
  if (footerBkpBtn) footerBkpBtn.addEventListener("click", exportClubBackupJson);

  const footerRstBtn = document.getElementById("footer-restore-btn");
  const backupFileInp = document.getElementById("backup-file-input");
  if (footerRstBtn && backupFileInp) {
    footerRstBtn.addEventListener("click", () => backupFileInp.click());
  }
  if (backupFileInp) {
    backupFileInp.addEventListener("change", (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (f) importClubBackupJson(f);
      backupFileInp.value = "";
    });
  }

  // ---------- Real-Time Cloud Sync Wiring (Google Firebase Firestore Vault) ----------
  let knownUnreadCount = -1;
  // A press anywhere on the page blocks remote re-renders until its click has landed:
  // re-rendering between pointerdown and click replaced the button under the cursor,
  // so the first click was lost and people had to click twice.
  let sheetPointerId = null;
  let remoteRenderPending = false;
  function isUserEditing() {
    const activeEl = document.activeElement;
    const tag = (activeEl && activeEl.tagName) || "";
    return sheetPointerId !== null || Boolean(window.GDG_SHEETS_CORE?.isSheetPopoverOpen()) ||
      tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" ||
      Boolean(activeEl && activeEl.isContentEditable) || Boolean(modal && modal.open);
  }
  function renderPendingRemoteUpdate() {
    if (!remoteRenderPending || isUserEditing()) return;
    remoteRenderPending = false;
    if (getCurrentUser()) renderApp();
  }
  function flushSheetUpdatesAfterInteraction() {
    setTimeout(() => {
      window.GDG_CLOUD?.flushDeferredSlices();
      renderPendingRemoteUpdate();
    }, 0);
  }
  const sheetApp = document.getElementById("app");
  sheetApp.addEventListener("focusout", flushSheetUpdatesAfterInteraction);
  window.addEventListener("pointerdown", (event) => {
    if (event.isPrimary !== false) sheetPointerId = event.pointerId;
  }, true);
  function clearSheetPointer(event) {
    if (event.pointerId !== sheetPointerId) return;
    setTimeout(() => {
      if (event.pointerId !== sheetPointerId) return;
      sheetPointerId = null;
      window.GDG_CLOUD?.flushDeferredSlices();
      renderPendingRemoteUpdate();
    }, 0);
  }
  window.addEventListener("pointerup", clearSheetPointer, true);
  window.addEventListener("pointercancel", clearSheetPointer, true);
  window.addEventListener("blur", () => {
    sheetPointerId = null;
    flushSheetUpdatesAfterInteraction();
  });
  document.addEventListener("gdg:sheet-popover-closed", flushSheetUpdatesAfterInteraction);
  modal.addEventListener("close", flushSheetUpdatesAfterInteraction);

  if (window.GDG_CLOUD && window.GDG_CLOUD.registerAppHooks) {
    window.GDG_CLOUD.registerAppHooks({
      getState: () => state,
      isEditingSheet: () => Boolean(sheetPointerId !== null || window.GDG_SHEETS_CORE?.isSheetPopoverOpen() ||
        document.activeElement?.matches("#app input, #app textarea, #app select, #app [contenteditable=true]") || modal?.open),
      onTableSyncError: () => flashSyncStatus("Chưa đồng bộ bảng. Bản nhập còn trên máy."),
      getCurrentUserId: () => {
        const u = getCurrentUser();
        return u ? u.id : "seed";
      },
      // The member whose Google/email account is signed in (differs from getCurrentUser while
      // an admin uses "Đổi TK" to view the web as someone else).
      getRealUserId: () => {
        const real = getRealSignedInPerson();
        return real ? real.id : "";
      },
      getRealUserName: () => {
        const real = getRealSignedInPerson();
        return real ? real.name : "";
      },
      onRemoteSlice: (sliceId, parsed) => {
        if (!parsed) return;
        if (sliceId === "meta") {
          if (parsed.accessControl) state.accessControl = parsed.accessControl;
          if (parsed.personalNotes) state.personalNotes = parsed.personalNotes;
          if (parsed.officeMoods) state.officeMoods = parsed.officeMoods;
          if (parsed.userPrefs) state.userPrefs = parsed.userPrefs;
          if (parsed.gameLeaderboard) state.gameLeaderboard = parsed.gameLeaderboard;
          state.prResources = parsed.prResources || {};
          if (parsed.adminLinks) {
            state.adminLinks = { ...parsed.adminLinks };
            delete state.adminLinks.dailyChatLog;
          }
        } else if (sliceId === "people" && Array.isArray(parsed)) {
          state.people = parsed;
        } else if (sliceId === "clubRoster" && Array.isArray(parsed)) {
          state.clubRoster = parsed;
        } else {
          state[sliceId] = parsed;
        }
      },
      onSessionRestored: (restoredEmail) => {
        const found = findAccountByEmail(restoredEmail);
        if (found && found.active) {
          const isRootOrAdmin =
            found.role === "admin" ||
            (window.GDG_CLOUD && typeof window.GDG_CLOUD.isRootOwnerSession === "function" && window.GDG_CLOUD.isRootOwnerSession());
          if (isRootOrAdmin) {
            sessionStorage.setItem(ADMIN_MASTER_KEY, "1");
          }
          const switchedId = isRootOrAdmin ? sessionStorage.getItem(ADMIN_SWITCH_ID_KEY) : "";
          const switchedPerson = switchedId ? getPersonById(switchedId) : null;
          const activeUser = switchedPerson && switchedPerson.active ? switchedPerson : found;
          sessionStorage.setItem(STORAGE_KEY, activeUser.id);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          } catch (_e) {}
          knownUnreadCount = getMyNotifications(activeUser).filter((n) => !n.read).length;
          flashSyncStatus("Đồng bộ Live");
          renderApp();
        }
      },
      onGoogleAuthRejected: (rejectedEmail) => {
        const errBox = document.getElementById("login-error");
        if (errBox) {
          errBox.textContent = `Tài khoản Google "${rejectedEmail}" chưa được Admin cấp quyền vào Ban Operation.`;
          errBox.classList.remove("hidden");
        } else {
          showToast(`Gmail "${rejectedEmail}" chưa có quyền truy cập Ban Operation.`);
        }
      },
      onAfterRemoteBatch: (changedSlices) => {
        const onlyNotifications = changedSlices.every((slice) => slice === "notifications");
        if (!onlyNotifications && (changedSlices.includes("eventWorkbooks") || changedSlices.includes("prPartners") ||
          changedSlices.includes("events") || changedSlices.includes("tasks") || changedSlices.includes("people"))) {
          syncEventWorkbooksToTasks(state, null);
        }
        const me = getCurrentUser();
        if (me) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          } catch (_e) {}
        }
        flashSyncStatus("Đồng bộ Live");
        if (!me) return;

        const parsedRoute = parseRoute(me);
        renderHeader(me, parsedRoute.route);

        if (changedSlices.includes("notifications")) {
          const unreadList = getMyNotifications(me).filter((n) => !n.read);
          const unreadNow = unreadList.length;
          if (knownUnreadCount >= 0 && unreadNow > knownUnreadCount) {
            playGentleTing("mail");
            const newest = unreadList[0];
            if (newest && newest.kind === "support_needed") {
              showToast(`⚠ ${newest.senderName || "Thành viên"} vừa gửi yêu cầu CẦN HỖ TRỢ trong Hộp thư Web!`);
            } else if (newest && newest.kind === "support_reply") {
              showToast(`💬 ${newest.senderTitle || "Admin"} đã giải đáp hỗ trợ bạn — mở Hộp thư Web để xem!`);
            } else {
              showToast("Bạn vừa nhận được thư mới trong Hộp thư Web!");
            }
          }
          knownUnreadCount = unreadNow;
        }

        const activeEl = document.activeElement;
        const activeTag = (activeEl && activeEl.tagName) || "";
        const isTyping =
          activeTag === "INPUT" ||
          activeTag === "TEXTAREA" ||
          activeTag === "SELECT" ||
          Boolean(activeEl && activeEl.isContentEditable) ||
          Boolean(modal && modal.open);

        if (parsedRoute.route === "home" && document.getElementById("px-office-canvas")) {
          if (window.GDG_OFFICE && window.GDG_OFFICE.notifyCloudLiveUpdate) {
            window.GDG_OFFICE.notifyCloudLiveUpdate([]);
          }
        } else if (!(onlyNotifications && parsedRoute.route === "event" && parsedRoute.eventTab && parsedRoute.eventTab !== "overview")) {
          if (!isTyping && sheetPointerId === null && !window.GDG_SHEETS_CORE?.isSheetPopoverOpen()) {
            remoteRenderPending = false;
            renderApp();
          } else {
            // Show the new data as soon as the user finishes typing / clicking.
            remoteRenderPending = true;
          }
        }
      },
      onPresenceSnapshot: (_peers, freshChats) => {
        const me = getCurrentUser();
        if (me && Array.isArray(freshChats) && freshChats.length > 0) {
          const incomingForMe = freshChats.filter(
            (p) =>
              p &&
              p.personId &&
              p.personId !== me.id &&
              p.chatText &&
              (!p.chatToId || p.chatToId === me.id)
          );
          if (incomingForMe.length > 0) {
            for (const peer of incomingForMe) {
              window.GDG_FEATURES.recordSessionChat(me.id, {
                id: peer.chatId,
                ts: peer.lastSeen,
                fromId: peer.personId,
                fromName: peer.chatFromName || getShortName(getPersonName(peer.personId)),
                toId: peer.chatToId,
                text: peer.chatText,
              });
            }
            playGentleTing("chat");
            const curRoute = parseRoute(me).route;
            const latest = incomingForMe[incomingForMe.length - 1];
            if (curRoute !== "home" || document.hidden) {
              const senderLabel =
                latest.chatFromName || getShortName(getPersonName(latest.personId)) || "Thành viên";
              showToast(
                `${senderLabel} vừa nhắn${latest.chatToId ? " riêng" : ""}: "${latest.chatText}"`
              );
            }
          }
        }
        if (window.GDG_OFFICE && window.GDG_OFFICE.notifyCloudLiveUpdate) {
          window.GDG_OFFICE.notifyCloudLiveUpdate(freshChats || []);
        }
      },
      onVoiceStateChange: (voiceState) => {
        if (window.GDG_OFFICE && window.GDG_OFFICE.notifyVoiceUpdate) {
          window.GDG_OFFICE.notifyVoiceUpdate(voiceState);
        }
        const blocked = Boolean(voiceState && voiceState.needsAudioUnlock);
        if (blocked && !audioUnlockToastShown) {
          showToast("Có người đang nói trong Office — bấm vào bất kỳ đâu trên trang để nghe.");
        }
        audioUnlockToastShown = blocked;
        announceDailyUsage(voiceState && voiceState.dailyUsage);
      },
      onDailyLimit: (_usage, hadMic) => {
        const me = getCurrentUser();
        if (me && me.role === "admin") {
          showToast("Đã hết phút miễn phí Daily tháng này — mic đã tắt và web chuyển sang kết nối trực tiếp, không mất tiền. Bấm mic lại để nói tiếp.");
        } else if (hadMic) {
          showToast("Đường truyền họp vừa được đổi nên mic đã tắt — bấm Bật mic lại để nói tiếp nhé.");
        }
      },
      onCloudConnected: () => {
        const me = getCurrentUser();
        if (me) {
          knownUnreadCount = getMyNotifications(me).filter((n) => !n.read).length;
          flashSyncStatus("Đồng bộ Live");
        }
      },
    });
  }

  let audioUnlockToastShown = false;
  let lastDailyUsageLevel = "";

  // Warn admins (on any page) when the club's free Daily minutes are running out or used up.
  function announceDailyUsage(u) {
    if (!u || !u.loaded || !u.configured || u.level === lastDailyUsageLevel) return;
    lastDailyUsageLevel = u.level;
    const me = getCurrentUser();
    if (!me || me.role !== "admin") return;
    const n = (v) => Number(v || 0).toLocaleString("vi-VN");
    if (u.level === "warn") {
      showToast(`Daily đã dùng ${n(u.minutes)}/${n(u.free)} phút miễn phí tháng này. Đến ${n(u.stopAt)} phút web tự dừng Daily để không mất tiền.`);
    } else if (u.level === "stopped") {
      showToast("Đã hết phút miễn phí Daily tháng này: web đã dừng Daily, họp bằng kết nối trực tiếp nên không mất tiền. Xem 📶 trong Office.");
    }
  }
  document.addEventListener(
    "pointerdown",
    () => {
      ensureGentleAudioContext();
      if (window.GDG_CLOUD && window.GDG_CLOUD.unlockBlockedAudio) {
        window.GDG_CLOUD.unlockBlockedAudio();
      }
    },
    { passive: true }
  );
  // Any key press is also a user gesture: let it unlock Office meeting audio too.
  document.addEventListener("keydown", () => window.GDG_CLOUD?.unlockBlockedAudio?.(), { passive: true });


  window.addEventListener("hashchange", renderApp);
  renderApp();
})();

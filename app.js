(function () {
  "use strict";

  const DATA = window.GDG_DATA;
  const ART = window.GDG_ART;
  const SHEETS = window.GDG_SHEETS;

  const {
    ROADMAP_URL,
    MEMBER_SHEET_URL,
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

  const STORAGE_KEY = "gdg-hust-ope-v7";
  const AUTH_SALT = "gdg-hust-ope-2026:";
  const IS_LOCAL_DEV =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const SHEET_URL_RE = /^https:\/\/docs\.google\.com\/spreadsheets\/d\//;

  // Salted SHA-256 password hashing (Web Crypto + pure-JS fallback)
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
    if (!iso) return "Chưa có";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatRangeVN(startIso, endIso) {
    if (!startIso) return "Chưa chốt ngày";
    if (!endIso || endIso === startIso) return formatDateVN(startIso);
    return `${formatDateVN(startIso)} – ${formatDateVN(endIso)}`;
  }

  function getInitials(fullName) {
    const words = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "GD";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[words.length - 2].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  }

  function statusTone(status) {
    switch (status) {
      case "Hoàn thành":
      case "Đã xác nhận":
        return "pill-green";
      case "Đang làm":
      case "Đang chuẩn bị":
      case "Theo kế hoạch":
        return "pill-blue";
      case "Bị chặn":
      case "Hủy":
      case "Từ chối":
        return "pill-red";
      case "Chờ chốt ngày":
      case "Dự kiến":
      case "Tạm dừng":
      case "Đang trao đổi":
        return "pill-yellow";
      default:
        return "pill-neutral";
    }
  }

  function priorityTone(priority) {
    if (priority === "Cao") return "pill-red";
    if (priority === "Thấp") return "pill-neutral";
    return "pill-yellow";
  }

  function teamPillClass(teamCode) {
    if (teamCode === "HR") return "pill-green";
    if (teamCode === "PR") return "pill-red";
    if (teamCode === "Event") return "pill-blue";
    return "pill-neutral";
  }

  // ---------- Persistence ----------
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
      settings: {
        googleClientId: "",
        emailWebhookUrl: "",
      },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.clubRoster)) {
        const seeded = createSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      if (!parsed.accessControl) parsed.accessControl = { hrKeepTrackReadOnly: false, prSheetReadOnly: false };
      if (!parsed.personalNotes) parsed.personalNotes = {};
      return parsed;
    } catch (_err) {
      return createSeedState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // ignore quota
    }
  }

  // ---------- People & Auth Lookups (Strict: 2 Operation Admins + Operation Gen 6 Members) ----------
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
    if (clean === "admin@example.com") {
      return state.people.find((p) => p.id === "NS-01") || null;
    }
    return state.people.find((p) => (p.email || "").toLowerCase() === clean) || null;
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

  // ---------- Task & Notification Helpers ----------
  function isOpenTask(task) {
    return task.status !== "Hoàn thành" && task.status !== "Hủy";
  }

  function isAssignedTo(task, person) {
    if (!person) return false;
    if (task.audience === "team") return task.team === person.team;
    return task.owner === person.id || task.support === person.id;
  }

  function getMemberEffectiveStatus(task, person) {
    if (task.audience === "team" && person && task.progress && task.progress[person.id]) {
      return task.progress[person.id];
    }
    return task.status;
  }

  function getTeamMembers(teamCode, activeOnly) {
    return state.people.filter(
      (p) => p.role === "member" && p.team === teamCode && (!activeOnly || p.active)
    );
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
    if (task.audience !== "team" && !task.owner) list.push("Thiếu người");
    if (!task.due) list.push("Thiếu hạn");
    const left = daysLeft(task.due);
    if (left !== null && left < 0) list.push("Quá hạn");
    if (task.status === "Bị chặn") list.push("Bị chặn");
    return list;
  }

  function getVisibleTasks(me) {
    if (me.role === "admin") return state.tasks;
    return state.tasks.filter((t) => t.team === me.team || isAssignedTo(t, me));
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

  function getMyNotifications(me) {
    if (me.role === "admin") {
      return state.notifications.slice(0, 20);
    }
    return state.notifications.filter(
      (n) =>
        n.recipientId === me.id ||
        (n.recipientEmail && me.email && n.recipientEmail.toLowerCase() === me.email.toLowerCase()) ||
        (n.recipientTeam && n.recipientTeam === me.team)
    );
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

  function dispatchTaskNotification(me, task, isNudge) {
    const senderTitle = me.title || (me.role === "admin" ? "Trưởng ban Operation" : "Ban Operation");
    const recipients = [];

    if (task.audience === "team") {
      getTeamMembers(task.team, true).forEach((m) => recipients.push(m));
    } else {
      if (task.owner) {
        const ow = getPersonById(task.owner);
        if (ow) recipients.push(ow);
      }
      if (task.support && task.support !== task.owner) {
        const sp = getPersonById(task.support);
        if (sp) recipients.push(sp);
      }
    }

    if (recipients.length === 0) return null;

    const dueStr = task.due ? formatDateVN(task.due) : "Chưa chốt hạn";
    const subject = isNudge
      ? `[GDG-HUST Operation] ⏰ Nhắc việc từ ${senderTitle}: ${task.title}`
      : `[GDG-HUST Operation] 🔔 ${senderTitle} vừa giao bạn công việc mới!`;

    const bodyText =
      `Chào ${recipients.map((r) => r.name).join(", ")},\n\n` +
      `${senderTitle} (${me.name}) vừa ${isNudge ? "gửi nhắc nhở về công việc" : "giao bạn công việc mới"} trên GDG-HUST Operation:\n` +
      `• Tên việc: ${task.title}\n` +
      `• Mảng: ${task.team} · Ưu tiên: ${task.priority || "Trung bình"}\n` +
      `• Hạn hoàn thành: ${dueStr}\n` +
      (task.detail ? `• Chi tiết / Đầu ra: ${task.detail}\n` : "") +
      `\n👉 Vào check và cập nhật tiến độ ngay tại: ${window.location.origin}/#mine\n\n` +
      `Thân mến,\nGDG on Campus · HUST Operation`;

    const nowIso = new Date().toISOString();
    recipients.forEach((rec) => {
      state.notifications.unshift({
        id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        recipientId: rec.id,
        recipientEmail: rec.email || "",
        recipientName: rec.name,
        recipientTeam: task.audience === "team" ? task.team : "",
        senderName: me.name,
        senderTitle,
        taskId: task.id,
        taskTitle: task.title,
        message: `${senderTitle} (${me.name}) ${
          isNudge ? "nhắc bạn kiểm tra công việc" : "vừa giao bạn công việc mới"
        }: "${task.title}"${task.due ? ` (Hạn ${dueStr})` : ""} — Vào check ngay!`,
        createdAt: nowIso,
        read: false,
        emailSentVia: state.settings.emailWebhookUrl ? "Webhook tự động + Trong app" : "Trong app + Gmail soạn sẵn",
      });
    });

    task.lastNudgedAt = nowIso;
    saveState();

    // Optional real background webhook (Apps Script / EmailJS / Make) if configured
    const emails = recipients.map((r) => r.email).filter(Boolean).join(",");
    if (state.settings.emailWebhookUrl && emails) {
      fetch(state.settings.emailWebhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: emails, subject, body: bodyText, taskId: task.id }),
      }).catch(() => {});
    }

    return {
      recipients,
      emails,
      subject,
      bodyText,
      gmailUrl: buildGmailComposeUrl(emails, subject, bodyText),
    };
  }

  function showEmailDispatchModal(dispatchInfo) {
    if (!dispatchInfo) return;
    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">✉️ Đã gửi thông báo nhắc việc!</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <div class="reminder-preview-box">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="assets/club/mail.png" alt="" class="px-art" style="height:36px;" />
              <div>
                <strong>Đã đẩy thông báo 🔔 tới tài khoản của:</strong>
                <div>${esc(dispatchInfo.recipients.map((r) => `${r.name} (${r.email || "chưa có Gmail"})`).join(", "))}</div>
              </div>
            </div>
          </div>

          <div class="field">
            <label>Tiêu đề Email thông báo</label>
            <input readonly value="${esc(dispatchInfo.subject)}" />
          </div>
          <div class="field">
            <label>Nội dung nhắc nhở (để gửi Gmail / Messenger)</label>
            <textarea readonly rows="6">${esc(dispatchInfo.bodyText)}</textarea>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" id="copy-reminder-btn" class="btn btn-yellow">Copy nội dung nhắc</button>
          <a href="${esc(dispatchInfo.gmailUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
            Mở Gmail gửi ngay ↗
          </a>
          <button type="button" class="btn btn-soft js-close-modal">Xong</button>
        </div>
      `,
      () => {
        const copyBtn = document.getElementById("copy-reminder-btn");
        if (copyBtn) {
          copyBtn.addEventListener("click", () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(`${dispatchInfo.subject}\n\n${dispatchInfo.bodyText}`).then(() => {
                showToast("Đã copy nội dung nhắc việc!");
              });
            }
          });
        }
      }
    );
  }

  // ---------- Toast ----------
  let toastTimer = null;
  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, 4000);
  }

  // ---------- Router & Filter State ----------
  const filters = {
    route: "home",
    taskQuery: "",
    taskStatus: "all",
    taskTeam: "all",
    taskScope: "all",
    taskViewMode: "cards", // "cards" | "kanban"
    eventQuery: "",
    eventMonth: "all",
    eventStatus: "all",
    peopleQuery: "",
    peopleTeam: "all",
    peopleTab: "operation", // "operation" | "all"
    hrTab: "keeptrack", // "keeptrack" | "tasks"
    prTab: "partners", // "partners" | "meetings" | "tasks"
    eventTeamTab: "workspaces", // "workspaces" | "tasks"
  };

  let mobileMenuOpen = false;
  let notifOpen = false;

  function parseRoute(me) {
    const rawHash = (window.location.hash || "#home").replace(/^#/, "");
    const parts = rawHash.split("/");
    const base = parts[0] || "home";
    const sub = parts[1] || "";
    const sub2 = parts[2] || "";

    if (base === "event" && sub) {
      return { route: "event", eventId: sub, eventTab: sub2 || "" };
    }
    if (base === "mine") return { route: "mine", sub };
    if (["home", "events"].includes(base)) return { route: base, sub: "" };
    if (base === "meetings") {
      // Meetings belong to PR (and Admin)
      if (me.role === "admin" || me.team === "PR") {
        filters.prTab = "meetings";
        return { route: "PR", sub: "meetings" };
      }
      return { route: "home", sub: "" };
    }
    if (["tasks", "issues", "people"].includes(base)) {
      return me.role === "admin" ? { route: base, sub: "" } : { route: "home", sub: "" };
    }
    if (["HR", "PR", "Event"].includes(base)) {
      if (me.role === "admin" || me.team === base) {
        if (base === "HR" && (sub === "keeptrack" || sub === "tasks")) filters.hrTab = sub;
        if (base === "PR" && (sub === "partners" || sub === "meetings" || sub === "tasks")) filters.prTab = sub;
        if (base === "Event" && (sub === "workspaces" || sub === "tasks")) filters.eventTeamTab = sub;
        return { route: base, sub };
      }
      return { route: "home", sub: "" };
    }
    return { route: "home", sub: "" };
  }

  // ---------- Header & Notifications Bell (Personalized Chung vs Riêng) ----------
  function getNavItems(me, issueCount) {
    if (me.role === "admin") {
      return {
        primary: [
          { route: "home", href: "#home", label: "Tổng quan" },
          { route: "events", href: "#events", label: "Sự kiện" },
          { route: "tasks", href: "#tasks", label: "Giao việc" },
          { route: "issues", href: "#issues", label: "Cần xử lý", badge: issueCount },
          { route: "people", href: "#people", label: "Phân quyền & Nhân sự" },
        ],
        depts: [
          { route: "HR", href: "#HR", label: "HR", dot: "dot-green" },
          { route: "PR", href: "#PR", label: "PR", dot: "dot-red" },
          { route: "Event", href: "#Event", label: "Event", dot: "dot-blue" },
        ],
      };
    }

    if (me.team === "HR") {
      return {
        primary: [
          { route: "home", href: "#home", label: "Tổng quan HR" },
          { route: "HR", subMatch: "keeptrack", href: "#HR/keeptrack", label: "KeepTrack 117 TV" },
          { route: "mine", href: "#mine", label: "Việc HR của tôi" },
          { route: "events", href: "#events", label: "Lịch sự kiện" },
        ],
        depts: [],
      };
    }

    if (me.team === "PR") {
      return {
        primary: [
          { route: "home", href: "#home", label: "Tổng quan PR" },
          { route: "PR", subMatch: "partners", href: "#PR/partners", label: "BGK & Mentor" },
          { route: "PR", subMatch: "meetings", href: "#PR/meetings", label: "Biên bản họp CLB" },
          { route: "mine", href: "#mine", label: "Việc PR của tôi" },
          { route: "events", href: "#events", label: "Lịch sự kiện" },
        ],
        depts: [],
      };
    }

    // Event Gen 6 member
    return {
      primary: [
        { route: "home", href: "#home", label: "Tổng quan Event" },
        { route: "Event", href: "#Event/workspaces", label: "Mini-Sheet Sự kiện" },
        { route: "mine", href: "#mine", label: "Việc Event của tôi" },
        { route: "events", href: "#events", label: "Lịch sự kiện" },
      ],
      depts: [],
    };
  }

  function renderNavPill(item, activeRoute, isDept) {
    let isActive = item.route === activeRoute || (item.route === "events" && activeRoute === "event");
    if (item.subMatch && activeRoute === item.route) {
      if (item.route === "HR") isActive = filters.hrTab === item.subMatch;
      if (item.route === "PR") isActive = filters.prTab === item.subMatch;
    }
    const deptClass = isDept ? `is-dept ${isActive ? `is-active-${item.route}` : ""}` : "";
    const activeClass = isActive ? "is-active" : "";
    const dotHtml = item.dot ? `<span class="nav-dot ${item.dot}" aria-hidden="true"></span>` : "";
    const badgeHtml =
      typeof item.badge === "number" && item.badge > 0
        ? `<span class="nav-badge">${item.badge}</span>`
        : "";
    return `<a href="${esc(item.href || "#" + item.route)}" class="nav-pill ${activeClass} ${deptClass}">${dotHtml}<span>${esc(item.label)}</span>${badgeHtml}</a>`;
  }

  function renderNotificationsPopover(me) {
    const badgeEl = document.getElementById("notif-badge");
    const popEl = document.getElementById("notif-popover");
    const list = getMyNotifications(me);
    const unread = list.filter((n) => !n.read).length;

    badgeEl.textContent = String(unread);
    badgeEl.classList.toggle("hidden", unread === 0);

    popEl.innerHTML = `
      <div class="notif-head">
        <span>🔔 ${me.role === "admin" ? "Nhật ký nhắc việc đã gửi" : "Thông báo nhắc việc của bạn"}</span>
        ${unread > 0 ? `<button type="button" id="mark-all-read" class="btn btn-soft btn-xs">Đã đọc hết</button>` : ""}
      </div>
      <div class="notif-list">
        ${
          list.length === 0
            ? `<div class="notif-item" style="color:var(--ink-muted);text-align:center;">Chưa có thông báo mới nào.</div>`
            : list
                .slice(0, 12)
                .map(
                  (n) => `
                  <div class="notif-item ${n.read ? "" : "is-unread"}">
                    <div>${esc(n.message)}</div>
                    <div class="notif-meta">
                      <span>${n.recipientEmail ? `To: ${esc(n.recipientEmail)}` : ""}</span>
                      <span>${esc(n.emailSentVia || "")}</span>
                    </div>
                  </div>`
                )
                .join("")
        }
      </div>
    `;

    const markBtn = document.getElementById("mark-all-read");
    if (markBtn) {
      markBtn.addEventListener("click", () => {
        list.forEach((n) => {
          n.read = true;
        });
        saveState();
        renderNotificationsPopover(me);
      });
    }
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

    const issueCount =
      me.role === "admin" ? state.tasks.filter((t) => getTaskFlags(t).length > 0).length : 0;

    const { primary, depts } = getNavItems(me, issueCount);
    const desktopNav = document.getElementById("nav-desktop");
    desktopNav.innerHTML =
      `<div class="nav-primary-group">${primary.map((it) => renderNavPill(it, activeRoute, false)).join("")}</div>` +
      `<div class="nav-dept-group">${depts.map((it) => renderNavPill(it, activeRoute, true)).join("")}</div>`;

    const quickNav = document.getElementById("mobile-quick-nav");
    quickNav.innerHTML = [...primary, ...depts]
      .map((it) => renderNavPill(it, activeRoute, depts.includes(it)))
      .join("");

    const userPill = document.getElementById("user-pill");
    const roleLabel = me.title || (me.role === "admin" ? "Quản trị Operation" : `Mảng ${me.team}`);
    userPill.innerHTML = `
      <div class="avatar-ring" title="${esc(me.name)} (${esc(me.email)})">
        <div class="avatar-core">${esc(getInitials(me.name))}</div>
      </div>
      <div class="user-meta">
        <span class="user-name-short">${esc(me.name)}</span>
        <span class="user-role-mini">${esc(roleLabel)}</span>
      </div>
      <button id="change-pw-desktop-btn" type="button" class="btn btn-ghost btn-sm" title="Đổi mật khẩu cá nhân">🔑 Đổi MK</button>
      <button id="logout-desktop-btn" type="button" class="btn btn-soft btn-sm">Đăng xuất</button>
    `;

    const drawer = document.getElementById("mobile-drawer");
    drawer.innerHTML =
      [...primary, ...depts]
        .map((it) => renderNavPill(it, activeRoute, depts.includes(it)))
        .join("") +
      `<div class="mobile-drawer-footer">
        <span class="user-role-mini">${esc(me.name)} · ${esc(me.email || roleLabel)}</span>
        <div style="display:flex;gap:6px;">
          <button id="change-pw-mobile-btn" type="button" class="btn btn-ghost btn-sm">🔑 Đổi MK</button>
          <button id="logout-mobile-btn" type="button" class="btn btn-soft btn-sm">Đăng xuất</button>
        </div>
      </div>`;

    drawer.classList.toggle("hidden", !mobileMenuOpen);
    document.getElementById("mobile-menu-btn").setAttribute("aria-expanded", mobileMenuOpen ? "true" : "false");

    const logoutHandler = () => {
      sessionStorage.removeItem(STORAGE_KEY);
      mobileMenuOpen = false;
      notifOpen = false;
      renderApp();
    };
    const dBtn = document.getElementById("logout-desktop-btn");
    const mBtn = document.getElementById("logout-mobile-btn");
    if (dBtn) dBtn.onclick = logoutHandler;
    if (mBtn) mBtn.onclick = logoutHandler;

    const cpwD = document.getElementById("change-pw-desktop-btn");
    const cpwM = document.getElementById("change-pw-mobile-btn");
    if (cpwD) cpwD.onclick = () => showChangePasswordModal(me);
    if (cpwM) cpwM.onclick = () => showChangePasswordModal(me);

    drawer.querySelectorAll("a.nav-pill").forEach((link) => {
      link.addEventListener("click", () => {
        mobileMenuOpen = false;
        drawer.classList.add("hidden");
      });
    });

    renderNotificationsPopover(me);
  }

  // ---------- Secure Login View (Gmail + Password; Quick-Picker ONLY on Localhost) ----------
  function renderLoginView() {
    renderHeader(null, "login");
    let showLocalPicker = false;

    const appEl = document.getElementById("app");
    function drawLogin() {
      const registeredOp = state.people.filter((p) => p.active);

      const localDevSection = IS_LOCAL_DEV
        ? `
          <div style="margin-top:16px;padding-top:14px;border-top:1.5px dashed var(--border-soft);">
            <button id="btn-local-picker" type="button" class="btn btn-yellow btn-sm" style="width:100%;">
              🛠️ Chế độ Localhost của bạn: Chuyển nhanh ${registeredOp.length} tài khoản ${showLocalPicker ? "▲" : "▼"}
            </button>
            <div id="local-chooser-box" class="account-chooser ${showLocalPicker ? "" : "hidden"}">
              <div class="chooser-head">
                <span>Chỉ hiển thị trên localhost / 127.0.0.1</span>
                <input id="chooser-search" type="search" placeholder="Lọc tên..." style="padding:4px 9px;border-radius:8px;border:1.2px solid var(--ink);font-size:12px;width:135px;background:#fff;" />
              </div>
              <div id="chooser-list" class="chooser-list"></div>
            </div>
          </div>
        `
        : "";

      appEl.innerHTML = `
        <div class="login-wrap">
          <section class="login-card" aria-labelledby="login-heading">
            <div class="login-brand-wrap">
              <div class="login-brand-capsule">
                <img src="assets/brand.svg" alt="Google Developer Groups On Campus · HUST" />
              </div>
              ${ART.loginClubScene()}
              ${ART.loginDoodleBadge()}
              <div>
                <h1 id="login-heading" class="section-title" style="margin-bottom:4px;">Đăng nhập GDG-HUST Operation</h1>
                <p class="section-sub">Nhập đúng <strong>Gmail CLB đã đăng ký</strong> và <strong>mật khẩu cá nhân</strong> của bạn để truy cập.</p>
              </div>
            </div>

            <form id="secure-login-form" class="form-stack" novalidate>
              <div class="field">
                <label for="login-gmail-input">Gmail thành viên Operation *</label>
                <input
                  id="login-gmail-input"
                  name="email"
                  type="email"
                  autocomplete="username"
                  placeholder="tenban@gmail.com"
                  required
                />
              </div>

              <div class="field">
                <label for="login-password-input">Mật khẩu bảo mật *</label>
                <div style="display:flex;gap:8px;">
                  <input
                    id="login-password-input"
                    name="password"
                    type="password"
                    autocomplete="current-password"
                    placeholder="Nhập mật khẩu của bạn..."
                    style="flex:1;"
                    required
                  />
                  <button id="toggle-login-pw" type="button" class="btn btn-soft btn-sm" aria-label="Hiện hoặc ẩn mật khẩu">Hiện</button>
                </div>
              </div>

              <div id="login-error" class="form-alert hidden" role="alert"></div>

              <button type="submit" class="btn btn-primary" style="width:100%;padding:12px 18px;font-size:15px;">
                ${ART.googleGIcon()}
                <span>Đăng nhập vào Operation →</span>
              </button>
            </form>

            ${localDevSection}
          </section>
        </div>
      `;

      const pwInput = document.getElementById("login-password-input");
      const togglePwBtn = document.getElementById("toggle-login-pw");
      togglePwBtn.addEventListener("click", () => {
        const isText = pwInput.type === "text";
        pwInput.type = isText ? "password" : "text";
        togglePwBtn.textContent = isText ? "Hiện" : "Ẩn";
      });

      document.getElementById("secure-login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const emailVal = document.getElementById("login-gmail-input").value.trim();
        const pwVal = pwInput.value;
        const errBox = document.getElementById("login-error");

        if (!emailVal || !pwVal) {
          errBox.textContent = "Vui lòng nhập đầy đủ Gmail và mật khẩu.";
          errBox.classList.remove("hidden");
          return;
        }

        const found = findAccountByEmail(emailVal);
        const inputHash = await hashPassword(pwVal);

        if (!found || !found.passwordHash || inputHash !== found.passwordHash) {
          errBox.textContent = "Gmail hoặc mật khẩu chưa chính xác, hoặc tài khoản không thuộc Ban Operation Gen 6.";
          errBox.classList.remove("hidden");
          pwInput.focus();
          return;
        }

        if (!found.active) {
          errBox.textContent = "Tài khoản của bạn hiện đang bị Trưởng ban Operation khóa đăng nhập.";
          errBox.classList.remove("hidden");
          return;
        }

        sessionStorage.setItem(STORAGE_KEY, found.id);
        window.location.hash = "#home";
        showToast(`Chào mừng ${found.name} quay lại!`);
        renderApp();
      });

      if (IS_LOCAL_DEV) {
        const localBtn = document.getElementById("btn-local-picker");
        localBtn.addEventListener("click", () => {
          showLocalPicker = !showLocalPicker;
          drawLogin();
        });

        if (showLocalPicker) {
          const renderChooserList = (query) => {
            const q = normText(query || "");
            const listEl = document.getElementById("chooser-list");
            const matched = registeredOp.filter((p) => {
              if (!q) return true;
              return [p.name, p.email, p.team, p.title].map(normText).join(" ").includes(q);
            });
            listEl.innerHTML = matched
              .map(
                (p) => `
                <button type="button" class="chooser-item js-pick-local" data-id="${esc(p.id)}">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    <div class="avatar-ring" style="width:30px;height:30px;">
                      <div class="avatar-core" style="font-size:11px;">${esc(getInitials(p.name))}</div>
                    </div>
                    <div style="min-width:0;">
                      <div style="font-weight:700;font-size:13px;">${esc(p.name)}</div>
                      <div class="person-sub">${esc(p.email)}</div>
                    </div>
                  </div>
                  <span class="pill ${p.role === "admin" ? "pill-yellow" : teamPillClass(p.team)}">
                    ${p.role === "admin" ? "Admin" : esc(p.team)}
                  </span>
                </button>`
              )
              .join("");

            listEl.querySelectorAll(".js-pick-local").forEach((btn) => {
              btn.addEventListener("click", () => {
                const person = getPersonById(btn.dataset.id);
                if (!person) return;
                sessionStorage.setItem(STORAGE_KEY, person.id);
                window.location.hash = "#home";
                showToast(`[Localhost] Đã chuyển sang tài khoản: ${person.name}`);
                renderApp();
              });
            });
          };
          renderChooserList("");
          const searchEl = document.getElementById("chooser-search");
          if (searchEl) searchEl.addEventListener("input", (ev) => renderChooserList(ev.target.value));
        }
      }
    }

    drawLogin();
  }

  function showChangePasswordModal(me) {
    const account = state.people.find((p) => p.id === me.id);
    if (!account) return;
    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">🔑 Đổi mật khẩu cá nhân</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <p class="section-sub" style="margin:0;">Tài khoản: <strong>${esc(account.name)}</strong> (${esc(account.email)})</p>
          <div class="field">
            <label for="f-old-pw">Mật khẩu hiện tại *</label>
            <input id="f-old-pw" type="password" required placeholder="Nhập mật khẩu hiện tại..." />
          </div>
          <div class="field">
            <label for="f-new-pw">Mật khẩu mới (tối thiểu 6 ký tự) *</label>
            <input id="f-new-pw" type="password" required placeholder="Nhập mật khẩu mới..." />
          </div>
          <div class="field">
            <label for="f-confirm-pw">Nhập lại mật khẩu mới *</label>
            <input id="f-confirm-pw" type="password" required placeholder="Xác nhận mật khẩu mới..." />
          </div>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu mật khẩu mới</button>
        </div>
      `,
      (mForm, mDialog) => {
        mForm.onsubmit = async (e) => {
          e.preventDefault();
          const oldPw = document.getElementById("f-old-pw").value;
          const newPw = document.getElementById("f-new-pw").value;
          const cfPw = document.getElementById("f-confirm-pw").value;
          const errEl = document.getElementById("form-error");

          const oldHash = await hashPassword(oldPw);
          if (oldHash !== account.passwordHash) {
            errEl.textContent = "Mật khẩu hiện tại không đúng.";
            errEl.classList.remove("hidden");
            return;
          }
          if (newPw.length < 6) {
            errEl.textContent = "Mật khẩu mới cần ít nhất 6 ký tự.";
            errEl.classList.remove("hidden");
            return;
          }
          if (newPw !== cfPw) {
            errEl.textContent = "Mật khẩu xác nhận chưa khớp.";
            errEl.classList.remove("hidden");
            return;
          }
          account.passwordHash = await hashPassword(newPw);
          saveState();
          mDialog.close();
          showToast("🔑 Đã cập nhật mật khẩu mới thành công!");
        };
      }
    );
  }

  function showIntegrationSettingsModal() {
    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">⚙️ Cấu hình Google OAuth & Gửi Email tự động</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <p class="section-sub" style="margin:0;">
            Trên môi trường chạy thử hiện tại, bạn có thể đăng nhập bằng danh sách Gmail đã đăng ký và mở Gmail soạn sẵn 1 chạm. Khi deploy lên domain thật của CLB, dán 2 thông tin sau để bật OAuth & gửi mail nền tự động:
          </p>
          <div class="field">
            <label for="f-cfg-gid">Google OAuth 2.0 Client ID (Google Identity Services)</label>
            <input id="f-cfg-gid" value="${esc(state.settings.googleClientId || "")}" placeholder="xxxx.apps.googleusercontent.com" />
          </div>
          <div class="field">
            <label for="f-cfg-hook">Webhook URL gửi mail tự động (Google Apps Script / Make / Zapier)</label>
            <input id="f-cfg-hook" type="url" value="${esc(state.settings.emailWebhookUrl || "")}" placeholder="https://script.google.com/macros/s/.../exec" />
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Đóng</button>
          <button type="submit" class="btn btn-primary">Lưu cấu hình</button>
        </div>
      `,
      (modalForm, modal) => {
        modalForm.onsubmit = (e) => {
          e.preventDefault();
          state.settings.googleClientId = document.getElementById("f-cfg-gid").value.trim();
          state.settings.emailWebhookUrl = document.getElementById("f-cfg-hook").value.trim();
          saveState();
          modal.close();
          showToast("Đã lưu cấu hình tích hợp Google!");
        };
      }
    );
  }

  // ---------- Personalized Home Overview (#home) ----------
  function renderHomeView(me) {
    const appEl = document.getElementById("app");
    const myTasks = state.tasks.filter(
      (t) => isAssignedTo(t, me) && isOpenTask(t) && (me.role === "admin" || t.team === me.team)
    );
    const mySoonTasks = myTasks.filter((t) => {
      const left = daysLeft(t.due);
      return left !== null && left >= 0 && left <= 3;
    });
    const upcomingEvents = getUpcomingEvents();
    const unlockedUpcoming = upcomingEvents.filter((ev) => !ev.lockedForMembers);

    // 1. ADMIN OVERVIEW
    if (me.role === "admin") {
      const openAll = state.tasks.filter(isOpenTask);
      const issueTasks = state.tasks.filter((t) => getTaskFlags(t).length > 0);
      const lockedCount = state.events.filter((ev) => ev.lockedForMembers).length;
      const nextEvent = upcomingEvents[0];
      const nextEvDays = nextEvent && nextEvent.date ? daysLeft(nextEvent.date) : null;
      const nextEvSub = nextEvent
        ? `${formatDateVN(nextEvent.date)}${nextEvDays !== null && nextEvDays >= 0 ? ` · còn ${nextEvDays} ngày` : ""}`
        : "Chưa có sự kiện";

      const deptCardsHtml = ["HR", "PR", "Event"]
        .map((code) => {
          const team = TEAMS[code];
          const openCount = state.tasks.filter((t) => t.team === code && isOpenTask(t)).length;
          const badgeExtra =
            code === "HR"
              ? `${state.clubRoster.length} thành viên KeepTrack`
              : code === "PR"
              ? `${state.prPartners.length} BGK/Mentor · ${state.meetings.length} họp`
              : `${upcomingEvents.length} sự kiện sắp tới`;
          return `
            <a href="#${esc(code)}" class="dept-block dept-${esc(code)}">
              <div>
                <div class="dept-top-row">
                  <span class="dept-letter">${esc(team.letter)}</span>
                  <span class="dept-pill">${esc(team.label)}</span>
                </div>
                <h3 class="dept-name">${esc(team.tagline)}</h3>
                <p class="dept-desc">${esc(team.desc)}</p>
              </div>
              <div class="dept-art-wrap">${ART.deptArt[code] || ""}</div>
              <div class="dept-foot">
                <span class="dept-stats">${badgeExtra} · ${openCount} việc</span>
                <span>Mở chi tiết →</span>
              </div>
            </a>`;
        })
        .join("");

      appEl.innerHTML = `
        <section class="hero-card" aria-label="Tổng quan điều hành">
          <div class="hero-left">
            <div class="role-pill">
              <span class="nav-dot dot-blue" aria-hidden="true"></span>
              <span>Trưởng ban Operation (Admin) · Gen ${esc(me.gen)}</span>
            </div>
            <h1 class="hero-title">Chào ${esc(me.name)}!</h1>
            <p class="hero-desc">
              Nắm nhanh tổng quan toàn ban Operation Gen 6, kiểm soát quyền truy cập dữ liệu và đi sâu vào từng mảng khi cần.
            </p>
            <div class="hero-cta-row">
              <button type="button" class="btn btn-primary js-add-task">+ Giao việc & Nhắc mail</button>
              <a href="#issues" class="btn btn-yellow">Xử lý ${issueTasks.length} việc gấp →</a>
              <a href="#people" class="btn btn-soft">🔒 Phân quyền & Khóa dữ liệu</a>
            </div>
          </div>
          ${ART.heroClubShowcase()}
        </section>

        <section class="kpi-grid-4" aria-label="Chỉ số điều hành nhanh">
          <a href="#tasks" class="kpi-card kpi-blue">
            <div>
              <div class="kpi-number">${openAll.length}</div>
              <div class="kpi-label">Việc đang mở</div>
              <div class="kpi-hint">Trên cả 3 mảng HR · PR · Event</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
          </a>

          <a href="#issues" class="kpi-card kpi-red">
            <div>
              <div class="kpi-number">${issueTasks.length}</div>
              <div class="kpi-label">Cần xử lý</div>
              <div class="kpi-hint">Thiếu hạn / quá hạn / bị chặn</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/sandglass.png" alt="" class="px-art" /></div>
          </a>

          <a href="#events" class="kpi-card kpi-yellow">
            <div>
              <div class="kpi-number">${lockedCount}/${state.events.length}</div>
              <div class="kpi-label">Sự kiện đang khóa TV</div>
              <div class="kpi-hint">Bấm để khóa / mở quyền xem</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
          </a>

          <a href="${nextEvent ? `#event/${esc(nextEvent.id)}/timeline` : "#events"}" class="kpi-card kpi-green">
            <div style="min-width:0;">
              <div class="kpi-number-text">${esc(nextEvent ? nextEvent.name : "Hết sự kiện")}</div>
              <div class="kpi-label">Sự kiện gần nhất</div>
              <div class="kpi-hint">${esc(nextEvSub)} · Mở Mini-Sheet</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
          </a>
        </section>

        <section class="pulse-grid">
          <div class="cozy-panel">
            <div class="section-head" style="margin-bottom:10px;">
              <div>
                <h2 class="section-title" style="font-size:18px;">📅 3 sự kiện sắp tới</h2>
                <p class="section-sub" style="font-size:12.5px;">Bấm trực tiếp để mở Mini-Sheet Timeline · Tài chính · Rủi ro.</p>
              </div>
              <a href="#events" class="btn btn-soft btn-xs">Quản lý lịch (${state.events.length}) →</a>
            </div>
            <div class="mini-event-list">
              ${upcomingEvents
                .slice(0, 3)
                .map(
                  (ev) => `
                  <a href="#event/${esc(ev.id)}/timeline" class="mini-event-item">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                      <span class="mini-date-chip">${esc(formatDateVN(ev.date))}</span>
                      <strong style="font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ev.name)}</strong>
                    </div>
                    <span class="pill ${statusTone(ev.status)}">${esc(ev.status)}</span>
                  </a>`
                )
                .join("")}
            </div>
          </div>

          <aside class="sticky-note">
            <div class="sticky-tape" aria-hidden="true"></div>
            <div class="sticky-head">🔒 Kiểm soát quyền & Nhịp ban</div>
            <ul class="sticky-list">
              <li><span>🛡️</span><span><strong>${lockedCount}</strong> sự kiện đã hoàn thành đang khóa với thành viên Gen 6.</span></li>
              <li><span>👥</span><span><strong>10</strong> thành viên Gen 6 hoạt động theo đúng không gian mảng riêng.</span></li>
              <li><span>🔔</span><span><strong>${state.notifications.length}</strong> thông báo nhắc việc đã ghi nhận trong nhật ký.</span></li>
            </ul>
            <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
              <a href="#people" class="btn btn-soft btn-xs">Quản trị phân quyền →</a>
              <a href="#events" class="btn btn-soft btn-xs">Khóa / Mở sự kiện →</a>
            </div>
          </aside>
        </section>

        <section class="section-block">
          <div class="section-head">
            <h2 class="section-title" style="font-size:20px;">3 Không gian chuyên môn (Tách biệt theo mảng)</h2>
          </div>
          <div class="dept-trio">${deptCardsHtml}</div>
        </section>
      `;
      bindActionButtons(me);
      return;
    }

    // 2. PERSONALIZED HR GEN 6 HOME
    if (me.team === "HR") {
      const cols = state.hrTracker.columns || [];
      const totalMembers = state.clubRoster.length;
      const latestCol = cols[0];
      const latestDone = latestCol
        ? state.clubRoster.filter((m) => state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][latestCol.id]).length
        : 0;
      const latestPct = totalMembers ? Math.round((latestDone / totalMembers) * 100) : 0;
      const shirtCol = cols.find((c) => c.id === "col_shirt") || cols[cols.length - 1];
      const shirtDone = shirtCol
        ? state.clubRoster.filter((m) => state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][shirtCol.id]).length
        : 0;

      appEl.innerHTML = `
        <section class="hero-card hero-HR">
          <div class="hero-left">
            <div class="role-pill" style="background:var(--g-green-soft);color:var(--g-green-ink);">
              <span class="nav-dot dot-green" aria-hidden="true"></span>
              <span>Không gian cá nhân · Mảng HR · Gen 6</span>
            </div>
            <h1 class="hero-title">Chào ${esc(me.name)}!</h1>
            <p class="hero-desc">
              Góc làm việc riêng cho mảng HR: theo dõi nhanh tỷ lệ tương tác bài đăng, điểm danh họp, tiền áo của ${totalMembers} thành viên CLB và đầu việc HR của riêng bạn.
            </p>
            <div class="hero-cta-row">
              <a href="#HR/keeptrack" class="btn btn-primary">📊 Mở Bảng KeepTrack 117 TV →</a>
              <a href="#mine" class="btn btn-yellow">Việc HR của tôi (${myTasks.length})</a>
            </div>
          </div>
          ${ART.heroClubShowcase()}
        </section>

        <section class="kpi-grid-4">
          <a href="#mine" class="kpi-card kpi-blue">
            <div>
              <div class="kpi-number">${myTasks.length}</div>
              <div class="kpi-label">Việc HR của tôi</div>
              <div class="kpi-hint">Công việc được giao riêng</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
          </a>

          <a href="#mine/soon" class="kpi-card kpi-yellow">
            <div>
              <div class="kpi-number">${mySoonTasks.length}</div>
              <div class="kpi-label">Hạn trong 3 ngày</div>
              <div class="kpi-hint">Ưu tiên xử lý sớm</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/sandglass.png" alt="" class="px-art" /></div>
          </a>

          <a href="#HR/keeptrack" class="kpi-card kpi-green">
            <div>
              <div class="kpi-number">${latestPct}%</div>
              <div class="kpi-label">${esc(latestCol ? latestCol.label : "KeepTrack")}</div>
              <div class="kpi-hint">${latestDone}/${totalMembers} thành viên đã tick</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/library-green.png" alt="" class="px-art" /></div>
          </a>

          <a href="#HR/keeptrack" class="kpi-card kpi-red">
            <div>
              <div class="kpi-number">${shirtDone}/${totalMembers}</div>
              <div class="kpi-label">${esc(shirtCol ? shirtCol.label : "Tiền áo CLB")}</div>
              <div class="kpi-hint">Còn ${totalMembers - shirtDone} bạn chưa tick</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
          </a>
        </section>

        <section class="pulse-grid">
          <div class="cozy-panel">
            <div class="section-head" style="margin-bottom:10px;">
              <div>
                <h2 class="section-title" style="font-size:18px;">📊 Tiến độ các cột KeepTrack hiện tại</h2>
                <p class="section-sub" style="font-size:12.5px;">Nhấn vào bảng KeepTrack để tick nhanh và copy danh sách nhắc tên.</p>
              </div>
              <a href="#HR/keeptrack" class="btn btn-green btn-xs">Tick ngay →</a>
            </div>
            <div class="mini-event-list">
              ${cols
                .map((c) => {
                  const done = state.clubRoster.filter((m) => state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][c.id]).length;
                  const pct = totalMembers ? Math.round((done / totalMembers) * 100) : 0;
                  return `
                    <a href="#HR/keeptrack" class="mini-event-item">
                      <div>
                        <strong>${esc(c.label)}</strong> ${c.locked ? `<span class="lock-badge">🔒 Đã khóa</span>` : ""}
                        <div class="person-sub">${done}/${totalMembers} thành viên (${pct}%)</div>
                      </div>
                      <span class="pill ${pct >= 75 ? "pill-green" : "pill-yellow"}">${pct}%</span>
                    </a>`;
                })
                .join("")}
            </div>
          </div>

          <div class="cozy-panel">
            <div class="section-head" style="margin-bottom:10px;">
              <h2 class="section-title" style="font-size:18px;">📋 Việc HR giao cho bạn</h2>
              <a href="#mine" class="btn btn-soft btn-xs">Tất cả →</a>
            </div>
            ${
              myTasks.length === 0
                ? `<div class="empty-state">${ART.emptyStateArt()}<p class="empty-state-desc">Hiện bạn chưa có việc HR mới đang chờ.</p></div>`
                : `<div class="mini-event-list">${myTasks
                    .slice(0, 3)
                    .map(
                      (t) => `
                      <a href="#mine" class="mini-event-item">
                        <div><strong>${esc(t.title)}</strong><div class="person-sub">Hạn: ${t.due ? esc(formatDateVN(t.due)) : "Chưa có"}</div></div>
                        <span class="pill ${statusTone(getMemberEffectiveStatus(t, me))}">${esc(getMemberEffectiveStatus(t, me))}</span>
                      </a>`
                    )
                    .join("")}</div>`
            }
          </div>
        </section>
      `;
      bindActionButtons(me);
      return;
    }

    // 3. PERSONALIZED PR GEN 6 HOME
    if (me.team === "PR") {
      const confirmedPr = state.prPartners.filter((p) => p.status === "Đã xác nhận").length;
      const pendingPr = state.prPartners.filter((p) => p.status !== "Đã xác nhận" && p.status !== "Từ chối");
      const visibleMeetings = state.meetings.filter((m) => !m.lockedForMembers);

      appEl.innerHTML = `
        <section class="hero-card hero-PR">
          <div class="hero-left">
            <div class="role-pill" style="background:var(--g-red-soft);color:var(--g-red-ink);">
              <span class="nav-dot dot-red" aria-hidden="true"></span>
              <span>Không gian cá nhân · Mảng PR · Gen 6</span>
            </div>
            <h1 class="hero-title">Chào ${esc(me.name)}!</h1>
            <p class="hero-desc">
              Góc làm việc riêng cho mảng PR: theo dõi tiến độ mời BGK · Mentor · Khách mời theo từng sự kiện và lưu biên bản + báo cáo sau các cuộc họp CLB.
            </p>
            <div class="hero-cta-row">
              <a href="#PR/partners" class="btn btn-primary">🤝 Sheet BGK & Mentor →</a>
              <a href="#PR/meetings" class="btn btn-yellow">📝 Biên bản họp CLB (${visibleMeetings.length})</a>
            </div>
          </div>
          ${ART.heroClubShowcase()}
        </section>

        <section class="kpi-grid-4">
          <a href="#mine" class="kpi-card kpi-blue">
            <div>
              <div class="kpi-number">${myTasks.length}</div>
              <div class="kpi-label">Việc PR của tôi</div>
              <div class="kpi-hint">Công việc phụ trách / hỗ trợ</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
          </a>

          <a href="#PR/partners" class="kpi-card kpi-green">
            <div>
              <div class="kpi-number">${confirmedPr}/${state.prPartners.length}</div>
              <div class="kpi-label">BGK & Mentor xác nhận</div>
              <div class="kpi-hint">Còn ${pendingPr.length} đầu mối đang chờ</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/mail.png" alt="" class="px-art" /></div>
          </a>

          <a href="#PR/meetings" class="kpi-card kpi-yellow">
            <div>
              <div class="kpi-number">${visibleMeetings.length}</div>
              <div class="kpi-label">Biên bản họp CLB</div>
              <div class="kpi-hint">Phần lưu trữ riêng của PR</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
          </a>

          <a href="#events" class="kpi-card kpi-red">
            <div>
              <div class="kpi-number">${unlockedUpcoming.length}</div>
              <div class="kpi-label">Sự kiện sắp diễn ra</div>
              <div class="kpi-hint">Bấm để đối chiếu lịch mời</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
          </a>
        </section>

        <section class="pulse-grid">
          <div class="cozy-panel">
            <div class="section-head" style="margin-bottom:10px;">
              <div>
                <h2 class="section-title" style="font-size:18px;">🤝 Đầu mối BGK · Mentor đang cần theo dõi</h2>
              </div>
              <a href="#PR/partners" class="btn btn-red btn-xs">Mở Sheet PR →</a>
            </div>
            <div class="mini-event-list">
              ${pendingPr
                .slice(0, 4)
                .map((p) => {
                  const ev = state.events.find((e) => e.id === p.eventId);
                  return `
                    <a href="#PR/partners" class="mini-event-item">
                      <div>
                        <strong>${esc(p.name)}</strong> <span class="person-sub">(${esc(p.role)})</span>
                        <div class="person-sub">Sự kiện: ${esc(ev ? ev.name : p.eventId)}</div>
                      </div>
                      <span class="pill ${statusTone(p.status)}">${esc(p.status)}</span>
                    </a>`;
                })
                .join("") || `<div class="person-sub">Tất cả đối tác đã xác nhận!</div>`}
            </div>
          </div>

          <aside class="sticky-note">
            <div class="sticky-tape" aria-hidden="true"></div>
            <div class="sticky-head">📝 Biên bản họp gần nhất (PR phụ trách)</div>
            <ul class="sticky-list">
              ${visibleMeetings
                .slice(0, 2)
                .map(
                  (mt) => `
                  <li>
                    <span>📅</span>
                    <span><strong>${esc(formatDateVN(mt.date))}</strong> · ${esc(mt.title)}</span>
                  </li>`
                )
                .join("")}
            </ul>
            <div style="margin-top:12px;">
              <a href="#PR/meetings" class="btn btn-soft btn-xs">Mở lưu trữ biên bản họp →</a>
            </div>
          </aside>
        </section>
      `;
      bindActionButtons(me);
      return;
    }

    // 4. PERSONALIZED EVENT GEN 6 HOME
    const nextEvent = unlockedUpcoming[0];
    const nextEvDays = nextEvent && nextEvent.date ? daysLeft(nextEvent.date) : null;
    appEl.innerHTML = `
      <section class="hero-card hero-Event">
        <div class="hero-left">
          <div class="role-pill" style="background:var(--g-blue-soft);color:var(--g-blue-ink);">
            <span class="nav-dot dot-blue" aria-hidden="true"></span>
            <span>Không gian cá nhân · Mảng Event · Gen 6</span>
          </div>
          <h1 class="hero-title">Chào ${esc(me.name)}!</h1>
          <p class="hero-desc">
            Góc làm việc riêng cho mảng Event: theo dõi sự kiện sắp tới, mở nhanh Mini-Sheet Timeline · Dự trù tài chính · Rủi ro · Checklist hậu cần.
          </p>
          <div class="hero-cta-row">
            <a href="#Event/workspaces" class="btn btn-primary">📊 Mở Mini-Sheet Sự kiện →</a>
            <a href="#mine" class="btn btn-yellow">Việc Event của tôi (${myTasks.length})</a>
          </div>
        </div>
        ${ART.heroClubShowcase()}
      </section>

      <section class="kpi-grid-4">
        <a href="#mine" class="kpi-card kpi-blue">
          <div>
            <div class="kpi-number">${myTasks.length}</div>
            <div class="kpi-label">Việc Event của tôi</div>
            <div class="kpi-hint">Công việc hậu cần & chạy chương trình</div>
          </div>
          <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
        </a>

        <a href="#mine/soon" class="kpi-card kpi-yellow">
          <div>
            <div class="kpi-number">${mySoonTasks.length}</div>
            <div class="kpi-label">Hạn trong 3 ngày</div>
            <div class="kpi-hint">Cần hoàn thiện sớm</div>
          </div>
          <div class="kpi-icon-box"><img src="assets/club/sandglass.png" alt="" class="px-art" /></div>
        </a>

        <a href="#Event/workspaces" class="kpi-card kpi-green">
          <div>
            <div class="kpi-number">${unlockedUpcoming.length}</div>
            <div class="kpi-label">Sự kiện đang mở</div>
            <div class="kpi-hint">Có sẵn Mini-Sheet để chạy</div>
          </div>
          <div class="kpi-icon-box"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
        </a>

        <a href="${nextEvent ? `#event/${esc(nextEvent.id)}/timeline` : "#events"}" class="kpi-card kpi-red">
          <div style="min-width:0;">
            <div class="kpi-number-text">${esc(nextEvent ? nextEvent.name : "Hết sự kiện")}</div>
            <div class="kpi-label">Sự kiện kế tiếp</div>
            <div class="kpi-hint">${nextEvent ? `${formatDateVN(nextEvent.date)}${nextEvDays !== null && nextEvDays >= 0 ? ` · còn ${nextEvDays} ngày` : ""}` : ""}</div>
          </div>
          <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
        </a>
      </section>

      <section class="cozy-panel">
        <div class="section-head" style="margin-bottom:10px;">
          <div>
            <h2 class="section-title" style="font-size:18px;">📅 Mini-Sheet các sự kiện sắp tới</h2>
            <p class="section-sub" style="font-size:12.5px;">Bấm vào sự kiện để chỉnh sửa Timeline, Dự trù tài chính, Rủi ro & Checklist.</p>
          </div>
          <a href="#Event/workspaces" class="btn btn-soft btn-xs">Xem tất cả →</a>
        </div>
        <div class="mini-event-list">
          ${unlockedUpcoming
            .slice(0, 4)
            .map((ev) => {
              const wb = state.eventWorkbooks[ev.id] || createDefaultEventWorkbook(ev);
              const ckDone = wb.checklist.filter((c) => c.done).length;
              return `
                <a href="#event/${esc(ev.id)}/timeline" class="mini-event-item">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    <span class="mini-date-chip">${esc(formatDateVN(ev.date))}</span>
                    <div>
                      <strong style="font-size:14px;">${esc(ev.name)}</strong>
                      <div class="person-sub">Checklist: ${ckDone}/${wb.checklist.length} · ${wb.timeline.length} mốc</div>
                    </div>
                  </div>
                  <span class="pill ${statusTone(ev.status)}">${esc(ev.status)}</span>
                </a>`;
            })
            .join("")}
        </div>
      </section>
    `;
    bindActionButtons(me);
  }

  // ---------- Task Card & Kanban Renderer ----------
  function renderTaskCard(task, me) {
    const flags = getTaskFlags(task);
    const displayStatus = me.role === "member" ? getMemberEffectiveStatus(task, me) : task.status;
    const ownerObj = getPersonById(task.owner);
    const supportName = getPersonName(task.support);
    const linkedEv = task.eventId ? state.events.find((e) => e.id === task.eventId) : null;
    const left = daysLeft(task.due);

    let dueLabel = "Chưa có hạn";
    if (task.due) {
      if (left === 0) dueLabel = `${formatDateVN(task.due)} (Hôm nay)`;
      else if (left > 0) dueLabel = `${formatDateVN(task.due)} (Còn ${left} ngày)`;
      else dueLabel = `${formatDateVN(task.due)} (Trễ ${Math.abs(left)} ngày)`;
    }

    let assignHtml = "";
    if (task.audience === "team") {
      const { done, total } = getTeamCompletion(task);
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      assignHtml = `
        <div class="team-progress-wrap">
          <div class="team-progress-label">
            <span>👥 Giao cả mảng ${esc(task.team)}</span>
            <strong>${done}/${total} đã xong</strong>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    } else {
      assignHtml = `
        <div class="task-meta">
          <span>👤 <strong>${ownerObj ? esc(ownerObj.name) : "Chưa gán"}</strong></span>
          ${supportName ? `<span>🤝 ${esc(supportName)}</span>` : ""}
          <span>📅 <strong>${esc(dueLabel)}</strong></span>
        </div>
      `;
    }

    const canAdminEdit = me.role === "admin";
    const canMemberUpdate = me.role === "member" && isAssignedTo(task, me);

    return `
      <article class="task-card">
        <div>
          <div class="task-card-top">
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <span class="pill ${teamPillClass(task.team)}">${esc(task.team)}</span>
              <span class="pill ${priorityTone(task.priority || "Trung bình")}">${esc(task.priority || "Trung bình")}</span>
            </div>
            <span class="pill ${statusTone(displayStatus)}">${esc(displayStatus)}</span>
          </div>
          <h3 class="task-title">${esc(task.title)}</h3>
          ${task.detail ? `<p class="task-detail">${esc(task.detail)}</p>` : ""}
          ${
            linkedEv
              ? `<div style="margin-top:6px;"><a href="#event/${esc(linkedEv.id)}/timeline" class="pill pill-blue" style="font-size:11px;">📅 ${esc(linkedEv.name)} ↗</a></div>`
              : ""
          }
        </div>

        <div style="display:grid;gap:9px;">
          ${assignHtml}
          ${task.audience === "team" ? `<div class="task-meta"><span>📅 Hạn: <strong>${esc(dueLabel)}</strong></span></div>` : ""}
          ${
            flags.length > 0
              ? `<div class="task-flags">${flags
                  .map((f) => `<span class="pill ${f === "Quá hạn" || f === "Bị chặn" ? "pill-red" : "pill-yellow"}">⚠ ${esc(f)}</span>`)
                  .join("")}</div>`
              : ""
          }
          <div class="task-foot">
            <span class="person-sub">${esc(task.id)}${ownerObj && ownerObj.email ? " · " + esc(ownerObj.email) : ""}</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${
                canAdminEdit && isOpenTask(task)
                  ? `<button type="button" class="btn btn-yellow btn-xs js-nudge-task" data-task-id="${esc(task.id)}" title="Gửi thông báo & mail nhắc việc">🔔 Nhắc</button>`
                  : ""
              }
              ${
                canAdminEdit || canMemberUpdate
                  ? `<button type="button" class="btn btn-soft btn-xs js-edit-task" data-task-id="${esc(task.id)}">${
                      canAdminEdit ? (flags.length > 0 ? "Sửa phân công" : "Sửa") : "Cập nhật tiến độ"
                    }</button>`
                  : ""
              }
            </div>
          </div>
        </div>
      </article>
    `;
  }

  // ---------- Task Views + Dedicated HR / PR / Event Workspaces ----------
  function renderTaskSectionInto(me, route, mountEl) {
    const isTeamRoute = ["HR", "PR", "Event"].includes(route);
    const scopeMembers = isTeamRoute ? getTeamMembers(route, true) : [];

    const statusOptions = [
      { id: "all", label: "Tất cả" },
      { id: "open", label: "Đang mở" },
      { id: "soon", label: "Hạn trong 3 ngày" },
      { id: "done", label: "Hoàn thành" },
    ];

    mountEl.innerHTML = `
      <section class="search-toolbar" aria-label="Tìm kiếm và lọc công việc">
        <div class="google-search-row">
          <div class="google-search-box">
            <input
              id="task-search-input"
              type="search"
              value="${esc(filters.taskQuery)}"
              placeholder="Tìm theo tên việc, người phụ trách, sự kiện..."
            />
            <button id="task-clear-btn" type="button" class="google-clear-btn ${filters.taskQuery ? "" : "hidden"}">✕</button>
            <button id="task-search-btn" type="button" class="google-search-cap" aria-label="Tìm">🔍</button>
          </div>
          ${
            isTeamRoute
              ? `<select id="task-scope-select" class="select-pill">
                  <option value="all" ${filters.taskScope === "all" ? "selected" : ""}>Mọi công việc</option>
                  <option value="team" ${filters.taskScope === "team" ? "selected" : ""}>Giao cả mảng</option>
                  ${scopeMembers.map((m) => `<option value="${esc(m.id)}" ${filters.taskScope === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}
                </select>`
              : ""
          }
          ${
            route === "tasks"
              ? `<div style="display:flex;gap:5px;">
                  <button type="button" class="chip-btn js-view-mode ${filters.taskViewMode === "cards" ? "is-active" : ""}" data-mode="cards">▦ Lưới thẻ</button>
                  <button type="button" class="chip-btn js-view-mode ${filters.taskViewMode === "kanban" ? "is-active" : ""}" data-mode="kanban">⫼ Bảng Kanban</button>
                </div>`
              : ""
          }
        </div>

        <div class="filter-pills-row">
          <div class="filter-group">
            ${statusOptions
              .map((opt) => `<button type="button" class="chip-btn js-status-chip ${filters.taskStatus === opt.id ? "is-active" : ""}" data-status="${esc(opt.id)}">${esc(opt.label)}</button>`)
              .join("")}
          </div>
          ${
            route === "tasks" || route === "issues"
              ? `<div class="filter-group">
                  ${["all", "HR", "PR", "Event"]
                    .map((t) => `<button type="button" class="chip-btn js-team-chip ${filters.taskTeam === t ? "is-active" : ""}" data-team="${esc(t)}">${t === "all" ? "Tất cả mảng" : `Mảng ${t}`}</button>`)
                    .join("")}
                </div>`
              : ""
          }
          <span id="task-result-count" class="result-count"></span>
        </div>
      </section>

      <section id="task-results" aria-live="polite"></section>
    `;

    function updateTaskResults() {
      const q = normText(filters.taskQuery.trim());
      let list = getVisibleTasks(me);

      if (route === "mine") {
        list = list.filter((t) => isAssignedTo(t, me) && (me.role === "admin" || t.team === me.team));
      } else if (route === "issues") {
        list = list.filter((t) => getTaskFlags(t).length > 0);
      } else if (isTeamRoute) {
        list = list.filter((t) => t.team === route);
      }

      if ((route === "tasks" || route === "issues") && filters.taskTeam !== "all") {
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
          const hay = [t.title, t.detail, t.team, getPersonName(t.owner), getPersonName(t.support), ev ? ev.name : ""]
            .map(normText)
            .join(" ");
          return hay.includes(q);
        });
      }

      const countEl = document.getElementById("task-result-count");
      if (countEl) countEl.textContent = `Hiển thị ${list.length} công việc`;

      const resultsEl = document.getElementById("task-results");
      if (!resultsEl) return;

      if (list.length === 0) {
        resultsEl.innerHTML = `
          <div class="cozy-panel empty-state">
            ${route === "issues" && !q ? ART.allClearArt() : ART.emptyStateArt()}
            <h3 class="empty-state-title">${route === "issues" && !q ? "Mọi đầu việc đều đang ổn định!" : "Không có công việc phù hợp"}</h3>
            <p class="empty-state-desc">${route === "issues" && !q ? "Không có việc nào thiếu hạn, quá hạn hay bị chặn." : "Thử đổi bộ lọc hoặc giao việc mới nhé."}</p>
          </div>
        `;
      } else if (route === "tasks" && filters.taskViewMode === "kanban") {
        const cols = ["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"];
        resultsEl.innerHTML = `
          <div class="kanban-board">
            ${cols
              .map((colStatus) => {
                const items = list.filter((t) => t.status === colStatus);
                return `
                  <div class="kanban-col">
                    <div class="kanban-col-head">
                      <span class="pill ${statusTone(colStatus)}">${esc(colStatus)}</span>
                      <span>${items.length}</span>
                    </div>
                    ${items.map((t) => renderTaskCard(t, me)).join("")}
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      } else {
        resultsEl.innerHTML = `<div class="cards-grid">${list.map((t) => renderTaskCard(t, me)).join("")}</div>`;
      }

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
    const scopeSel = document.getElementById("task-scope-select");
    if (scopeSel) {
      scopeSel.addEventListener("change", () => {
        filters.taskScope = scopeSel.value;
        updateTaskResults();
      });
    }
    mountEl.querySelectorAll(".js-status-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.taskStatus = btn.dataset.status;
        mountEl.querySelectorAll(".js-status-chip").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateTaskResults();
      });
    });
    mountEl.querySelectorAll(".js-team-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.taskTeam = btn.dataset.team;
        mountEl.querySelectorAll(".js-team-chip").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateTaskResults();
      });
    });
    mountEl.querySelectorAll(".js-view-mode").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.taskViewMode = btn.dataset.mode;
        mountEl.querySelectorAll(".js-view-mode").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateTaskResults();
      });
    });

    updateTaskResults();
  }

  function renderTaskOrDeptPage(me, route) {
    const appEl = document.getElementById("app");
    const ctx = buildSheetContext(me);

    if (route === "HR") {
      appEl.innerHTML = `
        <section class="team-banner team-banner-HR">
          <div>
            <span class="section-kicker">Không gian Mảng HR</span>
            <h1 class="section-title">Mảng HR · KeepTrack 117 Thành viên & Nhân sự</h1>
            <p class="section-sub">${esc(TEAMS.HR.desc)}</p>
          </div>
          <div style="display:flex;align-items:center;gap:14px;">
            ${ART.deptArt.HR}
            ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task" data-default-team="HR">+ Giao việc HR</button>` : ""}
          </div>
        </section>

        <div class="subtabs">
          <button type="button" class="subtab-btn js-hr-tab ${filters.hrTab === "keeptrack" ? "is-active" : ""}" data-tab="keeptrack">📊 Bảng KeepTrack toàn CLB (${state.clubRoster.length})</button>
          <button type="button" class="subtab-btn js-hr-tab ${filters.hrTab === "tasks" ? "is-active" : ""}" data-tab="tasks">📋 Công việc mảng HR</button>
        </div>

        <div id="hr-tab-body"></div>
      `;

      appEl.querySelectorAll(".js-hr-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          filters.hrTab = btn.dataset.tab;
          renderTaskOrDeptPage(me, "HR");
        });
      });

      const body = document.getElementById("hr-tab-body");
      if (filters.hrTab === "keeptrack") SHEETS.renderHrKeepTrackPanel(ctx, body);
      else renderTaskSectionInto(me, "HR", body);
      bindActionButtons(me);
      return;
    }

    if (route === "PR") {
      appEl.innerHTML = `
        <section class="team-banner team-banner-PR">
          <div>
            <span class="section-kicker">Không gian Mảng PR</span>
            <h1 class="section-title">Mảng PR · BGK, Mentor & Lịch sử Cuộc họp CLB</h1>
            <p class="section-sub">${esc(TEAMS.PR.desc)}</p>
          </div>
          <div style="display:flex;align-items:center;gap:14px;">
            ${ART.deptArt.PR}
            ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task" data-default-team="PR">+ Giao việc PR</button>` : ""}
          </div>
        </section>

        <div class="subtabs">
          <button type="button" class="subtab-btn js-pr-tab ${filters.prTab === "partners" ? "is-active" : ""}" data-tab="partners">🤝 Sheet BGK · Mentor · Khách mời (${state.prPartners.length})</button>
          <button type="button" class="subtab-btn js-pr-tab ${filters.prTab === "meetings" ? "is-active" : ""}" data-tab="meetings">📝 Lịch sử & Báo cáo Họp CLB (${state.meetings.length})</button>
          <button type="button" class="subtab-btn js-pr-tab ${filters.prTab === "tasks" ? "is-active" : ""}" data-tab="tasks">📋 Công việc mảng PR</button>
        </div>

        <div id="pr-tab-body"></div>
      `;

      appEl.querySelectorAll(".js-pr-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          filters.prTab = btn.dataset.tab;
          renderTaskOrDeptPage(me, "PR");
        });
      });

      const body = document.getElementById("pr-tab-body");
      if (filters.prTab === "partners") SHEETS.renderPrPartnersPanel(ctx, body);
      else if (filters.prTab === "meetings") SHEETS.renderMeetingsPanel(ctx, body);
      else renderTaskSectionInto(me, "PR", body);
      bindActionButtons(me);
      return;
    }

    if (route === "Event") {
      const upcoming = getUpcomingEvents();
      appEl.innerHTML = `
        <section class="team-banner team-banner-Event">
          <div>
            <span class="section-kicker">Không gian Mảng Event</span>
            <h1 class="section-title">Mảng Event · Mini-Sheet từng Sự kiện & Hậu cần</h1>
            <p class="section-sub">${esc(TEAMS.Event.desc)}</p>
          </div>
          <div style="display:flex;align-items:center;gap:14px;">
            ${ART.deptArt.Event}
            ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task" data-default-team="Event">+ Giao việc Event</button>` : ""}
          </div>
        </section>

        <div class="subtabs">
          <button type="button" class="subtab-btn js-ev-tab ${filters.eventTeamTab === "workspaces" ? "is-active" : ""}" data-tab="workspaces">📊 Mini-Sheet Sự kiện sắp tới (${upcoming.length})</button>
          <button type="button" class="subtab-btn js-ev-tab ${filters.eventTeamTab === "tasks" ? "is-active" : ""}" data-tab="tasks">📋 Công việc mảng Event</button>
        </div>

        <div id="event-tab-body"></div>
      `;

      appEl.querySelectorAll(".js-ev-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          filters.eventTeamTab = btn.dataset.tab;
          renderTaskOrDeptPage(me, "Event");
        });
      });

      const body = document.getElementById("event-tab-body");
      if (filters.eventTeamTab === "workspaces") {
        body.innerHTML = `
          <div class="cards-grid">
            ${upcoming
              .map((ev) => {
                const wb = state.eventWorkbooks[ev.id] || createDefaultEventWorkbook(ev);
                const est = wb.budget.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
                const doneCk = wb.checklist.filter((c) => c.done).length;
                return `
                  <article class="task-card">
                    <div>
                      <div class="task-card-top">
                        <span class="mini-date-chip">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                        <span class="pill ${statusTone(ev.status)}">${esc(ev.status)}</span>
                      </div>
                      <h3 class="task-title">${esc(ev.name)}</h3>
                      ${ev.note ? `<div class="timeline-note">📌 ${esc(ev.note)}</div>` : ""}
                    </div>
                    <div style="display:grid;gap:10px;">
                      <div class="task-meta">
                        <span>📅 ${wb.timeline.length} mốc</span>
                        <span>💰 ${est.toLocaleString("vi-VN")} đ</span>
                        <span>✅ ${doneCk}/${wb.checklist.length} checklist</span>
                      </div>
                      <div class="task-foot">
                        <a href="#event/${esc(ev.id)}/timeline" class="btn btn-primary btn-sm" style="width:100%;">Mở Mini-Sheet Sự kiện →</a>
                      </div>
                    </div>
                  </article>`;
              })
              .join("")}
          </div>
        `;
      } else {
        renderTaskSectionInto(me, "Event", body);
      }
      bindActionButtons(me);
      return;
    }

    const metaMap = {
      mine: {
        kicker: me.role === "admin" ? "Cá nhân" : `Mảng ${me.team} · Gen 6`,
        title: me.role === "admin" ? "Việc của tôi" : `Việc ${me.team} của tôi`,
        desc:
          me.role === "admin"
            ? `Đầu việc gắn trực tiếp với ${me.name}.`
            : `Chỉ hiển thị các đầu việc mảng ${me.team} giao riêng cho ${me.name} (${me.email}) hoặc giao cả mảng ${me.team}.`,
      },
      tasks: { kicker: "Điều phối tổng", title: "Giao việc & Theo dõi", desc: "Chuyển đổi giữa Lưới thẻ và Bảng Kanban, bấm 🔔 để gửi nhắc nhở ngay." },
      issues: { kicker: "Cần chú ý", title: "Việc cần xử lý", desc: "Tổng hợp các việc thiếu người, thiếu hạn, quá hạn hoặc đang bị chặn." },
    };
    const meta = metaMap[route];

    const quickToolBtn =
      route === "mine" && me.team === "HR"
        ? `<a href="#HR/keeptrack" class="btn btn-green btn-sm">📊 Mở nhanh Bảng KeepTrack 117 TV →</a>`
        : route === "mine" && me.team === "PR"
        ? `<a href="#PR/partners" class="btn btn-red btn-sm">🤝 Sheet BGK & Mentor →</a><a href="#PR/meetings" class="btn btn-yellow btn-sm">📝 Biên bản họp →</a>`
        : route === "mine" && me.team === "Event"
        ? `<a href="#Event/workspaces" class="btn btn-primary btn-sm">📊 Mở Mini-Sheet Sự kiện →</a>`
        : "";

    const personalScratchpad =
      route === "mine"
        ? `
          <aside class="scratchpad-box">
            <strong>📌 Ghi chú nháp cá nhân của ${esc(me.name)}</strong>
            <span class="person-sub" style="margin-left:8px;">(Chỉ tài khoản của bạn thấy · tự lưu trên trình duyệt)</span>
            <textarea id="personal-note-input" placeholder="Ghi nhanh to-do lặt vặt, tên bạn cần nhắn tin nhắc, hoặc ý tưởng của riêng bạn...">${esc(
              (state.personalNotes && state.personalNotes[me.id]) || ""
            )}</textarea>
          </aside>
        `
        : "";

    appEl.innerHTML = `
      <div class="section-head" style="margin-bottom:16px;">
        <div>
          <span class="section-kicker">${esc(meta.kicker)}</span>
          <h1 class="section-title">${esc(meta.title)}</h1>
          <p class="section-sub">${esc(meta.desc)}</p>
        </div>
        <div class="section-actions">
          ${quickToolBtn}
          ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task">+ Giao việc & Nhắc mail</button>` : ""}
        </div>
      </div>
      <div id="task-page-body"></div>
      ${personalScratchpad}
    `;

    const noteInp = document.getElementById("personal-note-input");
    if (noteInp) {
      noteInp.addEventListener("input", () => {
        if (!state.personalNotes) state.personalNotes = {};
        state.personalNotes[me.id] = noteInp.value;
        saveState();
      });
    }

    renderTaskSectionInto(me, route, document.getElementById("task-page-body"));
    bindActionButtons(me);
  }

  // ---------- Meetings Standalone Page (#meetings) ----------
  function renderMeetingsPage(me) {
    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="section-head" style="margin-bottom:16px;">
        <div>
          <span class="section-kicker">Biên bản & Báo cáo CLB</span>
          <h1 class="section-title">Lịch sử Cuộc họp CLB</h1>
          <p class="section-sub">PR thư ký ghi lại quyết định sau mỗi cuộc họp, lưu báo cáo và chuyển Action Items thành việc giao ngay.</p>
        </div>
      </div>
      <div id="meetings-mount"></div>
    `;
    SHEETS.renderMeetingsPanel(buildSheetContext(me), document.getElementById("meetings-mount"));
  }

  // ---------- Events Page (#events) ----------
  function renderEventsPage(me) {
    const uniqueMonths = Array.from(
      new Set(state.events.map((e) => (e.date ? e.date.slice(0, 7) : "")).filter(Boolean))
    ).sort();

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="section-head" style="margin-bottom:16px;">
        <div>
          <span class="section-kicker">Học kỳ 1 · 2026 – 2027</span>
          <h1 class="section-title">Lịch sự kiện & Mini-Sheet Quản lý</h1>
          <p class="section-sub">Mỗi sự kiện đều có sẵn Mini-Sheet gồm Timeline, Dự trù tài chính, Rủi ro, Checklist & BGK/Mentor.</p>
        </div>
        <div class="section-actions">
          <a href="${esc(ROADMAP_URL)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">Roadmap gốc ↗</a>
          ${
            me.role === "admin"
              ? `<button type="button" id="lock-completed-events-btn" class="btn btn-yellow btn-sm">🔒 Khóa hết sự kiện đã xong</button>
                 <button type="button" class="btn btn-primary btn-sm js-add-event">+ Thêm sự kiện</button>`
              : ""
          }
        </div>
      </div>

      <section class="search-toolbar">
        <div class="google-search-row">
          <div class="google-search-box">
            <input id="event-search-input" type="search" value="${esc(filters.eventQuery)}" placeholder="Tìm sự kiện theo tên hoặc giai đoạn..." />
            <button id="event-clear-btn" type="button" class="google-clear-btn ${filters.eventQuery ? "" : "hidden"}">✕</button>
            <button type="button" class="google-search-cap" aria-label="Tìm">🔍</button>
          </div>
          <select id="event-month-select" class="select-pill">
            <option value="all" ${filters.eventMonth === "all" ? "selected" : ""}>Cả học kỳ</option>
            ${uniqueMonths.map((ym) => {
              const [y, m] = ym.split("-");
              return `<option value="${esc(ym)}" ${filters.eventMonth === ym ? "selected" : ""}>Tháng ${m}/${y}</option>`;
            }).join("")}
          </select>
        </div>
        <div class="filter-pills-row">
          <div class="filter-group">
            ${[
              { id: "all", label: "Tất cả" },
              { id: "upcoming", label: "Sắp tới" },
              { id: "done", label: "Hoàn thành" },
              { id: "pending", label: "Chờ chốt / Dự kiến" },
            ]
              .map((opt) => `<button type="button" class="chip-btn js-event-status-chip ${filters.eventStatus === opt.id ? "is-active" : ""}" data-status="${esc(opt.id)}">${esc(opt.label)}</button>`)
              .join("")}
          </div>
          <span id="event-result-count" class="result-count"></span>
        </div>
      </section>

      <section id="event-results" aria-live="polite"></section>
    `;

    function updateEventResults() {
      const q = normText(filters.eventQuery.trim());
      let list = sortEventsChronologically(state.events);
      if (filters.eventMonth !== "all") list = list.filter((e) => e.date && e.date.startsWith(filters.eventMonth));
      if (filters.eventStatus === "upcoming") list = list.filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy");
      else if (filters.eventStatus === "done") list = list.filter((e) => e.status === "Hoàn thành");
      else if (filters.eventStatus === "pending") list = list.filter((e) => e.status === "Chờ chốt ngày" || e.status === "Dự kiến");
      if (q) list = list.filter((e) => [e.name, e.phase, e.type, e.note].map(normText).join(" ").includes(q));

      document.getElementById("event-result-count").textContent = `${list.length} sự kiện`;
      const resultsEl = document.getElementById("event-results");
      if (list.length === 0) {
        resultsEl.innerHTML = `<div class="cozy-panel empty-state">${ART.emptyStateArt()}<h3 class="empty-state-title">Chưa có sự kiện phù hợp</h3></div>`;
        return;
      }

      const groups = new Map();
      list.forEach((ev) => {
        const key = ev.date && ev.date.length >= 7 ? `Tháng ${ev.date.slice(5, 7)}/${ev.date.slice(0, 4)}` : "Chưa chốt ngày";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(ev);
      });

      resultsEl.innerHTML = Array.from(groups.entries())
        .map(([monthTitle, evs]) => `
          <div class="month-group">
            <div class="month-heading">🗓️ ${esc(monthTitle)}</div>
            <div class="events-list">
              ${evs
                .map((ev) => {
                  const locked = !!ev.lockedForMembers;
                  const blockedForMe = me.role !== "admin" && (locked || me.canViewEvents === false);
                  return `
                  <article class="event-row ${locked ? "is-locked-row" : ""}">
                    <div class="event-date-box">
                      <div class="event-date-main">${esc(formatRangeVN(ev.date, ev.endDate))}</div>
                      <div class="event-type-mini">${esc(ev.type || "Sự kiện")}</div>
                    </div>
                    <div>
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                        ${
                          blockedForMe
                            ? `<span class="event-body-title">${esc(ev.name)}</span>`
                            : `<a href="#event/${esc(ev.id)}" class="event-body-title" style="text-decoration:underline;text-decoration-color:var(--g-blue);">${esc(ev.name)}</a>`
                        }
                        <span class="pill ${statusTone(ev.status)}">${esc(ev.status)}</span>
                        ${locked ? `<span class="lock-badge">🔒 Đã khóa với TV</span>` : ""}
                      </div>
                      ${ev.phase ? `<div class="event-phase">Giai đoạn: ${esc(ev.phase)}</div>` : ""}
                      ${ev.note ? `<div class="timeline-note">📌 ${esc(ev.note)}</div>` : ""}
                    </div>
                    <div class="event-actions">
                      ${
                        blockedForMe
                          ? `<span class="lock-badge">🔒 Admin đã cấm truy cập</span>`
                          : `<a href="#event/${esc(ev.id)}" class="btn btn-primary btn-sm">Mở Mini-Sheet →</a>`
                      }
                      ${!blockedForMe && ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-green btn-sm">Sheet gốc ↗</a>` : ""}
                      ${
                        me.role === "admin"
                          ? `<button type="button" class="btn ${locked ? "btn-red" : "btn-soft"} btn-sm js-toggle-ev-lock" data-event-id="${esc(ev.id)}">${locked ? "🔒 Mở khóa" : "🔓 Cấm TV"}</button>
                             <button type="button" class="btn btn-soft btn-sm js-edit-event" data-event-id="${esc(ev.id)}">Sửa</button>`
                          : ""
                      }
                    </div>
                  </article>`;
                })
                .join("")}
            </div>
          </div>`)
        .join("");

      resultsEl.querySelectorAll(".js-toggle-ev-lock").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ev = state.events.find((e) => e.id === btn.dataset.eventId);
          if (!ev) return;
          ev.lockedForMembers = !ev.lockedForMembers;
          saveState();
          showToast(
            ev.lockedForMembers
              ? `🔒 Đã cấm thành viên truy cập "${ev.name}".`
              : `🔓 Đã mở lại "${ev.name}" cho thành viên.`
          );
          updateEventResults();
        });
      });

      bindActionButtons(me);
    }

    const lockDoneBtn = document.getElementById("lock-completed-events-btn");
    if (lockDoneBtn) {
      lockDoneBtn.addEventListener("click", () => {
        let count = 0;
        state.events.forEach((ev) => {
          if (ev.status === "Hoàn thành") {
            ev.lockedForMembers = true;
            count++;
          }
        });
        saveState();
        showToast(`🔒 Đã khóa quyền truy cập đối với ${count} sự kiện đã hoàn thành!`);
        updateEventResults();
      });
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
    document.getElementById("event-month-select").addEventListener("change", (e) => {
      filters.eventMonth = e.target.value;
      updateEventResults();
    });
    appEl.querySelectorAll(".js-event-status-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.eventStatus = btn.dataset.status;
        appEl.querySelectorAll(".js-event-status-chip").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateEventResults();
      });
    });

    bindActionButtons(me);
    updateEventResults();
  }

  // ---------- People & Gmail Accounts Page (#people) ----------
  function renderPeoplePage(me) {
    const lockedEventsCount = state.events.filter((e) => e.lockedForMembers).length;
    const hrLocked = !!(state.accessControl && state.accessControl.hrKeepTrackReadOnly);
    const prLocked = !!(state.accessControl && state.accessControl.prSheetReadOnly);

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="section-head" style="margin-bottom:16px;">
        <div>
          <span class="section-kicker">Quản trị & Kiểm soát truy cập</span>
          <h1 class="section-title">Phân quyền Dữ liệu & Tài khoản Operation Gen 6</h1>
          <p class="section-sub">Cấm/mở quyền truy cập sự kiện đã hoàn thành, khóa chỉnh sửa Sheet theo mảng, và quản lý Gmail đăng nhập của 2 Admin + 10 Gen 6.</p>
        </div>
        <div class="section-actions">
          <a href="${esc(MEMBER_SHEET_URL)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">Mở Sheet Danh sách gốc ↗</a>
          <button type="button" id="add-op-member-btn" class="btn btn-primary btn-sm">+ Thêm thành viên / Gmail</button>
        </div>
      </div>

      <section class="access-grid" aria-label="Bảng khóa truy cập nhanh">
        <div class="access-toggle-card">
          <div>
            <strong>🔒 Sự kiện đã hoàn thành</strong>
            <div class="person-sub">Đang khóa ${lockedEventsCount}/${state.events.length} sự kiện với thành viên</div>
          </div>
          <a href="#events" class="btn btn-yellow btn-xs">Chỉnh từng sự kiện →</a>
        </div>

        <div class="access-toggle-card">
          <div>
            <strong>📊 Bảng HR KeepTrack</strong>
            <div class="person-sub">${hrLocked ? "🔒 Đang cấm thành viên HR chỉnh sửa" : "🔓 Thành viên HR được tick & chỉnh sửa"}</div>
          </div>
          <button type="button" id="toggle-hr-ro" class="btn ${hrLocked ? "btn-red" : "btn-green"} btn-xs">
            ${hrLocked ? "Mở lại quyền sửa" : "Khóa chỉnh sửa"}
          </button>
        </div>

        <div class="access-toggle-card">
          <div>
            <strong>🤝 Sheet PR & Biên bản họp</strong>
            <div class="person-sub">${prLocked ? "🔒 Đang cấm thành viên PR chỉnh sửa" : "🔓 Thành viên PR được cập nhật & ghi họp"}</div>
          </div>
          <button type="button" id="toggle-pr-ro" class="btn ${prLocked ? "btn-red" : "btn-green"} btn-xs">
            ${prLocked ? "Mở lại quyền sửa" : "Khóa chỉnh sửa"}
          </button>
        </div>
      </section>

      <div class="subtabs">
        <button type="button" class="subtab-btn js-ppl-tab ${filters.peopleTab === "operation" ? "is-active" : ""}" data-tab="operation">⚡ Tài khoản truy cập (${state.people.length}: 2 Admin & Gen 6)</button>
        <button type="button" class="subtab-btn js-ppl-tab ${filters.peopleTab === "all" ? "is-active" : ""}" data-tab="all">🏫 Danh bạ toàn CLB (${state.clubRoster.length} · HR KeepTrack)</button>
      </div>

      <section class="search-toolbar">
        <div class="google-search-row">
          <div class="google-search-box">
            <input id="people-search-input" type="search" value="${esc(filters.peopleQuery)}" placeholder="Tìm theo tên, Gmail, MSSV hoặc Ban/Mảng..." />
            <button id="people-clear-btn" type="button" class="google-clear-btn ${filters.peopleQuery ? "" : "hidden"}">✕</button>
            <button type="button" class="google-search-cap" aria-label="Tìm">🔍</button>
          </div>
        </div>
        <div class="filter-pills-row">
          <div class="filter-group">
            ${(filters.peopleTab === "operation" ? ["all", "Chung", "HR", "PR", "Event"] : ["all", "Operation", "Developer", "Marcom", "Inno"])
              .map((t) => `<button type="button" class="chip-btn js-people-team-chip ${filters.peopleTeam === t ? "is-active" : ""}" data-team="${esc(t)}">${t === "all" ? "Tất cả" : t === "Chung" ? "Ban Điều Hành" : t}</button>`)
              .join("")}
          </div>
          <span id="people-result-count" class="result-count"></span>
        </div>
      </section>

      <section id="people-results" aria-live="polite"></section>
    `;

    appEl.querySelectorAll(".js-ppl-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.peopleTab = btn.dataset.tab;
        filters.peopleTeam = "all";
        renderPeoplePage(me);
      });
    });

    document.getElementById("add-op-member-btn").addEventListener("click", () => showAdminPersonModal(null));
    document.getElementById("toggle-hr-ro").addEventListener("click", () => {
      state.accessControl.hrKeepTrackReadOnly = !state.accessControl.hrKeepTrackReadOnly;
      saveState();
      showToast(state.accessControl.hrKeepTrackReadOnly ? "🔒 Đã khóa chỉnh sửa HR KeepTrack với thành viên." : "🔓 Đã mở quyền chỉnh sửa HR KeepTrack.");
      renderPeoplePage(me);
    });
    document.getElementById("toggle-pr-ro").addEventListener("click", () => {
      state.accessControl.prSheetReadOnly = !state.accessControl.prSheetReadOnly;
      saveState();
      showToast(state.accessControl.prSheetReadOnly ? "🔒 Đã khóa chỉnh sửa Sheet PR với thành viên." : "🔓 Đã mở quyền chỉnh sửa Sheet PR.");
      renderPeoplePage(me);
    });

    function updatePeopleResults() {
      const q = normText(filters.peopleQuery.trim());
      const resultsEl = document.getElementById("people-results");

      if (filters.peopleTab === "operation") {
        let list = state.people;
        if (filters.peopleTeam !== "all") list = list.filter((p) => p.team === filters.peopleTeam);
        if (q) list = list.filter((p) => [p.name, p.email, p.id, p.mssv, p.team, `gen ${p.gen}`].map(normText).join(" ").includes(q));
        document.getElementById("people-result-count").textContent = `${list.length} tài khoản Operation`;

        resultsEl.innerHTML = `
          <div class="people-grid">
            ${list
              .map((p) => {
                const openLoad = state.tasks.filter((t) => isOpenTask(t) && (t.owner === p.id || t.support === p.id)).length;
                return `
                  <article class="person-card">
                    <div class="person-head">
                      <div class="avatar-ring"><div class="avatar-core">${esc(getInitials(p.name))}</div></div>
                      <div style="min-width:0;">
                        <h3 class="person-name">${esc(p.name)}</h3>
                        <div class="person-sub">✉️ ${esc(p.email || "Chưa có Gmail")}</div>
                        <div class="person-sub">Gen ${esc(p.gen)}${p.khoa ? " · " + esc(p.khoa) : ""}${p.mssv ? " · " + esc(p.mssv) : ""}</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <span class="pill ${p.role === "admin" ? "pill-yellow" : teamPillClass(p.team)}">${p.role === "admin" ? "Admin Operation" : esc(p.team)}</span>
                      <span class="pill ${p.active ? "pill-green" : "pill-red"}">${p.active ? "Hoạt động" : "🔒 Đã khóa đăng nhập"}</span>
                      ${p.canEditSheets === false ? `<span class="lock-badge">🔒 Chỉ xem Sheet</span>` : ""}
                      ${p.canViewEvents === false ? `<span class="lock-badge">🔒 Cấm mở Event</span>` : ""}
                      <span class="pill pill-blue">${openLoad} việc mở</span>
                      ${p.emailPending ? `<span class="pill pill-yellow">Cần cập nhật Gmail</span>` : ""}
                    </div>
                    <div class="task-foot">
                      <span class="person-sub">${esc(p.id)}</span>
                      <button type="button" class="btn btn-soft btn-xs js-edit-person" data-person-id="${esc(p.id)}">Sửa Gmail / Quyền</button>
                    </div>
                  </article>`;
              })
              .join("")}
          </div>`;
      } else {
        let list = state.clubRoster;
        if (filters.peopleTeam !== "all") list = list.filter((m) => m.ban === filters.peopleTeam);
        if (q) list = list.filter((m) => [m.name, m.email, m.schoolEmail, m.mssv, m.ban, m.mang, `gen ${m.gen}`].map(normText).join(" ").includes(q));
        document.getElementById("people-result-count").textContent = `${list.length}/${state.clubRoster.length} thành viên CLB`;

        resultsEl.innerHTML = `
          <div class="sheet-card">
            <div class="sheet-scroll">
              <table class="sheet-table">
                <thead>
                  <tr>
                    <th style="width:54px;">STT</th>
                    <th>Họ và tên</th>
                    <th>Ban / Mảng</th>
                    <th>Gen / Khóa</th>
                    <th>MSSV</th>
                    <th>Gmail đăng nhập</th>
                  </tr>
                </thead>
                <tbody>
                  ${list
                    .map(
                      (m) => `
                      <tr>
                        <td>${esc(m.stt)}</td>
                        <td><strong>${esc(m.name)}</strong></td>
                        <td><span class="pill pill-neutral">${esc(m.ban)}${m.mang ? " · " + esc(m.mang) : ""}</span></td>
                        <td>Gen ${esc(m.gen)} ${esc(m.khoa)}</td>
                        <td>${esc(m.mssv)}</td>
                        <td>${m.email ? esc(m.email) : `<span class="person-sub">Chưa cập nhật</span>`}</td>
                      </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>`;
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
    appEl.querySelectorAll(".js-people-team-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.peopleTeam = btn.dataset.team;
        appEl.querySelectorAll(".js-people-team-chip").forEach((b) => b.classList.toggle("is-active", b === btn));
        updatePeopleResults();
      });
    });

    updatePeopleResults();
  }

  // ---------- Modals ----------
  const modal = document.getElementById("modal");
  const modalForm = document.getElementById("modal-form");

  function openModal(innerHtml, onMount) {
    modalForm.innerHTML = `
      <div class="modal-ribbon" aria-hidden="true">
        <span class="seg-blue"></span>
        <span class="seg-red"></span>
        <span class="seg-yellow"></span>
        <span class="seg-green"></span>
      </div>
      <div class="modal-body">${innerHtml}</div>
    `;
    modal.showModal();
    modalForm.querySelectorAll(".js-close-modal").forEach((btn) => {
      btn.addEventListener("click", () => modal.close());
    });
    if (onMount) onMount(modalForm, modal);
  }

  function showAdminTaskModal(me, taskId, defaultTeam, prefillFromMeeting) {
    const existing = taskId ? state.tasks.find((t) => t.id === taskId) : null;
    const task = existing
      ? deepClone(existing)
      : {
          id: "",
          title: prefillFromMeeting ? prefillFromMeeting.actionItem.text : "",
          team: prefillFromMeeting ? prefillFromMeeting.actionItem.team || "PR" : defaultTeam || "HR",
          audience: "person",
          owner: prefillFromMeeting ? prefillFromMeeting.actionItem.ownerId || "" : "",
          support: "",
          due: prefillFromMeeting ? prefillFromMeeting.actionItem.due || "" : "",
          priority: "Trung bình",
          eventId: "",
          status: "Chưa bắt đầu",
          detail: prefillFromMeeting ? `Từ biên bản họp: ${prefillFromMeeting.meeting.title}` : "",
          progress: {},
        };

    const selectableMembers = state.people.filter(
      (p) => p.role === "member" && (p.active || p.id === task.owner || p.id === task.support)
    );

    const memberOptions = (selectedId) =>
      `<option value="">-- Chưa chọn --</option>` +
      selectableMembers
        .map(
          (m) =>
            `<option value="${esc(m.id)}" ${m.id === selectedId ? "selected" : ""}>[${esc(m.team)} · G${esc(m.gen)}] ${esc(m.name)} (${esc(m.email)})</option>`
        )
        .join("");

    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">${existing ? "Chỉnh sửa công việc" : "Giao việc mới & Nhắc mail"}</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>

        <div class="form-stack">
          <div class="field">
            <label for="f-task-title">Tên việc *</label>
            <input id="f-task-title" required value="${esc(task.title)}" placeholder="VD: Chuẩn bị check-in Onboarding Gen 6" />
          </div>

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-team">Mảng</label>
              <select id="f-task-team">
                ${["HR", "PR", "Event"].map((tm) => `<option value="${tm}" ${task.team === tm ? "selected" : ""}>${tm}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-task-priority">Mức độ ưu tiên</label>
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
              <label for="f-task-event">Gắn với sự kiện (tùy chọn)</label>
              <select id="f-task-event">
                <option value="">-- Không gắn sự kiện --</option>
                ${state.events.map((ev) => `<option value="${esc(ev.id)}" ${task.eventId === ev.id ? "selected" : ""}>${esc(ev.name)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-audience">Kiểu giao</label>
              <select id="f-task-audience">
                <option value="person" ${task.audience !== "team" ? "selected" : ""}>Giao riêng</option>
                <option value="team" ${task.audience === "team" ? "selected" : ""}>Giao cả mảng</option>
              </select>
            </div>
            <div class="field">
              <label for="f-task-due">Deadline</label>
              <input id="f-task-due" type="date" value="${esc(task.due)}" />
            </div>
          </div>

          <div id="assignment-people" class="form-two-col ${task.audience === "team" ? "hidden" : ""}">
            <div class="field">
              <label for="f-task-owner">Người phụ trách</label>
              <select id="f-task-owner">${memberOptions(task.owner)}</select>
            </div>
            <div class="field">
              <label for="f-task-support">Hỗ trợ</label>
              <select id="f-task-support">${memberOptions(task.support)}</select>
            </div>
          </div>

          <div class="field">
            <label for="f-task-detail">Đầu ra / Ghi chú</label>
            <textarea id="f-task-detail" placeholder="Mô tả đầu ra mong muốn...">${esc(task.detail)}</textarea>
          </div>

          <label class="checkbox-row" style="background:var(--g-blue-soft);border-color:var(--g-blue);">
            <input id="f-send-notify" type="checkbox" checked />
            <span><strong>🔔 Gửi thông báo & nhắc Email cho người nhận</strong> ("Trưởng ban Operation vừa giao bạn công việc mới — vào check ngay!")</span>
          </label>

          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>

        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu & Gửi nhắc việc</button>
        </div>
      `,
      () => {
        const audienceSel = document.getElementById("f-task-audience");
        const peopleGroup = document.getElementById("assignment-people");
        audienceSel.addEventListener("change", () => {
          peopleGroup.classList.toggle("hidden", audienceSel.value === "team");
        });

        modalForm.onsubmit = (e) => {
          e.preventDefault();
          const title = document.getElementById("f-task-title").value.trim();
          const team = document.getElementById("f-task-team").value;
          const priority = document.getElementById("f-task-priority").value;
          const status = document.getElementById("f-task-status").value;
          const eventId = document.getElementById("f-task-event").value;
          const audience = audienceSel.value;
          const due = document.getElementById("f-task-due").value;
          const owner = audience === "team" ? "" : document.getElementById("f-task-owner").value;
          const support = audience === "team" ? "" : document.getElementById("f-task-support").value;
          const detail = document.getElementById("f-task-detail").value.trim();
          const sendNotify = document.getElementById("f-send-notify").checked;

          if (!title) {
            const errEl = document.getElementById("form-error");
            errEl.textContent = "Vui lòng nhập tên công việc.";
            errEl.classList.remove("hidden");
            return;
          }

          let savedTask = existing;
          if (existing) {
            const resetProgress = existing.audience !== audience || existing.team !== team;
            Object.assign(existing, {
              title, team, priority, status, eventId, audience, due, owner, support, detail,
              progress: resetProgress ? {} : existing.progress || {},
            });
          } else {
            const nextNum = state.tasks.reduce((mx, item) => {
              const m = /^t(\d+)$/.exec(item.id);
              return m ? Math.max(mx, Number(m[1])) : mx;
            }, 0) + 1;
            savedTask = {
              id: `t${nextNum}`,
              title, team, priority, status, eventId, audience, due, owner, support, detail,
              progress: {},
              lastNudgedAt: "",
            };
            state.tasks.unshift(savedTask);
            if (prefillFromMeeting && prefillFromMeeting.actionItem) {
              prefillFromMeeting.actionItem.convertedTaskId = savedTask.id;
            }
          }

          saveState();
          modal.close();
          renderApp();

          if (sendNotify) {
            const dispatchInfo = dispatchTaskNotification(me, savedTask, false);
            if (dispatchInfo) {
              renderNotificationsPopover(me);
              showEmailDispatchModal(dispatchInfo);
              return;
            }
          }
          showToast("Đã lưu công việc!");
        };
      }
    );
  }

  function showMemberTaskModal(me, taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const currentStatus = getMemberEffectiveStatus(task, me);
    const memberStatuses = TASK_STATUSES.slice(0, 4);

    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">Cập nhật tiến độ</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <div class="cozy-panel" style="padding:14px 16px;">
            <span class="pill ${teamPillClass(task.team)}" style="margin-bottom:6px;">${esc(task.team)}</span>
            <div style="font-weight:700;font-size:16px;">${esc(task.title)}</div>
            ${task.detail ? `<p class="task-detail" style="margin-top:4px;">${esc(task.detail)}</p>` : ""}
          </div>
          <div class="field">
            <label for="f-member-status">Tiến độ của bạn</label>
            <select id="f-member-status">
              ${memberStatuses.map((st) => `<option value="${esc(st)}" ${currentStatus === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu tiến độ</button>
        </div>
      `,
      () => {
        modalForm.onsubmit = (e) => {
          e.preventDefault();
          const nextStatus = document.getElementById("f-member-status").value;
          if (task.audience === "team") {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = nextStatus;
          } else {
            task.status = nextStatus;
          }
          saveState();
          modal.close();
          showToast("Đã lưu tiến độ của bạn!");
          renderApp();
        };
      }
    );
  }

  function showAdminEventModal(eventId) {
    const existing = eventId ? state.events.find((ev) => ev.id === eventId) : null;
    const ev = existing ? deepClone(existing) : { name: "", date: "", endDate: "", status: "Chưa bắt đầu", type: "Key event", phase: "", note: "", url: "" };

    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">${existing ? "Chỉnh sửa sự kiện" : "+ Thêm sự kiện mới (tự tạo sẵn Mini-Sheet)"}</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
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
              <input id="f-ev-end" type="date" value="${esc(ev.endDate)}" />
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
              <label for="f-ev-phase">Giai đoạn</label>
              <input id="f-ev-phase" value="${esc(ev.phase)}" />
            </div>
          </div>
          <div class="field">
            <label for="f-ev-url">Link Google Sheet gốc (tùy chọn)</label>
            <input id="f-ev-url" type="url" value="${esc(ev.url)}" placeholder="https://docs.google.com/spreadsheets/d/..." />
          </div>
          <div class="field">
            <label for="f-ev-note">Ghi chú / Lịch trùng</label>
            <textarea id="f-ev-note">${esc(ev.note)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu sự kiện</button>
        </div>
      `,
      () => {
        modalForm.onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById("f-ev-name").value.trim();
          const date = document.getElementById("f-ev-date").value;
          const endDate = document.getElementById("f-ev-end").value || date;
          const status = document.getElementById("f-ev-status").value;
          const phase = document.getElementById("f-ev-phase").value.trim();
          const url = document.getElementById("f-ev-url").value.trim();
          const note = document.getElementById("f-ev-note").value.trim();
          const errEl = document.getElementById("form-error");

          if (!name) {
            errEl.textContent = "Vui lòng nhập tên sự kiện.";
            errEl.classList.remove("hidden");
            return;
          }
          if (url && !SHEET_URL_RE.test(url)) {
            errEl.textContent = "Dán link Google Sheet hợp lệ (bắt đầu bằng https://docs.google.com/spreadsheets/d/).";
            errEl.classList.remove("hidden");
            return;
          }

          if (existing) {
            Object.assign(existing, { name, date, endDate, status, phase, url, note });
          } else {
            const newEv = { id: `ev-${Date.now()}`, name, date, endDate, status, type: "Key event", phase, url, note };
            state.events.push(newEv);
            state.eventWorkbooks[newEv.id] = createDefaultEventWorkbook(newEv);
          }
          saveState();
          modal.close();
          showToast("Đã lưu sự kiện và khởi tạo sẵn Mini-Sheet!");
          renderApp();
        };
      }
    );
  }

  function showAdminPersonModal(personId) {
    const existing = personId ? state.people.find((p) => p.id === personId) : null;
    const p = existing ? deepClone(existing) : { name: "", email: "", role: "member", team: "Event", gen: 6, mssv: "", khoa: "K71", active: true };

    openModal(
      `
        <div class="modal-head">
          <h2 id="modal-title" class="modal-title">${existing ? "Cập nhật thành viên & Gmail" : "+ Thêm tài khoản thành viên mới"}</h2>
          <button type="button" class="btn btn-ghost btn-sm js-close-modal">Đóng</button>
        </div>
        <div class="form-stack">
          <div class="field">
            <label for="f-p-name">Họ và tên *</label>
            <input id="f-p-name" required value="${esc(p.name)}" placeholder="VD: Nguyễn Văn A" />
          </div>
          <div class="field">
            <label for="f-p-email">Gmail đăng nhập Google *</label>
            <input id="f-p-email" type="email" required value="${esc(p.email)}" placeholder="tenban@gmail.com" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-p-team">Mảng</label>
              <select id="f-p-team">
                ${["Chung", "HR", "PR", "Event"].map((tm) => `<option value="${tm}" ${p.team === tm ? "selected" : ""}>${tm === "Chung" ? "Ban Điều Hành" : tm}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="f-p-role">Phân quyền</label>
              <select id="f-p-role">
                <option value="member" ${p.role !== "admin" ? "selected" : ""}>Thành viên (Member)</option>
                <option value="admin" ${p.role === "admin" ? "selected" : ""}>Quản trị Operation (Admin)</option>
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
          <div class="field">
            <label for="f-p-pw">${existing ? "Đặt lại mật khẩu mới (bỏ trống nếu giữ nguyên)" : "Mật khẩu đăng nhập ban đầu *"}</label>
            <input id="f-p-pw" type="text" placeholder="${existing ? "Nhập mật khẩu mới nếu muốn cấp lại..." : "VD: Ope@2026"}" ${existing ? "" : "required"} />
          </div>
          <label class="checkbox-row">
            <input id="f-p-active" type="checkbox" ${p.active ? "checked" : ""} />
            <span>Cho phép tài khoản này đăng nhập bằng Gmail</span>
          </label>
          <label class="checkbox-row">
            <input id="f-p-edit-sheets" type="checkbox" ${p.canEditSheets !== false ? "checked" : ""} />
            <span>Cho phép chỉnh sửa dữ liệu trong Sheet mảng & Mini-Sheet sự kiện</span>
          </label>
          <label class="checkbox-row">
            <input id="f-p-view-events" type="checkbox" ${p.canViewEvents !== false ? "checked" : ""} />
            <span>Cho phép truy cập dữ liệu Mini-Sheet các sự kiện đang mở</span>
          </label>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-soft js-close-modal">Hủy</button>
          <button type="submit" class="btn btn-primary">Lưu tài khoản & phân quyền</button>
        </div>
      `,
      () => {
        modalForm.onsubmit = async (e) => {
          e.preventDefault();
          const name = document.getElementById("f-p-name").value.trim();
          const email = document.getElementById("f-p-email").value.trim().toLowerCase();
          const pwReset = document.getElementById("f-p-pw").value;
          const err = document.getElementById("form-error");

          if (!name || !email) {
            err.textContent = "Vui lòng nhập đầy đủ Họ tên và Gmail.";
            err.classList.remove("hidden");
            return;
          }
          if (!existing && (!pwReset || pwReset.length < 4)) {
            err.textContent = "Vui lòng đặt mật khẩu ban đầu (ít nhất 4 ký tự).";
            err.classList.remove("hidden");
            return;
          }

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
          if (pwReset) {
            payload.passwordHash = await hashPassword(pwReset);
          }

          if (existing) {
            Object.assign(existing, payload);
          } else {
            state.people.push({
              id: `OP-${Date.now().toString().slice(-4)}`,
              title: payload.role === "admin" ? "Quản trị Operation" : `Thành viên ${payload.team} · Gen ${payload.gen}`,
              khoa: "K71",
              ...payload,
            });
          }
          saveState();
          modal.close();
          showToast(`Đã lưu tài khoản Google cho ${name}!`);
          renderApp();
        };
      }
    );
  }

  function bindActionButtons(me) {
    document.querySelectorAll(".js-add-task").forEach((btn) => {
      btn.onclick = () => showAdminTaskModal(me, null, btn.dataset.defaultTeam || "HR");
    });
    document.querySelectorAll(".js-edit-task").forEach((btn) => {
      btn.onclick = () => {
        if (me.role === "admin") showAdminTaskModal(me, btn.dataset.taskId);
        else showMemberTaskModal(me, btn.dataset.taskId);
      };
    });
    document.querySelectorAll(".js-nudge-task").forEach((btn) => {
      btn.onclick = () => {
        const task = state.tasks.find((t) => t.id === btn.dataset.taskId);
        if (!task) return;
        const dispatchInfo = dispatchTaskNotification(me, task, true);
        if (dispatchInfo) {
          renderNotificationsPopover(me);
          showEmailDispatchModal(dispatchInfo);
        } else {
          showToast("Công việc này chưa gán người phụ trách để nhắc!");
        }
      };
    });
    document.querySelectorAll(".js-add-event").forEach((btn) => {
      btn.onclick = () => showAdminEventModal(null);
    });
    document.querySelectorAll(".js-edit-event").forEach((btn) => {
      btn.onclick = () => showAdminEventModal(btn.dataset.eventId);
    });
    document.querySelectorAll(".js-edit-person").forEach((btn) => {
      btn.onclick = () => showAdminPersonModal(btn.dataset.personId);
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
      statusTone,
      saveState,
      showToast,
      openModal,
      renderApp,
      bindActionButtons,
      openTaskModalFromAction: (meeting, actionItem) => {
        showAdminTaskModal(me, null, actionItem.team || "PR", { meeting, actionItem });
      },
    };
  }

  // ---------- Main Router & Bootstrap ----------
  function renderApp() {
    const me = getCurrentUser();
    if (!me) {
      renderLoginView();
      return;
    }

    const parsed = parseRoute(me);
    if (parsed.route === "mine" && parsed.sub === "soon") {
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
    else if (parsed.route === "event") SHEETS.renderEventWorkspace(buildSheetContext(me), parsed.eventId, parsed.eventTab);
    else if (parsed.route === "events") renderEventsPage(me);
    else if (parsed.route === "meetings") renderMeetingsPage(me);
    else if (parsed.route === "people") renderPeoplePage(me);
    else renderTaskOrDeptPage(me, parsed.route);
  }

  // Global Header Controls
  document.getElementById("mobile-menu-btn").addEventListener("click", () => {
    mobileMenuOpen = !mobileMenuOpen;
    document.getElementById("mobile-drawer").classList.toggle("hidden", !mobileMenuOpen);
    document.getElementById("mobile-menu-btn").setAttribute("aria-expanded", mobileMenuOpen ? "true" : "false");
  });

  document.getElementById("notif-bell-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    notifOpen = !notifOpen;
    document.getElementById("notif-popover").classList.toggle("hidden", !notifOpen);
    document.getElementById("notif-bell-btn").setAttribute("aria-expanded", notifOpen ? "true" : "false");
  });

  document.addEventListener("click", (e) => {
    if (notifOpen && !e.target.closest(".notif-wrap")) {
      notifOpen = false;
      document.getElementById("notif-popover").classList.add("hidden");
      document.getElementById("notif-bell-btn").setAttribute("aria-expanded", "false");
    }
  });

  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    state = createSeedState();
    saveState();
    showToast("Đã khôi phục dữ liệu mẫu ban đầu.");
    renderApp();
  });

  window.addEventListener("hashchange", renderApp);
  renderApp();
})();

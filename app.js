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

  const STORAGE_KEY = "gdg-hust-ope-v9";
  const AUTH_SALT = "gdg-hust-ope-2026:";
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

  function getInitials(fullName) {
    const words = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "GD";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[words.length - 2].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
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
        return "badge-green";
      case "Đang làm":
      case "Đang chuẩn bị":
      case "Theo kế hoạch":
        return "badge-blue";
      case "Bị chặn":
      case "Hủy":
      case "Từ chối":
        return "badge-red";
      case "Chờ chốt ngày":
      case "Dự kiến":
      case "Tạm dừng":
      case "Đang trao đổi":
        return "badge-yellow";
      default:
        return "badge-neutral";
    }
  }

  function teamBadgeClass(teamCode) {
    if (teamCode === "HR") return "badge-green";
    if (teamCode === "PR") return "badge-red";
    if (teamCode === "Event") return "badge-blue";
    return "badge-neutral";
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
      if (!parsed.settings) parsed.settings = { googleClientId: "", emailWebhookUrl: "" };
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
      // ignore storage quota
    }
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

  // ---------- Domain Helpers ----------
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
    if (me.role === "admin") return state.notifications.slice(0, 20);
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
      ? `[GDG-HUST Operation] Nhắc việc từ ${senderTitle}: ${task.title}`
      : `[GDG-HUST Operation] ${senderTitle} vừa giao bạn công việc mới`;

    const bodyText =
      `Chào ${recipients.map((r) => r.name).join(", ")},\n\n` +
      `${senderTitle} (${me.name}) vừa ${isNudge ? "nhắc tiến độ công việc" : "giao công việc mới"} trên GDG-HUST Operation:\n` +
      `- Công việc: ${task.title}\n` +
      `- Mảng: ${task.team} · Ưu tiên: ${task.priority || "Trung bình"}\n` +
      `- Hạn hoàn thành: ${dueStr}\n` +
      (task.detail ? `- Đầu ra: ${task.detail}\n` : "") +
      `\nKiểm tra & cập nhật tiến độ tại: ${window.location.origin}${window.location.pathname}#mine\n\n` +
      `GDG on Campus · HUST Operation`;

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
          isNudge ? "nhắc công việc" : "vừa giao việc mới"
        }: "${task.title}"${task.due ? ` · Hạn ${dueStr}` : ""}`,
        createdAt: nowIso,
        read: false,
        emailSentVia: state.settings.emailWebhookUrl ? "Webhook + Trong app" : "Trong app + Gmail",
      });
    });

    task.lastNudgedAt = nowIso;
    saveState();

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

  // ---------- Modal System (4-Color Ribbon + 1 Close X + Tactile Footer) ----------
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
        <button type="button" class="icon-btn js-close-modal" aria-label="Đóng">${ICONS.close}</button>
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

  function showEmailDispatchModal(dispatchInfo) {
    if (!dispatchInfo) return;
    openModal(
      "Đã tạo thông báo nhắc việc",
      `
        <div class="form-stack">
          <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:var(--g-blue-soft);border:1.5px solid var(--ink);">
            <img src="assets/club/mail.png" alt="" class="px-art" style="height:36px;width:auto;" />
            <div style="font-size:13px;">
              <strong style="display:block;color:var(--g-blue-ink);">Đã đẩy thông báo tới tài khoản người nhận</strong>
              <span style="color:var(--ink-secondary);">${esc(dispatchInfo.recipients.map((r) => `${r.name} (${r.email || "chưa có Gmail"})`).join(", "))}</span>
            </div>
          </div>
          <div class="field">
            <label>Tiêu đề</label>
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
        <button type="button" id="copy-reminder-btn" class="btn btn-subtle">${ICONS.copy}<span>Copy nội dung</span></button>
        <a href="${esc(dispatchInfo.gmailUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${ICONS.mail}<span>Mở Gmail gửi</span></a>
      `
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
    }, 3500);
  }

  // ---------- Router & Filter State ----------
  const filters = {
    route: "home",
    taskQuery: "",
    taskStatus: "all",
    taskTeam: "all",
    taskScope: "all",
    taskViewMode: "cards",
    eventQuery: "",
    eventMonth: "all",
    eventStatus: "all",
    peopleQuery: "",
    peopleTeam: "all",
    peopleTab: "operation",
    hrTab: "keeptrack",
    prTab: "partners",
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

    if (base === "event" && sub) {
      return { route: "event", eventId: sub, eventTab: sub2 || "" };
    }
    if (base === "mine") return { route: "mine", sub };
    if (["home", "events"].includes(base)) return { route: base, sub: "" };
    if (base === "meetings") {
      if (me.role === "admin" || me.team === "PR") {
        filters.prTab = "meetings";
        return { route: "PR", sub: "meetings" };
      }
      return { route: "home", sub: "" };
    }
    if (base === "issues") {
      return me.role === "admin" ? { route: "tasks", sub: "issues" } : { route: "home", sub: "" };
    }
    if (["tasks", "people"].includes(base)) {
      return me.role === "admin" ? { route: base, sub } : { route: "home", sub: "" };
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

  // ---------- Header & Consolidated Profile Dropdown ----------
  function getNavItems(me, issueCount) {
    if (me.role === "admin") {
      return [
        { route: "home", href: "#home", label: "Tổng quan" },
        { route: "events", href: "#events", label: "Sự kiện" },
        { route: "tasks", href: "#tasks", label: "Công việc", badge: issueCount },
        { route: "HR", href: "#HR", label: "HR", dot: "dot-green", dept: "HR" },
        { route: "PR", href: "#PR", label: "PR", dot: "dot-red", dept: "PR" },
        { route: "Event", href: "#Event", label: "Event", dot: "dot-blue", dept: "Event" },
        { route: "people", href: "#people", label: "Thành viên" },
      ];
    }

    if (me.team === "HR") {
      return [
        { route: "home", href: "#home", label: "Tổng quan" },
        { route: "HR", subMatch: "keeptrack", href: "#HR/keeptrack", label: "KeepTrack", dot: "dot-green", dept: "HR" },
        { route: "mine", href: "#mine", label: "Việc của tôi" },
        { route: "events", href: "#events", label: "Sự kiện" },
      ];
    }

    if (me.team === "PR") {
      return [
        { route: "home", href: "#home", label: "Tổng quan" },
        { route: "PR", subMatch: "partners", href: "#PR/partners", label: "BGK & Mentor", dot: "dot-red", dept: "PR" },
        { route: "PR", subMatch: "meetings", href: "#PR/meetings", label: "Biên bản họp", dept: "PR" },
        { route: "mine", href: "#mine", label: "Việc của tôi" },
        { route: "events", href: "#events", label: "Sự kiện" },
      ];
    }

    return [
      { route: "home", href: "#home", label: "Tổng quan" },
      { route: "Event", href: "#Event/workspaces", label: "Mini-Sheet", dot: "dot-blue", dept: "Event" },
      { route: "mine", href: "#mine", label: "Việc của tôi" },
      { route: "events", href: "#events", label: "Sự kiện" },
    ];
  }

  function renderNavTab(item, activeRoute) {
    let isActive = item.route === activeRoute || (item.route === "events" && activeRoute === "event");
    if (item.subMatch && activeRoute === item.route) {
      if (item.route === "HR") isActive = filters.hrTab === item.subMatch;
      if (item.route === "PR") isActive = filters.prTab === item.subMatch;
    }
    const activeCls = isActive ? (item.dept ? `is-active-${item.dept}` : "is-active") : "";
    const dotHtml = item.dot ? `<span class="nav-dot ${item.dot}" aria-hidden="true"></span>` : "";
    const badgeHtml =
      typeof item.badge === "number" && item.badge > 0
        ? `<span class="nav-count">${item.badge}</span>`
        : "";
    return `<a href="${esc(item.href)}" class="nav-tab ${activeCls}">${dotHtml}<span>${esc(item.label)}</span>${badgeHtml}</a>`;
  }

  function renderNotificationsPopover(me) {
    const badgeEl = document.getElementById("notif-badge");
    const popEl = document.getElementById("notif-popover");
    const list = getMyNotifications(me);
    const unread = list.filter((n) => !n.read).length;

    badgeEl.textContent = String(unread);
    badgeEl.classList.toggle("hidden", unread === 0);

    popEl.innerHTML = `
      <div class="popover-head">
        <span>${me.role === "admin" ? "Nhật ký nhắc việc" : "Thông báo của bạn"}</span>
        ${unread > 0 ? `<button type="button" id="mark-all-read" class="text-link-btn">Đã đọc hết</button>` : ""}
      </div>
      <div class="notif-list">
        ${
          list.length === 0
            ? `<div class="notif-item" style="color:var(--ink-muted);text-align:center;padding:22px 14px;">Chưa có thông báo mới</div>`
            : list
                .slice(0, 12)
                .map(
                  (n) => `
                  <div class="notif-item ${n.read ? "" : "is-unread"}">
                    <div>${esc(n.message)}</div>
                    <div class="notif-meta">${n.recipientEmail ? `${esc(n.recipientEmail)} · ` : ""}${esc(n.emailSentVia || "")}</div>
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

  function renderProfilePopover(me) {
    const trigger = document.getElementById("profile-menu-btn");
    const pop = document.getElementById("profile-popover");
    const roleLabel = me.role === "admin" ? "Admin Operation" : `Mảng ${me.team} · Gen ${me.gen}`;

    trigger.innerHTML = `
      <span class="avatar-circle"><span class="avatar-inner">${esc(getInitials(me.name))}</span></span>
      <span class="profile-short-name">${esc(getShortName(me.name))}</span>
    `;

    pop.innerHTML = `
      <div style="padding:12px 14px;border-bottom:1.4px solid var(--border);background:#faf6ee;display:grid;gap:3px;">
        <strong style="font-size:13.5px;line-height:1.3;">${esc(me.name)}</strong>
        <span style="font-size:12px;color:var(--ink-muted);word-break:break-all;">${esc(me.email || "")}</span>
        <div style="margin-top:4px;"><span class="badge ${me.role === "admin" ? "badge-yellow" : teamBadgeClass(me.team)}">${esc(roleLabel)}</span></div>
      </div>
      <div class="menu-list">
        <button type="button" id="menu-change-pw" class="menu-item" role="menuitem">
          ${ICONS.key}<span>Đổi mật khẩu</span>
        </button>
        ${
          me.role === "admin"
            ? `<button type="button" id="menu-oauth-cfg" class="menu-item" role="menuitem">
                 ${ICONS.settings}<span>Cấu hình OAuth & Mail</span>
               </button>`
            : ""
        }
        <button type="button" id="menu-logout" class="menu-item is-danger" role="menuitem">
          ${ICONS.logOut}<span>Đăng xuất</span>
        </button>
      </div>
    `;

    document.getElementById("menu-change-pw").addEventListener("click", () => {
      profileOpen = false;
      pop.classList.add("hidden");
      showChangePasswordModal(me);
    });

    const cfgBtn = document.getElementById("menu-oauth-cfg");
    if (cfgBtn) {
      cfgBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        showIntegrationSettingsModal();
      });
    }

    document.getElementById("menu-logout").addEventListener("click", () => {
      sessionStorage.removeItem(STORAGE_KEY);
      profileOpen = false;
      notifOpen = false;
      mobileMenuOpen = false;
      pop.classList.add("hidden");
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
  }

  // ---------- Tactile Login View with GDG·HUST Doodle Keycaps ----------
  function renderLoginView() {
    renderHeader(null, "login");
    let showLocalPicker = false;
    const appEl = document.getElementById("app");

    function drawLogin() {
      const registeredOp = state.people.filter((p) => p.active);

      const localDevSection = IS_LOCAL_DEV
        ? `
          <div class="local-switcher">
            <button id="btn-local-picker" type="button" class="btn btn-subtle btn-sm" style="width:100%;justify-content:space-between;">
              <span>Localhost: Chuyển nhanh ${registeredOp.length} tài khoản</span>
              <span>${showLocalPicker ? "Thu gọn" : "Mở"}</span>
            </button>
            <div class="${showLocalPicker ? "" : "hidden"}">
              <div class="search-field" style="width:100%;margin-top:9px;">
                <span class="search-field-icon">${ICONS.search}</span>
                <input id="chooser-search" type="search" placeholder="Lọc nhanh tên hoặc Gmail..." />
              </div>
              <div id="chooser-list" class="chooser-list"></div>
            </div>
          </div>
        `
        : "";

      appEl.innerHTML = `
        <div class="login-shell">
          <section class="login-box" aria-labelledby="login-heading">
            <div class="login-head">
              <div class="login-brand-capsule">
                <img src="assets/brand.svg" alt="Google Developer Groups On Campus · HUST" />
              </div>
              ${ART.loginClubScene()}
              ${ART.loginDoodleBadge()}
              <div>
                <h1 id="login-heading" class="login-title">Đăng nhập GDG-HUST Operation</h1>
                <p class="login-sub">Nhập Gmail CLB đã đăng ký và mật khẩu cá nhân</p>
              </div>
            </div>

            <form id="secure-login-form" class="form-stack" novalidate>
              <div class="field">
                <label for="login-gmail-input">Gmail thành viên Operation</label>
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
                <label for="login-password-input">Mật khẩu bảo mật</label>
                <div class="pw-wrap">
                  <input
                    id="login-password-input"
                    name="password"
                    type="password"
                    autocomplete="current-password"
                    placeholder="Nhập mật khẩu của bạn..."
                    required
                  />
                  <button id="toggle-login-pw" type="button" class="pw-eye-btn" aria-label="Hiện hoặc ẩn mật khẩu">${ICONS.eye}</button>
                </div>
              </div>

              <div id="login-error" class="form-alert hidden" role="alert"></div>

              <button type="submit" class="btn btn-primary" style="width:100%;height:44px;font-size:14.5px;margin-top:4px;">
                ${ART.googleGIcon()}
                <span>Đăng nhập vào Operation</span>
                ${ICONS.arrowRight}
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
        togglePwBtn.innerHTML = isText ? ICONS.eye : ICONS.eyeOff;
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
          errBox.textContent = "Gmail hoặc mật khẩu chưa chính xác.";
          errBox.classList.remove("hidden");
          pwInput.focus();
          return;
        }

        if (!found.active) {
          errBox.textContent = "Tài khoản đang tạm khóa truy cập.";
          errBox.classList.remove("hidden");
          return;
        }

        sessionStorage.setItem(STORAGE_KEY, found.id);
        window.location.hash = "#home";
        showToast(`Chào mừng ${getShortName(found.name)}!`);
        renderApp();
      });

      if (IS_LOCAL_DEV) {
        document.getElementById("btn-local-picker").addEventListener("click", () => {
          showLocalPicker = !showLocalPicker;
          drawLogin();
        });

        if (showLocalPicker) {
          const renderChooserList = (query) => {
            const q = normText(query || "");
            const listEl = document.getElementById("chooser-list");
            const matched = registeredOp.filter((p) => {
              if (!q) return true;
              return [p.name, p.email, p.team].map(normText).join(" ").includes(q);
            });
            listEl.innerHTML = matched
              .map(
                (p) => `
                <button type="button" class="chooser-row js-pick-local" data-id="${esc(p.id)}">
                  <div style="min-width:0;">
                    <div style="font-weight:700;color:var(--ink);">${esc(p.name)}</div>
                    <div style="font-size:11.5px;color:var(--ink-muted);">${esc(p.email)}</div>
                  </div>
                  <span class="badge ${p.role === "admin" ? "badge-yellow" : teamBadgeClass(p.team)}">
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
                showToast(`Đã chuyển sang ${person.name}`);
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
            <label for="f-confirm-pw">Xác nhận mật khẩu mới *</label>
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
            errEl.textContent = "Mật khẩu xác nhận không khớp.";
            errEl.classList.remove("hidden");
            return;
          }
          account.passwordHash = await hashPassword(newPw);
          saveState();
          mDialog.close();
          showToast("Đã cập nhật mật khẩu");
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
            <label for="f-cfg-hook">Webhook gửi Email (Apps Script / Make)</label>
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
          saveState();
          mDialog.close();
          showToast("Đã lưu cấu hình");
        };
      }
    );
  }

  // ---------- Home View (#home) — Creative Notebook Concept + Strict 1-CTA Discipline ----------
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

    // 1. ADMIN HOME
    if (me.role === "admin") {
      const openAll = state.tasks.filter(isOpenTask);
      const issueTasks = state.tasks.filter((t) => getTaskFlags(t).length > 0);
      const lockedCount = state.events.filter((ev) => ev.lockedForMembers).length;
      const nextEvent = upcomingEvents[0];
      const confirmedPartners = state.prPartners.filter((p) => p.status === "Đã xác nhận").length;

      const deptCardsHtml = ["HR", "PR", "Event"]
        .map((code) => {
          const team = TEAMS[code];
          const openCount = state.tasks.filter((t) => t.team === code && isOpenTask(t)).length;
          const statChip =
            code === "HR"
              ? `${state.clubRoster.length} TV · ${openCount} việc`
              : code === "PR"
              ? `${state.prPartners.length} đối tác · ${state.meetings.length} họp`
              : `${upcomingEvents.length} sự kiện · ${openCount} việc`;
          return `
            <a href="#${esc(code)}" class="dept-block dept-${esc(code)}">
              <div>
                <div class="dept-top-row">
                  <span class="dept-letter">${esc(team.letter)}</span>
                  <span class="dept-pill">${esc(team.label)}</span>
                </div>
                <h3 class="dept-name">${esc(team.tagline)}</h3>
              </div>
              <div class="dept-art-wrap">${ART.deptArt[code] || ""}</div>
              <div class="dept-foot">
                <span class="dept-stats">${esc(statChip)}</span>
                <span>${ICONS.arrowRight}</span>
              </div>
            </a>`;
        })
        .join("");

      appEl.innerHTML = `
        <section class="hero-card" aria-label="Tổng quan">
          <div class="hero-left">
            <div class="role-pill">
              <span class="nav-dot dot-blue" aria-hidden="true"></span>
              <span>Trưởng ban Operation · Gen ${esc(me.gen)}</span>
            </div>
            <h1 class="hero-title">Chào ${esc(getShortName(me.name))}!</h1>
            <p class="hero-desc">Điều phối nhịp HK1, phân quyền dữ liệu và theo dõi 3 mảng chuyên môn.</p>
            <button type="button" class="btn btn-primary js-add-task">${ICONS.plus}<span>Giao việc & Nhắc mail</span></button>
          </div>
          ${ART.heroClubShowcase()}
        </section>

        <section class="kpi-grid-4" aria-label="Chỉ số nhanh">
          <a href="#tasks" class="kpi-card kpi-blue">
            <div>
              <div class="kpi-number">${openAll.length}</div>
              <div class="kpi-label">Việc đang mở</div>
              <div class="kpi-hint">HR · PR · Event</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
          </a>

          <a href="#tasks/issues" class="kpi-card kpi-red">
            <div>
              <div class="kpi-number">${issueTasks.length}</div>
              <div class="kpi-label">Cần xử lý</div>
              <div class="kpi-hint">Thiếu hạn / bị chặn</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/sandglass.png" alt="" class="px-art" /></div>
          </a>

          <a href="#events" class="kpi-card kpi-yellow">
            <div>
              <div class="kpi-number">${lockedCount}/${state.events.length}</div>
              <div class="kpi-label">Sự kiện khóa TV</div>
              <div class="kpi-hint">Kiểm soát truy cập</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
          </a>

          <a href="${nextEvent ? `#event/${esc(nextEvent.id)}/timeline` : "#events"}" class="kpi-card kpi-green">
            <div style="min-width:0;">
              <div class="kpi-number-text">${esc(nextEvent ? nextEvent.name : "Chưa có")}</div>
              <div class="kpi-label">Sự kiện kế tiếp</div>
              <div class="kpi-hint">${esc(nextEvent ? formatDateVN(nextEvent.date) : "")}</div>
            </div>
            <div class="kpi-icon-box"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
          </a>
        </section>

        <section class="pulse-grid">
          <div class="surface-card">
            <div class="card-header">
              <h2 class="card-title">Sự kiện sắp tới</h2>
              <a href="#events" class="text-link-btn">Tất cả (${state.events.length}) →</a>
            </div>
            <div class="clean-list">
              ${upcomingEvents
                .slice(0, 4)
                .map(
                  (ev) => `
                  <a href="#event/${esc(ev.id)}/timeline" class="list-row">
                    <div class="row-left">
                      <span class="date-tag">${esc(formatShortDateVN(ev.date))}</span>
                      <span class="row-title">${esc(ev.name)}</span>
                    </div>
                    <div class="row-right">
                      <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                    </div>
                  </a>`
                )
                .join("")}
            </div>
          </div>

          <aside class="sticky-note" aria-label="Ghi chú trạng thái">
            <div>
              <div class="sticky-tape" aria-hidden="true"></div>
              <div class="sticky-head">OPERATION NOTEBOOK</div>
              <ul class="sticky-list">
                <li>
                  <span class="sticky-check">${ICONS.checkSquare}</span>
                  <span><strong>${lockedCount}</strong> sự kiện hoàn thành đang khóa thành viên</span>
                </li>
                <li>
                  <span class="sticky-check">${ICONS.checkSquare}</span>
                  <span><strong>${state.clubRoster.length}</strong> thành viên trên HR KeepTrack</span>
                </li>
                <li>
                  <span class="sticky-check">${ICONS.checkSquare}</span>
                  <span><strong>${confirmedPartners}/${state.prPartners.length}</strong> BGK & Mentor đã xác nhận</span>
                </li>
                <li>
                  <span class="sticky-check">${ICONS.checkSquare}</span>
                  <span><strong>${state.people.length}</strong> tài khoản Operation đang hoạt động</span>
                </li>
              </ul>
            </div>
          </aside>
        </section>

        <section>
          <div class="section-label-bar">
            <h2 class="section-heading">Không gian chuyên môn</h2>
          </div>
          <div class="dept-trio">${deptCardsHtml}</div>
        </section>
      `;
      bindActionButtons(me);
      return;
    }

    // 2. MEMBER HOME (HR / PR / Event Gen 6)
    const myTasksHtml =
      myTasks.length === 0
        ? `<div class="empty-box">${ART.allClearArt()}<span>Chưa có đầu việc mới đang chờ</span></div>`
        : `<div class="clean-list">
            ${myTasks
              .slice(0, 5)
              .map((t) => {
                const st = getMemberEffectiveStatus(t, me);
                return `
                  <div class="list-row js-edit-task" data-task-id="${esc(t.id)}" role="button" tabindex="0">
                    <div class="row-left">
                      ${t.due ? `<span class="date-tag">${esc(formatShortDateVN(t.due))}</span>` : ""}
                      <span class="row-title">${esc(t.title)}</span>
                    </div>
                    <div class="row-right">
                      <span class="badge ${badgeClass(st)}">${esc(st)}</span>
                    </div>
                  </div>`;
              })
              .join("")}
          </div>`;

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
        <section class="hero-card">
          <div class="hero-left">
            <div class="role-pill" style="background:var(--g-green-soft);color:var(--g-green-ink);">
              <span class="nav-dot dot-green"></span>
              <span>Mảng HR · Gen ${esc(me.gen)}</span>
            </div>
            <h1 class="hero-title">Chào ${esc(getShortName(me.name))}!</h1>
            <p class="hero-desc">Theo dõi KeepTrack ${totalMembers} thành viên CLB và đầu việc HR của bạn.</p>
            <a href="#HR/keeptrack" class="btn btn-primary"><span>Mở Bảng KeepTrack</span>${ICONS.arrowRight}</a>
          </div>
          ${ART.heroClubShowcase()}
        </section>

        <section class="kpi-grid-4">
          <a href="#mine" class="kpi-card kpi-blue">
            <div><div class="kpi-number">${myTasks.length}</div><div class="kpi-label">Việc của tôi</div></div>
            <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
          </a>
          <a href="#mine/soon" class="kpi-card kpi-yellow">
            <div><div class="kpi-number">${mySoonTasks.length}</div><div class="kpi-label">Sắp tới hạn</div></div>
            <div class="kpi-icon-box"><img src="assets/club/sandglass.png" alt="" class="px-art" /></div>
          </a>
          <a href="#HR/keeptrack" class="kpi-card kpi-green">
            <div><div class="kpi-number">${latestPct}%</div><div class="kpi-label">${esc(latestCol ? latestCol.label : "KeepTrack")}</div></div>
            <div class="kpi-icon-box"><img src="assets/club/library-green.png" alt="" class="px-art" /></div>
          </a>
          <a href="#HR/keeptrack" class="kpi-card kpi-red">
            <div><div class="kpi-number">${shirtDone}/${totalMembers}</div><div class="kpi-label">${esc(shirtCol ? shirtCol.label : "Tiền áo CLB")}</div></div>
            <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
          </a>
        </section>

        <section class="pulse-grid">
          <div class="surface-card">
            <div class="card-header">
              <h2 class="card-title">Các cột KeepTrack</h2>
              <a href="#HR/keeptrack" class="text-link-btn">Tick nhanh →</a>
            </div>
            <div class="clean-list">
              ${cols
                .map((c) => {
                  const done = state.clubRoster.filter((m) => state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][c.id]).length;
                  const pct = totalMembers ? Math.round((done / totalMembers) * 100) : 0;
                  return `
                    <a href="#HR/keeptrack" class="list-row">
                      <div class="row-left">
                        <span class="row-title">${esc(c.label)}</span>
                        ${c.locked ? `<span class="badge badge-neutral">${ICONS.lock}<span>Khóa</span></span>` : ""}
                      </div>
                      <div class="row-right">
                        <span style="font-size:12.5px;color:var(--ink-muted);">${done}/${totalMembers}</span>
                        <span class="badge ${pct >= 75 ? "badge-green" : "badge-yellow"}">${pct}%</span>
                      </div>
                    </a>`;
                })
                .join("")}
            </div>
          </div>

          <div class="surface-card">
            <div class="card-header">
              <h2 class="card-title">Việc của tôi</h2>
              <a href="#mine" class="text-link-btn">Tất cả →</a>
            </div>
            ${myTasksHtml}
          </div>
        </section>
      `;
      bindActionButtons(me);
      return;
    }

    if (me.team === "PR") {
      const confirmedPr = state.prPartners.filter((p) => p.status === "Đã xác nhận").length;
      const pendingPr = state.prPartners.filter((p) => p.status !== "Đã xác nhận" && p.status !== "Từ chối");
      const visibleMeetings = state.meetings.filter((m) => !m.lockedForMembers);

      appEl.innerHTML = `
        <section class="hero-card">
          <div class="hero-left">
            <div class="role-pill" style="background:var(--g-red-soft);color:var(--g-red-ink);">
              <span class="nav-dot dot-red"></span>
              <span>Mảng PR · Gen ${esc(me.gen)}</span>
            </div>
            <h1 class="hero-title">Chào ${esc(getShortName(me.name))}!</h1>
            <p class="hero-desc">Quản lý mời BGK · Mentor từng sự kiện và lưu biên bản họp CLB.</p>
            <a href="#PR/partners" class="btn btn-primary"><span>Sheet BGK & Mentor</span>${ICONS.arrowRight}</a>
          </div>
          ${ART.heroClubShowcase()}
        </section>

        <section class="kpi-grid-4">
          <a href="#mine" class="kpi-card kpi-blue">
            <div><div class="kpi-number">${myTasks.length}</div><div class="kpi-label">Việc của tôi</div></div>
            <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
          </a>
          <a href="#PR/partners" class="kpi-card kpi-green">
            <div><div class="kpi-number">${confirmedPr}/${state.prPartners.length}</div><div class="kpi-label">Đối tác xác nhận</div></div>
            <div class="kpi-icon-box"><img src="assets/club/mail.png" alt="" class="px-art" /></div>
          </a>
          <a href="#PR/meetings" class="kpi-card kpi-yellow">
            <div><div class="kpi-number">${visibleMeetings.length}</div><div class="kpi-label">Biên bản họp</div></div>
            <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
          </a>
          <a href="#events" class="kpi-card kpi-red">
            <div><div class="kpi-number">${unlockedUpcoming.length}</div><div class="kpi-label">Sự kiện sắp tới</div></div>
            <div class="kpi-icon-box"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
          </a>
        </section>

        <section class="pulse-grid">
          <div class="surface-card">
            <div class="card-header">
              <h2 class="card-title">BGK & Mentor đang chờ</h2>
              <a href="#PR/partners" class="text-link-btn">Mở Sheet →</a>
            </div>
            <div class="clean-list">
              ${
                pendingPr.length === 0
                  ? `<div class="empty-box"><span>Tất cả khách mời đã xác nhận</span></div>`
                  : pendingPr
                      .slice(0, 5)
                      .map(
                        (p) => `
                        <a href="#PR/partners" class="list-row">
                          <div class="row-left">
                            <span class="badge badge-red">${esc(p.role)}</span>
                            <span class="row-title">${esc(p.name)}</span>
                          </div>
                          <div class="row-right">
                            <span class="badge ${badgeClass(p.status)}">${esc(p.status)}</span>
                          </div>
                        </a>`
                      )
                      .join("")
              }
            </div>
          </div>

          <div class="surface-card">
            <div class="card-header">
              <h2 class="card-title">Việc của tôi</h2>
              <a href="#mine" class="text-link-btn">Tất cả →</a>
            </div>
            ${myTasksHtml}
          </div>
        </section>
      `;
      bindActionButtons(me);
      return;
    }

    // EVENT MEMBER HOME
    const nextEvent = unlockedUpcoming[0];
    appEl.innerHTML = `
      <section class="hero-card">
        <div class="hero-left">
          <div class="role-pill" style="background:var(--g-blue-soft);color:var(--g-blue-ink);">
            <span class="nav-dot dot-blue"></span>
            <span>Mảng Event · Gen ${esc(me.gen)}</span>
          </div>
          <h1 class="hero-title">Chào ${esc(getShortName(me.name))}!</h1>
          <p class="hero-desc">Theo dõi Timeline, Dự trù tài chính, Rủi ro và Checklist từng sự kiện.</p>
          <a href="#Event/workspaces" class="btn btn-primary"><span>Mini-Sheet Sự kiện</span>${ICONS.arrowRight}</a>
        </div>
        ${ART.heroClubShowcase()}
      </section>

      <section class="kpi-grid-4">
        <a href="#mine" class="kpi-card kpi-blue">
          <div><div class="kpi-number">${myTasks.length}</div><div class="kpi-label">Việc của tôi</div></div>
          <div class="kpi-icon-box"><img src="assets/club/doc.png" alt="" class="px-art" /></div>
        </a>
        <a href="#mine/soon" class="kpi-card kpi-yellow">
          <div><div class="kpi-number">${mySoonTasks.length}</div><div class="kpi-label">Sắp tới hạn</div></div>
          <div class="kpi-icon-box"><img src="assets/club/sandglass.png" alt="" class="px-art" /></div>
        </a>
        <a href="#Event/workspaces" class="kpi-card kpi-green">
          <div><div class="kpi-number">${unlockedUpcoming.length}</div><div class="kpi-label">Sự kiện đang mở</div></div>
          <div class="kpi-icon-box"><img src="assets/club/b1-blue.png" alt="" class="px-art" /></div>
        </a>
        <a href="${nextEvent ? `#event/${esc(nextEvent.id)}/timeline` : "#events"}" class="kpi-card kpi-red">
          <div style="min-width:0;">
            <div class="kpi-number-text">${esc(nextEvent ? nextEvent.name : "Chưa có")}</div>
            <div class="kpi-label">Sự kiện kế tiếp</div>
          </div>
          <div class="kpi-icon-box"><img src="assets/club/files.png" alt="" class="px-art" /></div>
        </a>
      </section>

      <section class="pulse-grid">
        <div class="surface-card">
          <div class="card-header">
            <h2 class="card-title">Mini-Sheet sự kiện sắp tới</h2>
            <a href="#Event/workspaces" class="text-link-btn">Tất cả →</a>
          </div>
          <div class="clean-list">
            ${unlockedUpcoming
              .slice(0, 5)
              .map((ev) => {
                const wb = state.eventWorkbooks[ev.id] || createDefaultEventWorkbook(ev);
                const ckDone = wb.checklist.filter((c) => c.done).length;
                return `
                  <a href="#event/${esc(ev.id)}/timeline" class="list-row">
                    <div class="row-left">
                      <span class="date-tag">${esc(formatShortDateVN(ev.date))}</span>
                      <span class="row-title">${esc(ev.name)}</span>
                    </div>
                    <div class="row-right">
                      <span style="font-size:12px;color:var(--ink-muted);">${ckDone}/${wb.checklist.length} mục</span>
                      <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                    </div>
                  </a>`;
              })
              .join("")}
          </div>
        </div>

        <div class="surface-card">
          <div class="card-header">
            <h2 class="card-title">Việc của tôi</h2>
            <a href="#mine" class="text-link-btn">Tất cả →</a>
          </div>
          ${myTasksHtml}
        </div>
      </section>
    `;
    bindActionButtons(me);
  }

  // ---------- Task Card & Kanban (Whole Card Clickable; Subtle Mail Icon = Nudge) ----------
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
        dueText = "Hôm nay";
      } else {
        dueText = formatShortDateVN(task.due);
      }
    }

    let assigneeHtml = "";
    let teamBarHtml = "";
    if (task.audience === "team") {
      const { done, total } = getTeamCompletion(task);
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      assigneeHtml = `<span class="assignee-chip"><span class="mini-avatar">${esc(task.team.charAt(0))}</span><span>Cả mảng ${esc(task.team)} (${done}/${total})</span></span>`;
      teamBarHtml = `<div class="progress-mini"><div class="progress-mini-bar" style="width:${pct}%"></div></div>`;
    } else if (ownerObj) {
      assigneeHtml = `<span class="assignee-chip"><span class="mini-avatar">${esc(getInitials(ownerObj.name))}</span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;">${esc(getShortName(ownerObj.name))}</span></span>`;
    } else {
      assigneeHtml = `<span style="color:var(--g-red-ink);font-weight:700;">Chưa gán người</span>`;
    }

    const canEdit = me.role === "admin" || isAssignedTo(task, me);
    const canNudge = me.role === "admin" && isOpenTask(task);

    return `
      <article class="task-item ${canEdit ? "js-edit-task" : ""}" data-task-id="${esc(task.id)}" ${canEdit ? 'role="button" tabindex="0"' : ""}>
        <div>
          <div class="task-item-head">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span class="badge ${teamBadgeClass(task.team)}">${esc(task.team)}</span>
              ${
                task.priority === "Cao"
                  ? `<span class="badge badge-red">Ưu tiên cao</span>`
                  : flags.includes("Thiếu hạn") || flags.includes("Thiếu người")
                  ? `<span class="badge badge-yellow">${esc(flags[0])}</span>`
                  : ""
              }
            </div>
            <span class="badge ${badgeClass(displayStatus)}">${esc(displayStatus)}</span>
          </div>

          <h3 class="task-item-title">${esc(task.title)}</h3>
          ${task.detail ? `<p class="task-item-desc">${esc(task.detail)}</p>` : ""}
          ${linkedEv ? `<div style="margin-top:7px;font-size:12px;color:var(--g-blue-ink);font-weight:700;">${esc(linkedEv.name)}</div>` : ""}
          ${teamBarHtml}
        </div>

        <div class="task-item-foot">
          ${assigneeHtml}
          <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
            <span style="${dueDanger ? "color:var(--g-red-ink);font-weight:700;" : "font-weight:600;color:var(--ink-muted);"}">${esc(dueText)}</span>
            ${
              canNudge
                ? `<button type="button" class="icon-btn js-nudge-task" style="width:30px;height:30px;" data-task-id="${esc(task.id)}" title="Gửi nhắc việc qua thông báo & Gmail">${ICONS.mail}</button>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderTaskSectionInto(me, route, mountEl) {
    const isTeamRoute = ["HR", "PR", "Event"].includes(route);
    const scopeMembers = isTeamRoute ? getTeamMembers(route, true) : [];
    const issueCount =
      me.role === "admin" ? state.tasks.filter((t) => getTaskFlags(t).length > 0).length : 0;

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
              placeholder="Tìm công việc, người phụ trách..."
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
              ? `<select id="task-team-select" class="select-clean">
                  <option value="all" ${filters.taskTeam === "all" ? "selected" : ""}>Tất cả mảng</option>
                  <option value="HR" ${filters.taskTeam === "HR" ? "selected" : ""}>Mảng HR</option>
                  <option value="PR" ${filters.taskTeam === "PR" ? "selected" : ""}>Mảng PR</option>
                  <option value="Event" ${filters.taskTeam === "Event" ? "selected" : ""}>Mảng Event</option>
                </select>`
              : ""
          }

          ${
            isTeamRoute
              ? `<select id="task-scope-select" class="select-clean">
                  <option value="all" ${filters.taskScope === "all" ? "selected" : ""}>Mọi phân công</option>
                  <option value="team" ${filters.taskScope === "team" ? "selected" : ""}>Giao cả mảng</option>
                  ${scopeMembers.map((m) => `<option value="${esc(m.id)}" ${filters.taskScope === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}
                </select>`
              : ""
          }
        </div>

        ${
          route === "tasks"
            ? `<div class="segmented" aria-label="Chế độ hiển thị">
                <button type="button" class="seg-btn js-view-mode ${filters.taskViewMode === "cards" ? "is-active" : ""}" data-mode="cards">${ICONS.grid}<span>Danh sách</span></button>
                <button type="button" class="seg-btn js-view-mode ${filters.taskViewMode === "kanban" ? "is-active" : ""}" data-mode="kanban">${ICONS.kanban}<span>Kanban</span></button>
              </div>`
            : ""
        }
      </div>

      <section id="task-results" aria-live="polite"></section>
    `;

    function updateTaskResults() {
      const q = normText(filters.taskQuery.trim());
      let list = getVisibleTasks(me);

      if (route === "mine") {
        list = list.filter((t) => isAssignedTo(t, me) && (me.role === "admin" || t.team === me.team));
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

      if (list.length === 0) {
        resultsEl.innerHTML = `
          <div class="surface-card empty-box">
            ${filters.taskStatus === "issues" && !q ? ART.allClearArt() : ART.emptyStateArt()}
            <span>${filters.taskStatus === "issues" && !q ? "Mọi đầu việc đều ổn định và đúng hạn" : "Không tìm thấy công việc phù hợp"}</span>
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
                    <div class="kanban-head">
                      <span class="badge ${badgeClass(colStatus)}">${esc(colStatus)}</span>
                      <span style="font-size:12px;">${items.length}</span>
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
        filters.taskViewMode = btn.dataset.mode;
        mountEl.querySelectorAll(".js-view-mode").forEach((b) => b.classList.toggle("is-active", b === btn));
        updateTaskResults();
      });
    });

    updateTaskResults();
  }

  // ---------- Department & Task Pages ----------
  function renderTaskOrDeptPage(me, route) {
    const appEl = document.getElementById("app");
    const ctx = buildSheetContext(me);

    if (route === "HR") {
      appEl.innerHTML = `
        <section class="team-banner team-banner-HR">
          <div>
            <h1 class="page-title">Mảng HR · KeepTrack CLB</h1>
            <div class="page-meta-inline">Theo dõi tương tác, điểm danh và đóng phí của ${state.clubRoster.length} thành viên</div>
          </div>
          <div style="display:flex;align-items:center;gap:14px;">
            <img src="assets/club/library-green.png" alt="" class="px-art" style="height:56px;width:auto;" />
            ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task" data-default-team="HR">${ICONS.plus}<span>Giao việc HR</span></button>` : ""}
          </div>
        </section>

        <nav class="underline-tabs">
          <button type="button" class="u-tab js-hr-tab ${filters.hrTab === "keeptrack" ? "is-active" : ""}" data-tab="keeptrack">Bảng KeepTrack (${state.clubRoster.length})</button>
          <button type="button" class="u-tab js-hr-tab ${filters.hrTab === "tasks" ? "is-active" : ""}" data-tab="tasks">Công việc HR</button>
        </nav>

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
            <h1 class="page-title">Mảng PR · Đối tác & Biên bản họp</h1>
            <div class="page-meta-inline">Quản lý BGK, Mentor, Khách mời và lịch sử cuộc họp CLB</div>
          </div>
          <div style="display:flex;align-items:center;gap:14px;">
            <img src="assets/club/mail.png" alt="" class="px-art" style="height:52px;width:auto;" />
            ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task" data-default-team="PR">${ICONS.plus}<span>Giao việc PR</span></button>` : ""}
          </div>
        </section>

        <nav class="underline-tabs">
          <button type="button" class="u-tab js-pr-tab ${filters.prTab === "partners" ? "is-active" : ""}" data-tab="partners">BGK · Mentor · Khách mời (${state.prPartners.length})</button>
          <button type="button" class="u-tab js-pr-tab ${filters.prTab === "meetings" ? "is-active" : ""}" data-tab="meetings">Biên bản họp (${state.meetings.length})</button>
          <button type="button" class="u-tab js-pr-tab ${filters.prTab === "tasks" ? "is-active" : ""}" data-tab="tasks">Công việc PR</button>
        </nav>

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
      const upcoming = getUpcomingEvents().filter((ev) => me.role === "admin" || !ev.lockedForMembers);
      appEl.innerHTML = `
        <section class="team-banner team-banner-Event">
          <div>
            <h1 class="page-title">Mảng Event · Mini-Sheet Sự kiện</h1>
            <div class="page-meta-inline">Timeline, Dự trù tài chính, Rủi ro và Checklist từng chương trình</div>
          </div>
          <div style="display:flex;align-items:center;gap:14px;">
            <img src="assets/club/b1-blue.png" alt="" class="px-art" style="height:56px;width:auto;" />
            ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task" data-default-team="Event">${ICONS.plus}<span>Giao việc Event</span></button>` : ""}
          </div>
        </section>

        <nav class="underline-tabs">
          <button type="button" class="u-tab js-ev-tab ${filters.eventTeamTab === "workspaces" ? "is-active" : ""}" data-tab="workspaces">Mini-Sheet Sự kiện (${upcoming.length})</button>
          <button type="button" class="u-tab js-ev-tab ${filters.eventTeamTab === "tasks" ? "is-active" : ""}" data-tab="tasks">Công việc Event</button>
        </nav>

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
                  <a href="#event/${esc(ev.id)}/timeline" class="task-item">
                    <div>
                      <div class="task-item-head">
                        <span class="date-tag">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                        <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                      </div>
                      <h3 class="task-item-title">${esc(ev.name)}</h3>
                      ${ev.note ? `<p class="task-item-desc">${esc(ev.note)}</p>` : ""}
                    </div>
                    <div class="task-item-foot">
                      <span style="font-weight:600;">${wb.timeline.length} mốc · ${doneCk}/${wb.checklist.length} mục · ${(est / 1000000).toFixed(1)}M đ</span>
                      <span style="color:var(--g-blue-ink);display:flex;">${ICONS.arrowRight}</span>
                    </div>
                  </a>`;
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

    // #tasks or #mine
    const isMine = route === "mine";
    const personalScratchpad = isMine
      ? `
        <aside class="scratchpad">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:14px;">Sổ tay nháp của ${esc(getShortName(me.name))}</strong>
            <span style="font-size:12px;color:var(--ink-secondary);">Tự lưu riêng trên trình duyệt</span>
          </div>
          <textarea id="personal-note-input" placeholder="Ghi nhanh ghi chú hoặc đầu việc cá nhân...">${esc(
            (state.personalNotes && state.personalNotes[me.id]) || ""
          )}</textarea>
        </aside>
      `
      : "";

    appEl.innerHTML = `
      <div class="page-bar">
        <h1 class="page-title">${isMine ? "Việc của tôi" : "Công việc Operation"}</h1>
        ${me.role === "admin" ? `<button type="button" class="btn btn-primary js-add-task">${ICONS.plus}<span>Giao việc & Nhắc mail</span></button>` : ""}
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

  // ---------- Events Page (#events) — Whole Row Clickable, Zero Duplicate Open Button ----------
  function renderEventsPage(me) {
    const uniqueMonths = Array.from(
      new Set(state.events.map((e) => (e.date ? e.date.slice(0, 7) : "")).filter(Boolean))
    ).sort();

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="page-bar">
        <h1 class="page-title">Lịch sự kiện Học kỳ 1</h1>
        ${
          me.role === "admin"
            ? `<div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
                <button type="button" id="lock-completed-events-btn" class="btn btn-subtle">${ICONS.lock}<span>Khóa sự kiện đã xong</span></button>
                <button type="button" class="btn btn-primary js-add-event">${ICONS.plus}<span>Thêm sự kiện</span></button>
              </div>`
            : ""
        }
      </div>

      <div class="filter-bar">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
          <div class="search-field">
            <span class="search-field-icon">${ICONS.search}</span>
            <input id="event-search-input" type="search" value="${esc(filters.eventQuery)}" placeholder="Tìm sự kiện theo tên hoặc giai đoạn..." />
            <button id="event-clear-btn" type="button" class="search-clear ${filters.eventQuery ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
          </div>

          <select id="event-month-select" class="select-clean">
            <option value="all" ${filters.eventMonth === "all" ? "selected" : ""}>Cả học kỳ</option>
            ${uniqueMonths
              .map((ym) => {
                const [y, m] = ym.split("-");
                return `<option value="${esc(ym)}" ${filters.eventMonth === ym ? "selected" : ""}>Tháng ${m}/${y}</option>`;
              })
              .join("")}
          </select>

          <div class="segmented">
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
        </div>
      </div>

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

      const resultsEl = document.getElementById("event-results");
      if (list.length === 0) {
        resultsEl.innerHTML = `<div class="surface-card empty-box">${ART.emptyStateArt()}<span>Không tìm thấy sự kiện phù hợp</span></div>`;
        return;
      }

      const groups = new Map();
      list.forEach((ev) => {
        const key = ev.date && ev.date.length >= 7 ? `Tháng ${ev.date.slice(5, 7)}/${ev.date.slice(0, 4)}` : "Chưa chốt ngày";
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(ev);
      });

      resultsEl.innerHTML = Array.from(groups.entries())
        .map(
          ([monthTitle, evs]) => `
          <div class="month-section">
            <div class="month-label">${esc(monthTitle)}</div>
            <div class="surface-card">
              <div class="clean-list">
                ${evs
                  .map((ev) => {
                    const locked = !!ev.lockedForMembers;
                    const blockedForMe = me.role !== "admin" && (locked || me.canViewEvents === false);
                    return `
                      <div class="list-row ${blockedForMe ? "is-disabled" : "js-open-ev"}" ${blockedForMe ? "" : `data-href="#event/${esc(ev.id)}" role="link" tabindex="0"`}>
                        <div class="row-left">
                          <span class="date-tag">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                          <div style="min-width:0;flex:1;">
                            <div class="row-title">${esc(ev.name)}</div>
                            ${ev.phase ? `<div style="font-size:12px;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ev.phase)}</div>` : ""}
                          </div>
                        </div>

                        <div class="row-right">
                          ${locked ? `<span class="badge badge-neutral">${ICONS.lock}<span>Khóa TV</span></span>` : ""}
                          <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                          ${
                            me.role === "admin"
                              ? `<button type="button" class="icon-btn js-toggle-ev-lock" style="width:32px;height:32px;" data-event-id="${esc(ev.id)}" title="${locked ? "Mở khóa cho thành viên" : "Khóa với thành viên"}">${locked ? ICONS.lock : ICONS.unlock}</button>
                                 <button type="button" class="icon-btn js-edit-event" style="width:32px;height:32px;" data-event-id="${esc(ev.id)}" title="Chỉnh sửa sự kiện">${ICONS.edit}</button>`
                              : !blockedForMe
                              ? `<span style="color:var(--ink-secondary);display:flex;">${ICONS.arrowRight}</span>`
                              : ""
                          }
                        </div>
                      </div>`;
                  })
                  .join("")}
              </div>
            </div>
          </div>`
        )
        .join("");

      resultsEl.querySelectorAll(".js-open-ev").forEach((row) => {
        row.addEventListener("click", (e) => {
          if (e.target.closest("button, a")) return;
          window.location.hash = row.dataset.href;
        });
        row.addEventListener("keydown", (e) => {
          if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, a")) {
            e.preventDefault();
            window.location.hash = row.dataset.href;
          }
        });
      });

      resultsEl.querySelectorAll(".js-toggle-ev-lock").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const ev = state.events.find((item) => item.id === btn.dataset.eventId);
          if (!ev) return;
          ev.lockedForMembers = !ev.lockedForMembers;
          saveState();
          showToast(ev.lockedForMembers ? `Đã khóa "${ev.name}" với thành viên` : `Đã mở "${ev.name}" cho thành viên`);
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
        showToast(`Đã khóa ${count} sự kiện hoàn thành`);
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

  // ---------- People & Access Control (#people) ----------
  function renderPeoplePage(me) {
    const lockedEventsCount = state.events.filter((e) => e.lockedForMembers).length;
    const hrLocked = !!(state.accessControl && state.accessControl.hrKeepTrackReadOnly);
    const prLocked = !!(state.accessControl && state.accessControl.prSheetReadOnly);

    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="page-bar">
        <h1 class="page-title">Thành viên & Phân quyền</h1>
        <button type="button" id="add-op-member-btn" class="btn btn-primary">${ICONS.plus}<span>Thêm tài khoản</span></button>
      </div>

      <section class="access-strip" aria-label="Quyền dữ liệu">
        <div class="access-card">
          <div>
            <div style="font-weight:700;font-size:13.5px;">Sự kiện khóa thành viên</div>
            <div style="font-size:12px;color:var(--ink-secondary);">Đang khóa ${lockedEventsCount}/${state.events.length} sự kiện</div>
          </div>
          <a href="#events" class="btn btn-sm">Quản lý</a>
        </div>

        <div class="access-card">
          <div>
            <div style="font-weight:700;font-size:13.5px;">Bảng HR KeepTrack</div>
            <div style="font-size:12px;color:var(--ink-secondary);">${hrLocked ? "Đang khóa chỉnh sửa TV" : "Thành viên HR được sửa"}</div>
          </div>
          <button type="button" id="toggle-hr-ro" class="btn btn-sm ${hrLocked ? "btn-danger-soft" : ""}">
            ${hrLocked ? ICONS.lock : ICONS.unlock}
            <span>${hrLocked ? "Mở sửa" : "Khóa sửa"}</span>
          </button>
        </div>

        <div class="access-card">
          <div>
            <div style="font-weight:700;font-size:13.5px;">Sheet PR & Biên bản</div>
            <div style="font-size:12px;color:var(--ink-secondary);">${prLocked ? "Đang khóa chỉnh sửa TV" : "Thành viên PR được sửa"}</div>
          </div>
          <button type="button" id="toggle-pr-ro" class="btn btn-sm ${prLocked ? "btn-danger-soft" : ""}">
            ${prLocked ? ICONS.lock : ICONS.unlock}
            <span>${prLocked ? "Mở sửa" : "Khóa sửa"}</span>
          </button>
        </div>
      </section>

      <nav class="underline-tabs">
        <button type="button" class="u-tab js-ppl-tab ${filters.peopleTab === "operation" ? "is-active" : ""}" data-tab="operation">Tài khoản Operation (${state.people.length})</button>
        <button type="button" class="u-tab js-ppl-tab ${filters.peopleTab === "all" ? "is-active" : ""}" data-tab="all">Danh bạ toàn CLB (${state.clubRoster.length})</button>
      </nav>

      <div class="filter-bar">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
          <div class="search-field">
            <span class="search-field-icon">${ICONS.search}</span>
            <input id="people-search-input" type="search" value="${esc(filters.peopleQuery)}" placeholder="Tìm tên, Gmail, MSSV..." />
            <button id="people-clear-btn" type="button" class="search-clear ${filters.peopleQuery ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
          </div>

          <div class="segmented">
            ${(filters.peopleTab === "operation" ? ["all", "Chung", "HR", "PR", "Event"] : ["all", "Operation", "Developer", "Marcom", "Inno"])
              .map(
                (t) =>
                  `<button type="button" class="seg-btn js-ppl-seg ${filters.peopleTeam === t ? "is-active" : ""}" data-team="${esc(t)}">${t === "all" ? "Tất cả" : t === "Chung" ? "Admin" : t}</button>`
              )
              .join("")}
          </div>
        </div>
      </div>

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
      showToast(state.accessControl.hrKeepTrackReadOnly ? "Đã khóa sửa HR KeepTrack" : "Đã mở quyền sửa HR KeepTrack");
      renderPeoplePage(me);
    });
    document.getElementById("toggle-pr-ro").addEventListener("click", () => {
      state.accessControl.prSheetReadOnly = !state.accessControl.prSheetReadOnly;
      saveState();
      showToast(state.accessControl.prSheetReadOnly ? "Đã khóa sửa Sheet PR" : "Đã mở quyền sửa Sheet PR");
      renderPeoplePage(me);
    });

    function updatePeopleResults() {
      const q = normText(filters.peopleQuery.trim());
      const resultsEl = document.getElementById("people-results");

      if (filters.peopleTab === "operation") {
        let list = state.people;
        if (filters.peopleTeam !== "all") list = list.filter((p) => p.team === filters.peopleTeam);
        if (q) list = list.filter((p) => [p.name, p.email, p.id, p.mssv, p.team, `gen ${p.gen}`].map(normText).join(" ").includes(q));

        resultsEl.innerHTML = `
          <div class="people-grid">
            ${list
              .map((p) => {
                const openLoad = state.tasks.filter((t) => isOpenTask(t) && (t.owner === p.id || t.support === p.id)).length;
                return `
                  <article class="person-card js-edit-person" data-person-id="${esc(p.id)}" role="button" tabindex="0">
                    <div style="display:flex;align-items:center;gap:11px;">
                      <span class="avatar-circle" style="width:36px;height:36px;"><span class="avatar-inner" style="font-size:12px;">${esc(getInitials(p.name))}</span></span>
                      <div style="min-width:0;">
                        <div style="font-weight:700;font-size:14.5px;">${esc(p.name)}</div>
                        <div style="font-size:12px;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.email || "Chưa có Gmail")}</div>
                      </div>
                    </div>

                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:10px;border-top:1px dashed var(--border);">
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <span class="badge ${p.role === "admin" ? "badge-yellow" : teamBadgeClass(p.team)}">${p.role === "admin" ? "Admin" : esc(p.team)}</span>
                        <span class="badge ${p.active ? "badge-green" : "badge-red"}">${p.active ? "Hoạt động" : "Đã khóa"}</span>
                        ${p.canEditSheets === false ? `<span class="badge badge-neutral">Chỉ xem</span>` : ""}
                      </div>
                      <span style="font-size:12px;font-weight:700;color:var(--ink-secondary);">${openLoad} việc</span>
                    </div>
                  </article>`;
              })
              .join("")}
          </div>`;
      } else {
        let list = state.clubRoster;
        if (filters.peopleTeam !== "all") list = list.filter((m) => m.ban === filters.peopleTeam);
        if (q) list = list.filter((m) => [m.name, m.email, m.schoolEmail, m.mssv, m.ban, m.mang, `gen ${m.gen}`].map(normText).join(" ").includes(q));

        resultsEl.innerHTML = `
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
                  ${list
                    .map(
                      (m) => `
                      <tr>
                        <td>${esc(m.stt)}</td>
                        <td><strong>${esc(m.name)}</strong></td>
                        <td><span class="badge badge-neutral">${esc(m.ban)}${m.mang ? " · " + esc(m.mang) : ""}</span></td>
                        <td>G${esc(m.gen)} ${esc(m.khoa || "")}</td>
                        <td>${esc(m.mssv)}</td>
                        <td style="color:var(--ink-secondary);">${esc(m.email || "—")}</td>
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
    appEl.querySelectorAll(".js-ppl-seg").forEach((btn) => {
      btn.addEventListener("click", () => {
        filters.peopleTeam = btn.dataset.team;
        appEl.querySelectorAll(".js-ppl-seg").forEach((b) => b.classList.toggle("is-active", b === btn));
        updatePeopleResults();
      });
    });

    updatePeopleResults();
  }

  // ---------- Form Modals ----------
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
      `<option value="">— Chưa chọn —</option>` +
      selectableMembers
        .map(
          (m) =>
            `<option value="${esc(m.id)}" ${m.id === selectedId ? "selected" : ""}>[${esc(m.team)}] ${esc(m.name)}</option>`
        )
        .join("");

    openModal(
      existing ? "Chỉnh sửa công việc" : "Giao việc mới",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-task-title">Tên công việc *</label>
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
              <label for="f-task-priority">Ưu tiên</label>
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
              <label for="f-task-event">Sự kiện liên quan</label>
              <select id="f-task-event">
                <option value="">— Không gắn —</option>
                ${state.events.map((ev) => `<option value="${esc(ev.id)}" ${task.eventId === ev.id ? "selected" : ""}>${esc(ev.name)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-audience">Phân công</label>
              <select id="f-task-audience">
                <option value="person" ${task.audience !== "team" ? "selected" : ""}>Cá nhân</option>
                <option value="team" ${task.audience === "team" ? "selected" : ""}>Cả mảng</option>
              </select>
            </div>
            <div class="field">
              <label for="f-task-due">Hạn hoàn thành</label>
              <input id="f-task-due" type="date" value="${esc(task.due)}" />
            </div>
          </div>

          <div id="assignment-people" class="form-two-col ${task.audience === "team" ? "hidden" : ""}">
            <div class="field">
              <label for="f-task-owner">Phụ trách chính</label>
              <select id="f-task-owner">${memberOptions(task.owner)}</select>
            </div>
            <div class="field">
              <label for="f-task-support">Hỗ trợ</label>
              <select id="f-task-support">${memberOptions(task.support)}</select>
            </div>
          </div>

          <div class="field">
            <label for="f-task-detail">Chi tiết / Đầu ra</label>
            <textarea id="f-task-detail" placeholder="Mô tả ngắn gọn kết quả cần bàn giao...">${esc(task.detail)}</textarea>
          </div>

          <label class="check-line">
            <input id="f-send-notify" type="checkbox" ${existing ? "" : "checked"} />
            <span>Gửi thông báo & mở nhắc việc qua Gmail cho người nhận</span>
          </label>

          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      existing ? "Lưu thay đổi" : "Giao việc",
      (mForm, mDialog) => {
        const audienceSel = document.getElementById("f-task-audience");
        const peopleGroup = document.getElementById("assignment-people");
        audienceSel.addEventListener("change", () => {
          peopleGroup.classList.toggle("hidden", audienceSel.value === "team");
        });

        mForm.onsubmit = (e) => {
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
            errEl.textContent = "Nhập tên công việc.";
            errEl.classList.remove("hidden");
            return;
          }

          let savedTask = existing;
          if (existing) {
            const resetProgress = existing.audience !== audience || existing.team !== team;
            Object.assign(existing, {
              title,
              team,
              priority,
              status,
              eventId,
              audience,
              due,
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
              audience,
              due,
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

          saveState();
          mDialog.close();
          renderApp();

          if (sendNotify) {
            const dispatchInfo = dispatchTaskNotification(me, savedTask, false);
            if (dispatchInfo) {
              renderNotificationsPopover(me);
              showEmailDispatchModal(dispatchInfo);
              return;
            }
          }
          showToast("Đã lưu công việc");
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
      "Cập nhật tiến độ",
      `
        <div class="form-stack">
          <div style="padding:12px 14px;border-radius:14px;background:#faf6ee;border:1.5px solid var(--border-strong);">
            <span class="badge ${teamBadgeClass(task.team)}">${esc(task.team)}</span>
            <div style="font-weight:700;font-size:15px;margin-top:6px;">${esc(task.title)}</div>
            ${task.detail ? `<p style="margin:4px 0 0;font-size:13px;color:var(--ink-secondary);">${esc(task.detail)}</p>` : ""}
          </div>
          <div class="field">
            <label for="f-member-status">Trạng thái của bạn</label>
            <select id="f-member-status">
              ${memberStatuses.map((st) => `<option value="${esc(st)}" ${currentStatus === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
            </select>
          </div>
        </div>
      `,
      "Lưu tiến độ",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const nextStatus = document.getElementById("f-member-status").value;
          if (task.audience === "team") {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = nextStatus;
          } else {
            task.status = nextStatus;
          }
          saveState();
          mDialog.close();
          showToast("Đã cập nhật tiến độ");
          renderApp();
        };
      }
    );
  }

  function showAdminEventModal(eventId) {
    const existing = eventId ? state.events.find((ev) => ev.id === eventId) : null;
    const ev = existing
      ? deepClone(existing)
      : { name: "", date: "", endDate: "", status: "Chưa bắt đầu", type: "Key event", phase: "", note: "", url: "" };

    openModal(
      existing ? "Chỉnh sửa sự kiện" : "Thêm sự kiện mới",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-ev-name">Tên sự kiện *</label>
            <input id="f-ev-name" required value="${esc(ev.name)}" placeholder="VD: Workshop Gemini API Gen 6" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-ev-date">Bắt đầu</label>
              <input id="f-ev-date" type="date" value="${esc(ev.date)}" />
            </div>
            <div class="field">
              <label for="f-ev-end">Kết thúc</label>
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
            <label for="f-ev-note">Ghi chú</label>
            <textarea id="f-ev-note">${esc(ev.note)}</textarea>
          </div>
          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      "Lưu sự kiện",
      (mForm, mDialog) => {
        mForm.onsubmit = (e) => {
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
            errEl.textContent = "Nhập tên sự kiện.";
            errEl.classList.remove("hidden");
            return;
          }
          if (url && !SHEET_URL_RE.test(url)) {
            errEl.textContent = "Link Google Sheet không hợp lệ.";
            errEl.classList.remove("hidden");
            return;
          }

          if (existing) {
            Object.assign(existing, { name, date, endDate, status, phase, url, note });
          } else {
            const newEv = { id: `ev-${Date.now()}`, name, date, endDate, status, type: "Key event", phase, url, note, lockedForMembers: false };
            state.events.push(newEv);
            state.eventWorkbooks[newEv.id] = createDefaultEventWorkbook(newEv);
          }
          saveState();
          mDialog.close();
          showToast("Đã lưu sự kiện");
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
            <input id="f-p-name" required value="${esc(p.name)}" />
          </div>
          <div class="field">
            <label for="f-p-email">Gmail đăng nhập *</label>
            <input id="f-p-email" type="email" required value="${esc(p.email)}" />
          </div>
          <div class="form-two-col">
            <div class="field">
              <label for="f-p-team">Mảng</label>
              <select id="f-p-team">
                ${["Chung", "HR", "PR", "Event"].map((tm) => `<option value="${tm}" ${p.team === tm ? "selected" : ""}>${tm === "Chung" ? "Admin / BĐH" : tm}</option>`).join("")}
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
          <div class="field">
            <label for="f-p-pw">${existing ? "Cấp lại mật khẩu (để trống nếu giữ nguyên)" : "Mật khẩu ban đầu *"}</label>
            <input id="f-p-pw" type="text" placeholder="${existing ? "Nhập mật khẩu mới..." : "VD: Ope@2026"}" ${existing ? "" : "required"} />
          </div>
          <label class="check-line">
            <input id="f-p-active" type="checkbox" ${p.active ? "checked" : ""} />
            <span>Cho phép đăng nhập</span>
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
      "Lưu tài khoản",
      (mForm, mDialog) => {
        mForm.onsubmit = async (e) => {
          e.preventDefault();
          const name = document.getElementById("f-p-name").value.trim();
          const email = document.getElementById("f-p-email").value.trim().toLowerCase();
          const pwReset = document.getElementById("f-p-pw").value;
          const err = document.getElementById("form-error");

          if (!name || !email) {
            err.textContent = "Nhập đầy đủ họ tên và Gmail.";
            err.classList.remove("hidden");
            return;
          }
          if (!existing && (!pwReset || pwReset.length < 4)) {
            err.textContent = "Mật khẩu cần tối thiểu 4 ký tự.";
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
          mDialog.close();
          showToast("Đã lưu tài khoản");
          renderApp();
        };
      }
    );
  }

  // ---------- Delegated Interactive Bindings ----------
  function bindActionButtons(me) {
    document.querySelectorAll(".js-add-task").forEach((btn) => {
      btn.onclick = () => showAdminTaskModal(me, null, btn.dataset.defaultTeam || "HR");
    });

    document.querySelectorAll(".js-edit-task").forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest(".js-nudge-task, a")) return;
        if (me.role === "admin") showAdminTaskModal(me, el.dataset.taskId);
        else showMemberTaskModal(me, el.dataset.taskId);
      };
      el.onkeydown = (e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".js-nudge-task, a")) {
          e.preventDefault();
          if (me.role === "admin") showAdminTaskModal(me, el.dataset.taskId);
          else showMemberTaskModal(me, el.dataset.taskId);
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
          showToast("Chưa gán người phụ trách để nhắc");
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
      filters.route = "mine";
      filters.taskStatus = "soon";
    } else if (parsed.route === "tasks" && parsed.sub === "issues") {
      filters.route = "tasks";
      filters.taskStatus = "issues";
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
    else if (parsed.route === "people") renderPeoplePage(me);
    else renderTaskOrDeptPage(me, parsed.route);
  }

  // Static Header Icons & Global Popover Listeners
  document.getElementById("mobile-menu-btn").innerHTML = ICONS.menu;

  document.getElementById("mobile-menu-btn").addEventListener("click", () => {
    mobileMenuOpen = !mobileMenuOpen;
    document.getElementById("mobile-drawer").classList.toggle("hidden", !mobileMenuOpen);
    document.getElementById("mobile-menu-btn").setAttribute("aria-expanded", mobileMenuOpen ? "true" : "false");
  });

  document.getElementById("notif-bell-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    notifOpen = !notifOpen;
    profileOpen = false;
    document.getElementById("profile-popover").classList.add("hidden");
    document.getElementById("profile-menu-btn").setAttribute("aria-expanded", "false");
    document.getElementById("notif-popover").classList.toggle("hidden", !notifOpen);
    document.getElementById("notif-bell-btn").setAttribute("aria-expanded", notifOpen ? "true" : "false");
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

  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    state = createSeedState();
    saveState();
    showToast("Đã đặt lại dữ liệu gốc");
    renderApp();
  });

  window.addEventListener("hashchange", renderApp);
  renderApp();
})();

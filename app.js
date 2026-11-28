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

  const STORAGE_KEY = "gdg-hust-ope-v12";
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
      if (!parsed.officeMoods) parsed.officeMoods = {};
      if (!parsed.userPrefs) parsed.userPrefs = {};
      if (!parsed.settings) parsed.settings = { googleClientId: "", emailWebhookUrl: "" };
      // Auto-merge newly added seed accounts (e.g. CLB-01 gdgoc.hust@gmail.com) into existing localStorage
      SEED_PROFILES.forEach((sp) => {
        const exists = parsed.people.some(
          (p) => p.id === sp.id || (sp.email && (p.email || "").toLowerCase() === sp.email.toLowerCase())
        );
        if (!exists) {
          parsed.people.splice(2, 0, deepClone(sp));
        }
      });
      return parsed;
    } catch (_err) {
      return createSeedState();
    }
  }

  let state = loadState();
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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // ignore storage quota
    }
    flashSyncStatus("Đã lưu");
    if (toastMessage) {
      showToast(toastMessage);
    }
  }

  // Heuristic #3: User Control & Freedom — 1-Click Undo Snapshot
  function pushUndo(actionLabel) {
    undoStack.push({
      label: actionLabel,
      snapshot: deepClone(state),
    });
    if (undoStack.length > 15) undoStack.shift();
    showToast(actionLabel, true);
  }

  function performUndo() {
    if (undoStack.length === 0) {
      showToast("Không có thao tác nào cần hoàn tác");
      return;
    }
    const last = undoStack.pop();
    state = last.snapshot;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // ignore
    }
    flashSyncStatus("Đã hoàn tác");
    showToast(`Đã hoàn tác: ${last.label}`, false);
    renderApp();
  }

  // ---------- Toast (Supports Inline Undo Button!) ----------
  let toastTimer = null;
  function showToast(message, withUndo) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = `
      <span>${esc(message)}</span>
      ${
        withUndo && undoStack.length > 0
          ? `<button type="button" id="toast-undo-trigger" class="toast-undo-btn">${ICONS.undo}<span>Hoàn tác</span></button>`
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
    if (task.audience !== "team" && getTaskAssigneeIds(task).length === 0) list.push("Thiếu người");
    if (!task.due) list.push("Thiếu hạn");
    const left = daysLeft(task.due);
    if (left !== null && left < 0) list.push("Quá hạn");
    if (task.status === "Bị chặn") list.push("Bị chặn");
    return list;
  }

  function getVisibleTasks(me) {
    if (me.role === "admin") return state.tasks;
    return state.tasks.filter(
      (t) =>
        getTaskAssigneeIds(t).includes(me.id) ||
        (t.audience === "team" && t.team === me.team)
    );
  }

  // Personalized Task View Mode Persistence per Member (`state.userPrefs[me.id].taskViewMode`)
  function getUserTaskViewMode(me, route) {
    const saved =
      me &&
      state.userPrefs &&
      state.userPrefs[me.id] &&
      state.userPrefs[me.id].taskViewMode;
    if (saved && ["kanban", "clipboard", "cards"].includes(saved)) {
      return saved;
    }
    return route === "mine" ? "clipboard" : "kanban";
  }

  function setUserTaskViewMode(me, mode) {
    if (!me || !["kanban", "clipboard", "cards"].includes(mode)) return;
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

  // Heuristic #10: Contextual Help & Keyboard Shortcuts Guide
  function showHelpGuideModal(me) {
    const roleSteps = !me
      ? [
          { bg: "#FFE078", text: "Đăng nhập bằng đúng <strong>Gmail CLB đã đăng ký</strong> trong danh sách Operation Gen 6 và mật khẩu cá nhân." },
          { bg: "#E6F7EB", text: "Nếu quên mật khẩu hoặc đổi Gmail, nhắn 2 Trưởng ban Operation (Thùy Dương / Tâm Thư) cấp lại trong mục <strong>Thành viên</strong>." },
        ]
      : me.role === "admin"
      ? [
          { bg: "#FFE078", text: "<strong>Giao việc & Nhắc mail:</strong> Bấm <code>+ Giao việc</code> (hoặc phím <code>N</code>), chọn đúng mảng HR/PR/Event và gửi nhắc việc qua chuông + Gmail." },
          { bg: "#E8F2FF", text: "<strong>Quản lý Sự kiện:</strong> Bấm thẳng vào dòng sự kiện bất kỳ để mở Mini-Sheet (Timeline, Thu chi, Rủi ro, Checklist, Khách mời)." },
          { bg: "#E6F7EB", text: "<strong>Khóa dữ liệu & Phân quyền:</strong> Vào <code>Thành viên</code> để khóa nhanh sự kiện đã xong, khóa sửa bảng HR/PR hoặc cấp lại mật khẩu." },
        ]
      : me.team === "HR"
      ? [
          { bg: "#E6F7EB", text: "<strong>Bảng KeepTrack 117 TV:</strong> Tick trực tiếp vào ô vuông để cập nhật tương tác bài đăng, điểm danh họp hoặc tiền áo; lọc chưa tick và bấm <code>Copy chưa tick</code>." },
          { bg: "#FFE078", text: "<strong>Việc của tôi:</strong> Bấm vào thẻ công việc để cập nhật trạng thái và ghi chú riêng vào Sổ tay nháp bên dưới." },
        ]
      : me.team === "PR"
      ? [
          { bg: "#FFECEA", text: "<strong>BGK & Mentor:</strong> Theo dõi tiến độ gửi thư mời và xác nhận khách mời gắn với từng sự kiện." },
          { bg: "#FFE078", text: "<strong>Biên bản họp CLB:</strong> Ghi lại quyết định sau họp và bấm <code>Copy báo cáo</code> để gửi nhóm CLB." },
        ]
      : [
          { bg: "#E8F2FF", text: "<strong>Mini-Sheet Sự kiện:</strong> Bấm vào sự kiện đang mở để cập nhật trực tiếp Kịch bản Timeline, Thu chi, Rủi ro và Checklist hậu cần." },
          { bg: "#FFE078", text: "<strong>Việc của tôi:</strong> Bấm vào thẻ việc được giao để đổi trạng thái sang Đang làm / Hoàn thành." },
        ];

    openModal(
      "Hướng dẫn nhanh & Phím tắt",
      `
        <div class="form-stack">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:48px;width:auto;" />
            <div style="font-size:13px;color:var(--ink-secondary);">
              Mọi thay đổi đều được <strong>lưu tự động</strong>. Nếu bấm nhầm, bạn luôn có thể bấm <strong>Hoàn tác</strong> ngay trên thông báo góc dưới.
            </div>
          </div>

          <div class="help-grid">
            ${roleSteps
              .map(
                (st, idx) => `
                <div class="help-step">
                  <span class="help-num" style="background:${st.bg};">${idx + 1}</span>
                  <div>${st.text}</div>
                </div>`
              )
              .join("")}
          </div>

          <div style="border:1.5px solid var(--ink);border-radius:var(--radius-px);background:#ffffff;padding:6px 10px;">
            <div style="font-size:12px;font-weight:800;padding:4px 10px;color:var(--ink-secondary);">PHÍM TẮT NHANH</div>
            <div class="kbd-row"><span>Tìm kiếm nhanh trên trang hiện tại</span><span class="kbd-key">/</span></div>
            <div class="kbd-row"><span>Tạo mới (Giao việc / Sự kiện / Dòng sheet)</span><span class="kbd-key">N</span></div>
            <div class="kbd-row"><span>Hoàn tác thao tác vừa thực hiện</span><span class="kbd-key">Ctrl + Z</span></div>
            <div class="kbd-row"><span>Mở bảng hướng dẫn này</span><span class="kbd-key">?</span></div>
            <div class="kbd-row"><span>Đóng hộp thoại / Menu</span><span class="kbd-key">Esc</span></div>
          </div>
        </div>
      `,
      null,
      null,
      `<button type="button" class="btn btn-primary js-close-modal">Đã hiểu</button>`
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
    eventQuery: "",
    eventMonth: "all",
    eventStatus: "all",
    eventViewMode: "folders",
    selectedBlueprintEventId: "",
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

  // ---------- Header, Notifications & Frameless Avatar Dropdown ----------
  function getNavItems(me, issueCount) {
    if (me.role === "admin") {
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "events", href: "#events", label: "Sự kiện", colorKey: "events" },
        { route: "tasks", href: "#tasks", label: "Công việc", badge: issueCount, colorKey: "tasks" },
        { route: "HR", href: "#HR", label: "HR", dot: "dot-green", colorKey: "HR" },
        { route: "PR", href: "#PR", label: "PR", dot: "dot-red", colorKey: "PR" },
        { route: "Event", href: "#Event", label: "Event", dot: "dot-blue", colorKey: "Event" },
        { route: "people", href: "#people", label: "Thành viên", colorKey: "people" },
      ];
    }

    if (me.team === "HR") {
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "HR", subMatch: "keeptrack", href: "#HR/keeptrack", label: "KeepTrack", dot: "dot-green", colorKey: "HR" },
        { route: "mine", href: "#mine", label: "Việc của tôi", colorKey: "tasks" },
        { route: "events", href: "#events", label: "Sự kiện", colorKey: "events" },
      ];
    }

    if (me.team === "PR") {
      return [
        { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
        { route: "PR", subMatch: "partners", href: "#PR/partners", label: "BGK & Mentor", dot: "dot-red", colorKey: "PR" },
        { route: "PR", subMatch: "meetings", href: "#PR/meetings", label: "Biên bản họp", colorKey: "PR" },
        { route: "mine", href: "#mine", label: "Việc của tôi", colorKey: "tasks" },
        { route: "events", href: "#events", label: "Sự kiện", colorKey: "events" },
      ];
    }

    return [
      { route: "home", href: "#home", label: "Tổng quan", colorKey: "home" },
      { route: "Event", href: "#Event/workspaces", label: "Mini-Sheet", dot: "dot-blue", colorKey: "Event" },
      { route: "mine", href: "#mine", label: "Việc của tôi", colorKey: "tasks" },
      { route: "events", href: "#events", label: "Sự kiện", colorKey: "events" },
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

  // ---------- Kraft Envelope Jumping-Paper-Slips Overlay (New Task Mail!) ----------
  let activeSlipIndex = 0;

  function closeEnvelopeMailOverlay() {
    const root = document.getElementById("envelope-overlay-root");
    if (!root) return;
    root.classList.add("hidden");
    root.innerHTML = "";
    notifOpen = false;
    const bell = document.getElementById("notif-bell-btn");
    if (bell) bell.setAttribute("aria-expanded", "false");
  }

  function openEnvelopeMailOverlay(me) {
    if (!me) return;
    const root = document.getElementById("envelope-overlay-root");
    if (!root) return;

    const notifs = getMyNotifications(me);
    const myOpenTasks = getVisibleTasks(me).filter(isOpenTask);

    // Combine unread/recent notifications + open assigned tasks into rich paper slips!
    const slips = [];
    const seenTaskIds = new Set();

    notifs.forEach((n) => {
      const linkedTask = n.taskId ? state.tasks.find((t) => t.id === n.taskId) : null;
      if (linkedTask) seenTaskIds.add(linkedTask.id);
      slips.push({
        id: n.id,
        notif: n,
        task: linkedTask,
        title: n.taskTitle || (linkedTask ? linkedTask.title : "Thông báo công việc"),
        body: n.message,
        sender: n.senderName || "Ban Điều Hành Operation",
        team: linkedTask ? linkedTask.team : me.team || "Chung",
        due: linkedTask && linkedTask.due ? formatShortDateVN(linkedTask.due) : "",
        unread: !n.read,
      });
    });

    myOpenTasks.forEach((t) => {
      if (seenTaskIds.has(t.id)) return;
      slips.push({
        id: `slip-${t.id}`,
        notif: null,
        task: t,
        title: t.title,
        body: t.detail || "Đầu việc đang mở trong danh sách phụ trách của bạn.",
        sender: "Bảng Việc Operation",
        team: t.team || "Chung",
        due: t.due ? formatShortDateVN(t.due) : "Chưa chốt hạn",
        unread: false,
      });
    });

    if (activeSlipIndex >= slips.length) activeSlipIndex = 0;

    const slipThemes = [
      { bg: "#FFF8D8", head: "#FFBB00", ink: "#473200", tilt: "-6deg", dx: "-118px", dy: "-18px" },
      { bg: "#FFE9EC", head: "#FF5145", ink: "#6E130D", tilt: "-1.5deg", dx: "-34px", dy: "-42px" },
      { bg: "#E7F2FF", head: "#428EFF", ink: "#0E3C8A", tilt: "3.5deg", dx: "48px", dy: "-34px" },
      { bg: "#E5F8EC", head: "#3EBC5C", ink: "#0D5920", tilt: "7.5deg", dx: "124px", dy: "-12px" },
    ];

    const visibleSlips = slips.slice(0, 6);
    const unreadTotal = notifs.filter((n) => !n.read).length;

    root.classList.remove("hidden");
    notifOpen = true;
    const bell = document.getElementById("notif-bell-btn");
    if (bell) bell.setAttribute("aria-expanded", "true");

    function renderEnvelopeInside() {
      const focused = visibleSlips[activeSlipIndex] || null;
      const fTask = focused && focused.task ? focused.task : null;
      const curSt = fTask ? (me.role === "member" ? getMemberEffectiveStatus(fTask, me) : fTask.status) : "";

      root.innerHTML = `
        <div class="env-backdrop" id="env-backdrop-close"></div>
        <div class="env-stage" role="document">
          <button type="button" class="env-close-btn" id="env-btn-close" aria-label="Đóng hộp thư">✕</button>

          <div class="env-craft-assembly">
            <!-- Kraft Open Top Flap -->
            <div class="env-back-flap"></div>
            <div class="env-back-body"></div>

            <!-- Paper Task Notification Cards Jumping Out of the Envelope! -->
            <div class="env-slips-fan">
              ${
                visibleSlips.length === 0
                  ? `<div class="env-empty-slip">
                       <span class="env-stamp">TRỐNG</span>
                       <strong>Hộp thư hiện đã sạch việc mới!</strong>
                       <p>Khi Trưởng ban giao việc mới, giấy báo việc sẽ bật ra ngay từ phong bì này.</p>
                     </div>`
                  : visibleSlips
                      .map((sl, idx) => {
                        const th = slipThemes[idx % slipThemes.length];
                        const isFocus = idx === activeSlipIndex;
                        return `
                          <button
                            type="button"
                            class="env-paper-slip ${isFocus ? "is-focused" : ""} ${sl.unread ? "is-unread" : ""}"
                            data-slip-idx="${idx}"
                            style="--slip-bg:${th.bg};--slip-head:${th.head};--slip-ink:${th.ink};--slip-tilt:${th.tilt};--slip-dx:${th.dx};--slip-dy:${th.dy};--slip-delay:${idx * 0.07}s;"
                          >
                            <span class="env-slip-band">
                              <span>${esc(sl.team)}</span>
                              <span>${sl.unread ? "★ MỚI" : sl.due || "PHIẾU VIỆC"}</span>
                            </span>
                            <strong class="env-slip-title">${esc(sl.title)}</strong>
                            <span class="env-slip-from">Từ: ${esc(sl.sender)}</span>
                          </button>
                        `;
                      })
                      .join("")
              }
            </div>

            <!-- Selected Paper Slip Reading & Quick Action Sheet -->
            ${
              focused
                ? `<div class="env-reading-sheet">
                     <div class="env-reading-top">
                       <span class="badge ${teamBadgeClass(focused.team)}">${esc(focused.team)}</span>
                       ${focused.due ? `<span class="env-due-tag">Hạn: ${esc(focused.due)}</span>` : ""}
                       ${focused.unread ? `<span class="env-unread-stamp">THƯ MỚI</span>` : ""}
                     </div>
                     <h3 class="env-reading-title">${esc(focused.title)}</h3>
                     <p class="env-reading-body">${esc(focused.body)}</p>
                     <div class="env-reading-actions">
                       ${
                         fTask
                           ? `
                             <button type="button" class="btn btn-sm ${curSt === "Đang làm" ? "btn-blue" : ""}" id="env-act-doing">
                               ${curSt === "Đang làm" ? "✓ Đang thực hiện" : "Nhận việc · Đang làm"}
                             </button>
                             <button type="button" class="btn btn-sm ${curSt === "Hoàn thành" ? "btn-green" : ""}" id="env-act-done">
                               ${curSt === "Hoàn thành" ? "✓ Đã hoàn thành" : "Báo Hoàn thành"}
                             </button>
                           `
                           : ""
                       }
                       ${
                         focused.notif && !focused.notif.read
                           ? `<button type="button" class="btn btn-sm btn-subtle" id="env-act-read">Đã xem thư</button>`
                           : ""
                       }
                     </div>
                   </div>`
                : ""
            }

            <!-- Front Folded Kraft Pocket (Matches Reference Image 1!) -->
            <div class="env-front-pocket">
              <div class="env-pocket-star">✦ gdgoc.hust ✦</div>
              <div class="env-pocket-heading">Hộp Thư Công Việc</div>
              <div class="env-pocket-sub">
                ${
                  unreadTotal > 0
                    ? `Bạn có ${unreadTotal} giấy báo công việc mới vừa nhảy ra — bấm vào từng tờ giấy để nhận việc!`
                    : `Đang lưu ${visibleSlips.length} phiếu việc của ${esc(getShortName(me.name))}`
                }
              </div>
              <div class="env-pocket-btns">
                ${
                  unreadTotal > 0
                    ? `<button type="button" class="env-mini-btn" id="env-mark-all">Đánh dấu đã đọc hết (${unreadTotal})</button>`
                    : ""
                }
                ${
                  me.role === "admin"
                    ? `<button type="button" class="env-mini-btn env-mini-primary" id="env-admin-new-task">+ Gửi phiếu giao việc mới</button>`
                    : ""
                }
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById("env-backdrop-close").onclick = closeEnvelopeMailOverlay;
      document.getElementById("env-btn-close").onclick = closeEnvelopeMailOverlay;

      root.querySelectorAll("[data-slip-idx]").forEach((el) => {
        el.onclick = () => {
          activeSlipIndex = Number(el.dataset.slipIdx) || 0;
          const sl = visibleSlips[activeSlipIndex];
          if (sl && sl.notif && !sl.notif.read) {
            sl.notif.read = true;
            saveState();
            renderNotificationsPopover(me);
          }
          renderEnvelopeInside();
        };
      });

      const btnDoing = document.getElementById("env-act-doing");
      if (btnDoing && fTask) {
        btnDoing.onclick = () => {
          if (fTask.audience === "team" || getTaskAssigneeIds(fTask).length > 1) {
            if (!fTask.progress) fTask.progress = {};
            fTask.progress[me.id] = "Đang làm";
          } else {
            fTask.status = "Đang làm";
          }
          if (focused.notif) focused.notif.read = true;
          saveState("Đã nhận việc & chuyển sang Đang làm!");
          renderNotificationsPopover(me);
          renderApp();
          renderEnvelopeInside();
        };
      }

      const btnDone = document.getElementById("env-act-done");
      if (btnDone && fTask) {
        btnDone.onclick = () => {
          if (fTask.audience === "team" || getTaskAssigneeIds(fTask).length > 1) {
            if (!fTask.progress) fTask.progress = {};
            fTask.progress[me.id] = "Hoàn thành";
          } else {
            fTask.status = "Hoàn thành";
          }
          if (focused.notif) focused.notif.read = true;
          saveState("Tuyệt vời! Đã báo Hoàn thành công việc!");
          renderNotificationsPopover(me);
          renderApp();
          renderEnvelopeInside();
        };
      }

      const btnRead = document.getElementById("env-act-read");
      if (btnRead && focused && focused.notif) {
        btnRead.onclick = () => {
          focused.notif.read = true;
          saveState("Đã đánh dấu xem thư");
          renderNotificationsPopover(me);
          renderEnvelopeInside();
        };
      }

      const btnAll = document.getElementById("env-mark-all");
      if (btnAll) {
        btnAll.onclick = () => {
          notifs.forEach((n) => {
            n.read = true;
          });
          saveState("Đã đọc tất cả giấy báo việc");
          renderNotificationsPopover(me);
          renderEnvelopeInside();
        };
      }

      const btnNew = document.getElementById("env-admin-new-task");
      if (btnNew) {
        btnNew.onclick = () => {
          closeEnvelopeMailOverlay();
          showAdminTaskModal(me, null, "Event");
        };
      }
    }

    renderEnvelopeInside();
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
    const roleLabel = me.role === "admin" ? "Admin Operation" : `Mảng ${me.team} · Gen ${me.gen}`;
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
          undoStack.length > 0
            ? `<button type="button" id="menu-undo" class="menu-item" role="menuitem">
                 ${ICONS.undo}<span>Hoàn tác vừa xong</span>
               </button>`
            : ""
        }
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

    const undoMenuBtn = document.getElementById("menu-undo");
    if (undoMenuBtn) {
      undoMenuBtn.addEventListener("click", () => {
        profileOpen = false;
        pop.classList.add("hidden");
        performUndo();
      });
    }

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
      if (window.GDG_OFFICE && window.GDG_OFFICE.resetOfficeEntrance) {
        window.GDG_OFFICE.resetOfficeEntrance();
      }
      profileOpen = false;
      notifOpen = false;
      mobileMenuOpen = false;
      pop.classList.add("hidden");
      showToast("Đã đăng xuất");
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
  }

  // ---------- Pixel-Framed Login View + Floating Clouds + Diagnostic Errors (#9, #10) ----------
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
            ${ART.loginClubScene()}
            <div class="login-head">
              <img src="assets/brand.svg" alt="Google Developer Groups On Campus · HUST" style="height:28px;width:auto;" />
              ${ART.loginDoodleBadge()}
              <div>
                <h1 id="login-heading" class="login-title">GDG-HUST · Operation</h1>
                <p class="login-sub">Đăng nhập bằng Gmail CLB đã đăng ký</p>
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
                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <label for="login-password-input">Mật khẩu</label>
                  <button type="button" id="login-help-link" class="text-link-btn" style="font-size:12px;">Cần trợ giúp?</button>
                </div>
                <div class="pw-wrap">
                  <input
                    id="login-password-input"
                    name="password"
                    type="password"
                    autocomplete="current-password"
                    placeholder="Nhập mật khẩu cá nhân..."
                    required
                  />
                  <button id="toggle-login-pw" type="button" class="pw-eye-btn" aria-label="Hiện hoặc ẩn mật khẩu">${ICONS.eye}</button>
                </div>
              </div>

              <div id="login-error" class="form-alert hidden" role="alert"></div>

              <button type="submit" class="btn btn-primary" style="width:100%;height:42px;font-size:14.5px;margin-top:2px;">
                ${ART.googleGIcon()}
                <span>Đăng nhập Operation</span>
                ${ICONS.arrowRight}
              </button>
            </form>

            ${localDevSection}
          </section>
        </div>
      `;

      document.getElementById("login-help-link").addEventListener("click", () => showHelpGuideModal(null));

      const pwInput = document.getElementById("login-password-input");
      const togglePwBtn = document.getElementById("toggle-login-pw");
      togglePwBtn.addEventListener("click", () => {
        const isText = pwInput.type === "text";
        pwInput.type = isText ? "password" : "text";
        togglePwBtn.innerHTML = isText ? ICONS.eye : ICONS.eyeOff;
      });

      document.getElementById("secure-login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const emailInput = document.getElementById("login-gmail-input");
        const emailVal = emailInput.value.trim();
        const pwVal = pwInput.value;
        const errBox = document.getElementById("login-error");

        if (!emailVal) {
          errBox.textContent = "Chưa nhập Gmail: Hãy điền địa chỉ Gmail bạn đã đăng ký trong danh sách CLB (VD: tenban@gmail.com).";
          errBox.classList.remove("hidden");
          emailInput.focus();
          return;
        }
        if (!pwVal) {
          errBox.textContent = "Chưa nhập mật khẩu: Hãy nhập mật khẩu cá nhân được cấp cho tài khoản Operation của bạn.";
          errBox.classList.remove("hidden");
          pwInput.focus();
          return;
        }

        const found = findAccountByEmail(emailVal);
        if (!found) {
          errBox.textContent = "Không tìm thấy Gmail này trong Ban Operation Gen 6: Kiểm tra lại chính tả Gmail hoặc liên hệ Trưởng ban Operation để thêm tài khoản.";
          errBox.classList.remove("hidden");
          emailInput.focus();
          return;
        }

        const inputHash = await hashPassword(pwVal);
        if (!found.passwordHash || inputHash !== found.passwordHash) {
          errBox.textContent = "Mật khẩu chưa đúng: Kiểm tra phím Caps Lock, bấm biểu tượng con mắt để xem lại hoặc nhờ Trưởng ban cấp lại mật khẩu.";
          errBox.classList.remove("hidden");
          pwInput.focus();
          return;
        }

        if (!found.active) {
          errBox.textContent = "Tài khoản đang tạm khóa: Vui lòng liên hệ Trưởng ban Operation để mở lại quyền đăng nhập.";
          errBox.classList.remove("hidden");
          return;
        }

        sessionStorage.setItem(STORAGE_KEY, found.id);
        if (window.GDG_OFFICE && window.GDG_OFFICE.resetOfficeEntrance) {
          window.GDG_OFFICE.resetOfficeEntrance();
        }
        window.location.hash = "#home";
        showToast(`Đã đăng nhập: ${found.name}`);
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
                if (window.GDG_OFFICE && window.GDG_OFFICE.resetOfficeEntrance) {
                  window.GDG_OFFICE.resetOfficeEntrance();
                }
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

          const oldHash = await hashPassword(oldPw);
          if (oldHash !== account.passwordHash) {
            errEl.textContent = "Mật khẩu hiện tại không khớp: Hãy nhập lại mật khẩu bạn vừa dùng để đăng nhập.";
            errEl.classList.remove("hidden");
            return;
          }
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
          account.passwordHash = await hashPassword(newPw);
          saveState("Đã cập nhật mật khẩu mới");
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

  // ---------- Home View (#home) — Pure SAMS 3D Spatial Studio (Zero Clutter!) ----------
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
      task.team === "HR" ? "#3EBC5C" : task.team === "PR" ? "#FF5145" : "#428EFF";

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
          ${teamBarHtml}
        </div>

        <div class="task-item-foot">
          ${assigneeHtml}
          <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">
            <span style="font-size:11.5px;${dueDanger ? "color:var(--g-red-ink);font-weight:700;" : "font-weight:600;color:var(--ink-muted);"}">${esc(dueText)}</span>
            ${
              canNudge
                ? `<button type="button" class="px-icon-btn js-nudge-task" style="width:26px;height:26px;" data-task-id="${esc(task.id)}" title="Gửi nhắc việc qua Gmail">${ICONS.mail}</button>`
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
                    </span>
                  </div>
                  <span class="badge ${badgeClass(effStatus)}">${esc(effStatus)}</span>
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
                  <option value="HR" ${filters.taskTeam === "HR" ? "selected" : ""}>Mảng HR</option>
                  <option value="PR" ${filters.taskTeam === "PR" ? "selected" : ""}>Mảng PR</option>
                  <option value="Event" ${filters.taskTeam === "Event" ? "selected" : ""}>Mảng Event</option>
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
          <button type="button" class="seg-btn js-view-mode ${activeMode === "kanban" ? "is-active" : ""}" data-mode="kanban">${ICONS.kanban}<span>Tường Kanban</span></button>
          <button type="button" class="seg-btn js-view-mode ${activeMode === "clipboard" ? "is-active" : ""}" data-mode="clipboard">${ICONS.checkSquare}<span>Sổ Clipboard</span></button>
          <button type="button" class="seg-btn js-view-mode ${activeMode === "cards" ? "is-active" : ""}" data-mode="cards">${ICONS.grid}<span>Thẻ Ghim</span></button>
        </div>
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

      const modeNow = getUserTaskViewMode(me, route);

      if (list.length === 0) {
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
        <section class="dossier-hero dossier-green">
          <div class="dossier-file-tab">HỒ SƠ NHÂN SỰ · KEEPTRACK CLB</div>
          <div class="dossier-hero-top">
            <div>
              <h1 class="page-title">Mảng HR · Hồ sơ & Tương tác ${roster.length} Thành viên</h1>
              <p class="dossier-sub">Theo dõi điểm danh, tương tác truyền thông và đóng phí nội bộ của toàn bộ các Ban trong CLB.</p>
            </div>
            ${me.role === "admin" ? `<button type="button" class="btn btn-green js-add-task" data-default-team="HR">${ICONS.plus}<span>Giao việc HR</span></button>` : ""}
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

        <div class="folder-tab-strip">
          <button type="button" class="diecut-tab tab-c-green js-hr-tab ${filters.hrTab === "keeptrack" ? "is-active" : ""}" data-tab="keeptrack">Sổ KeepTrack (${roster.length} TV)</button>
          <button type="button" class="diecut-tab tab-c-yellow js-hr-tab ${filters.hrTab === "tasks" ? "is-active" : ""}" data-tab="tasks">Công việc Mảng HR</button>
        </div>

        <div id="hr-tab-body" class="folder-stage-box"></div>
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

    // 2. #PR — Editorial Dream-Board Partners Showcase & Clipped Meeting Journals!
    if (route === "PR") {
      const confirmed = state.prPartners.filter((p) => p.status === "Đã xác nhận").length;
      appEl.innerHTML = `
        <section class="dossier-hero dossier-coral">
          <div class="dossier-file-tab">CREATIVE PR · ĐỐI TÁC & BIÊN BẢN CLB</div>
          <div class="dossier-hero-top">
            <div>
              <h1 class="page-title">Mảng PR · Hồ sơ Khách mời & Nhật ký Họp CLB</h1>
              <p class="dossier-sub">Đã xác nhận <strong>${confirmed}/${state.prPartners.length}</strong> BGK, Diễn giả & Mentor · Lưu trữ <strong>${state.meetings.length}</strong> biên bản họp.</p>
            </div>
            ${me.role === "admin" ? `<button type="button" class="btn btn-red js-add-task" data-default-team="PR">${ICONS.plus}<span>Giao việc PR</span></button>` : ""}
          </div>

          <!-- VIP Guest Pass Spotlight Strip (My Dream Board "My Profile / Inspirations" style!) -->
          <div class="pr-vip-strip">
            ${state.prPartners
              .slice(0, 4)
              .map(
                (p, idx) => `
                <div class="vip-pass-card vip-c-${idx % 4}">
                  <div class="vip-pass-head">
                    <span>${esc(p.role || "KHÁCH MỜI")}</span>
                    <span class="vip-hole"></span>
                  </div>
                  <div class="vip-pass-body">
                    <div class="vip-name">${esc(p.name)}</div>
                    <div class="vip-org">${esc(p.org || "Đối tác chuyên môn")}</div>
                    <span class="badge ${badgeClass(p.status)}" style="margin-top:6px;">${esc(p.status)}</span>
                  </div>
                </div>`
              )
              .join("")}
          </div>
        </section>

        <div class="folder-tab-strip">
          <button type="button" class="diecut-tab tab-c-red js-pr-tab ${filters.prTab === "partners" ? "is-active" : ""}" data-tab="partners">Thẻ & Sheet Đối tác (${state.prPartners.length})</button>
          <button type="button" class="diecut-tab tab-c-yellow js-pr-tab ${filters.prTab === "meetings" ? "is-active" : ""}" data-tab="meetings">Sổ Biên bản họp (${state.meetings.length})</button>
          <button type="button" class="diecut-tab tab-c-blue js-pr-tab ${filters.prTab === "tasks" ? "is-active" : ""}" data-tab="tasks">Công việc Mảng PR</button>
        </div>

        <div id="pr-tab-body" class="folder-stage-box"></div>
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

    // 3. #Event — Vertical Left Timeline List + Horizontal Side-by-Side Detail Panel!
    if (route === "Event") {
      const accessibleEvents = sortEventsChronologically(state.events).filter(
        (ev) => me.role === "admin" || !ev.lockedForMembers
      );
      if (!filters.selectedBlueprintEventId || !accessibleEvents.some((e) => e.id === filters.selectedBlueprintEventId)) {
        const firstUpcoming = getUpcomingEvents().find((ev) => me.role === "admin" || !ev.lockedForMembers);
        filters.selectedBlueprintEventId = (firstUpcoming || accessibleEvents[0] || {}).id || "";
      }
      const activeEv =
        accessibleEvents.find((e) => e.id === filters.selectedBlueprintEventId) || accessibleEvents[0];

      appEl.innerHTML = `
        <section class="dossier-hero dossier-blue">
          <div class="dossier-file-tab">EVENT STUDIO · PRODUCTION BLUEPRINTS</div>
          <div class="dossier-hero-top">
            <div>
              <h1 class="page-title">Mảng Event · Timeline & Blueprint Sự kiện</h1>
              <p class="dossier-sub">Chọn từng sự kiện theo danh sách dọc bên trái để xem ngay chi tiết 5 phân hệ ở khung ngang bên phải.</p>
            </div>
            ${me.role === "admin" ? `<button type="button" class="btn btn-blue js-add-task" data-default-team="Event">${ICONS.plus}<span>Giao việc Event</span></button>` : ""}
          </div>
        </section>

        <div class="folder-tab-strip">
          <button type="button" class="diecut-tab tab-c-blue js-ev-tab ${filters.eventTeamTab === "workspaces" ? "is-active" : ""}" data-tab="workspaces">Timeline Blueprint (${accessibleEvents.length})</button>
          <button type="button" class="diecut-tab tab-c-yellow js-ev-tab ${filters.eventTeamTab === "tasks" ? "is-active" : ""}" data-tab="tasks">Công việc Mảng Event</button>
        </div>

        <div id="event-tab-body" class="folder-stage-box"></div>
      `;

      appEl.querySelectorAll(".js-ev-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          filters.eventTeamTab = btn.dataset.tab;
          renderTaskOrDeptPage(me, "Event");
        });
      });

      const body = document.getElementById("event-tab-body");
      if (filters.eventTeamTab === "workspaces" && activeEv) {
        const dotPalette = ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"];
        const wb = state.eventWorkbooks[activeEv.id] || createDefaultEventWorkbook(activeEv);
        const est = wb.budget.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0);
        const act = wb.budget.reduce((s, r) => s + (Number(r.actual) || 0), 0);
        const doneCk = wb.checklist.filter((c) => c.done).length;
        const ckPct = wb.checklist.length ? Math.round((doneCk / wb.checklist.length) * 100) : 0;
        const evGuests = state.prPartners.filter((p) => p.eventId === activeEv.id);

        body.innerHTML = `
          <div class="ev-sidebyside-layout">
            <!-- Left: Vertical Event Timeline Rail -->
            <div class="ev-vrail-col" role="listbox" aria-label="Danh sách sự kiện theo thời gian">
              ${accessibleEvents
                .map((ev, idx) => {
                  const isCur = ev.id === activeEv.id;
                  const dotHex =
                    ev.status === "Hoàn thành"
                      ? "#3EBC5C"
                      : ev.status === "Chờ chốt ngày" || ev.status === "Dự kiến"
                      ? "#FFBB00"
                      : dotPalette[idx % 4];
                  return `
                    <button
                      type="button"
                      class="ev-vrail-btn ${isCur ? "is-active" : ""} js-pick-blueprint"
                      data-ev-id="${esc(ev.id)}"
                    >
                      <span class="ev-vtl-node" style="background:${dotHex};"></span>
                      <span class="ev-vtl-date">${esc(formatShortDateVN(ev.date))}</span>
                      <span class="ev-vrail-name">${esc(ev.name)}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>

            <!-- Right: Sticky Horizontal Detail Blueprint Card -->
            <div class="blueprint-window-card ev-sticky-detail">
              <div class="blueprint-window-tabs">
                <a href="#event/${esc(activeEv.id)}/timeline" class="bp-tab bp-blue">Timeline (${wb.timeline.length})</a>
                <a href="#event/${esc(activeEv.id)}/budget" class="bp-tab bp-yellow">Thu chi</a>
                <a href="#event/${esc(activeEv.id)}/risks" class="bp-tab bp-red">Rủi ro (${wb.risks.length})</a>
                <a href="#event/${esc(activeEv.id)}/checklist" class="bp-tab bp-green">Checklist (${ckPct}%)</a>
              </div>
              <div class="blueprint-window-body">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                  <div>
                    <span class="badge ${badgeClass(activeEv.status)}">${esc(activeEv.status)}</span>
                    <h2 style="margin:6px 0 4px;font-size:20px;font-weight:800;">${esc(activeEv.name)}</h2>
                    <div style="font-size:13px;color:var(--ink-secondary);">${esc(formatRangeVN(activeEv.date, activeEv.endDate))}${activeEv.phase ? " · " + esc(activeEv.phase) : ""}</div>
                    ${activeEv.note ? `<div style="font-size:13px;color:var(--ink);margin-top:4px;">${esc(activeEv.note)}</div>` : ""}
                  </div>
                  <a href="#event/${esc(activeEv.id)}/overview" class="btn btn-blue btn-sm">
                    <span>Mở Sổ Hồ Sơ 6 Phân Hệ</span>${ICONS.arrowRight}
                  </a>
                </div>

                <div class="bp-metrics-grid">
                  <a href="#event/${esc(activeEv.id)}/timeline" class="bp-metric-box bpm-blue">
                    <div class="bpm-val">${wb.timeline.length} mốc</div>
                    <div class="bpm-lbl">Kịch bản khung giờ</div>
                  </a>
                  <a href="#event/${esc(activeEv.id)}/budget" class="bp-metric-box bpm-yellow">
                    <div class="bpm-val">${(est / 1000000).toFixed(2)}M đ</div>
                    <div class="bpm-lbl">Dự trù (Chi ${(act / 1000000).toFixed(2)}M)</div>
                  </a>
                  <a href="#event/${esc(activeEv.id)}/checklist" class="bp-metric-box bpm-green">
                    <div class="bpm-val">${doneCk}/${wb.checklist.length}</div>
                    <div class="bpm-lbl">Checklist (${ckPct}%)</div>
                  </a>
                  <a href="#event/${esc(activeEv.id)}/guests" class="bp-metric-box bpm-red">
                    <div class="bpm-val">${evGuests.length} khách</div>
                    <div class="bpm-lbl">BGK · Diễn giả · Mentor</div>
                  </a>
                </div>

                <div class="bp-preview-timeline">
                  <div style="font-size:11px;font-weight:900;letter-spacing:0.05em;color:var(--ink-muted);margin-bottom:6px;">TRÍCH ĐOẠN KỊCH BẢN TIMELINE</div>
                  ${wb.timeline
                    .slice(0, 4)
                    .map(
                      (r) => `
                      <div class="bp-tl-row">
                        <span class="bp-tl-time">${esc(r.time || "—")}</span>
                        <span class="bp-tl-item">${esc(r.item || "Hoạt động")}</span>
                        <span class="badge ${badgeClass(r.status)}">${esc(r.status)}</span>
                      </div>`
                    )
                    .join("")}
                </div>
              </div>
            </div>
          </div>
        `;

        body.querySelectorAll(".js-pick-blueprint").forEach((btn) => {
          btn.addEventListener("click", () => {
            filters.selectedBlueprintEventId = btn.dataset.evId;
            renderTaskOrDeptPage(me, "Event");
          });
        });
      } else {
        renderTaskSectionInto(me, "Event", body);
      }
      bindActionButtons(me);
      return;
    }

    // 4. #tasks or #mine
    const isMine = route === "mine";
    const personalScratchpad = isMine
      ? `
        <aside class="scratchpad">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:14px;">Ghi chú cá nhân của ${esc(getShortName(me.name))}</strong>
            <span style="font-size:12px;color:var(--ink-secondary);">Tự động lưu trên trình duyệt</span>
          </div>
          <textarea id="personal-note-input" placeholder="Ghi nhanh ý tưởng hoặc lưu ý cá nhân...">${esc(
            (state.personalNotes && state.personalNotes[me.id]) || ""
          )}</textarea>
        </aside>
      `
      : "";

    appEl.innerHTML = `
      <div class="page-bar">
        <div>
          <h1 class="page-title">${isMine ? "Sổ việc của tôi" : "Bảng Điều Phối Công Việc"}</h1>
          <div class="page-meta-inline">${isMine ? "Đánh dấu trực tiếp trên sổ Clipboard hoặc mở thẻ để cập nhật chi tiết." : "Theo dõi trực quan trên Tường Kanban 4 cột hoặc Sổ Checklist kẻ dòng."}</div>
        </div>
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

  // ---------- Events Page (#events) — Interactive Pixel Filing Box + Open Event Dossier ----------
  function renderEventsPage(me) {
    const appEl = document.getElementById("app");
    appEl.innerHTML = `
      <div class="page-bar">
        <div>
          <h1 class="page-title">Hộp Hồ Sơ Sự Kiện CLB</h1>
          <div class="page-meta-inline">Lướt chuột qua từng bìa để rút xem nhanh · Bấm vào bìa để mở Sổ Hồ Sơ 6 phân hệ chi tiết.</div>
        </div>
        ${
          me.role === "admin"
            ? `<button type="button" class="btn btn-primary js-add-event">${ICONS.plus}<span>Tạo sự kiện mới</span></button>`
            : ""
        }
      </div>

      <!-- Top Filter & Search Bar above the Pixel Filing Box -->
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

      <!-- Interactive Pixel Filing Box -->
      <section id="event-results" aria-live="polite"></section>
    `;

    function getFolderColorClass(ev, idx) {
      if (ev.status === "Hoàn thành") return "fbox-green";
      if (ev.status === "Chờ chốt ngày" || ev.status === "Dự kiến") return "fbox-yellow";
      return idx % 2 === 0 ? "fbox-blue" : "fbox-red";
    }

    function getShortStatusBadge(ev) {
      if (ev.status === "Hoàn thành") return { text: "Hoàn thành", dotCls: "dot-green" };
      if (ev.status === "Chờ chốt ngày" || ev.status === "Dự kiến") return { text: "Chờ chốt", dotCls: "dot-yellow" };
      return { text: "Sắp tới", dotCls: "dot-blue" };
    }

    function updateEventResults() {
      const q = normText(filters.eventQuery.trim());
      // Strictly sorted in ascending chronological order!
      let list = sortEventsChronologically(state.events);

      if (filters.eventStatus === "upcoming") {
        list = list.filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy");
      } else if (filters.eventStatus === "done") {
        list = list.filter((e) => e.status === "Hoàn thành");
      } else if (filters.eventStatus === "pending") {
        list = list.filter((e) => e.status === "Chờ chốt ngày" || e.status === "Dự kiến");
      }

      if (q) {
        list = list.filter((e) => [e.name, e.phase, e.type, e.note].map(normText).join(" ").includes(q));
      }

      const resultsEl = document.getElementById("event-results");
      if (list.length === 0) {
        resultsEl.innerHTML = `<div class="surface-card empty-box">${ART.emptyStateArt()}<span>Không có hồ sơ sự kiện nào khớp bộ lọc</span></div>`;
        return;
      }

      resultsEl.innerHTML = `
        <div class="pixel-filing-box">
          <div class="filing-box-back-lip" aria-hidden="true">
            <div class="win-dots">
              <span class="wd-blue"></span><span class="wd-red"></span><span class="wd-yellow"></span><span class="wd-green"></span>
            </div>
            <span>HỘP HỒ SƠ THEO THỜI GIAN (${list.length})</span>
            <div class="filing-legend-dots">
              <span><i class="nav-dot dot-green"></i>Hoàn thành</span>
              <span><i class="nav-dot dot-blue"></i>Sắp tới</span>
              <span><i class="nav-dot dot-yellow"></i>Chờ chốt</span>
            </div>
          </div>

          <!-- Layered Chronological Folder Stack (Minimalist: ONLY Date + Event Name, Zero Redundancy!) -->
          <div class="filing-folders-stack" id="filing-stack">
            ${list
              .map((ev, idx) => {
                const locked = !!ev.lockedForMembers;
                const blockedForMe = me.role !== "admin" && (locked || me.canViewEvents === false);
                const colSlot = idx % 4;
                const colorCls = getFolderColorClass(ev, idx);
                const stInfo = getShortStatusBadge(ev);
                const earDate = ev.date ? formatShortDateVN(ev.date) : "Chờ chốt";

                return `
                  <article
                    class="filing-folder-layer ${colorCls} ear-col-${colSlot} ${blockedForMe ? "is-locked-layer" : "js-filing-folder"}"
                    data-layer-idx="${idx}"
                    style="--layer-z:${idx + 2};"
                    ${blockedForMe ? "" : `data-href="#event/${esc(ev.id)}/overview" role="link" tabindex="0"`}
                  >
                    <!-- Staggered Top Ear Tab: ONLY Status Dot + Date + Event Name! -->
                    <div class="filing-ear-tab">
                      <span class="nav-dot ${stInfo.dotCls}" title="${esc(ev.status)}"></span>
                      <span class="filing-ear-date">${esc(earDate)}</span>
                      <span class="filing-ear-title">${esc(ev.name)}</span>
                      ${locked ? `<span class="ear-lock-ico" title="Đang khóa thành viên">${ICONS.lock}</span>` : ""}
                    </div>

                    <!-- Clean Pulled-Up Folder Sheet: Date + Full Event Name + Open CTA Only! -->
                    <div class="filing-sheet-peek">
                      <div class="peek-left">
                        <div class="peek-clean-row">
                          <span class="date-tag">${esc(formatRangeVN(ev.date, ev.endDate))}</span>
                          <strong class="peek-clean-title">${esc(ev.name)}</strong>
                        </div>
                      </div>

                      <div class="peek-right">
                        ${
                          me.role === "admin"
                            ? `<button type="button" class="efolder-lock-btn js-toggle-ev-lock" data-event-id="${esc(ev.id)}" title="${locked ? "Mở khóa cho thành viên" : "Khóa với thành viên"}">
                                 ${locked ? ICONS.lock : ICONS.unlock}
                               </button>`
                            : ""
                        }
                        <span class="peek-open-pill">${blockedForMe ? "Đã khóa TV" : "Mở sổ →"}</span>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>

          <!-- Front Archive Box Wall with Metal Index Label Holder -->
          <div class="filing-box-front-wall">
            <div class="filing-brass-plate">
              <span class="brass-screw"></span>
              <div class="brass-text">
                <strong>HỘP HỒ SƠ SỰ KIỆN · GDG-HUST GEN 6</strong>
                <span>${list.length}/${state.events.length} HỒ SƠ ĐANG HIỂN THỊ</span>
              </div>
              <span class="brass-screw"></span>
            </div>
            <img src="assets/club/files.png" alt="" class="px-art filing-front-deco" aria-hidden="true" />
          </div>
        </div>
      `;

      // Interactive Hover: Pull hovered folder UP (-40px) & gently dip folders in front (+9px)!
      const stackEl = document.getElementById("filing-stack");
      const layers = Array.from(stackEl.querySelectorAll(".filing-folder-layer"));

      layers.forEach((layer, hoveredIdx) => {
        const activateHover = () => {
          layers.forEach((other, j) => {
            other.classList.toggle("is-pulled-up", j === hoveredIdx);
            other.classList.toggle("is-pushed-down", j > hoveredIdx);
          });
        };
        const clearHover = () => {
          layers.forEach((other) => {
            other.classList.remove("is-pulled-up", "is-pushed-down");
          });
        };
        layer.addEventListener("mouseenter", activateHover);
        layer.addEventListener("focus", activateHover);
        layer.addEventListener("mouseleave", clearHover);
        layer.addEventListener("blur", clearHover);
      });

      // Click Folder: Smooth Pull-Up Extraction -> Open 6-Tab Event Dossier!
      resultsEl.querySelectorAll(".js-filing-folder").forEach((folderEl) => {
        const triggerOpen = (e) => {
          if (e.target.closest("button, a")) return;
          folderEl.classList.add("is-extracting");
          const targetHref = folderEl.dataset.href;
          setTimeout(() => {
            window.location.hash = targetHref;
          }, 190);
        };
        folderEl.addEventListener("click", triggerOpen);
        folderEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerOpen(e);
          }
        });
      });

      resultsEl.querySelectorAll(".js-toggle-ev-lock").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const ev = state.events.find((item) => item.id === btn.dataset.eventId);
          if (!ev) return;
          pushUndo(ev.lockedForMembers ? `Đã mở khóa "${ev.name}"` : `Đã khóa "${ev.name}"`);
          ev.lockedForMembers = !ev.lockedForMembers;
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
      <div class="page-bar">
        <div>
          <h1 class="page-title">Thẻ Thành Viên & Két Phân Quyền</h1>
          <div class="page-meta-inline">Quản lý 12 thẻ định danh bàn làm việc 3D và quyền truy cập dữ liệu toàn CLB.</div>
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
      </div>

      <div class="folder-stage-box">
        <div class="filter-bar">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;flex:1;">
            <div class="search-field">
              <span class="search-field-icon">${ICONS.search}</span>
              <input id="people-search-input" type="search" value="${esc(filters.peopleQuery)}" placeholder="Tìm thành viên (/)" />
              <button id="people-clear-btn" type="button" class="search-clear ${filters.peopleQuery ? "" : "hidden"}" aria-label="Xóa">${ICONS.close}</button>
            </div>

            <div class="segmented">
              ${(filters.peopleTab === "operation" ? ["all", "Chung", "Event", "HR", "PR"] : ["all", "Operation", "Developer", "Marcom", "Inno"])
                .map(
                  (t) =>
                    `<button type="button" class="seg-btn js-ppl-seg ${filters.peopleTeam === t ? "is-active" : ""}" data-team="${esc(t)}">${t === "all" ? "Tất cả" : t === "Chung" ? "Trưởng ban" : t}</button>`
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

      if (filters.peopleTab === "operation") {
        let list = state.people;
        if (filters.peopleTeam !== "all") list = list.filter((p) => p.team === filters.peopleTeam);
        if (q) list = list.filter((p) => [p.name, p.email, p.id, p.mssv, p.team, `gen ${p.gen}`].map(normText).join(" ").includes(q));

        resultsEl.innerHTML = `
          <div class="id-badges-grid">
            ${list
              .map((p) => {
                const openLoad = state.tasks.filter((t) => isOpenTask(t) && (t.owner === p.id || t.support === p.id)).length;
                const isOnline =
                  window.GDG_OFFICE && window.GDG_OFFICE.isPersonOnlineNow
                    ? window.GDG_OFFICE.isPersonOnlineNow(p.id, me.id)
                    : p.id === me.id;
                const deskCode =
                  window.GDG_OFFICE && window.GDG_OFFICE.getDeskCodeForPerson
                    ? window.GDG_OFFICE.getDeskCodeForPerson(state, p.id)
                    : "DESK";
                const bandCls =
                  p.role === "admin"
                    ? "idband-yellow"
                    : p.team === "HR"
                    ? "idband-green"
                    : p.team === "PR"
                    ? "idband-red"
                    : "idband-blue";
                const portraitHtml =
                  window.GDG_OFFICE && window.GDG_OFFICE.renderPixelCharacterSvg
                    ? window.GDG_OFFICE.renderPixelCharacterSvg(p, 52)
                    : `<span class="avatar-px">${esc(getInitials(p.name))}</span>`;

                return `
                  <article class="club-id-card js-edit-person" data-person-id="${esc(p.id)}" role="button" tabindex="0">
                    <div class="id-lanyard-slot" aria-hidden="true"></div>
                    <div class="id-header-band ${bandCls}">
                      <span>${p.role === "admin" ? "TRƯỞNG BAN OPERATION" : "MẢNG " + esc(p.team.toUpperCase())}</span>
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

                    <div class="id-card-foot">
                      <span class="id-online-chip ${isOnline ? "is-on" : ""}">
                        <i style="background:${isOnline ? "#34A853" : "#C4C9D4"};"></i>
                        ${isOnline ? "Đang ngồi bàn 3D" : "Offline"}
                      </span>
                      <span class="badge ${openLoad > 0 ? "badge-yellow" : "badge-neutral"}">${openLoad} việc đang mở</span>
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

  // ---------- Form Modals (Heuristics #5, #6, #9: Smart Filtering, Date Bounds, Recovery) ----------
  function showAdminTaskModal(me, taskId, defaultTeam, prefillFromMeeting, defaultOwnerId) {
    const existing = taskId ? state.tasks.find((t) => t.id === taskId) : null;
    const task = existing
      ? deepClone(existing)
      : {
          id: "",
          title: prefillFromMeeting ? prefillFromMeeting.actionItem.text : "",
          team: prefillFromMeeting ? prefillFromMeeting.actionItem.team || "PR" : defaultTeam || "Event",
          audience: "person",
          assignees: prefillFromMeeting && prefillFromMeeting.actionItem.ownerId
            ? [prefillFromMeeting.actionItem.ownerId]
            : defaultOwnerId
            ? [defaultOwnerId]
            : [],
          owner: prefillFromMeeting ? prefillFromMeeting.actionItem.ownerId || "" : defaultOwnerId || "",
          support: "",
          due: prefillFromMeeting ? prefillFromMeeting.actionItem.due || "" : "",
          priority: "Trung bình",
          eventId: "",
          status: "Chưa bắt đầu",
          detail: prefillFromMeeting ? `Từ biên bản họp: ${prefillFromMeeting.meeting.title}` : "",
          progress: {},
        };

    const pickedSet = new Set(getTaskAssigneeIds(task));
    let activePickerTab = ["Event", "HR", "PR"].includes(task.team) ? task.team : "Event";

    openModal(
      existing ? "Chỉnh sửa công việc" : "Giao việc mới",
      `
        <div class="form-stack">
          <div class="field">
            <label for="f-task-title">Tên công việc *</label>
            <input id="f-task-title" required value="${esc(task.title)}" placeholder="VD: Chuẩn bị bàn check-in Onboarding Gen 6" />
          </div>

          <div class="form-two-col">
            <div class="field">
              <label for="f-task-team">Mảng chuyên môn</label>
              <select id="f-task-team">
                ${["Event", "HR", "PR"].map((tm) => `<option value="${tm}" ${task.team === tm ? "selected" : ""}>Mảng ${tm}</option>`).join("")}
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

          <label class="check-line">
            <input id="f-send-notify" type="checkbox" ${existing ? "" : "checked"} />
            <span>Gửi thông báo & mở nhắc việc qua Gmail cho người nhận</span>
          </label>

          <div id="form-error" class="form-alert hidden" role="alert"></div>
        </div>
      `,
      existing ? "Lưu thay đổi" : "Giao việc",
      (mForm, mDialog) => {
        const teamSel = document.getElementById("f-task-team");
        const audienceSel = document.getElementById("f-task-audience");
        const peopleGroup = document.getElementById("assignment-people");
        const tabsEl = document.getElementById("mp-task-tabs");
        const chipsEl = document.getElementById("mp-task-chips");
        const countEl = document.getElementById("mp-selected-count");
        const dueInp = document.getElementById("f-task-due");

        if (dueInp) {
          dueInp.addEventListener("click", () => {
            if (dueInp.showPicker) {
              try { dueInp.showPicker(); } catch (_e) {}
            }
          });
        }

        function drawTaskMemberPicker() {
          const deptTabs = [
            { id: "Event", label: "Event (6)", dot: "dot-blue" },
            { id: "HR", label: "HR (2)", dot: "dot-green" },
            { id: "PR", label: "PR (2)", dot: "dot-red" },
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

          const members = state.people.filter(
            (p) =>
              p.role === "member" &&
              (p.active || pickedSet.has(p.id)) &&
              (activePickerTab === "all" || p.team === activePickerTab)
          );

          chipsEl.innerHTML = members
            .map((m) => {
              const checked = pickedSet.has(m.id);
              const tone =
                m.team === "HR" ? "tone-tm-green" : m.team === "PR" ? "tone-tm-red" : "tone-tm-blue";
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

          saveState();
          mDialog.close();
          renderApp();

          if (sendNotify) {
            const dispatchInfo = dispatchTaskNotification(me, savedTask, false);
            if (dispatchInfo) {
              renderNotificationsPopover(me);
              showEmailDispatchModal(dispatchInfo);
            }
          }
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
      "Cập nhật tiến độ công việc",
      `
        <div class="form-stack">
          <div style="padding:12px 14px;border-radius:var(--radius-px);background:#faf6ee;border:1.5px solid var(--ink);">
            <span class="badge ${teamBadgeClass(task.team)}">${esc(task.team)}</span>
            <div style="font-weight:700;font-size:15px;margin-top:6px;">${esc(task.title)}</div>
            ${task.detail ? `<p style="margin:4px 0 0;font-size:13px;color:var(--ink-secondary);">${esc(task.detail)}</p>` : ""}
          </div>
          <div class="field">
            <label for="f-member-status">Trạng thái thực hiện của bạn</label>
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
          pushUndo(`Đã đổi trạng thái "${task.title}" sang ${nextStatus}`);
          if (task.audience === "team" || getTaskAssigneeIds(task).length > 1) {
            if (!task.progress) task.progress = {};
            task.progress[me.id] = nextStatus;
          } else {
            task.status = nextStatus;
          }
          saveState();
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
      : { name: "", date: "", endDate: "", status: "Chưa bắt đầu", type: "Key event", phase: "", note: "", url: "", lockedForMembers: false };

    openModal(
      existing ? "Cài đặt sự kiện & Quyền xem" : "Thêm sự kiện mới",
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
            <label for="f-ev-url">Link Google Sheet gốc (tùy chọn)</label>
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
          const urlInp = document.getElementById("f-ev-url");
          const url = urlInp.value.trim();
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
          if (url && !SHEET_URL_RE.test(url)) {
            errEl.innerHTML = `Link Sheet chưa đúng định dạng <code>https://docs.google.com/spreadsheets/d/...</code>. <button type="button" id="clear-bad-url" class="text-link-btn" style="color:var(--g-red-ink);margin-left:6px;">Xóa link lỗi</button>`;
            errEl.classList.remove("hidden");
            const fixBtn = document.getElementById("clear-bad-url");
            if (fixBtn) {
              fixBtn.onclick = () => {
                urlInp.value = "";
                errEl.classList.add("hidden");
              };
            }
            return;
          }

          pushUndo(existing ? `Đã cập nhật sự kiện "${name}"` : `Đã thêm sự kiện "${name}"`);
          if (existing) {
            Object.assign(existing, { name, date, endDate, status, phase, url, note, lockedForMembers });
          } else {
            const newEv = { id: `ev-${Date.now()}`, name, date, endDate, status, type: "Key event", phase, url, note, lockedForMembers };
            state.events.push(newEv);
            state.eventWorkbooks[newEv.id] = createDefaultEventWorkbook(newEv);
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
            <span>Cho phép đăng nhập vào hệ thống</span>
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

          if (!name || !email || !email.includes("@")) {
            err.textContent = "Thông tin chưa hợp lệ: Hãy nhập đầy đủ Họ tên và địa chỉ Gmail đúng định dạng.";
            err.classList.remove("hidden");
            return;
          }
          if (!existing && (!pwReset || pwReset.length < 4)) {
            err.textContent = "Mật khẩu ban đầu quá ngắn: Vui lòng đặt ít nhất 4 ký tự.";
            err.classList.remove("hidden");
            return;
          }

          pushUndo(existing ? `Đã cập nhật quyền của ${name}` : `Đã thêm tài khoản ${name}`);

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
          renderApp();
        };
      }
    );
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

  // Static Header Icons & Global Listeners
  document.getElementById("help-btn").innerHTML = ICONS.help;
  document.getElementById("mobile-menu-btn").innerHTML = ICONS.menu;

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

  document.getElementById("reset-demo-btn").addEventListener("click", confirmResetDemoData);

  window.addEventListener("hashchange", renderApp);
  renderApp();
})();

// ============================================================================
// GDG-HUST · Operation — Core Hub Features Module (v38)
// 1. Cloud-Synced Multi-Zone Wall Light Switches (Inside 2D Office Room ONLY!)
// 2. Today-Only Ephemeral Chat Backlog (Auto-purges strictly after midnight)
// 3. Member "Báo vướng / Cần hỗ trợ" -> Instant In-Web Mail Alert to Admins
// 4. Daily Per-Member Task Email Digest & Editable Pre-Send Mail Composer
// ============================================================================
(function () {
  "use strict";

  const OFFICE_ZONES = ["inno", "event", "hr", "pr"];

  // ---------- 1. Vietnam Local Date Helpers (Strict Same-Day Boundaries) ----------
  function getTodayKeyVN(dateObj) {
    const d = dateObj || new Date();
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
    } catch (_e) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
  }

  function formatTimeHM(isoOrMs) {
    const d = isoOrMs ? new Date(isoOrMs) : new Date();
    try {
      return new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(d);
    } catch (_e) {
      return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }
  }

  function formatTodayDisplayVN() {
    const key = getTodayKeyVN();
    const parts = key.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return key;
  }

  // ---------- 2. Cloud-Synced Wall Light Switches (Per-Zone & Master inside 2D Office ONLY) ----------
  function ensureOfficeLights(state) {
    if (!state) return { inno: false, event: false, hr: false, pr: false };
    if (!state.adminLinks || typeof state.adminLinks !== "object") {
      state.adminLinks = {};
    }
    if (!state.adminLinks.officeLights || typeof state.adminLinks.officeLights !== "object") {
      state.adminLinks.officeLights = { inno: false, event: false, hr: false, pr: false };
    }
    OFFICE_ZONES.forEach((z) => {
      state.adminLinks.officeLights[z] = Boolean(state.adminLinks.officeLights[z]);
    });
    return state.adminLinks.officeLights;
  }

  function isZoneLightOff(state, zoneId) {
    const lights = ensureOfficeLights(state);
    return Boolean(lights[zoneId]);
  }

  function areAllOfficeLightsOff(state) {
    const lights = ensureOfficeLights(state);
    return OFFICE_ZONES.every((z) => Boolean(lights[z]));
  }

  function toggleOfficeLightZone(state, zoneOrMaster, saveFn) {
    const lights = ensureOfficeLights(state);
    let turnedOff = false;
    if (zoneOrMaster === "master") {
      const nextOff = !areAllOfficeLightsOff(state);
      OFFICE_ZONES.forEach((z) => {
        lights[z] = nextOff;
      });
      turnedOff = nextOff;
    } else if (OFFICE_ZONES.includes(zoneOrMaster)) {
      lights[zoneOrMaster] = !lights[zoneOrMaster];
      turnedOff = lights[zoneOrMaster];
    }
    if (typeof saveFn === "function") saveFn();
    return turnedOff;
  }

  // ---------- 2B. Cloud-Synced Office Environment (Curtains, Air Conditioner & Real-Time Sky) ----------
  const SKY_MODES = ["auto", "morning", "noon", "afternoon", "night"];

  function ensureOfficeEnv(state) {
    if (!state) return { curtainsClosed: false, acOn: false, skyMode: "auto" };
    if (!state.adminLinks || typeof state.adminLinks !== "object") {
      state.adminLinks = {};
    }
    if (!state.adminLinks.officeEnv || typeof state.adminLinks.officeEnv !== "object") {
      state.adminLinks.officeEnv = { curtainsClosed: false, acOn: false, skyMode: "auto" };
    }
    const env = state.adminLinks.officeEnv;
    env.curtainsClosed = Boolean(env.curtainsClosed);
    env.acOn = Boolean(env.acOn);
    if (!SKY_MODES.includes(env.skyMode)) env.skyMode = "auto";
    return env;
  }

  function getVietnamHour() {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        hour12: false,
      }).format(new Date());
      const h = parseInt(parts, 10);
      return Number.isFinite(h) ? h : new Date().getHours();
    } catch (_e) {
      return new Date().getHours();
    }
  }

  function getEffectiveSkyPhase(state) {
    const env = ensureOfficeEnv(state);
    if (env.skyMode && env.skyMode !== "auto") return env.skyMode;
    const h = getVietnamHour();
    if (h >= 6 && h < 11) return "morning"; // Sáng nắng chói chang chiếu vào phòng
    if (h >= 11 && h < 15) return "noon";   // Trưa dịu mát mẻ
    if (h >= 15 && h < 18) return "afternoon"; // Chiều trời mưa
    return "night"; // Tối & đêm trời đầy sao
  }

  function toggleOfficeCurtains(state, saveFn) {
    const env = ensureOfficeEnv(state);
    env.curtainsClosed = !env.curtainsClosed;
    if (typeof saveFn === "function") saveFn();
    return env.curtainsClosed;
  }

  function toggleOfficeAc(state, saveFn) {
    const env = ensureOfficeEnv(state);
    env.acOn = !env.acOn;
    if (typeof saveFn === "function") saveFn();
    return env.acOn;
  }

  function cycleOfficeSkyMode(state, saveFn) {
    const env = ensureOfficeEnv(state);
    const idx = SKY_MODES.indexOf(env.skyMode || "auto");
    env.skyMode = SKY_MODES[(idx + 1) % SKY_MODES.length];
    if (typeof saveFn === "function") saveFn();
    return env.skyMode;
  }

  const CHAT_SESSION_KEY = "gdg-office-session-chat";
  let chatSession = { personId: "", messages: [] };
  try {
    chatSession = JSON.parse(sessionStorage.getItem(CHAT_SESSION_KEY)) || chatSession;
  } catch (_e) {}

  function clearSessionChats() {
    chatSession = { personId: "", messages: [] };
    try {
      sessionStorage.removeItem(CHAT_SESSION_KEY);
    } catch (_e) {}
  }

  function recordSessionChat(personId, entry) {
    if (!personId || !entry.id || !entry.text) return;
    if (chatSession.personId !== personId) clearSessionChats();
    chatSession.personId = personId;
    if (chatSession.messages.some((message) => message.id === entry.id)) return;
    chatSession.messages.push({
      ...entry,
      time: formatTimeHM(entry.ts),
      text: String(entry.text).slice(0, 240),
    });
    chatSession.messages = chatSession.messages.slice(-120);
    try {
      sessionStorage.setItem(CHAT_SESSION_KEY, JSON.stringify(chatSession));
    } catch (_e) {}
  }

  function getVisibleSessionChats(me) {
    return me && chatSession.personId === me.id ? chatSession.messages.slice() : [];
  }

  // ---------- 4. Daily Per-Member Task Email Digest & Editable Composer ----------
  function markTaskAssignedToday(task, personIds, skipId) {
    if (!task || !Array.isArray(personIds) || personIds.length === 0) return;
    const todayKey = getTodayKeyVN();
    if (!task.assignedDateByPerson || typeof task.assignedDateByPerson !== "object") {
      task.assignedDateByPerson = {};
    }
    if (!task.emailedDateByPerson || typeof task.emailedDateByPerson !== "object") {
      task.emailedDateByPerson = {};
    }
    personIds.forEach((pid) => {
      if (!pid || pid === skipId) return;
      task.assignedDateByPerson[pid] = todayKey;
      // Clear emailed flag so today's new/updated assignment prompts on #people card
      delete task.emailedDateByPerson[pid];
    });
  }

  function getTaskPersonIds(task) {
    if (!task) return [];
    if (Array.isArray(task.assignees) && task.assignees.length > 0) {
      return task.assignees.filter(Boolean);
    }
    return [task.owner, task.support].filter(Boolean);
  }

  function isTaskEventLocked(state, task) {
    return Boolean(task?.eventId && state.events?.some((event) => event.id === task.eventId && event.lockedForMembers));
  }

  function canSeeTaskEvent(state, task, person) {
    return person?.role === "admin" || !task?.eventId ||
      (person?.canViewEvents !== false && !isTaskEventLocked(state, task) &&
        !task.pendingAssignments?.[person?.id]);
  }

  function getPendingTodayTasksForPerson(state, personId) {
    if (!state || !personId || !Array.isArray(state.tasks)) return [];
    const todayKey = getTodayKeyVN();
    return state.tasks.filter((t) => {
      if (!t || t.status === "Hoàn thành" || t.status === "Hủy") return false;
      if (isTaskEventLocked(state, t) || t.pendingAssignments?.[personId]) return false;
      const pids = getTaskPersonIds(t);
      if (!pids.includes(personId)) return false;
      const assignedDay = t.assignedDateByPerson && t.assignedDateByPerson[personId];
      const emailedDay = t.emailedDateByPerson && t.emailedDateByPerson[personId];
      return assignedDay === todayKey && emailedDay !== todayKey;
    });
  }

  function getOpenTasksForPerson(state, personId) {
    if (!state || !personId || !Array.isArray(state.tasks)) return [];
    return state.tasks.filter((t) => {
      if (!t || t.status === "Hoàn thành" || t.status === "Hủy") return false;
      return !isTaskEventLocked(state, t) && !t.pendingAssignments?.[personId] && getTaskPersonIds(t).includes(personId);
    });
  }

  function countPeopleWithPendingTodayEmail(state) {
    if (!state || !Array.isArray(state.people)) return 0;
    return state.people.filter(
      (p) =>
        p &&
        !p.isClubAccount &&
        !p.isTester &&
        getPendingTodayTasksForPerson(state, p.id).length > 0
    ).length;
  }

  function dismissPendingTodayEmailForPerson(state, personId, saveFn) {
    const todayKey = getTodayKeyVN();
    const list = getPendingTodayTasksForPerson(state, personId);
    list.forEach((t) => {
      if (!t.emailedDateByPerson) t.emailedDateByPerson = {};
      t.emailedDateByPerson[personId] = todayKey;
    });
    if (typeof saveFn === "function") {
      saveFn("Đã ẩn nhắc gửi mail hôm nay cho thành viên này");
    }
  }

  function buildGmailComposeUrl(toEmails, subject, body) {
    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to: toEmails || "",
      su: subject || "",
      body: body || "",
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }

  function openBulkEmailComposer({ openModal, esc }, people, draft = {}) {
    const recipients = new Map();
    people.forEach((person) => {
      const email = String(person.email || "").trim().toLowerCase();
      if (person.active === false || person.isClubAccount || person.isTester ||
          !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return;
      if (!recipients.has(email)) recipients.set(email, person.name);
    });

    openModal("Soạn email hàng loạt", `
      <div class="form-stack">
        <fieldset class="gdg-bulk-recipients">
          <legend>Người nhận (Bcc)</legend>
          ${recipients.size
            ? `<label class="check-line"><input name="selectAll" type="checkbox" checked /> Chọn tất cả (${recipients.size})</label>
              <div class="gdg-bulk-recipient-list">
                ${Array.from(recipients, ([email, name]) => `
                  <label class="check-line">
                    <input name="recipient" type="checkbox" value="${esc(email)}" checked />
                    <span>${esc(name)} · ${esc(email)}</span>
                  </label>`).join("")}
              </div>`
            : '<p>Nhóm này chưa có địa chỉ email hợp lệ.</p>'}
        </fieldset>
        <label>Tiêu đề <input name="subject" required maxlength="180" value="${esc(draft.subject || "")}" /></label>
        <label>Nội dung <textarea name="body" rows="7" required>${esc(draft.body || "")}</textarea></label>
        <p class="sheet-plain-meta">Kiểm tra bản soạn trong Gmail rồi bấm Gửi một lần cho cả nhóm.</p>
        <div class="form-alert hidden" role="alert"></div>
      </div>`, recipients.size ? "Mở bản soạn Gmail" : "", (form) => {
      const selectAll = form.elements.selectAll;
      const checkboxes = Array.from(form.querySelectorAll('[name="recipient"]'));
      selectAll?.addEventListener("change", () => {
        checkboxes.forEach((checkbox) => { checkbox.checked = selectAll.checked; });
      });
      checkboxes.forEach((checkbox) => {
        checkbox.addEventListener("change", () => {
          const selected = checkboxes.filter((input) => input.checked).length;
          selectAll.checked = selected === checkboxes.length;
          selectAll.indeterminate = selected > 0 && selected < checkboxes.length;
        });
      });
      form.onsubmit = (event) => {
        event.preventDefault();
        const fields = new FormData(form);
        const emails = fields.getAll("recipient");
        const alert = form.querySelector(".form-alert");
        const subject = fields.get("subject").trim();
        const body = fields.get("body").trim();
        const url = new URL(buildGmailComposeUrl("", subject, body));
        url.searchParams.set("bcc", emails.join(","));
        if (!emails.length || !subject || !body || url.href.length > 8000) {
          alert.textContent = !emails.length ? "Chọn ít nhất một người nhận." : !subject || !body
            ? "Nhập tiêu đề và nội dung." : "Bản soạn quá dài. Hãy rút gọn nội dung hoặc chọn ít người nhận hơn.";
          alert.classList.remove("hidden");
          return;
        }
        alert.classList.add("hidden");
        window.open(url.href, "_blank", "noopener,noreferrer");
      };
    });
  }

  function buildDailyTaskEmailDraft(state, me, person, tasksList, formatDateVN) {
    const todayVN = formatTodayDisplayVN();
    const senderTitle = (me && me.title) || "Ban Điều Hành Operation";
    const senderName = (me && me.name) || "Admin Operation";
    const count = tasksList.length;

    const subject =
      count === 1
        ? `[GDG-HUST Operation] Công việc mới (${todayVN}): ${tasksList[0].title}`
        : `[GDG-HUST Operation] Tổng hợp ${count} công việc mới ngày ${todayVN} — ${person.name}`;

    const taskLines = tasksList
      .map((t, idx) => {
        const ev = t.eventId && (state.events || []).find((e) => e.id === t.eventId);
        const dueStr = t.due ? (formatDateVN ? formatDateVN(t.due) : t.due) : "Theo tiến độ sự kiện";
        const block = [
          `${idx + 1}. ${t.title}`,
          `   • Sự kiện / Mảng: ${ev ? ev.name : "Việc nội bộ CLB"} (${t.team || person.team || "Operation"})`,
          `   • Hạn hoàn thành: ${dueStr}`,
        ];
        if (t.docUrl) block.push(`   • Tài liệu làm việc: ${t.docUrl}`);
        if (t.detail) block.push(`   • Lưu ý chi tiết: ${t.detail}`);
        return block.join("\n");
      })
      .join("\n\n");

    const hubUrl = `${window.location.origin}${window.location.pathname}#mine`;
    const body =
      `Chào ${person.name},\n\n` +
      `Hôm nay (${todayVN}), ${senderTitle} (${senderName}) vừa phân công cho em ${
        count === 1 ? "01 đầu việc mới" : `${count} đầu việc mới`
      } trên hệ thống GDG-HUST Operation:\n\n` +
      `${taskLines}\n\n` +
      `Em vào mục "Việc của tôi" trên Web để mở tài liệu làm việc, nộp link kết quả hoặc bấm "Báo vướng" nếu cần anh/chị hỗ trợ nhé:\n` +
      `👉 ${hubUrl}\n\n` +
      `Chúc em một ngày làm việc thật vui cùng GDG on Campus · HUST!\n` +
      `Thân mến,\n${senderName} (${senderTitle})`;

    return { subject, body };
  }

  function openPersonEmailComposerModal(ctx, me, person, customTasks) {
    const { state, esc, openModal, saveState, showToast, formatDateVN, renderApp } = ctx;
    if (!person) return;

    const todayPending = getPendingTodayTasksForPerson(state, person.id);
    const openTasks = getOpenTasksForPerson(state, person.id);
    const targetTasks =
      Array.isArray(customTasks) && customTasks.length > 0
        ? customTasks
        : todayPending.length > 0
        ? todayPending
        : openTasks;

    const draft =
      targetTasks.length > 0
        ? buildDailyTaskEmailDraft(state, me, person, targetTasks, formatDateVN)
        : {
            subject: `[GDG-HUST Operation] Trao đổi công việc ngày ${formatTodayDisplayVN()} — ${person.name}`,
            body:
              `Chào ${person.name},\n\n` +
              `Chị ${me.name} nhắn trao đổi nhanh về công việc tại Ban Operation GDG-HUST:\n- \n\n` +
              `Xem bảng công việc tại: ${window.location.origin}${window.location.pathname}#mine\n\n` +
              `Thân mến,\n${me.name}`,
          };

    openModal(
      `Soạn & Kiểm tra Email gửi ${person.name}`,
      `
        <div class="form-stack">
          <div class="mail-composer-banner">
            <div>
              <strong>Chế độ tự soạn theo nội dung chính · Bạn đọc lại thấy Oke mới bấm Gửi!</strong>
              <span>${
                todayPending.length > 0
                  ? `Đang tổng hợp <strong>${todayPending.length} đầu việc mới giao hôm nay (${formatTodayDisplayVN()})</strong> trong 1 email duy nhất.`
                  : targetTasks.length > 0
                  ? `Đang tổng hợp <strong>${targetTasks.length} đầu việc đang mở</strong> của ${esc(person.name)}.`
                  : `Soạn email trao đổi trực tiếp với ${esc(person.name)}.`
              }</span>
            </div>
          </div>

          <div class="field">
            <label for="mc-to-email">Người nhận (Gmail)</label>
            <input id="mc-to-email" type="email" value="${esc(person.email || "")}" placeholder="Nhập Gmail người nhận..." />
          </div>

          <div class="field">
            <label for="mc-subject">Tiêu đề Email (Chỉnh sửa thoải mái)</label>
            <input id="mc-subject" type="text" value="${esc(draft.subject)}" />
          </div>

          <div class="field">
            <label for="mc-body">Nội dung Email (Kiểm tra / Viết thêm lời nhắn trước khi gửi)</label>
            <textarea id="mc-body" rows="11" class="mc-body-textarea">${esc(draft.body)}</textarea>
          </div>
          <div id="mc-err" class="form-alert hidden"></div>
        </div>
      `,
      null,
      (_mForm, mDialog) => {
        const toInp = document.getElementById("mc-to-email");
        const subInp = document.getElementById("mc-subject");
        const bodyInp = document.getElementById("mc-body");
        const errEl = document.getElementById("mc-err");

        const markSentToday = () => {
          const todayKey = getTodayKeyVN();
          targetTasks.forEach((t) => {
            if (!t.emailedDateByPerson) t.emailedDateByPerson = {};
            t.emailedDateByPerson[person.id] = todayKey;
          });
          saveState(`Đã xác nhận gửi Email công việc cho ${person.name}`);
          if (typeof renderApp === "function") renderApp();
        };

        const copyBtn = document.getElementById("mc-copy-btn");
        if (copyBtn) {
          copyBtn.addEventListener("click", () => {
            const fullTxt = `${subInp.value}\n\n${bodyInp.value}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(fullTxt).then(() => {
                showToast("Đã sao chép tiêu đề & nội dung Email!");
              });
            }
          });
        }

        const sendGmailBtn = document.getElementById("mc-send-gmail-btn");
        if (sendGmailBtn) {
          sendGmailBtn.addEventListener("click", () => {
            const toVal = (toInp.value || "").trim();
            if (!toVal || !toVal.includes("@")) {
              errEl.textContent = "Thành viên này chưa có địa chỉ Gmail hợp lệ — vui lòng điền Gmail ở ô Người nhận.";
              errEl.classList.remove("hidden");
              toInp.focus();
              return;
            }
            const gmailUrl = buildGmailComposeUrl(toVal, subInp.value.trim(), bodyInp.value);
            window.open(gmailUrl, "_blank", "noopener,noreferrer");
            if (state.settings && state.settings.emailWebhookUrl) {
              fetch(state.settings.emailWebhookUrl, {
                method: "POST",
                mode: "no-cors",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  to: toVal,
                  subject: subInp.value.trim(),
                  body: bodyInp.value,
                }),
              }).catch(() => {});
            }
            markSentToday();
            mDialog.close();
          });
        }
      },
      `
        <button type="button" class="btn js-close-modal">Đóng</button>
        <button type="button" id="mc-copy-btn" class="btn btn-subtle">Sao chép nội dung</button>
        <button type="button" id="mc-send-gmail-btn" class="btn btn-primary">✉ Oke · Mở Gmail gửi ngay</button>
      `
    );
  }

  // ---------- 5. Member "⚠ Báo vướng / Cần hỗ trợ" -> In-Web Mail Notification to All Admins ----------
  function openMemberBlockerModal(ctx, me, task, typedOutputUrl, onConfirmedBlocked) {
    const { state, esc, openModal, saveState, showToast, renderApp } = ctx;
    if (!task || !me) return;

    const ev = task.eventId && (state.events || []).find((e) => e.id === task.eventId);

    openModal(
      "⚠ Báo vướng / Nhờ Admin & Lead hỗ trợ",
      `
        <div class="form-stack">
          <div style="padding:10px 12px;border-radius:8px;background:#FEF2F2;border:1.5px solid #DC2626;font-size:13px;color:#991B1B;">
            <strong>Đầu việc:</strong> ${esc(task.title)}
            ${ev ? `<div style="margin-top:2px;font-size:12px;color:#7F1D1D;">Sự kiện: ${esc(ev.name)}</div>` : ""}
          </div>
          <div class="field">
            <label for="f-blocker-reason">Bạn đang gặp khó khăn / cần hỗ trợ gì? (Sẽ gửi thẳng vào Hộp thư Web của Admin)</label>
            <textarea id="f-blocker-reason" rows="3" placeholder="VD: Em chưa có quyền chỉnh sửa file Google Sheet / Cần chốt lại số lượng in ấn...">${esc(
              task.blockerNote || ""
            )}</textarea>
          </div>
        </div>
      `,
      "Gửi báo vướng vào Hộp thư Admin",
      (mForm, mDialog) => {
        const reasonInp = document.getElementById("f-blocker-reason");
        if (reasonInp) reasonInp.focus();
        mForm.onsubmit = (e) => {
          e.preventDefault();
          const reason = (reasonInp ? reasonInp.value : "").trim();
          task.blockerNote = reason;
          if (typeof onConfirmedBlocked === "function") {
            onConfirmedBlocked(task, typedOutputUrl, reason);
          }

          // Notify ALL Admins via In-Web Mail (`state.notifications`)!
          const admins = (state.people || []).filter(
            (p) => p && p.role === "admin" && p.id !== me.id
          );
          const nowIso = new Date().toISOString();
          const evPart = ev ? ` (${ev.name})` : "";
          const msgBody = reason
            ? `⚠ ${me.name} báo cần hỗ trợ ở việc "${task.title}"${evPart}: "${reason}"`
            : `⚠ ${me.name} vừa bấm Báo vướng / Cần hỗ trợ ở đầu việc "${task.title}"${evPart}.`;

          admins.forEach((adm) => {
            state.notifications.unshift({
              id: `nt-help-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: "support_needed",
              recipientId: adm.id,
              recipientEmail: adm.email || "",
              recipientName: adm.name,
              recipientTeam: "",
              senderId: me.id,
              senderName: me.name,
              senderTitle: `Thành viên ${me.team || "Operation"}`,
              taskId: task.id,
              taskTitle: `[CẦN HỖ TRỢ] ${task.title}`,
              message: msgBody,
              createdAt: nowIso,
              read: false,
              emailSentVia: "Hộp thư Web",
            });
          });

          saveState("Đã chuyển sang Bị chặn & gửi thư báo cần hỗ trợ cho Admin!");
          mDialog.close();
          showToast("Đã gửi thông báo cần hỗ trợ tới Hộp thư Web của Admin!");
          if (typeof renderApp === "function") renderApp();
        };
      }
    );
  }

  // Notify Admins gently in-web when a member completes a task or submits an output link
  function notifyAdminsInWebProgress(state, me, task, actionKind) {
    if (!state || !me || !task || me.role === "admin") return;
    const admins = (state.people || []).filter((p) => p && p.role === "admin" && p.id !== me.id);
    if (admins.length === 0) return;
    const ev = task.eventId && (state.events || []).find((e) => e.id === task.eventId);
    const evPart = ev ? ` (${ev.name})` : "";
    const nowIso = new Date().toISOString();
    const message =
      actionKind === "done"
        ? `✓ ${me.name} vừa hoàn thành đầu việc "${task.title}"${evPart}${task.outputUrl ? ` · Link KQ: ${task.outputUrl}` : ""}.`
        : `📎 ${me.name} vừa nộp link kết quả cho "${task.title}"${evPart}: ${task.outputUrl}`;

    admins.forEach((adm) => {
      state.notifications.unshift({
        id: `nt-prog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: "member_progress",
        recipientId: adm.id,
        recipientEmail: adm.email || "",
        recipientName: adm.name,
        recipientTeam: "",
        senderId: me.id,
        senderName: me.name,
        senderTitle: `Thành viên ${me.team || "Operation"}`,
        taskId: task.id,
        taskTitle: actionKind === "done" ? `[HOÀN THÀNH] ${task.title}` : `[NỘP KẾT QUẢ] ${task.title}`,
        message,
        createdAt: nowIso,
        read: false,
        emailSentVia: "Hộp thư Web",
      });
    });
  }

  // Clean up any legacy full-page dark class if present
  if (typeof document !== "undefined" && document.body) {
    document.body.classList.remove("theme-lights-off");
  }

  window.GDG_FEATURES = {
    getTodayKeyVN,
    formatTimeHM,
    formatTodayDisplayVN,
    ensureOfficeLights,
    isZoneLightOff,
    areAllOfficeLightsOff,
    toggleOfficeLightZone,
    ensureOfficeEnv,
    getEffectiveSkyPhase,
    toggleOfficeCurtains,
    toggleOfficeAc,
    cycleOfficeSkyMode,
    clearSessionChats,
    recordSessionChat,
    getVisibleSessionChats,
    isTaskEventLocked,
    canSeeTaskEvent,
    markTaskAssignedToday,
    getPendingTodayTasksForPerson,
    getOpenTasksForPerson,
    countPeopleWithPendingTodayEmail,
    dismissPendingTodayEmailForPerson,
    buildGmailComposeUrl,
    openBulkEmailComposer,
    buildDailyTaskEmailDraft,
    openPersonEmailComposerModal,
    openMemberBlockerModal,
    notifyAdminsInWebProgress,
  };
})();

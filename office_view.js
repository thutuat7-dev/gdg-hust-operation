(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  const MOOD_PRESETS = [
    { id: "working", label: "Đang chạy việc!", tone: "blue" },
    { id: "collab", label: "Cần phối hợp!", tone: "red" },
    { id: "meeting", label: "Họp 5 phút!", tone: "yellow" },
    { id: "done", label: "Well done!", tone: "green" },
  ];

  // Distinct pixel traits per member ID (hair style, glasses/accessory, skin warmth)
  const CHAR_TRAITS = {
    "NS-01": { hair: "#231F20", style: "long", acc: "crown", shirt: "#FFBB00" }, // Thùy Dương
    "NS-02": { hair: "#3B2820", style: "bob", acc: "glasses", shirt: "#FFBB00" }, // Tâm Thư
    "NS-10": { hair: "#1E1F22", style: "spiky", acc: "headset", shirt: "#428EFF" }, // Tuấn Nghĩa
    "NS-11": { hair: "#2D221E", style: "long", acc: "clip", shirt: "#428EFF" }, // Dạ Ngọc
    "NS-12": { hair: "#3F2A22", style: "buns", acc: "none", shirt: "#428EFF" }, // Gia Nhi
    "NS-13": { hair: "#221C1A", style: "buns", acc: "clip", shirt: "#428EFF" }, // Khánh Ly
    "NS-14": { hair: "#1E1F22", style: "short", acc: "glasses", shirt: "#428EFF" }, // Thế Trường
    "NS-15": { hair: "#2C241E", style: "cap", acc: "none", shirt: "#428EFF" }, // Nhật Phúc
    "NS-19": { hair: "#1E1F22", style: "short", acc: "glasses", shirt: "#3EBC5C" }, // Đăng Khoa
    "NS-20": { hair: "#38261E", style: "spiky", acc: "none", shirt: "#3EBC5C" }, // An Nhân
    "NS-23": { hair: "#1E1F22", style: "cap", acc: "headset", shirt: "#FF5145" }, // Anh Kiệt
    "NS-24": { hair: "#2E231D", style: "short", acc: "none", shirt: "#FF5145" }, // Trọng Đạt
  };

  function getTrait(person) {
    if (CHAR_TRAITS[person.id]) return CHAR_TRAITS[person.id];
    const fallbackShirt =
      person.role === "admin"
        ? "#FFBB00"
        : person.team === "HR"
        ? "#3EBC5C"
        : person.team === "PR"
        ? "#FF5145"
        : "#428EFF";
    return { hair: "#231F20", style: "short", acc: "none", shirt: fallbackShirt };
  }

  // Crisp 8-Bit Pixel Character SVG (Game Dev Story inspired, GDG-colored!)
  function renderPixelCharacterSvg(person, sizePx) {
    const t = getTrait(person);
    const sz = sizePx || 38;
    const hairExtra =
      t.style === "long"
        ? `<rect x="3" y="5" width="2" height="7" fill="${t.hair}"/><rect x="11" y="5" width="2" height="7" fill="${t.hair}"/>`
        : t.style === "bob"
        ? `<rect x="3" y="5" width="2" height="5" fill="${t.hair}"/><rect x="11" y="5" width="2" height="5" fill="${t.hair}"/>`
        : t.style === "buns"
        ? `<rect x="2" y="2" width="3" height="3" fill="${t.hair}"/><rect x="11" y="2" width="3" height="3" fill="${t.hair}"/>`
        : t.style === "spiky"
        ? `<rect x="4" y="1" width="2" height="2" fill="${t.hair}"/><rect x="7" y="1" width="2" height="2" fill="${t.hair}"/><rect x="10" y="1" width="2" height="2" fill="${t.hair}"/>`
        : t.style === "cap"
        ? `<rect x="4" y="2" width="9" height="2" fill="${t.shirt}"/><rect x="11" y="3" width="3" height="1" fill="#1E1F22"/>`
        : "";

    const accSvg =
      t.acc === "crown"
        ? `<rect x="5" y="0" width="6" height="2" fill="#FFBB00"/><rect x="5" y="-1" width="1" height="1" fill="#FF5145"/><rect x="10" y="-1" width="1" height="1" fill="#428EFF"/>`
        : t.acc === "glasses"
        ? `<rect x="5" y="6" width="2" height="2" fill="#FFFFFF" stroke="#1E1F22" stroke-width="0.6"/><rect x="9" y="6" width="2" height="2" fill="#FFFFFF" stroke="#1E1F22" stroke-width="0.6"/><rect x="7" y="6.5" width="2" height="0.8" fill="#1E1F22"/>`
        : t.acc === "headset"
        ? `<rect x="3" y="6" width="1.5" height="3" fill="#FF5145"/><rect x="11.5" y="6" width="1.5" height="3" fill="#428EFF"/>`
        : t.acc === "clip"
        ? `<rect x="10" y="4" width="2" height="1.5" fill="#FF5145"/>`
        : "";

    return `
      <svg width="${sz}" height="${Math.round(sz * 1.12)}" viewBox="0 -1 16 19" shape-rendering="crispEdges" aria-hidden="true" class="px-char-svg">
        <!-- Shadow -->
        <rect x="4" y="16" width="8" height="1.5" fill="rgba(30,31,34,0.22)" />
        <!-- Outline / Head -->
        <rect x="4" y="2" width="8" height="3" fill="${t.hair}" />
        ${hairExtra}
        <rect x="4" y="5" width="8" height="5" fill="#FFE1C6" />
        <!-- Eyes & Smile -->
        <rect x="6" y="6.5" width="1.2" height="1.5" fill="#1E1F22" />
        <rect x="9" y="6.5" width="1.2" height="1.5" fill="#1E1F22" />
        <rect x="7" y="8.6" width="2" height="0.8" fill="#D96B52" />
        ${accSvg}
        <!-- GDG Shirt / Torso -->
        <rect x="3" y="10" width="10" height="4.5" fill="#1E1F22" />
        <rect x="4" y="10.5" width="8" height="3.5" fill="${t.shirt}" />
        <!-- GDG 4-Color Tiny Emblem -->
        <rect x="6" y="11.5" width="1" height="1" fill="#FFFFFF" />
        <rect x="7" y="11.5" width="1" height="1" fill="#FFBB00" />
        <!-- Legs -->
        <rect x="5" y="14.5" width="2.5" height="2" fill="#2A3240" />
        <rect x="8.5" y="14.5" width="2.5" height="2" fill="#2A3240" />
      </svg>
    `;
  }

  // Isometric / Pixel Workstation Desk SVG (Monitor glows by workload!)
  function renderDeskUnitSvg(accentColor, isBusy, isUrgent) {
    const screenColor = isUrgent ? "#FF5145" : isBusy ? accentColor : "#A8D1FF";
    return `
      <svg width="68" height="44" viewBox="0 0 68 44" shape-rendering="crispEdges" aria-hidden="true" class="px-desk-svg">
        <!-- Desk Legs & Base -->
        <rect x="6" y="18" width="56" height="18" fill="#1E1F22" />
        <rect x="8" y="20" width="52" height="10" fill="#F5E6C8" />
        <rect x="8" y="30" width="52" height="4" fill="#D9C39E" />
        <rect x="10" y="36" width="5" height="6" fill="#1E1F22" />
        <rect x="53" y="36" width="5" height="6" fill="#1E1F22" />
        <!-- Desk Color Trim Strip -->
        <rect x="8" y="19" width="52" height="2.5" fill="${accentColor}" />
        <!-- Pixel Computer Monitor -->
        <rect x="22" y="4" width="24" height="15" fill="#1E1F22" />
        <rect x="24" y="6" width="20" height="11" fill="${screenColor}" />
        <rect x="26" y="8" width="11" height="1.8" fill="#FFFFFF" />
        <rect x="26" y="11" width="15" height="1.8" fill="rgba(255,255,255,0.75)" />
        <rect x="31" y="19" width="6" height="3" fill="#1E1F22" />
        <!-- Tiny Coffee Mug & Mouse -->
        <rect x="12" y="15" width="5" height="6" fill="#FFFFFF" stroke="#1E1F22" stroke-width="1.5" />
        <rect x="51" y="22" width="5" height="3" fill="#FFFFFF" />
      </svg>
    `;
  }

  // Persistent UI state inside session for interactive office exploration
  const officeUi = {
    selectedType: "desk", // "desk" | "room" | "station"
    selectedId: "", // personId | roomCode | stationId
    inspectorTab: "personal", // "personal" | "shared"
    hasAnimatedEntrance: false,
    walkerPos: null, // { leftPct, topPct, facingLeft }
  };

  function getPersonDeskTasks(state, person) {
    return state.tasks.filter((t) => {
      const open = t.status !== "Hoàn thành" && t.status !== "Hủy";
      if (!open) return false;
      if (person.role === "admin") {
        return t.owner === person.id || t.support === person.id;
      }
      if (t.audience === "team") return t.team === person.team;
      return t.owner === person.id || t.support === person.id;
    });
  }

  function getPersonAllTasks(state, person) {
    if (person.role === "admin") {
      return state.tasks.filter((t) => t.owner === person.id || t.support === person.id);
    }
    return state.tasks.filter(
      (t) => (t.audience === "team" && t.team === person.team) || t.owner === person.id || t.support === person.id
    );
  }

  function renderVirtualOfficeSection(ctx, mountEl) {
    const {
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
      openTaskForPerson,
      openTaskEdit,
      nudgeTaskById,
    } = ctx;

    if (!state.officeMoods) state.officeMoods = {};
    if (!officeUi.selectedId) {
      officeUi.selectedType = "desk";
      officeUi.selectedId = me.id;
    }

    // Group active people into the 4 real rooms:
    // 1) Lead Zone (2 Trưởng ban), 2) HR Room (2), 3) Event Studio (6 - largest), 4) PR Room (2)
    const admins = state.people.filter((p) => p.role === "admin");
    const hrMembers = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
    const eventMembers = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
    const prMembers = state.people.filter((p) => p.role !== "admin" && p.team === "PR");

    const openTasksAll = state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy");
    const urgentTasksAll = openTasksAll.filter((t) => !t.due || t.status === "Bị chặn" || t.priority === "Cao");
    const upcomingEvents = state.events.filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy");
    const lockedEvents = state.events.filter((e) => e.lockedForMembers);

    function renderDeskNode(person) {
      const myOpen = getPersonDeskTasks(state, person);
      const hasUrgent = myOpen.some((t) => t.status === "Bị chặn" || t.priority === "Cao");
      const isMe = person.id === me.id;
      const isSelected = officeUi.selectedType === "desk" && officeUi.selectedId === person.id;
      const accent =
        person.role === "admin"
          ? "#FFBB00"
          : person.team === "HR"
          ? "#3EBC5C"
          : person.team === "PR"
          ? "#FF5145"
          : "#428EFF";

      const shortWords = String(person.name || "").trim().split(/\s+/);
      const shortLabel = shortWords.length <= 2 ? person.name : shortWords.slice(-2).join(" ");
      const moodId = state.officeMoods[person.id] || "";
      const moodObj = MOOD_PRESETS.find((m) => m.id === moodId);

      return `
        <button
          type="button"
          class="office-desk ${isSelected ? "is-selected" : ""} ${isMe ? "is-my-seat" : ""} ${hasUrgent ? "is-urgent" : ""}"
          data-person-id="${esc(person.id)}"
          title="Bàn của ${esc(person.name)} (${myOpen.length} việc đang mở)"
        >
          ${
            moodObj && !isMe
              ? `<span class="desk-speech-bubble bubble-${moodObj.tone}">${esc(moodObj.label)}</span>`
              : hasUrgent && !isMe
              ? `<span class="desk-flame-tag">! Gấp</span>`
              : ""
          }
          <div class="desk-char-seat ${isMe ? "is-seat-ghost" : ""}">
            ${renderPixelCharacterSvg(person, 34)}
          </div>
          ${renderDeskUnitSvg(accent, myOpen.length > 0, hasUrgent)}
          <div class="desk-nameplate">
            <span class="desk-name-txt">${esc(shortLabel)}</span>
            <span class="desk-task-dot ${myOpen.length > 0 ? "has-work" : ""}">${myOpen.length}</span>
          </div>
        </button>
      `;
    }

    function buildInspectorHtml() {
      // CASE 1: Inspecting a specific Desk (Default: logged-in user's own desk!)
      if (officeUi.selectedType === "desk") {
        const target = state.people.find((p) => p.id === officeUi.selectedId) || me;
        const isMeDesk = target.id === me.id;
        const roomName =
          target.role === "admin"
            ? "Bàn Trưởng Ban Operation"
            : target.team === "Event"
            ? "Phòng Mảng Event (6 chỗ)"
            : target.team === "HR"
            ? "Phòng Mảng HR (2 chỗ)"
            : "Phòng Mảng PR (2 chỗ)";

        const roomBadgeCls =
          target.role === "admin"
            ? "badge-yellow"
            : target.team === "HR"
            ? "badge-green"
            : target.team === "PR"
            ? "badge-red"
            : "badge-blue";

        const personalTasks =
          target.role === "admin"
            ? state.tasks.filter((t) => t.owner === target.id || t.support === target.id || (isMeDesk && t.status !== "Hoàn thành"))
            : state.tasks.filter((t) => t.owner === target.id || t.support === target.id);

        const sharedRoomTasks =
          target.role === "admin"
            ? openTasksAll
            : state.tasks.filter((t) => t.team === target.team && (t.audience === "team" || t.owner !== target.id));

        const canUpdateInline = isMeDesk || me.role === "admin";

        const workspaceJumpBtn =
          target.role === "admin"
            ? `<a href="#tasks" class="btn btn-yellow btn-sm">Bảng điều phối chung ${ICONS.arrowRight}</a>`
            : target.team === "HR"
            ? `<a href="#HR/keeptrack" class="btn btn-green btn-sm">Mở KeepTrack 117 TV ${ICONS.arrowRight}</a>`
            : target.team === "PR"
            ? `<a href="#PR/partners" class="btn btn-red btn-sm">Mở Sheet BGK & Họp ${ICONS.arrowRight}</a>`
            : `<a href="#Event/workspaces" class="btn btn-blue btn-sm">Mở Mini-Sheet Event ${ICONS.arrowRight}</a>`;

        const activeList = officeUi.inspectorTab === "personal" ? personalTasks : sharedRoomTasks;

        return `
          <div class="win-chrome-bar">
            <div class="win-dots" aria-hidden="true">
              <span class="wd-blue"></span>
              <span class="wd-red"></span>
              <span class="wd-yellow"></span>
              <span class="wd-green"></span>
            </div>
            <span class="win-title-txt">${isMeDesk ? "BÀN LÀM VIỆC CỦA BẠN" : "ĐANG GHÉ THĂM BÀN"}</span>
          </div>

          <div class="inspector-profile">
            <div class="inspector-avatar-box">
              ${renderPixelCharacterSvg(target, 48)}
            </div>
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge ${roomBadgeCls}">${esc(roomName)}</span>
                ${isMeDesk ? `<span class="badge badge-green">Đang ngồi đây</span>` : ""}
              </div>
              <h3 class="inspector-name">${esc(target.name)}</h3>
              <div style="font-size:12px;color:var(--ink-secondary);">${esc(target.email || "")}</div>
            </div>
          </div>

          <div class="inspector-tabs">
            <button type="button" class="ins-tab ${officeUi.inspectorTab === "personal" ? "is-active" : ""}" data-ins-tab="personal">
              ${isMeDesk ? "Việc của tôi" : "Việc cá nhân"} (${personalTasks.length})
            </button>
            <button type="button" class="ins-tab ${officeUi.inspectorTab === "shared" ? "is-active" : ""}" data-ins-tab="shared">
              Việc chung ${target.role === "admin" ? "toàn ban" : target.team} (${sharedRoomTasks.length})
            </button>
          </div>

          <div class="inspector-list">
            ${
              activeList.length === 0
                ? `<div class="inspector-empty">
                    <img src="assets/club/cat.png" alt="" class="px-art" style="height:42px;width:auto;" />
                    <span>${officeUi.inspectorTab === "personal" ? "Bàn này hiện chưa có đầu việc riêng" : "Chưa có việc chung mới"}</span>
                  </div>`
                : activeList
                    .slice(0, 6)
                    .map((t) => {
                      const effStatus =
                        t.audience === "team" && target.role === "member" && t.progress && t.progress[target.id]
                          ? t.progress[target.id]
                          : t.status;
                      return `
                        <div class="ins-task-card">
                          <div class="ins-task-top">
                            <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                            ${t.due ? `<span style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">Hạn ${esc(formatShortDateVN(t.due))}</span>` : `<span style="font-size:11.5px;color:var(--g-red-ink);font-weight:700;">Chưa gán hạn</span>`}
                          </div>
                          <div class="ins-task-title js-ins-open-task" data-task-id="${esc(t.id)}" role="button" tabindex="0">${esc(t.title)}</div>
                          <div class="ins-task-foot">
                            ${
                              canUpdateInline
                                ? `<select class="cell-select js-ins-status" data-task-id="${esc(t.id)}" data-person-id="${esc(target.id)}" style="height:27px;font-size:12px;font-weight:700;border:1.5px solid var(--ink);background:#fff;max-width:148px;">
                                    ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                                      .map((st) => `<option value="${st}" ${effStatus === st ? "selected" : ""}>${st}</option>`)
                                      .join("")}
                                  </select>`
                                : `<span class="badge ${badgeClass(effStatus)}">${esc(effStatus)}</span>`
                            }
                            ${
                              me.role === "admin" && t.status !== "Hoàn thành"
                                ? `<button type="button" class="px-icon-btn js-ins-nudge" style="width:26px;height:26px;" data-task-id="${esc(t.id)}" title="Nhắc việc qua thông báo & Gmail">${ICONS.mail}</button>`
                                : ""
                            }
                          </div>
                        </div>`;
                    })
                    .join("")
            }
          </div>

          <div class="inspector-foot">
            ${
              me.role === "admin" && target.role !== "admin"
                ? `<button type="button" class="btn btn-primary btn-sm js-assign-to-desk" data-person-id="${esc(target.id)}" data-team="${esc(target.team)}">${ICONS.plus}<span>Giao việc cho ${esc(shortNameOf(target.name))}</span></button>`
                : workspaceJumpBtn
            }
            ${
              me.role === "admin" && target.role !== "admin"
                ? workspaceJumpBtn
                : ""
            }
          </div>
        `;
      }

      // CASE 2: Inspecting a Room ("Chung", "Event", "HR", "PR")
      if (officeUi.selectedType === "room") {
        const roomCode = officeUi.selectedId;
        const roomMeta =
          roomCode === "Chung"
            ? { title: "Bàn Trưởng Ban Operation", badge: "badge-yellow", btnCls: "btn-yellow", href: "#tasks", cta: "Mở Bảng Công Việc", members: admins, tasks: openTasksAll }
            : roomCode === "HR"
            ? { title: "Phòng Mảng HR (2 bàn)", badge: "badge-green", btnCls: "btn-green", href: "#HR/keeptrack", cta: "Vào Phòng HR & KeepTrack", members: hrMembers, tasks: openTasksAll.filter((t) => t.team === "HR") }
            : roomCode === "PR"
            ? { title: "Phòng Mảng PR (2 bàn)", badge: "badge-red", btnCls: "btn-red", href: "#PR/partners", cta: "Vào Phòng PR & Biên bản", members: prMembers, tasks: openTasksAll.filter((t) => t.team === "PR") }
            : { title: "Phòng Mảng Event (6 bàn)", badge: "badge-blue", btnCls: "btn-blue", href: "#Event/workspaces", cta: "Vào Phòng Event & Mini-Sheet", members: eventMembers, tasks: openTasksAll.filter((t) => t.team === "Event") };

        const canAccessRoom = me.role === "admin" || me.team === roomCode;

        return `
          <div class="win-chrome-bar">
            <div class="win-dots"><span class="wd-blue"></span><span class="wd-red"></span><span class="wd-yellow"></span><span class="wd-green"></span></div>
            <span class="win-title-txt">THÔNG TIN PHÒNG BAN</span>
          </div>

          <div class="inspector-profile">
            <div style="min-width:0;">
              <span class="badge ${roomMeta.badge}">${roomMeta.members.length} chỗ ngồi</span>
              <h3 class="inspector-name" style="margin-top:5px;">${esc(roomMeta.title)}</h3>
              <div style="font-size:12.5px;color:var(--ink-secondary);">Bấm vào từng bàn bên trái để xem việc riêng của từng thành viên.</div>
            </div>
          </div>

          <div class="inspector-list">
            <div style="font-size:12px;font-weight:800;color:var(--ink-secondary);padding:2px 2px;">ĐẦU VIỆC ĐANG CHẠY TRONG PHÒNG (${roomMeta.tasks.length})</div>
            ${
              roomMeta.tasks.length === 0
                ? `<div class="inspector-empty"><span>Phòng đang hoàn thành hết đầu việc!</span></div>`
                : roomMeta.tasks
                    .slice(0, 5)
                    .map(
                      (t) => `
                      <div class="ins-task-card js-ins-open-task" data-task-id="${esc(t.id)}" style="cursor:pointer;">
                        <div class="ins-task-top">
                          <span class="badge ${badgeClass(t.status)}">${esc(t.status)}</span>
                          <span style="font-size:11.5px;color:var(--ink-muted);">${t.due ? esc(formatShortDateVN(t.due)) : "Chưa chốt hạn"}</span>
                        </div>
                        <div class="ins-task-title">${esc(t.title)}</div>
                      </div>`
                    )
                    .join("")
            }
          </div>

          <div class="inspector-foot">
            ${
              canAccessRoom
                ? `<a href="${roomMeta.href}" class="btn ${roomMeta.btnCls} btn-sm" style="width:100%;">${esc(roomMeta.cta)} ${ICONS.arrowRight}</a>`
                : `<span style="font-size:12px;color:var(--ink-muted);">Không gian chuyên môn riêng của ${esc(roomMeta.title)}</span>`
            }
          </div>
        `;
      }

      // CASE 3: Wall Station ("roadmap" | "kanban" | "vault")
      if (officeUi.selectedId === "roadmap") {
        return `
          <div class="win-chrome-bar">
            <div class="win-dots"><span class="wd-blue"></span><span class="wd-red"></span><span class="wd-yellow"></span><span class="wd-green"></span></div>
            <span class="win-title-txt">BẢNG TRẮNG LỘ TRÌNH SỰ KIỆN</span>
          </div>
          <div class="inspector-list" style="padding-top:12px;">
            ${upcomingEvents
              .slice(0, 5)
              .map(
                (ev) => `
                <a href="#event/${esc(ev.id)}/timeline" class="ins-task-card" style="display:block;">
                  <div class="ins-task-top">
                    <span class="date-tag date-yellow">${esc(formatDateVN(ev.date))}</span>
                    <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                  </div>
                  <div class="ins-task-title" style="margin-top:4px;">${esc(ev.name)}</div>
                </a>`
              )
              .join("")}
          </div>
          <div class="inspector-foot">
            <a href="#events" class="btn btn-blue btn-sm" style="width:100%;">Mở toàn bộ Lịch sự kiện ${ICONS.arrowRight}</a>
          </div>
        `;
      }

      if (officeUi.selectedId === "vault") {
        return `
          <div class="win-chrome-bar">
            <div class="win-dots"><span class="wd-blue"></span><span class="wd-red"></span><span class="wd-yellow"></span><span class="wd-green"></span></div>
            <span class="win-title-txt">KÉT BẢO MẬT & PHÂN QUYỀN</span>
          </div>
          <div class="inspector-list" style="padding-top:12px;">
            <div class="ins-task-card"><strong>${lockedEvents.length}/${state.events.length}</strong> sự kiện đã hoàn thành đang khóa với thành viên.</div>
            <div class="ins-task-card">Bảng HR KeepTrack: <strong>${state.accessControl && state.accessControl.hrKeepTrackReadOnly ? "Đang khóa sửa" : "Cho phép sửa"}</strong></div>
            <div class="ins-task-card">Sheet PR & Biên bản: <strong>${state.accessControl && state.accessControl.prSheetReadOnly ? "Đang khóa sửa" : "Cho phép sửa"}</strong></div>
          </div>
          <div class="inspector-foot">
            ${
              me.role === "admin"
                ? `<a href="#people" class="btn btn-yellow btn-sm" style="width:100%;">Quản lý Phân quyền & Tài khoản ${ICONS.arrowRight}</a>`
                : `<span style="font-size:12px;color:var(--ink-muted);">Do 2 Trưởng ban Operation kiểm soát</span>`
            }
          </div>
        `;
      }

      // "kanban" station
      return `
        <div class="win-chrome-bar">
          <div class="win-dots"><span class="wd-blue"></span><span class="wd-red"></span><span class="wd-yellow"></span><span class="wd-green"></span></div>
          <span class="win-title-txt">TƯỜNG KANBAN CHUNG TOÀN BAN</span>
        </div>
        <div class="inspector-list" style="padding-top:12px;">
          ${openTasksAll
            .slice(0, 5)
            .map(
              (t) => `
              <div class="ins-task-card js-ins-open-task" data-task-id="${esc(t.id)}" style="cursor:pointer;">
                <div class="ins-task-top">
                  <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                  <span class="badge ${badgeClass(t.status)}">${esc(t.status)}</span>
                </div>
                <div class="ins-task-title">${esc(t.title)}</div>
              </div>`
            )
            .join("")}
        </div>
        <div class="inspector-foot">
          <a href="${me.role === "admin" ? "#tasks" : "#mine"}" class="btn btn-red btn-sm" style="width:100%;">Mở Bảng Công Việc ${ICONS.arrowRight}</a>
        </div>
      `;
    }

    function shortNameOf(fullName) {
      const w = String(fullName || "").trim().split(/\s+/);
      return w.length <= 2 ? fullName : w.slice(-2).join(" ");
    }

    const myMoodId = state.officeMoods[me.id] || "working";
    const myMoodObj = MOOD_PRESETS.find((m) => m.id === myMoodId) || MOOD_PRESETS[0];

    mountEl.innerHTML = `
      <section class="office-studio-wrap" aria-label="Văn phòng ảo GDG-HUST Operation">
        <div class="office-header-row">
          <div class="office-folder-tab">
            <span class="nav-dot dot-blue"></span>
            <span class="nav-dot dot-red"></span>
            <span class="nav-dot dot-yellow"></span>
            <span class="nav-dot dot-green"></span>
            <span>VĂN PHÒNG OPERATION GEN 6 · TƯƠNG TÁC TRỰC TIẾP</span>
          </div>
          <div class="office-legend-hint">
            Bấm vào <strong>bàn bất kỳ</strong>, <strong>phòng mảng</strong> hoặc <strong>bảng treo tường</strong> để nhân vật của bạn di chuyển tới đó
          </div>
        </div>

        <div class="office-split-layout">
          <!-- LEFT: Interactive Pixel-Isometric Office Map -->
          <div class="office-map-window">
            <div class="win-chrome-bar">
              <div class="win-dots" aria-hidden="true">
                <span class="wd-blue"></span>
                <span class="wd-red"></span>
                <span class="wd-yellow"></span>
                <span class="wd-green"></span>
              </div>
              <span class="win-title-txt">GDG-HUST STUDIO FLOOR · 2 TRƯỞNG BAN · 6 EVENT · 2 HR · 2 PR</span>
              <button type="button" id="btn-return-my-seat" class="office-home-seat-btn">Về bàn của tôi</button>
            </div>

            <div id="office-floor" class="office-floor" tabindex="0" aria-label="Sơ đồ văn phòng tương tác">
              <!-- Top Architectural Wall with Interactive SAMS-style Stations -->
              <div class="office-back-wall">
                <button type="button" class="wall-station st-yellow js-wall-station ${officeUi.selectedType === "station" && officeUi.selectedId === "roadmap" ? "is-selected" : ""}" data-station="roadmap">
                  <span class="st-pill"><span class="nav-dot dot-yellow"></span>Roadmap</span>
                  <span class="st-sub">${upcomingEvents.length} sự kiện sắp tới</span>
                </button>

                <button type="button" class="wall-station st-red js-wall-station ${officeUi.selectedType === "station" && officeUi.selectedId === "kanban" ? "is-selected" : ""}" data-station="kanban">
                  <span class="st-pill"><span class="nav-dot dot-red"></span>Kanban Wall</span>
                  <span class="st-sub">${openTasksAll.length} việc mở · ${urgentTasksAll.length} gấp</span>
                </button>

                <button type="button" class="wall-station st-green js-wall-station ${officeUi.selectedType === "station" && officeUi.selectedId === "vault" ? "is-selected" : ""}" data-station="vault">
                  <span class="st-pill"><span class="nav-dot dot-green"></span>Két Phân Quyền</span>
                  <span class="st-sub">Khóa ${lockedEvents.length}/${state.events.length} sự kiện</span>
                </button>
              </div>

              <!-- 4 Color-Coded Spatial Rooms -->
              <div class="office-rooms-grid">
                <!-- 1. LEAD ROOM: 2 Executive Desks (Yellow) -->
                <div class="office-room room-lead ${officeUi.selectedType === "room" && officeUi.selectedId === "Chung" ? "is-room-selected" : ""}" data-room="Chung">
                  <button type="button" class="room-tag tag-yellow js-room-select" data-room="Chung">
                    <span>BÀN TRƯỞNG BAN</span>
                    <span class="room-cap">${admins.length} bàn</span>
                  </button>
                  <img src="assets/club/blackHat.png" alt="" class="px-art room-mascot-prop" aria-hidden="true" />
                  <div class="desks-grid desks-2">
                    ${admins.map(renderDeskNode).join("")}
                  </div>
                </div>

                <!-- 2. HR ROOM: 2 Desks (Green) -->
                <div class="office-room room-hr ${officeUi.selectedType === "room" && officeUi.selectedId === "HR" ? "is-room-selected" : ""}" data-room="HR">
                  <button type="button" class="room-tag tag-green js-room-select" data-room="HR">
                    <span>PHÒNG MẢNG HR</span>
                    <span class="room-cap">${hrMembers.length} bàn · 117 TV</span>
                  </button>
                  <img src="assets/club/library-green.png" alt="" class="px-art room-building-prop" aria-hidden="true" />
                  <div class="desks-grid desks-2">
                    ${hrMembers.map(renderDeskNode).join("")}
                  </div>
                </div>

                <!-- 3. EVENT STUDIO: Largest Room — 6 Desks! (Blue) -->
                <div class="office-room room-event ${officeUi.selectedType === "room" && officeUi.selectedId === "Event" ? "is-room-selected" : ""}" data-room="Event">
                  <button type="button" class="room-tag tag-blue js-room-select" data-room="Event">
                    <span>PHÒNG MẢNG EVENT (PHÒNG LỚN)</span>
                    <span class="room-cap">${eventMembers.length} bàn · ${upcomingEvents.length} sự kiện</span>
                  </button>
                  <img src="assets/club/b1-blue.png" alt="" class="px-art room-building-prop" aria-hidden="true" />
                  <div class="desks-grid desks-6">
                    ${eventMembers.map(renderDeskNode).join("")}
                  </div>
                </div>

                <!-- 4. PR ROOM: 2 Desks (Red) -->
                <div class="office-room room-pr ${officeUi.selectedType === "room" && officeUi.selectedId === "PR" ? "is-room-selected" : ""}" data-room="PR">
                  <button type="button" class="room-tag tag-red js-room-select" data-room="PR">
                    <span>PHÒNG MẢNG PR</span>
                    <span class="room-cap">${prMembers.length} bàn · ${state.prPartners.length} đối tác</span>
                  </button>
                  <img src="assets/club/library-red.png" alt="" class="px-art room-building-prop" aria-hidden="true" />
                  <div class="desks-grid desks-2">
                    ${prMembers.map(renderDeskNode).join("")}
                  </div>
                  <!-- GDG Lounge & Meeting Archive Corner (fills PR room symmetrically next to 6-seat Event Studio!) -->
                  <div class="pr-lounge-strip">
                    <a href="#PR/meetings" class="lounge-prop-card" title="Mở Sổ biên bản họp toàn CLB">
                      <span class="lounge-px-dot dot-yellow"></span>
                      <div>
                        <div class="lounge-prop-title">Bàn Họp & Biên Bản CLB</div>
                        <div class="lounge-prop-sub">${(state.clubMeetings || []).length} biên bản lưu trữ →</div>
                      </div>
                    </a>
                    <a href="#PR/partners" class="lounge-prop-card" title="Mở Sheet Đối tác, BGK & Diễn giả">
                      <span class="lounge-px-dot dot-red"></span>
                      <div>
                        <div class="lounge-prop-title">Kệ Hồ Sơ Đối Tác & BGK</div>
                        <div class="lounge-prop-sub">${state.prPartners.length} đơn vị đồng hành →</div>
                      </div>
                    </a>
                  </div>
                </div>
              </div>

              <!-- Entrance Mat -->
              <div id="office-door-mat" class="office-door-mat" aria-hidden="true">
                <span>CỬA VÀO CLB</span>
              </div>

              <!-- LIVE MOVING AVATAR OF CURRENT LOGGED-IN USER! -->
              <div id="office-me-walker" class="office-me-walker" aria-hidden="true">
                <span id="walker-speech" class="desk-speech-bubble bubble-${myMoodObj.tone}">${esc(myMoodObj.label)}</span>
                <span class="you-crown-pill">BẠN</span>
                <div id="walker-sprite-inner" class="walker-sprite-inner">
                  ${renderPixelCharacterSvg(me, 40)}
                </div>
              </div>
            </div>

            <!-- Crew Status & Reaction Bubble Strip (SAMS + Python Mindmap Reactions!) -->
            <div class="office-crew-bar">
              <div class="crew-pos-info">
                <span class="sync-dot"></span>
                <span id="office-pos-label">Đang ngồi tại bàn của <strong>${esc(shortNameOf(me.name))}</strong></span>
              </div>
              <div class="crew-mood-group" role="group" aria-label="Trạng thái trên đầu nhân vật">
                ${MOOD_PRESETS.map(
                  (m) => `
                  <button type="button" class="mood-chip mood-${m.tone} ${myMoodId === m.id ? "is-active" : ""} js-set-mood" data-mood="${m.id}">
                    ${esc(m.label)}
                  </button>`
                ).join("")}
              </div>
            </div>
          </div>

          <!-- RIGHT: Live Desk & Shared Tasks Inspector -->
          <aside id="office-inspector" class="office-inspector-card" aria-live="polite">
            ${buildInspectorHtml()}
          </aside>
        </div>
      </section>
    `;

    const floorEl = document.getElementById("office-floor");
    const walkerEl = document.getElementById("office-me-walker");
    const spriteInnerEl = document.getElementById("walker-sprite-inner");
    const posLabelEl = document.getElementById("office-pos-label");
    const inspectorEl = document.getElementById("office-inspector");

    function computeCenterInFloor(targetEl, offsetX, offsetY) {
      if (!targetEl || !floorEl) return { leftPct: 50, topPct: 85 };
      const fRect = floorEl.getBoundingClientRect();
      const tRect = targetEl.getBoundingClientRect();
      if (!fRect.width || !fRect.height) return { leftPct: 50, topPct: 50 };
      const cx = tRect.left - fRect.left + tRect.width / 2 + (offsetX || 0);
      const cy = tRect.top - fRect.top + tRect.height / 2 + (offsetY || 0);
      return {
        leftPct: Math.max(5, Math.min(95, (cx / fRect.width) * 100)),
        topPct: Math.max(8, Math.min(92, (cy / fRect.height) * 100)),
      };
    }

    function setOwnSeatAwayState(isAway) {
      const ownGhost = floorEl.querySelector(`.office-desk[data-person-id="${me.id}"] .desk-char-seat`);
      if (ownGhost) ownGhost.classList.toggle("is-away", Boolean(isAway));
    }

    function moveWalkerToElement(targetEl, isOwnSeat, statusText) {
      if (!walkerEl || !targetEl) return;
      setOwnSeatAwayState(!isOwnSeat);
      // When sitting at own seat, align directly onto the chair; when visiting another desk, stand right beside them!
      const pos = isOwnSeat
        ? computeCenterInFloor(targetEl, 0, -11)
        : computeCenterInFloor(targetEl, 24, -4);

      if (officeUi.walkerPos && pos.leftPct < officeUi.walkerPos.leftPct - 1) {
        spriteInnerEl.style.transform = "scaleX(-1)";
      } else {
        spriteInnerEl.style.transform = "scaleX(1)";
      }

      walkerEl.classList.add("is-walking");
      walkerEl.style.left = `${pos.leftPct}%`;
      walkerEl.style.top = `${pos.topPct}%`;
      officeUi.walkerPos = pos;

      if (statusText && posLabelEl) {
        posLabelEl.innerHTML = statusText;
      }

      setTimeout(() => {
        walkerEl.classList.remove("is-walking");
      }, 620);
    }

    function refreshInspectorAndSelection() {
      inspectorEl.innerHTML = buildInspectorHtml();
      floorEl.querySelectorAll(".office-desk").forEach((btn) => {
        btn.classList.toggle(
          "is-selected",
          officeUi.selectedType === "desk" && btn.dataset.personId === officeUi.selectedId
        );
      });
      floorEl.querySelectorAll(".office-room").forEach((rm) => {
        rm.classList.toggle(
          "is-room-selected",
          officeUi.selectedType === "room" && rm.dataset.room === officeUi.selectedId
        );
      });
      floorEl.querySelectorAll(".js-wall-station").forEach((st) => {
        st.classList.toggle(
          "is-selected",
          officeUi.selectedType === "station" && st.dataset.station === officeUi.selectedId
        );
      });
      bindInspectorEvents();
    }

    function bindInspectorEvents() {
      inspectorEl.querySelectorAll(".ins-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          officeUi.inspectorTab = btn.dataset.insTab;
          refreshInspectorAndSelection();
        });
      });

      inspectorEl.querySelectorAll(".js-ins-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const task = state.tasks.find((t) => t.id === sel.dataset.taskId);
          if (!task) return;
          pushUndo(`Đã đổi trạng thái "${task.title}" → ${sel.value}`);
          const pid = sel.dataset.personId;
          const pObj = state.people.find((x) => x.id === pid);
          if (task.audience === "team" && pObj && pObj.role === "member") {
            if (!task.progress) task.progress = {};
            task.progress[pid] = sel.value;
          } else {
            task.status = sel.value;
          }
          saveState();
          renderApp();
        });
      });

      inspectorEl.querySelectorAll(".js-ins-open-task").forEach((el) => {
        el.addEventListener("click", () => {
          if (openTaskEdit) openTaskEdit(el.dataset.taskId);
        });
      });

      inspectorEl.querySelectorAll(".js-ins-nudge").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (nudgeTaskById) nudgeTaskById(btn.dataset.taskId);
        });
      });

      inspectorEl.querySelectorAll(".js-assign-to-desk").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (openTaskForPerson) openTaskForPerson(btn.dataset.team, btn.dataset.personId);
        });
      });
    }

    // Bind Desk Clicks
    floorEl.querySelectorAll(".office-desk").forEach((deskBtn) => {
      deskBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pid = deskBtn.dataset.personId;
        const pObj = state.people.find((p) => p.id === pid);
        officeUi.selectedType = "desk";
        officeUi.selectedId = pid;
        const isOwn = pid === me.id;
        moveWalkerToElement(
          deskBtn,
          isOwn,
          isOwn
            ? `Đang ngồi tại bàn của <strong>${esc(shortNameOf(me.name))}</strong>`
            : `Đang ghé bàn của <strong>${esc(pObj ? shortNameOf(pObj.name) : pid)}</strong>`
        );
        refreshInspectorAndSelection();
      });
    });

    // Bind Room Tag Clicks
    floorEl.querySelectorAll(".js-room-select").forEach((rmBtn) => {
      rmBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const rCode = rmBtn.dataset.room;
        officeUi.selectedType = "room";
        officeUi.selectedId = rCode;
        moveWalkerToElement(rmBtn, false, `Đang xem <strong>${esc(rmBtn.textContent.trim())}</strong>`);
        refreshInspectorAndSelection();
      });
    });

    // Bind Wall Station Clicks
    floorEl.querySelectorAll(".js-wall-station").forEach((stBtn) => {
      stBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const stId = stBtn.dataset.station;
        officeUi.selectedType = "station";
        officeUi.selectedId = stId;
        moveWalkerToElement(stBtn, false, `Đang đứng xem bảng <strong>${esc(stId.toUpperCase())}</strong>`);
        refreshInspectorAndSelection();
      });
    });

    // Click anywhere on the corridor floor to walk freely!
    floorEl.addEventListener("click", (e) => {
      if (e.target.closest("button, a")) return;
      const rect = floorEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const leftPct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
      const topPct = Math.max(12, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
      setOwnSeatAwayState(true);
      if (officeUi.walkerPos && leftPct < officeUi.walkerPos.leftPct) {
        spriteInnerEl.style.transform = "scaleX(-1)";
      } else {
        spriteInnerEl.style.transform = "scaleX(1)";
      }
      walkerEl.classList.add("is-walking");
      walkerEl.style.left = `${leftPct}%`;
      walkerEl.style.top = `${topPct}%`;
      officeUi.walkerPos = { leftPct, topPct };
      posLabelEl.innerHTML = `Đang đi dạo trong văn phòng · Bấm vào bàn để xem việc`;
      setTimeout(() => walkerEl.classList.remove("is-walking"), 620);
    });

    // Arrow-key movement when floor is focused!
    floorEl.addEventListener("keydown", (e) => {
      const step = 5;
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      setOwnSeatAwayState(true);
      const cur = officeUi.walkerPos || { leftPct: 50, topPct: 50 };
      let nx = cur.leftPct;
      let ny = cur.topPct;
      if (e.key === "ArrowLeft") { nx -= step; spriteInnerEl.style.transform = "scaleX(-1)"; }
      if (e.key === "ArrowRight") { nx += step; spriteInnerEl.style.transform = "scaleX(1)"; }
      if (e.key === "ArrowUp") ny -= step;
      if (e.key === "ArrowDown") ny += step;
      nx = Math.max(6, Math.min(94, nx));
      ny = Math.max(12, Math.min(90, ny));
      walkerEl.classList.add("is-walking");
      walkerEl.style.left = `${nx}%`;
      walkerEl.style.top = `${ny}%`;
      officeUi.walkerPos = { leftPct: nx, topPct: ny };
      setTimeout(() => walkerEl.classList.remove("is-walking"), 300);
    });

    // "Về bàn của tôi" button
    document.getElementById("btn-return-my-seat").addEventListener("click", () => {
      officeUi.selectedType = "desk";
      officeUi.selectedId = me.id;
      officeUi.inspectorTab = "personal";
      const myDeskEl = floorEl.querySelector(`.office-desk[data-person-id="${me.id}"]`);
      if (myDeskEl) {
        moveWalkerToElement(myDeskEl, true, `Đang ngồi tại bàn của <strong>${esc(shortNameOf(me.name))}</strong>`);
      }
      refreshInspectorAndSelection();
    });

    // Mood Speech-Bubble Switcher
    mountEl.querySelectorAll(".js-set-mood").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.officeMoods[me.id] = btn.dataset.mood;
        saveState();
        const chosen = MOOD_PRESETS.find((m) => m.id === btn.dataset.mood) || MOOD_PRESETS[0];
        const sp = document.getElementById("walker-speech");
        if (sp) {
          sp.className = `desk-speech-bubble bubble-${chosen.tone}`;
          sp.textContent = chosen.label;
        }
        mountEl.querySelectorAll(".js-set-mood").forEach((b) => b.classList.toggle("is-active", b === btn));
        showToast(`Đã đổi trạng thái bàn: "${chosen.label}"`);
      });
    });

    bindInspectorEvents();

    // Position the logged-in user's character:
    // On first visit after login, animate walking from Entrance Doorway straight to their assigned desk!
    requestAnimationFrame(() => {
      const myDeskEl = floorEl.querySelector(`.office-desk[data-person-id="${me.id}"]`);
      const targetEl =
        officeUi.selectedType === "desk"
          ? floorEl.querySelector(`.office-desk[data-person-id="${officeUi.selectedId}"]`) || myDeskEl
          : officeUi.selectedType === "room"
          ? floorEl.querySelector(`.js-room-select[data-room="${officeUi.selectedId}"]`) || myDeskEl
          : floorEl.querySelector(`.js-wall-station[data-station="${officeUi.selectedId}"]`) || myDeskEl;

      const doorEl = document.getElementById("office-door-mat");
      if (!officeUi.hasAnimatedEntrance && doorEl && myDeskEl) {
        officeUi.hasAnimatedEntrance = true;
        const doorPos = computeCenterInFloor(doorEl, 0, -10);
        walkerEl.style.transition = "none";
        walkerEl.style.left = `${doorPos.leftPct}%`;
        walkerEl.style.top = `${doorPos.topPct}%`;
        officeUi.walkerPos = doorPos;
        requestAnimationFrame(() => {
          walkerEl.style.transition = "";
          setTimeout(() => {
            moveWalkerToElement(
              myDeskEl,
              true,
              `Đang ngồi tại bàn của <strong>${esc(shortNameOf(me.name))}</strong>`
            );
          }, 90);
        });
      } else if (targetEl) {
        walkerEl.style.transition = "none";
        moveWalkerToElement(targetEl, officeUi.selectedType === "desk" && officeUi.selectedId === me.id);
        requestAnimationFrame(() => {
          walkerEl.style.transition = "";
        });
      }
    });
  }

  function resetOfficeEntrance() {
    officeUi.hasAnimatedEntrance = false;
    officeUi.selectedType = "desk";
    officeUi.selectedId = "";
    officeUi.inspectorTab = "personal";
  }

  window.GDG_OFFICE = {
    renderVirtualOfficeSection,
    renderPixelCharacterSvg,
    resetOfficeEntrance,
  };
})();

// ============================================================================
// GDG-HUST · Office Meeting UI — mic + screen-share controls for the Office dock
// and the screen viewer that opens from the GDG logo board on the wall.
// Media and connections live in GDG_CLOUD (js/core/firebase-sync.js + js/meeting/live-room.js).
// ============================================================================
(function () {
  "use strict";

  let viewer = null; // { dialog, video, tab, status }
  let localPreview = null; // hidden <video> of my own screen, drawn on the board
  let ctxRef = null;

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function cloud() {
    return window.GDG_CLOUD || null;
  }

  function voiceState() {
    const c = cloud();
    return c && c.getVoiceState ? c.getVoiceState() : null;
  }

  function toast(msg) {
    if (ctxRef && typeof ctxRef.showToast === "function") ctxRef.showToast(msg);
  }

  function displayName(me) {
    if (me && (me.id === "CLB-01" || me.isClubAccount)) return "GDG-HUST";
    const name = String((me && (me.nickname || me.name)) || "").trim();
    const parts = name.split(/\s+/);
    return parts.length > 1 ? parts.slice(-2).join(" ") : name || "Thành viên";
  }

  function canShareScreen() {
    return Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
  }

  // ---------- Dock ----------
  function dockSignature() {
    const vs = voiceState();
    if (!vs) return "novoice";
    return [vs.micOn, vs.camOn, vs.camAvailable, vs.screenOn, vs.connectedPeers, vs.connectingPeers, vs.needsAudioUnlock, vs.speakerMuted, vs.screen ? vs.screen.tab : ""].join(",");
  }

  function dockHtml() {
    const vs = voiceState();
    if (!vs) return "";
    const live = vs.micOn || vs.screenOn || vs.connectedPeers || vs.connectingPeers;
    // The connection/server panel is internal (Daily room, minutes): admins only.
    const isAdmin = Boolean(ctxRef && ctxRef.me && ctxRef.me.role === "admin");
    const status = !isAdmin
      ? ""
      : `<button type="button" class="px-md-btn px-md-meet-status" id="md-btn-netdiag" title="Kiểm tra kết nối họp">📶${
      live ? ` ${vs.connectedPeers}${vs.connectingPeers ? ` · đang nối ${vs.connectingPeers}` : ""}` : ""
    }</button>`;
    return `
      <div class="px-md-meet" role="group" aria-label="Họp trong Office">
        <button type="button" class="px-md-btn px-md-mic px-md-emo ${vs.micOn ? "is-live" : ""}" id="md-btn-mic" aria-pressed="${vs.micOn}"
          title="${vs.micOn ? "Tắt mic" : "Bật mic"}" aria-label="${vs.micOn ? "Tắt mic" : "Bật mic"}">
          <span class="px-md-mic-meter" aria-hidden="true"><span id="md-mic-meter-fill"></span></span>
          <span>🎙</span>
        </button>
        ${
          vs.camAvailable || vs.camOn
            ? `<button type="button" class="px-md-btn px-md-cam px-md-emo ${vs.camOn ? "is-live" : ""}" id="md-btn-cam" aria-pressed="${vs.camOn}"
                 title="${vs.camOn ? "Tắt cam" : "Bật cam (mặt bạn hiện trên nhân vật)"}" aria-label="${vs.camOn ? "Tắt cam" : "Bật cam"}">📷</button>`
            : ""
        }
        ${
          canShareScreen()
            ? `<button type="button" class="px-md-btn px-md-screen px-md-emo ${vs.screenOn ? "is-live" : ""}" id="md-btn-screen" aria-pressed="${vs.screenOn}"
                 title="${vs.screenOn ? "Dừng chiếu" : "Chiếu màn hình"}" aria-label="${vs.screenOn ? "Dừng chiếu" : "Chiếu màn hình"}">🖥</button>`
            : ""
        }
        ${vs.needsAudioUnlock ? '<button type="button" class="px-md-btn px-md-yellow px-md-unlock px-md-emo" id="md-btn-unlock" title="Bấm để nghe mọi người" aria-label="Bấm để nghe mọi người">🔊</button>' : ""}
        ${
          vs.connectedPeers
            ? `<button type="button" class="px-md-btn px-md-emo" id="md-btn-speaker" aria-pressed="${vs.speakerMuted}" title="${vs.speakerMuted ? "Bật loa" : "Tắt loa (khi ngồi chung phòng thật)"}" aria-label="${vs.speakerMuted ? "Bật loa" : "Tắt loa"}">${vs.speakerMuted ? "🔇" : "🔈"}</button>`
            : ""
        }
        ${status}
      </div>`;
  }

  async function toggleMic(me) {
    const c = cloud();
    if (!c) return;
    const res = await c.toggleVoiceMic(me.id, displayName(me));
    if (!res.ok) toast(res.message);
    else if (res.active) toast("Mic đang bật — mọi người trong Office đều nghe thấy bạn. Ngồi chung phòng thật thì nên đeo tai nghe để khỏi vang.");
  }

  async function toggleCam(me) {
    const c = cloud();
    if (!c || !c.toggleCamera) return;
    const res = await c.toggleCamera(me.id, displayName(me));
    if (!res.ok) toast(res.message);
    else if (res.active) toast("Cam đang bật — mặt bạn hiện ngay trên nhân vật của bạn trong Office.");
  }

  async function toggleScreen(me) {
    const c = cloud();
    if (!c) return;
    if (c.getVoiceState().screenOn) {
      c.stopScreenShare();
      return;
    }
    const res = await c.startScreenShare(me.id, displayName(me));
    if (!res.ok) {
      if (!res.cancelled) toast(res.message);
      return;
    }
    toast("Đang chiếu màn hình — mọi người bấm vào bảng logo GDG trên tường để xem.");
  }

  function bindDock(me) {
    const mic = document.getElementById("md-btn-mic");
    if (mic) mic.onclick = () => toggleMic(me);
    const cam = document.getElementById("md-btn-cam");
    if (cam) cam.onclick = () => toggleCam(me);
    const screen = document.getElementById("md-btn-screen");
    if (screen) screen.onclick = () => toggleScreen(me);
    const unlock = document.getElementById("md-btn-unlock");
    if (unlock) unlock.onclick = () => cloud() && cloud().unlockBlockedAudio();
    const diag = document.getElementById("md-btn-netdiag");
    if (diag) diag.onclick = () => toggleDiagPanel();
    const speaker = document.getElementById("md-btn-speaker");
    if (speaker) speaker.onclick = () => cloud() && cloud().setSpeakerMuted(!cloud().getVoiceState().speakerMuted);
  }

  // ---------- Connection check panel (📶) ----------
  let diag = null; // { el, timer, prev: Map(tab -> {t, inA, outA}) }

  function personName(id) {
    const people = (ctxRef && ctxRef.state && ctxRef.state.people) || [];
    const p = people.find((x) => x.id === id);
    if (!p) return id || "Thành viên";
    if (p.id === "CLB-01" || p.isClubAccount) return "GDG-HUST";
    const parts = String(p.name || "").trim().split(/\s+/);
    return parts.length > 1 ? parts.slice(-2).join(" ") : p.name;
  }

  function closeDiagPanel() {
    if (!diag) return;
    clearInterval(diag.timer);
    diag.el.remove();
    diag = null;
  }

  function toggleDiagPanel() {
    if (diag) {
      closeDiagPanel();
      return;
    }
    const el = document.createElement("section");
    el.className = "px-netdiag";
    el.setAttribute("aria-label", "Kiểm tra kết nối họp");
    document.body.appendChild(el);
    diag = { el, timer: null, prev: new Map() };
    el.addEventListener("click", (e) => {
      if (e.target.closest(".js-diag-close")) closeDiagPanel();
    });
    refreshDiag();
    diag.timer = setInterval(refreshDiag, 1500);
  }

  function kbps(bytesNow, bytesBefore, ms) {
    if (!Number.isFinite(bytesNow) || !Number.isFinite(bytesBefore) || ms <= 0) return 0;
    return Math.max(0, Math.round(((bytesNow - bytesBefore) * 8) / ms));
  }

  async function refreshDiag() {
    if (!diag || !cloud()) return;
    const c = cloud();
    const vs = c.getVoiceState();
    const stats = await c.getLiveStats();
    if (!diag) return;
    if (diag.editing) return;
    if (stats && stats.mode === "sfu") {
      renderSfuDiag(vs, stats);
      return;
    }
    const now = Date.now();
    const rows = stats.map((st) => {
      const before = diag.prev.get(st.tab);
      const inA = st.in_audio || {};
      const outA = st.out_audio || {};
      const ms = before ? now - before.t : 0;
      const inK = before ? kbps(inA.bytes, before.inA, ms) : 0;
      const outK = before ? kbps(outA.bytes, before.outA, ms) : 0;
      const lostPct = inA.packets ? Math.round((100 * (inA.lost || 0)) / ((inA.lost || 0) + inA.packets)) : 0;
      const brokenPct = inA.samples ? Math.round((100 * (inA.concealed || 0)) / inA.samples) : 0;
      diag.prev.set(st.tab, { t: now, inA: inA.bytes, outA: outA.bytes });
      const name = personName(st.personId);
      const theyTalk = vs.activeSpeakers.includes(st.personId);
      const relay = /relay/.test(st.route || "");
      let verdict = "Ổn";
      let tone = "ok";
      if (st.state !== "connected") {
        verdict = "Đang nối lại…";
        tone = "warn";
      } else if (theyTalk && before && inK < 4) {
        verdict = `Chưa nhận được tiếng của ${name}: nhờ ${name} kiểm tra nút mic đỏ và quyền Micro của Chrome.`;
        tone = "bad";
      } else if (lostPct >= 8 || brokenPct >= 15) {
        verdict = "Mạng chập chờn nên tiếng bị vỡ: thử đổi Wi-Fi/4G, tắt chiếu màn hình hoặc tắt tab nặng.";
        tone = "bad";
      } else if ((st.rttMs || 0) > 400) {
        verdict = "Trễ cao: tiếng sẽ đến chậm.";
        tone = "warn";
      }
      const level = Math.min(100, Math.round((inA.level || 0) * 300));
      return `
        <li class="px-netdiag-row is-${tone}">
          <div class="px-netdiag-name"><strong>${esc(name)}</strong>${theyTalk ? ' <span class="px-netdiag-mic">MIC</span>' : ""}</div>
          <div class="px-netdiag-meta">${relay ? "Qua máy chủ TURN" : st.route ? "Trực tiếp" : "—"} · ping ${st.rttMs ?? "?"}ms</div>
          <div class="px-netdiag-meta">Nhận tiếng ${inK} kbps · mất ${lostPct}% · vỡ ${brokenPct}% · gửi ${outK} kbps</div>
          <div class="px-netdiag-level" aria-hidden="true"><span style="width:${level}%"></span></div>
          <div class="px-netdiag-verdict">${esc(verdict)}</div>
        </li>`;
    });
    diag.el.innerHTML = `
      <header class="px-netdiag-head">
        <strong>📶 Kết nối họp</strong>
        <button type="button" class="js-diag-close" aria-label="Đóng">✕</button>
      </header>
      <p class="px-netdiag-me">Mic của bạn: ${vs.micOn ? `<b>đang bật</b> · mức ${vs.micLevel}%` : "đang tắt"}${
        vs.needsAudioUnlock ? " · <b>trình duyệt đang chặn tiếng, bấm vào trang</b>" : ""
      }${vs.speakerMuted ? " · loa đang tắt" : ""}</p>
      ${rows.length ? `<ul class="px-netdiag-list">${rows.join("")}</ul>` : '<p class="px-netdiag-me">Chưa nối với ai. Khi có người bật mic hoặc chiếu, kết nối sẽ hiện ở đây.</p>'}
      <p class="px-netdiag-foot">Thanh xanh nhảy theo tiếng người kia: thanh nhảy mà không nghe gì thì kiểm tra loa/tai nghe của bạn.</p>
      ${usageBlock(vs)}
      ${adminRoomForm()}`;
    bindAdminRoomForm();
  }

  const fmtNum = (n) => Number(n || 0).toLocaleString("vi-VN");

  // Daily free-minute meter: what the club used this month and what happens at the limit.
  function usageBlock(vs) {
    const u = vs && vs.dailyUsage;
    if (!u || !u.configured) return "";
    const pct = Math.min(100, Math.round((u.minutes / u.free) * 100));
    const tone = u.level === "ok" ? "ok" : u.level === "warn" ? "warn" : "bad";
    const notes = {
      ok: `Còn trong phần miễn phí. Đến ${fmtNum(u.stopAt)} phút web tự chuyển sang kết nối trực tiếp để không mất tiền.`,
      warn: `Sắp hết phần miễn phí: đến ${fmtNum(u.stopAt)} phút web tự chuyển sang kết nối trực tiếp (miễn phí, kém mượt hơn).`,
      stopped: "Đã dừng máy chủ Daily để không mất tiền. Tháng này họp bằng kết nối trực tiếp, sang tháng mới Daily tự bật lại.",
      paid: "Admin đã cho dùng tiếp Daily tháng này: phần vượt sẽ bị Daily tính phí.",
    };
    const [yy, mm] = String(u.month).split("-");
    return `
      <div class="px-netdiag-usage is-${tone}">
        <div class="px-netdiag-meta">Daily tháng ${esc(mm)}/${esc(yy)}: <b>${fmtNum(u.minutes)}</b> / ${fmtNum(u.free)} phút-người miễn phí${u.loaded ? "" : " (đang tải…)"}</div>
        <div class="px-netdiag-bar"><span style="width:${pct}%"></span></div>
        <div class="px-netdiag-verdict">${esc(notes[u.level] || "")}</div>
      </div>`;
  }

  function adminRoomForm() {
    const me = ctxRef && ctxRef.me;
    if (!me || me.role !== "admin") return "";
    const links = ctxRef.state.adminLinks || {};
    const cur = links.dailyRoomUrl || "";
    const vs = voiceState();
    const u = vs && vs.dailyUsage;
    const showPaid = u && u.configured && (u.level === "stopped" || u.level === "paid");
    return `
      <form class="px-netdiag-admin js-daily-form">
        <label>Phòng họp Daily (chỉ admin thấy)
          <input type="url" name="room" placeholder="https://tenclb.daily.co/hop-clb" value="${esc(cur)}" />
        </label>
        <button type="submit" class="px-md-btn">Lưu</button>
      </form>
      ${
        showPaid
          ? `<label class="px-netdiag-check"><input type="checkbox" class="js-daily-paid" ${u.level === "paid" ? "checked" : ""} />
              Cho dùng tiếp Daily tháng này (phần vượt sẽ bị tính phí)</label>`
          : ""
      }`;
  }

  function bindAdminRoomForm() {
    const paid = diag && diag.el.querySelector(".js-daily-paid");
    if (paid) {
      paid.addEventListener("change", () => {
        const u = voiceState().dailyUsage || {};
        ctxRef.state.adminLinks = ctxRef.state.adminLinks || {};
        ctxRef.state.adminLinks.dailyAllowPaidMonth = paid.checked ? u.month : "";
        ctxRef.saveState(
          paid.checked ? "Đã cho dùng tiếp Daily tháng này — phần vượt sẽ bị tính phí" : "Đã dừng Daily tháng này — không mất tiền"
        );
        refreshDiag();
      });
    }
    const form = diag && diag.el.querySelector(".js-daily-form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const url = String(form.room.value || "").trim();
      if (url && !cloud().isDailyUrl(url)) {
        toast("Link phòng phải có dạng https://<tên>.daily.co/<phòng>");
        return;
      }
      ctxRef.state.adminLinks = ctxRef.state.adminLinks || {};
      ctxRef.state.adminLinks.dailyRoomUrl = url;
      ctxRef.saveState(url ? "Đã lưu phòng họp Daily — cả CLB dùng phòng này khi họp" : "Đã tắt Daily, quay về kết nối trực tiếp");
      refreshDiag();
    });
    // Keep the form from being redrawn under the admin's cursor.
    form.addEventListener("focusin", () => (diag.editing = true));
    form.addEventListener("focusout", () => (diag.editing = false));
  }

  function renderSfuDiag(vs, st) {
    if (diag.editing) return;
    const toneOf = { good: "ok", warning: "warn", bad: "bad" };
    const tone = toneOf[st.netState] || "warn";
    const verdict = !st.joined
      ? vs.lastError
        ? "Chưa vào được phòng họp: " + vs.lastError
        : "Chưa vào phòng: khi có người bật mic hoặc chiếu, bạn sẽ tự vào."
      : st.netState === "bad"
        ? "Mạng của bạn yếu: tiếng có thể vỡ. Thử đổi Wi-Fi/4G hoặc tắt chiếu màn hình."
        : st.netState === "warning"
          ? "Mạng hơi chập chờn, máy chủ đang tự giảm chất lượng cho bạn."
          : "Ổn.";
    const people = (st.people || [])
      .map((p) => {
        const talking = p.audioState === "playable";
        const note = talking ? '<span class="px-netdiag-mic">MIC</span>' : p.audioState === "blocked" ? "chặn mic" : "đang nghe";
        return `<li class="px-netdiag-row is-ok"><div class="px-netdiag-name"><strong>${esc(p.name)}</strong> ${note}</div></li>`;
      })
      .join("");
    diag.el.innerHTML = `
      <header class="px-netdiag-head">
        <strong>📶 Kết nối họp · máy chủ Daily</strong>
        <button type="button" class="js-diag-close" aria-label="Đóng">✕</button>
      </header>
      <div class="px-netdiag-row is-${st.joined ? tone : "warn"}">
        <div class="px-netdiag-meta">Mic của bạn: ${vs.micOn ? `<b>đang bật</b> · mức ${vs.micLevel}%` : "đang tắt"}${
          vs.needsAudioUnlock ? " · <b>trình duyệt đang chặn tiếng, bấm vào trang</b>" : ""
        }${vs.speakerMuted ? " · loa đang tắt" : ""}</div>
        ${
          st.joined
            ? `<div class="px-netdiag-meta">Ping tới máy chủ ${st.rttMs ?? "?"}ms · nhận tiếng ${st.audioRecvKbps} kbps (mất ${st.recvLossPct}%) · gửi ${st.audioSendKbps} kbps (mất ${st.sendLossPct}%)</div>`
            : ""
        }
        <div class="px-netdiag-verdict">${esc(verdict)}</div>
      </div>
      ${people ? `<ul class="px-netdiag-list">${people}</ul>` : ""}
      ${usageBlock(vs)}
      ${adminRoomForm()}`;
    bindAdminRoomForm();
  }

  // ---------- Screen viewer (real Desk-POV meeting view inside the Office stage) ----------
  function closeViewer() {
    if (!viewer) return;
    const v = viewer;
    viewer = null;
    clearInterval(v.poll);
    if (v.tab && cloud()) cloud().watchScreen(v.tab, false);
    try {
      v.video.srcObject = null;
    } catch (_e) {}
    if (v.stageHandle) {
      v.stageHandle.close();
    } else if (v.dialog) {
      if (v.dialog.open) v.dialog.close();
      v.dialog.remove();
    }
  }

  function attachViewerStream() {
    if (!viewer) return;
    const c = cloud();
    const share = c && c.getScreenShare();
    if (!share) {
      viewer.status.textContent = viewer.tab ? "Buổi chiếu đã kết thúc." : "Chưa có ai chiếu màn hình.";
      viewer.video.srcObject = null;
      viewer.video.hidden = true;
      return;
    }
    if (viewer.tab !== share.tab || viewer.personId !== share.personId) {
      if (viewer.tab && viewer.tab !== share.tab) c.watchScreen(viewer.tab, false);
      viewer.tab = share.tab;
      viewer.personId = share.personId || "";
      viewer.title.textContent = share.isMe ? "Màn hình bạn đang trình bày" : `${share.name} đang trình bày`;
      if (viewer.stageHandle && typeof viewer.stageHandle.setPresenter === "function") {
        viewer.stageHandle.setPresenter(share.personId || "", share.isMe ? "Bạn" : share.name);
      }
      if (!share.isMe) c.watchScreen(share.tab, true);
    }
    const stream = c.getScreenStream(share.tab);
    if (stream && viewer.video.srcObject !== stream) {
      viewer.video.srcObject = stream;
      viewer.video.play().catch(() => {});
    }
    // Keep the last frame on screen through short stalls; only show the notice before the first frame.
    const hasFrame = viewer.video.readyState >= 2 && viewer.video.videoWidth > 0;
    viewer.video.hidden = !hasFrame;
    viewer.status.textContent = hasFrame ? "" : "Đang kết nối tới màn hình chiếu…";
  }

  function openBoard(ctx) {
    ctxRef = ctx || ctxRef;
    const c = cloud();
    if (!c) return;
    const share = c.getScreenShare();
    if (!share) {
      openEmptyBoard(ctx);
      return;
    }
    closeViewer();

    // Primary experience: real Desk-POV meeting room view right inside `#px-stage-wrap` (no dark backdrop!).
    if (window.GDG_MEETING_STAGE && document.getElementById("px-stage-wrap")) {
      const handle = window.GDG_MEETING_STAGE.open({
        presenterId: share.personId || "",
        presenterName: share.isMe ? "Bạn" : share.name,
        onClose: () => closeViewer(),
      });
      if (handle) {
        viewer = {
          stageHandle: handle,
          video: handle.video,
          title: handle.title,
          status: handle.status,
          tab: "",
          personId: "",
        };
        viewer.video.onloadeddata = () => attachViewerStream();
        viewer.video.onresize = () => attachViewerStream();
        viewer.poll = setInterval(() => viewer && attachViewerStream(), 500);
        attachViewerStream();
        return;
      }
    }

    // Fallback dialog if Office stage is not mounted
    const dialog = document.createElement("dialog");
    dialog.className = "px-screen-viewer";
    dialog.setAttribute("aria-label", "Màn hình đang chiếu");
    dialog.innerHTML = `
      <header class="px-screen-viewer-head">
        <span class="px-screen-live">LIVE</span>
        <h2 class="px-screen-title"></h2>
        <button type="button" class="px-md-btn js-full">Toàn màn hình</button>
        <button type="button" class="px-md-btn js-close">Đóng</button>
      </header>
      <div class="px-screen-stage">
        <video autoplay playsinline muted></video>
        <p class="px-screen-status" role="status"></p>
      </div>`;
    document.body.appendChild(dialog);
    viewer = {
      dialog,
      video: dialog.querySelector("video"),
      title: dialog.querySelector(".px-screen-title"),
      status: dialog.querySelector(".px-screen-status"),
      tab: "",
      personId: "",
    };
    viewer.video.onloadeddata = () => attachViewerStream();
    viewer.video.onresize = () => attachViewerStream();
    // Frames can arrive before any state change; poll briefly until the first one shows.
    viewer.poll = setInterval(() => viewer && attachViewerStream(), 500);
    dialog.querySelector(".js-close").onclick = closeViewer;
    dialog.querySelector(".js-full").onclick = () => {
      const stage = dialog.querySelector(".px-screen-stage");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    };
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeViewer();
    });
    dialog.showModal();
    attachViewerStream();
  }

  function openEmptyBoard(ctx) {
    const me = ctx && ctx.me;
    if (!canShareScreen() || !me) {
      toast("Chưa có ai chiếu màn hình lên bảng.");
      return;
    }
    toast("Chưa có ai chiếu. Bấm 🖥 Chiếu màn hình ở thanh dưới để chiếu lên bảng này.");
  }

  // Outside the Office the dock is gone, so a small pill keeps mic/screen visible and stoppable.
  let awayPill = null;
  function syncAwayPill() {
    const vs = voiceState();
    const inOffice = Boolean(document.getElementById("px-office-canvas"));
    const show = vs && (vs.micOn || vs.screenOn) && !inOffice;
    if (!show) {
      if (awayPill) awayPill.hidden = true;
      return;
    }
    if (!awayPill) {
      awayPill = document.createElement("div");
      awayPill.className = "px-meet-away-pill";
      awayPill.setAttribute("role", "status");
      document.body.appendChild(awayPill);
      awayPill.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn || !cloud()) return;
        if (btn.dataset.act === "mic") cloud().stopVoiceMic();
        if (btn.dataset.act === "screen") cloud().stopScreenShare();
        if (btn.dataset.act === "office") location.hash = "home";
      });
    }
    awayPill.hidden = false;
    awayPill.innerHTML = `
      <span>${vs.micOn ? "🎙 Mic đang bật" : ""}${vs.micOn && vs.screenOn ? " · " : ""}${vs.screenOn ? "🖥 Đang chiếu" : ""}</span>
      ${vs.micOn ? '<button type="button" data-act="mic">Tắt mic</button>' : ""}
      ${vs.screenOn ? '<button type="button" data-act="screen">Dừng chiếu</button>' : ""}
      <button type="button" data-act="office">Về Office</button>`;
  }
  window.addEventListener("hashchange", () => setTimeout(syncAwayPill, 0));

  // Called whenever mic/screen/connection state changes.
  function onVoiceUpdate() {
    syncAwayPill();
    const c = cloud();
    const vs = voiceState();
    if (vs && vs.screenOn) {
      const stream = c.getScreenStream(vs.screen && vs.screen.isMe ? vs.screen.tab : c.CLIENT_ID);
      if (!localPreview) {
        localPreview = document.createElement("video");
        localPreview.muted = true;
        localPreview.playsInline = true;
        localPreview.autoplay = true;
      }
      if (localPreview.srcObject !== stream) {
        localPreview.srcObject = stream;
        localPreview.play().catch(() => {});
      }
    } else if (localPreview) {
      localPreview.srcObject = null;
      localPreview = null;
    }
    if (viewer) attachViewerStream();
  }

  // What the logo board on the wall should show this frame.
  function getBoardState() {
    const c = cloud();
    const share = c && c.getScreenShare ? c.getScreenShare() : null;
    if (!share) return null;
    let video = null;
    if (share.isMe && localPreview && localPreview.readyState >= 2) video = localPreview;
    else if (viewer && viewer.tab === share.tab && !viewer.video.hidden && viewer.video.readyState >= 2) video = viewer.video;
    return {
      personId: share.personId || "",
      tab: share.tab || "",
      name: share.isMe ? "Bạn" : share.name,
      isMe: Boolean(share.isMe),
      video,
    };
  }

  function isViewerOpen() {
    return Boolean(viewer);
  }

  function setContext(ctx) {
    ctxRef = ctx;
  }

  window.GDG_OFFICE_MEETING = {
    setContext,
    dockHtml,
    dockSignature,
    bindDock,
    openBoard,
    closeViewer,
    isViewerOpen,
    onVoiceUpdate,
    getBoardState,
  };
})();

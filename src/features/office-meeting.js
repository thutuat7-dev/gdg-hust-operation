// ============================================================================
// GDG-HUST · Office Meeting UI — mic + screen-share controls for the Office dock
// and the screen viewer that opens from the GDG logo board on the wall.
// Media and connections live in GDG_CLOUD (src/core/firebase-sync.js + live-room.js).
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
    return [vs.micOn, vs.screenOn, vs.connectedPeers, vs.connectingPeers, vs.needsAudioUnlock, vs.screen ? vs.screen.tab : ""].join(",");
  }

  function dockHtml() {
    const vs = voiceState();
    if (!vs) return "";
    const status =
      vs.micOn || vs.screenOn || vs.connectedPeers || vs.connectingPeers
        ? `<span class="px-md-meet-status" title="Số người đang nghe/nói cùng bạn">🔊 ${vs.connectedPeers}${
            vs.connectingPeers ? ` · đang nối ${vs.connectingPeers}` : ""
          }</span>`
        : "";
    return `
      <div class="px-md-meet" role="group" aria-label="Họp trong Office">
        <button type="button" class="px-md-btn px-md-mic ${vs.micOn ? "is-live" : ""}" id="md-btn-mic" aria-pressed="${vs.micOn}">
          <span class="px-md-mic-meter" aria-hidden="true"><span id="md-mic-meter-fill"></span></span>
          <span>${vs.micOn ? "Tắt mic" : "Bật mic"}</span>
        </button>
        ${
          canShareScreen()
            ? `<button type="button" class="px-md-btn px-md-screen ${vs.screenOn ? "is-live" : ""}" id="md-btn-screen" aria-pressed="${vs.screenOn}">
                 <span aria-hidden="true">🖥</span><span>${vs.screenOn ? "Dừng chiếu" : "Chiếu màn hình"}</span>
               </button>`
            : ""
        }
        ${vs.needsAudioUnlock ? '<button type="button" class="px-md-btn px-md-yellow" id="md-btn-unlock">🔊 Bấm để nghe</button>' : ""}
        ${status}
      </div>`;
  }

  async function toggleMic(me) {
    const c = cloud();
    if (!c) return;
    const res = await c.toggleVoiceMic(me.id, displayName(me));
    if (!res.ok) toast(res.message);
    else if (res.active) toast("Mic đang bật — mọi người trong Office đều nghe thấy bạn.");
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
    const screen = document.getElementById("md-btn-screen");
    if (screen) screen.onclick = () => toggleScreen(me);
    const unlock = document.getElementById("md-btn-unlock");
    if (unlock) unlock.onclick = () => cloud() && cloud().unlockBlockedAudio();
  }

  // ---------- Screen viewer (opens from the logo board) ----------
  function closeViewer() {
    if (!viewer) return;
    const v = viewer;
    viewer = null;
    if (v.tab && cloud()) cloud().watchScreen(v.tab, false);
    try {
      v.video.srcObject = null;
    } catch (_e) {}
    if (v.dialog.open) v.dialog.close();
    v.dialog.remove();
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
    if (viewer.tab !== share.tab) {
      if (viewer.tab) c.watchScreen(viewer.tab, false);
      viewer.tab = share.tab;
      viewer.title.textContent = share.isMe ? "Màn hình bạn đang chiếu" : `Màn hình của ${share.name}`;
      if (!share.isMe) c.watchScreen(share.tab, true);
    }
    const stream = c.getScreenStream(share.tab);
    const live = stream && stream.getVideoTracks().some((t) => t.readyState === "live" && !t.muted);
    if (stream && viewer.video.srcObject !== stream) viewer.video.srcObject = stream;
    viewer.video.hidden = !live;
    viewer.status.textContent = live ? "" : "Đang kết nối tới màn hình chiếu…";
    if (live) viewer.video.play().catch(() => {});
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
    };
    viewer.video.onloadeddata = () => attachViewerStream();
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
      const stream = c.getScreenStream(c.CLIENT_ID);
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
    return { name: share.isMe ? "Bạn" : share.name, isMe: share.isMe, video };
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
    onVoiceUpdate,
    getBoardState,
  };
})();

// ============================================================================
// GDG-HUST · Office meeting over Daily (SFU) — up to ~20 people talking at once
//
// Everyone sends ONE audio stream to Daily's servers, which forward it to the
// others and adapt quality per listener (echo cancellation + noise suppression
// on, packet-loss recovery, bandwidth control). Same UI as the peer-to-peer
// engine: GDG_CLOUD routes to this backend when a Daily room URL is configured.
//
// Billing is per participant-minute while joined, so a tab only joins while
// someone in the Office has the mic or screen share on, and leaves after
// LEAVE_IDLE_MS of nobody talking.
// ============================================================================
(function () {
  "use strict";

  const LEAVE_IDLE_MS = 90 * 1000;

  function create(opts) {
    let call = null;
    let joinPromise = null;
    let joined = false;
    let micTrack = null;
    let camTrack = null;
    let screenOn = false;
    let speakerMuted = false;
    let watchingSession = "";
    let idleSince = 0;
    let lastError = "";
    let fatal = false; // account/room problem: stop trying until the page reloads
    let netState = "unknown";
    const audioEls = new Map(); // session_id -> <audio>
    const camEls = new Map(); // session_id -> hidden <video> drawn onto the character's face
    const blocked = new Set();

    const changed = () => {
      try {
        opts.onChange && opts.onChange();
      } catch (_e) {}
    };

    function participants() {
      return call ? Object.values(call.participants()) : [];
    }

    function remotes() {
      return participants().filter((p) => !p.local);
    }

    // My own other tabs/devices (same member): never play their sound here. Playing my own voice
    // back through the speakers is what my mic then picks up again -> echo for everyone.
    function isMyOtherTab(p) {
      const mine = (opts.getIdentity() || {}).personId;
      return Boolean(mine) && personOf(p).personId === mine;
    }

    function audible() {
      return remotes().filter((p) => !isMyOtherTab(p));
    }

    function personOf(p) {
      const data = p && p.userData && typeof p.userData === "object" ? p.userData : {};
      return { personId: data.personId || "", name: p.user_name || data.name || "Thành viên" };
    }

    function playAudio(el) {
      const pr = el.play();
      if (pr && typeof pr.catch === "function") {
        pr.then(() => {
          blocked.delete(el);
          changed();
        }).catch(() => {
          blocked.add(el);
          changed();
        });
      }
    }

    function syncAudioElements() {
      const live = new Set();
      audible().forEach((p) => {
        const track = p.tracks && p.tracks.audio && p.tracks.audio.persistentTrack;
        if (!track) return;
        live.add(p.session_id);
        let el = audioEls.get(p.session_id);
        if (!el) {
          el = document.createElement("audio");
          el.autoplay = true;
          el.playsInline = true;
          el.dataset.dailyPeer = p.session_id;
          el.style.display = "none";
          document.body.appendChild(el);
          audioEls.set(p.session_id, el);
        }
        el.muted = speakerMuted;
        const current = el.srcObject && el.srcObject.getAudioTracks()[0];
        if (current !== track) {
          el.srcObject = new MediaStream([track]);
          playAudio(el);
        }
      });
      audioEls.forEach((el, id) => {
        if (live.has(id)) return;
        el.srcObject = null;
        el.remove();
        blocked.delete(el);
        audioEls.delete(id);
      });
    }

    // Hidden <video> per remote camera; the Office canvas draws it inside the character's face.
    function syncCamElements() {
      const live = new Set();
      audible().forEach((p) => {
        const v = p.tracks && p.tracks.video;
        const track = v && v.state === "playable" && v.persistentTrack;
        if (!track) return;
        live.add(p.session_id);
        let el = camEls.get(p.session_id);
        if (!el) {
          el = document.createElement("video");
          el.muted = true;
          el.playsInline = true;
          el.autoplay = true;
          el.style.display = "none";
          document.body.appendChild(el);
          camEls.set(p.session_id, el);
        }
        const current = el.srcObject && el.srcObject.getVideoTracks()[0];
        if (current !== track) {
          el.srcObject = new MediaStream([track]);
          const pr = el.play();
          if (pr && pr.catch) pr.catch(() => {});
        }
        el.dataset.personId = personOf(p).personId;
      });
      camEls.forEach((el, id) => {
        if (live.has(id)) return;
        el.srcObject = null;
        el.remove();
        camEls.delete(id);
      });
    }

    function getCamVideo(personId) {
      if (!personId) return null;
      for (const el of camEls.values()) {
        if (el.dataset.personId === personId && el.readyState >= 2) return el;
      }
      return null;
    }

    function syncSubscriptions() {
      if (!call || !joined) return;
      const updates = {};
      remotes().forEach((p) => {
        updates[p.session_id] = {
          setSubscribedTracks: {
            audio: !isMyOtherTab(p),
            video: !isMyOtherTab(p), // faces are tiny: the receive layer below keeps them low-res
            screenVideo: p.session_id === watchingSession,
            screenAudio: false,
          },
        };
      });
      if (Object.keys(updates).length) {
        try {
          call.updateParticipants(updates);
        } catch (_e) {}
      }
    }

    function onAnyChange() {
      syncSubscriptions();
      syncAudioElements();
      syncCamElements();
      changed();
    }

    function ensureCall() {
      if (call) return call;
      if (!window.Daily) throw new Error("Thư viện Daily chưa tải xong.");
      call = window.Daily.createCallObject({
        subscribeToTracksAutomatically: false,
        audioSource: false,
        videoSource: false,
        startAudioOff: true,
        startVideoOff: true,
      });
      ["participant-joined", "participant-updated", "participant-left", "track-started", "track-stopped"].forEach((ev) =>
        call.on(ev, onAnyChange)
      );
      call.on("joined-meeting", () => {
        joined = true;
        onAnyChange();
      });
      call.on("left-meeting", () => {
        joined = false;
        screenOn = false;
        onAnyChange();
      });
      call.on("local-screen-share-started", () => {
        screenOn = true;
        opts.onScreenChange && opts.onScreenChange(true);
        changed();
      });
      call.on("local-screen-share-stopped", () => {
        screenOn = false;
        opts.onScreenChange && opts.onScreenChange(false);
        changed();
      });
      call.on("network-quality-change", (ev) => {
        netState = (ev && ev.networkState) || netState;
        changed();
      });
      call.on("error", (ev) => {
        lastError = (ev && ev.errorMsg) || "Lỗi phòng họp";
        console.warn("[DailyRoom]", lastError);
        joined = false;
        changed();
      });
      return call;
    }

    async function join() {
      if (joined) return true;
      if (joinPromise) return joinPromise;
      const url = opts.getRoomUrl();
      if (!url) return false;
      const me = opts.getIdentity();
      joinPromise = (async () => {
        try {
          const c = ensureCall();
          await c.join({
            url,
            userName: me.name || "Thành viên",
            userData: { personId: me.personId || "" },
            startAudioOff: true,
            startVideoOff: true,
          });
          joined = true;
          lastError = "";
          idleSince = 0;
          try {
            await c.updateReceiveSettings({ "*": { video: { layer: 0 } } }); // smallest simulcast layer
          } catch (_e) {}
          onAnyChange();
          return true;
        } catch (err) {
          lastError = (err && (err.errorMsg || err.message)) || "Không vào được phòng họp";
          console.warn("[DailyRoom] join failed:", lastError);
          if (/account|payment|not-found|no-room|exp|ejected|not allowed/i.test(lastError)) {
            fatal = true;
            opts.onFatal && opts.onFatal(lastError);
          }
          return false;
        } finally {
          joinPromise = null;
        }
      })();
      return joinPromise;
    }

    async function leave() {
      if (!call) return;
      try {
        await call.leave();
      } catch (_e) {}
      joined = false;
      onAnyChange();
    }

    async function setMic(track) {
      if (track) {
        if (!(await join())) return { ok: false, message: "Chưa vào được phòng họp: " + (lastError || "kiểm tra mạng") };
        micTrack = track;
        try {
          await call.setInputDevicesAsync({ audioSource: track });
          call.setLocalAudio(true);
        } catch (err) {
          micTrack = null;
          return { ok: false, message: "Không gửi được tiếng: " + ((err && err.message) || err) };
        }
        changed();
        return { ok: true };
      }
      micTrack = null;
      if (call && joined) {
        try {
          call.setLocalAudio(false);
          await call.setInputDevicesAsync({ audioSource: false });
        } catch (_e) {}
      }
      changed();
      return { ok: true };
    }

    async function setCam(track) {
      if (track) {
        if (!(await join())) return { ok: false, message: "Chưa vào được phòng họp: " + (lastError || "kiểm tra mạng") };
        camTrack = track;
        try {
          await call.setInputDevicesAsync({ videoSource: track });
          call.setLocalVideo(true);
          try {
            await call.updateSendSettings({ video: { maxQuality: "low" } });
          } catch (_e) {}
        } catch (err) {
          camTrack = null;
          return { ok: false, message: "Không gửi được hình: " + ((err && err.message) || err) };
        }
        changed();
        return { ok: true };
      }
      camTrack = null;
      if (call && joined) {
        try {
          call.setLocalVideo(false);
          await call.setInputDevicesAsync({ videoSource: false });
        } catch (_e) {}
      }
      changed();
      return { ok: true };
    }

    async function startScreen() {
      if (!(await join())) return { ok: false, message: "Chưa vào được phòng họp: " + (lastError || "kiểm tra mạng") };
      try {
        call.startScreenShare({
          displayMediaOptions: { video: { frameRate: { ideal: 15, max: 30 } }, audio: false },
          screenVideoSendSettings: "detail-optimized",
        });
      } catch (err) {
        return { ok: false, message: "Không chiếu được màn hình: " + ((err && err.message) || err) };
      }
      return { ok: true };
    }

    function stopScreen() {
      if (call && screenOn) {
        try {
          call.stopScreenShare();
        } catch (_e) {}
      }
    }

    // Who is sharing right now (the newest Daily participant with a playable screen track).
    function sharer() {
      if (screenOn) return { session: "local", isMe: true };
      const p = remotes().find((x) => x.tracks && x.tracks.screenVideo && x.tracks.screenVideo.state !== "off");
      if (!p) return null;
      const who = personOf(p);
      return { session: p.session_id, personId: who.personId, name: who.name, isMe: false };
    }

    function watch(session, on) {
      watchingSession = on ? session : watchingSession === session ? "" : watchingSession;
      syncSubscriptions();
    }

    function getScreenStream(session) {
      if (!call) return null;
      if (session === "local") {
        const lp = call.participants().local;
        const t = lp && lp.tracks && lp.tracks.screenVideo && lp.tracks.screenVideo.persistentTrack;
        return t ? new MediaStream([t]) : null;
      }
      const p = call.participants()[session];
      const t = p && p.tracks && p.tracks.screenVideo && p.tracks.screenVideo.persistentTrack;
      if (!t) return null;
      const cached = getScreenStream.cache || (getScreenStream.cache = new Map());
      const prev = cached.get(session);
      if (prev && prev.getVideoTracks()[0] === t) return prev;
      const ms = new MediaStream([t]);
      cached.set(session, ms);
      return ms;
    }

    function speakingPersonIds() {
      return remotes()
        .filter((p) => p.tracks && p.tracks.audio && p.tracks.audio.state === "playable")
        .map((p) => personOf(p).personId)
        .filter(Boolean);
    }

    // Join while anyone in the Office is live; leave after a quiet spell (saves minutes).
    function setOfficeActivity(someoneLive, iAmInOffice) {
      if (!opts.getRoomUrl()) return;
      const meLive = Boolean(micTrack || camTrack || screenOn);
      if (iAmInOffice && (someoneLive || meLive)) {
        idleSince = 0;
        if (!joined) join();
        return;
      }
      if (!joined || meLive) return;
      const othersTalking = remotes().some((p) => p.tracks && ((p.tracks.audio && p.tracks.audio.state !== "off") ||
        (p.tracks.video && p.tracks.video.state !== "off") ||
        (p.tracks.screenVideo && p.tracks.screenVideo.state !== "off")));
      if (othersTalking && iAmInOffice) {
        idleSince = 0;
        return;
      }
      if (!idleSince) idleSince = Date.now();
      if (!iAmInOffice || Date.now() - idleSince > LEAVE_IDLE_MS) leave();
    }

    function setSpeakerMuted(on) {
      speakerMuted = Boolean(on);
      audioEls.forEach((el) => {
        el.muted = speakerMuted;
      });
      changed();
    }

    function unlockAudio() {
      Array.from(blocked).forEach(playAudio);
    }

    // Daily reports one aggregate for the link to its server, plus each person's mic state.
    async function getStats() {
      if (!call || !joined) return { mode: "sfu", joined: false, people: [] };
      let net = null;
      try {
        net = await call.getNetworkStats();
      } catch (_e) {}
      const latest = (net && net.stats && net.stats.latest) || {};
      const pct = (v) => (Number.isFinite(v) ? Math.round(v * 100) : 0);
      const kb = (v) => (Number.isFinite(v) ? Math.round(v / 1000) : 0);
      return {
        mode: "sfu",
        joined: true,
        netState: (net && net.networkState) || netState,
        rttMs: Number.isFinite(latest.networkRoundTripTime) ? Math.round(latest.networkRoundTripTime * 1000) : null,
        audioRecvKbps: kb(latest.audioRecvBitsPerSecond),
        audioSendKbps: kb(latest.audioSendBitsPerSecond),
        recvLossPct: pct(latest.audioRecvPacketLoss),
        sendLossPct: pct(latest.audioSendPacketLoss),
        jitterMs: Number.isFinite(latest.audioRecvJitter) ? Math.round(latest.audioRecvJitter * 1000) : null,
        people: remotes().map((p) => {
          const who = personOf(p);
          const a = p.tracks && p.tracks.audio;
          return { personId: who.personId, name: who.name, audioState: a ? a.state : "off", blocked: a && a.blocked };
        }),
      };
    }

    function getState() {
      const rs = remotes();
      return {
        joined,
        micOn: Boolean(micTrack),
        camOn: Boolean(camTrack),
        screenOn,
        connectedPeers: joined ? rs.length : 0,
        connectingPeers: joinPromise ? 1 : 0,
        needsAudioUnlock: blocked.size > 0,
        speakerMuted,
        netState,
        lastError,
        speaking: speakingPersonIds(),
      };
    }

    return {
      join,
      leave,
      setMic,
      setCam,
      getCamVideo,
      startScreen,
      stopScreen,
      sharer,
      watch,
      getScreenStream,
      setOfficeActivity,
      setSpeakerMuted,
      unlockAudio,
      getStats,
      getState,
      isJoined: () => joined,
      isFatal: () => fatal,
      getLastError: () => lastError,
    };
  }

  window.GDG_DAILY_ROOM = { create };
})();

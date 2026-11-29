// ============================================================================
// GDG-HUST · Operation (v24) — WebChannel Cloud Sync + Live WebRTC Voice Mic
// - Bundled Firebase JS SDK (`window.firebase` — 0ms startup, WebChannel push)
// - Supports Room Chat & Private DM (`chatToId`), Game Sofa (`sit`), Dance,
//   and Real-Time Peer-to-Peer Voice Mic (`WebRTC` + Google STUN + `/op_rtc`)
// ============================================================================
(function () {
  "use strict";

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBIGL1xc0kKgzrPfGmmG4S6o-5t-XAz8-o",
    authDomain: "gdg-hust-operation.firebaseapp.com",
    projectId: "gdg-hust-operation",
    storageBucket: "gdg-hust-operation.firebasestorage.app",
    messagingSenderId: "846940329450",
    appId: "1:846940329450:web:580e3d0231bdb3965e8e93",
  };

  const SESSION_AUTH_KEY = "gdg_hust_fb_session_v22";
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
  ];

  const SLICE_IDS = [
    "clubRoster",
    "people",
    "tasks",
    "events",
    "eventWorkbooks",
    "hrTracker",
    "prPartners",
    "meetings",
    "notifications",
    "meta",
  ];

  const PRESENCE_TTL_MS = 90 * 1000;
  const HEARTBEAT_MS = 25 * 1000;
  const WALK_STREAM_MS = 90;
  const CLIENT_ID = "cl_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);

  let fbApp = null;
  let fbAuth = null;
  let db = null;

  let authUid = null;
  let authEmail = null;
  let isReady = false;
  let initialSlicesLoaded = false;
  let peopleSliceLoaded = false;

  let unsubSlices = null;
  let unsubPresence = null;
  let unsubRtc = null;
  let peopleWaiters = [];

  const lastSyncedJson = {};
  const remotePeers = {};
  const seenChatIds = new Set();
  let initializedChatSnapshot = false;

  let appHooks = null;
  let pendingPushArgs = null;
  let latestLocalPresence = null;
  let presenceThrottleTimer = null;
  let lastPresenceFlushAt = 0;

  // ---------- WebRTC Live Voice Mic State ----------
  let localMicStream = null;
  let micTargetPersonId = ""; // "" = Room-wide broadcast, or specific personId
  let myVoiceInfo = { personId: "", name: "" };
  const peerConns = {}; // remoteTabId -> { pc, role, remotePersonId, remoteName, audioEl, lastOfferTs }
  const processedRtcStamps = {}; // docId -> updatedAt
  const blockedAudioEls = [];

  function initFirebaseCore() {
    if (fbAuth && db) return true;
    const fb = window.firebase;
    if (!fb || typeof fb.initializeApp !== "function") return false;
    try {
      fbApp = fb.apps && fb.apps.length > 0 ? fb.app() : fb.initializeApp(FIREBASE_CONFIG);
      fbAuth = fb.auth(fbApp);
      db = fb.firestore(fbApp);
      try {
        db.settings({ experimentalAutoDetectLongPolling: true, merge: true });
      } catch (_e) {}
      if (fb.auth && fb.auth.Auth && fb.auth.Auth.Persistence) {
        fbAuth.setPersistence(fb.auth.Auth.Persistence.SESSION).catch(() => {});
      }
      return true;
    } catch (err) {
      console.warn("[GDG_CLOUD] Firebase init warning:", err && err.message ? err.message : err);
      return false;
    }
  }

  function toRulePose(pose) {
    if (pose === "walk1" || pose === "walkA") return "walkA";
    if (pose === "walk2" || pose === "walkB") return "walkB";
    if (pose === "hello") return "hello";
    if (pose === "hooray") return "hooray";
    if (pose === "sit") return "sit";
    if (pose === "dance") return "dance";
    return "stand";
  }

  function fromRulePose(pose) {
    if (pose === "walkA") return "walk1";
    if (pose === "walkB") return "walk2";
    if (pose === "hello" || pose === "hooray" || pose === "sit" || pose === "dance") return pose;
    return "stand";
  }

  function extractSliceValue(state, sliceId) {
    if (!state) return null;
    if (sliceId === "meta") {
      return {
        accessControl: state.accessControl || { hrKeepTrackReadOnly: false, prSheetReadOnly: false },
        personalNotes: state.personalNotes || {},
        officeMoods: state.officeMoods || {},
        userPrefs: state.userPrefs || {},
        gameLeaderboard: state.gameLeaderboard || {},
        adminLinks: state.adminLinks || {},
      };
    }
    if (sliceId === "people" && Array.isArray(state.people)) {
      return state.people.map((p) => {
        const c = Object.assign({}, p);
        delete c.passwordHash;
        return c;
      });
    }
    if (sliceId === "notifications" && Array.isArray(state.notifications)) {
      return state.notifications.filter((n) => !String((n && n.id) || "").startsWith("nt-chat-"));
    }
    return state[sliceId];
  }

  function resolvePeopleWaiters() {
    const list = peopleWaiters.slice();
    peopleWaiters = [];
    list.forEach((fn) => {
      try {
        fn(true);
      } catch (_e) {}
    });
  }

  function waitForPeopleReady(timeoutMs) {
    if (peopleSliceLoaded) return Promise.resolve(true);
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(peopleSliceLoaded), timeoutMs || 5000);
      peopleWaiters.push(() => {
        clearTimeout(t);
        resolve(true);
      });
    });
  }

  function writeSliceDoc(sliceId, jsonStr, updatedBy) {
    if (!isReady || !db || !authUid) return;
    if (typeof jsonStr !== "string" || jsonStr.length < 2 || jsonStr.length > 745000) return;
    const safeBy = String(updatedBy || "system").trim().slice(0, 40) || "system";
    db.collection("op_slices")
      .doc(sliceId)
      .set({
        sliceId,
        json: jsonStr,
        updatedAt: Date.now(),
        updatedBy: safeBy,
        clientId: CLIENT_ID.slice(0, 64),
      })
      .catch((err) => {
        console.warn("[GDG_CLOUD] writeSliceDoc warning:", sliceId, err && err.message ? err.message : err);
      });
  }

  function pushState(state, meId, forceAll) {
    if (!state) return;
    if (!isReady || !authUid || !initialSlicesLoaded) {
      pendingPushArgs = { state, meId, forceAll: Boolean(forceAll) };
      return;
    }
    SLICE_IDS.forEach((sliceId) => {
      const val = extractSliceValue(state, sliceId);
      if (val === undefined) return;
      const jsonStr = JSON.stringify(val);
      if (!forceAll && lastSyncedJson[sliceId] === jsonStr) return;
      lastSyncedJson[sliceId] = jsonStr;
      writeSliceDoc(sliceId, jsonStr, meId || "system");
    });
  }

  function flushPresenceNow() {
    if (presenceThrottleTimer) {
      clearTimeout(presenceThrottleTimer);
      presenceThrottleTimer = null;
    }
    if (!isReady || !db || !authUid || !latestLocalPresence) return Promise.resolve();
    const p = latestLocalPresence;
    const personId = String(p.personId || "").trim().slice(0, 40);
    if (!personId) return Promise.resolve();

    lastPresenceFlushAt = Date.now();
    const docBody = {
      personId,
      uid: authUid,
      tabId: CLIENT_ID.slice(0, 64),
      online: Boolean(p.online),
      atOwnDesk: p.atOwnDesk !== false,
      gx: Math.max(-5, Math.min(30, Number.isFinite(p.gx) ? Number(p.gx.toFixed(2)) : 5)),
      gy: Math.max(-5, Math.min(30, Number.isFinite(p.gy) ? Number(p.gy.toFixed(2)) : 5)),
      pose: toRulePose(p.pose),
      chatId: String(p.chatId || "").slice(0, 64),
      chatText: String(p.chatText || "").slice(0, 240),
      chatFromName: String(p.chatFromName || "").slice(0, 60),
      chatToId: String(p.chatToId || "").slice(0, 40),
      micOn: Boolean(localMicStream),
      lastSeen: Date.now(),
    };

    return db
      .collection("op_presence")
      .doc(personId)
      .set(docBody)
      .catch((err) => {
        console.warn("[GDG_CLOUD] flushPresence warning:", err && err.message ? err.message : err);
      });
  }

  function publishPresence(payload, immediate) {
    if (!payload || !payload.personId) return;
    const prev = latestLocalPresence || {};
    latestLocalPresence = {
      personId: payload.personId,
      tabId: payload.tabId || prev.tabId || CLIENT_ID,
      online: payload.online !== undefined ? Boolean(payload.online) : true,
      atOwnDesk: payload.atOwnDesk !== undefined ? Boolean(payload.atOwnDesk) : prev.atOwnDesk !== false,
      gx: Number.isFinite(payload.gx) ? payload.gx : Number.isFinite(prev.gx) ? prev.gx : 5,
      gy: Number.isFinite(payload.gy) ? payload.gy : Number.isFinite(prev.gy) ? prev.gy : 5,
      pose: payload.pose || prev.pose || "stand",
      chatId: payload.chatId !== undefined ? payload.chatId : prev.chatId || "",
      chatText: payload.chatText !== undefined ? payload.chatText : prev.chatText || "",
      chatFromName: payload.chatFromName !== undefined ? payload.chatFromName : prev.chatFromName || "",
      chatToId: payload.chatToId !== undefined ? payload.chatToId : prev.chatToId || "",
    };

    const urgent =
      immediate ||
      prev.online !== latestLocalPresence.online ||
      prev.atOwnDesk !== latestLocalPresence.atOwnDesk ||
      prev.chatId !== latestLocalPresence.chatId ||
      prev.pose !== latestLocalPresence.pose;

    const elapsed = Date.now() - lastPresenceFlushAt;
    if (urgent || elapsed >= WALK_STREAM_MS) {
      flushPresenceNow();
    } else if (!presenceThrottleTimer) {
      presenceThrottleTimer = setTimeout(() => {
        flushPresenceNow();
      }, WALK_STREAM_MS - elapsed);
    }
  }

  function markOffline(personId) {
    const pid = personId || (latestLocalPresence && latestLocalPresence.personId);
    if (!pid) return Promise.resolve();
    stopVoiceMic();
    latestLocalPresence = Object.assign({}, latestLocalPresence || {}, {
      personId: pid,
      online: false,
      atOwnDesk: true,
    });
    return flushPresenceNow();
  }

  function getLiveOnlineIds() {
    const now = Date.now();
    const ids = [];
    Object.keys(remotePeers).forEach((pid) => {
      const rec = remotePeers[pid];
      if (rec && rec.online && now - (rec.lastSeen || 0) < PRESENCE_TTL_MS) {
        ids.push(pid);
      }
    });
    return ids;
  }

  function getRemotePeer(personId) {
    const rec = remotePeers[personId];
    if (!rec) return null;
    if (!rec.online || Date.now() - (rec.lastSeen || 0) >= PRESENCE_TTL_MS) return null;
    return rec;
  }

  // ==========================================================================
  // WEBRTC PEER-TO-PEER VOICE ENGINE (`/op_rtc/{signalId}` + Trickle ICE + Beacons)
  // ==========================================================================
  const remoteBeacons = {}; // { speakerTab: { fromTab, fromId, fromName, toId, updatedAt } }
  let micAudioCtx = null;
  let micMeterTimer = null;
  let currentMicLevel = 0;

  function getMyActivePersonId() {
    if (myVoiceInfo && myVoiceInfo.personId) return myVoiceInfo.personId;
    if (latestLocalPresence && latestLocalPresence.personId) return latestLocalPresence.personId;
    if (appHooks && typeof appHooks.getCurrentUserId === "function") {
      const uid = appHooks.getCurrentUserId();
      if (uid && uid !== "seed") return uid;
    }
    return "";
  }

  function startLocalMicMeter(stream) {
    stopLocalMicMeter();
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      micAudioCtx = new AC();
      if (micAudioCtx.state === "suspended") {
        micAudioCtx.resume().catch(() => {});
      }
      const src = micAudioCtx.createMediaStreamSource(stream);
      const analyser = micAudioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);
      micMeterTimer = setInterval(() => {
        analyser.getByteFrequencyData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
        const avg = sum / dataArr.length;
        currentMicLevel = Math.min(100, Math.round(avg * 2.2));
        const meterEl = document.getElementById("md-mic-meter-fill");
        if (meterEl) {
          meterEl.style.height = `${Math.max(18, currentMicLevel)}%`;
        }
      }, 100);
    } catch (_e) {}
  }

  function stopLocalMicMeter() {
    if (micMeterTimer) {
      clearInterval(micMeterTimer);
      micMeterTimer = null;
    }
    currentMicLevel = 0;
    if (micAudioCtx) {
      try {
        micAudioCtx.close();
      } catch (_e) {}
      micAudioCtx = null;
    }
  }

  function waitInitialIce(pc, timeoutMs) {
    if (pc.iceGatheringState === "complete") return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        pc.removeEventListener("icegatheringstatechange", onChg);
        clearTimeout(timer);
        resolve();
      };
      const onChg = () => {
        if (pc.iceGatheringState === "complete") done();
      };
      const timer = setTimeout(done, timeoutMs || 650);
      pc.addEventListener("icegatheringstatechange", onChg);
    });
  }

  function writeRtcDoc(sigId, toTab, toId, kind, sdpStr, candidatesArr) {
    if (!isReady || !db || !authUid || !sigId || !toTab) return Promise.resolve();
    const safeId = String(sigId).slice(0, 138);
    const fromId = (getMyActivePersonId() || "member").slice(0, 40);
    const fromName = String(
      myVoiceInfo.name || (latestLocalPresence && latestLocalPresence.chatFromName) || fromId
    ).slice(0, 60);
    const candStr = JSON.stringify(candidatesArr || []).slice(0, 29500);
    return db
      .collection("op_rtc")
      .doc(safeId)
      .set({
        signalId: safeId,
        uid: authUid,
        fromTab: CLIENT_ID.slice(0, 64),
        fromId,
        fromName,
        toTab: String(toTab).slice(0, 64),
        toId: String(toId || "").slice(0, 40),
        kind,
        sdp: String(sdpStr || "").slice(0, 29500),
        candidatesJson: candStr,
        updatedAt: Date.now(),
      })
      .catch((err) => {
        console.warn("[GDG_CLOUD] writeRtcDoc warning:", kind, err && err.message ? err.message : err);
      });
  }

  function writeRtcSignal(toTab, toId, kind, sdpStr, candidatesArr) {
    const sigId = `${CLIENT_ID}_${toTab}`.slice(0, 138);
    return writeRtcDoc(sigId, toTab, toId, kind, sdpStr, candidatesArr);
  }

  function publishSpeakerBeacon() {
    if (!localMicStream || !isReady || !db || !authUid) return Promise.resolve();
    const beaconId = `spk_${CLIENT_ID}`.slice(0, 138);
    return writeRtcDoc(beaconId, "*", micTargetPersonId || "", "beacon", "", []);
  }

  function deleteSpeakerBeacon() {
    if (!isReady || !db || !authUid) return Promise.resolve();
    const beaconId = `spk_${CLIENT_ID}`.slice(0, 138);
    return db
      .collection("op_rtc")
      .doc(beaconId)
      .delete()
      .catch(() => {});
  }

  function cleanupPeerConn(remoteTab) {
    const entry = peerConns[remoteTab];
    if (!entry) return;
    delete peerConns[remoteTab];
    if (entry.candFlushTimer) clearTimeout(entry.candFlushTimer);
    try {
      if (entry.pc) entry.pc.close();
    } catch (_e) {}
    try {
      if (entry.audioEl && entry.audioEl.parentNode) {
        entry.audioEl.srcObject = null;
        entry.audioEl.parentNode.removeChild(entry.audioEl);
      }
    } catch (_e) {}
    notifyVoiceUi();
  }

  function attachRemoteAudio(remoteTab, fromId, fromName, stream) {
    const entry = peerConns[remoteTab];
    if (!entry) return;
    if (!entry.audioEl) {
      const el = document.createElement("audio");
      el.autoplay = true;
      el.playsInline = true;
      el.volume = 1.0;
      el.style.display = "none";
      document.body.appendChild(el);
      entry.audioEl = el;
    }
    if (entry.audioEl.srcObject !== stream) {
      entry.audioEl.srcObject = stream;
    }
    const playPromise = entry.audioEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        if (!blockedAudioEls.includes(entry.audioEl)) {
          blockedAudioEls.push(entry.audioEl);
        }
        notifyVoiceUi(fromName || fromId);
      });
    }
    notifyVoiceUi();
  }

  function unlockBlockedAudio() {
    if (micAudioCtx && micAudioCtx.state === "suspended") {
      micAudioCtx.resume().catch(() => {});
    }
    const retryList = blockedAudioEls.splice(0, blockedAudioEls.length);
    retryList.forEach((el) => {
      try {
        const p = el.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (!blockedAudioEls.includes(el)) blockedAudioEls.push(el);
          });
        }
      } catch (_e) {}
    });
    notifyVoiceUi();
  }

  async function applyRemoteCandidates(entry, candidatesJsonStr) {
    if (!entry || !entry.pc || !entry.pc.remoteDescription || !candidatesJsonStr) return;
    try {
      const list = JSON.parse(candidatesJsonStr);
      if (!Array.isArray(list)) return;
      for (const c of list) {
        if (!c || !c.candidate) continue;
        if (entry.addedCandidates.has(c.candidate)) continue;
        entry.addedCandidates.add(c.candidate);
        await entry.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
    } catch (_e) {}
  }

  function bindTrickleIceOut(entry, toTab, toId, kind) {
    entry.pc.onicecandidate = (ev) => {
      if (!ev || !ev.candidate) return;
      entry.localCandidates.push(ev.candidate.toJSON ? ev.candidate.toJSON() : {
        candidate: ev.candidate.candidate,
        sdpMid: ev.candidate.sdpMid,
        sdpMLineIndex: ev.candidate.sdpMLineIndex,
      });
      if (entry.candFlushTimer) clearTimeout(entry.candFlushTimer);
      entry.candFlushTimer = setTimeout(() => {
        if (!peerConns[toTab] || !entry.pc.localDescription) return;
        writeRtcSignal(toTab, toId, kind, entry.pc.localDescription.sdp, entry.localCandidates);
      }, 120);
    };
  }

  async function callPeerTab(peer) {
    if (!localMicStream || !peer || !peer.tabId || peer.tabId === CLIENT_ID) return;
    if (typeof RTCPeerConnection === "undefined") return;
    const existing = peerConns[peer.tabId];
    if (
      existing &&
      existing.pc &&
      (existing.pc.connectionState === "connected" || existing.pc.connectionState === "connecting")
    ) {
      return;
    }
    if (existing && Date.now() - (existing.lastOfferTs || 0) < 3500) return;

    cleanupPeerConn(peer.tabId);
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry = {
      pc,
      role: "caller",
      remotePersonId: peer.personId || "",
      remoteName: peer.chatFromName || peer.personId || "Đồng đội",
      audioEl: null,
      lastOfferTs: Date.now(),
      localCandidates: [],
      addedCandidates: new Set(),
      pendingRemoteCandidatesJson: "[]",
      candFlushTimer: null,
    };
    peerConns[peer.tabId] = entry;

    localMicStream.getTracks().forEach((tr) => pc.addTrack(tr, localMicStream));
    bindTrickleIceOut(entry, peer.tabId, entry.remotePersonId, "offer");

    pc.ontrack = (ev) => {
      const stream = (ev.streams && ev.streams[0]) || new MediaStream([ev.track]);
      attachRemoteAudio(peer.tabId, entry.remotePersonId, entry.remoteName, stream);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        cleanupPeerConn(peer.tabId);
      } else {
        notifyVoiceUi();
      }
    };

    try {
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);
      await waitInitialIce(pc, 550);
      if (pc.localDescription && pc.localDescription.sdp) {
        await writeRtcSignal(
          peer.tabId,
          entry.remotePersonId,
          "offer",
          pc.localDescription.sdp,
          entry.localCandidates
        );
      }
    } catch (err) {
      console.warn("[GDG_CLOUD] callPeerTab warning:", err && err.message ? err.message : err);
      cleanupPeerConn(peer.tabId);
    }
  }

  function syncVoiceMeshConnections() {
    if (!localMicStream) return;
    const now = Date.now();
    Object.values(remotePeers).forEach((peer) => {
      if (!peer || !peer.online || !peer.tabId || peer.tabId === CLIENT_ID) return;
      if (now - (peer.lastSeen || 0) >= PRESENCE_TTL_MS) return;
      if (micTargetPersonId && peer.personId !== micTargetPersonId) {
        if (peerConns[peer.tabId] && peerConns[peer.tabId].role === "caller") {
          writeRtcSignal(peer.tabId, peer.personId, "hangup", "", []);
          cleanupPeerConn(peer.tabId);
        }
        return;
      }
      callPeerTab(peer);
    });
  }

  async function handleIncomingRtcDoc(docId, data) {
    if (!data || !data.fromTab || data.fromTab === CLIENT_ID) return;
    const ageMs = Date.now() - (Number(data.updatedAt) || 0);
    if (ageMs > 60000) return;

    // 1. Speaker Beacon (`toTab === "*"`) -> Any listening tab (even another device on same account!) requests audio stream!
    if (data.kind === "beacon") {
      remoteBeacons[data.fromTab] = data;
      notifyVoiceUi();
      const myPid = getMyActivePersonId();
      const intendedForMe = !data.toId || (myPid && (data.toId === myPid || data.fromId === myPid));
      if (!intendedForMe) return;

      const cur = peerConns[data.fromTab];
      if (
        cur &&
        cur.pc &&
        (cur.pc.connectionState === "connected" || cur.pc.connectionState === "connecting")
      ) {
        return;
      }
      if (!cur || Date.now() - (cur.lastReqTs || 0) > 4000) {
        if (cur) cur.lastReqTs = Date.now();
        const reqId = `req_${CLIENT_ID}_${data.fromTab}`.slice(0, 138);
        writeRtcDoc(reqId, data.fromTab, data.fromId || "", "request", "", []);
      }
      return;
    }

    if (data.toTab !== CLIENT_ID) return;

    // 2. Listener Request -> Speaker immediately calls that exact tabId!
    if (data.kind === "request") {
      if (!localMicStream) return;
      if (
        micTargetPersonId &&
        data.fromId !== micTargetPersonId &&
        data.fromId !== getMyActivePersonId()
      ) {
        return;
      }
      callPeerTab({
        tabId: data.fromTab,
        personId: data.fromId || "",
        chatFromName: data.fromName || data.fromId || "Đồng đội",
      });
      return;
    }

    if (data.kind === "hangup") {
      cleanupPeerConn(data.fromTab);
      return;
    }

    // 3. Answer + Trickle ICE updates
    if (data.kind === "answer") {
      const entry = peerConns[data.fromTab];
      if (!entry || !entry.pc) return;
      if (entry.pc.signalingState === "have-local-offer" && data.sdp) {
        try {
          await entry.pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
          notifyVoiceUi();
        } catch (err) {
          console.warn("[GDG_CLOUD] setRemoteDescription(answer) warning:", err && err.message ? err.message : err);
        }
      }
      await applyRemoteCandidates(entry, data.candidatesJson);
      return;
    }

    // 4. Offer + Trickle ICE updates
    if (data.kind === "offer" && data.sdp && typeof RTCPeerConnection !== "undefined") {
      const existing = peerConns[data.fromTab];
      // If same offer SDP is just trickling additional ICE candidates, apply them without tearing down PC!
      if (existing && existing.role === "callee" && existing.remoteOfferSdp === data.sdp) {
        await applyRemoteCandidates(existing, data.candidatesJson);
        return;
      }

      cleanupPeerConn(data.fromTab);
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry = {
        pc,
        role: "callee",
        remoteOfferSdp: data.sdp,
        remotePersonId: data.fromId || "",
        remoteName: data.fromName || data.fromId || "Đồng đội",
        audioEl: null,
        lastOfferTs: Date.now(),
        localCandidates: [],
        addedCandidates: new Set(),
        candFlushTimer: null,
      };
      peerConns[data.fromTab] = entry;

      if (localMicStream && (!micTargetPersonId || micTargetPersonId === data.fromId)) {
        localMicStream.getTracks().forEach((tr) => pc.addTrack(tr, localMicStream));
      }
      bindTrickleIceOut(entry, data.fromTab, entry.remotePersonId, "answer");

      pc.ontrack = (ev) => {
        const stream = (ev.streams && ev.streams[0]) || new MediaStream([ev.track]);
        attachRemoteAudio(data.fromTab, entry.remotePersonId, entry.remoteName, stream);
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          cleanupPeerConn(data.fromTab);
        } else {
          notifyVoiceUi();
        }
      };

      try {
        await pc.setRemoteDescription({ type: "offer", sdp: data.sdp });
        await applyRemoteCandidates(entry, data.candidatesJson);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitInitialIce(pc, 550);
        if (pc.localDescription && pc.localDescription.sdp) {
          await writeRtcSignal(
            data.fromTab,
            entry.remotePersonId,
            "answer",
            pc.localDescription.sdp,
            entry.localCandidates
          );
        }
      } catch (err) {
        console.warn("[GDG_CLOUD] handle offer warning:", err && err.message ? err.message : err);
        cleanupPeerConn(data.fromTab);
      }
    }
  }

  async function toggleVoiceMic(personId, displayName, targetPersonId) {
    myVoiceInfo = { personId: personId || "", name: displayName || "" };
    const nextTarget = targetPersonId || "";

    if (localMicStream && micTargetPersonId === nextTarget) {
      stopVoiceMic();
      return { ok: true, active: false };
    }

    if (localMicStream) {
      micTargetPersonId = nextTarget;
      publishSpeakerBeacon();
      syncVoiceMeshConnections();
      flushPresenceNow();
      notifyVoiceUi();
      return { ok: true, active: true, targetId: micTargetPersonId };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, message: "Trình duyệt này chưa hỗ trợ mở Micro." };
    }

    try {
      localMicStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      micTargetPersonId = nextTarget;
      startLocalMicMeter(localMicStream);
      unlockBlockedAudio();
      await flushPresenceNow();
      await publishSpeakerBeacon();
      syncVoiceMeshConnections();
      notifyVoiceUi();
      return { ok: true, active: true, targetId: micTargetPersonId };
    } catch (_err) {
      return { ok: false, message: "Chưa cấp quyền Micro trên trình duyệt (hãy bấm Cho phép / Allow Micro ở thanh địa chỉ)." };
    }
  }

  function stopVoiceMic() {
    stopLocalMicMeter();
    if (localMicStream) {
      localMicStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (_e) {}
      });
      localMicStream = null;
    }
    micTargetPersonId = "";
    deleteSpeakerBeacon();
    Object.keys(peerConns).forEach((remoteTab) => {
      const entry = peerConns[remoteTab];
      if (entry && entry.role === "caller") {
        writeRtcSignal(remoteTab, entry.remotePersonId, "hangup", "", []);
        cleanupPeerConn(remoteTab);
      }
    });
    flushPresenceNow();
    notifyVoiceUi();
  }

  function getVoiceState() {
    const activeSpeakers = [];
    const now = Date.now();
    Object.values(remotePeers).forEach((p) => {
      if (p && p.online && p.micOn && now - (p.lastSeen || 0) < PRESENCE_TTL_MS) {
        if (!activeSpeakers.includes(p.personId)) activeSpeakers.push(p.personId);
      }
    });
    Object.values(remoteBeacons).forEach((b) => {
      if (b && b.fromId && now - (Number(b.updatedAt) || 0) < 60000) {
        if (!activeSpeakers.includes(b.fromId)) activeSpeakers.push(b.fromId);
      }
    });
    if (localMicStream && myVoiceInfo.personId && !activeSpeakers.includes(myVoiceInfo.personId)) {
      activeSpeakers.push(myVoiceInfo.personId);
    }
    const liveAudioPeers = Object.values(peerConns).filter(
      (e) => e && e.pc && e.pc.connectionState === "connected"
    ).length;
    return {
      micOn: Boolean(localMicStream),
      micLevel: currentMicLevel,
      targetPersonId: micTargetPersonId,
      connectedPeers: liveAudioPeers,
      needsAudioUnlock: blockedAudioEls.length > 0,
      activeSpeakers,
    };
  }

  function notifyVoiceUi(blockedSpeakerName) {
    if (appHooks && typeof appHooks.onVoiceStateChange === "function") {
      appHooks.onVoiceStateChange(getVoiceState(), blockedSpeakerName || "");
    }
  }

  function registerAppHooks(hooks) {
    appHooks = hooks || null;
  }

  function ingestSliceDocs(docEntries, isFullCollectionSnap) {
    const changedSlices = [];
    docEntries.forEach(({ sliceId, data }) => {
      if (!data || typeof data.json !== "string") return;
      if (!SLICE_IDS.includes(sliceId)) return;
      if (lastSyncedJson[sliceId] === data.json) {
        if (sliceId === "people" && !peopleSliceLoaded) {
          peopleSliceLoaded = true;
          resolvePeopleWaiters();
        }
        return;
      }

      lastSyncedJson[sliceId] = data.json;
      try {
        let parsed = JSON.parse(data.json);
        if (sliceId === "notifications" && Array.isArray(parsed)) {
          parsed = parsed.filter((n) => !String((n && n.id) || "").startsWith("nt-chat-"));
        }
        if (appHooks && typeof appHooks.onRemoteSlice === "function") {
          appHooks.onRemoteSlice(sliceId, parsed, data);
          changedSlices.push(sliceId);
        }
        if (sliceId === "people" && !peopleSliceLoaded) {
          peopleSliceLoaded = true;
          resolvePeopleWaiters();
        }
      } catch (_e) {}
    });

    if (isFullCollectionSnap && !initialSlicesLoaded) {
      initialSlicesLoaded = true;
      if (!peopleSliceLoaded) {
        peopleSliceLoaded = true;
        resolvePeopleWaiters();
      }
      if (pendingPushArgs) {
        const args = pendingPushArgs;
        pendingPushArgs = null;
        pushState(args.state, args.meId, args.forceAll);
      }
    }

    if (changedSlices.length > 0 && appHooks && typeof appHooks.onAfterRemoteBatch === "function") {
      appHooks.onAfterRemoteBatch(changedSlices);
    }
  }

  function ingestPresenceDocs(rawList) {
    const freshChats = [];
    rawList.forEach((raw) => {
      if (!raw || !raw.personId) return;
      const normalized = {
        personId: raw.personId,
        uid: raw.uid || "",
        tabId: raw.tabId || "",
        online: Boolean(raw.online),
        atOwnDesk: raw.atOwnDesk !== false,
        gx: Number.isFinite(raw.gx) ? raw.gx : 5,
        gy: Number.isFinite(raw.gy) ? raw.gy : 5,
        pose: fromRulePose(raw.pose),
        chatId: raw.chatId || "",
        chatText: raw.chatText || "",
        chatFromName: raw.chatFromName || "",
        chatToId: raw.chatToId || "",
        micOn: Boolean(raw.micOn),
        lastSeen: Number(raw.lastSeen) || 0,
      };
      remotePeers[raw.personId] = normalized;

      if (normalized.chatId) {
        if (!initializedChatSnapshot) {
          seenChatIds.add(normalized.chatId);
        } else if (!seenChatIds.has(normalized.chatId)) {
          seenChatIds.add(normalized.chatId);
          if (normalized.tabId !== CLIENT_ID && normalized.chatText) {
            freshChats.push(normalized);
          }
        }
      }
    });
    initializedChatSnapshot = true;

    if (localMicStream) {
      syncVoiceMeshConnections();
    }

    if (appHooks && typeof appHooks.onPresenceSnapshot === "function") {
      appHooks.onPresenceSnapshot(remotePeers, freshChats);
    }
  }

  function teardownListeners() {
    if (unsubSlices) {
      try {
        unsubSlices();
      } catch (_e) {}
      unsubSlices = null;
    }
    if (unsubPresence) {
      try {
        unsubPresence();
      } catch (_e) {}
      unsubPresence = null;
    }
    if (unsubRtc) {
      try {
        unsubRtc();
      } catch (_e) {}
      unsubRtc = null;
    }
  }

  function startRealtimeStreams() {
    if (!db) return;
    teardownListeners();

    db.collection("op_slices")
      .doc("people")
      .get()
      .then((docSnap) => {
        if (docSnap && docSnap.exists) {
          ingestSliceDocs([{ sliceId: "people", data: docSnap.data() }], false);
        }
      })
      .catch(() => {});

    unsubSlices = db.collection("op_slices").onSnapshot(
      (snap) => {
        const entries = snap.docs.map((d) => ({ sliceId: d.id, data: d.data() }));
        ingestSliceDocs(entries, true);
      },
      (err) => {
        console.warn("[GDG_CLOUD] op_slices stream warning:", err && err.message ? err.message : err);
      }
    );

    unsubPresence = db.collection("op_presence").onSnapshot(
      (snap) => {
        const rawList = snap.docs.map((d) => d.data());
        ingestPresenceDocs(rawList);
      },
      (err) => {
        console.warn("[GDG_CLOUD] op_presence stream warning:", err && err.message ? err.message : err);
      }
    );

    unsubRtc = db.collection("op_rtc").onSnapshot(
      (snap) => {
        snap.docChanges().forEach((ch) => {
          const data = ch.doc.data();
          if (ch.type === "removed") {
            if (data && data.kind === "beacon" && data.fromTab) {
              delete remoteBeacons[data.fromTab];
              cleanupPeerConn(data.fromTab);
              notifyVoiceUi();
            }
            return;
          }
          handleIncomingRtcDoc(ch.doc.id, data);
        });
      },
      (err) => {
        console.warn("[GDG_CLOUD] op_rtc stream warning:", err && err.message ? err.message : err);
      }
    );
  }

  async function trySignInSingleSecret(cleanEmail, secret) {
    if (!initFirebaseCore()) return { ok: false, code: "SDK_UNAVAILABLE" };
    try {
      const cred = await fbAuth.signInWithEmailAndPassword(cleanEmail, secret);
      if (cred && cred.user && cred.user.uid) {
        authUid = cred.user.uid;
        authEmail = cleanEmail;
        isReady = true;
        try {
          sessionStorage.setItem(SESSION_AUTH_KEY, JSON.stringify({ email: cleanEmail, uid: authUid }));
        } catch (_e) {}
        startRealtimeStreams();
        await waitForPeopleReady(4500);
        if (appHooks && typeof appHooks.onCloudConnected === "function") {
          appHooks.onCloudConnected();
        }
        return { ok: true, email: cleanEmail, uid: authUid };
      }
    } catch (err) {
      const code = String((err && err.code) || "");
      if (code.includes("too-many-requests")) {
        return { ok: false, code: "TOO_MANY_ATTEMPTS" };
      }
      return { ok: false, code: "INVALID_CREDENTIALS" };
    }
    return { ok: false, code: "INVALID_CREDENTIALS" };
  }

  async function signInMember(email, rawPassword, hashedPassword) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !hashedPassword) return { ok: false, code: "MISSING_INPUT" };

    const first = await trySignInSingleSecret(cleanEmail, hashedPassword);
    if (first.ok || first.code === "TOO_MANY_ATTEMPTS") return first;

    if (rawPassword && rawPassword.length >= 6 && rawPassword !== hashedPassword) {
      const second = await trySignInSingleSecret(cleanEmail, rawPassword);
      if (second.ok) return second;
    }
    return first;
  }

  async function signOutMember(personId) {
    stopVoiceMic();
    Object.keys(peerConns).forEach((k) => cleanupPeerConn(k));
    try {
      await markOffline(personId);
    } catch (_e) {}
    teardownListeners();
    isReady = false;
    initialSlicesLoaded = false;
    peopleSliceLoaded = false;
    authUid = null;
    authEmail = null;
    Object.keys(lastSyncedJson).forEach((k) => delete lastSyncedJson[k]);
    Object.keys(remotePeers).forEach((k) => delete remotePeers[k]);
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    } catch (_e) {}
    if (fbAuth) {
      try {
        await fbAuth.signOut();
      } catch (_e) {}
    }
  }

  async function changeMemberPassword(email, oldRawPw, oldHashedPw, newHashedPw) {
    const cleanEmail = String(email || authEmail || "").trim().toLowerCase();
    if (!cleanEmail || !initFirebaseCore()) {
      return { ok: false, message: "Không xác định được tài khoản." };
    }
    try {
      let cred = null;
      try {
        cred = await fbAuth.signInWithEmailAndPassword(cleanEmail, oldHashedPw);
      } catch (_e) {
        if (oldRawPw && oldRawPw.length >= 6) {
          cred = await fbAuth.signInWithEmailAndPassword(cleanEmail, oldRawPw);
        }
      }
      if (!cred || !cred.user) {
        return { ok: false, message: "Mật khẩu hiện tại không khớp." };
      }
      await cred.user.updatePassword(newHashedPw);
      return { ok: true };
    } catch (_err) {
      return { ok: false, message: "Mật khẩu hiện tại không khớp hoặc phiên cần đăng nhập lại." };
    }
  }

  async function provisionNewMemberAuth(email, hashedPw, displayName) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !hashedPw) return { ok: false };
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_CONFIG.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanEmail,
            password: hashedPw,
            displayName: String(displayName || ""),
            returnSecureToken: false,
          }),
        }
      );
      if (res.ok) return { ok: true, created: true };
      const j = await res.json();
      if (j.error && j.error.message === "EMAIL_EXISTS") return { ok: true, exists: true };
      return { ok: false };
    } catch (_e) {
      return { ok: false };
    }
  }

  const ROOT_OWNER_EMAILS = [
    "thutuat7@gmail.com",
    "thunguyenmh0424@gmail.com",
    "gdgoc.hust@gmail.com",
    "duongninh225@gmail.com",
  ];
  const GOOGLE_REDIRECT_KEY = "gdg_hust_google_redirect_v26";

  async function verifyEmailAllowlisted(cleanEmail) {
    if (!cleanEmail) return false;
    if (ROOT_OWNER_EMAILS.includes(cleanEmail)) return true;
    if (!db) return false;
    try {
      const snap = await db.collection("op_allowlist").doc(cleanEmail).get();
      return Boolean(snap && snap.exists && snap.data() && snap.data().active === true);
    } catch (_e) {
      return false;
    }
  }

  async function finalizeVerifiedUserSession(user) {
    const cleanEmail = String((user && user.email) || "").trim().toLowerCase();
    if (!user || !user.uid || !cleanEmail) {
      return { ok: false, code: "NO_EMAIL" };
    }
    const allowed = await verifyEmailAllowlisted(cleanEmail);
    if (!allowed) {
      try {
        await fbAuth.signOut();
      } catch (_e) {}
      return { ok: false, code: "NOT_ALLOWLISTED", email: cleanEmail };
    }

    authUid = user.uid;
    authEmail = cleanEmail;
    isReady = true;
    try {
      sessionStorage.setItem(SESSION_AUTH_KEY, JSON.stringify({ email: cleanEmail, uid: authUid }));
    } catch (_e) {}
    startRealtimeStreams();
    await waitForPeopleReady(4500);
    if (appHooks && typeof appHooks.onCloudConnected === "function") {
      appHooks.onCloudConnected();
    }
    return { ok: true, email: cleanEmail, uid: authUid };
  }

  async function signInWithGoogle() {
    if (!initFirebaseCore() || !fbAuth || !window.firebase.auth.GoogleAuthProvider) {
      return { ok: false, code: "SDK_UNAVAILABLE" };
    }
    const provider = new window.firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    try {
      const cred = await fbAuth.signInWithPopup(provider);
      if (cred && cred.user) {
        return await finalizeVerifiedUserSession(cred.user);
      }
      return { ok: false, code: "CANCELLED" };
    } catch (err) {
      const code = String((err && err.code) || "");
      if (code === "auth/popup-blocked") {
        try {
          sessionStorage.setItem(GOOGLE_REDIRECT_KEY, "1");
        } catch (_e) {}
        await fbAuth.signInWithRedirect(provider);
        return { ok: false, code: "REDIRECTING" };
      }
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return { ok: false, code: "CANCELLED" };
      }
      console.warn("[GDG_CLOUD] Google Sign-In warning:", code, err && err.message ? err.message : err);
      return { ok: false, code: code || "GOOGLE_AUTH_ERROR" };
    }
  }

  async function syncMemberAllowlist(person, previousEmail) {
    if (!isReady || !db || !authUid || !person || !person.id) return;
    const cleanEmail = String(person.email || "").trim().toLowerCase();
    const prevClean = String(previousEmail || "").trim().toLowerCase();

    if (prevClean && prevClean !== cleanEmail && !ROOT_OWNER_EMAILS.includes(prevClean)) {
      try {
        await db.collection("op_allowlist").doc(prevClean).delete();
      } catch (_e) {}
    }

    if (cleanEmail && cleanEmail.includes("@") && cleanEmail.length >= 5 && cleanEmail.length <= 120) {
      try {
        await db.collection("op_allowlist").doc(cleanEmail).set({
          email: cleanEmail,
          personId: String(person.id).slice(0, 40),
          role: person.role === "admin" ? "admin" : "member",
          active: Boolean(person.active),
          updatedAt: Date.now(),
        });
      } catch (err) {
        console.warn("[GDG_CLOUD] syncMemberAllowlist warning:", err && err.message ? err.message : err);
      }
    }
  }

  async function syncAllAllowlist(peopleList) {
    if (!isReady || !db || !authUid || !Array.isArray(peopleList)) return;
    for (const p of peopleList) {
      if (p && p.id && p.email) {
        await syncMemberAllowlist(p, "");
      }
    }
  }

  async function sendPasswordResetGmail(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) return { ok: false };
    if (initFirebaseCore() && fbAuth) {
      try {
        await fbAuth.sendPasswordResetEmail(cleanEmail);
        return { ok: true };
      } catch (_e) {
        return { ok: false };
      }
    }
    return { ok: false };
  }

  function bootSessionListener() {
    if (!initFirebaseCore() || !fbAuth) return;
    let handledInitial = false;
    fbAuth.onAuthStateChanged(async (user) => {
      if (handledInitial) return;
      handledInitial = true;
      if (!user || !user.uid || !user.email) return;

      const fromRedirect = Boolean(sessionStorage.getItem(GOOGLE_REDIRECT_KEY));
      if (fromRedirect) {
        try {
          sessionStorage.removeItem(GOOGLE_REDIRECT_KEY);
        } catch (_e) {}
      }
      if (!sessionStorage.getItem(SESSION_AUTH_KEY) && !fromRedirect) return;

      const cleanEmail = user.email.toLowerCase();
      const allowed = await verifyEmailAllowlisted(cleanEmail);
      if (!allowed) {
        try {
          await fbAuth.signOut();
        } catch (_e) {}
        if (appHooks && typeof appHooks.onGoogleAuthRejected === "function") {
          appHooks.onGoogleAuthRejected(cleanEmail);
        }
        return;
      }

      authUid = user.uid;
      authEmail = cleanEmail;
      isReady = true;
      try {
        sessionStorage.setItem(SESSION_AUTH_KEY, JSON.stringify({ email: cleanEmail, uid: authUid }));
      } catch (_e) {}
      startRealtimeStreams();
      await waitForPeopleReady(4500);
      if (latestLocalPresence && latestLocalPresence.online) {
        flushPresenceNow();
      }
      if (appHooks && typeof appHooks.onSessionRestored === "function") {
        appHooks.onSessionRestored(authEmail);
      }
    });
  }

  setInterval(() => {
    if (isReady && latestLocalPresence && latestLocalPresence.online) {
      flushPresenceNow();
    }
    if (localMicStream) {
      publishSpeakerBeacon();
      syncVoiceMeshConnections();
    }
    if (appHooks && typeof appHooks.onPresenceSnapshot === "function") {
      appHooks.onPresenceSnapshot(remotePeers, []);
    }
  }, HEARTBEAT_MS);

  window.addEventListener("pagehide", () => {
    stopVoiceMic();
    if (latestLocalPresence && latestLocalPresence.online) {
      markOffline(latestLocalPresence.personId);
    }
  });

  window.GDG_CLOUD = {
    CLIENT_ID,
    registerAppHooks,
    signInWithGoogle,
    signInMember,
    signOutMember,
    changeMemberPassword,
    provisionNewMemberAuth,
    sendPasswordResetGmail,
    syncMemberAllowlist,
    syncAllAllowlist,
    pushState,
    publishPresence,
    markOffline,
    getLiveOnlineIds,
    getRemotePeer,
    toggleVoiceMic,
    stopVoiceMic,
    getVoiceState,
    unlockBlockedAudio,
    getAuthEmail: () => authEmail || "",
    isRootOwnerSession: () => Boolean(authEmail && ROOT_OWNER_EMAILS.includes(authEmail)),
    isConnected: () => isReady,
  };

  bootSessionListener();
})();

// ============================================================================
// GDG-HUST · Operation — WebChannel Cloud Sync + Office Live Room (mic + screen share)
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
  const STUN_SERVERS = [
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

  // Keep background browser tabs online through Chrome timer throttling (5 min TTL)
  const PRESENCE_TTL_MS = 5 * 60 * 1000;
  const HEARTBEAT_MS = 25 * 1000;
  const WALK_STREAM_MS = 90;
  const CHAT_SIGNAL_TTL_MS = 5000;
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
  // Slices whose snapshots wait while someone is editing a sheet (so open editors keep valid rows).
  const DEFER_WHILE_EDITING = new Set(["eventWorkbooks", "hrTracker", "prPartners", "meetings", "events", "tasks", "meta"]);
  // Every slice is written through a 3-way merge transaction with retry, so two people saving at
  // once never overwrite each other (people / clubRoster / notifications used to be last-write-wins).
  const TABLE_SLICES = new Set(SLICE_IDS);
  const tableWrites = new Map();
  const deferredSlices = new Map();

  const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

  function mergeTableChange(base, local, remote) {
    if (sameValue(base, local)) return remote;
    if (sameValue(base, remote) || local === undefined) return local;
    if ([base, local, remote].every(isRecord)) {
      const entries = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
      const merged = [];
      for (const key of entries) {
        const value = mergeTableChange(base[key], local[key], remote[key]);
        if (value !== undefined) merged.push([key, value]);
      }
      return Object.fromEntries(merged);
    }
    if ([base, local, remote].every((rows) => Array.isArray(rows) &&
        rows.every((row) => isRecord(row) && typeof row.id === "string") &&
        new Set(rows.map((row) => row.id)).size === rows.length)) {
      const before = new Map(base.map((row) => [row.id, row]));
      const edits = new Map(local.map((row) => [row.id, row]));
      const current = new Map(remote.map((row) => [row.id, row]));
      const ids = new Set([...remote.map((row) => row.id), ...local.map((row) => row.id)]);
      return Array.from(ids, (id) => mergeTableChange(before.get(id), edits.get(id), current.get(id)))
        .filter((row) => row !== undefined);
    }
    return local;
  }

  function isEditingSheet() {
    return Boolean(appHooks?.isEditingSheet?.());
  }

  function flushDeferredSlices() {
    const editing = isEditingSheet();
    const updates = [];
    for (const [sliceId, data] of deferredSlices) {
      if (tableWrites.has(sliceId) || (editing && DEFER_WHILE_EDITING.has(sliceId))) continue;
      deferredSlices.delete(sliceId);
      updates.push({ sliceId, data });
    }
    if (updates.length) ingestSliceDocs(updates, false);
  }

  function tableDraftKey() {
    return "gdg-table-drafts:" + authUid;
  }

  function saveTableDrafts() {
    try {
      if (!tableWrites.size) {
        localStorage.removeItem(tableDraftKey());
        return;
      }
      const drafts = [...tableWrites].map(([id, { base, json, localJson, updatedBy }]) =>
        [id, { base, json, localJson, updatedBy }]);
      localStorage.setItem(tableDraftKey(), JSON.stringify(drafts));
    } catch (_e) {}
  }

  function restoreTableDrafts() {
    try {
      const drafts = JSON.parse(localStorage.getItem(tableDraftKey()) || "[]");
      for (const [id, draft] of drafts) {
        if (!TABLE_SLICES.has(id) || typeof draft.json !== "string" || tableWrites.has(id)) continue;
        tableWrites.set(id, { ...draft, attempts: 0 });
      }
    } catch (_e) {}
  }

  function queueTableWrite(sliceId, localJson, updatedBy) {
    let pending = tableWrites.get(sliceId);
    if (pending) {
      pending.json = JSON.stringify(mergeTableChange(
        JSON.parse(pending.localJson), JSON.parse(localJson), JSON.parse(pending.json)
      ));
      pending.localJson = localJson;
      pending.updatedBy = updatedBy;
    } else {
      pending = { base: lastSyncedJson[sliceId], json: localJson, localJson, updatedBy, attempts: 0 };
      tableWrites.set(sliceId, pending);
    }
    saveTableDrafts();
    if (!pending.sending && !pending.retry) writePendingTable(sliceId, pending);
  }

  async function writePendingTable(sliceId, pending) {
    if (!authUid || tableWrites.get(sliceId) !== pending) return;
    pending.sending = true;
    const sent = pending.json;
    const doc = db.collection("op_slices").doc(sliceId);
    try {
      const result = await db.runTransaction(async (transaction) => {
        const snap = await transaction.get(doc);
        if (tableWrites.get(sliceId) !== pending) throw new Error("Phiên đồng bộ đã kết thúc");
        const remote = snap.exists ? snap.data().json : undefined;
        const json = pending.base === undefined || remote === undefined ? sent :
          JSON.stringify(mergeTableChange(JSON.parse(pending.base), JSON.parse(sent), JSON.parse(remote)));
        if (json.length > 745000) throw new Error("Bảng vượt dung lượng lưu");
        const data = { sliceId, json, updatedAt: Date.now(),
          updatedBy: String(pending.updatedBy || "system").trim().slice(0, 40) || "system",
          clientId: CLIENT_ID.slice(0, 64) };
        if (json !== remote) transaction.set(doc, data);
        return data;
      });
      if (tableWrites.get(sliceId) !== pending) return;
      pending.attempts = 0;
      if (pending.json !== sent) {
        const next = JSON.stringify(mergeTableChange(JSON.parse(sent), JSON.parse(pending.json), JSON.parse(result.json)));
        pending.base = result.json;
        pending.json = next;
        saveTableDrafts();
        writePendingTable(sliceId, pending);
        return;
      }
      tableWrites.delete(sliceId);
      saveTableDrafts();
      const deferred = deferredSlices.get(sliceId);
      if (!deferred || deferred.updatedAt <= result.updatedAt || deferred.json === sent) {
        if (result.json === pending.localJson) {
          lastSyncedJson[sliceId] = result.json;
          deferredSlices.delete(sliceId);
        } else {
          deferredSlices.set(sliceId, result);
        }
      }
      flushDeferredSlices();
    } catch (error) {
      if (tableWrites.get(sliceId) !== pending) return;
      pending.sending = false;
      appHooks?.onTableSyncError?.(error);
      if (++pending.attempts <= 4) {
        pending.retry = setTimeout(() => {
          pending.retry = null;
          writePendingTable(sliceId, pending);
        }, 1000 * 2 ** (pending.attempts - 1));
      }
    }
  }
  const remotePeers = {};
  const seenChatIds = new Set();
  let initializedChatSnapshot = false;

  let appHooks = null;
  let pendingPushArgs = null;
  let latestLocalPresence = null;
  let presenceThrottleTimer = null;
  let lastPresenceFlushAt = 0;

  // ---------- Office Live Room State ----------
  let localMicStream = null;
  let localCamStream = null; // webcam shown inside my character's face (Daily only)
  let localCamVideo = null;
  let localScreenStream = null;
  let myVoiceInfo = { personId: "", name: "" };
  let liveRoom = null;
  const remoteScreens = {}; // fromTab -> screen beacon doc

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
      const adminLinks = { ...state.adminLinks };
      delete adminLinks.dailyChatLog;
      return {
        accessControl: state.accessControl || { hrKeepTrackReadOnly: false, prSheetReadOnly: false },
        personalNotes: state.personalNotes || {},
        officeMoods: state.officeMoods || {},
        userPrefs: state.userPrefs || {},
        gameLeaderboard: state.gameLeaderboard || {},
        prResources: state.prResources || {},
        adminLinks,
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
      if (TABLE_SLICES.has(sliceId) && !forceAll) {
        const pending = tableWrites.get(sliceId);
        if ((pending?.localJson ?? lastSyncedJson[sliceId]) !== jsonStr) {
          queueTableWrite(sliceId, jsonStr, meId);
        }
        return;
      }
      if (!forceAll && lastSyncedJson[sliceId] === jsonStr) return;
      lastSyncedJson[sliceId] = jsonStr;
      writeSliceDoc(sliceId, jsonStr, meId || "system");
    });
  }

  // reason: "action" (user did something in this tab), "heartbeat" (keep-alive) or "offline".
  function flushPresenceNow(reason) {
    if (presenceThrottleTimer) {
      clearTimeout(presenceThrottleTimer);
      presenceThrottleTimer = null;
    }
    if (!isReady || !db || !authUid || !latestLocalPresence) return Promise.resolve();
    const p = latestLocalPresence;
    const personId = String(p.personId || "").trim().slice(0, 40);
    if (!personId) return Promise.resolve();
    if (isViewingAsOther(personId)) return Promise.resolve();
    // A visible tab that acts takes the doc over; hidden tabs and keep-alives only write while they own it.
    const takesOver = (reason || "action") === "action" && tabIsVisible();
    if (!takesOver && !ownsPresence()) return Promise.resolve();

    lastPresenceFlushAt = Date.now();
    const hasRecentChat = p.chatId && Date.now() - p.chatStartedAt < CHAT_SIGNAL_TTL_MS;
    const docBody = {
      personId,
      uid: authUid,
      tabId: CLIENT_ID.slice(0, 64),
      online: Boolean(p.online),
      atOwnDesk: p.atOwnDesk !== false,
      gx: Math.max(-5, Math.min(30, Number.isFinite(p.gx) ? Number(p.gx.toFixed(2)) : 5)),
      gy: Math.max(-5, Math.min(30, Number.isFinite(p.gy) ? Number(p.gy.toFixed(2)) : 5)),
      pose: toRulePose(p.pose),
      chatId: hasRecentChat ? String(p.chatId || "").slice(0, 64) : "",
      chatText: hasRecentChat ? String(p.chatText || "").slice(0, 240) : "",
      chatFromName: hasRecentChat ? String(p.chatFromName || "").slice(0, 60) : "",
      chatToId: hasRecentChat ? String(p.chatToId || "").slice(0, 40) : "",
      micOn: Boolean(localMicStream),
      camOn: Boolean(localCamStream),
      lastSeen: Date.now(),
    };

    return db
      .collection("op_presence")
      .doc(personId)
      .set(docBody)
      .then(() => {
        selfPresenceDoc = { tabId: docBody.tabId, lastSeen: docBody.lastSeen };
      })
      .catch((err) => {
        console.warn("[GDG_CLOUD] flushPresence warning:", err && err.message ? err.message : err);
      });
  }

  function publishPresence(payload, immediate) {
    if (!payload || !payload.personId) return;
    const prev = latestLocalPresence?.personId === payload.personId ? latestLocalPresence : {};
    latestLocalPresence = {
      personId: payload.personId,
      tabId: payload.tabId || prev.tabId || CLIENT_ID,
      online: payload.online !== undefined ? Boolean(payload.online) : true,
      atOwnDesk: payload.atOwnDesk !== undefined ? Boolean(payload.atOwnDesk) : prev.atOwnDesk !== false,
      gx: Number.isFinite(payload.gx) ? payload.gx : Number.isFinite(prev.gx) ? prev.gx : 5,
      gy: Number.isFinite(payload.gy) ? payload.gy : Number.isFinite(prev.gy) ? prev.gy : 5,
      pose: payload.pose || prev.pose || "stand",
      chatId: payload.chatId !== undefined ? payload.chatId : prev.chatId || "",
      chatStartedAt: payload.chatId && payload.chatId !== prev.chatId ? Date.now() : prev.chatStartedAt || 0,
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

    if (payload.chatId && payload.chatId !== prev.chatId) {
      setTimeout(() => {
        if (latestLocalPresence?.chatId === payload.chatId) flushPresenceNow();
      }, CHAT_SIGNAL_TTL_MS + 25);
    }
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
    leaveLiveRoom();
    latestLocalPresence = Object.assign({}, latestLocalPresence || {}, {
      personId: pid,
      online: false,
      atOwnDesk: true,
      chatId: "",
      chatText: "",
      chatFromName: "",
      chatToId: "",
    });
    return flushPresenceNow("offline"); // only if this tab still owns the doc: closing a spare tab keeps you online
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
  // OFFICE LIVE ROOM — shared mic + screen sharing over WebRTC (js/meeting/live-room.js)
  // Firestore `/op_rtc` carries signaling state (no rule change needed):
  //   sig_{from}_{to}  kind offer|answer · candidatesJson = {s: session, c: [ICE]}
  //   ctl_{from}_{to}  kind request      · candidatesJson = {w: watch screen, r: restartAt}
  //   scr_{from}       kind beacon, toTab "*" · "this tab is sharing its screen"
  // ==========================================================================
  const SCREEN_BEACON_TTL_MS = 70 * 1000;
  const RTC_DOC_MAX_AGE_MS = 2 * 60 * 60 * 1000;
  let micAudioCtx = null;
  let micMeterTimer = null;
  let currentMicLevel = 0;
  let iceCache = null;
  let rtcGcDone = false;

  // The member this browser is really signed in as (not the account an admin is "viewing as").
  function getRealPersonId() {
    if (appHooks && typeof appHooks.getRealUserId === "function") {
      const id = appHooks.getRealUserId();
      if (id) return id;
    }
    return "";
  }

  // Admin "Đổi TK" preview of another member: watch only, never write as them.
  function isViewingAsOther(personId) {
    const real = getRealPersonId();
    return Boolean(real && personId && personId !== real);
  }

  // Several tabs/devices of one member share one presence doc. Only the tab that wrote it last
  // (or any tab once it goes stale) owns it, so a background tab never overwrites the live one.
  let selfPresenceDoc = null; // { tabId, lastSeen } of my own doc as last seen in Firestore

  function ownsPresence() {
    if (!selfPresenceDoc || !selfPresenceDoc.tabId) return true;
    if (selfPresenceDoc.tabId === CLIENT_ID.slice(0, 64)) return true;
    return Date.now() - (selfPresenceDoc.lastSeen || 0) >= PRESENCE_TTL_MS;
  }

  function tabIsVisible() {
    return typeof document === "undefined" || document.visibilityState !== "hidden";
  }

  function getMyActivePersonId() {
    const real = getRealPersonId();
    if (real) return real;
    if (myVoiceInfo && myVoiceInfo.personId) return myVoiceInfo.personId;
    if (latestLocalPresence && latestLocalPresence.personId) return latestLocalPresence.personId;
    if (appHooks && typeof appHooks.getCurrentUserId === "function") {
      const uid = appHooks.getCurrentUserId();
      if (uid && uid !== "seed") return uid;
    }
    return "";
  }

  function readMeta(name) {
    const el = document.querySelector(`meta[name="${name}"]`);
    return el ? String(el.content || "").trim() : "";
  }

  // TURN relays audio/video when two members sit behind strict NATs (4G, campus Wi-Fi).
  // Configure in index.html: `gdg-ice-servers` (JSON array of RTCIceServer) and/or
  // `gdg-turn-credentials-url` (HTTPS endpoint returning an RTCIceServer array).
  async function getIceServers() {
    if (iceCache && Date.now() - iceCache.at < 30 * 60 * 1000) return iceCache.list;
    let list = STUN_SERVERS.slice();
    try {
      const inline = readMeta("gdg-ice-servers");
      if (inline) {
        const parsed = JSON.parse(inline);
        if (Array.isArray(parsed)) list = list.concat(parsed);
      }
    } catch (err) {
      console.warn("[GDG_CLOUD] gdg-ice-servers is not valid JSON:", err && err.message);
    }
    const credUrl = readMeta("gdg-turn-credentials-url");
    if (/^https:\/\//.test(credUrl)) {
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        const res = await fetch(credUrl, ctrl ? { signal: ctrl.signal } : undefined);
        if (timer) clearTimeout(timer);
        const body = await res.json();
        const servers = Array.isArray(body) ? body : body && Array.isArray(body.iceServers) ? body.iceServers : [];
        list = list.concat(servers);
      } catch (err) {
        console.warn("[GDG_CLOUD] TURN credentials fetch failed:", err && err.message ? err.message : err);
      }
    }
    iceCache = { at: Date.now(), list };
    return list;
  }

  function hasTurnConfigured() {
    return Boolean(readMeta("gdg-ice-servers") || readMeta("gdg-turn-credentials-url"));
  }

  function getLiveRoom() {
    if (liveRoom) return liveRoom;
    if (typeof RTCPeerConnection === "undefined" || !window.GDG_LIVE_ROOM) return null;
    liveRoom = window.GDG_LIVE_ROOM.create({
      selfTab: CLIENT_ID,
      getIceServers,
      sendSignal: (toTab, toId, sig) => {
        let cands = Array.isArray(sig.cands) ? sig.cands.slice() : [];
        let candJson = JSON.stringify({ s: sig.session, c: cands });
        while (candJson.length > 29000 && cands.length) {
          cands = cands.slice(1);
          candJson = JSON.stringify({ s: sig.session, c: cands });
        }
        return writeRtcDoc(`sig_${CLIENT_ID}_${toTab}`, toTab, toId, sig.kind, sig.sdp, candJson);
      },
      sendControl: (toTab, toId, ctl) =>
        writeRtcDoc(`ctl_${CLIENT_ID}_${toTab}`, toTab, toId, "request", "",
          JSON.stringify({ w: ctl.watch ? 1 : 0, r: Number(ctl.restartAt) || 0 })),
      onChange: () => notifyVoiceUi(),
    });
    return liveRoom;
  }

  function startLocalMicMeter(stream) {
    stopLocalMicMeter();
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      micAudioCtx = new AC();
      if (micAudioCtx.state === "suspended") micAudioCtx.resume().catch(() => {});
      const src = micAudioCtx.createMediaStreamSource(stream);
      const analyser = micAudioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);
      micMeterTimer = setInterval(() => {
        analyser.getByteFrequencyData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
        currentMicLevel = Math.min(100, Math.round((sum / dataArr.length) * 2.2));
        const meterEl = document.getElementById("md-mic-meter-fill");
        if (meterEl) meterEl.style.height = `${Math.max(18, currentMicLevel)}%`;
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

  function writeRtcDoc(sigId, toTab, toId, kind, sdpStr, candidatesJson) {
    if (!isReady || !db || !authUid || !sigId || !toTab) return Promise.resolve();
    const safeId = String(sigId).slice(0, 138);
    const fromId = (getMyActivePersonId() || "member").slice(0, 40);
    const fromName = String(myVoiceInfo.name || (latestLocalPresence && latestLocalPresence.chatFromName) || fromId).slice(0, 60);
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
        candidatesJson: String(candidatesJson || "[]").slice(0, 29500),
        updatedAt: Date.now(),
      })
      .catch((err) => {
        console.warn("[GDG_CLOUD] writeRtcDoc warning:", kind, err && err.message ? err.message : err);
      });
  }

  function publishScreenBeacon() {
    if (!localScreenStream && !dailyScreenOn) return Promise.resolve();
    return writeRtcDoc(`scr_${CLIENT_ID}`, "*", "", "beacon", "", "[]");
  }

  function deleteScreenBeacon() {
    if (!isReady || !db || !authUid) return Promise.resolve();
    return db.collection("op_rtc").doc(`scr_${CLIENT_ID}`.slice(0, 138)).delete().catch(() => {});
  }

  function collectOldRtcDocs() {
    if (rtcGcDone || !db) return;
    rtcGcDone = true;
    db.collection("op_rtc")
      .where("updatedAt", "<", Date.now() - RTC_DOC_MAX_AGE_MS)
      .limit(150)
      .get()
      .then((snap) => snap.docs.forEach((d) => d.ref.delete().catch(() => {})))
      .catch(() => {});
  }

  function isFreshScreenBeacon(b) {
    return Boolean(b && Date.now() - (Number(b.updatedAt) || 0) < SCREEN_BEACON_TTL_MS);
  }

  function inOfficeNow() {
    return Boolean(isReady && latestLocalPresence && latestLocalPresence.online);
  }

  // ---------- Daily (SFU) backend: used when an admin has set the club's Daily room ----------
  let dailyRoom = null;
  let dailyScreenOn = false;
  const DAILY_URL_RE = /^https:\/\/[a-z0-9-]+\.daily\.co\/[A-Za-z0-9_-]+$/;

  function getDailyRoomUrl() {
    const st = appHooks && typeof appHooks.getState === "function" ? appHooks.getState() : null;
    const url = String((st && st.adminLinks && st.adminLinks.dailyRoomUrl) || "").trim();
    return DAILY_URL_RE.test(url) ? url : "";
  }

  function useDaily() {
    if (dailyRoom && dailyRoom.isFatal()) return false; // Daily refused (account/room): fall back to peer-to-peer
    if (dailyOverFreeLimit()) return false; // free minutes used up: stay free on peer-to-peer
    return Boolean(window.GDG_DAILY_ROOM && window.Daily && getDailyRoomUrl());
  }

  // ---------- Daily free-minute guard ----------
  // Daily bills per participant-minute beyond 10,000 free each calendar month. Every tab
  // adds its own joined minutes (rounded up) to op_usage/{YYYY-MM}_{personId}; all tabs sum
  // the month and stop using Daily before the free allowance runs out.
  const DAILY_FREE_MINUTES = 10000;
  const DAILY_WARN_MINUTES = 8000;
  const DAILY_STOP_MINUTES = 9500; // margin for Daily's own rounding and non-app joins
  const USAGE_TICK_MS = 15000;
  const usageByDoc = {};
  let unsubUsage = null;
  let usageLoaded = false;
  let usageTimer = null;
  let usageLastTick = 0;
  let usagePendingMs = 0;
  let usageSessionOpen = false;
  let usageStreamMonth = "";

  function usageMonth() {
    const d = new Date();
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
  }

  function dailyMinutesThisMonth() {
    const prefix = usageMonth() + "_";
    let testOffset = 0; // this browser only: lets an admin rehearse the limit without spending minutes
    try {
      testOffset = Number(localStorage.getItem("gdg-daily-usage-test")) || 0;
    } catch (_e) {}
    return testOffset + Object.keys(usageByDoc).reduce((sum, id) => (id.startsWith(prefix) ? sum + (usageByDoc[id] || 0) : sum), 0);
  }

  function dailyPaidAllowed() {
    const st = appHooks && typeof appHooks.getState === "function" ? appHooks.getState() : null;
    return Boolean(st && st.adminLinks && st.adminLinks.dailyAllowPaidMonth === usageMonth());
  }

  function dailyOverFreeLimit() {
    return dailyMinutesThisMonth() >= DAILY_STOP_MINUTES && !dailyPaidAllowed();
  }

  function getDailyUsage() {
    const minutes = dailyMinutesThisMonth();
    const paid = dailyPaidAllowed();
    let level = "ok";
    if (minutes >= DAILY_STOP_MINUTES) level = paid ? "paid" : "stopped";
    else if (minutes >= DAILY_WARN_MINUTES) level = "warn";
    return {
      month: usageMonth(),
      minutes,
      free: DAILY_FREE_MINUTES,
      warnAt: DAILY_WARN_MINUTES,
      stopAt: DAILY_STOP_MINUTES,
      level,
      loaded: usageLoaded,
      configured: Boolean(getDailyRoomUrl()),
    };
  }

  function writeUsageMinutes(n) {
    const personId = getMyActivePersonId();
    if (!db || !authUid || !personId || n <= 0) return;
    const month = usageMonth();
    const id = `${month}_${personId}`.slice(0, 80);
    usageByDoc[id] = (usageByDoc[id] || 0) + n; // count locally at once so the limit holds offline too
    db.collection("op_usage")
      .doc(id)
      .set(
        {
          month,
          personId,
          uid: authUid,
          minutes: window.firebase.firestore.FieldValue.increment(n),
          updatedAt: Date.now(),
        },
        { merge: true }
      )
      .catch((err) => console.warn("[GDG_CLOUD] usage write failed:", err && err.message ? err.message : err));
  }

  function usageTick() {
    const now = Date.now();
    if (usageStreamMonth && usageStreamMonth !== usageMonth()) startUsageStream(); // new month: fresh allowance
    const joined = Boolean(dailyRoom && dailyRoom.isJoined());
    if (joined) {
      if (usageLastTick) usagePendingMs += now - usageLastTick;
      if (!usageSessionOpen) {
        usageSessionOpen = true;
        writeUsageMinutes(1); // Daily rounds each join up, so charge the first minute at once
        usagePendingMs = 0;
      }
      const whole = Math.floor(usagePendingMs / 60000);
      if (whole > 0) {
        writeUsageMinutes(whole);
        usagePendingMs -= whole * 60000;
      }
      usageLastTick = now;
      if (dailyOverFreeLimit()) cutOverFromDaily();
    } else {
      usageSessionOpen = false;
      usagePendingMs = 0;
      usageLastTick = 0;
    }
  }

  // Limit reached mid-meeting: leave Daily now; the next mic/screen press uses peer-to-peer.
  function cutOverFromDaily() {
    const hadMic = Boolean(localMicStream);
    if (hadMic) stopVoiceMic();
    if (localCamStream) stopCamera();
    if (dailyScreenOn && dailyRoom) dailyRoom.stopScreen();
    if (dailyRoom) dailyRoom.leave();
    if (appHooks && typeof appHooks.onDailyLimit === "function") appHooks.onDailyLimit(getDailyUsage(), hadMic);
    syncLivePeers();
    notifyVoiceUi();
  }

  function startUsageStream() {
    if (!db) return;
    if (unsubUsage) {
      try {
        unsubUsage();
      } catch (_e) {}
    }
    usageStreamMonth = usageMonth();
    unsubUsage = db
      .collection("op_usage")
      .where("month", "==", usageMonth())
      .onSnapshot(
        (snap) => {
          snap.docs.forEach((d) => {
            const v = Number(d.data().minutes);
            if (Number.isFinite(v)) usageByDoc[d.id] = Math.max(v, d.metadata.hasPendingWrites ? usageByDoc[d.id] || 0 : 0);
          });
          usageLoaded = true;
          notifyVoiceUi();
        },
        (err) => {
          console.warn("[GDG_CLOUD] op_usage stream warning:", err && err.message ? err.message : err);
          unsubUsage = null;
          setTimeout(() => {
            if (!unsubUsage && isReady) startUsageStream(); // e.g. rules still propagating: try again
          }, 30000);
        }
      );
    if (!usageTimer) usageTimer = setInterval(usageTick, USAGE_TICK_MS);
  }

  function getDaily() {
    if (dailyRoom || !useDaily()) return dailyRoom;
    dailyRoom = window.GDG_DAILY_ROOM.create({
      getRoomUrl: getDailyRoomUrl,
      getIdentity: () => ({
        personId: getMyActivePersonId(),
        name: myVoiceInfo.name || (appHooks && appHooks.getCurrentUserName && appHooks.getCurrentUserName()) || "Thành viên",
      }),
      onChange: () => notifyVoiceUi(),
      onFatal: (msg) => {
        console.warn("[GDG_CLOUD] Daily unavailable, using peer-to-peer:", msg);
        syncLivePeers();
        notifyVoiceUi();
      },
      onScreenChange: (on) => {
        dailyScreenOn = Boolean(on);
        if (dailyScreenOn) publishScreenBeacon();
        else deleteScreenBeacon();
        notifyVoiceUi();
      },
    });
    return dailyRoom;
  }

  function syncLivePeers() {
    if (useDaily()) {
      if (liveRoom) liveRoom.setPeers([]); // the peer-to-peer mesh stays idle while Daily carries the meeting
      const live = inOfficeNow() ? getLivePeerList() : [];
      const room = getDaily();
      if (room) room.setOfficeActivity(live.some((p) => p.active), inOfficeNow());
      return;
    }
    const peers = inOfficeNow() ? getLivePeerList() : [];
    // Nobody pays for connections until someone in the office turns the mic or screen on.
    const needRoom = localMicStream || localScreenStream || peers.some((p) => p.active);
    const room = liveRoom || (needRoom ? getLiveRoom() : null);
    if (room) room.setPeers(peers);
  }

  function getLivePeerList() {
    const now = Date.now();
    const myPid = getMyActivePersonId();
    const list = [];
    Object.values(remotePeers).forEach((peer) => {
      if (!peer || !peer.online || !peer.tabId || peer.tabId === CLIENT_ID) return;
      if (peer.personId === myPid) return;
      if (now - (peer.lastSeen || 0) >= PRESENCE_TTL_MS) return;
      list.push({
        tab: peer.tabId,
        personId: peer.personId,
        name: peer.chatFromName || peer.personId,
        active: Boolean(peer.micOn) || Boolean(peer.camOn) || isFreshScreenBeacon(remoteScreens[peer.tabId]),
      });
    });
    return list;
  }

  function parseJsonSafe(str, fallback) {
    try {
      return JSON.parse(str);
    } catch (_e) {
      return fallback;
    }
  }

  function handleIncomingRtcDoc(docId, data) {
    if (!data || !data.fromTab || data.fromTab === CLIENT_ID) return;
    if (data.kind === "beacon") {
      if (String(docId).startsWith("scr_")) {
        remoteScreens[data.fromTab] = data;
        syncLivePeers();
        notifyVoiceUi();
      }
      return;
    }
    if (data.toTab !== CLIENT_ID || useDaily()) return;
    const room = getLiveRoom();
    if (!room) return;
    const meta = { personId: data.fromId || "", name: data.fromName || "" };
    const payload = parseJsonSafe(data.candidatesJson, {});
    if ((data.kind === "offer" || data.kind === "answer") && String(docId).startsWith("sig_")) {
      room.onSignal(data.fromTab, meta, {
        kind: data.kind,
        session: payload && payload.s,
        sdp: data.sdp,
        cands: payload && Array.isArray(payload.c) ? payload.c : [],
      });
    } else if (data.kind === "request" && String(docId).startsWith("ctl_")) {
      room.onControl(data.fromTab, meta, { watch: Boolean(payload && payload.w), restartAt: payload && payload.r });
    }
  }

  function unlockBlockedAudio() {
    if (micAudioCtx && micAudioCtx.state === "suspended") micAudioCtx.resume().catch(() => {});
    if (liveRoom) liveRoom.unlockAudio();
    if (dailyRoom) dailyRoom.unlockAudio();
  }

  function meetingIdentity(personId, displayName) {
    const real = getRealPersonId();
    if (real && personId && real !== personId) {
      const realName = appHooks && typeof appHooks.getRealUserName === "function" ? appHooks.getRealUserName() : "";
      return { personId: real, name: realName || myVoiceInfo.name || "" };
    }
    return { personId: personId || myVoiceInfo.personId || "", name: displayName || myVoiceInfo.name || "" };
  }

  async function toggleVoiceMic(personId, displayName) {
    myVoiceInfo = meetingIdentity(personId, displayName);
    if (localMicStream) {
      stopVoiceMic();
      return { ok: true, active: false };
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, message: "Trình duyệt này chưa hỗ trợ mở Micro (cần HTTPS và Chrome/Edge/Safari mới)." };
    }
    if (!useDaily() && !getLiveRoom()) return { ok: false, message: "Trình duyệt này chưa hỗ trợ gọi thoại WebRTC." };
    try {
      localMicStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
    } catch (err) {
      const name = String((err && err.name) || "");
      if (name === "NotFoundError") return { ok: false, message: "Không tìm thấy Micro trên máy này." };
      if (name === "NotReadableError") return { ok: false, message: "Micro đang bị ứng dụng khác dùng (Zoom, Meet...)." };
      return {
        ok: false,
        message: "Chưa có quyền Micro: bấm biểu tượng bên trái thanh địa chỉ → Micro → Cho phép, rồi bấm Bật mic lại. " +
          "Mac còn cần bật Chrome trong Cài đặt hệ thống → Quyền riêng tư & Bảo mật → Micro.",
      };
    }
    localMicStream.getAudioTracks().forEach((t) => {
      t.onended = () => stopVoiceMic();
    });
    startLocalMicMeter(localMicStream);
    const micTrack = localMicStream.getAudioTracks()[0] || null;
    let sentViaDaily = false;
    if (useDaily()) {
      const res = await getDaily().setMic(micTrack);
      sentViaDaily = res.ok;
      if (!res.ok && useDaily()) {
        stopVoiceMic();
        return res;
      }
    }
    if (!sentViaDaily) {
      const room = getLiveRoom();
      if (!room) {
        stopVoiceMic();
        return { ok: false, message: "Trình duyệt này chưa hỗ trợ gọi thoại WebRTC." };
      }
      room.setMicTrack(micTrack);
    }
    unlockBlockedAudio();
    flushPresenceNow();
    syncLivePeers();
    notifyVoiceUi();
    return { ok: true, active: true };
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
      flushPresenceNow();
    }
    if (liveRoom) liveRoom.setMicTrack(null);
    if (dailyRoom) dailyRoom.setMic(null);
    notifyVoiceUi();
  }

  // ---------- Camera: my face inside my character (sent through Daily only) ----------
  async function toggleCamera(personId, displayName) {
    if (localCamStream) {
      stopCamera();
      return { ok: true, active: false };
    }
    if (!useDaily()) {
      return { ok: false, message: "Camera cần phòng họp Daily đang hoạt động." };
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, message: "Trình duyệt này chưa hỗ trợ camera." };
    }
    myVoiceInfo = meetingIdentity(personId, displayName);
    try {
      localCamStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 240 }, height: { ideal: 240 }, frameRate: { ideal: 15, max: 15 }, facingMode: "user" },
        audio: false,
      });
    } catch (err) {
      localCamStream = null;
      const name = String((err && err.name) || "");
      if (name === "NotFoundError") return { ok: false, message: "Không tìm thấy camera trên máy này." };
      if (name === "NotReadableError") return { ok: false, message: "Camera đang bị ứng dụng khác dùng (Zoom, Meet...)." };
      return {
        ok: false,
        message: "Chưa có quyền Camera: bấm biểu tượng bên trái thanh địa chỉ → Camera → Cho phép, rồi bấm lại. " +
          "Mac còn cần bật Chrome trong Cài đặt hệ thống → Quyền riêng tư & Bảo mật → Camera.",
      };
    }
    const track = localCamStream.getVideoTracks()[0] || null;
    if (track) track.onended = () => stopCamera();
    localCamVideo = document.createElement("video");
    localCamVideo.muted = true;
    localCamVideo.playsInline = true;
    localCamVideo.autoplay = true;
    localCamVideo.srcObject = localCamStream;
    localCamVideo.play().catch(() => {});
    const res = await getDaily().setCam(track);
    if (!res.ok) {
      stopCamera();
      return res;
    }
    flushPresenceNow();
    syncLivePeers();
    notifyVoiceUi();
    return { ok: true, active: true };
  }

  function stopCamera() {
    if (localCamStream) {
      localCamStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (_e) {}
      });
      localCamStream = null;
      flushPresenceNow();
    }
    if (localCamVideo) {
      localCamVideo.srcObject = null;
      localCamVideo = null;
    }
    if (dailyRoom) dailyRoom.setCam(null);
    notifyVoiceUi();
  }

  // The <video> to paint inside this member's face, or null when their camera is off.
  function getCamVideo(personId) {
    if (!personId) return null;
    if (personId === getMyActivePersonId()) {
      return localCamVideo && localCamVideo.readyState >= 2 ? localCamVideo : null;
    }
    return dailyRoom ? dailyRoom.getCamVideo(personId) : null;
  }

  async function startScreenShare(personId, displayName) {
    myVoiceInfo = meetingIdentity(personId, displayName);
    if (localScreenStream || dailyScreenOn) return { ok: true, active: true };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      return { ok: false, message: "Trình duyệt này chưa hỗ trợ chiếu màn hình (hãy dùng Chrome hoặc Edge trên máy tính)." };
    }
    if (useDaily()) {
      const res = await getDaily().startScreen();
      notifyVoiceUi();
      if (res.ok) return { ok: true, active: true };
      if (useDaily()) return res; // otherwise Daily just failed for good: share peer-to-peer below
    }
    if (!getLiveRoom()) return { ok: false, message: "Trình duyệt này chưa hỗ trợ WebRTC." };
    try {
      localScreenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 15, max: 15 } },
        audio: false,
      });
    } catch (err) {
      const name = String((err && err.name) || "");
      if (name === "AbortError") return { ok: false, cancelled: true, message: "" };
      return {
        ok: false,
        message: "Chưa chiếu được màn hình: bạn đã bấm Hủy, hoặc máy chưa cho trình duyệt quay màn hình " +
          "(Mac: Cài đặt hệ thống → Quyền riêng tư & Bảo mật → Ghi màn hình → bật cho Chrome rồi mở lại Chrome).",
      };
    }
    const track = localScreenStream.getVideoTracks()[0] || null;
    if (track) track.onended = () => stopScreenShare();
    getLiveRoom().setScreenTrack(track);
    await publishScreenBeacon();
    syncLivePeers();
    notifyVoiceUi();
    return { ok: true, active: true };
  }

  function stopScreenShare() {
    if (localScreenStream) {
      localScreenStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (_e) {}
      });
      localScreenStream = null;
      deleteScreenBeacon();
    }
    if (liveRoom) liveRoom.setScreenTrack(null);
    if (dailyRoom) dailyRoom.stopScreen();
    notifyVoiceUi();
  }

  // The newest live screen share in the office (mine wins while I am sharing).
  function getScreenShare() {
    if (useDaily() && dailyRoom && dailyRoom.isJoined()) {
      const s = dailyRoom.sharer();
      if (s) {
        return s.isMe
          ? { tab: "local", personId: getMyActivePersonId(), name: myVoiceInfo.name || "Bạn", isMe: true }
          : { tab: s.session, personId: s.personId, name: s.name, isMe: false };
      }
    }
    if (localScreenStream) {
      return { tab: CLIENT_ID, personId: getMyActivePersonId(), name: myVoiceInfo.name || "Bạn", isMe: true };
    }
    const liveTabs = new Set(getLivePeerList().map((p) => p.tab));
    const best = Object.values(remoteScreens)
      .filter((b) => isFreshScreenBeacon(b) && liveTabs.has(b.fromTab))
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0];
    if (!best) return null;
    // On Daily the sharer is known by its Daily session once we are in the room; until then, join first.
    const tab = useDaily() ? "daily-pending" : best.fromTab;
    return { tab, personId: best.fromId, name: best.fromName || best.fromId, isMe: false };
  }

  function watchScreen(tab, on) {
    if (!tab || tab === CLIENT_ID || tab === "local") return;
    if (useDaily()) {
      const room = getDaily();
      if (!room) return;
      if (tab === "daily-pending") {
        if (on) room.join();
        return;
      }
      room.watch(tab, on);
      return;
    }
    const room = getLiveRoom();
    if (!room) return;
    syncLivePeers();
    room.watch(tab, on);
  }

  function getScreenStream(tab) {
    if (useDaily() && dailyRoom) return tab === "daily-pending" ? null : dailyRoom.getScreenStream(tab);
    if (tab === CLIENT_ID) return localScreenStream;
    return liveRoom ? liveRoom.getRemoteVideo(tab) : null;
  }

  function leaveLiveRoom() {
    stopVoiceMic();
    stopCamera();
    stopScreenShare();
    if (liveRoom) liveRoom.setPeers([]);
    if (dailyRoom) dailyRoom.leave();
  }

  function getVoiceState() {
    const activeSpeakers = [];
    const now = Date.now();
    Object.values(remotePeers).forEach((p) => {
      if (p && p.online && p.micOn && now - (p.lastSeen || 0) < PRESENCE_TTL_MS && !activeSpeakers.includes(p.personId)) {
        activeSpeakers.push(p.personId);
      }
    });
    if (localMicStream && myVoiceInfo.personId && !activeSpeakers.includes(myVoiceInfo.personId)) {
      activeSpeakers.push(myVoiceInfo.personId);
    }
    if (useDaily()) {
      const ds = dailyRoom ? dailyRoom.getState() : { connectedPeers: 0, connectingPeers: 0, needsAudioUnlock: false };
      return {
        backend: "daily",
        micOn: Boolean(localMicStream),
        camOn: Boolean(localCamStream),
        camAvailable: true,
        micLevel: currentMicLevel,
        screenOn: dailyScreenOn,
        screen: getScreenShare(),
        connectedPeers: ds.connectedPeers,
        connectingPeers: ds.connectingPeers,
        needsAudioUnlock: ds.needsAudioUnlock,
        speakerMuted: Boolean(ds.speakerMuted),
        joined: Boolean(ds.joined),
        lastError: ds.lastError || "",
        turnConfigured: true,
        activeSpeakers,
        dailyUsage: getDailyUsage(),
      };
    }
    const rs = liveRoom ? liveRoom.getState() : { connectedPeers: 0, needsAudioUnlock: false, peers: [] };
    return {
      backend: "p2p",
      micOn: Boolean(localMicStream),
      camOn: false,
      camAvailable: false,
      micLevel: currentMicLevel,
      screenOn: Boolean(localScreenStream),
      screen: getScreenShare(),
      connectedPeers: rs.connectedPeers,
      connectingPeers: rs.peers.filter((p) => p.connection === "new" || p.connection === "connecting").length,
      needsAudioUnlock: rs.needsAudioUnlock,
      speakerMuted: Boolean(liveRoom && liveRoom.isOutputMuted()),
      turnConfigured: hasTurnConfigured(),
      activeSpeakers,
      dailyUsage: getDailyUsage(),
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
      if (tableWrites.has(sliceId) || (DEFER_WHILE_EDITING.has(sliceId) && isEditingSheet())) {
        deferredSlices.set(sliceId, data);
        return;
      }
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
      for (const [id, draft] of tableWrites) {
        if (!draft.sending && !draft.retry) writePendingTable(id, draft);
      }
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
    const myPid = getRealPersonId() || (latestLocalPresence && latestLocalPresence.personId) || "";
    rawList.forEach((raw) => {
      if (!raw || !raw.personId) return;
      if (myPid && raw.personId === myPid) {
        selfPresenceDoc = { tabId: String(raw.tabId || ""), lastSeen: Number(raw.lastSeen) || 0 };
      }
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
        camOn: Boolean(raw.camOn),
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

    syncLivePeers();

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
    if (unsubUsage) {
      try {
        unsubUsage();
      } catch (_e) {}
      unsubUsage = null;
    }
  }

  function startRealtimeStreams() {
    if (!db) return;
    teardownListeners();
    restoreTableDrafts();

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
        const docs = initialSlicesLoaded ? snap.docChanges().map((change) => change.doc) : snap.docs;
        const entries = docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => ({ sliceId: d.id, data: d.data() }));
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

    collectOldRtcDocs();
    startUsageStream();
    unsubRtc = db.collection("op_rtc").where("toTab", "in", [CLIENT_ID, "*"]).onSnapshot(
      (snap) => {
        snap.docChanges().forEach((ch) => {
          const data = ch.doc.data();
          if (ch.type === "removed") {
            if (data && data.kind === "beacon" && data.fromTab && remoteScreens[data.fromTab]) {
              delete remoteScreens[data.fromTab];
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
    leaveLiveRoom();
    if (liveRoom) {
      liveRoom.destroy();
      liveRoom = null;
    }
    Object.keys(remoteScreens).forEach((k) => delete remoteScreens[k]);
    try {
      await markOffline(personId);
    } catch (_e) {}
    teardownListeners();
    isReady = false;
    initialSlicesLoaded = false;
    peopleSliceLoaded = false;
    authUid = null;
    authEmail = null;
    tableWrites.clear();
    deferredSlices.clear();
    pendingPushArgs = null;
    Object.keys(lastSyncedJson).forEach((k) => delete lastSyncedJson[k]);
    Object.keys(remotePeers).forEach((k) => delete remotePeers[k]);
    latestLocalPresence = null;
    seenChatIds.clear();
    initializedChatSnapshot = false;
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
      flushPresenceNow("heartbeat");
    }
    if (localScreenStream || dailyScreenOn) publishScreenBeacon();
    syncLivePeers();
    if (appHooks && typeof appHooks.onPresenceSnapshot === "function") {
      appHooks.onPresenceSnapshot(remotePeers, []);
    }
  }, HEARTBEAT_MS);

  window.addEventListener("online", () => {
    for (const [id, draft] of tableWrites) {
      if (!draft.sending && !draft.retry) writePendingTable(id, draft);
    }
    if (isReady && latestLocalPresence && latestLocalPresence.online) {
      flushPresenceNow("action");
    }
  });

  // Keep presence fresh immediately when switching back to this tab or window
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isReady && latestLocalPresence && latestLocalPresence.online) {
      flushPresenceNow("action");
    }
  });
  window.addEventListener("focus", () => {
    if (isReady && latestLocalPresence && latestLocalPresence.online) {
      flushPresenceNow("action");
    }
  });

  window.addEventListener("pagehide", () => {
    leaveLiveRoom();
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
    flushDeferredSlices,
    mergeChange: mergeTableChange,
    publishPresence,
    markOffline,
    getLiveOnlineIds,
    getRemotePeer,
    toggleVoiceMic,
    stopVoiceMic,
    getVoiceState,
    unlockBlockedAudio,
    toggleCamera,
    stopCamera,
    getCamVideo,
    startScreenShare,
    stopScreenShare,
    getScreenShare,
    watchScreen,
    getScreenStream,
    setSpeakerMuted: (on) => {
      if (useDaily()) return dailyRoom && dailyRoom.setSpeakerMuted(on);
      return liveRoom && liveRoom.setOutputMuted(on);
    },
    getLiveStats: () => {
      if (useDaily()) return dailyRoom ? dailyRoom.getStats() : Promise.resolve({ mode: "sfu", joined: false, people: [] });
      return liveRoom ? liveRoom.getStats() : Promise.resolve([]);
    },
    getDailyUsage,
    isDailyUrl: (url) => DAILY_URL_RE.test(String(url || "").trim()),
    getAuthEmail: () => authEmail || "",
    isRootOwnerSession: () => Boolean(authEmail && ROOT_OWNER_EMAILS.includes(authEmail)),
    isConnected: () => isReady,
    isViewingAsOther: () => isViewingAsOther((latestLocalPresence && latestLocalPresence.personId) || ""),
  };

  bootSessionListener();
})();

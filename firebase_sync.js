// ============================================================================
// GDG-HUST · Operation (v21) — Real-Time Cloud Sync & Multi-Device Presence
// Powered by Google Firebase (Spark $0/month) · Firestore (asia-southeast1)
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

  const SLICE_IDS = [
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
  const CLIENT_ID = "cl_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);

  let db = null;
  let auth = null;
  let authUid = null;
  let firestoreMod = null;
  let isReady = false;
  let initialSlicesLoaded = false;

  const lastSyncedJson = {};
  const remotePeers = {};
  const seenChatIds = new Set();
  let initializedChatSnapshot = false;

  let appHooks = null;
  let pendingPushArgs = null;
  let latestLocalPresence = null;
  let presenceThrottleTimer = null;
  let lastPresenceFlushAt = 0;

  function toRulePose(pose) {
    if (pose === "walk1" || pose === "walkA") return "walkA";
    if (pose === "walk2" || pose === "walkB") return "walkB";
    if (pose === "hello") return "hello";
    if (pose === "hooray") return "hooray";
    return "stand";
  }

  function fromRulePose(pose) {
    if (pose === "walkA") return "walk1";
    if (pose === "walkB") return "walk2";
    if (pose === "hello" || pose === "hooray") return pose;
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
      };
    }
    return state[sliceId];
  }

  async function writeSliceDoc(sliceId, jsonStr, updatedBy) {
    if (!isReady || !db || !firestoreMod || !authUid) return;
    if (typeof jsonStr !== "string" || jsonStr.length < 2 || jsonStr.length > 745000) return;
    const { doc, setDoc } = firestoreMod;
    const safeBy = String(updatedBy || "system").trim().slice(0, 40) || "system";
    try {
      await setDoc(doc(db, "op_slices", sliceId), {
        sliceId,
        json: jsonStr,
        updatedAt: Date.now(),
        updatedBy: safeBy,
        clientId: CLIENT_ID.slice(0, 64),
      });
    } catch (err) {
      console.warn("[GDG_CLOUD] writeSliceDoc skipped:", sliceId, err && err.message ? err.message : err);
    }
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

  async function flushPresenceNow() {
    if (presenceThrottleTimer) {
      clearTimeout(presenceThrottleTimer);
      presenceThrottleTimer = null;
    }
    if (!isReady || !db || !firestoreMod || !authUid || !latestLocalPresence) return;
    const p = latestLocalPresence;
    const personId = String(p.personId || "").trim().slice(0, 40);
    if (!personId) return;

    lastPresenceFlushAt = Date.now();
    const { doc, setDoc } = firestoreMod;
    const docBody = {
      personId,
      uid: authUid,
      tabId: String(p.tabId || CLIENT_ID).slice(0, 64),
      online: Boolean(p.online),
      atOwnDesk: p.atOwnDesk !== false,
      gx: Math.max(-5, Math.min(30, Number.isFinite(p.gx) ? Number(p.gx.toFixed(2)) : 5)),
      gy: Math.max(-5, Math.min(30, Number.isFinite(p.gy) ? Number(p.gy.toFixed(2)) : 5)),
      pose: toRulePose(p.pose),
      chatId: String(p.chatId || "").slice(0, 64),
      chatText: String(p.chatText || "").slice(0, 240),
      chatFromName: String(p.chatFromName || "").slice(0, 60),
      lastSeen: Date.now(),
    };
    try {
      await setDoc(doc(db, "op_presence", personId), docBody);
    } catch (err) {
      console.warn("[GDG_CLOUD] flushPresence skipped:", err && err.message ? err.message : err);
    }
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
    };

    const urgent =
      immediate ||
      prev.online !== latestLocalPresence.online ||
      prev.atOwnDesk !== latestLocalPresence.atOwnDesk ||
      prev.chatId !== latestLocalPresence.chatId ||
      latestLocalPresence.pose === "hello" ||
      latestLocalPresence.pose === "hooray";

    const elapsed = Date.now() - lastPresenceFlushAt;
    if (urgent || elapsed >= 280) {
      flushPresenceNow();
    } else if (!presenceThrottleTimer) {
      presenceThrottleTimer = setTimeout(() => {
        flushPresenceNow();
      }, 280 - elapsed);
    }
  }

  function markOffline(personId) {
    const pid = personId || (latestLocalPresence && latestLocalPresence.personId);
    if (!pid) return;
    latestLocalPresence = Object.assign({}, latestLocalPresence || {}, {
      personId: pid,
      online: false,
      atOwnDesk: true,
    });
    flushPresenceNow();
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

  function registerAppHooks(hooks) {
    appHooks = hooks || null;
  }

  async function bootFirebase() {
    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js"),
      ]);

      firestoreMod = fsMod;
      const fbApp = appMod.initializeApp(FIREBASE_CONFIG);
      auth = authMod.getAuth(fbApp);
      db = fsMod.getFirestore(fbApp);

      const cred = await authMod.signInAnonymously(auth);
      authUid = cred && cred.user ? cred.user.uid : null;
      authMod.onAuthStateChanged(auth, (u) => {
        if (u && u.uid) authUid = u.uid;
      });

      isReady = Boolean(authUid);
      if (!isReady) return;

      // 1. Subscribe to `/op_slices` for instant cross-device data sync!
      fsMod.onSnapshot(
        fsMod.collection(db, "op_slices"),
        (snap) => {
          const changedSlices = [];
          const existingIds = new Set();

          snap.docs.forEach((d) => {
            existingIds.add(d.id);
          });

          snap.docChanges().forEach((ch) => {
            if (ch.type === "removed") return;
            const data = ch.doc.data();
            if (!data || typeof data.json !== "string") return;
            const sliceId = ch.doc.id;
            if (!SLICE_IDS.includes(sliceId)) return;
            if (lastSyncedJson[sliceId] === data.json) return;

            lastSyncedJson[sliceId] = data.json;
            try {
              const parsed = JSON.parse(data.json);
              if (appHooks && typeof appHooks.onRemoteSlice === "function") {
                appHooks.onRemoteSlice(sliceId, parsed, data);
                changedSlices.push(sliceId);
              }
            } catch (_e) {
              // ignore malformed slice
            }
          });

          if (!initialSlicesLoaded) {
            initialSlicesLoaded = true;
            // Seed any slice not yet present in Firestore from current local state!
            if (appHooks && typeof appHooks.getState === "function") {
              const curState = appHooks.getState();
              const curMeId = (appHooks.getCurrentUserId && appHooks.getCurrentUserId()) || "seed";
              SLICE_IDS.forEach((sliceId) => {
                if (!existingIds.has(sliceId)) {
                  const val = extractSliceValue(curState, sliceId);
                  if (val !== undefined) {
                    const jsonStr = JSON.stringify(val);
                    lastSyncedJson[sliceId] = jsonStr;
                    writeSliceDoc(sliceId, jsonStr, curMeId);
                  }
                }
              });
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
        },
        (err) => {
          console.warn("[GDG_CLOUD] op_slices listener warning:", err && err.message ? err.message : err);
        }
      );

      // 2. Subscribe to `/op_presence` for instant multi-device online avatars, walking & live chat!
      fsMod.onSnapshot(
        fsMod.collection(db, "op_presence"),
        (snap) => {
          const freshChats = [];
          snap.docs.forEach((d) => {
            const raw = d.data();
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

          if (appHooks && typeof appHooks.onPresenceSnapshot === "function") {
            appHooks.onPresenceSnapshot(remotePeers, freshChats);
          }
        },
        (err) => {
          console.warn("[GDG_CLOUD] op_presence listener warning:", err && err.message ? err.message : err);
        }
      );

      // Flush queued local presence immediately upon connect!
      if (latestLocalPresence && latestLocalPresence.online) {
        flushPresenceNow();
      }
      if (appHooks && typeof appHooks.onCloudConnected === "function") {
        appHooks.onCloudConnected();
      }

      // 25s Heartbeat + Stale Peer Sweep
      setInterval(() => {
        if (latestLocalPresence && latestLocalPresence.online) {
          flushPresenceNow();
        }
        if (appHooks && typeof appHooks.onPresenceSnapshot === "function") {
          appHooks.onPresenceSnapshot(remotePeers, []);
        }
      }, HEARTBEAT_MS);
    } catch (err) {
      console.warn("[GDG_CLOUD] Running in local offline mode:", err && err.message ? err.message : err);
    }
  }

  window.addEventListener("pagehide", () => {
    if (latestLocalPresence && latestLocalPresence.online) {
      markOffline(latestLocalPresence.personId);
    }
  });

  window.GDG_CLOUD = {
    CLIENT_ID,
    registerAppHooks,
    pushState,
    publishPresence,
    markOffline,
    getLiveOnlineIds,
    getRemotePeer,
    isConnected: () => isReady,
  };

  bootFirebase();
})();

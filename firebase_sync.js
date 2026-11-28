// ============================================================================
// GDG-HUST · Operation (v23) — Ultra-Low-Latency WebChannel Cloud Sync
// - Uses self-contained bundled Firebase JS SDK (`window.firebase` — 0ms load!)
// - Strict Email/Password Auth (`sign_in_provider == 'password'`, Zero-PII HTML)
// - Sub-100ms WebChannel `onSnapshot` push for instant chat, walking & tasks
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
      // Keep auth strictly scoped to browser session for shared-computer safety & instant F5 reload!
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
    };

    const urgent =
      immediate ||
      prev.online !== latestLocalPresence.online ||
      prev.atOwnDesk !== latestLocalPresence.atOwnDesk ||
      prev.chatId !== latestLocalPresence.chatId ||
      latestLocalPresence.pose === "hello" ||
      latestLocalPresence.pose === "hooray";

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
  }

  function startRealtimeStreams() {
    if (!db) return;
    teardownListeners();

    // Fast-track `people` slice (~3.7 KB) so login resolves in ~100ms without waiting for large slices!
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
      if (!sessionStorage.getItem(SESSION_AUTH_KEY)) return;

      authUid = user.uid;
      authEmail = user.email.toLowerCase();
      isReady = true;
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
    if (appHooks && typeof appHooks.onPresenceSnapshot === "function") {
      appHooks.onPresenceSnapshot(remotePeers, []);
    }
  }, HEARTBEAT_MS);

  window.addEventListener("pagehide", () => {
    if (latestLocalPresence && latestLocalPresence.online) {
      markOffline(latestLocalPresence.personId);
    }
  });

  window.GDG_CLOUD = {
    CLIENT_ID,
    registerAppHooks,
    signInMember,
    signOutMember,
    changeMemberPassword,
    provisionNewMemberAuth,
    sendPasswordResetGmail,
    pushState,
    publishPresence,
    markOffline,
    getLiveOnlineIds,
    getRemotePeer,
    isConnected: () => isReady,
  };

  bootSessionListener();
})();

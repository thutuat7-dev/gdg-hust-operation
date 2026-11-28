// ============================================================================
// GDG-HUST · Operation (v22) — Zero-PII Vault + Real-Time Multi-Device Sync
// - Strictly requires Firebase Email/Password Auth (`sign_in_provider == 'password'`)
// - Zero club member PII in frontend HTML/JS; 10 slices load ONLY after sign-in
// - Dual-mode transport: Official Modular SDK v11.1.0 WebChannel + HTTPS REST fallback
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

  const REST_FS_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;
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
  const CLIENT_ID = "cl_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);

  let sdkAppMod = null;
  let sdkAuthMod = null;
  let sdkFsMod = null;
  let fbApp = null;
  let fbAuth = null;
  let db = null;
  let sdkInitPromise = null;

  let mode = "none"; // 'sdk' | 'rest' | 'none'
  let authUid = null;
  let authEmail = null;
  let restIdToken = null;
  let restRefreshToken = null;
  let isReady = false;
  let initialSlicesLoaded = false;

  let unsubSlices = null;
  let unsubPresence = null;
  let restPollTimer = null;
  let restRefreshTimer = null;
  let initialLoadWaiters = [];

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
    return state[sliceId];
  }

  async function ensureSdkLoaded() {
    if (fbAuth && db) return true;
    if (!sdkInitPromise) {
      sdkInitPromise = (async () => {
        const [appMod, authMod, fsMod] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js"),
          import("https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js"),
        ]);
        sdkAppMod = appMod;
        sdkAuthMod = authMod;
        sdkFsMod = fsMod;
        fbApp = appMod.initializeApp(FIREBASE_CONFIG);
        fbAuth = authMod.getAuth(fbApp);
        db = fsMod.getFirestore(fbApp);
        return true;
      })();
    }
    try {
      return await sdkInitPromise;
    } catch (_err) {
      sdkInitPromise = null;
      return false;
    }
  }

  function resolveInitialWaiters() {
    const waiters = initialLoadWaiters.slice();
    initialLoadWaiters = [];
    waiters.forEach((fn) => {
      try {
        fn(true);
      } catch (_e) {}
    });
  }

  function waitForInitialSlices(timeoutMs) {
    if (initialSlicesLoaded) return Promise.resolve(true);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        resolve(initialSlicesLoaded);
      }, timeoutMs || 8000);
      initialLoadWaiters.push(() => {
        clearTimeout(timer);
        resolve(true);
      });
    });
  }

  async function writeSliceDoc(sliceId, jsonStr, updatedBy) {
    if (!isReady || !authUid) return;
    if (typeof jsonStr !== "string" || jsonStr.length < 2 || jsonStr.length > 745000) return;
    const safeBy = String(updatedBy || "system").trim().slice(0, 40) || "system";
    const now = Date.now();
    const cid = CLIENT_ID.slice(0, 64);

    try {
      if (mode === "sdk" && db && sdkFsMod) {
        const { doc, setDoc } = sdkFsMod;
        await setDoc(doc(db, "op_slices", sliceId), {
          sliceId,
          json: jsonStr,
          updatedAt: now,
          updatedBy: safeBy,
          clientId: cid,
        });
      } else if (mode === "rest" && restIdToken) {
        await fetch(`${REST_FS_BASE}/op_slices/${encodeURIComponent(sliceId)}`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${restIdToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fields: {
              sliceId: { stringValue: sliceId },
              json: { stringValue: jsonStr },
              updatedAt: { integerValue: String(now) },
              updatedBy: { stringValue: safeBy },
              clientId: { stringValue: cid },
            },
          }),
        });
      }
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
    if (!isReady || !authUid || !latestLocalPresence) return;
    const p = latestLocalPresence;
    const personId = String(p.personId || "").trim().slice(0, 40);
    if (!personId) return;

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

    try {
      if (mode === "sdk" && db && sdkFsMod) {
        const { doc, setDoc } = sdkFsMod;
        await setDoc(doc(db, "op_presence", personId), docBody);
      } else if (mode === "rest" && restIdToken) {
        await fetch(`${REST_FS_BASE}/op_presence/${encodeURIComponent(personId)}`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${restIdToken}`,
            "Content-Type": "application/json",
          },
          keepalive: !docBody.online,
          body: JSON.stringify({
            fields: {
              personId: { stringValue: docBody.personId },
              uid: { stringValue: docBody.uid },
              tabId: { stringValue: docBody.tabId },
              online: { booleanValue: docBody.online },
              atOwnDesk: { booleanValue: docBody.atOwnDesk },
              gx: { doubleValue: docBody.gx },
              gy: { doubleValue: docBody.gy },
              pose: { stringValue: docBody.pose },
              chatId: { stringValue: docBody.chatId },
              chatText: { stringValue: docBody.chatText },
              chatFromName: { stringValue: docBody.chatFromName },
              lastSeen: { integerValue: String(docBody.lastSeen) },
            },
          }),
        });
      }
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

  function ingestSliceDocs(docEntries) {
    const changedSlices = [];
    docEntries.forEach(({ sliceId, data }) => {
      if (!data || typeof data.json !== "string") return;
      if (!SLICE_IDS.includes(sliceId)) return;
      if (lastSyncedJson[sliceId] === data.json) return;

      lastSyncedJson[sliceId] = data.json;
      try {
        const parsed = JSON.parse(data.json);
        if (appHooks && typeof appHooks.onRemoteSlice === "function") {
          appHooks.onRemoteSlice(sliceId, parsed, data);
          changedSlices.push(sliceId);
        }
      } catch (_e) {}
    });

    if (!initialSlicesLoaded) {
      initialSlicesLoaded = true;
      resolveInitialWaiters();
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

  function unwrapRestFields(fields) {
    const out = {};
    if (!fields) return out;
    Object.keys(fields).forEach((k) => {
      const f = fields[k];
      if (!f) return;
      if ("stringValue" in f) out[k] = f.stringValue;
      else if ("booleanValue" in f) out[k] = Boolean(f.booleanValue);
      else if ("integerValue" in f) out[k] = Number(f.integerValue);
      else if ("doubleValue" in f) out[k] = Number(f.doubleValue);
    });
    return out;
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
    if (restPollTimer) {
      clearInterval(restPollTimer);
      restPollTimer = null;
    }
    if (restRefreshTimer) {
      clearInterval(restRefreshTimer);
      restRefreshTimer = null;
    }
  }

  function startSdkListeners() {
    teardownListeners();
    unsubSlices = sdkFsMod.onSnapshot(
      sdkFsMod.collection(db, "op_slices"),
      (snap) => {
        const entries = snap.docs.map((d) => ({ sliceId: d.id, data: d.data() }));
        ingestSliceDocs(entries);
      },
      (err) => {
        console.warn("[GDG_CLOUD] op_slices warning:", err && err.message ? err.message : err);
      }
    );

    unsubPresence = sdkFsMod.onSnapshot(
      sdkFsMod.collection(db, "op_presence"),
      (snap) => {
        const rawList = snap.docs.map((d) => d.data());
        ingestPresenceDocs(rawList);
      },
      (err) => {
        console.warn("[GDG_CLOUD] op_presence warning:", err && err.message ? err.message : err);
      }
    );
  }

  async function pollRestOnce() {
    if (!restIdToken) return;
    try {
      const [slRes, prRes] = await Promise.all([
        fetch(`${REST_FS_BASE}/op_slices`, { headers: { Authorization: `Bearer ${restIdToken}` } }),
        fetch(`${REST_FS_BASE}/op_presence`, { headers: { Authorization: `Bearer ${restIdToken}` } }),
      ]);
      if (slRes.ok) {
        const slJson = await slRes.json();
        const docs = (slJson.documents || []).map((d) => ({
          sliceId: d.name.split("/").pop(),
          data: unwrapRestFields(d.fields),
        }));
        ingestSliceDocs(docs);
      }
      if (prRes.ok) {
        const prJson = await prRes.json();
        const list = (prJson.documents || []).map((d) => unwrapRestFields(d.fields));
        ingestPresenceDocs(list);
      }
    } catch (_e) {}
  }

  function startRestListeners() {
    teardownListeners();
    pollRestOnce();
    restPollTimer = setInterval(pollRestOnce, 2500);
    restRefreshTimer = setInterval(async () => {
      if (!restRefreshToken) return;
      try {
        const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE_CONFIG.apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(restRefreshToken)}`,
        });
        if (r.ok) {
          const j = await r.json();
          if (j.id_token) restIdToken = j.id_token;
          if (j.refresh_token) restRefreshToken = j.refresh_token;
        }
      } catch (_e) {}
    }, 50 * 60 * 1000);
  }

  async function trySignInSingleCredential(cleanEmail, secret) {
    const hasSdk = await ensureSdkLoaded();
    if (hasSdk && sdkAuthMod && fbAuth) {
      try {
        const cred = await sdkAuthMod.signInWithEmailAndPassword(fbAuth, cleanEmail, secret);
        if (cred && cred.user && cred.user.uid) {
          mode = "sdk";
          authUid = cred.user.uid;
          authEmail = cleanEmail;
          isReady = true;
          try {
            sessionStorage.setItem(
              SESSION_AUTH_KEY,
              JSON.stringify({ email: cleanEmail, uid: authUid, mode: "sdk" })
            );
          } catch (_e) {}
          startSdkListeners();
          await waitForInitialSlices(8000);
          if (appHooks && typeof appHooks.onCloudConnected === "function") {
            appHooks.onCloudConnected();
          }
          return { ok: true, email: cleanEmail, uid: authUid };
        }
      } catch (err) {
        const code = (err && err.code) || "";
        if (
          code.includes("invalid-credential") ||
          code.includes("wrong-password") ||
          code.includes("user-not-found") ||
          code.includes("invalid-email")
        ) {
          return { ok: false, code: "INVALID_CREDENTIALS" };
        }
        if (code.includes("too-many-requests")) {
          return { ok: false, code: "TOO_MANY_ATTEMPTS" };
        }
        // If network/gstatic failed, fall through to direct HTTPS REST below
      }
    }

    // Direct HTTPS IdentityToolkit fallback
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_CONFIG.apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password: secret,
          returnSecureToken: true,
        }),
      }
    );
    const j = await res.json();
    if (!res.ok || !j.idToken) {
      const msg = (j.error && j.error.message) || "";
      if (msg.includes("TOO_MANY_ATTEMPTS")) return { ok: false, code: "TOO_MANY_ATTEMPTS" };
      return { ok: false, code: "INVALID_CREDENTIALS" };
    }

    mode = "rest";
    authUid = j.localId;
    authEmail = cleanEmail;
    restIdToken = j.idToken;
    restRefreshToken = j.refreshToken;
    isReady = true;
    try {
      sessionStorage.setItem(
        SESSION_AUTH_KEY,
        JSON.stringify({ email: cleanEmail, uid: authUid, refreshToken: restRefreshToken, mode: "rest" })
      );
    } catch (_e) {}
    startRestListeners();
    await waitForInitialSlices(8000);
    if (appHooks && typeof appHooks.onCloudConnected === "function") {
      appHooks.onCloudConnected();
    }
    return { ok: true, email: cleanEmail, uid: authUid };
  }

  async function signInMember(email, rawPassword, hashedPassword) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !hashedPassword) return { ok: false, code: "MISSING_INPUT" };

    // 1. Primary attempt: 64-char salted SHA-256 (all club-provisioned accounts)
    const first = await trySignInSingleCredential(cleanEmail, hashedPassword);
    if (first.ok || first.code === "TOO_MANY_ATTEMPTS") return first;

    // 2. Secondary attempt: raw password (for accounts reset via official Google Gmail link)
    if (rawPassword && rawPassword.length >= 6 && rawPassword !== hashedPassword) {
      const second = await trySignInSingleCredential(cleanEmail, rawPassword);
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
    authUid = null;
    authEmail = null;
    restIdToken = null;
    restRefreshToken = null;
    Object.keys(lastSyncedJson).forEach((k) => delete lastSyncedJson[k]);
    Object.keys(remotePeers).forEach((k) => delete remotePeers[k]);
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    } catch (_e) {}
    if (fbAuth && sdkAuthMod && sdkAuthMod.signOut) {
      try {
        await sdkAuthMod.signOut(fbAuth);
      } catch (_e) {}
    }
  }

  async function changeMemberPassword(email, oldRawPw, oldHashedPw, newHashedPw) {
    const cleanEmail = String(email || authEmail || "").trim().toLowerCase();
    if (!cleanEmail) return { ok: false, message: "Không xác định được email tài khoản." };

    let verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_CONFIG.apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password: oldHashedPw, returnSecureToken: true }),
      }
    );
    if (!verifyRes.ok && oldRawPw && oldRawPw.length >= 6) {
      verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_CONFIG.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, password: oldRawPw, returnSecureToken: true }),
        }
      );
    }
    if (!verifyRes.ok) {
      return { ok: false, message: "Mật khẩu hiện tại không khớp." };
    }
    const verifyJson = await verifyRes.json();

    const updRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${FIREBASE_CONFIG.apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: verifyJson.idToken,
          password: newHashedPw,
          returnSecureToken: true,
        }),
      }
    );
    if (!updRes.ok) {
      return { ok: false, message: "Không thể cập nhật mật khẩu lúc này, vui lòng thử lại." };
    }
    const updJson = await updRes.json();
    if (mode === "rest" && updJson.idToken) {
      restIdToken = updJson.idToken;
      if (updJson.refreshToken) restRefreshToken = updJson.refreshToken;
    }
    return { ok: true };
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
      if (j.error && j.error.message === "EMAIL_EXISTS") {
        return { ok: true, created: false, exists: true };
      }
      return { ok: false };
    } catch (_e) {
      return { ok: false };
    }
  }

  async function sendPasswordResetGmail(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) return { ok: false };
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_CONFIG.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestType: "PASSWORD_RESET",
            email: cleanEmail,
          }),
        }
      );
      return { ok: res.ok };
    } catch (_e) {
      return { ok: false };
    }
  }

  async function tryResumeTabSession() {
    let saved = null;
    try {
      const raw = sessionStorage.getItem(SESSION_AUTH_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_e) {
      saved = null;
    }
    if (!saved || !saved.email) return;

    const hasSdk = await ensureSdkLoaded();
    if (hasSdk && fbAuth && sdkAuthMod) {
      const restoredUser = await new Promise((resolve) => {
        const unsub = sdkAuthMod.onAuthStateChanged(fbAuth, (u) => {
          unsub();
          resolve(u);
        });
      });
      if (restoredUser && restoredUser.uid && restoredUser.email) {
        mode = "sdk";
        authUid = restoredUser.uid;
        authEmail = restoredUser.email.toLowerCase();
        isReady = true;
        startSdkListeners();
        await waitForInitialSlices(8000);
        if (appHooks && typeof appHooks.onSessionRestored === "function") {
          appHooks.onSessionRestored(authEmail);
        }
        return;
      }
    }

    if (saved.refreshToken) {
      try {
        const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE_CONFIG.apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(saved.refreshToken)}`,
        });
        if (r.ok) {
          const j = await r.json();
          if (j.id_token) {
            mode = "rest";
            authUid = j.user_id || saved.uid;
            authEmail = saved.email;
            restIdToken = j.id_token;
            restRefreshToken = j.refresh_token || saved.refreshToken;
            isReady = true;
            startRestListeners();
            await waitForInitialSlices(8000);
            if (appHooks && typeof appHooks.onSessionRestored === "function") {
              appHooks.onSessionRestored(authEmail);
            }
          }
        }
      } catch (_e) {}
    }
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

  tryResumeTabSession();
})();

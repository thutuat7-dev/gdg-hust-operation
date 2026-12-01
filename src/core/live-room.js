// ============================================================================
// GDG-HUST · Office Live Room — WebRTC mesh for shared mic + screen sharing
//
// Transport-agnostic: the caller supplies `sendSignal` / `sendControl` and feeds
// incoming documents back through `onSignal` / `onControl`. Signals are STATE
// (latest description + all candidates per direction), not a message queue, so
// a document that is rewritten or delivered twice is harmless.
//
// - One RTCPeerConnection per remote tab. The tab with the smaller id always
//   makes the offer, so two people turning the mic on together never collide.
// - Each connection is negotiated once with one audio + one video transceiver.
//   Mic on/off and screen sharing only swap tracks (replaceTrack), so no
//   renegotiation is ever needed.
// - The screen is sent only to tabs that asked to watch it.
// ============================================================================
(function () {
  "use strict";

  const CONNECT_TIMEOUT_MS = 15000;
  const HEALTH_TICK_MS = 4000;
  const TRICKLE_DEBOUNCE_MS = 150;
  const SCREEN_MAX_BITRATE = 2500000;
  const BAD_GRACE_MS = 8000; // a 'disconnected' blip usually heals by itself; only rebuild after this
  const SCREEN_MAX_FPS = 15;

  const newSession = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  function create(opts) {
    const selfTab = opts.selfTab;
    const peers = new Map(); // tab -> peer record
    let micTrack = null;
    let screenTrack = null;
    let destroyed = false;
    let outputMuted = false;
    const blockedAudio = new Set();

    const changed = () => {
      try {
        opts.onChange && opts.onChange();
      } catch (_e) {}
    };

    function isOfferer(tab) {
      return selfTab < tab;
    }

    function getPeer(tab) {
      let peer = peers.get(tab);
      if (!peer) {
        peer = {
          tab,
          personId: "",
          name: "",
          active: false,
          present: false,
          pc: null,
          session: "",
          startedAt: 0,
          localCands: [],
          remoteCandsSeen: new Set(),
          pendingRemote: null,
          trickleTimer: null,
          audioEl: null,
          videoStream: null,
          wantsMyScreen: false,
          lastRestartSeen: 0,
          lastRestartAsked: 0,
          badSince: 0,
          waitSince: 0,
          starting: false,
          buildingSession: "",
          queuedCands: null,
          iWatch: false,
        };
        peers.set(tab, peer);
      }
      return peer;
    }

    function senderOf(peer, kind) {
      if (!peer.pc) return null;
      const tr = peer.pc.getTransceivers().find((t) => t.receiver && t.receiver.track && t.receiver.track.kind === kind);
      return tr ? tr.sender : null;
    }

    async function applyTracks(peer) {
      if (!peer.pc) return;
      const audio = senderOf(peer, "audio");
      const video = senderOf(peer, "video");
      try {
        if (audio && audio.track !== micTrack) await audio.replaceTrack(micTrack);
      } catch (_e) {}
      const wantVideo = screenTrack && peer.wantsMyScreen ? screenTrack : null;
      try {
        if (video && video.track !== wantVideo) {
          await video.replaceTrack(wantVideo);
          if (wantVideo) tuneScreenSender(video);
        }
      } catch (_e) {}
    }

    function tuneScreenSender(sender) {
      try {
        const params = sender.getParameters();
        if (!params.encodings || !params.encodings.length) params.encodings = [{}];
        params.encodings[0].maxBitrate = SCREEN_MAX_BITRATE;
        params.encodings[0].maxFramerate = SCREEN_MAX_FPS;
        // Slides and code must stay sharp: drop frames before dropping resolution.
        params.degradationPreference = "maintain-resolution";
        sender.setParameters(params).catch(() => {});
      } catch (_e) {}
    }

    function closePeerConnection(peer) {
      if (peer.trickleTimer) clearTimeout(peer.trickleTimer);
      peer.trickleTimer = null;
      if (peer.pc) {
        try {
          peer.pc.close();
        } catch (_e) {}
      }
      peer.pc = null;
      peer.session = "";
      peer.localCands = [];
      peer.remoteCandsSeen = new Set();
      peer.pendingRemote = null;
      peer.videoStream = null;
      if (peer.audioEl) {
        try {
          peer.audioEl.srcObject = null;
          peer.audioEl.remove();
        } catch (_e) {}
        blockedAudio.delete(peer.audioEl);
        peer.audioEl = null;
      }
    }

    function removePeer(tab) {
      const peer = peers.get(tab);
      if (!peer) return;
      closePeerConnection(peer);
      peers.delete(tab);
      changed();
    }

    function playAudio(el) {
      const p = el.play();
      if (p && typeof p.catch === "function") {
        p.then(() => {
          blockedAudio.delete(el);
          changed();
        }).catch(() => {
          blockedAudio.add(el);
          changed();
        });
      }
    }

    async function buildPeerConnection(peer, session) {
      closePeerConnection(peer);
      const iceServers = await opts.getIceServers();
      if (destroyed) return null;
      const pc = new RTCPeerConnection({ iceServers });
      peer.pc = pc;
      peer.session = session;
      peer.startedAt = Date.now();

      pc.onicecandidate = (ev) => {
        if (!ev.candidate || peer.pc !== pc) return;
        peer.localCands.push(ev.candidate.toJSON());
        clearTimeout(peer.trickleTimer);
        peer.trickleTimer = setTimeout(() => sendDescription(peer, pc), TRICKLE_DEBOUNCE_MS);
      };
      pc.ontrack = (ev) => {
        if (peer.pc !== pc) return;
        const stream = new MediaStream([ev.track]);
        // Leave the jitter buffer adaptive: forcing it to 0 made speech over long-distance
        // links break up into crackle, because late packets had no time to arrive.
        if (ev.track.kind === "audio") {
          if (!peer.audioEl) {
            const el = document.createElement("audio");
            el.autoplay = true;
            el.playsInline = true;
            el.dataset.liveRoomPeer = peer.tab;
            el.style.display = "none";
            el.muted = outputMuted;
            document.body.appendChild(el);
            peer.audioEl = el;
          }
          peer.audioEl.srcObject = stream;
          playAudio(peer.audioEl);
        } else if (ev.track.kind === "video") {
          peer.videoStream = stream;
          ev.track.onunmute = changed;
          ev.track.onmute = changed;
        }
        changed();
      };
      pc.onconnectionstatechange = () => {
        if (peer.pc !== pc) return;
        if (pc.connectionState === "connected") applyTracks(peer);
        changed();
      };
      return pc;
    }

    function sendDescription(peer, pc) {
      if (peer.pc !== pc || !pc.localDescription) return;
      opts.sendSignal(peer.tab, peer.personId, {
        kind: pc.localDescription.type,
        session: peer.session,
        sdp: pc.localDescription.sdp,
        cands: peer.localCands.slice(-40),
      });
    }

    async function startOffer(peer) {
      if (peer.starting) return;
      peer.starting = true;
      const session = newSession();
      let pc;
      try {
        pc = await buildPeerConnection(peer, session);
      } finally {
        peer.starting = false;
      }
      if (!pc) return;
      pc.addTransceiver("audio", { direction: "sendrecv" });
      pc.addTransceiver("video", { direction: "sendrecv" });
      await applyTracks(peer);
      try {
        const offer = await pc.createOffer();
        if (peer.pc !== pc) return;
        await pc.setLocalDescription(offer);
        sendDescription(peer, pc);
      } catch (err) {
        console.warn("[LiveRoom] offer failed:", err && err.message ? err.message : err);
        if (peer.pc === pc) closePeerConnection(peer);
      }
      changed();
    }

    async function addRemoteCandidates(peer, cands) {
      const pc = peer.pc;
      if (!pc || !pc.remoteDescription || !Array.isArray(cands)) return;
      for (const c of cands) {
        if (!c || !c.candidate || peer.remoteCandsSeen.has(c.candidate)) continue;
        peer.remoteCandsSeen.add(c.candidate);
        try {
          await pc.addIceCandidate(c);
        } catch (_e) {}
      }
    }

    async function onSignal(fromTab, meta, sig) {
      if (destroyed || !sig || !sig.session || fromTab === selfTab) return;
      const peer = getPeer(fromTab);
      if (meta) {
        peer.personId = meta.personId || peer.personId;
        peer.name = meta.name || peer.name;
      }
      if (sig.kind === "offer") {
        if (isOfferer(fromTab)) return; // we are the offerer for this pair; ignore stray offers
        if (peer.buildingSession === sig.session) {
          peer.queuedCands = sig.cands; // trickle update arrived while the answer is being built
          return;
        }
        if (peer.session !== sig.session) {
          peer.buildingSession = sig.session;
          let pc;
          try {
            pc = await buildPeerConnection(peer, sig.session);
          } finally {
            if (peer.buildingSession === sig.session) peer.buildingSession = "";
          }
          if (!pc) return;
          try {
            await pc.setRemoteDescription({ type: "offer", sdp: sig.sdp });
            pc.getTransceivers().forEach((t) => {
              try {
                t.direction = "sendrecv";
              } catch (_e) {}
            });
            await applyTracks(peer);
            await addRemoteCandidates(peer, sig.cands);
            if (peer.queuedCands) {
              const queued = peer.queuedCands;
              peer.queuedCands = null;
              await addRemoteCandidates(peer, queued);
            }
            const answer = await pc.createAnswer();
            if (peer.pc !== pc) return;
            await pc.setLocalDescription(answer);
            sendDescription(peer, pc);
          } catch (err) {
            console.warn("[LiveRoom] answer failed:", err && err.message ? err.message : err);
            if (peer.pc === pc) closePeerConnection(peer);
          }
          changed();
          return;
        }
        await addRemoteCandidates(peer, sig.cands);
        return;
      }
      if (sig.kind === "answer") {
        if (!isOfferer(fromTab) || !peer.pc || peer.session !== sig.session) return;
        const pc = peer.pc;
        if (pc.signalingState === "have-local-offer") {
          try {
            await pc.setRemoteDescription({ type: "answer", sdp: sig.sdp });
          } catch (err) {
            console.warn("[LiveRoom] apply answer failed:", err && err.message ? err.message : err);
            return;
          }
        }
        await addRemoteCandidates(peer, sig.cands);
        changed();
      }
    }

    function onControl(fromTab, meta, ctl) {
      if (destroyed || !ctl || fromTab === selfTab) return;
      const peer = getPeer(fromTab);
      if (meta) {
        peer.personId = meta.personId || peer.personId;
        peer.name = meta.name || peer.name;
      }
      const wants = Boolean(ctl.watch);
      if (peer.wantsMyScreen !== wants) {
        peer.wantsMyScreen = wants;
        applyTracks(peer);
        changed();
      }
      const restartAt = Number(ctl.restartAt) || 0;
      if (restartAt > peer.lastRestartSeen) {
        peer.lastRestartSeen = restartAt;
        if (isOfferer(fromTab) && Date.now() - restartAt < 60000 && peer.present) startOffer(peer);
      }
    }

    function sendControl(peer, extra) {
      opts.sendControl(peer.tab, peer.personId, Object.assign({ watch: peer.iWatch, restartAt: peer.lastRestartAsked }, extra || {}));
    }

    function selfActive() {
      return Boolean(micTrack || screenTrack);
    }

    function isHealthy(peer) {
      const st = peer.pc && peer.pc.connectionState;
      return st === "connected";
    }

    // peers: [{ tab, personId, name, active }]
    function setPeers(list) {
      if (destroyed) return;
      const seen = new Set();
      (list || []).forEach((p) => {
        if (!p || !p.tab || p.tab === selfTab) return;
        seen.add(p.tab);
        const peer = getPeer(p.tab);
        peer.personId = p.personId || peer.personId;
        peer.name = p.name || peer.name;
        peer.active = Boolean(p.active);
        peer.present = true;
      });
      Array.from(peers.keys()).forEach((tab) => {
        if (!seen.has(tab)) removePeer(tab);
      });
      healthCheck();
    }

    function healthCheck() {
      if (destroyed) return;
      const now = Date.now();
      peers.forEach((peer) => {
        if (!peer.present) return;
        const needed = selfActive() || peer.active || Boolean(peer.pc);
        if (!needed) return;
        const st = peer.pc ? peer.pc.connectionState : "none";
        if (st === "connected") peer.badSince = 0;
        else if (st === "disconnected" && !peer.badSince) peer.badSince = now;
        const neverConnected = st === "new" || st === "connecting";
        const stuck = neverConnected && now - peer.startedAt > CONNECT_TIMEOUT_MS;
        const broken = st === "failed" || st === "closed" ||
          (st === "disconnected" && peer.badSince && now - peer.badSince > BAD_GRACE_MS);
        if (isOfferer(peer.tab)) {
          if (!peer.pc || broken || stuck) startOffer(peer);
          return;
        }
        // Answerer: give the offerer time, then ask it to start over.
        if (st === "connected") {
          peer.waitSince = 0;
          return;
        }
        if (!peer.waitSince) peer.waitSince = now;
        const waited = now - Math.max(peer.waitSince, peer.pc ? peer.startedAt : 0);
        if ((broken || waited > CONNECT_TIMEOUT_MS) && now - peer.lastRestartAsked > CONNECT_TIMEOUT_MS) {
          peer.lastRestartAsked = now;
          peer.waitSince = now;
          sendControl(peer);
        }
      });
    }

    const healthTimer = setInterval(healthCheck, HEALTH_TICK_MS);

    function setMicTrack(track) {
      micTrack = track || null;
      if (micTrack) {
        try {
          micTrack.contentHint = "speech";
        } catch (_e) {}
      }
      peers.forEach((peer) => applyTracks(peer));
      healthCheck();
      changed();
    }

    function setScreenTrack(track) {
      screenTrack = track || null;
      if (screenTrack) {
        try {
          screenTrack.contentHint = "detail";
        } catch (_e) {}
      }
      peers.forEach((peer) => applyTracks(peer));
      healthCheck();
      changed();
    }

    function watch(tab, on) {
      const peer = peers.get(tab);
      if (!peer) return;
      peer.iWatch = Boolean(on);
      sendControl(peer);
      if (on && !peer.pc && isOfferer(tab)) startOffer(peer);
    }

    function unlockAudio() {
      Array.from(blockedAudio).forEach(playAudio);
    }

    function setOutputMuted(on) {
      outputMuted = Boolean(on);
      peers.forEach((peer) => {
        if (peer.audioEl) peer.audioEl.muted = outputMuted;
      });
      changed();
    }

    // Connection diagnostics: route (direct / relay), round-trip time, loss, bitrate.
    async function getStats() {
      const out = [];
      for (const peer of peers.values()) {
        if (!peer.pc) continue;
        const row = { tab: peer.tab, personId: peer.personId, state: peer.pc.connectionState };
        try {
          const report = await peer.pc.getStats();
          const byId = new Map();
          report.forEach((r) => byId.set(r.id, r));
          report.forEach((r) => {
            if (r.type === "candidate-pair" && r.nominated && r.state === "succeeded") {
              const local = byId.get(r.localCandidateId);
              const remote = byId.get(r.remoteCandidateId);
              row.route = (local && local.candidateType) + "→" + (remote && remote.candidateType);
              row.rttMs = r.currentRoundTripTime ? Math.round(r.currentRoundTripTime * 1000) : null;
            }
            if (r.type === "inbound-rtp") {
              row["in_" + r.kind] = {
                bytes: r.bytesReceived,
                packets: r.packetsReceived,
                lost: r.packetsLost,
                jitterMs: r.jitter ? Math.round(r.jitter * 1000) : 0,
                fps: r.framesPerSecond,
                level: r.audioLevel,
                concealed: r.concealedSamples,
                samples: r.totalSamplesReceived,
              };
            }
            if (r.type === "outbound-rtp") {
              row["out_" + r.kind] = { bytes: r.bytesSent, fps: r.framesPerSecond, limit: r.qualityLimitationReason };
            }
          });
        } catch (_e) {}
        out.push(row);
      }
      return out;
    }

    function getState() {
      const list = [];
      peers.forEach((peer) => {
        list.push({
          tab: peer.tab,
          personId: peer.personId,
          name: peer.name,
          connection: peer.pc ? peer.pc.connectionState : "none",
          hasVideo: Boolean(peer.videoStream && peer.videoStream.getVideoTracks().some((t) => !t.muted && t.readyState === "live")),
          watching: peer.wantsMyScreen,
        });
      });
      return {
        micOn: Boolean(micTrack),
        screenOn: Boolean(screenTrack),
        connectedPeers: list.filter((p) => p.connection === "connected").length,
        needsAudioUnlock: blockedAudio.size > 0,
        peers: list,
      };
    }

    function getRemoteVideo(tab) {
      const peer = peers.get(tab);
      return peer ? peer.videoStream : null;
    }

    function destroy() {
      destroyed = true;
      clearInterval(healthTimer);
      Array.from(peers.keys()).forEach(removePeer);
    }

    return {
      setPeers,
      onSignal,
      onControl,
      setMicTrack,
      setScreenTrack,
      watch,
      unlockAudio,
      setOutputMuted,
      getStats,
      isOutputMuted: () => outputMuted,
      getState,
      getRemoteVideo,
      isHealthy: (tab) => (peers.get(tab) ? isHealthy(peers.get(tab)) : false),
      destroy,
    };
  }

  window.GDG_LIVE_ROOM = { create };
})();

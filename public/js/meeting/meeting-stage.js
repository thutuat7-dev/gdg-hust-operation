// ============================================================================
// GDG-HUST · Meeting Stage — Live Presenter Gesture & Real Desk-POV View
// - Renders the screen-sharing presenter standing beside the wall board,
//   pointing at the screen and gesturing dynamically while presenting.
// - Clicking the live screen board transitions smoothly inside `#px-stage-wrap`
//   to a first-person meeting perspective from the viewer's own desk, keeping
//   the bottom dock active (no dark backdrop modal covering the app).
// ============================================================================
(function () {
  "use strict";

  const LOGICAL_W = 1180;
  const LOGICAL_H = 678;
  const DPR = 2;
  const DARK_EDGE = "#18191C";
  const BOARD_GX = 5.80;
  const BOARD_GY = 0.30;

  let sceneProvider = null;
  let stage = null; // active POV stage state

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // ---------- Scaled Pixel Arm (matches office.js drawPixelArm style) ----------
  function drawScaledPixelArm(g, sx, sy, hx, hy, scale) {
    const sc = scale || 1;
    const dist = Math.hypot(hx - sx, hy - sy);
    const steps = Math.max(1, Math.ceil(dist / Math.max(1, sc * 0.9)));
    g.fillStyle = DARK_EDGE;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const w = Math.max(2, (6.2 - k * 1.6) * sc);
      g.fillRect(Math.round(sx + (hx - sx) * k - w / 2), Math.round(sy + (hy - sy) * k - w / 2), Math.round(w), Math.round(w));
    }
    const hs = Math.max(3, Math.round(4.6 * sc));
    const pad = Math.max(1, Math.round(1.1 * sc));
    g.fillStyle = DARK_EDGE;
    g.fillRect(Math.round(hx - hs / 2 - pad), Math.round(hy - hs / 2 - pad), hs + pad * 2, hs + pad * 2);
    g.fillStyle = "#FFFFFF";
    g.fillRect(Math.round(hx - hs / 2), Math.round(hy - hs / 2), hs, hs);
  }

  // ---------- Scaled Webcam Face Overlay inside character's white face ----------
  function drawScaledCamFace(g, video, cx, topHatY, scale, mirror) {
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const sc = scale || 1;
    const r = 8.5 * sc;
    const fx = Math.round(cx);
    const fy = Math.round(topHatY + 28.5 * sc);
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const side = Math.min(vw, vh);
    const sx = (vw - side) / 2;
    const sy = Math.max(0, (vh - side) / 2 - side * 0.06);
    g.save();
    g.beginPath();
    g.arc(fx, fy, r, 0, Math.PI * 2);
    g.closePath();
    g.fillStyle = "#FFFFFF";
    g.fill();
    g.clip();
    g.imageSmoothingEnabled = true;
    if (mirror) {
      g.translate(fx * 2, 0);
      g.scale(-1, 1);
    }
    try {
      g.drawImage(video, sx, sy, side, side, fx - r, fy - r, r * 2, r * 2);
    } catch (_e) {}
    g.restore();
    g.save();
    g.beginPath();
    g.arc(fx, fy, r, 0, Math.PI * 2);
    g.lineWidth = Math.max(1.4, 1.6 * sc);
    g.strokeStyle = DARK_EDGE;
    g.stroke();
    g.restore();
  }

  // ---------- Presenter Figure (shared by Isometric Office & Desk-POV) ----------
  // `side = -1` means standing on the LEFT side of the screen (points right toward screen, gestures left).
  function drawPresenterFigure(g, opts) {
    const x = opts.x;
    const y = opts.y;
    const sc = opts.scale || 1;
    const screenDir = opts.side === 1 ? -1 : 1; // +1 points right toward board
    const t = opts.timeSec || 0;
    const speaking = Boolean(opts.speaking);
    const energy = speaking ? 1.35 : 0.88;
    const phase = t * (speaking ? 3.3 : 2.15);

    const swayX = Math.sin(phase * 0.55) * 1.8 * sc;
    const bodyDy = Math.round(Math.sin(phase * 1.15) * 1.5 * sc);
    const cx = x + swayX;
    const top = y - 80 * sc + bodyDy;

    // Soft stage spotlight + floor shadow
    g.save();
    const spotGrad = g.createRadialGradient(cx, y + 2 * sc, 2 * sc, cx, y + 2 * sc, 28 * sc);
    spotGrad.addColorStop(0, "rgba(255, 224, 120, 0.34)");
    spotGrad.addColorStop(1, "rgba(255, 224, 120, 0)");
    g.fillStyle = spotGrad;
    g.beginPath();
    g.ellipse(cx, y + 2 * sc, 28 * sc, 12 * sc, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "rgba(35, 38, 45, 0.24)";
    g.beginPath();
    g.ellipse(cx, y + 2 * sc, 16 * sc, 7.2 * sc, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const frames = opts.frames;
    const shY = top + 36.4 * sc;
    const nearSh = { x: cx + screenDir * 10.5 * sc, y: shY };
    const farSh = { x: cx - screenDir * 10.5 * sc, y: shY };

    // Compute pointing arm (toward the screen)
    const sweepY = Math.sin(phase * 0.72) * 12 * sc + Math.cos(phase * 0.37) * 5 * sc;
    const thrust = 0.72 + 0.28 * Math.sin(phase * 0.95);
    let ptrHx;
    let ptrHy;
    if (opts.targetPoint) {
      const tx = opts.targetPoint.x;
      const ty = opts.targetPoint.y + sweepY;
      const dx = tx - nearSh.x;
      const dy = ty - nearSh.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const armLen = (21 + 5 * thrust) * sc;
      ptrHx = nearSh.x + (dx / d) * armLen;
      ptrHy = nearSh.y + (dy / d) * armLen;
    } else {
      ptrHx = nearSh.x + screenDir * (19 + 5 * thrust) * sc;
      ptrHy = nearSh.y + (-13 + Math.sin(phase * 0.85) * 7.5) * sc;
    }

    // Compute gesturing / hand-waving arm (toward audience)
    const waveA = Math.sin(phase * 1.45);
    const waveB = Math.cos(phase * 0.92);
    const emph = Math.max(0, Math.sin(phase * 0.55)); // periodic emphasis lift
    const gestHx = farSh.x - screenDir * (11.5 + (6.5 * Math.abs(waveB) + 4 * emph) * energy) * sc;
    const gestHy = farSh.y + (-3.5 - emph * 7.5 + waveA * 10.5 * energy) * sc;

    // Draw far gesturing arm first so body overlaps shoulder naturally
    drawScaledPixelArm(g, farSh.x, farSh.y, gestHx, gestHy, sc);

    // Subtle gesture motion arcs around the waving hand so the presenting motion reads instantly
    const waveVel = Math.abs(Math.cos(phase * 1.45));
    if (waveVel > 0.35) {
      g.save();
      g.strokeStyle = `rgba(24, 25, 28, ${(0.28 * waveVel).toFixed(2)})`;
      g.lineWidth = Math.max(1.2, 1.4 * sc);
      g.lineCap = "round";
      const arcR = 8 * sc;
      const baseA = screenDir > 0 ? Math.PI : 0;
      g.beginPath();
      g.arc(gestHx, gestHy, arcR, baseA - 0.7, baseA + 0.7);
      g.stroke();
      g.beginPath();
      g.arc(gestHx, gestHy, arcR + 4.5 * sc, baseA - 0.45, baseA + 0.45);
      g.stroke();
      g.restore();
    }

    // Draw character bare body sprite
    if (frames && (frames.bare || frames.stand)) {
      g.save();
      g.imageSmoothingEnabled = false;
      g.drawImage(frames.bare || frames.stand, Math.round(cx - 31 * sc), Math.round(top), Math.round(62 * sc), Math.round(88 * sc));
      g.restore();
    }

    // Draw pointing arm in front of shoulder
    drawScaledPixelArm(g, nearSh.x, nearSh.y, ptrHx, ptrHy, sc);

    // Cute slim presentation pointer stick + tiny pulsing red laser tip toward the screen
    const stickDirX = opts.targetPoint ? opts.targetPoint.x - ptrHx : screenDir * 22 * sc;
    const stickDirY = opts.targetPoint ? opts.targetPoint.y + sweepY - ptrHy : -11 * sc;
    const stickD = Math.max(1, Math.hypot(stickDirX, stickDirY));
    const stickLen = Math.min(stickD, (opts.pointerLen || 22) * sc);
    const tipX = ptrHx + (stickDirX / stickD) * stickLen;
    const tipY = ptrHy + (stickDirY / stickD) * stickLen;

    g.save();
    g.strokeStyle = "#334155";
    g.lineWidth = Math.max(1.4, 1.7 * sc);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(ptrHx, ptrHy);
    g.lineTo(tipX, tipY);
    g.stroke();

    const pulse = 0.65 + 0.35 * Math.sin(t * 9);
    const laserGrad = g.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, 6 * sc);
    laserGrad.addColorStop(0, `rgba(255, 68, 56, ${(0.85 * pulse).toFixed(2)})`);
    laserGrad.addColorStop(1, "rgba(255, 68, 56, 0)");
    g.fillStyle = laserGrad;
    g.beginPath();
    g.arc(tipX, tipY, 6 * sc, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#FF3B30";
    g.beginPath();
    g.arc(tipX, tipY, Math.max(1.6, 1.9 * sc), 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Optional live webcam face inside white face circle
    if (opts.camVideo) {
      drawScaledCamFace(g, opts.camVideo, cx, top, sc, Boolean(opts.isMe));
    }

    // Name tag + speaking mic badge
    if (typeof opts.drawNameTag === "function") {
      opts.drawNameTag(cx, top);
    } else if (opts.label) {
      drawCompactNameTag(g, cx, top - 4 * sc, opts.label, opts.accentHex || "#428EFF", Boolean(opts.isMe), speaking, sc);
    }
  }

  function drawCompactNameTag(g, cx, yBottom, label, accentHex, isMe, speaking, sc) {
    const scale = clamp(sc || 1, 0.8, 1.35);
    g.save();
    const fontSize = Math.round(9.8 * scale);
    g.font = `800 ${fontSize}px 'Google Sans', sans-serif`;
    const micW = speaking ? Math.round(30 * scale) : 0;
    const textW = Math.ceil(g.measureText(label).width);
    const padX = Math.round(8 * scale);
    const pillW = textW + padX * 2 + micW + Math.round(8 * scale);
    const pillH = Math.round(17 * scale);
    const px = Math.round(cx - pillW / 2);
    const py = Math.round(yBottom - pillH);

    g.fillStyle = isMe ? "#FFF8D6" : "rgba(255, 253, 249, 0.96)";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(px, py, pillW, pillH, Math.round(6 * scale));
    g.fill();
    g.stroke();

    // Accent dot
    g.fillStyle = accentHex || "#428EFF";
    g.beginPath();
    g.arc(px + Math.round(7.5 * scale), py + pillH / 2, Math.round(3.2 * scale), 0, Math.PI * 2);
    g.fill();

    g.fillStyle = DARK_EDGE;
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(label, px + Math.round(14 * scale), py + pillH / 2 + 0.5);

    if (speaking) {
      const bx = px + pillW - micW - Math.round(3 * scale);
      const by = py + Math.round(2.5 * scale);
      const bh = pillH - Math.round(5 * scale);
      g.fillStyle = "#EA4335";
      g.beginPath();
      g.roundRect(bx, by, micW - Math.round(2 * scale), bh, Math.round(3.5 * scale));
      g.fill();
      g.fillStyle = "#FFFFFF";
      g.font = `900 ${Math.max(7, Math.round(7.5 * scale))}px 'Google Sans', sans-serif`;
      g.textAlign = "center";
      g.fillText("MIC", bx + (micW - Math.round(2 * scale)) / 2, py + pillH / 2 + 0.5);
    }
    g.restore();
  }

  // ---------- Desk-POV Geometry Computation ----------
  function getSeatDescriptor(snap) {
    const rec = snap && snap.myRecord;
    if (rec && Number.isFinite(rec.gx) && Number.isFinite(rec.gy)) {
      return {
        code: rec.code || "Bàn",
        gx: rec.gx,
        gy: rec.gy,
        zBase: rec.zBase || 0,
        zoneKey: rec.zoneKey || "Event",
        deskTheme: rec.deskTheme || "white",
        isGen6Table: Boolean(rec.isGen6Table),
      };
    }
    return {
      code: "Hội trường",
      gx: 5.8,
      gy: 9.2,
      zBase: 0,
      zoneKey: "gen6",
      deskTheme: "white",
      isGen6Table: true,
    };
  }

  function computeDeskView(seat, focusMode, mouseNx, mouseNy) {
    const dx = BOARD_GX - seat.gx; // >0: viewer sits left of board (looks right); <0: viewer sits right (looks left)
    const dy = Math.max(1.85, seat.gy - BOARD_GY);
    const dist = Math.hypot(dx, dy);
    const rawAngle = Math.atan2(dx, dy); // radians
    const angleNorm = clamp(Math.tanh(rawAngle * 1.15), -0.95, 0.95);
    const depthNorm = clamp((dist - 2.2) / 9.4, 0, 1);

    const mx = clamp(mouseNx || 0, -1, 1);
    const my = clamp(mouseNy || 0, -1, 1);

    if (focusMode) {
      const screenW = Math.round(LOGICAL_W * 0.70);
      const screenH = Math.min(Math.round(screenW * 9 / 16), Math.round(LOGICAL_H * 0.65));
      const finalW = Math.round(screenH * 16 / 9);
      const cx = LOGICAL_W * 0.565 - mx * 2;
      const cy = LOGICAL_H * 0.435 - my * 1.5;
      return {
        dx,
        dy,
        dist,
        angleNorm: angleNorm * 0.22,
        rawAngleNorm: angleNorm,
        depthNorm: depthNorm * 0.35,
        yawDeg: 0,
        vpX: LOGICAL_W * 0.5 - mx * 4,
        vpY: LOGICAL_H * 0.42 - my * 2,
        screen: { cx, cy, w: finalW, h: screenH, left: cx - finalW / 2, top: cy - screenH / 2 },
        mx,
        my,
        focusMode: true,
      };
    }

    // Real desk perspective: clearly reflects left/right/close/far seat, while keeping screen crisp & readable!
    const screenWFrac = 0.605 - depthNorm * 0.085;
    let screenW = Math.round(LOGICAL_W * screenWFrac);
    let screenH = Math.round(screenW * 9 / 16);
    const maxH = Math.round(LOGICAL_H * 0.56);
    if (screenH > maxH) {
      screenH = maxH;
      screenW = Math.round(screenH * 16 / 9);
    }

    // Slight right shift gives clean stage space on the left of the board for the presenter
    const cx = LOGICAL_W * (0.565 - angleNorm * 0.048) - mx * 3.5;
    const cy = LOGICAL_H * (0.405 - depthNorm * 0.022) - my * 2.2;
    const yawDeg = clamp(angleNorm * 13.5, -13.5, 13.5);

    const vpX = LOGICAL_W * (0.5 + angleNorm * 0.24) - mx * 6;
    const vpY = LOGICAL_H * (0.405 - depthNorm * 0.025) - my * 3;

    return {
      dx,
      dy,
      dist,
      angleNorm,
      rawAngleNorm: angleNorm,
      depthNorm,
      yawDeg,
      vpX,
      vpY,
      screen: { cx, cy, w: screenW, h: screenH, left: cx - screenW / 2, top: cy - screenH / 2 },
      mx,
      my,
      focusMode: false,
    };
  }

  // ---------- Layer 1: Perspective Office Room Background ----------
  function drawRoomBackground(g, view, snap, seat, tick) {
    const W = LOGICAL_W;
    const H = LOGICAL_H;
    const lights = (snap && snap.lights) || {};
    const dimRoom = Boolean(lights.inno || (lights.event && lights.hr && lights.pr));
    const s = view.screen;
    const a = view.angleNorm; // >0 viewer on left looking right; <0 viewer on right looking left
    const d = view.depthNorm;

    // Back wall boundaries (shift left/right according to viewer's seat angle!)
    const wallTopY = s.top - 48 - d * 12;
    const wallBotY = s.top + s.h + 78 + d * 10;
    const backLeftX = clamp(s.left - 190 - (1 - a) * 140, -140, W * 0.34);
    const backRightX = clamp(s.left + s.w + 150 + (1 + a) * 140, W * 0.68, W + 140);

    // 1. Ceiling
    const ceilGrad = g.createLinearGradient(0, 0, 0, Math.max(40, wallTopY));
    ceilGrad.addColorStop(0, dimRoom ? "#181E2E" : "#EFE9DC");
    ceilGrad.addColorStop(1, dimRoom ? "#222A40" : "#F8F3E8");
    g.fillStyle = ceilGrad;
    g.fillRect(0, 0, W, H);

    // Ceiling acoustic beam lines converging toward vanishing point
    g.save();
    g.strokeStyle = dimRoom ? "rgba(148, 163, 184, 0.14)" : "rgba(120, 105, 82, 0.16)";
    g.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      const bx = view.vpX + i * 240;
      g.beginPath();
      g.moveTo(bx, 0);
      g.lineTo(lerp(bx, view.vpX, 0.55), wallTopY);
      g.stroke();
    }
    // Ceiling warm LED strip
    if (!dimRoom) {
      g.fillStyle = "rgba(255, 253, 240, 0.85)";
      g.beginPath();
      g.roundRect(s.cx - s.w * 0.36, Math.max(8, wallTopY * 0.36), s.w * 0.72, 10, 5);
      g.fill();
    }
    g.restore();

    // 2. Back wall (where GDG projection screen is mounted)
    const wallGrad = g.createLinearGradient(0, wallTopY, 0, wallBotY);
    if (dimRoom) {
      wallGrad.addColorStop(0, "#242D44");
      wallGrad.addColorStop(1, "#1B2235");
    } else {
      wallGrad.addColorStop(0, "#FCF8EE");
      wallGrad.addColorStop(1, "#F3EBDC");
    }
    g.fillStyle = wallGrad;
    g.fillRect(backLeftX, wallTopY, backRightX - backLeftX, wallBotY - wallTopY);

    // Crown molding & wooden baseboard on back wall
    g.fillStyle = dimRoom ? "#334155" : "#E5D8BF";
    g.fillRect(backLeftX, wallTopY, backRightX - backLeftX, 7);
    g.fillStyle = dimRoom ? "#1E293B" : "#D4B98C";
    g.fillRect(backLeftX, wallBotY - 12, backRightX - backLeftX, 12);
    g.strokeStyle = dimRoom ? "#0F172A" : "#8B6E46";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(backLeftX, wallBotY);
    g.lineTo(backRightX, wallBotY);
    g.stroke();

    // 3. Side Walls (Left wall visible when sitting right/center; Right wall visible when sitting left/center)
    if (backLeftX > 0) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(backLeftX, wallTopY);
      g.lineTo(backLeftX, wallBotY);
      g.lineTo(0, H);
      g.closePath();
      g.fillStyle = dimRoom ? "#1A2236" : "#EFE5D0";
      g.fill();
      g.strokeStyle = dimRoom ? "#0F172A" : "#C5B494";
      g.lineWidth = 1.6;
      g.stroke();

      // Event Calendar poster on left wall (in perspective)
      if (backLeftX > 65) {
        const calX0 = backLeftX * 0.14;
        const calX1 = backLeftX * 0.72;
        const calYTop0 = lerp(H * 0.16, wallTopY + 34, calX0 / backLeftX);
        const calYTop1 = lerp(H * 0.16, wallTopY + 34, calX1 / backLeftX);
        const calYBot0 = lerp(H * 0.56, wallBotY - 82, calX0 / backLeftX);
        const calYBot1 = lerp(H * 0.56, wallBotY - 82, calX1 / backLeftX);
        g.beginPath();
        g.moveTo(calX0, calYTop0);
        g.lineTo(calX1, calYTop1);
        g.lineTo(calX1, calYBot1);
        g.lineTo(calX0, calYBot0);
        g.closePath();
        g.fillStyle = dimRoom ? "#2B354C" : "#FFFDF9";
        g.fill();
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = 1.5;
        g.stroke();

        // Yellow calendar header stripe
        g.beginPath();
        g.moveTo(calX0, calYTop0);
        g.lineTo(calX1, calYTop1);
        g.lineTo(calX1, lerp(calYTop1, calYBot1, 0.22));
        g.lineTo(calX0, lerp(calYTop0, calYBot0, 0.22));
        g.closePath();
        g.fillStyle = dimRoom ? "#B48A25" : "#FFE078";
        g.fill();
      }
    }

    if (backRightX < W) {
      g.beginPath();
      g.moveTo(backRightX, wallTopY);
      g.lineTo(W, 0);
      g.lineTo(W, H);
      g.lineTo(backRightX, wallBotY);
      g.closePath();
      g.fillStyle = dimRoom ? "#1A2236" : "#EEE3CC";
      g.fill();
      g.strokeStyle = dimRoom ? "#0F172A" : "#C5B494";
      g.lineWidth = 1.6;
      g.stroke();

      // Cork Pinboard on right wall if viewer sits on the left/center
      if (W - backRightX > 70) {
        const span = W - backRightX;
        const pX0 = backRightX + span * 0.18;
        const pX1 = backRightX + span * 0.84;
        const t0 = (pX0 - backRightX) / span;
        const t1 = (pX1 - backRightX) / span;
        const yT0 = lerp(wallTopY + 38, H * 0.14, t0);
        const yT1 = lerp(wallTopY + 38, H * 0.14, t1);
        const yB0 = lerp(wallBotY - 76, H * 0.56, t0);
        const yB1 = lerp(wallBotY - 76, H * 0.56, t1);
        g.beginPath();
        g.moveTo(pX0, yT0);
        g.lineTo(pX1, yT1);
        g.lineTo(pX1, yB1);
        g.lineTo(pX0, yB0);
        g.closePath();
        g.fillStyle = dimRoom ? "#5B432B" : "#C69560";
        g.fill();
        g.strokeStyle = dimRoom ? "#2F2114" : "#7C5229";
        g.lineWidth = 2.5;
        g.stroke();
      }
    }

    // 4. Back wall architectural props (Door + Clock on right of board)
    const doorX = s.left + s.w + 92 + Math.max(0, a) * 32;
    if (doorX + 54 < backRightX) {
      const doorW = 62;
      const doorH = Math.min(185, wallBotY - wallTopY - 38);
      const doorY = wallBotY - doorH;
      g.fillStyle = dimRoom ? "#3A2229" : "#7A3642";
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = 1.6;
      g.beginPath();
      g.roundRect(doorX, doorY, doorW, doorH, [4, 4, 0, 0]);
      g.fill();
      g.stroke();
      // Door window & handle
      g.fillStyle = dimRoom ? "#1E293B" : "#E8F2FF";
      g.fillRect(doorX + 12, doorY + 18, 22, 34);
      g.strokeRect(doorX + 12, doorY + 18, 22, 34);
      g.fillStyle = "#FACC15";
      g.beginPath();
      g.arc(doorX + doorW - 12, doorY + doorH * 0.54, 3.2, 0, Math.PI * 2);
      g.fill();

      // Round wall clock above door
      const clkX = doorX + doorW / 2;
      const clkY = doorY - 22;
      if (clkY > wallTopY + 16) {
        g.fillStyle = "#5C4033";
        g.beginPath();
        g.roundRect(clkX - 15, clkY - 15, 30, 30, 6);
        g.fill();
        g.fillStyle = "#FFFDF5";
        g.strokeStyle = DARK_EDGE;
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(clkX, clkY, 10.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = "#FF5145";
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(clkX, clkY);
        g.lineTo(clkX, clkY - 6.5);
        g.moveTo(clkX, clkY);
        g.lineTo(clkX + 5.2, clkY + 2.5);
        g.stroke();
      }
    }

    // 5. Twin Warm Architectural Wall Sconces flanking the Screen Board
    const sconceXs = [s.left - 34, s.left + s.w + 34];
    sconceXs.forEach((sx) => {
      if (sx < backLeftX + 14 || sx > backRightX - 14) return;
      const sy = s.top + 8;
      // Warm light cone
      const cone = g.createLinearGradient(sx, sy + 12, sx, sy + 125);
      cone.addColorStop(0, dimRoom ? "rgba(255, 206, 92, 0.34)" : "rgba(255, 214, 110, 0.30)");
      cone.addColorStop(1, "rgba(255, 214, 110, 0)");
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(sx - 7, sy + 14);
      g.lineTo(sx + 7, sy + 14);
      g.lineTo(sx + 44, sy + 128);
      g.lineTo(sx - 44, sy + 128);
      g.closePath();
      g.fill();

      // Cylindrical sconce body
      g.fillStyle = "#FFFDF8";
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = 1.4;
      g.beginPath();
      g.roundRect(sx - 7, sy - 6, 14, 20, 3);
      g.fill();
      g.stroke();
      g.fillStyle = "#FFCA28";
      g.fillRect(sx - 5, sy + 12, 10, 3);
    });

    // 6. Soft Screen Glow spilling onto the wall behind the projection frame
    const glowGrad = g.createRadialGradient(s.cx, s.cy, s.w * 0.15, s.cx, s.cy, s.w * 0.68);
    glowGrad.addColorStop(0, dimRoom ? "rgba(147, 197, 253, 0.28)" : "rgba(255, 255, 255, 0.26)");
    glowGrad.addColorStop(1, "rgba(147, 197, 253, 0)");
    g.fillStyle = glowGrad;
    g.fillRect(backLeftX, wallTopY, backRightX - backLeftX, wallBotY - wallTopY);

    // 7. Perspective Wooden Floor
    const floorGrad = g.createLinearGradient(0, wallBotY, 0, H);
    if (dimRoom) {
      floorGrad.addColorStop(0, "#232838");
      floorGrad.addColorStop(1, "#161B28");
    } else {
      floorGrad.addColorStop(0, "#E7D5B4");
      floorGrad.addColorStop(1, "#D6BD93");
    }
    g.beginPath();
    g.moveTo(backLeftX, wallBotY);
    g.lineTo(backRightX, wallBotY);
    g.lineTo(W + 40, H);
    g.lineTo(-40, H);
    g.closePath();
    g.fillStyle = floorGrad;
    g.fill();

    // Perspective floor plank lines converging to vanishing point
    g.save();
    g.beginPath();
    g.moveTo(backLeftX, wallBotY);
    g.lineTo(backRightX, wallBotY);
    g.lineTo(W + 40, H);
    g.lineTo(-40, H);
    g.closePath();
    g.clip();

    g.strokeStyle = dimRoom ? "rgba(148, 163, 184, 0.10)" : "rgba(140, 106, 58, 0.22)";
    g.lineWidth = 1.2;
    for (let i = -8; i <= 8; i++) {
      const topX = view.vpX + i * 95;
      const botX = view.vpX + i * 265;
      g.beginPath();
      g.moveTo(topX, wallBotY);
      g.lineTo(botX, H);
      g.stroke();
    }
    // Horizontal depth slats
    for (let r = 1; r <= 5; r++) {
      const t = (r * r) / 25;
      const y = lerp(wallBotY, H, t);
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(W, y);
      g.stroke();
    }

    // 8. 2-Tier Executive Presentation Dais right beneath the wall screen
    const daisTopY = wallBotY - 4;
    const daisBotY = wallBotY + 46 + (1 - d) * 16;
    const daisLTop = s.left - 118;
    const daisRTop = s.left + s.w + 90;
    const daisLBot = daisLTop - 36;
    const daisRBot = daisRTop + 36;

    // Tier 1 (Warm cream-gold dais)
    g.beginPath();
    g.moveTo(daisLTop, daisTopY);
    g.lineTo(daisRTop, daisTopY);
    g.lineTo(daisRBot, daisBotY);
    g.lineTo(daisLBot, daisBotY);
    g.closePath();
    g.fillStyle = dimRoom ? "#3B372B" : "#FFF3D1";
    g.fill();
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.6;
    g.stroke();

    // Tier 1 front vertical riser edge
    g.fillStyle = dimRoom ? "#2B281F" : "#DFC085";
    g.fillRect(daisLBot, daisBotY, daisRBot - daisLBot, 10);
    g.strokeRect(daisLBot, daisBotY, daisRBot - daisLBot, 10);

    // Tier 2 center silver step
    const t2L = s.cx - s.w * 0.24;
    const t2R = s.cx + s.w * 0.24;
    g.beginPath();
    g.moveTo(t2L, daisTopY - 2);
    g.lineTo(t2R, daisTopY - 2);
    g.lineTo(t2R + 12, daisTopY + 26);
    g.lineTo(t2L - 12, daisTopY + 26);
    g.closePath();
    g.fillStyle = dimRoom ? "#334155" : "#ECEFF4";
    g.fill();
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.3;
    g.stroke();

    // Subtle zone rug band in midground when sitting further back (Gen 6 / PR / HR)
    if (d > 0.28) {
      const rugCol =
        seat.zoneKey === "HR" || seat.isGen6Table
          ? dimRoom
            ? "rgba(62, 188, 92, 0.16)"
            : "rgba(230, 248, 236, 0.72)"
          : seat.zoneKey === "PR"
            ? dimRoom
              ? "rgba(66, 142, 255, 0.16)"
              : "rgba(232, 242, 255, 0.72)"
            : dimRoom
              ? "rgba(255, 187, 0, 0.14)"
              : "rgba(255, 245, 217, 0.65)";
      const rugY0 = daisBotY + 22;
      const rugY1 = H - 72;
      g.beginPath();
      g.moveTo(W * 0.18, rugY0);
      g.lineTo(W * 0.82, rugY0);
      g.lineTo(W * 0.94, rugY1);
      g.lineTo(W * 0.06, rugY1);
      g.closePath();
      g.fillStyle = rugCol;
      g.fill();
    }

    g.restore();

    // 9. Animated subtle screen reflection on the dais floor
    const shimmer = 0.08 + 0.03 * Math.sin(tick * 0.06);
    const refGrad = g.createLinearGradient(0, daisTopY, 0, daisBotY + 34);
    refGrad.addColorStop(0, `rgba(147, 197, 253, ${(dimRoom ? shimmer * 2.2 : shimmer).toFixed(2)})`);
    refGrad.addColorStop(1, "rgba(147, 197, 253, 0)");
    g.fillStyle = refGrad;
    g.fillRect(s.left, daisTopY, s.w, daisBotY + 34 - daisTopY);

    return { wallBotY, daisTopY, daisBotY };
  }

  // ---------- Layer 3A: Audience Colleagues Sitting Between You and the Board ----------
  function drawAudienceBackFigure(g, x, y, sc, accentHex, label, speaking, tick) {
    const bob = Math.sin(tick * 0.08 + x * 0.03) * (speaking ? 2.4 : 1.0) * sc;
    const cy = y + bob;

    // Floor shadow
    g.fillStyle = "rgba(24, 25, 28, 0.22)";
    g.beginPath();
    g.ellipse(x, y + 4 * sc, 24 * sc, 8 * sc, 0, 0, Math.PI * 2);
    g.fill();

    // Swivel chair base & stem
    g.fillStyle = "#334155";
    g.fillRect(Math.round(x - 3 * sc), Math.round(y - 12 * sc), Math.round(6 * sc), Math.round(14 * sc));
    g.fillStyle = "#1E293B";
    g.fillRect(Math.round(x - 16 * sc), Math.round(y + 1 * sc), Math.round(32 * sc), Math.round(4 * sc));

    // Character shoulders & black hoodie back (facing the screen!)
    const bodyW = 36 * sc;
    const bodyH = 26 * sc;
    g.fillStyle = DARK_EDGE;
    g.beginPath();
    g.roundRect(x - bodyW / 2, cy - 42 * sc, bodyW, bodyH, 8 * sc);
    g.fill();

    // Tiny 4-color GDG back print on hoodie
    const dSize = Math.max(2, 3.2 * sc);
    g.fillStyle = "#428EFF";
    g.fillRect(x - dSize * 2.1, cy - 31 * sc, dSize, dSize);
    g.fillStyle = "#FF5145";
    g.fillRect(x - dSize * 0.7, cy - 31 * sc, dSize, dSize);
    g.fillStyle = "#FFBB00";
    g.fillRect(x + dSize * 0.7, cy - 31 * sc, dSize, dSize);
    g.fillStyle = "#3EBC5C";
    g.fillRect(x + dSize * 2.1 - dSize, cy - 31 * sc, dSize, dSize);

    // Swivel chair backrest cushion (accent color) behind lower back
    const backW = 34 * sc;
    const backH = 22 * sc;
    g.fillStyle = accentHex || "#428EFF";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = Math.max(1.4, 1.8 * sc);
    g.beginPath();
    g.roundRect(x - backW / 2, cy - 26 * sc, backW, backH, 6 * sc);
    g.fill();
    g.stroke();

    // Back of character's pixel head + department cap/band
    const headR = 14.5 * sc;
    const headY = cy - 53 * sc;
    g.fillStyle = DARK_EDGE;
    g.beginPath();
    g.arc(x, headY, headR, 0, Math.PI * 2);
    g.fill();

    // Subtle highlight rim on cap in department color
    g.fillStyle = accentHex || "#428EFF";
    g.beginPath();
    g.roundRect(x - 10 * sc, headY - headR + 2 * sc, 20 * sc, 5.5 * sc, 3 * sc);
    g.fill();

    // Speaking wave arcs above head if colleague has mic on
    if (speaking) {
      const pulse = 0.55 + 0.45 * Math.sin(tick * 0.25);
      g.save();
      g.strokeStyle = `rgba(234, 67, 53, ${pulse.toFixed(2)})`;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, headY - headR - 4 * sc, 7 * sc, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      g.restore();
    }

    // Compact label pill tucked neatly on chair backrest so it NEVER blocks the screen
    if (label) {
      g.save();
      const fs = Math.max(8, Math.round(9 * sc));
      g.font = `800 ${fs}px 'Google Sans', sans-serif`;
      const txt = speaking ? `🎙 ${label}` : label;
      const tw = Math.ceil(g.measureText(txt).width) + 10;
      const th = fs + 6;
      const bx = Math.round(x - tw / 2);
      const by = Math.round(cy - 18 * sc);
      g.fillStyle = "rgba(255, 253, 249, 0.92)";
      g.strokeStyle = DARK_EDGE;
      g.lineWidth = 1.2;
      g.beginPath();
      g.roundRect(bx, by, tw, th, 5);
      g.fill();
      g.stroke();
      g.fillStyle = DARK_EDGE;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(txt, x, by + th / 2 + 0.5);
      g.restore();
    }
  }

  // ---------- Layer 3B: Viewer's Own Foreground Desk (First-Person POV) ----------
  function drawForegroundDesk(g, view, seat, snap, tick) {
    const W = LOGICAL_W;
    const H = LOGICAL_H;
    const palettes = (snap && snap.ZONE_PALETTES) || {};
    const pal = palettes[seat.zoneKey] || { accentHex: "#428EFF" };
    const px = -view.mx * 12;
    const py = -view.my * 4;

    // Desk surface colors match the exact desk the member sits at in Office!
    let topA = "#FCF9F2";
    let topB = "#ECE4D3";
    let edgeCol = "#CFC3AC";
    if (seat.isGen6Table) {
      topA = "#F0D19D";
      topB = "#DBB376";
      edgeCol = "#B68C4E";
    } else if (seat.deskTheme === "gray") {
      topA = "#E2E7EE";
      topB = "#C8D0DC";
      edgeCol = "#9CA6B5";
    } else if (seat.deskTheme === "yellow") {
      topA = "#FFF0A6";
      topB = "#F5D55B";
      edgeCol = "#D8B02C";
    }

    const deskTopY = H - (view.focusMode ? 52 : 76) + py;

    // Subtle drop shadow cast beneath desk edge
    g.save();
    g.fillStyle = "rgba(15, 23, 42, 0.16)";
    g.fillRect(0, deskTopY - 6, W, 8);

    // Trapezoid desktop surface
    const deskGrad = g.createLinearGradient(0, deskTopY, 0, H + 20);
    deskGrad.addColorStop(0, topA);
    deskGrad.addColorStop(1, topB);
    g.beginPath();
    g.moveTo(-40 + px, deskTopY);
    g.lineTo(W + 40 + px, deskTopY);
    g.lineTo(W + 60 + px, H + 20);
    g.lineTo(-60 + px, H + 20);
    g.closePath();
    g.fillStyle = deskGrad;
    g.fill();

    // Crisp desk top rim
    g.fillStyle = edgeCol;
    g.fillRect(-40 + px, deskTopY, W + 80, 5);
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-40 + px, deskTopY);
    g.lineTo(W + 40 + px, deskTopY);
    g.stroke();

    // Subtle wood plank seam for Gen 6 long table
    if (seat.isGen6Table) {
      g.strokeStyle = "rgba(146, 102, 46, 0.28)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, deskTopY + 34);
      g.lineTo(W, deskTopY + 34);
      g.stroke();
    }

    if (view.focusMode) {
      g.restore();
      return;
    }

    // Place viewer's personal monitor corner on the outer edge opposite the look direction so center stays 100% open!
    const monOnLeft = view.rawAngleNorm >= 0;
    const monX = monOnLeft ? 18 + px * 1.15 : W - 210 + px * 1.15;
    const monY = deskTopY - 46;

    // Personal Desk Monitor / Laptop edge peeking into the corner
    g.save();
    g.fillStyle = "#F3EFE6";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(monX, monY, 192, 92, 8);
    g.fill();
    g.stroke();

    // Monitor screen glass with subtle glowing UI lines
    g.fillStyle = "#1D4E89";
    g.beginPath();
    g.roundRect(monX + 9, monY + 9, 174, 68, 4);
    g.fill();
    g.strokeStyle = "#0F172A";
    g.lineWidth = 1.2;
    g.stroke();

    const codeCols = ["#4ADE80", "#93C5FD", "#FDE047", "#FCA5A5"];
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = codeCols[i];
      g.lineWidth = 3;
      g.lineCap = "round";
      const lw = 54 + ((i * 29 + Math.floor(tick / 35) * 11) % 75);
      g.beginPath();
      g.moveTo(monX + 20, monY + 23 + i * 13);
      g.lineTo(monX + 20 + lw, monY + 23 + i * 13);
      g.stroke();
    }
    // Monitor stand foot
    g.fillStyle = "#D5CEC0";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.6;
    g.fillRect(monX + 74, monY + 92, 44, 10);
    g.strokeRect(monX + 74, monY + 92, 44, 10);
    g.restore();

    // Opposite corner: Department Notebook + Pen + Steaming Mug
    const propX = monOnLeft ? W - 218 + px * 1.15 : 46 + px * 1.15;
    // Notebook in department color
    g.fillStyle = pal.accentHex || "#428EFF";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.8;
    g.beginPath();
    g.roundRect(propX, deskTopY + 12, 96, 48, 5);
    g.fill();
    g.stroke();
    // White label on notebook with department code
    g.fillStyle = "#FFFDF9";
    g.fillRect(propX + 12, deskTopY + 21, 58, 14);
    g.strokeStyle = "rgba(24,25,28,0.25)";
    g.lineWidth = 1;
    g.strokeRect(propX + 12, deskTopY + 21, 58, 14);
    g.fillStyle = DARK_EDGE;
    g.font = "900 9px 'Google Sans', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(seat.code || "GDG", propX + 41, deskTopY + 28.5);

    // Coffee / Tea Mug + gentle rising steam
    const mugX = propX + 124;
    const mugY = deskTopY - 8;
    g.fillStyle = "#FFFDF9";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.8;
    g.beginPath();
    g.roundRect(mugX, mugY, 34, 38, 6);
    g.fill();
    g.stroke();
    // Mug stripe in department color
    g.fillStyle = pal.accentHex || "#428EFF";
    g.fillRect(mugX + 2, mugY + 12, 30, 10);
    // Mug handle
    g.beginPath();
    g.arc(mugX + 35, mugY + 19, 8, -Math.PI / 2, Math.PI / 2);
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 2.4;
    g.stroke();
    // Rising steam wisps
    g.strokeStyle = "rgba(255, 255, 255, 0.58)";
    g.lineWidth = 1.8;
    g.lineCap = "round";
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const sx = mugX + 11 + sIdx * 11;
      const phase = tick * 0.06 + sIdx * 1.8;
      g.beginPath();
      g.moveTo(sx, mugY - 4);
      g.quadraticCurveTo(sx + Math.sin(phase) * 5, mugY - 13, sx - Math.sin(phase) * 3, mugY - 22);
      g.stroke();
    }

    // Center-bottom subtle mechanical keyboard silhouette (doesn't overlap mini-dock)
    const kbW = 210;
    const kbX = W / 2 - kbW / 2 + px * 1.1;
    const kbY = deskTopY + 18;
    g.fillStyle = "#F4F0E6";
    g.strokeStyle = DARK_EDGE;
    g.lineWidth = 1.6;
    g.beginPath();
    g.roundRect(kbX, kbY, kbW, 38, 6);
    g.fill();
    g.stroke();
    g.fillStyle = "#D6CEC0";
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 11; col++) {
        g.fillRect(kbX + 9 + col * 17.5, kbY + 7 + row * 12, 13, 8);
      }
    }

    g.restore();
  }

  // ---------- Layer 3C: Speech Bubbles inside Meeting POV ----------
  function drawPovBubble(g, x, y, text, isPrivate) {
    const txt = String(text || "").trim();
    if (!txt) return;
    const clipped = txt.length > 42 ? txt.slice(0, 41) + "…" : txt;
    g.save();
    g.font = "700 11.5px 'Google Sans', sans-serif";
    const tw = Math.min(300, Math.ceil(g.measureText(clipped).width) + 22);
    const bh = 26;
    const bx = clamp(Math.round(x - tw / 2), 14, LOGICAL_W - tw - 14);
    const by = clamp(Math.round(y - bh), 52, LOGICAL_H - 110);

    g.fillStyle = isPrivate ? "#FFF6CC" : "#FFFDF9";
    g.strokeStyle = isPrivate ? "#B45309" : DARK_EDGE;
    g.lineWidth = 1.6;
    g.beginPath();
    g.roundRect(bx, by, tw, bh, 8);
    g.fill();
    g.stroke();

    g.fillStyle = DARK_EDGE;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(clipped, bx + tw / 2, by + bh / 2 + 0.5);
    g.restore();
  }

  // ---------- Full Frame Renderer for Desk-POV Stage ----------
  function renderPovFrame(ts) {
    if (!stage || !stage.root || !document.body.contains(stage.root)) {
      close();
      return;
    }
    stage.raf = requestAnimationFrame(renderPovFrame);
    const tick = Math.floor((ts || 0) / 16);
    const timeSec = (ts || performance.now()) / 1000;

    // Smooth mouse parallax interpolation
    stage.curMx += (stage.targetMx - stage.curMx) * 0.10;
    stage.curMy += (stage.targetMy - stage.curMy) * 0.10;

    const snap = typeof sceneProvider === "function" ? sceneProvider() : null;
    const seat = getSeatDescriptor(snap);
    const view = computeDeskView(seat, stage.focusMode, stage.curMx, stage.curMy);

    // Update HUD seat tag if changed
    const zones = (snap && snap.ZONE_PALETTES) || {};
    const zTitle = (zones[seat.zoneKey] && zones[seat.zoneKey].title) || "Văn phòng";
    const seatLabel = seat.isGen6Table ? `${seat.code} · Bàn chung CLB` : `Bàn ${seat.code} · ${zTitle}`;
    if (stage.lastSeatLabel !== seatLabel) {
      stage.lastSeatLabel = seatLabel;
      stage.seatTag.textContent = `🪑 Góc nhìn từ ${seatLabel}`;
    }

    // Position the real <video> screen frame cleanly on the perspective wall
    const s = view.screen;
    const frameStyle = stage.screenFrame.style;
    frameStyle.left = `${(s.left / LOGICAL_W) * 100}%`;
    frameStyle.top = `${(s.top / LOGICAL_H) * 100}%`;
    frameStyle.width = `${(s.w / LOGICAL_W) * 100}%`;
    frameStyle.height = `${(s.h / LOGICAL_H) * 100}%`;
    frameStyle.transform = `perspective(1200px) rotateY(${view.yawDeg.toFixed(2)}deg)`;

    // 1. Background room canvas
    const bg = stage.bgCtx;
    bg.setTransform(DPR, 0, 0, DPR, 0, 0);
    bg.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
    const roomGeom = drawRoomBackground(bg, view, snap, seat, tick);

    // 2. Foreground canvas (Presenter + Audience + Viewer's Desk + Chat Bubbles)
    const fg = stage.fgCtx;
    fg.setTransform(DPR, 0, 0, DPR, 0, 0);
    fg.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    // 2A. Presenter standing beside the left edge of the projection screen
    const presenterId = stage.presenterId || (snap && snap.presenterId) || "";
    const deskRecords = (snap && snap.deskRecords) || [];
    const presenterRec = deskRecords.find((r) => r.person && r.person.id === presenterId) || null;
    const pZone = (presenterRec && presenterRec.zoneKey) || "Event";
    const pPal = zones[pZone] || { accentHex: "#428EFF" };
    const pFrames = snap && snap.getFrames ? snap.getFrames(pZone) : null;
    const pSpeaking = Boolean(snap && snap.isSpeaking && presenterId && snap.isSpeaking(presenterId));
    const pCam =
      presenterId && window.GDG_CLOUD && typeof window.GDG_CLOUD.getCamVideo === "function"
        ? window.GDG_CLOUD.getCamVideo(presenterId)
        : null;
    const pLabel =
      stage.presenterName ||
      (presenterRec && snap && snap.shortNameOf ? snap.shortNameOf(presenterRec.person) : "Người trình bày");
    const pIsMe = Boolean(snap && snap.me && presenterId && snap.me.id === presenterId);

    const pScale = view.focusMode ? 1.38 : 1.48 - view.depthNorm * 0.24;
    const presenterX = clamp(s.left - 34 * pScale - view.mx * 4.5, 58, s.left - 18);
    const presenterFootY = roomGeom.daisTopY + 26 - view.my * 2;
    const boardTarget = {
      x: s.left + Math.min(72, s.w * 0.14),
      y: s.top + s.h * 0.44,
    };

    if (presenterId || stage.presenterName) {
      drawPresenterFigure(fg, {
        x: presenterX,
        y: presenterFootY,
        scale: pScale,
        side: -1,
        frames: pFrames,
        accentHex: pPal.accentHex,
        label: pLabel,
        isMe: pIsMe,
        personId: presenterId,
        speaking: pSpeaking,
        camVideo: pCam,
        timeSec,
        targetPoint: boardTarget,
        pointerLen: 26,
      });
    }

    // 2B. Audience colleagues seated between viewer's desk and the screen
    const meId = snap && snap.me ? snap.me.id : "";
    const fwdX = view.dx / view.dist;
    const fwdY = (BOARD_GY - seat.gy) / view.dist;
    const rightX = -fwdY;
    const rightY = fwdX;

    const audience = [];
    deskRecords.forEach((rec) => {
      if (!rec || !rec.person || !rec.isOnline) return;
      const pid = rec.person.id;
      if (pid === meId || pid === presenterId) return;
      const pos = snap && snap.getPersonPos ? snap.getPersonPos(rec) : { gx: rec.gx, gy: rec.gy, outside: false };
      if (!pos || pos.outside) return;
      const vx = pos.gx - seat.gx;
      const vy = pos.gy - seat.gy;
      const forward = vx * fwdX + vy * fwdY;
      const right = vx * rightX + vy * rightY;
      if (forward <= 0.55 || forward >= view.dist - 0.35) return;
      const nx = right / (forward * 0.92 + 0.8);
      if (Math.abs(nx) > 1.08) return;
      audience.push({ rec, pid, forward, nx });
    });

    // Draw farthest colleagues first, with gentle horizontal de-overlap so no two colleagues stack!
    audience.sort((aItem, bItem) => bItem.forward - aItem.forward);
    const audiencePositions = new Map();
    const placedAudienceX = [];
    const minSeatY = s.top + s.h + 56; // keep colleague heads cleanly below the projection screen
    const maxSeatY = LOGICAL_H - (view.focusMode ? 54 : 84);

    audience.forEach((item) => {
      const depthRatio = clamp(item.forward / view.dist, 0.08, 0.95);
      let ax = LOGICAL_W * 0.5 + item.nx * LOGICAL_W * 0.44 - view.mx * (5 + (1 - depthRatio) * 6);
      // Keep audience clear of the presenter's left stage spot
      if (ax < presenterX + 68) ax = presenterX + 68 + placedAudienceX.length * 14;
      for (const prev of placedAudienceX) {
        if (Math.abs(ax - prev) < 58) {
          ax += ax >= prev ? 52 : -52;
        }
      }
      ax = clamp(ax, presenterX + 68, LOGICAL_W - 64);
      placedAudienceX.push(ax);

      const ay = lerp(maxSeatY, minSeatY, depthRatio) - view.my * 2.5;
      const aScale = clamp(0.62 + (1 - depthRatio) * 0.48, 0.60, 1.08) * (view.focusMode ? 0.85 : 1);
      const aPal = zones[item.rec.zoneKey] || { accentHex: "#428EFF" };
      const aSpeaking = Boolean(snap && snap.isSpeaking && snap.isSpeaking(item.pid));
      const aName = snap && snap.shortNameOf ? snap.shortNameOf(item.rec.person) : item.rec.person.name;
      drawAudienceBackFigure(fg, ax, ay, aScale, aPal.accentHex, aName, aSpeaking, tick);
      audiencePositions.set(item.pid, { x: ax, y: ay - 76 * aScale });
    });

    // 2C. Viewer's own foreground desk along the bottom edge
    drawForegroundDesk(fg, view, seat, snap, tick);

    // 2D. Live chat speech bubbles floating in the meeting scene
    const bubbles = (snap && snap.speechBubbles) || [];
    const now = Date.now();
    let genericIdx = 0;
    bubbles.forEach((b) => {
      if (!b || b.isExterior || now >= b.expiresAt || !b.text) return;
      let bx = null;
      let by = null;
      // Match presenter bubble
      if (b.author && pLabel && b.author === pLabel) {
        bx = presenterX;
        by = presenterFootY - 98 * pScale;
      } else {
        // Match visible audience member
        for (const item of audience) {
          const nm = snap && snap.shortNameOf ? snap.shortNameOf(item.rec.person) : "";
          if (nm && b.author === nm) {
            const p = audiencePositions.get(item.pid);
            if (p) {
              bx = p.x;
              by = p.y;
            }
            break;
          }
        }
      }
      if (bx == null) {
        // Viewer's own chat or colleague outside FOV: float cleanly on the right side above the desk (away from presenter!)
        bx = LOGICAL_W * 0.72;
        by = LOGICAL_H - 96 - genericIdx * 34;
        genericIdx++;
      }
      drawPovBubble(fg, bx, by, `${b.author ? b.author + ": " : ""}${b.text}`, Boolean(b.isPrivate));
    });
  }

  // ---------- Stage Lifecycle ----------
  function setProvider(fn) {
    sceneProvider = typeof fn === "function" ? fn : null;
  }

  function isOpen() {
    return Boolean(stage);
  }

  function close() {
    if (!stage) return;
    const s = stage;
    stage = null;
    if (s.raf) cancelAnimationFrame(s.raf);
    if (s.onPointerMove) s.root.removeEventListener("pointermove", s.onPointerMove);
    if (s.onPointerLeave) s.root.removeEventListener("pointerleave", s.onPointerLeave);
    if (document.fullscreenElement === s.root) {
      document.exitFullscreen().catch(() => {});
    }
    if (s.stageWrap) s.stageWrap.classList.remove("is-meeting-pov");
    if (s.root && s.root.parentNode) s.root.remove();
    const snap = typeof sceneProvider === "function" ? sceneProvider() : null;
    if (snap && typeof snap.onPovClose === "function") snap.onPovClose();
    if (typeof s.onClose === "function") s.onClose();
  }

  function open(opts) {
    const options = opts || {};
    const stageWrap = document.getElementById("px-stage-wrap");
    if (!stageWrap) return null;

    if (stage) close();

    const root = document.createElement("div");
    root.id = "px-meet-pov";
    root.className = "px-meet-pov";
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", "Góc nhìn cuộc họp từ bàn làm việc");
    root.innerHTML = `
      <canvas class="px-meet-pov-bg" width="${LOGICAL_W * DPR}" height="${LOGICAL_H * DPR}" aria-hidden="true"></canvas>
      <div class="px-meet-screen-frame">
        <div class="px-meet-screen-bezel">
          <span class="px-meet-dots" aria-hidden="true">
            <i style="background:#4285F4"></i><i style="background:#EA4335"></i><i style="background:#FBBC04"></i><i style="background:#34A853"></i>
          </span>
          <span class="px-screen-live">LIVE</span>
          <span class="px-meet-screen-title"></span>
        </div>
        <div class="px-meet-screen-surface">
          <video autoplay playsinline muted></video>
          <p class="px-screen-status" role="status"></p>
        </div>
      </div>
      <canvas class="px-meet-pov-fg" width="${LOGICAL_W * DPR}" height="${LOGICAL_H * DPR}" aria-hidden="true"></canvas>
      <div class="px-meet-pov-hud">
        <div class="px-meet-pov-pill js-seat-tag">🪑 Góc nhìn từ bàn của bạn</div>
        <div class="px-meet-pov-actions">
          <button type="button" class="px-md-btn js-toggle-angle" title="Chuyển giữa góc nhìn bàn làm việc và nhìn thẳng rõ nét">🎯 Xem thẳng</button>
          <button type="button" class="px-md-btn js-full" title="Phóng toàn màn hình" aria-label="Toàn màn hình">⛶</button>
          <button type="button" class="px-md-btn px-md-yellow js-close" title="Quay lại toàn cảnh văn phòng (Esc)">← Về phòng</button>
        </div>
      </div>`;

    stageWrap.appendChild(root);
    stageWrap.classList.add("is-meeting-pov");

    const bgCanvas = root.querySelector(".px-meet-pov-bg");
    const fgCanvas = root.querySelector(".px-meet-pov-fg");
    const screenFrame = root.querySelector(".px-meet-screen-frame");
    const video = root.querySelector("video");
    const titleEl = root.querySelector(".px-meet-screen-title");
    const statusEl = root.querySelector(".px-screen-status");
    const seatTag = root.querySelector(".js-seat-tag");
    const angleBtn = root.querySelector(".js-toggle-angle");
    const fullBtn = root.querySelector(".js-full");
    const closeBtn = root.querySelector(".js-close");

    stage = {
      root,
      stageWrap,
      bgCtx: bgCanvas.getContext("2d"),
      fgCtx: fgCanvas.getContext("2d"),
      screenFrame,
      video,
      titleEl,
      statusEl,
      seatTag,
      focusMode: false,
      presenterId: options.presenterId || "",
      presenterName: options.presenterName || "",
      curMx: 0,
      curMy: 0,
      targetMx: 0,
      targetMy: 0,
      lastSeatLabel: "",
      raf: 0,
      onClose: options.onClose || null,
    };

    const syncAngleBtn = () => {
      if (!stage) return;
      angleBtn.textContent = stage.focusMode ? "🪑 Góc bàn" : "🎯 Xem thẳng";
      angleBtn.setAttribute("aria-pressed", String(stage.focusMode));
    };

    angleBtn.onclick = () => {
      if (!stage) return;
      stage.focusMode = !stage.focusMode;
      syncAngleBtn();
    };
    screenFrame.ondblclick = () => {
      if (!stage) return;
      stage.focusMode = !stage.focusMode;
      syncAngleBtn();
    };
    fullBtn.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (root.requestFullscreen) root.requestFullscreen().catch(() => {});
    };
    closeBtn.onclick = () => close();

    stage.onPointerMove = (ev) => {
      if (!stage) return;
      const r = root.getBoundingClientRect();
      if (!r.width || !r.height) return;
      stage.targetMx = clamp(((ev.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      stage.targetMy = clamp(((ev.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    };
    stage.onPointerLeave = () => {
      if (!stage) return;
      stage.targetMx = 0;
      stage.targetMy = 0;
    };
    root.addEventListener("pointermove", stage.onPointerMove);
    root.addEventListener("pointerleave", stage.onPointerLeave);

    const snap = typeof sceneProvider === "function" ? sceneProvider() : null;
    if (snap && typeof snap.onPovOpen === "function") snap.onPovOpen();

    // Fade in on next frame for smooth transition from Isometric Office
    requestAnimationFrame(() => {
      if (stage && stage.root === root) root.classList.add("is-visible");
    });
    stage.raf = requestAnimationFrame(renderPovFrame);

    return {
      video,
      title: titleEl,
      status: statusEl,
      setPresenter(personId, name) {
        if (!stage) return;
        stage.presenterId = personId || "";
        stage.presenterName = name || "";
      },
      close,
    };
  }

  window.GDG_MEETING_STAGE = {
    drawPresenterFigure,
    setProvider,
    open,
    close,
    isOpen,
  };
})();

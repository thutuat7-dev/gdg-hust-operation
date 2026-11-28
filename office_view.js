(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  // ============================================================================
  // GDG-HUST 3D ISOMETRIC PIXEL-ART STUDIO ENGINE (v13 — Game Dev Story × SAMS)
  // - True 2:1 Integer Scanline Pixel-Art 3D Renderer (Zero blurry anti-aliasing!)
  // - Panoramic pixel windows overlooking HUST B1, C7 & Ta Quang Buu Library
  // - 4 GDG Brand Rooms: 2 Trưởng ban (Yellow), 6 Event (Blue), 2 HR (Green), 2 PR (Red)
  // - Strict Online/Offline: Offline = empty 3D pixel chair & dark screen;
  //   Online = animated 3D pixel character + overhead live task notification bubble!
  // - ALL-IN-ONE IN-STUDIO INTERACTION:
  //   * Click any desk/person -> Instant anchored popover with INLINE task assignment & status ticks!
  //   * Click Whiteboard / Kanban / HR Cabinet / PR Lounge / Vault -> Interactive live feature drawer right inside the studio!
  // ============================================================================

  const PRESENCE_KEY = "gdg-hust-ope-px3d-presence-v13";
  const PRESENCE_TTL = 45000;
  const TAB_ID = "pxtab_" + Math.random().toString(36).slice(2, 10);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_px3d_bus_v13");
    }
  } catch (_e) {
    presenceBus = null;
  }

  // Logical Pixel Buffer Size (scaled ~2x-2.3x with image-rendering: pixelated!)
  const PW = 580;
  const PH = 328;
  const OX = 278;
  const OY = 56;
  const TW = 14; // exact 2:1 pixel ratio (14px horizontal : 7px vertical per tile!)
  const TH = 7;

  function isoPx(tx, ty, tz) {
    const z = tz || 0;
    return [
      Math.round(OX + (tx - ty) * TW),
      Math.round(OY + (tx + ty) * TH - z),
    ];
  }

  function screenToTile(pxX, pxY) {
    const dx = (pxX - OX) / TW;
    const dy = (pxY - OY) / TH;
    return {
      x: Math.max(1.2, Math.min(18.2, (dy + dx) / 2)),
      y: Math.max(1.2, Math.min(15.8, (dy - dx) / 2)),
    };
  }

  // ---------- Crisp Integer Scanline Pixel Primitives (Zero Anti-Aliasing!) ----------
  function pxRect(ctx, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function pxLine(ctx, x0, y0, x1, y1, col) {
    let ax = x0 | 0;
    let ay = y0 | 0;
    const bx = x1 | 0;
    const by = y1 | 0;
    const dx = Math.abs(bx - ax);
    const sx = ax < bx ? 1 : -1;
    const dy = -Math.abs(by - ay);
    const sy = ay < by ? 1 : -1;
    let err = dx + dy;
    ctx.fillStyle = col;
    while (true) {
      ctx.fillRect(ax, ay, 1, 1);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        ax += sx;
      }
      if (e2 <= dx) {
        err += dx;
        ay += sy;
      }
    }
  }

  function pxPoly(ctx, pts, fillCol, strokeCol) {
    if (!pts || pts.length < 3) return;
    let minY = 9999;
    let maxY = -9999;
    for (let i = 0; i < pts.length; i++) {
      const py = pts[i][1] | 0;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    if (fillCol) {
      ctx.fillStyle = fillCol;
      for (let y = minY; y <= maxY; y++) {
        const nodes = [];
        let j = pts.length - 1;
        for (let i = 0; i < pts.length; i++) {
          const yi = pts[i][1];
          const yj = pts[j][1];
          const xi = pts[i][0];
          const xj = pts[j][0];
          if ((yi < y + 0.5 && yj >= y + 0.5) || (yj < y + 0.5 && yi >= y + 0.5)) {
            nodes.push(Math.round(xi + ((y + 0.5 - yi) / (yj - yi)) * (xj - xi)));
          }
          j = i;
        }
        nodes.sort((a, b) => a - b);
        for (let k = 0; k < nodes.length - 1; k += 2) {
          const xStart = nodes[k];
          const xEnd = nodes[k + 1];
          if (xEnd >= xStart) {
            ctx.fillRect(xStart, y, xEnd - xStart + 1, 1);
          }
        }
      }
    }
    if (strokeCol) {
      for (let i = 0; i < pts.length; i++) {
        const next = pts[(i + 1) % pts.length];
        pxLine(ctx, pts[i][0], pts[i][1], next[0], next[1], strokeCol);
      }
    }
  }

  // Extruded 3D Isometric Pixel Prism: tx..tx+tw, ty..ty+td, tz..tz+th (th in z-pixels)
  function pxPrism(ctx, tx, ty, tz, tw, td, th, topC, leftC, rightC, outC) {
    const stroke = outC === null ? null : outC || "#1E1F22";
    const t0 = isoPx(tx, ty, tz + th);
    const t1 = isoPx(tx + tw, ty, tz + th);
    const t2 = isoPx(tx + tw, ty + td, tz + th);
    const t3 = isoPx(tx, ty + td, tz + th);
    const b1 = isoPx(tx + tw, ty, tz);
    const b2 = isoPx(tx + tw, ty + td, tz);
    const b3 = isoPx(tx, ty + td, tz);

    if (th > 0) {
      pxPoly(ctx, [t3, t2, b2, b3], leftC, stroke);
      pxPoly(ctx, [t2, t1, b1, b2], rightC, stroke);
    }
    pxPoly(ctx, [t0, t1, t2, t3], topC, stroke);
  }

  function pxCarpet(ctx, tx, ty, tw, td, cMain, cCheck, cBorder) {
    const p0 = isoPx(tx, ty, 0);
    const p1 = isoPx(tx + tw, ty, 0);
    const p2 = isoPx(tx + tw, ty + td, 0);
    const p3 = isoPx(tx, ty + td, 0);
    pxPoly(ctx, [p0, p1, p2, p3], cMain, cBorder);
    // Subtle pixel checkerboard tile texture
    for (let ix = 0; ix < Math.floor(tw); ix++) {
      for (let iy = 0; iy < Math.floor(td); iy++) {
        if ((ix + iy) % 2 === 0) {
          const q0 = isoPx(tx + ix + 0.12, ty + iy + 0.12, 0);
          const q1 = isoPx(tx + ix + 0.88, ty + iy + 0.12, 0);
          const q2 = isoPx(tx + ix + 0.88, ty + iy + 0.88, 0);
          const q3 = isoPx(tx + ix + 0.12, ty + iy + 0.88, 0);
          pxPoly(ctx, [q0, q1, q2, q3], cCheck, null);
        }
      }
    }
    pxPoly(ctx, [p0, p1, p2, p3], null, cBorder);
  }

  // ---------- 12 Permanent 3D Pixel Desks Across the 4 Club Rooms ----------
  const DESK_SLOTS = {
    admin: [
      { code: "L-01", x: 2.2, y: 2.9 },
      { code: "L-02", x: 5.0, y: 2.9 },
    ],
    HR: [
      { code: "HR-01", x: 2.2, y: 10.6 },
      { code: "HR-02", x: 5.0, y: 10.6 },
    ],
    Event: [
      { code: "E-01", x: 10.2, y: 2.8 },
      { code: "E-02", x: 13.0, y: 2.8 },
      { code: "E-03", x: 15.8, y: 2.8 },
      { code: "E-04", x: 10.2, y: 6.5 },
      { code: "E-05", x: 13.0, y: 6.5 },
      { code: "E-06", x: 15.8, y: 6.5 },
    ],
    PR: [
      { code: "PR-01", x: 10.3, y: 11.4 },
      { code: "PR-02", x: 13.2, y: 11.4 },
    ],
  };

  // Interactive 3D Pixel Wall & Room Props (Hitboxes in tile space)
  const INTERACTIVE_PROPS = [
    { id: "vault", label: "Két Phân Quyền & Thẻ TV", color: "#34A853", tx: 1.2, ty: 1.2, tz: 26, walkX: 2.1, walkY: 2.5 },
    { id: "roadmap", label: "Bảng Lịch & Sự Kiện", color: "#FBBC04", tx: 0.4, ty: 5.2, tz: 32, walkX: 1.5, walkY: 5.3 },
    { id: "keeptrack", label: "Tủ Hồ Sơ HR (117 TV)", color: "#34A853", tx: 0.9, ty: 12.8, tz: 24, walkX: 1.9, walkY: 12.6 },
    { id: "kanban", label: "Bảng Thông Báo & Việc", color: "#EA4335", tx: 13.4, ty: 0.4, tz: 32, walkX: 13.4, walkY: 1.9 },
    { id: "pr_hub", label: "Bàn Họp & Đối Tác PR", color: "#4285F4", tx: 16.4, ty: 12.6, tz: 18, walkX: 15.2, walkY: 13.2 },
  ];

  const DOOR_POS = { x: 8.4, y: 15.6 };

  const MOOD_PRESETS = [
    { id: "auto", label: "Tự động hiện việc", dot: "#4285F4" },
    { id: "focus", label: "Đang chạy deadline!", dot: "#EA4335" },
    { id: "sync", label: "Cần phối hợp!", dot: "#FBBC04" },
    { id: "done", label: "Well done!", dot: "#34A853" },
  ];

  const studio = {
    hasEntered: false,
    mePos: { x: DOOR_POS.x, y: DOOR_POS.y },
    meFacingLeft: false,
    isWalking: false,
    tick: 0,
    rafId: null,
    waypoints: [],
    hoveredItem: null, // { type: 'desk'|'prop', id: string }
    activePopover: null, // { type: 'desk'|'prop', id: string, tab: string }
    simulatedOnline: {},
  };

  // ---------- Real Cross-Tab Presence + Shift Simulation ----------
  function getOnlineSet(currentMeId) {
    const now = Date.now();
    let map = {};
    try {
      const raw = localStorage.getItem(PRESENCE_KEY);
      if (raw) map = JSON.parse(raw) || {};
    } catch (_e) {
      map = {};
    }
    const next = {};
    Object.keys(map).forEach((k) => {
      if (map[k] && map[k].personId && now - (map[k].ts || 0) < PRESENCE_TTL) {
        next[k] = map[k];
      }
    });
    if (currentMeId) next[TAB_ID] = { personId: currentMeId, ts: now };
    try {
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(next));
    } catch (_e) {}

    const set = new Set();
    Object.values(next).forEach((v) => set.add(v.personId));
    if (currentMeId) set.add(currentMeId);
    Object.keys(studio.simulatedOnline).forEach((pid) => {
      if (studio.simulatedOnline[pid]) set.add(pid);
    });
    return set;
  }

  function clearTabPresence() {
    try {
      const raw = localStorage.getItem(PRESENCE_KEY);
      if (!raw) return;
      const map = JSON.parse(raw) || {};
      delete map[TAB_ID];
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(map));
      if (presenceBus) presenceBus.postMessage({ type: "sync" });
    } catch (_e) {}
  }
  window.addEventListener("beforeunload", clearTabPresence);

  function shortNameOf(name) {
    const parts = String(name || "").trim().split(/\s+/);
    return parts.length <= 2 ? parts.join(" ") : parts.slice(-2).join(" ");
  }

  function getPaletteForPerson(person) {
    if (!person || person.role === "admin") {
      return {
        shirt: "#FFBB00",
        shirtDark: "#CC8E00",
        shirtLight: "#FFE169",
        badge: "badge-yellow",
        room: "Bàn Trưởng Ban",
        hex: "#FFBB00",
      };
    }
    if (person.team === "HR") {
      return {
        shirt: "#34A853",
        shirtDark: "#1E7E38",
        shirtLight: "#6EE08E",
        badge: "badge-green",
        room: "Phòng Mảng HR",
        hex: "#34A853",
      };
    }
    if (person.team === "PR") {
      return {
        shirt: "#EA4335",
        shirtDark: "#B32217",
        shirtLight: "#FF7B70",
        badge: "badge-red",
        room: "Phòng Mảng PR",
        hex: "#EA4335",
      };
    }
    return {
      shirt: "#4285F4",
      shirtDark: "#1E5BC6",
      shirtLight: "#7EB1FF",
      badge: "badge-blue",
      room: "Phòng Mảng Event",
      hex: "#4285F4",
    };
  }

  // ---------- Pixel-Art Character Sprite Renderer (Canvas + Standalone SVG for Badges!) ----------
  function drawPixelCharacterOnCanvas(ctx, person, cx, cy, isSeated, isWalking, tick, facingLeft, hasUrgentFire) {
    const pal = getPaletteForPerson(person);
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hairColors = ["#231F20", "#4A2E1B", "#1E293B", "#5C3A21", "#2B2118"];
    const hairC = hairColors[num % hairColors.length];
    const hasGlasses = num % 3 === 1;
    const hasCap = num % 5 === 3;
    const bob = isWalking ? ((Math.floor(tick / 4) % 2 === 0) ? -2 : 0) : isSeated && (Math.floor(tick / 15) % 2 === 0) ? -1 : 0;
    const x = Math.round(cx);
    const y = Math.round(cy + bob);

    // Optional Game Dev Story Urgent Pixel Fire Aura!
    if (hasUrgentFire && isSeated) {
      const flick = Math.floor(tick / 5) % 2;
      pxRect(ctx, x - 9, y - 20 - flick, 18, 16 + flick, "rgba(255, 81, 69, 0.32)");
      pxRect(ctx, x - 7, y - 23 + flick, 4, 5, "#FF5145");
      pxRect(ctx, x + 4, y - 22 - flick, 4, 5, "#FFBB00");
      pxRect(ctx, x - 1, y - 26 + flick, 3, 4, "#FF8C00");
    }

    // Ground pixel shadow
    pxRect(ctx, x - 6, cy + 1, 12, 3, "rgba(20, 22, 28, 0.28)");

    // Legs / Shoes
    if (!isSeated) {
      const stepL = isWalking && Math.floor(tick / 4) % 2 === 0 ? -1 : 0;
      const stepR = isWalking && Math.floor(tick / 4) % 2 === 1 ? -1 : 0;
      pxRect(ctx, x - 4, y - 4 + stepL, 3, 5, "#1E1F22");
      pxRect(ctx, x + 1, y - 4 + stepR, 3, 5, "#1E1F22");
    }

    // Pixel Torso (GDG Team Shirt with crisp 1px #1E1F22 outline!)
    pxRect(ctx, x - 6, y - 13, 12, 10, "#1E1F22");
    pxRect(ctx, x - 5, y - 12, 10, 8, pal.shirt);
    pxRect(ctx, x - 5, y - 12, 3, 8, pal.shirtLight);
    pxRect(ctx, x + 3, y - 12, 2, 8, pal.shirtDark);
    // White Club Lanyard pixel detail
    pxRect(ctx, x - 1, y - 11, 2, 4, "#FFFFFF");

    // Typing / Swinging Pixel Arms
    const armShift = isSeated && Math.floor(tick / 6) % 2 === 0 ? -1 : 0;
    pxRect(ctx, x - 7, y - 11 + armShift, 2, 6, "#1E1F22");
    pxRect(ctx, x - 6, y - 10 + armShift, 1, 4, "#FAD6B8");
    pxRect(ctx, x + 5, y - 11 - armShift, 2, 6, "#1E1F22");
    pxRect(ctx, x + 5, y - 10 - armShift, 1, 4, "#FAD6B8");

    // Pixel Head (12x11 crisp pixel head!)
    pxRect(ctx, x - 6, y - 24, 12, 11, "#1E1F22");
    pxRect(ctx, x - 5, y - 23, 10, 9, "#FAD6B8");
    pxRect(ctx, x + 3, y - 23, 2, 9, "#E5B896");

    // Pixel Hair / Cap
    pxRect(ctx, x - 6, y - 25, 12, 4, "#1E1F22");
    pxRect(ctx, x - 5, y - 24, 10, 3, hasCap ? pal.shirt : hairC);
    if (num % 2 === 0) {
      pxRect(ctx, x - 6, y - 22, 2, 4, hairC);
      pxRect(ctx, x + 4, y - 22, 2, 4, hairC);
    }

    // Crown pixel for Trưởng Ban
    if (person && person.role === "admin") {
      pxRect(ctx, x - 3, y - 27, 6, 2, "#FFBB00");
      pxRect(ctx, x - 3, y - 28, 1, 1, "#FFBB00");
      pxRect(ctx, x, y - 28, 1, 1, "#FFBB00");
      pxRect(ctx, x + 2, y - 28, 1, 1, "#FFBB00");
    }

    // Eyes & Glasses
    const eyeDir = facingLeft ? -1 : 1;
    pxRect(ctx, x - 3 + eyeDir, y - 19, 2, 2, "#1E1F22");
    pxRect(ctx, x + 2 + eyeDir, y - 19, 2, 2, "#1E1F22");
    if (hasGlasses) {
      pxRect(ctx, x - 4 + eyeDir, y - 20, 4, 1, "#1E1F22");
      pxRect(ctx, x + 1 + eyeDir, y - 20, 4, 1, "#1E1F22");
    }
  }

  // Crisp 8-bit Pixel Portrait SVG (for ID cards, Popovers & Crew Dock — matches Club Pixel Style!)
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 42;
    const pal = getPaletteForPerson(person);
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hairColors = ["#231F20", "#4A2E1B", "#1E293B", "#5C3A21", "#2B2118"];
    const hairC = hairColors[num % hairColors.length];
    const hasGlasses = num % 3 === 1;
    const isLead = person && person.role === "admin";

    return `
      <svg viewBox="0 0 16 16" width="${sz}" height="${sz}" shape-rendering="crispEdges" aria-hidden="true" style="display:block;image-rendering:pixelated;">
        ${isLead ? `<rect x="6" y="0" width="4" height="1" fill="#FFBB00"/><rect x="5" y="1" width="6" height="1" fill="#1E1F22"/>` : ""}
        <!-- Hair & Head Outline -->
        <rect x="4" y="2" width="8" height="8" fill="#1E1F22"/>
        <rect x="5" y="2" width="6" height="2" fill="${hairC}"/>
        <rect x="5" y="4" width="6" height="5" fill="#FAD6B8"/>
        <rect x="9" y="4" width="2" height="5" fill="#E5B896"/>
        <!-- Eyes -->
        <rect x="6" y="5" width="1" height="2" fill="#1E1F22"/>
        <rect x="9" y="5" width="1" height="2" fill="#1E1F22"/>
        ${hasGlasses ? `<rect x="5" y="5" width="3" height="1" fill="#1E1F22"/><rect x="8" y="5" width="3" height="1" fill="#1E1F22"/>` : ""}
        <!-- Body -->
        <rect x="3" y="10" width="10" height="5" fill="#1E1F22"/>
        <rect x="4" y="10" width="8" height="4" fill="${pal.shirt}"/>
        <rect x="4" y="10" width="2" height="4" fill="${pal.shirtLight}"/>
        <rect x="7" y="10" width="2" height="3" fill="#FFFFFF"/>
      </svg>
    `;
  }

  // ---------- Draw Panoramic HUST Campus Skyline Windows & 3D Pixel Cutaway Room ----------
  function drawStudioArchitecture(ctx, tick, hoveredPropId) {
    ctx.clearRect(0, 0, PW, PH);

    // 1. Thick 3D Extruded Floor Slab & Parquet Wood Base
    pxPrism(ctx, 0, 0, -7, 19, 16.8, 7, "#E8D5B7", "#C6AE8B", "#AD9472", "#1E1F22");

    // Subtle Parquet Wood Plank Lines on Corridor
    for (let gx = 1; gx < 19; gx++) {
      const a = isoPx(gx, 0.4, 0);
      const b = isoPx(gx, 16.6, 0);
      pxLine(ctx, a[0], a[1], b[0], b[1], "rgba(155, 122, 82, 0.25)");
    }
    for (let gy = 1; gy < 16; gy++) {
      const a = isoPx(0.4, gy, 0);
      const b = isoPx(18.8, gy, 0);
      pxLine(ctx, a[0], a[1], b[0], b[1], "rgba(155, 122, 82, 0.25)");
    }

    // 2. 4 GDG Brand-Colored Pixel Carpets (2 Trưởng ban, 2 HR, 6 Event, 2 PR)
    pxCarpet(ctx, 1.4, 1.5, 6.3, 5.2, "#FFF2BA", "#FFE787", "#C98A00"); // Trưởng ban (Yellow)
    pxCarpet(ctx, 1.4, 9.2, 6.3, 5.4, "#D2F4DF", "#BCEAD0", "#23823C"); // HR (Green)
    pxCarpet(ctx, 9.3, 1.5, 9.1, 7.6, "#D6E6FF", "#C0D8FF", "#2563EB"); // Event (Blue - Largest!)
    pxCarpet(ctx, 9.3, 10.1, 8.2, 4.9, "#FFDAD6", "#FFC7C2", "#C5221F"); // PR (Red)

    // Entrance Check-in Welcome Mat ("GDG CLB")
    pxCarpet(ctx, 7.6, 15.1, 2.2, 1.4, "#4A5568", "#2D3748", "#1E1F22");

    // 3. 3D Cutaway Back-Left & Back-Right Walls (height = 42px)
    pxPrism(ctx, 0, 0, 0, 0.45, 16.8, 42, "#EAE3D2", "#DFD6C3", "#F5F0E4", "#1E1F22");
    pxPrism(ctx, 0, 0, 0, 19, 0.45, 42, "#EAE3D2", "#F8F4EA", "#E6DEC9", "#1E1F22");

    // 4. Game Dev Story Panoramic Isometric Pixel Windows (with HUST B1/C7/Library Skyline!)
    function drawIsoWindowLeft(wy, wd, buildingColor) {
      const p0 = isoPx(0.46, wy, 35);
      const p1 = isoPx(0.46, wy + wd, 35);
      const p2 = isoPx(0.46, wy + wd, 16);
      const p3 = isoPx(0.46, wy, 16);
      pxPoly(ctx, [p0, p1, p2, p3], "#BCE3FF", "#1E1F22");
      // Tiny HUST Campus Skyline Silhouette inside window!
      const b0 = isoPx(0.46, wy + 0.5, 25);
      const b1 = isoPx(0.46, wy + wd * 0.55, 25);
      const b2 = isoPx(0.46, wy + wd * 0.55, 16);
      const b3 = isoPx(0.46, wy + 0.5, 16);
      pxPoly(ctx, [b0, b1, b2, b3], buildingColor, null);
      // Window Mullion Bar
      const m0 = isoPx(0.46, wy + wd / 2, 35);
      const m1 = isoPx(0.46, wy + wd / 2, 16);
      pxLine(ctx, m0[0], m0[1], m1[0], m1[1], "#4A5568");
    }

    function drawIsoWindowRight(wx, ww, buildingColor) {
      const p0 = isoPx(wx, 0.46, 35);
      const p1 = isoPx(wx + ww, 0.46, 35);
      const p2 = isoPx(wx + ww, 0.46, 16);
      const p3 = isoPx(wx, 0.46, 16);
      pxPoly(ctx, [p0, p1, p2, p3], "#C7E8FF", "#1E1F22");
      const b0 = isoPx(wx + 0.4, 0.46, 26);
      const b1 = isoPx(wx + ww * 0.5, 0.46, 26);
      const b2 = isoPx(wx + ww * 0.5, 0.46, 16);
      const b3 = isoPx(wx + 0.4, 0.46, 16);
      pxPoly(ctx, [b0, b1, b2, b3], buildingColor, null);
      const m0 = isoPx(wx + ww / 2, 0.46, 35);
      const m1 = isoPx(wx + ww / 2, 0.46, 16);
      pxLine(ctx, m0[0], m0[1], m1[0], m1[1], "#4A5568");
    }

    drawIsoWindowLeft(7.2, 3.0, "#3EBC5C"); // Library green outside window
    drawIsoWindowRight(3.2, 3.8, "#428EFF"); // B1 blue outside window
    drawIsoWindowRight(7.6, 3.2, "#FFBB00"); // C7 yellow outside window

    // 5. Interactive Wall Props:
    // (a) 3D Pixel Whiteboard on Left Wall ("Bảng Lịch & Sự kiện")
    const wbHi = hoveredPropId === "roadmap" ? "#FFF8C5" : "#FFFFFF";
    pxPrism(ctx, 0.46, 3.3, 14, 0.2, 3.2, 20, "#CBD5E1", "#94A3B8", wbHi, "#1E1F22");
    // Pixel chart bars on Whiteboard
    const wba = isoPx(0.68, 3.9, 28);
    const wbb = isoPx(0.68, 5.7, 25);
    pxLine(ctx, wba[0], wba[1], wbb[0], wbb[1], "#EA4335");
    pxLine(ctx, wba[0], wba[1] + 5, wbb[0], wbb[1] + 4, "#4285F4");

    // (b) 3D Pixel Kanban Sticky Wall on Right Wall ("Bảng Thông Báo & Công Việc")
    const kbHi = hoveredPropId === "kanban" ? "#FFF8C5" : "#FDFBF7";
    pxPrism(ctx, 11.4, 0.46, 13, 5.6, 0.2, 21, "#D97706", kbHi, "#B45309", "#1E1F22");
    const stickyColors = ["#FFBB00", "#428EFF", "#FF5145", "#3EBC5C"];
    for (let sc = 0; sc < 4; sc++) {
      pxPrism(ctx, 11.8 + sc * 1.25, 0.67, 24, 0.85, 0.06, 6, stickyColors[sc], stickyColors[sc], stickyColors[sc], "#1E1F22");
      if (sc < 3) {
        pxPrism(ctx, 11.8 + sc * 1.25, 0.67, 16, 0.85, 0.06, 6, stickyColors[(sc + 1) % 4], stickyColors[(sc + 1) % 4], stickyColors[(sc + 1) % 4], "#1E1F22");
      }
    }
  }

  // ---------- Depth-Sorted 3D Pixel Furniture & Workstations ----------
  function drawWorkstation3DPixel(ctx, slot, person, isOnline, isSelected, isHovered, openCount, tick) {
    const x = slot.x;
    const y = slot.y;
    const pal = getPaletteForPerson(person);
    const isLead = person && person.role === "admin";

    // Highlight floor plate when selected or hovered
    if (isSelected || isHovered) {
      const h0 = isoPx(x - 0.2, y - 0.2, 0);
      const h1 = isoPx(x + 2.1, y - 0.2, 0);
      const h2 = isoPx(x + 2.1, y + 1.85, 0);
      const h3 = isoPx(x - 0.2, y + 1.85, 0);
      pxPoly(ctx, [h0, h1, h2, h3], isSelected ? "rgba(255, 255, 255, 0.72)" : "rgba(255, 255, 255, 0.45)", "#1E1F22");
    }

    // 3D Pixel Desk Pedestals & Warm Wood / Cream Tabletop (Game Dev Story Desk!)
    const topCol = isLead ? "#E6B87D" : "#F8F5EC";
    const leftCol = isLead ? "#C89658" : "#DFD9C8";
    const rightCol = isLead ? "#A8793E" : "#C7BFA9";

    pxPrism(ctx, x + 0.05, y + 0.08, 0, 0.32, 0.92, 10, topCol, leftCol, rightCol, "#1E1F22");
    pxPrism(ctx, x + 1.38, y + 0.08, 0, 0.52, 0.92, 10, "#FFFFFF", "#E2E8F0", "#CBD5E1", "#1E1F22");
    pxPrism(ctx, x, y, 10, 1.95, 1.08, 3, topCol, leftCol, rightCol, "#1E1F22");

    // Monitor Stand + 3D Pixel Monitor (Glowing & Animated if Online; Dark Standby if Offline!)
    const scrMain = isOnline ? pal.shirt : "#262B36";
    const scrAlt = isOnline && Math.floor(tick / 10) % 2 === 0 ? "#FFFFFF" : pal.shirtLight;
    pxPrism(ctx, x + 0.78, y + 0.22, 13, 0.36, 0.18, 2, "#94A3B8", "#64748B", "#475569", "#1E1F22");
    pxPrism(ctx, x + 0.48, y + 0.24, 15, 0.96, 0.12, 9, "#334155", scrMain, "#1E293B", "#1E1F22");
    if (isOnline) {
      const sp = isoPx(x + 0.72, y + 0.38, 21);
      pxRect(ctx, sp[0] - 3, sp[1], 6, 1, scrAlt);
      pxRect(ctx, sp[0] - 2, sp[1] + 2, 4, 1, "#FFFFFF");
    }

    // Pixel Keyboard & Team-Colored Mug
    pxPrism(ctx, x + 0.62, y + 0.62, 13, 0.62, 0.26, 1, "#FFFFFF", "#CBD5E1", "#94A3B8", "#1E1F22");
    pxPrism(ctx, x + 1.54, y + 0.64, 13, 0.2, 0.2, 4, "#FFFFFF", pal.shirt, pal.shirtDark, "#1E1F22");

    // If OFFLINE and has pending tasks on desk -> cute pixel yellow folder/envelope waiting on desk!
    if (!isOnline && openCount > 0) {
      const bobFolder = Math.floor(tick / 12) % 2;
      pxPrism(ctx, x + 0.14, y + 0.55, 13 + bobFolder, 0.36, 0.28, 2, "#FFBB00", "#E09E00", "#B87D00", "#1E1F22");
    }

    // If OFFLINE -> Empty 3D Pixel Swivel Chair tucked cleanly behind desk!
    if (!isOnline) {
      drawChair3DPixel(ctx, x + 0.64, y + 0.92);
    }
  }

  function drawChair3DPixel(ctx, cx, cy) {
    pxPrism(ctx, cx + 0.2, cy + 0.2, 0, 0.22, 0.22, 5, "#475569", "#334155", "#1E293B", "#1E1F22");
    pxPrism(ctx, cx, cy, 5, 0.65, 0.6, 3, "#4A5568", "#2D3748", "#1A202C", "#1E1F22");
    pxPrism(ctx, cx, cy + 0.45, 8, 0.65, 0.16, 8, "#4A5568", "#374151", "#1F2937", "#1E1F22");
  }

  function drawRoomPropsList(hoveredPropId, tick) {
    return [
      // 1. Corner Steel Safe + Trophy ("vault")
      {
        depth: 1.5 + 1.5,
        draw: (ctx) => {
          const hi = hoveredPropId === "vault" ? "#E2F5EA" : "#CBD5E1";
          pxPrism(ctx, 0.7, 0.7, 0, 1.5, 1.4, 24, hi, "#94A3B8", "#64748B", "#1E1F22");
          const dial = isoPx(1.4, 2.12, 12);
          pxRect(ctx, dial[0] - 2, dial[1] - 2, 5, 5, "#FFBB00");
          // Golden Club Trophy on top of Vault!
          pxPrism(ctx, 1.15, 1.15, 24, 0.5, 0.5, 7, "#FFE169", "#FFBB00", "#CC8E00", "#1E1F22");
        },
      },
      // 2. HR Green KeepTrack Filing Cabinets + Lush Pixel Plants ("keeptrack")
      {
        depth: 0.9 + 12.8,
        draw: (ctx) => {
          const hi = hoveredPropId === "keeptrack" ? "#A7F3D0" : "#6EE7B7";
          pxPrism(ctx, 0.55, 11.8, 0, 0.85, 1.9, 23, hi, "#34A853", "#1E7E38", "#1E1F22");
          // Pixel Plant beside HR
          pxPrism(ctx, 0.65, 8.2, 0, 0.65, 0.65, 8, "#FFFFFF", "#E2E8F0", "#CBD5E1", "#1E1F22");
          const pt = isoPx(0.95, 8.5, 10);
          pxRect(ctx, pt[0] - 6, pt[1] - 10, 12, 9, "#1E1F22");
          pxRect(ctx, pt[0] - 5, pt[1] - 9, 10, 7, "#34A853");
          pxRect(ctx, pt[0] - 3, pt[1] - 12, 6, 4, "#4ADE80");
        },
      },
      // 3. PR Red Vending Machine + Sofa Meeting Lounge ("pr_hub" — Game Dev Story Signature!)
      {
        depth: 16.5 + 12.8,
        draw: (ctx) => {
          const hi = hoveredPropId === "pr_hub" ? "#FCA5A5" : "#FF5145";
          // Red Pixel Vending Machine
          pxPrism(ctx, 16.8, 10.6, 0, 1.1, 1.2, 25, hi, "#EA4335", "#B32217", "#1E1F22");
          const vm = isoPx(16.8, 11.2, 16);
          pxRect(ctx, vm[0] - 4, vm[1] - 4, 6, 8, "#E0F2FE");
          // Cozy Meeting Sofa + Coffee Table
          pxPrism(ctx, 15.2, 12.8, 0, 2.1, 1.1, 6, "#FFF1F0", "#FECACA", "#F87171", "#1E1F22");
          pxPrism(ctx, 15.2, 13.65, 6, 2.1, 0.3, 7, "#FF6F63", "#EA4335", "#B91C1C", "#1E1F22");
          pxPrism(ctx, 15.5, 11.8, 0, 1.4, 0.7, 5, "#FDE68A", "#F59E0B", "#B45309", "#1E1F22");
        },
      },
      // 4. Low 3D Pixel Room Dividers (Wood + Frosted Glass)
      {
        depth: 8.3 + 4.1,
        draw: (ctx) => {
          pxPrism(ctx, 8.2, 1.6, 0, 0.22, 5.0, 11, "#FFFFFF", "#CBD5E1", "#94A3B8", "#1E1F22");
        },
      },
      {
        depth: 8.3 + 11.8,
        draw: (ctx) => {
          pxPrism(ctx, 8.2, 9.5, 0, 0.22, 5.0, 11, "#FFFFFF", "#CBD5E1", "#94A3B8", "#1E1F22");
        },
      },
      // 5. Pixel Club Black Cat Sitting on the Studio Rug!
      {
        depth: 8.8 + 8.9,
        draw: (ctx) => {
          const cp = isoPx(8.7, 8.9, 0);
          const tailWag = Math.floor(tick / 14) % 2;
          pxRect(ctx, cp[0] - 4, cp[1] - 7, 8, 7, "#1E1F22");
          pxRect(ctx, cp[0] - 4, cp[1] - 9, 2, 2, "#1E1F22");
          pxRect(ctx, cp[0] + 2, cp[1] - 9, 2, 2, "#1E1F22");
          pxRect(ctx, cp[0] - 2, cp[1] - 6, 1, 1, "#FFBB00");
          pxRect(ctx, cp[0] + 1, cp[1] - 6, 1, 1, "#FFBB00");
          pxRect(ctx, cp[0] + 4, cp[1] - 4 - tailWag, 3, 2, "#1E1F22");
        },
      },
    ];
  }

  function getOpenTasksForPerson(state, person) {
    return state.tasks.filter((t) => {
      if (t.status === "Hoàn thành" || t.status === "Hủy") return false;
      if (person.role === "admin") return t.owner === person.id || t.support === person.id;
      if (t.audience === "team" && t.team === person.team) {
        const st = t.progress && t.progress[person.id];
        return st !== "Hoàn thành";
      }
      return t.owner === person.id || t.support === person.id;
    });
  }

  // ============================================================================
  // MAIN RENDERER: FULL-WIDTH 3D PIXEL STUDIO + IN-ROOM POPOVERS & FEATURE WINDOWS
  // ============================================================================
  function renderVirtualOfficeSection(ctx, mountEl) {
    if (!mountEl) return;
    const {
      state,
      me,
      esc,
      formatShortDateVN,
      formatDateVN,
      badgeClass,
      saveState,
      pushUndo,
      showToast,
      renderApp,
      openTaskEdit,
      nudgeTaskById,
    } = ctx;

    if (!state.officeMoods) state.officeMoods = {};
    if (studio.rafId) {
      cancelAnimationFrame(studio.rafId);
      studio.rafId = null;
    }

    const onlineSet = getOnlineSet(me.id);

    // Map all 12 real accounts to their permanent 3D pixel desks
    const admins = state.people.filter((p) => p.role === "admin");
    const hrMembers = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
    const eventMembers = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
    const prMembers = state.people.filter((p) => p.role !== "admin" && p.team === "PR");

    const desks = [];
    function mapRoom(list, slots, roomKey) {
      slots.forEach((slot, i) => {
        const p = list[i];
        if (!p) return;
        const openTasks = getOpenTasksForPerson(state, p);
        const hasUrgent = openTasks.some((t) => t.priority === "Cao" || t.status === "Bị chặn" || !t.due);
        desks.push({
          slot,
          person: p,
          roomKey,
          isOnline: onlineSet.has(p.id),
          openTasks,
          hasUrgent,
        });
      });
    }
    mapRoom(admins, DESK_SLOTS.admin, "admin");
    mapRoom(hrMembers, DESK_SLOTS.HR, "HR");
    mapRoom(eventMembers, DESK_SLOTS.Event, "Event");
    mapRoom(prMembers, DESK_SLOTS.PR, "PR");

    const myDesk = desks.find((d) => d.person.id === me.id) || desks[0];
    const myChairPos = { x: myDesk.slot.x + 0.95, y: myDesk.slot.y + 1.15 };

    const onlineCount = desks.filter((d) => d.isOnline).length;
    const emptyCount = desks.length - onlineCount;
    const openAll = state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy");
    const upcomingEvs = state.events.filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy");
    const lockedEvs = state.events.filter((e) => e.lockedForMembers).length;
    const myMood = state.officeMoods[me.id] || "auto";

    mountEl.innerHTML = `
      <section class="px-studio-wrap" aria-label="Văn phòng 3D Pixel GDG-HUST Operation">
        <!-- Compact Top Studio Toolbar -->
        <div class="px-studio-topbar">
          <div class="px-topbar-left">
            <span class="px-live-badge"><i class="px-blink-dot"></i>LIVE 3D PIXEL</span>
            <h1 class="px-studio-title">Văn phòng GDG-HUST · Chào ${esc(shortNameOf(me.name))}!</h1>
            <span class="px-studio-meta"><strong>${onlineCount}</strong> đang ngồi làm · <strong>${emptyCount}</strong> bàn trống · Bấm trực tiếp vào <strong>người / bàn / bảng trên tường</strong> để thao tác ngay</span>
          </div>

          <div class="px-topbar-right">
            <button type="button" id="btn-px-my-desk" class="btn btn-yellow btn-sm">
              <span>Về bàn ${esc(myDesk.slot.code)}</span>
            </button>
          </div>
        </div>

        <!-- Retro Google 4-Dot Pixel Studio Frame -->
        <div class="px-studio-window">
          <div class="win-chrome-bar px-chrome-compact">
            <div class="win-dots" aria-hidden="true">
              <span class="wd-blue"></span><span class="wd-red"></span><span class="wd-yellow"></span><span class="wd-green"></span>
            </div>
            <span class="win-title-txt">GDG-HUST PIXEL CLUBHOUSE · 2 TRƯỞNG BAN · 6 EVENT · 2 HR · 2 PR</span>
            <div class="px-mood-inline">
              ${MOOD_PRESETS.map(
                (m) => `
                <button type="button" class="px-mood-pill ${myMood === m.id ? "is-active" : ""} js-px-mood" data-mood="${m.id}">
                  <i style="background:${m.dot};"></i>${esc(m.label)}
                </button>`
              ).join("")}
            </div>
          </div>

          <!-- Interactive 3D Isometric Pixel Stage -->
          <div id="px-stage-box" class="px-stage-box" tabindex="0">
            <canvas id="px-office-canvas" width="${PW}" height="${PH}" class="px-office-canvas"></canvas>

            <!-- Clickable Pixel Prop Callout Badges + Seated Member Live Task Notification Bubbles! -->
            <div id="px-html-hud" class="px-html-hud"></div>

            <!-- IN-STUDIO INTERACTIVE POPOVER / FEATURE WINDOW (Assign Tasks, Edit Events, Kanban, KeepTrack, Meetings RIGHT HERE!) -->
            <div id="px-inroom-modal" class="px-inroom-modal hidden" role="dialog" aria-live="polite"></div>
          </div>

          <!-- Compact Bottom Crew Presence Bar (Click to Walk/Assign; +Vào to Test Multi-User Online!) -->
          <div class="px-crew-strip">
            ${desks
              .map((d) => {
                const pal = getPaletteForPerson(d.person);
                const isSelf = d.person.id === me.id;
                const isAct =
                  studio.activePopover &&
                  studio.activePopover.type === "desk" &&
                  studio.activePopover.id === d.person.id;
                return `
                  <div class="px-crew-chip ${d.isOnline ? "is-on" : "is-off"} ${isAct ? "is-selected" : ""}">
                    <button type="button" class="px-crew-btn js-crew-click" data-person-id="${esc(d.person.id)}" title="Bấm để đi tới bàn & giao/xem việc của ${esc(d.person.name)}">
                      <span class="px-crew-ava" style="background:${pal.shirt}22;border-color:${pal.hex};">
                        ${renderPixelCharacterSvg(d.person, 22)}
                      </span>
                      <span class="px-crew-info">
                        <span class="px-crew-nm">${esc(shortNameOf(d.person.name))}${isSelf ? " ★" : ""}</span>
                        <span class="px-crew-st">
                          <i style="background:${d.isOnline ? "#34A853" : "#9AA0A6"};"></i>${esc(d.slot.code)}${d.openTasks.length ? ` · ${d.openTasks.length} việc` : ""}
                        </span>
                      </span>
                    </button>
                    ${
                      !isSelf
                        ? `<button type="button" class="px-sim-btn js-sim-online" data-person-id="${esc(d.person.id)}" title="${d.isOnline ? "Cho rời bàn (Offline)" : "Mô phỏng Online ngồi vào bàn"}">${d.isOnline ? "Rời" : "+Vào"}</button>`
                        : ""
                    }
                  </div>`;
              })
              .join("")}
          </div>
        </div>
      </section>
    `;

    const canvas = document.getElementById("px-office-canvas");
    const c2d = canvas.getContext("2d");
    c2d.imageSmoothingEnabled = false;
    const hudEl = document.getElementById("px-html-hud");
    const modalEl = document.getElementById("px-inroom-modal");
    const stageBox = document.getElementById("px-stage-box");

    // Entrance walk on fresh login!
    if (!studio.hasEntered) {
      studio.hasEntered = true;
      studio.mePos = { x: DOOR_POS.x, y: DOOR_POS.y };
      walkMeTo(myChairPos.x, myChairPos.y);
    } else if (!studio.waypoints.length && (!studio.mePos || !studio.mePos.x)) {
      studio.mePos = { x: myChairPos.x, y: myChairPos.y };
    }

    function pctPos(tx, ty, tz) {
      const [sx, sy] = isoPx(tx, ty, tz || 0);
      return {
        left: `${((sx / PW) * 100).toFixed(2)}%`,
        top: `${((sy / PH) * 100).toFixed(2)}%`,
      };
    }

    function chosenMoodIsAuto(val) {
      return !val || val === "auto";
    }

    // Build Overhead Task Notification Bubbles + Clickable Studio Prop Pills!
    function renderHudOverlays() {
      if (!hudEl) return;
      let html = "";

      // 1. 5 Interactive Wall/Room Prop Pills (Click opens live interactive drawer RIGHT IN THE STUDIO!)
      const propSummaries = {
        vault: `Két & TV (${lockedEvs}/${state.events.length} khóa)`,
        roadmap: `Lịch Sự Kiện (${upcomingEvs.length} sắp tới)`,
        keeptrack: `Tủ KeepTrack (${state.clubRoster.length} TV)`,
        kanban: `Bảng Việc (${openAll.length} mở)`,
        pr_hub: `Họp & BGK (${state.prPartners.length} ĐT)`,
      };
      const propPositions = {
        vault: { left: "47.5%", top: "7.5%" },
        roadmap: { left: "24.5%", top: "17.5%" },
        keeptrack: { left: "14.5%", top: "45.5%" },
        kanban: { left: "76.5%", top: "21.5%" },
        pr_hub: { left: "76.5%", top: "74.5%" },
      };

      INTERACTIVE_PROPS.forEach((pr) => {
        const pos = propPositions[pr.id];
        const isOpen =
          studio.activePopover && studio.activePopover.type === "prop" && studio.activePopover.id === pr.id;
        html += `
          <button type="button" class="px-prop-tag ${isOpen ? "is-active" : ""} js-hud-prop" data-prop="${pr.id}" style="left:${pos.left};top:${pos.top};">
            <i style="background:${pr.color};"></i>
            <span>${esc(propSummaries[pr.id])}</span>
          </button>
        `;
      });

      // 2. Room Floor Corner Mini-Labels
      html += `
        <span class="px-room-lbl rlbl-yellow" style="left:41%;top:43%;">TRƯỞNG BAN (2)</span>
        <span class="px-room-lbl rlbl-green" style="left:25%;top:69%;">PHÒNG HR (2)</span>
        <span class="px-room-lbl rlbl-blue" style="left:76%;top:54%;">PHÒNG EVENT (6)</span>
        <span class="px-room-lbl rlbl-red" style="left:46%;top:77%;">PHÒNG PR (2)</span>
      `;

      // 3. OVERHEAD LIVE TASK NOTIFICATION BUBBLES on ALL ONLINE SEATED MEMBERS!
      // ("ngồi ở bàn làm việc thì hiện trên đầu là đang còn việc này" — Clickable to act immediately!)
      desks.forEach((d) => {
        const isSelf = d.person.id === me.id;
        if (!d.isOnline) {
          // Offline desk: only show subtle pill if hovered OR if pending tasks wait on desk!
          const isHov =
            studio.hoveredItem && studio.hoveredItem.type === "desk" && studio.hoveredItem.id === d.person.id;
          if (isHov) {
            const p = pctPos(d.slot.x + 0.95, d.slot.y + 0.5, 22);
            html += `
              <button type="button" class="px-char-bubble is-offline-tip js-hud-desk" data-person-id="${esc(d.person.id)}" style="left:${p.left};top:${p.top};">
                <span>${esc(shortNameOf(d.person.name))} (Offline) · ${d.openTasks.length ? `Còn ${d.openTasks.length} việc chờ` : "Bàn trống"} · Bấm để giao việc</span>
              </button>
            `;
          }
          return;
        }

        // Determine position: if `isSelf`, follow `studio.mePos`!
        const cx = isSelf ? studio.mePos.x : d.slot.x + 0.95;
        const cy = isSelf ? studio.mePos.y : d.slot.y + 1.15;
        const pos = pctPos(cx, cy, 31);
        const isMeAwayFromOwnSeat =
          isSelf && Math.hypot(studio.mePos.x - myChairPos.x, studio.mePos.y - myChairPos.y) > 0.65;

        // When `me` walks over to visit a colleague's desk, place a compact `BẠN` tag right beneath `me`'s feet so it never touches their overhead bubble!
        if (isMeAwayFromOwnSeat && chosenMoodIsAuto(state.officeMoods[me.id])) {
          const footPos = pctPos(cx, cy, -10);
          html += `
            <button
              type="button"
              class="px-char-bubble b-yellow js-hud-desk"
              data-person-id="${esc(d.person.id)}"
              style="left:${footPos.left};top:${footPos.top};transform:translate(-50%, 0);"
              title="Bấm để mở bàn của bạn"
            >
              <span class="px-you-tag">BẠN</span>
            </button>
          `;
          return;
        }

        // Compute overhead task alert text!
        const chosenMood = state.officeMoods[d.person.id] || "auto";
        let bubbleLabel = "";
        let bubbleCls = "b-blue";

        if (chosenMood !== "auto") {
          const m = MOOD_PRESETS.find((x) => x.id === chosenMood);
          bubbleLabel = m ? m.label : "";
          bubbleCls = chosenMood === "done" ? "b-green" : chosenMood === "focus" ? "b-red" : "b-yellow";
        } else if (d.openTasks.length > 0) {
          const topTask = d.openTasks[0];
          const shortTitle =
            topTask.title.length > 22 ? topTask.title.slice(0, 21) + "…" : topTask.title;
          bubbleLabel =
            d.openTasks.length > 1
              ? `Còn ${d.openTasks.length} việc: ${shortTitle}`
              : `Đang còn: ${shortTitle}`;
          bubbleCls = d.hasUrgent ? "b-red" : "b-yellow";
        } else {
          bubbleLabel = "Đã xong hết việc!";
          bubbleCls = "b-green";
        }

        html += `
          <button
            type="button"
            class="px-char-bubble ${bubbleCls} js-hud-desk"
            data-person-id="${esc(d.person.id)}"
            style="left:${pos.left};top:${pos.top};"
            title="Bấm vào để xem & giao việc ngay tại bàn của ${esc(d.person.name)}"
          >
            ${isSelf ? `<span class="px-you-tag">BẠN</span>` : `<span class="px-who-tag">${esc(shortNameOf(d.person.name))}</span>`}
            <span>${esc(bubbleLabel)}</span>
          </button>
        `;
      });

      hudEl.innerHTML = html;

      hudEl.querySelectorAll(".js-hud-prop").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openPropStudioWindow(btn.dataset.prop);
        });
      });

      hudEl.querySelectorAll(".js-hud-desk").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openDeskPopover(btn.dataset.personId);
        });
      });
    }

    // ==========================================================================
    // ALL-IN-ONE IN-STUDIO POPOVERS & LIVE FEATURE WINDOWS (No Page Jump Needed!)
    // ==========================================================================
    function closeInRoomModal() {
      studio.activePopover = null;
      modalEl.classList.add("hidden");
      modalEl.innerHTML = "";
      renderHudOverlays();
    }

    function openDeskPopover(personId) {
      const d = desks.find((x) => x.person.id === personId);
      if (!d) return;
      if (personId === me.id) {
        walkMeTo(myChairPos.x, myChairPos.y);
      } else {
        walkMeTo(d.slot.x + 1.0, Math.min(15.6, d.slot.y + 1.95));
      }
      const prevTab =
        studio.activePopover && studio.activePopover.type === "desk" && studio.activePopover.id === personId
          ? studio.activePopover.tab
          : "personal";
      studio.activePopover = { type: "desk", id: personId, tab: prevTab };
      renderInRoomModal();
      renderHudOverlays();
    }

    function openPropStudioWindow(propId) {
      const pr = INTERACTIVE_PROPS.find((p) => p.id === propId);
      if (pr) walkMeTo(pr.walkX, pr.walkY);
      studio.activePopover = { type: "prop", id: propId, tab: "main" };
      renderInRoomModal();
      renderHudOverlays();
    }

    function renderInRoomModal() {
      if (!studio.activePopover) {
        modalEl.classList.add("hidden");
        return;
      }
      modalEl.classList.remove("hidden");

      // ---------- A. DIRECT DESK POPOVER (Inline Task Assignment + Tick Status + Shared Work!) ----------
      if (studio.activePopover.type === "desk") {
        const d = desks.find((x) => x.person.id === studio.activePopover.id) || myDesk;
        const target = d.person;
        const pal = getPaletteForPerson(target);
        const isMeDesk = target.id === me.id;
        const canEditTasks = isMeDesk || me.role === "admin";
        const tab = studio.activePopover.tab || "personal";

        const personalTasks =
          target.role === "admin"
            ? state.tasks.filter((t) => t.owner === target.id || t.support === target.id || (isMeDesk && t.status !== "Hoàn thành"))
            : state.tasks.filter((t) => t.owner === target.id || t.support === target.id);

        const sharedTasks =
          target.role === "admin"
            ? openAll
            : state.tasks.filter((t) => t.team === target.team && (t.audience === "team" || t.owner !== target.id));

        const list = tab === "personal" ? personalTasks : sharedTasks;

        // Position card smartly on the opposite side of the desk so you see the character AND the card!
        const [dsx] = isoPx(d.slot.x + 1, d.slot.y + 1, 10);
        const dockSideClass = dsx > PW * 0.52 ? "dock-left" : "dock-right";
        modalEl.className = `px-inroom-modal ${dockSideClass}`;

        modalEl.innerHTML = `
          <div class="px-pop-head" style="background:${pal.shirt}24;">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <div class="px-pop-ava" style="border-color:${pal.hex};">
                ${renderPixelCharacterSvg(target, 38)}
              </div>
              <div style="min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="badge ${pal.badge}">${esc(d.slot.code)} · ${esc(pal.room)}</span>
                  <span class="px-on-pill ${d.isOnline ? "on" : "off"}">${d.isOnline ? "● Đang ngồi bàn" : "○ Offline (Ghế trống)"}</span>
                </div>
                <strong class="px-pop-title">${esc(target.name)}</strong>
              </div>
            </div>
            <button type="button" class="px-close-x" id="px-pop-close" aria-label="Đóng">${ICONS.close}</button>
          </div>

          <!-- DIRECT INLINE QUICK-ASSIGN BAR (Zero Extra Modal Hop!) -->
          ${
            me.role === "admin" || isMeDesk
              ? `<form id="px-inline-assign-form" class="px-inline-assign">
                   <input
                     id="px-quick-title"
                     type="text"
                     required
                     placeholder="${isMeDesk ? "+ Thêm việc cho bạn..." : `+ Giao việc cho ${shortNameOf(target.name)}...`}"
                   />
                   <input id="px-quick-due" type="date" min="${new Date().toISOString().slice(0, 10)}" title="Hạn hoàn thành" />
                   <button type="submit" class="btn btn-primary btn-sm">Giao ngay</button>
                 </form>`
              : ""
          }

          <div class="px-pop-tabs">
            <button type="button" class="px-ptab ${tab === "personal" ? "is-active" : ""}" data-ptab="personal">
              ${isMeDesk ? "Việc của tôi" : "Việc tại bàn"} (${personalTasks.length})
            </button>
            <button type="button" class="px-ptab ${tab === "shared" ? "is-active" : ""}" data-ptab="shared">
              Việc chung ${target.role === "admin" ? "CLB" : target.team} (${sharedTasks.length})
            </button>
          </div>

          <div class="px-pop-body">
            ${
              list.length === 0
                ? `<div class="px-pop-empty">Chưa có đầu việc nào — gõ vào ô trên để giao ngay!</div>`
                : list
                    .map((t) => {
                      const eff =
                        t.audience === "team" && target.role === "member" && t.progress && t.progress[target.id]
                          ? t.progress[target.id]
                          : t.status;
                      const done = eff === "Hoàn thành";
                      return `
                        <div class="px-pop-task ${done ? "is-done" : ""}">
                          <input type="checkbox" class="tick-box js-pop-tick" data-tid="${esc(t.id)}" data-pid="${esc(target.id)}" ${done ? "checked" : ""} ${canEditTasks ? "" : "disabled"} />
                          <div class="px-pop-tmain js-pop-edit-task" data-tid="${esc(t.id)}">
                            <div class="px-pop-ttitle">${esc(t.title)}</div>
                            <div class="px-pop-tmeta">
                              <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                              <span>${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa chốt hạn"}</span>
                            </div>
                          </div>
                          ${
                            canEditTasks
                              ? `<select class="px-mini-sel js-pop-status" data-tid="${esc(t.id)}" data-pid="${esc(target.id)}">
                                  ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                                    .map((s) => `<option value="${s}" ${eff === s ? "selected" : ""}>${s}</option>`)
                                    .join("")}
                                </select>`
                              : `<span class="badge ${badgeClass(eff)}">${esc(eff)}</span>`
                          }
                          ${
                            me.role === "admin" && !done
                              ? `<button type="button" class="px-mini-mail js-pop-nudge" data-tid="${esc(t.id)}" title="Nhắc việc Gmail">${ICONS.mail}</button>`
                              : ""
                          }
                        </div>`;
                    })
                    .join("")
            }
          </div>
        `;

        document.getElementById("px-pop-close").addEventListener("click", closeInRoomModal);

        const quickForm = document.getElementById("px-inline-assign-form");
        if (quickForm) {
          quickForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const titleVal = document.getElementById("px-quick-title").value.trim();
            const dueVal = document.getElementById("px-quick-due").value;
            if (!titleVal) return;
            const assignedTeam =
              target.role === "admin" ? "Event" : target.team || "Event";
            pushUndo(`Đã giao "${titleVal}" cho ${shortNameOf(target.name)}`);
            const newTask = {
              id: `T-${Date.now().toString().slice(-5)}`,
              title: titleVal,
              team: assignedTeam,
              audience: "person",
              owner: target.id,
              support: "",
              due: dueVal || "",
              priority: "Cao",
              eventId: "",
              status: "Chưa bắt đầu",
              detail: "Giao trực tiếp tại bàn Văn phòng 3D",
              progress: {},
            };
            state.tasks.unshift(newTask);
            state.notifications.unshift({
              id: `N-${Date.now()}`,
              recipientId: target.id,
              recipientEmail: target.email,
              message: `Bạn vừa nhận việc mới tại bàn ${d.slot.code}: "${titleVal}"`,
              emailSentVia: "Giao trực tiếp tại bàn 3D",
              read: false,
            });
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        }

        modalEl.querySelectorAll(".px-ptab").forEach((b) => {
          b.addEventListener("click", () => {
            studio.activePopover.tab = b.dataset.ptab;
            renderInRoomModal();
          });
        });

        modalEl.querySelectorAll(".js-pop-tick").forEach((cb) => {
          cb.addEventListener("change", () => {
            const task = state.tasks.find((t) => t.id === cb.dataset.tid);
            if (!task) return;
            const nextSt = cb.checked ? "Hoàn thành" : "Đang làm";
            pushUndo(`${cb.checked ? "Hoàn thành" : "Mở lại"}: "${task.title}"`);
            const pid = cb.dataset.pid;
            const pObj = state.people.find((p) => p.id === pid);
            if (task.audience === "team" && pObj && pObj.role === "member") {
              if (!task.progress) task.progress = {};
              task.progress[pid] = nextSt;
            } else {
              task.status = nextSt;
            }
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        });

        modalEl.querySelectorAll(".js-pop-status").forEach((sel) => {
          sel.addEventListener("change", () => {
            const task = state.tasks.find((t) => t.id === sel.dataset.tid);
            if (!task) return;
            pushUndo(`Đổi trạng thái "${task.title}" → ${sel.value}`);
            const pid = sel.dataset.pid;
            const pObj = state.people.find((p) => p.id === pid);
            if (task.audience === "team" && pObj && pObj.role === "member") {
              if (!task.progress) task.progress = {};
              task.progress[pid] = sel.value;
            } else {
              task.status = sel.value;
            }
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        });

        modalEl.querySelectorAll(".js-pop-edit-task").forEach((el) => {
          el.addEventListener("click", () => {
            if (openTaskEdit) openTaskEdit(el.dataset.tid);
          });
        });

        modalEl.querySelectorAll(".js-pop-nudge").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (nudgeTaskById) nudgeTaskById(btn.dataset.tid);
          });
        });
        return;
      }

      // ---------- B. INTERACTIVE WALL / ROOM FEATURE WINDOWS (Do Everything Inside the Office!) ----------
      modalEl.className = "px-inroom-modal dock-center-wide";
      const pid = studio.activePopover.id;

      // 1) WHITEBOARD: Interactive Event Calendar, Add Event & Quick Checklist!
      if (pid === "roadmap") {
        modalEl.innerHTML = `
          <div class="px-pop-head" style="background:#FFF6D6;">
            <strong class="px-pop-title">Bảng Lịch & Hồ Sơ Sự Kiện Học Kỳ (${state.events.length})</strong>
            <div style="display:flex;align-items:center;gap:8px;">
              <a href="#events" class="btn btn-subtle btn-sm">Mở toàn màn hình →</a>
              <button type="button" class="px-close-x" id="px-pop-close" aria-label="Đóng">${ICONS.close}</button>
            </div>
          </div>

          ${
            me.role === "admin"
              ? `<form id="px-inline-event-form" class="px-inline-assign">
                   <input id="px-ev-name" type="text" required placeholder="+ Thêm nhanh sự kiện mới vào lịch CLB..." />
                   <input id="px-ev-date" type="date" />
                   <button type="submit" class="btn btn-yellow btn-sm">Thêm lịch</button>
                 </form>`
              : ""
          }

          <div class="px-pop-body px-grid-2col">
            ${state.events
              .map((ev) => {
                const locked = !!ev.lockedForMembers;
                const blocked = me.role !== "admin" && locked;
                const wb = state.eventWorkbooks[ev.id];
                const ckDone = wb ? wb.checklist.filter((c) => c.done).length : 0;
                const ckAll = wb ? wb.checklist.length : 0;
                return `
                  <div class="px-ev-mini-folder ${blocked ? "is-locked" : ""}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span class="date-tag">${esc(ev.date ? formatShortDateVN(ev.date) : "Dự kiến")}</span>
                      <div style="display:flex;align-items:center;gap:5px;">
                        <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                        ${
                          me.role === "admin"
                            ? `<button type="button" class="px-mini-mail js-inline-ev-lock" data-evid="${esc(ev.id)}" title="${locked ? "Mở khóa TV" : "Khóa TV"}">${locked ? ICONS.lock : ICONS.unlock}</button>`
                            : ""
                        }
                      </div>
                    </div>
                    <div style="font-weight:800;font-size:13.5px;margin-top:4px;">${esc(ev.name)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11.5px;color:var(--ink-secondary);">
                      <span>Checklist: ${ckDone}/${ckAll}</span>
                      ${!blocked ? `<a href="#event/${esc(ev.id)}/timeline" style="font-weight:800;color:var(--g-blue-ink);">Mở Mini-Sheet →</a>` : `<span>Đã khóa TV</span>`}
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        `;

        document.getElementById("px-pop-close").addEventListener("click", closeInRoomModal);
        const evForm = document.getElementById("px-inline-event-form");
        if (evForm) {
          evForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const nm = document.getElementById("px-ev-name").value.trim();
            const dt = document.getElementById("px-ev-date").value;
            if (!nm) return;
            pushUndo(`Đã thêm sự kiện "${nm}"`);
            const newId = `ev-${Date.now().toString().slice(-5)}`;
            const evObj = {
              id: newId,
              name: nm,
              date: dt || "",
              endDate: dt || "",
              phase: "Bổ sung tại Văn phòng 3D",
              type: "Sự kiện CLB",
              status: dt ? "Theo kế hoạch" : "Chờ chốt ngày",
              lockedForMembers: false,
              note: "",
            };
            state.events.push(evObj);
            state.eventWorkbooks[newId] = window.GDG_DATA.createDefaultEventWorkbook(evObj);
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        }
        modalEl.querySelectorAll(".js-inline-ev-lock").forEach((btn) => {
          btn.addEventListener("click", () => {
            const ev = state.events.find((x) => x.id === btn.dataset.evid);
            if (!ev) return;
            pushUndo(ev.lockedForMembers ? `Đã mở khóa "${ev.name}"` : `Đã khóa "${ev.name}"`);
            ev.lockedForMembers = !ev.lockedForMembers;
            saveState();
            renderInRoomModal();
            renderHudOverlays();
          });
        });
        return;
      }

      // 2) KANBAN BOARD: Interactive Quick Task Switchboard & Inline Dispatch!
      if (pid === "kanban") {
        modalEl.innerHTML = `
          <div class="px-pop-head" style="background:#FFE8E6;">
            <strong class="px-pop-title">Bảng Thông Báo & Điều Phối Công Việc (${openAll.length} đang mở)</strong>
            <div style="display:flex;align-items:center;gap:8px;">
              <a href="#tasks" class="btn btn-subtle btn-sm">Tường Kanban lớn →</a>
              <button type="button" class="px-close-x" id="px-pop-close" aria-label="Đóng">${ICONS.close}</button>
            </div>
          </div>

          ${
            me.role === "admin"
              ? `<form id="px-kanban-quick-add" class="px-inline-assign">
                   <input id="px-kb-title" type="text" required placeholder="+ Giao việc mới lên bảng thông báo..." />
                   <select id="px-kb-owner" class="px-mini-sel" style="height:30px;">
                     ${state.people
                       .filter((p) => p.role === "member")
                       .map((p) => `<option value="${esc(p.id)}">[${esc(p.team)}] ${esc(shortNameOf(p.name))}</option>`)
                       .join("")}
                   </select>
                   <button type="submit" class="btn btn-red btn-sm">Đăng việc</button>
                 </form>`
              : ""
          }

          <div class="px-pop-body">
            ${state.tasks
              .slice(0, 10)
              .map((t) => {
                const owner = state.people.find((p) => p.id === t.owner);
                return `
                  <div class="px-pop-task">
                    <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                    <div class="px-pop-tmain js-pop-edit-task" data-tid="${esc(t.id)}">
                      <div class="px-pop-ttitle">${esc(t.title)}</div>
                      <div class="px-pop-tmeta">${owner ? esc(shortNameOf(owner.name)) : "Cả mảng " + esc(t.team)} · ${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa chốt hạn"}</div>
                    </div>
                    <select class="px-mini-sel js-kb-inline-st" data-tid="${esc(t.id)}" ${me.role === "admin" || t.owner === me.id ? "" : "disabled"}>
                      ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                        .map((s) => `<option value="${s}" ${t.status === s ? "selected" : ""}>${s}</option>`)
                        .join("")}
                    </select>
                  </div>`;
              })
              .join("")}
          </div>
        `;

        document.getElementById("px-pop-close").addEventListener("click", closeInRoomModal);
        const kbForm = document.getElementById("px-kanban-quick-add");
        if (kbForm) {
          kbForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const title = document.getElementById("px-kb-title").value.trim();
            const ownerId = document.getElementById("px-kb-owner").value;
            const ownerObj = state.people.find((p) => p.id === ownerId);
            if (!title || !ownerObj) return;
            pushUndo(`Đã đăng việc "${title}"`);
            state.tasks.unshift({
              id: `T-${Date.now().toString().slice(-5)}`,
              title,
              team: ownerObj.team,
              audience: "person",
              owner: ownerObj.id,
              support: "",
              due: "",
              priority: "Trung bình",
              eventId: "",
              status: "Chưa bắt đầu",
              detail: "",
              progress: {},
            });
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        }
        modalEl.querySelectorAll(".js-kb-inline-st").forEach((sel) => {
          sel.addEventListener("change", () => {
            const task = state.tasks.find((t) => t.id === sel.dataset.tid);
            if (!task) return;
            pushUndo(`Đổi "${task.title}" → ${sel.value}`);
            task.status = sel.value;
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        });
        modalEl.querySelectorAll(".js-pop-edit-task").forEach((el) => {
          el.addEventListener("click", () => openTaskEdit && openTaskEdit(el.dataset.tid));
        });
        return;
      }

      // 3) HR CABINET: Interactive 117-Member KeepTrack Quick Tick Sheet!
      if (pid === "keeptrack") {
        const cols = state.hrTracker.columns || [];
        const firstCol = cols[0];
        const secondCol = cols[1];
        const hrRo = me.role !== "admin" && me.team !== "HR";
        modalEl.innerHTML = `
          <div class="px-pop-head" style="background:#E3F7EA;">
            <strong class="px-pop-title">Tủ Hồ Sơ KeepTrack (${state.clubRoster.length} Thành viên CLB)</strong>
            <div style="display:flex;align-items:center;gap:8px;">
              <a href="#HR/keeptrack" class="btn btn-subtle btn-sm">Mở Bảng đầy đủ →</a>
              <button type="button" class="px-close-x" id="px-pop-close" aria-label="Đóng">${ICONS.close}</button>
            </div>
          </div>
          <div class="px-inline-assign">
            <input id="px-hr-q" type="search" placeholder="Gõ nhanh tên / MSSV để tích điểm danh hoặc đóng phí..." />
          </div>
          <div id="px-hr-mini-list" class="px-pop-body"></div>
        `;
        document.getElementById("px-pop-close").addEventListener("click", closeInRoomModal);

        const drawMiniRoster = (qStr) => {
          const q = String(qStr || "").toLowerCase().trim();
          const rows = state.clubRoster
            .filter((m) => !q || `${m.name} ${m.mssv} ${m.ban}`.toLowerCase().includes(q))
            .slice(0, 18);
          const listEl = document.getElementById("px-hr-mini-list");
          listEl.innerHTML = rows
            .map((m) => {
              const c1 = firstCol && state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][firstCol.id];
              const c2 = secondCol && state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][secondCol.id];
              return `
                <div class="px-pop-task">
                  <div class="px-pop-tmain">
                    <div class="px-pop-ttitle">${esc(m.name)} <span style="font-weight:500;color:var(--ink-muted);">· ${esc(m.ban)}</span></div>
                    <div class="px-pop-tmeta">MSSV: ${esc(m.mssv)}</div>
                  </div>
                  ${
                    firstCol
                      ? `<label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;">
                           <input type="checkbox" class="tick-box js-mini-kt" data-mid="${esc(m.id)}" data-cid="${esc(firstCol.id)}" ${c1 ? "checked" : ""} ${hrRo ? "disabled" : ""} />
                           <span>${esc(firstCol.label.slice(0, 12))}</span>
                         </label>`
                      : ""
                  }
                  ${
                    secondCol
                      ? `<label style="display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;">
                           <input type="checkbox" class="tick-box js-mini-kt" data-mid="${esc(m.id)}" data-cid="${esc(secondCol.id)}" ${c2 ? "checked" : ""} ${hrRo ? "disabled" : ""} />
                           <span>${esc(secondCol.label.slice(0, 12))}</span>
                         </label>`
                      : ""
                  }
                </div>`;
            })
            .join("");

          listEl.querySelectorAll(".js-mini-kt").forEach((cb) => {
            cb.addEventListener("change", () => {
              const mid = cb.dataset.mid;
              const cid = cb.dataset.cid;
              if (!state.hrTracker.checks[mid]) state.hrTracker.checks[mid] = {};
              state.hrTracker.checks[mid][cid] = cb.checked;
              saveState("Đã lưu KeepTrack");
            });
          });
        };
        drawMiniRoster("");
        document.getElementById("px-hr-q").addEventListener("input", (e) => drawMiniRoster(e.target.value));
        return;
      }

      // 4) PR LOUNGE: Interactive Partners Status + Quick Meeting Note!
      if (pid === "pr_hub") {
        const canPr = me.role === "admin" || me.team === "PR";
        modalEl.innerHTML = `
          <div class="px-pop-head" style="background:#FFEAE8;">
            <strong class="px-pop-title">Góc Họp CLB & Kệ Hồ Sơ Đối Tác (${state.prPartners.length} đơn vị)</strong>
            <div style="display:flex;align-items:center;gap:8px;">
              <a href="#PR/partners" class="btn btn-subtle btn-sm">Mở Trang PR →</a>
              <button type="button" class="px-close-x" id="px-pop-close" aria-label="Đóng">${ICONS.close}</button>
            </div>
          </div>
          ${
            canPr
              ? `<form id="px-quick-partner" class="px-inline-assign">
                   <input id="px-prt-name" type="text" required placeholder="+ Thêm nhanh BGK / Diễn giả / Nhà tài trợ..." />
                   <input id="px-prt-org" type="text" placeholder="Đơn vị / Công ty" style="max-width:140px;" />
                   <button type="submit" class="btn btn-red btn-sm">Lưu</button>
                 </form>`
              : ""
          }
          <div class="px-pop-body">
            ${state.prPartners
              .map(
                (p) => `
                <div class="px-pop-task">
                  <span class="badge badge-red">${esc(p.role)}</span>
                  <div class="px-pop-tmain">
                    <div class="px-pop-ttitle">${esc(p.name)}</div>
                    <div class="px-pop-tmeta">${esc(p.org)} · Phụ trách: ${esc(p.prOwner || "PR")}</div>
                  </div>
                  <select class="px-mini-sel js-inline-pr-st" data-pid="${esc(p.id)}" ${canPr ? "" : "disabled"}>
                    ${window.GDG_DATA.PR_STATUSES.map((s) => `<option value="${esc(s)}" ${p.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                  </select>
                </div>`
              )
              .join("")}
          </div>
        `;
        document.getElementById("px-pop-close").addEventListener("click", closeInRoomModal);
        const prForm = document.getElementById("px-quick-partner");
        if (prForm) {
          prForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const nm = document.getElementById("px-prt-name").value.trim();
            const org = document.getElementById("px-prt-org").value.trim();
            if (!nm) return;
            pushUndo(`Đã thêm khách mời "${nm}"`);
            state.prPartners.unshift({
              id: `pr-${Date.now().toString().slice(-5)}`,
              eventId: (upcomingEvs[0] && upcomingEvs[0].id) || "hk1-01",
              name: nm,
              role: "Diễn giả",
              org: org || "Đối tác",
              contact: "",
              status: "Đang liên hệ",
              prOwner: shortNameOf(me.name),
              note: "",
            });
            saveState();
            renderVirtualOfficeSection(ctx, mountEl);
          });
        }
        modalEl.querySelectorAll(".js-inline-pr-st").forEach((sel) => {
          sel.addEventListener("change", () => {
            const p = state.prPartners.find((x) => x.id === sel.dataset.pid);
            if (p) {
              p.status = sel.value;
              saveState(`Đã cập nhật "${p.name}"`);
            }
          });
        });
        return;
      }

      // 5) VAULT: Interactive Data Locks & Crew Switchboard!
      const hrLocked = !!(state.accessControl && state.accessControl.hrKeepTrackReadOnly);
      const prLocked = !!(state.accessControl && state.accessControl.prSheetReadOnly);
      modalEl.innerHTML = `
        <div class="px-pop-head" style="background:#E6F6EC;">
          <strong class="px-pop-title">Két Phân Quyền & Trạng Thái 12 Bàn Làm Việc</strong>
          <div style="display:flex;align-items:center;gap:8px;">
            ${me.role === "admin" ? `<a href="#people" class="btn btn-subtle btn-sm">Quản lý Thẻ ID →</a>` : ""}
            <button type="button" class="px-close-x" id="px-pop-close" aria-label="Đóng">${ICONS.close}</button>
          </div>
        </div>
        <div class="px-pop-body">
          ${
            me.role === "admin"
              ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                   <button type="button" id="px-vault-hr" class="btn btn-sm ${hrLocked ? "btn-danger-soft" : "btn-subtle"}">
                     ${hrLocked ? ICONS.lock : ICONS.unlock}<span>KeepTrack HR: ${hrLocked ? "Đang khóa TV" : "Đang mở sửa"}</span>
                   </button>
                   <button type="button" id="px-vault-pr" class="btn btn-sm ${prLocked ? "btn-danger-soft" : "btn-subtle"}">
                     ${prLocked ? ICONS.lock : ICONS.unlock}<span>Sheet PR: ${prLocked ? "Đang khóa TV" : "Đang mở sửa"}</span>
                   </button>
                 </div>`
              : ""
          }
          ${desks
            .map(
              (d) => `
              <div class="px-pop-task js-vault-jump-desk" data-pid="${esc(d.person.id)}" style="cursor:pointer;">
                <span class="badge ${getPaletteForPerson(d.person).badge}">${esc(d.slot.code)}</span>
                <div class="px-pop-tmain">
                  <div class="px-pop-ttitle">${esc(d.person.name)}</div>
                  <div class="px-pop-tmeta">${esc(d.person.email)}</div>
                </div>
                <span class="badge ${d.isOnline ? "badge-green" : "badge-neutral"}">${d.isOnline ? "Online" : "Offline"}</span>
              </div>`
            )
            .join("")}
        </div>
      `;
      document.getElementById("px-pop-close").addEventListener("click", closeInRoomModal);
      const vHr = document.getElementById("px-vault-hr");
      if (vHr) {
        vHr.addEventListener("click", () => {
          state.accessControl.hrKeepTrackReadOnly = !state.accessControl.hrKeepTrackReadOnly;
          saveState("Đã cập nhật khóa HR KeepTrack");
          renderInRoomModal();
        });
      }
      const vPr = document.getElementById("px-vault-pr");
      if (vPr) {
        vPr.addEventListener("click", () => {
          state.accessControl.prSheetReadOnly = !state.accessControl.prSheetReadOnly;
          saveState("Đã cập nhật khóa Sheet PR");
          renderInRoomModal();
        });
      }
      modalEl.querySelectorAll(".js-vault-jump-desk").forEach((el) => {
        el.addEventListener("click", () => openDeskPopover(el.dataset.pid));
      });
    }

    // ---------- Smooth Pixel Walking & Hit-Testing on Canvas ----------
    function walkMeTo(tx, ty) {
      const aisleX = 8.45;
      const pts = [];
      if (Math.abs(studio.mePos.x - tx) > 3.8 || Math.abs(studio.mePos.y - ty) > 3.8) {
        pts.push({ x: aisleX, y: Math.max(2.0, Math.min(14.8, studio.mePos.y)) });
        pts.push({ x: aisleX, y: Math.max(2.0, Math.min(14.8, ty)) });
      }
      pts.push({ x: tx, y: ty });
      studio.waypoints = pts;
      studio.isWalking = true;
    }

    function hitTestCanvas(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const lx = ((clientX - rect.left) / rect.width) * PW;
      const ly = ((clientY - rect.top) / rect.height) * PH;

      // 1. Check wall/room interactive props first
      for (let i = 0; i < INTERACTIVE_PROPS.length; i++) {
        const pr = INTERACTIVE_PROPS[i];
        const [px, py] = isoPx(pr.tx, pr.ty, pr.tz * 0.5);
        if (Math.hypot(lx - px, ly - py) < 26) {
          return { type: "prop", id: pr.id };
        }
      }

      // 2. Check all 12 3D pixel desks
      const tile = screenToTile(lx, ly);
      for (let i = 0; i < desks.length; i++) {
        const s = desks[i].slot;
        if (tile.x >= s.x - 0.35 && tile.x <= s.x + 2.15 && tile.y >= s.y - 0.35 && tile.y <= s.y + 1.95) {
          return { type: "desk", id: desks[i].person.id };
        }
      }
      return { type: "floor", x: tile.x, y: tile.y };
    }

    canvas.addEventListener("mousemove", (e) => {
      const hit = hitTestCanvas(e.clientX, e.clientY);
      const prev = studio.hoveredItem;
      const next = hit && hit.type !== "floor" ? hit : null;
      canvas.style.cursor = next ? "pointer" : "crosshair";
      if (JSON.stringify(prev) !== JSON.stringify(next)) {
        studio.hoveredItem = next;
        renderHudOverlays();
      }
    });

    canvas.addEventListener("mouseleave", () => {
      if (studio.hoveredItem) {
        studio.hoveredItem = null;
        renderHudOverlays();
      }
    });

    canvas.addEventListener("click", (e) => {
      const hit = hitTestCanvas(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.type === "desk") {
        openDeskPopover(hit.id);
      } else if (hit.type === "prop") {
        openPropStudioWindow(hit.id);
      } else {
        closeInRoomModal();
        walkMeTo(hit.x, hit.y);
      }
    });

    // Keyboard Arrow navigation + Esc to close in-room modal
    stageBox.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && studio.activePopover) {
        e.stopPropagation();
        closeInRoomModal();
        return;
      }
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      let nx = studio.mePos.x;
      let ny = studio.mePos.y;
      if (e.key === "ArrowUp") { nx -= 0.9; ny -= 0.9; }
      if (e.key === "ArrowDown") { nx += 0.9; ny += 0.9; }
      if (e.key === "ArrowLeft") { nx -= 0.9; ny += 0.9; }
      if (e.key === "ArrowRight") { nx += 0.9; ny -= 0.9; }
      walkMeTo(Math.max(1.4, Math.min(18.0, nx)), Math.max(1.4, Math.min(15.6, ny)));
    });

    document.getElementById("btn-px-my-desk").addEventListener("click", () => {
      openDeskPopover(me.id);
    });

    mountEl.querySelectorAll(".js-px-mood").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.officeMoods[me.id] = btn.dataset.mood;
        saveState();
        mountEl.querySelectorAll(".js-px-mood").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderHudOverlays();
      });
    });

    mountEl.querySelectorAll(".js-crew-click").forEach((btn) => {
      btn.addEventListener("click", () => openDeskPopover(btn.dataset.personId));
    });

    mountEl.querySelectorAll(".js-sim-online").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pid = btn.dataset.personId;
        const pObj = state.people.find((p) => p.id === pid);
        studio.simulatedOnline[pid] = !studio.simulatedOnline[pid];
        showToast(
          studio.simulatedOnline[pid]
            ? `${shortNameOf(pObj ? pObj.name : pid)} đã Online ngồi vào bàn`
            : `${shortNameOf(pObj ? pObj.name : pid)} đã Offline rời bàn`
        );
        renderVirtualOfficeSection(ctx, mountEl);
      });
    });

    if (presenceBus) {
      presenceBus.onmessage = () => {
        if (document.getElementById("px-office-canvas")) {
          renderVirtualOfficeSection(ctx, mountEl);
        }
      };
      presenceBus.postMessage({ type: "ping" });
    }

    // ---------- Live 30fps Pixel Animation Loop ----------
    function drawSceneLoop() {
      if (!document.getElementById("px-office-canvas")) {
        studio.rafId = null;
        return;
      }
      studio.tick++;

      // Advance `me` walking waypoints
      if (studio.waypoints.length > 0) {
        const wp = studio.waypoints[0];
        const dx = wp.x - studio.mePos.x;
        const dy = wp.y - studio.mePos.y;
        const dist = Math.hypot(dx, dy);
        const spd = 0.18;
        if (dist <= spd) {
          studio.mePos.x = wp.x;
          studio.mePos.y = wp.y;
          studio.waypoints.shift();
          if (studio.waypoints.length === 0) studio.isWalking = false;
        } else {
          const vx = (dx / dist) * spd;
          const vy = (dy / dist) * spd;
          studio.meFacingLeft = vx - vy < 0;
          studio.mePos.x += vx;
          studio.mePos.y += vy;
        }
        renderHudOverlays();
      }

      const hovProp =
        studio.hoveredItem && studio.hoveredItem.type === "prop" ? studio.hoveredItem.id : null;
      drawStudioArchitecture(c2d, studio.tick, hovProp);

      // Depth-sort all 3D pixel props, 12 desks, chairs, and Online characters!
      const drawQueue = [...drawRoomPropsList(hovProp, studio.tick)];

      desks.forEach((d) => {
        const isSel =
          studio.activePopover && studio.activePopover.type === "desk" && studio.activePopover.id === d.person.id;
        const isHov =
          studio.hoveredItem && studio.hoveredItem.type === "desk" && studio.hoveredItem.id === d.person.id;

        drawQueue.push({
          depth: d.slot.x + d.slot.y + 1.0,
          draw: (ctx) =>
            drawWorkstation3DPixel(
              ctx,
              d.slot,
              d.person,
              d.isOnline,
              isSel,
              isHov,
              d.openTasks.length,
              studio.tick
            ),
        });

        // Seated Online Colleagues
        if (d.isOnline && d.person.id !== me.id) {
          const cx = d.slot.x + 0.95;
          const cy = d.slot.y + 1.05;
          const [sx, sy] = isoPx(cx, cy, 4);
          drawQueue.push({
            depth: cx + cy + 0.15,
            draw: (ctx) =>
              drawPixelCharacterOnCanvas(ctx, d.person, sx, sy, true, false, studio.tick, true, d.hasUrgent),
          });
          drawQueue.push({
            depth: d.slot.x + d.slot.y + 2.35,
            draw: (ctx) => drawChair3DPixel(ctx, d.slot.x + 0.64, d.slot.y + 1.06),
          });
        }
      });

      // Logged-in User (`me`)
      const atOwnDesk =
        !studio.isWalking &&
        Math.hypot(studio.mePos.x - myChairPos.x, studio.mePos.y - myChairPos.y) < 0.35;
      const [msx, msy] = isoPx(studio.mePos.x, studio.mePos.y, atOwnDesk ? 4 : 0);

      drawQueue.push({
        depth: studio.mePos.x + studio.mePos.y + (atOwnDesk ? 0.1 : 0.3),
        draw: (ctx) =>
          drawPixelCharacterOnCanvas(
            ctx,
            me,
            msx,
            msy,
            atOwnDesk,
            studio.isWalking,
            studio.tick,
            atOwnDesk ? true : studio.meFacingLeft,
            myDesk.hasUrgent
          ),
      });

      drawQueue.push({
        depth: myDesk.slot.x + myDesk.slot.y + 2.35,
        draw: (ctx) => drawChair3DPixel(ctx, myDesk.slot.x + 0.64, myDesk.slot.y + 1.06),
      });

      drawQueue.sort((a, b) => a.depth - b.depth);
      drawQueue.forEach((item) => item.draw(c2d));

      studio.rafId = requestAnimationFrame(drawSceneLoop);
    }

    renderHudOverlays();
    if (studio.activePopover) renderInRoomModal();
    drawSceneLoop();
  }

  function resetOfficeEntrance() {
    clearTabPresence();
    studio.hasEntered = false;
    studio.activePopover = null;
    studio.waypoints = [];
  }

  function isPersonOnlineNow(personId, currentMeId) {
    return getOnlineSet(currentMeId).has(personId);
  }

  function getDeskCodeForPerson(state, personId) {
    const admins = state.people.filter((p) => p.role === "admin");
    const hr = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
    const ev = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
    const pr = state.people.filter((p) => p.role !== "admin" && p.team === "PR");
    let i = admins.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.admin[i]) return DESK_SLOTS.admin[i].code;
    i = hr.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.HR[i]) return DESK_SLOTS.HR[i].code;
    i = ev.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.Event[i]) return DESK_SLOTS.Event[i].code;
    i = pr.findIndex((p) => p.id === personId);
    if (i >= 0 && DESK_SLOTS.PR[i]) return DESK_SLOTS.PR[i].code;
    return "STUDIO";
  }

  window.GDG_OFFICE = {
    renderVirtualOfficeSection,
    renderPixelCharacterSvg,
    resetOfficeEntrance,
    isPersonOnlineNow,
    getDeskCodeForPerson,
  };
})();

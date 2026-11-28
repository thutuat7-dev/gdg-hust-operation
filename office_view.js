(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  // ============================================================================
  // GDG-HUST 3D ISOMETRIC SPATIAL STUDIO ENGINE (v12 — SAMS-Inspired 3D Diorama)
  // - True 30° mathematical 3D isometric projection (x, y, z) -> (sx, sy)
  // - Painter's-algorithm live 3D depth occlusion (characters walk behind/in front of 3D desks!)
  // - Strict Online Presence: Offline members have EMPTY 3D workstations (no person sitting)
  // - Real cross-tab BroadcastChannel/localStorage presence + optional 1-click shift preview
  // - 4 GDG Brand Rooms: 2 Trưởng ban (Yellow), 6 Event (Blue), 2 HR (Green), 2 PR (Red)
  // ============================================================================

  const PRESENCE_STORAGE_KEY = "gdg-hust-ope-3d-presence-v12";
  const PRESENCE_TTL_MS = 45000;
  const TAB_SESSION_ID = "tab_" + Math.random().toString(36).slice(2, 10);

  let presenceChannel = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceChannel = new BroadcastChannel("gdg_hust_3d_studio_v12");
    }
  } catch (_e) {
    presenceChannel = null;
  }

  // Isometric Camera Constants (fits cleanly inside viewBox 0 0 1060 660)
  const ORIGIN_X = 486;
  const ORIGIN_Y = 98;
  const TILE_W = 26.2;
  const TILE_H = 14.6;
  const Z_SCALE = 17.2;

  function iso(x, y, z) {
    const zz = z || 0;
    return [
      +(ORIGIN_X + (x - y) * TILE_W).toFixed(1),
      +(ORIGIN_Y + (x + y) * TILE_H - zz * Z_SCALE).toFixed(1),
    ];
  }

  function pts(coords) {
    return coords.map((c) => `${c[0]},${c[1]}`).join(" ");
  }

  function screenToIsoFloor(sx, sy) {
    const dx = (sx - ORIGIN_X) / TILE_W;
    const dy = (sy - ORIGIN_Y) / TILE_H;
    return {
      x: Math.max(1.1, Math.min(18.8, (dy + dx) / 2)),
      y: Math.max(1.1, Math.min(15.3, (dy - dx) / 2)),
    };
  }

  // Extruded 3D Isometric Prism helper: x..x+w, y..y+d, z..z+h
  function renderIsoBox(x, y, z, w, d, h, topFill, leftFill, rightFill, strokeColor, strokeWidth) {
    const sw = strokeWidth == null ? 0.8 : strokeWidth;
    const sc = strokeColor || "rgba(30,35,45,0.18)";
    // Top 4 vertices (at z + h)
    const t0 = iso(x, y, z + h);
    const t1 = iso(x + w, y, z + h);
    const t2 = iso(x + w, y + d, z + h);
    const t3 = iso(x, y + d, z + h);
    // Bottom visible 3 vertices (at z)
    const b1 = iso(x + w, y, z);
    const b2 = iso(x + w, y + d, z);
    const b3 = iso(x, y + d, z);

    return `
      <polygon points="${pts([t3, t2, b2, b3])}" fill="${leftFill}" stroke="${sc}" stroke-width="${sw}" stroke-linejoin="round" />
      <polygon points="${pts([t2, t1, b1, b2])}" fill="${rightFill}" stroke="${sc}" stroke-width="${sw}" stroke-linejoin="round" />
      <polygon points="${pts([t0, t1, t2, t3])}" fill="${topFill}" stroke="${sc}" stroke-width="${sw}" stroke-linejoin="round" />
    `;
  }

  function renderIsoRug(x, y, w, d, fill, borderColor) {
    const p0 = iso(x, y, 0.02);
    const p1 = iso(x + w, y, 0.02);
    const p2 = iso(x + w, y + d, 0.02);
    const p3 = iso(x, y + d, 0.02);
    return `
      <polygon points="${pts([p0, p1, p2, p3])}" fill="${fill}" stroke="${borderColor}" stroke-width="1.6" stroke-linejoin="round" />
    `;
  }

  // Exact 3D Desk Slot Assignment for the 12 Operation Members (2 Lead + 6 Event + 2 HR + 2 PR)
  const DESK_SLOTS_BY_ROOM = {
    admin: [
      { code: "L-01", x: 2.3, y: 3.0, chairDx: 0.45, chairDy: 1.25 },
      { code: "L-02", x: 5.1, y: 3.0, chairDx: 0.45, chairDy: 1.25 },
    ],
    HR: [
      { code: "HR-01", x: 2.3, y: 10.6, chairDx: 0.45, chairDy: 1.25 },
      { code: "HR-02", x: 5.1, y: 10.6, chairDx: 0.45, chairDy: 1.25 },
    ],
    Event: [
      { code: "E-01", x: 10.3, y: 2.9, chairDx: 0.45, chairDy: 1.22 },
      { code: "E-02", x: 13.2, y: 2.9, chairDx: 0.45, chairDy: 1.22 },
      { code: "E-03", x: 16.1, y: 2.9, chairDx: 0.45, chairDy: 1.22 },
      { code: "E-04", x: 10.3, y: 6.5, chairDx: 0.45, chairDy: 1.22 },
      { code: "E-05", x: 13.2, y: 6.5, chairDx: 0.45, chairDy: 1.22 },
      { code: "E-06", x: 16.1, y: 6.5, chairDx: 0.45, chairDy: 1.22 },
    ],
    PR: [
      { code: "PR-01", x: 10.4, y: 11.4, chairDx: 0.45, chairDy: 1.25 },
      { code: "PR-02", x: 13.3, y: 11.4, chairDx: 0.45, chairDy: 1.25 },
    ],
  };

  const GATE_ENTRY_POS = { x: 17.5, y: 14.1 };

  const MOOD_PRESETS = [
    { id: "focus", label: "Đang chạy việc", dot: "#428EFF" },
    { id: "sync", label: "Cần phối hợp", dot: "#FF5145" },
    { id: "meet", label: "Họp 5 phút", dot: "#FFBB00" },
    { id: "done", label: "Well done!", dot: "#3EBC5C" },
  ];

  // Runtime Studio UI State
  const studioState = {
    selectedType: "desk", // "desk" | "station" | "room"
    selectedId: "",
    hoveredDeskId: "",
    inspectorTab: "personal",
    hasWalkedEntrance: false,
    mePos: { x: GATE_ENTRY_POS.x, y: GATE_ENTRY_POS.y },
    meTarget: null,
    meFacingLeft: true,
    isWalking: false,
    animFrame: null,
    walkPhase: 0,
    zoom: 1,
    simulatedOnline: {}, // user can toggle teammates online/offline to preview multi-user 3D studio
  };

  // ---------- Cross-Tab Real Online Presence Heartbeat ----------
  function readRealOnlineMap(currentMeId) {
    const now = Date.now();
    let map = {};
    try {
      const raw = localStorage.getItem(PRESENCE_STORAGE_KEY);
      if (raw) map = JSON.parse(raw) || {};
    } catch (_e) {
      map = {};
    }
    const cleaned = {};
    Object.keys(map).forEach((tabKey) => {
      const entry = map[tabKey];
      if (entry && entry.personId && now - (entry.ts || 0) < PRESENCE_TTL_MS) {
        cleaned[tabKey] = entry;
      }
    });
    if (currentMeId) {
      cleaned[TAB_SESSION_ID] = { personId: currentMeId, ts: now };
    }
    try {
      localStorage.setItem(PRESENCE_STORAGE_KEY, JSON.stringify(cleaned));
    } catch (_e) {}

    const onlinePersonIds = new Set();
    Object.values(cleaned).forEach((entry) => onlinePersonIds.add(entry.personId));
    if (currentMeId) onlinePersonIds.add(currentMeId);
    Object.keys(studioState.simulatedOnline).forEach((pid) => {
      if (studioState.simulatedOnline[pid]) onlinePersonIds.add(pid);
    });
    return onlinePersonIds;
  }

  function clearMyPresence() {
    try {
      const raw = localStorage.getItem(PRESENCE_STORAGE_KEY);
      if (!raw) return;
      const map = JSON.parse(raw) || {};
      delete map[TAB_SESSION_ID];
      localStorage.setItem(PRESENCE_STORAGE_KEY, JSON.stringify(map));
      if (presenceChannel) presenceChannel.postMessage({ type: "presence_changed" });
    } catch (_e) {}
  }

  window.addEventListener("beforeunload", clearMyPresence);

  function shortNameOf(fullName) {
    const parts = String(fullName || "").trim().split(/\s+/);
    return parts.length <= 2 ? parts.join(" ") : parts.slice(-2).join(" ");
  }

  function getDeptTheme(person) {
    if (!person || person.role === "admin") {
      return {
        key: "admin",
        color: "#F5B400",
        bright: "#FFCC33",
        deep: "#C98A00",
        soft: "#FFF7DB",
        badgeCls: "badge-yellow",
        roomLabel: "Bàn Trưởng Ban",
      };
    }
    if (person.team === "HR") {
      return {
        key: "HR",
        color: "#34A853",
        bright: "#57CA76",
        deep: "#1E7E38",
        soft: "#E6F6EC",
        badgeCls: "badge-green",
        roomLabel: "Phòng Mảng HR",
      };
    }
    if (person.team === "PR") {
      return {
        key: "PR",
        color: "#EA4335",
        bright: "#FF6F63",
        deep: "#B8251A",
        soft: "#FCEAE8",
        badgeCls: "badge-red",
        roomLabel: "Phòng Mảng PR",
      };
    }
    return {
      key: "Event",
      color: "#4285F4",
      bright: "#6EA6FF",
      deep: "#1E5BC6",
      soft: "#E8F0FE",
      badgeCls: "badge-blue",
      roomLabel: "Phòng Mảng Event",
    };
  }

  // ---------- 3D Shaded SAMS-Style Character Renderer (Standalone Badge SVG + 3D Floor Sprite) ----------
  function renderCharacter3DShapes(person, cx, cy, scale, isWalking, walkPhase, facingLeft) {
    const theme = getDeptTheme(person);
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hasGlasses = num % 3 === 1;
    const hasHeadset = num % 4 === 2;
    const hasAntenna = person && person.role === "admin";
    const bob = isWalking ? Math.abs(Math.sin(walkPhase)) * 4.5 : 0;
    const footSwing = isWalking ? Math.sin(walkPhase) * 3.5 : 0;
    const dir = facingLeft ? -1 : 1;
    const gradId = `ch3d_${(person && person.id) || "x"}_${Math.round(scale * 10)}`;

    return `
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${scale.toFixed(3)})">
        <defs>
          <radialGradient id="${gradId}_body" cx="35%" cy="28%" r="70%">
            <stop offset="0%" stop-color="${theme.bright}" />
            <stop offset="58%" stop-color="${theme.color}" />
            <stop offset="100%" stop-color="${theme.deep}" />
          </radialGradient>
          <radialGradient id="${gradId}_head" cx="36%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#FFF5EB" />
            <stop offset="65%" stop-color="#FAD8C0" />
            <stop offset="100%" stop-color="#E2B191" />
          </radialGradient>
        </defs>

        <!-- Soft 3D Ground Contact Shadow -->
        <ellipse cx="0" cy="4" rx="14" ry="6.5" fill="rgba(22, 27, 38, 0.22)" />

        <!-- 3D Rounded Feet -->
        <ellipse cx="${(-5 + footSwing).toFixed(1)}" cy="1.5" rx="4.6" ry="2.8" fill="#2A303C" />
        <ellipse cx="${(5 - footSwing).toFixed(1)}" cy="1.5" rx="4.6" ry="2.8" fill="#1E232D" />

        <g transform="translate(0, ${(-bob).toFixed(1)})">
          <!-- Rounded 3D Vinyl Torso (SAMS Studio Aesthetic in GDG Brand Color!) -->
          <path d="M -11.5 -3 C -12.5 -17, -8.5 -24, 0 -24 C 8.5 -24, 12.5 -17, 11.5 -3 C 11 1, -11 1, -11.5 -3 Z"
                fill="url(#${gradId}_body)" stroke="rgba(20,25,35,0.22)" stroke-width="0.9" />
          <!-- GDG Lanyard / Badge Detail on Torso -->
          <path d="M -3.5 -22 L 0 -13 L 3.5 -22" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.3" stroke-linecap="round" />
          <rect x="-2.6" y="-14" width="5.2" height="6.2" rx="1.2" fill="#FFFFFF" opacity="0.92" />

          <!-- 3D Rounded Arms -->
          <ellipse cx="-12" cy="-12" rx="3.4" ry="6.5" transform="rotate(14 -12 -12)" fill="url(#${gradId}_body)" />
          <ellipse cx="12" cy="-12" rx="3.4" ry="6.5" transform="rotate(-14 12 -12)" fill="url(#${gradId}_body)" />

          <!-- Smooth 3D Spherical/Squircle Head -->
          <rect x="-11.5" y="-44" width="23" height="21.5" rx="10.5" fill="url(#${gradId}_head)" stroke="rgba(20,25,35,0.18)" stroke-width="0.85" />

          <!-- Stylized 3D Hair / Cap -->
          <path d="M -11.5 -36 C -12 -45.5, 12 -45.5, 11.5 -36 C 8 -40, -8 -40, -11.5 -36 Z"
                fill="${num % 2 === 0 ? "#282C37" : "#4A3528"}" />

          ${
            hasAntenna
              ? `<circle cx="0" cy="-46.5" r="3" fill="#FFBB00" stroke="#FFFFFF" stroke-width="1" />`
              : ""
          }
          ${
            hasHeadset
              ? `<path d="M -12 -34 C -12 -46, 12 -46, 12 -34" fill="none" stroke="${theme.color}" stroke-width="2.2" />
                 <rect x="-13.8" y="-36.5" width="3.2" height="6.5" rx="1.5" fill="${theme.deep}" />
                 <rect x="10.6" y="-36.5" width="3.2" height="6.5" rx="1.5" fill="${theme.deep}" />`
              : ""
          }

          <!-- Expressive Minimalist Eyes (facing direction) -->
          <g transform="translate(${(dir * 2.1).toFixed(1)}, 0)">
            <circle cx="-4" cy="-32.5" r="1.65" fill="#1E222B" />
            <circle cx="4" cy="-32.5" r="1.65" fill="#1E222B" />
            <circle cx="-4.5" cy="-33.1" r="0.55" fill="#FFFFFF" />
            <circle cx="3.5" cy="-33.1" r="0.55" fill="#FFFFFF" />
            ${
              hasGlasses
                ? `<rect x="-7.4" y="-35.2" width="6.2" height="4.8" rx="1.4" fill="none" stroke="#2D3340" stroke-width="1.1" />
                   <rect x="1.2" y="-35.2" width="6.2" height="4.8" rx="1.4" fill="none" stroke="#2D3340" stroke-width="1.1" />
                   <line x1="-1.2" y1="-33" x2="1.2" y2="-33" stroke="#2D3340" stroke-width="1" />`
                : ""
            }
          </g>
        </g>
      </g>
    `;
  }

  // Standalone 3D Portrait SVG (used in Inspector, #people ID Badges, Crew Dock)
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 44;
    return `
      <svg viewBox="-22 -52 44 60" width="${sz}" height="${sz}" aria-hidden="true" style="overflow:visible;display:block;">
        ${renderCharacter3DShapes(person, 0, 2, 1, false, 0, false)}
      </svg>
    `;
  }

  // ---------- 3D Isometric Workstation Renderer (Desk + Pedestal + Monitor(s) + Chair) ----------
  function render3DWorkstation(slot, person, isOnline, isSelected, isHovered, openCount, isDualMonitor) {
    const theme = getDeptTheme(person);
    const x = slot.x;
    const y = slot.y;
    const w = 1.95;
    const d = 1.05;

    // Ground shadow under desk
    const s0 = iso(x - 0.08, y - 0.08, 0.03);
    const s1 = iso(x + w + 0.12, y - 0.08, 0.03);
    const s2 = iso(x + w + 0.12, y + d + 0.55, 0.03);
    const s3 = iso(x - 0.08, y + d + 0.55, 0.03);

    const highlightRing =
      isSelected || isHovered
        ? renderIsoRug(
            x - 0.22,
            y - 0.2,
            w + 0.44,
            d + 0.95,
            isSelected ? "rgba(66,133,244,0.14)" : "rgba(255,255,255,0.45)",
            isSelected ? theme.color : "rgba(30,35,45,0.35)"
          )
        : "";

    // Desk Legs & White Drawer Cabinet (just like SAMS Desk 01!)
    const leftLeg = renderIsoBox(x + 0.08, y + 0.08, 0, 0.14, d - 0.16, 0.74, "#E9E5DC", "#D5CFC4", "#C2BBB0");
    const drawerUnit = renderIsoBox(x + w - 0.58, y + 0.08, 0, 0.5, d - 0.14, 0.74, "#FFFFFF", "#F1EFEA", "#DFDCD4");

    // Warm Oak / Crisp White 3D Tabletop Slab
    const deskTop =
      person && person.role === "admin"
        ? renderIsoBox(x, y, 0.74, w, d, 0.11, "#E8C99B", "#CFA874", "#B68E5B")
        : renderIsoBox(x, y, 0.74, w, d, 0.11, "#FFFFFF", "#EDEAE3", "#DAD5CB");

    // 3D Monitor(s) on Desk: Glows vibrantly when ONLINE, dark sleep mode when OFFLINE!
    const screenFill = isOnline ? theme.color : "#2A303B";
    const screenGlow = isOnline ? theme.bright : "#373E4C";
    let monitorsHtml = "";
    if (isDualMonitor) {
      // Stand + Dual Side-by-Side 3D Monitors
      monitorsHtml += renderIsoBox(x + 0.48, y + 0.22, 0.85, 0.35, 0.14, 0.1, "#D0D4DC", "#B4B9C4", "#9AA0AC");
      monitorsHtml += renderIsoBox(x + 0.22, y + 0.24, 0.95, 0.72, 0.08, 0.52, "#323742", screenFill, "#1F232B");
      monitorsHtml += renderIsoBox(x + 0.98, y + 0.24, 0.95, 0.72, 0.08, 0.52, "#323742", screenGlow, "#1F232B");
    } else {
      monitorsHtml += renderIsoBox(x + 0.8, y + 0.22, 0.85, 0.34, 0.14, 0.1, "#D0D4DC", "#B4B9C4", "#9AA0AC");
      monitorsHtml += renderIsoBox(x + 0.52, y + 0.24, 0.95, 0.9, 0.08, 0.52, "#323742", screenFill, "#1F232B");
    }

    // Keyboard & Tiny Mug on Desk
    const keyboard = renderIsoBox(x + 0.66, y + 0.58, 0.85, 0.56, 0.22, 0.03, isOnline ? "#F4F6FA" : "#E4E6EB", "#CFD3DC", "#B8BDC8");
    const mug = renderIsoBox(x + 1.52, y + 0.62, 0.85, 0.16, 0.16, 0.16, "#FFFFFF", theme.color, theme.deep);

    // 3D Ergonomic Swivel Chair (Tucked neatly in if OFFLINE, pulled slightly back if ONLINE!)
    const chairY = isOnline ? y + 1.08 : y + 0.88;
    const chairX = x + 0.64;
    const chairBase = renderIsoBox(chairX + 0.22, chairY + 0.22, 0, 0.2, 0.2, 0.34, "#666D7A", "#4A505C", "#353A44");
    const chairSeat = renderIsoBox(chairX, chairY, 0.34, 0.66, 0.58, 0.11, "#FFFFFF", "#EAECEF", "#D4D8DF");
    const chairBack = renderIsoBox(chairX, chairY + 0.44, 0.45, 0.66, 0.13, 0.48, "#FFFFFF", "#F0F2F5", "#D6DAE2");

    // Small Color Status LED on Desk Corner
    const ledPt = iso(x + 0.16, y + d - 0.14, 0.87);
    const ledDot = `<circle cx="${ledPt[0]}" cy="${ledPt[1]}" r="3" fill="${isOnline ? "#34A853" : "#C4C9D4"}" />`;

    return `
      <g class="iso-desk-group" data-person-id="${person ? person.id : ""}" data-depth="${(x + y + 1.1).toFixed(2)}" style="cursor:pointer;">
        <polygon points="${pts([s0, s1, s2, s3])}" fill="rgba(25, 30, 42, 0.08)" />
        ${highlightRing}
        ${leftLeg}
        ${drawerUnit}
        ${deskTop}
        ${monitorsHtml}
        ${keyboard}
        ${mug}
        ${ledDot}
        ${!isOnline ? chairBase + chairSeat + chairBack : ""}
      </g>
    `;
  }

  function renderChairBehindSeatedCharacter(slot) {
    const chairX = slot.x + 0.64;
    const chairY = slot.y + 1.08;
    return `
      <g data-depth="${(slot.x + slot.y + 1.72).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(chairX + 0.22, chairY + 0.22, 0, 0.2, 0.2, 0.34, "#666D7A", "#4A505C", "#353A44")}
        ${renderIsoBox(chairX, chairY, 0.34, 0.66, 0.58, 0.11, "#FFFFFF", "#EAECEF", "#D4D8DF")}
        ${renderIsoBox(chairX, chairY + 0.44, 0.45, 0.66, 0.13, 0.48, "#FFFFFF", "#F0F2F5", "#D6DAE2")}
      </g>
    `;
  }

  // ---------- 3D Studio Wall Props (Whiteboard, Steel Vault, Kanban Wall, Bookshelf, Potted Plants, Turnstile Gate) ----------
  function renderStudioProps3D() {
    // 1. Back-Corner Brushed Steel Vault (SAMS Vault!)
    const vaultBody = renderIsoBox(0.65, 0.65, 0, 1.85, 1.75, 2.35, "#D9DDE4", "#B8BEC9", "#959CA9", "rgba(30,35,45,0.28)", 1);
    const vaultDoor = renderIsoBox(0.85, 2.36, 0.25, 1.4, 0.1, 1.85, "#E4E8EF", "#C5CBD6", "#9FA6B3", "rgba(30,35,45,0.3)", 0.9);
    const dialCenter = iso(1.55, 2.48, 1.18);

    // 2. Left-Wall 3D Framed Whiteboard (Roadmap)
    const wbBoard = renderIsoBox(0.32, 3.3, 1.15, 0.14, 3.3, 2.1, "#FFFFFF", "#E6ECF5", "#FFFFFF", "#9AA4B4", 1);
    const wbTray = renderIsoBox(0.42, 3.6, 1.08, 0.18, 2.6, 0.08, "#CFD6E2", "#B0B8C7", "#969FAF");
    const wbDiagramA = iso(0.48, 4.0, 2.65);
    const wbDiagramB = iso(0.48, 5.8, 2.25);
    const wbDiagramC = iso(0.48, 4.9, 1.75);

    // 3. Left-Wall Bookshelf & Archive (PR / Meetings)
    const shelf = renderIsoBox(0.36, 9.6, 0, 0.72, 2.6, 2.55, "#4E5565", "#3C4250", "#2D323E");
    const books1 = renderIsoBox(0.48, 9.85, 1.55, 0.48, 0.55, 0.62, "#FF6F63", "#EA4335", "#B8251A");
    const books2 = renderIsoBox(0.48, 10.5, 1.55, 0.48, 0.6, 0.62, "#FFCC33", "#F5B400", "#C98A00");
    const books3 = renderIsoBox(0.48, 11.2, 1.55, 0.48, 0.65, 0.62, "#6EA6FF", "#4285F4", "#1E5BC6");
    const books4 = renderIsoBox(0.48, 10.0, 0.65, 0.48, 0.9, 0.62, "#57CA76", "#34A853", "#1E7E38");

    // 4. Right-Wall 3D Kanban Wall (4 Sticky Columns!)
    const kbBoard = renderIsoBox(11.4, 0.32, 1.15, 5.4, 0.14, 2.15, "#FFFFFF", "#FFFFFF", "#EEF2F8", "#9AA4B4", 1);
    const stickyCols = [
      { dx: 11.8, color: "#FFE082" },
      { dx: 13.0, color: "#AECBFA" },
      { dx: 14.2, color: "#F6AEA9" },
      { dx: 15.4, color: "#A8DAB5" },
    ]
      .map((col, idx) => {
        const c1 = renderIsoBox(col.dx, 0.46, 2.35, 0.85, 0.05, 0.42, col.color, col.color, col.color, "rgba(0,0,0,0.08)", 0.5);
        const c2 =
          idx < 3
            ? renderIsoBox(col.dx, 0.46, 1.72, 0.85, 0.05, 0.42, col.color, col.color, col.color, "rgba(0,0,0,0.08)", 0.5)
            : "";
        return c1 + c2;
      })
      .join("");

    // 5. Potted Studio Plants (SAMS Monstera Greenery!)
    function renderPlant(px, py) {
      const pot = renderIsoBox(px, py, 0, 0.58, 0.58, 0.58, "#FFFFFF", "#EAE6DF", "#D5CFC6");
      const topPt = iso(px + 0.29, py + 0.29, 0.65);
      return `
        <g data-depth="${(px + py + 0.6).toFixed(2)}" pointer-events="none">
          ${pot}
          <ellipse cx="${topPt[0] - 6}" cy="${topPt[1] - 12}" rx="6.5" ry="13" transform="rotate(-24 ${topPt[0] - 6} ${topPt[1] - 12})" fill="#2E9B4B" />
          <ellipse cx="${topPt[0] + 6}" cy="${topPt[1] - 13}" rx="6.5" ry="13" transform="rotate(22 ${topPt[0] + 6} ${topPt[1] - 13})" fill="#3EBC5C" />
          <ellipse cx="${topPt[0]}" cy="${topPt[1] - 17}" rx="5.8" ry="14" fill="#23823C" />
        </g>
      `;
    }

    // 6. HR Filing Cabinet + PR Cozy Studio Pouf
    const hrCabinet = `
      <g data-depth="${(1.1 + 13.6 + 0.8).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(0.95, 13.3, 0, 0.85, 1.1, 1.45, "#E6F6EC", "#B8E6C7", "#88CFA0")}
      </g>
    `;
    const prPouf = `
      <g data-depth="${(15.2 + 13.6 + 0.8).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(15.0, 13.1, 0, 1.25, 1.25, 0.42, "#FFF4F2", "#FAD2CF", "#F2B0AA")}
        ${renderIsoBox(15.18, 13.28, 0.42, 0.88, 0.88, 0.24, "#FF6F63", "#EA4335", "#C5221F")}
      </g>
    `;

    // 7. 3D Brushed Metal & Glass Security Turnstile Gate (Front-Right Entrance!)
    const gatePillarA = `
      <g data-depth="${(16.9 + 13.4 + 0.7).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(16.8, 13.2, 0, 0.36, 1.35, 1.32, "#E8ECF2", "#C7CED9", "#9EA7B5")}
        ${renderIsoBox(17.16, 13.55, 0.22, 0.45, 0.08, 0.88, "rgba(138,180,248,0.45)", "rgba(138,180,248,0.32)", "rgba(66,133,244,0.38)", "#6EA6FF", 0.8)}
      </g>
    `;
    const gatePillarB = `
      <g data-depth="${(18.2 + 13.4 + 0.7).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(17.75, 13.55, 0.22, 0.45, 0.08, 0.88, "rgba(138,180,248,0.45)", "rgba(138,180,248,0.32)", "rgba(66,133,244,0.38)", "#6EA6FF", 0.8)}
        ${renderIsoBox(18.2, 13.2, 0, 0.36, 1.35, 1.32, "#E8ECF2", "#C7CED9", "#9EA7B5")}
      </g>
    `;

    // 8. Low 3D Translucent Room Partitions
    const leadEventGlass = `
      <g data-depth="${(8.55 + 3.8).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(8.45, 1.5, 0, 0.14, 5.2, 1.15, "#FFFFFF", "rgba(255,255,255,0.68)", "rgba(218,226,238,0.72)", "rgba(30,35,45,0.14)", 0.7)}
      </g>
    `;
    const hrPrGlass = `
      <g data-depth="${(8.55 + 11.8).toFixed(2)}" pointer-events="none">
        ${renderIsoBox(8.45, 9.8, 0, 0.14, 4.8, 1.15, "#FFFFFF", "rgba(255,255,255,0.68)", "rgba(218,226,238,0.72)", "rgba(30,35,45,0.14)", 0.7)}
      </g>
    `;

    return {
      wallStaticHtml: `
        <!-- Vault -->
        <g class="js-iso-station" data-station="vault" style="cursor:pointer;">
          ${vaultBody}
          ${vaultDoor}
          <circle cx="${dialCenter[0]}" cy="${dialCenter[1]}" r="8.5" fill="#7B8494" stroke="#FFFFFF" stroke-width="1.5" />
          <circle cx="${dialCenter[0]}" cy="${dialCenter[1]}" r="3" fill="#E8ECF2" />
        </g>

        <!-- Whiteboard -->
        <g class="js-iso-station" data-station="roadmap" style="cursor:pointer;">
          ${wbBoard}
          ${wbTray}
          <line x1="${wbDiagramA[0]}" y1="${wbDiagramA[1]}" x2="${wbDiagramB[0]}" y2="${wbDiagramB[1]}" stroke="#4285F4" stroke-width="2" stroke-linecap="round" />
          <line x1="${wbDiagramA[0]}" y1="${wbDiagramA[1] + 10}" x2="${wbDiagramC[0]}" y2="${wbDiagramC[1]}" stroke="#EA4335" stroke-width="2" stroke-linecap="round" />
          <circle cx="${wbDiagramA[0]}" cy="${wbDiagramA[1]}" r="3" fill="#F5B400" />
          <circle cx="${wbDiagramB[0]}" cy="${wbDiagramB[1]}" r="3" fill="#34A853" />
        </g>

        <!-- Archive Bookshelf -->
        <g class="js-iso-station" data-station="archive" style="cursor:pointer;">
          ${shelf}${books1}${books2}${books3}${books4}
        </g>

        <!-- Kanban Sticky Wall -->
        <g class="js-iso-station" data-station="kanban" style="cursor:pointer;">
          ${kbBoard}
          ${stickyCols}
        </g>
      `,
      depthPropsList: [
        renderPlant(0.75, 7.5),
        renderPlant(18.2, 1.2),
        hrCabinet,
        prPouf,
        leadEventGlass,
        hrPrGlass,
        gatePillarA,
        gatePillarB,
      ],
    };
  }

  function getPersonDeskTasks(state, person) {
    return state.tasks.filter((t) => {
      if (t.status === "Hoàn thành" || t.status === "Hủy") return false;
      if (person.role === "admin") return t.owner === person.id || t.support === person.id;
      if (t.audience === "team" && t.team === person.team) {
        const myProg = t.progress && t.progress[person.id];
        return myProg !== "Hoàn thành";
      }
      return t.owner === person.id || t.support === person.id;
    });
  }

  // ---------- Main Entry: Render SAMS 3D Spatial Studio Into #virtual-office-mount ----------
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
      openTaskForPerson,
      openTaskEdit,
      nudgeTaskById,
    } = ctx;

    if (!state.officeMoods) state.officeMoods = {};
    if (!studioState.selectedId) {
      studioState.selectedType = "desk";
      studioState.selectedId = me.id;
    }

    if (studioState.animFrame) {
      cancelAnimationFrame(studioState.animFrame);
      studioState.animFrame = null;
    }

    const onlineIds = readRealOnlineMap(me.id);

    // Map all 12 active Operation members to their permanent 3D desks
    const admins = state.people.filter((p) => p.role === "admin");
    const hrMembers = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
    const eventMembers = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
    const prMembers = state.people.filter((p) => p.role !== "admin" && p.team === "PR");

    const deskAssignments = [];
    function assignGroup(members, slots, roomKey) {
      slots.forEach((slot, idx) => {
        const person = members[idx] || null;
        if (person) {
          deskAssignments.push({
            slot,
            person,
            roomKey,
            isOnline: onlineIds.has(person.id),
            openTasks: getPersonDeskTasks(state, person),
          });
        }
      });
    }
    assignGroup(admins, DESK_SLOTS_BY_ROOM.admin, "admin");
    assignGroup(hrMembers, DESK_SLOTS_BY_ROOM.HR, "HR");
    assignGroup(eventMembers, DESK_SLOTS_BY_ROOM.Event, "Event");
    assignGroup(prMembers, DESK_SLOTS_BY_ROOM.PR, "PR");

    const myAssignment = deskAssignments.find((a) => a.person.id === me.id) || deskAssignments[0];

    const openTasksAll = state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy");
    const issueTasksAll = state.tasks.filter(
      (t) => t.status !== "Hoàn thành" && t.status !== "Hủy" && (!t.due || t.status === "Bị chặn" || t.priority === "Cao")
    );
    const upcomingEvents = state.events.filter((e) => e.status !== "Hoàn thành" && e.status !== "Hủy");
    const nextEv = upcomingEvents[0];
    const lockedCount = state.events.filter((e) => e.lockedForMembers).length;
    const onlineCount = deskAssignments.filter((d) => d.isOnline).length;
    const emptyDeskCount = deskAssignments.length - onlineCount;

    // Build Base 3D Studio Floor + Cutaway Walls
    const floorShadowPts = pts([iso(-0.4, -0.4, -0.95), iso(19.8, -0.4, -0.95), iso(19.8, 16.2, -0.95), iso(-0.4, 16.2, -0.95)]);
    const slabHtml = renderIsoBox(0, 0, -0.78, 19.4, 15.8, 0.78, "#FCFBF8", "#E6DFD3", "#D4CCC0", "rgba(30,35,45,0.14)", 1);
    const leftWallHtml = renderIsoBox(0, 0, 0, 0.32, 15.8, 4.35, "#FFFFFF", "#EAE4D9", "#F3EFE7", "rgba(30,35,45,0.14)", 0.9);
    const rightWallHtml = renderIsoBox(0, 0, 0, 19.4, 0.32, 4.35, "#FFFFFF", "#F6F3EC", "#EDE7DC", "rgba(30,35,45,0.14)", 0.9);

    // Subtle Isometric Architectural Floor Grid Lines
    let gridLinesHtml = "";
    for (let gx = 2; gx <= 18; gx += 2) {
      const a = iso(gx, 0.35, 0.01);
      const b = iso(gx, 15.6, 0.01);
      gridLinesHtml += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="rgba(30,35,45,0.035)" stroke-width="1" />`;
    }
    for (let gy = 2; gy <= 14; gy += 2) {
      const a = iso(0.35, gy, 0.01);
      const b = iso(19.2, gy, 0.01);
      gridLinesHtml += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="rgba(30,35,45,0.035)" stroke-width="1" />`;
    }

    // 4 GDG Brand-Colored 3D Woven Zone Rugs
    const rugsHtml = `
      <g class="js-iso-room" data-room="admin" style="cursor:pointer;">
        ${renderIsoRug(1.5, 1.6, 6.4, 5.2, "rgba(255, 187, 0, 0.13)", "rgba(245, 180, 0, 0.45)")}
      </g>
      <g class="js-iso-room" data-room="HR" style="cursor:pointer;">
        ${renderIsoRug(1.5, 9.2, 6.4, 5.2, "rgba(52, 168, 83, 0.12)", "rgba(52, 168, 83, 0.42)")}
      </g>
      <g class="js-iso-room" data-room="Event" style="cursor:pointer;">
        ${renderIsoRug(9.4, 1.6, 9.1, 7.6, "rgba(66, 133, 244, 0.12)", "rgba(66, 133, 244, 0.42)")}
      </g>
      <g class="js-iso-room" data-room="PR" style="cursor:pointer;">
        ${renderIsoRug(9.4, 10.1, 6.8, 4.6, "rgba(234, 67, 53, 0.11)", "rgba(234, 67, 53, 0.4)")}
      </g>
    `;

    // 3D GDG Brand Emblem Mounted on Right Back Wall
    const logoWallAnchor = iso(6.2, 0.34, 3.05);
    const wallBrandHtml = `
      <g transform="translate(${logoWallAnchor[0]}, ${logoWallAnchor[1]}) skewY(29)" pointer-events="none">
        <rect x="-46" y="-14" width="92" height="26" rx="6" fill="#FFFFFF" stroke="rgba(30,35,45,0.12)" stroke-width="1" />
        <circle cx="-31" cy="-1" r="4.2" fill="#4285F4" />
        <circle cx="-20" cy="-1" r="4.2" fill="#EA4335" />
        <circle cx="-9" cy="-1" r="4.2" fill="#FFBB00" />
        <circle cx="2" cy="-1" r="4.2" fill="#34A853" />
        <text x="12" y="3" font-size="10.5" font-weight="800" fill="#202124" font-family="Google Sans, Inter, sans-serif">GDG</text>
      </g>
    `;

    const props3D = renderStudioProps3D();

    // Compute percentage positions on the 1060x660 stage for crisp SAMS HTML Floating Callout Pills!
    function stagePct(x, y, z) {
      const [sx, sy] = iso(x, y, z || 0);
      return {
        left: `${((sx / 1060) * 100).toFixed(2)}%`,
        top: `${((sy / 660) * 100).toFixed(2)}%`,
      };
    }

    const posVault = { left: "47.5%", top: "6.5%" };
    const posRoadmap = { left: "23.5%", top: "17.5%" };
    const posArchive = { left: "13.5%", top: "34.5%" };
    const posKanban = { left: "78.5%", top: "24.5%" };
    const posGate = { left: "69.5%", top: "82.5%" };

    const posZoneLead = { left: "41.5%", top: "45.5%" };
    const posZoneEvent = { left: "78.5%", top: "58.5%" };
    const posZoneHr = { left: "22.5%", top: "63.5%" };
    const posZonePr = { left: "42.5%", top: "76.5%" };

    function buildRightPanelHtml() {
      if (studioState.selectedType === "station") {
        const st = studioState.selectedId;
        const map = {
          roadmap: {
            dot: "#F5B400",
            tag: "Whiteboard · Kế hoạch học kỳ",
            title: nextEv ? nextEv.name : "Lộ trình 12 Sự kiện",
            desc: nextEv
              ? `Diễn ra ngày ${formatDateVN(nextEv.date)} · Đang có ${upcomingEvents.length} sự kiện sắp chạy trong học kỳ.`
              : "Toàn bộ timeline và folder sự kiện CLB theo từng tháng.",
            ctaHref: "#events",
            ctaText: "Mở Timeline & Folder Sự kiện",
            items: upcomingEvents.slice(0, 4).map((e) => ({
              title: e.name,
              sub: `${formatShortDateVN(e.date)} · ${e.status}`,
              href: `#event/${e.id}/timeline`,
            })),
          },
          kanban: {
            dot: "#EA4335",
            tag: "Kanban Wall · Điều phối công việc",
            title: `${openTasksAll.length} việc đang mở (${issueTasksAll.length} cần chú ý)`,
            desc: "Tường Kanban 4 cột theo dõi toàn bộ đầu việc HR, PR và Event.",
            ctaHref: "#tasks",
            ctaText: "Mở Bảng Kanban Công việc",
            items: openTasksAll.slice(0, 4).map((t) => ({
              title: t.title,
              sub: `${t.team} · ${t.due ? "Hạn " + formatShortDateVN(t.due) : "Chưa chốt hạn"}`,
              taskId: t.id,
            })),
          },
          vault: {
            dot: "#34A853",
            tag: "Két Phân Quyền · Vault",
            title: `Đang khóa ${lockedCount}/${state.events.length} sự kiện hoàn thành`,
            desc: "Kiểm soát quyền xem sự kiện cũ, khóa chỉnh sửa HR KeepTrack và Sheet PR.",
            ctaHref: me.role === "admin" ? "#people" : "#events",
            ctaText: me.role === "admin" ? "Quản lý Thẻ ID & Phân quyền" : "Xem Sự kiện được mở",
            items: state.events.slice(0, 4).map((e) => ({
              title: e.name,
              sub: e.lockedForMembers ? "Đang khóa thành viên" : "Đang mở truy cập",
              href: `#events`,
            })),
          },
          archive: {
            dot: "#4285F4",
            tag: "Kệ Hồ Sơ · Đối tác & Biên bản họp",
            title: `${state.prPartners.length} Đối tác · ${(state.meetings || []).length} Biên bản họp`,
            desc: "Lưu trữ danh sách BGK, Diễn giả, Mentor và biên bản họp định kỳ toàn CLB.",
            ctaHref: "#PR/meetings",
            ctaText: "Mở Sổ Biên Bản & Đối Tác",
            items: state.prPartners.slice(0, 4).map((p) => ({
              title: p.name,
              sub: `${p.role || "Khách mời"} · ${p.status}`,
              href: "#PR/partners",
            })),
          },
        };
        const info = map[st] || map.kanban;
        return `
          <div class="sams-panel-head">
            <div class="sams-kicker"><span class="sams-dot" style="background:${info.dot};"></span><span>${esc(info.tag)}</span></div>
            <h2 class="sams-panel-title">${esc(info.title)}</h2>
            <p class="sams-panel-sub">${esc(info.desc)}</p>
          </div>
          <div class="sams-task-list">
            ${info.items
              .map((it) =>
                it.taskId
                  ? `<div class="sams-task-card js-open-task-modal" data-task-id="${esc(it.taskId)}" role="button" tabindex="0">
                      <div class="sams-task-name">${esc(it.title)}</div>
                      <div class="sams-task-meta">${esc(it.sub)}</div>
                    </div>`
                  : `<a href="${esc(it.href)}" class="sams-task-card" style="text-decoration:none;color:inherit;">
                      <div class="sams-task-name">${esc(it.title)}</div>
                      <div class="sams-task-meta">${esc(it.sub)}</div>
                    </a>`
              )
              .join("")}
          </div>
          <div class="sams-panel-foot">
            <a href="${esc(info.ctaHref)}" class="btn btn-primary" style="width:100%;justify-content:center;">
              <span>${esc(info.ctaText)}</span>${ICONS.arrowRight}
            </a>
          </div>
        `;
      }

      if (studioState.selectedType === "room") {
        const rk = studioState.selectedId;
        const roomDesks = deskAssignments.filter((d) => d.roomKey === rk);
        const roomOnline = roomDesks.filter((d) => d.isOnline).length;
        const roomMeta = {
          admin: { title: "Khu Bàn Trưởng Ban (2 bàn)", color: "#F5B400", href: "#tasks", cta: "Bảng điều phối chung" },
          Event: { title: "Phòng Mảng Event (6 bàn)", color: "#4285F4", href: "#Event/workspaces", cta: "Mở Không gian Event" },
          HR: { title: `Phòng Mảng HR (2 bàn · ${state.clubRoster.length} TV)`, color: "#34A853", href: "#HR/keeptrack", cta: "Mở HR KeepTrack" },
          PR: { title: `Phòng Mảng PR (2 bàn · ${state.prPartners.length} đối tác)`, color: "#EA4335", href: "#PR/partners", cta: "Mở Không gian PR" },
        }[rk] || { title: "Phòng làm việc", color: "#4285F4", href: "#tasks", cta: "Xem công việc" };

        const roomTasks =
          rk === "admin" ? openTasksAll : openTasksAll.filter((t) => t.team === rk);

        return `
          <div class="sams-panel-head">
            <div class="sams-kicker"><span class="sams-dot" style="background:${roomMeta.color};"></span><span>${roomOnline}/${roomDesks.length} thành viên đang ngồi làm việc</span></div>
            <h2 class="sams-panel-title">${esc(roomMeta.title)}</h2>
            <p class="sams-panel-sub">Bấm vào từng bàn 3D để xem đầu việc cá nhân của thành viên đó.</p>
          </div>
          <div class="sams-task-list">
            ${roomDesks
              .map(
                (d) => `
                <button type="button" class="sams-member-row js-pick-desk-panel" data-person-id="${esc(d.person.id)}">
                  <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                    <span class="sams-dot" style="background:${d.isOnline ? "#34A853" : "#C4C9D4"};"></span>
                    <div style="text-align:left;min-width:0;">
                      <div style="font-weight:700;font-size:13px;color:var(--ink);">${esc(d.person.name)}</div>
                      <div style="font-size:11.5px;color:var(--ink-muted);">${esc(d.slot.code)} · ${d.isOnline ? "Đang trực tuyến tại bàn" : "Ngoại tuyến (Bàn trống)"}</div>
                    </div>
                  </div>
                  <span class="badge ${d.openTasks.length ? "badge-yellow" : "badge-neutral"}">${d.openTasks.length} việc</span>
                </button>`
              )
              .join("")}
            <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);margin-top:6px;">VIỆC CHUNG CỦA MẢNG (${roomTasks.length})</div>
            ${roomTasks
              .slice(0, 3)
              .map(
                (t) => `
                <div class="sams-task-card js-open-task-modal" data-task-id="${esc(t.id)}" role="button" tabindex="0">
                  <div class="sams-task-name">${esc(t.title)}</div>
                  <div class="sams-task-meta">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa gán hạn"} · ${esc(t.status)}</div>
                </div>`
              )
              .join("")}
          </div>
          <div class="sams-panel-foot">
            <a href="${esc(roomMeta.href)}" class="btn btn-primary" style="width:100%;justify-content:center;">
              <span>${esc(roomMeta.cta)}</span>${ICONS.arrowRight}
            </a>
          </div>
        `;
      }

      // Default: Inspecting a specific 3D Desk!
      const deskEntry =
        deskAssignments.find((d) => d.person.id === studioState.selectedId) || myAssignment;
      const target = deskEntry.person;
      const isMeDesk = target.id === me.id;
      const theme = getDeptTheme(target);
      const canUpdateInline = isMeDesk || me.role === "admin";

      const personalTasks =
        target.role === "admin"
          ? state.tasks.filter((t) => t.owner === target.id || t.support === target.id || (isMeDesk && t.status !== "Hoàn thành"))
          : state.tasks.filter((t) => t.owner === target.id || t.support === target.id);

      const sharedTasks =
        target.role === "admin"
          ? openTasksAll
          : state.tasks.filter((t) => t.team === target.team && (t.audience === "team" || t.owner !== target.id));

      const activeTasks = studioState.inspectorTab === "personal" ? personalTasks : sharedTasks;

      const deptJumpHref =
        target.role === "admin"
          ? "#tasks"
          : target.team === "HR"
          ? "#HR/keeptrack"
          : target.team === "PR"
          ? "#PR/partners"
          : "#Event/workspaces";

      const deptJumpLabel =
        target.role === "admin"
          ? "Mở Bảng Kanban Công Việc"
          : target.team === "HR"
          ? `Mở KeepTrack (${state.clubRoster.length} TV)`
          : target.team === "PR"
          ? "Mở Đối Tác & Biên Bản Họp"
          : "Mở Mini-Sheet Sự Kiện";

      return `
        <div class="sams-panel-head">
          <div class="sams-desk-id-row">
            <span class="sams-desk-chip" style="background:${theme.soft};color:${theme.deep};">Bàn ${esc(deskEntry.slot.code)} · ${esc(theme.roomLabel)}</span>
            <span class="sams-presence-pill ${deskEntry.isOnline ? "is-online" : "is-offline"}">
              <span class="sams-dot" style="background:${deskEntry.isOnline ? "#34A853" : "#9AA0A6"};"></span>
              <span>${deskEntry.isOnline ? "Đang ngồi làm việc" : "Offline · Ghế trống"}</span>
            </span>
          </div>

          <div class="sams-person-hero">
            <div class="sams-avatar-3d" style="background:${theme.soft};">
              ${renderPixelCharacterSvg(target, 48)}
            </div>
            <div style="min-width:0;flex:1;">
              <h2 class="sams-panel-title" style="margin:0;">${esc(target.name)}</h2>
              <div class="sams-person-mail">${esc(target.email || "")}</div>
            </div>
          </div>

          ${
            !deskEntry.isOnline
              ? `<div class="sams-offline-banner">
                   Thành viên hiện không online nên bàn 3D đang để trống. Bạn vẫn xem hoặc giao việc để sẵn trên bàn này.
                 </div>`
              : ""
          }

          <div class="sams-seg-tabs" role="tablist">
            <button type="button" class="sams-seg-btn ${studioState.inspectorTab === "personal" ? "is-active" : ""}" data-ins-tab="personal">
              ${isMeDesk ? "Việc của tôi" : "Việc tại bàn"} (${personalTasks.length})
            </button>
            <button type="button" class="sams-seg-btn ${studioState.inspectorTab === "shared" ? "is-active" : ""}" data-ins-tab="shared">
              Việc chung ${target.role === "admin" ? "CLB" : target.team} (${sharedTasks.length})
            </button>
          </div>
        </div>

        <div class="sams-task-list">
          ${
            activeTasks.length === 0
              ? `<div class="sams-empty-desk">
                   <span>Hiện chưa có đầu việc nào trong mục này.</span>
                 </div>`
              : activeTasks
                  .slice(0, 6)
                  .map((t) => {
                    const effStatus =
                      t.audience === "team" && target.role === "member" && t.progress && t.progress[target.id]
                        ? t.progress[target.id]
                        : t.status;
                    return `
                      <div class="sams-task-card">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                          <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                          <span style="font-size:11.5px;font-weight:600;color:${t.due ? "var(--ink-muted)" : "var(--g-red-ink)"};">
                            ${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa chốt hạn"}
                          </span>
                        </div>
                        <div class="sams-task-name js-open-task-modal" data-task-id="${esc(t.id)}" role="button" tabindex="0">${esc(t.title)}</div>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;">
                          ${
                            canUpdateInline
                              ? `<select class="sams-status-select js-ins-status" data-task-id="${esc(t.id)}" data-person-id="${esc(target.id)}">
                                  ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                                    .map((st) => `<option value="${st}" ${effStatus === st ? "selected" : ""}>${st}</option>`)
                                    .join("")}
                                </select>`
                              : `<span class="badge ${badgeClass(effStatus)}">${esc(effStatus)}</span>`
                          }
                          ${
                            me.role === "admin" && t.status !== "Hoàn thành"
                              ? `<button type="button" class="sams-mini-icon-btn js-ins-nudge" data-task-id="${esc(t.id)}" title="Nhắc việc qua Gmail">${ICONS.mail}</button>`
                              : ""
                          }
                        </div>
                      </div>`;
                  })
                  .join("")
          }
        </div>

        <div class="sams-panel-foot">
          ${
            me.role === "admin" && target.role !== "admin"
              ? `<button type="button" class="btn btn-primary js-assign-desk-btn" data-person-id="${esc(target.id)}" data-team="${esc(target.team)}" style="width:100%;justify-content:center;">
                   ${ICONS.plus}<span>Giao việc vào bàn ${esc(shortNameOf(target.name))}</span>
                 </button>`
              : `<a href="${esc(deptJumpHref)}" class="btn btn-primary" style="width:100%;justify-content:center;">
                   <span>${esc(deptJumpLabel)}</span>${ICONS.arrowRight}
                 </a>`
          }
        </div>
      `;
    }

    const myMoodId = state.officeMoods[me.id] || "focus";

    mountEl.innerHTML = `
      <section class="sams-studio-shell" aria-label="Văn phòng 3D GDG-HUST Operation">
        <!-- Minimalist SAMS Top Studio Header -->
        <div class="sams-top-bar">
          <div>
            <h1 class="sams-studio-heading">Chào ${esc(shortNameOf(me.name))} · Văn phòng 3D Operation</h1>
            <p class="sams-studio-subtitle">
              <strong>${onlineCount} người đang online</strong> ngồi tại bàn · <strong>${emptyDeskCount} bàn đang trống</strong> (offline). Bấm vào bàn hoặc tường 3D để di chuyển & xem việc.
            </p>
          </div>

          <div class="sams-top-actions">
            <button type="button" id="btn-back-my-3d-desk" class="btn btn-subtle btn-sm">
              <span>Về bàn của tôi (${esc(myAssignment.slot.code)})</span>
            </button>
            ${
              me.role === "admin"
                ? `<button type="button" class="btn btn-primary btn-sm js-add-task">${ICONS.plus}<span>Giao việc mới</span></button>`
                : ""
            }
          </div>
        </div>

        <!-- Main Split: Left 3D Isometric Cutaway Studio | Right Context Inspector -->
        <div class="sams-main-grid">
          <div class="sams-stage-card">
            <div id="iso-stage-viewport" class="iso-stage-viewport" tabindex="0" aria-label="Không gian văn phòng 3D tương tác">
              <svg id="iso-studio-svg" viewBox="0 0 1060 660" class="iso-studio-svg" role="img" aria-label="Mô hình 3D văn phòng CLB GDG-HUST">
                <defs>
                  <filter id="studioFloorDrop" x="-12%" y="-12%" width="124%" height="128%">
                    <feGaussianBlur stdDeviation="16" />
                  </filter>
                </defs>

                <!-- Soft Ambient Studio Drop Shadow -->
                <polygon points="${floorShadowPts}" fill="rgba(32, 36, 48, 0.12)" filter="url(#studioFloorDrop)" />

                <!-- 3D Extruded Floor Slab & Cutaway Walls -->
                ${slabHtml}
                ${gridLinesHtml}
                ${rugsHtml}
                ${leftWallHtml}
                ${rightWallHtml}
                ${wallBrandHtml}

                <!-- 3D Interactive Wall Landmarks -->
                ${props3D.wallStaticHtml}

                <!-- Dynamic Depth-Sorted 3D Layer (All 12 3D Desks, Partitions, Plants, Gate & Online 3D Characters!) -->
                <g id="iso-dynamic-scene"></g>
              </svg>

              <!-- SAMS Floating KPI Callout Pills (Replaces Cluttered 2D KPI Boxes!) -->
              <button type="button" class="sams-callout-pill js-pill-station" data-station="roadmap" style="left:${posRoadmap.left};top:${posRoadmap.top};">
                <span class="sams-dot" style="background:#F5B400;"></span>
                <span class="pill-main">Lộ trình</span>
                <span class="pill-sub">${esc(nextEv ? shortEventLabel(nextEv.name) + " · " + formatShortDateVN(nextEv.date) : upcomingEvents.length + " sự kiện")}</span>
              </button>

              <button type="button" class="sams-callout-pill js-pill-station" data-station="vault" style="left:${posVault.left};top:${posVault.top};">
                <span class="sams-dot" style="background:#34A853;"></span>
                <span class="pill-main">Két khóa TV</span>
                <span class="pill-sub">${lockedCount}/${state.events.length} sự kiện</span>
              </button>

              <button type="button" class="sams-callout-pill js-pill-station" data-station="kanban" style="left:${posKanban.left};top:${posKanban.top};">
                <span class="sams-dot" style="background:#EA4335;"></span>
                <span class="pill-main">Kanban Wall</span>
                <span class="pill-sub">${openTasksAll.length} mở · ${issueTasksAll.length} cần xử lý</span>
              </button>

              <button type="button" class="sams-callout-pill js-pill-station" data-station="archive" style="left:${posArchive.left};top:${posArchive.top};">
                <span class="sams-dot" style="background:#4285F4;"></span>
                <span class="pill-main">Họp & Đối tác</span>
                <span class="pill-sub">${state.prPartners.length} đơn vị</span>
              </button>

              <div class="sams-gate-pill" style="left:${posGate.left};top:${posGate.top};" aria-hidden="true">
                <span class="sams-dot" style="background:#EA4335;"></span>
                <span>Cổng Check-in</span>
              </div>

              <!-- Subtle Floating 3D Zone Labels -->
              <button type="button" class="sams-zone-tag z-yellow js-pill-room" data-room="admin" style="left:${posZoneLead.left};top:${posZoneLead.top};">Trưởng ban · 2 bàn</button>
              <button type="button" class="sams-zone-tag z-blue js-pill-room" data-room="Event" style="left:${posZoneEvent.left};top:${posZoneEvent.top};">Phòng Event · 6 bàn</button>
              <button type="button" class="sams-zone-tag z-green js-pill-room" data-room="HR" style="left:${posZoneHr.left};top:${posZoneHr.top};">Phòng HR · 2 bàn</button>
              <button type="button" class="sams-zone-tag z-red js-pill-room" data-room="PR" style="left:${posZonePr.left};top:${posZonePr.top};">Phòng PR · 2 bàn</button>

              <!-- Dynamic Floating Desk Tooltip / Active Speech Overlay -->
              <div id="iso-floating-overlays" class="iso-floating-overlays"></div>

              <!-- Mood Reaction Strip Floating Cleanly at Bottom-Left of Stage -->
              <div class="sams-mood-bar">
                <span class="mood-bar-label">Trạng thái của bạn:</span>
                ${MOOD_PRESETS.map(
                  (m) => `
                  <button type="button" class="sams-mood-chip ${myMoodId === m.id ? "is-active" : ""} js-mood-btn" data-mood="${m.id}">
                    <span class="sams-dot" style="background:${m.dot};"></span>
                    <span>${esc(m.label)}</span>
                  </button>`
                ).join("")}
              </div>
            </div>

            <!-- SAMS Bottom Crew Presence Dock (Online = Sitting in 3D, Offline = Empty 3D Desk!) -->
            <div class="sams-crew-dock" aria-label="Danh sách trực tuyến 12 bàn làm việc">
              <div class="crew-dock-scroll">
                ${deskAssignments
                  .map((d) => {
                    const th = getDeptTheme(d.person);
                    const isSelf = d.person.id === me.id;
                    const isSel = studioState.selectedType === "desk" && studioState.selectedId === d.person.id;
                    return `
                      <div class="crew-dock-item ${isSel ? "is-selected" : ""} ${d.isOnline ? "is-online" : "is-offline"}">
                        <button type="button" class="crew-dock-main js-dock-focus" data-person-id="${esc(d.person.id)}" title="Di chuyển tới bàn ${esc(d.slot.code)} của ${esc(d.person.name)}">
                          <span class="crew-mini-fig" style="background:${th.soft};">
                            ${renderPixelCharacterSvg(d.person, 28)}
                          </span>
                          <span class="crew-dock-text">
                            <span class="crew-dock-name">${esc(shortNameOf(d.person.name))}${isSelf ? " (Bạn)" : ""}</span>
                            <span class="crew-dock-status">
                              <span class="sams-dot" style="background:${d.isOnline ? "#34A853" : "#C4C9D4"};"></span>
                              <span>${d.isOnline ? "Online" : "Offline"} · ${esc(d.slot.code)}</span>
                            </span>
                          </span>
                        </button>
                        ${
                          !isSelf
                            ? `<button type="button" class="crew-sim-toggle js-toggle-sim-online" data-person-id="${esc(d.person.id)}" title="${d.isOnline ? "Cho rời bàn (Offline)" : "Mô phỏng thành viên này Online vào bàn 3D"}">
                                 ${d.isOnline ? "Rời" : "+Vào"}
                               </button>`
                            : ""
                        }
                      </div>`;
                  })
                  .join("")}
              </div>
            </div>
          </div>

          <!-- Right SAMS Inspector Panel -->
          <aside id="sams-inspector-panel" class="sams-inspector-card" aria-live="polite">
            ${buildRightPanelHtml()}
          </aside>
        </div>
      </section>
    `;

    function shortEventLabel(name) {
      const s = String(name || "");
      return s.length > 20 ? s.slice(0, 19) + "…" : s;
    }

    const svgEl = document.getElementById("iso-studio-svg");
    const dynamicSceneEl = document.getElementById("iso-dynamic-scene");
    const overlaysEl = document.getElementById("iso-floating-overlays");
    const inspectorEl = document.getElementById("sams-inspector-panel");
    const viewportEl = document.getElementById("iso-stage-viewport");

    // Initialize `me` 3D position: walk in from 3D Security Gate on fresh login!
    const mySeatX = myAssignment.slot.x + 0.96;
    const mySeatY = myAssignment.slot.y + 0.92;

    if (!studioState.hasWalkedEntrance) {
      studioState.hasWalkedEntrance = true;
      studioState.mePos = { x: GATE_ENTRY_POS.x, y: GATE_ENTRY_POS.y };
      startWalkingTo(mySeatX, mySeatY);
    } else if (!studioState.meTarget && (!studioState.mePos || !studioState.mePos.x)) {
      studioState.mePos = { x: mySeatX, y: mySeatY };
    }

    function renderDynamicSceneFrame() {
      if (!dynamicSceneEl) return;
      const items = [];

      // 1. Add static depth-sorted 3D props (plants, partitions, gate pillars)
      props3D.depthPropsList.forEach((markup) => {
        const match = markup.match(/data-depth="([^"]+)"/);
        items.push({ depth: match ? parseFloat(match[1]) : 10, html: markup });
      });

      // 2. Add all 12 3D Isometric Workstations (Empty chair if Offline; Glowing monitor if Online!)
      deskAssignments.forEach((d) => {
        const isSel = studioState.selectedType === "desk" && studioState.selectedId === d.person.id;
        const isHov = studioState.hoveredDeskId === d.person.id;
        const isDual = d.person.role === "admin";
        items.push({
          depth: d.slot.x + d.slot.y + 1.1,
          html: render3DWorkstation(
            d.slot,
            d.person,
            d.isOnline,
            isSel,
            isHov,
            d.openTasks.length,
            isDual
          ),
        });

        // Render ONLINE Colleagues (excluding `me`, since `me` is the live-walking 3D avatar!)
        if (d.isOnline && d.person.id !== me.id) {
          const cx = d.slot.x + 0.96;
          const cy = d.slot.y + 0.92;
          const [sx, sy] = iso(cx, cy, 0.25);
          items.push({
            depth: cx + cy - 0.08,
            html: `<g class="iso-colleague-char" data-person-id="${d.person.id}" style="cursor:pointer;">
              ${renderCharacter3DShapes(d.person, sx, sy, 0.92, false, 0, true)}
            </g>`,
          });
          items.push({
            depth: d.slot.x + d.slot.y + 2.15,
            html: renderChairBehindSeatedCharacter(d.slot),
          });
        }
      });

      // 3. Render `me` (Logged-in User's Live 3D Character!)
      const mx = studioState.mePos.x;
      const my = studioState.mePos.y;
      const nearOwnChair = Math.hypot(mx - mySeatX, my - mySeatY) < 0.35 && !studioState.isWalking;
      const [msx, msy] = iso(mx, my, nearOwnChair ? 0.25 : 0.05);

      items.push({
        depth: mx + my + (nearOwnChair ? -0.05 : 0.25),
        html: `<g id="iso-me-3d-avatar" pointer-events="none">
          ${renderCharacter3DShapes(
            me,
            msx,
            msy,
            nearOwnChair ? 0.95 : 1.02,
            studioState.isWalking,
            studioState.walkPhase,
            studioState.meFacingLeft
          )}
        </g>`,
      });

      if (nearOwnChair) {
        items.push({
          depth: myAssignment.slot.x + myAssignment.slot.y + 2.15,
          html: renderChairBehindSeatedCharacter(myAssignment.slot),
        });
      } else {
        // When `me` walks away to inspect another desk/wall, render empty chair at `me`'s desk!
        items.push({
          depth: myAssignment.slot.x + myAssignment.slot.y + 2.05,
          html: renderChairBehindSeatedCharacter(myAssignment.slot),
        });
      }

      items.sort((a, b) => a.depth - b.depth);
      dynamicSceneEl.innerHTML = items.map((it) => it.html).join("");

      // Bind desk click & hover listeners on freshly sorted SVG groups
      dynamicSceneEl.querySelectorAll(".iso-desk-group, .iso-colleague-char").forEach((el) => {
        const pid = el.getAttribute("data-person-id");
        if (!pid) return;
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          focusDeskById(pid, true);
        });
        el.addEventListener("mouseenter", () => {
          if (studioState.hoveredDeskId !== pid) {
            studioState.hoveredDeskId = pid;
            renderFloatingOverlays();
          }
        });
        el.addEventListener("mouseleave", () => {
          if (studioState.hoveredDeskId === pid) {
            studioState.hoveredDeskId = "";
            renderFloatingOverlays();
          }
        });
      });

      renderFloatingOverlays();
    }

    function renderFloatingOverlays() {
      if (!overlaysEl) return;
      let html = "";

      // 1. Floating `BẠN` + Mood Speech Pill above `me`'s 3D head
      const [msx, msy] = iso(studioState.mePos.x, studioState.mePos.y, 2.15);
      const moodId = state.officeMoods[me.id] || "focus";
      const moodObj = MOOD_PRESETS.find((m) => m.id === moodId) || MOOD_PRESETS[0];
      html += `
        <div class="iso-me-float-tag" style="left:${((msx / 1060) * 100).toFixed(2)}%;top:${((msy / 660) * 100).toFixed(2)}%;">
          <span class="me-you-badge">BẠN</span>
          <span class="me-mood-text"><span class="sams-dot" style="background:${moodObj.dot};"></span>${esc(moodObj.label)}</span>
        </div>
      `;

      // 2. Clean SAMS Pill ONLY for Online Colleagues + Currently Selected/Hovered Desk (Zero Clutter on Offline Desks!)
      deskAssignments.forEach((d) => {
        if (d.person.id === me.id) return;
        const isSelected = studioState.selectedType === "desk" && studioState.selectedId === d.person.id;
        const isHovered = studioState.hoveredDeskId === d.person.id;
        if (!d.isOnline && !isSelected && !isHovered) return;

        const [dsx, dsy] = iso(d.slot.x + 0.95, d.slot.y + 0.72, d.isOnline ? 2.02 : 1.55);
        html += `
          <div class="iso-desk-float-pill ${isSelected ? "is-selected" : ""}" style="left:${((dsx / 1060) * 100).toFixed(2)}%;top:${((dsy / 660) * 100).toFixed(2)}%;">
            <span class="sams-dot" style="background:${d.isOnline ? "#34A853" : "#9AA0A6"};"></span>
            <span>${esc(shortNameOf(d.person.name))}</span>
            <span class="pill-desk-meta">${d.isOnline ? `${d.openTasks.length} việc` : "Trống"}</span>
          </div>
        `;
      });

      overlaysEl.innerHTML = html;
    }

    // Smooth 60fps Isometric Walking Controller (Routes cleanly via central studio corridor!)
    function buildWaypoints(from, to) {
      const aisleX = 8.35;
      const ptsList = [];
      // If crossing between rooms, step into the main central aisle first for natural office movement!
      const crossesRooms =
        Math.abs(from.x - to.x) > 4.2 || Math.abs(from.y - to.y) > 4.2;
      if (crossesRooms) {
        ptsList.push({ x: aisleX, y: Math.max(2.2, Math.min(14.0, from.y)) });
        ptsList.push({ x: aisleX, y: Math.max(2.2, Math.min(14.0, to.y)) });
      }
      ptsList.push({ x: to.x, y: to.y });
      return ptsList;
    }

    function startWalkingTo(tx, ty) {
      if (studioState.animFrame) {
        cancelAnimationFrame(studioState.animFrame);
        studioState.animFrame = null;
      }
      const waypoints = buildWaypoints(studioState.mePos, { x: tx, y: ty });
      studioState.isWalking = true;

      function stepFrame() {
        if (!waypoints.length) {
          studioState.isWalking = false;
          studioState.animFrame = null;
          renderDynamicSceneFrame();
          return;
        }
        const target = waypoints[0];
        const dx = target.x - studioState.mePos.x;
        const dy = target.y - studioState.mePos.y;
        const dist = Math.hypot(dx, dy);
        const speed = 0.22;

        if (dist <= speed) {
          studioState.mePos.x = target.x;
          studioState.mePos.y = target.y;
          waypoints.shift();
        } else {
          const vx = (dx / dist) * speed;
          const vy = (dy / dist) * speed;
          // Screen-space horizontal direction determines left/right facing
          studioState.meFacingLeft = vx - vy < 0;
          studioState.mePos.x += vx;
          studioState.mePos.y += vy;
          studioState.walkPhase += 0.42;
        }
        renderDynamicSceneFrame();
        studioState.animFrame = requestAnimationFrame(stepFrame);
      }

      studioState.animFrame = requestAnimationFrame(stepFrame);
    }

    function refreshInspectorAndDock() {
      if (inspectorEl) {
        inspectorEl.innerHTML = buildRightPanelHtml();
        bindInspectorEvents();
      }
      mountEl.querySelectorAll(".crew-dock-item").forEach((el) => {
        const btn = el.querySelector(".js-dock-focus");
        const pid = btn ? btn.dataset.personId : "";
        el.classList.toggle("is-selected", studioState.selectedType === "desk" && studioState.selectedId === pid);
      });
    }

    function focusDeskById(personId, walkThere) {
      const found = deskAssignments.find((d) => d.person.id === personId);
      if (!found) return;
      studioState.selectedType = "desk";
      studioState.selectedId = personId;
      if (walkThere) {
        if (personId === me.id) {
          startWalkingTo(mySeatX, mySeatY);
        } else {
          // Walk respectfully right beside the colleague's 3D desk!
          startWalkingTo(found.slot.x + 1.0, Math.min(15.0, found.slot.y + 1.85));
        }
      }
      refreshInspectorAndDock();
      renderDynamicSceneFrame();
    }

    function focusStation(stationId) {
      studioState.selectedType = "station";
      studioState.selectedId = stationId;
      const stationWalkSpots = {
        roadmap: { x: 1.5, y: 4.9 },
        vault: { x: 2.3, y: 2.8 },
        kanban: { x: 13.8, y: 1.7 },
        archive: { x: 1.8, y: 11.0 },
      };
      const sp = stationWalkSpots[stationId] || { x: 8.4, y: 6.0 };
      startWalkingTo(sp.x, sp.y);
      refreshInspectorAndDock();
    }

    function focusRoom(roomKey) {
      studioState.selectedType = "room";
      studioState.selectedId = roomKey;
      const roomCenters = {
        admin: { x: 4.5, y: 5.5 },
        Event: { x: 13.5, y: 5.2 },
        HR: { x: 4.5, y: 12.6 },
        PR: { x: 12.2, y: 13.2 },
      };
      const rc = roomCenters[roomKey] || { x: 8.4, y: 7.5 };
      startWalkingTo(rc.x, rc.y);
      refreshInspectorAndDock();
    }

    function bindInspectorEvents() {
      if (!inspectorEl) return;
      inspectorEl.querySelectorAll(".sams-seg-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          studioState.inspectorTab = btn.dataset.insTab;
          refreshInspectorAndDock();
        });
      });

      inspectorEl.querySelectorAll(".js-ins-status").forEach((sel) => {
        sel.addEventListener("change", () => {
          const task = state.tasks.find((t) => t.id === sel.dataset.taskId);
          if (!task) return;
          pushUndo(`Đã đổi trạng thái "${task.title}" → ${sel.value}`);
          const pid = sel.dataset.personId;
          const pObj = state.people.find((x) => x.id === pid);
          if (task.audience === "team" && pObj && pObj.role === "member") {
            if (!task.progress) task.progress = {};
            task.progress[pid] = sel.value;
          } else {
            task.status = sel.value;
          }
          saveState();
          renderApp();
        });
      });

      inspectorEl.querySelectorAll(".js-open-task-modal").forEach((el) => {
        el.addEventListener("click", () => {
          if (openTaskEdit) openTaskEdit(el.dataset.taskId);
        });
      });

      inspectorEl.querySelectorAll(".js-ins-nudge").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (nudgeTaskById) nudgeTaskById(btn.dataset.taskId);
        });
      });

      inspectorEl.querySelectorAll(".js-assign-desk-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (openTaskForPerson) openTaskForPerson(btn.dataset.team, btn.dataset.personId);
        });
      });

      inspectorEl.querySelectorAll(".js-pick-desk-panel").forEach((btn) => {
        btn.addEventListener("click", () => focusDeskById(btn.dataset.personId, true));
      });
    }

    // Bind Wall Stations & Zone Pills
    mountEl.querySelectorAll(".js-iso-station, .js-pill-station").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        focusStation(el.dataset.station);
      });
    });

    mountEl.querySelectorAll(".js-iso-room, .js-pill-room").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        focusRoom(el.dataset.room);
      });
    });

    // Click anywhere on the 3D Studio Floor SVG to walk freely in 3D space!
    svgEl.addEventListener("click", (e) => {
      if (e.target.closest(".iso-desk-group, .iso-colleague-char, .js-iso-station")) return;
      const pt = svgEl.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const ctm = svgEl.getScreenCTM();
      if (!ctm) return;
      const local = pt.matrixTransform(ctm.inverse());
      const floorCoords = screenToIsoFloor(local.x, local.y);
      startWalkingTo(floorCoords.x, floorCoords.y);
    });

    // Keyboard Arrow navigation in 3D isometric space
    viewportEl.addEventListener("keydown", (e) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      let nx = studioState.mePos.x;
      let ny = studioState.mePos.y;
      if (e.key === "ArrowUp") { nx -= 0.9; ny -= 0.9; }
      if (e.key === "ArrowDown") { nx += 0.9; ny += 0.9; }
      if (e.key === "ArrowLeft") { nx -= 0.9; ny += 0.9; }
      if (e.key === "ArrowRight") { nx += 0.9; ny -= 0.9; }
      nx = Math.max(1.2, Math.min(18.5, nx));
      ny = Math.max(1.2, Math.min(15.0, ny));
      startWalkingTo(nx, ny);
    });

    // Return to My 3D Desk
    document.getElementById("btn-back-my-3d-desk").addEventListener("click", () => {
      studioState.inspectorTab = "personal";
      focusDeskById(me.id, true);
    });

    // Mood Reaction Chips
    mountEl.querySelectorAll(".js-mood-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.officeMoods[me.id] = btn.dataset.mood;
        saveState();
        mountEl.querySelectorAll(".js-mood-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderFloatingOverlays();
      });
    });

    // Crew Dock Focus + Simulate Colleague Online/Offline
    mountEl.querySelectorAll(".js-dock-focus").forEach((btn) => {
      btn.addEventListener("click", () => focusDeskById(btn.dataset.personId, true));
    });

    mountEl.querySelectorAll(".js-toggle-sim-online").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pid = btn.dataset.personId;
        const pObj = state.people.find((p) => p.id === pid);
        studioState.simulatedOnline[pid] = !studioState.simulatedOnline[pid];
        showToast(
          studioState.simulatedOnline[pid]
            ? `${shortNameOf(pObj ? pObj.name : pid)} vừa Online tại bàn 3D`
            : `${shortNameOf(pObj ? pObj.name : pid)} đã Offline (Bàn trống)`
        );
        renderVirtualOfficeSection(ctx, mountEl);
      });
    });

    if (presenceChannel) {
      presenceChannel.onmessage = () => {
        if (document.getElementById("iso-studio-svg")) {
          renderVirtualOfficeSection(ctx, mountEl);
        }
      };
      presenceChannel.postMessage({ type: "hello", personId: me.id });
    }

    bindInspectorEvents();
    renderDynamicSceneFrame();
  }

  function resetOfficeEntrance() {
    clearMyPresence();
    studioState.hasWalkedEntrance = false;
    studioState.selectedType = "desk";
    studioState.selectedId = "";
    studioState.inspectorTab = "personal";
  }

  function isPersonOnlineNow(personId, currentMeId) {
    const set = readRealOnlineMap(currentMeId);
    return set.has(personId);
  }

  function getDeskCodeForPerson(state, personId) {
    const admins = state.people.filter((p) => p.role === "admin");
    const hr = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
    const ev = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
    const pr = state.people.filter((p) => p.role !== "admin" && p.team === "PR");
    let idx = admins.findIndex((p) => p.id === personId);
    if (idx >= 0 && DESK_SLOTS_BY_ROOM.admin[idx]) return DESK_SLOTS_BY_ROOM.admin[idx].code;
    idx = hr.findIndex((p) => p.id === personId);
    if (idx >= 0 && DESK_SLOTS_BY_ROOM.HR[idx]) return DESK_SLOTS_BY_ROOM.HR[idx].code;
    idx = ev.findIndex((p) => p.id === personId);
    if (idx >= 0 && DESK_SLOTS_BY_ROOM.Event[idx]) return DESK_SLOTS_BY_ROOM.Event[idx].code;
    idx = pr.findIndex((p) => p.id === personId);
    if (idx >= 0 && DESK_SLOTS_BY_ROOM.PR[idx]) return DESK_SLOTS_BY_ROOM.PR[idx].code;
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

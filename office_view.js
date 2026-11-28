(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  // ============================================================================
  // GDG-HUST MINIATURE 3D ISOMETRIC CLUBHOUSE OFFICE (Three.js r160 + GSAP 3.12)
  // Phương án A: Blender .glb AssetManager (GLTFLoader + DRACOLoader)
  //            + 2 Cutaway 3D Architectural Walls + Official GDG-HUST Wall Logo
  //            + Wall Book Shelves, Tall Bookcases & Wall-Mounted Kanban/Notice Boards
  //            + GDG-Shirt Pixel-Crafted 3D Characters (4 Department Colors)
  //            + Live Walking / Social Visiting & Greeting ("Chào hỏi!")
  //            + 3-Beat GSAP Tap & Isolate Desk Focus + Strict Member Data Privacy
  // ============================================================================

  const PRESENCE_KEY = "gdg-hust-ope-3d-presence-v15";
  const PRESENCE_TTL = 45000;
  const TAB_ID = "tab3d_" + Math.random().toString(36).slice(2, 10);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_3d_studio_v15");
    }
  } catch (_e) {
    presenceBus = null;
  }

  // Soft Matte Pastel Islands + Vibrant GDG Club Shirt Accents (4 Google Brand Hues)
  const ZONE_PALETTES = {
    admin: {
      zoneMeshName: "zone_lead",
      title: "Trưởng Ban",
      islandHex: 0xf9e6a2,
      padHex: 0xf4d56e,
      wallHex: 0xfcf0c2,
      sweaterHex: 0xf5b400,
      shirtCss: "#F5B400",
      screenHex: 0xffe07d,
      cssChipBg: "rgba(249, 230, 162, 0.72)",
      cssDot: "#E5A800",
      badgeCls: "badge-yellow",
    },
    HR: {
      zoneMeshName: "zone_hr",
      title: "Phòng HR",
      islandHex: 0xc8eed9,
      padHex: 0x99dfba,
      wallHex: 0xdef6e8,
      sweaterHex: 0x34a853,
      shirtCss: "#34A853",
      screenHex: 0x8ce8b5,
      cssChipBg: "rgba(200, 238, 217, 0.72)",
      cssDot: "#2E9E62",
      badgeCls: "badge-green",
    },
    Event: {
      zoneMeshName: "zone_event",
      title: "Phòng Event",
      islandHex: 0xcbe2fa,
      padHex: 0x9bc5f6,
      wallHex: 0xdfeffd,
      sweaterHex: 0x4285f4,
      shirtCss: "#4285F4",
      screenHex: 0x8fc0ff,
      cssChipBg: "rgba(203, 226, 250, 0.72)",
      cssDot: "#3B82F6",
      badgeCls: "badge-blue",
    },
    PR: {
      zoneMeshName: "zone_pr",
      title: "Phòng PR",
      islandHex: 0xfad3ce,
      padHex: 0xf4aba2,
      wallHex: 0xfde4e1,
      sweaterHex: 0xea4335,
      shirtCss: "#EA4335",
      screenHex: 0xffa49b,
      cssChipBg: "rgba(250, 211, 206, 0.72)",
      cssDot: "#E25548",
      badgeCls: "badge-red",
    },
  };

  // World Coordinates for the 4 Pastel Zone Islands & 12 Desks
  const ZONE_ISLANDS_LAYOUT = [
    { key: "admin", meshName: "zone_lead", x: -4.6, z: -3.1, w: 5.5, d: 3.6 },
    { key: "HR", meshName: "zone_hr", x: -4.6, z: 3.1, w: 5.5, d: 3.6 },
    { key: "Event", meshName: "zone_event", x: 3.5, z: -1.5, w: 8.3, d: 6.4 },
    { key: "PR", meshName: "zone_pr", x: 2.3, z: 4.3, w: 5.5, d: 3.5 },
  ];

  const DESK_SLOTS = {
    admin: [
      { code: "L-01", x: -5.9, z: -3.1 },
      { code: "L-02", x: -3.3, z: -3.1 },
    ],
    HR: [
      { code: "HR-01", x: -5.9, z: 3.1 },
      { code: "HR-02", x: -3.3, z: 3.1 },
    ],
    Event: [
      { code: "E-01", x: 0.9, z: -3.1 },
      { code: "E-02", x: 3.5, z: -3.1 },
      { code: "E-03", x: 6.1, z: -3.1 },
      { code: "E-04", x: 0.9, z: 0.1 },
      { code: "E-05", x: 3.5, z: 0.1 },
      { code: "E-06", x: 6.1, z: 0.1 },
    ],
    PR: [
      { code: "PR-01", x: 1.0, z: 4.3 },
      { code: "PR-02", x: 3.6, z: 4.3 },
    ],
  };

  // 5 Functional 3D Props Mounted on the 2 Cutaway Walls & Office Corners
  const PERIMETER_PROPS = [
    { id: "vault", meshName: "prop_vault", label: "Két & TV", x: -7.8, yPill: 2.15, z: -6.5, dot: "#2E9E62" },
    { id: "roadmap", meshName: "prop_roadmap", label: "Bảng Lịch Sự Kiện", x: -9.85, yPill: 2.75, z: -2.8, dot: "#E5A800" },
    { id: "keeptrack", meshName: "prop_keeptrack", label: "Tủ Sách KeepTrack", x: -9.35, yPill: 2.35, z: 3.2, dot: "#2E9E62" },
    { id: "kanban", meshName: "prop_kanban", label: "Bảng Việc & Thông Báo", x: 4.5, yPill: 2.85, z: -7.45, dot: "#E25548" },
    { id: "pr_hub", meshName: "prop_pr_hub", label: "Góc Họp & BGK", x: 6.8, yPill: 1.55, z: 4.3, dot: "#3B82F6" },
  ];

  const GREETING_PRESETS = [
    { id: "hi", btn: "Chào cậu nhé!", text: "Chào cậu nhé! Chúc ca trực năng suất nha!" },
    { id: "cheer", btn: "Cố chạy việc nha!", text: "Cố chạy deadline nhé, cần hỗ trợ cứ hú mình!" },
    { id: "meet", btn: "Họp nhanh 5p!", text: "Rảnh qua góc bàn trao đổi nhanh 5 phút nhé!" },
    { id: "highfive", btn: "Đập tay High-five!", text: "High-five! Làm việc đỉnh quá người anh em!" },
  ];

  // Runtime State
  const runtime = {
    activeEngine: null,
    focusedDeskCode: null, // Full 3-beat GSAP Isolation (Admin or Own Desk)
    visitingDeskCode: null, // Social Visit & Greeting Mode (Walking over to colleague's desk!)
    activePropId: null, // 'vault' | 'roadmap' | 'keeptrack' | 'kanban' | 'pr_hub' | null
    panelTab: "personal", // 'personal' | 'shared'
    simulatedOnline: {}, // { [personId]: boolean }
    customGlbName: "",
    activeSpeech: null, // { x, y, z, senderName, message, expiresAt }
  };

  // ---------- Online / +Vào / Rời Presence State ----------
  function getOnlineSet(currentMeId) {
    const now = Date.now();
    let map = {};
    try {
      const raw = localStorage.getItem(PRESENCE_KEY);
      if (raw) map = JSON.parse(raw) || {};
    } catch (_e) {
      map = {};
    }
    const cleaned = {};
    Object.keys(map).forEach((k) => {
      if (map[k] && map[k].personId && now - (map[k].ts || 0) < PRESENCE_TTL) {
        cleaned[k] = map[k];
      }
    });
    if (currentMeId && runtime.simulatedOnline[currentMeId] !== false) {
      cleaned[TAB_ID] = { personId: currentMeId, ts: now };
    }
    try {
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(cleaned));
    } catch (_e) {}

    const set = new Set();
    Object.values(cleaned).forEach((v) => set.add(v.personId));
    if (currentMeId && runtime.simulatedOnline[currentMeId] !== false) {
      set.add(currentMeId);
    }
    Object.keys(runtime.simulatedOnline).forEach((pid) => {
      if (runtime.simulatedOnline[pid] === true) set.add(pid);
      else if (runtime.simulatedOnline[pid] === false) set.delete(pid);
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

  function getZoneKey(person) {
    if (!person || person.role === "admin") return "admin";
    if (person.team === "HR") return "HR";
    if (person.team === "PR") return "PR";
    return "Event";
  }

  // ---------- STRICT PRIVACY / RBAC HELPERS ----------
  function canAccessDeskData(me, targetPerson) {
    if (!me || !targetPerson) return false;
    if (me.role === "admin") return true;
    return me.id === targetPerson.id;
  }

  function canAccessPropData(me, propId) {
    if (!me) return false;
    if (me.role === "admin") return true;
    if (propId === "vault") return false;
    if (propId === "keeptrack") return me.team === "HR";
    if (propId === "pr_hub") return me.team === "PR";
    return true;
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

  // Kept exported for #people Club ID Badges + Side Panel Avatar (GDG Pixel-Crafted Shirt!)
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 44;
    const zk = getZoneKey(person);
    const pal = ZONE_PALETTES[zk];
    const shirt = pal.shirtCss;
    const bg = "#" + pal.islandHex.toString(16).padStart(6, "0");
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hair = ["#272A32", "#5A3E2B", "#353C4E", "#694832"][num % 4];
    const glasses = num % 3 === 1;

    return `
      <svg viewBox="0 0 48 48" width="${sz}" height="${sz}" aria-hidden="true" style="display:block;shape-rendering:crispEdges;">
        <rect x="2" y="2" width="44" height="44" rx="10" fill="${bg}" stroke="#1E1F22" stroke-width="1.8" />
        <!-- Pixel GDG Club Shirt -->
        <rect x="12" y="30" width="24" height="15" rx="3" fill="${shirt}" stroke="#1E1F22" stroke-width="1.5" />
        <!-- < > GDG Front Chest Print -->
        <rect x="17" y="35" width="3" height="2" fill="#FFFFFF" />
        <rect x="15" y="37" width="3" height="2" fill="#FFFFFF" />
        <rect x="17" y="39" width="3" height="2" fill="#FFFFFF" />
        <rect x="28" y="35" width="3" height="2" fill="#FFFFFF" />
        <rect x="30" y="37" width="3" height="2" fill="#FFFFFF" />
        <rect x="28" y="39" width="3" height="2" fill="#FFFFFF" />
        <rect x="22.5" y="34" width="3" height="7" fill="#FFF9E6" opacity="0.92" />
        <!-- Pixel Head & Hair -->
        <rect x="15" y="12" width="18" height="17" rx="4" fill="#FAD9C1" stroke="#1E1F22" stroke-width="1.5" />
        <rect x="14" y="9" width="20" height="7" rx="3" fill="${hair}" />
        <rect x="19" y="19" width="2.6" height="3" fill="#1E1F22" />
        <rect x="26.4" y="19" width="2.6" height="3" fill="#1E1F22" />
        <rect x="22" y="24" width="4" height="1.6" fill="#C96D63" />
        ${
          glasses
            ? `<rect x="17" y="17.6" width="6.5" height="5" fill="none" stroke="#1E1F22" stroke-width="1.3"/>
               <rect x="24.5" y="17.6" width="6.5" height="5" fill="none" stroke="#1E1F22" stroke-width="1.3"/>`
            : ""
        }
      </svg>
    `;
  }

  // ============================================================================
  // ASSET MANAGER (GLTFLoader + DRACOLoader + Blender Mesh Naming Registry)
  // ============================================================================
  class StudioAssetManager {
    constructor(THREE) {
      this.THREE = THREE;
      const basePrefix = window.location.pathname.includes("/dist/") ? "../" : "";
      this.basePrefix = basePrefix;

      this.dracoLoader = new THREE.DRACOLoader();
      this.dracoLoader.setDecoderPath(basePrefix + "assets/3d/draco/");

      this.gltfLoader = new THREE.GLTFLoader();
      this.gltfLoader.setDRACOLoader(this.dracoLoader);
    }

    async fetchManifest() {
      if (window.__GDG_3D_MANIFEST__) {
        return window.__GDG_3D_MANIFEST__;
      }
      try {
        const res = await fetch(this.basePrefix + "assets/3d/manifest.json", { cache: "no-store" });
        if (!res.ok) return null;
        return await res.json();
      } catch (_e) {
        return null;
      }
    }

    loadGlbUrl(url) {
      const resolved = url.startsWith("http") || url.startsWith("blob:") ? url : this.basePrefix + url;
      return new Promise((resolve, reject) => {
        this.gltfLoader.load(resolved, (gltf) => resolve(gltf), undefined, (err) => reject(err));
      });
    }

    parseGlbBuffer(arrayBuffer) {
      return new Promise((resolve, reject) => {
        this.gltfLoader.parse(arrayBuffer, "", (gltf) => resolve(gltf), (err) => reject(err));
      });
    }

    dispose() {
      if (this.dracoLoader) this.dracoLoader.dispose();
    }
  }

  // ============================================================================
  // PROCEDURAL 3D MATERIALS, GDG PIXEL TEXTURES & ARCHITECTURAL BUILDERS
  // ============================================================================
  function createMatteMaterial(THREE, hex, opts) {
    const o = opts || {};
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: o.roughness != null ? o.roughness : 0.82,
      metalness: o.metalness != null ? o.metalness : 0.03,
      emissive: o.emissive != null ? o.emissive : 0x000000,
      emissiveIntensity: o.emissiveIntensity != null ? o.emissiveIntensity : 0,
      transparent: false,
      opacity: 1,
    });
  }

  function collectFadeableMaterials(rootObj) {
    const mats = [];
    rootObj.traverse((child) => {
      if (child.isMesh && child.material) {
        const isShadowDecal = Boolean(child.userData.noCastShadow);
        child.castShadow = !isShadowDecal;
        child.receiveShadow = !isShadowDecal;
        child.material = child.material.clone();
        child.material.userData = {
          origTransparent: Boolean(child.material.transparent),
          origDepthWrite: child.material.depthWrite !== false,
          origOpacity: child.material.opacity != null ? child.material.opacity : 1,
        };
        mats.push(child.material);
      }
    });
    return mats;
  }

  function createContactShadowTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, "rgba(38, 42, 52, 0.19)");
    grad.addColorStop(0.6, "rgba(38, 42, 52, 0.07)");
    grad.addColorStop(1, "rgba(38, 42, 52, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // Crisp NearestFilter Pixel Texture for GDG Club Shirt (`< > GDG` + Lanyard!)
  const shirtTexCache = {};
  function getGdgShirtFrontTexture(THREE, shirtCss) {
    if (shirtTexCache[shirtCss]) return shirtTexCache[shirtCss];
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;

    // Base vibrant GDG department shirt color
    g.fillStyle = shirtCss;
    g.fillRect(0, 0, 64, 64);

    // Subtle pixel collar & hem
    g.fillStyle = "#1E1F22";
    g.fillRect(20, 0, 24, 5);
    g.fillStyle = "rgba(0,0,0,0.16)";
    g.fillRect(0, 58, 64, 6);

    // Lanyard strap + White Club ID Card on right chest
    g.fillStyle = "#FFFDF7";
    g.fillRect(24, 4, 3, 18);
    g.fillRect(37, 4, 3, 18);
    g.fillStyle = "#FFFFFF";
    g.fillRect(38, 22, 14, 18);
    g.fillStyle = "#1E1F22";
    g.fillRect(40, 25, 10, 3);
    g.fillStyle = "#4285F4";
    g.fillRect(40, 31, 8, 3);

    // Crisp Pixel `< >` GDG Chevron Logo on Chest!
    // Left `<` (Blue + Red)
    g.fillStyle = "#FFFFFF";
    g.fillRect(10, 24, 10, 4);
    g.fillRect(7, 28, 8, 4);
    g.fillRect(10, 32, 10, 4);
    // Right `>` (Yellow + Green)
    g.fillStyle = "#FFF3C4";
    g.fillRect(22, 24, 9, 4);
    g.fillRect(25, 28, 8, 4);
    g.fillRect(22, 32, 9, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    shirtTexCache[shirtCss] = tex;
    return tex;
  }

  // Official GDG-HUST Club Wall Signboard Texture
  function createGdgWallBannerTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const g = c.getContext("2d");

    // Warm cream board background + bold neo-brutalist border
    g.fillStyle = "#FFFDF8";
    g.fillRect(0, 0, 1024, 256);
    g.lineWidth = 12;
    g.strokeStyle = "#1E1F22";
    g.strokeRect(6, 6, 1012, 244);

    // 4-Color Google Bottom Accent Stripe
    const stripeCols = ["#4285F4", "#EA4335", "#F5B400", "#34A853"];
    stripeCols.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(12 + i * 250, 226, 250, 18);
    });

    // Official Geometric `< >` GDG Chevron Emblem on Left
    const drawPill = (x1, y1, x2, y2, color) => {
      g.save();
      g.strokeStyle = color;
      g.lineWidth = 30;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      g.restore();
    };
    drawPill(138, 72, 76, 118, "#EA4335");
    drawPill(76, 118, 138, 164, "#4285F4");
    drawPill(192, 72, 254, 118, "#34A853");
    drawPill(254, 118, 192, 164, "#F5B400");

    // Club Typography
    g.fillStyle = "#1E1F22";
    g.font = "900 54px 'Plus Jakarta Sans', system-ui, sans-serif";
    g.fillText("GDG on Campus · HUST", 306, 115);

    g.fillStyle = "#4B5563";
    g.font = "800 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    g.fillText("BAN OPERATION GEN 6  ·  MINIATURE CLUBHOUSE", 308, 168);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Wall Kanban & Notification Header Texture
  function createWallBoardHeaderTexture(THREE, title, subtitle, bgHex, accentHex) {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 160;
    const g = c.getContext("2d");
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 768, 160);
    g.fillStyle = accentHex;
    g.fillRect(0, 0, 768, 28);
    g.strokeStyle = "#1E1F22";
    g.lineWidth = 8;
    g.strokeRect(4, 4, 760, 152);

    g.fillStyle = "#1E1F22";
    g.font = "900 42px system-ui, sans-serif";
    g.fillText(title, 32, 90);
    g.fillStyle = "#475569";
    g.font = "700 26px system-ui, sans-serif";
    g.fillText(subtitle, 32, 132);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---------- GDG-Shirt Stylized Voxel / Chibi 3D Character (Seated OR Standing/Walking!) ----------
  function buildGdgCharacter3D(THREE, person, pal, mode) {
    const RBox = THREE.RoundedBoxGeometry;
    const isRoaming = mode === "roaming";
    const group = new THREE.Group();
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hairPalette = [0x272a32, 0x5c402d, 0x353c4e, 0x704d35, 0x20222a];
    const hairMat = createMatteMaterial(THREE, hairPalette[num % hairPalette.length], { roughness: 0.84 });
    const skinMat = createMatteMaterial(THREE, 0xfad9c1, { roughness: 0.76 });
    const shirtPlainMat = createMatteMaterial(THREE, pal.sweaterHex, { roughness: 0.78 });
    const shirtFrontTex = getGdgShirtFrontTexture(THREE, pal.shirtCss);
    const shirtFrontMat = new THREE.MeshStandardMaterial({
      map: shirtFrontTex,
      roughness: 0.76,
      metalness: 0.02,
    });
    const pantsMat = createMatteMaterial(THREE, 0x374151, { roughness: 0.86 });
    const shoeMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.75 });
    const eyeMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.4 });
    const blushMat = createMatteMaterial(THREE, 0xf5978e, { roughness: 0.8 });

    const bodyZ = isRoaming ? 0 : 0.36;

    // Legs (Seated vs Articulated Standing/Walking Pivots!)
    let leftLegPivot = null;
    let rightLegPivot = null;

    if (isRoaming) {
      [-0.105, 0.105].forEach((lx, idx) => {
        const pivot = new THREE.Group();
        pivot.position.set(lx, 0.44, 0);
        const leg = new THREE.Mesh(new RBox(0.145, 0.34, 0.155, 2, 0.03), pantsMat);
        leg.position.set(0, -0.16, 0);
        pivot.add(leg);
        const shoe = new THREE.Mesh(new RBox(0.155, 0.09, 0.21, 2, 0.025), shoeMat);
        shoe.position.set(0, -0.34, -0.025);
        pivot.add(shoe);
        group.add(pivot);
        if (idx === 0) leftLegPivot = pivot;
        else rightLegPivot = pivot;
      });
    } else {
      const hips = new THREE.Mesh(new RBox(0.38, 0.16, 0.28, 3, 0.04), pantsMat);
      hips.position.set(0, 0.45, bodyZ);
      group.add(hips);
      [-0.105, 0.105].forEach((lx) => {
        const thigh = new THREE.Mesh(new RBox(0.135, 0.13, 0.26, 2, 0.03), pantsMat);
        thigh.position.set(lx, 0.45, bodyZ - 0.14);
        group.add(thigh);
        const calf = new THREE.Mesh(new RBox(0.125, 0.24, 0.13, 2, 0.03), pantsMat);
        calf.position.set(lx, 0.28, bodyZ - 0.24);
        group.add(calf);
      });
    }

    // Crisp Blocky-Rounded GDG Club Shirt Torso + Textured `< > GDG` Chest Front (-Z faces desk/forward!)
    const torsoY = isRoaming ? 0.66 : 0.72;
    const torso = new THREE.Mesh(new RBox(0.42, 0.42, 0.27, 3, 0.055), shirtPlainMat);
    torso.position.set(0, torsoY, bodyZ);
    group.add(torso);

    const chestPrint = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), shirtFrontMat);
    chestPrint.position.set(0, torsoY, bodyZ - 0.138);
    chestPrint.rotation.y = Math.PI; // Faces -Z (forward direction of character)
    group.add(chestPrint);

    // Also put GDG print on back of shirt so isometric camera sees GDG shirt from behind too!
    const backPrint = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), shirtFrontMat);
    backPrint.position.set(0, torsoY, bodyZ + 0.138);
    group.add(backPrint);

    // Articulated Left & Right Arms (for typing, walking swing, and waving!)
    let leftArmPivot = null;
    let rightArmPivot = null;
    [-0.26, 0.26].forEach((ax, idx) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(ax, torsoY + 0.15, bodyZ);

      const sleeve = new THREE.Mesh(new RBox(0.12, 0.28, 0.12, 2, 0.035), shirtPlainMat);
      sleeve.position.set(0, -0.11, 0);
      armPivot.add(sleeve);

      const hand = new THREE.Mesh(new RBox(0.105, 0.105, 0.105, 2, 0.03), skinMat);
      hand.position.set(0, -0.27, 0);
      armPivot.add(hand);

      if (!isRoaming) {
        armPivot.rotation.x = 1.05;
        armPivot.rotation.z = ax < 0 ? -0.14 : 0.14;
      }
      group.add(armPivot);
      if (idx === 0) leftArmPivot = armPivot;
      else rightArmPivot = armPivot;
    });

    // Pixel-Crafted Chibi Head Group
    const headGroup = new THREE.Group();
    const headBaseY = isRoaming ? 1.09 : 1.14;
    headGroup.position.set(0, headBaseY, bodyZ);

    const head = new THREE.Mesh(new RBox(0.41, 0.38, 0.38, 4, 0.085), skinMat);
    headGroup.add(head);

    // Sculpted Voxel-Style Hair Cap + Bangs
    const hairTop = new THREE.Mesh(new RBox(0.44, 0.15, 0.41, 3, 0.05), hairMat);
    hairTop.position.set(0, 0.155, 0);
    headGroup.add(hairTop);

    const hairBack = new THREE.Mesh(new RBox(0.43, 0.28, 0.12, 3, 0.04), hairMat);
    hairBack.position.set(0, 0.04, 0.155);
    headGroup.add(hairBack);

    if (num % 2 === 0) {
      const bun = new THREE.Mesh(new RBox(0.16, 0.15, 0.15, 3, 0.04), hairMat);
      bun.position.set(0, 0.25, 0.11);
      headGroup.add(bun);
    }

    // Crisp Pixel Eyes + Blush + Smile (facing -Z)
    [-0.085, 0.085].forEach((ex) => {
      const eye = new THREE.Mesh(new RBox(0.046, 0.058, 0.02, 1, 0.008), eyeMat);
      eye.position.set(ex, 0.01, -0.192);
      headGroup.add(eye);

      const cheek = new THREE.Mesh(new RBox(0.052, 0.026, 0.015, 1, 0.005), blushMat);
      cheek.position.set(ex * 1.38, -0.052, -0.191);
      headGroup.add(cheek);
    });

    // Optional Pixel Glasses
    if (num % 3 === 1) {
      const rimMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.45 });
      [-0.088, 0.088].forEach((gx) => {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 6, 16), rimMat);
        frame.position.set(gx, 0.012, -0.198);
        headGroup.add(frame);
      });
    }

    // Overhead Crown Star forlogged-in Roaming Avatar so user immediately spots themselves!
    if (isRoaming) {
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.09, 0),
        createMatteMaterial(THREE, 0xf5b400, {
          roughness: 0.35,
          emissive: 0xf5b400,
          emissiveIntensity: 0.45,
        })
      );
      marker.position.set(0, 0.42, 0);
      headGroup.add(marker);
      group.userData.selfDiamond = marker;
    }

    group.add(headGroup);
    group.userData.headGroup = headGroup;
    group.userData.headBaseY = headBaseY;
    group.userData.leftArmPivot = leftArmPivot;
    group.userData.rightArmPivot = rightArmPivot;
    group.userData.leftLegPivot = leftLegPivot;
    group.userData.rightLegPivot = rightLegPivot;
    return group;
  }

  // ---------- 2 CUTAWAY 3D WALLS + OFFICIAL GDG LOGO + WALL SHELVES & BOOKCASES ----------
  function buildCutawayWallsAndLibrary3D(THREE) {
    const RBox = THREE.RoundedBoxGeometry;
    const archGroup = new THREE.Group();
    archGroup.name = "arch_cutaway_walls";

    const wallMat = createMatteMaterial(THREE, 0xfaf7ef, { roughness: 0.86 });
    const trimDarkMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.72 });
    const oakWoodMat = createMatteMaterial(THREE, 0xdcc09b, { roughness: 0.78 });
    const creamShelfMat = createMatteMaterial(THREE, 0xffffff, { roughness: 0.76 });

    // 1. Back-Right Wall (along Z = -8.35, X from -10.9 to +9.9, height 4.15)
    const rightWall = new THREE.Mesh(new RBox(20.8, 4.15, 0.36, 3, 0.06), wallMat);
    rightWall.position.set(-0.5, 2.02, -8.35);
    archGroup.add(rightWall);

    const rightTopCap = new THREE.Mesh(new RBox(20.86, 0.11, 0.42, 2, 0.03), trimDarkMat);
    rightTopCap.position.set(-0.5, 4.12, -8.35);
    archGroup.add(rightTopCap);

    // 2. Back-Left Wall (along X = -10.75, Z from -8.35 to +8.35, height 4.15)
    const leftWall = new THREE.Mesh(new RBox(0.36, 4.15, 16.7, 3, 0.06), wallMat);
    leftWall.position.set(-10.75, 2.02, 0.0);
    archGroup.add(leftWall);

    const leftTopCap = new THREE.Mesh(new RBox(0.42, 0.11, 16.76, 2, 0.03), trimDarkMat);
    leftTopCap.position.set(-10.75, 4.12, 0.0);
    archGroup.add(leftTopCap);

    // 4-Color Google Brand Baseboard Trim along both walls!
    const googleHexes = [0x4285f4, 0xea4335, 0xf5b400, 0x34a853];
    googleHexes.forEach((hex, i) => {
      const segR = new THREE.Mesh(new RBox(5.05, 0.14, 0.08, 1, 0.02), createMatteMaterial(THREE, hex));
      segR.position.set(-8.0 + i * 5.05, 0.12, -8.14);
      archGroup.add(segR);

      const segL = new THREE.Mesh(new RBox(0.08, 0.14, 4.05, 1, 0.02), createMatteMaterial(THREE, hex));
      segL.position.set(-10.54, 0.12, -6.0 + i * 4.05);
      archGroup.add(segL);
    });

    // 3. PROMINENT OFFICIAL GDG-HUST CLUB LOGO SIGNBOARD ON BACK-RIGHT WALL!
    const logoPlaqueFrame = new THREE.Mesh(new RBox(5.3, 1.38, 0.14, 3, 0.04), trimDarkMat);
    logoPlaqueFrame.position.set(-2.5, 2.58, -8.12);
    archGroup.add(logoPlaqueFrame);

    const bannerTex = createGdgWallBannerTexture(THREE);
    const logoFace = new THREE.Mesh(
      new THREE.PlaneGeometry(5.12, 1.24),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55 })
    );
    logoFace.position.set(-2.5, 2.58, -8.04);
    archGroup.add(logoFace);

    // Secondary Framed GDG Emblem on Back-Left Wall (above HR zone)
    const leftLogoFrame = new THREE.Mesh(new RBox(0.12, 1.05, 3.2, 3, 0.04), trimDarkMat);
    leftLogoFrame.position.set(-10.52, 2.86, 3.2);
    archGroup.add(leftLogoFrame);
    const leftLogoFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.04, 0.92),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55 })
    );
    leftLogoFace.position.set(-10.45, 2.86, 3.2);
    leftLogoFace.rotation.y = Math.PI / 2;
    archGroup.add(leftLogoFace);

    // Helper: Populate a shelf plank with colorful 3D GDG books & mini plants
    function addBooksOnPlank(parent, plankLen, isAlongZ) {
      const bookColors = [0x4285f4, 0xea4335, 0xf5b400, 0x34a853, 0xfdfbf7, 0x374151];
      let cursor = -plankLen * 0.42;
      let bIdx = 0;
      while (cursor < plankLen * 0.34) {
        const bw = 0.08 + (bIdx % 3) * 0.025;
        const bh = 0.28 + (bIdx % 4) * 0.045;
        const bookMat = createMatteMaterial(THREE, bookColors[bIdx % bookColors.length], { roughness: 0.75 });
        const book = new THREE.Mesh(
          new RBox(isAlongZ ? 0.22 : bw, bh, isAlongZ ? bw : 0.22, 1, 0.012),
          bookMat
        );
        if (isAlongZ) {
          book.position.set(0.02, bh / 2 + 0.035, cursor);
        } else {
          book.position.set(cursor, bh / 2 + 0.035, 0.02);
        }
        parent.add(book);
        cursor += bw + 0.022;
        bIdx++;
      }
      // Small green plant on the end of the shelf
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.13, 12), creamShelfMat);
      const leaf = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.11, 0),
        createMatteMaterial(THREE, 0x34a853, { roughness: 0.78 })
      );
      if (isAlongZ) {
        pot.position.set(0.02, 0.10, plankLen * 0.39);
        leaf.position.set(0.02, 0.22, plankLen * 0.39);
      } else {
        pot.position.set(plankLen * 0.39, 0.10, 0.02);
        leaf.position.set(plankLen * 0.39, 0.22, 0.02);
      }
      parent.add(pot);
      parent.add(leaf);
    }

    // 4. Floating Wall Book Shelves (`kệ sách treo tường`) on Back-Right & Back-Left Walls!
    [
      { x: 8.0, y: 2.35, z: -8.02, len: 2.3, alongZ: false },
      { x: 8.0, y: 3.12, z: -8.02, len: 2.3, alongZ: false },
      { x: -10.42, y: 2.45, z: -6.1, len: 2.2, alongZ: true },
      { x: -10.42, y: 3.20, z: -6.1, len: 2.2, alongZ: true },
      { x: -10.42, y: 2.25, z: 6.3, len: 2.2, alongZ: true },
    ].forEach((sh) => {
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(sh.x, sh.y, sh.z);
      const plank = new THREE.Mesh(
        new RBox(sh.alongZ ? 0.34 : sh.len, 0.07, sh.alongZ ? sh.len : 0.34, 2, 0.02),
        oakWoodMat
      );
      shelfGroup.add(plank);
      addBooksOnPlank(shelfGroup, sh.len, sh.alongZ);
      archGroup.add(shelfGroup);
    });

    // 5. Tall Floor-Standing Club Bookcase (`tủ sách lớn`) flush against Back-Right Wall (between Logo & Kanban)
    function buildTallBookcase(x, z, alongZ) {
      const bc = new THREE.Group();
      bc.position.set(x, 0, z);
      const w = alongZ ? 0.56 : 1.75;
      const d = alongZ ? 1.75 : 0.56;
      const frame = new THREE.Mesh(new RBox(w, 2.55, d, 3, 0.05), oakWoodMat);
      frame.position.y = 1.28;
      bc.add(frame);

      const innerW = alongZ ? 0.46 : 1.56;
      const innerD = alongZ ? 1.56 : 0.46;
      const backHollow = new THREE.Mesh(new RBox(innerW, 2.32, innerD, 2, 0.02), creamShelfMat);
      backHollow.position.set(alongZ ? 0.05 : 0, 1.30, alongZ ? 0 : 0.05);
      bc.add(backHollow);

      [0.62, 1.28, 1.92].forEach((sy) => {
        const tier = new THREE.Group();
        tier.position.set(alongZ ? 0.06 : 0, sy, alongZ ? 0 : 0.06);
        const divider = new THREE.Mesh(new RBox(innerW, 0.05, innerD, 1, 0.01), oakWoodMat);
        tier.add(divider);
        addBooksOnPlank(tier, 1.45, alongZ);
        bc.add(tier);
      });
      return bc;
    }

    archGroup.add(buildTallBookcase(1.05, -7.85, false));
    archGroup.add(buildTallBookcase(-10.22, 0.25, true));

    archGroup.userData = {
      baseY: 0,
      fadeMaterials: collectFadeableMaterials(archGroup),
    };
    return archGroup;
  }

  function buildProceduralDeskPod3D(THREE, slot, person, pal, shadowTex) {
    const RBox = THREE.RoundedBoxGeometry;
    const pod = new THREE.Group();
    pod.name = `desk_${slot.code}`;
    pod.position.set(slot.x, 0, slot.z);

    // Soft Ground Contact Shadow under pod
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.125;
    shadowPlane.userData.noCastShadow = true;
    pod.add(shadowPlane);

    // 1. Interactive Elevating Floor Tile (`pad_<CODE>`)
    const padMat = createMatteMaterial(THREE, pal.padHex, { roughness: 0.8 });
    const padMesh = new THREE.Mesh(new RBox(2.08, 0.08, 2.15, 4, 0.14), padMat);
    padMesh.name = `pad_${slot.code}`;
    padMesh.position.set(0, 0.14, 0.05);
    padMesh.userData.baseY = 0.14;
    pod.add(padMesh);

    // 2. Curved Acoustic Privacy Partition (`vách ngăn uốn cong`)
    const wallMat = createMatteMaterial(THREE, pal.wallHex, { roughness: 0.85 });
    const backScreen = new THREE.Mesh(new RBox(1.74, 0.62, 0.07, 3, 0.03), wallMat);
    backScreen.position.set(0, 0.88, -0.52);
    pod.add(backScreen);

    const sideCurvedWing = new THREE.Mesh(new RBox(0.07, 0.62, 0.68, 3, 0.03), wallMat);
    sideCurvedWing.position.set(-0.84, 0.88, -0.20);
    pod.add(sideCurvedWing);

    // 3. Rounded Birch/Cream Tabletop + Tapered Wooden Legs + Drawer Pedestal
    const woodMat = createMatteMaterial(THREE, person && person.role === "admin" ? 0xebd3b0 : 0xfbf9f4, {
      roughness: 0.78,
    });
    const legWoodMat = createMatteMaterial(THREE, 0xd8be9c, { roughness: 0.8 });
    const whiteCabinetMat = createMatteMaterial(THREE, 0xffffff, { roughness: 0.76 });

    const tabletop = new THREE.Mesh(new RBox(1.66, 0.075, 0.88, 4, 0.032), woodMat);
    tabletop.position.set(0, 0.73, -0.08);
    pod.add(tabletop);

    [
      [-0.72, -0.42],
      [-0.72, 0.24],
      [0.72, -0.42],
      [0.72, 0.24],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.56, 12), legWoodMat);
      leg.position.set(lx, 0.44, lz);
      pod.add(leg);
    });

    const drawer = new THREE.Mesh(new RBox(0.44, 0.48, 0.70, 3, 0.04), whiteCabinetMat);
    drawer.position.set(0.52, 0.44, -0.08);
    pod.add(drawer);

    // 4. Ergonomic Rounded Swivel Chair
    const chairGroup = new THREE.Group();
    chairGroup.position.set(0, 0, 0.38);

    const stemMat = createMatteMaterial(THREE, 0x8b92a0, { roughness: 0.55, metalness: 0.25 });
    const cushionMat = createMatteMaterial(THREE, 0xf7f5f0, { roughness: 0.82 });
    const chairAccentMat = createMatteMaterial(THREE, pal.padHex, { roughness: 0.8 });

    const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 16), stemMat);
    chairBase.position.y = 0.19;
    chairGroup.add(chairBase);

    const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10), stemMat);
    chairStem.position.y = 0.31;
    chairGroup.add(chairStem);

    const chairSeat = new THREE.Mesh(new RBox(0.54, 0.08, 0.50, 3, 0.038), cushionMat);
    chairSeat.position.y = 0.43;
    chairGroup.add(chairSeat);

    const chairBack = new THREE.Mesh(new RBox(0.50, 0.42, 0.085, 3, 0.038), chairAccentMat);
    chairBack.position.set(0, 0.68, 0.22);
    chairBack.rotation.x = 0.1;
    chairGroup.add(chairBack);

    pod.add(chairGroup);

    // 5. Monitor + Screen (`screen_<CODE>`) + Keyboard (Active when +Vào!)
    const activeWorkGroup = new THREE.Group();
    const stand = new THREE.Mesh(new RBox(0.16, 0.20, 0.10, 2, 0.02), stemMat);
    stand.position.set(0, 0.86, -0.32);
    activeWorkGroup.add(stand);

    const bezel = new THREE.Mesh(
      new RBox(0.80, 0.46, 0.045, 3, 0.02),
      createMatteMaterial(THREE, 0x2d313b, { roughness: 0.7 })
    );
    bezel.position.set(0, 1.07, -0.30);
    activeWorkGroup.add(bezel);

    const screenMat = createMatteMaterial(THREE, pal.screenHex, {
      roughness: 0.35,
      emissive: pal.screenHex,
      emissiveIntensity: 0.55,
    });
    const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 0.39), screenMat);
    screenFace.name = `screen_${slot.code}`;
    screenFace.position.set(0, 1.07, -0.275);
    activeWorkGroup.add(screenFace);

    const kb = new THREE.Mesh(new RBox(0.42, 0.02, 0.15, 2, 0.008), whiteCabinetMat);
    kb.position.set(0, 0.78, -0.02);
    activeWorkGroup.add(kb);
    pod.add(activeWorkGroup);

    // 6. Closed Folded Laptop (`laptop_closed_<CODE>` — Shown when Rời / Offline!)
    const closedLaptop = new THREE.Mesh(
      new RBox(0.46, 0.032, 0.32, 3, 0.012),
      createMatteMaterial(THREE, 0xd5dae2, { roughness: 0.48, metalness: 0.32 })
    );
    closedLaptop.name = `laptop_closed_${slot.code}`;
    closedLaptop.position.set(0, 0.785, -0.06);
    pod.add(closedLaptop);

    // 7. Articulated Desk Lamp (`lamp_urgent_<CODE>`) + Coral-Red Sticky Notes (`sticky_urgent_<CODE>`)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-0.60, 0.77, -0.26);
    const lampMetal = createMatteMaterial(THREE, 0xf2994a, { roughness: 0.65 });
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.11, 0.03, 16), lampMetal);
    lampGroup.add(lampBase);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 10), lampMetal);
    lampArm.position.set(0.03, 0.19, 0.02);
    lampArm.rotation.z = -0.22;
    lampGroup.add(lampArm);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 16, 1, true), lampMetal);
    lampShade.position.set(0.11, 0.36, 0.06);
    lampShade.rotation.z = -0.65;
    lampGroup.add(lampShade);

    const bulbMat = createMatteMaterial(THREE, 0xfff3c4, {
      roughness: 0.3,
      emissive: 0xffa726,
      emissiveIntensity: 0,
    });
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), bulbMat);
    lampBulb.name = `lamp_urgent_${slot.code}`;
    lampBulb.position.set(0.12, 0.32, 0.06);
    lampGroup.add(lampBulb);
    pod.add(lampGroup);

    const stickyGroup = new THREE.Group();
    stickyGroup.name = `sticky_urgent_${slot.code}`;
    const redNoteMat = createMatteMaterial(THREE, 0xff5a52, {
      roughness: 0.72,
      emissive: 0xff3b30,
      emissiveIntensity: 0.22,
    });
    const s1 = new THREE.Mesh(new RBox(0.11, 0.11, 0.012, 1, 0.004), redNoteMat);
    s1.position.set(0.32, 0.96, -0.27);
    s1.rotation.z = -0.12;
    stickyGroup.add(s1);
    const s2 = new THREE.Mesh(new RBox(0.11, 0.015, 0.11, 1, 0.004), redNoteMat);
    s2.position.set(-0.34, 0.778, 0.12);
    s2.rotation.y = 0.25;
    stickyGroup.add(s2);
    const s3 = new THREE.Mesh(new RBox(0.10, 0.015, 0.10, 1, 0.004), redNoteMat);
    s3.position.set(-0.20, 0.778, 0.16);
    s3.rotation.y = -0.18;
    stickyGroup.add(s3);
    pod.add(stickyGroup);

    // 8. Cozy GDG Mug & Mini Succulent on Right Corner
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.05, 0.11, 14),
      createMatteMaterial(THREE, pal.sweaterHex, { roughness: 0.7 })
    );
    mug.position.set(0.58, 0.82, 0.08);
    pod.add(mug);

    const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.10, 14), whiteCabinetMat);
    miniPot.position.set(0.62, 0.82, -0.26);
    pod.add(miniPot);
    const succulent = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.075, 0),
      createMatteMaterial(THREE, 0x6fcf97, { roughness: 0.8 })
    );
    succulent.position.set(0.62, 0.90, -0.26);
    pod.add(succulent);

    // 9. GDG-Shirt Stylized 3D Character (`member_<CODE>`)
    const charGroup = buildGdgCharacter3D(THREE, person, pal, "seated");
    charGroup.name = `member_${slot.code}`;
    pod.add(charGroup);

    pod.userData = {
      code: slot.code,
      person,
      padMesh,
      chairGroup,
      activeWorkGroup,
      screenMat,
      closedLaptop,
      bulbMat,
      stickyGroup,
      charGroup,
      baseY: 0,
      fadeMaterials: collectFadeableMaterials(pod),
    };

    return pod;
  }

  // Build the 5 Functional 3D Props (Wall-Mounted Kanban/Notice Board, Wall Event Schedule, Corner Vault, Book/KeepTrack Cabinet, PR Lounge + Club Cat)
  function buildProceduralProps3D(THREE, shadowTex) {
    const RBox = THREE.RoundedBoxGeometry;
    const darkFrame = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.72 });
    const map = {};

    PERIMETER_PROPS.forEach((p) => {
      const g = new THREE.Group();
      g.name = p.meshName;
      g.position.set(p.x, 0, p.z);

      if (p.id === "vault") {
        // Corner Safe Vault + Golden Wheel + Club Trophy
        const safe = new THREE.Mesh(
          new RBox(1.55, 1.65, 1.35, 4, 0.12),
          createMatteMaterial(THREE, 0xc9dcd3, { roughness: 0.76 })
        );
        safe.position.y = 0.85;
        g.add(safe);
        const door = new THREE.Mesh(
          new RBox(1.22, 1.32, 0.10, 3, 0.06),
          createMatteMaterial(THREE, 0xe2eee8, { roughness: 0.72 })
        );
        door.position.set(0, 0.85, 0.66);
        g.add(door);
        const wheel = new THREE.Mesh(
          new THREE.TorusGeometry(0.22, 0.04, 10, 22),
          createMatteMaterial(THREE, 0xf2c94c, { roughness: 0.5, metalness: 0.3 })
        );
        wheel.position.set(0, 0.85, 0.74);
        g.add(wheel);
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.10, 0.34, 16),
          createMatteMaterial(THREE, 0xf5ca4e, { roughness: 0.45, metalness: 0.35 })
        );
        cup.position.set(0, 1.85, 0);
        g.add(cup);
      } else if (p.id === "roadmap") {
        // WALL-MOUNTED EVENT SCHEDULE & NOTICE BOARD ON BACK-LEFT WALL!
        const frame = new THREE.Mesh(new RBox(0.16, 1.85, 3.15, 3, 0.05), darkFrame);
        frame.position.set(-0.55, 2.25, 0);
        g.add(frame);

        const board = new THREE.Mesh(
          new RBox(0.12, 1.72, 3.00, 2, 0.03),
          createMatteMaterial(THREE, 0xfffdf8, { roughness: 0.7 })
        );
        board.position.set(-0.50, 2.25, 0);
        g.add(board);

        const headTex = createWallBoardHeaderTexture(
          THREE,
          "LỊCH SỰ KIỆN GEN 6",
          "TIMELINE 12 MỐC CHƯƠNG TRÌNH CLB",
          "#FFF8DD",
          "#F5B400"
        );
        const headStrip = new THREE.Mesh(
          new THREE.PlaneGeometry(2.85, 0.44),
          new THREE.MeshStandardMaterial({ map: headTex, roughness: 0.6 })
        );
        headStrip.position.set(-0.43, 2.82, 0);
        headStrip.rotation.y = Math.PI / 2;
        g.add(headStrip);

        [
          [-0.85, 2.35, 0x4285f4, 1.05],
          [-0.15, 2.02, 0xea4335, 1.25],
          [0.55, 1.68, 0x34a853, 1.10],
        ].forEach(([bz, by, col, len]) => {
          const bar = new THREE.Mesh(new RBox(0.06, 0.20, len, 2, 0.02), createMatteMaterial(THREE, col));
          bar.position.set(-0.43, by, bz);
          g.add(bar);
        });
      } else if (p.id === "keeptrack") {
        // Mint Pastel Filing & Binder Cabinet against Back-Left Wall + Potted Monstera
        const cab = new THREE.Mesh(
          new RBox(1.15, 1.62, 1.85, 4, 0.10),
          createMatteMaterial(THREE, 0xbfead3, { roughness: 0.8 })
        );
        cab.position.set(-0.35, 0.82, -0.15);
        g.add(cab);
        [0.42, 0.88, 1.32].forEach((dy) => {
          const handle = new THREE.Mesh(new RBox(0.06, 0.05, 0.46, 1, 0.01), darkFrame);
          handle.position.set(0.24, dy, -0.15);
          g.add(handle);
        });
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.22, 0.42, 16),
          createMatteMaterial(THREE, 0xfaf8f2, { roughness: 0.8 })
        );
        pot.position.set(-0.2, 0.22, 1.15);
        g.add(pot);
        const foliageMat = createMatteMaterial(THREE, 0x34a853, { roughness: 0.78 });
        [
          [-0.2, 0.72, 1.15, 0.28],
          [-0.36, 0.58, 1.28, 0.22],
          [-0.04, 0.60, 1.02, 0.22],
        ].forEach(([fx, fy, fz, r]) => {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), foliageMat);
          leaf.scale.set(1, 1.35, 0.8);
          leaf.position.set(fx, fy, fz);
          g.add(leaf);
        });
      } else if (p.id === "kanban") {
        // WALL-MOUNTED KANBAN TASK & NOTIFICATION BOARD ON BACK-RIGHT WALL!
        const frame = new THREE.Mesh(new RBox(4.25, 2.05, 0.16, 3, 0.05), darkFrame);
        frame.position.set(0, 2.28, -0.55);
        g.add(frame);

        const board = new THREE.Mesh(
          new RBox(4.08, 1.90, 0.12, 2, 0.03),
          createMatteMaterial(THREE, 0xfffdf8, { roughness: 0.74 })
        );
        board.position.set(0, 2.28, -0.50);
        g.add(board);

        const headTex = createWallBoardHeaderTexture(
          THREE,
          "BẢNG VIỆC & THÔNG BÁO CLB",
          "KANBAN 4 MÀU · BẤM ĐỂ XEM ĐẦU VIỆC ĐANG MỞ",
          "#EEF4FF",
          "#4285F4"
        );
        const headBanner = new THREE.Mesh(
          new THREE.PlaneGeometry(3.86, 0.46),
          new THREE.MeshStandardMaterial({ map: headTex, roughness: 0.6 })
        );
        headBanner.position.set(0, 2.92, -0.42);
        g.add(headBanner);

        // 4 Columns of 3D Google Sticky Task Notes pinned on the wall board
        const cols = [0xf5b400, 0x4285f4, 0xea4335, 0x34a853];
        cols.forEach((hex, idx) => {
          const cx = -1.42 + idx * 0.95;
          for (let r = 0; r < 2; r++) {
            const card = new THREE.Mesh(new RBox(0.72, 0.36, 0.05, 2, 0.015), createMatteMaterial(THREE, hex));
            card.position.set(cx, 2.32 - r * 0.50, -0.41);
            card.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.03;
            g.add(card);
          }
        });
      } else if (p.id === "pr_hub") {
        // Coral Pastel Lounge Sofa + Round Oak Coffee Table + Voxel Black Club Cat!
        const sh = new THREE.Mesh(
          new THREE.PlaneGeometry(2.8, 2.8),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
        );
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.02;
        sh.userData.noCastShadow = true;
        g.add(sh);

        const sofaMat = createMatteMaterial(THREE, 0xf7b7af, { roughness: 0.84 });
        const seat = new THREE.Mesh(new RBox(1.85, 0.36, 0.92, 4, 0.12), sofaMat);
        seat.position.set(0, 0.24, 0.35);
        g.add(seat);
        const back = new THREE.Mesh(new RBox(1.85, 0.52, 0.28, 4, 0.10), sofaMat);
        back.position.set(0, 0.54, 0.68);
        g.add(back);

        // Voxel Black Club Mascot Cat napping on the PR Sofa!
        const catBody = new THREE.Mesh(new RBox(0.32, 0.20, 0.24, 2, 0.04), darkFrame);
        catBody.position.set(0.45, 0.50, 0.34);
        g.add(catBody);
        const catHead = new THREE.Mesh(new RBox(0.22, 0.20, 0.20, 2, 0.04), darkFrame);
        catHead.position.set(0.28, 0.56, 0.34);
        g.add(catHead);

        const cTable = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 0.06, 22),
          createMatteMaterial(THREE, 0xebd3b0, { roughness: 0.78 })
        );
        cTable.position.set(0, 0.36, -0.45);
        g.add(cTable);
        const cLeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.14, 0.34, 14),
          createMatteMaterial(THREE, 0xd8be9c, { roughness: 0.8 })
        );
        cLeg.position.set(0, 0.18, -0.45);
        g.add(cLeg);
      }

      g.userData = {
        propMeta: p,
        baseY: 0,
        fadeMaterials: collectFadeableMaterials(g),
      };
      map[p.id] = g;
    });

    return map;
  }

  // ============================================================================
  // MAIN ENTRY: RENDER 3D ISOMETRIC OFFICE & SOCIAL CLUBHOUSE UI INTO #home
  // ============================================================================
  function renderVirtualOfficeSection(ctx, mountEl) {
    if (!mountEl) return;

    if (runtime.activeEngine && runtime.activeEngine.dispose) {
      runtime.activeEngine.dispose();
      runtime.activeEngine = null;
    }

    const {
      state,
      me,
      esc,
      formatShortDateVN,
      badgeClass,
      saveState,
      pushUndo,
      showToast,
      openTaskEdit,
      nudgeTaskById,
    } = ctx;

    const THREE = window.THREE;
    const gsap = window.gsap;

    function buildDeskRecords() {
      const onlineSet = getOnlineSet(me.id);
      const admins = state.people.filter((p) => p.role === "admin");
      const hr = state.people.filter((p) => p.role !== "admin" && p.team === "HR");
      const ev = state.people.filter((p) => p.role !== "admin" && p.team === "Event");
      const pr = state.people.filter((p) => p.role !== "admin" && p.team === "PR");

      const list = [];
      function pushGroup(arr, slots, zoneKey) {
        slots.forEach((slot, idx) => {
          const person = arr[idx];
          if (!person) return;
          const openTasks = getOpenTasksForPerson(state, person);
          const hasUrgent = openTasks.some(
            (t) => t.priority === "Cao" || t.status === "Bị chặn" || !t.due
          );
          list.push({
            code: slot.code,
            slot,
            zoneKey,
            pal: ZONE_PALETTES[zoneKey],
            person,
            isOnline: onlineSet.has(person.id),
            openTasks,
            hasUrgent,
          });
        });
      }
      pushGroup(admins, DESK_SLOTS.admin, "admin");
      pushGroup(hr, DESK_SLOTS.HR, "HR");
      pushGroup(ev, DESK_SLOTS.Event, "Event");
      pushGroup(pr, DESK_SLOTS.PR, "PR");
      return list;
    }

    let deskRecords = buildDeskRecords();
    const myRecord = deskRecords.find((r) => r.person.id === me.id) || deskRecords[0];

    if (runtime.focusedDeskCode) {
      const rec = deskRecords.find((r) => r.code === runtime.focusedDeskCode);
      if (!rec || !canAccessDeskData(me, rec.person)) {
        runtime.focusedDeskCode = null;
      }
    }

    mountEl.innerHTML = `
      <section class="fg-office-shell" aria-label="Văn phòng 3D Isometric GDG-HUST Operation">
        <!-- Studio Header -->
        <div class="fg-studio-header">
          <div class="fg-title-group">
            <span class="fg-pill-kicker">
              <i class="fg-live-dot"></i>GDG 3D CLUBHOUSE
            </span>
            <div>
              <h1 class="fg-heading">Văn phòng GDG-HUST · Chào ${esc(shortNameOf(me.name))}</h1>
              <p id="fg-sub-stats" class="fg-subtitle"></p>
            </div>
          </div>

          <div class="fg-header-actions">
            <button type="button" id="fg-btn-wave-all" class="fg-glass-btn" title="Vẫy tay chào cả văn phòng">
              Vẫy chào cả phòng
            </button>
            <button type="button" id="fg-btn-my-desk" class="fg-glass-btn fg-btn-accent">
              Bàn của tôi (${esc(myRecord.code)})
            </button>
          </div>
        </div>

        <!-- 3D Isometric Canvas Viewport + Overlays -->
        <div id="fg-stage-container" class="fg-stage-container">
          <div id="three-canvas-mount" class="three-canvas-mount"></div>

          <!-- Floating 5 Wall/Corner Prop Pills (Overview Mode) -->
          <div id="fg-prop-pills" class="fg-prop-pills"></div>

          <!-- Live 3D Floating Greeting Speech Bubble -->
          <div id="fg-speech-bubble" class="fg-3d-speech-bubble hidden" aria-live="polite"></div>

          <!-- Hover Frosted Glass Tooltip -->
          <div id="fg-hover-tooltip" class="fg-hover-tooltip hidden" role="tooltip"></div>

          <!-- Right Frosted Glass Panel (Desk Focus / Social Visit & Greet / Wall Board Drawer) -->
          <aside id="fg-focus-panel" class="fg-focus-panel hidden" aria-live="polite"></aside>

          <!-- Subtle Bottom-Left Hint -->
          <div id="fg-camera-hint" class="fg-camera-hint">
            Bấm sàn hoặc bàn đồng đội để đi bộ sang thăm & chào hỏi · Bấm bảng trên tường để mở lịch/việc
          </div>
        </div>

        <!-- Bottom 12-Desk Quick Bar -->
        <div id="fg-bottom-dock" class="fg-bottom-dock" aria-label="Thanh chọn nhanh 12 bàn làm việc"></div>
      </section>
    `;

    const stageContainer = document.getElementById("fg-stage-container");
    const canvasMount = document.getElementById("three-canvas-mount");
    const propPillsEl = document.getElementById("fg-prop-pills");
    const speechBubbleEl = document.getElementById("fg-speech-bubble");
    const tooltipEl = document.getElementById("fg-hover-tooltip");
    const focusPanelEl = document.getElementById("fg-focus-panel");
    const bottomDockEl = document.getElementById("fg-bottom-dock");
    const btnMyDesk = document.getElementById("fg-btn-my-desk");
    const btnWaveAll = document.getElementById("fg-btn-wave-all");
    const subStatsEl = document.getElementById("fg-sub-stats");
    const cameraHintEl = document.getElementById("fg-camera-hint");

    // ---------- Initialize Three.js Orthographic Isometric Studio ----------
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f5f0);
    scene.fog = new THREE.Fog(0xf7f5f0, 42, 78);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    canvasMount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ("environmentIntensity" in scene) scene.environmentIntensity = 0.36;

    const hemiLight = new THREE.HemisphereLight(0xfffdf9, 0xe6dfd1, 0.94);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.32);
    dirLight.position.set(16, 23, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 58;
    const dCam = 15.8;
    dirLight.shadow.camera.left = -dCam;
    dirLight.shadow.camera.right = dCam;
    dirLight.shadow.camera.top = dCam;
    dirLight.shadow.camera.bottom = -dCam;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.radius = 3.5;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.38);
    rimLight.position.set(-14, 12, -12);
    scene.add(rimLight);

    // Orthographic Isometric Camera framing the 2 Cutaway Walls + 4 Islands + 12 Desks
    const BASE_FRUSTUM = 18.0;
    const OVERVIEW_POS = new THREE.Vector3(18.2, 17.2, 18.2);
    const OVERVIEW_TARGET = new THREE.Vector3(-0.9, 1.18, -0.45);

    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, -35, 95);
    camera.position.copy(OVERVIEW_POS);
    camera.lookAt(OVERVIEW_TARGET);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.copy(OVERVIEW_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.55;
    controls.panSpeed = 0.6;
    controls.minZoom = 0.76;
    controls.maxZoom = 3.4;
    controls.minPolarAngle = 0.56;
    controls.maxPolarAngle = 1.04;
    controls.minAzimuthAngle = Math.PI / 4 - 0.52;
    controls.maxAzimuthAngle = Math.PI / 4 + 0.52;
    controls.update();

    function updateCameraFrustum() {
      const rect = canvasMount.getBoundingClientRect();
      const w = Math.max(300, rect.width || 960);
      const h = Math.max(320, rect.height || 560);
      const aspect = w / h;
      const frustumH = aspect < 1.15 ? BASE_FRUSTUM / Math.max(0.68, aspect * 0.85) : BASE_FRUSTUM;
      camera.left = (-frustumH * aspect) / 2;
      camera.right = (frustumH * aspect) / 2;
      camera.top = frustumH / 2;
      camera.bottom = -frustumH / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    updateCameraFrustum();

    // ---------- Build Studio Plinth, 2 Cutaway Walls + GDG Logo + Shelves, 4 Islands, 12 Desks & Roaming Avatar ----------
    const shadowTex = createContactShadowTexture(THREE);
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    const studioPlinth = new THREE.Mesh(
      new THREE.RoundedBoxGeometry(21.8, 0.24, 17.2, 4, 0.24),
      createMatteMaterial(THREE, 0xf2eee5, { roughness: 0.9 })
    );
    studioPlinth.name = "studio_floor";
    studioPlinth.position.set(-0.6, -0.12, 0.0);
    studioPlinth.receiveShadow = true;
    worldRoot.add(studioPlinth);

    // 2 Cutaway Walls + Official GDG-HUST Wall Logo + Floating Shelves + Tall Bookcases!
    const archBackdropGroup = buildCutawayWallsAndLibrary3D(THREE);
    worldRoot.add(archBackdropGroup);

    const zoneMeshes = {};
    ZONE_ISLANDS_LAYOUT.forEach((z) => {
      const pal = ZONE_PALETTES[z.key];
      const island = new THREE.Mesh(
        new THREE.RoundedBoxGeometry(z.w, 0.12, z.d, 4, 0.22),
        createMatteMaterial(THREE, pal.islandHex, { roughness: 0.82 })
      );
      island.name = z.meshName;
      island.position.set(z.x, 0.06, z.z);
      island.receiveShadow = true;
      island.castShadow = true;
      island.userData = {
        baseY: 0.06,
        fadeMaterials: collectFadeableMaterials(island),
      };
      worldRoot.add(island);
      zoneMeshes[z.key] = island;
    });

    const deskPodMap = {};
    deskRecords.forEach((rec) => {
      const pod = buildProceduralDeskPod3D(THREE, rec.slot, rec.person, rec.pal, shadowTex);
      worldRoot.add(pod);
      deskPodMap[rec.code] = pod;
    });

    const propGroupMap = buildProceduralProps3D(THREE, shadowTex);
    Object.values(propGroupMap).forEach((pg) => worldRoot.add(pg));

    // ---------- Live Roaming 3D Avatar (`meRoamer`) for Walking & Social Visiting! ----------
    const meRoamer = buildGdgCharacter3D(THREE, me, myRecord.pal, "roaming");
    meRoamer.name = "roamer_me";
    const homeRoamSpot = {
      x: myRecord.slot.x - 1.16,
      z: myRecord.slot.z + 0.85,
    };
    meRoamer.position.set(homeRoamSpot.x, 0.12, homeRoamSpot.z);
    meRoamer.userData.baseY = 0.12;
    meRoamer.userData.isWalking = false;
    meRoamer.userData.fadeMaterials = collectFadeableMaterials(meRoamer);
    worldRoot.add(meRoamer);

    function waveCharacter3D(charObj) {
      if (!charObj || !charObj.userData) return;
      const rArm = charObj.userData.rightArmPivot;
      if (rArm) {
        gsap.killTweensOf(rArm.rotation);
        gsap
          .timeline()
          .to(rArm.rotation, { x: -2.55, z: -0.35, duration: 0.18, ease: "power2.out" })
          .to(rArm.rotation, { z: 0.35, duration: 0.14, yoyo: true, repeat: 3, ease: "sine.inOut" })
          .to(rArm.rotation, {
            x: charObj === meRoamer ? 0 : 1.05,
            z: charObj === meRoamer ? 0 : 0.14,
            duration: 0.24,
            ease: "power2.inOut",
          });
      }
      gsap.fromTo(
        charObj.position,
        { y: charObj.userData.baseY || 0 },
        { y: (charObj.userData.baseY || 0) + 0.22, duration: 0.16, yoyo: true, repeat: 1, ease: "power2.out" }
      );
    }

    function walkMeToSpot(tx, tz, faceTargetX, faceTargetZ, onArrive) {
      const clampedX = Math.max(-9.2, Math.min(8.4, tx));
      const clampedZ = Math.max(-6.8, Math.min(6.8, tz));
      const dx = clampedX - meRoamer.position.x;
      const dz = clampedZ - meRoamer.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.08) {
        // Character front is -Z, so yaw = atan2(-dx, -dz)
        meRoamer.rotation.y = Math.atan2(-dx, -dz);
      }

      gsap.killTweensOf(meRoamer.position);
      meRoamer.userData.isWalking = true;
      const walkDur = Math.min(1.35, Math.max(0.28, dist * 0.12));

      gsap.to(meRoamer.position, {
        x: clampedX,
        z: clampedZ,
        duration: walkDur,
        ease: "power2.inOut",
        onComplete: () => {
          meRoamer.userData.isWalking = false;
          if (meRoamer.userData.leftLegPivot) meRoamer.userData.leftLegPivot.rotation.x = 0;
          if (meRoamer.userData.rightLegPivot) meRoamer.userData.rightLegPivot.rotation.x = 0;
          if (meRoamer.userData.leftArmPivot) meRoamer.userData.leftArmPivot.rotation.x = 0;
          if (meRoamer.userData.rightArmPivot) meRoamer.userData.rightArmPivot.rotation.x = 0;

          if (faceTargetX != null && faceTargetZ != null) {
            const fdx = faceTargetX - clampedX;
            const fdz = faceTargetZ - clampedZ;
            if (Math.hypot(fdx, fdz) > 0.05) {
              meRoamer.rotation.y = Math.atan2(-fdx, -fdz);
            }
          }
          if (onArrive) onArrive();
        },
      });
    }

    function show3DSpeechBubble(worldX, worldY, worldZ, senderName, message) {
      runtime.activeSpeech = {
        x: worldX,
        y: worldY,
        z: worldZ,
        senderName,
        message,
        expiresAt: Date.now() + 5200,
      };
      speechBubbleEl.innerHTML = `
        <span class="fg-speech-author">${esc(senderName)}:</span>
        <span class="fg-speech-msg">${esc(message)}</span>
      `;
      speechBubbleEl.classList.remove("hidden");
      gsap.fromTo(
        speechBubbleEl,
        { scale: 0.72, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.26, ease: "back.out(1.7)" }
      );
      updateSpeechBubblePosition();
    }

    function sendGreetingToColleague(rec, preset) {
      if (!rec || !rec.person) return;
      const visitX = rec.slot.x - 1.14;
      const visitZ = rec.slot.z + 0.74;

      const triggerGreet = () => {
        waveCharacter3D(meRoamer);
        const targetPod = deskPodMap[rec.code];
        if (rec.isOnline && targetPod && targetPod.userData && targetPod.userData.charGroup) {
          setTimeout(() => waveCharacter3D(targetPod.userData.charGroup), 180);
        }
        show3DSpeechBubble(rec.slot.x, 1.95, rec.slot.z, shortNameOf(me.name), preset.text);

        // Push a friendly in-app greeting notification for that teammate!
        if (!Array.isArray(state.notifications)) state.notifications = [];
        state.notifications.unshift({
          id: "greet-" + Date.now(),
          recipientId: rec.person.id,
          recipientEmail: "",
          message: `[Chào hỏi 3D Office] ${shortNameOf(me.name)} ghé bàn ${rec.code}: "${preset.text}"`,
          emailSentVia: "Văn phòng 3D",
          read: false,
          createdAt: new Date().toISOString(),
        });
        saveState(`Đã vẫy tay chào ${shortNameOf(rec.person.name)}!`);
      };

      if (runtime.focusedDeskCode) {
        triggerGreet();
      } else {
        walkMeToSpot(visitX, visitZ, rec.slot.x, rec.slot.z, triggerGreet);
      }
    }

    // ---------- Optional Blender .glb AssetManager Binding ----------
    const assetManager = new StudioAssetManager(THREE);

    function applyGlbSceneOverrides(gltfScene) {
      gltfScene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material && obj.material.roughness !== undefined) {
            obj.material.roughness = Math.max(0.65, obj.material.roughness);
          }
        }
      });

      deskRecords.forEach((rec) => {
        const customDesk = gltfScene.getObjectByName(`desk_${rec.code}`);
        if (customDesk && deskPodMap[rec.code]) {
          const oldPod = deskPodMap[rec.code];
          customDesk.position.copy(oldPod.position);
          worldRoot.remove(oldPod);
          const padMesh = customDesk.getObjectByName(`pad_${rec.code}`) || customDesk;
          if (padMesh.userData.baseY == null) padMesh.userData.baseY = padMesh.position.y;
          const charGroup = customDesk.getObjectByName(`member_${rec.code}`);
          const closedLaptop = customDesk.getObjectByName(`laptop_closed_${rec.code}`);
          const screenObj = customDesk.getObjectByName(`screen_${rec.code}`);
          const lampObj = customDesk.getObjectByName(`lamp_urgent_${rec.code}`);
          const stickyGroup = customDesk.getObjectByName(`sticky_urgent_${rec.code}`);

          customDesk.userData = {
            code: rec.code,
            person: rec.person,
            padMesh,
            chairGroup: null,
            activeWorkGroup: screenObj || null,
            screenMat: screenObj && screenObj.material ? screenObj.material : null,
            closedLaptop: closedLaptop || null,
            bulbMat: lampObj && lampObj.material ? lampObj.material : null,
            stickyGroup: stickyGroup || null,
            charGroup: charGroup || null,
            baseY: customDesk.position.y,
            fadeMaterials: collectFadeableMaterials(customDesk),
          };
          worldRoot.add(customDesk);
          deskPodMap[rec.code] = customDesk;
        }
      });

      PERIMETER_PROPS.forEach((p) => {
        const customProp = gltfScene.getObjectByName(p.meshName);
        if (customProp && propGroupMap[p.id]) {
          const oldP = propGroupMap[p.id];
          customProp.position.copy(oldP.position);
          worldRoot.remove(oldP);
          customProp.userData = {
            propMeta: p,
            baseY: customProp.position.y,
            fadeMaterials: collectFadeableMaterials(customProp),
          };
          worldRoot.add(customProp);
          propGroupMap[p.id] = customProp;
        }
      });

      syncAll3DDataStates();
    }

    assetManager.fetchManifest().then((manifest) => {
      if (manifest && manifest.sceneGlb) {
        assetManager
          .loadGlbUrl(manifest.sceneGlb)
          .then((gltf) => {
            if (gltf && gltf.scene) applyGlbSceneOverrides(gltf.scene);
          })
          .catch(() => {});
      }
    });

    stageContainer.addEventListener("dragover", (e) => e.preventDefault());
    stageContainer.addEventListener("drop", (e) => {
      e.preventDefault();
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file || !file.name.toLowerCase().endsWith(".glb")) return;
      const reader = new FileReader();
      reader.onload = () => {
        assetManager
          .parseGlbBuffer(reader.result)
          .then((gltf) => {
            if (gltf && gltf.scene) {
              runtime.customGlbName = file.name;
              applyGlbSceneOverrides(gltf.scene);
              showToast(`Đã nạp mô hình 3D Blender: ${file.name}`);
            }
          })
          .catch(() => showToast("Không đọc được file .glb này"));
      };
      reader.readAsArrayBuffer(file);
    });

    // ---------- Sync Real App Data -> 3D Desk Objects ----------
    function syncAll3DDataStates() {
      deskRecords = buildDeskRecords();
      const onlineCount = deskRecords.filter((d) => d.isOnline).length;
      const emptyCount = deskRecords.length - onlineCount;
      const meRecNow = deskRecords.find((d) => d.person.id === me.id);
      if (meRoamer && !runtime.focusedDeskCode) {
        meRoamer.visible = meRecNow ? meRecNow.isOnline : true;
      }

      if (subStatsEl) {
        subStatsEl.innerHTML =
          me.role === "admin"
            ? `<strong>${onlineCount}</strong> đang ngồi bàn · <strong>${emptyCount}</strong> bàn trống · Bấm bàn bất kỳ để điều phối hoặc đi bộ sang chào hỏi.`
            : `<strong>${onlineCount}</strong> đang online · Bấm bàn đồng đội để đi bộ sang thăm & chào hỏi · Dữ liệu riêng được bảo mật (${esc(myRecord.code)}).`;
      }

      deskRecords.forEach((rec) => {
        const pod = deskPodMap[rec.code];
        if (!pod || !pod.userData) return;
        const ud = pod.userData;

        if (ud.charGroup) ud.charGroup.visible = rec.isOnline;
        if (ud.activeWorkGroup) ud.activeWorkGroup.visible = rec.isOnline;
        if (ud.closedLaptop) ud.closedLaptop.visible = !rec.isOnline;
        if (ud.chairGroup) {
          ud.chairGroup.rotation.y = rec.isOnline ? 0 : 0.32;
          ud.chairGroup.position.z = rec.isOnline ? 0.38 : 0.28;
        }
        if (ud.screenMat) {
          ud.screenMat.color.setHex(rec.isOnline ? rec.pal.screenHex : 0x353a46);
          ud.screenMat.emissive.setHex(rec.isOnline ? rec.pal.screenHex : 0x000000);
          ud.screenMat.emissiveIntensity = rec.isOnline ? 0.58 : 0;
        }

        const showUrgentVisual = rec.hasUrgent && canAccessDeskData(me, rec.person);
        if (ud.stickyGroup) ud.stickyGroup.visible = showUrgentVisual;
        if (ud.bulbMat) {
          ud.bulbMat.emissiveIntensity = showUrgentVisual ? 1.25 : 0;
          ud.bulbMat.color.setHex(showUrgentVisual ? 0xffe082 : 0xf4efe6);
        }
      });

      renderBottomDock();
      renderPerimeterPropPills();
      if (runtime.focusedDeskCode || runtime.visitingDeskCode || runtime.activePropId) {
        renderFrostedSidePanel(false);
      }
    }

    // ---------- 3-BEAT GSAP ISOLATION, SOCIAL VISIT & CAMERA TRANSITIONS ----------
    function animateGroupVisibility(obj3D, show, duration) {
      if (!obj3D || !obj3D.userData) return;
      const mats = obj3D.userData.fadeMaterials || [];
      const baseY = obj3D.userData.baseY || 0;
      const dur = duration || 0.72;

      gsap.killTweensOf(obj3D.position);
      mats.forEach((m) => gsap.killTweensOf(m));

      if (show) {
        obj3D.visible = true;
        gsap.to(obj3D.position, { y: baseY, duration: dur, ease: "power2.out" });
        mats.forEach((m) => {
          const meta = m.userData || { origTransparent: false, origDepthWrite: true, origOpacity: 1 };
          m.transparent = true;
          gsap.to(m, {
            opacity: meta.origOpacity,
            duration: dur,
            ease: "power2.out",
            onComplete: () => {
              m.transparent = meta.origTransparent;
              m.depthWrite = meta.origDepthWrite;
              m.needsUpdate = true;
            },
          });
        });
      } else {
        mats.forEach((m) => {
          m.transparent = true;
          m.depthWrite = false;
          m.needsUpdate = true;
          gsap.to(m, {
            opacity: 0,
            duration: dur * 0.85,
            ease: "power2.inOut",
          });
        });
        gsap.to(obj3D.position, {
          y: baseY - 0.24,
          duration: dur,
          ease: "power2.inOut",
          onComplete: () => {
            if (runtime.focusedDeskCode && obj3D.name !== `desk_${runtime.focusedDeskCode}`) {
              obj3D.visible = false;
            }
          },
        });
      }
    }

    // Social Visit Mode: Regular member clicks a colleague's desk -> walks over, waves & opens Greeting + Shared Team Tasks panel (Private tasks stay strictly hidden!)
    function visitColleagueDesk(code) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      if (runtime.focusedDeskCode) {
        runtime.focusedDeskCode = null;
        animateGroupVisibility(archBackdropGroup, true, 0.65);
        Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, true, 0.65));
        Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, true, 0.65));
        Object.values(deskPodMap).forEach((dp) => animateGroupVisibility(dp, true, 0.65));
        animateGroupVisibility(meRoamer, true, 0.65);
      }

      runtime.activePropId = null;
      runtime.visitingDeskCode = code;
      propPillsEl.classList.remove("is-faded");
      cameraHintEl.textContent = `Đang ghé thăm bàn ${rec.code} của ${shortNameOf(rec.person.name)} · Chọn lời chào bên phải hoặc bấm Esc để quay lại`;

      // Walk `meRoamer` right up next to colleague's desk & wave!
      const visitX = rec.slot.x - 1.14;
      const visitZ = rec.slot.z + 0.74;
      walkMeToSpot(visitX, visitZ, rec.slot.x, rec.slot.z, () => {
        waveCharacter3D(meRoamer);
        const pod = deskPodMap[code];
        if (rec.isOnline && pod && pod.userData && pod.userData.charGroup) {
          setTimeout(() => waveCharacter3D(pod.userData.charGroup), 180);
        }
        show3DSpeechBubble(
          rec.slot.x,
          1.95,
          rec.slot.z,
          shortNameOf(me.name),
          `Chào ${shortNameOf(rec.person.name)} nhé!`
        );
      });

      // Gentle camera pan keeping the miniature 3D office & walls visible!
      const isNarrow = stageContainer.clientWidth < 860;
      const targetX = rec.slot.x + (isNarrow ? 0 : 1.2);
      const targetZ = rec.slot.z + (isNarrow ? 0 : -1.0);
      const nextCamPos = new THREE.Vector3(targetX, 0.55, targetZ).add(new THREE.Vector3(16.2, 14.8, 16.2));

      gsap.to(controls.target, {
        x: targetX,
        y: 0.6,
        z: targetZ,
        duration: 0.95,
        ease: "power3.out",
        onUpdate: () => controls.update(),
      });
      gsap.to(camera.position, {
        x: nextCamPos.x,
        y: nextCamPos.y,
        z: nextCamPos.z,
        duration: 0.95,
        ease: "power3.out",
      });
      gsap.to(camera, {
        zoom: isNarrow ? 1.28 : 1.52,
        duration: 0.95,
        ease: "power3.out",
        onUpdate: () => camera.updateProjectionMatrix(),
      });

      renderBottomDock();
      renderFrostedSidePanel(true);
    }

    function handleSelectDesk(code, instant) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      // Regular member clicking another colleague's desk -> Social Visit & Greeting Mode (Strict Privacy!)
      if (!canAccessDeskData(me, rec.person)) {
        visitColleagueDesk(code);
        return;
      }

      // Admin clicking a colleague's desk in Overview Mode -> Also walk `meRoamer` toward their desk first, then enter 3-beat Focus Mode!
      if (!instant && rec.person.id !== me.id) {
        meRoamer.position.set(rec.slot.x - 1.14, 0.12, rec.slot.z + 0.74);
      }

      runtime.activePropId = null;
      runtime.visitingDeskCode = null;
      runtime.focusedDeskCode = code;
      propPillsEl.classList.add("is-faded");
      cameraHintEl.textContent = "Chế độ Cận cảnh Bàn 3D · Nhấn Esc hoặc '← Về toàn cảnh Office' để quay lại";

      const selectedPod = deskPodMap[code];

      if (selectedPod && selectedPod.userData.padMesh && !instant) {
        const pm = selectedPod.userData.padMesh;
        gsap.killTweensOf(pm.position);
        gsap
          .timeline()
          .to(pm.position, { y: pm.userData.baseY - 0.035, duration: 0.09, ease: "power1.in" })
          .to(pm.position, { y: pm.userData.baseY + 0.10, duration: 0.18, ease: "power2.out" })
          .to(pm.position, { y: pm.userData.baseY, duration: 0.24, ease: "power2.inOut" });
      }

      const dur = instant ? 0.01 : 0.72;
      animateGroupVisibility(archBackdropGroup, false, dur);
      animateGroupVisibility(meRoamer, false, dur);
      Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, false, dur));
      Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, false, dur));
      Object.keys(deskPodMap).forEach((k) => {
        animateGroupVisibility(deskPodMap[k], k === code, dur);
      });

      const isNarrow = stageContainer.clientWidth < 860;
      const panOffsetX = isNarrow ? 0 : 0.85;
      const panOffsetZ = isNarrow ? 0 : -0.85;
      const targetX = rec.slot.x + panOffsetX;
      const targetZ = rec.slot.z + panOffsetZ;
      const targetZoom = isNarrow ? 2.15 : 2.85;

      const camOffset = new THREE.Vector3(11.5, 10.2, 11.5);
      const nextCamPos = new THREE.Vector3(targetX, 0.55, targetZ).add(camOffset);

      gsap.killTweensOf(camera);
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(controls.target);

      gsap.to(controls.target, {
        x: targetX,
        y: 0.62,
        z: targetZ,
        duration: instant ? 0.05 : 1.1,
        ease: "power3.inOut",
        onUpdate: () => controls.update(),
      });

      gsap.to(camera.position, {
        x: nextCamPos.x,
        y: nextCamPos.y,
        z: nextCamPos.z,
        duration: instant ? 0.05 : 1.1,
        ease: "power3.inOut",
      });

      gsap.to(camera, {
        zoom: targetZoom,
        duration: instant ? 0.05 : 1.1,
        ease: "power3.inOut",
        onUpdate: () => camera.updateProjectionMatrix(),
      });

      renderBottomDock();
      renderFrostedSidePanel(true);
    }

    function returnToOverview() {
      runtime.focusedDeskCode = null;
      runtime.visitingDeskCode = null;
      runtime.activePropId = null;
      propPillsEl.classList.remove("is-faded");
      focusPanelEl.classList.add("hidden");
      cameraHintEl.textContent =
        "Bấm sàn hoặc bàn đồng đội để đi bộ sang thăm & chào hỏi · Bấm bảng trên tường để mở lịch/việc";

      animateGroupVisibility(archBackdropGroup, true, 0.82);
      animateGroupVisibility(meRoamer, true, 0.82);
      Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, true, 0.82));
      Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, true, 0.82));
      Object.values(deskPodMap).forEach((dp) => animateGroupVisibility(dp, true, 0.82));

      gsap.killTweensOf(camera);
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(controls.target);

      gsap.to(controls.target, {
        x: OVERVIEW_TARGET.x,
        y: OVERVIEW_TARGET.y,
        z: OVERVIEW_TARGET.z,
        duration: 1.05,
        ease: "power3.inOut",
        onUpdate: () => controls.update(),
      });

      gsap.to(camera.position, {
        x: OVERVIEW_POS.x,
        y: OVERVIEW_POS.y,
        z: OVERVIEW_POS.z,
        duration: 1.05,
        ease: "power3.inOut",
      });

      gsap.to(camera, {
        zoom: 1,
        duration: 1.05,
        ease: "power3.inOut",
        onUpdate: () => camera.updateProjectionMatrix(),
      });

      renderBottomDock();
      renderPerimeterPropPills();
    }

    function openPerimeterPropDrawer(propId) {
      if (!canAccessPropData(me, propId)) {
        const lockMessages = {
          vault: "Chỉ Trưởng ban (Admin) mới có quyền mở Két Phân Quyền & Dữ liệu Thành viên",
          keeptrack: "Bảo mật nhân sự: Tủ KeepTrack 117 TV chỉ dành cho Admin và thành viên mảng HR",
          pr_hub: "Bảo mật đối tác: Hồ sơ BGK & Biên bản họp chỉ dành cho Admin và thành viên mảng PR",
        };
        showToast(lockMessages[propId] || "Bạn không có quyền truy cập mục này");
        return;
      }

      if (runtime.focusedDeskCode) {
        runtime.focusedDeskCode = null;
        animateGroupVisibility(archBackdropGroup, true, 0.65);
        animateGroupVisibility(meRoamer, true, 0.65);
        Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, true, 0.65));
        Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, true, 0.65));
        Object.values(deskPodMap).forEach((dp) => animateGroupVisibility(dp, true, 0.65));
      }

      runtime.visitingDeskCode = null;
      runtime.activePropId = propId;
      propPillsEl.classList.remove("is-faded");

      const propMeta = PERIMETER_PROPS.find((p) => p.id === propId);
      if (propMeta) {
        // Walk `meRoamer` toward the wall board / prop too!
        walkMeToSpot(propMeta.x * 0.72, propMeta.z * 0.72, propMeta.x, propMeta.z);

        gsap.to(controls.target, {
          x: propMeta.x * 0.42,
          y: 0.9,
          z: propMeta.z * 0.42,
          duration: 0.9,
          ease: "power3.out",
          onUpdate: () => controls.update(),
        });
        gsap.to(camera, {
          zoom: 1.34,
          duration: 0.9,
          ease: "power3.out",
          onUpdate: () => camera.updateProjectionMatrix(),
        });
      }

      renderPerimeterPropPills();
      renderBottomDock();
      renderFrostedSidePanel(true);
    }

    // ---------- Render Right Side Panel (Desk Focus OR Social Visit & Greet OR Wall Prop Drawer) ----------
    function renderFrostedSidePanel(animateIn) {
      if (!runtime.focusedDeskCode && !runtime.visitingDeskCode && !runtime.activePropId) {
        focusPanelEl.classList.add("hidden");
        return;
      }
      focusPanelEl.classList.remove("hidden");
      if (animateIn) {
        gsap.fromTo(
          focusPanelEl,
          { opacity: 0, x: 24 },
          { opacity: 1, x: 0, duration: 0.42, ease: "power3.out" }
        );
      }

      // CASE A1: SOCIAL VISIT & GREETING MODE (Regular member visiting a colleague — Private data strictly hidden!)
      if (runtime.visitingDeskCode) {
        const rec = deskRecords.find((r) => r.code === runtime.visitingDeskCode);
        if (!rec) {
          focusPanelEl.classList.add("hidden");
          return;
        }
        const target = rec.person;
        const sameDeptSharedTasks =
          target.role !== "admin" && target.team === me.team
            ? state.tasks.filter(
                (t) =>
                  t.team === me.team &&
                  t.audience === "team" &&
                  t.status !== "Hoàn thành" &&
                  t.status !== "Hủy"
              )
            : [];

        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <span class="fg-presence-switch ${rec.isOnline ? "is-on" : ""}" style="cursor:default;">
              <i style="background:${rec.isOnline ? "#2E9E62" : "#94A3B8"};"></i>
              <span>${rec.isOnline ? "Đang ngồi bàn" : "Đang rời bàn"}</span>
            </span>
          </div>

          <div class="fg-person-card">
            <div class="fg-person-avatar">
              ${renderPixelCharacterSvg(target, 48)}
            </div>
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="fg-zone-chip" style="background:${rec.pal.cssChipBg};">
                  <i style="background:${rec.pal.cssDot};"></i>${esc(rec.code)} · ${esc(rec.pal.title)}
                </span>
              </div>
              <h2 class="fg-person-name">${esc(target.name)}</h2>
              <div class="fg-person-mail">Đang ghé thăm góc làm việc · Áo CLB ${esc(rec.pal.title)}</div>
            </div>
          </div>

          <!-- Social Greeting Bar -->
          <div class="fg-greet-box">
            <div class="fg-greet-label">GỬI LỜI CHÀO & TƯƠNG TÁC TẠI BÀN</div>
            <div class="fg-greet-grid">
              ${GREETING_PRESETS.map(
                (g) => `
                <button type="button" class="fg-greet-btn js-send-greet" data-gid="${esc(g.id)}">
                  ${esc(g.btn)}
                </button>`
              ).join("")}
            </div>
          </div>

          <!-- Strict Privacy Notice -->
          <div class="fg-privacy-banner">
            <strong>🔒 Bảo mật dữ liệu cá nhân:</strong> Việc riêng & tiến độ cá nhân của ${esc(
              shortNameOf(target.name)
            )} chỉ hiển thị với chính chủ và Trưởng ban (Admin).
          </div>

          <!-- Shared Team Tasks (Only if same department!) -->
          <div class="fg-task-scroll">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.05em;color:#64748B;margin-bottom:4px;">
              ${
                target.team === me.team
                  ? `VIỆC CHUNG CẢ MẢNG ${esc(me.team)} (${sameDeptSharedTasks.length})`
                  : "KHÁC MẢNG CHUYÊN MÔN (CHỈ GIAO LƯU CHÀO HỎI)"
              }
            </div>
            ${
              sameDeptSharedTasks.length === 0
                ? `<div class="fg-empty-note">${
                    target.team === me.team
                      ? "Hiện không có việc chung nào đang mở của mảng bạn."
                      : `Bạn thuộc mảng ${esc(me.team)}, hãy vẫy tay chào ${esc(shortNameOf(target.name))} nhé!`
                  }</div>`
                : sameDeptSharedTasks
                    .map(
                      (t) => `
                      <div class="fg-task-item">
                        <div class="fg-task-row-top">
                          <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)} · Chung</span>
                          <span class="fg-due-txt">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa gán hạn"}</span>
                        </div>
                        <div class="fg-task-title">${esc(t.title)}</div>
                      </div>`
                    )
                    .join("")
            }
          </div>
        `;

        document.getElementById("fg-panel-back").addEventListener("click", returnToOverview);
        focusPanelEl.querySelectorAll(".js-send-greet").forEach((btn) => {
          btn.addEventListener("click", () => {
            const preset = GREETING_PRESETS.find((p) => p.id === btn.dataset.gid) || GREETING_PRESETS[0];
            sendGreetingToColleague(rec, preset);
          });
        });
        return;
      }

      // CASE A2: FULL DESK FOCUS MODE (Own Desk OR Admin Inspecting Any Desk!)
      if (runtime.focusedDeskCode) {
        const rec = deskRecords.find((r) => r.code === runtime.focusedDeskCode);
        if (!rec || !canAccessDeskData(me, rec.person)) {
          focusPanelEl.classList.add("hidden");
          return;
        }
        const target = rec.person;
        const isMeDesk = target.id === me.id;
        const canEdit = isMeDesk || me.role === "admin";
        const tab = runtime.panelTab || "personal";

        const personalTasks =
          target.role === "admin"
            ? state.tasks.filter(
                (t) => t.owner === target.id || t.support === target.id || (isMeDesk && t.status !== "Hoàn thành")
              )
            : state.tasks.filter((t) => t.owner === target.id || t.support === target.id);

        const sharedTasks =
          target.role === "admin"
            ? state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy")
            : state.tasks.filter((t) => t.team === target.team && t.audience === "team");

        const activeTasks = tab === "personal" ? personalTasks : sharedTasks;

        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <button type="button" class="fg-presence-switch ${rec.isOnline ? "is-on" : ""}" id="fg-panel-toggle-seat">
              <i style="background:${rec.isOnline ? "#2E9E62" : "#94A3B8"};"></i>
              <span>${rec.isOnline ? "Đang +Vào bàn" : "Đang Rời bàn"}</span>
            </button>
          </div>

          <div class="fg-person-card">
            <div class="fg-person-avatar">
              ${renderPixelCharacterSvg(target, 48)}
            </div>
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="fg-zone-chip" style="background:${rec.pal.cssChipBg};">
                  <i style="background:${rec.pal.cssDot};"></i>${esc(rec.code)} · ${esc(rec.pal.title)}
                </span>
                ${rec.hasUrgent ? `<span class="fg-urgent-chip">Đèn báo Gấp</span>` : ""}
              </div>
              <h2 class="fg-person-name">${esc(target.name)}</h2>
              <div class="fg-person-mail">${esc(target.email || "")}</div>
            </div>
          </div>

          ${
            !isMeDesk
              ? `<div class="fg-greet-box">
                   <div class="fg-greet-label">CHÀO HỎI ĐỒNG ĐỘI TẠI BÀN</div>
                   <div class="fg-greet-grid">
                     ${GREETING_PRESETS.slice(0, 2)
                       .map(
                         (g) => `<button type="button" class="fg-greet-btn js-send-greet" data-gid="${esc(g.id)}">${esc(g.btn)}</button>`
                       )
                       .join("")}
                   </div>
                 </div>`
              : ""
          }

          ${
            canEdit
              ? `<form id="fg-quick-assign" class="fg-quick-form">
                   <input
                     id="fg-quick-title"
                     type="text"
                     required
                     placeholder="${isMeDesk ? "+ Thêm việc mới tại bàn..." : `+ Giao việc nhanh cho ${shortNameOf(target.name)}...`}"
                   />
                   <div style="display:flex;gap:6px;">
                     <input id="fg-quick-due" type="date" min="${new Date().toISOString().slice(0, 10)}" title="Hạn chót" />
                     <label class="fg-urgent-toggle" title="Đánh dấu ưu tiên Cao (bật đèn bàn & giấy nhớ đỏ)">
                       <input id="fg-quick-urgent" type="checkbox" />
                       <span>Gấp</span>
                     </label>
                     <button type="submit" class="fg-submit-btn">Giao</button>
                   </div>
                 </form>`
              : ""
          }

          <div class="fg-seg-bar" role="tablist">
            <button type="button" class="fg-seg-tab ${tab === "personal" ? "is-active" : ""}" data-tab="personal">
              Việc tại bàn (${personalTasks.length})
            </button>
            <button type="button" class="fg-seg-tab ${tab === "shared" ? "is-active" : ""}" data-tab="shared">
              Việc chung (${sharedTasks.length})
            </button>
          </div>

          <div class="fg-task-scroll">
            ${
              activeTasks.length === 0
                ? `<div class="fg-empty-note">Chưa có công việc nào trong mục này.</div>`
                : activeTasks
                    .map((t) => {
                      const eff =
                        t.audience === "team" && target.role === "member" && t.progress && t.progress[target.id]
                          ? t.progress[target.id]
                          : t.status;
                      const done = eff === "Hoàn thành";
                      const isUrg = !done && (t.priority === "Cao" || eff === "Bị chặn" || !t.due);
                      return `
                        <div class="fg-task-item ${done ? "is-done" : ""} ${isUrg ? "is-urgent" : ""}">
                          <div class="fg-task-row-top">
                            <div style="display:flex;align-items:center;gap:6px;">
                              <input type="checkbox" class="tick-box js-fg-tick" data-tid="${esc(t.id)}" data-pid="${esc(target.id)}" ${done ? "checked" : ""} ${canEdit ? "" : "disabled"} />
                              <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                              ${t.priority === "Cao" ? `<span class="fg-urgent-chip">Gấp</span>` : ""}
                            </div>
                            <span class="fg-due-txt">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa gán hạn"}</span>
                          </div>

                          <div class="fg-task-title js-fg-open-task" data-tid="${esc(t.id)}">${esc(t.title)}</div>

                          <div class="fg-task-row-foot">
                            ${
                              canEdit
                                ? `<select class="fg-status-select js-fg-status" data-tid="${esc(t.id)}" data-pid="${esc(target.id)}">
                                    ${["Chưa bắt đầu", "Đang làm", "Bị chặn", "Hoàn thành"]
                                      .map((s) => `<option value="${s}" ${eff === s ? "selected" : ""}>${s}</option>`)
                                      .join("")}
                                  </select>`
                                : `<span class="badge ${badgeClass(eff)}">${esc(eff)}</span>`
                            }
                            ${
                              me.role === "admin" && !done
                                ? `<button type="button" class="fg-mail-btn js-fg-nudge" data-tid="${esc(t.id)}" title="Nhắc việc Gmail">${ICONS.mail}<span>Nhắc Gmail</span></button>`
                                : ""
                            }
                          </div>
                        </div>`;
                    })
                    .join("")
            }
          </div>
        `;

        document.getElementById("fg-panel-back").addEventListener("click", returnToOverview);
        document.getElementById("fg-panel-toggle-seat").addEventListener("click", () => {
          toggleSeatPresence(target.id);
        });

        focusPanelEl.querySelectorAll(".js-send-greet").forEach((btn) => {
          btn.addEventListener("click", () => {
            const preset = GREETING_PRESETS.find((p) => p.id === btn.dataset.gid) || GREETING_PRESETS[0];
            sendGreetingToColleague(rec, preset);
          });
        });

        const qForm = document.getElementById("fg-quick-assign");
        if (qForm) {
          qForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const titleVal = document.getElementById("fg-quick-title").value.trim();
            const dueVal = document.getElementById("fg-quick-due").value;
            const isUrg = document.getElementById("fg-quick-urgent").checked;
            if (!titleVal) return;

            pushUndo(`Đã giao "${titleVal}" tại bàn ${rec.code}`);
            state.tasks.unshift({
              id: `T-${Date.now().toString().slice(-5)}`,
              title: titleVal,
              team: target.role === "admin" ? "Event" : target.team || "Event",
              audience: "person",
              owner: target.id,
              support: "",
              due: dueVal || "",
              priority: isUrg ? "Cao" : "Trung bình",
              eventId: "",
              status: "Chưa bắt đầu",
              detail: "Giao tại bàn Văn phòng 3D",
              progress: {},
            });
            saveState();
            syncAll3DDataStates();
          });
        }

        focusPanelEl.querySelectorAll(".fg-seg-tab").forEach((btn) => {
          btn.addEventListener("click", () => {
            runtime.panelTab = btn.dataset.tab;
            renderFrostedSidePanel(false);
          });
        });

        focusPanelEl.querySelectorAll(".js-fg-tick").forEach((cb) => {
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
            syncAll3DDataStates();
          });
        });

        focusPanelEl.querySelectorAll(".js-fg-status").forEach((sel) => {
          sel.addEventListener("change", () => {
            const task = state.tasks.find((t) => t.id === sel.dataset.tid);
            if (!task) return;
            pushUndo(`Đổi "${task.title}" → ${sel.value}`);
            const pid = sel.dataset.pid;
            const pObj = state.people.find((p) => p.id === pid);
            if (task.audience === "team" && pObj && pObj.role === "member") {
              if (!task.progress) task.progress = {};
              task.progress[pid] = sel.value;
            } else {
              task.status = sel.value;
            }
            saveState();
            syncAll3DDataStates();
          });
        });

        focusPanelEl.querySelectorAll(".js-fg-open-task").forEach((el) => {
          el.addEventListener("click", () => openTaskEdit && openTaskEdit(el.dataset.tid));
        });

        focusPanelEl.querySelectorAll(".js-fg-nudge").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (nudgeTaskById) nudgeTaskById(btn.dataset.tid);
          });
        });
        return;
      }

      // CASE B: 5 Wall-Mounted / Corner Functional Props Drawer (Strict RBAC Enforced!)
      const pid = runtime.activePropId;

      if (pid === "roadmap") {
        const evList = state.events.filter(
          (e) => me.role === "admin" || (!e.lockedForMembers && me.canViewEvents !== false)
        );
        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="#events" class="fg-link-pill">Mở Hộp Hồ Sơ →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Bảng Lịch Sự Kiện Trên Tường (${evList.length})</h2>
          <div class="fg-task-scroll">
            ${evList
              .map(
                (ev) => `
                <a href="#event/${esc(ev.id)}/overview" class="fg-task-item" style="text-decoration:none;color:inherit;">
                  <div class="fg-task-row-top">
                    <span class="badge ${badgeClass(ev.status)}">${esc(ev.status)}</span>
                    <span class="fg-due-txt">${esc(ev.date ? formatShortDateVN(ev.date) : "Dự kiến")}</span>
                  </div>
                  <div class="fg-task-title">${esc(ev.name)}</div>
                </a>`
              )
              .join("")}
          </div>
        `;
      } else if (pid === "kanban") {
        const visibleTasks =
          me.role === "admin"
            ? state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy")
            : state.tasks.filter(
                (t) =>
                  t.status !== "Hoàn thành" &&
                  t.status !== "Hủy" &&
                  (t.owner === me.id || t.support === me.id || (t.audience === "team" && t.team === me.team))
              );
        const recentNotifs = (state.notifications || [])
          .filter((n) => me.role === "admin" || !n.recipientId || n.recipientId === me.id)
          .slice(0, 3);

        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="${me.role === "admin" ? "#tasks" : "#mine"}" class="fg-link-pill">Mở Bảng lớn →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 6px;">Bảng Việc & Thông Báo Tường</h2>
          ${
            recentNotifs.length > 0
              ? `<div style="display:grid;gap:5px;margin-bottom:6px;">
                   ${recentNotifs
                     .map(
                       (n) =>
                         `<div style="font-size:11.5px;padding:7px 9px;border-radius:9px;background:rgba(249,230,162,0.45);border:1px solid rgba(229,168,0,0.35);font-weight:600;">${esc(
                           n.message
                         )}</div>`
                     )
                     .join("")}
                 </div>`
              : ""
          }
          <div class="fg-task-scroll">
            ${
              visibleTasks.length === 0
                ? `<div class="fg-empty-note">Không có đầu việc đang mở.</div>`
                : visibleTasks
                    .map(
                      (t) => `
                      <div class="fg-task-item js-fg-open-task" data-tid="${esc(t.id)}">
                        <div class="fg-task-row-top">
                          <span class="badge ${t.team === "HR" ? "badge-green" : t.team === "PR" ? "badge-red" : "badge-blue"}">${esc(t.team)}</span>
                          <span class="fg-due-txt">${t.due ? "Hạn " + esc(formatShortDateVN(t.due)) : "Chưa gán hạn"}</span>
                        </div>
                        <div class="fg-task-title">${esc(t.title)}</div>
                      </div>`
                    )
                    .join("")
            }
          </div>
        `;
        focusPanelEl.querySelectorAll(".js-fg-open-task").forEach((el) => {
          el.addEventListener("click", () => openTaskEdit && openTaskEdit(el.dataset.tid));
        });
      } else if (pid === "keeptrack") {
        const cols = state.hrTracker.columns || [];
        const c1 = cols[0];
        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="#HR/keeptrack" class="fg-link-pill">Mở Bảng 117 TV →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Tủ Sách & KeepTrack (${state.clubRoster.length} TV)</h2>
          <div class="fg-task-scroll">
            ${state.clubRoster
              .slice(0, 16)
              .map((m) => {
                const checked = c1 && state.hrTracker.checks[m.id] && state.hrTracker.checks[m.id][c1.id];
                return `
                  <label class="fg-task-item" style="display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                    <div>
                      <div class="fg-task-title">${esc(m.name)}</div>
                      <div class="fg-due-txt">${esc(m.ban)} · ${esc(m.mssv)}</div>
                    </div>
                    ${c1 ? `<input type="checkbox" class="tick-box js-fg-kt" data-mid="${esc(m.id)}" data-cid="${esc(c1.id)}" ${checked ? "checked" : ""} />` : ""}
                  </label>`;
              })
              .join("")}
          </div>
        `;
        focusPanelEl.querySelectorAll(".js-fg-kt").forEach((cb) => {
          cb.addEventListener("change", () => {
            if (!state.hrTracker.checks[cb.dataset.mid]) state.hrTracker.checks[cb.dataset.mid] = {};
            state.hrTracker.checks[cb.dataset.mid][cb.dataset.cid] = cb.checked;
            saveState("Đã lưu KeepTrack");
          });
        });
      } else if (pid === "pr_hub") {
        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="#PR/partners" class="fg-link-pill">Mở Đối tác & Họp →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Góc Họp & BGK (${state.prPartners.length} đối tác)</h2>
          <div class="fg-task-scroll">
            ${state.prPartners
              .map(
                (p) => `
                <div class="fg-task-item">
                  <div class="fg-task-row-top">
                    <span class="badge badge-red">${esc(p.role)}</span>
                    <span class="badge ${badgeClass(p.status)}">${esc(p.status)}</span>
                  </div>
                  <div class="fg-task-title">${esc(p.name)}</div>
                  <div class="fg-due-txt">${esc(p.org)}</div>
                </div>`
              )
              .join("")}
          </div>
        `;
      } else {
        const lockedEvs = state.events.filter((e) => e.lockedForMembers).length;
        const hrLocked = !!(state.accessControl && state.accessControl.hrKeepTrackReadOnly);
        const prLocked = !!(state.accessControl && state.accessControl.prSheetReadOnly);
        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="#people" class="fg-link-pill">Quản lý Thẻ ID →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Két Phân Quyền & Thẻ TV</h2>
          <div class="fg-task-scroll">
            <div class="fg-task-item">
              <div class="fg-task-title">Sự kiện hoàn thành đã khóa TV: ${lockedEvs}/${state.events.length}</div>
            </div>
            <button type="button" id="fg-lock-hr" class="fg-glass-btn" style="width:100%;justify-content:space-between;">
              <span>Quyền sửa HR KeepTrack</span>
              <strong>${hrLocked ? "Đang khóa TV" : "Mở cho HR"}</strong>
            </button>
            <button type="button" id="fg-lock-pr" class="fg-glass-btn" style="width:100%;justify-content:space-between;">
              <span>Quyền sửa Sheet PR</span>
              <strong>${prLocked ? "Đang khóa TV" : "Mở cho PR"}</strong>
            </button>
          </div>
        `;
        document.getElementById("fg-lock-hr").addEventListener("click", () => {
          state.accessControl.hrKeepTrackReadOnly = !state.accessControl.hrKeepTrackReadOnly;
          saveState("Đã cập nhật khóa HR KeepTrack");
          renderFrostedSidePanel(false);
        });
        document.getElementById("fg-lock-pr").addEventListener("click", () => {
          state.accessControl.prSheetReadOnly = !state.accessControl.prSheetReadOnly;
          saveState("Đã cập nhật khóa Sheet PR");
          renderFrostedSidePanel(false);
        });
      }

      const backBtn = document.getElementById("fg-panel-back");
      if (backBtn) backBtn.addEventListener("click", returnToOverview);
    }

    // ---------- Toggle +Vào / Rời Seat Presence ----------
    function toggleSeatPresence(personId) {
      if (me.role !== "admin" && personId !== me.id) {
        showToast("Chỉ Trưởng ban mới có thể đổi trạng thái bàn của thành viên khác");
        return;
      }
      const curSet = getOnlineSet(me.id);
      const nextOnline = !curSet.has(personId);
      runtime.simulatedOnline[personId] = nextOnline;

      const pod = Object.values(deskPodMap).find(
        (p) => p.userData && p.userData.person && p.userData.person.id === personId
      );
      if (pod && pod.userData && pod.userData.charGroup && nextOnline) {
        pod.userData.charGroup.scale.set(0.01, 0.01, 0.01);
        gsap.to(pod.userData.charGroup.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: 0.45,
          ease: "back.out(1.6)",
        });
      }

      const pObj = state.people.find((p) => p.id === personId);
      showToast(
        nextOnline
          ? `${shortNameOf(pObj ? pObj.name : "")} đã +Vào bàn làm việc`
          : `${shortNameOf(pObj ? pObj.name : "")} đã Rời bàn (Laptop gập)`
      );
      if (presenceBus) presenceBus.postMessage({ type: "sync" });
      syncAll3DDataStates();
    }

    // ---------- Render Bottom 12-Desk Quick Bar ----------
    function renderBottomDock() {
      bottomDockEl.innerHTML = deskRecords
        .map((rec) => {
          const allowed = canAccessDeskData(me, rec.person);
          const isFocused = runtime.focusedDeskCode === rec.code || runtime.visitingDeskCode === rec.code;
          const isSelf = rec.person.id === me.id;
          return `
            <div class="fg-dock-chip ${rec.isOnline ? "is-online" : "is-offline"} ${isFocused ? "is-focused" : ""}">
              <button
                type="button"
                class="fg-dock-select js-dock-desk"
                data-code="${esc(rec.code)}"
                title="${
                  allowed
                    ? `Bấm để mở bàn ${esc(rec.code)} của ${esc(rec.person.name)}`
                    : `Bấm để đi bộ sang thăm & chào hỏi ${esc(rec.person.name)} (${esc(rec.code)})`
                }"
              >
                <span class="fg-dock-dot" style="background:${rec.isOnline ? "#2E9E62" : "#CBD5E1"};"></span>
                <span class="fg-dock-info">
                  <span class="fg-dock-name">${esc(shortNameOf(rec.person.name))}${isSelf ? " (Bạn)" : ""}</span>
                  <span class="fg-dock-code">${esc(rec.code)}${
                    allowed && rec.openTasks.length ? ` · ${rec.openTasks.length} task` : !allowed ? " · Ghé chào" : ""
                  }</span>
                </span>
              </button>
              ${
                allowed
                  ? `<button type="button" class="fg-dock-toggle js-dock-toggle" data-pid="${esc(rec.person.id)}">
                       ${rec.isOnline ? "Rời" : "+Vào"}
                     </button>`
                  : ""
              }
            </div>
          `;
        })
        .join("");

      bottomDockEl.querySelectorAll(".js-dock-desk").forEach((btn) => {
        btn.addEventListener("click", () => handleSelectDesk(btn.dataset.code, false));
      });
      bottomDockEl.querySelectorAll(".js-dock-toggle").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleSeatPresence(btn.dataset.pid);
        });
      });
    }

    // ---------- Project 3D Coordinates -> 2D Stage Percentages ----------
    const tmpProj = new THREE.Vector3();
    function projectToStage(x, y, z) {
      tmpProj.set(x, y, z);
      tmpProj.project(camera);
      return {
        xPct: (tmpProj.x * 0.5 + 0.5) * 100,
        yPct: (-tmpProj.y * 0.5 + 0.5) * 100,
      };
    }

    function renderPerimeterPropPills() {
      propPillsEl.innerHTML = PERIMETER_PROPS.map((p) => {
        const allowed = canAccessPropData(me, p.id);
        const isActive = runtime.activePropId === p.id;
        return `
          <button
            type="button"
            class="fg-prop-pill ${isActive ? "is-active" : ""} ${!allowed ? "is-locked" : ""}"
            data-prop-id="${p.id}"
          >
            <i style="background:${p.dot};"></i>
            <span>${esc(p.label)}${!allowed ? " 🔒" : ""}</span>
          </button>
        `;
      }).join("");

      propPillsEl.querySelectorAll(".fg-prop-pill").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openPerimeterPropDrawer(btn.dataset.propId);
        });
      });
      updatePropPillPositions();
    }

    function updatePropPillPositions() {
      if (!propPillsEl || runtime.focusedDeskCode) return;
      const pills = propPillsEl.querySelectorAll(".fg-prop-pill");
      pills.forEach((btn) => {
        const meta = PERIMETER_PROPS.find((p) => p.id === btn.dataset.propId);
        if (!meta) return;
        const pos = projectToStage(meta.x, meta.yPill || 2.1, meta.z);
        const cx = Math.max(8, Math.min(92, pos.xPct));
        const cy = Math.max(9, Math.min(89, pos.yPct));
        btn.style.left = `${cx.toFixed(2)}%`;
        btn.style.top = `${cy.toFixed(2)}%`;
      });
    }

    function updateSpeechBubblePosition() {
      if (!runtime.activeSpeech) return;
      if (Date.now() > runtime.activeSpeech.expiresAt) {
        runtime.activeSpeech = null;
        speechBubbleEl.classList.add("hidden");
        return;
      }
      const pos = projectToStage(runtime.activeSpeech.x, runtime.activeSpeech.y, runtime.activeSpeech.z);
      const cx = Math.max(12, Math.min(88, pos.xPct));
      const cy = Math.max(10, Math.min(84, pos.yPct));
      speechBubbleEl.style.left = `${cx.toFixed(2)}%`;
      speechBubbleEl.style.top = `${cy.toFixed(2)}%`;
    }

    // ---------- Raycasting: Hover Pad Elevation + Floor Walking + Desk Visit/Focus ----------
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let hoveredCode = null;
    let pointerDownPos = { x: 0, y: 0 };

    function resolveHitTarget(hitObject, hitPoint) {
      let cur = hitObject;
      while (cur && cur !== worldRoot) {
        if (cur.name && cur.name.startsWith("desk_")) {
          return { type: "desk", id: cur.name.slice(5) };
        }
        if (cur.name && cur.name.startsWith("prop_")) {
          const found = PERIMETER_PROPS.find((p) => p.meshName === cur.name);
          if (found) return { type: "prop", id: found.id };
        }
        if (cur.name === "studio_floor" || (cur.name && cur.name.startsWith("zone_"))) {
          return { type: "floor", point: hitPoint };
        }
        cur = cur.parent;
      }
      return null;
    }

    function setHoveredDesk(nextCode) {
      if (hoveredCode === nextCode) return;
      if (hoveredCode && deskPodMap[hoveredCode]) {
        const prevPad = deskPodMap[hoveredCode].userData.padMesh;
        if (prevPad) {
          gsap.to(prevPad.position, { y: prevPad.userData.baseY, duration: 0.22, ease: "power2.out" });
        }
      }
      hoveredCode = nextCode;
      if (hoveredCode && deskPodMap[hoveredCode]) {
        const nextPad = deskPodMap[hoveredCode].userData.padMesh;
        if (nextPad) {
          gsap.to(nextPad.position, { y: nextPad.userData.baseY + 0.08, duration: 0.22, ease: "power2.out" });
        }
      }
    }

    renderer.domElement.addEventListener("pointermove", (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(worldRoot.children, true);
      let found = null;
      for (let i = 0; i < hits.length; i++) {
        let vis = true;
        let p = hits[i].object;
        while (p) {
          if (!p.visible) {
            vis = false;
            break;
          }
          p = p.parent;
        }
        if (!vis) continue;
        const resolved = resolveHitTarget(hits[i].object, hits[i].point);
        if (resolved) {
          found = resolved;
          break;
        }
      }

      if (found && found.type === "desk") {
        setHoveredDesk(found.id);
        renderer.domElement.style.cursor = "pointer";

        const rec = deskRecords.find((r) => r.code === found.id);
        if (rec) {
          const allowed = canAccessDeskData(me, rec.person);
          const anchor = projectToStage(rec.slot.x, 1.68, rec.slot.z);
          tooltipEl.style.left = `${anchor.xPct.toFixed(2)}%`;
          tooltipEl.style.top = `${anchor.yPct.toFixed(2)}%`;
          tooltipEl.innerHTML = allowed
            ? `<span class="fg-tip-dot" style="background:${rec.pal.cssDot};"></span>
               <strong>${esc(shortNameOf(rec.person.name))}</strong>
               <span class="fg-tip-meta">${esc(rec.code)} · ${rec.openTasks.length} task mở</span>`
            : `<span class="fg-tip-dot" style="background:${rec.pal.cssDot};"></span>
               <strong>${esc(shortNameOf(rec.person.name))}</strong>
               <span class="fg-tip-meta">${esc(rec.code)} · Bấm để sang thăm & chào hỏi</span>`;
          tooltipEl.classList.remove("hidden");
        }
      } else if (found && found.type === "prop" && !runtime.focusedDeskCode) {
        setHoveredDesk(null);
        renderer.domElement.style.cursor = "pointer";
        tooltipEl.classList.add("hidden");
      } else {
        setHoveredDesk(null);
        renderer.domElement.style.cursor = "grab";
        tooltipEl.classList.add("hidden");
      }
    });

    renderer.domElement.addEventListener("pointerleave", () => {
      setHoveredDesk(null);
      tooltipEl.classList.add("hidden");
    });

    renderer.domElement.addEventListener("pointerdown", (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    renderer.domElement.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(worldRoot.children, true);
      for (let i = 0; i < hits.length; i++) {
        let vis = true;
        let p = hits[i].object;
        while (p) {
          if (!p.visible) {
            vis = false;
            break;
          }
          p = p.parent;
        }
        if (!vis) continue;
        const resolved = resolveHitTarget(hits[i].object, hits[i].point);
        if (resolved) {
          if (resolved.type === "desk") {
            handleSelectDesk(resolved.id, false);
            return;
          }
          if (resolved.type === "prop" && !runtime.focusedDeskCode) {
            openPerimeterPropDrawer(resolved.id);
            return;
          }
          if (resolved.type === "floor" && !runtime.focusedDeskCode && resolved.point) {
            walkMeToSpot(resolved.point.x, resolved.point.z, null, null);
            return;
          }
        }
      }
    });

    // Header Actions & Keyboard Shortcuts
    btnMyDesk.addEventListener("click", () => handleSelectDesk(myRecord.code, false));

    btnWaveAll.addEventListener("click", () => {
      if (runtime.focusedDeskCode) returnToOverview();
      walkMeToSpot(0.0, 0.9, 0.0, 4.0, () => {
        waveCharacter3D(meRoamer);
        deskRecords.forEach((rec, i) => {
          const pod = deskPodMap[rec.code];
          if (rec.isOnline && pod && pod.userData && pod.userData.charGroup) {
            setTimeout(() => waveCharacter3D(pod.userData.charGroup), 90 + i * 45);
          }
        });
        show3DSpeechBubble(
          meRoamer.position.x,
          1.95,
          meRoamer.position.z,
          shortNameOf(me.name),
          "Chào cả đại gia đình Operation Gen 6 nhé!"
        );
      });
    });

    const onKeyDown = (e) => {
      if (e.key === "Escape" && (runtime.focusedDeskCode || runtime.visitingDeskCode || runtime.activePropId)) {
        returnToOverview();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const onResize = () => {
      if (!document.body.contains(canvasMount)) return;
      updateCameraFrustum();
      updatePropPillPositions();
      updateSpeechBubblePosition();
    };
    window.addEventListener("resize", onResize);

    if (presenceBus) {
      presenceBus.onmessage = () => {
        if (document.body.contains(canvasMount)) {
          syncAll3DDataStates();
        }
      };
      presenceBus.postMessage({ type: "hello" });
    }

    // ---------- 60fps Render, Walking Limb Animation & Idle Breathing Loop ----------
    let animId = null;
    const clock = new THREE.Clock();

    function animate() {
      if (!document.body.contains(canvasMount)) {
        disposeEngine();
        return;
      }
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Gentle idle head/breathing motion on seated 3D characters
      deskRecords.forEach((rec, idx) => {
        if (!rec.isOnline) return;
        const pod = deskPodMap[rec.code];
        const ch = pod && pod.userData && pod.userData.charGroup;
        if (ch && ch.visible && ch.userData.headGroup) {
          ch.userData.headGroup.rotation.y = Math.sin(elapsed * 1.4 + idx) * 0.08;
          ch.userData.headGroup.position.y =
            (ch.userData.headBaseY || 1.14) + Math.sin(elapsed * 2.4 + idx) * 0.008;
        }
      });

      // Walking swing + crown spin on roaming 3D avatar (`meRoamer`)
      if (meRoamer && meRoamer.visible) {
        if (meRoamer.userData.selfDiamond) {
          meRoamer.userData.selfDiamond.rotation.y = elapsed * 2.2;
        }
        if (meRoamer.userData.isWalking) {
          const swing = Math.sin(elapsed * 15) * 0.62;
          if (meRoamer.userData.leftLegPivot) meRoamer.userData.leftLegPivot.rotation.x = swing;
          if (meRoamer.userData.rightLegPivot) meRoamer.userData.rightLegPivot.rotation.x = -swing;
          if (meRoamer.userData.leftArmPivot) meRoamer.userData.leftArmPivot.rotation.x = -swing * 0.8;
          if (meRoamer.userData.rightArmPivot) meRoamer.userData.rightArmPivot.rotation.x = swing * 0.8;
          meRoamer.position.y = 0.12 + Math.abs(Math.sin(elapsed * 15)) * 0.06;
        }
      }

      controls.update();
      updatePropPillPositions();
      updateSpeechBubblePosition();
      renderer.render(scene, camera);
    }

    function disposeEngine() {
      if (animId) cancelAnimationFrame(animId);
      animId = null;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      controls.dispose();
      assetManager.dispose();
      pmrem.dispose();
      renderer.dispose();
    }

    runtime.activeEngine = { dispose: disposeEngine };

    syncAll3DDataStates();
    if (runtime.focusedDeskCode) {
      handleSelectDesk(runtime.focusedDeskCode, true);
    }
    animate();
  }

  function resetOfficeEntrance() {
    clearTabPresence();
    runtime.focusedDeskCode = null;
    runtime.visitingDeskCode = null;
    runtime.activePropId = null;
    runtime.activeSpeech = null;
    runtime.panelTab = "personal";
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

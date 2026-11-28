(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  // ============================================================================
  // GDG-HUST LIGHT-PIXEL 3D ISOMETRIC CLUBHOUSE OFFICE (Three.js r160 + GSAP 3.12)
  // - Harmonized with GDG-HUST Pixel / Neo-Brutalist Identity ("Pixel nhẹ")
  // - Authentic Club Pixel Mascots from @[Design] (`blackHat`, `hust` hoodie, `cat`)
  // - 2 Cutaway Walls: 1 Official GDG-HUST Logo Signboard + 1 Official HUST Crest
  // - Wall Shelves, Bookcases, Wall Kanban/Notice & Schedule Boards
  // - Live Walking / Social Visiting & Greeting + Strict Member Data Privacy
  // ============================================================================

  const PRESENCE_KEY = "gdg-hust-ope-3d-presence-v16";
  const PRESENCE_TTL = 45000;
  const TAB_ID = "tab3d_" + Math.random().toString(36).slice(2, 10);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_3d_studio_v16");
    }
  } catch (_e) {
    presenceBus = null;
  }

  // Exact 4 Department Color Palettes Matching GDG-HUST Brand Colors
  const ZONE_PALETTES = {
    admin: {
      zoneMeshName: "zone_lead",
      title: "Trưởng Ban",
      islandHex: 0xffe89c,
      padHex: 0xffd54f,
      wallHex: 0xfff5cc,
      hoodieCss: "#1E1F22", // Classic BlackHat GDG Mascot with Gold Trim & Shorts!
      accentCss: "#FFBB00",
      shortsCss: "#FFBB00",
      styleType: "tophat",
      screenHex: 0xffe078,
      cssChipBg: "#FFF5CC",
      cssDot: "#FFBB00",
      badgeCls: "badge-yellow",
    },
    HR: {
      zoneMeshName: "zone_hr",
      title: "Mảng HR",
      islandHex: 0xc8f0d4,
      padHex: 0x72d68a,
      wallHex: 0xe6f7eb,
      hoodieCss: "#3EBC5C", // HR Green Pixel Hoodie Mascot
      accentCss: "#187935",
      shortsCss: "#1E1F22",
      styleType: "hoodie_gdg",
      screenHex: 0x72d68a,
      cssChipBg: "#E6F7EB",
      cssDot: "#3EBC5C",
      badgeCls: "badge-green",
    },
    Event: {
      zoneMeshName: "zone_event",
      title: "Mảng Event",
      islandHex: 0xcbe0ff,
      padHex: 0x7db4ff,
      wallHex: 0xe8f2ff,
      hoodieCss: "#428EFF", // Event Blue Pixel Top-Hat / Hoodie Mascot
      accentCss: "#1B5fd6",
      shortsCss: "#1E1F22",
      styleType: "tophat_color",
      screenHex: 0x7db4ff,
      cssChipBg: "#E8F2FF",
      cssDot: "#428EFF",
      badgeCls: "badge-blue",
    },
    PR: {
      zoneMeshName: "zone_pr",
      title: "Mảng PR",
      islandHex: 0xffd5d1,
      padHex: 0xff8c83,
      wallHex: 0xffecea,
      hoodieCss: "#FF5145", // PR Red HUST/GDG Pixel Hoodie Mascot (`hust.png` style!)
      accentCss: "#B8251B",
      shortsCss: "#1E1F22",
      styleType: "hoodie_hust",
      screenHex: 0xff8c83,
      cssChipBg: "#FFECEA",
      cssDot: "#FF5145",
      badgeCls: "badge-red",
    },
  };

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

  const PERIMETER_PROPS = [
    { id: "vault", meshName: "prop_vault", label: "Két Phân Quyền", x: -7.8, yPill: 2.15, z: -6.5, dot: "#FFBB00" },
    { id: "roadmap", meshName: "prop_roadmap", label: "Bảng Lịch Sự Kiện", x: -9.85, yPill: 2.65, z: -2.6, dot: "#428EFF" },
    { id: "keeptrack", meshName: "prop_keeptrack", label: "Tủ Sách KeepTrack", x: -9.15, yPill: 1.05, z: 3.4, dot: "#3EBC5C" },
    { id: "kanban", meshName: "prop_kanban", label: "Bảng Việc & Thông Báo", x: 4.5, yPill: 1.45, z: -7.45, dot: "#FF5145" },
    { id: "pr_hub", meshName: "prop_pr_hub", label: "Góc Họp & Mèo CLB", x: 6.8, yPill: 1.25, z: 4.3, dot: "#FF5145" },
  ];

  const GREETING_PRESETS = [
    { id: "hi", btn: "Chào cậu nhé!", text: "Chào cậu nhé! Chúc ca trực năng suất nha!" },
    { id: "cheer", btn: "Cố chạy việc nha!", text: "Cố chạy deadline nhé, cần hỗ trợ cứ hú mình!" },
    { id: "meet", btn: "Họp nhanh 5p!", text: "Rảnh qua góc bàn trao đổi nhanh 5 phút nhé!" },
    { id: "highfive", btn: "Hooray đập tay!", text: "Hooray! Phối hợp đỉnh quá người anh em!" },
  ];

  const runtime = {
    activeEngine: null,
    focusedDeskCode: null,
    visitingDeskCode: null,
    activePropId: null,
    panelTab: "personal",
    simulatedOnline: {},
    customGlbName: "",
    activeSpeech: null,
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

  function isTaskAssignedToPerson(task, person) {
    if (!task || !person) return false;
    if (Array.isArray(task.assignees) && task.assignees.includes(person.id)) return true;
    return task.owner === person.id || task.support === person.id;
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
      if (person.role === "admin") return isTaskAssignedToPerson(t, person);
      if (t.audience === "team" && t.team === person.team) {
        const st = t.progress && t.progress[person.id];
        return st !== "Hoàn thành";
      }
      if (Array.isArray(t.assignees) && t.assignees.length > 1 && t.assignees.includes(person.id)) {
        const st = t.progress && t.progress[person.id];
        return st ? st !== "Hoàn thành" : true;
      }
      return isTaskAssignedToPerson(t, person);
    });
  }

  // ============================================================================
  // AUTHENTIC CLUB PIXEL CHARACTER SPRITE ENGINE (`blackHat` & `hust` from @[Design]!)
  // Draws razor-sharp 32x44 pixel sprites on Canvas (for 3D NearestFilter planes)
  // AND matching crisp SVG (for #people ID cards & side panel avatars).
  // ============================================================================
  function drawClubPixelCharacterCanvas(pal, pose) {
    // pose: 'idle' | 'walk1' | 'walk2' | 'hooray' | 'seated'
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 44;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;

    const px = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };

    const hasTopHat = pal.styleType === "tophat" || pal.styleType === "tophat_color";
    const isHustPrint = pal.styleType === "hoodie_hust";
    const hoodie = pal.hoodieCss;
    const shade = pal.accentCss;
    const shorts = pal.shortsCss;

    if (hasTopHat) {
      // Iconic Pixel Top Hat (`blackHat.png` from @[Design]!)
      px(10, 2, 12, 9, "#111215"); // Crown
      px(17, 3, 3, 1, "#FFFFFF"); // White L-highlight top
      px(19, 3, 1, 5, "#FFFFFF"); // White L-highlight vertical
      px(11, 9, 6, 1, pal.styleType === "tophat" ? "#FFBB00" : "#FFFFFF"); // Hatband
      px(18, 9, 2, 1, "#FFFFFF");
      px(6, 11, 20, 2, "#111215"); // Wide Hat Brim
      // White Pixel Square Head + Black Outline + `| |` Vertical Eyes
      px(9, 13, 14, 9, "#111215");
      px(10, 14, 12, 7, "#FFFFFF");
      px(10, 13, 12, 1, "#B8BCC4"); // Brim shadow
      px(13, 16, 2, 3, "#111215"); // Left eye `|`
      px(17, 16, 2, 3, "#111215"); // Right eye `|`
    } else {
      // Iconic Rounded Pixel Hood (`hust.png` from @[Design]!)
      px(10, 5, 12, 2, "#111215");
      px(8, 7, 16, 15, "#111215");
      px(9, 7, 14, 14, hoodie);
      px(10, 8, 12, 2, shade);
      // White Pixel Face inside Hood + `| |` Vertical Eyes
      px(11, 10, 10, 9, "#FFFFFF");
      px(19, 11, 2, 7, "#DCDEE4"); // Right face pixel shading like `hust.png`
      px(13, 13, 2, 3, "#111215"); // Left eye `|`
      px(17, 13, 2, 3, "#111215"); // Right eye `|`
    }

    // Oversized Pixel Hoodie Body (`GDG` + 4-color `< >` OR `HUST` pixel chest print!)
    px(8, 22, 16, 12, "#111215");
    px(9, 23, 14, 10, hoodie);

    // Arms Pose (`hooray.png` / `hello.png` raised pixel arms vs resting/typing arms!)
    if (pose === "hooray") {
      // Both pixel arms raised high (`hooray.png`!)
      px(4, 14, 4, 11, "#111215");
      px(5, 16, 2, 8, hoodie);
      px(4, 14, 3, 2, "#FFFFFF"); // Left pixel hand
      px(24, 14, 4, 11, "#111215");
      px(25, 16, 2, 8, hoodie);
      px(25, 14, 3, 2, "#FFFFFF"); // Right pixel hand
    } else {
      // Stepped pixel sleeves (`blackHat.png` / `hust.png`)
      px(6, 24, 3, 8, "#111215");
      px(7, 25, 2, 6, hoodie);
      px(6, 31, 3, 2, "#FFFFFF"); // Left cuff/hand
      px(23, 24, 3, 8, "#111215");
      px(23, 25, 2, 6, hoodie);
      px(23, 31, 3, 2, "#FFFFFF"); // Right cuff/hand
    }

    if (isHustPrint) {
      // Crisp pixel `H U S T` chest lettering (`hust.png`)
      px(10, 25, 1, 3, "#FFFFFF");
      px(12, 25, 1, 3, "#FFFFFF");
      px(11, 26, 1, 1, "#FFFFFF"); // H
      px(14, 25, 1, 3, "#FFFFFF");
      px(16, 25, 1, 3, "#FFFFFF");
      px(15, 27, 1, 1, "#FFFFFF"); // U
      px(18, 25, 2, 1, "#FFFFFF");
      px(18, 26, 2, 1, "#FFFFFF");
      px(18, 27, 2, 1, "#FFFFFF"); // S
      px(21, 25, 3, 1, "#FFFFFF");
      px(22, 26, 1, 2, "#FFFFFF"); // T
    } else {
      // Crisp pixel `G D G` + 4-color `< >` chest mark (`blackHat.png`!)
      px(11, 24, 3, 4, "#FFFFFF");
      px(12, 25, 1, 2, hoodie); // G
      px(15, 24, 3, 4, "#FFFFFF");
      px(16, 25, 1, 2, hoodie); // D
      px(19, 24, 3, 4, "#FFFFFF");
      px(20, 25, 1, 2, hoodie); // G
      // 4-Color Google `< >` Pixel Pixels below GDG!
      px(13, 29, 2, 1, "#FF5145");
      px(12, 30, 1, 1, "#428EFF");
      px(13, 31, 2, 1, "#428EFF");
      px(17, 29, 2, 1, "#3EBC5C");
      px(19, 30, 1, 1, "#3EBC5C");
      px(17, 31, 2, 1, "#FFBB00");
    }

    if (pose !== "seated") {
      // Shorts (`blackHat.png`)
      px(10, 33, 12, 4, "#111215");
      px(11, 33, 10, 3, shorts);
      px(15, 34, 2, 3, "#111215");

      // Stick Pixel Legs + Pixel Boots (animated on walk1/walk2!)
      const lOff = pose === "walk1" ? -1 : pose === "walk2" ? 1 : 0;
      const rOff = -lOff;

      // Left leg & boot
      px(12, 37, 2, 3 + Math.min(0, lOff), "#111215");
      px(10, 40 + lOff, 5, 3, "#111215");
      px(11, 41 + lOff, 2, 1, "#FFFFFF");

      // Right leg & boot
      px(18, 37, 2, 3 + Math.min(0, rOff), "#111215");
      px(17, 40 + rOff, 5, 3, "#111215");
      px(19, 41 + rOff, 2, 1, "#FFFFFF");
    } else {
      // Seated lower torso behind desk
      px(10, 33, 12, 4, "#111215");
      px(11, 33, 10, 3, shorts);
    }

    return c;
  }

  // Exported SVG Avatar for `#people` ID Cards & `#home` Side Panel — Exact Club Mascot Style!
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 48;
    const zk = getZoneKey(person);
    const pal = ZONE_PALETTES[zk];
    const hasTopHat = pal.styleType === "tophat" || pal.styleType === "tophat_color";
    const bg = pal.cssChipBg;
    const hoodie = pal.hoodieCss;
    const shorts = pal.shortsCss;

    return `
      <svg viewBox="0 0 32 36" width="${sz}" height="${sz}" aria-hidden="true" style="display:block;shape-rendering:crispEdges;">
        <rect x="1" y="1" width="30" height="34" rx="3" fill="${bg}" stroke="#1E1F22" stroke-width="1.5" />
        ${
          hasTopHat
            ? `<rect x="10" y="3" width="12" height="8" fill="#111215" />
               <rect x="17" y="4" width="3" height="1" fill="#FFFFFF" />
               <rect x="19" y="4" width="1" height="4" fill="#FFFFFF" />
               <rect x="11" y="9" width="6" height="1" fill="${pal.accentCss}" />
               <rect x="6" y="11" width="20" height="2" fill="#111215" />
               <rect x="9" y="13" width="14" height="8" fill="#111215" />
               <rect x="10" y="14" width="12" height="6" fill="#FFFFFF" />
               <rect x="13" y="16" width="2" height="3" fill="#111215" />
               <rect x="17" y="16" width="2" height="3" fill="#111215" />`
            : `<rect x="9" y="5" width="14" height="15" fill="#111215" />
               <rect x="10" y="6" width="12" height="13" fill="${hoodie}" />
               <rect x="11" y="9" width="10" height="8" fill="#FFFFFF" />
               <rect x="13" y="12" width="2" height="3" fill="#111215" />
               <rect x="17" y="12" width="2" height="3" fill="#111215" />`
        }
        <!-- Pixel Hoodie Body -->
        <rect x="7" y="21" width="18" height="9" fill="#111215" />
        <rect x="8" y="22" width="16" height="7" fill="${hoodie}" />
        <!-- GDG / < > Pixel Chest Emblem -->
        <rect x="11" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="15" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="19" y="23" width="2" height="2" fill="#FFFFFF" />
        <rect x="13" y="26" width="2" height="1.5" fill="#FF5145" />
        <rect x="12" y="27" width="2" height="1.5" fill="#428EFF" />
        <rect x="17" y="26" width="2" height="1.5" fill="#3EBC5C" />
        <rect x="18" y="27" width="2" height="1.5" fill="#FFBB00" />
        <!-- Pixel Shorts & Boots -->
        <rect x="10" y="30" width="12" height="3" fill="${shorts}" />
        <rect x="11" y="33" width="4" height="2" fill="#111215" />
        <rect x="17" y="33" width="4" height="2" fill="#111215" />
      </svg>
    `;
  }

  // ============================================================================
  // ASSET MANAGER (GLTFLoader + DRACOLoader)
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
      if (window.__GDG_3D_MANIFEST__) return window.__GDG_3D_MANIFEST__;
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
  // LIGHT-PIXEL 3D MATERIALS, TEXTURES & VOXEL/PIXEL-CRAFTED BUILDERS
  // ============================================================================
  function createMatteMaterial(THREE, hex, opts) {
    const o = opts || {};
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: o.roughness != null ? o.roughness : 0.84,
      metalness: o.metalness != null ? o.metalness : 0.02,
      emissive: o.emissive != null ? o.emissive : 0x000000,
      emissiveIntensity: o.emissiveIntensity != null ? o.emissiveIntensity : 0,
      transparent: false,
      opacity: 1,
    });
  }

  function createPixelDotFloorTexture(THREE, baseCss, dotCss) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.fillStyle = baseCss;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = dotCss;
    for (let y = 8; y < 64; y += 16) {
      for (let x = 8; x < 64; x += 16) {
        g.fillRect(x, y, 3, 3);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 6);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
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
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.fillStyle = "rgba(30, 31, 34, 0.14)";
    g.fillRect(10, 10, 44, 44);
    g.fillStyle = "rgba(30, 31, 34, 0.08)";
    g.fillRect(6, 6, 52, 52);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  // 1. SINGLE OFFICIAL GDG-HUST PIXEL WALL SIGNBOARD (Mounted on Back-Right Wall ONLY!)
  function createGdgWallBannerTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;

    g.fillStyle = "#FFFDF9";
    g.fillRect(0, 0, 512, 128);
    g.lineWidth = 8;
    g.strokeStyle = "#1E1F22";
    g.strokeRect(4, 4, 504, 120);

    // 4-Color Pixel Bottom Ribbon
    ["#428EFF", "#FF5145", "#FFBB00", "#3EBC5C"].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(8 + i * 124, 110, 124, 10);
    });

    // Crisp Pixel `< >` GDG Emblem
    const px = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    px(44, 34, 24, 12, "#FF5145");
    px(32, 46, 24, 12, "#FF5145");
    px(24, 58, 24, 12, "#428EFF");
    px(36, 70, 28, 12, "#428EFF");

    px(82, 34, 24, 12, "#3EBC5C");
    px(94, 46, 24, 12, "#3EBC5C");
    px(102, 58, 24, 12, "#FFBB00");
    px(86, 70, 28, 12, "#FFBB00");

    g.fillStyle = "#1E1F22";
    g.font = "900 30px 'Google Sans', 'Plus Jakarta Sans', sans-serif";
    g.fillText("GDG on Campus · HUST", 148, 60);
    g.fillStyle = "#494E56";
    g.font = "800 17px 'Google Sans', 'Plus Jakarta Sans', sans-serif";
    g.fillText("BAN OPERATION GEN 6 · PIXEL CLUBHOUSE", 150, 90);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  // 2. OFFICIAL HUST UNIVERSITY (`ĐẠI HỌC BÁCH KHOA HÀ NỘI`) PIXEL CREST SIGNBOARD (Mounted on Back-Left Wall!)
  function createHustUniversityLogoTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 448;
    c.height = 144;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;

    // Bách Khoa Crimson-Red & Cream Plaque
    g.fillStyle = "#FFFDF9";
    g.fillRect(0, 0, 448, 144);
    g.lineWidth = 8;
    g.strokeStyle = "#1E1F22";
    g.strokeRect(4, 4, 440, 136);

    // Left Crimson HUST Shield Crest with Gold Star, Open Book & Gear/Torch!
    g.fillStyle = "#C8102E";
    g.fillRect(22, 20, 88, 96);
    g.strokeStyle = "#1E1F22";
    g.lineWidth = 4;
    g.strokeRect(22, 20, 88, 96);

    // Gold inner crest & pixel torch/book/compass inside HUST shield
    g.fillStyle = "#FFCC00";
    g.fillRect(60, 30, 12, 12); // Gold star/flame
    g.fillRect(54, 42, 24, 8);
    g.fillStyle = "#FFFFFF";
    g.fillRect(36, 58, 26, 22); // Left book page
    g.fillRect(68, 58, 26, 22); // Right book page
    g.fillStyle = "#FFCC00";
    g.fillRect(36, 86, 60, 18); // HUST Gold Ribbon
    g.fillStyle = "#C8102E";
    g.font = "900 15px sans-serif";
    g.fillText("1956", 48, 100);

    // Bold HUST Typography on Right
    g.fillStyle = "#C8102E";
    g.font = "900 44px 'Google Sans', 'Plus Jakarta Sans', sans-serif";
    g.fillText("HUST", 130, 66);

    g.fillStyle = "#1E1F22";
    g.font = "900 18px 'Google Sans', 'Plus Jakarta Sans', sans-serif";
    g.fillText("ĐẠI HỌC BÁCH KHOA HÀ NỘI", 132, 95);

    g.fillStyle = "#6C727C";
    g.font = "800 13px 'Google Sans', sans-serif";
    g.fillText("ONE LOVE · ONE FUTURE", 132, 116);

    // Bottom Bách Khoa Crimson-Gold Bar
    g.fillStyle = "#C8102E";
    g.fillRect(8, 126, 320, 10);
    g.fillStyle = "#FFCC00";
    g.fillRect(328, 126, 112, 10);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  function createWallBoardHeaderTexture(THREE, title, subtitle, bgHex, accentHex) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 112;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.fillStyle = bgHex;
    g.fillRect(0, 0, 512, 112);
    g.fillStyle = accentHex;
    g.fillRect(0, 0, 512, 22);
    g.strokeStyle = "#1E1F22";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 506, 106);

    g.fillStyle = "#1E1F22";
    g.font = "900 28px system-ui, sans-serif";
    g.fillText(title, 20, 62);
    g.fillStyle = "#475569";
    g.font = "700 18px system-ui, sans-serif";
    g.fillText(subtitle, 20, 90);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    return tex;
  }

  // ---------- 2.5D PIXEL-STANDEE 3D CHARACTER (`blackHat` & `hust` facing Isometric Camera!) ----------
  // Isometric camera sits at (+X, +Y, +Z), so yaw = Math.PI / 4 faces camera orthogonally with ZERO distortion!
  const ISO_BILLBOARD_YAW = Math.PI / 4;
  const spriteTexCache = {};

  function getCharacterPoseTexture(THREE, zk, pose) {
    const key = zk + "_" + pose;
    if (spriteTexCache[key]) return spriteTexCache[key];
    const pal = ZONE_PALETTES[zk];
    const canvas = drawClubPixelCharacterCanvas(pal, pose);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    spriteTexCache[key] = tex;
    return tex;
  }

  function buildClubPixelStandee3D(THREE, person, zk, mode) {
    const isRoaming = mode === "roaming";
    const group = new THREE.Group();
    const initialPose = isRoaming ? "idle" : "seated";
    const tex = getCharacterPoseTexture(THREE, zk, initialPose);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.85,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    const h = isRoaming ? 1.56 : 1.38;
    const w = h * (32 / 44);
    const spritePlane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    spritePlane.position.set(0, isRoaming ? h * 0.5 : 0.84, isRoaming ? 0 : 0.34);
    spritePlane.rotation.y = ISO_BILLBOARD_YAW;
    spritePlane.castShadow = true;
    group.add(spritePlane);

    if (isRoaming) {
      // Pixel Golden Pointer Overhead (`▼ BẠN`) so user spots their roaming character immediately!
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.16),
        createMatteMaterial(THREE, 0xffbb00, { roughness: 0.5, emissive: 0xffbb00, emissiveIntensity: 0.35 })
      );
      crown.position.set(0, h + 0.22, 0);
      crown.rotation.set(Math.PI / 4, Math.PI / 4, 0);
      group.add(crown);
      group.userData.selfDiamond = crown;
    }

    group.userData.spritePlane = spritePlane;
    group.userData.spriteMat = mat;
    group.userData.zoneKey = zk;
    group.userData.mode = mode;
    group.userData.setPose = (poseName) => {
      mat.map = getCharacterPoseTexture(THREE, zk, poseName);
      mat.needsUpdate = true;
    };
    return group;
  }

  // ---------- 2 CUTAWAY WALLS + 1 GDG LOGO + 1 HUST LOGO + PIXEL BOOKSHELVES ----------
  function buildCutawayWallsAndLibrary3D(THREE) {
    const Box = THREE.BoxGeometry;
    const archGroup = new THREE.Group();
    archGroup.name = "arch_cutaway_walls";

    const wallMat = createMatteMaterial(THREE, 0xfffdf7, { roughness: 0.88 });
    const trimDarkMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.72 });
    const oakWoodMat = createMatteMaterial(THREE, 0xe2c290, { roughness: 0.8 });
    const creamShelfMat = createMatteMaterial(THREE, 0xffffff, { roughness: 0.76 });

    // 1. Back-Right Wall (Z = -8.35)
    const rightWall = new THREE.Mesh(new Box(20.8, 4.1, 0.34), wallMat);
    rightWall.position.set(-0.5, 2.02, -8.35);
    archGroup.add(rightWall);

    const rightTopCap = new THREE.Mesh(new Box(20.88, 0.14, 0.42), trimDarkMat);
    rightTopCap.position.set(-0.5, 4.10, -8.35);
    archGroup.add(rightTopCap);

    // 2. Back-Left Wall (X = -10.75)
    const leftWall = new THREE.Mesh(new Box(0.34, 4.1, 16.7), wallMat);
    leftWall.position.set(-10.75, 2.02, 0.0);
    archGroup.add(leftWall);

    const leftTopCap = new THREE.Mesh(new Box(0.42, 0.14, 16.78), trimDarkMat);
    leftTopCap.position.set(-10.75, 4.10, 0.0);
    archGroup.add(leftTopCap);

    // Corner Pixel Pillar
    const cornerPillar = new THREE.Mesh(new Box(0.42, 4.18, 0.42), trimDarkMat);
    cornerPillar.position.set(-10.75, 2.06, -8.35);
    archGroup.add(cornerPillar);

    // 4-Color Google Pixel Baseboard Stripe
    const googleHexes = [0x428eff, 0xff5145, 0xffbb00, 0x3ebc5c];
    googleHexes.forEach((hex, i) => {
      const segR = new THREE.Mesh(new Box(5.05, 0.16, 0.08), createMatteMaterial(THREE, hex));
      segR.position.set(-8.0 + i * 5.05, 0.12, -8.14);
      archGroup.add(segR);

      const segL = new THREE.Mesh(new Box(0.08, 0.16, 4.05), createMatteMaterial(THREE, hex));
      segL.position.set(-10.54, 0.12, -6.0 + i * 4.05);
      archGroup.add(segL);
    });

    // 3A. ONLY 1 GDG-HUST LOGO SIGNBOARD (On Back-Right Wall!)
    const gdgFrame = new THREE.Mesh(new Box(5.2, 1.36, 0.14), trimDarkMat);
    gdgFrame.position.set(-2.5, 2.58, -8.12);
    archGroup.add(gdgFrame);

    const gdgBannerTex = createGdgWallBannerTexture(THREE);
    const gdgFace = new THREE.Mesh(
      new THREE.PlaneGeometry(5.02, 1.20),
      new THREE.MeshStandardMaterial({ map: gdgBannerTex, roughness: 0.6 })
    );
    gdgFace.position.set(-2.5, 2.58, -8.04);
    archGroup.add(gdgFace);

    // 3B. OFFICIAL HUST UNIVERSITY (`ĐẠI HỌC BÁCH KHOA HÀ NỘI`) SIGNBOARD ON BACK-LEFT WALL!
    const hustFrame = new THREE.Mesh(new Box(0.14, 1.28, 3.85), trimDarkMat);
    hustFrame.position.set(-10.52, 2.76, 3.35);
    archGroup.add(hustFrame);

    const hustLogoTex = createHustUniversityLogoTexture(THREE);
    const hustFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.68, 1.14),
      new THREE.MeshStandardMaterial({ map: hustLogoTex, roughness: 0.6 })
    );
    hustFace.position.set(-10.44, 2.76, 3.35);
    hustFace.rotation.y = Math.PI / 2;
    archGroup.add(hustFace);

    // Helper: Crisp Voxel Books & Plants on Shelves
    function addBooksOnPlank(parent, plankLen, isAlongZ) {
      const bookColors = [0x428eff, 0xff5145, 0xffbb00, 0x3ebc5c, 0xfffdf8, 0x1e1f22];
      let cursor = -plankLen * 0.42;
      let bIdx = 0;
      while (cursor < plankLen * 0.34) {
        const bw = 0.085 + (bIdx % 3) * 0.025;
        const bh = 0.28 + (bIdx % 4) * 0.045;
        const bookMat = createMatteMaterial(THREE, bookColors[bIdx % bookColors.length], { roughness: 0.78 });
        const book = new THREE.Mesh(new Box(isAlongZ ? 0.22 : bw, bh, isAlongZ ? bw : 0.22), bookMat);
        if (isAlongZ) book.position.set(0.02, bh / 2 + 0.04, cursor);
        else book.position.set(cursor, bh / 2 + 0.04, 0.02);
        parent.add(book);
        cursor += bw + 0.02;
        bIdx++;
      }
      const pot = new THREE.Mesh(new Box(0.15, 0.14, 0.15), creamShelfMat);
      const leaf = new THREE.Mesh(new Box(0.19, 0.19, 0.19), createMatteMaterial(THREE, 0x3ebc5c));
      if (isAlongZ) {
        pot.position.set(0.02, 0.10, plankLen * 0.39);
        leaf.position.set(0.02, 0.24, plankLen * 0.39);
      } else {
        pot.position.set(plankLen * 0.39, 0.10, 0.02);
        leaf.position.set(plankLen * 0.39, 0.24, 0.02);
      }
      parent.add(pot);
      parent.add(leaf);
    }

    // 4. Floating Pixel Wall Shelves (`kệ sách treo tường`)
    [
      { x: 8.0, y: 2.28, z: -8.02, len: 2.3, alongZ: false },
      { x: 8.0, y: 3.04, z: -8.02, len: 2.3, alongZ: false },
      { x: -10.42, y: 2.35, z: -6.1, len: 2.2, alongZ: true },
      { x: -10.42, y: 3.10, z: -6.1, len: 2.2, alongZ: true },
      { x: -10.42, y: 2.15, z: 6.4, len: 2.2, alongZ: true },
    ].forEach((sh) => {
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(sh.x, sh.y, sh.z);
      const plank = new THREE.Mesh(
        new Box(sh.alongZ ? 0.34 : sh.len, 0.08, sh.alongZ ? sh.len : 0.34),
        oakWoodMat
      );
      shelfGroup.add(plank);
      const trim = new THREE.Mesh(
        new Box(sh.alongZ ? 0.36 : sh.len + 0.02, 0.025, sh.alongZ ? sh.len + 0.02 : 0.36),
        trimDarkMat
      );
      trim.position.y = -0.045;
      shelfGroup.add(trim);
      addBooksOnPlank(shelfGroup, sh.len, sh.alongZ);
      archGroup.add(shelfGroup);
    });

    // 5. Tall Voxel Bookcases (`tủ sách lớn` — Warm Oak Body + Colorful GDG Books Visible!)
    function buildTallBookcase(x, z, alongZ) {
      const bc = new THREE.Group();
      bc.position.set(x, 0, z);
      const w = alongZ ? 0.56 : 1.75;
      const d = alongZ ? 1.75 : 0.56;
      const frame = new THREE.Mesh(new Box(w, 2.52, d), oakWoodMat);
      frame.position.y = 1.26;
      bc.add(frame);

      const topCap = new THREE.Mesh(new Box(w + 0.06, 0.08, d + 0.06), trimDarkMat);
      topCap.position.y = 2.55;
      bc.add(topCap);

      const innerW = alongZ ? 0.14 : 1.52;
      const innerD = alongZ ? 1.52 : 0.14;
      const recess = new THREE.Mesh(new Box(innerW, 2.28, innerD), creamShelfMat);
      recess.position.set(alongZ ? 0.22 : 0, 1.28, alongZ ? 0 : 0.22);
      bc.add(recess);

      [0.58, 1.24, 1.90].forEach((sy) => {
        const tier = new THREE.Group();
        tier.position.set(alongZ ? 0.20 : 0, sy, alongZ ? 0 : 0.20);
        const divider = new THREE.Mesh(
          new Box(alongZ ? 0.30 : 1.60, 0.06, alongZ ? 1.60 : 0.30),
          oakWoodMat
        );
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

  // ---------- CRISP VOXEL / PIXEL-3D DESK POD + CLUB MASCOT STANDEE ----------
  function buildProceduralDeskPod3D(THREE, slot, person, zk, pal, shadowTex) {
    const Box = THREE.BoxGeometry;
    const pod = new THREE.Group();
    pod.name = `desk_${slot.code}`;
    pod.position.set(slot.x, 0, slot.z);

    const darkEdgeMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.72 });

    // Pixel Ground Contact Shadow
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.125;
    shadowPlane.userData.noCastShadow = true;
    pod.add(shadowPlane);

    // 1. Pixel-Framed Floor Pad (`pad_<CODE>`)
    const padBorder = new THREE.Mesh(new Box(2.14, 0.06, 2.20), darkEdgeMat);
    padBorder.position.set(0, 0.13, 0.05);
    pod.add(padBorder);

    const padMat = createMatteMaterial(THREE, pal.padHex, { roughness: 0.82 });
    const padMesh = new THREE.Mesh(new Box(2.04, 0.08, 2.10), padMat);
    padMesh.name = `pad_${slot.code}`;
    padMesh.position.set(0, 0.15, 0.05);
    padMesh.userData.baseY = 0.15;
    pod.add(padMesh);

    // 2. Crisp Voxel Desk Partition
    const wallMat = createMatteMaterial(THREE, pal.wallHex, { roughness: 0.85 });
    const backScreen = new THREE.Mesh(new Box(1.74, 0.60, 0.07), wallMat);
    backScreen.position.set(0, 0.88, -0.52);
    pod.add(backScreen);
    const backTrim = new THREE.Mesh(new Box(1.76, 0.035, 0.09), darkEdgeMat);
    backTrim.position.set(0, 1.19, -0.52);
    pod.add(backTrim);

    const sideWing = new THREE.Mesh(new Box(0.07, 0.60, 0.68), wallMat);
    sideWing.position.set(-0.84, 0.88, -0.20);
    pod.add(sideWing);

    // 3. Pixel-Block Tabletop + Legs + Drawer
    const woodMat = createMatteMaterial(THREE, person && person.role === "admin" ? 0xf2d7a8 : 0xfffdf8, {
      roughness: 0.78,
    });
    const legWoodMat = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.8 });
    const whiteCabinetMat = createMatteMaterial(THREE, 0xffffff, { roughness: 0.76 });

    const tabletop = new THREE.Mesh(new Box(1.68, 0.08, 0.88), woodMat);
    tabletop.position.set(0, 0.73, -0.08);
    pod.add(tabletop);

    [
      [-0.74, -0.42],
      [-0.74, 0.24],
      [0.74, -0.42],
      [0.74, 0.24],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new Box(0.06, 0.56, 0.06), legWoodMat);
      leg.position.set(lx, 0.44, lz);
      pod.add(leg);
    });

    const drawer = new THREE.Mesh(new Box(0.44, 0.48, 0.70), whiteCabinetMat);
    drawer.position.set(0.52, 0.44, -0.08);
    pod.add(drawer);

    // 4. Voxel Swivel Chair
    const chairGroup = new THREE.Group();
    chairGroup.position.set(0, 0, 0.42);
    const chairSeat = new THREE.Mesh(new Box(0.54, 0.08, 0.50), whiteCabinetMat);
    chairSeat.position.y = 0.43;
    chairGroup.add(chairSeat);
    const chairStem = new THREE.Mesh(new Box(0.08, 0.24, 0.08), darkEdgeMat);
    chairStem.position.y = 0.30;
    chairGroup.add(chairStem);
    const chairBack = new THREE.Mesh(new Box(0.52, 0.44, 0.09), padMat);
    chairBack.position.set(0, 0.68, 0.22);
    chairGroup.add(chairBack);
    pod.add(chairGroup);

    // 5. Pixel Monitor + Glowing Screen (`screen_<CODE>`)
    const activeWorkGroup = new THREE.Group();
    const stand = new THREE.Mesh(new Box(0.16, 0.20, 0.10), darkEdgeMat);
    stand.position.set(0, 0.86, -0.32);
    activeWorkGroup.add(stand);

    const bezel = new THREE.Mesh(new Box(0.82, 0.48, 0.06), darkEdgeMat);
    bezel.position.set(0, 1.07, -0.30);
    activeWorkGroup.add(bezel);

    const screenMat = createMatteMaterial(THREE, pal.screenHex, {
      roughness: 0.35,
      emissive: pal.screenHex,
      emissiveIntensity: 0.55,
    });
    const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.38), screenMat);
    screenFace.name = `screen_${slot.code}`;
    screenFace.position.set(0, 1.07, -0.268);
    activeWorkGroup.add(screenFace);

    const kb = new THREE.Mesh(new Box(0.44, 0.025, 0.16), whiteCabinetMat);
    kb.position.set(0, 0.78, -0.02);
    activeWorkGroup.add(kb);
    pod.add(activeWorkGroup);

    // 6. Closed Folded Laptop (`laptop_closed_<CODE>`)
    const closedLaptop = new THREE.Mesh(
      new Box(0.46, 0.04, 0.32),
      createMatteMaterial(THREE, 0xcbd5e1, { roughness: 0.5 })
    );
    closedLaptop.name = `laptop_closed_${slot.code}`;
    closedLaptop.position.set(0, 0.79, -0.06);
    pod.add(closedLaptop);

    // 7. Pixel Desk Lamp + Urgent Sticky Notes
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-0.60, 0.77, -0.26);
    const lampMetal = createMatteMaterial(THREE, 0xffbb00, { roughness: 0.65 });
    const lampBase = new THREE.Mesh(new Box(0.18, 0.04, 0.18), darkEdgeMat);
    lampGroup.add(lampBase);
    const lampArm = new THREE.Mesh(new Box(0.04, 0.36, 0.04), lampMetal);
    lampArm.position.set(0.02, 0.19, 0);
    lampGroup.add(lampArm);
    const lampShade = new THREE.Mesh(new Box(0.20, 0.12, 0.20), lampMetal);
    lampShade.position.set(0.08, 0.36, 0.04);
    lampGroup.add(lampShade);

    const bulbMat = createMatteMaterial(THREE, 0xfff3c4, {
      roughness: 0.3,
      emissive: 0xffa726,
      emissiveIntensity: 0,
    });
    const lampBulb = new THREE.Mesh(new Box(0.09, 0.07, 0.09), bulbMat);
    lampBulb.name = `lamp_urgent_${slot.code}`;
    lampBulb.position.set(0.08, 0.30, 0.04);
    lampGroup.add(lampBulb);
    pod.add(lampGroup);

    const stickyGroup = new THREE.Group();
    stickyGroup.name = `sticky_urgent_${slot.code}`;
    const redNoteMat = createMatteMaterial(THREE, 0xff5145, {
      roughness: 0.72,
      emissive: 0xff3b30,
      emissiveIntensity: 0.25,
    });
    const s1 = new THREE.Mesh(new Box(0.12, 0.12, 0.015), redNoteMat);
    s1.position.set(0.32, 0.96, -0.265);
    stickyGroup.add(s1);
    const s2 = new THREE.Mesh(new Box(0.12, 0.018, 0.12), redNoteMat);
    s2.position.set(-0.34, 0.78, 0.12);
    stickyGroup.add(s2);
    pod.add(stickyGroup);

    // 8. Voxel Mug & Plant
    const mug = new THREE.Mesh(new Box(0.10, 0.12, 0.10), padMat);
    mug.position.set(0.58, 0.83, 0.08);
    pod.add(mug);

    // 9. AUTHENTIC CLUB PIXEL CHARACTER STANDEE (`member_<CODE>`)!
    const charGroup = buildClubPixelStandee3D(THREE, person, zk, "seated");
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

  // Build the 5 Functional 3D Props + Official `cat.png` Wizard Cat Standee!
  function buildProceduralProps3D(THREE, shadowTex, basePrefix) {
    const Box = THREE.BoxGeometry;
    const darkFrame = createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.72 });
    const map = {};

    PERIMETER_PROPS.forEach((p) => {
      const g = new THREE.Group();
      g.name = p.meshName;
      g.position.set(p.x, 0, p.z);

      if (p.id === "vault") {
        const outer = new THREE.Mesh(new Box(1.62, 1.70, 1.42), darkFrame);
        outer.position.y = 0.85;
        g.add(outer);
        const safe = new THREE.Mesh(
          new Box(1.52, 1.60, 1.34),
          createMatteMaterial(THREE, 0xc9dcd3, { roughness: 0.78 })
        );
        safe.position.y = 0.85;
        g.add(safe);
        const door = new THREE.Mesh(
          new Box(1.18, 1.26, 0.10),
          createMatteMaterial(THREE, 0xe8f3ee, { roughness: 0.72 })
        );
        door.position.set(0, 0.85, 0.68);
        g.add(door);
        const wheel = new THREE.Mesh(
          new Box(0.36, 0.36, 0.08),
          createMatteMaterial(THREE, 0xffbb00, { roughness: 0.5 })
        );
        wheel.position.set(0, 0.85, 0.74);
        wheel.rotation.z = Math.PI / 4;
        g.add(wheel);
      } else if (p.id === "roadmap") {
        const frame = new THREE.Mesh(new Box(0.16, 1.82, 3.15), darkFrame);
        frame.position.set(-0.55, 2.12, 0);
        g.add(frame);

        const board = new THREE.Mesh(
          new Box(0.12, 1.68, 3.00),
          createMatteMaterial(THREE, 0xfffdf8, { roughness: 0.72 })
        );
        board.position.set(-0.50, 2.12, 0);
        g.add(board);

        const headTex = createWallBoardHeaderTexture(
          THREE,
          "LỊCH SỰ KIỆN GEN 6",
          "TIMELINE 12 SỰ KIỆN CLB",
          "#FFF5CC",
          "#FFBB00"
        );
        const headStrip = new THREE.Mesh(
          new THREE.PlaneGeometry(2.85, 0.44),
          new THREE.MeshStandardMaterial({ map: headTex, roughness: 0.6 })
        );
        headStrip.position.set(-0.43, 2.68, 0);
        headStrip.rotation.y = Math.PI / 2;
        g.add(headStrip);

        [
          [-0.85, 2.22, 0x428eff, 1.05],
          [-0.15, 1.90, 0xff5145, 1.25],
          [0.55, 1.58, 0x3ebc5c, 1.10],
        ].forEach(([bz, by, col, len]) => {
          const bar = new THREE.Mesh(new Box(0.06, 0.20, len), createMatteMaterial(THREE, col));
          bar.position.set(-0.43, by, bz);
          g.add(bar);
        });
      } else if (p.id === "keeptrack") {
        const cabBorder = new THREE.Mesh(new Box(1.22, 1.68, 1.92), darkFrame);
        cabBorder.position.set(-0.35, 0.84, -0.15);
        g.add(cabBorder);
        const cab = new THREE.Mesh(
          new Box(1.14, 1.60, 1.84),
          createMatteMaterial(THREE, 0x9ce3b0, { roughness: 0.8 })
        );
        cab.position.set(-0.35, 0.84, -0.15);
        g.add(cab);
        [0.42, 0.88, 1.32].forEach((dy) => {
          const handle = new THREE.Mesh(new Box(0.08, 0.06, 0.48), darkFrame);
          handle.position.set(0.24, dy, -0.15);
          g.add(handle);
        });
        const pot = new THREE.Mesh(new Box(0.46, 0.42, 0.46), createMatteMaterial(THREE, 0xfffdf8));
        pot.position.set(-0.2, 0.22, 1.18);
        g.add(pot);
        const leaf = new THREE.Mesh(new Box(0.56, 0.56, 0.56), createMatteMaterial(THREE, 0x3ebc5c));
        leaf.position.set(-0.2, 0.68, 1.18);
        g.add(leaf);
      } else if (p.id === "kanban") {
        const frame = new THREE.Mesh(new Box(4.25, 2.05, 0.16), darkFrame);
        frame.position.set(0, 2.28, -0.55);
        g.add(frame);

        const board = new THREE.Mesh(
          new Box(4.08, 1.90, 0.12),
          createMatteMaterial(THREE, 0xfffdf8, { roughness: 0.74 })
        );
        board.position.set(0, 2.28, -0.50);
        g.add(board);

        const headTex = createWallBoardHeaderTexture(
          THREE,
          "BẢNG VIỆC & THÔNG BÁO",
          "KANBAN 4 MÀU · BẤM ĐỂ XEM",
          "#E8F2FF",
          "#428EFF"
        );
        const headBanner = new THREE.Mesh(
          new THREE.PlaneGeometry(3.86, 0.46),
          new THREE.MeshStandardMaterial({ map: headTex, roughness: 0.6 })
        );
        headBanner.position.set(0, 2.92, -0.42);
        g.add(headBanner);

        const cols = [0xffbb00, 0x428eff, 0xff5145, 0x3ebc5c];
        cols.forEach((hex, idx) => {
          const cx = -1.42 + idx * 0.95;
          for (let r = 0; r < 2; r++) {
            const card = new THREE.Mesh(new Box(0.72, 0.36, 0.05), createMatteMaterial(THREE, hex));
            card.position.set(cx, 2.32 - r * 0.50, -0.41);
            g.add(card);
          }
        });
      } else if (p.id === "pr_hub") {
        const sofaMat = createMatteMaterial(THREE, 0xff8c83, { roughness: 0.84 });
        const sofaEdge = new THREE.Mesh(new Box(1.92, 0.40, 0.98), darkFrame);
        sofaEdge.position.set(0, 0.22, 0.35);
        g.add(sofaEdge);
        const seat = new THREE.Mesh(new Box(1.84, 0.36, 0.90), sofaMat);
        seat.position.set(0, 0.25, 0.35);
        g.add(seat);
        const back = new THREE.Mesh(new Box(1.84, 0.52, 0.26), sofaMat);
        back.position.set(0, 0.54, 0.68);
        g.add(back);

        // OFFICIAL `cat.png` PIXEL WIZARD CAT MASCOT FROM `@[Design]`!
        const catSrc =
          window.__GDG_ASSETS__ &&
          Object.values(window.__GDG_ASSETS__).find((v, idx, arr) => false)
            ? ""
            : basePrefix + "assets/club/cat.png";
        const catTexLoader = new THREE.TextureLoader();
        // Inline fallback pixel cat canvas in case data-uri lookup is needed, then swapped with exact cat.png!
        const catCanvas = document.createElement("canvas");
        catCanvas.width = 24;
        catCanvas.height = 22;
        const cg = catCanvas.getContext("2d");
        cg.fillStyle = "#111215";
        cg.fillRect(4, 3, 14, 12);
        cg.fillRect(4, 1, 4, 3);
        cg.fillRect(14, 1, 4, 3);
        cg.fillStyle = "#E5B83B";
        cg.fillRect(6, 7, 5, 4);
        cg.fillRect(12, 7, 5, 4);
        cg.fillStyle = "#494E56";
        cg.fillRect(6, 15, 10, 6);
        const fallbackCatTex = new THREE.CanvasTexture(catCanvas);
        fallbackCatTex.magFilter = THREE.NearestFilter;

        const catMat = new THREE.MeshStandardMaterial({
          map: fallbackCatTex,
          transparent: true,
          alphaTest: 0.4,
          roughness: 0.85,
          side: THREE.DoubleSide,
        });

        // Try loading exact `assets/club/cat.png` (or embedded image element)
        const catImgUrl = "assets/club/cat.png";
        catTexLoader.load(
          catImgUrl.startsWith("data:") ? catImgUrl : catSrc,
          (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            loadedTex.magFilter = THREE.NearestFilter;
            loadedTex.minFilter = THREE.NearestFilter;
            catMat.map = loadedTex;
            catMat.needsUpdate = true;
          },
          undefined,
          () => {}
        );

        const catPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.86), catMat);
        catPlane.position.set(-0.75, 0.56, -0.45);
        catPlane.rotation.y = ISO_BILLBOARD_YAW;
        catPlane.castShadow = true;
        g.add(catPlane);

        const cTable = new THREE.Mesh(new Box(0.84, 0.08, 0.84), createMatteMaterial(THREE, 0xf2d7a8));
        cTable.position.set(0.15, 0.36, -0.45);
        g.add(cTable);
        const cLeg = new THREE.Mesh(new Box(0.14, 0.32, 0.14), darkFrame);
        cLeg.position.set(0.15, 0.18, -0.45);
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
  // MAIN ENTRY: RENDER PIXEL-HARMONIZED 3D CLUBHOUSE INTO #home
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
      <section class="fg-office-shell" aria-label="Văn phòng Pixel 3D GDG-HUST Operation">
        <!-- Pixel-Framed Studio Header -->
        <div class="fg-studio-header">
          <div class="fg-title-group">
            <img src="assets/club/blackHat.png" alt="" class="px-art" style="height:38px;width:auto;" />
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="fg-pill-kicker">
                  <i class="fg-live-dot"></i>PIXEL 3D CLUBHOUSE
                </span>
                <h1 class="fg-heading">Văn phòng GDG-HUST · Chào ${esc(shortNameOf(me.name))}</h1>
              </div>
              <p id="fg-sub-stats" class="fg-subtitle"></p>
            </div>
          </div>

          <div class="fg-header-actions">
            <button type="button" id="fg-btn-wave-all" class="btn btn-sm" title="Giơ tay Hooray chào cả văn phòng">
              <img src="assets/club/hooray.png" alt="" class="px-art" style="height:14px;width:auto;" />
              <span>Chào cả phòng</span>
            </button>
            <button type="button" id="fg-btn-my-desk" class="btn btn-yellow btn-sm">
              <span>Bàn của tôi (${esc(myRecord.code)})</span>
            </button>
          </div>
        </div>

        <!-- 3D Isometric Viewport Framed in Neo-Brutalist Pixel Border -->
        <div id="fg-stage-container" class="fg-stage-container">
          <div id="three-canvas-mount" class="three-canvas-mount"></div>

          <!-- Floating 5 Wall/Corner Prop Pills -->
          <div id="fg-prop-pills" class="fg-prop-pills"></div>

          <!-- Live 3D Pixel Speech Bubble -->
          <div id="fg-speech-bubble" class="fg-3d-speech-bubble hidden" aria-live="polite"></div>

          <!-- Hover Pixel Tooltip -->
          <div id="fg-hover-tooltip" class="fg-hover-tooltip hidden" role="tooltip"></div>

          <!-- Right Pixel-Framed Drawer Panel -->
          <aside id="fg-focus-panel" class="fg-focus-panel hidden" aria-live="polite"></aside>

          <!-- Bottom-Left Hint -->
          <div id="fg-camera-hint" class="fg-camera-hint">
            Bấm sàn hoặc bàn đồng đội để đi bộ sang thăm & chào hỏi · Bấm bảng trên tường để mở lịch/việc
          </div>
        </div>

        <!-- Bottom 12-Desk Pixel Quick Bar -->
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
    scene.background = new THREE.Color(0xfaf6ee);
    scene.fog = new THREE.Fog(0xfaf6ee, 44, 80);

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
    if ("environmentIntensity" in scene) scene.environmentIntensity = 0.34;

    const hemiLight = new THREE.HemisphereLight(0xfffdf9, 0xe8e0cf, 0.96);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.3);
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
    dirLight.shadow.radius = 2.5;
    scene.add(dirLight);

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

    // ---------- Build Pixel Dot-Grid Studio Plinth, 2 Walls (1 GDG + 1 HUST), 4 Islands, 12 Desks & Roaming Mascot ----------
    const shadowTex = createContactShadowTexture(THREE);
    const floorDotTex = createPixelDotFloorTexture(THREE, "#F5EFE2", "#DCD2BD");
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    const plinthBorder = new THREE.Mesh(
      new THREE.BoxGeometry(22.0, 0.22, 17.4),
      createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.8 })
    );
    plinthBorder.position.set(-0.6, -0.15, 0.0);
    worldRoot.add(plinthBorder);

    const studioPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(21.76, 0.24, 17.16),
      new THREE.MeshStandardMaterial({ map: floorDotTex, roughness: 0.9 })
    );
    studioPlinth.name = "studio_floor";
    studioPlinth.position.set(-0.6, -0.11, 0.0);
    studioPlinth.receiveShadow = true;
    worldRoot.add(studioPlinth);

    const archBackdropGroup = buildCutawayWallsAndLibrary3D(THREE);
    worldRoot.add(archBackdropGroup);

    const zoneMeshes = {};
    ZONE_ISLANDS_LAYOUT.forEach((z) => {
      const pal = ZONE_PALETTES[z.key];
      const islandGroup = new THREE.Group();
      islandGroup.name = z.meshName;
      islandGroup.position.set(z.x, 0, z.z);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(z.w + 0.12, 0.10, z.d + 0.12),
        createMatteMaterial(THREE, 0x1e1f22, { roughness: 0.8 })
      );
      border.position.y = 0.04;
      islandGroup.add(border);

      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(z.w, 0.12, z.d),
        createMatteMaterial(THREE, pal.islandHex, { roughness: 0.84 })
      );
      rug.position.y = 0.06;
      rug.receiveShadow = true;
      islandGroup.add(rug);

      islandGroup.userData = {
        baseY: 0,
        fadeMaterials: collectFadeableMaterials(islandGroup),
      };
      worldRoot.add(islandGroup);
      zoneMeshes[z.key] = islandGroup;
    });

    const deskPodMap = {};
    deskRecords.forEach((rec) => {
      const pod = buildProceduralDeskPod3D(THREE, rec.slot, rec.person, rec.zoneKey, rec.pal, shadowTex);
      worldRoot.add(pod);
      deskPodMap[rec.code] = pod;
    });

    const assetManager = new StudioAssetManager(THREE);
    const propGroupMap = buildProceduralProps3D(THREE, shadowTex, assetManager.basePrefix);
    Object.values(propGroupMap).forEach((pg) => worldRoot.add(pg));

    // ---------- Live Roaming Club Pixel Mascot (`meRoamer`) ----------
    const meRoamer = buildClubPixelStandee3D(THREE, me, myRecord.zoneKey, "roaming");
    meRoamer.name = "roamer_me";
    meRoamer.position.set(myRecord.slot.x - 1.16, 0.12, myRecord.slot.z + 0.88);
    meRoamer.userData.baseY = 0.12;
    meRoamer.userData.isWalking = false;
    meRoamer.userData.fadeMaterials = collectFadeableMaterials(meRoamer);
    worldRoot.add(meRoamer);

    function waveCharacter3D(charObj) {
      if (!charObj || !charObj.userData) return;
      if (charObj.userData.setPose) {
        charObj.userData.setPose("hooray");
        setTimeout(() => {
          if (charObj.userData.setPose) {
            charObj.userData.setPose(charObj === meRoamer ? "idle" : "seated");
          }
        }, 1200);
      }
      gsap.fromTo(
        charObj.position,
        { y: charObj.userData.baseY || 0 },
        { y: (charObj.userData.baseY || 0) + 0.26, duration: 0.16, yoyo: true, repeat: 3, ease: "power2.out" }
      );
    }

    function walkMeToSpot(tx, tz, onArrive) {
      const clampedX = Math.max(-9.2, Math.min(8.4, tx));
      const clampedZ = Math.max(-6.8, Math.min(6.8, tz));
      const dist = Math.hypot(clampedX - meRoamer.position.x, clampedZ - meRoamer.position.z);

      gsap.killTweensOf(meRoamer.position);
      meRoamer.userData.isWalking = true;
      const walkDur = Math.min(1.25, Math.max(0.26, dist * 0.11));

      gsap.to(meRoamer.position, {
        x: clampedX,
        z: clampedZ,
        duration: walkDur,
        ease: "power2.inOut",
        onComplete: () => {
          meRoamer.userData.isWalking = false;
          meRoamer.position.y = 0.12;
          if (meRoamer.userData.setPose) meRoamer.userData.setPose("idle");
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
        { scale: 1, opacity: 1, duration: 0.24, ease: "back.out(1.7)" }
      );
      updateSpeechBubblePosition();
    }

    function sendGreetingToColleague(rec, preset) {
      if (!rec || !rec.person) return;
      const visitX = rec.slot.x - 1.14;
      const visitZ = rec.slot.z + 0.78;

      const triggerGreet = () => {
        waveCharacter3D(meRoamer);
        const targetPod = deskPodMap[rec.code];
        if (rec.isOnline && targetPod && targetPod.userData && targetPod.userData.charGroup) {
          setTimeout(() => waveCharacter3D(targetPod.userData.charGroup), 160);
        }
        show3DSpeechBubble(rec.slot.x, 1.98, rec.slot.z, shortNameOf(me.name), preset.text);

        if (!Array.isArray(state.notifications)) state.notifications = [];
        state.notifications.unshift({
          id: "greet-" + Date.now(),
          recipientId: rec.person.id,
          recipientEmail: "",
          message: `[Chào hỏi Văn phòng] ${shortNameOf(me.name)} ghé bàn ${rec.code}: "${preset.text}"`,
          emailSentVia: "Pixel 3D Clubhouse",
          read: false,
          createdAt: new Date().toISOString(),
        });
        saveState(`Đã giơ tay chào ${shortNameOf(rec.person.name)}!`);
      };

      if (runtime.focusedDeskCode) triggerGreet();
      else walkMeToSpot(visitX, visitZ, triggerGreet);
    }

    // Optional Blender .glb support
    assetManager.fetchManifest().then((manifest) => {
      if (manifest && manifest.sceneGlb) {
        assetManager.loadGlbUrl(manifest.sceneGlb).catch(() => {});
      }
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
          ud.chairGroup.rotation.y = rec.isOnline ? 0 : 0.28;
          ud.chairGroup.position.z = rec.isOnline ? 0.42 : 0.30;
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
      cameraHintEl.textContent = `Đang ghé thăm bàn ${rec.code} của ${shortNameOf(rec.person.name)} · Chọn lời chào bên phải hoặc nhấn Esc để quay lại`;

      walkMeToSpot(rec.slot.x - 1.14, rec.slot.z + 0.78, () => {
        waveCharacter3D(meRoamer);
        const pod = deskPodMap[code];
        if (rec.isOnline && pod && pod.userData && pod.userData.charGroup) {
          setTimeout(() => waveCharacter3D(pod.userData.charGroup), 160);
        }
        show3DSpeechBubble(
          rec.slot.x,
          1.98,
          rec.slot.z,
          shortNameOf(me.name),
          `Chào ${shortNameOf(rec.person.name)} nhé!`
        );
      });

      const isNarrow = stageContainer.clientWidth < 860;
      const targetX = rec.slot.x + (isNarrow ? 0 : 1.2);
      const targetZ = rec.slot.z + (isNarrow ? 0 : -1.0);
      const nextCamPos = new THREE.Vector3(targetX, 0.55, targetZ).add(new THREE.Vector3(16.2, 14.8, 16.2));

      gsap.to(controls.target, {
        x: targetX,
        y: 0.6,
        z: targetZ,
        duration: 0.9,
        ease: "power3.out",
        onUpdate: () => controls.update(),
      });
      gsap.to(camera.position, {
        x: nextCamPos.x,
        y: nextCamPos.y,
        z: nextCamPos.z,
        duration: 0.9,
        ease: "power3.out",
      });
      gsap.to(camera, {
        zoom: isNarrow ? 1.28 : 1.52,
        duration: 0.9,
        ease: "power3.out",
        onUpdate: () => camera.updateProjectionMatrix(),
      });

      renderBottomDock();
      renderFrostedSidePanel(true);
    }

    function handleSelectDesk(code, instant) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      if (!canAccessDeskData(me, rec.person)) {
        visitColleagueDesk(code);
        return;
      }

      if (!instant && rec.person.id !== me.id) {
        meRoamer.position.set(rec.slot.x - 1.14, 0.12, rec.slot.z + 0.78);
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
        duration: instant ? 0.05 : 1.05,
        ease: "power3.inOut",
        onUpdate: () => controls.update(),
      });
      gsap.to(camera.position, {
        x: nextCamPos.x,
        y: nextCamPos.y,
        z: nextCamPos.z,
        duration: instant ? 0.05 : 1.05,
        ease: "power3.inOut",
      });
      gsap.to(camera, {
        zoom: targetZoom,
        duration: instant ? 0.05 : 1.05,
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

      animateGroupVisibility(archBackdropGroup, true, 0.8);
      animateGroupVisibility(meRoamer, true, 0.8);
      Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, true, 0.8));
      Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, true, 0.8));
      Object.values(deskPodMap).forEach((dp) => animateGroupVisibility(dp, true, 0.8));

      gsap.killTweensOf(camera);
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(controls.target);

      gsap.to(controls.target, {
        x: OVERVIEW_TARGET.x,
        y: OVERVIEW_TARGET.y,
        z: OVERVIEW_TARGET.z,
        duration: 1.0,
        ease: "power3.inOut",
        onUpdate: () => controls.update(),
      });
      gsap.to(camera.position, {
        x: OVERVIEW_POS.x,
        y: OVERVIEW_POS.y,
        z: OVERVIEW_POS.z,
        duration: 1.0,
        ease: "power3.inOut",
      });
      gsap.to(camera, {
        zoom: 1,
        duration: 1.0,
        ease: "power3.inOut",
        onUpdate: () => camera.updateProjectionMatrix(),
      });

      renderBottomDock();
      renderPerimeterPropPills();
    }

    function openPerimeterPropDrawer(propId) {
      if (propId === "pr_hub") {
        // Mèo phù thủy CLB chào ngay cả khi ghé qua!
        show3DSpeechBubble(6.2, 1.35, 4.0, "Mèo Phù Thủy CLB", "Meow! Chúc Ban Operation Gen 6 chạy sự kiện đại thắng!");
      }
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
        walkMeToSpot(propMeta.x * 0.72, propMeta.z * 0.72);
        gsap.to(controls.target, {
          x: propMeta.x * 0.42,
          y: 0.9,
          z: propMeta.z * 0.42,
          duration: 0.85,
          ease: "power3.out",
          onUpdate: () => controls.update(),
        });
        gsap.to(camera, {
          zoom: 1.34,
          duration: 0.85,
          ease: "power3.out",
          onUpdate: () => camera.updateProjectionMatrix(),
        });
      }

      renderPerimeterPropPills();
      renderBottomDock();
      renderFrostedSidePanel(true);
    }

    function statusToneCls(st) {
      if (st === "Hoàn thành" || st === "Đã xác nhận") return "tone-st-done";
      if (st === "Đang làm" || st === "Đang chuẩn bị") return "tone-st-doing";
      if (st === "Bị chặn" || st === "Hủy") return "tone-st-blocked";
      if (st === "Chờ chốt ngày" || st === "Dự kiến") return "tone-st-wait";
      return "tone-st-todo";
    }

    // ---------- Render Pixel-Framed Side Panel ----------
    function renderFrostedSidePanel(animateIn) {
      if (!runtime.focusedDeskCode && !runtime.visitingDeskCode && !runtime.activePropId) {
        focusPanelEl.classList.add("hidden");
        return;
      }
      focusPanelEl.classList.remove("hidden");
      if (animateIn) {
        gsap.fromTo(
          focusPanelEl,
          { opacity: 0, x: 20 },
          { opacity: 1, x: 0, duration: 0.35, ease: "power3.out" }
        );
      }

      // CASE A1: SOCIAL VISIT & GREETING MODE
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
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
            <span class="fg-presence-switch ${rec.isOnline ? "is-on" : ""}" style="cursor:default;">
              <i style="background:${rec.isOnline ? "#3EBC5C" : "#94A3B8"};"></i>
              <span>${rec.isOnline ? "Đang ngồi bàn" : "Đang rời bàn"}</span>
            </span>
          </div>

          <div class="fg-person-card">
            <div class="fg-person-avatar">${renderPixelCharacterSvg(target, 48)}</div>
            <div style="min-width:0;flex:1;">
              <span class="fg-zone-chip" style="background:${rec.pal.cssChipBg};">
                <i style="background:${rec.pal.cssDot};"></i>${esc(rec.code)} · ${esc(rec.pal.title)}
              </span>
              <h2 class="fg-person-name">${esc(target.name)}</h2>
              <div class="fg-person-mail">Đang ghé thăm góc làm việc</div>
            </div>
          </div>

          <div class="fg-greet-box">
            <div class="fg-greet-label">CHÀO HỎI & TƯƠNG TÁC TẠI BÀN</div>
            <div class="fg-greet-grid">
              ${GREETING_PRESETS.map(
                (g) => `<button type="button" class="fg-greet-btn js-send-greet" data-gid="${esc(g.id)}">${esc(g.btn)}</button>`
              ).join("")}
            </div>
          </div>

          <div class="fg-privacy-banner">
            <strong>🔒 Bảo mật dữ liệu cá nhân:</strong> Việc riêng & tiến độ cá nhân của ${esc(
              shortNameOf(target.name)
            )} chỉ hiển thị với chính chủ và Trưởng ban (Admin).
          </div>

          <div class="fg-task-scroll">
            <div style="font-size:11px;font-weight:900;letter-spacing:0.05em;color:var(--ink-secondary);margin-bottom:4px;">
              ${
                target.team === me.team
                  ? `VIỆC CHUNG MẢNG ${esc(me.team)} (${sameDeptSharedTasks.length})`
                  : "KHÁC MẢNG CHUYÊN MÔN"
              }
            </div>
            ${
              sameDeptSharedTasks.length === 0
                ? `<div class="fg-empty-note">${
                    target.team === me.team
                      ? "Chưa có việc chung nào đang mở của mảng bạn."
                      : `Hãy vẫy tay chào ${esc(shortNameOf(target.name))} nhé!`
                  }</div>`
                : sameDeptSharedTasks
                    .map(
                      (t) => `
                      <div class="fg-task-item">
                        <div class="fg-task-row-top">
                          <span class="badge ${rec.pal.badgeCls}">${esc(t.team)} · Chung</span>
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

      // CASE A2: FULL DESK FOCUS MODE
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
                (t) =>
                  isTaskAssignedToPerson(t, target) || (isMeDesk && t.status !== "Hoàn thành" && t.status !== "Hủy")
              )
            : state.tasks.filter((t) => isTaskAssignedToPerson(t, target));

        const sharedTasks =
          target.role === "admin"
            ? state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy")
            : state.tasks.filter((t) => t.team === target.team && t.audience === "team");

        const activeTasks = tab === "personal" ? personalTasks : sharedTasks;

        // Co-assignees quick chips from the same department!
        const deptPeers = state.people.filter(
          (p) => p.role === "member" && p.id !== target.id && (target.role === "admin" || p.team === target.team)
        );

        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
            <button type="button" class="fg-presence-switch ${rec.isOnline ? "is-on" : ""}" id="fg-panel-toggle-seat">
              <i style="background:${rec.isOnline ? "#3EBC5C" : "#94A3B8"};"></i>
              <span>${rec.isOnline ? "Đang +Vào bàn" : "Đang Rời bàn"}</span>
            </button>
          </div>

          <div class="fg-person-card">
            <div class="fg-person-avatar">${renderPixelCharacterSvg(target, 48)}</div>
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
                   ${
                     me.role === "admin" && deptPeers.length > 0
                       ? `<div class="mp-inline-peers">
                            <span style="font-size:10.5px;font-weight:800;color:var(--ink-muted);">Làm cùng (${esc(target.role === "admin" ? "Operation" : target.team)}):</span>
                            <div class="mp-chip-wrap">
                              ${deptPeers
                                .map(
                                  (p) =>
                                    `<label class="mp-mini-chip"><input type="checkbox" class="js-fg-co" value="${esc(p.id)}" /><span>${esc(shortNameOf(p.name))}</span></label>`
                                )
                                .join("")}
                            </div>
                          </div>`
                       : ""
                   }
                   <div style="display:flex;gap:6px;">
                     <input id="fg-quick-due" type="date" min="${new Date().toISOString().slice(0, 10)}" title="Chọn lịch hạn chót" />
                     <label class="fg-urgent-toggle" title="Đánh dấu Gấp">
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
                        (t.audience === "team" || (Array.isArray(t.assignees) && t.assignees.length > 1)) &&
                        target.role === "member" &&
                        t.progress &&
                        t.progress[target.id]
                          ? t.progress[target.id]
                          : t.status;
                      const done = eff === "Hoàn thành";
                      const isUrg = !done && (t.priority === "Cao" || eff === "Bị chặn" || !t.due);
                      return `
                        <div class="fg-task-item ${done ? "is-done" : ""} ${isUrg ? "is-urgent" : ""}">
                          <div class="fg-task-row-top">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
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
                                ? `<select class="fg-status-select ${statusToneCls(eff)} js-fg-status" data-tid="${esc(t.id)}" data-pid="${esc(target.id)}">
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
          const dueInp = document.getElementById("fg-quick-due");
          if (dueInp) {
            dueInp.addEventListener("click", () => {
              if (dueInp.showPicker) {
                try { dueInp.showPicker(); } catch (_e) {}
              }
            });
          }
          qForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const titleVal = document.getElementById("fg-quick-title").value.trim();
            const dueVal = document.getElementById("fg-quick-due").value;
            const isUrg = document.getElementById("fg-quick-urgent").checked;
            if (!titleVal) return;

            const extraIds = Array.from(qForm.querySelectorAll(".js-fg-co:checked")).map((cb) => cb.value);
            const assignees = [target.id, ...extraIds];

            pushUndo(`Đã giao "${titleVal}" tại bàn ${rec.code}`);
            state.tasks.unshift({
              id: `T-${Date.now().toString().slice(-5)}`,
              title: titleVal,
              team: target.role === "admin" ? "Event" : target.team || "Event",
              audience: "person",
              assignees,
              owner: assignees[0],
              support: assignees[1] || "",
              due: dueVal || "",
              priority: isUrg ? "Cao" : "Trung bình",
              eventId: "",
              status: "Chưa bắt đầu",
              detail: "Giao tại bàn Văn phòng Pixel 3D",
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
            if ((task.audience === "team" || (Array.isArray(task.assignees) && task.assignees.length > 1)) && pObj && pObj.role === "member") {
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
            if ((task.audience === "team" || (Array.isArray(task.assignees) && task.assignees.length > 1)) && pObj && pObj.role === "member") {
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

      // CASE B: 5 Wall-Mounted / Corner Functional Props Drawer
      const pid = runtime.activePropId;
      if (pid === "roadmap") {
        const evList = state.events.filter(
          (e) => me.role === "admin" || (!e.lockedForMembers && me.canViewEvents !== false)
        );
        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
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
                  (isTaskAssignedToPerson(t, me) || (t.audience === "team" && t.team === me.team))
              );
        const recentNotifs = (state.notifications || [])
          .filter((n) => me.role === "admin" || !n.recipientId || n.recipientId === me.id)
          .slice(0, 3);

        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
            <a href="${me.role === "admin" ? "#tasks" : "#mine"}" class="fg-link-pill">Mở Bảng lớn →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 6px;">Bảng Việc & Thông Báo Tường</h2>
          ${
            recentNotifs.length > 0
              ? `<div style="display:grid;gap:5px;margin-bottom:6px;">
                   ${recentNotifs
                     .map(
                       (n) =>
                         `<div style="font-size:11.5px;padding:7px 9px;border-radius:6px;background:var(--g-yellow-soft);border:1.5px solid var(--ink);font-weight:700;">${esc(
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
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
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
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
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
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh</button>
            <a href="#people" class="fg-link-pill">Quản lý Thẻ ID →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Két Phân Quyền & Thẻ TV</h2>
          <div class="fg-task-scroll">
            <div class="fg-task-item">
              <div class="fg-task-title">Sự kiện hoàn thành đã khóa TV: ${lockedEvs}/${state.events.length}</div>
            </div>
            <button type="button" id="fg-lock-hr" class="btn" style="width:100%;justify-content:space-between;">
              <span>Quyền sửa HR KeepTrack</span>
              <strong>${hrLocked ? "Đang khóa TV" : "Mở cho HR"}</strong>
            </button>
            <button type="button" id="fg-lock-pr" class="btn" style="width:100%;justify-content:space-between;">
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
          duration: 0.4,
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

    function renderBottomDock() {
      bottomDockEl.innerHTML = deskRecords
        .map((rec) => {
          const allowed = canAccessDeskData(me, rec.person);
          const isFocused = runtime.focusedDeskCode === rec.code || runtime.visitingDeskCode === rec.code;
          const isSelf = rec.person.id === me.id;
          return `
            <div class="fg-dock-chip dock-zone-${esc(rec.zoneKey)} ${rec.isOnline ? "is-online" : "is-offline"} ${isFocused ? "is-focused" : ""}">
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
                <span class="fg-dock-dot" style="background:${rec.isOnline ? rec.pal.cssDot : "#CBD5E1"};"></span>
                <span class="fg-dock-info">
                  <span class="fg-dock-name">${esc(shortNameOf(rec.person.name))}${isSelf ? " (Bạn)" : ""}</span>
                  <span class="fg-dock-code">${esc(rec.code)}${
                    allowed && rec.openTasks.length ? ` · ${rec.openTasks.length} việc` : !allowed ? " · Ghé chào" : ""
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

    // ---------- Raycasting ----------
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
        if (prevPad) gsap.to(prevPad.position, { y: prevPad.userData.baseY, duration: 0.2, ease: "power2.out" });
      }
      hoveredCode = nextCode;
      if (hoveredCode && deskPodMap[hoveredCode]) {
        const nextPad = deskPodMap[hoveredCode].userData.padMesh;
        if (nextPad) gsap.to(nextPad.position, { y: nextPad.userData.baseY + 0.08, duration: 0.2, ease: "power2.out" });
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
          if (!p.visible) { vis = false; break; }
          p = p.parent;
        }
        if (!vis) continue;
        const resolved = resolveHitTarget(hits[i].object, hits[i].point);
        if (resolved) { found = resolved; break; }
      }

      if (found && found.type === "desk") {
        setHoveredDesk(found.id);
        renderer.domElement.style.cursor = "pointer";
        const rec = deskRecords.find((r) => r.code === found.id);
        if (rec) {
          const allowed = canAccessDeskData(me, rec.person);
          const anchor = projectToStage(rec.slot.x, 1.72, rec.slot.z);
          tooltipEl.style.left = `${anchor.xPct.toFixed(2)}%`;
          tooltipEl.style.top = `${anchor.yPct.toFixed(2)}%`;
          tooltipEl.innerHTML = allowed
            ? `<span class="fg-tip-dot" style="background:${rec.pal.cssDot};"></span>
               <strong>${esc(shortNameOf(rec.person.name))}</strong>
               <span class="fg-tip-meta">${esc(rec.code)} · ${rec.openTasks.length} việc mở</span>`
            : `<span class="fg-tip-dot" style="background:${rec.pal.cssDot};"></span>
               <strong>${esc(shortNameOf(rec.person.name))}</strong>
               <span class="fg-tip-meta">${esc(rec.code)} · Sang thăm & chào hỏi</span>`;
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
          if (!p.visible) { vis = false; break; }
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
            walkMeToSpot(resolved.point.x, resolved.point.z);
            return;
          }
        }
      }
    });

    btnMyDesk.addEventListener("click", () => handleSelectDesk(myRecord.code, false));

    btnWaveAll.addEventListener("click", () => {
      if (runtime.focusedDeskCode) returnToOverview();
      walkMeToSpot(0.0, 0.9, () => {
        waveCharacter3D(meRoamer);
        deskRecords.forEach((rec, i) => {
          const pod = deskPodMap[rec.code];
          if (rec.isOnline && pod && pod.userData && pod.userData.charGroup) {
            setTimeout(() => waveCharacter3D(pod.userData.charGroup), 90 + i * 45);
          }
        });
        show3DSpeechBubble(
          meRoamer.position.x,
          1.98,
          meRoamer.position.z,
          shortNameOf(me.name),
          "Hooray! Chào cả đại gia đình Operation Gen 6 nhé!"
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
        if (document.body.contains(canvasMount)) syncAll3DDataStates();
      };
      presenceBus.postMessage({ type: "hello" });
    }

    // ---------- 60fps Render, Pixel Walk Step Cycle & Billboard Camera Sync ----------
    let animId = null;
    const clock = new THREE.Clock();
    let lastStepFrame = -1;

    function animate() {
      if (!document.body.contains(canvasMount)) {
        disposeEngine();
        return;
      }
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Keep 2.5D pixel sprites facing camera azimuth crisply even when user orbits slightly!
      const camAzimuth = Math.atan2(
        camera.position.x - controls.target.x,
        camera.position.z - controls.target.z
      );

      deskRecords.forEach((rec, idx) => {
        if (!rec.isOnline) return;
        const pod = deskPodMap[rec.code];
        const ch = pod && pod.userData && pod.userData.charGroup;
        if (ch && ch.visible && ch.userData.spritePlane) {
          ch.userData.spritePlane.rotation.y = camAzimuth;
          ch.userData.spritePlane.position.y = 0.84 + Math.sin(elapsed * 2.6 + idx) * 0.015;
        }
      });

      if (meRoamer && meRoamer.visible) {
        if (meRoamer.userData.spritePlane) {
          meRoamer.userData.spritePlane.rotation.y = camAzimuth;
        }
        if (meRoamer.userData.selfDiamond) {
          meRoamer.userData.selfDiamond.rotation.y = elapsed * 2.4;
        }
        if (meRoamer.userData.isWalking) {
          const stepIdx = Math.floor(elapsed * 9) % 2;
          if (stepIdx !== lastStepFrame) {
            lastStepFrame = stepIdx;
            if (meRoamer.userData.setPose) {
              meRoamer.userData.setPose(stepIdx === 0 ? "walk1" : "walk2");
            }
          }
          meRoamer.position.y = 0.12 + Math.abs(Math.sin(elapsed * 14)) * 0.06;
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

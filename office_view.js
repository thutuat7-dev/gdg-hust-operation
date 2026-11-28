(function () {
  "use strict";

  const { ICONS } = window.GDG_ART;

  // ============================================================================
  // GDG-HUST SOFT-MATTE PASTEL 3D ISOMETRIC STUDIO (Three.js r160 + GSAP 3.12)
  // Phương án A: Blender .glb AssetManager (GLTFLoader + DRACOLoader)
  //            + Stylized Procedural Soft-Matte Pastel 3D Fallback
  //            + 3-Beat GSAP Tap & Isolate Desk Focus Choreography
  //            + Strict Role-Based Privacy (Members cannot view each other's data)
  // ============================================================================

  const PRESENCE_KEY = "gdg-hust-ope-3d-presence-v14";
  const PRESENCE_TTL = 45000;
  const TAB_ID = "tab3d_" + Math.random().toString(36).slice(2, 10);

  let presenceBus = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      presenceBus = new BroadcastChannel("gdg_hust_3d_studio_v14");
    }
  } catch (_e) {
    presenceBus = null;
  }

  // Soft Matte Pastel Palette (4 Google Brand Hues toned to Matte Pastel, roughness ~0.80)
  const ZONE_PALETTES = {
    admin: {
      zoneMeshName: "zone_lead",
      title: "Trưởng Ban",
      islandHex: 0xf9e6a2,
      padHex: 0xf4d56e,
      wallHex: 0xfcf0c2,
      sweaterHex: 0xefc242,
      screenHex: 0xffe07d,
      cssChipBg: "rgba(249, 230, 162, 0.55)",
      cssDot: "#E5A800",
      badgeCls: "badge-yellow",
    },
    HR: {
      zoneMeshName: "zone_hr",
      title: "Phòng HR",
      islandHex: 0xc8eed9,
      padHex: 0x99dfba,
      wallHex: 0xdef6e8,
      sweaterHex: 0x56c288,
      screenHex: 0x8ce8b5,
      cssChipBg: "rgba(200, 238, 217, 0.55)",
      cssDot: "#2E9E62",
      badgeCls: "badge-green",
    },
    Event: {
      zoneMeshName: "zone_event",
      title: "Phòng Event",
      islandHex: 0xcbe2fa,
      padHex: 0x9bc5f6,
      wallHex: 0xdfeffd,
      sweaterHex: 0x5b9ef0,
      screenHex: 0x8fc0ff,
      cssChipBg: "rgba(203, 226, 250, 0.55)",
      cssDot: "#3B82F6",
      badgeCls: "badge-blue",
    },
    PR: {
      zoneMeshName: "zone_pr",
      title: "Phòng PR",
      islandHex: 0xfad3ce,
      padHex: 0xf4aba2,
      wallHex: 0xfde4e1,
      sweaterHex: 0xee786c,
      screenHex: 0xffa49b,
      cssChipBg: "rgba(250, 211, 206, 0.55)",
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

  // 5 Functional 3D Props Placed Around the Studio Perimeter
  const PERIMETER_PROPS = [
    { id: "vault", meshName: "prop_vault", label: "Két & TV", x: -1.4, z: -6.1, dot: "#2E9E62" },
    { id: "roadmap", meshName: "prop_roadmap", label: "Lịch Sự Kiện", x: -7.6, z: -2.9, dot: "#E5A800" },
    { id: "keeptrack", meshName: "prop_keeptrack", label: "Tủ KeepTrack", x: -7.8, z: 3.1, dot: "#2E9E62" },
    { id: "kanban", meshName: "prop_kanban", label: "Bảng Việc", x: 3.8, z: -6.1, dot: "#E25548" },
    { id: "pr_hub", meshName: "prop_pr_hub", label: "Họp & BGK", x: 6.5, z: 4.2, dot: "#3B82F6" },
  ];

  // Runtime State
  const runtime = {
    activeEngine: null, // Active Three.js instance to dispose cleanly on route change
    focusedDeskCode: null, // null = Overview Mode; 'E-01' = Desk Focus Mode
    activePropId: null, // 'vault' | 'roadmap' | 'keeptrack' | 'kanban' | 'pr_hub' | null
    panelTab: "personal", // 'personal' | 'shared'
    simulatedOnline: {}, // { [personId]: boolean } (explicit +Vào / Rời overrides)
    customGlbName: "",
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
    if (propId === "vault") return false; // Admin-only
    if (propId === "keeptrack") return me.team === "HR";
    if (propId === "pr_hub") return me.team === "PR";
    return true; // roadmap & kanban filter their own rows by member permissions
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

  // Kept exported for #people Club ID Badges compatibility!
  function renderPixelCharacterSvg(person, size) {
    const sz = size || 44;
    const zk = getZoneKey(person);
    const pal = ZONE_PALETTES[zk];
    const sweater = "#" + pal.sweaterHex.toString(16).padStart(6, "0");
    const bg = "#" + pal.islandHex.toString(16).padStart(6, "0");
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hair = ["#2F3138", "#5A3E2B", "#3A4052", "#694832"][num % 4];
    const glasses = num % 3 === 1;

    return `
      <svg viewBox="0 0 48 48" width="${sz}" height="${sz}" aria-hidden="true" style="display:block;">
        <rect x="2" y="2" width="44" height="44" rx="14" fill="${bg}" />
        <path d="M13 43 C13 32, 35 32, 35 43 Z" fill="${sweater}" />
        <rect x="21.5" y="34" width="5" height="6" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        <circle cx="24" cy="21" r="9.5" fill="#FAD9C1" />
        <path d="M14.5 20 C14.5 10, 33.5 10, 33.5 20 C30 16, 18 16, 14.5 20 Z" fill="${hair}" />
        <circle cx="20.5" cy="21.5" r="1.4" fill="#2A2D35" />
        <circle cx="27.5" cy="21.5" r="1.4" fill="#2A2D35" />
        ${
          glasses
            ? `<rect x="17.2" y="19.2" width="6.4" height="4.6" rx="1.6" fill="none" stroke="#2A2D35" stroke-width="1.2"/>
               <rect x="24.4" y="19.2" width="6.4" height="4.6" rx="1.6" fill="none" stroke="#2A2D35" stroke-width="1.2"/>
               <line x1="23.6" y1="21.4" x2="24.4" y2="21.4" stroke="#2A2D35" stroke-width="1.2"/>`
            : ""
        }
      </svg>
    `;
  }

  // ============================================================================
  // 3. ASSET MANAGER (GLTFLoader + DRACOLoader + Blender Mesh Naming Registry)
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
  // STYLIZED PROCEDURAL SOFT-MATTE PASTEL 3D BUILDER (Fallback when no .glb)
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
    grad.addColorStop(0, "rgba(38, 42, 52, 0.18)");
    grad.addColorStop(0.6, "rgba(38, 42, 52, 0.07)");
    grad.addColorStop(1, "rgba(38, 42, 52, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function buildProceduralCharacter3D(THREE, person, pal) {
    const group = new THREE.Group();
    const num = parseInt(String((person && person.id) || "1").replace(/\D/g, ""), 10) || 1;
    const hairPalette = [0x2f323a, 0x5c402d, 0x3b4254, 0x704d35, 0x262830];
    const hairMat = createMatteMaterial(THREE, hairPalette[num % hairPalette.length], { roughness: 0.85 });
    const skinMat = createMatteMaterial(THREE, 0xfad9c1, { roughness: 0.78 });
    const sweaterMat = createMatteMaterial(THREE, pal.sweaterHex, { roughness: 0.82 });
    const pantsMat = createMatteMaterial(THREE, 0x4b5162, { roughness: 0.86 });
    const whiteMat = createMatteMaterial(THREE, 0xffffff, { roughness: 0.7 });
    const eyeMat = createMatteMaterial(THREE, 0x23262f, { roughness: 0.5 });

    // Seated hips + legs
    const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.12, 8, 14), pantsMat);
    hips.position.set(0, 0.46, 0.36);
    hips.rotation.z = Math.PI / 2;
    group.add(hips);

    [-0.1, 0.1].forEach((lx) => {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 6, 10), pantsMat);
      thigh.position.set(lx, 0.45, 0.23);
      thigh.rotation.x = Math.PI / 2;
      group.add(thigh);

      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 10), pantsMat);
      calf.position.set(lx, 0.26, 0.12);
      group.add(calf);
    });

    // Soft Rounded Sweater Torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.26, 10, 18), sweaterMat);
    torso.position.set(0, 0.72, 0.36);
    group.add(torso);

    // GDG White ID Badge on Sweater
    const idCard = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.09, 0.12, 0.02, 2, 0.01), whiteMat);
    idCard.position.set(0, 0.74, 0.17);
    group.add(idCard);

    // Typing Arms reaching gently toward desk
    [-0.22, 0.22].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.26, 6, 10), sweaterMat);
      arm.position.set(ax, 0.73, 0.21);
      arm.rotation.x = 1.05;
      arm.rotation.z = ax < 0 ? -0.18 : 0.18;
      group.add(arm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
      hand.position.set(ax * 0.72, 0.80, 0.04);
      group.add(hand);
    });

    // Head Group (looks gently at monitor)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.11, 0.35);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 20), skinMat);
    headGroup.add(head);

    // Sculpted Hair Cap
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.position.y = 0.02;
    hairCap.rotation.x = -0.22;
    headGroup.add(hairCap);

    if (num % 2 === 0) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), hairMat);
      bun.position.set(0, 0.16, 0.13);
      headGroup.add(bun);
    }

    // Minimalist Eyes (facing -Z toward monitor)
    [-0.068, 0.068].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), eyeMat);
      eye.position.set(ex, 0.01, -0.182);
      headGroup.add(eye);
    });

    // Optional Glasses
    if (num % 3 === 1) {
      const rimMat = createMatteMaterial(THREE, 0x30343f, { roughness: 0.4, metalness: 0.2 });
      [-0.07, 0.07].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 18), rimMat);
        rim.position.set(gx, 0.012, -0.19);
        headGroup.add(rim);
      });
    }

    group.add(headGroup);
    group.userData.headGroup = headGroup;
    return group;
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

    // 2. Curved Scandinavian Acoustic Privacy Partition (`vách ngăn uốn cong`)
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

    // Coral-Red Urgent Sticky Notes Cluster (`sticky_urgent_<CODE>`)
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

    // 8. Cozy Mini Succulent Pot & Mug on Right Corner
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

    // 9. Stylized Minimalist 3D Character (`member_<CODE>`)
    const charGroup = buildProceduralCharacter3D(THREE, person, pal);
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

  // Build the 5 Functional 3D Perimeter Props
  function buildProceduralProps3D(THREE, shadowTex) {
    const RBox = THREE.RoundedBoxGeometry;
    const map = {};

    PERIMETER_PROPS.forEach((p) => {
      const g = new THREE.Group();
      g.name = p.meshName;
      g.position.set(p.x, 0, p.z);

      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.8),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      sh.userData.noCastShadow = true;
      g.add(sh);

      if (p.id === "vault") {
        // Soft Sage Matte 3D Safe Vault + Golden Wheel + Trophy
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
        // Wooden Easel 3D Calendar / Roadmap Whiteboard
        const frameMat = createMatteMaterial(THREE, 0xdcc3a1, { roughness: 0.8 });
        const board = new THREE.Mesh(
          new RBox(0.14, 1.45, 2.25, 3, 0.05),
          createMatteMaterial(THREE, 0xffffff, { roughness: 0.72 })
        );
        board.position.set(0, 1.32, 0);
        g.add(board);
        [-0.85, 0.85].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 12), frameMat);
          leg.position.set(-0.04, 0.95, lz);
          g.add(leg);
        });
        [
          [-0.6, 1.55, 0x6eb0f7],
          [0.0, 1.30, 0xf2c94c],
          [0.55, 1.05, 0x6fcf97],
        ].forEach(([bz, by, col]) => {
          const bar = new THREE.Mesh(new RBox(0.04, 0.16, 0.65, 2, 0.02), createMatteMaterial(THREE, col));
          bar.position.set(0.08, by, bz);
          g.add(bar);
        });
      } else if (p.id === "keeptrack") {
        // Mint Pastel 3-Drawer Filing Credenza + Potted Monstera Plant
        const cab = new THREE.Mesh(
          new RBox(1.15, 1.45, 1.75, 4, 0.10),
          createMatteMaterial(THREE, 0xbfead3, { roughness: 0.8 })
        );
        cab.position.set(0, 0.74, -0.2);
        g.add(cab);
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.22, 0.42, 16),
          createMatteMaterial(THREE, 0xfaf8f2, { roughness: 0.8 })
        );
        pot.position.set(0.1, 0.22, 1.05);
        g.add(pot);
        const foliageMat = createMatteMaterial(THREE, 0x56c288, { roughness: 0.78 });
        [
          [0, 0.68, 1.05, 0.28],
          [-0.16, 0.56, 1.18, 0.22],
          [0.18, 0.58, 0.92, 0.22],
        ].forEach(([fx, fy, fz, r]) => {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), foliageMat);
          leaf.scale.set(1, 1.35, 0.8);
          leaf.position.set(fx, fy, fz);
          g.add(leaf);
        });
      } else if (p.id === "kanban") {
        // Architectural Freestanding Pastel Kanban Board
        const wall = new THREE.Mesh(
          new RBox(3.4, 1.75, 0.18, 4, 0.07),
          createMatteMaterial(THREE, 0xfdfbf7, { roughness: 0.78 })
        );
        wall.position.y = 1.05;
        g.add(wall);
        const cols = [0xf6d878, 0x8fc0ff, 0xf69d95, 0x8be2b3];
        cols.forEach((hex, idx) => {
          const cx = -1.15 + idx * 0.76;
          for (let r = 0; r < 2; r++) {
            const card = new THREE.Mesh(new RBox(0.55, 0.30, 0.04, 2, 0.015), createMatteMaterial(THREE, hex));
            card.position.set(cx, 1.35 - r * 0.45, 0.11);
            g.add(card);
          }
        });
      } else if (p.id === "pr_hub") {
        // Coral Pastel Lounge Sofa + Round Oak Coffee Table
        const sofaMat = createMatteMaterial(THREE, 0xf7b7af, { roughness: 0.84 });
        const seat = new THREE.Mesh(new RBox(1.85, 0.36, 0.92, 4, 0.12), sofaMat);
        seat.position.set(0, 0.24, 0.35);
        g.add(seat);
        const back = new THREE.Mesh(new RBox(1.85, 0.52, 0.28, 4, 0.10), sofaMat);
        back.position.set(0, 0.54, 0.68);
        g.add(back);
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
  // MAIN ENTRY: RENDER 3D ISOMETRIC OFFICE & FROSTED GLASS UI INTO #home
  // ============================================================================
  function renderVirtualOfficeSection(ctx, mountEl) {
    if (!mountEl) return;

    // Cleanly dispose any previous WebGL engine instance before mounting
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

    // Map all 12 members to their permanent 3D Desk Slots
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

    // Enforce RBAC if `focusedDeskCode` belonged to another user before login switch
    if (runtime.focusedDeskCode) {
      const rec = deskRecords.find((r) => r.code === runtime.focusedDeskCode);
      if (!rec || !canAccessDeskData(me, rec.person)) {
        runtime.focusedDeskCode = null;
      }
    }

    mountEl.innerHTML = `
      <section class="fg-office-shell" aria-label="Văn phòng 3D Isometric GDG-HUST Operation">
        <!-- Minimalist Frosted Glass Studio Header -->
        <div class="fg-studio-header">
          <div class="fg-title-group">
            <span class="fg-pill-kicker">
              <i class="fg-live-dot"></i>3D STUDIO
            </span>
            <div>
              <h1 class="fg-heading">Văn phòng GDG-HUST · Chào ${esc(shortNameOf(me.name))}</h1>
              <p id="fg-sub-stats" class="fg-subtitle"></p>
            </div>
          </div>

          <div class="fg-header-actions">
            <button type="button" id="fg-btn-my-desk" class="fg-glass-btn fg-btn-accent">
              Bàn của tôi (${esc(myRecord.code)})
            </button>
          </div>
        </div>

        <!-- 3D Isometric Canvas Viewport + Frosted Glass Overlays -->
        <div id="fg-stage-container" class="fg-stage-container">
          <div id="three-canvas-mount" class="three-canvas-mount"></div>

          <!-- Floating 5 Perimeter Prop Pills (Overview Mode) -->
          <div id="fg-prop-pills" class="fg-prop-pills"></div>

          <!-- Hover Frosted Glass Tooltip -->
          <div id="fg-hover-tooltip" class="fg-hover-tooltip hidden" role="tooltip"></div>

          <!-- Right Frosted Glass Panel (Desk Focus Mode OR Functional Prop Drawer) -->
          <aside id="fg-focus-panel" class="fg-focus-panel hidden" aria-live="polite"></aside>

          <!-- Subtle Bottom-Left Hint -->
          <div id="fg-camera-hint" class="fg-camera-hint">
            Kéo nhẹ để xoay góc nhìn · Bấm vào bàn để phóng cận cảnh 3D
          </div>
        </div>

        <!-- Bottom 12-Desk Frosted Glass Quick Bar -->
        <div id="fg-bottom-dock" class="fg-bottom-dock" aria-label="Thanh chọn nhanh 12 bàn làm việc"></div>
      </section>
    `;

    const stageContainer = document.getElementById("fg-stage-container");
    const canvasMount = document.getElementById("three-canvas-mount");
    const propPillsEl = document.getElementById("fg-prop-pills");
    const tooltipEl = document.getElementById("fg-hover-tooltip");
    const focusPanelEl = document.getElementById("fg-focus-panel");
    const bottomDockEl = document.getElementById("fg-bottom-dock");
    const btnMyDesk = document.getElementById("fg-btn-my-desk");
    const subStatsEl = document.getElementById("fg-sub-stats");
    const cameraHintEl = document.getElementById("fg-camera-hint");

    // ---------- Initialize Three.js Orthographic Isometric Studio ----------
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f5f0);
    scene.fog = new THREE.Fog(0xf7f5f0, 38, 72);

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

    // Studio Environment Lighting (Soft Matte Bounce + Long Pastel Shadows)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ("environmentIntensity" in scene) scene.environmentIntensity = 0.36;

    const hemiLight = new THREE.HemisphereLight(0xfffdf9, 0xe6dfd1, 0.92);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.32);
    dirLight.position.set(15, 22, 13);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 55;
    const dCam = 14.5;
    dirLight.shadow.camera.left = -dCam;
    dirLight.shadow.camera.right = dCam;
    dirLight.shadow.camera.top = dCam;
    dirLight.shadow.camera.bottom = -dCam;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.radius = 3.5;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.38);
    rimLight.position.set(-14, 11, -12);
    scene.add(rimLight);

    // Orthographic Isometric Camera (generous framing for all 4 islands + 5 perimeter props!)
    const BASE_FRUSTUM = 15.2;
    const OVERVIEW_POS = new THREE.Vector3(17.5, 16.2, 17.5);
    const OVERVIEW_TARGET = new THREE.Vector3(-0.4, 0.35, 0.1);

    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, -30, 90);
    camera.position.copy(OVERVIEW_POS);
    camera.lookAt(OVERVIEW_TARGET);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.copy(OVERVIEW_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.rotateSpeed = 0.55;
    controls.panSpeed = 0.6;
    controls.minZoom = 0.78;
    controls.maxZoom = 3.4;
    controls.minPolarAngle = 0.58;
    controls.maxPolarAngle = 1.02;
    controls.minAzimuthAngle = Math.PI / 4 - 0.52;
    controls.maxAzimuthAngle = Math.PI / 4 + 0.52;
    controls.update();

    function updateCameraFrustum() {
      const rect = canvasMount.getBoundingClientRect();
      const w = Math.max(300, rect.width || 960);
      const h = Math.max(320, rect.height || 560);
      const aspect = w / h;
      // Adapt frustum gently on narrow mobile screens so all 4 islands fit!
      const frustumH = aspect < 1.15 ? BASE_FRUSTUM / Math.max(0.68, aspect * 0.85) : BASE_FRUSTUM;
      camera.left = (-frustumH * aspect) / 2;
      camera.right = (frustumH * aspect) / 2;
      camera.top = frustumH / 2;
      camera.bottom = -frustumH / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    updateCameraFrustum();

    // ---------- Build Base Studio Plinth, 4 Zone Islands, 12 Desk Pods & 5 Props ----------
    const shadowTex = createContactShadowTexture(THREE);
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    // Soft Cream Studio Floor Plinth (Always stays visible as subtle ground receiver)
    const studioPlinth = new THREE.Mesh(
      new THREE.RoundedBoxGeometry(22.4, 0.24, 17.4, 4, 0.28),
      createMatteMaterial(THREE, 0xf2eee5, { roughness: 0.9 })
    );
    studioPlinth.position.set(-0.3, -0.12, 0.2);
    studioPlinth.receiveShadow = true;
    worldRoot.add(studioPlinth);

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
        fadeMaterials: [island.material],
      };
      worldRoot.add(island);
      zoneMeshes[z.key] = island;
    });

    const deskPodMap = {}; // code -> Group
    deskRecords.forEach((rec) => {
      const pod = buildProceduralDeskPod3D(THREE, rec.slot, rec.person, rec.pal, shadowTex);
      worldRoot.add(pod);
      deskPodMap[rec.code] = pod;
    });

    const propGroupMap = buildProceduralProps3D(THREE, shadowTex);
    Object.values(propGroupMap).forEach((pg) => worldRoot.add(pg));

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

      // Replace matching named nodes (`desk_E-01`, `prop_kanban`, etc.) while keeping procedural fallback for any missing node!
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
          .catch(() => {
            // Keep procedural fallback silently if .glb path is unreachable
          });
      }
    });

    // Support drag-and-drop .glb live preview directly onto #fg-stage-container!
    stageContainer.addEventListener("dragover", (e) => {
      e.preventDefault();
    });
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

    // ---------- Sync Real App Data -> 3D Desk Objects (+Vào/Rời, Urgent Lamp & Sticky Notes) ----------
    function syncAll3DDataStates() {
      deskRecords = buildDeskRecords();
      const onlineCount = deskRecords.filter((d) => d.isOnline).length;
      const emptyCount = deskRecords.length - onlineCount;

      if (subStatsEl) {
        subStatsEl.innerHTML =
          me.role === "admin"
            ? `<strong>${onlineCount}</strong> đang ngồi bàn · <strong>${emptyCount}</strong> bàn trống · Trưởng ban có toàn quyền xem & điều phối cả 12 bàn.`
            : `<strong>${onlineCount}</strong> đang ngồi bàn · Chế độ bảo mật thành viên: chỉ xem chi tiết bàn của bạn (${esc(myRecord.code)}) & việc chung mảng ${esc(me.team)}.`;
      }

      deskRecords.forEach((rec) => {
        const pod = deskPodMap[rec.code];
        if (!pod || !pod.userData) return;
        const ud = pod.userData;

        // 1. +Vào (Online: seated character + glowing monitor) vs Rời (Offline: empty chair + closed laptop!)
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

        // 2. Urgent Task Indicator (Lamp glows + Coral-Red Sticky Notes!)
        // Privacy: Only display private urgent lamp/notes on other desks if Admin OR own desk!
        const showUrgentVisual = rec.hasUrgent && canAccessDeskData(me, rec.person);
        if (ud.stickyGroup) ud.stickyGroup.visible = showUrgentVisual;
        if (ud.bulbMat) {
          ud.bulbMat.emissiveIntensity = showUrgentVisual ? 1.25 : 0;
          ud.bulbMat.color.setHex(showUrgentVisual ? 0xffe082 : 0xf4efe6);
        }
      });

      renderBottomDock();
      renderPerimeterPropPills();
      if (runtime.focusedDeskCode || runtime.activePropId) {
        renderFrostedSidePanel();
      }
    }

    // ---------- 3-BEAT GSAP ISOLATION & CAMERA TRANSITIONS ----------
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

    function focusAndIsolateDesk(code, instant) {
      const rec = deskRecords.find((r) => r.code === code);
      if (!rec) return;

      // STRICT PRIVACY ENFORCEMENT: Block regular members from opening colleagues' desks!
      if (!canAccessDeskData(me, rec.person)) {
        const lockedPod = deskPodMap[code];
        if (lockedPod && lockedPod.userData && lockedPod.userData.padMesh) {
          const pm = lockedPod.userData.padMesh;
          gsap.fromTo(
            pm.position,
            { y: pm.userData.baseY },
            { y: pm.userData.baseY + 0.05, duration: 0.12, yoyo: true, repeat: 1 }
          );
        }
        showToast("Bảo mật thành viên: Chỉ Trưởng ban (Admin) mới xem được bàn & dữ liệu của thành viên khác");
        return;
      }

      runtime.activePropId = null;
      runtime.focusedDeskCode = code;
      propPillsEl.classList.add("is-faded");
      cameraHintEl.textContent = "Chế độ Cận cảnh Bàn 3D · Nhấn Esc hoặc '← Về toàn cảnh Office' để quay lại";

      const selectedPod = deskPodMap[code];

      // Beat 2a: Tactile Floor Pad Bounce Confirmation!
      if (selectedPod && selectedPod.userData.padMesh && !instant) {
        const pm = selectedPod.userData.padMesh;
        gsap.killTweensOf(pm.position);
        gsap
          .timeline()
          .to(pm.position, { y: pm.userData.baseY - 0.035, duration: 0.09, ease: "power1.in" })
          .to(pm.position, { y: pm.userData.baseY + 0.10, duration: 0.18, ease: "power2.out" })
          .to(pm.position, { y: pm.userData.baseY, duration: 0.24, ease: "power2.inOut" });
      }

      // Beat 2b: Smoothly fade out ALL surrounding islands, other desks, and perimeter props!
      const dur = instant ? 0.01 : 0.72;
      Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, false, dur));
      Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, false, dur));
      Object.keys(deskPodMap).forEach((k) => {
        animateGroupVisibility(deskPodMap[k], k === code, dur);
      });

      // Beat 2c: GSAP 1.1s power3.inOut Camera Swoop & Zoom!
      // Offset target slightly toward +X/+Z screen-right so isolated desk sits cleanly in the left-center while Frosted Panel sits on right!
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
      runtime.activePropId = null;
      propPillsEl.classList.remove("is-faded");
      focusPanelEl.classList.add("hidden");
      cameraHintEl.textContent = "Kéo nhẹ để xoay góc nhìn · Bấm vào bàn để phóng cận cảnh 3D";

      // Restore all 4 pastel islands, 12 desks & 5 props smoothly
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
        duration: 1.1,
        ease: "power3.inOut",
        onUpdate: () => controls.update(),
      });

      gsap.to(camera.position, {
        x: OVERVIEW_POS.x,
        y: OVERVIEW_POS.y,
        z: OVERVIEW_POS.z,
        duration: 1.1,
        ease: "power3.inOut",
      });

      gsap.to(camera, {
        zoom: 1,
        duration: 1.1,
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

      // If currently isolated on a single desk, restore overview objects first
      if (runtime.focusedDeskCode) {
        runtime.focusedDeskCode = null;
        Object.values(zoneMeshes).forEach((zm) => animateGroupVisibility(zm, true, 0.65));
        Object.values(propGroupMap).forEach((pg) => animateGroupVisibility(pg, true, 0.65));
        Object.values(deskPodMap).forEach((dp) => animateGroupVisibility(dp, true, 0.65));
      }

      runtime.activePropId = propId;

      const propMeta = PERIMETER_PROPS.find((p) => p.id === propId);
      if (propMeta) {
        gsap.to(controls.target, {
          x: propMeta.x * 0.45,
          y: 0.5,
          z: propMeta.z * 0.45,
          duration: 0.9,
          ease: "power3.out",
        });
        gsap.to(camera, {
          zoom: 1.32,
          duration: 0.9,
          ease: "power3.out",
          onUpdate: () => camera.updateProjectionMatrix(),
        });
      }

      renderPerimeterPropPills();
      renderBottomDock();
      renderFrostedSidePanel(true);
    }

    // ---------- Render Frosted Glass Side Panel (Desk Focus OR Prop Drawer) ----------
    function renderFrostedSidePanel(animateIn) {
      if (!runtime.focusedDeskCode && !runtime.activePropId) {
        focusPanelEl.classList.add("hidden");
        return;
      }
      focusPanelEl.classList.remove("hidden");
      if (animateIn) {
        gsap.fromTo(
          focusPanelEl,
          { opacity: 0, x: 24 },
          { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }
        );
      }

      // CASE A: Desk Focus Mode Panel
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
            : state.tasks.filter(
                (t) => t.team === target.team && t.audience === "team"
              );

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

          <!-- Quick Inline Task Assignment -->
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

      // CASE B: 5 Functional Perimeter 3D Props Drawer (Strict RBAC Enforced!)
      const pid = runtime.activePropId;

      if (pid === "roadmap") {
        const evList = state.events.filter((e) => me.role === "admin" || (!e.lockedForMembers && me.canViewEvents !== false));
        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="#events" class="fg-link-pill">Mở trang Sự kiện →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Lịch Sự Kiện Học Kỳ (${evList.length})</h2>
          <div class="fg-task-scroll">
            ${evList
              .map(
                (ev) => `
                <a href="#event/${esc(ev.id)}/timeline" class="fg-task-item" style="text-decoration:none;color:inherit;">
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
        // STRICT RBAC: Members ONLY see their own tasks + shared team tasks of their own department!
        const visibleTasks =
          me.role === "admin"
            ? state.tasks.filter((t) => t.status !== "Hoàn thành" && t.status !== "Hủy")
            : state.tasks.filter(
                (t) =>
                  t.status !== "Hoàn thành" &&
                  t.status !== "Hủy" &&
                  (t.owner === me.id || t.support === me.id || (t.audience === "team" && t.team === me.team))
              );

        focusPanelEl.innerHTML = `
          <div class="fg-panel-top">
            <button type="button" class="fg-back-pill" id="fg-panel-back">← Về toàn cảnh Office</button>
            <a href="${me.role === "admin" ? "#tasks" : "#mine"}" class="fg-link-pill">Mở Bảng lớn →</a>
          </div>
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Bảng Việc (${visibleTasks.length} đang mở)</h2>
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
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Tủ KeepTrack (${state.clubRoster.length} TV)</h2>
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
          <h2 class="fg-person-name" style="margin:4px 0 8px;">Họp & BGK (${state.prPartners.length} đối tác)</h2>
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
        // vault (Admin only — already guarded by canAccessPropData!)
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
          renderFrostedSideIdeally();
        });
        document.getElementById("fg-lock-pr").addEventListener("click", () => {
          state.accessControl.prSheetReadOnly = !state.accessControl.prSheetReadOnly;
          saveState("Đã cập nhật khóa Sheet PR");
          renderFrostedSideIdeally();
        });
      }

      function renderFrostedSideIdeally() {
        renderFrostedSidePanel(false);
      }

      const backBtn = document.getElementById("fg-panel-back");
      if (backBtn) backBtn.addEventListener("click", returnToOverview);
    }

    // ---------- Toggle +Vào / Rời Seat Presence (Respecting RBAC!) ----------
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

    // ---------- Render Bottom 12-Desk Frosted Glass Quick Bar ----------
    function renderBottomDock() {
      bottomDockEl.innerHTML = deskRecords
        .map((rec) => {
          const allowed = canAccessDeskData(me, rec.person);
          const isFocused = runtime.focusedDeskCode === rec.code;
          const isSelf = rec.person.id === me.id;
          return `
            <div class="fg-dock-chip ${rec.isOnline ? "is-online" : "is-offline"} ${isFocused ? "is-focused" : ""} ${!allowed ? "is-locked-chip" : ""}">
              <button
                type="button"
                class="fg-dock-select js-dock-desk"
                data-code="${esc(rec.code)}"
                title="${allowed ? `Bấm để phóng cận cảnh bàn ${esc(rec.code)} của ${esc(rec.person.name)}` : `Chỉ Trưởng ban mới xem được dữ liệu cá nhân của ${esc(rec.person.name)}`}"
              >
                <span class="fg-dock-dot" style="background:${rec.isOnline ? "#2E9E62" : "#CBD5E1"};"></span>
                <span class="fg-dock-info">
                  <span class="fg-dock-name">${esc(shortNameOf(rec.person.name))}${isSelf ? " (Bạn)" : ""}</span>
                  <span class="fg-dock-code">${esc(rec.code)}${allowed && rec.openTasks.length ? ` · ${rec.openTasks.length} task` : !allowed ? " · 🔒" : ""}</span>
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
        btn.addEventListener("click", () => focusAndIsolateDesk(btn.dataset.code, false));
      });
      bottomDockEl.querySelectorAll(".js-dock-toggle").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleSeatPresence(btn.dataset.pid);
        });
      });
    }

    // ---------- Project 3D Coordinates -> 2D Viewport Percentages for Prop Pills ----------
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
        const pos = projectToStage(meta.x, 2.05, meta.z);
        const cx = Math.max(8, Math.min(92, pos.xPct));
        const cy = Math.max(9, Math.min(89, pos.yPct));
        btn.style.left = `${cx.toFixed(2)}%`;
        btn.style.top = `${cy.toFixed(2)}%`;
      });
    }

    // ---------- Raycasting: Hover Pad Elevation (+0.08) + Frosted Tooltip + Tap ----------
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let hoveredCode = null;
    let hoveredPropId = null;
    let pointerDownPos = { x: 0, y: 0 };

    function resolveHitTarget(hitObject) {
      let cur = hitObject;
      while (cur && cur !== worldRoot) {
        if (cur.name && cur.name.startsWith("desk_")) {
          return { type: "desk", id: cur.name.slice(5) };
        }
        if (cur.name && cur.name.startsWith("prop_")) {
          const found = PERIMETER_PROPS.find((p) => p.meshName === cur.name);
          if (found) return { type: "prop", id: found.id };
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
          // Requirement 4.1: Lift floor tile gently by +0.08 on hover!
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
        if (!hits[i].object.visible) continue;
        // Traverse up to verify ancestor visibility
        let vis = true;
        let p = hits[i].object;
        while (p) {
          if (!p.visible) { vis = false; break; }
          p = p.parent;
        }
        if (!vis) continue;
        const resolved = resolveHitTarget(hits[i].object);
        if (resolved) {
          found = resolved;
          break;
        }
      }

      if (found && found.type === "desk") {
        setHoveredDesk(found.id);
        hoveredPropId = null;
        renderer.domElement.style.cursor = "pointer";

        const rec = deskRecords.find((r) => r.code === found.id);
        if (rec) {
          const allowed = canAccessDeskData(me, rec.person);
          const anchor = projectToStage(rec.slot.x, 1.65, rec.slot.z);
          tooltipEl.style.left = `${anchor.xPct.toFixed(2)}%`;
          tooltipEl.style.top = `${anchor.yPct.toFixed(2)}%`;
          tooltipEl.innerHTML = allowed
            ? `<span class="fg-tip-dot" style="background:${rec.pal.cssDot};"></span>
               <strong>${esc(shortNameOf(rec.person.name))}</strong>
               <span class="fg-tip-meta">${esc(rec.code)} · ${rec.openTasks.length} task mở</span>`
            : `<span class="fg-tip-dot" style="background:${rec.pal.cssDot};"></span>
               <strong>${esc(shortNameOf(rec.person.name))}</strong>
               <span class="fg-tip-meta">${esc(rec.code)} · ${esc(rec.pal.title)} 🔒</span>`;
          tooltipEl.classList.remove("hidden");
        }
      } else if (found && found.type === "prop" && !runtime.focusedDeskCode) {
        setHoveredDesk(null);
        hoveredPropId = found.id;
        renderer.domElement.style.cursor = "pointer";
        tooltipEl.classList.add("hidden");
      } else {
        setHoveredDesk(null);
        hoveredPropId = null;
        renderer.domElement.style.cursor = "grab";
        tooltipEl.classList.add("hidden");
      }
    });

    renderer.domElement.addEventListener("pointerleave", () => {
      setHoveredDesk(null);
      hoveredPropId = null;
      tooltipEl.classList.add("hidden");
    });

    renderer.domElement.addEventListener("pointerdown", (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    renderer.domElement.addEventListener("pointerup", (e) => {
      // Ignore camera drag gestures (> 6px movement)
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
        const resolved = resolveHitTarget(hits[i].object);
        if (resolved) {
          if (resolved.type === "desk") {
            focusAndIsolateDesk(resolved.id, false);
            return;
          }
          if (resolved.type === "prop" && !runtime.focusedDeskCode) {
            openPerimeterPropDrawer(resolved.id);
            return;
          }
        }
      }
    });

    // Header & Keyboard Shortcuts
    btnMyDesk.addEventListener("click", () => focusAndIsolateDesk(myRecord.code, false));

    const onKeyDown = (e) => {
      if (e.key === "Escape" && (runtime.focusedDeskCode || runtime.activePropId)) {
        returnToOverview();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const onResize = () => {
      if (!document.body.contains(canvasMount)) return;
      updateCameraFrustum();
      updatePropPillPositions();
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

    // ---------- 60fps Render & Subtle Idle Breathing Loop ----------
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
          ch.userData.headGroup.position.y = 1.11 + Math.sin(elapsed * 2.4 + idx) * 0.008;
        }
      });

      controls.update();
      updatePropPillPositions();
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

    // Initial sync & render!
    syncAll3DDataStates();
    if (runtime.focusedDeskCode) {
      focusAndIsolateDesk(runtime.focusedDeskCode, true);
    }
    animate();
  }

  function resetOfficeEntrance() {
    clearTabPresence();
    runtime.focusedDeskCode = null;
    runtime.activePropId = null;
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

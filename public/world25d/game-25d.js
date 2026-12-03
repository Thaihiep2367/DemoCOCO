// ============================================================================
// WORD FARM 2.5D - MAIN GAME ENGINE, 8-WAY CAMERA-RELATIVE SPRITES & RPG LOOP
// ============================================================================

(function () {
  // Simple Web Audio retro synthesizer + TTS pronunciation (US-20)
  const AudioFX = {
    enabled: true,
    ctx: null,
    ensure() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    tone(freq, dur = 0.1, type = 'triangle', vol = 0.12, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    },
    step() { this.tone(150 + Math.random() * 40, 0.045, 'sine', 0.05); },
    jump() { this.tone(280, 0.08, 'sine', 0.1); this.tone(420, 0.12, 'triangle', 0.1, 0.05); },
    plant() { this.tone(330, 0.08, 'triangle', 0.12); this.tone(440, 0.1, 'triangle', 0.12, 0.06); },
    harvest() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.13, i * 0.055));
    },
    hit() {
      this.tone(180, 0.12, 'sawtooth', 0.16);
      this.tone(520, 0.16, 'square', 0.12, 0.04);
    },
    error() {
      this.tone(190, 0.14, 'sawtooth', 0.13);
      this.tone(145, 0.18, 'sawtooth', 0.13, 0.1);
    },
    speakWord(word) {
      if (!this.enabled || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(word);
        u.lang = 'en-US';
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }
  };

  const WORD_BANK = [
    { w: 'CARROT',    m: 'Củ Cà Rốt',     clue: 'Củ màu cam giòn ngọt, tăng 10% chí mạng cho Xạ Thủ' },
    { w: 'TOMATO',    m: 'Quả Cà Chua',   clue: 'Quả mọng đỏ nấu canh trứng, món tủ của Sát Thủ' },
    { w: 'PUMPKIN',   m: 'Quả Bí Ngô',    clue: 'Quả khổng lồ 5 HP giáp cứng của Hộ Vệ' },
    { w: 'MELON',     m: 'Quả Dưa Hấu',   clue: 'Vỏ xanh ruột đỏ mọng nước giải nhiệt mùa hè' },
    { w: 'POTATO',    m: 'Củ Khoai Tây',  clue: 'Củ vàng bùi béo mọc dưới lòng đất' },
    { w: 'HARVEST',   m: 'Vụ Thu Hoạch',  clue: 'Hoạt động gặt hái nông sản khi cây chín vàng' },
    { w: 'ORCHARD',   m: 'Vườn Cây Ăn Quả', clue: 'Khu vườn rộng trồng nhiều cây trái ngọt' },
    { w: 'GARLIC',    m: 'Củ Tỏi',        clue: 'Gia vị thơm nồng xua đuổi tà ma và sâu bọ' },
    { w: 'MANGO',     m: 'Quả Xoài Chín', clue: 'Trái vàng thơm lừng đặc sản miền nhiệt đới' },
    { w: 'FARMER',    m: 'Người Nông Dân', clue: 'Nhân vật đội nón rơm cầm đinh ba chăm sóc nông trại' },
    { w: 'SPROUT',    m: 'Mầm Non',       clue: 'Chồi xanh mới nhú lên từ hạt giống dưới đất' },
    { w: 'VILLAGE',   m: 'Ngôi Làng Quê', clue: 'Nơi yên bình có chợ quê, cánh đồng và mái nhà ngói đỏ' }
  ];

  const PEST_QUIZZES = [
    { word: 'TOMATO',  correct: 'Quả Cà Chua',  wrongs: ['Củ Khoai Tây', 'Quả Bí Ngô', 'Củ Hành Tây'] },
    { word: 'HARVEST', correct: 'Thu Hoạch Mùa Màng', wrongs: ['Đóng Băng', 'Ngủ Đông', 'Bỏ Hoang'] },
    { word: 'SPROUT',  correct: 'Mầm Cây Non',  wrongs: ['Hòn Đá Tảng', 'Đám Mây Đen', 'Ngọn Đuốc'] },
    { word: 'ORCHARD', correct: 'Vườn Cây Ăn Quả', wrongs: ['Hang Động Tối', 'Sa Mạc Cát', 'Đỉnh Núi Tuyết'] },
    { word: 'FERTILE', correct: 'Màu Mỡ, Tốt Tươi', wrongs: ['Khô Cằn', 'Độc Hại', 'Băng Giá'] }
  ];

  // State
  const state = {
    gold: 320,
    level: 1,
    exp: 0,
    expMax: 100,
    sheathedTool: false,      // Toggle between south.png and south 2.png!
    controllingRanger: false, // Can switch playable hero to Model/image.png!
    rangerFollowing: true,    // Ranger companion follows Farmer by default
    turntableMode: false,     // 360 showcase of all 8 Model/ directions
    lightingMode: 'day',      // 'day' | 'sunset' | 'night'
    cameraPreset: 'hd2d',     // 'hd2d' | 'iso' | 'close'
    selectedHotbar: 0,
    activeDirKey: 'south',
    seeds: { carrot: 4, tomato: 3, potato: 2, watermelon: 2, pumpkin: 1 },
    cropsBag: { carrot: 2, tomato: 1, potato: 1, watermelon: 0, pumpkin: 1 },
    fertilizer: 3,
    pesticide: 2,
    scarecrowCharges: 0,
    marketTab: 'seeds',
    missedWords: [],
    wordsLearned: 0
  };

  const HOTBAR_ITEMS = [
    { key: 'tool',       icon: '🔱', label: 'Đinh Ba' },
    { key: 'carrot',     icon: '🥕', label: 'Hạt Cà Rốt' },
    { key: 'tomato',     icon: '🍅', label: 'Hạt Cà Chua' },
    { key: 'potato',     icon: '🥔', label: 'Hạt Khoai' },
    { key: 'watermelon', icon: '🍉', label: 'Hạt Dưa' },
    { key: 'pumpkin',    icon: '🎃', label: 'Hạt Bí Ngô' },
    { key: 'fertilizer', icon: '✨', label: 'Phân Bón' },
    { key: 'pesticide',  icon: '🧪', label: 'Trừ Sâu' }
  ];

  let scene, camera, renderer;
  let animFrameId = null;
  let isDisposed = false;
  let hemiLight, sunLight, ambientLight;
  let raycaster, mouseNDC;

  // Camera spherical orbit around player
  const camCtrl = {
    yaw: 0.0,
    targetYaw: 0.0,
    pitch: 0.58,       // HD-2D ~33 deg tilt!
    targetPitch: 0.58,
    distance: 13.5,
    targetDistance: 13.5,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    focusPos: new THREE.Vector3(0, 0.8, 2)
  };

  // Player 2.5D entity
  const player = {
    x: -0.5,
    y: 0,
    z: 3.2,
    vy: 0,
    onGround: true,
    facingX: 0,
    facingZ: 1,       // Facing South (+Z) initially
    moveSpeed: 6.2,
    walkPhase: 0,
    swingTimer: 0,
    moveTarget: null, // Click-to-move destination {x, z}
    root: null,
    spritePivot: null,
    mesh: null,
    mat: null,
    shadowMesh: null
  };

  // Ranger NPC / Companion (Model/image.png)
  const ranger = {
    x: 7.4,
    y: 0,
    z: -6.2,
    homeX: 7.4,
    homeZ: -6.2,
    walkPhase: 0,
    root: null,
    mesh: null,
    mat: null
  };

  // Pet Shiba (US-12)
  const shiba = {
    x: -2.0,
    y: 0,
    z: 3.8,
    walkPhase: 0,
    root: null,
    mesh: null
  };

  // 2.5D Cave Monsters
  const monsters = [];
  // 3D Particle bursts (coins, dust, harvest cubes, arrows)
  const particles = [];
  // Click marker ring
  let clickMarker = null;
  // Firefly particles for Sunset/Night
  let fireflies = null;

  const keysDown = {};
  let activeInteraction = null;
  let activePestPlot = null;
  let activeCombatTarget = null;
  let currentWordChallenge = null;
  let typedSlots = [];
  let usedBankIndices = [];

  // Create a 2.5D upright pixel-art billboard mesh with contact shadow & real light response
  function create25DBillboard(texture, widthWorld, heightWorld) {
    const root = new THREE.Group();

    // Soft ground contact shadow
    const shadowGeo = new THREE.CircleGeometry(widthWorld * 0.36, 16);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x050806,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.025;
    root.add(shadowMesh);

    // Pivot at character feet so waddle/hop & pitchfork swing pivot cleanly at boots!
    const pivot = new THREE.Group();
    const planeGeo = new THREE.PlaneGeometry(widthWorld, heightWorld);
    planeGeo.translate(0, heightWorld / 2, 0);

    const mat = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.32,
      roughness: 0.85,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = false;

    // Custom depth material so the 2D sprite casts a pixel-accurate shadow silhouette onto the 3D ground!
    if (THREE.MeshDepthMaterial && THREE.RGBADepthPacking) {
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: texture,
        alphaTest: 0.35
      });
    }

    pivot.add(mesh);
    root.add(pivot);

    return { root, pivot, mesh, mat, shadowMesh };
  }

  // Compute exact 8-directional sprite key relative to current 3D camera yaw!
  function computeCameraRelativeDirection(faceX, faceZ, cameraYaw) {
    // Camera screen axes on XZ plane:
    // right = (cos(yaw), -sin(yaw))
    // towardCamera (South on screen) = (sin(yaw), cos(yaw))
    const screenX = faceX * Math.cos(cameraYaw) - faceZ * Math.sin(cameraYaw);
    const screenY = faceX * Math.sin(cameraYaw) + faceZ * Math.cos(cameraYaw);

    const deg = (Math.atan2(screenX, screenY) * 180) / Math.PI; // -180..+180, 0 = South
    if (deg >= -22.5 && deg < 22.5) {
      return state.sheathedTool ? 'south 2' : 'south';
    }
    if (deg >= 22.5 && deg < 67.5) return 'south-east';
    if (deg >= 67.5 && deg < 112.5) return 'east';
    if (deg >= 112.5 && deg < 157.5) return 'north-east';
    if (deg >= 157.5 || deg < -157.5) return 'north';
    if (deg >= -157.5 && deg < -112.5) return 'north-west';
    if (deg >= -112.5 && deg < -67.5) return 'west';
    return 'south-west';
  }

  function applyHeroTexture(dirKey) {
    const targetKey = state.controllingRanger ? 'image' : dirKey;
    const spriteObj = WorldTextures.modelSprites[targetKey];
    if (!spriteObj || !player.mat) return;

    if (player.mat.map !== spriteObj.texture) {
      player.mat.map = spriteObj.texture;
      player.mat.needsUpdate = true;
      if (player.mesh.customDepthMaterial) {
        player.mesh.customDepthMaterial.map = spriteObj.texture;
        player.mesh.customDepthMaterial.needsUpdate = true;
      }
    }

    if (state.activeDirKey !== targetKey) {
      state.activeDirKey = targetKey;
      updateCompassUI();
    }
  }

  function spawnDustPuff(x, y, z, color = 0xd8c39e, count = 2) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.14),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 })
      );
      m.position.set(x + (Math.random() - 0.5) * 0.35, y + 0.12, z + (Math.random() - 0.5) * 0.35);
      scene.add(m);
      particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 0.9 + Math.random() * 1.1,
        vz: (Math.random() - 0.5) * 1.2,
        gravity: -2.0,
        life: 0.45,
        maxLife: 0.45
      });
    }
  }

  function spawnHarvestBurst(x, y, z, cropColor) {
    for (let i = 0; i < 12; i++) {
      const isGold = i % 2 === 0;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshStandardMaterial({
          color: isGold ? 0xf1c40f : cropColor,
          emissive: isGold ? 0x6e5200 : 0x000000,
          roughness: 0.4
        })
      );
      m.position.set(x, y + 0.45, z);
      scene.add(m);
      const ang = (i / 12) * Math.PI * 2;
      const spd = 2.0 + Math.random() * 1.8;
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 3.8 + Math.random() * 2.2,
        vz: Math.sin(ang) * spd,
        gravity: -9.8,
        spin: true,
        life: 0.95,
        maxLife: 0.95
      });
    }
  }

  function spawnFloatingWorldText(worldX, worldY, worldZ, text, color = '#ffeaa7') {
    const layer = document.getElementById('world-labels');
    if (!layer) return;
    const v = new THREE.Vector3(worldX, worldY, worldZ);
    v.project(camera);
    if (v.z > 1) return;
    const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;

    const el = document.createElement('div');
    el.className = 'floating-dmg';
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    el.style.color = color;
    el.textContent = text;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }

  function showToast(msg) {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function gainExp(amount) {
    state.exp += amount;
    while (state.exp >= state.expMax) {
      state.exp -= state.expMax;
      state.level += 1;
      state.expMax = Math.round(state.expMax * 1.25);
      AudioFX.harvest();
      spawnHarvestBurst(player.x, player.y + 0.5, player.z, 0x55efc4);
      showToast(`🎉 THĂNG CẤP! Nông Dân đạt Level ${state.level}!`);
    }
    refreshHUD();
  }

  function initMonsters() {
    const defs = [
      {
        id: 'slime',
        name: 'Sát Thủ Chanh',
        hp: 2,
        maxHp: 2,
        x: 9.2,
        z: -4.6,
        tex: WorldTextures.entityTex.lemonSlime,
        w: 1.55,
        h: 1.35,
        goldReward: 35
      },
      {
        id: 'melon',
        name: 'Dưa Hấu Nổ',
        hp: 3,
        maxHp: 3,
        x: 13.8,
        z: -5.8,
        tex: WorldTextures.entityTex.bombMelon,
        w: 1.75,
        h: 1.55,
        goldReward: 55
      },
      {
        id: 'boss',
        name: 'Vua Bí Ngô Canh Cổng',
        hp: 4,
        maxHp: 4,
        x: 12.5,
        z: -9.8,
        tex: WorldTextures.entityTex.pumpkinBoss,
        w: 2.35,
        h: 2.15,
        goldReward: 95
      }
    ];

    defs.forEach((d, idx) => {
      const b = create25DBillboard(d.tex, d.w, d.h);
      const gy = WorldBuilder.getGroundHeight(d.x, d.z);
      b.root.position.set(d.x, gy, d.z);
      scene.add(b.root);
      monsters.push({
        ...d,
        homeX: d.x,
        homeZ: d.z,
        y: gy,
        phase: idx * 2.1,
        respawnTimer: 0,
        ...b
      });
    });
  }

  function initFireflies() {
    const count = 55;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 38;
      pos[i * 3 + 1] = 0.6 + Math.random() * 2.8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 36;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffeaa7,
      size: 0.24,
      transparent: true,
      opacity: 0.0
    });
    fireflies = new THREE.Points(geo, mat);
    scene.add(fireflies);
  }

  function applyLightingMode(mode) {
    state.lightingMode = mode;
    if (mode === 'day') {
      scene.background = new THREE.Color(0x87ceeb);
      scene.fog = new THREE.FogExp2(0x9bd7f0, 0.014);
      hemiLight.color.setHex(0xdff9fb);
      hemiLight.groundColor.setHex(0x4b6b3c);
      hemiLight.intensity = 0.72;
      sunLight.color.setHex(0xfff5d6);
      sunLight.intensity = 1.22;
      sunLight.position.set(16, 26, 14);
      if (fireflies) fireflies.material.opacity = 0.0;
    } else if (mode === 'sunset') {
      scene.background = new THREE.Color(0xd36b47);
      scene.fog = new THREE.FogExp2(0xc96c50, 0.017);
      hemiLight.color.setHex(0xffbe76);
      hemiLight.groundColor.setHex(0x3c2722);
      hemiLight.intensity = 0.62;
      sunLight.color.setHex(0xff793f);
      sunLight.intensity = 1.15;
      sunLight.position.set(-22, 13, 16);
      if (fireflies) fireflies.material.opacity = 0.55;
    } else {
      scene.background = new THREE.Color(0x0c1426);
      scene.fog = new THREE.FogExp2(0x0c1528, 0.02);
      hemiLight.color.setHex(0x4a69bd);
      hemiLight.groundColor.setHex(0x141d26);
      hemiLight.intensity = 0.45;
      sunLight.color.setHex(0x82ccdd);
      sunLight.intensity = 0.52;
      sunLight.position.set(-14, 22, -12);
      if (fireflies) fireflies.material.opacity = 0.92;
    }

    ['day', 'sunset', 'night'].forEach((m) => {
      const btn = document.getElementById(`btn-light-${m}`);
      if (btn) btn.classList.toggle('active', m === mode);
    });
  }

  function setCameraPreset(preset) {
    state.cameraPreset = preset;
    if (preset === 'hd2d') {
      camCtrl.targetPitch = 0.55;
      camCtrl.targetDistance = 13.5;
    } else if (preset === 'iso') {
      camCtrl.targetPitch = 0.78;
      camCtrl.targetDistance = 17.5;
      camCtrl.targetYaw = Math.PI / 4;
    } else if (preset === 'close') {
      camCtrl.targetPitch = 0.42;
      camCtrl.targetDistance = 8.8;
    }
    ['hd2d', 'iso', 'close'].forEach((p) => {
      const btn = document.getElementById(`btn-cam-${p}`);
      if (btn) btn.classList.toggle('active', p === preset);
    });
  }

  // Interaction Logic
  function findNearestInteraction() {
    let best = null;
    let bestDist = 2.35;

    // 1. Check 12 Farm Plots
    for (let i = 0; i < WorldBuilder.plotObjects.length; i++) {
      const pl = WorldBuilder.plotObjects[i];
      const d = Math.hypot(player.x - pl.x, player.z - pl.z);
      if (d < 1.95 && d < bestDist) {
        bestDist = d;
        let actionLabel = 'Gieo Hạt';
        if (pl.crop) {
          if (pl.pest) actionLabel = '🐛 Bắt Sâu (Quiz)';
          else if (pl.elapsed >= pl.growSec) actionLabel = `🧺 Thu Hoạch ${CROP_DEFS[pl.crop].name}`;
          else actionLabel = `✨ Bón Phân (${Math.ceil(pl.growSec - pl.elapsed)}s)`;
        }
        best = { type: 'plot', plot: pl, x: pl.x, y: 1.05, z: pl.z, label: `[E] Ô #${i + 1}: ${actionLabel}` };
      }
    }

    // 2. Check Market Stall
    const dMarket = Math.hypot(player.x - (-12.5), player.z - 2.2);
    if (dMarket < 3.4 && dMarket < bestDist + 1.0) {
      best = { type: 'market', x: -12.5, y: 2.9, z: 2.2, label: '[E] Mở Chợ Quê Nông Sản 🏪' };
    }

    // 2.5 Check 3D Game Lab Puzzle Shrine on Plaza (-2.2, 0.2)
    const dGameLab = Math.hypot(player.x - (-2.2), player.z - 0.2);
    if (dGameLab < 2.6) {
      best = {
        type: 'gamelab',
        x: -2.2,
        y: 2.65,
        z: 0.2,
        label: '[E] Mở Phòng Giải Đố 6 Mini-Games v15 🎮'
      };
    }

    // 3. Check Ranger NPC (when not currently playing AS Ranger)
    if (!state.controllingRanger) {
      const dRanger = Math.hypot(player.x - ranger.x, player.z - ranger.z);
      if (dRanger < 2.3) {
        best = { type: 'ranger', x: ranger.x, y: ranger.y + 2.1, z: ranger.z, label: '[E] Trò Chuyện Xạ Thủ (image.png) 🏹' };
      }
    }

    // 4. Check Living Monsters
    for (let i = 0; i < monsters.length; i++) {
      const m = monsters[i];
      if (m.hp <= 0) continue;
      const d = Math.hypot(player.x - m.x, player.z - m.z);
      if (d < 2.8) {
        best = { type: 'monster', monster: m, x: m.x, y: m.y + m.h + 0.35, z: m.z, label: `[E] Đánh ${m.name} (${m.hp}/${m.maxHp} HP) ⚔️` };
      }
    }

    // 5. Check Dungeon Cave Portal
    const dCave = Math.hypot(player.x - 12.5, player.z - (-11.6));
    if (dCave < 3.1) {
      best = { type: 'portal', x: 12.5, y: 3.2, z: -12.2, label: '[E] Khiêu Chiến Hang Động Từ Vựng 👑' };
    }

    return best;
  }

  function interactWithPlot(pl) {
    player.swingTimer = 0.32;
    const selectedItem = HOTBAR_ITEMS[state.selectedHotbar].key;

    if (pl.crop && pl.pest) {
      if (selectedItem === 'pesticide' && state.pesticide > 0) {
        state.pesticide -= 1;
        pl.pest = false;
        WorldBuilder.rebuildPlotCropMesh(pl);
        AudioFX.harvest();
        spawnHarvestBurst(pl.x, 0.4, pl.z, 0x2ecc71);
        spawnFloatingWorldText(pl.x, 1.3, pl.z, '🧪 Đã Xịt Thuốc Trừ Sâu!', '#55efc4');
        refreshHUD();
        return;
      }
      openPestQuizModal(pl);
      return;
    }

    if (pl.crop && pl.elapsed >= pl.growSec) {
      // Harvest ripe crop! (US-09)
      const cropKey = pl.crop;
      const def = CROP_DEFS[cropKey];
      const qty = 2 + (Math.random() < 0.35 ? 1 : 0);
      state.cropsBag[cropKey] = (state.cropsBag[cropKey] || 0) + qty;
      pl.crop = null;
      pl.elapsed = 0;
      pl.growSec = 0;
      pl.pest = false;
      WorldBuilder.rebuildPlotCropMesh(pl);

      AudioFX.harvest();
      spawnHarvestBurst(pl.x, 0.3, pl.z, def.color);
      spawnFloatingWorldText(pl.x, 1.3, pl.z, `+${qty} ${def.icon} ${def.name}`, '#f1c40f');
      gainExp(28);
      refreshHUD();
      return;
    }

    if (pl.crop && pl.elapsed < pl.growSec) {
      // Apply Fertilizer if available! (US-05)
      if (state.fertilizer > 0) {
        state.fertilizer -= 1;
        pl.elapsed = pl.growSec;
        WorldBuilder.rebuildPlotCropMesh(pl);
        AudioFX.plant();
        spawnHarvestBurst(pl.x, 0.25, pl.z, 0xf1c40f);
        spawnFloatingWorldText(pl.x, 1.2, pl.z, '✨ Chín Thần Tốc!', '#55efc4');
        refreshHUD();
      } else {
        const left = Math.ceil(pl.growSec - pl.elapsed);
        showToast(`⏳ ${CROP_DEFS[pl.crop].name} còn ${left}s nữa mới chín! (Mua Phân Bón ở Chợ Quê)`);
      }
      return;
    }

    // Plot is empty -> Plant seed!
    let seedToPlant = CROP_DEFS[selectedItem] ? selectedItem : null;
    if (!seedToPlant || (state.seeds[seedToPlant] || 0) <= 0) {
      // Auto pick first available seed in bag
      seedToPlant = Object.keys(CROP_DEFS).find((k) => (state.seeds[k] || 0) > 0) || null;
    }

    if (!seedToPlant) {
      AudioFX.error();
      showToast('🌱 Đã hết hạt giống! Hãy ghé Chợ Quê Nông Sản để mua thêm.');
      return;
    }

    state.seeds[seedToPlant] -= 1;
    pl.crop = seedToPlant;
    pl.elapsed = 0;
    pl.growSec = CROP_DEFS[seedToPlant].growSec;
    pl.pest = false;
    WorldBuilder.rebuildPlotCropMesh(pl);

    AudioFX.plant();
    spawnDustPuff(pl.x, 0.28, pl.z, 0x8d5524, 6);
    spawnFloatingWorldText(pl.x, 1.1, pl.z, `🌱 Gieo ${CROP_DEFS[seedToPlant].name}`, '#82e0aa');
    refreshHUD();
  }

  function triggerInteraction() {
    if (isAnyModalOpen()) return;
    const inter = activeInteraction || findNearestInteraction();
    if (!inter) {
      // Swing pitchfork playfully
      player.swingTimer = 0.28;
      AudioFX.step();
      return;
    }
    if (inter.type === 'plot') interactWithPlot(inter.plot);
    else if (inter.type === 'market') openMarketModal();
    else if (inter.type === 'gamelab') window.WordFarmMiniGames?.open('wordle');
    else if (inter.type === 'ranger') openRangerModal();
    else if (inter.type === 'monster') {
      if (inter.monster.id === 'boss' && window.WordFarmMiniGames) {
        window.WordFarmMiniGames.open('boss-search', inter.monster);
      } else if (inter.monster.id === 'melon' && window.WordFarmMiniGames) {
        window.WordFarmMiniGames.open('cloze', inter.monster);
      } else {
        openWordCombatModal(inter.monster);
      }
    } else if (inter.type === 'portal') {
      const boss = monsters.find((m) => m.id === 'boss' && m.hp > 0) || monsters[0];
      boss.hp = Math.max(1, boss.hp);
      if (window.WordFarmMiniGames) {
        window.WordFarmMiniGames.open('boss-search', boss);
      } else {
        openWordCombatModal(boss);
      }
    }
  }

  function isAnyModalOpen() {
    return document.querySelectorAll('.modal-backdrop.open').length > 0;
  }

  // ================= MODALS =================
  function recordMissedWord(word, meaning) {
    if (!word) return;
    if (!state.missedWords.some((item) => item.word === word)) {
      state.missedWords.push({ word, correct: meaning || 'Nông sản trang trại' });
    }
  }

  function openMarketModal(tabOverride) {
    if (tabOverride) state.marketTab = tabOverride;
    const box = document.getElementById('market-items-container');
    if (!box) return;
    box.innerHTML = '';

    const tabSeeds = document.getElementById('mkt-tab-seeds');
    const tabTools = document.getElementById('mkt-tab-tools');
    if (tabSeeds) tabSeeds.classList.toggle('active', state.marketTab === 'seeds');
    if (tabTools) tabTools.classList.toggle('active', state.marketTab === 'tools');

    if (state.marketTab === 'seeds') {
      Object.entries(CROP_DEFS).forEach(([key, def]) => {
        const card = document.createElement('div');
        card.className = 'shop-card';
        const haveSeed = state.seeds[key] || 0;
        const haveCrop = state.cropsBag[key] || 0;
        card.innerHTML = `
          <div style="font-size:28px">${def.icon}</div>
          <b>${def.name} (${def.hp} HP)</b>
          <small>Hạt kho: <b>${haveSeed}</b> • Quả kho: <b>${haveCrop}</b></small>
          <button class="rpg-action-btn gold" data-buy="${key}">Mua Hạt (${def.buyCost} 🪙)</button>
          <button class="rpg-action-btn" style="margin-top:4px" data-sell="${key}">Bán Quả (+${def.sellGold} 🪙)</button>
        `;
        box.appendChild(card);
      });

      box.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-buy');
          const cost = CROP_DEFS[k].buyCost;
          if (state.gold < cost) {
            AudioFX.error();
            showToast('❌ Không đủ Vàng để mua hạt giống!');
            return;
          }
          state.gold -= cost;
          state.seeds[k] = (state.seeds[k] || 0) + 1;
          AudioFX.plant();
          refreshHUD();
          openMarketModal('seeds');
        };
      });

      box.querySelectorAll('[data-sell]').forEach((btn) => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-sell');
          if ((state.cropsBag[k] || 0) <= 0) {
            AudioFX.error();
            showToast('❌ Kho chưa có nông sản này để bán!');
            return;
          }
          state.cropsBag[k] -= 1;
          state.gold += CROP_DEFS[k].sellGold;
          AudioFX.harvest();
          refreshHUD();
          openMarketModal('seeds');
        };
      });
    } else {
      const toolDefs = [
        {
          id: 'fert',
          icon: '✨',
          name: 'Phân Bón Vi Sinh',
          desc: `Đang có: <b>${state.fertilizer}</b> gói (Chín thần tốc +60s)`,
          cost: 30,
          onBuy() { state.fertilizer += 1; }
        },
        {
          id: 'pest',
          icon: '🧪',
          name: 'Thuốc Trừ Sâu Sinh Học',
          desc: `Đang có: <b>${state.pesticide}</b> bình (Diệt sâu lập tức)`,
          cost: 20,
          onBuy() { state.pesticide += 1; }
        },
        {
          id: 'scarecrow',
          icon: '🌾',
          name: 'Bù Nhìn Rơm Sơ Cua',
          desc: `Giáp cộng thêm: <b>+${state.scarecrowCharges}</b> HP khi đấu Boss Bí Ngô`,
          cost: 80,
          onBuy() { state.scarecrowCharges += 2; }
        }
      ];

      toolDefs.forEach((td) => {
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div style="font-size:28px">${td.icon}</div>
          <b>${td.name}</b>
          <small>${td.desc}</small>
          <button class="rpg-action-btn gold" data-tool="${td.id}">Mua (${td.cost} 🪙)</button>
        `;
        card.querySelector('button').onclick = () => {
          if (state.gold < td.cost) {
            AudioFX.error();
            showToast(`❌ Không đủ ${td.cost} Vàng!`);
            return;
          }
          state.gold -= td.cost;
          td.onBuy();
          AudioFX.plant();
          refreshHUD();
          openMarketModal('tools');
        };
        box.appendChild(card);
      });
    }

    document.getElementById('modal-market').classList.add('open');
  }

  function openPestQuizModal(plot) {
    activePestPlot = plot;
    let q;
    let isReviewMistake = false;

    if (state.missedWords.length > 0) {
      isReviewMistake = true;
      const missed = state.missedWords[0];
      const decoys = ['Củ Khoai Tây', 'Đám Mây Đen', 'Ngọn Đuốc Sáng', 'Hòn Đá Tảng', 'Cành Cây Khô']
        .filter((d) => d !== missed.correct)
        .slice(0, 3);
      q = { word: missed.word, correct: missed.correct, wrongs: decoys };
    } else {
      q = PEST_QUIZZES[Math.floor(Math.random() * PEST_QUIZZES.length)];
    }

    const revBadge = document.getElementById('pest-review-badge');
    if (revBadge) revBadge.style.display = isReviewMistake ? 'block' : 'none';

    const pestBtn = document.getElementById('btn-use-pesticide');
    if (pestBtn) {
      pestBtn.textContent = `🧪 Xịt Thuốc Trừ Sâu Sinh Học (Còn ${state.pesticide})`;
      pestBtn.disabled = state.pesticide <= 0;
    }

    document.getElementById('pest-word-title').textContent = q.word;
    AudioFX.speakWord(q.word);

    const opts = [q.correct, ...q.wrongs].sort(() => Math.random() - 0.5);
    const wrap = document.getElementById('pest-quiz-options');
    wrap.innerHTML = '';
    opts.forEach((opt) => {
      const b = document.createElement('button');
      b.className = 'quiz-opt-btn';
      b.textContent = opt;
      b.onclick = () => {
        if (opt === q.correct) {
          if (isReviewMistake) state.missedWords.shift();
          activePestPlot.pest = false;
          WorldBuilder.rebuildPlotCropMesh(activePestPlot);
          document.getElementById('modal-pest').classList.remove('open');
          AudioFX.harvest();
          spawnHarvestBurst(activePestPlot.x, 0.4, activePestPlot.z, 0x2ecc71);
          spawnFloatingWorldText(activePestPlot.x, 1.3, activePestPlot.z, '🐛 Đã Diệt Sâu! +25 EXP', '#55efc4');
          gainExp(25);
        } else {
          AudioFX.error();
          showToast('❌ Nghĩa chưa đúng! Hãy thử chọn lại nhé.');
        }
      };
      wrap.appendChild(b);
    });

    document.getElementById('modal-pest').classList.add('open');
  }

  function scrambleString(word) {
    const arr = word.split('');
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.join('') === word) arr.reverse();
    return arr;
  }

  function openWordCombatModal(mon) {
    activeCombatTarget = mon;
    currentWordChallenge = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
    currentWordChallenge.bank = scrambleString(currentWordChallenge.w);
    typedSlots = new Array(currentWordChallenge.w.length).fill('');
    usedBankIndices = [];

    document.getElementById('combat-mon-title').textContent = `⚔️ Đấu Từ Vựng 2.5D: ${mon.name} (${mon.hp}/${mon.maxHp} HP)`;
    document.getElementById('combat-word-clue').textContent = `💡 Gợi ý (${currentWordChallenge.m}): ${currentWordChallenge.clue}`;
    renderWordSlashUI();
    document.getElementById('modal-combat').classList.add('open');
  }

  function renderWordSlashUI() {
    const slotsEl = document.getElementById('combat-word-slots');
    const bankEl = document.getElementById('combat-letter-bank');
    if (!slotsEl || !bankEl || !currentWordChallenge) return;

    slotsEl.innerHTML = '';
    typedSlots.forEach((ch, sIdx) => {
      const d = document.createElement('div');
      d.className = 'w-slot' + (ch ? ' filled' : '');
      d.textContent = ch;
      d.title = ch ? 'Click để rút chữ về khay (US-13)' : '';
      d.onclick = () => {
        if (!ch) return;
        const bIdx = usedBankIndices[sIdx];
        typedSlots[sIdx] = '';
        usedBankIndices[sIdx] = undefined;
        // Compact remaining letters? Keep exact slot removable per US-13!
        renderWordSlashUI();
      };
      slotsEl.appendChild(d);
    });

    bankEl.innerHTML = '';
    currentWordChallenge.bank.forEach((ch, bIdx) => {
      const btn = document.createElement('button');
      btn.className = 'l-tile';
      btn.textContent = ch;
      btn.disabled = usedBankIndices.includes(bIdx);
      btn.onclick = () => {
        const emptyIdx = typedSlots.findIndex((v) => !v);
        if (emptyIdx === -1) return;
        typedSlots[emptyIdx] = ch;
        usedBankIndices[emptyIdx] = bIdx;
        AudioFX.tone(420 + emptyIdx * 45, 0.06, 'triangle', 0.1);
        renderWordSlashUI();
        if (typedSlots.every((v) => !!v)) {
          verifyWordSlashAnswer();
        }
      };
      bankEl.appendChild(btn);
    });
  }

  function verifyWordSlashAnswer() {
    const attempt = typedSlots.join('');
    if (attempt === currentWordChallenge.w) {
      document.getElementById('modal-combat').classList.remove('open');
      const m = activeCombatTarget;
      AudioFX.hit();
      AudioFX.speakWord(currentWordChallenge.w);
      state.wordsLearned += 1;
      player.swingTimer = 0.42;

      const dmg = state.rangerFollowing || state.controllingRanger ? 2 : 1;
      m.hp = Math.max(0, m.hp - dmg);
      spawnHarvestBurst(m.x, m.y + 0.8, m.z, 0xff4757);
      spawnFloatingWorldText(m.x, m.y + 2.1, m.z, `💥 ${currentWordChallenge.w}! -${dmg} HP`, '#ff6b6b');

      if (m.hp <= 0) {
        m.root.visible = false;
        m.respawnTimer = 14;
        state.gold += m.goldReward;
        spawnHarvestBurst(m.x, m.y + 0.5, m.z, 0xf1c40f);
        showToast(`🏆 Hạ gục ${m.name}! Nhận +${m.goldReward} Vàng & thuộc từ "${currentWordChallenge.w}"!`);
        gainExp(45);
      } else {
        showToast(`⚔️ Chém chuẩn "${currentWordChallenge.w}"! ${m.name} còn ${m.hp} HP!`);
        gainExp(20);
      }
      refreshHUD();
    } else {
      AudioFX.error();
      if (currentWordChallenge) {
        recordMissedWord(currentWordChallenge.w, currentWordChallenge.m);
      }
      showToast('❌ Chưa đúng thứ tự chữ cái! Hãy click vào ô chữ để xếp lại.');
    }
  }

  function openRangerModal() {
    const statusEl = document.getElementById('ranger-status-desc');
    if (statusEl) {
      statusEl.textContent = state.rangerFollowing
        ? 'Trạng thái: Đang đi theo hộ tống Nông Dân (+1 sát thương bắn tên hỗ trợ!)'
        : 'Trạng thái: Đang đứng canh gác lối lên Hang Động.';
    }
    document.getElementById('modal-ranger').classList.add('open');
  }

  function notifyParentState(eventType = 'WORDFARM_STATE') {
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          {
            source: 'word-farm-25d',
            type: eventType,
            payload: {
              gold: state.gold,
              level: state.level,
              exp: state.exp,
              expMax: state.expMax,
              wordsLearned: state.wordsLearned,
              activeDirKey: state.activeDirKey,
              lightingMode: state.lightingMode,
              cameraPreset: state.cameraPreset,
              controllingRanger: state.controllingRanger,
              sheathedTool: state.sheathedTool
            }
          },
          '*'
        );
      } catch (_) {}
    }
  }

  // ================= UI UPDATES & MINIMAP =================
  function refreshHUD() {
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('hud-gold', state.gold);
    setTxt('hud-level', `Lv.${state.level}`);
    setTxt('hud-exp', `${state.exp}/${state.expMax} EXP`);
    setTxt('hud-words', state.wordsLearned);
    setTxt('hud-role-name', state.controllingRanger ? 'Xạ Thủ (image.png)' : 'Nông Dân (8 Hướng)');

    const avatarImg = document.getElementById('hud-hero-avatar');
    if (avatarImg) {
      const key = state.controllingRanger ? 'image' : (state.sheathedTool ? 'south 2' : 'south');
      if (WorldTextures.modelSprites[key]) {
        avatarImg.src = WorldTextures.modelSprites[key].dataUrl;
      }
    }

    // Hotbar
    const hbWrap = document.getElementById('hotbar-slots');
    if (hbWrap) {
      hbWrap.innerHTML = '';
      HOTBAR_ITEMS.forEach((item, idx) => {
        let qty = '';
        if (CROP_DEFS[item.key]) qty = state.seeds[item.key] || 0;
        else if (item.key === 'fertilizer') qty = state.fertilizer;
        else if (item.key === 'pesticide') qty = state.pesticide;
        else qty = '∞';

        const div = document.createElement('div');
        div.className = 'hb-slot' + (state.selectedHotbar === idx ? ' selected' : '');
        div.innerHTML = `
          <span class="hb-key">${idx + 1}</span>
          <span class="hb-icon">${item.icon}</span>
          <span class="hb-label">${item.label}</span>
          <span class="hb-qty">${qty}</span>
        `;
        div.onclick = () => {
          state.selectedHotbar = idx;
          refreshHUD();
        };
        hbWrap.appendChild(div);
      });
    }
    notifyParentState();
  }

  function populateSpriteInspector() {
    const gridOrder = [
      { key: 'north-west', label: 'NW • Tây Bắc', fx: -0.707, fz: -0.707 },
      { key: 'north',      label: 'N • Bắc',      fx: 0,      fz: -1 },
      { key: 'north-east', label: 'NE • Đông Bắc', fx: 0.707,  fz: -0.707 },
      { key: 'west',       label: 'W • Tây',      fx: -1,     fz: 0 },
      { key: 'center',     label: '360° Xoay',    center: true },
      { key: 'east',       label: 'E • Đông',     fx: 1,      fz: 0 },
      { key: 'south-west', label: 'SW • Tây Nam', fx: -0.707, fz: 0.707 },
      { key: 'south',      label: 'S • Nam',      fx: 0,      fz: 1 },
      { key: 'south-east', label: 'SE • Đông Nam', fx: 0.707,  fz: 0.707 }
    ];

    const wrap = document.getElementById('compass-grid');
    if (!wrap) return;
    wrap.innerHTML = '';

    gridOrder.forEach((cell) => {
      const d = document.createElement('div');
      d.className = 'dir-cell';
      if (cell.center) {
        d.id = 'dir-cell-turntable';
        d.innerHTML = `<div style="font-size:20px">🔄</div><span>Xoay Mẫu 360°</span>`;
        d.onclick = () => {
          state.turntableMode = !state.turntableMode;
          d.classList.toggle('active', state.turntableMode);
          showToast(state.turntableMode ? '🔄 Đã bật chế độ xoay trình diễn 8 hướng!' : '⏹️ Đã tắt xoay tự động.');
        };
      } else {
        d.dataset.dirKey = cell.key;
        const spr = WorldTextures.modelSprites[cell.key];
        d.innerHTML = `<img src="${spr ? spr.dataUrl : ''}" alt="${cell.key}"><span>${cell.label}</span>`;
        d.onclick = () => {
          state.controllingRanger = false;
          state.sheathedTool = false;
          state.turntableMode = false;
          // Face world angle corresponding to this screen direction at current camYaw
          const cosY = Math.cos(camCtrl.yaw);
          const sinY = Math.sin(camCtrl.yaw);
          player.facingX = cell.fx * cosY + cell.fz * sinY;
          player.facingZ = -cell.fx * sinY + cell.fz * cosY;
          refreshHUD();
          updateCompassUI();
        };
      }
      wrap.appendChild(d);
    });

    // Extra chips: south 2.png & image.png
    const s2Img = document.getElementById('chip-img-south2');
    if (s2Img && WorldTextures.modelSprites['south 2']) {
      s2Img.src = WorldTextures.modelSprites['south 2'].dataUrl;
    }
    const rImg = document.getElementById('chip-img-ranger');
    if (rImg && WorldTextures.modelSprites['image']) {
      rImg.src = WorldTextures.modelSprites['image'].dataUrl;
    }
    updateCompassUI();
  }

  function updateCompassUI() {
    const activeLabel = document.getElementById('active-sprite-filename');
    if (activeLabel) {
      activeLabel.textContent = `Model/${state.activeDirKey}.png`;
    }
    document.querySelectorAll('.dir-cell[data-dir-key]').forEach((el) => {
      const k = el.dataset.dirKey;
      const isMatch = state.activeDirKey === k || (k === 'south' && state.activeDirKey === 'south 2');
      el.classList.toggle('active', !state.controllingRanger && isMatch);
    });
    const chipS2 = document.getElementById('chip-south2');
    if (chipS2) chipS2.classList.toggle('active', !state.controllingRanger && state.activeDirKey === 'south 2');
    const chipRanger = document.getElementById('chip-ranger');
    if (chipRanger) chipRanger.classList.toggle('active', state.controllingRanger);
    notifyParentState();
  }

  function drawMinimap() {
    const c = document.getElementById('minimap-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = '#12354a';
    ctx.fillRect(0, 0, w, h);

    // Island rect (-24..24 -> mapped to minimap)
    const toX = (wx) => ((wx + 25) / 50) * w;
    const toY = (wz) => ((wz + 24) / 48) * h;

    ctx.fillStyle = '#4e8c35';
    ctx.fillRect(toX(-24), toY(-23), (48 / 50) * w, (46 / 48) * h);

    // Farmhouse
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(toX(-12.8), toY(-12.2), 22, 16);

    // Market
    ctx.fillStyle = '#f39c12';
    ctx.fillRect(toX(-14.5), toY(1.0), 16, 10);

    // Pond
    ctx.fillStyle = '#2980b9';
    ctx.beginPath();
    ctx.ellipse(toX(-10), toY(12), 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cave
    ctx.fillStyle = '#8e44ad';
    ctx.fillRect(toX(9.5), toY(-15), 24, 16);

    // 12 Farm Plots
    WorldBuilder.plotObjects.forEach((pl) => {
      ctx.fillStyle = pl.pest ? '#e74c3c' : pl.crop ? (pl.elapsed >= pl.growSec ? '#f1c40f' : '#2ecc71') : '#6d4c41';
      ctx.fillRect(toX(pl.x) - 3, toY(pl.z) - 3, 6, 6);
    });

    // Monsters
    monsters.forEach((m) => {
      if (m.hp <= 0) return;
      ctx.fillStyle = '#ff4757';
      ctx.beginPath();
      ctx.arc(toX(m.x), toY(m.z), 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Game Lab Shrine dot
    ctx.fillStyle = '#00d2d3';
    ctx.beginPath();
    ctx.arc(toX(-2.2), toY(0.2), 4.0, 0, Math.PI * 2);
    ctx.fill();

    // Ranger NPC
    ctx.fillStyle = '#55efc4';
    ctx.beginPath();
    ctx.arc(toX(ranger.x), toY(ranger.z), 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Player dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(toX(player.x), toY(player.z), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Update floating 3D->2D world tags (Zone signs + dynamic [E] interaction prompt)
  const staticLabels = [
    { x: -9.5, y: 6.2, z: -9.5, title: '🏡 Nhà Nông Dân' },
    { x: -12.5, y: 3.6, z: 2.2, title: '🏪 Chợ Quê Nông Sản' },
    { x: -2.2, y: 3.1, z: 0.2, title: '🎮 Đài Giải Đố 6 Mini-Games' },
    { x: 6.8, y: 2.2, z: 0.2, title: '🌾 Ruộng 12 Ô Nông Sản' },
    { x: -10.0, y: 1.9, z: 12.0, title: '🌉 Cầu Gỗ Hồ Sen' },
    { x: 12.5, y: 4.8, z: -13.2, title: '👑 Hang Động Từ Vựng' }
  ];
  let labelDomNodes = [];
  let promptDomNode = null;

  function initFloatingLabels() {
    const container = document.getElementById('world-labels');
    staticLabels.forEach((lbl) => {
      const el = document.createElement('div');
      el.className = 'world-tag';
      el.textContent = lbl.title;
      container.appendChild(el);
      labelDomNodes.push({ el, ...lbl });
    });

    promptDomNode = document.createElement('div');
    promptDomNode.className = 'world-tag prompt';
    promptDomNode.style.display = 'none';
    container.appendChild(promptDomNode);
  }

  function updateFloatingLabels() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const tmp = new THREE.Vector3();

    labelDomNodes.forEach((item) => {
      tmp.set(item.x, item.y, item.z).project(camera);
      if (tmp.z > 1) {
        item.el.style.opacity = '0';
      } else {
        const dist = Math.hypot(player.x - item.x, player.z - item.z);
        item.el.style.opacity = dist < 24 ? '0.92' : '0.35';
        item.el.style.left = `${(tmp.x * 0.5 + 0.5) * w}px`;
        item.el.style.top = `${(-tmp.y * 0.5 + 0.5) * h}px`;
      }
    });

    activeInteraction = findNearestInteraction();
    if (activeInteraction && !isAnyModalOpen()) {
      tmp.set(activeInteraction.x, activeInteraction.y, activeInteraction.z).project(camera);
      if (tmp.z <= 1) {
        promptDomNode.style.display = 'block';
        promptDomNode.textContent = activeInteraction.label;
        promptDomNode.style.left = `${(tmp.x * 0.5 + 0.5) * w}px`;
        promptDomNode.style.top = `${(-tmp.y * 0.5 + 0.5) * h}px`;
      } else {
        promptDomNode.style.display = 'none';
      }
    } else {
      promptDomNode.style.display = 'none';
    }
  }

  // ================= INPUTS & CAMERA CONTROLS =================
  function bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      keysDown[code] = true;

      if (isAnyModalOpen()) {
        if (document.getElementById('modal-minigames')?.classList.contains('open')) {
          window.WordFarmMiniGames?.handleKeyDown(e);
          return;
        }
        if (code === 'Escape') {
          window.WordFarm25D.closeModals();
        } else if (document.getElementById('modal-combat').classList.contains('open')) {
          if (code === 'Backspace') {
            for (let i = typedSlots.length - 1; i >= 0; i--) {
              if (typedSlots[i]) {
                typedSlots[i] = '';
                usedBankIndices[i] = undefined;
                renderWordSlashUI();
                break;
              }
            }
          } else if (/^Key[A-Z]$/.test(code)) {
            const letter = code.slice(3);
            const bIdx = currentWordChallenge.bank.findIndex((ch, idx) => ch === letter && !usedBankIndices.includes(idx));
            if (bIdx !== -1) {
              const emptyIdx = typedSlots.findIndex((v) => !v);
              if (emptyIdx !== -1) {
                typedSlots[emptyIdx] = letter;
                usedBankIndices[emptyIdx] = bIdx;
                AudioFX.tone(440, 0.05, 'triangle', 0.1);
                renderWordSlashUI();
                if (typedSlots.every((v) => !!v)) verifyWordSlashAnswer();
              }
            }
          }
        }
        return;
      }

      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
        e.preventDefault();
      }

      if (code === 'Space') {
        e.preventDefault();
        if (player.onGround) {
          player.vy = 6.2;
          player.onGround = false;
          AudioFX.jump();
          spawnDustPuff(player.x, player.y, player.z, 0xd8c39e, 4);
        }
      } else if (code === 'KeyE' || code === 'Enter') {
        triggerInteraction();
      } else if (code === 'KeyG') {
        window.WordFarmMiniGames?.open('wordle');
      } else if (code === 'KeyF') {
        toggleSheathePitchfork();
      } else if (code >= 'Digit1' && code <= 'Digit8') {
        state.selectedHotbar = parseInt(code.slice(5), 10) - 1;
        refreshHUD();
      }
    });

    window.addEventListener('keyup', (e) => {
      keysDown[e.code] = false;
    });

    const dom = renderer.domElement;
    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    dom.addEventListener('pointerdown', (e) => {
      if (isAnyModalOpen()) return;
      if (e.button === 2 || e.button === 1) {
        camCtrl.dragging = true;
        camCtrl.lastMouseX = e.clientX;
        camCtrl.lastMouseY = e.clientY;
        return;
      }

      // Left-click raycast: click farm plot directly OR click-to-move on ground!
      const rect = dom.getBoundingClientRect();
      mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouseNDC, camera);

      const plotMeshes = WorldBuilder.plotObjects.map((p) => p.soilMesh);
      const hitPlot = raycaster.intersectObjects(plotMeshes, false);
      if (hitPlot.length > 0) {
        const pIdx = hitPlot[0].object.userData.plotIndex;
        const pl = WorldBuilder.plotObjects[pIdx];
        const dist = Math.hypot(player.x - pl.x, player.z - pl.z);
        if (dist <= 2.3) {
          interactWithPlot(pl);
        } else {
          player.moveTarget = { x: pl.x, z: pl.z + 1.2, autoPlot: pl };
        }
        return;
      }

      const hitGround = raycaster.intersectObject(WorldBuilder.groundMesh, false);
      if (hitGround.length > 0) {
        const pt = hitGround[0].point;
        if (!WorldBuilder.isBlocked(pt.x, pt.z, 0.4)) {
          player.moveTarget = { x: pt.x, z: pt.z };
          if (clickMarker) {
            clickMarker.position.set(pt.x, WorldBuilder.getGroundHeight(pt.x, pt.z) + 0.05, pt.z);
            clickMarker.material.opacity = 0.85;
          }
        }
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!camCtrl.dragging) return;
      const dx = e.clientX - camCtrl.lastMouseX;
      const dy = e.clientY - camCtrl.lastMouseY;
      camCtrl.lastMouseX = e.clientX;
      camCtrl.lastMouseY = e.clientY;
      camCtrl.targetYaw -= dx * 0.0075;
      camCtrl.targetPitch = Math.max(0.28, Math.min(1.15, camCtrl.targetPitch + dy * 0.005));
    });

    window.addEventListener('pointerup', () => {
      camCtrl.dragging = false;
    });

    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      camCtrl.targetDistance = Math.max(6.5, Math.min(24.0, camCtrl.targetDistance + e.deltaY * 0.01));
    }, { passive: false });

    window.addEventListener('resize', () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
  }

  function toggleSheathePitchfork() {
    state.controllingRanger = false;
    state.sheathedTool = !state.sheathedTool;
    // Face south relative to camera so user immediately sees south.png <-> south 2.png difference
    player.facingX = Math.sin(camCtrl.yaw);
    player.facingZ = Math.cos(camCtrl.yaw);
    AudioFX.step();
    showToast(
      state.sheathedTool
        ? '🙌 Đã cất Đinh Ba (Đang dùng sprite Model/south 2.png)'
        : '🔱 Đã cầm Đinh Ba (Đang dùng sprite Model/south.png)'
    );
    refreshHUD();
    updateCompassUI();
  }

  // ================= MAIN SIMULATION LOOP =================
  let stepSoundAccum = 0;

  function updateSimulation(dt, elapsedSec) {
    // 1. Camera Q/E keyboard orbit
    if (!isAnyModalOpen()) {
      if (keysDown['KeyQ']) camCtrl.targetYaw += 1.9 * dt;
      if (keysDown['KeyE'] && false) { /* E is interact */ }
      if (keysDown['KeyR']) camCtrl.targetYaw -= 1.9 * dt;
    }

    if (state.turntableMode) {
      const ang = elapsedSec * 1.8;
      player.facingX = Math.sin(ang);
      player.facingZ = Math.cos(ang);
    }

    // Smooth camera interpolation
    camCtrl.yaw += (camCtrl.targetYaw - camCtrl.yaw) * Math.min(1, dt * 10);
    camCtrl.pitch += (camCtrl.targetPitch - camCtrl.pitch) * Math.min(1, dt * 10);
    camCtrl.distance += (camCtrl.targetDistance - camCtrl.distance) * Math.min(1, dt * 10);

    // 2. Player Movement (Camera-relative WASD / Arrows / Click-to-Move)
    let moveInX = 0;
    let moveInZ = 0;
    if (!isAnyModalOpen()) {
      if (keysDown['KeyW'] || keysDown['ArrowUp']) moveInZ -= 1;
      if (keysDown['KeyS'] || keysDown['ArrowDown']) moveInZ += 1;
      if (keysDown['KeyA'] || keysDown['ArrowLeft']) moveInX -= 1;
      if (keysDown['KeyD'] || keysDown['ArrowRight']) moveInX += 1;
    }

    let worldDX = 0;
    let worldDZ = 0;
    const isSprinting = keysDown['ShiftLeft'] || keysDown['ShiftRight'];

    if (moveInX !== 0 || moveInZ !== 0) {
      player.moveTarget = null;
      const len = Math.hypot(moveInX, moveInZ);
      moveInX /= len;
      moveInZ /= len;

      // Convert screen input to world XZ using camCtrl.yaw
      const cosY = Math.cos(camCtrl.yaw);
      const sinY = Math.sin(camCtrl.yaw);
      worldDX = moveInX * cosY + moveInZ * sinY;
      worldDZ = -moveInX * sinY + moveInZ * cosY;
      state.turntableMode = false;
    } else if (player.moveTarget) {
      const tx = player.moveTarget.x - player.x;
      const tz = player.moveTarget.z - player.z;
      const dist = Math.hypot(tx, tz);
      if (dist < 0.25) {
        const autoPl = player.moveTarget.autoPlot;
        player.moveTarget = null;
        if (autoPl) interactWithPlot(autoPl);
      } else {
        worldDX = tx / dist;
        worldDZ = tz / dist;
      }
    }

    const moving = Math.hypot(worldDX, worldDZ) > 0.01;
    const spd = player.moveSpeed * (isSprinting ? 1.48 : 1.0);

    if (moving) {
      player.facingX = worldDX;
      player.facingZ = worldDZ;

      const nextX = player.x + worldDX * spd * dt;
      const nextZ = player.z + worldDZ * spd * dt;
      // Sliding collision along X and Z independently
      if (!WorldBuilder.isBlocked(nextX, player.z, 0.44)) {
        player.x = nextX;
      }
      if (!WorldBuilder.isBlocked(player.x, nextZ, 0.44)) {
        player.z = nextZ;
      }

      player.walkPhase += dt * (isSprinting ? 16 : 11.5);
      stepSoundAccum += dt * (isSprinting ? 1.5 : 1.0);
      if (stepSoundAccum > 0.32 && player.onGround) {
        stepSoundAccum = 0;
        AudioFX.step();
        if (isSprinting) spawnDustPuff(player.x, player.y, player.z, 0xcbb58b, 1);
      }
    } else {
      player.walkPhase = 0;
    }

    // 3. Vertical 3D Physics (Gravity + Bridge/Platform Height!)
    const groundY = WorldBuilder.getGroundHeight(player.x, player.z);
    if (!player.onGround || player.y > groundY + 0.01) {
      player.vy -= 17.5 * dt;
      player.y += player.vy * dt;
      if (player.y <= groundY) {
        player.y = groundY;
        player.vy = 0;
        player.onGround = true;
      }
    } else {
      player.y = groundY;
    }

    // Update 2.5D Hero Sprite Orientation, Billboard & Waddle/Action Animation
    const dirKey = computeCameraRelativeDirection(player.facingX, player.facingZ, camCtrl.yaw);
    applyHeroTexture(dirKey);

    player.root.position.set(player.x, player.y, player.z);
    player.root.rotation.y = camCtrl.yaw; // Cylindrical billboard facing camera!

    const hopY = moving && player.onGround ? Math.abs(Math.sin(player.walkPhase)) * 0.14 : 0;
    const waddleTilt = moving ? Math.sin(player.walkPhase) * 0.085 : Math.sin(elapsedSec * 2.2) * 0.012;
    let swingRot = 0;
    if (player.swingTimer > 0) {
      player.swingTimer = Math.max(0, player.swingTimer - dt);
      swingRot = Math.sin((player.swingTimer / 0.35) * Math.PI) * 0.38;
    }

    player.spritePivot.position.y = hopY;
    player.spritePivot.rotation.z = waddleTilt - swingRot;
    const breathScale = moving ? 1.0 : 1.0 + Math.sin(elapsedSec * 3.0) * 0.018;
    player.spritePivot.scale.set(1, breathScale, 1);

    const shadowShrink = Math.max(0.45, 1.0 - (player.y - groundY + hopY) * 0.35);
    player.shadowMesh.scale.setScalar(shadowShrink);

    // 4. Update Ranger Companion (Model/image.png) + Shiba Pet
    ranger.root.visible = !state.controllingRanger;
    if (!state.controllingRanger) {
      const targetRX = state.rangerFollowing ? player.x - player.facingX * 1.85 + 0.7 : ranger.homeX;
      const targetRZ = state.rangerFollowing ? player.z - player.facingZ * 1.85 - 0.5 : ranger.homeZ;
      const rdx = targetRX - ranger.x;
      const rdz = targetRZ - ranger.z;
      const rDist = Math.hypot(rdx, rdz);
      if (rDist > 0.35) {
        const step = Math.min(rDist, 5.4 * dt);
        const nx = ranger.x + (rdx / rDist) * step;
        const nz = ranger.z + (rdz / rDist) * step;
        if (!WorldBuilder.isBlocked(nx, nz, 0.35)) {
          ranger.x = nx;
          ranger.z = nz;
        }
        ranger.walkPhase += dt * 12;
      } else {
        ranger.walkPhase = 0;
      }
      ranger.y = WorldBuilder.getGroundHeight(ranger.x, ranger.z);
      ranger.root.position.set(ranger.x, ranger.y, ranger.z);
      ranger.root.rotation.y = camCtrl.yaw;
      ranger.pivot.position.y = ranger.walkPhase > 0 ? Math.abs(Math.sin(ranger.walkPhase)) * 0.11 : 0;
      // Flip Ranger sprite horizontally depending on movement screen side
      const rScreenX = rdx * Math.cos(camCtrl.yaw) - rdz * Math.sin(camCtrl.yaw);
      if (Math.abs(rScreenX) > 0.08) {
        ranger.mesh.scale.x = rScreenX < 0 ? -1 : 1;
      }
    }

    // Shiba Pet follow
    const sTargetX = player.x - player.facingX * 1.3 - 0.65;
    const sTargetZ = player.z - player.facingZ * 1.3 + 0.55;
    const sdx = sTargetX - shiba.x;
    const sdz = sTargetZ - shiba.z;
    const sDist = Math.hypot(sdx, sdz);
    if (sDist > 0.25) {
      shiba.x += (sdx / sDist) * Math.min(sDist, 5.8 * dt);
      shiba.z += (sdz / sDist) * Math.min(sDist, 5.8 * dt);
      shiba.walkPhase += dt * 15;
    } else {
      shiba.walkPhase = 0;
    }
    shiba.y = WorldBuilder.getGroundHeight(shiba.x, shiba.z);
    shiba.root.position.set(shiba.x, shiba.y, shiba.z);
    shiba.root.rotation.y = camCtrl.yaw;
    shiba.pivot.position.y = shiba.walkPhase > 0 ? Math.abs(Math.sin(shiba.walkPhase)) * 0.1 : 0;

    // 5. Update 12 Farm Plots Growth Timers
    for (let i = 0; i < WorldBuilder.plotObjects.length; i++) {
      const pl = WorldBuilder.plotObjects[i];
      if (pl.crop && !pl.pest && pl.elapsed < pl.growSec) {
        pl.elapsed = Math.min(pl.growSec, pl.elapsed + dt);
        const ratio = pl.elapsed / pl.growSec;
        const desiredStage = ratio >= 1 ? 3 : ratio >= 0.45 ? 2 : 1;
        if (desiredStage !== pl.visualStage) {
          WorldBuilder.rebuildPlotCropMesh(pl);
        }
      }
    }

    // 6. Update Cave Monsters Patrol & Respawn
    monsters.forEach((m) => {
      if (m.hp <= 0) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.hp = m.maxHp;
          m.root.visible = true;
        }
        return;
      }
      if (m.id !== 'boss') {
        m.x = m.homeX + Math.sin(elapsedSec * 0.9 + m.phase) * 1.15;
        m.z = m.homeZ + Math.cos(elapsedSec * 0.7 + m.phase) * 0.85;
      }
      m.y = WorldBuilder.getGroundHeight(m.x, m.z);
      m.root.position.set(m.x, m.y, m.z);
      m.root.rotation.y = camCtrl.yaw;
      m.pivot.position.y = Math.abs(Math.sin(elapsedSec * 3.2 + m.phase)) * 0.12;
    });

    // 7. Update 3D Burst Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      if (p.spin) {
        p.mesh.rotation.x += 6 * dt;
        p.mesh.rotation.y += 8 * dt;
      }
      if (p.mesh.material.transparent) {
        p.mesh.material.opacity = (p.life / p.maxLife) * 0.85;
      }
    }

    if (clickMarker && clickMarker.material.opacity > 0) {
      clickMarker.material.opacity = Math.max(0, clickMarker.material.opacity - dt * 1.4);
      clickMarker.scale.setScalar(1 + (1 - clickMarker.material.opacity) * 0.5);
    }

    // Fireflies gentle bobbing
    if (fireflies && fireflies.material.opacity > 0.05) {
      fireflies.rotation.y = elapsedSec * 0.04;
    }

    // 8. Position 3D Camera Smoothly Following Hero
    camCtrl.focusPos.lerp(new THREE.Vector3(player.x, player.y + 1.05, player.z), Math.min(1, dt * 8.5));
    const horizDist = Math.cos(camCtrl.pitch) * camCtrl.distance;
    const vertDist = Math.sin(camCtrl.pitch) * camCtrl.distance;
    camera.position.set(
      camCtrl.focusPos.x + Math.sin(camCtrl.yaw) * horizDist,
      camCtrl.focusPos.y + vertDist,
      camCtrl.focusPos.z + Math.cos(camCtrl.yaw) * horizDist
    );
    camera.lookAt(camCtrl.focusPos);

    WorldBuilder.updateEnvironment(elapsedSec, dt, state.lightingMode);
    updateFloatingLabels();
    drawMinimap();
  }

  // ================= PUBLIC ACTIONS FOR HTML BUTTONS =================
  window.WordFarm25D = {
    setLighting: applyLightingMode,
    setCameraPreset,
    rotateCam(delta) {
      camCtrl.targetYaw += delta;
    },
    toggleSheathe: toggleSheathePitchfork,
    togglePlayRanger() {
      state.controllingRanger = !state.controllingRanger;
      AudioFX.jump();
      showToast(
        state.controllingRanger
          ? '🏹 Đã chuyển sang điều khiển Xạ Thủ (Model/image.png)!'
          : '👨‍🌾 Đã quay lại điều khiển Nông Dân 8 hướng!'
      );
      refreshHUD();
      updateCompassUI();
    },
    toggleRangerFollow() {
      state.rangerFollowing = !state.rangerFollowing;
      openRangerModal();
      showToast(
        state.rangerFollowing
          ? '🤝 Xạ Thủ đã gia nhập đội hình đi theo hộ tống!'
          : '🛡️ Xạ Thủ quay về gác cổng Hang Động.'
      );
    },
    toggleSound() {
      AudioFX.enabled = !AudioFX.enabled;
      const btn = document.getElementById('btn-audio-toggle');
      if (btn) btn.textContent = AudioFX.enabled ? '🔊 Âm Thanh' : '🔇 Tắt Tiếng';
    },
    teleport(zone) {
      player.moveTarget = null;
      player.vy = 0;
      if (zone === 'farm') { player.x = 1.2; player.z = 4.5; }
      else if (zone === 'market') { player.x = -9.5; player.z = 3.2; }
      else if (zone === 'bridge') { player.x = -10.0; player.z = 12.0; }
      else if (zone === 'gamelab') { player.x = -1.5; player.z = 2.0; }
      else if (zone === 'cave') { player.x = 9.5; player.z = -7.2; }
      player.y = WorldBuilder.getGroundHeight(player.x, player.z);
      spawnDustPuff(player.x, player.y, player.z, 0xf1c40f, 6);
      AudioFX.jump();
      showToast(
        zone === 'farm'
          ? '🌾 Đã dịch chuyển tới Ruộng 12 Ô!'
          : zone === 'market'
            ? '🏪 Đã dịch chuyển tới Chợ Quê Nông Sản!'
            : zone === 'bridge'
              ? '🌉 Đã dịch chuyển tới Cầu Gỗ Hồ Sen!'
              : zone === 'gamelab'
                ? '🎮 Đã dịch chuyển tới Đài Giải Đố 6 Mini-Games!'
                : '👑 Đã dịch chuyển tới Hang Động Từ Vựng!'
      );
    },
    openMiniGame(tabKey = 'wordle') {
      window.WordFarmMiniGames?.open(tabKey);
    },
    switchMarketTab(tab) {
      openMarketModal(tab);
    },
    usePesticide() {
      if (!activePestPlot || state.pesticide <= 0) {
        AudioFX.error();
        showToast('❌ Đã hết Thuốc Trừ Sâu! Hãy mua ở Chợ Quê (Tab Vật Phẩm).');
        return;
      }
      state.pesticide -= 1;
      activePestPlot.pest = false;
      WorldBuilder.rebuildPlotCropMesh(activePestPlot);
      document.getElementById('modal-pest').classList.remove('open');
      AudioFX.harvest();
      spawnHarvestBurst(activePestPlot.x, 0.4, activePestPlot.z, 0x2ecc71);
      spawnFloatingWorldText(activePestPlot.x, 1.3, activePestPlot.z, '🧪 Đã Diệt Sâu Lập Tức!', '#55efc4');
      refreshHUD();
    },
    switchCombatToMiniGame(mode) {
      const mon = activeCombatTarget;
      document.getElementById('modal-combat').classList.remove('open');
      window.WordFarmMiniGames?.open(mode, mon);
    },
    faceDirection(dirKey) {
      const vecMap = {
        'north':      { fx: 0,      fz: -1 },
        'north-east': { fx: 0.707,  fz: -0.707 },
        'east':       { fx: 1,      fz: 0 },
        'south-east': { fx: 0.707,  fz: 0.707 },
        'south':      { fx: 0,      fz: 1 },
        'south 2':    { fx: 0,      fz: 1 },
        'south-west': { fx: -0.707, fz: 0.707 },
        'west':       { fx: -1,     fz: 0 },
        'north-west': { fx: -0.707, fz: -0.707 }
      };
      if (dirKey === 'image') {
        state.controllingRanger = true;
        refreshHUD();
        updateCompassUI();
        showToast('🏹 Đang hiển thị Sprite Model/image.png (Xạ Thủ)!');
        return;
      }
      const v = vecMap[dirKey];
      if (!v) return;
      state.controllingRanger = false;
      state.turntableMode = false;
      state.sheathedTool = dirKey === 'south 2';
      const cosY = Math.cos(camCtrl.yaw);
      const sinY = Math.sin(camCtrl.yaw);
      player.facingX = v.fx * cosY + v.fz * sinY;
      player.facingZ = -v.fx * sinY + v.fz * cosY;
      refreshHUD();
      updateCompassUI();
      showToast(`🧭 Đang xoay sang hướng: Model/${dirKey}.png`);
    },
    closeModals() {
      window.WordFarmMiniGames?.close();
      document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
    },
    speakCurrentChallenge() {
      if (currentWordChallenge) AudioFX.speakWord(currentWordChallenge.w);
    },
    async boot() {
      const container = document.getElementById('canvas-container');
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 180);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      } else if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
      }
      container.appendChild(renderer.domElement);

      raycaster = new THREE.Raycaster();
      mouseNDC = new THREE.Vector2();

      // Lights
      hemiLight = new THREE.HemisphereLight(0xdff9fb, 0x4b6b3c, 0.72);
      scene.add(hemiLight);

      ambientLight = new THREE.AmbientLight(0xffffff, 0.22);
      scene.add(ambientLight);

      sunLight = new THREE.DirectionalLight(0xfff5d6, 1.22);
      sunLight.position.set(16, 26, 14);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 70;
      const d = 24;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      scene.add(sunLight);

      // Load all 10 PNGs from ./Model/ + build HD-2D world!
      await WorldTextures.initAll();
      WorldBuilder.build(scene, WorldTextures);

      // Create Player Farmer 2.5D Character (100x120 aspect = 1.75 x 2.1 world units)
      const heroSpr = create25DBillboard(WorldTextures.modelSprites['south'].texture, 1.75, 2.1);
      player.root = heroSpr.root;
      player.spritePivot = heroSpr.pivot;
      player.mesh = heroSpr.mesh;
      player.mat = heroSpr.mat;
      player.shadowMesh = heroSpr.shadowMesh;
      scene.add(player.root);

      // Create Ranger Companion / NPC from Model/image.png (chroma-keyed transparent!)
      const rangerSpr = create25DBillboard(WorldTextures.modelSprites['image'].texture, 1.55, 1.55);
      ranger.root = rangerSpr.root;
      ranger.pivot = rangerSpr.pivot;
      ranger.mesh = rangerSpr.mesh;
      ranger.mat = rangerSpr.mat;
      scene.add(ranger.root);

      // Create Shiba Pet Companion
      const shibaSpr = create25DBillboard(WorldTextures.entityTex.shibaPet, 0.95, 0.78);
      shiba.root = shibaSpr.root;
      shiba.pivot = shibaSpr.pivot;
      shiba.mesh = shibaSpr.mesh;
      scene.add(shiba.root);

      // Click-to-move ring marker
      clickMarker = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.44, 20),
        new THREE.MeshBasicMaterial({ color: 0x55efc4, side: THREE.DoubleSide, transparent: true, opacity: 0 })
      );
      clickMarker.rotation.x = -Math.PI / 2;
      scene.add(clickMarker);

      initMonsters();
      initFireflies();
      initFloatingLabels();
      populateSpriteInspector();
      applyLightingMode('day');
      setCameraPreset('hd2d');
      refreshHUD();
      bindInputs();

      if (window.WordFarmMiniGames) {
        window.WordFarmMiniGames.bindHost({
          getState: () => state,
          getHeroAvatarSrc: () => {
            const key = state.controllingRanger ? 'image' : (state.sheathedTool ? 'south 2' : 'south');
            return WorldTextures.modelSprites[key]?.dataUrl || './Model/south.png';
          },
          playSound: (fnName) => {
            if (typeof AudioFX[fnName] === 'function') AudioFX[fnName]();
          },
          speakWord: (w) => AudioFX.speakWord(w),
          recordMistake: (w, m) => recordMissedWord(w, m),
          grantReward: ({ gold = 0, exp = 0, words = 0, wordSpoken = null, toast = null }) => {
            state.gold += gold;
            state.wordsLearned += words;
            if (wordSpoken) AudioFX.speakWord(wordSpoken);
            else AudioFX.harvest();
            spawnHarvestBurst(player.x, player.y + 0.6, player.z, 0xf1c40f);
            if (toast) showToast(toast);
            gainExp(exp);
            refreshHUD();
          },
          damageMonsterFromMiniGame: (mon, solvedWord) => {
            if (!mon || mon.hp <= 0) return;
            const dmg = state.rangerFollowing || state.controllingRanger ? 2 : 1;
            mon.hp = Math.max(0, mon.hp - dmg);
            player.swingTimer = 0.42;
            spawnHarvestBurst(mon.x, mon.y + 0.8, mon.z, 0xff4757);
            spawnFloatingWorldText(mon.x, mon.y + 2.1, mon.z, `💥 ${solvedWord}! -${dmg} HP`, '#ff6b6b');
            if (mon.hp <= 0) {
              mon.root.visible = false;
              mon.respawnTimer = 14;
              state.gold += mon.goldReward;
              showToast(`🏆 Hạ gục ${mon.name}! Nhận thêm +${mon.goldReward} Vàng!`);
              refreshHUD();
            }
          },
          onBossSearchVictory: () => {
            const boss = monsters.find((m) => m.id === 'boss' && m.hp > 0);
            if (boss) {
              boss.hp = 0;
              boss.root.visible = false;
              boss.respawnTimer = 18;
              spawnHarvestBurst(boss.x, boss.y + 0.8, boss.z, 0xf1c40f);
            }
          }
        });
      }

      const loaderEl = document.getElementById('loading-screen');
      if (loaderEl) loaderEl.classList.add('hidden');
      notifyParentState('WORDFARM_READY');

      let lastTime = performance.now();
      function animate(now) {
        if (isDisposed) return;
        animFrameId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        updateSimulation(dt, now / 1000);
        renderer.render(scene, camera);
      }
      animFrameId = requestAnimationFrame(animate);
    },
    dispose() {
      isDisposed = true;
      window.WordFarmMiniGames?.close();
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId);
        animFrameId = null;
      }
      if (renderer) {
        try {
          renderer.dispose();
          const gl = renderer.getContext && renderer.getContext();
          const loseExt = gl && gl.getExtension && gl.getExtension('WEBGL_lose_context');
          if (loseExt) loseExt.loseContext();
        } catch (_) {}
      }
    }
  };

  window.addEventListener('pagehide', () => {
    window.WordFarm25D?.dispose?.();
  });

  // Listen for React Portal postMessage commands (Spec Section 5.1)
  window.addEventListener('message', (event) => {
    const data = event && event.data;
    if (!data || typeof data !== 'object') return;
    const api = window.WordFarm25D;
    if (!api) return;

    if (data.type === 'TELEPORT' && data.target) {
      api.teleport(data.target);
    } else if (data.type === 'OPEN_MINIGAME' && data.game) {
      api.openMiniGame(data.game);
    } else if (data.type === 'WORDFARM_CMD' && data.action && typeof api[data.action] === 'function') {
      api[data.action](data.payload);
      notifyParentState();
    }
  });

  window.addEventListener('DOMContentLoaded', () => {
    window.WordFarm25D.boot().catch((err) => {
      console.error('Boot error:', err);
      const msg = document.getElementById('loading-msg');
      if (msg) msg.textContent = 'Lỗi khởi tạo WebGL: ' + err.message;
    });
  });
})();

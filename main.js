/**
 * =====================================================================
 *  ENGINE UTAMA 3D — "THE DANCE OF FOREVER"
 * =====================================================================
 *  - Custom GLSL Shader untuk kilau partikel emas-ruby tajam & padat
 *  - Alur 6 adegan otomatis tanpa panel angka adegan di bagian atas
 *  - Responsif portrait HP & landscape desktop (kamera otomatis menyesuaikan)
 *  - Galeri foto polaroid 3D yang bisa diklik/tap → Lightbox + Grid Modal
 *  - Mode orbit bebas 360° dengan damping halus & zoom aman
 */

(function () {
  "use strict";

  const CFG = window.MUSIC_BOX_CONFIG;
  const GEO = window.MusicBoxGeometry;
  const { BOX_W, BOX_H, BOX_D, FOOT_H } = GEO.dims;

  // ── Helper Easing ────────────────────────────────────────────────────
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutCubic = (t) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };

  // Deteksi mobile untuk optimasi partikel & kamera portrait
  const isMobile = window.innerWidth <= 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const baseDensity = (CFG.visuals && CFG.visuals.particleDensity) || 1.25;
  const density = baseDensity * (isMobile ? ((CFG.visuals && CFG.visuals.mobileDensityRatio) || 0.78) : 1.0);
  const pointSizeScale = (CFG.visuals && CFG.visuals.pointSizeScale) || 1.30;
  const glowIntensity = (CFG.visuals && CFG.visuals.glowIntensity) || 1.08;

  // Timeline (dalam detik)
  const TL = Object.assign({
    assemblyEnd: 10.5,
    clockworkEnd: 17.5,
    lidOpenEnd: 24.5,
    danceEnd: 37.0,
    photosEnd: 49.0
  }, CFG.timeline || {});

  // State aplikasi
  let started = false;
  let paused = false;
  let timelineTime = 0;
  let elapsedReal = 0;
  let freeOrbitActive = false;
  let activeLightboxIdx = 0;
  let letterPromptPulsed = false;
  let photoCache = []; // { dataURL, title, date, caption, isFallback }
  let audio = null;

  // Referensi DOM
  const container = document.getElementById("canvas-container");
  const startOverlay = document.getElementById("start-overlay");
  const btnStart = document.getElementById("btn-start");
  const poeticOverlay = document.getElementById("poetic-overlay");
  const ctaActions = document.getElementById("cta-actions");
  const orbitHint = document.getElementById("orbit-hint");
  const controlDock = document.getElementById("control-dock");
  const btnPlayPause = document.getElementById("btn-play-pause");
  const iconPause = document.getElementById("icon-pause");
  const iconPlay = document.getElementById("icon-play");
  const btnRestart = document.getElementById("btn-restart");
  const btnMute = document.getElementById("btn-mute");
  const iconSoundOn = document.getElementById("icon-sound-on");
  const iconSoundOff = document.getElementById("icon-sound-off");
  const btnGallery = document.getElementById("btn-gallery");
  const btnLetter = document.getElementById("btn-letter");
  const btnOpenLetterCta = document.getElementById("btn-open-letter-cta");
  const btnOpenGalleryCta = document.getElementById("btn-open-gallery-cta");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const iconFsEnter = document.getElementById("icon-fs-enter");
  const iconFsExit = document.getElementById("icon-fs-exit");

  // ── 1. Isi Konten UI dari `config.js` ────────────────────────────────
  function hydrateCopyFromConfig() {
    document.title = CFG.revealTitle || "The Dance of Forever";
    setText("opening-label", CFG.openingLabel);
    setText("opening-initials", CFG.initials);
    setText("opening-title", CFG.openingTitle);
    setText("opening-subtitle", CFG.openingSubtitle);
    setText("opening-date", CFG.birthdayDate + (CFG.age ? ` \u2022 ${CFG.age} Tahun` : ""));
    const btnText = btnStart.querySelector(".btn-gold-text");
    if (btnText && CFG.startButtonText) btnText.textContent = CFG.startButtonText;

    setText("reveal-title", CFG.revealTitle);
    setText("short-wish", CFG.shortWish);
    setText("song-title-label", (CFG.audio && CFG.audio.title) || "");

    // Surat ulang tahun
    setText("letter-date-badge", CFG.birthdayDate);
    setText("letter-heading", CFG.letterTitle);
    setText("letter-greeting", CFG.letterGreeting || `Untuk ${CFG.recipientName || "kamu"},`);
    const bodyEl = document.getElementById("letter-body");
    if (bodyEl) {
      bodyEl.innerHTML = "";
      (CFG.letterParagraphs || []).forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        bodyEl.appendChild(p);
      });
    }
    setText("letter-closing", CFG.letterClosing);
    setText("letter-signature", CFG.letterSignature || CFG.senderName);
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.textContent = val;
  }

  // Sembunyikan fullscreen jika tidak didukung browser (seperti iOS Safari iPhone)
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) {
    btnFullscreen.classList.add("hidden");
  }

  // ── 2. Setup Three.js Scene, Kamera, Renderer ────────────────────────
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050406);
  scene.fog = new THREE.FogExp2(0x050406, 0.036);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
    alpha: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if ("outputEncoding" in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);

  // ── 3. Custom GLSL Shader untuk Partikel Emas & Ruby ─────────────────
  const PARTICLE_VERT = `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aBirth;
    attribute float aPhase;
    attribute vec3 aScatter;

    uniform float uTime;
    uniform float uPixelRatio;
    uniform float uPointSizeScale;
    uniform float uAssemble;
    uniform float uGlow;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      // Stagger muncul per-partikel saat perakitan kotak musik
      float local = clamp((uAssemble - aBirth * 0.68) / 0.36, 0.0, 1.0);
      float eased = 1.0 - pow(1.0 - local, 3.0);

      // Saat masih merakit, partikel melayang masuk dari sekeliling
      vec3 pos = position + aScatter * (1.0 - eased);

      // Getaran kilau nafas mikro (halus seperti lilin & bintang)
      float twinkle = 0.78 + 0.22 * sin(uTime * 2.4 + aPhase * 3.7);
      // Kilatan ekstra sesaat ketika partikel tepat terkunci ke tempatnya
      float flash = exp(-pow((local - 0.84) * 7.5, 2.0)) * step(0.05, local) * (1.0 - step(0.999, local));

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      float dist = max(-mvPosition.z, 1.2);
      float sizeMult = uPointSizeScale * (0.55 + 0.45 * eased + flash * 0.9);
      gl_PointSize = clamp(aSize * sizeMult * uPixelRatio * (330.0 / dist), 1.35, 32.0);
      gl_Position = projectionMatrix * mvPosition;

      vColor = mix(aColor, vec3(1.0, 0.96, 0.86), flash * 0.65) * (0.94 + 0.14 * uGlow);
      vAlpha = aAlpha * smoothstep(0.0, 0.25, local) * (twinkle + flash * 0.45);
    }
  `;

  const PARTICLE_FRAG = `
    uniform float uOpacity;
    uniform float uGlow;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec2 uv = gl_PointCoord - vec2(0.5);
      float d = length(uv) * 2.0;
      if (d > 1.0) discard;

      // Inti tajam + halo lembut → padat & kaya tanpa jadi putih silau
      float core = exp(-d * d * 7.2);
      float halo = pow(max(0.0, 1.0 - d), 2.3) * 0.56;
      float shape = clamp(core + halo * uGlow, 0.0, 1.0);

      vec3 finalCol = vColor * (0.85 + core * 0.45);
      float alpha = shape * vAlpha * uOpacity;
      gl_FragColor = vec4(finalCol, alpha);
    }
  `;

  function makeParticleMaterial(extraAlpha = 1.0) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uPointSizeScale: { value: pointSizeScale },
        uAssemble: { value: 0 },
        uOpacity: { value: extraAlpha },
        uGlow: { value: glowIntensity }
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  // Shader Partikel Ambient Embers (Melayang naik perlahan terus-menerus)
  const EMBERS_VERT = `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aPhase;
    attribute float aSpeed;
    uniform float uTime;
    uniform float uPixelRatio;
    uniform float uPointSizeScale;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec3 p = position;
      float cycle = 9.8;
      p.y = mod(p.y + uTime * aSpeed + 2.2, cycle) - 2.2;
      p.x += sin(uTime * 0.55 + aPhase) * 0.34;
      p.z += cos(uTime * 0.48 + aPhase * 1.3) * 0.34;
      float heightFade = smoothstep(-2.2, -0.8, p.y) * (1.0 - smoothstep(5.4, 7.6, p.y));
      float twinkle = 0.62 + 0.38 * sin(uTime * 2.1 + aPhase * 5.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = clamp(aSize * uPointSizeScale * uPixelRatio * (310.0 / max(-mv.z, 1.5)), 1.2, 22.0);
      gl_Position = projectionMatrix * mv;
      vColor = aColor;
      vAlpha = aAlpha * heightFade * twinkle;
    }
  `;

  // ── 4. Susun Hirarki Objek 3D ───────────────────────────────────────
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Kotak dasar
  const boxMat = makeParticleMaterial(0.95);
  const boxPoints = new THREE.Points(GEO.createBoxGeometry(density), boxMat);
  worldGroup.add(boxPoints);

  // Tutup kotak (pivot engsel belakang tepat di y=+BOX_H/2, z=-BOX_D/2)
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, BOX_H * 0.5, -BOX_D * 0.5);
  worldGroup.add(lidGroup);
  const lidMat = makeParticleMaterial(0.96);
  const lidPoints = new THREE.Points(GEO.createLidGeometry(density), lidMat);
  lidGroup.add(lidPoints);

  // Roda gigi mekanis (Clockwork)
  const gearGroup = new THREE.Group();
  worldGroup.add(gearGroup);
  const gearMat = makeParticleMaterial(0.96);
  const gearMeshes = [];
  GEO.createClockworkSpecs().forEach((spec) => {
    const pts = new THREE.Points(GEO.createGearGeometry(spec.r, spec.teeth, density, spec.tint), gearMat);
    pts.position.set(spec.x, spec.y, spec.z);
    gearGroup.add(pts);
    gearMeshes.push({ mesh: pts, speed: spec.speed });
  });

  // Figur Tengah (Pasangan / Ballerina / Monogram)
  const centerGroup = new THREE.Group();
  centerGroup.position.set(0, BOX_H * 0.5 - 0.3, 0);
  worldGroup.add(centerGroup);
  const centerMat = makeParticleMaterial(0.0);
  let centerGeo;
  const mode = (CFG.centerPieceMode || "couple").toLowerCase();
  if (mode === "ballerina") {
    centerGeo = GEO.createBallerinaGeometry(density);
  } else if (mode === "monogram") {
    centerGeo = GEO.createMonogramGeometry(density, CFG.initials, CFG.age);
  } else {
    centerGeo = GEO.createCoupleGeometry(density);
  }
  const centerPoints = new THREE.Points(centerGeo, centerMat);
  centerGroup.add(centerPoints);

  // Ambient stardust / embers
  const embersMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uPointSizeScale: { value: pointSizeScale * 0.92 },
      uOpacity: { value: 0.85 },
      uGlow: { value: glowIntensity }
    },
    vertexShader: EMBERS_VERT,
    fragmentShader: PARTICLE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const embersPoints = new THREE.Points(GEO.createEmbersGeometry(density), embersMat);
  scene.add(embersPoints);

  // Pantulan Lantai Obsidian (Disk gradien hangat + ghost partikel)
  const floorY = -BOX_H * 0.5 - FOOT_H - 0.02;
  let reflectMat = null;
  let floorPoolMat = null;
  if (!CFG.visuals || CFG.visuals.showFloorReflection !== false) {
    reflectMat = makeParticleMaterial(0.65);
    const reflectPts = new THREE.Points(GEO.createFloorReflectionGeometry(density), reflectMat);
    worldGroup.add(reflectPts);

    floorPoolMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.25 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - vec2(0.5);
          float d = length(p * vec2(1.0, 1.25));
          float pool = exp(-d * d * 11.0);
          float rim = exp(-pow((d - 0.24) * 14.0, 2.0)) * 0.16;
          float ripple = 0.92 + 0.08 * sin(uTime * 1.4 - d * 18.0);
          vec3 col = mix(vec3(0.55, 0.11, 0.16), vec3(0.95, 0.72, 0.34), smoothstep(0.38, 0.02, d));
          gl_FragColor = vec4(col, (pool + rim) * ripple * uIntensity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const floorPool = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorPoolMat);
    floorPool.rotation.x = -Math.PI * 0.5;
    floorPool.position.y = floorY;
    worldGroup.add(floorPool);
  }

  // Inti Cahaya Hangat & Sorotan Volumetrik Lembut saat tutup terbuka
  const coreSpriteTex = createRadialGlowTexture();
  const coreSpriteMat = new THREE.SpriteMaterial({
    map: coreSpriteTex,
    color: new THREE.Color(0xffdfa0),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const coreSprite = new THREE.Sprite(coreSpriteMat);
  coreSprite.position.set(0, BOX_H * 0.5 + 0.15, 0);
  coreSprite.scale.set(5.4, 3.6, 1);
  worldGroup.add(coreSprite);

  let lightShaftMat = null;
  if (!CFG.visuals || CFG.visuals.showLightShaft !== false) {
    lightShaftMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float fadeY = pow(max(0.0, 1.0 - vUv.y), 1.8) * smoothstep(0.0, 0.12, vUv.y);
          float rays = 0.65 + 0.35 * sin(vUv.x * 37.699 + uTime * 0.45);
          vec3 col = mix(vec3(0.95, 0.72, 0.34), vec3(1.0, 0.95, 0.82), 1.0 - vUv.y);
          gl_FragColor = vec4(col, fadeY * rays * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const shaftGeo = new THREE.CylinderGeometry(3.5, 1.65, 5.2, 48, 1, true);
    const shaftMesh = new THREE.Mesh(shaftGeo, lightShaftMat);
    shaftMesh.position.set(0, BOX_H * 0.5 + 2.35, 0);
    worldGroup.add(shaftMesh);
  }

  function createRadialGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0.0, "rgba(255, 246, 224, 0.85)");
    g.addColorStop(0.28, "rgba(245, 200, 112, 0.45)");
    g.addColorStop(0.62, "rgba(200, 125, 40, 0.12)");
    g.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // ── 5. Galeri Foto Polaroid 3D Melayang ──────────────────────────────
  const photoGroup = new THREE.Group();
  worldGroup.add(photoGroup);
  const photoMeshes = [];
  const photosCfg = Array.isArray(CFG.photos) && CFG.photos.length ? CFG.photos : [];
  let photoOrbitAngle = 0;
  let hoveredPhotoIdx = -1;

  function buildPhotoCardTexture(imgSource, meta) {
    const w = 512;
    const h = 620;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");

    // Bingkai Polaroid kaca obsidian dengan border emas tipis
    ctx.fillStyle = "rgba(18, 13, 18, 0.96)";
    ctx.fillRect(0, 0, w, h);

    // Area gambar rasio 4:5 (crop center-cover)
    const pad = 24;
    const imgW = w - pad * 2;
    const imgH = 492;
    if (imgSource) {
      const iw = imgSource.width || imgSource.naturalWidth;
      const ih = imgSource.height || imgSource.naturalHeight;
      if (iw && ih) {
        const scale = Math.max(imgW / iw, imgH / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = pad + (imgW - dw) * 0.5;
        const dy = pad + (imgH - dh) * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.rect(pad, pad, imgW, imgH);
        ctx.clip();
        ctx.drawImage(imgSource, dx, dy, dw, dh);
        // Sentuhan vignette hangat lembut agar menyatu dengan kotak emas
        const vg = ctx.createRadialGradient(w * 0.5, pad + imgH * 0.5, imgW * 0.25, w * 0.5, pad + imgH * 0.5, imgH * 0.72);
        vg.addColorStop(0, "rgba(245, 215, 142, 0.03)");
        vg.addColorStop(1, "rgba(10, 6, 8, 0.42)");
        ctx.fillStyle = vg;
        ctx.fillRect(pad, pad, imgW, imgH);
        ctx.restore();
      }
    }

    // Garis tepi emas hairline luar & dalam
    ctx.strokeStyle = "rgba(245, 215, 142, 0.72)";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = "rgba(245, 215, 142, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, pad, imgW, imgH);

    // Label pendek di kaki polaroid
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(245, 215, 142, 0.65)";
    ctx.font = '400 14px "Inter", sans-serif';
    ctx.fillText((meta.date || "").toUpperCase(), w * 0.5, h - 62);
    ctx.fillStyle = "#FFF6E0";
    ctx.font = '500 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(meta.title || "", w * 0.5, h - 28);

    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if ("encoding" in tex) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function initPhotoCarousel() {
    const count = photosCfg.length;
    if (!count) return;
    const cardGeo = new THREE.PlaneGeometry(1.52, 1.84);

    photosCfg.forEach((p, idx) => {
      const fallbackUrl = GEO.generateFallbackPhotoDataURL(p, idx);
      photoCache[idx] = {
        dataURL: fallbackUrl,
        date: p.date || "",
        title: p.title || `Kenangan ${idx + 1}`,
        caption: p.caption || "",
        isFallback: true
      };

      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.userData = { photoIndex: idx, baseAngle: (idx / count) * Math.PI * 2 };
      photoGroup.add(mesh);
      photoMeshes.push(mesh);

      // Render fallback dulu supaya frame tidak pernah kosong/hitam
      const fbImg = new Image();
      fbImg.onload = () => {
        if (photoCache[idx].isFallback) {
          mat.map = buildPhotoCardTexture(fbImg, p);
          mat.needsUpdate = true;
        }
      };
      fbImg.src = fallbackUrl;

      // Muat foto asli dari folder `assets/photos/` (bila ada)
      if (p.src) {
        const realImg = new Image();
        if (/^https?:\/\//i.test(p.src)) realImg.crossOrigin = "anonymous";
        realImg.onload = () => {
          photoCache[idx].dataURL = p.src;
          photoCache[idx].isFallback = false;
          try {
            if (mat.map) mat.map.dispose();
            mat.map = buildPhotoCardTexture(realImg, p);
            mat.needsUpdate = true;
          } catch (_err) {
            // Bila dibuka via file:// & canvas tainted, tampilkan langsung tanpa frame olahan
            const directTex = new THREE.TextureLoader().load(p.src);
            if ("encoding" in directTex) directTex.encoding = THREE.sRGBEncoding;
            mat.map = directTex;
            mat.needsUpdate = true;
          }
          renderGalleryGrid();
        };
        realImg.onerror = () => {
          // Diam-diam pertahankan polaroid ilustrasi emas sampai pengguna menaruh file foto asli
        };
        realImg.src = p.src;
      }
    });

    renderGalleryGrid();
  }

  // ── 6. Kamera Orbit Halus & Responsif Portrait HP ────────────────────
  function getPortraitScale() {
    const aspect = window.innerWidth / window.innerHeight;
    if (aspect < 1.0) return clamp(1.12 / Math.max(aspect, 0.48), 1.0, 2.02);
    return 1.0;
  }

  const camState = {
    azimuth: 0.48,
    polar: 1.06,
    radius: 10.6 * getPortraitScale(),
    targetY: 0.55
  };
  const orbitTarget = {
    azimuth: camState.azimuth,
    polar: camState.polar,
    radius: camState.radius
  };

  function applyCamera() {
    const sinP = Math.sin(camState.polar);
    camera.position.set(
      Math.sin(camState.azimuth) * sinP * camState.radius,
      Math.cos(camState.polar) * camState.radius + camState.targetY,
      Math.cos(camState.azimuth) * sinP * camState.radius
    );
    camera.lookAt(0, camState.targetY, 0);
  }

  // Keyframe kamera otomatis untuk alur cerita (dari tertutup sampai mode bebas)
  function getAutoCameraTarget(t) {
    const s = getPortraitScale();
    if (t < TL.assemblyEnd) {
      const k = easeInOutCubic(t / TL.assemblyEnd);
      return {
        azimuth: lerp(-0.82, 0.34, k),
        polar: lerp(1.18, 1.05, k),
        radius: lerp(12.2, 9.8, k) * s,
        targetY: lerp(0.05, 0.25, k)
      };
    }
    if (t < TL.clockworkEnd) {
      const k = easeInOutCubic((t - TL.assemblyEnd) / (TL.clockworkEnd - TL.assemblyEnd));
      return {
        azimuth: lerp(0.34, 0.72, k),
        polar: lerp(1.05, 0.88, k),
        radius: lerp(9.8, 8.6, k) * s,
        targetY: lerp(0.25, 0.45, k)
      };
    }
    if (t < TL.lidOpenEnd) {
      const k = easeInOutCubic((t - TL.clockworkEnd) / (TL.lidOpenEnd - TL.clockworkEnd));
      return {
        azimuth: lerp(0.72, 0.20, k),
        polar: lerp(0.88, 1.04, k),
        radius: lerp(8.8, 11.2, k) * s,
        targetY: lerp(0.45, 1.42, k)
      };
    }
    if (t < TL.danceEnd) {
      const k = (t - TL.lidOpenEnd) / (TL.danceEnd - TL.lidOpenEnd);
      return {
        azimuth: lerp(0.20, 0.20 + Math.PI * 0.45, k),
        polar: lerp(1.04, 1.08, Math.sin(k * Math.PI)),
        radius: lerp(11.2, 10.6, Math.sin(k * Math.PI * 0.8)) * s,
        targetY: lerp(1.42, 1.56, smoothstep(0.0, 0.35, k))
      };
    }
    if (t < TL.photosEnd) {
      const k = easeInOutCubic((t - TL.danceEnd) / (TL.photosEnd - TL.danceEnd));
      return {
        azimuth: lerp(0.20 + Math.PI * 0.45, 0.26 + Math.PI * 0.66, k),
        polar: lerp(1.06, 1.09, k),
        radius: lerp(11.0, 13.6, k) * s,
        targetY: lerp(1.56, 1.38, k)
      };
    }
    return {
      azimuth: 0.26 + Math.PI * 0.66,
      polar: 1.07,
      radius: 13.4 * s,
      targetY: 1.36
    };
  }

  // ── 7. Kontrol Pointer, Touch Pinch, Drag & Raycasting Klik Foto ─────
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const activePointers = new Map();
  let pointerDownPos = { x: 0, y: 0 };
  let isDragging = false;
  let lastPinchDist = null;
  let userDraggedRecently = 0;

  function onPointerDown(e) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      isDragging = false;
    } else if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  }

  function onPointerMove(e) {
    // Cek hover foto di desktop
    if (e.pointerType === "mouse" && started) {
      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickPhoto();
      hoveredPhotoIdx = hit ? hit.userData.photoIndex : -1;
      container.style.cursor = hit ? "pointer" : (isDragging ? "grabbing" : "grab");
    }

    if (!activePointers.has(e.pointerId)) return;
    const prev = activePointers.get(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist !== null && freeOrbitActive) {
        const delta = lastPinchDist - dist;
        orbitTarget.radius = clamp(orbitTarget.radius + delta * 0.024, 5.5, 22);
      }
      lastPinchDist = dist;
      isDragging = true;
      return;
    }

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 7) {
      isDragging = true;
    }

    if (isDragging && started) {
      if (!freeOrbitActive) {
        // Izinkan user mengambil alih kamera kapan saja bila mulai menggeser
        enableFreeOrbit(false);
      }
      orbitTarget.azimuth -= dx * 0.0068;
      orbitTarget.polar = clamp(orbitTarget.polar - dy * 0.0058, 0.34, 1.48);
      userDraggedRecently = elapsedReal;
    }
  }

  function onPointerUp(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = null;

    if (!isDragging && started) {
      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickPhoto();
      if (hit) {
        openLightbox(hit.userData.photoIndex);
      }
    }
    isDragging = false;
  }

  function onWheel(e) {
    if (!started) return;
    e.preventDefault();
    if (!freeOrbitActive) enableFreeOrbit(false);
    orbitTarget.radius = clamp(orbitTarget.radius + e.deltaY * 0.0065, 5.5, 22);
  }

  function updatePointerNdc(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function pickPhoto() {
    const visible = photoMeshes.filter((m) => m.material.opacity > 0.25);
    if (!visible.length) return null;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(visible, false);
    return hits.length ? hits[0].object : null;
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

  function enableFreeOrbit(showBanner = true) {
    if (!freeOrbitActive) {
      freeOrbitActive = true;
      orbitTarget.azimuth = camState.azimuth;
      orbitTarget.polar = camState.polar;
      orbitTarget.radius = camState.radius;
    }
    if (showBanner) {
      ctaActions.classList.add("is-visible");
      ctaActions.setAttribute("aria-hidden", "false");
      orbitHint.classList.add("is-visible");
      if (!letterPromptPulsed) {
        btnLetter.classList.add("is-pulse");
        letterPromptPulsed = true;
      }
    }
  }
// ── 8. Loop Animasi & Pembaruan Adegan ───────────────────────────────
  const clock = new THREE.Clock();
  let shaderTime = elapsedReal;
  let musicMoodFactor = 1.0; // pengali kecepatan kilau/shader agar berubah halus

  function animate() {
    requestAnimationFrame(animate);
    const rawDt = Math.min(clock.getDelta(), 0.05);
    elapsedReal += rawDt;

    // Ambil detik asli lagu MP3 dari instance `audio` (otomatis 0 jika mode fallback synth)
    const isMp3Active = typeof audio !== "undefined" && audio && audio.activeSource === "mp3";
    const songTime = (isMp3Active && typeof audio.getCurrentTime === "function")
      ? audio.getCurrentTime()
      : 0;

    if (started && !paused) {
      timelineTime += rawDt;

      // Sesuaikan detik berikut dengan timestamp asli di file MP3 kamu
      // (contoh: chorus 00:38–01:12 = 38.0 s/d 72.0, lalu bagian penutup >= 72.0)
      let targetSpeed = 1.0;
      if (songTime >= 38.0 && songTime < 72.0) {
        targetSpeed = 1.55; // kilau & gerak shader lebih hidup saat chorus
      } else if (songTime >= 72.0) {
        targetSpeed = 0.75; // suasana melambat lembut saat masuk penutup / surat
      }

      // Easing halus supaya perubahan kecepatan tidak terasa loncat
      musicMoodFactor += (targetSpeed - musicMoodFactor) * Math.min(1, rawDt * 2.5);
    } else if (!started) {
      musicMoodFactor = 1.0;
    }

    // Pakai shaderTime agar perubahan kecepatan tidak membuat animasi mundur/patah
    shaderTime += rawDt * musicMoodFactor;

    // Pembaruan shader global
    const t = elapsedReal;
    boxMat.uniforms.uTime.value = shaderTime;
    lidMat.uniforms.uTime.value = shaderTime;
    gearMat.uniforms.uTime.value = shaderTime;
    centerMat.uniforms.uTime.value = shaderTime;
    embersMat.uniforms.uTime.value = shaderTime;
    if (reflectMat) reflectMat.uniforms.uTime.value = shaderTime;
    if (floorPoolMat) floorPoolMat.uniforms.uTime.value = shaderTime;
    if (lightShaftMat) lightShaftMat.uniforms.uTime.value = shaderTime;

    if (!started) {
      // Latar hidup lembut saat masih di layar pembuka
      boxMat.uniforms.uAssemble.value = 0.08;
      lidMat.uniforms.uAssemble.value = 0.0;
      gearMat.uniforms.uAssemble.value = 0.0;
      centerMat.uniforms.uAssemble.value = 0.0;
      camState.azimuth = 0.45 + Math.sin(t * 0.18) * 0.25;
      camState.radius = 11.2 * getPortraitScale();
      applyCamera();
      renderer.render(scene, camera);
      return;
    }

    // 1. Perakitan kotak musik & tutup
    const boxAssemble = smoothstep(0.0, TL.assemblyEnd, timelineTime);
    const lidAssemble = smoothstep(2.2, TL.assemblyEnd + 0.6, timelineTime);
    boxMat.uniforms.uAssemble.value = boxAssemble;
    lidMat.uniforms.uAssemble.value = lidAssemble;
    if (reflectMat) reflectMat.uniforms.uAssemble.value = boxAssemble;

    // 2. Roda gigi Clockwork menyala & berputar harmonis
    const gearProgress = smoothstep(TL.assemblyEnd - 1.8, TL.clockworkEnd - 1.2, timelineTime);
    gearMat.uniforms.uAssemble.value = gearProgress;
    const gearSpeedMult = (!paused ? 1 : 0) * smoothstep(TL.assemblyEnd, TL.clockworkEnd, timelineTime);
    gearMeshes.forEach((g) => {
      g.mesh.rotation.y += g.speed * rawDt * gearSpeedMult;
    });

    // 3. Tutup kotak membuka anggun (~104 derajat)
    const lidOpenT = easeInOutCubic(clamp((timelineTime - TL.clockworkEnd) / (TL.lidOpenEnd - TL.clockworkEnd), 0, 1));
    const maxOpenRad = -104 * (Math.PI / 180);
    lidGroup.rotation.x = maxOpenRad * lidOpenT;

    // Cahaya inti hangat & sorotan volumetrik
    const coreGlow = smoothstep(TL.assemblyEnd, TL.clockworkEnd, timelineTime) * 0.42 + lidOpenT * 0.58;
    coreSpriteMat.opacity = clamp(coreGlow * (0.86 + 0.14 * Math.sin(t * 2.1)), 0, 0.92);
    if (lightShaftMat) lightShaftMat.uniforms.uOpacity.value = lidOpenT * 0.14 * (0.9 + 0.1 * Math.sin(t * 1.4));
    if (floorPoolMat) floorPoolMat.uniforms.uIntensity.value = 0.16 + boxAssemble * 0.18 + lidOpenT * 0.16;

    // 4. Figur Tengah (muncul dari cahaya setelah tutup cukup terbuka)
    const centerT = smoothstep(TL.lidOpenEnd - 2.6, TL.lidOpenEnd + 4.2, timelineTime);
    centerMat.uniforms.uAssemble.value = centerT;
    centerMat.uniforms.uOpacity.value = centerT;
    centerGroup.position.y = BOX_H * 0.5 - 0.52 + easeOutCubic(centerT) * 0.58 + Math.sin(t * 1.4) * 0.04 * centerT;
    if (!paused) {
      centerGroup.rotation.y += rawDt * 0.52 * centerT;
    }

    // Ucapan puitis atas muncul lembut pada klimaks
    if (timelineTime >= TL.lidOpenEnd - 0.6) {
      poeticOverlay.classList.add("is-visible");
    } else {
      poeticOverlay.classList.remove("is-visible");
    }

    // 5. Galeri Polaroid 3D mengorbit anggun
    const photoReveal = smoothstep(TL.danceEnd - 2.4, TL.danceEnd + 5.0, timelineTime);
    const orbitSpeed = hoveredPhotoIdx >= 0 ? 0.035 : 0.16;
    if (!paused && photoReveal > 0.01) {
      photoOrbitAngle += rawDt * orbitSpeed;
    }
    const orbitRadius = isMobile ? 4.55 : 5.35;
    const orbitVert = isMobile ? 2.15 : 2.02;
    photoMeshes.forEach((m, idx) => {
      const ang = m.userData.baseAngle + photoOrbitAngle;
      const targetScale = hoveredPhotoIdx === idx ? 1.12 : 1.0;
      const sc = lerp(m.scale.x, (0.55 + 0.45 * easeOutCubic(photoReveal)) * targetScale, 0.12);
      m.scale.set(sc, sc, sc);

      m.position.set(
        Math.cos(ang) * orbitRadius,
        orbitVert + Math.sin(ang * 2 + idx) * 0.24 - (1 - easeOutCubic(photoReveal)) * 1.4,
        Math.sin(ang) * (orbitRadius * 0.88)
      );
      m.lookAt(camera.position.x, m.position.y + 0.18, camera.position.z);

      // Pastikan kartu belakang tetap lembut agar tak mengganggu figur tengah
      const depthFade = 0.72 + 0.28 * smoothstep(-orbitRadius, orbitRadius * 0.6, m.position.z);
      m.material.opacity = photoReveal * depthFade * (hoveredPhotoIdx === idx ? 1.0 : 0.94);
    });

    // 6. Masuk Mode Bebas setelah rangkaian foto selesai
    if (timelineTime >= TL.photosEnd && !freeOrbitActive) {
      enableFreeOrbit(true);
    }
    if (timelineTime >= TL.photosEnd && freeOrbitActive) {
      ctaActions.classList.add("is-visible");
      ctaActions.setAttribute("aria-hidden", "false");
      orbitHint.classList.add("is-visible");
    }

    // Update Kamera
    if (freeOrbitActive) {
      const autoSpeed = (CFG.visuals && CFG.visuals.autoRotateSpeed) || 0.085;
      if (!paused && !isDragging && elapsedReal - userDraggedRecently > 2.2) {
        orbitTarget.azimuth += rawDt * autoSpeed;
      }
      camState.azimuth = lerp(camState.azimuth, orbitTarget.azimuth, 0.075);
      camState.polar = lerp(camState.polar, orbitTarget.polar, 0.075);
      camState.radius = lerp(camState.radius, orbitTarget.radius, 0.075);
    } else {
      const target = getAutoCameraTarget(timelineTime);
      camState.azimuth = lerp(camState.azimuth, target.azimuth, 0.055);
      camState.polar = lerp(camState.polar, target.polar, 0.055);
      camState.radius = lerp(camState.radius, target.radius, 0.055);
      camState.targetY = lerp(camState.targetY, target.targetY, 0.055);
    }

    applyCamera();
    renderer.render(scene, camera);
  }

  // ── 9. Interaksi UI & Modal ──────────────────────────────────────────
  function startExperience() {
    if (started) return;
    started = true;
    paused = false;
    timelineTime = 0;

    startOverlay.classList.add("is-hidden");
    controlDock.classList.add("is-visible");

    audio = new window.MusicBoxAudio(CFG.audio);
    audio.start(true);
    syncAudioIcons();
  }

  function togglePause() {
    if (!started) return;
    paused = !paused;
    iconPause.classList.toggle("hidden", paused);
    iconPlay.classList.toggle("hidden", !paused);
    if (audio) {
      if (paused) audio.pause();
      else audio.resume();
    }
  }

  function restartExperience() {
    if (!started) return;
    closeAllModals();
    paused = false;
    iconPause.classList.remove("hidden");
    iconPlay.classList.add("hidden");
    timelineTime = 0;
    freeOrbitActive = false;
    photoOrbitAngle = 0;
    letterPromptPulsed = false;
    btnLetter.classList.remove("is-pulse");
    ctaActions.classList.remove("is-visible");
    ctaActions.setAttribute("aria-hidden", "true");
    orbitHint.classList.remove("is-visible");
    poeticOverlay.classList.remove("is-visible");
    if (audio) audio.restart();
  }

  function toggleMute() {
    if (!audio) return;
    audio.toggleMute();
    syncAudioIcons();
  }

  function syncAudioIcons() {
    const muted = audio ? audio.isMuted : false;
    iconSoundOn.classList.toggle("hidden", muted);
    iconSoundOff.classList.toggle("hidden", !muted);
  }

  function toggleFullscreen() {
    const doc = document;
    const el = doc.documentElement;
    if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
      const fn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fn) fn.call(el).catch(() => {});
    } else {
      const fn = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (fn) fn.call(doc).catch(() => {});
    }
  }

  function openModal(id) {
    closeAllModals();
    const el = document.getElementById(id);
    if (el) {
      el.classList.add("is-open");
      el.setAttribute("aria-hidden", "false");
    }
    if (id === "letter-modal") {
      btnLetter.classList.remove("is-pulse");
    }
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-backdrop.is-open").forEach((m) => {
      m.classList.remove("is-open");
      m.setAttribute("aria-hidden", "true");
    });
  }

  function renderGalleryGrid() {
    const grid = document.getElementById("gallery-grid");
    if (!grid) return;
    grid.innerHTML = "";
    photoCache.forEach((p, idx) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "gallery-item";
      item.setAttribute("aria-label", `Buka foto ${p.title}`);

      const img = document.createElement("img");
      img.src = p.dataURL;
      img.alt = p.title;
      img.loading = "lazy";

      const meta = document.createElement("div");
      meta.className = "gallery-item-meta";
      const d = document.createElement("p");
      d.className = "gallery-item-date";
      d.textContent = p.date;
      const t = document.createElement("p");
      t.className = "gallery-item-title";
      t.textContent = p.title;

      meta.appendChild(d);
      meta.appendChild(t);
      item.appendChild(img);
      item.appendChild(meta);
      item.addEventListener("click", () => openLightbox(idx));
      grid.appendChild(item);
    });
  }

  function openLightbox(idx) {
    if (!photoCache.length) return;
    activeLightboxIdx = (idx + photoCache.length) % photoCache.length;
    const item = photoCache[activeLightboxIdx];
    const imgEl = document.getElementById("lb-image");
    if (imgEl) {
      imgEl.src = item.dataURL;
      imgEl.alt = item.title;
    }
    setText("lb-date", item.date);
    setText("lb-title", item.title);
    setText("lb-caption", item.caption);
    setText("lb-counter", `${activeLightboxIdx + 1} / ${photoCache.length}`);
    openModal("lightbox-modal");
  }

  // Event listeners UI
  btnStart.addEventListener("click", startExperience);
  btnPlayPause.addEventListener("click", togglePause);
  btnRestart.addEventListener("click", restartExperience);
  btnMute.addEventListener("click", toggleMute);
  btnGallery.addEventListener("click", () => openModal("gallery-modal"));
  btnLetter.addEventListener("click", () => openModal("letter-modal"));
  btnOpenLetterCta.addEventListener("click", () => openModal("letter-modal"));
  btnOpenGalleryCta.addEventListener("click", () => openModal("gallery-modal"));
  btnFullscreen.addEventListener("click", toggleFullscreen);

  document.getElementById("lb-prev").addEventListener("click", () => openLightbox(activeLightboxIdx - 1));
  document.getElementById("lb-next").addEventListener("click", () => openLightbox(activeLightboxIdx + 1));

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", closeAllModals);
  });
  document.querySelectorAll(".modal-backdrop").forEach((bd) => {
    bd.addEventListener("click", (e) => {
      if (e.target === bd) closeAllModals();
    });
  });

  // Swipe horizontal di Lightbox (HP)
  let lbTouchStartX = 0;
  const lbFrame = document.querySelector(".lightbox-frame");
  if (lbFrame) {
    lbFrame.addEventListener("touchstart", (e) => { lbTouchStartX = e.touches[0].clientX; }, { passive: true });
    lbFrame.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - lbTouchStartX;
      if (Math.abs(dx) > 45) openLightbox(activeLightboxIdx + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // Pintasan keyboard (Desktop)
  window.addEventListener("keydown", (e) => {
    const lbOpen = document.getElementById("lightbox-modal").classList.contains("is-open");
    if (e.code === "Escape") {
      closeAllModals();
    } else if (lbOpen && e.code === "ArrowRight") {
      openLightbox(activeLightboxIdx + 1);
    } else if (lbOpen && e.code === "ArrowLeft") {
      openLightbox(activeLightboxIdx - 1);
    } else if (e.code === "Space" && started) {
      e.preventDefault();
      togglePause();
    } else if ((e.key === "r" || e.key === "R") && started) {
      restartExperience();
    } else if ((e.key === "m" || e.key === "M") && started) {
      toggleMute();
    } else if (e.key === "f" || e.key === "F") {
      toggleFullscreen();
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const fs = !!document.fullscreenElement;
    iconFsEnter.classList.toggle("hidden", fs);
    iconFsExit.classList.toggle("hidden", !fs);
  });

  // Resize responsif
  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    [boxMat, lidMat, gearMat, centerMat, embersMat, reflectMat].forEach((m) => {
      if (m && m.uniforms && m.uniforms.uPixelRatio) m.uniforms.uPixelRatio.value = pr;
    });
  });

  // ── Inisialisasi ─────────────────────────────────────────────────────
  hydrateCopyFromConfig();
  initPhotoCarousel();
  applyCamera();
  animate();
})();

/* ==========================================================================
   spiral.js: the 3D project spiral on the Projects page (blog.html)
   --------------------------------------------------------------------------
   Project cards sit on a helix that winds diagonally across the screen.
   Scroll, drag, swipe or use the arrow keys to spin it; hover a card for
   its title, click it to open the post.

   - Reads the projects from SITE.posts in js/content.js: each post's
     "spiral" images (and "video", if it has one) become its cards. With
     only a few projects, they repeat round the helix, mixed up so the
     repeats aren't obvious. The helix loops forever in both directions.
   - main.js builds the list view and the tag filters, and decides which
     view to start in (see section 11 of main.js). This file runs the
     spiral, the spiral • list switch and the animation between the two.
   - Keyboard / screen readers: a visually hidden list of links mirrors the
     spiral; focusing one turns its card to the front.
   - Falls back to the list view if WebGL, modules or three.js aren't
     available, and never runs with prefers-reduced-motion.

   Uses three.js (js/vendor/three.module.min.js, MIT licence).
   ========================================================================== */

import * as THREE from "./vendor/three.module.min.js";


/* ------------------------------------------------------------------------
   Settings: tweak these
   ------------------------------------------------------------------------ */

// Layout
const CARDS_PER_TURN = 9;        // cards in one loop of the helix (8–10 looks best)
const RADIUS = 3.2;              // helix radius; card size follows from this and CARDS_PER_TURN
const CARD_GAP = 0.14;           // space between neighbouring cards (fraction of a card's slot)
const CARD_ASPECT = 0.66;        // card height ÷ width
const CORNER_RADIUS = 0.07;      // rounded corners (fraction of the card's height)
const TURN_GAP = 1.45;           // space between loops (fraction of a card's height)
const TILT_DEG = 32;             // how far the axis leans to the right: 0 = upright, 45 = corner to corner
const TILT_DEG_PORTRAIT = 16;    // the same on tall, narrow screens (phones)
const LEAN_DEG = 5;              // tips the top of the axis towards you (negative = away)
const SIZE = 0.6;                // spiral width as a fraction of the screen width (landscape)
const SIZE_PORTRAIT = 0.98;      // ... on tall, narrow screens
const FOV = 30;                  // camera field of view in degrees (higher = more perspective)

// Spin
const SPIN_SPEED = 1;            // overall speed for wheel, trackpad and keys (2 = twice as fast)
const WHEEL_SENSITIVITY = 0.004; // cards moved per pixel of wheel / trackpad scroll
const DRAG_SENSITIVITY = 1;      // 1 = the card you grab follows your finger exactly
const KEY_STEP = 1;              // cards moved per arrow-key press
const MOMENTUM = 2.4;            // friction after a flick: lower = glides for longer
const MAX_SPEED = 28;            // top speed, in cards per second
const IDLE_SPEED = 0.16;         // slow auto-spin when nobody's interacting (cards per second; 0 = off)
const IDLE_DELAY = 3;            // seconds without input before the auto-spin eases in

// Velocity bend (done in the vertex shader)
const BEND_STRENGTH = 1;         // overall amount cards curl and twist when spinning fast (0 = never)
const STRETCH_STRENGTH = 0.32;   // how much they stretch along the direction of travel
const CURL_STRENGTH = 1.8;       // how much tighter than the helix they wrap at full speed
const TWIST_STRENGTH = 0.55;     // ribbon-like twist at full speed (desktop only)
const BEND_FULL_SPEED = 10;      // speed (cards per second) that gives the full bend
const BEND_SPRING = 110;         // how snappily cards spring back flat (higher = snappier)
const BEND_DAMPING = 13;         // lower = more wobble as they settle

// Depth and hover
const DEPTH_DARKEN = 0.88;       // how much darker the furthest cards are (0–1)
const DEPTH_BLUR = 0.012;        // how blurred the furthest cards are (0 = sharp)
const FRONT_BOOST = 0.1;         // extra size for cards facing the camera
const HOVER_BRIGHTEN = 0.16;     // how much a hovered card brightens

// Timing
const INTRO_MS = 1100;           // cards flying in after loading
const TRANSITION_MS = 900;       // spiral <-> list
const OPEN_MS = 750;             // a clicked card zooming to the camera
const FILTER_FADE_MS = 220;      // cards fading out / in when the tag filter changes

// Performance
const MAX_CARDS = 64;            // most cards drawn at once (desktop)
const MAX_CARDS_SMALL = 36;      // ... on small screens
const MAX_PIXEL_RATIO = 2;       // sharpness cap (lower = faster)
const SLOW_FRAME_MS = 26;        // average frame time that counts as "not smooth" (~38 fps)
const LOADER_TIMEOUT = 7000;     // ms before showing the spiral even if images are still loading
const STARS = 520;               // faint stars around the spiral (0 = none)


/* ------------------------------------------------------------------------
   Shared with main.js (section 11)
   ------------------------------------------------------------------------ */
const VIEW_KEY = "projects-view";         // sessionStorage: "spiral" or "list"
const SLOW_KEY = "projects-spiral-slow";  // "1" if the spiral was slow on a small screen
const SMALL_SCREEN = "(max-width: 47.99rem)";

const TAU = Math.PI * 2;
const doc = document;
const body = doc.body;
const ROOT = body.dataset.root || "./";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");


/* ------------------------------------------------------------------------
   Small helpers
   ------------------------------------------------------------------------ */
function mod(n, m) { return ((n % m) + m) % m; }
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function now() { return performance.now(); }
function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
/** Frame-rate independent smoothing: moves `rate` of the way per second */
function damp(rate, dt) { return 1 - Math.exp(-rate * dt); }

function storeSet(key, value) {
  try { window.sessionStorage.setItem(key, value); } catch (err) { /* private mode: not remembered */ }
}
function storeGet(key) {
  try { return window.sessionStorage.getItem(key); } catch (err) { return null; }
}

/** Repeatable random numbers (mulberry32), so the card order is stable */
function seeded(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "#7b6fd0" -> THREE.Color with the raw sRGB values (the shaders work in sRGB) */
function rawColor(hex, fallback) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "") || /^#?([0-9a-f]{6})$/i.exec(fallback);
  const n = parseInt(m[1], 16);
  return new THREE.Color((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
}


/* ------------------------------------------------------------------------
   Shaders
   ------------------------------------------------------------------------ */
const vertexShader = /* glsl */ `
  uniform float uBend;      // -1..1 from the spin speed (shared by every card)
  uniform float uBendMul;   // per card: 0 while it zooms open
  uniform float uStretch;
  uniform float uCurl;
  uniform float uTwist;
  uniform float uRadius;    // helix radius
  uniform float uCurve;     // 1 = curved to the cylinder, 0 = flat
  uniform vec2 uHalf;       // half the card's width and height

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    vec3 p = position;
    vec2 n = p.xy / uHalf;                 // -1..1 across the card
    float b = uBend * uBendMul;
    float ab = abs(b);

    // Stretch along the direction of travel and thin a little
    p.x *= 1.0 + ab * uStretch;
    p.y *= 1.0 - ab * uStretch * 0.22;

    // Twist like a ribbon: each column turns a bit more than the last
    float a = b * uTwist * n.x;
    p = vec3(p.x, p.y * cos(a), p.y * sin(a));

    // Wrap round the cylinder; faster = tighter curl
    float k = uCurve / uRadius * (1.0 + ab * uCurl);
    if (k > 0.0001) {
      float ang = p.x * k;
      float r = 1.0 / k + p.z;
      p = vec3(sin(ang) * r, p.y, cos(ang) * r - 1.0 / k);
    }

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uMapAspect;   // image width ÷ height
  uniform float uCardAspect;  // card width ÷ height
  uniform float uCorner;
  uniform float uLoaded;      // 0 = placeholder colour, 1 = image
  uniform float uOpacity;
  uniform float uHover;
  uniform float uHoverGain;
  uniform float uNear;        // depth of the nearest / furthest card,
  uniform float uFar;         // for darkening and blur
  uniform float uDarken;
  uniform float uBlur;
  uniform vec3 uColor;
  uniform vec3 uBg;

  varying vec2 vUv;
  varying float vDepth;

  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    // Rounded corners, antialiased
    vec2 p = (vUv - 0.5) * vec2(uCardAspect, 1.0);
    float d = roundedBox(p, vec2(uCardAspect * 0.5, 0.5), uCorner);
    float aa = fwidth(d) * 0.8;
    float alpha = (1.0 - smoothstep(-aa, aa, d)) * uOpacity;
    if (alpha < 0.004) discard;

    // Fill the card with the image (like CSS object-fit: cover);
    // the back of a card isn't mirrored
    vec2 uv = vUv;
    if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
    vec2 s = uCardAspect > uMapAspect
      ? vec2(1.0, uMapAspect / uCardAspect)
      : vec2(uCardAspect / uMapAspect, 1.0);
    uv = (uv - 0.5) * s + 0.5;

    // Further away = blurrier (a 5-tap blur) and darker
    float depth = clamp((vDepth - uNear) / (uFar - uNear), 0.0, 1.0);
    vec2 o = vec2(depth * uBlur / uMapAspect, depth * uBlur);
    vec3 tex = texture2D(uMap, uv).rgb * 0.36
      + texture2D(uMap, uv + vec2( o.x,  o.y)).rgb * 0.16
      + texture2D(uMap, uv + vec2(-o.x,  o.y)).rgb * 0.16
      + texture2D(uMap, uv + vec2( o.x, -o.y)).rgb * 0.16
      + texture2D(uMap, uv + vec2(-o.x, -o.y)).rgb * 0.16;

    vec3 col = mix(uColor, tex, uLoaded);
    col *= 1.0 + uHoverGain * uHover;
    if (!gl_FrontFacing) col *= 0.4;
    col = mix(col, uBg, depth * uDarken);

    gl_FragColor = vec4(col, alpha);
  }
`;


/* ------------------------------------------------------------------------
   Start-up
   ------------------------------------------------------------------------ */
function giveUp() {
  // main.js's list view takes over
  body.dataset.spiral = "off";
  body.dataset.view = "list";
  body.classList.remove("is-view-switching");
  const toggle = doc.querySelector("[data-view-toggle]");
  if (toggle) toggle.hidden = true;
}

function boot() {
  if (body.dataset.page !== "blog" || body.dataset.spiral !== "pending") return;
  if (typeof SITE === "undefined" || !SITE.posts || !SITE.posts.length || reducedMotion.matches) {
    giveUp();
    return;
  }
  try {
    createSpiral();
  } catch (err) {
    console.warn("Spiral unavailable, showing the list instead:", err);
    giveUp();
  }
}


/* ------------------------------------------------------------------------
   The spiral
   ------------------------------------------------------------------------ */
function createSpiral() {
  const root = doc.querySelector("[data-spiral-root]");
  const stage = root.querySelector("[data-spiral-stage]");
  const loader = root.querySelector("[data-spiral-loader]");
  const label = root.querySelector("[data-spiral-label]");
  const labelThumb = label.querySelector(".spiral__thumb");
  const labelTitle = label.querySelector(".spiral__label-title");
  const labelMeta = label.querySelector(".spiral__label-meta");
  const hint = root.querySelector("[data-spiral-hint]");
  const linkList = root.querySelector("[data-spiral-links]");
  const toggle = doc.querySelector("[data-view-toggle]");
  const toggleButtons = toggle ? Array.from(toggle.querySelectorAll("[data-view-option]")) : [];

  const smallQuery = window.matchMedia(SMALL_SCREEN);
  const small = smallQuery.matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const maxCards = small ? MAX_CARDS_SMALL : MAX_CARDS;


  /* ---------------- Renderer, scene, camera ---------------- */
  const dpr = window.devicePixelRatio || 1;
  const renderer = new THREE.WebGLRenderer({
    antialias: dpr < 2,                // high-density screens don't need it
    alpha: true,                       // the page's grid shows through
    powerPreference: "high-performance",
  });
  let pixelRatio = Math.min(dpr, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  const helix = new THREE.Group();     // tilted so the axis runs bottom-left to top-right
  scene.add(helix);
  const helixInverse = new THREE.Quaternion();

  // Card size from the helix: CARDS_PER_TURN cards fill one loop
  const slot = TAU * RADIUS / CARDS_PER_TURN;
  const cardW = slot * (1 - CARD_GAP);
  const cardH = cardW * CARD_ASPECT;
  const risePerTurn = cardH * (1 + TURN_GAP);
  const risePerCard = risePerTurn / CARDS_PER_TURN;
  const pitch = Math.atan2(risePerTurn, TAU * RADIUS);   // cards lean along the helix

  const geometry = new THREE.PlaneGeometry(cardW, cardH, small ? 18 : 32, small ? 3 : 8);
  // Bent cards reach past the flat plane: a generous sphere stops them being culled early
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), cardW);

  // Uniforms every card shares (one object, so one update reaches them all)
  const shared = {
    uBend: { value: 0 },
    uStretch: { value: STRETCH_STRENGTH * BEND_STRENGTH },
    uCurl: { value: CURL_STRENGTH * BEND_STRENGTH },
    uTwist: { value: small ? 0 : TWIST_STRENGTH * BEND_STRENGTH },   // simpler bend on phones
    uRadius: { value: RADIUS },
    uHalf: { value: new THREE.Vector2(cardW / 2, cardH / 2) },
    uCardAspect: { value: cardW / cardH },
    uCorner: { value: CORNER_RADIUS },
    uNear: { value: 1 },
    uFar: { value: 2 },
    uDarken: { value: DEPTH_DARKEN },
    uBlur: { value: DEPTH_BLUR },
    uHoverGain: { value: HOVER_BRIGHTEN },
    uBg: { value: new THREE.Color(10 / 255, 10 / 255, 10 / 255) },   // #0a0a0a
  };

  const blank = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1);
  blank.needsUpdate = true;

  const random = seeded(2026);
  const cards = [];
  for (let j = 0; j < maxCards; j++) {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: Object.assign({}, shared, {
        uMap: { value: blank },
        uMapAspect: { value: 16 / 9 },
        uLoaded: { value: 0 },
        uOpacity: { value: 0 },
        uHover: { value: 0 },
        uColor: { value: new THREE.Color(0.1, 0.1, 0.1) },
        uBendMul: { value: 1 },
        uCurve: { value: 1 },
      }),
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    helix.add(mesh);
    const card = {
      j, mesh, u: material.uniforms,
      k: null, item: null, project: null,
      t: 0, hover: 0, loaded: 0, fade: 1,
      // Where it flies to when the cards scatter (spiral <-> list)
      seed: { dist: 7 + random() * 6, z: 1 + random() * 5, rx: (random() - 0.5) * 2.4, ry: (random() - 0.5) * 2.4, rz: (random() - 0.5) * 1.6, delay: random() * 0.25 },
    };
    mesh.userData.card = card;
    cards.push(card);
  }

  // A sparse starfield behind it all, to match the night sky on the home page
  let stars = null;
  if (STARS > 0) {
    const pos = new Float32Array(STARS * 3);
    for (let i = 0; i < STARS; i++) {
      const r = 22 + random() * 40;
      const th = random() * TAU;
      const ph = Math.acos(2 * random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xffffff, size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false,
    }));
    scene.add(stars);
  }


  /* ---------------- Projects and their pictures ---------------- */
  const entries = new Map();   // src -> one texture, shared by every card showing it

  function entryFor(src, type, project) {
    const key = type + ":" + src;
    if (!entries.has(key)) {
      entries.set(key, { key, src, type, project, texture: null, aspect: 16 / 10, state: "idle", priority: Infinity });
    }
    return entries.get(key);
  }

  const projects = SITE.posts.slice()
    .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; })
    .map(function (post) {
      const project = {
        slug: post.slug,
        title: post.title,
        url: ROOT + "posts/" + post.slug + ".html",
        meta: [String(post.date).slice(0, 4)].concat(post.tags || []).join(" · "),
        color: rawColor(post.iconBg, "#3a3a3a").multiplyScalar(0.45),
        thumb: "",
        items: [],
      };
      const images = (post.spiral && post.spiral.length) ? post.spiral : (post.cover ? [post.cover] : []);
      if (post.video && !saveData) project.items.push(entryFor(ROOT + post.video, "video", project));
      images.forEach(function (src) { project.items.push(entryFor(ROOT + src, "image", project)); });
      if (!project.items.length) project.items.push(entryFor(post.slug, "title", project));   // drawn card
      project.thumb = images.length ? ROOT + images[0] : "";
      project.post = post;
      return project;
    });
  const projectBySlug = new Map(projects.map(function (p) { return [p.slug, p]; }));

  /**
   * The repeating order of cards round the helix: every project equally
   * often, never twice in a row, and not straight above itself on the
   * next loop, so the few projects there are don't line up in columns.
   */
  function buildSequence(list) {
    if (!list.length) return [];
    const P = list.length;
    const most = Math.max.apply(null, list.map(function (p) { return p.items.length; }));
    let L = clamp(P * most * 2, CARDS_PER_TURN * 2 + 1, 96);
    if (L % CARDS_PER_TURN === 0) L += 1;
    const rand = seeded(7 + P);
    const uses = list.map(function () { return 0; });
    const next = list.map(function (p, i) { return i % p.items.length; });
    const seq = [];
    const near = function (k, project) {
      const at = function (i) { return seq[mod(i, L)] && seq[mod(i, L)].project === project; };
      let score = 0;
      if (at(k - 1) || (k === L - 1 && at(0))) score += 1000;
      if (P > 2 && (at(k - 2) || (k >= L - 2 && at(k + 2)))) score += 200;
      if (at(k - CARDS_PER_TURN) || (k + CARDS_PER_TURN >= L && at(k + CARDS_PER_TURN))) score += 120;
      return score;
    };
    for (let k = 0; k < L; k++) {
      let best = 0, bestScore = Infinity;
      list.forEach(function (p, i) {
        const score = (P > 1 ? near(k, p) : 0) + uses[i] * 10 + rand();
        if (score < bestScore) { bestScore = score; best = i; }
      });
      const p = list[best];
      uses[best]++;
      seq.push({ project: p, entry: p.items[next[best]++ % p.items.length] });
    }
    return seq;
  }

  let active = projects.slice();
  let sequence = buildSequence(active);


  /* ---------------- Lazy texture loading, front cards first ---------------- */
  const queue = [];
  let loading = 0;
  const PARALLEL = 4;

  function request(entry, priority) {
    if (entry.state === "ready" || entry.state === "error" || entry.state === "loading") return;
    entry.priority = Math.min(entry.priority, priority);
    if (entry.state === "idle") { entry.state = "queued"; queue.push(entry); }
    pump();
  }

  function pump() {
    queue.sort(function (a, b) { return a.priority - b.priority; });
    while (loading < PARALLEL && queue.length) {
      const entry = queue.shift();
      entry.state = "loading";
      loading++;
      const done = function (ok) {
        entry.state = ok ? "ready" : "error";
        loading--;
        pump();
      };
      if (entry.type === "video") loadVideo(entry, done);
      else if (entry.type === "title") { drawTitleCard(entry); done(true); }
      else loadImage(entry, done);
    }
  }

  function loadImage(entry, done) {
    const img = new Image();
    img.decoding = "async";
    img.src = entry.src;
    const decoded = img.decode ? img.decode() : new Promise(function (res, rej) { img.onload = res; img.onerror = rej; });
    decoded.then(function () {
      const tex = new THREE.Texture(img);
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      renderer.initTexture(tex);        // upload now, not mid-spin
      entry.texture = tex;
      entry.aspect = img.naturalWidth / img.naturalHeight;
      done(true);
    }).catch(function () { done(false); });
  }

  const videos = [];
  function loadVideo(entry, done) {
    const video = doc.createElement("video");
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.preload = "auto";
    video.src = entry.src;
    let finished = false;
    const finish = function (ok) { if (!finished) { finished = true; done(ok); } };
    video.addEventListener("loadeddata", function () {
      const tex = new THREE.VideoTexture(video);
      tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      entry.texture = tex;
      entry.aspect = (video.videoWidth / video.videoHeight) || 16 / 9;
      finish(true);
    }, { once: true });
    video.addEventListener("error", function () { finish(false); }, { once: true });
    videos.push(video);
    syncVideos();
  }

  function syncVideos() {
    const play = running && !doc.hidden && currentView === "spiral" && !opening;
    videos.forEach(function (video) {
      if (play && video.paused) video.play().catch(function () { /* autoplay blocked: shows its first frame */ });
      else if (!play && !video.paused) video.pause();
    });
  }

  /** A card drawn on a canvas, for a project with no pictures at all */
  function drawTitleCard(entry) {
    const p = entry.project;
    const c = doc.createElement("canvas");
    c.width = 1024; c.height = 640;
    const g = c.getContext("2d");
    const bg = "#" + p.color.clone().multiplyScalar(1.6).getHexString(THREE.NoColorSpace);
    const grad = g.createLinearGradient(0, 0, 1024, 640);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, "#111");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 640);
    g.fillStyle = "#f3f1ec";
    g.font = "180px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText(p.post.icon || "•", 512, 330);
    g.font = "500 54px Inter, system-ui, sans-serif";
    g.fillText(p.title, 512, 470, 900);
    const tex = new THREE.CanvasTexture(c);
    entry.texture = tex;
    entry.aspect = 1024 / 640;
  }


  /* ---------------- Camera fit (on resize) ---------------- */
  let count = CARDS_PER_TURN * 3;      // cards in use right now
  let viewW = 1, viewH = 1;

  function fit() {
    viewW = stage.clientWidth || window.innerWidth;
    viewH = stage.clientHeight || window.innerHeight;
    renderer.setSize(viewW, viewH, false);
    const aspect = viewW / viewH;
    const portrait = aspect < 0.9;
    const tilt = THREE.MathUtils.degToRad(portrait ? TILT_DEG_PORTRAIT : TILT_DEG);
    helix.rotation.set(THREE.MathUtils.degToRad(LEAN_DEG), 0, -tilt);
    helix.updateMatrixWorld();
    helixInverse.copy(helix.quaternion).invert();

    // Camera distance so the spiral spans SIZE of the width (and fits the height)
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
    const diameter = 2 * RADIUS + cardW * 0.3;
    const dist = Math.max(
      diameter / ((portrait ? SIZE_PORTRAIT : SIZE) * 2 * tanHalf * aspect),
      diameter / (1.15 * 2 * tanHalf)
    );
    camera.position.set(0, 0, dist);
    camera.aspect = aspect;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    shared.uNear.value = dist - RADIUS - 0.5;
    shared.uFar.value = dist + RADIUS * 1.6;

    // Enough cards for the helix to run off both ends of the screen
    const halfH = dist * tanHalf;
    const halfW = halfH * aspect;
    const s = Math.sin(tilt), c = Math.cos(tilt);
    const exit = Math.min(halfH / c, s > 0.01 ? halfW / s : Infinity);
    const half = exit + RADIUS * s + cardH;
    count = clamp(Math.ceil((2 * half) / (risePerCard * Math.cos(THREE.MathUtils.degToRad(LEAN_DEG)))) + 4, CARDS_PER_TURN * 2, maxCards);
    cards.forEach(function (card) { if (card.j >= count) card.mesh.visible = false; });
    if (!running) render();
  }


  /* ---------------- Motion state ---------------- */
  let spin = 0;               // position along the helix, in cards (+ = cards climb to the top right)
  let velocity = 0;           // cards per second (free / momentum mode)
  let seekTarget = null;      // set by keys and focus: glide to this exact spin
  let lastDir = 1;
  let measured = 0;           // actual speed this frame, drives the bend
  let bend = 0, bendVel = 0;
  let lastInput = -1e9;
  let scatter = 1;            // 0 = on the helix, 1 = flown out (list view / before the intro)
  let tween = null;           // scatter animation
  let fade = 1;               // filter fade
  let fadeTween = null;
  let opening = null;
  let hovered = null;
  let ready = false;
  let running = false;
  let currentView = body.dataset.view === "list" ? "list" : "spiral";
  let starsOpacity = 0;

  const pointer = { x: 0, y: 0, inside: false, mouse: false };
  let drag = null;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();

  function touchInput() {
    lastInput = now();
    seekTarget = null;
    hint.classList.add("is-hidden");
  }

  function helixPoint(t, out) {
    const th = (t * TAU) / CARDS_PER_TURN;
    return out.set(RADIUS * Math.sin(th), t * risePerCard, RADIUS * Math.cos(th));
  }


  /* ---------------- Layout: put every card on the helix ---------------- */
  const scatterDir = new THREE.Vector3();

  function layout(dt) {
    const s = scatter;
    for (let i = 0; i < count; i++) {
      const card = cards[i];
      if (opening && card === opening.card) continue;
      const mesh = card.mesh;

      // Slot i sits at t, wrapped to the window -count/2 .. count/2 round the front card
      const t = mod(i + spin + count / 2, count) - count / 2;
      const k = Math.round(t - spin);
      if (k !== card.k) assign(card, k, t);
      card.t = t;
      if (!card.item) { mesh.visible = false; continue; }

      const th = (t * TAU) / CARDS_PER_TURN;
      const facing = Math.max(0, Math.cos(th));
      helixPoint(t, mesh.position);
      mesh.rotation.set(0, th, pitch);
      mesh.scale.setScalar(1 + FRONT_BOOST * Math.pow(facing, 4) + 0.03 * card.hover);

      // Fade out towards the two ends of the helix, where slots wrap round
      const edge = clamp((count / 2 - Math.abs(t)) / 4, 0, 1);

      // Scatter: fly outwards from the centre of the screen and fade
      let local = 0;
      if (s > 0) {
        // Each card starts a little later than the last, so they don't move as one
        local = easeInOut(clamp(s * (1 + card.seed.delay) - card.seed.delay, 0, 1));
        tmp.copy(mesh.position).applyQuaternion(helix.quaternion);
        scatterDir.set(tmp.x, tmp.y, 0);
        if (scatterDir.lengthSq() < 0.01) scatterDir.set(1, 1, 0);
        scatterDir.normalize().multiplyScalar(card.seed.dist * local);
        scatterDir.z = card.seed.z * local;
        scatterDir.applyQuaternion(helixInverse);
        mesh.position.add(scatterDir);
        mesh.rotation.x += card.seed.rx * local;
        mesh.rotation.y += card.seed.ry * local;
        mesh.rotation.z += card.seed.rz * local;
      }

      // Image fades in once loaded; hover eases in and out
      const entry = card.item.entry;
      if (entry.state === "ready" && card.u.uMap.value !== entry.texture) {
        card.u.uMap.value = entry.texture;
        card.u.uMapAspect.value = entry.aspect;
      }
      card.loaded += ((entry.state === "ready" ? 1 : 0) - card.loaded) * damp(6, dt);
      card.hover += ((card === hovered ? 1 : 0) - card.hover) * damp(12, dt);
      card.u.uLoaded.value = card.loaded;
      card.u.uHover.value = card.hover;

      let opacity = edge * fade * (1 - local) * (1 - local);
      if (opening) opacity *= 1 - opening.p;
      card.u.uOpacity.value = opacity;
      mesh.visible = opacity > 0.003;
    }
  }

  function assign(card, k, t) {
    card.k = k;
    card.item = sequence.length ? sequence[mod(k, sequence.length)] : null;
    card.project = card.item ? card.item.project : null;
    if (!card.item) return;
    const entry = card.item.entry;
    card.u.uColor.value.copy(card.project.color);
    if (entry.state === "ready") {
      card.u.uMap.value = entry.texture;
      card.u.uMapAspect.value = entry.aspect;
      card.loaded = 1;
    } else {
      card.u.uMap.value = blank;
      card.loaded = 0;
      // Front and centre first
      const th = (t * TAU) / CARDS_PER_TURN;
      request(entry, Math.abs(t) + (1 - Math.cos(th)) * CARDS_PER_TURN);
    }
  }


  /* ---------------- Loader: wait for the front cards ---------------- */
  const loaderBar = loader.querySelector(".spiral__loader-bar > span");
  let frontEntries = null;
  let loaderStart = 0;

  function checkReady() {
    if (ready) return;
    if (!frontEntries) {
      frontEntries = new Set();
      for (let i = 0; i < count; i++) {
        const card = cards[i];
        const th = (card.t * TAU) / CARDS_PER_TURN;
        if (card.item && Math.abs(card.t) <= CARDS_PER_TURN * 0.6 && Math.cos(th) > 0.2) frontEntries.add(card.item.entry);
      }
      loaderStart = now();
    }
    let done = 0;
    frontEntries.forEach(function (e) { if (e.state === "ready" || e.state === "error") done++; });
    const total = frontEntries.size || 1;
    loaderBar.style.setProperty("--progress", Math.max(0.08, done / total).toFixed(3));
    if (done >= frontEntries.size || now() - loaderStart > LOADER_TIMEOUT) {
      ready = true;
      loader.classList.add("is-done");
      loader.setAttribute("aria-hidden", "true");
      if (currentView === "spiral") animateScatter(0, INTRO_MS, easeOut, function () { body.classList.remove("is-view-switching"); });
    }
  }


  /* ---------------- Animations ---------------- */
  function animateScatter(to, ms, ease, done) {
    tween = { from: scatter, to, start: now(), ms, ease: ease || easeInOut, done };
  }

  function fadeTo(to, ms, done) {
    fadeTween = { from: fade, to, start: now(), ms, done };
  }

  function stepTweens() {
    const t = now();
    if (tween) {
      const p = clamp((t - tween.start) / tween.ms, 0, 1);
      // Raw progress: each card eases itself in layout(), with a small random delay
      scatter = tween.from + (tween.to - tween.from) * (tween.ease === easeOut ? easeOut(p) : p);
      if (p >= 1) { const done = tween.done; tween = null; if (done) done(); }
    }
    if (fadeTween) {
      const p = clamp((t - fadeTween.start) / fadeTween.ms, 0, 1);
      fade = fadeTween.from + (fadeTween.to - fadeTween.from) * easeInOut(p);
      if (p >= 1) { const done = fadeTween.done; fadeTween = null; if (done) done(); }
    }
  }


  /* ---------------- Spin physics ---------------- */
  function updateSpin(dt) {
    const before = spin;
    const idle = now() - lastInput > IDLE_DELAY * 1000;

    if (drag) {
      // spin is set directly by the pointer
    } else if (seekTarget !== null) {
      const d = seekTarget - spin;
      spin += d * damp(7, dt);
      if (Math.abs(d) < 0.0005) { spin = seekTarget; seekTarget = null; velocity = 0; }
    } else {
      if (idle && !opening) {
        // Ease into the slow auto-spin (or stop under the cursor's hovered card)
        const target = hovered ? 0 : IDLE_SPEED * lastDir;
        velocity += (target - velocity) * damp(0.8, dt);
      } else {
        velocity *= Math.exp(-MOMENTUM * dt);
      }
      spin += velocity * dt;
    }

    const v = dt > 0 ? (spin - before) / dt : 0;
    measured += (v - measured) * damp(drag ? 18 : 12, dt);
    if (Math.abs(v) > 0.5) lastDir = v > 0 ? 1 : -1;

    // Bend follows the speed on a spring, so cards overshoot a little as they settle flat
    const target = clamp(measured / BEND_FULL_SPEED, -1.25, 1.25) * (BEND_STRENGTH > 0 ? 1 : 0);
    const acc = (target - bend) * BEND_SPRING - bendVel * BEND_DAMPING;
    bendVel += acc * dt;
    bend += bendVel * dt;
    shared.uBend.value = bend;

    if (stars) stars.rotation.y = spin * 0.012;
  }


  /* ---------------- Hover ---------------- */
  function updateHover() {
    let hit = null;
    if (pointer.inside && pointer.mouse && !drag && !opening && currentView === "spiral" && scatter < 0.05) {
      ndc.set((pointer.x / viewW) * 2 - 1, -(pointer.y / viewH) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const meshes = [];
      for (let i = 0; i < count; i++) {
        if (cards[i].mesh.visible && cards[i].u.uOpacity.value > 0.4) meshes.push(cards[i].mesh);
      }
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length) hit = hits[0].object.userData.card;
    }
    if (hit !== hovered) {
      hovered = hit;
      stage.classList.toggle("is-pointing", !!hit);
      if (hit) showLabel(hit.project, false);
      else if (!label.classList.contains("is-focus")) hideLabel();
    }
  }

  let labelProject = null;
  function showLabel(project, focus) {
    if (project !== labelProject) {
      labelProject = project;
      labelTitle.textContent = project.title;
      labelMeta.textContent = project.meta;
      if (project.thumb) labelThumb.src = project.thumb;
      labelThumb.hidden = !project.thumb;
    }
    label.classList.add("is-visible");
    label.classList.toggle("is-focus", !!focus);
  }

  function hideLabel() {
    label.classList.remove("is-visible", "is-focus");
  }


  /* ---------------- Render loop ---------------- */
  let raf = 0;
  let lastFrame = 0;
  const perf = { frames: 0, time: 0, checks: 0 };

  function frame(t) {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, lastFrame ? (t - lastFrame) / 1000 : 1 / 60);
    lastFrame = t;

    stepTweens();
    updateSpin(dt);
    layout(dt);
    if (opening) stepOpening();
    if (!ready) checkReady();
    updateHover();
    if (stars) {
      starsOpacity += ((ready ? 0.55 * (1 - scatter * 0.6) : 0) - starsOpacity) * damp(2, dt);
      stars.material.opacity = starsOpacity;
    }
    render();
    watchPerformance(dt);

    raf = window.requestAnimationFrame(frame);
  }

  function render() {
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    lastFrame = 0;
    raf = window.requestAnimationFrame(frame);
    syncVideos();
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    syncVideos();
  }

  /** Not smooth? Lower the resolution first; on a small screen, then switch to the list. */
  function watchPerformance(dt) {
    if (!ready || tween || opening || doc.hidden || perf.checks >= 3 || currentView !== "spiral") return;
    perf.frames++;
    perf.time += dt;
    if (perf.frames < 90) return;
    const avg = (perf.time / perf.frames) * 1000;
    perf.frames = 0;
    perf.time = 0;
    perf.checks++;
    if (avg <= SLOW_FRAME_MS) return;
    if (pixelRatio > 1) {
      pixelRatio = 1;
      renderer.setPixelRatio(1);
      fit();
    } else if (smallQuery.matches && storeGet(VIEW_KEY) !== "spiral") {
      storeSet(SLOW_KEY, "1");
      setView("list", true, false);
    }
  }


  /* ---------------- Opening a card ---------------- */
  function openCard(card, newTab) {
    if (!card || !card.project) return;
    const url = card.project.url;
    if (newTab) { window.open(url, "_blank", "noopener"); return; }
    if (opening) return;
    hideLabel();
    stage.classList.remove("is-pointing");
    hovered = null;

    // Lift it out of the tilted group, keeping where it is on screen
    scene.attach(card.mesh);
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
    const fill = Math.max(cardH / (0.7 * 2 * tanHalf), cardW / (0.8 * 2 * tanHalf * camera.aspect));
    opening = {
      card, url, start: now(), p: 0,
      fromPos: card.mesh.position.clone(),
      fromQuat: card.mesh.quaternion.clone(),
      fromScale: card.mesh.scale.x,
      toPos: new THREE.Vector3(0, 0, camera.position.z - fill),
    };
    card.mesh.renderOrder = 10;
    syncVideos();
    // Pages that are slow to start loading still feel instant
    window.setTimeout(function () { window.location.href = url; }, OPEN_MS);
  }

  const identity = new THREE.Quaternion();
  function stepOpening() {
    const o = opening;
    o.p = clamp((now() - o.start) / OPEN_MS, 0, 1);
    const e = easeInOut(o.p);
    const m = o.card.mesh;
    m.position.lerpVectors(o.fromPos, o.toPos, e);
    m.quaternion.slerpQuaternions(o.fromQuat, identity, e);
    m.scale.setScalar(o.fromScale + (1 - o.fromScale) * e);
    o.card.u.uCurve.value = 1 - e;
    o.card.u.uBendMul.value = 1 - e;
    o.card.u.uOpacity.value = 1;
    o.card.u.uHover.value = 1 - e;
    m.visible = true;
  }

  function resetOpening() {
    if (!opening) return;
    const card = opening.card;
    helix.attach(card.mesh);
    card.mesh.renderOrder = 0;
    card.u.uCurve.value = 1;
    card.u.uBendMul.value = 1;
    opening = null;
    syncVideos();
  }

  // Coming back with the browser's back button: put the card back
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      resetOpening();
      if (currentView === "spiral") start();
    }
  });


  /* ---------------- Input: wheel, drag / swipe, keys ---------------- */
  window.addEventListener("wheel", function (e) {
    if (currentView !== "spiral" || !ready || opening || e.ctrlKey) return;   // ctrl + wheel = browser zoom
    e.preventDefault();
    let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.deltaMode === 1) d *= 16;
    else if (e.deltaMode === 2) d *= viewH;
    touchInput();
    velocity = clamp(velocity + d * WHEEL_SENSITIVITY * SPIN_SPEED * MOMENTUM, -MAX_SPEED, MAX_SPEED);
  }, { passive: false });

  /** Screen direction (px per card) a card at the front moves in as spin increases */
  function frontAxis() {
    const a = helixPoint(0, tmp).applyMatrix4(helix.matrixWorld).project(camera);
    const b = helixPoint(0.5, tmp2).applyMatrix4(helix.matrixWorld).project(camera);
    return { x: ((b.x - a.x) * viewW) / 2 / 0.5, y: (-(b.y - a.y) * viewH) / 2 / 0.5 };
  }

  stage.addEventListener("pointerdown", function (e) {
    if (currentView !== "spiral" || !ready || opening || (e.pointerType === "mouse" && e.button !== 0)) return;
    const axis = frontAxis();
    drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY,
      time: now(), moved: 0, axis, len2: axis.x * axis.x + axis.y * axis.y || 1,
      samples: [],
    };
    velocity = 0;
    touchInput();
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });

  stage.addEventListener("pointermove", function (e) {
    const r = stage.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.inside = true;
    pointer.mouse = e.pointerType === "mouse";
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY));
    // Project the movement onto the front card's path: it follows the pointer
    const dSpin = ((dx * drag.axis.x + dy * drag.axis.y) / drag.len2) * DRAG_SENSITIVITY;
    spin += dSpin;
    const t = now();
    drag.samples.push({ t, d: dSpin });
    while (drag.samples.length && t - drag.samples[0].t > 100) drag.samples.shift();
    if (drag.moved > 6) stage.classList.add("is-dragging");
    lastInput = t;
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    stage.classList.remove("is-dragging");
    // Release speed from the last 100 ms of movement
    const span = d.samples.length > 1 ? (d.samples[d.samples.length - 1].t - d.samples[0].t) / 1000 : 0;
    const sum = d.samples.reduce(function (a, s) { return a + s.d; }, 0);
    velocity = span > 0.01 && now() - d.samples[d.samples.length - 1].t < 60 ? clamp(sum / span, -MAX_SPEED, MAX_SPEED) : 0;

    // A tap or click that barely moved opens the card under it
    if (!cancelled && d.moved < 6 && now() - d.time < 600) {
      const r = stage.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / viewW) * 2 - 1, -((e.clientY - r.top) / viewH) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const meshes = cards.slice(0, count).filter(function (c) { return c.mesh.visible && c.u.uOpacity.value > 0.4; }).map(function (c) { return c.mesh; });
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length) openCard(hits[0].object.userData.card, e.ctrlKey || e.metaKey || e.shiftKey);
    }
  }
  stage.addEventListener("pointerup", function (e) { endDrag(e, false); });
  stage.addEventListener("pointercancel", function (e) { endDrag(e, true); });
  stage.addEventListener("pointerleave", function (e) {
    if (e.pointerType === "mouse") pointer.inside = false;
  });

  // Middle-click opens in a new tab, like a link
  stage.addEventListener("auxclick", function (e) {
    if (e.button === 1 && hovered) openCard(hovered, true);
  });

  function seekBy(step) {
    const base = seekTarget !== null ? seekTarget : Math.round(spin);
    touchInput();
    velocity = 0;
    seekTarget = base + step;
  }

  doc.addEventListener("keydown", function (e) {
    if (currentView !== "spiral" || !ready || opening || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
    let step = 0;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") step = KEY_STEP;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") step = -KEY_STEP;
    else return;
    e.preventDefault();
    // In the hidden link list, the arrows move between projects
    const link = e.target.closest && e.target.closest("[data-spiral-links] a");
    if (link) {
      const links = Array.from(linkList.querySelectorAll("a"));
      const next = links[mod(links.indexOf(link) + (step > 0 ? 1 : -1), links.length)];
      if (next) next.focus();
      return;
    }
    seekBy(step * SPIN_SPEED);
  });


  /* ---------------- Accessible links (kept in step with the spiral) ---------------- */
  function renderLinks() {
    linkList.textContent = "";
    active.forEach(function (project) {
      const a = doc.createElement("a");
      a.href = project.url;
      a.textContent = project.title;
      a.dataset.slug = project.slug;
      const li = doc.createElement("li");
      li.append(a);
      linkList.append(li);
    });
  }

  /** The spin that brings the nearest card of this project to the front */
  function spinFor(project) {
    if (!sequence.length) return spin;
    const here = Math.round(-spin);
    for (let d = 0; d <= sequence.length; d++) {
      for (const k of [here + d, here - d]) {
        const item = sequence[mod(k, sequence.length)];
        if (item.project === project) return -k;
      }
    }
    return spin;
  }

  linkList.addEventListener("focusin", function (e) {
    const a = e.target.closest("a");
    if (!a || !ready) return;
    const project = projectBySlug.get(a.dataset.slug);
    if (!project) return;
    touchInput();
    velocity = 0;
    seekTarget = spinFor(project);
    showLabel(project, true);
  });

  linkList.addEventListener("focusout", function () {
    label.classList.remove("is-focus");
    if (!hovered) hideLabel();
  });

  linkList.addEventListener("click", function (e) {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0 || !ready || currentView !== "spiral") return;
    const project = projectBySlug.get(a.dataset.slug);
    // Zoom the card at the front (the one focus brought there)
    let best = null;
    cards.slice(0, count).forEach(function (c) {
      if (c.project === project && (!best || Math.abs(c.t) < Math.abs(best.t))) best = c;
    });
    if (!best) return;
    e.preventDefault();
    openCard(best, false);
  });


  /* ---------------- Tag filter (from main.js) ---------------- */
  let filterKey = active.map(function (p) { return p.slug; }).join(",");

  function setActive(list) {
    active = list;
    sequence = buildSequence(active);
    cards.forEach(function (c) { c.k = null; });
    renderLinks();
  }

  function applyFilter(slugs) {
    const key = slugs.join(",");
    if (key === filterKey) return;
    filterKey = key;
    const next = projects.filter(function (p) { return slugs.indexOf(p.slug) >= 0; });
    hideLabel();
    if (running && ready && currentView === "spiral" && !reducedMotion.matches) {
      fadeTo(0, FILTER_FADE_MS, function () {
        setActive(next);
        fadeTo(1, FILTER_FADE_MS * 1.8);
      });
    } else {
      setActive(next);
    }
  }

  doc.addEventListener("projects:filter", function (e) {
    if (e.detail && e.detail.slugs) applyFilter(e.detail.slugs);
  });

  // Pick up a filter main.js applied before this file ran (e.g. blog.html?tag=Python)
  const listed = Array.from(doc.querySelectorAll("[data-slot='posts'] > li"))
    .filter(function (li) { return !li.hidden; })
    .map(function (li) { return li.dataset.slug; });
  if (listed.length) applyFilter(listed);
  renderLinks();


  /* ---------------- Spiral <-> list ---------------- */
  let switchTimer = 0;

  function setView(view, animate, remember) {
    if (view === currentView) return;
    currentView = view;
    if (remember) storeSet(VIEW_KEY, view);
    toggleButtons.forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.viewOption === view));
    });
    hideLabel();
    hovered = null;
    stage.classList.remove("is-pointing", "is-dragging");
    drag = null;

    window.clearTimeout(switchTimer);
    if (!animate || reducedMotion.matches) {
      body.classList.remove("is-view-switching");
      body.dataset.view = view;
      scatter = view === "list" ? 1 : 0;
      tween = null;
      if (view === "list") stop(); else start();
      return;
    }

    // Both views stay visible while the cards fly and the titles move
    body.classList.add("is-view-switching");
    if (view === "spiral") window.scrollTo({ top: 0, behavior: "instant" });
    body.dataset.view = view;
    if (view === "list") {
      animateScatter(1, TRANSITION_MS, easeInOut, stop);
    } else {
      start();
      if (ready) animateScatter(0, TRANSITION_MS, easeInOut);
      // (not ready yet: the loader shows, then checkReady() flies the cards in)
    }
    switchTimer = window.setTimeout(function () {
      body.classList.remove("is-view-switching");
    }, TRANSITION_MS + 150);
  }

  toggleButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setView(button.dataset.viewOption, true, true);
    });
  });


  /* ---------------- Pausing, resizing, losing WebGL ---------------- */
  doc.addEventListener("visibilitychange", function () {
    if (doc.hidden) {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    } else if (running && !raf) {
      lastFrame = 0;
      raf = window.requestAnimationFrame(frame);
    }
    syncVideos();
  });

  new ResizeObserver(fit).observe(stage);

  renderer.domElement.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    stop();
    giveUp();
  });

  // Reduced motion switched on while the page is open: list only
  reducedMotion.addEventListener("change", function (e) {
    if (!e.matches) return;
    setView("list", false, false);
    giveUp();
  });


  /* ---------------- Go ---------------- */
  body.dataset.spiral = "ready";   // tells main.js the spiral is running (no fallback needed)
  if (toggle) toggle.hidden = false;
  toggleButtons.forEach(function (b) {
    b.setAttribute("aria-pressed", String(b.dataset.viewOption === currentView));
  });
  fit();
  // Starting in the list view, nothing loads until the spiral is first shown.
  // Otherwise the first frame places every card, which queues the front images first.
  if (currentView === "spiral") start();
}

boot();

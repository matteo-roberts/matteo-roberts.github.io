/* ==========================================================================
   grid.js: interactive 3D graph-paper background
   --------------------------------------------------------------------------
   Finds every element with a data-grid attribute, e.g.
       <section class="hero graph-paper" data-grid>
   and draws an animated graph-paper grid on a <canvas> behind its content.

   - The grid is a flexible sheet seen slightly from above. The mouse
     presses a "gravity well" into it, like the classic diagram of a mass
     bending spacetime. Clicking or tapping sends a ripple outwards.
   - With no mouse over it (or on touch screens), a faint well drifts slowly.
   - Reduced motion: a still, flat grid only.
   - If this file fails to load, or canvas isn't supported, the section keeps
     its plain CSS grid background (the .graph-paper class).

   No libraries. Nothing else needs to call this file: just load it with
       <script src="js/grid.js" defer></script>
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Settings: tweak these
     ------------------------------------------------------------------------ */

  // Look
  const SQUARE = 28;                    // size of one grid square (CSS px)
  const MAJOR_EVERY = 5;                // every Nth line is slightly darker
  const LINE_COLOR = "#e7e5e4";         // normal lines
  const MAJOR_LINE_COLOR = "#dddad7";   // every 5th line (very slightly darker)
  const LINE_WIDTH = 1;                 // line thickness (CSS px)
  const FADE_START = 0.62;              // grid starts fading out at this fraction of the height (0-1)

  // 3D view
  const TILT_DEG = 24;                  // how far we look down on the sheet (0 = straight on)
  const PERSPECTIVE = 1400;             // camera distance (px): smaller = stronger perspective

  // Gravity well (follows the mouse)
  const WARP_RADIUS = 180;              // distance (px) at which the well fades back to flat
  const WARP_DEPTH = 70;                // how deep the well dips into the sheet (px)
  const WARP_CORE = 0.35;               // narrowness of the well's centre (fraction of the radius)
  const WARP_PINCH = 0.3;               // how much lines are pulled in towards the centre (0-0.6)
  const FOLLOW_SPEED = 6;               // how quickly the well catches up with the cursor (higher = snappier)
  const GROW_SPEED = 4;                 // how quickly the well forms when the mouse arrives
  const RELAX_SPEED = 1.4;              // how slowly it relaxes back to flat when the mouse leaves

  // Ripple (click / tap)
  const RIPPLE = true;                  // set to false to turn ripples off
  const RIPPLE_SPEED = 420;             // how fast the ring travels outwards (px per second)
  const RIPPLE_LIFE = 1.0;              // seconds until a ripple has faded out
  const RIPPLE_HEIGHT = 9;              // ripple size (px)
  const RIPPLE_WAVELENGTH = 70;         // distance between ripple crests (px)
  const MAX_RIPPLES = 4;                // older ripples are dropped beyond this

  // Idle drift (no mouse over the section, or touch screens)
  const IDLE_DRIFT = true;              // set to false for a still grid when idle
  const IDLE_STRENGTH = 0.3;            // drifting well's depth, as a fraction of the full well
  const IDLE_DELAY = 2.5;               // seconds after the mouse leaves (or a tap) before drifting resumes
  const IDLE_PERIOD = 45;               // seconds for one slow loop across the section
  const IDLE_FPS = 30;                  // frame rate while only drifting (saves battery)

  // Touch
  const TAP_HOLD = 1.2;                 // seconds a tapped well stays before relaxing

  // Performance
  const MAX_DPR = 2;                    // cap on device pixel ratio (sharpness vs speed)
  const SAMPLES_PER_SQUARE = 4;         // points per square along each line (smoother curves = more)


  /* ------------------------------------------------------------------------
     Setup
     ------------------------------------------------------------------------ */
  const reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener: null };

  function start() {
    const sections = document.querySelectorAll("[data-grid]");
    for (let i = 0; i < sections.length; i++) {
      try {
        createGrid(sections[i]);
      } catch (err) {
        // Leave the CSS grid in place if anything goes wrong
        console.warn("grid.js: couldn't draw the grid", err);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }


  /* ------------------------------------------------------------------------
     One grid
     ------------------------------------------------------------------------ */
  function createGrid(section) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return; // no canvas: keep the CSS background

    canvas.className = "grid-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const mask = "linear-gradient(to bottom, #000 " + FADE_START * 100 + "%, transparent)";
    canvas.style.webkitMaskImage = mask;
    canvas.style.maskImage = mask;
    section.prepend(canvas);

    // Fixed numbers
    const tilt = (TILT_DEG * Math.PI) / 180;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const R2 = WARP_RADIUS * WARP_RADIUS;
    const C2 = Math.pow(WARP_RADIUS * WARP_CORE, 2);
    const STEP = SQUARE / SAMPLES_PER_SQUARE;

    // Size and camera (set in resize)
    let W = 0, H = 0, dpr = 1, D = PERSPECTIVE, cx = 0, cy = 0;

    // Mesh: horizontal lines share one list of u samples, vertical lines
    // share one list of v samples. Flat (unwarped) screen positions are
    // worked out once per resize; warped positions go in the out arrays.
    let rowV = [], rowMajor = [], colU = [], colMajor = [];
    let us = null, vs = null;
    let hFx, hFy, hOx, hOy, vFx, vFy, vOx, vOy;

    // Well state, in sheet coordinates
    let wx = 0, wy = 0, strength = 0;
    let hover = false, mouseX = 0, mouseY = 0;
    let tapX = 0, tapY = 0, tapUntil = -1;
    let lastActive = -Infinity;
    const ripples = [];

    // Loop state
    let raf = 0, last = 0, clock = 0, idleAcc = 0, prevState = null;
    let visible = true;
    let still = reducedMotion.matches;

    /* ---------- Projection ---------- */

    // Sheet point (u, v) pressed d px into the sheet -> screen position
    function project(u, v, d, ox, oy, i) {
      const vp = v - cy;
      const k = D / (D - vp * sinT + d * cosT);
      ox[i] = cx + (u - cx) * k;
      oy[i] = cy + (vp * cosT + d * sinT) * k;
    }

    // Screen position -> sheet point that lands there when pressed d px in
    // (the inverse of project). Used with d = WARP_DEPTH so the bottom of
    // the well sits right under the cursor.
    function toSheet(sx, sy, d) {
      const yp = sy - cy;
      const vp = (yp * (D + d * cosT) - d * sinT * D) / (cosT * D + yp * sinT);
      const z = D - vp * sinT + d * cosT;
      return [cx + ((sx - cx) * z) / D, cy + vp];
    }

    /* ---------- Size + mesh ---------- */

    function resize() {
      const w = section.clientWidth;
      const h = section.clientHeight;
      if (!w || !h) return;
      W = w;
      H = h;
      dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      D = Math.max(PERSPECTIVE, H * 1.6); // keeps tall (mobile) sections well-behaved
      cx = W / 2;
      cy = H / 2;
      buildMesh();
      if (!wx && !wy) { wx = cx; wy = cy; }
      draw();
    }

    function buildMesh() {
      // How far the flat sheet must reach to cover the canvas, plus spare
      // rows above so the well never pulls an edge into view.
      const top = (-cy * D) / (cosT * D - cy * sinT);
      const bottom = ((H - cy) * D) / (cosT * D + (H - cy) * sinT);
      const vMin = cy + top - 2 * SQUARE - WARP_DEPTH;
      const vMax = cy + bottom + 2 * SQUARE;
      const kTop = D / (D - (vMin - cy) * sinT); // the far edge is narrowest
      const half = cx / kTop + 2 * SQUARE;
      const uMin = cx - half;
      const uMax = cx + half;

      // Lines are centred on the middle of the section
      rowV = []; rowMajor = []; colU = []; colMajor = [];
      for (let j = Math.ceil((vMin - cy) / SQUARE); j <= Math.floor((vMax - cy) / SQUARE); j++) {
        rowV.push(cy + j * SQUARE);
        rowMajor.push(mod(j, MAJOR_EVERY) === 0);
      }
      for (let i = Math.ceil((uMin - cx) / SQUARE); i <= Math.floor((uMax - cx) / SQUARE); i++) {
        colU.push(cx + i * SQUARE);
        colMajor.push(mod(i, MAJOR_EVERY) === 0);
      }

      const nU = Math.ceil((uMax - uMin) / STEP) + 1;
      const nV = Math.ceil((vMax - vMin) / STEP) + 1;
      us = new Float32Array(nU);
      vs = new Float32Array(nV);
      for (let k = 0; k < nU; k++) us[k] = uMin + k * STEP;
      for (let k = 0; k < nV; k++) vs[k] = vMin + k * STEP;

      const hN = rowV.length * nU;
      const vN = colU.length * nV;
      hFx = new Float32Array(hN); hFy = new Float32Array(hN);
      hOx = new Float32Array(hN); hOy = new Float32Array(hN);
      vFx = new Float32Array(vN); vFy = new Float32Array(vN);
      vOx = new Float32Array(vN); vOy = new Float32Array(vN);

      for (let r = 0; r < rowV.length; r++) {
        for (let k = 0; k < nU; k++) project(us[k], rowV[r], 0, hFx, hFy, r * nU + k);
      }
      for (let c = 0; c < colU.length; c++) {
        for (let k = 0; k < nV; k++) project(colU[c], vs[k], 0, vFx, vFy, c * nV + k);
      }
    }

    /* ---------- Warp ---------- */

    // Moves one mesh point by the well and any ripples
    function displace(u, v, i, fx, fy, ox, oy) {
      let pu = u, pv = v, d = 0, moved = false;

      if (strength > 0.001) {
        const dx = u - wx, dy = v - wy;
        const r2 = dx * dx + dy * dy;
        if (r2 < R2) {
          // Smooth funnel: steep in the middle, exactly flat at WARP_RADIUS
          const q = 1 - r2 / R2;
          const g = ((q * q) / (1 + r2 / C2)) * strength;
          pu = u - dx * WARP_PINCH * g;
          pv = v - dy * WARP_PINCH * g;
          d = WARP_DEPTH * g;
          moved = true;
        }
      }

      for (let n = 0; n < ripples.length; n++) {
        const rp = ripples[n];
        const dx = u - rp.x, dy = v - rp.y;
        const r2 = dx * dx + dy * dy;
        if (r2 > rp.outer2 || r2 < rp.inner2) continue;
        const x = Math.sqrt(r2) - rp.radius;
        d += rp.amp * Math.cos(x * rp.wave) * Math.exp(-(x * x) / rp.band2);
        moved = true;
      }

      if (moved) {
        project(pu, pv, d, ox, oy, i);
      } else {
        ox[i] = fx[i];
        oy[i] = fy[i];
      }
    }

    // Returns true if the sheet is bent anywhere this frame
    function computeMesh() {
      if (strength <= 0.001 && ripples.length === 0) return false;
      const nU = us.length, nV = vs.length;
      for (let r = 0; r < rowV.length; r++) {
        const v = rowV[r], base = r * nU;
        for (let k = 0; k < nU; k++) displace(us[k], v, base + k, hFx, hFy, hOx, hOy);
      }
      for (let c = 0; c < colU.length; c++) {
        const u = colU[c], base = c * nV;
        for (let k = 0; k < nV; k++) displace(u, vs[k], base + k, vFx, vFy, vOx, vOy);
      }
      return true;
    }

    /* ---------- Drawing ---------- */

    function draw() {
      if (!W || !us) return;
      const bent = !still && computeMesh();
      const hx = bent ? hOx : hFx, hy = bent ? hOy : hFy;
      const vx = bent ? vOx : vFx, vy = bent ? vOy : vFy;
      const nU = us.length, nV = vs.length;

      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = LINE_WIDTH;
      ctx.lineJoin = "round";

      // Two passes: normal lines, then the darker 5th lines on top
      for (let pass = 0; pass < 2; pass++) {
        const major = pass === 1;
        ctx.beginPath();
        for (let r = 0; r < rowV.length; r++) {
          if (rowMajor[r] !== major) continue;
          const base = r * nU;
          ctx.moveTo(hx[base], hy[base]);
          for (let k = 1; k < nU; k++) ctx.lineTo(hx[base + k], hy[base + k]);
        }
        for (let c = 0; c < colU.length; c++) {
          if (colMajor[c] !== major) continue;
          const base = c * nV;
          ctx.moveTo(vx[base], vy[base]);
          for (let k = 1; k < nV; k++) ctx.lineTo(vx[base + k], vy[base + k]);
        }
        ctx.strokeStyle = major ? MAJOR_LINE_COLOR : LINE_COLOR;
        ctx.stroke();
      }
    }

    /* ---------- Animation ---------- */

    // A slow wandering path for the idle well (sheet coordinates)
    function wander(t) {
      const a = (t / IDLE_PERIOD) * Math.PI * 2;
      return [
        W * (0.5 + 0.32 * Math.sin(a)),
        H * (0.45 + 0.22 * Math.sin(a * 1.37 + 1.3)),
      ];
    }

    // Advances the well and ripples. Returns "drift" when only the idle
    // drift is moving, true while anything else is still moving, false when
    // everything has settled.
    function update(dt) {
      let tx = wx, ty = wy, ts = 0, rate, mode = "relax";

      if (hover) {
        tx = mouseX; ty = mouseY; ts = 1; mode = "follow";
      } else if (clock < tapUntil) {
        tx = tapX; ty = tapY; ts = 1; mode = "follow";
      } else if (IDLE_DRIFT && clock - lastActive > IDLE_DELAY) {
        const p = wander(clock);
        tx = p[0]; ty = p[1]; ts = IDLE_STRENGTH; mode = "drift";
      }

      const follow = 1 - Math.exp(-FOLLOW_SPEED * dt);
      wx += (tx - wx) * follow;
      wy += (ty - wy) * follow;

      if (mode === "drift") rate = 0.6;              // drift fades in gently
      else rate = ts > strength ? GROW_SPEED : RELAX_SPEED;
      strength += (ts - strength) * (1 - Math.exp(-rate * dt));

      // Ripples
      for (let n = ripples.length - 1; n >= 0; n--) {
        const rp = ripples[n];
        rp.age += dt;
        if (rp.age >= RIPPLE_LIFE) { ripples.splice(n, 1); continue; }
        const f = rp.age / RIPPLE_LIFE;
        rp.radius = RIPPLE_SPEED * rp.age;
        rp.amp = RIPPLE_HEIGHT * (1 - f) * (1 - f) * Math.min(1, rp.age * 12);
        const reach = rp.band * 2;
        rp.outer2 = Math.pow(rp.radius + reach, 2);
        rp.inner2 = rp.radius > reach ? Math.pow(rp.radius - reach, 2) : 0;
      }

      if (ripples.length) return true;
      if (mode === "drift") {
        // Still easing in from where the mouse left: run at full speed
        const settling = Math.abs(ts - strength) > 0.01 || Math.abs(tx - wx) + Math.abs(ty - wy) > 2;
        return settling ? true : "drift";
      }
      const settled = Math.abs(tx - wx) < 0.1 && Math.abs(ty - wy) < 0.1 && Math.abs(ts - strength) < 0.001;
      if (!settled) return true;
      if (mode === "relax") {
        strength = 0;
        // Keep ticking (without drawing) until the idle drift is due
        return IDLE_DRIFT ? "wait" : false;
      }
      return false;
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      clock += dt;

      const state = update(dt);
      if (state === true) {
        idleAcc = 0;
        draw();
      } else if (state === "drift") {
        idleAcc += dt;
        if (idleAcc >= 1 / IDLE_FPS - 0.002) { idleAcc = 0; draw(); }
      } else if (state === false || prevState !== "wait") {
        draw(); // final flat frame
      }
      // "wait" after that: nothing on screen changes, so skip drawing
      prevState = state;

      if (state !== false && !still && visible && !document.hidden) {
        raf = requestAnimationFrame(frame);
      }
    }

    // Starts the loop if it isn't already running
    function schedule() {
      if (raf || still || !visible || document.hidden) return;
      last = performance.now();
      prevState = null;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    /* ---------- Input (on the section; the canvas ignores the pointer) ---------- */

    function sheetPoint(e) {
      const rect = section.getBoundingClientRect();
      return toSheet(e.clientX - rect.left, e.clientY - rect.top, WARP_DEPTH);
    }

    section.addEventListener("pointermove", function (e) {
      if (still || e.pointerType === "touch") return;
      const p = sheetPoint(e);
      mouseX = p[0];
      mouseY = p[1];
      if (!hover) {
        hover = true;
        if (strength < 0.05) { wx = mouseX; wy = mouseY; } // appear under the cursor
      }
      schedule();
    }, { passive: true });

    section.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "touch") return;
      hover = false;
      lastActive = clock;
      schedule();
    }, { passive: true });

    section.addEventListener("pointerdown", function (e) {
      if (still) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const p = sheetPoint(e);

      if (e.pointerType === "touch") {
        tapX = p[0];
        tapY = p[1];
        tapUntil = clock + TAP_HOLD;
        lastActive = tapUntil;
        if (strength < 0.4) { wx = tapX; wy = tapY; }
      }

      if (RIPPLE) {
        if (ripples.length >= MAX_RIPPLES) ripples.shift();
        const band = RIPPLE_WAVELENGTH * 0.6;
        ripples.push({
          x: p[0], y: p[1], age: 0, radius: 0, amp: 0,
          wave: (Math.PI * 2) / RIPPLE_WAVELENGTH,
          band: band, band2: band * band, outer2: 0, inner2: 0,
        });
      }
      schedule();
    }, { passive: true });

    /* ---------- Pausing ---------- */

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) schedule(); else stop();
      }).observe(section);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else schedule();
    });

    function setStill(on) {
      still = on;
      if (still) {
        stop();
        hover = false;
        strength = 0;
        ripples.length = 0;
        draw(); // flat, static grid
      } else {
        schedule();
      }
    }
    if (reducedMotion.addEventListener) {
      reducedMotion.addEventListener("change", function (e) { setStill(e.matches); });
    }

    /* ---------- Go ---------- */

    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(section);
    } else {
      window.addEventListener("resize", resize);
    }
    resize();

    // Drawn successfully: swap the CSS grid for the canvas
    section.classList.add("grid-live");
    schedule();
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }
})();

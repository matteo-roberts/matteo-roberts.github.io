/* ==========================================================================
   main.js: rendering + interactions.
   You shouldn't need to edit this file: content comes from js/content.js.

   Every page's <body> has two attributes this file reads:
     data-page="home|about|blog|post"  which nav link is active
     data-root="./" or "../"           path back to the site root (posts use "../")

   Sections:
     1. Helpers (safe DOM building, no innerHTML)
     2. Icons
     3. Header / nav
     4. Footer
     5. Scroll reveal
     6. Small utilities (dates, motion preference, session flags)
     7. 3D avatar component (shared by the home and about pages)
     8. Sticky note
     9. Home page
     10. About page
     11. Projects page (list view + filters; the 3D spiral is js/spiral.js)
     12. Post pages
     13. Start-up
   ========================================================================== */

(function () {
  "use strict";

  const doc = document;
  const body = doc.body;
  const ROOT = body.dataset.root || "./";
  const PAGE = body.dataset.page || "";

  // Lets CSS know JS is running (used by scroll-reveal styles)
  doc.documentElement.classList.add("js");

  if (typeof SITE === "undefined") {
    console.warn("content.js didn't load: check the <script> tags on this page.");
    return;
  }


  /* ========================================================================
     1. Helpers
     ======================================================================== */

  /**
   * Build an element safely.
   * el("a", { class: "link", href: "/" }, ["Home"])
   * Strings become text nodes, so content can never inject HTML.
   */
  function el(tag, attrs, children) {
    const node = doc.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        const value = attrs[key];
        if (value === null || value === undefined || value === false) return;
        if (key === "class") node.className = value;
        else if (key === "text") node.textContent = value;
        else node.setAttribute(key, value === true ? "" : value);
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined) return;
      node.append(typeof child === "string" ? doc.createTextNode(child) : child);
    });
    return node;
  }

  /** Links that leave the site open in a new tab, safely. */
  function externalLink(attrs, children) {
    return el("a", Object.assign({ target: "_blank", rel: "noopener noreferrer" }, attrs), children);
  }


  /* ========================================================================
     2. Icons (simple line icons, drawn as SVG)
     ======================================================================== */
  const SVG_NS = "http://www.w3.org/2000/svg";

  const ICONS = {
    github: [
      ["path", { d: "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" }],
    ],
    linkedin: [
      ["path", { d: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" }],
      ["rect", { x: "2", y: "9", width: "4", height: "12" }],
      ["circle", { cx: "4", cy: "4", r: "2" }],
    ],
    menu: [
      ["path", { d: "M3 7h18M3 12h18M3 17h18" }],
    ],
    close: [
      ["path", { d: "M6 6l12 12M18 6L6 18" }],
    ],
    // "Things I believe" icons (pick one per belief in content.js)
    compass: [
      ["circle", { cx: "12", cy: "12", r: "9" }],
      ["path", { d: "M15.5 8.5l-2 5-5 2 2-5z" }],
    ],
    chart: [
      ["path", { d: "M3 3v18h18" }],
      ["path", { d: "M7 15l4-4 3 3 5-6" }],
    ],
    book: [
      ["path", { d: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" }],
      ["path", { d: "M4 19V5M8 7h7" }],
    ],
    spark: [
      ["path", { d: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" }],
    ],
  };

  function icon(name) {
    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    (ICONS[name] || []).forEach(function (shape) {
      const part = doc.createElementNS(SVG_NS, shape[0]);
      Object.keys(shape[1]).forEach(function (k) { part.setAttribute(k, shape[1][k]); });
      svg.append(part);
    });
    return svg;
  }


  /* ========================================================================
     3. Header / nav
     ======================================================================== */
  const NAV_LINKS = [
    { page: "home", label: "Home", href: "index.html" },
    { page: "about", label: "About", href: "about.html" },
    { page: "blog", label: "Blog", href: "blog.html" },
  ];

  function renderHeader() {
    const skip = el("a", { class: "skip-link", href: "#main", text: "Skip to content" });

    const brand = el("a", { class: "nav__brand", href: ROOT + "index.html" }, [
      // WebP logo, with a JPG fallback for browsers without WebP.
      // width/height are the file's real pixels: CSS sets the displayed height
      // and the width follows automatically, so the proportions never change.
      el("picture", { class: "nav__logo" }, [
        el("source", { srcset: ROOT + "images/logo.webp", type: "image/webp" }),
        el("img", { src: ROOT + "images/logo.jpg", alt: "", width: "1280", height: "1250", decoding: "async" }),
      ]),
      el("span", { text: SITE.name }),
    ]);

    // "Currently" pill (CSS hides it on small screens)
    let pill = null;
    if (SITE.currently) {
      const c = SITE.currently;
      pill = el("div", { class: "now-pill" }, [
        el("span", { class: "now-pill__emoji", "aria-hidden": "true", text: c.emoji }),
        el("span", { class: "now-pill__text" }, [
          el("span", { class: "now-pill__title", text: c.label + ": " + c.title }),
          el("span", { class: "now-pill__detail", text: c.detail }),
        ]),
      ]);
    }

    // Links (a slide-down panel on mobile, a row on desktop)
    const list = el("ul", { class: "nav__links", id: "nav-menu" },
      NAV_LINKS.map(function (link) {
        const isCurrent = link.page === PAGE || (PAGE === "post" && link.page === "blog");
        return el("li", null, [
          el("a", {
            class: "nav__link",
            href: ROOT + link.href,
            "aria-current": isCurrent ? "page" : null,
            text: link.label,
          }),
        ]);
      })
    );

    const toggleLabel = el("span", { text: "Menu" });
    const toggle = el("button", {
      class: "nav__toggle",
      type: "button",
      "aria-expanded": "false",
      "aria-controls": "nav-menu",
    }, [icon("menu"), toggleLabel]);

    function setMenu(open) {
      toggle.setAttribute("aria-expanded", String(open));
      list.classList.toggle("is-open", open);
      toggle.replaceChild(icon(open ? "close" : "menu"), toggle.firstChild);
      toggleLabel.textContent = open ? "Close" : "Menu";
    }

    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Close with Escape, and return focus to the button
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && list.classList.contains("is-open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    // Close when a link is chosen or the screen grows past mobile size
    list.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    window.matchMedia("(min-width: 48rem)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });

    const nav = el("nav", { class: "nav container", "aria-label": "Main" }, [brand, pill, toggle, list]);
    // No id="top" here: the header is sticky, so it is always on screen and a
    // "#top" link pointing at it would never scroll. With no element called
    // "top", browsers send "#top" to the top of the page.
    const header = el("header", { class: "site-header" }, [nav]);

    // Thin border under the header once the page has scrolled
    const onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    body.prepend(skip, header);
  }


  /* ========================================================================
     4. Footer
     ======================================================================== */
  function renderFooter() {
    const social = SITE.social || {};
    const links = [];
    if (social.linkedin) {
      links.push(externalLink({ class: "icon-link", href: social.linkedin, "aria-label": "LinkedIn" }, [icon("linkedin")]));
    }
    if (social.github) {
      links.push(externalLink({ class: "icon-link", href: social.github, "aria-label": "GitHub" }, [icon("github")]));
    }

    const footer = el("footer", { class: "site-footer" }, [
      el("div", { class: "footer container" }, [
        el("p", { text: "© " + SITE.name + " " + new Date().getFullYear() }),
        el("div", { class: "footer__social" }, links),
        el("a", { class: "footer__top link", href: "#top", text: "Back to top ↑" }),
      ]),
    ]);

    body.append(footer);
  }


  /* ========================================================================
     5. Scroll reveal: fade-and-rise as elements enter the viewport
     ======================================================================== */
  function initReveal() {
    const items = doc.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (item) { item.classList.add("is-visible"); });
      return;
    }
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (item) { observer.observe(item); });
  }


  /* ========================================================================
     6. Small utilities
     ======================================================================== */
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /** "2026-12-03" -> a local Date (avoids the UTC off-by-one-day trap). */
  function parseDate(iso) {
    const p = String(iso).split("-").map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }

  /** Date -> "Thu 3 Dec" */
  function shortDate(date) {
    return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  }

  /** sessionStorage can throw (private mode, blocked storage), so wrap it. */
  function sessionFlag(key, setValue) {
    try {
      if (setValue) {
        window.sessionStorage.setItem(key, "1");
        return true;
      }
      return window.sessionStorage.getItem(key) === "1";
    } catch (err) {
      return false;
    }
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }


  /* ========================================================================
     7. 3D avatar component

     HTML needed on the page (the still image is the loading placeholder
     and the fallback):
       <div class="avatar" data-avatar>
         <img class="avatar__still" src="images/avatar.png" alt="...">
       </div>

     createAvatar(mount, behaviour) adds Google's <model-viewer> on top.
     Only `behaviour` differs between pages:
       label     text for the keyboard button, e.g. "Wave hello"
       start(a)  called once the model has loaded: choose the first animation
       onIdle(a) optional: called whenever the idle loop starts or resumes
       activate(a) called when the avatar is clicked, tapped or the button pressed

     The avatar object `a` passed to those functions has:
       a.loop(name)           loop an animation
       a.playOnce(name)       play once, then crossfade back to the idle loop
       a.after(ms, fn)        timer that is cancelled automatically whenever
                              the animation changes or the avatar is paused

     The 3D model is skipped entirely (still image only) when the visitor
     prefers reduced motion, or when WebGL / custom elements aren't available.
     If the model fails to load, the still image simply stays.
     ======================================================================== */
  const MODEL_VIEWER_SRC = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.4.0/model-viewer.min.js";

  const ANIM = {
    idle: "Idle_4",
    wave: "Wave_One_Hand",
    punch: "Boxing_Guard_Prep_Straight_Punch",
  };

  // Camera: front-on, full body. Worked out from the model's skeleton so the
  // whole body (including the punch, which reaches 0.78 m forward) stays in
  // frame with the 2:3 box set in styles.css. Drag rotation is limited to
  // ±30° and springs back to the front.
  const CAMERA = {
    radius: "3.73m",
    target: "0m 0.84m 0m",
    fov: "30deg",
    maxTurn: 30,
  };
  const CROSSFADE_MS = 500;

  let modelViewerRequested = false;
  function loadModelViewer() {
    if (modelViewerRequested || window.customElements.get("model-viewer")) return;
    modelViewerRequested = true;
    doc.head.append(el("script", { type: "module", src: MODEL_VIEWER_SRC }));
  }

  function supportsWebGL() {
    try {
      const canvas = doc.createElement("canvas");
      return !!(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch (err) {
      return false;
    }
  }

  function createAvatar(mount, behaviour) {
    if (!mount) return null;
    if (reducedMotion.matches || !("customElements" in window) || !supportsWebGL()) return null;

    const orbit = function (theta) { return theta + " 90deg " + CAMERA.radius; };

    const viewer = el("model-viewer", {
      class: "avatar__model",
      src: ROOT + "images/avatar.glb",
      alt: mount.querySelector(".avatar__still") ? mount.querySelector(".avatar__still").alt : "3D avatar",
      "camera-controls": true,
      "disable-zoom": true,
      "disable-pan": true,
      "disable-tap": true,
      "touch-action": "pan-y",
      "interaction-prompt": "none",
      "camera-orbit": orbit("0deg"),
      "min-camera-orbit": orbit("-" + CAMERA.maxTurn + "deg"),
      "max-camera-orbit": orbit(CAMERA.maxTurn + "deg"),
      "camera-target": CAMERA.target,
      "field-of-view": CAMERA.fov,
      "min-field-of-view": CAMERA.fov,
      "max-field-of-view": CAMERA.fov,
      "shadow-intensity": "1",
      "shadow-softness": "1",
      "environment-image": "neutral",
      "animation-crossfade-duration": String(CROSSFADE_MS),
      loading: "eager",
    }, [
      // An empty element in the progress-bar slot hides the loading bar
      el("div", { slot: "progress-bar" }),
    ]);

    // Keyboard / screen-reader control. It covers the avatar but lets mouse
    // and touch pass straight through to the model (pointer-events: none).
    const button = el("button", {
      class: "avatar__action",
      type: "button",
      "aria-label": behaviour.label,
      hidden: true,
    }, [el("span", { class: "avatar__hint", "aria-hidden": "true", text: behaviour.label })]);

    mount.append(viewer, button);
    loadModelViewer();

    // ---- Animation state ----
    let loaded = false;
    let inView = true;
    let running = false;
    let current = { name: ANIM.idle, once: false };
    let calmAt = 0;       // replays are ignored until the last crossfade has settled
    let timer = null;

    function clearTimer() {
      if (timer) window.clearTimeout(timer);
      timer = null;
    }

    function apply() {
      viewer.animationName = current.name;
      viewer.play({ repetitions: current.once ? 1 : Infinity });
    }

    const avatar = {
      loop: function (name) {
        clearTimer();
        current = { name: name, once: false };
        calmAt = performance.now() + CROSSFADE_MS + 50;
        if (running) {
          apply();
          if (behaviour.onIdle && name === ANIM.idle) behaviour.onIdle(avatar);
        }
      },
      playOnce: function (name) {
        if (!loaded || current.once || performance.now() < calmAt) return false;
        clearTimer();
        // A finished one-shot animation stays parked on its last frame.
        // Detaching it resets it to frame 0 so it plays fully again. It has
        // already faded out by now, so this causes no visible jump.
        if (viewer.animationName !== name) viewer.detachAnimation(name, { fade: false });
        current = { name: name, once: true };
        if (running) apply();
        return true;
      },
      after: function (ms, fn) {
        clearTimer();
        timer = window.setTimeout(function () {
          timer = null;
          if (running) fn();
        }, ms);
      },
    };

    // Play only while the avatar is on screen and the tab is visible
    function sync() {
      const shouldRun = loaded && inView && !doc.hidden;
      if (shouldRun === running) return;
      running = shouldRun;
      if (running) {
        apply();
        if (!current.once && behaviour.onIdle && current.name === ANIM.idle) behaviour.onIdle(avatar);
      } else {
        clearTimer();
        viewer.pause();
      }
    }

    viewer.addEventListener("finished", function () {
      if (current.once) avatar.loop(ANIM.idle);
    });

    viewer.addEventListener("load", function () {
      loaded = true;
      // The model's inner element is focusable for camera keys; the button
      // below is the keyboard control instead, so take it out of the tab order.
      const inner = viewer.shadowRoot && viewer.shadowRoot.querySelector(".userInput");
      if (inner) inner.setAttribute("tabindex", "-1");

      behaviour.start(avatar);
      sync();
      // Wait two frames so the first animated pose is drawn before fading in
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          mount.classList.add("is-3d");
          button.hidden = false;
        });
      });
    });

    viewer.addEventListener("error", destroy);

    // Click / tap (but not the end of a drag-to-rotate)
    let downAt = null;
    viewer.addEventListener("pointerdown", function (e) {
      downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    viewer.addEventListener("pointerup", function (e) {
      if (!downAt || !loaded) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      const quick = performance.now() - downAt.t < 600;
      downAt = null;
      if (moved < 8 && quick) behaviour.activate(avatar);
    });
    button.addEventListener("click", function () {
      if (loaded) behaviour.activate(avatar);
    });

    // After a drag, glide back to the front-on view. The orbit string
    // alternates between "0deg" and "0rad" (same angle) so the change registers.
    let springTimer = null;
    let useRad = false;
    viewer.addEventListener("camera-change", function (e) {
      if (!e.detail || e.detail.source !== "user-interaction") return;
      window.clearTimeout(springTimer);
      springTimer = window.setTimeout(function () {
        useRad = !useRad;
        viewer.cameraOrbit = orbit(useRad ? "0rad" : "0deg");
      }, 1800);
    });

    // Pause when scrolled out of view or the tab is hidden
    let observer = null;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        sync();
      });
      observer.observe(mount);
    }
    doc.addEventListener("visibilitychange", sync);

    // If the visitor switches reduced motion on, fall back to the still
    function onMotionChange(e) {
      if (e.matches) destroy();
    }
    reducedMotion.addEventListener("change", onMotionChange);

    function destroy() {
      clearTimer();
      window.clearTimeout(springTimer);
      if (observer) observer.disconnect();
      doc.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", onMotionChange);
      mount.classList.remove("is-3d");
      viewer.remove();
      button.remove();
      loaded = running = false;
    }

    return avatar;
  }


  /* ========================================================================
     8. Sticky note: a button that flips to show a second fact
     ======================================================================== */
  function renderStickyNote(mount, note, colour) {
    if (!mount || !note) return;
    const front = el("span", { class: "note__face note__face--front hand", text: note.front });
    const back = el("span", { class: "note__face note__face--back hand", text: note.back, "aria-hidden": "true" });
    const status = el("span", { class: "visually-hidden", "aria-live": "polite" });
    const button = el("button", {
      class: "note note--" + (colour || "yellow"),
      type: "button",
      "aria-pressed": "false",
    }, [
      el("span", { class: "note__inner" }, [front, back]),
      el("span", { class: "visually-hidden", text: " (sticky note: press to flip)" }),
    ]);

    button.addEventListener("click", function () {
      const flipped = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(flipped));
      front.setAttribute("aria-hidden", String(flipped));
      back.setAttribute("aria-hidden", String(!flipped));
      status.textContent = flipped ? note.back : note.front;
    });

    mount.append(button, status);
  }


  /* ========================================================================
     9. Home page
     ======================================================================== */
  const GROWTH = { 1: "Just planted", 2: "Getting serious", 3: "Expert" };
  const LATELY_PAGE = 6;

  function slot(name) {
    return doc.querySelector('[data-slot="' + name + '"]');
  }

  function fillText(name, text) {
    const node = slot(name);
    if (node && text) node.textContent = text;
  }

  function renderHero() {
    const hero = SITE.hero || {};
    fillText("hero-status", hero.status);
    fillText("hero-headline", hero.headline);
    fillText("hero-bio", hero.bio);
    fillText("hero-bio-light", hero.bioLight);

    const statsList = slot("stats");
    if (statsList && SITE.stats) {
      SITE.stats.forEach(function (stat) {
        statsList.append(el("li", { class: "stats__item" }, [
          el("span", { class: "stats__value", text: stat.value }),
          el("span", { class: "stats__label", text: stat.label }),
        ]));
      });
    }
    fillText("stats-date", SITE.statsDate || shortDate(new Date()));

    renderStickyNote(slot("sticky-note"), SITE.stickyNote, "yellow");
  }

  function initHomeAvatar() {
    createAvatar(doc.querySelector("[data-avatar]"), {
      label: "Wave hello",
      start: function (a) {
        // Wave once on the first visit of the session, then idle
        if (sessionFlag("avatarWaved")) {
          a.loop(ANIM.idle);
        } else {
          sessionFlag("avatarWaved", true);
          a.playOnce(ANIM.wave);
        }
      },
      activate: function (a) {
        a.playOnce(ANIM.wave);
      },
    });
  }

  function renderLately() {
    const list = slot("lately");
    const olderBtn = doc.querySelector("[data-older]");
    if (!list || !SITE.lately) return;

    const items = SITE.lately.slice().sort(function (a, b) {
      return parseDate(b.date) - parseDate(a.date);
    });
    let shown = 0;

    function showMore() {
      const next = items.slice(shown, shown + LATELY_PAGE);
      let firstNewLink = null;

      next.forEach(function (item) {
        const label = shortDate(parseDate(item.date));
        // Join the previous date group if it's the same day
        let group = list.lastElementChild;
        if (!group || group.dataset.date !== item.date) {
          group = el("li", { class: "lately__group", "data-date": item.date }, [
            el("p", { class: "lately__date", text: label }),
            el("ul", { class: "lately__items" }),
          ]);
          list.append(group);
        }

        const thumb = item.image
          ? el("img", { class: "lately__thumb", src: ROOT + item.image, alt: "", width: "44", height: "44", loading: "lazy" })
          : el("span", { class: "lately__thumb", "aria-hidden": "true", text: item.emoji || "•" });

        const meta = [item.type, item.author].filter(Boolean).join(" · ") + (item.topic ? " (" + item.topic + ")" : "");
        // No real URL ("" or "#") → plain text, not a link back to this site.
        // tabindex -1 keeps it focusable for the "older" button's focus handoff.
        const hasUrl = item.url && item.url !== "#";
        const link = hasUrl
          ? externalLink({ class: "lately__title link", href: item.url, text: item.title })
          : el("span", { class: "lately__title", tabindex: "-1", text: item.title });
        if (!firstNewLink) firstNewLink = link;

        group.querySelector(".lately__items").append(el("li", { class: "lately__item" }, [
          thumb,
          el("div", null, [link, el("p", { class: "lately__meta", text: meta })]),
        ]));
      });

      shown += next.length;
      if (olderBtn) olderBtn.hidden = shown >= items.length;
      return firstNewLink;
    }

    showMore();
    if (olderBtn) {
      olderBtn.addEventListener("click", function () {
        const first = showMore();
        if (first) first.focus();   // keyboard users land on the first new item
      });
    }
  }

  function renderExploring() {
    const list = slot("exploring");
    if (!list || !SITE.exploring) return;
    SITE.exploring.forEach(function (item) {
      list.append(el("li", { class: "chip" }, [
        el("span", { class: "chip__topic display", text: item.topic }),
        el("span", { class: "chip__level", text: GROWTH[item.level] || GROWTH[1] }),
      ]));
    });
    // The stars and the bubbles share one animation loop, which pauses
    // when the band is off screen or the tab is hidden
    const sky = list.closest("[data-sky]");
    const loop = createFrameLoop(sky || list);
    if (sky) initStars(sky, loop);
    initDrift(list, loop);
  }


  /* ------------------------------------------------------------------------
     One shared requestAnimationFrame loop.
     Tasks are called as task(now, dt) every frame. The loop only runs
     while it has tasks, its target is on screen and the tab is visible.
     ------------------------------------------------------------------------ */
  function createFrameLoop(target) {
    const tasks = [];
    let rafId = 0;
    let last = 0;
    let inView = !("IntersectionObserver" in window);

    function frame(now) {
      rafId = window.requestAnimationFrame(frame);
      const dt = Math.max(0, Math.min((now - last) / 1000, 1 / 30));
      last = now;
      tasks.slice().forEach(function (task) { task(now, dt); });
    }

    function sync() {
      const shouldRun = tasks.length > 0 && inView && !doc.hidden;
      if (shouldRun && !rafId) {
        last = performance.now();
        rafId = window.requestAnimationFrame(frame);
      } else if (!shouldRun && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        sync();
      }).observe(target);
    }
    doc.addEventListener("visibilitychange", sync);

    return {
      add: function (task) { if (tasks.indexOf(task) < 0) tasks.push(task); sync(); },
      remove: function (task) { const i = tasks.indexOf(task); if (i >= 0) tasks.splice(i, 1); sync(); },
      isRunning: function () { return rafId !== 0; },
    };
  }


  /* ------------------------------------------------------------------------
     Night-sky stars behind "What I'm exploring"
       - a few hundred tiny dots, random on every load, redrawn on resize
       - most are drawn once onto an offscreen layer; a handful twinkle
       - a rare shooting star every 10 to 20 seconds
       - canvas resolution capped on high-DPI screens (smooth on phones)
       - reduced motion: static stars, no twinkle, no shooting stars
     ------------------------------------------------------------------------ */
  const STARS = {
    maxDpr: 1.5,
    areaPerStar: 2600,             // px² of sky per star
    minCount: 120,
    maxCount: 420,
    twinklers: 14,
    shootEvery: [10000, 20000],    // ms between shooting stars
  };

  function initStars(sky, loop) {
    const canvas = sky.querySelector(".sky__stars");
    const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    if (!ctx) return;
    const layer = doc.createElement("canvas");
    const lctx = layer.getContext("2d");

    let w = 0, h = 0, dpr = 1;
    let twinklers = [];
    let shooting = null;
    let nextShoot = 0;
    let lastNow = 0;
    let animating = false;

    function rand(min, max) { return min + Math.random() * (max - min); }

    function dot(c, x, y, r, a) {
      c.globalAlpha = a;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }

    function build() {
      w = sky.clientWidth;
      h = sky.clientHeight;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, STARS.maxDpr);
      canvas.width = layer.width = Math.round(w * dpr);
      canvas.height = layer.height = Math.round(h * dpr);

      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.clearRect(0, 0, w, h);
      lctx.fillStyle = "#ffffff";

      const count = Math.round(Math.min(STARS.maxCount, Math.max(STARS.minCount, (w * h) / STARS.areaPerStar)));
      twinklers = [];
      for (let i = 0; i < count; i++) {
        const big = Math.random() < 0.1;
        const star = {
          x: rand(0, w),
          y: rand(0, h),
          r: big ? rand(0.9, 1.5) : rand(0.3, 0.9),
          a: big ? rand(0.6, 0.95) : rand(0.2, 0.7),
          speed: rand(0.6, 1.6),
          phase: rand(0, Math.PI * 2),
        };
        if (twinklers.length < STARS.twinklers && star.r > 0.6 && Math.random() < 0.12) twinklers.push(star);
        else dot(lctx, star.x, star.y, star.r, star.a);
      }
      lctx.globalAlpha = 1;
      shooting = null;
      draw(performance.now());
    }

    function draw(now) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#ffffff";

      const t = now / 1000;
      twinklers.forEach(function (s) {
        const k = animating ? 0.55 + 0.45 * Math.sin(t * s.speed + s.phase) : 0.85;
        dot(ctx, s.x, s.y, s.r * 2.6, s.a * k * 0.12);   // soft glow
        dot(ctx, s.x, s.y, s.r * (0.85 + 0.3 * k), s.a * k);
      });

      if (shooting) drawShooting(now);
      ctx.globalAlpha = 1;
    }

    function spawnShooting(now) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const angle = rand(18, 35) * Math.PI / 180;
      shooting = {
        x: dir > 0 ? rand(0.1, 0.6) * w : rand(0.4, 0.9) * w,
        y: rand(0.05, 0.4) * h,
        dx: Math.cos(angle) * dir,
        dy: Math.sin(angle),
        dist: Math.min(rand(0.25, 0.4) * w, 480),
        len: rand(70, 130),
        start: now,
        dur: rand(700, 1000),
      };
    }

    function drawShooting(now) {
      const s = shooting;
      const p = (now - s.start) / s.dur;
      if (p >= 1) {
        shooting = null;
        nextShoot = now + rand(STARS.shootEvery[0], STARS.shootEvery[1]);
        return;
      }
      const ease = 1 - Math.pow(1 - p, 2);
      const hx = s.x + s.dx * s.dist * ease, hy = s.y + s.dy * s.dist * ease;
      const tail = s.len * Math.min(1, p * 3);
      const tx = hx - s.dx * tail, ty = hy - s.dy * tail;
      const fade = Math.sin(Math.PI * p);
      const grad = ctx.createLinearGradient(hx, hy, tx, ty);
      grad.addColorStop(0, "rgba(255,255,255," + (0.85 * fade).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }

    function tick(now) {
      // Coming back after a pause: don't fire a shooting star straight away
      if (now - lastNow > 500) {
        shooting = null;
        if (nextShoot < now) nextShoot = now + rand(STARS.shootEvery[0] / 2, STARS.shootEvery[1] / 2);
      }
      lastNow = now;
      if (!shooting && now >= nextShoot) spawnShooting(now);
      draw(now);
    }

    function setMotion() {
      animating = !reducedMotion.matches;
      if (animating) {
        lastNow = 0;
        nextShoot = performance.now() + rand(STARS.shootEvery[0], STARS.shootEvery[1]);
        loop.add(tick);
      } else {
        loop.remove(tick);
        shooting = null;
        draw(performance.now());
      }
    }

    // Redraw on resize (at most once a frame, and only if the size changed)
    let queued = false;
    new ResizeObserver(function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        if (sky.clientWidth !== w || sky.clientHeight !== h) build();
      });
    }).observe(sky);

    build();
    setMotion();
    reducedMotion.addEventListener("change", setMotion);
  }


  /* ------------------------------------------------------------------------
     Drifting "What I'm exploring" bubbles

     The chips start as a normal wrapped row (the reduced-motion / no-JS
     layout). Unless reduced motion is on, they are then lifted out into a
     taller area and drift like things floating in water:
       - one requestAnimationFrame loop moves every bubble, transform only
       - soft bounces off the edges and off each other (never overlapping)
       - a slow wander in direction, plus a tiny bob and tilt
       - hover / keyboard focus pauses a bubble and lifts it slightly
       - mouse/pen can drag a bubble (touch is left alone so the page scrolls)
       - shares one frame loop with the stars, paused off screen / tab hidden
     DOM order (and so tab and reading order) never changes.
     ------------------------------------------------------------------------ */
  const DRIFT = {
    gap: 10,             // px kept clear between bubbles (covers bob + tilt)
    maxTilt: 2,          // degrees
    bob: 3,              // px
    hoverScale: 1.06,
    desktop: { minSpeed: 10, maxSpeed: 20, minHeight: 360, density: 0.26 },
    mobile: { minSpeed: 5, maxSpeed: 10, minHeight: 300, density: 0.4 },
  };

  function initDrift(list, loop) {
    let stop = null;
    if (!reducedMotion.matches) stop = startDrift(list, loop);
    reducedMotion.addEventListener("change", function (e) {
      if (e.matches && stop) { stop(); stop = null; }
      else if (!e.matches && !stop) stop = startDrift(list, loop);
    });
  }

  function startDrift(list, loop) {
    const chips = Array.prototype.slice.call(list.children);
    if (!chips.length) return null;

    const small = window.matchMedia("(max-width: 47.99rem)");
    let cfg = small.matches ? DRIFT.mobile : DRIFT.desktop;
    let width = 0;
    let height = 0;
    let bubbles = [];
    let dragging = null;
    let ready = false;

    list.classList.add("chips--drift");
    chips.forEach(function (chip) { chip.setAttribute("tabindex", "0"); });

    function rand(min, max) { return min + Math.random() * (max - min); }

    function overlaps(a, b) {
      return a.x < b.x + b.w + DRIFT.gap && b.x < a.x + a.w + DRIFT.gap &&
             a.y < b.y + b.h + DRIFT.gap && b.y < a.y + a.h + DRIFT.gap;
    }

    // Size the area from the chips' total size so there's always room to move
    function sizeArea() {
      width = list.clientWidth;
      const total = bubbles.reduce(function (sum, b) {
        return sum + (b.w + DRIFT.gap) * (b.h + DRIFT.gap);
      }, 0);
      height = Math.max(cfg.minHeight, Math.ceil(total / cfg.density / Math.max(width, 1)));
      list.style.height = height + "px";
    }

    // Random non-overlapping spots; falls back to a simple wrapped layout
    function place() {
      let ok = true;
      const m = DRIFT.bob + 2;
      bubbles.forEach(function (b, i) {
        let tries = 0;
        do {
          b.x = rand(m, Math.max(width - b.w - m, m));
          b.y = rand(m, Math.max(height - b.h - m, m));
          tries++;
        } while (tries < 200 && bubbles.slice(0, i).some(function (o) { return overlaps(b, o); }));
        if (tries >= 200) ok = false;
      });
      if (ok) return;
      let x = m, y = m, rowH = 0;
      bubbles.forEach(function (b) {
        if (x + b.w > width - m) { x = m; y += rowH + DRIFT.gap; rowH = 0; }
        b.x = x; b.y = y; x += b.w + DRIFT.gap; rowH = Math.max(rowH, b.h);
      });
    }

    function measure() {
      bubbles.forEach(function (b) {
        b.w = b.el.offsetWidth;
        b.h = b.el.offsetHeight;
      });
    }

    function setup() {
      bubbles = chips.map(function (chip) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(cfg.minSpeed, cfg.maxSpeed);
        return {
          el: chip, x: 0, y: 0, w: 0, h: 0,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          speed: speed,
          held: 0,            // >0 while hovered / focused / dragged
          scale: 1,
          phase: rand(0, Math.PI * 2),
          wobble: rand(0.5, 0.9),    // bob / tilt speed (radians per second)
          wander: rand(0.05, 0.12),  // how quickly its heading drifts
        };
      });
      measure();
      sizeArea();
      place();
      ready = true;
      render(performance.now());
    }

    function render(now) {
      const t = now / 1000;
      bubbles.forEach(function (b) {
        const still = b.held > 0;
        const bob = still ? 0 : Math.sin(t * b.wobble + b.phase) * DRIFT.bob;
        const tilt = still ? 0 : Math.sin(t * b.wobble * 0.7 + b.phase * 1.3) * DRIFT.maxTilt;
        b.el.style.transform = "translate3d(" + b.x.toFixed(2) + "px," + (b.y + bob).toFixed(2) + "px,0) rotate(" +
          tilt.toFixed(2) + "deg) scale(" + b.scale.toFixed(3) + ")";
      });
    }

    // Push two overlapping bubbles apart along the shallower axis and
    // swap their velocities on that axis (a soft, equal-mass bounce).
    // Held bubbles don't move; whoever is free gets pushed instead.
    function resolve(a, b) {
      if (!overlaps(a, b)) return;
      const dx = (a.x + a.w / 2) - (b.x + b.w / 2);
      const dy = (a.y + a.h / 2) - (b.y + b.h / 2);
      const px = (a.w + b.w) / 2 + DRIFT.gap - Math.abs(dx);
      const py = (a.h + b.h) / 2 + DRIFT.gap - Math.abs(dy);
      const aFree = !a.held, bFree = !b.held;
      if (!aFree && !bFree) return;
      const share = aFree && bFree ? 0.5 : 1;

      // Use the shallower axis, unless a lone free bubble would be pushed
      // into an edge that way (it would get stuck): then slide it the other way.
      let useX = px < py;
      if (aFree !== bFree) {
        const f = aFree ? a : b;
        const s = aFree ? 1 : -1;
        const blockedX = (dx * s >= 0) ? f.x + px > width - f.w : f.x - px < 0;
        const blockedY = (dy * s >= 0) ? f.y + py > height - f.h : f.y - py < 0;
        if (useX && blockedX && !blockedY) useX = false;
        else if (!useX && blockedY && !blockedX) useX = true;
      }

      if (useX) {
        const sx = dx >= 0 ? 1 : -1;
        if (aFree) a.x += sx * px * share;
        if (bFree) b.x -= sx * px * share;
        if (aFree && bFree && (a.vx - b.vx) * sx < 0) { const v = a.vx; a.vx = b.vx * 0.9; b.vx = v * 0.9; }
        else if (aFree && a.vx * sx < 0) a.vx = -a.vx * 0.9;
        else if (bFree && b.vx * sx > 0) b.vx = -b.vx * 0.9;
      } else {
        const sy = dy >= 0 ? 1 : -1;
        if (aFree) a.y += sy * py * share;
        if (bFree) b.y -= sy * py * share;
        if (aFree && bFree && (a.vy - b.vy) * sy < 0) { const v = a.vy; a.vy = b.vy * 0.9; b.vy = v * 0.9; }
        else if (aFree && a.vy * sy < 0) a.vy = -a.vy * 0.9;
        else if (bFree && b.vy * sy > 0) b.vy = -b.vy * 0.9;
      }
    }

    // Keep inside the area (with a small margin so the bob and tilt never
    // poke out); bounce softly off the edges
    function contain(b) {
      const m = DRIFT.bob + 2;
      const maxX = Math.max(width - b.w - m, m), maxY = Math.max(height - b.h - m, m);
      if (b.x < m) { b.x = m; b.vx = Math.abs(b.vx); }
      else if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx); }
      if (b.y < m) { b.y = m; b.vy = Math.abs(b.vy); }
      else if (b.y > maxY) { b.y = maxY; b.vy = -Math.abs(b.vy); }
    }

    // Called every frame by the shared loop (see createFrameLoop)
    function step(now, dt) {
      const t = now / 1000;

      bubbles.forEach(function (b) {
        b.scale += ((b.held ? DRIFT.hoverScale : 1) - b.scale) * Math.min(dt * 10, 1);
        if (b.held) return;
        // Slowly turn the heading, and ease back to this bubble's own speed
        const turn = Math.sin(t * b.wander * 2 + b.phase) * b.wander * dt;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        const vx = b.vx * cos - b.vy * sin, vy = b.vx * sin + b.vy * cos;
        const current = Math.hypot(vx, vy) || 1;
        const k = 1 + (b.speed / current - 1) * Math.min(dt * 0.8, 1);
        b.vx = vx * k; b.vy = vy * k;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      });

      // A few passes so crowded spots settle without overlaps
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < bubbles.length; i++) {
          for (let j = i + 1; j < bubbles.length; j++) resolve(bubbles[i], bubbles[j]);
        }
        bubbles.forEach(contain);
      }
      render(now);
    }

    // ---- Hover, focus and drag ----
    function bubbleFor(chip) {
      return bubbles.find(function (b) { return b.el === chip; });
    }

    function hold(chip, on) {
      const b = bubbleFor(chip);
      if (!b) return;
      b.held = Math.max(0, b.held + (on ? 1 : -1));
      chip.classList.toggle("is-held", b.held > 0);
      if (!loop.isRunning()) render(performance.now());
    }

    const listeners = [];
    function listen(target, type, fn) {
      target.addEventListener(type, fn);
      listeners.push([target, type, fn]);
    }

    chips.forEach(function (chip) {
      listen(chip, "pointerenter", function (e) { if (e.pointerType !== "touch") hold(chip, true); });
      listen(chip, "pointerleave", function (e) { if (e.pointerType !== "touch") hold(chip, false); });
      listen(chip, "focus", function () { hold(chip, true); });
      listen(chip, "blur", function () { hold(chip, false); });

      listen(chip, "pointerdown", function (e) {
        if (e.pointerType === "touch" || e.button !== 0) return;
        const b = bubbleFor(chip);
        if (!b) return;
        e.preventDefault();
        chip.setPointerCapture(e.pointerId);
        dragging = { b: b, dx: e.clientX - b.x, dy: e.clientY - b.y };
        b.held++;
        chip.classList.add("is-dragging");
      });
      listen(chip, "pointermove", function (e) {
        if (!dragging || dragging.b.el !== chip) return;
        const b = dragging.b;
        b.x = e.clientX - dragging.dx;
        b.y = e.clientY - dragging.dy;
        contain(b);
        // Let free neighbours get out of the way; if one is stuck against
        // an edge, the dragged bubble stops instead of covering it.
        bubbles.forEach(function (o) {
          if (o === b) return;
          resolve(b, o);
          contain(o);
          if (overlaps(b, o)) {
            const hb = b.held, ho = o.held;
            b.held = 0; o.held = 1;          // move only the dragged bubble back
            resolve(b, o);
            b.held = hb; o.held = ho;
            contain(b);
          }
        });
        if (!loop.isRunning()) render(performance.now());
      });
      function endDrag(e) {
        if (!dragging || dragging.b.el !== chip) return;
        if (chip.hasPointerCapture(e.pointerId)) chip.releasePointerCapture(e.pointerId);
        dragging.b.held = Math.max(0, dragging.b.held - 1);
        chip.classList.remove("is-dragging");
        dragging = null;
      }
      listen(chip, "pointerup", endDrag);
      listen(chip, "pointercancel", endDrag);
    });

    // ---- Resize: rescale positions to the new width ----
    let lastWidth = 0;
    const resizer = new ResizeObserver(function () {
      if (!ready) return;
      const w = list.clientWidth;
      if (w === lastWidth) return;
      const ratio = lastWidth ? w / lastWidth : 1;
      lastWidth = w;
      cfg = small.matches ? DRIFT.mobile : DRIFT.desktop;
      bubbles.forEach(function (b) {
        const speed = rand(cfg.minSpeed, cfg.maxSpeed), k = speed / (Math.hypot(b.vx, b.vy) || 1);
        b.speed = speed; b.vx *= k; b.vy *= k;
        b.x *= ratio;
      });
      measure();
      sizeArea();
      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < bubbles.length; i++) {
          for (let j = i + 1; j < bubbles.length; j++) resolve(bubbles[i], bubbles[j]);
        }
        bubbles.forEach(contain);
      }
      render(performance.now());
    });

    // Measure once the pixel font has loaded (it changes the chips' widths)
    const fontsReady = doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve();
    let cancelled = false;
    fontsReady.then(function () {
      if (cancelled) return;
      setup();
      lastWidth = list.clientWidth;
      resizer.observe(list);
      loop.add(step);     // paused off screen / hidden tab by the loop itself
    });

    // Undo everything: back to the static wrapped row
    return function stopDrift() {
      cancelled = true;
      ready = false;
      loop.remove(step);
      resizer.disconnect();
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); });
      list.classList.remove("chips--drift");
      list.style.height = "";
      chips.forEach(function (chip) {
        chip.removeAttribute("tabindex");
        chip.style.transform = "";
        chip.classList.remove("is-held", "is-dragging");
      });
    };
  }

  /** Posts, newest first */
  function sortedPosts() {
    return (SITE.posts || []).slice().sort(function (a, b) {
      return parseDate(b.date) - parseDate(a.date);
    });
  }

  function renderProjects() {
    const list = slot("projects");
    if (!list) return;
    sortedPosts().slice(0, 3).forEach(function (post) {
      list.append(el("li", null, [
        el("a", { class: "project", href: ROOT + "posts/" + post.slug + ".html" }, [
          // A cover image replaces the emoji square when the post has one
          post.cover
            ? el("span", { class: "project__icon has-cover", "aria-hidden": "true" }, [
                el("img", { src: ROOT + post.cover, alt: "", width: "64", height: "64", loading: "lazy", decoding: "async" }),
              ])
            : el("span", {
                class: "project__icon",
                "aria-hidden": "true",
                style: post.iconBg ? "--icon-bg: " + post.iconBg : null,
                text: post.icon || "•",
              }),
          el("span", { class: "project__text" }, [
            el("span", { class: "project__title display", text: post.title }),
            el("span", { class: "project__summary", text: post.summary || post.excerpt }),
          ]),
          el("span", { class: "project__status", text: post.status }),
        ]),
      ]));
    });
  }

  function renderHome() {
    renderHero();
    initHomeAvatar();
    renderLately();
    renderExploring();
    renderProjects();
  }


  /* ========================================================================
     10. About page
     ======================================================================== */
  const MARKERS = ["yellow", "green", "pink", "blue"];

  function renderAboutHeader(about) {
    fillText("about-badge", about.badge);

    // Three-line headline; the last line is grey italic (styled in CSS)
    const headline = slot("about-headline");
    if (headline && about.headline && about.headline.length) {
      headline.textContent = "";
      about.headline.forEach(function (line, i) {
        headline.append(el("span", { class: "about-title__line", text: line }));
        if (i < about.headline.length - 1) headline.append(" ");
      });
    }

    const intro = slot("about-intro");
    (about.intro || []).forEach(function (line) {
      if (intro) intro.append(el("p", { text: line }));
    });

    const skills = slot("about-skills");
    (about.skills || []).forEach(function (skill) {
      if (skills) skills.append(el("li", { class: "tag", text: skill }));
    });

    renderStickyNote(slot("about-note"), about.stickyNote, "blue");
  }

  function initAboutAvatar() {
    createAvatar(doc.querySelector("[data-avatar]"), {
      label: "Throw a punch",
      start: function (a) {
        a.loop(ANIM.idle);
      },
      // Each time the idle loop starts (or resumes), wait 4–8 s, then punch
      onIdle: function (a) {
        a.after(randomBetween(4000, 8000), function () {
          a.playOnce(ANIM.punch);
        });
      },
      activate: function (a) {
        a.playOnce(ANIM.punch);
      },
    });
  }

  function renderTimeline(about) {
    fillText("timeline-label", about.timelineLabel);
    fillText("timeline-note", about.timelineNote);
    const list = slot("timeline");
    if (!list) return;

    (about.timeline || []).forEach(function (row, i) {
      const colour = MARKERS.indexOf(row.colour) >= 0 ? row.colour : MARKERS[i % MARKERS.length];
      list.append(el("li", { class: "timeline__row" }, [
        el("div", { class: "timeline__where" }, [
          el("p", { class: "timeline__period" }, [
            el("span", { class: "timeline__marker timeline__marker--" + colour, "aria-hidden": "true" }),
            row.period || "",
          ]),
          el("h3", { class: "timeline__place", text: row.place }),
          el("p", { class: "timeline__role", text: row.role }),
        ]),
        el("p", { class: "timeline__detail", text: row.detail }),
        el("ul", { class: "timeline__results", "aria-label": "Key result" },
          (row.results || []).map(function (result) {
            return el("li", { class: "result-tag", text: result });
          })
        ),
      ]));
    });
  }

  function renderBeliefs(about) {
    fillText("beliefs-label", about.beliefsLabel);
    fillText("beliefs-statement", about.beliefsStatement);
    const list = slot("beliefs");
    if (!list) return;
    (about.beliefs || []).forEach(function (belief) {
      list.append(el("li", { class: "belief" }, [
        el("span", { class: "belief__icon" }, [icon(ICONS[belief.icon] ? belief.icon : "spark")]),
        el("h3", { class: "belief__title", text: belief.title }),
        el("p", { class: "belief__text", text: belief.text }),
      ]));
    });
  }

  function renderInterests(about) {
    fillText("interests-intro", about.interestsIntro);
    const list = slot("interests");
    if (!list) return;
    (about.interests || []).forEach(function (item) {
      list.append(el("li", { class: "interest card" }, [
        el("span", { class: "interest__emoji", "aria-hidden": "true", text: item.emoji || "•" }),
        el("h3", { class: "interest__title", text: item.title }),
        el("p", { class: "interest__text", text: item.text }),
      ]));
    });
  }

  function renderAbout() {
    const about = SITE.about;
    if (!about) return;
    fillText("about-bio", about.bio);
    renderAboutHeader(about);
    initAboutAvatar();
    renderTimeline(about);
    renderBeliefs(about);
    renderInterests(about);
  }


  /* ========================================================================
     11. Projects page (blog.html)
     This section builds the list view, the tag filters and the cover that
     floats beside the cursor. The 3D spiral lives in js/spiral.js; this
     section only picks the starting view and tells the spiral when the
     filter changes (a "projects:filter" event on document).

       <body data-view="spiral|list">          which view is showing
       <body data-spiral="pending|ready|off">  pending = spiral.js still loading

     The chosen tag is kept in the address bar (blog.html?tag=Python) so a
     filtered page can be linked to.
     ======================================================================== */
  const VIEW_KEY = "projects-view";         // sessionStorage: "spiral" or "list" (spiral.js uses the same key)
  const SLOW_KEY = "projects-spiral-slow";  // set by spiral.js if the spiral ran slowly on a small screen
  const SPIRAL_TIMEOUT = 10000;             // ms to wait for the spiral before showing the list instead

  function postUrl(post) {
    return ROOT + "posts/" + post.slug + ".html";
  }

  /** Date -> "6 Dec 2026" */
  function longDate(date) {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function timeEl(iso) {
    return el("time", { datetime: iso, text: longDate(parseDate(iso)) });
  }

  /** A post's pictures on the Projects page: its spiral images, else its cover */
  function projectImages(post) {
    if (post.spiral && post.spiral.length) return post.spiral;
    return post.cover ? [post.cover] : [];
  }

  function sessionGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  /** Spiral or list? Decided before anything is drawn, so neither flashes up. */
  function chooseProjectsView() {
    const canSpiral = !reducedMotion.matches
      && window.location.protocol !== "file:"   // browsers block modules opened straight from disk
      && "noModule" in doc.createElement("script")
      && supportsWebGL();
    if (!canSpiral) {
      body.dataset.spiral = "off";
      body.dataset.view = "list";
      return;
    }

    const stored = sessionGet(VIEW_KEY);
    const small = window.matchMedia("(max-width: 47.99rem)").matches;
    let view = "spiral";
    if (stored === "spiral" || stored === "list") view = stored;
    else if (small && sessionGet(SLOW_KEY) === "1") view = "list";

    body.dataset.spiral = "pending";
    body.dataset.view = view;

    // If spiral.js never starts (a failed download, an old browser), show the list
    window.setTimeout(function () {
      if (body.dataset.spiral !== "pending") return;
      body.dataset.spiral = "off";
      body.dataset.view = "list";
    }, SPIRAL_TIMEOUT);
  }

  function renderProjectRow(post) {
    const image = projectImages(post)[0];
    return el("li", { class: "project-title", "data-slug": post.slug }, [
      el("a", {
        class: "project-title__link",
        href: postUrl(post),
        "data-preview": image ? ROOT + image : null,
      }, [
        el("span", { class: "project-title__text", text: post.title }),
        el("time", { class: "project-title__year", datetime: post.date, text: String(parseDate(post.date).getFullYear()) }),
      ]),
    ]);
  }

  /** The cover that floats beside the cursor while it's over a title (mouse only) */
  function initListPreview(list) {
    const GAP = 28;   // px between the cursor and the image
    const preview = el("img", { class: "list-preview", alt: "", "aria-hidden": "true", decoding: "async" });
    body.append(preview);

    let current = null;
    let x = 0, y = 0, tx = 0, ty = 0, tilt = 0, raf = 0;

    function frame() {
      const still = reducedMotion.matches;
      const lastX = x;
      x = still ? tx : x + (tx - x) * 0.2;
      y = still ? ty : y + (ty - y) * 0.2;
      // Leans a little in the direction it's moving
      tilt = still ? 0 : tilt + (Math.max(-8, Math.min(8, (x - lastX) * 0.35)) - tilt) * 0.15;
      // Swap to the cursor's left near the right-hand edge
      const left = tx + GAP + preview.offsetWidth > window.innerWidth - 16;
      preview.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) "
        + (left ? "translate(calc(-100% - " + GAP + "px),-50%)" : "translate(" + GAP + "px,-50%)")
        + " rotate(" + tilt.toFixed(2) + "deg)";
      raf = current ? window.requestAnimationFrame(frame) : 0;
    }

    function show(link, e) {
      const src = link.dataset.preview;
      if (!src) { hide(); return; }
      if (!current) { x = tx = e.clientX; y = ty = e.clientY; }
      current = link;
      if (preview.getAttribute("src") !== src) preview.src = src;
      preview.classList.add("is-visible");
      if (!raf) raf = window.requestAnimationFrame(frame);
    }

    function hide() {
      current = null;
      preview.classList.remove("is-visible");
    }

    list.addEventListener("pointerover", function (e) {
      if (e.pointerType !== "mouse") return;
      const link = e.target.closest(".project-title__link");
      if (link && link !== current) show(link, e);
    });
    list.addEventListener("pointermove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
    });
    list.addEventListener("pointerout", function (e) {
      const link = e.target.closest(".project-title__link");
      if (link && !link.contains(e.relatedTarget)) hide();
    });
    list.addEventListener("click", hide);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("pageshow", hide);
  }

  function renderBlog() {
    chooseProjectsView();

    const list = slot("posts");
    const filters = slot("filters");
    const status = slot("filter-status");
    const empty = doc.querySelector("[data-empty]");
    if (!list) return;

    const posts = sortedPosts();
    const rows = posts.map(function (post) {
      const row = renderProjectRow(post);
      list.append(row);
      return { el: row, slug: post.slug, tags: post.tags || [] };
    });
    initListPreview(list);

    // Tags in order of how many posts use them (then A-Z)
    const counts = {};
    posts.forEach(function (post) {
      (post.tags || []).forEach(function (tag) { counts[tag] = (counts[tag] || 0) + 1; });
    });
    const tags = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b);
    });

    const ALL = "All";
    const buttons = filters ? [ALL].concat(tags).map(function (tag) {
      const button = el("button", { class: "filter", type: "button", "aria-pressed": "false", text: tag });
      button.addEventListener("click", function () { apply(tag, true); });
      filters.append(el("li", null, [button]));
      return button;
    }) : [];

    function apply(tag, fromClick) {
      const shown = rows.filter(function (row) {
        const match = tag === ALL || row.tags.indexOf(tag) >= 0;
        row.el.hidden = !match;
        return match;
      });
      // Order of the list's enter / leave animation: --i from the top, --rev from the bottom
      shown.forEach(function (row, i) {
        row.el.style.setProperty("--i", i);
        row.el.style.setProperty("--rev", shown.length - 1 - i);
      });
      buttons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.textContent === tag));
      });
      if (empty) {
        empty.hidden = shown.length > 0;
        const msg = empty.querySelector("[data-empty-tag]");
        if (msg) msg.textContent = tag;
      }
      if (status && fromClick) {
        const n = shown.length;
        status.textContent = tag === ALL
          ? "Showing all " + n + " projects"
          : "Showing " + n + (n === 1 ? " project" : " projects") + " tagged " + tag;
      }
      if (fromClick) {
        try {
          const url = tag === ALL ? window.location.pathname : "?tag=" + encodeURIComponent(tag);
          window.history.replaceState(null, "", url);
        } catch (err) { /* file:// or blocked: filtering still works */ }
      }
      // Tell the spiral (js/spiral.js) which projects to show
      doc.dispatchEvent(new CustomEvent("projects:filter", {
        detail: { tag: tag, slugs: shown.map(function (row) { return row.slug; }) },
      }));
    }

    if (empty) {
      const reset = empty.querySelector("button");
      if (reset) reset.addEventListener("click", function () {
        apply(ALL, true);
        if (buttons[0]) buttons[0].focus();
      });
    }

    // Start on ?tag=... if it's a real tag, otherwise All
    let start = ALL;
    try {
      const wanted = new URLSearchParams(window.location.search).get("tag");
      if (wanted && tags.indexOf(wanted) >= 0) start = wanted;
    } catch (err) { /* old browser: show all */ }
    apply(start, false);
  }


  /* ========================================================================
     12. Post pages (posts/*.html)
     The post's <body> has data-slug="<slug>". Its title, tags, date, read
     time, status and cover all come from the matching entry in SITE.posts,
     so they're written in one place. The article itself is plain HTML.
     ======================================================================== */

  /** Thin bar at the top of the page showing how far through the article you are */
  function initProgress(article) {
    const bar = el("div", { class: "progress", "aria-hidden": "true" }, [el("span", { class: "progress__fill" })]);
    body.append(bar);
    const fill = bar.firstChild;
    let queued = false;

    function update() {
      queued = false;
      const rect = article.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const done = total > 0 ? -rect.top / total : (rect.top <= 0 ? 1 : 0);
      fill.style.transform = "scaleX(" + Math.min(Math.max(done, 0), 1).toFixed(4) + ")";
    }
    function queue() {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  }

  /** Copy text, using the modern clipboard API with an older fallback */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return copyFallback(text); });
    }
    return copyFallback(text);
  }

  function copyFallback(text) {
    return new Promise(function (resolve, reject) {
      const area = el("textarea", { class: "visually-hidden", readonly: true });
      area.value = text;
      body.append(area);
      area.select();
      let ok = false;
      try { ok = doc.execCommand("copy"); } catch (err) { ok = false; }
      area.remove();
      if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }

  /** Code blocks get a "Copy" button and an optional language label */
  function initCodeBlocks(scope) {
    scope.querySelectorAll("pre").forEach(function (pre) {
      const code = pre.querySelector("code") || pre;
      const lang = code.getAttribute("data-lang");
      const label = el("span", { class: "code-block__copy-label", text: "Copy" });
      const button = el("button", { class: "code-block__copy", type: "button", "aria-label": "Copy code" }, [label]);
      const live = el("span", { class: "visually-hidden", "aria-live": "polite" });
      let resetTimer = null;

      button.addEventListener("click", function () {
        copyText(code.textContent.replace(/\n$/, "")).then(function () {
          label.textContent = "Copied!";
          live.textContent = "Code copied to clipboard";
        }, function () {
          label.textContent = "Press Ctrl+C";
          live.textContent = "Couldn't copy automatically";
        });
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(function () {
          label.textContent = "Copy";
          live.textContent = "";
        }, 2000);
      });

      // Long lines scroll sideways; make that reachable by keyboard too
      pre.setAttribute("tabindex", "0");
      if (!pre.hasAttribute("aria-label")) pre.setAttribute("aria-label", (lang ? lang + " " : "") + "code");

      const wrap = el("div", { class: "code-block" });
      pre.replaceWith(wrap);
      wrap.append(
        el("div", { class: "code-block__bar" }, [
          el("span", { class: "code-block__lang", text: lang || "" }),
          button,
        ]),
        pre,
        live
      );
    });
  }

  /** Wide tables scroll sideways on small screens instead of breaking the layout */
  function wrapTables(scope) {
    scope.querySelectorAll("table").forEach(function (table) {
      if (table.parentElement.classList.contains("table-wrap")) return;
      const wrap = el("div", { class: "table-wrap", tabindex: "0", role: "region", "aria-label": "Table" });
      table.replaceWith(wrap);
      wrap.append(table);
    });
  }

  function renderPostHeader(post) {
    fillText("post-title", post.title);

    const tags = slot("post-tags");
    if (tags) {
      tags.textContent = "";
      (post.tags || []).forEach(function (tag) {
        tags.append(el("li", null, [
          el("a", { class: "tag tag--link", href: ROOT + "blog.html?tag=" + encodeURIComponent(tag), text: tag }),
        ]));
      });
    }

    const meta = slot("post-meta");
    if (meta) {
      meta.textContent = "";
      const parts = [timeEl(post.date)];
      if (post.readTime) parts.push(post.readTime + " min read");
      if (post.status) parts.push(post.status);
      parts.forEach(function (part, i) {
        if (i) meta.append(el("span", { class: "post-meta__dot", "aria-hidden": "true", text: "·" }));
        meta.append(typeof part === "string" ? el("span", { text: part }) : part);
      });
    }

    const cover = slot("post-cover");
    if (cover && post.cover) {
      cover.append(el("figure", { class: "post-cover" }, [
        el("img", {
          src: ROOT + post.cover,
          alt: post.coverAlt || "",
          width: "1200",
          height: "675",
          decoding: "async",
          fetchpriority: "high",
        }),
        post.coverCaption ? el("figcaption", { text: post.coverCaption }) : null,
      ]));
    }
  }

  /** Previous (older) and next (newer) posts, from the order in content.js */
  function renderPostNav(posts, index) {
    const nav = slot("post-nav");
    if (!nav) return;
    const older = posts[index + 1];
    const newer = posts[index - 1];
    if (!older && !newer) { nav.remove(); return; }

    function card(post, direction) {
      if (!post) return el("span", { class: "post-nav__spacer" });
      return el("a", { class: "post-nav__link post-nav__link--" + direction, href: postUrl(post), rel: direction === "prev" ? "prev" : "next" }, [
        el("span", { class: "post-nav__dir meta", text: direction === "prev" ? "← Previous" : "Next →" }),
        el("span", { class: "post-nav__title", text: post.title }),
      ]);
    }
    nav.append(card(older, "prev"), card(newer, "next"));
  }

  function renderPost() {
    const article = doc.querySelector(".post");
    const prose = doc.querySelector(".prose");
    if (prose || article) initProgress(prose || article);
    if (prose) {
      initCodeBlocks(prose);
      wrapTables(prose);
    }

    // Template or a post not yet added to content.js: keep the page's own header
    const posts = sortedPosts();
    const slug = body.dataset.slug || "";
    let index = -1;
    posts.forEach(function (post, i) { if (post.slug === slug) index = i; });
    if (index < 0) {
      const nav = slot("post-nav");
      if (nav) nav.remove();
      return;
    }
    renderPostHeader(posts[index]);
    renderPostNav(posts, index);
  }


  /* ========================================================================
     13. Start-up
     ======================================================================== */
  renderHeader();
  if (PAGE === "home") renderHome();
  if (PAGE === "about") renderAbout();
  if (PAGE === "blog") renderBlog();
  if (PAGE === "post") renderPost();
  renderFooter();
  initReveal();
})();

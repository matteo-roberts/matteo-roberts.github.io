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
     6. Start-up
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
      el("img", { src: ROOT + "images/favicon.svg", alt: "", width: "26", height: "26" }),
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
    const header = el("header", { class: "site-header", id: "top" }, [nav]);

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
     6. Start-up
     ======================================================================== */
  renderHeader();
  renderFooter();
  initReveal();
})();

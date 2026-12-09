(function () {
  "use strict";

  var MOTION_STORAGE_KEY = "yorusig-motion";
  var root = document.documentElement;
  var reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

  root.classList.add("js-enabled");

  /* ========================================================================
     1. Colour Theme Picker (9 palettes; Yoru is the default)
     ======================================================================== */
  var PALETTE_STORAGE_KEY = "yorusig-palette";
  var PALETTES = {
    yoru: { label: "Yoru", mode: "dark", color: "#0B0E1A" },
    washi: { label: "Washi", mode: "light", color: "#FAF7F2" },
    sakura: { label: "Sakura", mode: "light", color: "#FFF6F7" },
    matcha: { label: "Matcha", mode: "light", color: "#F6F3E7" },
    aizome: { label: "Ai-zome", mode: "dark", color: "#0E1A33" },
    kurenai: { label: "Kurenai", mode: "dark", color: "#120D0C" },
    fuji: { label: "Fuji", mode: "dark", color: "#1B1428" },
    sumie: { label: "Sumi-e", mode: "light", color: "#FBFBF9" },
    neon: { label: "Neon Tokyo", mode: "dark", color: "#07060D" }
  };
  var DEFAULT_PALETTE = "yoru";

  var themeToggle = document.getElementById("theme-toggle");
  var themeLabel = themeToggle ? themeToggle.querySelector(".theme-label") : null;
  var picker = document.getElementById("theme-picker");
  var paletteInputs = picker ? picker.querySelectorAll('input[name="palette"]') : [];
  var colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  var supportsPopover = typeof HTMLElement !== "undefined" &&
    Object.prototype.hasOwnProperty.call(HTMLElement.prototype, "popover");

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      if (value === null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      // Ignore storage errors in restricted contexts.
    }
  }

  function currentPalette() {
    var name = root.dataset.palette;
    return PALETTES.hasOwnProperty(name) ? name : DEFAULT_PALETTE;
  }

  function syncPaletteUI(name) {
    var info = PALETTES[name];
    if (themeLabel) themeLabel.textContent = info.label;
    if (colorSchemeMeta) colorSchemeMeta.setAttribute("content", info.mode);
    if (themeColorMeta) themeColorMeta.setAttribute("content", info.color);
    Array.prototype.forEach.call(paletteInputs, function (input) {
      input.checked = input.value === name;
    });
  }

  function applyPalette(name, persist) {
    if (!PALETTES.hasOwnProperty(name)) name = DEFAULT_PALETTE;
    root.dataset.palette = name;
    root.dataset.theme = PALETTES[name].mode; // light/dark mode for mode-based rules
    if (persist) writeStorage(PALETTE_STORAGE_KEY, name);
    syncPaletteUI(name);
    if (typeof refreshCinemaPalette === "function") refreshCinemaPalette();
  }

  applyPalette(currentPalette(), false);

  // Changing a swatch updates the page immediately; the picker stays open so
  // visitors can compare themes (it closes on Esc or an outside click).
  Array.prototype.forEach.call(paletteInputs, function (input) {
    input.addEventListener("change", function () {
      if (input.checked) applyPalette(input.value, true);
    });
  });

  function focusCheckedSwatch() {
    var checked = picker.querySelector('input[name="palette"]:checked');
    if (checked) checked.focus();
  }

  if (picker && themeToggle) {
    if (supportsPopover) {
      picker.addEventListener("toggle", function (event) {
        var open = event.newState === "open";
        themeToggle.setAttribute("aria-expanded", String(open));
        if (open) focusCheckedSwatch();
      });
    } else {
      // Fallback for browsers without the Popover API.
      themeToggle.removeAttribute("popovertarget");
      var setOpen = function (open) {
        picker.classList.toggle("is-open", open);
        themeToggle.setAttribute("aria-expanded", String(open));
        if (open) focusCheckedSwatch();
      };
      themeToggle.addEventListener("click", function () {
        setOpen(!picker.classList.contains("is-open"));
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && picker.classList.contains("is-open")) {
          setOpen(false);
          themeToggle.focus();
        }
      });
      document.addEventListener("click", function (event) {
        if (picker.classList.contains("is-open") &&
            !picker.contains(event.target) && !themeToggle.contains(event.target)) {
          setOpen(false);
        }
      });
    }
  }

  // Keep multiple tabs synchronized.
  window.addEventListener("storage", function (event) {
    if (event.key === PALETTE_STORAGE_KEY) {
      applyPalette(event.newValue || DEFAULT_PALETTE, false);
    }
  });

  /* ========================================================================
     2. Ambient Motion Control (WCAG 2.2.2 Pause, Stop, Hide)
     ======================================================================== */
  var motionToggle = document.getElementById("motion-toggle");

  function syncMotionUI() {
    if (!motionToggle) return;
    if (reducedMotionMedia.matches) {
      motionToggle.hidden = true;
      return;
    }
    motionToggle.hidden = false;
    var isPaused = root.dataset.motion === "paused";
    motionToggle.textContent = isPaused ? "Play motion" : "Pause motion";
  }

  if (readStorage(MOTION_STORAGE_KEY) === "paused") {
    root.dataset.motion = "paused";
  }
  syncMotionUI();

  if (motionToggle) {
    motionToggle.addEventListener("click", function () {
      var isPaused = root.dataset.motion === "paused";
      if (isPaused) {
        delete root.dataset.motion;
        writeStorage(MOTION_STORAGE_KEY, null);
      } else {
        root.dataset.motion = "paused";
        writeStorage(MOTION_STORAGE_KEY, "paused");
      }
      syncMotionUI();
    });
  }

  if (typeof reducedMotionMedia.addEventListener === "function") {
    reducedMotionMedia.addEventListener("change", syncMotionUI);
  }

  /* ========================================================================
     3. Accessible Mobile Navigation Toggle
     ======================================================================== */
  var navToggle = document.getElementById("nav-toggle");
  var navList = document.getElementById("primary-nav-list");

  function setMenuOpen(open) {
    if (!navToggle || !navList) return;
    navList.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
  }

  if (navToggle && navList) {
    navToggle.addEventListener("click", function () {
      var expanded = navToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!expanded);
    });

    navList.addEventListener("click", function (event) {
      if (event.target && event.target.tagName === "A") {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (
        navToggle.getAttribute("aria-expanded") === "true" &&
        !navList.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /* ========================================================================
     4. Progressive Project Category Filter
     ======================================================================== */
  var filterBar = document.querySelector(".filter-bar");
  var filterButtons = document.querySelectorAll(".filter-btn");
  var projectCards = document.querySelectorAll(".project-card");
  var filterStatus = document.getElementById("project-filter-status");

  if (filterBar && filterButtons.length && projectCards.length) {
    filterBar.hidden = false;

    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var selected = button.getAttribute("data-filter") || "all";
        var visibleCount = 0;

        filterButtons.forEach(function (btn) {
          btn.setAttribute("aria-pressed", String(btn === button));
        });

        projectCards.forEach(function (card) {
          var category = card.getAttribute("data-category");
          var match = selected === "all" || category === selected;
          card.hidden = !match;
          if (match) visibleCount += 1;
        });

        if (filterStatus) {
          filterStatus.textContent =
            "Showing " + visibleCount + " project" + (visibleCount === 1 ? "" : "s") + ".";
        }
      });
    });
  }

  /* ========================================================================
     5. Active Section Scrollspy
     ======================================================================== */
  var navLinks = document.querySelectorAll('.nav-list a[href^="#"]');
  if ("IntersectionObserver" in window && navLinks.length) {
    var linkById = {};
    navLinks.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      if (id) linkById[id] = link;
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var activeLink = linkById[entry.target.id];
          if (!activeLink) return;
          navLinks.forEach(function (link) {
            if (link === activeLink) {
              link.setAttribute("aria-current", "location");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );

    Object.keys(linkById).forEach(function (id) {
      var target = document.getElementById(id);
      if (target) observer.observe(target);
    });
  }
  /* ========================================================================
     6. Headline Typing Effect (decorative; the real text stays for readers)
     ======================================================================== */
  var typeTarget = document.querySelector(".type-target");
  var PHRASES = [
    "PhD student in ML · GANs & Cognition",
    "Quant ML Researcher",
    "Building Yoru & Shikigami"
  ];

  function motionAllowed() {
    return !reducedMotionMedia.matches && root.dataset.motion !== "paused";
  }

  if (typeTarget) {
    var phraseIndex = 0;
    var charIndex = PHRASES[0].length;
    var deleting = true;
    var typingTimer = null;

    root.classList.add("js-typing");

    var tick = function () {
      typingTimer = null;
      if (!motionAllowed() || document.hidden) {
        // Show the primary phrase in full while motion is off.
        typeTarget.textContent = PHRASES[0];
        phraseIndex = 0;
        charIndex = PHRASES[0].length;
        deleting = true;
        schedule(1200);
        return;
      }
      var phrase = PHRASES[phraseIndex];
      if (deleting) {
        charIndex -= 1;
        if (charIndex <= 0) {
          charIndex = 0;
          deleting = false;
          phraseIndex = (phraseIndex + 1) % PHRASES.length;
        }
      } else {
        charIndex += 1;
      }
      phrase = PHRASES[phraseIndex];
      typeTarget.textContent = phrase.slice(0, charIndex);
      if (!deleting && charIndex >= phrase.length) {
        deleting = true;
        schedule(2600);
      } else {
        schedule(deleting ? 38 : 72);
      }
    };

    var schedule = function (ms) {
      if (typingTimer === null) typingTimer = window.setTimeout(tick, ms);
    };

    schedule(3200);
  }

  /* ========================================================================
     7. Scroll Reveal Fallback (only when scroll-driven animations are unsupported)
     ======================================================================== */
  var supportsScrollTimeline = typeof CSS !== "undefined" && typeof CSS.supports === "function" &&
    CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

  if (!supportsScrollTimeline && !reducedMotionMedia.matches && "IntersectionObserver" in window) {
    var revealTargets = document.querySelectorAll(
      ".section:not(.hero) .section-header, .section:not(.hero) .surface-card, .section:not(.hero) .workshop-intro"
    );
    root.classList.add("js-reveal");
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    revealTargets.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ========================================================================
     8. Japanese Cinema Atmosphere Canvas (bokeh orbs, sakura petals, soft rain)
     ======================================================================== */
  var cinemaCanvas = document.getElementById("cinema-canvas");
  var cinemaColors = { accent1: "#F48FB1", accent2: "#38BDF8", petal: "rgba(244,143,177,0.5)", dark: true };
  var refreshCinemaPalette = function () {
    var cs = window.getComputedStyle(root);
    cinemaColors.accent1 = cs.getPropertyValue("--accent-primary").trim() || "#F48FB1";
    cinemaColors.accent2 = cs.getPropertyValue("--accent-secondary").trim() || "#38BDF8";
    cinemaColors.petal = cs.getPropertyValue("--petal-color").trim() || "rgba(244,143,177,0.45)";
    cinemaColors.dark = root.dataset.theme !== "light";
  };

  if (cinemaCanvas && cinemaCanvas.getContext) {
    var ctx = cinemaCanvas.getContext("2d");
    if (ctx) {
      root.classList.add("js-cinema-canvas");
      var width = 0;
      var height = 0;
      var dpr = 1;
      var mouseNormX = 0;
      var mouseNormY = 0;
      var smoothX = 0;
      var smoothY = 0;
      var rafId = null;

      var resizeCanvas = function () {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        cinemaCanvas.width = Math.floor(width * dpr);
        cinemaCanvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      // Deterministic seed so initial frame looks balanced immediately
      var seed = 42;
      var rand = function () {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };

      var particles = [];
      var initParticles = function () {
        particles = [];
        var i;
        // Soft cinema bokeh orbs
        for (i = 0; i < 10; i += 1) {
          particles.push({
            kind: "bokeh",
            x: rand() * Math.max(width, 1280),
            y: rand() * Math.max(height, 800),
            r: 18 + rand() * 44,
            vx: (rand() - 0.5) * 0.18,
            vy: -0.08 - rand() * 0.16,
            depth: 0.4 + rand() * 0.8,
            tone: i % 2,
            alpha: 0.04 + rand() * 0.06
          });
        }
        // Drifting sakura petals
        for (i = 0; i < 14; i += 1) {
          particles.push({
            kind: "petal",
            x: rand() * Math.max(width, 1280),
            y: rand() * Math.max(height, 800),
            r: 4 + rand() * 4.5,
            vx: -0.35 - rand() * 0.55,
            vy: 0.35 + rand() * 0.55,
            rot: rand() * Math.PI * 2,
            vrot: (rand() - 0.5) * 0.02,
            depth: 0.6 + rand() * 0.9,
            alpha: 0.35 + rand() * 0.35
          });
        }
        // Subtle diagonal Neo-Tokyo moonlight streaks (dark themes only)
        for (i = 0; i < 12; i += 1) {
          particles.push({
            kind: "rain",
            x: rand() * Math.max(width, 1280),
            y: rand() * Math.max(height, 800),
            len: 26 + rand() * 38,
            vx: -0.45,
            vy: 2.2 + rand() * 1.8,
            depth: 0.3 + rand() * 0.5,
            alpha: 0.07 + rand() * 0.08
          });
        }
      };

      resizeCanvas();
      refreshCinemaPalette();
      initParticles();
      window.addEventListener("resize", resizeCanvas, { passive: true });

      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        window.addEventListener(
          "pointermove",
          function (ev) {
            mouseNormX = (ev.clientX / Math.max(width, 1) - 0.5) * 2;
            mouseNormY = (ev.clientY / Math.max(height, 1) - 0.5) * 2;
          },
          { passive: true }
        );
      }

      var drawFrame = function () {
        rafId = null;
        if (!motionAllowed() || document.hidden) {
          ctx.clearRect(0, 0, width, height);
          return;
        }
        ctx.clearRect(0, 0, width, height);
        smoothX += (mouseNormX * 16 - smoothX) * 0.04;
        smoothY += (mouseNormY * 12 - smoothY) * 0.04;

        for (var i = 0; i < particles.length; i += 1) {
          var pt = particles[i];
          pt.x += pt.vx;
          pt.y += pt.vy;
          if (pt.x < -80) pt.x = width + 60;
          if (pt.x > width + 80) pt.x = -60;
          if (pt.y < -80) pt.y = height + 60;
          if (pt.y > height + 80) pt.y = -60;

          var px = pt.x + smoothX * pt.depth;
          var py = pt.y + smoothY * pt.depth;

          if (pt.kind === "bokeh") {
            ctx.save();
            ctx.globalAlpha = cinemaColors.dark ? pt.alpha : pt.alpha * 0.65;
            ctx.fillStyle = pt.tone === 0 ? cinemaColors.accent1 : cinemaColors.accent2;
            ctx.beginPath();
            ctx.arc(px, py, pt.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (pt.kind === "petal") {
            pt.rot += pt.vrot;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(pt.rot);
            ctx.globalAlpha = cinemaColors.dark ? pt.alpha : pt.alpha * 0.7;
            ctx.fillStyle = cinemaColors.petal;
            ctx.beginPath();
            ctx.ellipse(0, 0, pt.r, pt.r * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (pt.kind === "rain" && cinemaColors.dark) {
            ctx.save();
            ctx.globalAlpha = pt.alpha;
            ctx.strokeStyle = cinemaColors.accent2;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + pt.vx * 6, py + pt.len);
            ctx.stroke();
            ctx.restore();
          }
        }
        rafId = window.requestAnimationFrame(drawFrame);
      };

      var syncCinemaLoop = function () {
        if (motionAllowed() && !document.hidden) {
          if (rafId === null) rafId = window.requestAnimationFrame(drawFrame);
        } else {
          if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
          ctx.clearRect(0, 0, width, height);
        }
      };

      document.addEventListener("visibilitychange", syncCinemaLoop);
      if (motionToggle) motionToggle.addEventListener("click", syncCinemaLoop);
      if (typeof reducedMotionMedia.addEventListener === "function") {
        reducedMotionMedia.addEventListener("change", syncCinemaLoop);
      }
      syncCinemaLoop();
    }
  }

  /* ========================================================================
     9. Interactive Spotlight Glow & Subtle 3D Tilt (desktop hover pointers)
     ======================================================================== */
  var spotlightCards = document.querySelectorAll("[data-spotlight]");
  if (spotlightCards.length && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    spotlightCards.forEach(function (cardEl) {
      var tiltFrame = null;
      var lastEv = null;

      var applyTilt = function () {
        tiltFrame = null;
        if (!lastEv || !motionAllowed()) return;
        var rect = cardEl.getBoundingClientRect();
        var relX = (lastEv.clientX - rect.left) / Math.max(rect.width, 1);
        var relY = (lastEv.clientY - rect.top) / Math.max(rect.height, 1);
        var rx = (0.5 - relY) * 6; // capped to +/- 3 deg for composed cinema feel
        var ry = (relX - 0.5) * 6;
        cardEl.style.setProperty("--mx", (relX * 100).toFixed(1) + "%");
        cardEl.style.setProperty("--my", (relY * 100).toFixed(1) + "%");
        cardEl.style.setProperty("--rx", rx.toFixed(2) + "deg");
        cardEl.style.setProperty("--ry", ry.toFixed(2) + "deg");
        cardEl.style.setProperty("--spot-op", "1");
      };

      cardEl.addEventListener(
        "pointermove",
        function (ev) {
          if (!motionAllowed()) return;
          lastEv = ev;
          if (tiltFrame === null) tiltFrame = window.requestAnimationFrame(applyTilt);
        },
        { passive: true }
      );

      cardEl.addEventListener("pointerleave", function () {
        lastEv = null;
        cardEl.style.setProperty("--rx", "0deg");
        cardEl.style.setProperty("--ry", "0deg");
        cardEl.style.setProperty("--spot-op", "0");
      });
    });
  }
})();

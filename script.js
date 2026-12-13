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
  var quickSealBtns = document.querySelectorAll("[data-quick-palette]");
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
    Array.prototype.forEach.call(quickSealBtns, function (btn) {
      var active = btn.getAttribute("data-quick-palette") === name;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("is-active", active);
    });
  }

  function applyPalette(name, persist) {
    if (!PALETTES.hasOwnProperty(name)) name = DEFAULT_PALETTE;
    root.dataset.palette = name;
    root.dataset.theme = PALETTES[name].mode; // light/dark mode for mode-based rules
    if (persist) writeStorage(PALETTE_STORAGE_KEY, name);
    syncPaletteUI(name);
    if (typeof refreshCinemaPalette === "function") refreshCinemaPalette();
    if (typeof renderGanSim === "function") renderGanSim();
    if (typeof renderCogGraph === "function") renderCogGraph();
  }

  applyPalette(currentPalette(), false);

  // Changing a swatch updates the page immediately; the picker stays open so
  // visitors can compare themes (it closes on Esc or an outside click).
  Array.prototype.forEach.call(paletteInputs, function (input) {
    input.addEventListener("change", function () {
      if (input.checked) applyPalette(input.value, true);
    });
  });

  Array.prototype.forEach.call(quickSealBtns, function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-quick-palette");
      if (target) applyPalette(target, true);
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
     8. Japanese Painted Nature & Pond-Ripple Canvas
        (notched sakura petals, 7-point momiji maple leaves, sumi-e ink mist,
        and concentric temple-pond water ripples)
     ======================================================================== */
  var cinemaCanvas = document.getElementById("cinema-canvas");
  var cinemaColors = {
    accent1: "#F48FB1",
    accent2: "#38BDF8",
    petal: "rgba(244,143,177,0.5)",
    seal: "#E5484D",
    ink: "#E2E8F0",
    dark: true
  };
  var refreshCinemaPalette = function () {
    var cs = window.getComputedStyle(root);
    cinemaColors.accent1 = cs.getPropertyValue("--accent-primary").trim() || "#F48FB1";
    cinemaColors.accent2 = cs.getPropertyValue("--accent-secondary").trim() || "#38BDF8";
    cinemaColors.petal = cs.getPropertyValue("--petal-color").trim() || "rgba(244,143,177,0.45)";
    cinemaColors.seal = cs.getPropertyValue("--seal-bg").trim() || "#E5484D";
    cinemaColors.ink = cs.getPropertyValue("--text-primary").trim() || "#E2E8F0";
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
      var frameTick = 0;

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
      var ripples = [];

      var spawnRipple = function (x, y, maxR, tone) {
        if (!motionAllowed()) return;
        if (ripples.length > 10) ripples.shift();
        ripples.push({
          x: x,
          y: y,
          r: 4,
          maxR: maxR || (58 + rand() * 38),
          alpha: 0.42,
          tone: tone === 1 ? 1 : 0
        });
      };

      var drawSakuraPetal = function (c, size) {
        // Authentic notched sakura petal silhouette with delicate central crease
        c.beginPath();
        c.moveTo(0, size);
        c.bezierCurveTo(-size * 0.95, size * 0.45, -size * 0.85, -size * 0.65, -size * 0.24, -size * 0.96);
        c.lineTo(0, -size * 0.64);
        c.lineTo(size * 0.24, -size * 0.96);
        c.bezierCurveTo(size * 0.85, -size * 0.65, size * 0.95, size * 0.45, 0, size);
        c.closePath();
        c.fill();
        c.save();
        c.globalAlpha *= 0.45;
        c.strokeStyle = cinemaColors.dark ? "#FFF5F7" : cinemaColors.accent1;
        c.lineWidth = 0.65;
        c.beginPath();
        c.moveTo(0, size * 0.72);
        c.lineTo(0, -size * 0.45);
        c.stroke();
        c.restore();
      };

      var drawMomijiLeaf = function (c, size) {
        // Graceful 5-to-7-lobed Japanese maple leaf (momiji)
        var lobes = [
          { ang: -1.18, len: 0.68 },
          { ang: -0.62, len: 0.94 },
          { ang: 0, len: 1.15 },
          { ang: 0.62, len: 0.94 },
          { ang: 1.18, len: 0.68 }
        ];
        c.beginPath();
        c.moveTo(0, size * 0.36);
        for (var j = 0; j < lobes.length; j += 1) {
          var lb = lobes[j];
          var tipX = Math.sin(lb.ang) * size * lb.len;
          var tipY = -Math.cos(lb.ang) * size * lb.len;
          var midLeftX = Math.sin(lb.ang - 0.22) * size * lb.len * 0.54;
          var midLeftY = -Math.cos(lb.ang - 0.22) * size * lb.len * 0.54;
          var midRightX = Math.sin(lb.ang + 0.22) * size * lb.len * 0.54;
          var midRightY = -Math.cos(lb.ang + 0.22) * size * lb.len * 0.54;
          c.quadraticCurveTo(midLeftX, midLeftY, tipX, tipY);
          c.quadraticCurveTo(midRightX, midRightY, Math.sin(lb.ang + 0.3) * size * 0.26, -Math.cos(lb.ang + 0.3) * size * 0.26);
        }
        c.closePath();
        c.fill();
        // Delicate stem
        c.strokeStyle = c.fillStyle;
        c.lineWidth = Math.max(0.8, size * 0.08);
        c.beginPath();
        c.moveTo(0, size * 0.3);
        c.quadraticCurveTo(size * 0.12, size * 0.75, size * 0.22, size * 1.02);
        c.stroke();
      };

      var initParticles = function () {
        particles = [];
        var i;
        var spanW = Math.max(width, 1280);
        var spanH = Math.max(height, 800);

        // 1. Sumi-e ink-wash mist clouds
        for (i = 0; i < 7; i += 1) {
          particles.push({
            kind: "mist",
            x: rand() * spanW,
            y: rand() * spanH,
            rx: 90 + rand() * 140,
            ry: 38 + rand() * 54,
            vx: -0.14 - rand() * 0.16,
            vy: (rand() - 0.5) * 0.05,
            depth: 0.25 + rand() * 0.4,
            tone: i % 3,
            alpha: 0.032 + rand() * 0.036
          });
        }
        // 2. Drifting notched sakura petals with 3D flutter
        for (i = 0; i < 18; i += 1) {
          particles.push({
            kind: "petal",
            x: rand() * spanW,
            y: rand() * spanH,
            r: 5.2 + rand() * 5.2,
            vx: -0.32 - rand() * 0.52,
            vy: 0.36 + rand() * 0.52,
            rot: rand() * Math.PI * 2,
            vrot: (rand() - 0.5) * 0.022,
            phase: rand() * Math.PI * 2,
            flip: rand() * Math.PI * 2,
            vflip: 0.018 + rand() * 0.024,
            depth: 0.55 + rand() * 0.9,
            alpha: 0.42 + rand() * 0.36
          });
        }
        // 3. Drifting Japanese maple (momiji) leaves
        for (i = 0; i < 6; i += 1) {
          particles.push({
            kind: "leaf",
            x: rand() * spanW,
            y: rand() * spanH,
            r: 7.5 + rand() * 5.5,
            vx: -0.22 - rand() * 0.34,
            vy: 0.26 + rand() * 0.36,
            rot: rand() * Math.PI * 2,
            vrot: (rand() - 0.5) * 0.014,
            phase: rand() * Math.PI * 2,
            flip: rand() * Math.PI * 2,
            vflip: 0.012 + rand() * 0.018,
            depth: 0.45 + rand() * 0.75,
            tone: i % 2,
            alpha: 0.34 + rand() * 0.28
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

      // Quiet temple-pond ripple when clicking open canvas area
      document.addEventListener(
        "pointerdown",
        function (ev) {
          if (!motionAllowed()) return;
          if (ev.target && ev.target.closest && ev.target.closest("a, button, input, textarea, select, dialog, summary, [role='tab']")) {
            return;
          }
          spawnRipple(ev.clientX, ev.clientY, 68 + rand() * 34, 0);
        },
        { passive: true }
      );

      var drawFrame = function () {
        rafId = null;
        if (!motionAllowed() || document.hidden) {
          ctx.clearRect(0, 0, width, height);
          return;
        }
        frameTick += 1;
        ctx.clearRect(0, 0, width, height);
        smoothX += (mouseNormX * 16 - smoothX) * 0.04;
        smoothY += (mouseNormY * 12 - smoothY) * 0.04;

        // Gentle periodic water-drop ripple near lower half of viewport
        if (frameTick % 260 === 90) {
          spawnRipple(width * (0.18 + rand() * 0.64), height * (0.62 + rand() * 0.3), 54 + rand() * 36, frameTick % 2);
        }

        // Render expanding temple-pond water ripples (elliptical perspective)
        for (var rIdx = ripples.length - 1; rIdx >= 0; rIdx -= 1) {
          var rp = ripples[rIdx];
          rp.r += 0.65;
          var prog = rp.r / rp.maxR;
          if (prog >= 1) {
            ripples.splice(rIdx, 1);
            continue;
          }
          var fade = (1 - prog) * (1 - prog) * rp.alpha;
          ctx.save();
          ctx.translate(rp.x, rp.y);
          ctx.scale(1, 0.42);
          ctx.strokeStyle = rp.tone === 0 ? cinemaColors.accent2 : cinemaColors.accent1;
          ctx.globalAlpha = cinemaColors.dark ? fade : fade * 0.85;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, rp.r, 0, Math.PI * 2);
          ctx.stroke();
          if (rp.r > 12) {
            ctx.globalAlpha = (cinemaColors.dark ? fade : fade * 0.85) * 0.55;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(0, 0, rp.r * 0.62, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        for (var i = 0; i < particles.length; i += 1) {
          var pt = particles[i];
          var sway = pt.kind === "mist" ? 0 : Math.sin(frameTick * 0.015 + pt.phase) * 0.36;
          pt.x += pt.vx + sway;
          pt.y += pt.vy;
          if (pt.x < -180) pt.x = width + 140;
          if (pt.x > width + 180) pt.x = -140;
          if (pt.y < -120) pt.y = height + 90;
          if (pt.y > height + 120) pt.y = -90;

          var px = pt.x + smoothX * pt.depth;
          var py = pt.y + smoothY * pt.depth;

          if (pt.kind === "mist") {
            ctx.save();
            ctx.translate(px, py);
            ctx.scale(1, pt.ry / pt.rx);
            var grad = ctx.createRadialGradient(0, 0, 2, 0, 0, pt.rx);
            var mistCol = pt.tone === 0 ? cinemaColors.accent1 : (pt.tone === 1 ? cinemaColors.accent2 : cinemaColors.ink);
            grad.addColorStop(0, mistCol);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.globalAlpha = cinemaColors.dark ? pt.alpha : pt.alpha * 0.85;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, pt.rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (pt.kind === "petal") {
            pt.rot += pt.vrot;
            pt.flip += pt.vflip;
            var tiltScale = 0.42 + Math.abs(Math.cos(pt.flip)) * 0.58;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(pt.rot);
            ctx.scale(1, tiltScale);
            ctx.globalAlpha = cinemaColors.dark ? pt.alpha : pt.alpha * 0.78;
            ctx.fillStyle = cinemaColors.petal;
            drawSakuraPetal(ctx, pt.r);
            ctx.restore();
          } else if (pt.kind === "leaf") {
            pt.rot += pt.vrot;
            pt.flip += pt.vflip;
            var leafTilt = 0.5 + Math.abs(Math.cos(pt.flip)) * 0.5;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(pt.rot);
            ctx.scale(leafTilt, 1);
            ctx.globalAlpha = cinemaColors.dark ? pt.alpha : pt.alpha * 0.72;
            ctx.fillStyle = pt.tone === 0 ? cinemaColors.seal : cinemaColors.accent1;
            drawMomijiLeaf(ctx, pt.r);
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
          ripples = [];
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

  /* ========================================================================
     10. Interactive Live Lab Tabs (accessible tabs + beforematch sync)
     ======================================================================== */
  var labTabs = Array.prototype.slice.call(document.querySelectorAll('.lab-tab[role="tab"]'));
  var labPanels = Array.prototype.slice.call(document.querySelectorAll('.lab-panel[role="tabpanel"]'));
  var renderGanSim = null;
  var renderCogGraph = null;

  function activateLabTab(nextTab, moveFocus) {
    if (!nextTab) return;
    labTabs.forEach(function (tab, idx) {
      var selected = tab === nextTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) {
        tab.setAttribute("focusgroupstart", "");
      } else {
        tab.removeAttribute("focusgroupstart");
      }
      var panel = labPanels[idx];
      if (panel) {
        if (selected) {
          panel.removeAttribute("hidden");
        } else {
          panel.setAttribute("hidden", "until-found");
        }
      }
    });
    if (moveFocus) nextTab.focus();
    if (nextTab.id === "tab-gan" && typeof renderGanSim === "function") {
      window.requestAnimationFrame(renderGanSim);
    } else if (nextTab.id === "tab-cog" && typeof renderCogGraph === "function") {
      window.requestAnimationFrame(renderCogGraph);
    }
  }

  if (labTabs.length) {
    labTabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        activateLabTab(tab, false);
      });
      tab.addEventListener("keydown", function (ev) {
        var targetIdx = null;
        if (ev.key === "ArrowRight") targetIdx = (idx + 1) % labTabs.length;
        else if (ev.key === "ArrowLeft") targetIdx = (idx - 1 + labTabs.length) % labTabs.length;
        else if (ev.key === "Home") targetIdx = 0;
        else if (ev.key === "End") targetIdx = labTabs.length - 1;
        if (targetIdx !== null) {
          ev.preventDefault();
          activateLabTab(labTabs[targetIdx], true);
        }
      });
    });
    labPanels.forEach(function (panel, idx) {
      panel.addEventListener("beforematch", function () {
        activateLabTab(labTabs[idx], false);
      });
    });
  }

  /* ========================================================================
     11. Playable Yoru Terminal Simulator (with live theme switching)
     ======================================================================== */
  var termOutput = document.getElementById("term-output");
  var termForm = document.getElementById("term-form");
  var termInput = document.getElementById("term-input");
  var termChips = document.querySelectorAll("[data-term-cmd]");
  var openInquiryModal = null;
  var openBriefModal = null;
  var getActiveHaiku = null;
  var advanceHaiku = null;
  var TERM_COMMANDS = [
    "whoami",
    "yoru sim --gan",
    "yoru plot --regime",
    "yoru explain",
    "shikigami recall",
    "stack --quant",
    "haiku",
    "haiku next",
    "brief",
    "themes",
    "theme yoru",
    "theme sakura",
    "theme neon",
    "theme kurenai",
    "theme matcha",
    "theme washi",
    "theme aizome",
    "theme fuji",
    "theme sumie",
    "contact",
    "clear",
    "help"
  ];
  var termHistory = [];
  var historyIdx = 0;
  var termDraft = "";

  function appendTermLine(text, cls) {
    if (!termOutput) return;
    var p = document.createElement("p");
    p.className = "term-line" + (cls ? " " + cls : "");
    p.textContent = text;
    termOutput.appendChild(p);
    termOutput.scrollTop = termOutput.scrollHeight;
  }

  function runYoruCommand(rawCmd) {
    var cmd = (rawCmd || "").trim();
    if (!cmd || !termOutput) return;
    if (!termHistory.length || termHistory[termHistory.length - 1] !== cmd) {
      termHistory.push(cmd);
    }
    historyIdx = termHistory.length;
    termDraft = "";
    appendTermLine("yoru@local ❯ " + cmd, "term-cmd");
    var lower = cmd.toLowerCase();

    if (lower === "clear") {
      termOutput.textContent = "";
      appendTermLine("Buffer cleared. Type 'help' to see available commands.", "term-dim");
      return;
    }
    if (lower === "help") {
      appendTermLine("Available preview commands (↑/↓ history · Tab autocomplete):", "term-accent");
      appendTermLine("  whoami             — PhD, Quant ML & local AI dossier");
      appendTermLine("  yoru sim --gan     — conceptual WGAN-GP market-regime preview");
      appendTermLine("  yoru plot --regime — inline synthetic regime curve & vol profile");
      appendTermLine("  yoru explain       — AI-native inline explanation of a quant command");
      appendTermLine("  shikigami recall   — local cognitive memory graph lookup");
      appendTermLine("  stack --quant      — core languages, ML, quant & local-AI stack");
      appendTermLine("  haiku [next]       — today's 5-7-5 Kaizen self-improvement haiku");
      appendTermLine("  brief              — open Recruiter & Research Quick-Brief / Print CV");
      appendTermLine("  theme <name>       — switch live page theme (yoru, sakura, neon, kurenai, matcha, washi, aizome, fuji, sumie)");
      appendTermLine("  contact            — open the Start a Conversation composer");
      appendTermLine("  clear              — clear terminal output");
      return;
    }
    if (lower === "whoami") {
      appendTermLine("Yoru (YoruSig) — PhD student in Machine Learning · Quant ML Researcher", "term-accent");
      appendTermLine("Research : Synthetic market regimes (GANs) & computational cognitive models");
      appendTermLine("Building : Yoru 夜 (AI-native GPU terminal) & Shikigami 式神 (100% local Jarvis)");
      appendTermLine("Contact  : https://github.com/YoruSig (GitHub-only)");
      return;
    }
    if (lower.indexOf("yoru sim") === 0) {
      appendTermLine("[conceptual preview] Conditional TimeGAN / WGAN-GP regime stress sample", "term-accent");
      appendTermLine("  regime=volatility-cluster   paths=24   leakage_guard=purged-kfold");
      appendTermLine("  vol spark : ▁▂▃▂▄▆█▇▅▃▂▃▅▇▆▄▃▂▁▂  (conceptual synthetic curve)");
      appendTermLine("  tip       : switch to Tab 02 (GAN Regime Sim) to explore interactive paths.");
      return;
    }
    if (lower.indexOf("yoru plot") === 0) {
      appendTermLine("[conceptual inline plot] Synthetic Regime Envelope (GAN Stress Preview)", "term-accent");
      appendTermLine("  112 ┤               ╭──╮      ╭────╮", "term-plot");
      appendTermLine("  104 ┤    ╭───╮    ╭─╯  ╰─╮  ╭─╯    ╰──╮", "term-plot");
      appendTermLine("   96 ┼────╯   ╰────╯      ╰──╯         ╰─  median path", "term-plot");
      appendTermLine("   88 ┤          ╲ tail shock band (10–90%)", "term-plot");
      appendTermLine("  vol ┤ ▁▂▃▂▁▂▄▆█▇▅▃▂▁▂▃▅▆▄▃▂▁  (conceptual browser render, not live market data)", "term-dim");
      return;
    }
    if (lower.indexOf("yoru explain") === 0) {
      appendTermLine("[local AI inline explain · zero cloud]", "term-accent");
      appendTermLine("  cmd    : backtest --cv purged-kfold --embargo 5d --stress gan:tail-shock");
      appendTermLine("  purged : drops training observations whose label horizons overlap test folds.");
      appendTermLine("  embargo: adds a 5-day post-test buffer to prevent serial-correlation leakage.");
      appendTermLine("  stress : evaluates signal stability on synthetic tail-shock regimes.");
      return;
    }
    if (lower === "brief" || lower === "cv" || lower === "resume") {
      appendTermLine("Opening Recruiter & Research Quick-Brief…", "term-accent");
      if (typeof openBriefModal === "function") openBriefModal("recruiter");
      return;
    }
    if (lower.indexOf("shikigami") === 0) {
      appendTermLine("[local-only · 0 ms cloud] Shikigami 式神 cognitive memory query", "term-accent");
      appendTermLine("  episodic  -> 2026-12: purged walk-forward split notes (local vector store)");
      appendTermLine("  semantic  -> WGAN-GP gradient penalty <-> tail-risk stress testing");
      appendTermLine("  mcp_tools -> ready: [shell, git, paper-notes, experiment-log]");
      return;
    }
    if (lower.indexOf("stack") === 0) {
      appendTermLine("Core Quant ML & Local AI Stack:", "term-accent");
      appendTermLine("  Languages : Python, Rust, C++, SQL, Julia, Bash");
      appendTermLine("  Gen/CogML : PyTorch, JAX, GANs / TimeGAN, Cognitive Models, World Models");
      appendTermLine("  Quant/Data: Backtesting, Factor models, cvxpy, Polars, DuckDB, kdb+/q");
      appendTermLine("  Local AI  : CUDA, Slurm, Ray, llama.cpp, Ollama, vLLM, RAG, MCP");
      return;
    }
    if (lower === "themes") {
      appendTermLine("Themes: " + Object.keys(PALETTES).join(", "), "term-accent");
      return;
    }
    if (lower === "haiku" || lower === "haiku next") {
      if (lower === "haiku next" && typeof advanceHaiku === "function") advanceHaiku();
      var hk = typeof getActiveHaiku === "function" ? getActiveHaiku() : null;
      if (hk) {
        appendTermLine("[Kaizen 5-7-5 · " + hk.poet + "] " + hk.jp.join(" / "), "term-accent");
        appendTermLine("  " + hk.en.join(" "));
        appendTermLine("  (" + hk.romaji + ")", "term-dim");
      }
      return;
    }
    if (lower.indexOf("theme ") === 0) {
      var target = lower.slice(6).trim();
      if (PALETTES.hasOwnProperty(target)) {
        applyPalette(target, true);
        appendTermLine("Theme switched live -> " + PALETTES[target].label + " (" + PALETTES[target].mode + ").", "term-accent");
      } else {
        appendTermLine("Unknown theme '" + target + "'. Try: " + Object.keys(PALETTES).join(", "), "term-dim");
      }
      return;
    }
    if (lower === "contact" || lower === "hire" || lower === "collab") {
      appendTermLine("Opening Start a Conversation composer…", "term-accent");
      if (typeof openInquiryModal === "function") openInquiryModal("quant");
      return;
    }
    appendTermLine("Command not found: '" + cmd + "'. Type 'help' for preview commands.", "term-dim");
  }

  if (termForm && termInput) {
    termForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var val = termInput.value;
      termInput.value = "";
      runYoruCommand(val);
    });
    termInput.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowUp") {
        if (!termHistory.length) return;
        ev.preventDefault();
        if (historyIdx === termHistory.length) termDraft = termInput.value;
        historyIdx = Math.max(0, historyIdx - 1);
        termInput.value = termHistory[historyIdx];
      } else if (ev.key === "ArrowDown") {
        if (!termHistory.length) return;
        ev.preventDefault();
        if (historyIdx < termHistory.length - 1) {
          historyIdx += 1;
          termInput.value = termHistory[historyIdx];
        } else {
          historyIdx = termHistory.length;
          termInput.value = termDraft;
        }
      } else if (ev.key === "Tab") {
        var prefix = termInput.value.trim().toLowerCase();
        if (!prefix) return;
        var matches = TERM_COMMANDS.filter(function (c) { return c.indexOf(prefix) === 0; });
        if (matches.length === 1) {
          ev.preventDefault();
          termInput.value = matches[0];
        } else if (matches.length > 1) {
          ev.preventDefault();
          var common = matches[0];
          matches.forEach(function (m) {
            while (m.indexOf(common) !== 0) common = common.slice(0, -1);
          });
          if (common.length > prefix.length) {
            termInput.value = common;
          } else {
            appendTermLine("completions: " + matches.join("   "), "term-dim");
          }
        }
      }
    });
  }
  termChips.forEach(function (chipBtn) {
    chipBtn.addEventListener("click", function () {
      runYoruCommand(chipBtn.getAttribute("data-term-cmd") || "");
    });
  });

  /* ========================================================================
     12. Interactive GAN Synthetic Market Regime Visualizer (<canvas>)
     ======================================================================== */
  var ganCanvas = document.getElementById("gan-canvas");
  var ganPills = document.querySelectorAll(".gan-pill[data-regime]");
  var ganResample = document.getElementById("gan-resample");
  var ganReadout = document.getElementById("gan-readout");

  var GAN_REGIMES = {
    calm: { label: "Calm Drift", mu: 0.0007, vol: 0.009, cluster: 0.2, shock: 0, revert: 0 },
    vol: { label: "Volatility Cluster", mu: 0.0003, vol: 0.011, cluster: 0.85, shock: 0, revert: 0 },
    shock: { label: "Tail Shock", mu: 0.0004, vol: 0.012, cluster: 0.5, shock: -0.09, revert: 0.04 },
    revert: { label: "Mean Reversion", mu: 0.0, vol: 0.014, cluster: 0.3, shock: 0, revert: 0.14 }
  };
  var activeRegime = "calm";
  var ganSeed = 1337;

  if (ganCanvas && ganCanvas.getContext) {
    var gctx = ganCanvas.getContext("2d");

    var makePrng = function (s) {
      var state = s >>> 0;
      return function () {
        state = (state + 0x6D2B79F5) >>> 0;
        var t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };

    var samplePaths = function (regimeKey, seedVal) {
      var cfg = GAN_REGIMES[regimeKey] || GAN_REGIMES.calm;
      var rng = makePrng(seedVal);
      var normal = function () {
        var u1 = Math.max(rng(), 1e-7);
        var u2 = rng();
        return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      };
      var nPaths = 24;
      var steps = 90;
      var paths = [];
      var p;
      var t;
      for (p = 0; p < nPaths; p += 1) {
        var arr = [100];
        var sigma = cfg.vol;
        var shockAt = Math.floor(28 + rng() * 32);
        for (t = 1; t < steps; t += 1) {
          var z = normal();
          sigma = Math.min(0.05, Math.max(0.004, cfg.vol * (1 - cfg.cluster) + sigma * cfg.cluster * (0.85 + Math.abs(z) * 0.32)));
          var prev = arr[t - 1];
          var pull = cfg.revert ? cfg.revert * ((100 - prev) / 100) : 0;
          var jump = cfg.shock && t === shockAt ? cfg.shock * (0.7 + rng() * 0.6) : 0;
          var ret = cfg.mu + pull + sigma * z + jump;
          arr.push(Math.max(40, prev * Math.exp(ret)));
        }
        paths.push(arr);
      }
      return paths;
    };

    renderGanSim = function () {
      if (!gctx) return;
      var rect = ganCanvas.getBoundingClientRect();
      var w = Math.max(Math.floor(rect.width), 320);
      var h = Math.max(Math.floor(rect.height), 210);
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      ganCanvas.width = Math.floor(w * ratio);
      ganCanvas.height = Math.floor(h * ratio);
      gctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      var cs = window.getComputedStyle(root);
      var accent1 = cs.getPropertyValue("--accent-primary").trim() || "#F48FB1";
      var accent2 = cs.getPropertyValue("--accent-secondary").trim() || "#38BDF8";
      var text2 = cs.getPropertyValue("--text-secondary").trim() || "#A9B4D0";
      var hairline = cs.getPropertyValue("--border-hairline").trim() || "#262F4D";

      var paths = samplePaths(activeRegime, ganSeed);
      var steps = paths[0].length;
      var minV = Infinity;
      var maxV = -Infinity;
      var i;
      var t;
      for (i = 0; i < paths.length; i += 1) {
        for (t = 0; t < steps; t += 1) {
          if (paths[i][t] < minV) minV = paths[i][t];
          if (paths[i][t] > maxV) maxV = paths[i][t];
        }
      }
      var pad = (maxV - minV) * 0.12 || 4;
      minV -= pad;
      maxV += pad;

      var left = 44;
      var right = w - 16;
      var top = 16;
      var bottom = h - 26;
      var xOf = function (idx) { return left + (idx / (steps - 1)) * (right - left); };
      var yOf = function (val) { return bottom - ((val - minV) / (maxV - minV)) * (bottom - top); };

      gctx.clearRect(0, 0, w, h);

      // Subtle gridlines & y-axis labels
      gctx.strokeStyle = hairline;
      gctx.lineWidth = 1;
      gctx.fillStyle = text2;
      gctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
      for (i = 0; i <= 4; i += 1) {
        var gy = top + (i / 4) * (bottom - top);
        var gv = maxV - (i / 4) * (maxV - minV);
        gctx.beginPath();
        gctx.moveTo(left, gy);
        gctx.lineTo(right, gy);
        gctx.stroke();
        gctx.fillText(gv.toFixed(0), 6, gy + 4);
      }

      // Compute 10th, 50th, 90th quantiles across the 24 synthetic trajectories
      var q10 = [];
      var q50 = [];
      var q90 = [];
      for (t = 0; t < steps; t += 1) {
        var col = [];
        for (i = 0; i < paths.length; i += 1) col.push(paths[i][t]);
        col.sort(function (a, b) { return a - b; });
        q10.push(col[Math.floor(col.length * 0.1)]);
        q50.push(col[Math.floor(col.length * 0.5)]);
        q90.push(col[Math.floor(col.length * 0.9)]);
      }

      // Quantile envelope (10-90%)
      gctx.save();
      gctx.globalAlpha = 0.14;
      gctx.fillStyle = accent2;
      gctx.beginPath();
      for (t = 0; t < steps; t += 1) {
        if (t === 0) gctx.moveTo(xOf(t), yOf(q90[t]));
        else gctx.lineTo(xOf(t), yOf(q90[t]));
      }
      for (t = steps - 1; t >= 0; t -= 1) gctx.lineTo(xOf(t), yOf(q10[t]));
      gctx.closePath();
      gctx.fill();
      gctx.restore();

      // Synthetic ensemble trajectories
      gctx.save();
      gctx.strokeStyle = accent1;
      gctx.lineWidth = 1.1;
      gctx.globalAlpha = 0.32;
      for (i = 0; i < paths.length; i += 1) {
        gctx.beginPath();
        for (t = 0; t < steps; t += 1) {
          if (t === 0) gctx.moveTo(xOf(t), yOf(paths[i][t]));
          else gctx.lineTo(xOf(t), yOf(paths[i][t]));
        }
        gctx.stroke();
      }
      gctx.restore();

      // Highlighted median trajectory
      gctx.save();
      gctx.strokeStyle = accent2;
      gctx.lineWidth = 2.4;
      gctx.beginPath();
      for (t = 0; t < steps; t += 1) {
        if (t === 0) gctx.moveTo(xOf(t), yOf(q50[t]));
        else gctx.lineTo(xOf(t), yOf(q50[t]));
      }
      gctx.stroke();
      gctx.restore();

      // Compute sample summary stats (realized vol & worst path drawdown)
      var worstDd = 0;
      var sqSum = 0;
      var cnt = 0;
      for (i = 0; i < paths.length; i += 1) {
        var peak = paths[i][0];
        for (t = 1; t < steps; t += 1) {
          if (paths[i][t] > peak) peak = paths[i][t];
          var dd = (peak - paths[i][t]) / peak;
          if (dd > worstDd) worstDd = dd;
          var lr = Math.log(paths[i][t] / paths[i][t - 1]);
          sqSum += lr * lr;
          cnt += 1;
        }
      }
      var annVol = Math.sqrt((sqSum / Math.max(cnt, 1)) * 252) * 100;
      if (ganReadout) {
        ganReadout.textContent =
          "Regime: " + GAN_REGIMES[activeRegime].label +
          " · 24 synthetic paths · sample ann. vol " + annVol.toFixed(1) + "%" +
          " · max ensemble drawdown -" + (worstDd * 100).toFixed(1) + "%";
      }
    };

    ganPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        activeRegime = pill.getAttribute("data-regime") || "calm";
        ganPills.forEach(function (btn) {
          btn.setAttribute("aria-pressed", String(btn === pill));
        });
        ganSeed += 17;
        renderGanSim();
      });
    });

    if (ganResample) {
      ganResample.addEventListener("click", function () {
        ganSeed += 97;
        renderGanSim();
      });
    }
    window.addEventListener("resize", function () {
      if (document.getElementById("panel-gan") && !document.getElementById("panel-gan").hasAttribute("hidden")) {
        renderGanSim();
      }
    }, { passive: true });
    renderGanSim();
  }

  /* ========================================================================
     13. Shikigami Cognitive Loop & Interactive Memory Graph (<canvas>)
     ======================================================================== */
  var cogNodes = document.querySelectorAll(".cog-node[data-cog]");
  var cogDetail = document.getElementById("cog-detail");
  var cogCanvas = document.getElementById("cog-canvas");
  var cogFilterBtns = document.querySelectorAll(".cog-filter-pill[data-cog-filter]");
  var cogNodePills = document.querySelectorAll(".cog-node-pill[data-graph-node]");

  var COG_STAGES = {
    perception: {
      kicker: "STAGE 01 · PERCEPTION (知)",
      title: "Voice & Terminal Context — Zero Cloud",
      body: "Captures spoken prompts through local Whisper speech-to-text and active shell context directly from Yoru, keeping commands, logs, and notes strictly on your own machine.",
      nodeId: "ep-pty"
    },
    reasoning: {
      kicker: "STAGE 02 · LOCAL REASONING (考)",
      title: "On-Device LLMs with Bounded-Rational Planning",
      body: "Runs quantized open-weight models locally via llama.cpp and Ollama, guided by cognitive planning loops that decompose research tasks without leaking proprietary ideas to external APIs.",
      nodeId: "core"
    },
    memory: {
      kicker: "STAGE 03 · COGNITIVE MEMORY (記)",
      title: "Episodic & Semantic Memory Graphs",
      body: "Directly informed by PhD cognitive modeling: separates fast episodic traces (sessions, experiments, dead ends) from distilled semantic knowledge stored in a private local vector graph.",
      nodeId: "sem-regime"
    },
    action: {
      kicker: "STAGE 04 · ACTION VIA MCP (行)",
      title: "Deterministic Local Tooling & Automation",
      body: "Executes structured actions through the Model Context Protocol (MCP) — launching backtests, querying datasets, organizing notes, and replying via local TTS.",
      nodeId: "mcp-backtest"
    }
  };

  var GRAPH_NODES = [
    { id: "core", label: "Shikigami Core", type: "core", stage: "reasoning", nx: 0.50, ny: 0.50,
      kicker: "CORE HUB · LOCAL COGNITIVE ENGINE",
      title: "Shikigami 式神 On-Device Orchestrator",
      body: "Coordinates local llama.cpp / Ollama reasoning with episodic recall, semantic concepts, and deterministic MCP tool invocations — zero data leaves your machine." },
    { id: "ep-kfold", label: "Purged K-Fold Log", type: "episodic", stage: "memory", nx: 0.21, ny: 0.24,
      kicker: "EPISODIC MEMORY · SESSION TRACE",
      title: "Purged Walk-Forward Split Notes",
      body: "Timestamped episodic trace recording embargo widths, split diagnostics, and rejected hypotheses from past signal-validation runs." },
    { id: "ep-gan", label: "WGAN-GP Tail Run", type: "episodic", stage: "memory", nx: 0.16, ny: 0.54,
      kicker: "EPISODIC MEMORY · EXPERIMENT TRACE",
      title: "Synthetic Tail-Shock Training Run",
      body: "Stores local checkpoint observations, gradient-penalty stability checks, and synthetic regime divergence notes across recent GAN experiments." },
    { id: "ep-pty", label: "Yoru PTY Session", type: "episodic", stage: "perception", nx: 0.24, ny: 0.80,
      kicker: "EPISODIC MEMORY · PERCEPTION INPUT",
      title: "Live Yoru Terminal & Whisper Context",
      body: "Captures recent terminal commands, compiler diagnostics, and local Whisper voice notes into short-term working memory without cloud telemetry." },
    { id: "sem-regime", label: "Regime Stress Theory", type: "semantic", stage: "memory", nx: 0.50, ny: 0.18,
      kicker: "SEMANTIC MEMORY · DISTILLED CONCEPT",
      title: "Adversarial Market Regime Stress-Testing",
      body: "Consolidated conceptual knowledge linking conditional GANs, volatility clustering, and out-of-sample tail drawdown analysis." },
    { id: "sem-bound", label: "Bounded Rationality", type: "semantic", stage: "reasoning", nx: 0.78, ny: 0.23,
      kicker: "SEMANTIC MEMORY · COGNITIVE MODEL",
      title: "Bounded-Rational Decision & Attention Models",
      body: "PhD research abstractions on resource-rational planning, working-memory bottlenecks, and attention allocation guiding Shikigami's reasoning loop." },
    { id: "sem-graph", label: "Memory Consolidation", type: "semantic", stage: "memory", nx: 0.50, ny: 0.84,
      kicker: "SEMANTIC MEMORY · CONSOLIDATION RULE",
      title: "Episodic-to-Semantic Vector Distillation",
      body: "Periodically distills noisy daily traces into clean, linked concepts inside a local vector + graph index so retrieval stays fast and accurate." },
    { id: "mcp-shell", label: "shell.exec (MCP)", type: "mcp", stage: "action", nx: 0.84, ny: 0.50,
      kicker: "MCP TOOL · LOCAL ACTION",
      title: "Sandboxed Shell & Rust Build Tool",
      body: "Typed Model Context Protocol endpoint for running scoped local shell checks, cargo tests, and environment diagnostics inside Yoru." },
    { id: "mcp-backtest", label: "backtest.run (MCP)", type: "mcp", stage: "action", nx: 0.78, ny: 0.78,
      kicker: "MCP TOOL · QUANT AUTOMATION",
      title: "Leakage-Aware Backtest Runner",
      body: "Invokes Rust-backed simulation sweeps with purged cross-validation and synthetic GAN regime stress packs directly from natural-language prompts." }
  ];

  var GRAPH_EDGES = [
    ["core", "ep-kfold"], ["core", "ep-gan"], ["core", "ep-pty"],
    ["core", "sem-regime"], ["core", "sem-bound"], ["core", "sem-graph"],
    ["core", "mcp-shell"], ["core", "mcp-backtest"],
    ["ep-kfold", "sem-regime"], ["ep-gan", "sem-regime"],
    ["ep-pty", "sem-graph"], ["sem-regime", "sem-bound"],
    ["sem-bound", "mcp-shell"], ["sem-graph", "mcp-backtest"],
    ["ep-gan", "mcp-backtest"]
  ];

  var activeGraphFilter = "all";
  var activeGraphNodeId = "core";
  var renderedGraphNodes = [];

  function setCogDetail(kicker, title, body) {
    if (!cogDetail) return;
    var kickerEl = cogDetail.querySelector(".cog-detail-kicker");
    var titleEl = cogDetail.querySelector(".cog-detail-title");
    var bodyEl = cogDetail.querySelector(".cog-detail-body");
    if (kickerEl) kickerEl.textContent = kicker;
    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.textContent = body;
  }

  function syncCogStageButtons(stageKey) {
    cogNodes.forEach(function (n) {
      n.setAttribute("aria-pressed", String(n.getAttribute("data-cog") === stageKey));
    });
  }

  function syncCogNodePills(nodeId) {
    cogNodePills.forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-graph-node") === nodeId));
    });
  }

  function selectGraphNode(nodeId, updateDetailText) {
    var found = null;
    GRAPH_NODES.forEach(function (n) { if (n.id === nodeId) found = n; });
    if (!found) return;
    activeGraphNodeId = found.id;
    syncCogNodePills(found.id);
    syncCogStageButtons(found.stage);
    if (updateDetailText) {
      setCogDetail(found.kicker, found.title, found.body);
    }
    if (typeof renderCogGraph === "function") renderCogGraph();
  }

  if (cogCanvas && cogCanvas.getContext) {
    var cctx = cogCanvas.getContext("2d");

    renderCogGraph = function () {
      if (!cctx) return;
      var rect = cogCanvas.getBoundingClientRect();
      var w = Math.max(Math.floor(rect.width), 320);
      var h = Math.max(Math.floor(rect.height), 210);
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      cogCanvas.width = Math.floor(w * ratio);
      cogCanvas.height = Math.floor(h * ratio);
      cctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      var cs = window.getComputedStyle(root);
      var bgCanvas = cs.getPropertyValue("--bg-canvas").trim() || "#0B0E1A";
      var accent1 = cs.getPropertyValue("--accent-primary").trim() || "#F48FB1";
      var accent2 = cs.getPropertyValue("--accent-secondary").trim() || "#38BDF8";
      var text1 = cs.getPropertyValue("--text-primary").trim() || "#EDF2FF";
      var text2 = cs.getPropertyValue("--text-secondary").trim() || "#A9B4D0";
      var hairline = cs.getPropertyValue("--border-hairline").trim() || "#262F4D";

      cctx.clearRect(0, 0, w, h);

      var padX = Math.min(64, w * 0.11);
      var padY = 28;
      var nodeMap = {};
      renderedGraphNodes = GRAPH_NODES.map(function (n) {
        var pt = {
          id: n.id,
          label: n.label,
          type: n.type,
          x: padX + n.nx * (w - padX * 2),
          y: padY + n.ny * (h - padY * 2)
        };
        nodeMap[n.id] = pt;
        return pt;
      });

      var isVisibleType = function (type) {
        return activeGraphFilter === "all" || type === "core" || type === activeGraphFilter;
      };

      // Draw edges
      GRAPH_EDGES.forEach(function (pair) {
        var a = nodeMap[pair[0]];
        var b = nodeMap[pair[1]];
        if (!a || !b) return;
        var touchesActive = a.id === activeGraphNodeId || b.id === activeGraphNodeId;
        var visible = isVisibleType(a.type) && isVisibleType(b.type);
        cctx.beginPath();
        cctx.moveTo(a.x, a.y);
        cctx.lineTo(b.x, b.y);
        cctx.strokeStyle = touchesActive ? accent1 : (visible ? hairline : hairline);
        cctx.globalAlpha = touchesActive ? 0.9 : (visible ? 0.72 : 0.18);
        cctx.lineWidth = touchesActive ? 2.1 : 1.1;
        cctx.stroke();
      });
      cctx.globalAlpha = 1;

      // Draw nodes + labels
      renderedGraphNodes.forEach(function (pt) {
        var isActive = pt.id === activeGraphNodeId;
        var visible = isVisibleType(pt.type);
        var color = pt.type === "episodic" ? accent1 : (pt.type === "semantic" ? accent2 : (pt.type === "mcp" ? text1 : accent1));
        var r = pt.type === "core" ? 11 : (isActive ? 9 : 7);

        if (isActive) {
          cctx.beginPath();
          cctx.arc(pt.x, pt.y, r + 6, 0, Math.PI * 2);
          cctx.fillStyle = accent1;
          cctx.globalAlpha = 0.22;
          cctx.fill();
          cctx.globalAlpha = 1;
        }

        cctx.beginPath();
        cctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        cctx.fillStyle = isActive ? color : bgCanvas;
        cctx.globalAlpha = visible || isActive ? 1 : 0.28;
        cctx.fill();
        cctx.lineWidth = isActive ? 2.5 : 2;
        cctx.strokeStyle = color;
        cctx.stroke();

        cctx.font = (isActive ? "700 " : "600 ") + (w < 540 ? "10px" : "11px") + " ui-monospace, SFMono-Regular, Menlo, monospace";
        cctx.fillStyle = isActive ? text1 : text2;
        cctx.textAlign = "center";
        cctx.fillText(pt.label, pt.x, pt.y + r + 15);
        cctx.globalAlpha = 1;
      });
    };

    cogCanvas.addEventListener("pointerdown", function (ev) {
      var rect = cogCanvas.getBoundingClientRect();
      var x = ev.clientX - rect.left;
      var y = ev.clientY - rect.top;
      var best = null;
      var bestDist = 30;
      renderedGraphNodes.forEach(function (pt) {
        var d = Math.hypot(pt.x - x, pt.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      });
      if (best) selectGraphNode(best.id, true);
    });

    cogFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeGraphFilter = btn.getAttribute("data-cog-filter") || "all";
        cogFilterBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        renderCogGraph();
      });
    });

    cogNodePills.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectGraphNode(btn.getAttribute("data-graph-node") || "core", true);
      });
    });

    window.addEventListener("resize", function () {
      var panelCog = document.getElementById("panel-cog");
      if (panelCog && !panelCog.hasAttribute("hidden")) {
        renderCogGraph();
      }
    }, { passive: true });

    renderCogGraph();
  }

  if (cogNodes.length && cogDetail) {
    cogNodes.forEach(function (node) {
      node.addEventListener("click", function () {
        var key = node.getAttribute("data-cog");
        var info = COG_STAGES[key];
        if (!info) return;
        syncCogStageButtons(key);
        setCogDetail(info.kicker, info.title, info.body);
        if (info.nodeId) {
          activeGraphNodeId = info.nodeId;
          syncCogNodePills(info.nodeId);
          if (typeof renderCogGraph === "function") renderCogGraph();
        }
      });
    });
  }

  /* ========================================================================
     14. Native <dialog> Modals: ⌘K Command Palette, Inquiry Composer & Copy
     ======================================================================== */
  // Safari fallback for <dialog closedby="any"> (pointerdown + pointerup outside dialog box)
  if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
    var isOutside = function (ev, dlg) {
      var r = dlg.getBoundingClientRect();
      return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach(function (dlg) {
      var pressedOutside = false;
      dlg.addEventListener("pointerdown", function (ev) {
        pressedOutside = isOutside(ev, dlg);
      });
      dlg.addEventListener("pointerup", function (ev) {
        if (pressedOutside && isOutside(ev, dlg)) dlg.close();
      });
    });
  }

  // Safe clipboard copy with legacy fallback + VoiceOver repeated-announcement dedupe
  var copyTimers = new WeakMap();
  var lastCopyMsg = "";

  function legacyCopyText(text) {
    var prevFocus = document.activeElement;
    var host = document.querySelector("dialog[open]") || document.body;
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.insetBlockStart = "0";
    ta.style.insetInlineStart = "0";
    ta.style.opacity = "0";
    host.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    host.removeChild(ta);
    if (prevFocus && typeof prevFocus.focus === "function") {
      prevFocus.focus({ preventScroll: true });
    }
    return ok;
  }

  function writeClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(function () {
        if (!legacyCopyText(text)) throw new Error("Copy failed");
      });
    }
    return legacyCopyText(text) ? Promise.resolve() : Promise.reject(new Error("Copy failed"));
  }

  function announceStatus(tipEl, msg) {
    if (!tipEl) return;
    window.clearTimeout(copyTimers.get(tipEl));
    var out = msg === lastCopyMsg ? msg + "\u00A0" : msg;
    lastCopyMsg = out;
    tipEl.textContent = "";
    window.requestAnimationFrame(function () {
      tipEl.textContent = out;
    });
    copyTimers.set(
      tipEl,
      window.setTimeout(function () {
        tipEl.textContent = "";
      }, 2200)
    );
  }

  function handleCopyCommand(button, targetEl) {
    if (!targetEl) return;
    var text = targetEl.matches && targetEl.matches("input, textarea")
      ? targetEl.value
      : (targetEl.innerText || targetEl.textContent || "").trim();
    if (!text) return;
    var tip = button ? button.nextElementSibling : null;
    writeClipboard(text).then(
      function () {
        if (button) button.setAttribute("data-copied", "");
        announceStatus(tip, "Copied");
      },
      function () {
        if (button) button.setAttribute("data-failed", "");
        announceStatus(tip, "Copy failed");
      }
    );
  }

  // Native Invoker Commands listener (capture phase) + click fallback when unsupported
  document.addEventListener(
    "command",
    function (ev) {
      if (ev.command === "--copy") {
        handleCopyCommand(ev.source, ev.target);
      }
    },
    true
  );

  var supportsInvokerCommands =
    typeof HTMLButtonElement !== "undefined" && "commandForElement" in HTMLButtonElement.prototype;

  if (!supportsInvokerCommands) {
    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button[command][commandfor]") : null;
      if (!btn) return;
      var cmd = btn.getAttribute("command");
      var target = document.getElementById(btn.getAttribute("commandfor"));
      if (!target) return;
      if (cmd === "show-modal" && typeof target.showModal === "function" && !target.open) {
        target.showModal();
      } else if (cmd === "--copy") {
        handleCopyCommand(btn, target);
      }
    });
  }

  // Inquiry Composer Dialog
  var inquiryDialog = document.getElementById("inquiry-dialog");
  var inquiryTracks = inquiryDialog ? inquiryDialog.querySelectorAll('input[name="inquiry-track"]') : [];
  var inquirySender = document.getElementById("inquiry-sender");
  var inquiryNote = document.getElementById("inquiry-note");
  var inquiryPreview = document.getElementById("inquiry-preview");
  var inquiryGhLink = document.getElementById("inquiry-gh-link");

  var INQUIRY_TEMPLATES = {
    quant: {
      title: "[Opportunity] Quant Research / ML Role",
      intro: "Hi Yoru — reaching out regarding a Quant ML / Research opportunity (alpha research, time-series GANs, or Rust/Python backtesting)."
    },
    research: {
      title: "[Collaboration] PhD / ML Research (GANs & Cognitive Models)",
      intro: "Hi Yoru — I'd love to discuss a research collaboration on synthetic market regimes (GANs), computational cognitive modeling, or agent memory."
    },
    "early-access": {
      title: "[Early Access] Yoru Terminal & Shikigami",
      intro: "Hi Yoru — interested in following or testing Yoru (AI-native GPU terminal) and Shikigami (local-first assistant)."
    },
    advisory: {
      title: "[Hello] Local-AI & Systems Discussion",
      intro: "Hi Yoru — reaching out to connect about private GPU/Rust/MCP local AI systems."
    }
  };

  function syncInquiry() {
    if (!inquiryPreview || !inquiryGhLink) return;
    var selected = "quant";
    Array.prototype.forEach.call(inquiryTracks, function (r) {
      if (r.checked) selected = r.value;
    });
    var tpl = INQUIRY_TEMPLATES[selected] || INQUIRY_TEMPLATES.quant;
    var sender = inquirySender ? inquirySender.value.trim() : "";
    var note = inquiryNote ? inquiryNote.value.trim() : "";
    var lines = [tpl.intro];
    if (sender) lines.push("", "From: " + sender);
    if (note) lines.push("", "Context: " + note);
    lines.push("", "(Sent via https://yorusig.github.io)");
    var body = lines.join("\n");
    inquiryPreview.textContent = tpl.title + "\n\n" + body;
    inquiryGhLink.href =
      "https://github.com/YoruSig/YoruSig/issues/new?title=" +
      encodeURIComponent(tpl.title) +
      "&body=" +
      encodeURIComponent(body);
  }

  openInquiryModal = function (trackKey) {
    if (!inquiryDialog || typeof inquiryDialog.showModal !== "function") return;
    if (trackKey) {
      Array.prototype.forEach.call(inquiryTracks, function (r) {
        r.checked = r.value === trackKey;
      });
    }
    syncInquiry();
    if (!inquiryDialog.open) inquiryDialog.showModal();
  };

  if (inquiryDialog) {
    inquiryDialog.addEventListener("close", function () {
      inquiryDialog.returnValue = "";
    });
    Array.prototype.forEach.call(inquiryTracks, function (r) {
      r.addEventListener("change", syncInquiry);
    });
    if (inquirySender) inquirySender.addEventListener("input", syncInquiry);
    if (inquiryNote) inquiryNote.addEventListener("input", syncInquiry);
    document.querySelectorAll("[data-open-inquiry]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openInquiryModal(trigger.getAttribute("data-open-inquiry"));
      });
    });
    syncInquiry();
  }

  // Recruiter & Research Quick-Brief Dialog
  var briefDialog = document.getElementById("brief-dialog");
  var briefFormats = briefDialog ? briefDialog.querySelectorAll('input[name="brief-format"]') : [];
  var briefPreview = document.getElementById("brief-preview");
  var briefPrintBtn = document.getElementById("brief-print-btn");
  var briefToInquiry = document.getElementById("brief-to-inquiry");

  var BRIEF_TEMPLATES = {
    recruiter: [
      "Yoru (YoruSig) — PhD Student in Machine Learning · Quant ML Researcher",
      "",
      "Researching conditional/time-series GANs for synthetic market-regime stress-testing and computational cognitive models (memory, attention, bounded rationality). Engineering local-first AI and bare-metal systems: building Yoru (an AI-native GPU-rendered Rust terminal) and Shikigami (a 100% local voice + MCP + cognitive-memory assistant).",
      "",
      "Core stack: Python, Rust, C++, SQL, Julia · PyTorch, JAX, GANs/TimeGAN, Cognitive/World Models · Backtesting, Factor models, cvxpy, GARCH/PyMC, Polars, DuckDB, kdb+/q · CUDA, Slurm, Ray, llama.cpp, Ollama, vLLM, MCP.",
      "",
      "Portfolio & Live Lab: https://yorusig.github.io",
      "GitHub (contact):     https://github.com/YoruSig"
    ].join("\n"),
    academic: [
      "Yoru is a PhD student in Machine Learning and a quantitative ML researcher investigating two complementary problems: (1) generative adversarial networks (Conditional & Time-Series GANs) for simulating non-stationary financial market regimes and adversarial out-of-sample stress testing, and (2) computational cognitive architectures for episodic/semantic memory graphs and bounded-rational agent reasoning.",
      "",
      "Work emphasizes falsifiable, leakage-free validation (purged temporal splits and adversarial regime testing) alongside reproducible local-first research tooling in Rust and Python.",
      "",
      "Web: https://yorusig.github.io · GitHub: https://github.com/YoruSig"
    ].join("\n"),
    snapshot: [
      "# Yoru (YoruSig) — Quick Snapshot",
      "- Role: PhD Student in ML · Quant ML Researcher",
      "- Research: Synthetic Markets (GANs / TimeGAN / WGAN-GP) · Cognitive Agent Models",
      "- Flagship Projects: Yoru 夜 (AI-native GPU Rust terminal) · Shikigami 式神 (100% local Jarvis w/ Whisper, llama.cpp/Ollama, cognitive memory & MCP)",
      "- Stack: Python · Rust · C++ · PyTorch · JAX · Polars · DuckDB · kdb+/q · CUDA · Slurm · Ray · MCP",
      "- Interactive Live Lab: https://yorusig.github.io/#lab",
      "- Opportunities:        https://yorusig.github.io/#opportunities",
      "- GitHub:               https://github.com/YoruSig"
    ].join("\n")
  };

  function syncBrief() {
    if (!briefPreview) return;
    var selected = "recruiter";
    Array.prototype.forEach.call(briefFormats, function (r) {
      if (r.checked) selected = r.value;
    });
    briefPreview.textContent = BRIEF_TEMPLATES[selected] || BRIEF_TEMPLATES.recruiter;
  }

  openBriefModal = function (formatKey) {
    if (!briefDialog || typeof briefDialog.showModal !== "function") return;
    if (formatKey) {
      Array.prototype.forEach.call(briefFormats, function (r) {
        r.checked = r.value === formatKey;
      });
    }
    syncBrief();
    if (!briefDialog.open) briefDialog.showModal();
  };

  if (briefDialog) {
    briefDialog.addEventListener("close", function () {
      briefDialog.returnValue = "";
    });
    Array.prototype.forEach.call(briefFormats, function (r) {
      r.addEventListener("change", syncBrief);
    });
    document.querySelectorAll("[data-open-brief]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openBriefModal(trigger.getAttribute("data-open-brief"));
      });
    });
    if (briefPrintBtn) {
      briefPrintBtn.addEventListener("click", function () {
        briefDialog.close();
        window.setTimeout(function () {
          window.print();
        }, 120);
      });
    }
    if (briefToInquiry) {
      briefToInquiry.addEventListener("click", function () {
        briefDialog.close();
        if (typeof openInquiryModal === "function") openInquiryModal("quant");
      });
    }
    syncBrief();
  }

  // ⌘K Command Palette Dialog
  var cmdDialog = document.getElementById("cmd-palette");
  var cmdInput = document.getElementById("cmd-input");
  var cmdList = document.getElementById("cmd-list");
  var cmdStatus = document.getElementById("cmd-status");

  if (cmdDialog && cmdInput && cmdList) {
    var cmdActions = [
      { label: "Start a Conversation (GitHub Inquiry)", group: "Action", keys: "contact hire email role collab", run: function () { cmdDialog.close(); openInquiryModal("quant"); } },
      { label: "Open Recruiter & Research Brief (Copy / CV)", group: "Action", keys: "brief cv resume bio recruiter dossier summary", run: function () { cmdDialog.close(); openBriefModal("recruiter"); } },
      { label: "Print / Save One-Page PDF Dossier", group: "Action", keys: "print pdf cv resume export", run: function () { cmdDialog.close(); window.setTimeout(function () { window.print(); }, 120); } },
      { label: "Launch Interactive Live Lab", group: "Jump", keys: "lab terminal gan shikigami demo", run: function () { cmdDialog.close(); window.location.hash = "#lab"; } },
      { label: "Jump to Flagship: Yoru & Shikigami", group: "Jump", keys: "projects flagship yoru shikigami", run: function () { cmdDialog.close(); window.location.hash = "#projects"; } },
      { label: "Jump to Research Workshop (GANs & Cognition)", group: "Jump", keys: "workshop research gan cognitive models", run: function () { cmdDialog.close(); window.location.hash = "#workshop"; } },
      { label: "Jump to Opportunities & Edge", group: "Jump", keys: "opportunities hire work roles quant", run: function () { cmdDialog.close(); window.location.hash = "#opportunities"; } },
      { label: "Jump to What I'm Doing Now (今)", group: "Jump", keys: "now current studying mood status", run: function () { cmdDialog.close(); window.location.hash = "#now"; } },
      { label: "Jump to Technical Stack", group: "Jump", keys: "stack skills python rust pytorch", run: function () { cmdDialog.close(); window.location.hash = "#stack"; } },
      { label: "Copy Portfolio URL (yorusig.github.io)", group: "Copy", keys: "copy url share link", run: function () {
        writeClipboard("https://yorusig.github.io").then(function () { announceStatus(cmdStatus, "Copied URL"); }, function () { announceStatus(cmdStatus, "Copy failed"); });
      } },
      { label: "Copy GitHub Handle (@YoruSig)", group: "Copy", keys: "copy github handle username", run: function () {
        writeClipboard("@YoruSig").then(function () { announceStatus(cmdStatus, "Copied @YoruSig"); }, function () { announceStatus(cmdStatus, "Copy failed"); });
      } },
      { label: "Toggle Ambient Motion", group: "Action", keys: "motion pause play reduce", run: function () {
        if (motionToggle) motionToggle.click();
        announceStatus(cmdStatus, root.dataset.motion === "paused" ? "Motion paused" : "Motion playing");
      } },
      { label: "Next Kaizen Haiku (句)", group: "Action", keys: "haiku kaizen verse self improvement poem", run: function () {
        if (typeof advanceHaiku === "function") advanceHaiku();
        cmdDialog.close();
        var el = document.getElementById("kaizen-haiku");
        if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ behavior: "smooth", block: "center" });
      } }
    ];

    Object.keys(PALETTES).forEach(function (key) {
      var info = PALETTES[key];
      cmdActions.push({
        label: "Theme: " + info.label + " (" + info.mode + ")",
        group: "Theme",
        keys: "theme palette color " + key + " " + info.label.toLowerCase(),
        run: function () {
          applyPalette(key, true);
          cmdDialog.close();
        }
      });
    });

    var filteredCmds = cmdActions.slice();
    var activeCmdIdx = 0;

    var renderCmdList = function () {
      var q = cmdInput.value.trim().toLowerCase();
      filteredCmds = cmdActions.filter(function (item) {
        return !q || item.label.toLowerCase().indexOf(q) !== -1 || item.keys.indexOf(q) !== -1;
      });
      if (activeCmdIdx >= filteredCmds.length) activeCmdIdx = 0;
      cmdList.textContent = "";
      if (!filteredCmds.length) {
        var empty = document.createElement("li");
        empty.className = "cmd-empty";
        empty.textContent = "No matching commands. Try 'sakura', 'neon', 'lab', or 'contact'.";
        cmdList.appendChild(empty);
        return;
      }
      filteredCmds.forEach(function (item, idx) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cmd-item-btn";
        btn.setAttribute("role", "option");
        btn.setAttribute("aria-selected", String(idx === activeCmdIdx));
        var spanLabel = document.createElement("span");
        spanLabel.textContent = item.label;
        var spanGroup = document.createElement("span");
        spanGroup.className = "cmd-group";
        spanGroup.textContent = item.group;
        btn.appendChild(spanLabel);
        btn.appendChild(spanGroup);
        btn.addEventListener("click", function () {
          item.run();
        });
        li.appendChild(btn);
        cmdList.appendChild(li);
      });
    };

    var syncSelectedCmd = function () {
      var btns = cmdList.querySelectorAll(".cmd-item-btn");
      btns.forEach(function (b, idx) {
        var sel = idx === activeCmdIdx;
        b.setAttribute("aria-selected", String(sel));
        if (sel && typeof b.scrollIntoView === "function") b.scrollIntoView({ block: "nearest" });
      });
    };

    cmdInput.addEventListener("input", function () {
      activeCmdIdx = 0;
      renderCmdList();
    });

    cmdInput.addEventListener("keydown", function (ev) {
      if (!filteredCmds.length) return;
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        activeCmdIdx = (activeCmdIdx + 1) % filteredCmds.length;
        syncSelectedCmd();
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        activeCmdIdx = (activeCmdIdx - 1 + filteredCmds.length) % filteredCmds.length;
        syncSelectedCmd();
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        filteredCmds[activeCmdIdx].run();
      }
    });

    cmdDialog.addEventListener("close", function () {
      cmdDialog.returnValue = "";
      cmdInput.value = "";
      activeCmdIdx = 0;
      renderCmdList();
    });

    document.addEventListener("keydown", function (ev) {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        if (cmdDialog.open) {
          cmdDialog.close();
        } else {
          renderCmdList();
          cmdDialog.showModal();
          cmdInput.focus();
        }
      }
    });

    var cmdOpenBtn = document.getElementById("cmd-open");
    if (cmdOpenBtn) {
      cmdOpenBtn.addEventListener("click", function () {
        renderCmdList();
      });
    }
    renderCmdList();
  }

  /* ========================================================================
     15. Daily Kaizen Haiku (UTC-synced with YoruSig/data/haiku.json)
     ======================================================================== */
  var KAIZEN_HAIKU = [
    { jp: ["昨日より", "己を超えて", "昇る月"], romaji: "kinou yori / onore wo koete / noboru tsuki", en: ["Past yesterday's self,", "rising beyond who I was —", "higher climbs the moon."], poet: "Yoru · 改善" },
    { jp: ["夜ごと研ぐ", "技は静かに", "刃を澄ます"], romaji: "yogoto togu / waza wa shizuka ni / ha wo sumasu", en: ["Honed night after night,", "quiet craft begins to gleam —", "the blade grows clearer."], poet: "Yoru · 改善" },
    { jp: ["一歩ずつ", "まだ見ぬ高み", "夜明け前"], romaji: "ippo zutsu / mada minu takami / yoake mae", en: ["Step by steady step", "toward heights unseen before —", "just before the dawn."], poet: "Yoru · 改善" },
    { jp: ["満ち足らず", "さらに磨きて", "玉となる"], romaji: "michitarazu / sara ni migakite / tama to naru", en: ["Never quite content,", "polishing the stone once more", "until it turns to jade."], poet: "Yoru · 改善" },
    { jp: ["転びても", "霧を払いて", "道拓く"], romaji: "korobitemo / kiri wo haraite / michi hiraku", en: ["Even when I fall,", "I sweep the mist from my eyes", "and carve a new road."], poet: "Yoru · 改善" },
    { jp: ["澄む水に", "雑念落ちて", "星映る"], romaji: "sumu mizu ni / zatsunen ochite / hoshi utsuru", en: ["In clear, steady water", "all the noise sinks to the floor —", "only stars remain."], poet: "Yoru · 改善" },
    { jp: ["ひと雫", "重ねし日々が", "岩穿つ"], romaji: "hito shizuku / kasaneshi hibi ga / iwa ugatsu", en: ["One small drop each day —", "all the quiet days stacked up", "carve right through the stone."], poet: "Yoru · 改善" },
    { jp: ["峰越えて", "なお高き空", "風涼し"], romaji: "mine koete / nao takaki sora / kaze suzushi", en: ["Past one mountain ridge,", "a still higher sky opens —", "cool wind on my face."], poet: "Yoru · 改善" },
    { jp: ["削ぎ落とし", "残る一筋", "冴ゆる道"], romaji: "sogiotoshi / nokoru hitosuji / sayuru michi", en: ["Paring back the excess,", "just a single line remains —", "sharp, lucid, and true."], poet: "Yoru · 改善" },
    { jp: ["雪折れず", "しなやかに立つ", "青竹よ"], romaji: "yuki orezu / shinayaka ni tatsu / aotake yo", en: ["Unbroken by snow,", "bending lightly with the storm —", "green bamboo stands tall."], poet: "Yoru · 改善" },
    { jp: ["冬の根は", "人知れず伸び", "春を待つ"], romaji: "fuyu no ne wa / hitoshirezu nobi / haru wo matsu", en: ["Unseen in the frost,", "roots push deeper through the dark,", "readying for spring."], poet: "Yoru · 改善" },
    { jp: ["向かい風", "翼を鍛え", "雲の上"], romaji: "mukai kaze / tsubasa wo kitae / kumo no ue", en: ["Into the headwind,", "forging stronger wings to climb", "above every cloud."], poet: "Yoru · 改善" },
    { jp: ["火にくべて", "打つほど強き", "鋼かな"], romaji: "hi ni kubete / utsu hodo tsuyoki / hagane kana", en: ["Held inside the forge,", "every strike makes it more true —", "tempered into steel."], poet: "Yoru · 改善" },
    { jp: ["闇深し", "ならば自ら", "灯を掲ぐ"], romaji: "yami fukashi / naraba mizukara / hi wo kakagu", en: ["If the night runs deep,", "then I become my own flame", "and lift the lantern."], poet: "Yoru · 改善" },
    { jp: ["問いひとつ", "世界をひらく", "朝の窓"], romaji: "toi hitotsu / sekai wo hiraku / asa no mado", en: ["One sharper question", "throws the whole horizon wide —", "morning at the glass."], poet: "Yoru · 改善" },
    { jp: ["急がずに", "されど止まらず", "川は海"], romaji: "isogazu ni / saredo tomarazu / kawa wa umi", en: ["Never in a rush,", "yet never coming to a halt —", "the stream finds the sea."], poet: "Yoru · 改善" },
    { jp: ["墨をする", "昨日より濃く", "書く未来"], romaji: "sumi wo suru / kinou yori koku / kaku mirai", en: ["Grinding fresh dark ink,", "deeper than yesterday's stroke —", "writing what comes next."], poet: "Yoru · 改善" },
    { jp: ["頂きに", "立ちて見上ぐる", "次の星"], romaji: "itadaki ni / tachite miaguru / tsugi no hoshi", en: ["Reaching one summit,", "I stand and lift my eyes up", "to the next bright star."], poet: "Yoru · 改善" },
    { jp: ["初志抱き", "今日を新たに", "筆を執る"], romaji: "shoshi idaki / kyou wo arata ni / fude wo toru", en: ["Holding first intent,", "I begin today anew", "and lift up the brush."], poet: "Yoru · 改善" },
    { jp: ["明日の我", "今日の限界", "笑い越ゆ"], romaji: "asu no ware / kyou no genkai / warai koyu", en: ["Tomorrow's own self", "smiles at today's horizon", "and steps right past it."], poet: "Yoru · 改善" }
  ];

  var haikuJpEl = document.getElementById("haiku-jp");
  var haikuEnEl = document.getElementById("haiku-en");
  var haikuRomajiEl = document.getElementById("haiku-romaji");
  var haikuPoetEl = document.getElementById("haiku-poet");
  var haikuCounterEl = document.getElementById("haiku-counter");
  var haikuNextBtn = document.getElementById("haiku-next");

  function utcDayOrdinal(dateObj) {
    var days = Math.floor(Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate()) / 86400000);
    return 719163 + days;
  }

  var haikuIdx = utcDayOrdinal(new Date()) % KAIZEN_HAIKU.length;

  function renderHaiku(idx) {
    var item = KAIZEN_HAIKU[idx];
    if (!item) return;
    if (haikuJpEl) {
      haikuJpEl.textContent = "";
      item.jp.forEach(function (line) {
        var span = document.createElement("span");
        span.textContent = line;
        haikuJpEl.appendChild(span);
      });
    }
    if (haikuEnEl) {
      haikuEnEl.textContent = "";
      item.en.forEach(function (line) {
        var span = document.createElement("span");
        span.textContent = line;
        haikuEnEl.appendChild(span);
      });
    }
    if (haikuRomajiEl) haikuRomajiEl.textContent = item.romaji;
    if (haikuPoetEl) haikuPoetEl.textContent = "— " + item.poet;
    if (haikuCounterEl) {
      var n = String(idx + 1).padStart(2, "0");
      haikuCounterEl.textContent = n + " / " + KAIZEN_HAIKU.length;
    }
  }

  getActiveHaiku = function () {
    return KAIZEN_HAIKU[haikuIdx];
  };

  advanceHaiku = function () {
    haikuIdx = (haikuIdx + 1) % KAIZEN_HAIKU.length;
    renderHaiku(haikuIdx);
  };

  if (haikuJpEl && haikuEnEl) {
    renderHaiku(haikuIdx);
    if (haikuNextBtn) {
      haikuNextBtn.addEventListener("click", advanceHaiku);
    }
  }
})();

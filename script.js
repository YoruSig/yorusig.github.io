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
  var PHRASES = ["PhD student in Machine Learning", "Quant ML Researcher", "Building Yoru & Shikigami"];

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
})();

(function () {
  "use strict";

  var THEME_STORAGE_KEY = "yorusig-theme";
  var MOTION_STORAGE_KEY = "yorusig-motion";
  var root = document.documentElement;
  var darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
  var reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");

  root.classList.add("js-enabled");

  /* ========================================================================
     1. Accessible Light / Dark Theme Toggle (Washi Light <-> Yoru Dark)
     ======================================================================== */
  var themeToggle = document.getElementById("theme-toggle");
  var themeLabel = themeToggle ? themeToggle.querySelector(".theme-label") : null;
  var colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');

  function getSystemTheme() {
    return darkMedia.matches ? "dark" : "light";
  }

  function getEffectiveTheme() {
    return root.dataset.theme || getSystemTheme();
  }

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

  function syncThemeUI(theme) {
    var isDark = theme === "dark";
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to Washi Light theme" : "Switch to Yoru Dark theme"
      );
    }
    if (themeLabel) {
      themeLabel.textContent = isDark ? "Washi Light" : "Yoru Dark";
    }
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute("content", root.dataset.theme || "light dark");
    }
  }

  function applyTheme(nextTheme, persist) {
    root.dataset.theme = nextTheme;
    if (persist) {
      writeStorage(THEME_STORAGE_KEY, nextTheme);
    }
    syncThemeUI(nextTheme);
  }

  // Initial sync on load
  syncThemeUI(getEffectiveTheme());

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var current = getEffectiveTheme();
      var next = current === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  // Follow live OS preference changes when not explicitly overridden
  if (typeof darkMedia.addEventListener === "function") {
    darkMedia.addEventListener("change", function () {
      if (!root.dataset.theme) {
        syncThemeUI(getSystemTheme());
      }
    });
  }

  // Keep multiple tabs synchronized
  window.addEventListener("storage", function (event) {
    if (event.key === THEME_STORAGE_KEY) {
      if (event.newValue === "light" || event.newValue === "dark") {
        root.dataset.theme = event.newValue;
      } else {
        delete root.dataset.theme;
      }
      syncThemeUI(getEffectiveTheme());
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
})();

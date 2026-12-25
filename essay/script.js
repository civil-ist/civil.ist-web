/* ==========================================================================
   Civilist Flagship Essay — Lightweight Editorial Interactions
   ========================================================================== */

(function () {
  "use strict";

  const DESKTOP_BP = 1100;

  const rail = document.getElementById("rail");
  const railFill = document.getElementById("rail-fill");
  const railLinks = Array.from(document.querySelectorAll(".rail-link"));
  const topline = document.getElementById("topline");
  const topbar = document.getElementById("topbar");
  const hero = document.getElementById("top");
  const sections = Array.from(document.querySelectorAll("[data-section]"));

  const tocOpenBtn = document.getElementById("toc-open");
  const tocDialog = document.getElementById("toc-dialog");
  const tocCloseBtn = document.getElementById("toc-close");
  const tocDialogLinks = Array.from(document.querySelectorAll(".toc-dialog-list a"));

  const nrefs = Array.from(document.querySelectorAll(".nref"));
  const sidenotes = Array.from(document.querySelectorAll(".sidenote"));
  const themeToggles = Array.from(document.querySelectorAll("[data-theme-toggle]"));
  const themeColorMeta = document.getElementById("theme-color");
  const THEME_KEY = "civilist-theme";
  const LEGACY_KEY = "civilist-essay-theme";
  const darkMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getEffectiveTheme() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === "dark" || explicit === "light") return explicit;
    return darkMedia && darkMedia.matches ? "dark" : "light";
  }

  function syncThemeUI() {
    const current = getEffectiveTheme();
    const isDark = current === "dark";
    const nextLabel = isDark ? "Switch to light theme" : "Switch to dark theme";
    themeToggles.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", nextLabel);
      btn.setAttribute("title", nextLabel);
    });
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", isDark ? "#0f1115" : "#ffffff");
    }
  }

  themeToggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = getEffectiveTheme() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
        localStorage.removeItem(LEGACY_KEY);
      } catch {}
      syncThemeUI();
    });
  });

  if (darkMedia && typeof darkMedia.addEventListener === "function") {
    darkMedia.addEventListener("change", () => {
      if (!document.documentElement.dataset.theme) {
        syncThemeUI();
      }
    });
  }

  syncThemeUI();

  function isDesktop() {
    return window.innerWidth >= DESKTOP_BP;
  }

  function layoutSidenotes() {
    if (!isDesktop()) {
      sidenotes.forEach((note) => {
        note.style.top = "";
      });
      return;
    }

    const cols = new Map();
    sidenotes.forEach((note) => {
      const col = note.closest(".col");
      if (!col) return;
      if (!cols.has(col)) cols.set(col, []);
      cols.get(col).push(note);
    });

    cols.forEach((notes, col) => {
      const colRect = col.getBoundingClientRect();
      let minTop = 0;
      const MIN_GAP = 16;

      notes.forEach((note) => {
        const id = note.id;
        const ref = document.querySelector(`.nref[aria-controls="${id}"]`);
        if (!ref) return;

        const refRect = ref.getBoundingClientRect();
        const idealTop = Math.max(0, refRect.top - colRect.top - 4);
        const placedTop = Math.max(idealTop, minTop);

        note.style.top = `${Math.round(placedTop)}px`;
        minTop = placedTop + note.offsetHeight + MIN_GAP;
      });
    });
  }

  nrefs.forEach((ref) => {
    const targetId = ref.getAttribute("aria-controls");
    const note = targetId ? document.getElementById(targetId) : null;
    if (!note) return;

    ref.addEventListener("mouseenter", () => {
      if (isDesktop()) {
        ref.classList.add("is-hovered");
        note.classList.add("is-hovered");
      }
    });

    ref.addEventListener("mouseleave", () => {
      ref.classList.remove("is-hovered");
      note.classList.remove("is-hovered");
    });

    note.addEventListener("mouseenter", () => {
      if (isDesktop()) {
        ref.classList.add("is-hovered");
        note.classList.add("is-hovered");
      }
    });

    note.addEventListener("mouseleave", () => {
      ref.classList.remove("is-hovered");
      note.classList.remove("is-hovered");
    });

    ref.addEventListener("click", (e) => {
      if (isDesktop()) {
        e.preventDefault();
        return;
      }
      const isOpen = note.classList.toggle("is-open");
      ref.setAttribute("aria-expanded", String(isOpen));
    });
  });

  let ticking = false;

  function updateScrollUI() {
    ticking = false;

    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;

    if (topline) {
      topline.style.width = `${(progress * 100).toFixed(2)}%`;
    }

    const pastHero = hero
      ? hero.getBoundingClientRect().bottom < window.innerHeight * 0.3
      : scrollY > 400;

    if (rail) {
      rail.classList.toggle("is-visible", pastHero);
    }
    if (topbar) {
      topbar.classList.toggle("is-visible", pastHero);
    }
    document.body.classList.toggle("has-topbar", pastHero);

    const triggerOffset = window.innerHeight * 0.32;
    let activeIdx = 0;

    sections.forEach((sec, idx) => {
      if (sec.getBoundingClientRect().top <= triggerOffset) {
        activeIdx = idx;
      }
    });

    const activeId = sections[activeIdx] ? sections[activeIdx].id : "";

    railLinks.forEach((link, idx) => {
      const isActive = idx === activeIdx;
      const isPassed = idx < activeIdx;
      link.classList.toggle("is-active", isActive);
      link.classList.toggle("is-passed", isPassed);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    tocDialogLinks.forEach((link) => {
      const href = link.getAttribute("href");
      link.classList.toggle("is-active", href === `#${activeId}`);
    });

    if (railFill && sections.length > 0) {
      const firstTop = sections[0].getBoundingClientRect().top + scrollY;
      const lastSection = sections[sections.length - 1];
      const endY =
        lastSection.getBoundingClientRect().top +
        scrollY +
        lastSection.offsetHeight -
        window.innerHeight * 0.6;
      const span = Math.max(1, endY - firstTop);
      const railPct = Math.min(1, Math.max(0, (scrollY - firstTop + window.innerHeight * 0.25) / span));
      railFill.style.height = `${(railPct * 100).toFixed(1)}%`;
    }
  }

  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollUI);
      ticking = true;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    layoutSidenotes();
    updateScrollUI();
  });

  if (tocOpenBtn && tocDialog && tocCloseBtn) {
    tocOpenBtn.addEventListener("click", () => {
      if (typeof tocDialog.showModal === "function") {
        tocDialog.showModal();
      }
    });

    tocCloseBtn.addEventListener("click", () => {
      tocDialog.close();
    });

    tocDialog.addEventListener("click", (e) => {
      if (e.target === tocDialog) {
        tocDialog.close();
      }
    });

    tocDialogLinks.forEach((link) => {
      link.addEventListener("click", () => {
        tocDialog.close();
      });
    });
  }

  const citeBtn = document.getElementById("cite-btn");
  const printBtn = document.getElementById("print-btn");
  const colophonNote = document.getElementById("colophon-note");

  if (citeBtn && colophonNote) {
    citeBtn.addEventListener("click", async () => {
      const url = window.location.href.split("#")[0];
      const citation = `Civilist, "Beyond Flat Chat and Single Keys: Translating Real Organizations into the Digital Realm," November 2026, ${url}`;
      try {
        await navigator.clipboard.writeText(citation);
        colophonNote.textContent = "Citation copied to clipboard.";
      } catch {
        colophonNote.textContent = citation;
      }
      window.setTimeout(() => {
        if (colophonNote.textContent === "Citation copied to clipboard.") {
          colophonNote.textContent = "";
        }
      }, 3200);
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  function init() {
    layoutSidenotes();
    updateScrollUI();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(init);
  }
  window.addEventListener("load", init);
  init();
})();

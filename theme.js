/* ==========================================================================
   Civilist Shared Theme Toggle (Automatic + Manual Override)
   Synchronizes light/dark preference across /, /essay/, and /privacy/.
   ========================================================================== */

(function () {
  "use strict";

  const THEME_KEY = "civilist-theme";
  const LEGACY_KEY = "civilist-essay-theme";
  const toggles = Array.from(document.querySelectorAll("[data-theme-toggle]"));
  const themeColorMeta = document.getElementById("theme-color");
  const darkMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getEffectiveTheme() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === "dark" || explicit === "light") return explicit;
    return darkMedia && darkMedia.matches ? "dark" : "light";
  }

  function syncThemeUI() {
    const isDark = getEffectiveTheme() === "dark";
    const nextLabel = isDark ? "Switch to light theme" : "Switch to dark theme";

    toggles.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", nextLabel);
      btn.setAttribute("title", nextLabel);
    });

    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", isDark ? "#0f1115" : "#ffffff");
    }
  }

  toggles.forEach((btn) => {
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
})();

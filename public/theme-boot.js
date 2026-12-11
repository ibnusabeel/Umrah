/*
 * Pre-hydration boot script (T-002, ARCH §Data flow 1).
 *
 * Loaded with next/script strategy="beforeInteractive" from this external, self-hosted file —
 * NOT an inline script — so CSP can stay `script-src 'self'` (ARCH §Security model).
 * (Lives in public/, served as /theme-boot.js; next-pwa precaches public/** so it is offline-ready.)
 *
 * Contract with stores/prefs.ts: reads `ub.prefs.v1` = `{ state: { lang, theme }, version: 1 }`,
 * then sets <html lang dir class data-theme>. Server HTML always ships lang="th" dir="ltr";
 * the script mutates attributes before React hydrates and never changes element structure.
 * Everything is guarded: a corrupt value keeps the defaults.
 */
(function () {
  var root = document.documentElement;
  if (!root) return;
  var lang = "th";
  var theme = "system";
  try {
    var raw = window.localStorage.getItem("ub.prefs.v1");
    if (raw) {
      var parsed = JSON.parse(raw);
      var state = parsed && parsed.state ? parsed.state : {};
      if (state.lang === "th" || state.lang === "en" || state.lang === "ar") lang = state.lang;
      if (state.theme === "system" || state.theme === "light" || state.theme === "dark") theme = state.theme;
    }
  } catch (e) {
    // private mode / disabled storage: defaults are correct for a fresh install.
  }
  var prefersDark = false;
  try {
    prefersDark = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  } catch (e) {
    prefersDark = false;
  }
  var dark = theme === "dark" || (theme === "system" && prefersDark);
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  // S-24 boot label (B-001): all three strings are server-rendered; CSS shows the stored one.
  // Set before paint so a returning EN/AR user never sees a Thai flash.
  root.setAttribute("data-boot-lang", lang);
  if (dark) {
    root.classList.add("dark");
    root.setAttribute("data-theme", "dark");
  } else {
    root.classList.remove("dark");
    root.setAttribute("data-theme", "light");
  }
  // Keep theme-color in step before hydration (Next cannot know the stored choice).
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#17140F" : "#FFF8F0");
})();

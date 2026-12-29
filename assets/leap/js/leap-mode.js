/* ==========================================================================
   LEAP Experience V2 — Shared Environment Mode Helper
   Separates explicit Client Demonstration mode from Production mode.
   Production NEVER silently falls back to mock/demo data on API failure.
   Demo mode activates ONLY when:
     1) URL contains ?demo=1 (remembered for the current tab via sessionStorage)
     2) window.LEAP_DEMO_MODE === true
     3) Server GET /api/config explicitly returns { demoMode: true }
   Passing ?demo=0 explicitly clears the tab demo flag.
   ========================================================================== */
(function () {
  "use strict";
  const KEY = "leap_demo_mode_tab";
  let cachedPromise = null;

  function readQueryFlag() {
    try {
      const p = new URLSearchParams(window.location.search).get("demo");
      if (p === "1" || p === "true") {
        sessionStorage.setItem(KEY, "1");
        return true;
      }
      if (p === "0" || p === "false") {
        sessionStorage.removeItem(KEY);
        return false;
      }
      return sessionStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  }

  function isLocalDemoFlag() {
    return window.LEAP_DEMO_MODE === true || readQueryFlag();
  }

  function getConfig() {
    if (cachedPromise) return cachedPromise;
    const localDemo = isLocalDemoFlag();
    cachedPromise = fetch("/api/config", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (cfg && typeof cfg === "object") {
          return {
            demoMode: Boolean(cfg.demoMode) || localDemo,
            databaseConfigured: Boolean(cfg.databaseConfigured),
            pesapalConfigured: Boolean(cfg.pesapalConfigured),
            mpesaConfirmed: Boolean(cfg.mpesaConfirmed),
            mpesaTillNumber: cfg.mpesaTillNumber || null,
            mpesaTillName: cfg.mpesaTillName || null,
            emailConfigured: Boolean(cfg.emailConfigured),
            apiReachable: true,
          };
        }
        return {
          demoMode: localDemo,
          databaseConfigured: false,
          pesapalConfigured: false,
          mpesaConfirmed: false,
          mpesaTillNumber: null,
          mpesaTillName: null,
          emailConfigured: false,
          apiReachable: false,
        };
      })
      .catch(function () {
        return {
          demoMode: localDemo,
          databaseConfigured: false,
          pesapalConfigured: false,
          mpesaConfirmed: false,
          mpesaTillNumber: null,
          mpesaTillName: null,
          emailConfigured: false,
          apiReachable: false,
        };
      });
    return cachedPromise;
  }

  function demoUrl(path) {
    if (!isLocalDemoFlag()) return path;
    const [base, hash] = path.split("#");
    const sep = base.includes("?") ? "&" : "?";
    return base + sep + "demo=1" + (hash ? "#" + hash : "");
  }

  window.LEAP_MODE = { isLocalDemoFlag, getConfig, demoUrl };
})();

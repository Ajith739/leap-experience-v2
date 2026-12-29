/* ==========================================================================
   LEAP Experience V2 — Shared Environment Mode Helper
   Separates explicit Client Preview / Demonstration mode from Production.

   Priority order (strictly explicit — NEVER falls back to demo on errors):
     1) URL ?demo=0 / ?demo=false explicitly disables demo for this tab.
     2) URL ?demo=1 / ?demo=true explicitly enables demo for this tab.
     3) window.LEAP_ENV.demoMode === true (set on the client-preview branch)
        enables Client Preview across EVERY page with NO query param needed
        and NO calls to unavailable /api/* endpoints.
     4) Tab sessionStorage (remembered only when user passed ?demo=1).
     5) Server GET /api/config { demoMode: true } (when running npm run dev:demo).
   ========================================================================== */
(function () {
  "use strict";
  const KEY = "leap_demo_mode_tab";
  let cachedPromise = null;

  function envDemoFlag() {
    return Boolean(window.LEAP_ENV && window.LEAP_ENV.demoMode === true);
  }

  function readQueryOverride() {
    try {
      const p = new URLSearchParams(window.location.search).get("demo");
      if (p === "0" || p === "false") {
        sessionStorage.removeItem(KEY);
        return false;
      }
      if (p === "1" || p === "true") {
        sessionStorage.setItem(KEY, "1");
        return true;
      }
      if (sessionStorage.getItem(KEY) === "1") return true;
    } catch {}
    return null;
  }

  function isLocalDemoFlag() {
    const q = readQueryOverride();
    if (q === false) return false;
    if (q === true) return true;
    return window.LEAP_DEMO_MODE === true || envDemoFlag();
  }

  function mountPreviewPill() {
    if (!isLocalDemoFlag()) return;
    const render = function () {
      if (document.getElementById("leap-preview-pill") || !document.body) return;
      const pill = document.createElement("div");
      pill.id = "leap-preview-pill";
      pill.className = "leap-preview-pill leap-no-print";
      pill.setAttribute("role", "status");
      pill.setAttribute("aria-label", "Client Preview mode active — sample data only");
      pill.innerHTML = '<span class="leap-preview-pill__dot" aria-hidden="true"></span><span>Client Preview &middot; Sample Data</span>';
      document.body.appendChild(pill);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", render, { once: true });
    } else {
      render();
    }
  }

  function getConfig() {
    if (cachedPromise) return cachedPromise;
    const demoActive = isLocalDemoFlag();

    // When Client Preview / Demo is explicitly enabled (via leap-env.js or ?demo=1),
    // resolve immediately without hitting unavailable /api/config (zero 404 console noise).
    if (demoActive) {
      mountPreviewPill();
      cachedPromise = Promise.resolve({
        mode: "preview",
        demoMode: true,
        databaseConfigured: false,
        pesapalConfigured: false,
        mpesaConfirmed: false,
        mpesaTillNumber: null,
        mpesaTillName: null,
        emailConfigured: false,
        apiReachable: false,
      });
      return cachedPromise;
    }

    cachedPromise = fetch("/api/config", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (cfg && typeof cfg === "object") {
          const serverDemo = Boolean(cfg.demoMode);
          if (serverDemo) mountPreviewPill();
          return {
            mode: serverDemo ? "preview" : "production",
            demoMode: serverDemo,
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
          mode: "production",
          demoMode: false,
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
          mode: "production",
          demoMode: false,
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
    if (!isLocalDemoFlag() || envDemoFlag()) return path;
    const parts = path.split("#");
    const base = parts[0];
    const hash = parts[1];
    const sep = base.indexOf("?") !== -1 ? "&" : "?";
    return base + sep + "demo=1" + (hash ? "#" + hash : "");
  }

  // Mount indicator immediately across every page when preview mode is active
  mountPreviewPill();

  window.LEAP_MODE = { isLocalDemoFlag: isLocalDemoFlag, envDemoFlag: envDemoFlag, getConfig: getConfig, demoUrl: demoUrl };
})();

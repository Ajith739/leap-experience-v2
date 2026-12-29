/* ==========================================================================
   LEAP Experience V2 — Explicit Environment Mode
   - Branch: client-preview (dedicated Client-Review Preview deployment)
   - Production branch (main) MUST keep mode = "production", demoMode = false.
   ========================================================================== */
window.LEAP_ENV = Object.freeze({
  mode: "preview",
  demoMode: true,
});

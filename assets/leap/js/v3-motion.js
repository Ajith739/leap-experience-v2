/* ==========================================================================
   LEAP Experience V3 — Public Visitor Editorial Motion Layer
   - Uses lightweight IntersectionObserver (zero scroll hijacking).
   - Never leaves content hidden: immediate reveal fallback if unsupported
     or prefers-reduced-motion is enabled.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var reduced = false;
    try {
      reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    if (reduced || typeof IntersectionObserver === "undefined") return;

    var targets = document.querySelectorAll(
      ".leap-module-card, .leap-sw-tracker, .leap-sw-progress-card, .leap-res-card, .leap-faq-item"
    );
    if (!targets.length) return;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.remove("is-pre");
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    targets.forEach(function (el, idx) {
      var rect = el.getBoundingClientRect();
      // Only defer elements genuinely below the initial viewport fold
      if (rect.top > window.innerHeight * 0.92) {
        el.classList.add("v3-pub-reveal", "is-pre");
        el.style.transitionDelay = Math.min((idx % 3) * 70, 180) + "ms";
        io.observe(el);
      }
    });

    // Safety net: ensure nothing stays hidden after 1.5s
    setTimeout(function () {
      document.querySelectorAll(".v3-pub-reveal.is-pre").forEach(function (el) {
        el.classList.remove("is-pre");
        el.classList.add("is-in");
      });
    }, 1500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ==========================================================================
   LEAP Experience V2 — Public Visitor Previous / Next Navigation & Offline Bar
   Explicit sequence across public pages + keyboard Alt+ArrowLeft / Right.
   Preserves existing header, footer, GSAP animations, and browser history.
   ========================================================================== */
(function () {
  "use strict";

  var SEQUENCE = [
    { href: "index.html", match: ["/", "/index.html"], label: "Home" },
    { href: "about-us.html", match: ["/about-us.html", "/about-us"], label: "About LEAP" },
    { href: "programme.html", match: ["/programme.html", "/programme"], label: "Programme overview" },
    { href: "sample-week.html", match: ["/sample-week.html", "/sample-week"], label: "Sample week" },
    { href: "free-resources.html", match: ["/free-resources.html", "/free-resources"], label: "Free resources" },
    { href: "check.html", match: ["/check.html", "/check"], label: "Check a certificate" },
    { href: "register.html", match: ["/register.html", "/register"], label: "Apply for LEAP" },
    { href: "help.html", match: ["/help.html", "/help"], label: "Help & FAQs" },
    { href: "privacy-policy.html", match: ["/privacy-policy.html", "/privacy", "/privacy-policy"], label: "Privacy notice" },
    { href: "sign-in.html", match: ["/sign-in.html", "/sign-in"], label: "Sign in" }
  ];

  var ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';

  function initOfflineStrip() {
    if (document.getElementById("leap-public-offline")) return;
    var bar = document.createElement("div");
    bar.id = "leap-public-offline";
    bar.className = "leap-offline-bar";
    bar.setAttribute("role", "status");
    bar.setAttribute("aria-live", "assertive");
    bar.hidden = navigator.onLine;
    bar.textContent = "You are offline. Keep reading; wait for the connection before sending.";
    document.body.insertBefore(bar, document.body.firstChild);

    function sync() { bar.hidden = navigator.onLine; }
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
  }

  function initPrevNext() {
    var path = window.location.pathname || "/";
    if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    var idx = -1;
    for (var i = 0; i < SEQUENCE.length; i++) {
      if (SEQUENCE[i].match.indexOf(path) !== -1) { idx = i; break; }
    }
    if (idx === -1) return;
    if (document.getElementById("leap-public-prevnext")) return;

    var prev = idx > 0 ? SEQUENCE[idx - 1] : null;
    var next = idx < SEQUENCE.length - 1 ? SEQUENCE[idx + 1] : null;

    var main = document.getElementById("main-content");
    if (!main) return;

    var wrap = document.createElement("div");
    wrap.id = "leap-public-prevnext";
    wrap.className = "leap-pn-wrap";

    var prevHtml = prev
      ? '<a href="' + prev.href + '" class="leap-pn-btn" data-leap-pn="prev" aria-label="Previous: ' + prev.label + '">' +
          '<span class="leap-pn-icon">' + ARROW_L + '</span>' +
          '<span class="leap-pn-text"><span class="leap-pn-dir">Previous</span><span class="leap-pn-label">' + prev.label + '</span></span>' +
        '</a>'
      : '<div class="leap-pn-btn leap-pn-btn--disabled" aria-disabled="true">' +
          '<span class="leap-pn-icon">' + ARROW_L + '</span>' +
          '<span class="leap-pn-text"><span class="leap-pn-dir">Previous</span><span class="leap-pn-label">Start of website</span></span>' +
        '</div>';

    var nextHtml = next
      ? '<a href="' + next.href + '" class="leap-pn-btn leap-pn-btn--next" data-leap-pn="next" aria-label="Next: ' + next.label + '">' +
          '<span class="leap-pn-text"><span class="leap-pn-dir">Next</span><span class="leap-pn-label">' + next.label + '</span></span>' +
          '<span class="leap-pn-icon">' + ARROW_R + '</span>' +
        '</a>'
      : '<div class="leap-pn-btn leap-pn-btn--next leap-pn-btn--disabled" aria-disabled="true">' +
          '<span class="leap-pn-text"><span class="leap-pn-dir">Next</span><span class="leap-pn-label">End of website</span></span>' +
          '<span class="leap-pn-icon">' + ARROW_R + '</span>' +
        '</div>';

    wrap.innerHTML = '<div class="container"><nav class="leap-pn-nav" aria-label="Previous and next page navigation">' + prevHtml + nextHtml + '</nav></div>';
    main.parentNode.insertBefore(wrap, main.nextSibling);

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" && prev) {
        e.preventDefault();
        window.location.href = prev.href;
      } else if (e.key === "ArrowRight" && next) {
        e.preventDefault();
        window.location.href = next.href;
      }
    });
  }

  function init() {
    initOfflineStrip();
    initPrevNext();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

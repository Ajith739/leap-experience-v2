/* ==========================================================================
   LEAP Experience V2 — Explicit Previous / Next Navigation & Dirty-Form Guard
   Maintains separate sequences for Visitor, Participant and Staff pages.
   Never navigates participants into restricted staff screens.
   Never auto-completes learning activities when clicking Next.
   ========================================================================== */
(function (global) {
  "use strict";

  var isDirtyCheckers = [];

  function registerDirtyGuard(fn) {
    if (typeof fn === "function") isDirtyCheckers.push(fn);
  }

  function hasUnsavedChanges() {
    return isDirtyCheckers.some(function (fn) {
      try { return Boolean(fn()); } catch { return false; }
    });
  }

  global.addEventListener("beforeunload", function (e) {
    if (hasUnsavedChanges()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  var ARROW_LEFT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>';
  var ARROW_RIGHT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';

  function getNeighbors(portal, pathname) {
    var router = global.LEAP_ROUTER;
    var seq = portal === "staff"
      ? router.STAFF_ROUTES
      : (portal === "participant" ? router.PARTICIPANT_ROUTES : router.VISITOR_ROUTES);
    var idx = router.findSequenceIndex(seq, pathname || global.location.pathname);
    if (idx === -1) return { prev: null, next: null, index: -1, total: seq.length };
    return {
      prev: idx > 0 ? seq[idx - 1] : null,
      next: idx < seq.length - 1 ? seq[idx + 1] : null,
      index: idx,
      total: seq.length
    };
  }

  function confirmNavigate(href) {
    if (hasUnsavedChanges()) {
      var ok = global.confirm("You have unsaved changes on this page. Leave without saving?");
      if (!ok) return false;
    }
    global.location.href = href;
    return true;
  }

  function renderPrevNextHtml(portal, pathname, opts) {
    opts = opts || {};
    var n = opts.customNeighbors || getNeighbors(portal, pathname);
    if (!n.prev && !n.next) return "";

    var prevHref = n.prev ? global.LEAP_ROUTER.resolveUrl(n.prev.path) : "";
    var nextHref = n.next ? global.LEAP_ROUTER.resolveUrl(n.next.path) : "";

    var prevHtml = n.prev
      ? '<a href="' + prevHref + '" class="lms-prevnext__btn" data-lms-nav-dir="prev" aria-label="Previous: ' + n.prev.label + '">' +
          '<span class="lms-prevnext__icon">' + ARROW_LEFT + '</span>' +
          '<span class="lms-prevnext__text"><span class="lms-prevnext__dir">Previous</span><span class="lms-prevnext__label">' + n.prev.label + '</span></span>' +
        '</a>'
      : '<div class="lms-prevnext__btn lms-prevnext__btn--disabled" aria-disabled="true">' +
          '<span class="lms-prevnext__icon">' + ARROW_LEFT + '</span>' +
          '<span class="lms-prevnext__text"><span class="lms-prevnext__dir">Previous</span><span class="lms-prevnext__label">Start of section</span></span>' +
        '</div>';

    var nextHtml = n.next
      ? '<a href="' + nextHref + '" class="lms-prevnext__btn lms-prevnext__btn--next" data-lms-nav-dir="next" aria-label="Next: ' + n.next.label + '">' +
          '<span class="lms-prevnext__text"><span class="lms-prevnext__dir">Next</span><span class="lms-prevnext__label">' + n.next.label + '</span></span>' +
          '<span class="lms-prevnext__icon">' + ARROW_RIGHT + '</span>' +
        '</a>'
      : '<div class="lms-prevnext__btn lms-prevnext__btn--next lms-prevnext__btn--disabled" aria-disabled="true">' +
          '<span class="lms-prevnext__text"><span class="lms-prevnext__dir">Next</span><span class="lms-prevnext__label">End of section</span></span>' +
          '<span class="lms-prevnext__icon">' + ARROW_RIGHT + '</span>' +
        '</div>';

    return '<nav class="lms-prevnext lms-no-print" aria-label="Page sequence navigation">' + prevHtml + nextHtml + '</nav>';
  }

  function bindPrevNext(container, portal, pathname) {
    if (!container) return;
    container.querySelectorAll("a[data-lms-nav-dir]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (hasUnsavedChanges()) {
          e.preventDefault();
          confirmNavigate(a.getAttribute("href"));
        }
      });
    });

    // Keyboard shortcuts: Alt+ArrowLeft / Alt+ArrowRight
    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft") {
        var prev = container.querySelector('a[data-lms-nav-dir="prev"]');
        if (prev) { e.preventDefault(); confirmNavigate(prev.getAttribute("href")); }
      } else if (e.key === "ArrowRight") {
        var next = container.querySelector('a[data-lms-nav-dir="next"]');
        if (next) { e.preventDefault(); confirmNavigate(next.getAttribute("href")); }
      }
    });
  }

  global.LEAP_NAV = {
    registerDirtyGuard: registerDirtyGuard,
    hasUnsavedChanges: hasUnsavedChanges,
    getNeighbors: getNeighbors,
    renderPrevNextHtml: renderPrevNextHtml,
    bindPrevNext: bindPrevNext,
    confirmNavigate: confirmNavigate
  };
})(window);

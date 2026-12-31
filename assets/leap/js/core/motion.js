/* ==========================================================================
   LEAP Experience V3 — Coordinated LMS Motion Engine
   - Fast, purposeful application motion (transform & opacity only).
   - Never hides content indefinitely; honors prefers-reduced-motion.
   - Animates SVG radial donut rings, progress bars, KPI entrances & staggers.
   ========================================================================== */
(function (global) {
  "use strict";

  var REDUCED = false;
  try {
    REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {}

  function animateDonuts(root) {
    if (!root) return;
    var rings = root.querySelectorAll("circle[data-target-offset]");
    rings.forEach(function (c) {
      var target = c.getAttribute("data-target-offset");
      if (REDUCED) {
        c.style.strokeDashoffset = target;
        return;
      }
      requestAnimationFrame(function () {
        c.style.transition = "stroke-dashoffset 0.72s cubic-bezier(0.22, 1, 0.36, 1)";
        c.style.strokeDashoffset = target;
      });
    });
  }

  function animateBars(root) {
    if (!root || REDUCED) return;
    var fills = root.querySelectorAll(".lms-progress-fill, .st-bar");
    fills.forEach(function (el) {
      var isWidth = el.classList.contains("lms-progress-fill");
      var prop = isWidth ? "width" : "height";
      var target = el.style[prop];
      if (!target || target === "0%" || target === "0px") return;
      el.style[prop] = isWidth ? "0%" : "4px";
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          el.style[prop] = target;
        });
      });
    });
  }

  function revealStagger(root) {
    if (!root || REDUCED || typeof root.animate !== "function") return;
    var items = root.querySelectorAll(":scope > *, .lms-kpi, .pt-cert-card, .lms-mod-card, .st-report-card");
    Array.prototype.slice.call(items, 0, 12).forEach(function (el, i) {
      try {
        el.animate(
          [
            { opacity: 0.01, transform: "translateY(8px)" },
            { opacity: 1, transform: "translateY(0)" }
          ],
          {
            duration: 280,
            delay: Math.min(i * 28, 180),
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "backwards"
          }
        );
      } catch {}
    });
  }

  function buildDonutSvg(pct, opts) {
    opts = opts || {};
    var size = opts.size || 92;
    var stroke = opts.stroke || 8;
    var r = (size - stroke) / 2;
    var circ = 2 * Math.PI * r;
    var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    var targetOffset = circ * (1 - clamped / 100);
    var color = opts.color || (clamped >= 80 ? "#1F7A46" : "#F44A27");
    var track = opts.track || "#EFEFED";
    var show80Tick = opts.show80Tick !== false;
    var cx = size / 2;
    var cy = size / 2;

    // 80% tick positioned clockwise from 12 o'clock (-90deg)
    var tickHtml = "";
    if (show80Tick) {
      var angle = (0.8 * 360 - 90) * (Math.PI / 180);
      var x1 = cx + Math.cos(angle) * (r - stroke / 2 - 2);
      var y1 = cy + Math.sin(angle) * (r - stroke / 2 - 2);
      var x2 = cx + Math.cos(angle) * (r + stroke / 2 + 2);
      var y2 = cy + Math.sin(angle) * (r + stroke / 2 + 2);
      tickHtml = '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#0C0C0C" stroke-width="2.2" stroke-linecap="round"/>';
    }

    return (
      '<svg class="pt-donut" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="' + clamped + '% progress">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + track + '" stroke-width="' + stroke + '"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round"' +
          ' stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + circ.toFixed(2) + '"' +
          ' data-target-offset="' + targetOffset.toFixed(2) + '"' +
          ' transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
        tickHtml +
        '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="' + (size < 84 ? 14 : 18) + '" font-weight="700" fill="' + (opts.textColor || "#0C0C0C") + '">' + clamped + '%</text>' +
      '</svg>'
    );
  }

  function runPageEntrance(bodyEl) {
    if (!bodyEl) return;
    revealStagger(bodyEl.firstElementChild || bodyEl);
    animateDonuts(bodyEl);
    animateBars(bodyEl);
  }

  global.LEAP_MOTION = {
    reduced: REDUCED,
    animateDonuts: animateDonuts,
    animateBars: animateBars,
    revealStagger: revealStagger,
    buildDonutSvg: buildDonutSvg,
    runPageEntrance: runPageEntrance
  };
})(window);

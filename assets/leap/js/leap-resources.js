/* ==========================================================================
   LEAP Experience V2 — Free Resources Library Controller
   - Exact 9 client prototype catalogue entries shown strictly in Demo mode
     (?demo=1 or server ENABLE_DEMO_MODE=true), sorted newest first.
     Expected counts: All Types = 9 | Recorded Talks = 3 | Sermon Notes = 2
                      Reading Lists = 2 | Devotional Guides = 2.
   - Dates match client prototype display text verbatim (no invented years).
   - Large-file advisory matches verbatim: "Large file. Use Wi-Fi if you can."
   - Production mode: reads strictly from GET /api/resources. Never silently
     falls back to example catalogue entries on errors or unconfigured DB.
   ========================================================================== */
(function () {
  "use strict";

  const CATEGORY_LABELS = {
    "recorded-talks": "Recorded talk",
    "sermon-notes": "Sermon notes",
    "reading-lists": "Reading list",
    "devotional-guides": "Devotional guide",
  };

  // Exact 9 client-supplied catalogue examples (demonstration mode ONLY), newest first
  const CLIENT_DEMO_CATALOGUE = [
    { id: "ex-01", title: "Recorded talk: Integrity when nobody is watching", categorySlug: "recorded-talks", fileType: "MP3", sizeLabel: "17.1 MB", extra: "36:20", addedLabel: "added Fri 18 Sep", largeFile: true },
    { id: "ex-02", title: "Sermon notes: Servant leadership in Mark 10", categorySlug: "sermon-notes", fileType: "PDF", sizeLabel: "310 KB", extra: "", addedLabel: "added Mon 14 Sep", largeFile: false },
    { id: "ex-03", title: "Recorded talk: Leading when resources are few", categorySlug: "recorded-talks", fileType: "MP3", sizeLabel: "22.4 MB", extra: "47:10", addedLabel: "added Wed 9 Sep", largeFile: true },
    { id: "ex-04", title: "A leadership reading list", categorySlug: "reading-lists", fileType: "PDF", sizeLabel: "120 KB", extra: "24 books", addedLabel: "added Thu 3 Sep", largeFile: false },
    { id: "ex-05", title: "Devotional guide: 30 days in Nehemiah", categorySlug: "devotional-guides", fileType: "PDF", sizeLabel: "650 KB", extra: "", addedLabel: "added Thu 27 Aug", largeFile: false },
    { id: "ex-06", title: "Recorded talk: Raising the next leaders", categorySlug: "recorded-talks", fileType: "MP3", sizeLabel: "19.8 MB", extra: "41:05", addedLabel: "added Wed 12 Aug", largeFile: true },
    { id: "ex-07", title: "Sermon notes: Faithful in small things, Genesis 39", categorySlug: "sermon-notes", fileType: "PDF", sizeLabel: "280 KB", extra: "", addedLabel: "added Thu 30 Jul", largeFile: false },
    { id: "ex-08", title: "Reading list: Leading in church and at work", categorySlug: "reading-lists", fileType: "PDF", sizeLabel: "95 KB", extra: "15 books", addedLabel: "added Wed 15 Jul", largeFile: false },
    { id: "ex-09", title: "Devotional guide: 14 days in the Psalms for leaders under pressure", categorySlug: "devotional-guides", fileType: "PDF", sizeLabel: "410 KB", extra: "", addedLabel: "added Wed 24 Jun", largeFile: false },
  ];

  const DL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16"/></svg>';

  function esc(str) {
    return String(str == null ? "" : str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatSize(bytes) {
    if (!bytes || !Number.isFinite(Number(bytes))) return "";
    const n = Number(bytes);
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    if (n >= 1024) return Math.round(n / 1024) + " KB";
    return n + " B";
  }

  function formatDuration(sec) {
    if (!sec || !Number.isFinite(Number(sec))) return "";
    const m = Math.floor(Number(sec) / 60);
    const s = Math.floor(Number(sec) % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function init() {
    const listEl = document.getElementById("leap-res-list");
    const countEl = document.getElementById("leap-res-count");
    const typeSelect = document.getElementById("leap-res-type");
    const demoNotice = document.getElementById("leap-res-demo-notice");
    const demoFoot = document.getElementById("leap-res-demo-foot");
    const emptyEl = document.getElementById("leap-res-empty");
    if (!listEl || !typeSelect) return;

    let demoMode = false;

    function renderRows(items, isDemo, filterVal) {
      if (countEl) {
        const noun = items.length === 1 ? "1 file" : items.length + " files";
        countEl.textContent = isDemo && filterVal === "all"
          ? "Showing all " + noun + ", newest first."
          : noun + (isDemo ? " · newest first" : "");
      }
      if (items.length === 0) {
        listEl.innerHTML = "";
        if (emptyEl) {
          emptyEl.hidden = false;
          emptyEl.innerHTML = '<h2>No published resources yet</h2><p>Approved files from Lead Africa Network will appear here once released. Questions? Email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>';
        }
        return;
      }
      if (emptyEl) emptyEl.hidden = true;

      listEl.innerHTML = items.map(function (item) {
        const typeLabel = CATEGORY_LABELS[item.categorySlug] || item.categorySlug;
        const sizeStr = item.sizeLabel || formatSize(item.fileSizeBytes);
        const extraStr = item.extra || formatDuration(item.durationSeconds);
        const dateStr = item.addedLabel || (item.publishedDate ? "added " + item.publishedDate : "");
        const isLarge = Boolean(item.largeFile || (item.fileSizeBytes && Number(item.fileSizeBytes) >= 15 * 1024 * 1024));
        const metaParts = [typeLabel, item.fileType, sizeStr, extraStr, dateStr].filter(Boolean);
        const btnHtml = !isDemo && item.id && item.externalUrl
          ? '<a href="/api/resources/' + encodeURIComponent(item.id) + '/download" class="leap-res-dl-btn" target="_blank" rel="noopener noreferrer">' + DL_ICON + '<span>Download</span></a>'
          : '<button type="button" class="leap-res-dl-btn" disabled title="Mockup preview — actual resource files are not supplied">' + DL_ICON + '<span>Preview Only</span></button>';

        return (
          '<li class="leap-res-row">' +
            '<div>' +
              '<h3 class="leap-res-row__title">' + esc(item.title) + '</h3>' +
              '<div class="leap-res-row__meta">' +
                '<span>' + esc(metaParts.join(" · ")) + '</span>' +
                (isLarge ? '<span class="leap-res-row__advisory">Large file. Use Wi-Fi if you can.</span>' : '') +
              '</div>' +
            '</div>' +
            '<div>' + btnHtml + '</div>' +
          '</li>'
        );
      }).join("");
    }

    async function load() {
      const cat = typeSelect.value || "all";
      if (demoMode) {
        const filtered = cat === "all"
          ? CLIENT_DEMO_CATALOGUE.slice()
          : CLIENT_DEMO_CATALOGUE.filter(function (i) { return i.categorySlug === cat; });
        renderRows(filtered, true, cat);
        return;
      }

      try {
        const res = await fetch("/api/resources?category=" + encodeURIComponent(cat), { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (!data.configured) {
          listEl.innerHTML = "";
          if (countEl) countEl.textContent = "0 files";
          if (emptyEl) {
            emptyEl.hidden = false;
            emptyEl.innerHTML = '<h2>No published resources yet</h2><p>Approved files from Lead Africa Network will appear here once released. For assistance, email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>';
          }
          return;
        }
        renderRows(Array.isArray(data.resources) ? data.resources : [], false, cat);
      } catch {
        listEl.innerHTML = "";
        if (countEl) countEl.textContent = "Unavailable";
        if (emptyEl) {
          emptyEl.hidden = false;
          emptyEl.innerHTML = '<h2>Resources temporarily unavailable</h2><p>We could not load the resource library right now. Please try again later or email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>';
        }
      }
    }

    typeSelect.addEventListener("change", load);

    (window.LEAP_MODE ? window.LEAP_MODE.getConfig() : Promise.resolve({ demoMode: false })).then(function (cfg) {
      demoMode = Boolean(cfg.demoMode);
      if (demoNotice) demoNotice.hidden = !demoMode;
      if (demoFoot) demoFoot.hidden = !demoMode;
      load();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

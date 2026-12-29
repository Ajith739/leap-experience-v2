/* ==========================================================================
   LEAP Experience V2 — Free Resources Library Controller
   Queries GET /api/resources?category=...&q=...
   Shows real approved LAN records ONLY — never fabricates files or downloads.
   ========================================================================== */
(function () {
  "use strict";

  const CATEGORY_LABELS = {
    "recorded-talks": "Recorded Talks",
    "sermon-notes": "Sermon Notes",
    "reading-lists": "Reading Lists",
    "devotional-guides": "Devotional Guides",
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
    const mins = Math.round(Number(sec) / 60);
    return mins > 0 ? mins + " min" : "";
  }

  function init() {
    const grid = document.getElementById("leap-resources-grid");
    const countEl = document.getElementById("leap-res-count");
    const searchInput = document.getElementById("leap-res-search");
    const chips = Array.from(document.querySelectorAll(".leap-filter-chip"));
    if (!grid) return;

    let activeCategory = "all";
    let searchTerm = "";
    let debounceTimer = null;

    async function load() {
      grid.innerHTML = '<div style="grid-column:1/-1;display:flex;align-items:center;gap:10px;color:#595959;padding:24px 0;"><span class="leap-spinner" aria-hidden="true"></span> Loading resources…</div>';
      const url = "/api/resources?category=" + encodeURIComponent(activeCategory) + "&q=" + encodeURIComponent(searchTerm);
      try {
        const res = await fetch(url, { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        const items = Array.isArray(data.resources) ? data.resources : [];

        if (countEl) {
          countEl.textContent = items.length === 1
            ? "1 published resource"
            : items.length + " published resources";
        }

        if (!data.configured) {
          grid.innerHTML =
            '<div class="leap-res-empty" style="grid-column:1/-1;">' +
              '<h2>No approved resources are published yet</h2>' +
              '<p>The public resource library database is awaiting Lead Africa Network approval and file uploads. Verified Recorded Talks, Sermon Notes, Reading Lists and Devotional Guides will appear here once released.</p>' +
              '<p>Looking for a specific resource? Email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>' +
            '</div>';
          return;
        }

        if (items.length === 0) {
          const isFiltered = activeCategory !== "all" || searchTerm.trim() !== "";
          grid.innerHTML =
            '<div class="leap-res-empty" style="grid-column:1/-1;">' +
              '<h2>' + (isFiltered ? "No matching resources found" : "No approved resources are published yet") + '</h2>' +
              '<p>' + (isFiltered
                ? "Try clearing your search or selecting All Resources to view all published items."
                : "Lead Africa Network has not published any public files in this library yet. Please check back later or email leap@lead-africa.com.") + '</p>' +
              (isFiltered ? '<button type="button" class="leap-btn btn _outline-dark" id="leap-res-reset">Clear Filters</button>' : '') +
            '</div>';
          const resetBtn = document.getElementById("leap-res-reset");
          if (resetBtn) {
            resetBtn.addEventListener("click", function () {
              activeCategory = "all";
              searchTerm = "";
              if (searchInput) searchInput.value = "";
              chips.forEach(function (c) {
                const on = c.dataset.filter === "all";
                c.classList.toggle("is-active", on);
                c.setAttribute("aria-pressed", String(on));
              });
              load();
            });
          }
          return;
        }

        grid.innerHTML = items.map(function (item) {
          const catLabel = CATEGORY_LABELS[item.categorySlug] || item.categorySlug;
          const metaParts = [item.fileType];
          const sz = formatSize(item.fileSizeBytes);
          const dur = formatDuration(item.durationSeconds);
          if (sz) metaParts.push(sz);
          if (dur) metaParts.push(dur);
          if (item.publishedDate) metaParts.push(item.publishedDate);
          const actionLabel = (item.fileType || "").toUpperCase() === "MP3" || item.categorySlug === "recorded-talks"
            ? "Open Recording"
            : "Download Resource";
          const actionHtml = item.id && item.externalUrl
            ? '<a href="/api/resources/' + encodeURIComponent(item.id) + '/download" class="leap-btn btn _outline-dark" target="_blank" rel="noopener noreferrer">' + esc(actionLabel) + '</a>'
            : '<span style="font-size:13.5px;color:#595959;">File link pending</span>';

          return (
            '<article class="leap-res-card">' +
              '<div>' +
                '<div class="leap-res-meta-row" style="margin-bottom:10px;">' +
                  '<span class="leap-res-pill">' + esc(catLabel) + '</span>' +
                  '<span>' + esc(metaParts.filter(Boolean).join(" · ")) + '</span>' +
                '</div>' +
                '<h3 class="leap-card-title" style="margin-bottom:8px;">' + esc(item.title) + '</h3>' +
                '<p class="leap-card-text">' + esc(item.description) + '</p>' +
                (item.speakerOrAuthor ? '<p style="font-size:13.5px;color:#595959;margin:10px 0 0;">By ' + esc(item.speakerOrAuthor) + '</p>' : '') +
              '</div>' +
              '<div>' + actionHtml + '</div>' +
            '</article>'
          );
        }).join("");
      } catch {
        if (countEl) countEl.textContent = "Unable to load resources";
        grid.innerHTML =
          '<div class="leap-res-empty" style="grid-column:1/-1;">' +
            '<h2>Resources temporarily unavailable</h2>' +
            '<p>We could not connect to the resource library right now. Please try again shortly or email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>' +
          '</div>';
      }
    }

    chips.forEach(function (ch) {
      ch.addEventListener("click", function () {
        activeCategory = ch.dataset.filter || "all";
        chips.forEach(function (c) {
          const on = c === ch;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", String(on));
        });
        load();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        searchTerm = searchInput.value || "";
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(load, 220);
      });
    }

    load();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

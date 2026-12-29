/* ==========================================================================
   LEAP Experience V2 — Free Resources Library Controller
   - Loads real approved public records from GET /api/resources when connected.
   - When no backend database is configured, displays clearly labelled Preview
     Resource Examples so search, category filters, and card UI can be tested.
   ========================================================================== */
(function () {
  "use strict";

  const CATEGORY_LABELS = {
    "recorded-talks": "Recorded Talks",
    "sermon-notes": "Sermon Notes",
    "reading-lists": "Reading Lists",
    "devotional-guides": "Devotional Guides",
  };

  const PREVIEW_RESOURCES = [
    { id: "preview-1", title: "Foundations of Servant Leadership (Preview)", description: "Example recorded talk entry illustrating how spoken teachings from Lead Africa Network appear.", categorySlug: "recorded-talks", fileType: "AUDIO", durationSeconds: 1680 },
    { id: "preview-2", title: "Leading With Integrity — Study Notes (Preview)", description: "Example sermon notes entry showing written biblical reflections for leaders.", categorySlug: "sermon-notes", fileType: "PDF", fileSizeBytes: 840000 },
    { id: "preview-3", title: "Core Leadership Reading List (Preview)", description: "Example reading list entry highlighting recommended books for personal development.", categorySlug: "reading-lists", fileType: "PDF", fileSizeBytes: 420000 },
    { id: "preview-4", title: "Character & Courage Devotional (Preview)", description: "Example devotional guide entry showing structured weekly reflection prompts.", categorySlug: "devotional-guides", fileType: "PDF", fileSizeBytes: 615000 },
  ];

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

    function filterLocal(list) {
      const t = searchTerm.trim().toLowerCase();
      return list.filter(function (item) {
        if (activeCategory !== "all" && item.categorySlug !== activeCategory) return false;
        if (t && !(item.title + " " + item.description + " " + (CATEGORY_LABELS[item.categorySlug] || "")).toLowerCase().includes(t)) return false;
        return true;
      });
    }

    function renderItems(items, isPreview) {
      if (countEl) {
        countEl.textContent = (items.length === 1 ? "1 resource" : items.length + " resources") + (isPreview ? " (preview examples)" : "");
      }

      if (items.length === 0) {
        grid.innerHTML =
          '<div class="leap-res-empty" style="grid-column:1/-1;">' +
            '<h2>No matching resources found</h2>' +
            '<p>Try clearing your search or selecting All Resources.</p>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="leap-res-reset">Clear Filters</button>' +
          '</div>';
        const resetBtn = document.getElementById("leap-res-reset");
        if (resetBtn) resetBtn.addEventListener("click", function () {
          activeCategory = "all"; searchTerm = ""; if (searchInput) searchInput.value = "";
          chips.forEach(function (c) { const on = c.dataset.filter === "all"; c.classList.toggle("is-active", on); c.setAttribute("aria-pressed", String(on)); });
          load();
        });
        return;
      }

      const banner = isPreview
        ? '<div class="leap-demo-bar" style="grid-column:1/-1;margin-bottom:4px;"><span><strong>Preview examples:</strong> Search and category filters are active below. Approved downloadable files from Lead Africa Network will replace these preview entries once published.</span></div>'
        : '';

      grid.innerHTML = banner + items.map(function (item) {
        const catLabel = CATEGORY_LABELS[item.categorySlug] || item.categorySlug;
        const metaParts = [item.fileType];
        const sz = formatSize(item.fileSizeBytes);
        const dur = formatDuration(item.durationSeconds);
        if (sz) metaParts.push(sz);
        if (dur) metaParts.push(dur);
        if (item.publishedDate) metaParts.push(item.publishedDate);
        const actionHtml = !isPreview && item.id && item.externalUrl
          ? '<a href="/api/resources/' + encodeURIComponent(item.id) + '/download" class="leap-btn btn _outline-dark" target="_blank" rel="noopener noreferrer">' + ((item.fileType || "").toUpperCase() === "MP3" || item.categorySlug === "recorded-talks" ? "Open Recording" : "Download Resource") + '</a>'
          : '<button type="button" class="leap-btn btn _outline-dark" disabled style="opacity:0.65;cursor:default;">Preview Only</button>';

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
    }

    async function load() {
      const url = "/api/resources?category=" + encodeURIComponent(activeCategory) + "&q=" + encodeURIComponent(searchTerm);
      try {
        const res = await fetch(url, { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("fallback");
        const data = await res.json();
        if (!data.configured) {
          renderItems(filterLocal(PREVIEW_RESOURCES), true);
          return;
        }
        renderItems(Array.isArray(data.resources) ? data.resources : [], false);
      } catch {
        renderItems(filterLocal(PREVIEW_RESOURCES), true);
      }
    }

    chips.forEach(function (ch) {
      ch.addEventListener("click", function () {
        activeCategory = ch.dataset.filter || "all";
        chips.forEach(function (c) { const on = c === ch; c.classList.toggle("is-active", on); c.setAttribute("aria-pressed", String(on)); });
        load();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        searchTerm = searchInput.value || "";
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(load, 180);
      });
    }

    load();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ==========================================================================
   LEAP Experience V2 — Free Resources Library Controller
   - Exact 9 client prototype catalogue entries shown strictly in Demo mode
     (window.LEAP_ENV.demoMode === true, ?demo=1, or server ENABLE_DEMO_MODE=true),
     sorted newest first.
     Expected counts: All types = 9 | Reading lists = 2 | Recorded talks = 3
                      Devotional guides = 2 | Sermon notes = 2.
   - Dates match client prototype display text verbatim (no invented years).
   - Large-file advisory matches verbatim: "Large file. Use Wi-Fi if you can."
   - Unavailable files open an accessible availability <dialog> explaining
     that the official resource is awaiting publication. Never generates fake
     files or claims an unavailable file was downloaded.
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

  const FILTER_LABELS = {
    "all": "All types",
    "reading-lists": "Reading lists",
    "recorded-talks": "Recorded talks",
    "devotional-guides": "Devotional guides",
    "sermon-notes": "Sermon notes",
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

  const INFO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M4 19h16"/></svg>';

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
    const m = Math.floor(Number(sec) / 60);
    const s = Math.floor(Number(sec) % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function skeletonHtml() {
    const row =
      '<li class="leap-res-skel-row" aria-hidden="true">' +
        '<div><span class="leap-skel leap-skel--title"></span><span class="leap-skel leap-skel--meta"></span></div>' +
        '<div><span class="leap-skel leap-skel--btn"></span></div>' +
      '</li>';
    return row + row + row;
  }

  function setupDialogLightDismiss(dialog) {
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    dialog.addEventListener("click", function (event) {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if (!inside) dialog.close();
    });
  }

  function init() {
    const listEl = document.getElementById("leap-res-list");
    const countEl = document.getElementById("leap-res-count");
    const typeSelect = document.getElementById("leap-res-type");
    const demoNotice = document.getElementById("leap-res-demo-notice");
    const demoFoot = document.getElementById("leap-res-demo-foot");
    const qaActions = document.getElementById("leap-res-qa-actions");
    const demoErrorBtn = document.getElementById("leap-res-demo-error-btn");
    const qaEnabled = new URLSearchParams(window.location.search).get("qa") === "1";
    const emptyEl = document.getElementById("leap-res-empty");
    const dialog = document.getElementById("leap-res-dialog");
    const dialogTitle = document.getElementById("leap-res-dialog-title");
    const dialogBody = document.getElementById("leap-res-dialog-body");
    const dialogClose = document.getElementById("leap-res-dialog-close");
    const dialogCloseBtn = document.getElementById("leap-res-dialog-close-btn");
    const dialogEmail = document.getElementById("leap-res-dialog-email");
    if (!listEl || !typeSelect) return;

    let demoMode = false;
    let firstLoad = true;
    let currentItems = [];
    let lastTriggerEl = null;

    function closeAvailabilityDialog() {
      if (!dialog) return;
      if (typeof dialog.close === "function" && dialog.open) {
        try { dialog.close(); } catch {}
      }
      dialog.removeAttribute("open");
      dialog.returnValue = "";
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
      document.body.classList.remove("leap-dialog-open");
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        try { lastTriggerEl.focus(); } catch {}
      }
      lastTriggerEl = null;
    }

    if (dialog) {
      dialog.addEventListener("close", function () {
        dialog.returnValue = "";
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
        document.body.classList.remove("leap-dialog-open");
        if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
          try { lastTriggerEl.focus(); } catch {}
        }
        lastTriggerEl = null;
      });
      dialog.addEventListener("cancel", function (e) {
        e.preventDefault();
        closeAvailabilityDialog();
      });
      dialog.addEventListener("click", function (event) {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!inside) closeAvailabilityDialog();
      });
      if (dialogClose) {
        dialogClose.addEventListener("click", closeAvailabilityDialog);
      }
      if (dialogCloseBtn) {
        dialogCloseBtn.addEventListener("click", closeAvailabilityDialog);
      }
    }

    function openAvailabilityDialog(item, triggerEl) {
      if (!dialog || !dialogBody || !dialogTitle) return;
      lastTriggerEl = triggerEl || document.activeElement;
      const typeLabel = CATEGORY_LABELS[item.categorySlug] || item.categorySlug;
      const sizeStr = item.sizeLabel || formatSize(item.fileSizeBytes);
      const extraStr = item.extra || formatDuration(item.durationSeconds);
      const dateStr = item.addedLabel || (item.publishedDate ? "added " + item.publishedDate : "");
      const isLarge = Boolean(item.largeFile || (item.fileSizeBytes && Number(item.fileSizeBytes) >= 15 * 1024 * 1024));

      dialogTitle.textContent = item.title;
      const kvRows = [
        { label: "Category", value: typeLabel },
        { label: "Format", value: item.fileType || "—" },
        { label: "File Size", value: sizeStr || "—" },
        { label: "Added", value: dateStr ? dateStr.replace(/^added\s+/i, "") : "—" },
        { label: "Publication Status", value: item.localUrl ? "Available" : "Awaiting client file" },
      ];
      const filteredRows = kvRows.filter(function (r) { return r.value && r.value !== "—"; });
      if (extraStr) filteredRows.splice(3, 0, { label: item.fileType === "MP3" ? "Duration" : "Details", value: extraStr });

      dialogBody.innerHTML =
        '<div class="leap-kv-grid" style="margin-bottom:14px;">' +
          filteredRows.map(function (r) {
            return '<div class="leap-kv-item"><span class="leap-kv-label">' + esc(r.label) + '</span><span class="leap-kv-value">' + esc(r.value) + '</span></div>';
          }).join("") +
        '</div>' +
        (isLarge ? '<p style="margin:0 0 12px;"><span class="leap-res-row__advisory">Large file. Use Wi-Fi if you can.</span></p>' : '') +
        (item.localUrl
          ? '<p style="margin:0 0 12px;"><a href="' + esc(item.localUrl) + '" class="leap-btn btn _primary" download>Download file</a></p>'
          : '<p class="leap-dialog__notice"><strong>Official resource awaiting publication.</strong> Lead Africa Network has not yet supplied the approved downloadable file for this preview. No file has been downloaded.</p>');

      if (dialogEmail) {
        dialogEmail.href = "mailto:leap@lead-africa.com?subject=" + encodeURIComponent("Free Resource Request: " + item.title);
      }

      if (typeof dialog.showModal === "function") {
        if (dialog.open) { try { dialog.close(); } catch {} }
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      document.body.classList.add("leap-dialog-open");
      if (dialogCloseBtn && typeof dialogCloseBtn.focus === "function") {
        try { dialogCloseBtn.focus(); } catch {}
      }
    }

    function updateFilterOptionCounts(allItems) {
      const counts = { all: allItems.length };
      allItems.forEach(function (i) {
        counts[i.categorySlug] = (counts[i.categorySlug] || 0) + 1;
      });
      Array.from(typeSelect.options).forEach(function (opt) {
        const label = FILTER_LABELS[opt.value] || opt.textContent;
        const c = counts[opt.value] || 0;
        opt.textContent = label + " (" + c + ")";
      });
    }

    function renderErrorState(message) {
      listEl.innerHTML = "";
      listEl.setAttribute("aria-busy", "false");
      if (countEl) countEl.textContent = "Unavailable";
      if (emptyEl) {
        emptyEl.hidden = false;
        emptyEl.innerHTML =
          '<h2>Resources temporarily unavailable</h2>' +
          '<p>' + esc(message || "We could not load the resource library right now. Please try again or email leap@lead-africa.com.") + '</p>' +
          '<div class="leap-btn-row" style="justify-content:center;margin-top:0;">' +
            '<button type="button" class="leap-btn btn _primary" id="leap-res-retry-btn">Try again</button>' +
            '<a href="mailto:leap@lead-africa.com?subject=Free%20Resources" class="leap-btn btn _outline-dark">Email LEAP Team</a>' +
          '</div>';
        const retryBtn = document.getElementById("leap-res-retry-btn");
        if (retryBtn) retryBtn.addEventListener("click", load);
      }
    }

    function renderRows(items, isDemo, filterVal) {
      currentItems = items;
      listEl.setAttribute("aria-busy", "false");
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
          const isFiltered = filterVal && filterVal !== "all";
          emptyEl.innerHTML = isFiltered
            ? '<h2>No matching resources</h2><p>There are no resources in this category right now.</p><button type="button" class="leap-btn btn _outline-dark" id="leap-res-clear-filter">Show all resources</button>'
            : '<h2>No published resources yet</h2><p>Approved files from Lead Africa Network will appear here once released. Questions? Email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>';
          const clearBtn = document.getElementById("leap-res-clear-filter");
          if (clearBtn) {
            clearBtn.addEventListener("click", function () {
              typeSelect.value = "all";
              load();
            });
          }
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
          ? '<a href="/api/resources/' + encodeURIComponent(item.id) + '/download" class="leap-res-dl-btn" target="_blank" rel="noopener noreferrer">' + INFO_ICON + '<span>Download</span></a>'
          : '<button type="button" class="leap-res-dl-btn" data-res-preview="' + esc(item.id) + '" aria-label="View availability for ' + esc(item.title) + '">' + INFO_ICON + '<span>View availability</span></button>';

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

      listEl.querySelectorAll("[data-res-preview]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-res-preview");
          const found = currentItems.find(function (x) { return x.id === id; });
          if (found) openAvailabilityDialog(found, btn);
        });
      });
    }

    function showSkeleton() {
      if (emptyEl) emptyEl.hidden = true;
      if (countEl) countEl.textContent = "Loading…";
      listEl.setAttribute("aria-busy", "true");
      listEl.innerHTML = skeletonHtml();
    }

    async function load() {
      const cat = typeSelect.value || "all";
      if (demoMode) {
        updateFilterOptionCounts(CLIENT_DEMO_CATALOGUE);
        const applyDemo = function () {
          const filtered = cat === "all"
            ? CLIENT_DEMO_CATALOGUE.slice()
            : CLIENT_DEMO_CATALOGUE.filter(function (i) { return i.categorySlug === cat; });
          renderRows(filtered, true, cat);
        };
        if (firstLoad) {
          firstLoad = false;
          applyDemo();
        } else {
          applyDemo();
        }
        return;
      }

      showSkeleton();
      try {
        const res = await fetch("/api/resources?category=" + encodeURIComponent(cat), { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (!data.configured) {
          listEl.innerHTML = "";
          listEl.setAttribute("aria-busy", "false");
          if (countEl) countEl.textContent = "0 files";
          if (emptyEl) {
            emptyEl.hidden = false;
            emptyEl.innerHTML = '<h2>No published resources yet</h2><p>Approved files from Lead Africa Network will appear here once released. For assistance, email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.</p>';
          }
          return;
        }
        renderRows(Array.isArray(data.resources) ? data.resources : [], false, cat);
      } catch {
        renderErrorState("We could not load the resource library right now. Please try again later or email leap@lead-africa.com.");
      }
    }

    typeSelect.addEventListener("change", load);

    if (demoErrorBtn) {
      demoErrorBtn.addEventListener("click", function () {
        if (!demoMode) return;
        renderErrorState("Simulated recoverable error (demonstration). Click “Try again” to reload all nine example entries.");
      });
    }

    (window.LEAP_MODE ? window.LEAP_MODE.getConfig() : Promise.resolve({ demoMode: false })).then(function (cfg) {
      demoMode = Boolean(cfg.demoMode);
      if (demoNotice) demoNotice.hidden = !demoMode;
      if (demoFoot) demoFoot.hidden = !demoMode;
      if (qaActions) qaActions.hidden = !(demoMode && qaEnabled);
      load();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

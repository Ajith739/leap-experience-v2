/* ==========================================================================
   LEAP Experience V2 — Signed-In Learning Resources (Cohort Library)
   Separate from public Free Resources. Organised under the 3 client-supplied
   leadership modules with original book covers.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Learning Resources",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Learning Resources" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var params = new URLSearchParams(window.location.search);
    var filterModule = params.get("module") || "all";
    var filterWeek = params.get("week") || "all";
    var filterTopic = "all";
    var filterType = "all";

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var prog = window.LEAP_STORE.getParticipantProgress(pId);

      var topics = Array.from(new Set(s.chapters.map(function (c) { return c.topic; }))).sort();
      var types = Array.from(new Set(s.chapters.map(function (c) { return c.type; }))).sort();

      var filtered = s.chapters.filter(function (c) {
        if (filterModule !== "all" && c.moduleId !== filterModule) return false;
        if (filterWeek !== "all" && String(c.week) !== String(filterWeek)) return false;
        if (filterTopic !== "all" && c.topic !== filterTopic) return false;
        if (filterType !== "all" && c.type !== filterType) return false;
        return true;
      });

      var modCards = prog.modules.map(function (mp) {
        var active = filterModule === mp.module.id;
        return (
          '<article class="lms-mod-card' + (active ? " is-current" : "") + '">' +
            '<div class="lms-mod-card__cover-wrap">' +
              '<img class="lms-mod-card__cover" src="' + esc(mp.module.cover) + '" alt="' + esc(mp.module.coverAlt) + '" style="width:96px;height:142px;">' +
            '</div>' +
            '<div class="lms-mod-card__body">' +
              '<div class="lms-row lms-row--between"><span class="lms-eyebrow" style="margin:0;">Module ' + mp.module.number + '</span><span class="lms-badge lms-badge--neutral">' + esc(mp.module.weekRange) + '</span></div>' +
              '<h3 class="lms-mod-card__title">' + esc(mp.module.title) + '</h3>' +
              '<p class="lms-mod-card__subtitle">' + esc(mp.module.subtitle) + '</p>' +
              '<p class="lms-mod-card__meta">' + esc(mp.module.author) + ' · ' + mp.read + '/' + mp.readTotal + ' read</p>' +
              '<div class="lms-progress-track"><div class="lms-progress-fill' + (mp.pct >= 80 ? " lms-progress-fill--ok" : "") + '" style="width:' + mp.pct + '%;"></div></div>' +
              '<div class="lms-mod-card__foot">' +
                '<button type="button" class="lms-btn ' + (active ? "lms-btn--primary" : "lms-btn--outline") + ' lms-btn--sm lms-btn--block" data-filter-mod="' + esc(mp.module.id) + '">' + (active ? "Showing Module " + mp.module.number : "Filter Module " + mp.module.number) + '</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");

      var grouped = {};
      filtered.forEach(function (c) {
        grouped[c.week] = grouped[c.week] || [];
        grouped[c.week].push(c);
      });

      var weekKeys = Object.keys(grouped).map(Number).sort(function (a, b) { return a - b; });
      var listHtml = weekKeys.length
        ? weekKeys.map(function (wk) {
            var m = window.LEAP_MODULES.getForWeek(wk);
            var rows = grouped[wk].map(function (c) {
              var isRead = Boolean(p.readings && p.readings[c.id]);
              var isRefl = Boolean(prog.postedChapters[c.id]);
              var locked = c.lockedInDemo;
              return (
                '<div class="lms-row lms-row--between" style="padding:14px 16px;border-bottom:1px solid #E1E1DD;gap:12px;align-items:flex-start;">' +
                  '<div style="flex:1;min-width:220px;">' +
                    '<div class="lms-row" style="gap:6px;margin-bottom:4px;">' +
                      '<span class="lms-badge ' + (locked ? "lms-badge--neutral" : (isRead ? "lms-badge--ok" : "lms-badge--orange")) + '">' + (locked ? "Locked (opens Week " + c.week + ")" : (isRead ? "Read" : "Unread")) + '</span>' +
                      '<span class="lms-badge lms-badge--neutral">' + esc(c.topic) + '</span>' +
                      '<span class="lms-badge lms-badge--neutral">' + esc(c.type) + '</span>' +
                    '</div>' +
                    '<strong style="font-size:14.5px;color:#0C0C0C;">' + esc(c.title) + '</strong>' +
                    '<div class="lms-subtle" style="margin-top:3px;">Released ' + esc(c.releaseDate) + ' · Reflection due ' + esc(c.reflectionDue) + (isRefl ? " · Reflection posted ✓" : "") + '</div>' +
                  '</div>' +
                  '<div class="lms-row" style="gap:6px;">' +
                    (locked
                      ? '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" disabled>Not yet open</button>'
                      : '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-read-modal="' + esc(c.id) + '">Read in LEAP</button>' +
                        '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-pdf-info="' + esc(c.id) + '">Download PDF</button>' +
                        '<button type="button" class="lms-btn ' + (isRead ? "lms-btn--ok" : "lms-btn--primary") + ' lms-btn--sm" data-toggle-read="' + esc(c.id) + '">' + (isRead ? "Marked Read" : "Mark as read") + '</button>' +
                        '<a href="/participant/submission.html?chapter=' + esc(c.id) + '" class="lms-btn lms-btn--dark lms-btn--sm">' + (isRefl ? "View Reflection" : "Reflect") + '</a>'
                    ) +
                  '</div>' +
                '</div>'
              );
            }).join("");
            return (
              '<div class="lms-card" style="padding:0;overflow:hidden;">' +
                '<div style="padding:13px 16px;background:#F2F1EC;border-bottom:1px solid #E1E1DD;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
                  '<strong>Week ' + wk + ' · ' + esc(m.code) + ' — ' + esc(m.title) + '</strong>' +
                  '<span class="lms-subtle">3 chapters · 1 reflection each</span>' +
                '</div>' +
                rows +
              '</div>'
            );
          }).join("")
        : '<div class="lms-empty"><h3 class="lms-empty__title">No chapters match these filters</h3><p class="lms-empty__text">Try clearing one or more filters to browse all 12 weeks.</p><button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="res-clear-empty">Clear filters</button></div>';

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--info">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Private cohort library:</strong> Separate from the public <a href="/free-resources.html" style="text-decoration:underline;">Free Resources</a> library. Official chapter titles and reading PDFs await supply from Lead Africa Network; no copyrighted book text is fabricated here.</div></div>' +
          '<div class="lms-mod-grid">' + modCards + '</div>' +
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-grid-4">' +
              '<div class="lms-field"><label class="lms-label" for="rf-mod">Module</label><select class="lms-select" id="rf-mod"><option value="all">All 3 modules</option>' + window.LEAP_MODULES.list.map(function (m) { return '<option value="' + m.id + '"' + (filterModule === m.id ? " selected" : "") + '>Module ' + m.number + ': ' + esc(m.shortTitle) + '</option>'; }).join("") + '</select></div>' +
              '<div class="lms-field"><label class="lms-label" for="rf-wk">Week</label><select class="lms-select" id="rf-wk"><option value="all">All 12 weeks</option>' + s.weeks.map(function (w) { return '<option value="' + w.week + '"' + (String(filterWeek) === String(w.week) ? " selected" : "") + '>Week ' + w.week + '</option>'; }).join("") + '</select></div>' +
              '<div class="lms-field"><label class="lms-label" for="rf-topic">Topic</label><select class="lms-select" id="rf-topic"><option value="all">All topics</option>' + topics.map(function (t) { return '<option value="' + esc(t) + '"' + (filterTopic === t ? " selected" : "") + '>' + esc(t) + '</option>'; }).join("") + '</select></div>' +
              '<div class="lms-field"><label class="lms-label" for="rf-type">Type</label><select class="lms-select" id="rf-type"><option value="all">All types</option>' + types.map(function (t) { return '<option value="' + esc(t) + '"' + (filterType === t ? " selected" : "") + '>' + esc(t) + '</option>'; }).join("") + '</select></div>' +
            '</div>' +
          '</div>' +
          '<div class="lms-stack">' + listHtml + '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-filter-mod]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-filter-mod");
          filterModule = filterModule === id ? "all" : id;
          filterWeek = "all";
          render();
        });
      });

      document.getElementById("rf-mod").addEventListener("change", function (e) { filterModule = e.target.value; render(); });
      document.getElementById("rf-wk").addEventListener("change", function (e) { filterWeek = e.target.value; render(); });
      document.getElementById("rf-topic").addEventListener("change", function (e) { filterTopic = e.target.value; render(); });
      document.getElementById("rf-type").addEventListener("change", function (e) { filterType = e.target.value; render(); });

      var clearBtn = document.getElementById("res-clear-empty");
      if (clearBtn) clearBtn.addEventListener("click", function () { filterModule = "all"; filterWeek = "all"; filterTopic = "all"; filterType = "all"; render(); });

      shell.bodyEl.querySelectorAll("[data-toggle-read]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var cid = btn.getAttribute("data-toggle-read");
          var nowRead = window.LEAP_STORE.toggleChapterRead(pId, cid);
          window.LEAP_SHELL.toast(nowRead ? "Chapter marked as read — My Progress updated." : "Chapter unmarked.", "ok");
          render();
        });
      });

      shell.bodyEl.querySelectorAll("[data-read-modal]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var cid = btn.getAttribute("data-read-modal");
          var ch = s.chapters.find(function (x) { return x.id === cid; });
          var mod = window.LEAP_MODULES.getById(ch.moduleId);
          var isRead = Boolean(p.readings && p.readings[ch.id]);
          var m = window.LEAP_SHELL.openModal({
            title: ch.title,
            wide: true,
            bodyHtml:
              '<div class="lms-row" style="gap:14px;align-items:flex-start;margin-bottom:14px;">' +
                '<img src="' + esc(mod.cover) + '" alt="' + esc(mod.coverAlt) + '" style="width:70px;height:104px;border-radius:5px;object-fit:cover;">' +
                '<div>' +
                  '<span class="lms-badge lms-badge--orange" style="margin-bottom:6px;">' + esc(mod.code) + ' · Week ' + ch.week + '</span>' +
                  '<p style="margin:0;font-size:14px;font-weight:600;">' + esc(mod.title) + ' — ' + esc(mod.subtitle) + '</p>' +
                  '<p class="lms-subtle" style="margin:2px 0 0;">Author: ' + esc(mod.author) + '</p>' +
                '</div>' +
              '</div>' +
              '<div class="lms-alert lms-alert--warn" style="margin-bottom:14px;">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Demonstration preview notice:</strong> Official chapter content and PDFs have not yet been supplied by Lead Africa Network. No copyrighted book text is reproduced here.</div></div>' +
              '<p style="font-size:14.5px;line-height:1.65;margin:0 0 18px;">' + esc(ch.previewText) + '</p>' +
              '<div class="lms-row lms-row--between">' +
                '<button type="button" class="lms-btn ' + (isRead ? "lms-btn--ok" : "lms-btn--primary") + '" id="modal-toggle-read">' + (isRead ? "Marked as read (click to undo)" : "Mark chapter as read") + '</button>' +
                '<a href="/participant/submission.html?chapter=' + esc(ch.id) + '" class="lms-btn lms-btn--dark">Write Reflection →</a>' +
              '</div>'
          });
          m.el.querySelector("#modal-toggle-read").addEventListener("click", function () {
            window.LEAP_STORE.toggleChapterRead(pId, ch.id);
            m.close();
            render();
            window.LEAP_SHELL.toast("Reading status updated.", "ok");
          });
        });
      });

      shell.bodyEl.querySelectorAll("[data-pdf-info]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var cid = btn.getAttribute("data-pdf-info");
          var ch = s.chapters.find(function (x) { return x.id === cid; });
          window.LEAP_SHELL.openModal({
            title: "Official PDF Pending Client Supply",
            bodyHtml:
              '<p style="margin:0 0 12px;font-size:14px;line-height:1.55;">The authorised PDF for <strong>' + esc(ch.title) + '</strong> has not yet been supplied by Lead Africa Network.</p>' +
              '<p style="margin:0 0 14px;font-size:13.5px;color:#595959;">When uploaded via the live portal, this button will download the real signed PDF with cohort access verification. You may download a plain-text placeholder metadata notice below to verify the download control.</p>' +
              '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="dl-placeholder-txt">Download placeholder notice (.txt)</button>'
          }).el.querySelector("#dl-placeholder-txt").addEventListener("click", function () {
            window.LEAP_SHELL.downloadBlob(ch.id + "-pending-notice.txt", "LEAP Experience Demonstration Notice\n\nResource: " + ch.title + "\nStatus: Official PDF pending supply from Lead Africa Network.\n", "text/plain");
            window.LEAP_SHELL.toast("Placeholder notice downloaded.", "ok");
          });
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

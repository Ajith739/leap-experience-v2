/* ==========================================================================
   LEAP Experience V2 — Cohort Reflections Screen
   Shared within cohort; private staff notes strictly excluded.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Cohort Reflections",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Cohort Reflections" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var weekFilter = "all";
    var chFilter = "all";
    var personFilter = "all";

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var cohortRefs = s.reflections
        .filter(function (r) { return r.cohortId === (p.cohortId || "cohort-26-02") && r.status !== "draft"; })
        .map(window.LEAP_PERMISSIONS.sanitizeReflectionForParticipant);

      var people = Array.from(new Set(cohortRefs.map(function (r) { return r.participantName; }))).sort();

      var filtered = cohortRefs.filter(function (r) {
        if (weekFilter !== "all" && String(r.week) !== String(weekFilter)) return false;
        if (chFilter !== "all" && r.chapterId !== chFilter) return false;
        if (personFilter !== "all" && r.participantName !== personFilter) return false;
        return true;
      });

      var statusBadge = function (st) {
        if (st === "v2_under_review") return '<span class="lms-badge lms-badge--warn">Version 2 sent</span>';
        if (st === "changes_requested") return '<span class="lms-badge lms-badge--err">Changes requested</span>';
        if (st === "accepted" || st === "submitted") return '<span class="lms-badge lms-badge--ok">Posted</span>';
        return '<span class="lms-badge lms-badge--neutral">Not posted</span>';
      };

      var cardsHtml = filtered.length
        ? filtered.map(function (r) {
            var latest = r.versions[r.versions.length - 1];
            var ch = s.chapters.find(function (c) { return c.id === r.chapterId; });
            return (
              '<article class="lms-card">' +
                '<div class="lms-row lms-row--between" style="margin-bottom:10px;">' +
                  '<div class="lms-row" style="gap:10px;">' +
                    '<span class="lms-avatar ' + (r.status === "v2_under_review" ? "lms-avatar--orange" : (r.status === "accepted" ? "lms-avatar--green" : "")) + '">' + esc(window.LEAP_SHELL.initials(r.participantName)) + '</span>' +
                    '<div><strong style="color:#0C0C0C;">' + esc(r.participantName) + '</strong><div class="lms-subtle">Week ' + r.week + ' · ' + esc(ch ? "Chapter " + ch.number : r.chapterId) + '</div></div>' +
                  '</div>' +
                  statusBadge(r.status) +
                '</div>' +
                '<p style="margin:0 0 12px;font-size:14.25px;line-height:1.55;">' + esc(latest ? latest.text : "") + '</p>' +
                (r.comments && r.comments.length
                  ? '<div class="lms-stack-sm" style="margin-bottom:12px;">' + r.comments.map(function (c) {
                      return '<div class="pt-comment"><div class="pt-comment__head"><strong>' + esc(c.authorName) + '</strong><span class="lms-subtle">' + window.LEAP_SHELL.formatDateTime(c.createdAt, p.timezone) + '</span></div><p style="margin:0;">' + esc(c.text) + '</p></div>';
                    }).join("") + '</div>'
                  : ""
                ) +
                '<form class="lms-row" data-comment-ref="' + esc(r.id) + '" style="gap:8px;">' +
                  '<input class="lms-input" name="comment" placeholder="Write a cohort comment…" style="flex:1;min-width:180px;min-height:36px;" required>' +
                  '<button type="submit" class="lms-btn lms-btn--dark lms-btn--sm">Post comment</button>' +
                  (r.participantId === pId ? '<a href="submission.html?chapter=' + esc(r.chapterId) + '" class="lms-btn lms-btn--outline lms-btn--sm">Open Mine</a>' : "") +
                '</form>' +
              '</article>'
            );
          }).join("")
        : '<div class="lms-empty"><h3 class="lms-empty__title">No reflections match these filters</h3><p class="lms-empty__text">Clear filters to browse all posted cohort reflections.</p><button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="cref-clear">Clear filters</button></div>';

      var targetCh = chFilter !== "all" ? chFilter : (weekFilter !== "all" ? ("ch-" + ((Number(weekFilter) - 1) * 3 + 1)) : "ch-7");
      var cohortMembers = s.participants.filter(function (m) { return m.cohortId === (p.cohortId || "cohort-26-02") && m.id !== "p-new"; });
      var postedIds = {};
      cohortRefs.forEach(function (r) { if (r.chapterId === targetCh) postedIds[r.participantId] = true; });
      var notPostedMembers = cohortMembers.filter(function (m) { return !postedIds[m.id]; });

      var notPostedHtml = notPostedMembers.length
        ? '<div class="lms-card lms-card--warm lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="margin-bottom:8px;">' +
              '<strong style="font-size:13.5px;">Not posted yet for ' + esc(targetCh.toUpperCase()) + ' (' + notPostedMembers.length + ')</strong>' +
              '<span class="lms-badge lms-badge--neutral">Not posted</span>' +
            '</div>' +
            '<div class="lms-row" style="gap:6px;flex-wrap:wrap;">' +
              notPostedMembers.slice(0, 8).map(function (m) {
                return '<span class="lms-badge lms-badge--neutral">' + esc(m.name) + '</span>';
              }).join("") +
              (notPostedMembers.length > 8 ? '<span class="lms-subtle">+' + (notPostedMembers.length - 8) + ' more</span>' : "") +
            '</div>' +
          '</div>'
        : "";

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-grid-3">' +
              '<div class="lms-field"><label class="lms-label" for="cref-wk">Week</label><select class="lms-select" id="cref-wk"><option value="all">All weeks</option>' + [1,2,3,4].map(function (w) { return '<option value="' + w + '"' + (String(weekFilter) === String(w) ? " selected" : "") + '>Week ' + w + '</option>'; }).join("") + '</select></div>' +
              '<div class="lms-field"><label class="lms-label" for="cref-ch">Chapter</label><select class="lms-select" id="cref-ch"><option value="all">All chapters</option>' + s.chapters.slice(0, 12).map(function (c) { return '<option value="' + esc(c.id) + '"' + (chFilter === c.id ? " selected" : "") + '>Chapter ' + c.number + ' (W' + c.week + ')</option>'; }).join("") + '</select></div>' +
              '<div class="lms-field"><label class="lms-label" for="cref-person">Participant</label><select class="lms-select" id="cref-person"><option value="all">All participants</option>' + people.map(function (n) { return '<option value="' + esc(n) + '"' + (personFilter === n ? " selected" : "") + '>' + esc(n) + '</option>'; }).join("") + '</select></div>' +
            '</div>' +
          '</div>' +
          notPostedHtml +
          '<div class="lms-stack">' + cardsHtml + '</div>' +
        '</div>';

      document.getElementById("cref-wk").addEventListener("change", function (e) { weekFilter = e.target.value; render(); });
      document.getElementById("cref-ch").addEventListener("change", function (e) { chFilter = e.target.value; render(); });
      document.getElementById("cref-person").addEventListener("change", function (e) { personFilter = e.target.value; render(); });

      var clr = document.getElementById("cref-clear");
      if (clr) clr.addEventListener("click", function () { weekFilter = "all"; chFilter = "all"; personFilter = "all"; render(); });

      shell.bodyEl.querySelectorAll("[data-comment-ref]").forEach(function (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var rid = form.getAttribute("data-comment-ref");
          var input = form.querySelector('input[name="comment"]');
          var text = input.value.trim();
          if (!text) return;
          window.LEAP_STORE.mutate(function (st) {
            var target = st.reflections.find(function (r) { return r.id === rid; });
            if (target) {
              target.comments = target.comments || [];
              target.comments.push({
                id: "c-" + Date.now(),
                authorName: p.name,
                authorRole: shell.session.role,
                createdAt: new Date().toISOString(),
                text: text
              });
            }
          });
          window.LEAP_SHELL.toast("Comment added.", "ok");
          render();
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

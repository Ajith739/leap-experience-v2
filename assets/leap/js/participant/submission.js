/* ==========================================================================
   LEAP Experience V2 — Reflection Submission & Version History
   NEVER exposes private staff notes to participants.
   Updates shared LEAP_STORE and staff review queue immediately.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "My Reflection",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Cohort Reflections", href: "/participant/reflections.html" },
        { label: "My Reflection" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var params = new URLSearchParams(window.location.search);
    var activeChapterId = params.get("chapter") || "ch-7";
    var dirty = false;

    window.LEAP_NAV.registerDirtyGuard(function () { return dirty; });

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var ch = s.chapters.find(function (c) { return c.id === activeChapterId; }) || s.chapters[6];
      var mod = window.LEAP_MODULES.getById(ch.moduleId);
      var rawRef = s.reflections.find(function (r) { return r.participantId === pId && r.chapterId === ch.id; });
      // Privacy boundary: strip private staff notes & unreleased feedback
      var ref = rawRef ? window.LEAP_PERMISSIONS.sanitizeReflectionForParticipant(rawRef) : null;

      var draftKey = "refl-" + pId + "-" + ch.id;
      var draftVal = window.LEAP_STORE.getDraft(draftKey);

      var chOptions = s.chapters.slice(0, 15).map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (c.id === ch.id ? " selected" : "") + '>Week ' + c.week + ' · Chapter ' + c.number + '</option>';
      }).join("");

      var statusBadge = !ref
        ? '<span class="lms-badge lms-badge--neutral">Not yet posted</span>'
        : (ref.status === "v2_under_review"
            ? '<span class="lms-badge lms-badge--warn">Version ' + ref.currentVersion + ' under review</span>'
            : (ref.status === "changes_requested"
                ? '<span class="lms-badge lms-badge--err">Changes requested</span>'
                : (ref.status === "accepted"
                    ? '<span class="lms-badge lms-badge--ok">Accepted</span>'
                    : '<span class="lms-badge lms-badge--info">Submitted</span>')));

      var rubricObj = ref && ref.facilitatorRating
        ? window.LEAP_DEMO_SEED.RUBRIC_LEVELS.find(function (x) { return x.id === ref.facilitatorRating; })
        : null;

      var versionsHtml = ref && ref.versions && ref.versions.length
        ? ref.versions.slice().reverse().map(function (v) {
            return '<div class="lms-card lms-card--warm lms-card--tight">' +
              '<div class="lms-row lms-row--between" style="margin-bottom:6px;">' +
                '<strong>Version ' + v.version + '</strong>' +
                '<div class="lms-row" style="gap:6px;"><span class="lms-subtle">' + window.LEAP_SHELL.formatDateTime(v.submittedAt, p.timezone) + '</span><span class="lms-badge lms-badge--neutral">' + esc(v.status.replace(/_/g, " ")) + '</span></div>' +
              '</div>' +
              '<p style="margin:0;font-size:14px;line-height:1.55;">' + esc(v.text) + '</p>' +
            '</div>';
          }).join("")
        : '<p class="lms-subtle" style="margin:0;">No versions submitted for this chapter yet.</p>';

      var commentsHtml = ref && ref.comments && ref.comments.length
        ? ref.comments.map(function (c) {
            return '<div class="pt-comment">' +
              '<div class="pt-comment__head"><strong>' + esc(c.authorName) + ' <span class="lms-badge lms-badge--neutral" style="margin-left:4px;">' + esc(c.authorRole) + '</span></strong><span class="lms-subtle">' + window.LEAP_SHELL.formatDateTime(c.createdAt, p.timezone) + '</span></div>' +
              '<p style="margin:0;line-height:1.5;">' + esc(c.text) + '</p>' +
            '</div>';
          }).join("")
        : '<p class="lms-subtle" style="margin:0;">No cohort comments on this reflection yet.</p>';

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:12px;">' +
              '<div class="lms-row" style="gap:10px;">' +
                '<label class="lms-label" for="sub-ch-select">Chapter:</label>' +
                '<select class="lms-select" id="sub-ch-select" style="width:auto;min-width:220px;">' + chOptions + '</select>' +
              '</div>' +
              statusBadge +
            '</div>' +
          '</div>' +

          '<div class="lms-grid-main-side">' +
            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<p class="lms-eyebrow">' + esc(mod.code) + ' · Week ' + ch.week + '</p>' +
                '<h2 class="lms-h2" style="margin-bottom:6px;">Reflection — ' + esc(ch.title) + '</h2>' +
                '<p class="lms-subtle" style="margin:0 0 14px;">Posted reflections are shared with your cohort and facilitators (never private inside the cohort, never public on the website). Saving a draft keeps your work on this device even if your session ends.</p>' +

                '<div class="lms-field" style="margin-bottom:12px;">' +
                  '<label class="lms-label" for="sub-text">' + (ref ? "Write a new version / revision" : "Your reflection") + '</label>' +
                  '<textarea class="lms-textarea" id="sub-text" style="min-height:150px;" placeholder="Share your key takeaway and one concrete leadership action for this week…">' + esc(draftVal) + '</textarea>' +
                  '<span class="lms-hint" id="sub-draft-status">' + (draftVal ? "Local draft restored from this device." : "No unsaved draft.") + '</span>' +
                '</div>' +
                '<div class="lms-row">' +
                  '<button type="button" class="lms-btn lms-btn--outline" id="sub-save-draft">Save draft</button>' +
                  '<button type="button" class="lms-btn lms-btn--primary" id="sub-submit-btn">' + (ref ? "Submit Version " + ((ref.versions ? ref.versions.length : 0) + 1) : "Submit reflection") + '</button>' +
                '</div>' +
              '</div>' +

              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:12px;">Submission &amp; Version History</h2>' +
                '<div class="lms-stack-sm">' + versionsHtml + '</div>' +
              '</div>' +

              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:12px;">Cohort Comments (' + (ref && ref.comments ? ref.comments.length : 0) + ')</h2>' +
                '<div class="lms-stack-sm" style="margin-bottom:14px;">' + commentsHtml + '</div>' +
                (ref
                  ? '<form id="sub-comment-form" class="lms-stack-sm">' +
                      '<label class="lms-label" for="sub-comment-input">Post a comment</label>' +
                      '<textarea class="lms-textarea" id="sub-comment-input" style="min-height:74px;" placeholder="Encourage or ask a question about this reflection…" required></textarea>' +
                      '<div><button type="submit" class="lms-btn lms-btn--dark lms-btn--sm">Post comment</button></div>' +
                    '</form>'
                  : '<p class="lms-subtle" style="margin:0;">Submit your reflection first to open cohort comments.</p>'
                ) +
              '</div>' +
            '</div>' +

            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:8px;">Facilitator Feedback</h2>' +
                (ref && ref.feedbackReleased
                  ? '<p style="margin:0 0 10px;font-size:14px;line-height:1.55;">' + esc(ref.facilitatorFeedback) + '</p>' +
                    '<div class="lms-subtle">Released ' + window.LEAP_SHELL.formatDateTime(ref.feedbackReleasedAt, p.timezone) + '</div>'
                  : '<p class="lms-subtle" style="margin:0;">No facilitator feedback has been released for this chapter yet. Every posted reflection still counts toward your 80% certificate requirement.</p>'
                ) +
              '</div>' +

              '<div class="lms-card lms-card--warm">' +
                '<h2 class="lms-card__title" style="margin-bottom:8px;">4-Level Coaching Rubric</h2>' +
                '<p class="lms-subtle" style="margin:0 0 10px;">Used for coaching feedback only — <strong>does not count toward the certificate</strong>.</p>' +
                '<div class="lms-stack-sm">' +
                  window.LEAP_DEMO_SEED.RUBRIC_LEVELS.map(function (rl) {
                    var selected = rubricObj && rubricObj.id === rl.id;
                    return '<div style="padding:9px 11px;border-radius:10px;border:1px solid ' + (selected ? "#F44A27" : "#E1E1DD") + ';background:' + (selected ? "#FFF3F0" : "#FFFFFF") + ';">' +
                      '<div class="lms-row lms-row--between"><strong style="font-size:13px;">' + esc(rl.label) + '</strong>' + (selected ? '<span class="lms-badge lms-badge--orange">Current</span>' : "") + '</div>' +
                      '<div class="lms-subtle">' + esc(rl.desc) + '</div>' +
                    '</div>';
                  }).join("") +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      document.getElementById("sub-ch-select").addEventListener("change", function (e) {
        if (dirty && !window.confirm("Discard unsaved text and switch chapter?")) {
          e.target.value = activeChapterId;
          return;
        }
        dirty = false;
        activeChapterId = e.target.value;
        render();
      });

      var textarea = document.getElementById("sub-text");
      textarea.addEventListener("input", function () { dirty = true; });

      document.getElementById("sub-save-draft").addEventListener("click", function () {
        window.LEAP_STORE.setDraft(draftKey, textarea.value);
        dirty = false;
        document.getElementById("sub-draft-status").textContent = "Draft saved locally on this device.";
        window.LEAP_SHELL.toast("Draft saved locally (survives session end).", "ok");
      });

      document.getElementById("sub-submit-btn").addEventListener("click", function () {
        var txt = textarea.value.trim();
        if (txt.length < 15) {
          window.LEAP_SHELL.toast("Please write at least 15 characters before submitting.", "err");
          textarea.focus();
          return;
        }
        window.LEAP_STORE.submitReflectionVersion(pId, ch.id, txt);
        window.LEAP_STORE.setDraft(draftKey, "");
        dirty = false;
        window.LEAP_SHELL.toast("Reflection submitted — progress and staff review queue updated.", "ok");
        render();
      });

      var cForm = document.getElementById("sub-comment-form");
      if (cForm && ref) {
        cForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var input = document.getElementById("sub-comment-input");
          var text = input.value.trim();
          if (!text) return;
          window.LEAP_STORE.mutate(function (st) {
            var target = st.reflections.find(function (r) { return r.id === ref.id; });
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
          window.LEAP_SHELL.toast("Comment posted.", "ok");
          render();
        });
      }
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

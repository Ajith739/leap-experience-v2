/* ==========================================================================
   LEAP Experience V2 — Reflection Review (Staff / Facilitator)
   Released feedback appears in participant view; private staff notes remain
   strictly excluded from participant views via LEAP_PERMISSIONS.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Reflection Review",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Reflection Review" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var params = new URLSearchParams(window.location.search);
    var activeRefId = params.get("reflectionId") || "ref-p01-ch7";
    var draftSavedMsg = "";

    function render() {
      var s = window.LEAP_STORE.getState();
      var candidates = s.reflections.filter(function (r) { return r.cohortId === "cohort-26-02"; }).slice(0, 14);
      var ref = candidates.find(function (r) { return r.id === activeRefId; }) || candidates[0];
      if (!ref) {
        shell.bodyEl.innerHTML = '<div class="lms-empty"><h3 class="lms-empty__title">No reflections to review</h3></div>';
        return;
      }
      var ch = s.chapters.find(function (c) { return c.id === ref.chapterId; });
      var latest = ref.versions[ref.versions.length - 1];

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:10px;">' +
              '<div class="lms-row" style="gap:8px;">' +
                '<label class="lms-label" for="rev-sel">Submission:</label>' +
                '<select class="lms-select" id="rev-sel" style="width:auto;min-width:260px;">' +
                  candidates.map(function (c) {
                    return '<option value="' + esc(c.id) + '"' + (c.id === ref.id ? " selected" : "") + '>' + esc(c.participantName) + ' · ' + esc(c.chapterId.toUpperCase()) + ' (v' + c.currentVersion + ' · ' + esc(c.status.replace(/_/g, " ")) + ')</option>';
                  }).join("") +
                '</select>' +
              '</div>' +
              '<span class="lms-badge ' + (ref.feedbackReleased ? "lms-badge--ok" : "lms-badge--warn") + '">' + (ref.feedbackReleased ? "Feedback released" : "Draft / awaiting release") + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="st-review-layout">' +
            '<div class="lms-card lms-stack">' +
              '<div class="lms-row lms-row--between">' +
                '<div><p class="lms-eyebrow">' + esc(ref.participantName) + ' · Week ' + ref.week + '</p><h2 class="lms-h2">' + esc(ch ? ch.title : ref.chapterId) + '</h2></div>' +
                '<span class="lms-badge lms-badge--info">Version ' + latest.version + '</span>' +
              '</div>' +
              '<div class="lms-card lms-card--warm lms-card--tight">' +
                '<div class="lms-subtle" style="margin-bottom:6px;">Submitted ' + window.LEAP_SHELL.formatDateTime(latest.submittedAt) + '</div>' +
                '<p style="margin:0;font-size:14.5px;line-height:1.6;">' + esc(latest.text) + '</p>' +
              '</div>' +
              (ref.versions.length > 1
                ? '<details><summary style="cursor:pointer;font-size:13px;font-weight:600;color:#C93618;">View earlier versions (' + (ref.versions.length - 1) + ')</summary><div class="lms-stack-sm" style="margin-top:8px;">' +
                    ref.versions.slice(0, -1).map(function (v) {
                      return '<div class="pt-comment"><strong>Version ' + v.version + '</strong> <span class="lms-subtle">' + window.LEAP_SHELL.formatDateTime(v.submittedAt) + '</span><p style="margin:4px 0 0;">' + esc(v.text) + '</p></div>';
                    }).join("") + '</div></details>'
                : ""
              ) +
            '</div>' +

            '<form id="rev-form" class="lms-card lms-stack">' +
              '<h2 class="lms-card__title">Review Decision</h2>' +
              '<div class="lms-field">' +
                '<label class="lms-label">Decision</label>' +
                '<div class="lms-row" style="gap:16px;">' +
                  '<label class="lms-check-row"><input type="radio" name="decision" value="accepted"' + (ref.status !== "changes_requested" ? " checked" : "") + '><span><strong>Accept</strong> (complete)</span></label>' +
                  '<label class="lms-check-row"><input type="radio" name="decision" value="changes_requested"' + (ref.status === "changes_requested" ? " checked" : "") + '><span><strong>Request changes</strong> (next version)</span></label>' +
                '</div>' +
              '</div>' +

              '<div class="lms-field">' +
                '<label class="lms-label">4-Level Coaching Rating <span class="lms-subtle">(not part of certificate)</span></label>' +
                '<div class="lms-stack-sm">' +
                  window.LEAP_DEMO_SEED.RUBRIC_LEVELS.map(function (rl) {
                    return '<label class="lms-check-row"><input type="radio" name="rating" value="' + esc(rl.id) + '"' + (ref.facilitatorRating === rl.id ? " checked" : "") + '><span><strong>' + esc(rl.label) + '</strong> — <span class="lms-subtle">' + esc(rl.desc) + '</span></span></label>';
                  }).join("") +
                '</div>' +
              '</div>' +

              '<div class="lms-field">' +
                '<label class="lms-label" for="rev-feedback">Feedback to ' + esc(ref.participantName) + '</label>' +
                '<textarea class="lms-textarea" id="rev-feedback" placeholder="Share encouraging, concrete coaching feedback…">' + esc(ref.facilitatorFeedback || "") + '</textarea>' +
              '</div>' +

              '<div class="st-private-note-box">' +
                '<label class="lms-label" for="rev-private" style="color:#7A5200;">Private staff notes (never visible to participants)</label>' +
                '<textarea class="lms-textarea" id="rev-private" style="min-height:80px;margin-top:6px;background:#FFFDF7;" placeholder="Optional internal coaching notes for staff only…">' + esc(ref.privateStaffNotes || "") + '</textarea>' +
                '<p class="lms-subtle" style="margin:6px 0 0;color:#7A5200;">Strict boundary: stripped automatically from all participant screens. Pending LAN confirmation on whether private notes are enabled in production.</p>' +
              '</div>' +

              '<div class="lms-row lms-row--between">' +
                '<div class="lms-row" style="gap:8px;">' +
                  '<button type="button" class="lms-btn lms-btn--outline" id="rev-save-draft">Save draft</button>' +
                  '<span class="lms-subtle" id="rev-draft-ind">' + esc(draftSavedMsg) + '</span>' +
                '</div>' +
                '<button type="submit" class="lms-btn lms-btn--primary">Release to participant</button>' +
              '</div>' +
            '</form>' +
          '</div>' +
        '</div>';

      document.getElementById("rev-sel").addEventListener("change", function (e) {
        activeRefId = e.target.value;
        draftSavedMsg = "";
        render();
      });

      function saveReview(release) {
        var dec = shell.bodyEl.querySelector('input[name="decision"]:checked');
        var rat = shell.bodyEl.querySelector('input[name="rating"]:checked');
        var fb = document.getElementById("rev-feedback").value.trim();
        var priv = document.getElementById("rev-private").value.trim();
        window.LEAP_STORE.mutate(function (st) {
          var target = st.reflections.find(function (r) { return r.id === ref.id; });
          if (!target) return;
          target.facilitatorFeedback = fb;
          target.privateStaffNotes = priv;
          if (rat) target.facilitatorRating = rat.value;
          if (release) {
            target.status = dec ? dec.value : "accepted";
            target.feedbackReleased = true;
            target.feedbackReleasedAt = new Date().toISOString();
            if (target.versions && target.versions.length) {
              target.versions[target.versions.length - 1].status = target.status;
            }
            st.notifications.unshift({
              id: "n-" + Date.now(),
              role: "participant",
              participantId: target.participantId,
              title: target.status === "changes_requested" ? "Changes requested on " + target.chapterId.toUpperCase() : "Feedback released on " + target.chapterId.toUpperCase(),
              meta: "Just now · From " + shell.session.name,
              link: "/participant/submission.html?chapter=" + target.chapterId,
              unread: true
            });
            st.staffQueue.forEach(function (q) {
              if (q.link && q.link.indexOf(target.id) !== -1) q.status = "done";
            });
          }
        });
      }

      document.getElementById("rev-save-draft").addEventListener("click", function () {
        saveReview(false);
        draftSavedMsg = "Draft saved " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        window.LEAP_SHELL.toast("Review draft saved (not released yet).", "ok");
        render();
      });

      document.getElementById("rev-form").addEventListener("submit", function (e) {
        e.preventDefault();
        saveReview(true);
        draftSavedMsg = "Released";
        window.LEAP_SHELL.toast("Feedback released to " + ref.participantName + " (private notes remain hidden).", "ok");
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

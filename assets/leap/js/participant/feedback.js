/* ==========================================================================
   LEAP Experience V2 — Week 6 Midpoint Feedback (EXACT 6 Prototype Fields)
   Sample cohort dates: Mon 5 Oct – Sun 11 Oct.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Midpoint Feedback",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Midpoint Feedback" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);

    function render() {
      var s = window.LEAP_STORE.getState();
      var fb = s.feedback;
      var winMode = fb.demoWindowMode || "open"; // before | open | closed
      var existing = fb.submissions && fb.submissions[pId];
      var disabled = winMode !== "open" || Boolean(existing);

      var stateBanner = winMode === "before"
        ? '<div class="lms-alert lms-alert--warn">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Not open yet:</strong> The form opens on Mon 5 Oct and closes on Sun 11 Oct (sample cohort dates). You can preview the questions now.</div></div>'
        : (winMode === "closed"
            ? '<div class="lms-alert lms-alert--err">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Closed:</strong> The midpoint feedback window closed on Sun 11 Oct (sample cohort date).</div></div>'
            : '<div class="lms-alert lms-alert--ok">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Open (demo state):</strong> Sample window Mon 5 Oct – Sun 11 Oct.</div></div>');

      var qaWindowControls = window.LEAP_SHELL.isQaMode()
        ? '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:10px;">' +
              '<div><strong style="font-size:13px;">QA Window State Preview (?qa=1)</strong><div class="lms-subtle">Test Not-yet-open, Open and Closed states.</div></div>' +
              '<div class="lms-row" style="gap:6px;">' +
                '<button type="button" class="lms-btn ' + (winMode === "before" ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-fb-mode="before">Not open yet</button>' +
                '<button type="button" class="lms-btn ' + (winMode === "open" ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-fb-mode="open">Available</button>' +
                '<button type="button" class="lms-btn ' + (winMode === "closed" ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-fb-mode="closed">Closed</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        : "";

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          qaWindowControls +
          stateBanner +
          '<div class="lms-alert lms-alert--orange">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Your name is shown to staff.</strong> Only staff read these answers: the LEAP Learning Manager and your facilitators. Staff see a summary for the cohort and use it to adjust the schedule where needed.</div></div>' +

          (existing
            ? '<div class="lms-card"><h2 class="lms-h2" style="margin-bottom:6px;">Feedback Submitted (Demo Record)</h2><p class="lms-subtle" style="margin:0 0 12px;">Submitted ' + window.LEAP_SHELL.formatDateTime(existing.submittedAt) + '. Thank you for helping adjust the schedule.</p><p style="margin:0 0 6px;"><strong>Pace:</strong> ' + esc(existing.pace) + '</p><p style="margin:0 0 6px;"><strong>Session time works:</strong> ' + esc(existing.sessionTimeWorks) + '</p><button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="fb-clear" style="margin-top:10px;">Reset demo submission</button></div>'
            : '<form id="fb-form" class="lms-card lms-stack">' +
                '<h2 class="lms-h2">Week 6 Midpoint Feedback</h2>' +
                '<div class="lms-field">' +
                  '<label class="lms-label">1. How is the pace for you? <span class="lms-badge lms-badge--orange">Required</span></label>' +
                  '<div class="lms-stack-sm">' +
                    ["Too slow", "About right", "Too fast"].map(function (opt) {
                      return '<label class="lms-check-row"><input type="radio" name="pace" value="' + esc(opt) + '" required' + (disabled ? " disabled" : "") + '><span>' + esc(opt) + '</span></label>';
                    }).join("") +
                  '</div>' +
                '</div>' +
                '<div class="lms-field">' +
                  '<label class="lms-label">2. What helps you most? <span class="lms-subtle">(Optional)</span></label>' +
                  '<div class="lms-stack-sm">' +
                    ["The readings in LEAP", "The live sessions", "My peer group", "Reflections and comments", "Messages from my facilitators"].map(function (opt) {
                      return '<label class="lms-check-row"><input type="checkbox" name="helps" value="' + esc(opt) + '"' + (disabled ? " disabled" : "") + '><span>' + esc(opt) + '</span></label>';
                    }).join("") +
                  '</div>' +
                '</div>' +
                '<div class="lms-field">' +
                  '<label class="lms-label">3. What gets in the way? <span class="lms-subtle">(Optional)</span></label>' +
                  '<div class="lms-stack-sm">' +
                    ["Time in my week", "Internet or data", "The evening time", "Understanding the readings"].map(function (opt) {
                      return '<label class="lms-check-row"><input type="checkbox" name="blockers" value="' + esc(opt) + '"' + (disabled ? " disabled" : "") + '><span>' + esc(opt) + '</span></label>';
                    }).join("") +
                  '</div>' +
                '</div>' +
                '<div class="lms-field">' +
                  '<label class="lms-label">4. Does the session time work for you? <span class="lms-badge lms-badge--orange">Required</span></label>' +
                  '<div class="lms-stack-sm">' +
                    ["Yes, this time works", "Sometimes", "No, another time would work better"].map(function (opt) {
                      return '<label class="lms-check-row"><input type="radio" name="sessionTime" value="' + esc(opt) + '" required' + (disabled ? " disabled" : "") + '><span>' + esc(opt) + '</span></label>';
                    }).join("") +
                  '</div>' +
                '</div>' +
                '<div class="lms-field">' +
                  '<label class="lms-label" for="fb-better-time">5. Which times would work better? <span class="lms-subtle">(Optional)</span></label>' +
                  '<input class="lms-input" id="fb-better-time" placeholder="e.g. Thursdays 19:30 EAT"' + (disabled ? " disabled" : "") + '>' +
                '</div>' +
                '<div class="lms-field">' +
                  '<label class="lms-label" for="fb-note">6. Anything for the facilitators? <span class="lms-subtle">(Optional — Your note)</span></label>' +
                  '<textarea class="lms-textarea" id="fb-note" placeholder="Share suggestions or questions…"' + (disabled ? " disabled" : "") + '></textarea>' +
                '</div>' +
                '<div class="lms-row"><button type="submit" class="lms-btn lms-btn--primary"' + (disabled ? " disabled" : "") + '>Send feedback</button></div>' +
              '</form>'
          ) +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-fb-mode]").forEach(function (b) {
        b.addEventListener("click", function () {
          window.LEAP_STORE.mutate(function (st) { st.feedback.demoWindowMode = b.getAttribute("data-fb-mode"); });
          render();
        });
      });

      var form = document.getElementById("fb-form");
      if (form) form.addEventListener("submit", function (e) {
        e.preventDefault();
        var pace = form.querySelector('input[name="pace"]:checked');
        var stime = form.querySelector('input[name="sessionTime"]:checked');
        if (!pace || !stime) {
          window.LEAP_SHELL.toast("Please answer both required questions (1 and 4).", "err");
          return;
        }
        var helps = Array.from(form.querySelectorAll('input[name="helps"]:checked')).map(function (c) { return c.value; });
        var blockers = Array.from(form.querySelectorAll('input[name="blockers"]:checked')).map(function (c) { return c.value; });
        window.LEAP_STORE.mutate(function (st) {
          st.feedback.submissions = st.feedback.submissions || {};
          st.feedback.submissions[pId] = {
            pace: pace.value,
            helps: helps,
            blockers: blockers,
            sessionTimeWorks: stime.value,
            betterTimes: document.getElementById("fb-better-time").value.trim(),
            note: document.getElementById("fb-note").value.trim(),
            submittedAt: new Date().toISOString()
          };
        });
        window.LEAP_SHELL.toast("Midpoint feedback saved (demo record).", "ok");
        render();
      });

      var clr = document.getElementById("fb-clear");
      if (clr) clr.addEventListener("click", function () {
        window.LEAP_STORE.mutate(function (st) { delete st.feedback.submissions[pId]; });
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

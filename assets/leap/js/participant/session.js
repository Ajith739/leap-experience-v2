/* ==========================================================================
   LEAP Experience V2 — Session Details Screen
   Enforces prototype join rule: available 15 min before start, unavailable
   after session ends (with demo scenario toggle: before / during / after).
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Session Details",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Calendar", href: "/participant/calendar.html" },
        { label: "Session Details" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var params = new URLSearchParams(window.location.search);
    var activeNum = Number(params.get("session") || 2);
    if (activeNum < 1 || activeNum > 6) activeNum = 2;

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var sess = s.sessions.find(function (x) { return x.number === activeNum; }) || s.sessions[1];
      var mod = window.LEAP_MODULES.getById(sess.moduleId);
      var att = (p.attendance && p.attendance[sess.id]) || { status: "unmarked", note: "", recordedBy: "" };
      var scenario = s.sessionTimeScenario || "during"; // before | during | after
      var canJoin = scenario === "during";

      var joinLabel = scenario === "before"
        ? "Join opens 15 minutes before start"
        : (scenario === "after" ? "Session has ended" : "Join Live Session (Demo Placeholder)");

      var readFirst = sess.readFirstChapterIds.map(function (cid) {
        var ch = s.chapters.find(function (c) { return c.id === cid; });
        if (!ch) return "";
        var read = Boolean(p.readings && p.readings[cid]);
        return '<div class="lms-row lms-row--between" style="padding:10px 12px;border:1px solid #E1E1DD;border-radius:10px;background:#F8F7F3;">' +
          '<div><strong style="font-size:13.5px;">' + esc(ch.title) + '</strong><div class="lms-subtle">' + (read ? "Marked as read" : "Not yet marked as read") + '</div></div>' +
          '<a href="resources.html?week=' + ch.week + '" class="lms-btn lms-btn--outline lms-btn--sm">' + (read ? "Review" : "Open") + '</a>' +
        '</div>';
      }).join("");

      var sessTabs = s.sessions.map(function (ss) {
        return '<button type="button" class="lms-tab' + (ss.number === activeNum ? " is-active" : "") + '" data-sess="' + ss.number + '">S' + ss.number + ' (W' + ss.week + ')</button>';
      }).join("");

      var statusTone = att.status === "present" ? "lms-badge--ok" : (att.status === "excused" ? "lms-badge--warn" : (att.status === "absent" ? "lms-badge--err" : "lms-badge--neutral"));

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-tabs" role="tablist" aria-label="Choose session">' + sessTabs + '</div>' +
          '<div class="lms-grid-main-side">' +
            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<div class="lms-row" style="gap:8px;margin-bottom:8px;">' +
                  '<span class="lms-badge lms-badge--orange">Live Session ' + sess.number + ' of 6</span>' +
                  '<span class="lms-badge lms-badge--neutral">Week ' + sess.week + ' · ' + esc(mod.shortTitle) + '</span>' +
                '</div>' +
                '<h2 class="lms-h1" style="font-size:23px;">' + esc(sess.title) + '</h2>' +
                '<p class="lms-lead" style="margin-bottom:14px;">' + window.LEAP_SHELL.formatDateTime(sess.startUtc, p.timezone) + ' (' + esc(p.timezone) + ') · ' + sess.durationMinutes + ' minutes · ' + esc(sess.format) + '</p>' +

                '<div class="lms-card lms-card--warm lms-card--tight" style="margin-bottom:16px;">' +
                  (window.LEAP_SHELL.isQaMode()
                    ? '<div class="lms-row lms-row--between" style="gap:10px;margin-bottom:10px;">' +
                        '<strong style="font-size:13px;">QA Time Window Scenario (?qa=1)</strong>' +
                        '<div class="lms-row" style="gap:6px;">' +
                          '<button type="button" class="lms-btn ' + (scenario === "before" ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-scen="before">Before (-2 hrs)</button>' +
                          '<button type="button" class="lms-btn ' + (scenario === "during" ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-scen="during">15 min prior / Live</button>' +
                          '<button type="button" class="lms-btn ' + (scenario === "after" ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-scen="after">Ended</button>' +
                        '</div>' +
                      '</div>'
                    : '<div class="lms-row lms-row--between" style="gap:10px;margin-bottom:10px;">' +
                        '<strong style="font-size:13.5px;">Live Session Access</strong>' +
                        '<span class="lms-badge ' + (canJoin ? "lms-badge--ok" : "lms-badge--neutral") + '">' + (canJoin ? "Join window open" : (scenario === "before" ? "Opens 15 min prior" : "Ended")) + '</span>' +
                      '</div>') +
                  '<button type="button" class="lms-btn ' + (canJoin ? "lms-btn--primary" : "lms-btn--outline") + ' lms-btn--block" id="sess-join-btn"' + (canJoin ? "" : " disabled") + '>' + esc(joinLabel) + '</button>' +
                  '<p class="lms-subtle" style="margin:8px 0 0;">No real meeting URL is embedded in demo mode. Clicking Join does not mark attendance — a facilitator records attendance after the session.</p>' +
                '</div>' +

                '<h3 class="lms-h3" style="margin-bottom:8px;">Read-First Chapters</h3>' +
                '<div class="lms-stack-sm" style="margin-bottom:18px;">' + readFirst + '</div>' +

                '<h3 class="lms-h3" style="margin-bottom:8px;">Preparation Instructions</h3>' +
                '<ul style="margin:0;padding-left:20px;color:#333;font-size:14px;line-height:1.65;">' +
                  sess.prepInstructions.map(function (pi) { return '<li>' + esc(pi) + '</li>'; }).join("") +
                '</ul>' +
              '</div>' +
            '</div>' +

            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title">Attendance Slip</h2><span class="lms-badge ' + statusTone + '">' + esc(att.status) + '</span></div>' +
                '<p style="font-size:13.5px;margin:0 0 8px;">Recorded by: <strong>' + esc(att.recordedBy || "Not yet recorded") + '</strong></p>' +
                (att.note ? '<p style="font-size:13px;color:#595959;margin:0 0 10px;">Note: ' + esc(att.note) + '</p>' : "") +
                '<p class="lms-subtle" style="margin:0 0 12px;">Both <strong>Present</strong> and <strong>Excused</strong> count toward the 80% attendance requirement.</p>' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm lms-btn--block" id="sess-correct-btn">Ask to correct this record</button>' +
              '</div>' +

              '<div class="lms-card lms-card--warm">' +
                '<h2 class="lms-card__title" style="margin-bottom:6px;">Follow-Up Slip</h2>' +
                '<p style="font-size:13.5px;color:#333;line-height:1.5;margin:0 0 12px;">' + esc(sess.followUpPrompt) + '</p>' +
                '<div class="lms-row">' +
                  '<a href="plan.html" class="lms-btn lms-btn--dark lms-btn--sm">Update My Plan</a>' +
                  '<a href="messages.html" class="lms-btn lms-btn--outline lms-btn--sm">Message Facilitator</a>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-sess]").forEach(function (b) {
        b.addEventListener("click", function () {
          activeNum = Number(b.getAttribute("data-sess"));
          render();
        });
      });

      shell.bodyEl.querySelectorAll("[data-scen]").forEach(function (b) {
        b.addEventListener("click", function () {
          var next = b.getAttribute("data-scen");
          window.LEAP_STORE.mutate(function (st) { st.sessionTimeScenario = next; });
          render();
        });
      });

      var joinBtn = document.getElementById("sess-join-btn");
      if (joinBtn) joinBtn.addEventListener("click", function () {
        window.LEAP_SHELL.openModal({
          title: "Online Session Room (Demo Placeholder)",
          bodyHtml: '<p style="margin:0 0 12px;font-size:14px;line-height:1.5;">In production, this opens the cohort’s live Zoom or Google Meet link 15 minutes before the session begins. No external link is invented in demonstration mode.</p><p style="margin:0;font-size:13px;color:#595959;">Remember: attendance is recorded manually by your facilitator on the Attendance Register screen.</p>'
        });
      });

      document.getElementById("sess-correct-btn").addEventListener("click", function () {
        var modal = window.LEAP_SHELL.openModal({
          title: "Ask to correct attendance record",
          bodyHtml:
            '<form id="corr-form" class="lms-stack-sm">' +
              '<p class="lms-subtle" style="margin:0;">This sends a demonstration message to your facilitator thread.</p>' +
              '<div class="lms-field"><label class="lms-label" for="corr-note">Reason for correction request</label><textarea class="lms-textarea" id="corr-note" required placeholder="e.g. I joined Session ' + sess.number + ' on time under another device name…"></textarea></div>' +
              '<button type="submit" class="lms-btn lms-btn--primary">Send correction request</button>' +
            '</form>'
        });
        modal.el.querySelector("#corr-form").addEventListener("submit", function (e) {
          e.preventDefault();
          var note = modal.el.querySelector("#corr-note").value.trim();
          if (!note) return;
          window.LEAP_STORE.mutate(function (st) {
            var th = st.messageThreads.find(function (t) { return t.category === "facilitator"; });
            if (th) {
              th.messages.push({ id: "msg-" + Date.now(), senderRole: "participant", senderName: p.name, sentAt: new Date().toISOString(), text: "[Attendance correction request — Session " + sess.number + "] " + note });
              th.unreadForStaff = (th.unreadForStaff || 0) + 1;
            }
          });
          modal.close();
          window.LEAP_SHELL.toast("Correction request sent to your facilitator (demo Messages).", "ok");
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

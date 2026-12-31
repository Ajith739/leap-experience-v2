/* ==========================================================================
   LEAP Experience V2 — Staff Cohort Dashboard
   Every metric, chart bar and risk row is computed live from LEAP_STORE.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Cohort Dashboard",
      breadcrumbs: [{ label: "Staff Portal" }, { label: "Cohort Dashboard" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var cohortId = "cohort-26-02";

    function render() {
      var s = window.LEAP_STORE.getState();
      var cohort = window.LEAP_STORE.getCohort(cohortId);
      var stats = window.LEAP_STORE.getCohortStats(cohortId);
      var flaggedRows = stats.rows.filter(function (r) { return r.progress.riskStatus !== "on_track"; });

      var barsHtml = stats.sessionStats.map(function (ss) {
        var h = ss.pct == null ? 6 : Math.max(6, Math.round((ss.pct / 100) * 140));
        var cls = ss.pct == null ? "is-future" : (ss.pct >= 80 ? "is-ok" : "is-low");
        return (
          '<div class="st-bar-col">' +
            '<div class="st-bar-val">' + (ss.pct == null ? "—" : ss.pct + "%") + '</div>' +
            '<div class="st-bar ' + cls + '" style="height:' + h + 'px;" title="Session ' + ss.session.number + ': ' + (ss.pct == null ? "Upcoming" : ss.present + " present, " + ss.excused + " excused, " + ss.absent + " absent") + '"></div>' +
            '<div class="st-bar-label">S' + ss.session.number + ' · W' + ss.session.week + '</div>' +
          '</div>'
        );
      }).join("");

      var modAvgHtml = window.LEAP_MODULES.list.map(function (m) {
        var sum = 0;
        stats.rows.forEach(function (r) {
          var mp = r.progress.modules.find(function (x) { return x.module.id === m.id; });
          if (mp) sum += mp.pct;
        });
        var avg = stats.count ? Math.round(sum / stats.count) : 0;
        return (
          '<div class="lms-row" style="gap:12px;align-items:center;">' +
            '<img src="' + esc(m.cover) + '" alt="' + esc(m.coverAlt) + '" style="width:38px;height:56px;object-fit:cover;border-radius:4px;">' +
            '<div style="flex:1;">' +
              '<div class="lms-row lms-row--between" style="font-size:13.5px;margin-bottom:4px;"><strong>Module ' + m.number + ': ' + esc(m.shortTitle) + '</strong><strong>' + avg + '%</strong></div>' +
              '<div class="lms-progress-track"><div class="lms-progress-fill' + (avg >= 80 ? " lms-progress-fill--ok" : "") + '" style="width:' + avg + '%;"></div></div>' +
            '</div>' +
          '</div>'
        );
      }).join("");

      var riskHtml = flaggedRows.length
        ? flaggedRows.map(function (r) {
            return (
              '<tr>' +
                '<td><strong>' + esc(r.participant.name) + '</strong><div class="lms-subtle">' + esc(r.participant.leapCode) + ' · ' + esc(r.participant.peerGroup) + '</div></td>' +
                '<td><span class="lms-badge ' + (r.progress.riskStatus === "at_risk" ? "lms-badge--err" : "lms-badge--warn") + '">' + esc(r.progress.riskStatus.replace(/_/g, " ")) + '</span></td>' +
                '<td>' + esc(r.progress.triggers.join(", ")) + '</td>' +
                '<td style="white-space:nowrap;">R ' + r.progress.readCount + '/36 · Rf ' + r.progress.reflCount + '/36 · S ' + r.progress.attCount + '/6</td>' +
                '<td style="white-space:nowrap;"><button type="button" class="lms-btn lms-btn--dark lms-btn--sm" data-nudge="' + esc(r.participant.id) + '">Nudge ' + esc(r.participant.firstName) + '</button></td>' +
              '</tr>'
            );
          }).join("")
        : '<tr><td colspan="5"><div class="lms-subtle">No participants currently flagged.</div></td></tr>';

      var nudgeLogHtml = s.nudgeLog.slice(0, 6).map(function (ng) {
        return '<div style="padding:9px 0;border-bottom:1px solid #E1E1DD;font-size:13px;">' +
          '<strong>' + esc(ng.participantName) + '</strong> <span class="lms-subtle">· by ' + esc(ng.by) + ' · ' + window.LEAP_SHELL.formatDateTime(ng.sentAt) + '</span>' +
          '<div class="lms-subtle">' + esc(ng.message) + '</div>' +
        '</div>';
      }).join("");

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-grid-4">' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Cohort Size</div><div class="lms-kpi__value">' + stats.count + '</div><div class="lms-kpi__sub">' + esc(cohort.name) + '</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Avg Readings Read</div><div class="lms-kpi__value">' + stats.avgReadPct + '%</div><div class="lms-kpi__sub">Target 80% by Week 12</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Avg Reflections</div><div class="lms-kpi__value">' + stats.avgReflPct + '%</div><div class="lms-kpi__sub">Posted across cohort</div></div>' +
            '<div class="lms-kpi" style="background:#FEF1EE;border-color:#F5C2B7;"><div class="lms-kpi__label" style="color:#9C240E;">Flagged Status</div><div class="lms-kpi__value" style="color:#9C240E;">' + stats.flagged + '<span style="font-size:15px;color:#6E6E6A;font-weight:500;"> of ' + stats.count + '</span></div><div class="lms-kpi__sub">' + stats.onTrack + ' on track · ' + stats.followUp + ' follow-up · ' + stats.atRisk + ' at risk</div></div>' +
          '</div>' +

          '<div class="lms-grid-2">' +
            '<div class="lms-card">' +
              '<div class="lms-card__head"><h2 class="lms-card__title">Attendance by Session (80% Threshold)</h2><a href="attendance.html" class="lms-btn lms-btn--outline lms-btn--sm">Take Attendance</a></div>' +
              '<div class="st-chart-bars">' +
                '<div class="st-chart-threshold" style="bottom:146px;"><span>80% min</span></div>' +
                barsHtml +
              '</div>' +
              '<p class="lms-subtle" style="margin:10px 0 0;">Both Present and Excused count toward the 80% requirement (5 of 6 sessions).</p>' +
            '</div>' +

            '<div class="lms-card">' +
              '<h2 class="lms-card__title" style="margin-bottom:14px;">Module Progress (Cohort Average)</h2>' +
              '<div class="lms-stack">' + modAvgHtml + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lms-card">' +
            '<div class="lms-card__head"><h2 class="lms-card__title">Participants Needing Follow-Up or At Risk (' + flaggedRows.length + ')</h2><a href="queue.html" class="lms-btn lms-btn--outline lms-btn--sm">Open Work Queue</a></div>' +
            '<div class="lms-table-wrap"><table class="lms-table"><thead><tr><th>Participant</th><th>Status</th><th>Triggers</th><th>Progress</th><th>Action</th></tr></thead><tbody>' + riskHtml + '</tbody></table></div>' +
          '</div>' +

          '<div class="lms-card">' +
            '<h2 class="lms-card__title" style="margin-bottom:8px;">Nudge Log</h2>' +
            nudgeLogHtml +
          '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-nudge]").forEach(function (b) {
        b.addEventListener("click", function () {
          var pid = b.getAttribute("data-nudge");
          var p = window.LEAP_STORE.getParticipant(pid);
          window.LEAP_STORE.mutate(function (st) {
            st.nudgeLog.unshift({
              id: "ng-" + Date.now(),
              participantId: pid,
              participantName: p.name,
              by: shell.session.name,
              sentAt: new Date().toISOString(),
              message: "Friendly check-in nudge sent from Cohort Dashboard (demo)."
            });
            st.notifications.unshift({
              id: "n-" + Date.now(),
              role: "participant",
              participantId: pid,
              title: "Check-in reminder from " + shell.session.name,
              meta: "Just now · Cohort Dashboard",
              link: "/participant/",
              unread: true
            });
          });
          window.LEAP_SHELL.toast("Demo nudge logged for " + p.name + ".", "ok");
          render();
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

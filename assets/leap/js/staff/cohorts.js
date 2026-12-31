/* ==========================================================================
   LEAP Experience V2 — Cohort Management
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Cohorts",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Cohorts" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var activeCohortId = "cohort-26-02";

    function render() {
      var s = window.LEAP_STORE.getState();
      var cohort = s.cohorts.find(function (c) { return c.id === activeCohortId; }) || s.cohorts[0];
      var stats = window.LEAP_STORE.getCohortStats(cohort.id);

      var listHtml = s.cohorts.map(function (c) {
        var count = s.participants.filter(function (p) { return p.cohortId === c.id && p.id !== "p-new"; }).length;
        return '<button type="button" class="lms-card lms-card--tight" data-cohort="' + esc(c.id) + '" style="text-align:left;cursor:pointer;border-color:' + (c.id === cohort.id ? "#F44A27" : "#E1E1DD") + ';">' +
          '<div class="lms-row lms-row--between" style="margin-bottom:4px;"><strong>' + esc(c.name) + '</strong><span class="lms-badge ' + (c.status === "active" ? "lms-badge--ok" : "lms-badge--neutral") + '">' + esc(c.status) + '</span></div>' +
          '<div class="lms-subtle">' + count + ' participants · ' + esc(c.startDate) + ' → ' + esc(c.endDate) + '</div>' +
        '</button>';
      }).join("");

      var rosterHtml = stats.rows.length
        ? stats.rows.map(function (r) {
            return '<tr>' +
              '<td><strong>' + esc(r.participant.name) + '</strong><div class="lms-subtle">' + esc(r.participant.leapCode) + '</div></td>' +
              '<td>' + esc(r.participant.peerGroup) + '</td>' +
              '<td>' + r.progress.readCount + '/36 (' + r.progress.readPct + '%)</td>' +
              '<td>' + r.progress.reflCount + '/36 (' + r.progress.reflPct + '%)</td>' +
              '<td>' + r.progress.attCount + '/6 (' + r.progress.attPct + '%)</td>' +
              '<td><span class="lms-badge ' + (r.progress.riskStatus === "at_risk" ? "lms-badge--err" : (r.progress.riskStatus === "needs_follow_up" ? "lms-badge--warn" : "lms-badge--ok")) + '">' + esc(r.progress.riskStatus.replace(/_/g, " ")) + '</span></td>' +
            '</tr>';
          }).join("")
        : '<tr><td colspan="6"><div class="lms-subtle">No participants assigned yet.</div></td></tr>';

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-card lms-card--tight">' +
            '<form id="new-cohort-form" class="lms-row" style="gap:10px;">' +
              '<input class="lms-input" id="nc-name" placeholder="Name a new cohort (e.g. Cohort 26-04)" required style="max-width:320px;">' +
              '<button type="submit" class="lms-btn lms-btn--primary">Create cohort</button>' +
            '</form>' +
          '</div>' +

          '<div class="lms-grid-3">' + listHtml + '</div>' +

          '<div class="lms-card">' +
            '<div class="lms-card__head"><h2 class="lms-card__title">' + esc(cohort.name) + ' — Details &amp; Schedule</h2><span class="lms-badge lms-badge--orange">Week ' + cohort.currentWeek + ' of 12</span></div>' +
            '<p style="margin:0 0 6px;font-size:13.5px;"><strong>Facilitator:</strong> ' + esc(cohort.facilitatorName) + '</p>' +
            '<p style="margin:0 0 6px;font-size:13.5px;"><strong>Schedule:</strong> ' + esc(cohort.scheduleNote) + '</p>' +
            '<p style="margin:0 0 12px;font-size:13.5px;"><strong>Peer groups:</strong> ' + esc(cohort.peerRotationNote) + '</p>' +
            (cohort.peerGroups && cohort.peerGroups.length
              ? '<div class="lms-grid-3" style="margin-bottom:16px;">' + cohort.peerGroups.map(function (pg) {
                  return '<div class="lms-card lms-card--warm lms-card--tight"><strong>' + esc(pg.name) + '</strong><div class="lms-subtle">' + esc(pg.rotation) + ' · ' + pg.memberIds.length + ' members</div></div>';
                }).join("") + '</div>'
              : ""
            ) +
            '<h3 class="lms-h3" style="margin-bottom:8px;">Progress by Person (' + stats.count + ')</h3>' +
            '<div class="lms-table-wrap"><table class="lms-table"><thead><tr><th>Participant</th><th>Peer Group</th><th>Readings</th><th>Reflections</th><th>Attendance</th><th>Status</th></tr></thead><tbody>' + rosterHtml + '</tbody></table></div>' +
          '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-cohort]").forEach(function (b) {
        b.addEventListener("click", function () { activeCohortId = b.getAttribute("data-cohort"); render(); });
      });

      document.getElementById("new-cohort-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var name = document.getElementById("nc-name").value.trim();
        if (!name) return;
        var id = "cohort-" + Date.now();
        window.LEAP_STORE.mutate(function (st) {
          st.cohorts.push({
            id: id,
            name: name,
            status: "planned",
            currentWeek: 1,
            startDate: "2027-01-11",
            endDate: "2027-04-04",
            facilitatorName: "To be assigned",
            scheduleNote: "Mondays: 3 chapters · Odd-week Thursdays: live online session (Weeks 1, 3, 5, 7, 9, 11).",
            peerRotationNote: "WhatsApp peer groups rotate every 2 weeks.",
            peerGroups: []
          });
        });
        activeCohortId = id;
        window.LEAP_SHELL.toast("Created demo cohort: " + name, "ok");
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

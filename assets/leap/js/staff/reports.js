/* ==========================================================================
   LEAP Experience V2 — Reports & Exports (5 Required Reports)
   Exports fictional demo data only as CSV or Excel-compatible SpreadsheetML.
   Never exports intake answers, My Plan contents, or payment codes.
   ========================================================================== */
(function () {
  "use strict";

  function csvEscape(v) {
    var s = String(v == null ? "" : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toCsv(headers, rows) {
    return [headers.map(csvEscape).join(",")].concat(rows.map(function (r) { return r.map(csvEscape).join(","); })).join("\r\n");
  }

  function toExcelHtml(title, headers, rows) {
    var esc = window.LEAP_SHELL.esc;
    return '<html><head><meta charset="utf-8"></head><body><h3>' + esc(title) + ' (Fictional Demo Data)</h3><table border="1"><thead><tr>' +
      headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join("") +
      '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join("") + '</tr>'; }).join("") +
      '</tbody></table></body></html>';
  }

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Reports & Exports",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Reports & Exports" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var cohortFilter = "cohort-26-02";

    function getReportDataset(key) {
      var s = window.LEAP_STORE.getState();
      var members = s.participants.filter(function (p) { return (cohortFilter === "all" || p.cohortId === cohortFilter) && p.id !== "p-new"; });

      if (key === "participants") {
        return {
          title: "Participants",
          headers: ["participant_id", "name", "email", "cohort", "peer_group", "status"],
          rows: members.map(function (p) { return [p.leapCode, p.name, p.email, p.cohortId, p.peerGroup, p.role]; })
        };
      }
      if (key === "roster") {
        return {
          title: "Cohort Roster",
          headers: ["participant_id", "name", "peer_group", "location", "timezone"],
          rows: members.map(function (p) { return [p.leapCode, p.name, p.peerGroup, p.location, p.timezone]; })
        };
      }
      if (key === "registrations") {
        return {
          title: "Registrations",
          headers: ["reference", "name", "email", "submitted_at", "status", "payment_plan", "payment_status", "cohort"],
          rows: s.applications.map(function (a) { return [a.reference, a.firstName + " " + a.lastName, a.email, a.submittedAt, a.status, a.paymentPlan, a.paymentStatus, a.assignedCohortId || "unassigned"]; })
        };
      }
      if (key === "attendance") {
        var rows = [];
        s.sessions.forEach(function (ss) {
          members.forEach(function (p) {
            var rec = p.attendance && p.attendance[ss.id];
            if (!rec) return;
            rows.push(["Session " + ss.number, ss.date, p.leapCode, p.name, rec.status, rec.recordedBy || ""]);
          });
        });
        return { title: "Attendance", headers: ["session", "date", "participant_id", "name", "mark", "recorded_by"], rows: rows };
      }
      return {
        title: "Progress",
        headers: ["participant_id", "name", "readings_marked", "reflections_posted", "sessions_attended_incl_excused", "eligible", "risk_status"],
        rows: members.map(function (p) {
          var pr = window.LEAP_STORE.getParticipantProgress(p.id);
          return [p.leapCode, p.name, pr.readCount + "/36", pr.reflCount + "/36", pr.attCount + "/6", pr.certificateEligible ? "yes" : "no", pr.riskStatus];
        })
      };
    }

    function render() {
      var s = window.LEAP_STORE.getState();
      var stats = window.LEAP_STORE.getCohortStats(cohortFilter === "all" ? "cohort-26-02" : cohortFilter);
      var defs = [
        { key: "participants", title: "Participants", desc: "IDs, names, email, cohort, peer group and role." },
        { key: "roster", title: "Cohort Roster", desc: "Names, peer group, location and local time zone." },
        { key: "registrations", title: "Registrations", desc: "Application status and payment status (no M-Pesa codes)." },
        { key: "attendance", title: "Attendance", desc: "Session marks (Present, Excused, Absent) with recorder." },
        { key: "progress", title: "Progress", desc: "Readings, reflections, attendance credit and follow-up flags." }
      ];

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--warn">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Privacy notice:</strong> Exports contain <strong>fictional demonstration data only</strong>. LEAP never exports intake application essays, My Plan contents, or raw payment codes.</div></div>' +

          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:10px;">' +
              '<div class="lms-row" style="gap:8px;">' +
                '<label class="lms-label" for="rep-cohort">Filter cohort:</label>' +
                '<select class="lms-select" id="rep-cohort" style="width:auto;min-height:36px;">' +
                  '<option value="all"' + (cohortFilter === "all" ? " selected" : "") + '>All cohorts</option>' +
                  s.cohorts.map(function (c) { return '<option value="' + esc(c.id) + '"' + (cohortFilter === c.id ? " selected" : "") + '>' + esc(c.name) + '</option>'; }).join("") +
                '</select>' +
              '</div>' +
              '<span class="lms-subtle">Summary: ' + stats.count + ' participants · Avg readings ' + stats.avgReadPct + '% · Avg reflections ' + stats.avgReflPct + '%</span>' +
            '</div>' +
          '</div>' +

          '<div class="lms-grid-2">' + defs.map(function (d) {
            var ds = getReportDataset(d.key);
            return '<article class="st-report-card">' +
              '<div class="lms-row lms-row--between"><strong>' + esc(d.title) + '</strong><span class="lms-badge lms-badge--neutral">' + ds.rows.length + ' rows</span></div>' +
              '<p class="lms-subtle" style="margin:0;">' + esc(d.desc) + '</p>' +
              '<div class="lms-row" style="margin-top:auto;padding-top:8px;">' +
                '<button type="button" class="lms-btn lms-btn--dark lms-btn--sm" data-exp="' + d.key + '" data-fmt="csv">Download CSV</button>' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-exp="' + d.key + '" data-fmt="xls">Download Excel (.xls)</button>' +
              '</div>' +
            '</article>';
          }).join("") + '</div>' +

          '<div class="lms-card">' +
            '<h2 class="lms-card__title" style="margin-bottom:8px;">Export Log</h2>' +
            s.exportLog.slice(0, 8).map(function (lg) {
              return '<div style="padding:8px 0;border-bottom:1px solid #E1E1DD;font-size:13px;"><strong>' + esc(lg.report) + ' (' + esc(lg.format) + ')</strong> — ' + lg.rowCount + ' rows · <span class="lms-subtle">' + esc(lg.filter) + ' · by ' + esc(lg.exportedBy) + ' · ' + window.LEAP_SHELL.formatDateTime(lg.exportedAt) + '</span></div>';
            }).join("") +
          '</div>' +
        '</div>';

      document.getElementById("rep-cohort").addEventListener("change", function (e) { cohortFilter = e.target.value; render(); });

      shell.bodyEl.querySelectorAll("[data-exp]").forEach(function (b) {
        b.addEventListener("click", function () {
          var key = b.getAttribute("data-exp");
          var fmt = b.getAttribute("data-fmt");
          var ds = getReportDataset(key);
          if (fmt === "csv") {
            window.LEAP_SHELL.downloadBlob("leap-demo-" + key + ".csv", toCsv(ds.headers, ds.rows), "text/csv;charset=utf-8");
          } else {
            window.LEAP_SHELL.downloadBlob("leap-demo-" + key + ".xls", toExcelHtml(ds.title, ds.headers, ds.rows), "application/vnd.ms-excel");
          }
          window.LEAP_STORE.mutate(function (st) {
            st.exportLog.unshift({
              id: "exp-" + Date.now(),
              report: ds.title,
              format: fmt.toUpperCase(),
              filter: cohortFilter,
              rowCount: ds.rows.length,
              exportedBy: shell.session.name,
              exportedAt: new Date().toISOString()
            });
          });
          window.LEAP_SHELL.toast("Exported " + ds.title + " (" + fmt.toUpperCase() + ", " + ds.rows.length + " rows).", "ok");
          render();
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

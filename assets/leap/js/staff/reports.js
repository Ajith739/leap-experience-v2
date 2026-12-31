/* ==========================================================================
   LEAP Experience V2 — Reports & Exports (5 Required Reports)
   Exports fictional demo data as valid RFC 4180 CSV (opens directly in
   Microsoft Excel & Google Sheets). Misleading HTML-as-.xls removed.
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
    // Include UTF-8 BOM so Microsoft Excel opens accented names cleanly
    return "\uFEFF" + [headers.map(csvEscape).join(",")].concat(rows.map(function (r) { return r.map(csvEscape).join(","); })).join("\r\n");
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

    function openPreviewModal(key) {
      var ds = getReportDataset(key);
      var sampleRows = ds.rows.slice(0, 12);
      var tableHtml =
        '<div class="lms-table-wrap"><table class="lms-table"><thead><tr>' +
          ds.headers.map(function (h) { return '<th>' + esc(h.replace(/_/g, " ")) + '</th>'; }).join("") +
        '</tr></thead><tbody>' +
          sampleRows.map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join("") + '</tr>';
          }).join("") +
        '</tbody></table></div>';
      var m = window.LEAP_SHELL.openModal({
        title: ds.title + " — Preview (" + ds.rows.length + " rows)",
        wide: true,
        bodyHtml:
          '<p class="lms-subtle" style="margin:0 0 12px;">Showing ' + sampleRows.length + ' of ' + ds.rows.length + ' fictional demonstration rows (' + esc(cohortFilter === "all" ? "All cohorts" : cohortFilter) + ').</p>' +
          tableHtml +
          '<div class="lms-row" style="margin-top:14px;justify-content:flex-end;">' +
            '<button type="button" class="lms-btn lms-btn--dark lms-btn--sm" id="modal-dl-csv">Download CSV</button>' +
          '</div>'
      });
      var dlBtn = m.el.querySelector("#modal-dl-csv");
      if (dlBtn) dlBtn.addEventListener("click", function () {
        exportCsv(key);
        m.close();
      });
    }

    function exportCsv(key) {
      var ds = getReportDataset(key);
      window.LEAP_SHELL.downloadBlob("leap-demo-" + key + ".csv", toCsv(ds.headers, ds.rows), "text/csv;charset=utf-8");
      window.LEAP_STORE.mutate(function (st) {
        st.exportLog.unshift({
          id: "exp-" + Date.now(),
          report: ds.title,
          format: "CSV",
          filter: cohortFilter,
          rowCount: ds.rows.length,
          exportedBy: shell.session.name,
          exportedAt: new Date().toISOString()
        });
      });
      window.LEAP_SHELL.toast("Exported " + ds.title + " CSV (" + ds.rows.length + " rows).", "ok");
      render();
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
          '<div class="lms-alert lms-alert--warn">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Privacy notice:</strong> Exports contain <strong>fictional demonstration data only</strong>. LEAP never exports intake application essays, My Plan contents, or raw payment codes. Valid UTF-8 CSV files open directly in Microsoft Excel and Google Sheets.</div></div>' +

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

          '<div class="st-report-grid">' + defs.map(function (d) {
            var ds = getReportDataset(d.key);
            return '<article class="st-report-card">' +
              '<div class="lms-row lms-row--between"><strong>' + esc(d.title) + '</strong><span class="lms-badge lms-badge--neutral">' + ds.rows.length + ' rows</span></div>' +
              '<p class="lms-subtle" style="margin:0;">' + esc(d.desc) + '</p>' +
              '<div class="lms-row" style="margin-top:auto;padding-top:10px;gap:8px;">' +
                '<button type="button" class="lms-btn lms-btn--dark lms-btn--sm" data-exp="' + d.key + '">Download CSV</button>' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-preview="' + d.key + '">Preview rows</button>' +
              '</div>' +
            '</article>';
          }).join("") + '</div>' +

          '<div class="lms-card">' +
            '<div class="lms-card__head"><h2 class="lms-card__title">Export Log</h2><span class="lms-subtle">Excel &amp; Google Sheets compatible CSV</span></div>' +
            '<div class="lms-table-wrap"><table class="lms-table"><thead><tr><th>Report</th><th>Format</th><th>Cohort</th><th>Rows</th><th>Exported By</th><th>Time</th></tr></thead><tbody>' +
            s.exportLog.slice(0, 8).map(function (lg) {
              return '<tr><td><strong>' + esc(lg.report) + '</strong></td><td><span class="lms-badge lms-badge--neutral">' + esc(lg.format) + '</span></td><td>' + esc(lg.filter) + '</td><td>' + lg.rowCount + '</td><td>' + esc(lg.exportedBy) + '</td><td class="lms-subtle">' + window.LEAP_SHELL.formatDateTime(lg.exportedAt) + '</td></tr>';
            }).join("") +
            '</tbody></table></div>' +
          '</div>' +
        '</div>';

      document.getElementById("rep-cohort").addEventListener("change", function (e) { cohortFilter = e.target.value; render(); });

      shell.bodyEl.querySelectorAll("[data-exp]").forEach(function (b) {
        b.addEventListener("click", function () { exportCsv(b.getAttribute("data-exp")); });
      });

      shell.bodyEl.querySelectorAll("[data-preview]").forEach(function (b) {
        b.addEventListener("click", function () { openPreviewModal(b.getAttribute("data-preview")); });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

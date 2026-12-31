/* ==========================================================================
   LEAP Experience V2 — Alumni Import (Single + CSV Preview w/ Dedupe)
   ========================================================================== */
(function () {
  "use strict";

  function parseCsv(text) {
    var lines = String(text || "").split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return [];
    var startIdx = /name/i.test(lines[0]) ? 1 : 0;
    return lines.slice(startIdx).map(function (line, i) {
      var cols = line.split(",").map(function (c) { return c.trim().replace(/^"|"$/g, ""); });
      return { row: i + 1, name: cols[0] || "", email: cols[1] || "", cohort: cols[2] || "", year: cols[3] || "", resolution: "import" };
    });
  }

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Alumni Import",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Alumni Import" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var previewRows = [];

    function classifyRow(row, existingRecords) {
      if (!row.name || !row.email || row.email.indexOf("@") === -1) return "problem";
      var dup = existingRecords.some(function (r) {
        return r.email.toLowerCase() === row.email.toLowerCase() || r.name.toLowerCase() === row.name.toLowerCase();
      });
      return dup ? "duplicate" : "ready";
    }

    function render() {
      var s = window.LEAP_STORE.getState();
      var al = s.alumni;
      var readyCount = 0;

      var previewHtml = previewRows.length
        ? '<div class="lms-card">' +
            '<div class="lms-card__head"><h2 class="lms-card__title">CSV Preview (' + previewRows.length + ' rows)</h2><button type="button" class="lms-btn lms-btn--primary lms-btn--sm" id="imp-confirm-btn">Confirm Import</button></div>' +
            '<div class="lms-table-wrap"><table class="lms-table"><thead><tr><th>Name</th><th>Email</th><th>Cohort</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
            previewRows.map(function (r, idx) {
              var st = classifyRow(r, al.records);
              if (st === "ready" || (st === "duplicate" && r.resolution !== "skip")) readyCount++;
              var badge = st === "ready" ? '<span class="lms-badge lms-badge--ok">Ready</span>' : (st === "duplicate" ? '<span class="lms-badge lms-badge--warn">Possible duplicate</span>' : '<span class="lms-badge lms-badge--err">Problem</span>');
              return '<tr><td>' + esc(r.name || "—") + '</td><td>' + esc(r.email || "—") + '</td><td>' + esc(r.cohort || "—") + ' ' + esc(r.year) + '</td><td>' + badge + '</td><td>' +
                (st === "duplicate"
                  ? '<select class="lms-select" data-dup-idx="' + idx + '" style="min-height:30px;font-size:12px;"><option value="merge"' + (r.resolution === "merge" ? " selected" : "") + '>Merge</option><option value="separate"' + (r.resolution === "separate" ? " selected" : "") + '>Keep separate</option><option value="skip"' + (r.resolution === "skip" ? " selected" : "") + '>Skip</option></select>'
                  : (st === "problem" ? '<span class="lms-subtle">Missing name/email</span>' : '<span class="lms-subtle">Will import</span>')) +
              '</td></tr>';
            }).join("") +
            '</tbody></table></div>' +
          '</div>'
        : "";

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--info">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Imported alumni:</strong> Pre-platform alumni are marked <em>Imported</em> and excluded from active cohort metrics. Use fictional sample CSV data only in demonstration mode.</div></div>' +

          '<div class="lms-grid-2">' +
            '<form id="imp-single" class="lms-card lms-stack-sm">' +
              '<h2 class="lms-card__title">Add One Person</h2>' +
              '<div class="lms-field"><label class="lms-label" for="is-name">Full Name</label><input class="lms-input" id="is-name" required></div>' +
              '<div class="lms-field"><label class="lms-label" for="is-email">Email</label><input class="lms-input" id="is-email" type="email" required></div>' +
              '<div class="lms-grid-2">' +
                '<div class="lms-field"><label class="lms-label" for="is-cohort">Cohort</label><input class="lms-input" id="is-cohort" value="Cohort 25-02" required></div>' +
                '<div class="lms-field"><label class="lms-label" for="is-year">Year</label><input class="lms-input" id="is-year" value="2025" required></div>' +
              '</div>' +
              '<button type="submit" class="lms-btn lms-btn--dark lms-btn--sm">Add this person</button>' +
            '</form>' +

            '<div class="lms-card lms-stack-sm">' +
              '<h2 class="lms-card__title">Upload CSV (Demo Preview)</h2>' +
              '<p class="lms-subtle" style="margin:0;">Columns: <code>name, email, cohort, year</code></p>' +
              '<input type="file" id="imp-file" accept=".csv,text/csv" class="lms-input" style="padding:8px;">' +
              '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="imp-load-sample">Load fictional sample CSV</button>' +
            '</div>' +
          '</div>' +

          previewHtml +

          '<div class="lms-card">' +
            '<h2 class="lms-card__title" style="margin-bottom:8px;">Import Log</h2>' +
            al.importLog.map(function (lg) {
              return '<div style="padding:8px 0;border-bottom:1px solid #E1E1DD;font-size:13px;"><strong>' + lg.count + ' record(s) imported</strong> <span class="lms-subtle">· by ' + esc(lg.by) + ' · ' + window.LEAP_SHELL.formatDateTime(lg.timestamp) + '</span><div class="lms-subtle">' + esc(lg.note) + '</div></div>';
            }).join("") +
          '</div>' +
        '</div>';

      document.getElementById("imp-single").addEventListener("submit", function (e) {
        e.preventDefault();
        var name = document.getElementById("is-name").value.trim();
        var email = document.getElementById("is-email").value.trim();
        var cohort = document.getElementById("is-cohort").value.trim();
        var year = document.getElementById("is-year").value.trim();
        window.LEAP_STORE.mutate(function (st) {
          st.alumni.records.push({ id: "al-" + Date.now(), name: name, email: email, cohort: cohort, year: year, source: "imported", certNumber: "IMP-DEMO-" + Math.floor(Math.random() * 9000 + 1000) });
          st.alumni.importLog.unshift({ id: "imp-" + Date.now(), timestamp: new Date().toISOString(), by: shell.session.name, count: 1, note: "Single record imported: " + name });
        });
        window.LEAP_SHELL.toast("Added fictional alumnus: " + name, "ok");
        render();
      });

      document.getElementById("imp-file").addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () { previewRows = parseCsv(reader.result); render(); };
        reader.readAsText(file);
      });

      document.getElementById("imp-load-sample").addEventListener("click", function () {
        var sample = "name,email,cohort,year\nMercy Wambua,mercy.demo@leap-example.test,Cohort 25-01,2025\nGeorge Odhiambo,george.alum@leap-example.test,Cohort 26-01,2026\nInvalid Row,,Cohort 24-02,2024";
        previewRows = parseCsv(sample);
        render();
        window.LEAP_SHELL.toast("Loaded 3 fictional CSV rows (1 Ready, 1 Possible duplicate, 1 Problem).", "ok");
      });

      shell.bodyEl.querySelectorAll("[data-dup-idx]").forEach(function (sel) {
        sel.addEventListener("change", function () {
          previewRows[Number(sel.getAttribute("data-dup-idx"))].resolution = sel.value;
        });
      });

      var confBtn = document.getElementById("imp-confirm-btn");
      if (confBtn) confBtn.addEventListener("click", function () {
        var added = 0;
        window.LEAP_STORE.mutate(function (st) {
          previewRows.forEach(function (r) {
            var cls = classifyRow(r, st.alumni.records);
            if (cls === "problem") return;
            if (cls === "duplicate" && r.resolution === "skip") return;
            if (cls === "duplicate" && r.resolution === "merge") { added++; return; }
            st.alumni.records.push({ id: "al-" + Date.now() + "-" + added, name: r.name, email: r.email, cohort: r.cohort, year: r.year, source: "imported", certNumber: "IMP-DEMO" });
            added++;
          });
          st.alumni.importLog.unshift({ id: "imp-" + Date.now(), timestamp: new Date().toISOString(), by: shell.session.name, count: added, note: "CSV preview import confirmed (demo)." });
        });
        previewRows = [];
        window.LEAP_SHELL.toast("Confirmed import of " + added + " fictional record(s).", "ok");
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ==========================================================================
   LEAP Experience V2 — Attendance Register (18 Participants)
   Updates shared LEAP_STORE so participant My Progress reflects immediately.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Attendance Register",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Attendance" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var activeSessionId = "session-2";
    var draftMarks = {};

    function loadDrafts() {
      draftMarks = {};
      var s = window.LEAP_STORE.getState();
      s.participants.filter(function (p) { return p.cohortId === "cohort-26-02" && p.id !== "p-new"; }).forEach(function (p) {
        draftMarks[p.id] = (p.attendance && p.attendance[activeSessionId] && p.attendance[activeSessionId].status) || "unmarked";
      });
    }

    loadDrafts();

    function render() {
      var s = window.LEAP_STORE.getState();
      var members = s.participants.filter(function (p) { return p.cohortId === "cohort-26-02" && p.id !== "p-new"; });
      var sess = s.sessions.find(function (x) { return x.id === activeSessionId; }) || s.sessions[1];

      var present = 0, absent = 0, excused = 0, unmarked = 0;
      members.forEach(function (m) {
        var st = draftMarks[m.id] || "unmarked";
        if (st === "present") present++;
        else if (st === "absent") absent++;
        else if (st === "excused") excused++;
        else unmarked++;
      });

      var rowsHtml = members.map(function (m) {
        var st = draftMarks[m.id] || "unmarked";
        return (
          '<tr>' +
            '<td><strong>' + esc(m.name) + '</strong><div class="lms-subtle">' + esc(m.leapCode) + ' · ' + esc(m.peerGroup) + '</div></td>' +
            '<td>' + esc(m.location) + '</td>' +
            '<td>' +
              '<div class="st-att-toggle" role="group" aria-label="Attendance for ' + esc(m.name) + '">' +
                '<button type="button" class="st-att-btn' + (st === "present" ? " is-present" : "") + '" data-att="' + esc(m.id) + '" data-val="present">Present</button>' +
                '<button type="button" class="st-att-btn' + (st === "absent" ? " is-absent" : "") + '" data-att="' + esc(m.id) + '" data-val="absent">Absent</button>' +
                '<button type="button" class="st-att-btn' + (st === "excused" ? " is-excused" : "") + '" data-att="' + esc(m.id) + '" data-val="excused">Excused</button>' +
              '</div>' +
            '</td>' +
            '<td><span class="lms-badge ' + (st === "present" ? "lms-badge--ok" : (st === "absent" ? "lms-badge--err" : (st === "excused" ? "lms-badge--warn" : "lms-badge--neutral"))) + '">' + esc(st) + '</span></td>' +
          '</tr>'
        );
      }).join("");

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--info">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Attendance rule:</strong> Sessions run every two weeks, six in all, so the 80% means <strong>5 of 6 sessions attended or excused</strong>. Saving here updates every participant’s My Progress bar immediately.</div></div>' +

          '<div class="lms-grid-4">' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Present</div><div class="lms-kpi__value" style="color:#145A32;">' + present + '</div><div class="lms-kpi__sub">of ' + members.length + ' participants</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Excused</div><div class="lms-kpi__value" style="color:#7A5200;">' + excused + '</div><div class="lms-kpi__sub">Counts toward 80%</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Absent</div><div class="lms-kpi__value" style="color:#9C240E;">' + absent + '</div><div class="lms-kpi__sub">Does not count</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Unmarked</div><div class="lms-kpi__value">' + unmarked + '</div><div class="lms-kpi__sub">' + (unmarked ? "Pending register" : "All marked ✓") + '</div></div>' +
          '</div>' +

          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:10px;">' +
              '<div class="lms-row" style="gap:8px;">' +
                '<label class="lms-label" for="att-sess-sel">Session:</label>' +
                '<select class="lms-select" id="att-sess-sel" style="width:auto;min-height:36px;">' +
                  s.sessions.map(function (ss) { return '<option value="' + esc(ss.id) + '"' + (ss.id === activeSessionId ? " selected" : "") + '>Session ' + ss.number + ' (Week ' + ss.week + ' · ' + esc(ss.date) + ')</option>'; }).join("") +
                '</select>' +
              '</div>' +
              '<div class="lms-row" style="gap:8px;">' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="att-mark-rest"' + (unmarked === 0 ? " disabled" : "") + '>Mark the other ' + unmarked + ' present</button>' +
                '<button type="button" class="lms-btn lms-btn--primary lms-btn--sm" id="att-save-btn">Save attendance</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lms-table-wrap">' +
            '<table class="lms-table"><thead><tr><th>Participant</th><th>Location</th><th>Mark Attendance</th><th>Status</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
          '</div>' +
          '<p class="lms-subtle" style="margin:0;">Selected session: <strong>' + esc(sess.title) + '</strong> · Cohort 26-02 (18 fictional participants).</p>' +
        '</div>';

      document.getElementById("att-sess-sel").addEventListener("change", function (e) {
        activeSessionId = e.target.value;
        loadDrafts();
        render();
      });

      shell.bodyEl.querySelectorAll("[data-att]").forEach(function (b) {
        b.addEventListener("click", function () {
          draftMarks[b.getAttribute("data-att")] = b.getAttribute("data-val");
          render();
        });
      });

      document.getElementById("att-mark-rest").addEventListener("click", function () {
        Object.keys(draftMarks).forEach(function (pid) {
          if (draftMarks[pid] === "unmarked") draftMarks[pid] = "present";
        });
        render();
        window.LEAP_SHELL.toast("Remaining unmarked participants set to Present (click Save attendance).", "ok");
      });

      document.getElementById("att-save-btn").addEventListener("click", function () {
        window.LEAP_STORE.mutate(function (st) {
          var now = new Date().toISOString();
          Object.keys(draftMarks).forEach(function (pid) {
            var p = st.participants.find(function (x) { return x.id === pid; });
            if (!p) return;
            p.attendance = p.attendance || {};
            p.attendance[activeSessionId] = {
              status: draftMarks[pid],
              note: (p.attendance[activeSessionId] && p.attendance[activeSessionId].note) || "",
              recordedBy: shell.session.name,
              updatedAt: now
            };
          });
          // Resolve open queue task for Session 2 if all marked
          var allMarked = Object.keys(draftMarks).every(function (k) { return draftMarks[k] !== "unmarked"; });
          if (allMarked && activeSessionId === "session-2") {
            var qt = st.staffQueue.find(function (q) { return q.id === "q-2"; });
            if (qt) qt.status = "done";
          }
        });
        window.LEAP_SHELL.toast("Attendance saved — participant progress bars updated!", "ok");
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

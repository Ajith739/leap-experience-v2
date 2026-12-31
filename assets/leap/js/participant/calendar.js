/* ==========================================================================
   LEAP Experience V2 — Participant 12-Week Calendar & .ics Export
   ========================================================================== */
(function () {
  "use strict";

  function toIcsDate(iso) {
    return iso.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function buildIcs(sessions) {
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Lead Africa Network//LEAP Experience Demo//EN",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:LEAP Experience Cohort 26-02 (Sample Dates)"
    ];
    sessions.forEach(function (ss) {
      lines.push("BEGIN:VEVENT");
      lines.push("UID:" + ss.id + "-demo@leap-experience.example");
      lines.push("DTSTAMP:20260901T080000Z");
      lines.push("DTSTART:" + toIcsDate(ss.startUtc));
      lines.push("DTEND:" + toIcsDate(ss.endUtc));
      lines.push("SUMMARY:LEAP " + ss.title);
      lines.push("DESCRIPTION:Sample cohort date for demonstration. Official meeting links are issued by Lead Africa Network.");
      lines.push("LOCATION:Online (LEAP Experience)");
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Calendar",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Calendar" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var filterWeek = 0; // 0 = all weeks

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var prog = window.LEAP_STORE.getParticipantProgress(pId);
      var tz = p.timezone || "Africa/Nairobi";

      var weekBtns = '<button type="button" class="lms-btn ' + (filterWeek === 0 ? "lms-btn--dark" : "lms-btn--outline") + ' lms-btn--sm" data-wk="0">All 12 weeks</button>' +
        s.weeks.map(function (w) {
          return '<button type="button" class="lms-btn ' + (filterWeek === w.week ? "lms-btn--primary" : "lms-btn--outline") + ' lms-btn--sm" data-wk="' + w.week + '">W' + w.week + (w.hasSession ? " · S" + w.sessionNumber : "") + '</button>';
        }).join("");

      var visibleWeeks = filterWeek === 0 ? s.weeks : s.weeks.filter(function (w) { return w.week === filterWeek; });

      var itemsHtml = visibleWeeks.map(function (w) {
        var mod = window.LEAP_MODULES.getForWeek(w.week);
        var sess = s.sessions.find(function (ss) { return ss.week === w.week; });
        var sessRec = sess && p.attendance && p.attendance[sess.id];
        var sessStatus = sessRec ? sessRec.status : "upcoming";
        var rows = [];

        rows.push(
          '<div class="pt-cal-item">' +
            '<div class="pt-cal-date"><strong>' + esc(w.releaseDate.slice(5)) + '</strong>Mon · W' + w.week + '</div>' +
            '<div><div class="lms-row" style="gap:6px;margin-bottom:2px;"><span class="lms-badge lms-badge--info">Reading Release</span><span class="lms-subtle">' + esc(mod.shortTitle) + '</span></div>' +
              '<strong>3 chapters released for Week ' + w.week + '</strong>' +
              '<div class="lms-subtle">Read in LEAP and mark each chapter as read.</div></div>' +
            '<a href="/participant/resources.html?week=' + w.week + '" class="lms-btn lms-btn--outline lms-btn--sm">Open Readings</a>' +
          '</div>'
        );

        if (sess) {
          var badgeCls = sessStatus === "present" ? "lms-badge--ok" : (sessStatus === "excused" ? "lms-badge--warn" : (sessStatus === "absent" ? "lms-badge--err" : "lms-badge--orange"));
          rows.push(
            '<div class="pt-cal-item pt-cal-item--session">' +
              '<div class="pt-cal-date"><strong>' + esc(sess.date.slice(5)) + '</strong>Thu · S' + sess.number + '</div>' +
              '<div><div class="lms-row" style="gap:6px;margin-bottom:2px;"><span class="lms-badge lms-badge--orange">Live Session ' + sess.number + '</span><span class="lms-badge ' + badgeCls + '">' + esc(sessStatus) + '</span></div>' +
                '<strong>' + esc(sess.title) + '</strong>' +
                '<div class="lms-subtle">' + window.LEAP_SHELL.formatDateTime(sess.startUtc, tz) + ' (' + esc(tz) + ') · 90 min</div></div>' +
              '<a href="/participant/session.html?session=' + sess.number + '" class="lms-btn lms-btn--dark lms-btn--sm">Session Details</a>' +
            '</div>'
          );
        }

        if (w.midpointFeedback) {
          rows.push(
            '<div class="pt-cal-item" style="border-left:4px solid #1A4E85;">' +
              '<div class="pt-cal-date"><strong>10-05</strong>Mon · W6</div>' +
              '<div><div class="lms-row" style="gap:6px;margin-bottom:2px;"><span class="lms-badge lms-badge--info">Midpoint Feedback</span></div>' +
                '<strong>Week 6 Midpoint Feedback Window Opens</strong>' +
                '<div class="lms-subtle">Sample window: Mon 5 Oct – Sun 11 Oct.</div></div>' +
              '<a href="/participant/feedback.html" class="lms-btn lms-btn--outline lms-btn--sm">Open Feedback</a>' +
            '</div>'
          );
        }

        rows.push(
          '<div class="pt-cal-item pt-cal-item--deadline">' +
            '<div class="pt-cal-date"><strong>' + esc(w.deadlineDate.slice(5)) + '</strong>Sun · W' + w.week + '</div>' +
            '<div><div class="lms-row" style="gap:6px;margin-bottom:2px;"><span class="lms-badge lms-badge--warn">Reflection Deadline</span></div>' +
              '<strong>Week ' + w.week + ' reflections due (3 chapters)</strong>' +
              '<div class="lms-subtle">Posted reflections are visible to your cohort and facilitators.</div></div>' +
            '<a href="/participant/submission.html?chapter=ch-' + ((w.week - 1) * 3 + 1) + '" class="lms-btn lms-btn--outline lms-btn--sm">Post Reflection</a>' +
          '</div>'
        );

        return '<div class="lms-stack-sm"><h3 class="lms-h3" style="margin-top:8px;">' + esc(w.title) + '</h3>' + rows.join("") + '</div>';
      }).join("");

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--info">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Sample cohort dates:</strong> Dates shown below are demonstration dates for Cohort 26-02 (Aug–Nov 2026) and are not real upcoming programme sessions.</div></div>' +
          '<div class="lms-card">' +
            '<div class="lms-row lms-row--between" style="gap:12px;">' +
              '<div>' +
                '<h2 class="lms-h2">12-Week Programme Schedule</h2>' +
                '<p class="lms-subtle" style="margin:0;">Showing all times in <strong>' + esc(tz) + '</strong> · Attendance: <strong>' + prog.attCount + ' of ' + prog.totalSessions + '</strong> counted (incl. ' + prog.excusedCount + ' excused)</p>' +
              '</div>' +
              '<div class="lms-row">' +
                '<select id="cal-tz" class="lms-select" aria-label="Change time zone" style="min-height:36px;max-width:250px;">' +
                  window.LEAP_DEMO_SEED.TIMEZONES.map(function (t) {
                    return '<option value="' + esc(t.id) + '"' + (t.id === tz ? " selected" : "") + '>' + esc(t.label) + '</option>';
                  }).join("") +
                '</select>' +
                '<button type="button" class="lms-btn lms-btn--primary lms-btn--sm" id="cal-ics-btn">Add all 6 sessions (.ics)</button>' +
              '</div>' +
            '</div>' +
            '<div class="lms-row" style="margin-top:14px;gap:8px;font-size:12.5px;">' +
              '<span class="lms-badge lms-badge--info">Reading Release (Monday)</span>' +
              '<span class="lms-badge lms-badge--orange">Live Session (Weeks 1, 3, 5, 7, 9, 11)</span>' +
              '<span class="lms-badge lms-badge--warn">Reflection Deadline (Sunday)</span>' +
              '<span class="lms-badge lms-badge--ok">Present</span>' +
              '<span class="lms-badge lms-badge--err">Absent</span>' +
            '</div>' +
          '</div>' +
          '<div class="lms-row" style="gap:6px;">' + weekBtns + '</div>' +
          '<div class="lms-stack">' + itemsHtml + '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-wk]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          filterWeek = Number(btn.getAttribute("data-wk"));
          render();
        });
      });

      document.getElementById("cal-tz").addEventListener("change", function (e) {
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (rec) rec.timezone = e.target.value;
        });
        window.LEAP_SHELL.toast("Calendar time zone updated to " + e.target.value + ".", "ok");
        render();
      });

      document.getElementById("cal-ics-btn").addEventListener("click", function () {
        var ics = buildIcs(s.sessions);
        window.LEAP_SHELL.downloadBlob("leap-cohort-26-02-sample-sessions.ics", ics, "text/calendar;charset=utf-8");
        window.LEAP_SHELL.toast("Downloaded .ics calendar file with all 6 sample sessions.", "ok");
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

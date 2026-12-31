/* ==========================================================================
   LEAP Experience V2 — My Progress Dashboard (URGENT CLIENT FEATURE)
   Displays THREE INDEPENDENT 80% certificate progress bars derived strictly
   from shared LEAP_STORE records (never averaged, never hardcoded).
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "My Progress",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "My Progress" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var isStaffView = window.LEAP_PERMISSIONS.isStaffRole(shell.session.role);

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var prog = window.LEAP_STORE.getParticipantProgress(pId);
      var curMod = window.LEAP_MODULES.getForWeek(s.meta.currentWeek || 4);
      var modsDone = prog.modules.filter(function (m) { return m.pct === 100; }).length;

      function certBar(title, done, total, req, pct, met, desc) {
        var donut = window.LEAP_MOTION
          ? window.LEAP_MOTION.buildDonutSvg(pct, { size: 88, stroke: 8, color: met ? "#1F7A46" : "#F44A27", show80Tick: true })
          : '<div class="pt-cert-card__pct">' + pct + '%</div>';
        return (
          '<article class="pt-cert-card' + (met ? " is-met" : "") + '">' +
            '<div class="lms-row lms-row--between">' +
              '<span class="lms-eyebrow lms-eyebrow--plum" style="margin:0;">Independent 80% Bar</span>' +
              '<span class="lms-badge ' + (met ? "lms-badge--ok" : "lms-badge--orange") + '">' + (met ? "80% Met ✓" : "Needs " + Math.max(0, req - done) + " more") + '</span>' +
            '</div>' +
            '<div class="pt-cert-ring-row">' +
              donut +
              '<div style="min-width:0;flex:1;">' +
                '<h3 class="lms-h3" style="margin-bottom:4px;">' + esc(title) + '</h3>' +
                '<div style="font-size:13.5px;font-weight:600;color:#0C0C0C;">' + done + ' of ' + total + ' completed</div>' +
                '<div class="lms-subtle">Target: ' + req + ' (80% tick)</div>' +
              '</div>' +
            '</div>' +
            '<div class="lms-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(title) + ' progress">' +
              '<div class="lms-progress-fill' + (met ? " lms-progress-fill--ok" : "") + '" style="width:' + Math.min(100, pct) + '%;"></div>' +
              '<span class="lms-progress-threshold" style="left:80%;" title="80% minimum required"></span>' +
            '</div>' +
            '<p class="lms-subtle" style="margin:2px 0 0;line-height:1.45;">' + esc(desc) + '</p>' +
          '</article>'
        );
      }

      var weekTrackerHtml = s.weeks.map(function (w) {
        var wCh = s.chapters.filter(function (c) { return c.week === w.week; });
        var wRead = wCh.filter(function (c) { return p.readings && p.readings[c.id]; }).length;
        var wRefl = wCh.filter(function (c) { return prog.postedChapters[c.id]; }).length;
        var pct = Math.round(((wRead + wRefl) / 6) * 100);
        return (
          '<div class="lms-card lms-card--tight" style="padding:12px;">' +
            '<div class="lms-row lms-row--between" style="margin-bottom:4px;">' +
              '<strong style="font-size:13px;">Week ' + w.week + '</strong>' +
              '<span class="lms-badge ' + (pct === 100 ? "lms-badge--ok" : (w.week === s.meta.currentWeek ? "lms-badge--orange" : "lms-badge--neutral")) + '" style="font-size:10.5px;">' + pct + '%</span>' +
            '</div>' +
            '<div class="lms-progress-track" style="height:6px;"><div class="lms-progress-fill' + (pct === 100 ? " lms-progress-fill--ok" : "") + '" style="width:' + pct + '%;"></div></div>' +
            '<div class="lms-subtle" style="font-size:11px;margin-top:5px;">Read ' + wRead + '/3 · Refl ' + wRefl + '/3' + (w.hasSession ? " · S" + w.sessionNumber : "") + '</div>' +
          '</div>'
        );
      }).join("");

      var moduleProgressHtml = prog.modules.map(function (mp) {
        return (
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row" style="gap:14px;align-items:center;">' +
              '<img src="' + esc(mp.module.cover) + '" alt="' + esc(mp.module.coverAlt) + '" style="width:52px;height:77px;object-fit:cover;border-radius:4px;flex-shrink:0;">' +
              '<div style="flex:1;min-width:0;">' +
                '<div class="lms-row lms-row--between" style="margin-bottom:4px;">' +
                  '<strong>Module ' + mp.module.number + ': ' + esc(mp.module.title) + '</strong>' +
                  '<strong>' + mp.pct + '%</strong>' +
                '</div>' +
                '<div class="lms-progress-track"><div class="lms-progress-fill' + (mp.pct >= 80 ? " lms-progress-fill--ok" : "") + '" style="width:' + mp.pct + '%;"></div></div>' +
                '<div class="lms-subtle" style="margin-top:5px;">' + esc(mp.module.weekRange) + ' · Readings ' + mp.read + '/' + mp.readTotal + ' · Reflections ' + mp.reflections + '/' + mp.reflectionsTotal + ' · Sessions ' + mp.sessions + '/' + mp.sessionsTotal + '</div>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join("");

      var staffSection = isStaffView
        ? '<div class="st-private-note-box">' +
            '<div class="lms-row lms-row--between" style="margin-bottom:8px;">' +
              '<strong>Facilitator / Staff View — Private Notes &amp; Reminder</strong>' +
              '<span class="lms-badge lms-badge--warn">Hidden from participants</span>' +
            '</div>' +
            '<p style="margin:0 0 8px;font-size:13px;">Prototype notes whether role switching exists in production is pending LAN approval. Notes saved below stay strictly inside staff-authorised views.</p>' +
            '<textarea class="lms-textarea" id="prog-private-note" style="min-height:72px;background:#FFFDF7;margin-bottom:10px;" placeholder="Private staff note about ' + esc(p.name) + ' (never shown to participant)…">' + esc(p.privateProgressNote || "") + '</textarea>' +
            '<div class="lms-row">' +
              '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="prog-save-note">Save private note</button>' +
              '<button type="button" class="lms-btn lms-btn--dark lms-btn--sm" id="prog-send-reminder">Send reminder to ' + esc(p.firstName) + '</button>' +
              '<a href="../staff/dashboard.html" class="lms-btn lms-btn--outline lms-btn--sm">Open Cohort Dashboard</a>' +
            '</div>' +
          '</div>'
        : "";

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-grid-4">' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Overall Activity</div><div class="lms-kpi__value">' + prog.overallPct + '%</div><div class="lms-kpi__sub">Informational only (not cert rule)</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Current Week</div><div class="lms-kpi__value">W' + s.meta.currentWeek + '<span style="font-size:15px;color:#6E6E6A;"> / 12</span></div><div class="lms-kpi__sub">' + esc(curMod.shortTitle) + '</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Modules Completed</div><div class="lms-kpi__value">' + modsDone + '<span style="font-size:15px;color:#6E6E6A;"> / 3</span></div><div class="lms-kpi__sub">Four weeks per module</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">My Plan (PDP)</div><div class="lms-kpi__value">' + prog.planStepsDone + '<span style="font-size:15px;color:#6E6E6A;"> / 6</span></div><div class="lms-kpi__sub">' + prog.planPct + '% · Not part of certificate</div></div>' +
          '</div>' +

          '<section>' +
            '<div class="lms-row lms-row--between" style="margin-bottom:12px;align-items:flex-start;flex-wrap:wrap;gap:10px;">' +
              '<div style="flex:1;min-width:260px;">' +
                '<h2 class="lms-h2">Certificate Eligibility — Three Independent 80% Bars</h2>' +
                '<p class="lms-subtle" style="margin:0;">Each requirement must reach <strong>80% on its own</strong> (never averaged). Excused absences count toward attendance. Eligibility does not automatically issue an official certificate — the Program Director signs after Module 3.</p>' +
              '</div>' +
              '<span class="lms-badge ' + (prog.certificateEligible ? "lms-badge--ok" : "lms-badge--dark") + '" style="flex-shrink:0;">' + (prog.certificateEligible ? "Eligible (Pending Signature)" : "In Progress") + '</span>' +
            '</div>' +
            '<div class="pt-cert-grid">' +
              certBar("Chapters marked as read", prog.readCount, prog.totalReadings, prog.reqReadings, prog.readPct, prog.readMet, "Marked manually inside Learning Resources as you complete each chapter (3 chapters/week × 12 weeks = 36 total).") +
              certBar("Reflections posted", prog.reflCount, prog.totalReflections, prog.reqReflections, prog.reflPct, prog.reflMet, "Every posted reflection counts toward the 80% requirement, even if no facilitator reviews it (36 total).") +
              certBar("Sessions attended", prog.attCount, prog.totalSessions, prog.reqSessions, prog.attPct, prog.attMet, "6 live sessions (Weeks 1, 3, 5, 7, 9 & 11) — 80% means 5 of 6 attended or excused. Excused absences: " + prog.excusedCount + ".") +
            '</div>' +
          '</section>' +

          staffSection +

          '<div class="lms-grid-main-side">' +
            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:12px;">Module Progress</h2>' +
                '<div class="lms-stack-sm">' + moduleProgressHtml + '</div>' +
              '</div>' +
              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:12px;">12-Week Tracker</h2>' +
                '<div class="lms-grid-4">' + weekTrackerHtml + '</div>' +
              '</div>' +
            '</div>' +

            '<div class="lms-stack">' +
              '<div class="pt-embossed-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title" style="font-family:var(--lms-font-serif);">Signed Commitment Record</h2><span class="lms-badge lms-badge--neutral">Read only</span></div>' +
                '<p style="margin:0 0 8px;font-size:13.5px;">Attend sessions: <strong>at least 80%</strong></p>' +
                '<p style="margin:0 0 8px;font-size:13.5px;">Assigned tasks: <strong>all</strong></p>' +
                '<p style="margin:0 0 8px;font-size:13.5px;">Signed: <strong>' + esc(p.commitmentSignedDate || "Not signed") + '</strong></p>' +
                '<p style="margin:0 0 12px;font-size:13px;color:#595959;font-style:italic;line-height:1.5;">“' + esc(window.LEAP_DEMO_SEED.COMMITMENT_TEXT) + '”</p>' +
                '<p class="lms-subtle" style="margin:0;">Record ref: LA-CMT-DEMO-' + esc(p.id) + '</p>' +
              '</div>' +
              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:8px;">Keep Moving</h2>' +
                '<div class="lms-stack-sm">' +
                  '<a href="resources.html" class="lms-btn lms-btn--primary lms-btn--sm lms-btn--block">Mark Chapters as Read</a>' +
                  '<a href="submission.html" class="lms-btn lms-btn--dark lms-btn--sm lms-btn--block">Post a Reflection</a>' +
                  '<a href="plan.html" class="lms-btn lms-btn--outline lms-btn--sm lms-btn--block">Open My Plan (PDP)</a>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      var saveNoteBtn = document.getElementById("prog-save-note");
      if (saveNoteBtn) saveNoteBtn.addEventListener("click", function () {
        var noteEl = document.getElementById("prog-private-note");
        var val = noteEl ? noteEl.value.trim() : "";
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === p.id; });
          if (rec) rec.privateProgressNote = val;
        });
        window.LEAP_SHELL.toast("Private staff note saved (hidden from participants).", "ok");
      });

      var remBtn = document.getElementById("prog-send-reminder");
      if (remBtn) remBtn.addEventListener("click", function () {
        window.LEAP_STORE.mutate(function (st) {
          st.notifications.unshift({
            id: "n-" + Date.now(),
            role: "participant",
            participantId: p.id,
            title: "Reminder from your facilitator",
            meta: "Just now · Check your weekly readings and reflections",
            link: "/participant/progress.html",
            unread: true
          });
          st.nudgeLog.unshift({
            id: "ng-" + Date.now(),
            participantId: p.id,
            participantName: p.name,
            by: shell.session.name,
            sentAt: new Date().toISOString(),
            message: "Friendly reminder sent from My Progress (staff review view)."
          });
        });
        window.LEAP_SHELL.toast("Demonstration reminder notification added for " + p.name + ".", "ok");
      });
      if (window.LEAP_MOTION) {
        window.LEAP_MOTION.animateDonuts(shell.bodyEl);
        window.LEAP_MOTION.animateBars(shell.bodyEl);
      }
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

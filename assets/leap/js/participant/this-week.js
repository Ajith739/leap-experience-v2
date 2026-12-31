/* ==========================================================================
   LEAP Experience V2 — Participant "This Week" Dashboard
   Prototype reference: https://leap-experience-gilt.vercel.app/
   Dynamically driven by shared LEAP_STORE records.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "This Week",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "This Week" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var selectedWeek = window.LEAP_STORE.getState().meta.currentWeek || 4;

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var prog = window.LEAP_STORE.getParticipantProgress(pId);
      var mod = window.LEAP_MODULES.getForWeek(selectedWeek);
      var weekObj = s.weeks.find(function (w) { return w.week === selectedWeek; }) || s.weeks[3];
      var weekChapters = s.chapters.filter(function (c) { return c.week === selectedWeek; });
      var nextSession = s.sessions.find(function (ss) { return ss.week >= selectedWeek; }) || s.sessions[s.sessions.length - 1];

      // Build 7 weekly activities ("Do this next" & "Done this week")
      var weekItems = [];
      weekChapters.forEach(function (ch) {
        var isRead = Boolean(p.readings && p.readings[ch.id]);
        weekItems.push({
          id: "read-" + ch.id,
          type: "reading",
          chapterId: ch.id,
          done: isRead,
          title: "Read Chapter " + ch.number,
          meta: "Released " + window.LEAP_SHELL.formatDate(ch.releaseDate, p.timezone) + " · " + ch.topic,
          actionLabel: isRead ? "Marked Read" : "Mark as read",
          href: "resources.html?week=" + selectedWeek
        });
      });
      weekChapters.forEach(function (ch) {
        var isPosted = Boolean(prog.postedChapters[ch.id]);
        weekItems.push({
          id: "refl-" + ch.id,
          type: "reflection",
          chapterId: ch.id,
          done: isPosted,
          title: "Post reflection for Chapter " + ch.number,
          meta: "Due " + window.LEAP_SHELL.formatDate(ch.reflectionDue, p.timezone),
          actionLabel: isPosted ? "View" : "Write reflection",
          href: "submission.html?chapter=" + ch.id
        });
      });
      weekItems.push({
        id: "extra-" + selectedWeek,
        type: "link",
        done: weekObj.hasSession ? Boolean(p.attendance && p.attendance["session-" + weekObj.sessionNumber] && p.attendance["session-" + weekObj.sessionNumber].status !== "unmarked") : prog.planStepsDone >= 2,
        title: weekObj.hasSession ? ("Prepare & join Live Session " + weekObj.sessionNumber) : "Update one action in My Plan & peer group check-in",
        meta: weekObj.hasSession ? ("Live session · " + window.LEAP_SHELL.formatDate(weekObj.sessionDate, p.timezone)) : "Non-session week · Rotating WhatsApp peer group",
        actionLabel: weekObj.hasSession ? "Open session" : "Open My Plan",
        href: weekObj.hasSession ? ("session.html?session=" + weekObj.sessionNumber) : "plan.html"
      });

      var doNext = weekItems.filter(function (i) { return !i.done; });
      var doneList = weekItems.filter(function (i) { return i.done; });

      var weeksStrip = s.weeks.map(function (w) {
        var wCh = s.chapters.filter(function (c) { return c.week === w.week; });
        var wDone = wCh.every(function (c) { return p.readings && p.readings[c.id] && prog.postedChapters[c.id]; });
        var cls = "pt-week-pill";
        if (w.week === s.meta.currentWeek) cls += " is-current";
        else if (wDone) cls += " is-done";
        if (w.week === selectedWeek) cls += " is-selected";
        return '<button type="button" class="' + cls + '" data-week-btn="' + w.week + '" aria-label="View Week ' + w.week + '">' +
          '<strong>W' + w.week + '</strong>' +
          '<span>' + (w.hasSession ? "S" + w.sessionNumber : (w.midpointFeedback ? "FB" : "Read")) + '</span>' +
        '</button>';
      }).join("");

      var threads = s.messageThreads.filter(function (t) { return !t.participantId || t.participantId === p.id; });
      var latestMsgsHtml = threads.map(function (t) {
        var last = t.messages[t.messages.length - 1];
        return '<a href="messages.html?thread=' + esc(t.id) + '" class="lms-notif-item' + (t.unreadForParticipant ? " is-unread" : "") + '" style="border-radius:10px;border:1px solid #E1E1DD;margin-bottom:8px;">' +
          '<div class="lms-row lms-row--between" style="gap:6px;"><strong style="font-size:13px;color:#0C0C0C;">' + esc(t.title) + '</strong>' + (t.unreadForParticipant ? '<span class="lms-badge lms-badge--orange">New</span>' : "") + '</div>' +
          '<div class="lms-subtle" style="margin-top:3px;">' + (last ? esc(last.text.slice(0, 88)) + (last.text.length > 88 ? "…" : "") : "No messages yet") + '</div>' +
        '</a>';
      }).join("");

      var modulesCardsHtml = prog.modules.map(function (mp) {
        var isCur = mp.module.id === mod.id;
        return (
          '<article class="lms-mod-card' + (isCur ? " is-current" : "") + '">' +
            '<div class="lms-mod-card__cover-wrap">' +
              '<img class="lms-mod-card__cover" src="' + esc(mp.module.cover) + '" alt="' + esc(mp.module.coverAlt) + '" style="width:108px;height:160px;">' +
            '</div>' +
            '<div class="lms-mod-card__body">' +
              '<div class="lms-row lms-row--between" style="gap:4px;">' +
                '<span class="lms-eyebrow" style="margin:0;">Module ' + mp.module.number + '</span>' +
                '<span class="lms-badge ' + (isCur ? "lms-badge--orange" : (mp.pct === 100 ? "lms-badge--ok" : "lms-badge--neutral")) + '">' + (isCur ? "Current" : mp.module.weekRange) + '</span>' +
              '</div>' +
              '<h3 class="lms-mod-card__title">' + esc(mp.module.title) + '</h3>' +
              '<p class="lms-mod-card__subtitle">' + esc(mp.module.subtitle) + '</p>' +
              '<p class="lms-mod-card__meta">Author: ' + esc(mp.module.author) + ' · ' + esc(mp.module.weekRange) + '</p>' +
              '<div style="margin-top:4px;">' +
                '<div class="lms-row lms-row--between" style="font-size:12px;margin-bottom:4px;"><span>Progress</span><strong>' + mp.pct + '%</strong></div>' +
                '<div class="lms-progress-track"><div class="lms-progress-fill' + (mp.pct >= 80 ? " lms-progress-fill--ok" : "") + '" style="width:' + mp.pct + '%;"></div></div>' +
                '<p class="lms-subtle" style="margin:6px 0 0;">Readings ' + mp.read + '/' + mp.readTotal + ' · Reflections ' + mp.reflections + '/' + mp.reflectionsTotal + ' · Sessions ' + mp.sessions + '/' + mp.sessionsTotal + '</p>' +
              '</div>' +
              '<div class="lms-mod-card__foot">' +
                '<a href="resources.html?module=' + esc(mp.module.id) + '" class="lms-btn ' + (isCur ? "lms-btn--primary" : "lms-btn--outline") + ' lms-btn--sm lms-btn--block">Continue Learning</a>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join("");

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<section class="pt-week-hero">' +
            '<div>' +
              '<p class="lms-eyebrow" style="color:#FFA392;">Cohort 26-02 (Sample) · Week ' + s.meta.currentWeek + ' of 12</p>' +
              '<h2 class="pt-week-hero__title">Welcome back, ' + esc(p.firstName || p.name) + '</h2>' +
              '<p class="pt-week-hero__sub">Viewing <strong>Week ' + selectedWeek + '</strong>: 3 chapters, 3 reflections and ' + (weekObj.hasSession ? "Live Session " + weekObj.sessionNumber : "peer-group & My Plan action") + '. Completing an activity updates your progress immediately.</p>' +
              '<div class="lms-row">' +
                '<a href="resources.html?week=' + selectedWeek + '" class="lms-btn lms-btn--primary">Continue Learning</a>' +
                '<a href="progress.html" class="lms-btn lms-btn--outline" style="background:rgba(255,255,255,0.1);color:#FFFFFF;border-color:rgba(255,255,255,0.28);">See My Progress</a>' +
              '</div>' +
            '</div>' +
            '<div class="pt-week-hero__module">' +
              '<img class="pt-week-hero__cover" src="' + esc(mod.cover) + '" alt="' + esc(mod.coverAlt) + '">' +
              '<div>' +
                '<span class="lms-badge" style="background:rgba(232,75,50,0.26);color:#FFD5CD;border-color:rgba(255,163,146,0.3);margin-bottom:6px;">' + esc(mod.code) + '</span>' +
                '<div style="font-size:15.5px;font-weight:700;line-height:1.25;">' + esc(mod.title) + '</div>' +
                '<div style="font-size:12px;color:#CFCFCB;font-style:italic;margin-top:2px;">' + esc(mod.subtitle) + '</div>' +
                '<div style="font-size:11.5px;color:#C4BACF;margin-top:6px;">' + esc(mod.author) + ' · ' + esc(mod.weekRange) + '</div>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<div class="pt-weeks-wrap">' +
            '<div class="pt-weeks-head">' +
              '<strong style="color:#0C0C0C;">12-Week Learning Rhythm</strong>' +
              '<span>Modules: <strong>1 Heart</strong> (W1–4) · <strong>2 Head</strong> (W5–8) · <strong>3 Hands</strong> (W9–12) — <em>proposed</em></span>' +
            '</div>' +
            '<div class="pt-weeks-strip" aria-label="12 week indicators">' + weeksStrip + '</div>' +
          '</div>' +

          '<div class="lms-grid-4">' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Readings Read</div><div class="lms-kpi__value">' + prog.readCount + '<span style="font-size:15px;color:#6E6E6A;font-weight:500;"> / ' + prog.totalReadings + '</span></div><div class="lms-kpi__sub">' + prog.readPct + '% · Need ' + prog.reqReadings + ' (80%)</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Reflections Posted</div><div class="lms-kpi__value">' + prog.reflCount + '<span style="font-size:15px;color:#6E6E6A;font-weight:500;"> / ' + prog.totalReflections + '</span></div><div class="lms-kpi__sub">' + prog.reflPct + '% · Need ' + prog.reqReflections + ' (80%)</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Sessions Attended</div><div class="lms-kpi__value">' + prog.attCount + '<span style="font-size:15px;color:#6E6E6A;font-weight:500;"> / ' + prog.totalSessions + '</span></div><div class="lms-kpi__sub">' + prog.attPct + '% · Need ' + prog.reqSessions + ' (80%)</div></div>' +
            '<div class="lms-kpi" style="background:' + (prog.certificateEligible ? "#ECF7F0" : "#F8F7F3") + ';border-color:' + (prog.certificateEligible ? "#B6DEC4" : "#E1E1DD") + ';"><div class="lms-kpi__label">Certificate Status</div><div class="lms-kpi__value" style="font-size:21px;color:' + (prog.certificateEligible ? "#145A32" : "#0C0C0C") + ';">' + (prog.certificateEligible ? "Eligible" : "In Progress") + '</div><div class="lms-kpi__sub">3 independent 80% bars</div></div>' +
          '</div>' +

          '<div class="lms-grid-main-side">' +
            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<div class="lms-card__head">' +
                  '<h2 class="lms-card__title">Do This Next — Week ' + selectedWeek + ' (' + doNext.length + ' of 7 remaining)</h2>' +
                  '<span class="lms-badge lms-badge--neutral">' + doneList.length + ' done</span>' +
                '</div>' +
                (doNext.length
                  ? '<div class="pt-task-list">' + doNext.map(function (it, i) {
                      return '<div class="pt-task">' +
                        '<div class="pt-task__num">' + (i + 1) + '</div>' +
                        '<div class="pt-task__body"><div class="pt-task__title">' + esc(it.title) + '</div><div class="pt-task__meta">' + esc(it.meta) + '</div></div>' +
                        (it.type === "reading"
                          ? '<button type="button" class="lms-btn lms-btn--primary lms-btn--sm" data-mark-read="' + esc(it.chapterId) + '">Mark as read</button>'
                          : '<a href="' + esc(it.href) + '" class="lms-btn lms-btn--outline lms-btn--sm">' + esc(it.actionLabel) + '</a>') +
                      '</div>';
                    }).join("") + '</div>'
                  : '<div class="lms-empty"><h3 class="lms-empty__title">All 7 Week ' + selectedWeek + ' items are done!</h3><p class="lms-empty__text">Great consistency. You can browse cohort reflections or update My Plan.</p><a href="reflections.html" class="lms-btn lms-btn--primary lms-btn--sm">Read Cohort Reflections</a></div>'
                ) +
              '</div>' +

              '<div class="lms-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title">Done This Week (' + doneList.length + ')</h2></div>' +
                (doneList.length
                  ? '<div class="pt-task-list">' + doneList.map(function (it) {
                      return '<div class="pt-task is-done">' +
                        '<div class="pt-task__num">✓</div>' +
                        '<div class="pt-task__body"><div class="pt-task__title">' + esc(it.title) + '</div><div class="pt-task__meta">' + esc(it.meta) + '</div></div>' +
                        (it.type === "reading"
                          ? '<button type="button" class="lms-btn lms-btn--ghost lms-btn--sm" data-mark-read="' + esc(it.chapterId) + '">Undo</button>'
                          : '<a href="' + esc(it.href) + '" class="lms-btn lms-btn--ghost lms-btn--sm">Open</a>') +
                      '</div>';
                    }).join("") + '</div>'
                  : '<p class="lms-subtle" style="margin:0;">No items completed for Week ' + selectedWeek + ' yet.</p>'
                ) +
              '</div>' +
            '</div>' +

            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title">Upcoming Live Session</h2><span class="lms-badge lms-badge--orange">Session ' + nextSession.number + '</span></div>' +
                '<h3 class="lms-h3">' + esc(nextSession.title) + '</h3>' +
                '<p class="lms-subtle" style="margin:4px 0 12px;">Week ' + nextSession.week + ' · ' + window.LEAP_SHELL.formatDate(nextSession.date, p.timezone) + ' · ' + esc(p.timezone) + '</p>' +
                '<a href="session.html?session=' + nextSession.number + '" class="lms-btn lms-btn--dark lms-btn--sm lms-btn--block">View Session Details</a>' +
              '</div>' +

              '<div class="lms-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title">Latest Messages</h2><a href="messages.html" class="lms-subtle" style="text-decoration:underline;">View all</a></div>' +
                latestMsgsHtml +
              '</div>' +

              '<div class="lms-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title">Certificate Readiness</h2><a href="progress.html" class="lms-subtle" style="text-decoration:underline;color:#0C0C0C;font-weight:600;">Details</a></div>' +
                '<div class="pt-mini-bar"><div class="lms-row lms-row--between" style="font-size:12.5px;margin-bottom:5px;"><span>Readings</span><strong>' + prog.readPct + '%</strong></div><div class="lms-progress-track"><div class="lms-progress-fill' + (prog.readMet ? " lms-progress-fill--ok" : "") + '" style="width:' + prog.readPct + '%;"></div><span class="lms-progress-threshold" style="left:80%;"></span></div></div>' +
                '<div class="pt-mini-bar"><div class="lms-row lms-row--between" style="font-size:12.5px;margin-bottom:5px;"><span>Reflections</span><strong>' + prog.reflPct + '%</strong></div><div class="lms-progress-track"><div class="lms-progress-fill' + (prog.reflMet ? " lms-progress-fill--ok" : "") + '" style="width:' + prog.reflPct + '%;"></div><span class="lms-progress-threshold" style="left:80%;"></span></div></div>' +
                '<div class="pt-mini-bar"><div class="lms-row lms-row--between" style="font-size:12.5px;margin-bottom:5px;"><span>Attendance</span><strong>' + prog.attPct + '%</strong></div><div class="lms-progress-track"><div class="lms-progress-fill' + (prog.attMet ? " lms-progress-fill--ok" : "") + '" style="width:' + prog.attPct + '%;"></div><span class="lms-progress-threshold" style="left:80%;"></span></div></div>' +
              '</div>' +

              '<div class="lms-card lms-card--plum-soft">' +
                '<h2 class="lms-card__title" style="margin-bottom:6px;">Commitment &amp; Onboarding</h2>' +
                '<p style="margin:0 0 6px;font-size:13px;">Commitment: <strong>' + (p.commitmentSigned ? "Signed (" + esc(p.commitmentSignedDate) + ")" : "Pending signature") + '</strong></p>' +
                '<p style="margin:0 0 12px;font-size:13px;">Onboarding: <strong>' + ((p.onboarding && p.onboarding.completedSteps) ? p.onboarding.completedSteps.length : 0) + ' of 11 completed</strong></p>' +
                '<a href="onboarding.html" class="lms-btn lms-btn--outline lms-btn--sm lms-btn--block">Review Onboarding Checklist</a>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<section>' +
            '<div class="lms-row lms-row--between" style="margin-bottom:12px;">' +
              '<div><h2 class="lms-h2">Your Three Leadership Modules</h2><p class="lms-subtle" style="margin:0;">Proposed week mapping pending client confirmation.</p></div>' +
              '<a href="resources.html" class="lms-btn lms-btn--outline lms-btn--sm">All Learning Resources</a>' +
            '</div>' +
            '<div class="lms-mod-grid">' + modulesCardsHtml + '</div>' +
          '</section>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-week-btn]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedWeek = Number(btn.getAttribute("data-week-btn"));
          render();
        });
      });

      shell.bodyEl.querySelectorAll("[data-mark-read]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var chId = btn.getAttribute("data-mark-read");
          var nowRead = window.LEAP_STORE.toggleChapterRead(pId, chId);
          window.LEAP_SHELL.toast(nowRead ? "Chapter marked as read — progress updated." : "Chapter unmarked.", "ok");
          render();
        });
      });
      if (window.LEAP_MOTION) window.LEAP_MOTION.animateBars(shell.bodyEl);
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

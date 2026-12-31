/* ==========================================================================
   LEAP Experience V2 — Shared Demonstration State Store
   Provides a clean adapter boundary (LEAP_DATA_ADAPTER) so future backend
   APIs can replace localStorage without rewriting UI screens.
   ========================================================================== */
(function (global) {
  "use strict";

  var STORAGE_KEY = "leap_lms_demo_state_v2";
  var DRAFTS_KEY = "leap_lms_drafts_v1";
  var listeners = [];
  var state = null;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.meta && parsed.meta.version === 2) {
          state = parsed;
          return state;
        }
      }
    } catch {}
    state = global.LEAP_DEMO_SEED.createSeedState();
    saveState(false);
    return state;
  }

  function saveState(notify) {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
    if (notify !== false) emit();
  }

  function emit() {
    var snap = state;
    listeners.slice().forEach(function (fn) {
      try { fn(snap); } catch (e) { console.error(e); }
    });
  }

  function getState() {
    if (!state) loadState();
    return state;
  }

  function mutate(fn) {
    if (!state) loadState();
    var result = fn(state);
    saveState(true);
    return result;
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  function resetDemo() {
    state = global.LEAP_DEMO_SEED.createSeedState();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      localStorage.removeItem(DRAFTS_KEY);
    } catch {}
    emit();
    return state;
  }

  // Preserved across session-ended so participants never lose drafts
  function getDraft(key) {
    try {
      var all = JSON.parse(localStorage.getItem(DRAFTS_KEY) || "{}");
      return all[key] || "";
    } catch {
      return "";
    }
  }

  function setDraft(key, val) {
    try {
      var all = JSON.parse(localStorage.getItem(DRAFTS_KEY) || "{}");
      if (val === "" || val == null) delete all[key];
      else all[key] = String(val);
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(all));
    } catch {}
  }

  function getParticipant(participantId) {
    var s = getState();
    return s.participants.find(function (p) { return p.id === participantId; }) || s.participants[0];
  }

  function getCohort(cohortId) {
    var s = getState();
    return s.cohorts.find(function (c) { return c.id === cohortId; }) || s.cohorts[0];
  }

  // Computes certificate progress using THREE INDEPENDENT 80% thresholds
  function getParticipantProgress(participantId) {
    var s = getState();
    var p = getParticipant(participantId);
    var totalReadings = s.chapters.length;     // 36
    var totalReflections = s.chapters.length;  // 36
    var totalSessions = s.sessions.length;     // 6

    var reqReadings = Math.ceil(totalReadings * 0.8);       // 29
    var reqReflections = Math.ceil(totalReflections * 0.8); // 29
    var reqSessions = Math.ceil(totalSessions * 0.8);       // 5

    var readCount = Object.keys(p.readings || {}).length;

    // Reflections posted by this participant (distinct chapters with submitted/v2_under_review/changes_requested/accepted)
    var postedChapters = {};
    s.reflections.forEach(function (r) {
      if (r.participantId === p.id && r.status !== "draft" && r.versions && r.versions.length > 0) {
        postedChapters[r.chapterId] = true;
      }
    });
    var reflCount = Object.keys(postedChapters).length;

    // Sessions attended: present OR excused both count toward 80%
    var attCount = 0;
    var excusedCount = 0;
    var absentCount = 0;
    var recordedSessions = 0;
    s.sessions.forEach(function (sess) {
      var rec = p.attendance && p.attendance[sess.id];
      if (!rec || !rec.status || rec.status === "unmarked") return;
      recordedSessions++;
      if (rec.status === "present") attCount++;
      else if (rec.status === "excused") { attCount++; excusedCount++; }
      else if (rec.status === "absent") absentCount++;
    });

    var readPct = Math.round((readCount / totalReadings) * 100);
    var reflPct = Math.round((reflCount / totalReflections) * 100);
    var attPct = Math.round((attCount / totalSessions) * 100);

    var readMet = readCount >= reqReadings;
    var reflMet = reflCount >= reqReflections;
    var attMet = attCount >= reqSessions;

    var plan = s.plan[p.id];
    var planStepsDone = plan ? (plan.completedSteps || []).length : 0;
    var planPct = Math.round((planStepsDone / 6) * 100);

    // Module-by-module progress
    var modules = (global.LEAP_MODULES ? global.LEAP_MODULES.list : []).map(function (m) {
      var mChapters = s.chapters.filter(function (c) { return c.moduleId === m.id; });
      var mSessions = s.sessions.filter(function (ss) { return ss.moduleId === m.id; });
      var mRead = mChapters.filter(function (c) { return p.readings && p.readings[c.id]; }).length;
      var mRefl = mChapters.filter(function (c) { return postedChapters[c.id]; }).length;
      var mAtt = mSessions.filter(function (ss) {
        var r = p.attendance && p.attendance[ss.id];
        return r && (r.status === "present" || r.status === "excused");
      }).length;
      var totalUnits = mChapters.length * 2 + mSessions.length;
      var doneUnits = mRead + mRefl + mAtt;
      return {
        module: m,
        read: mRead,
        readTotal: mChapters.length,
        reflections: mRefl,
        reflectionsTotal: mChapters.length,
        sessions: mAtt,
        sessionsTotal: mSessions.length,
        pct: totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0
      };
    });

    // Overall learning activity progress (informational only — NOT certificate eligibility)
    var overallPct = Math.round(((readCount + reflCount + attCount + planStepsDone) / (totalReadings + totalReflections + totalSessions + 6)) * 100);

    // Risk triggers (prototype rule: 7-day inactivity, unexcused absence, overdue reflection)
    var triggers = [];
    if ((p.lastActiveDaysAgo || 0) >= 7) triggers.push("7+ days inactive");
    if (absentCount >= 1) triggers.push("Unexcused absence");
    var releasedByW3 = 9;
    if (p.cohortId === "cohort-26-02" && p.id !== "p-new" && reflCount < releasedByW3 - 2) triggers.push("Overdue reflections");

    var riskStatus = triggers.length >= 2 ? "at_risk" : (triggers.length === 1 ? "needs_follow_up" : "on_track");

    return {
      participantId: p.id,
      readCount: readCount,
      totalReadings: totalReadings,
      reqReadings: reqReadings,
      readPct: readPct,
      readMet: readMet,
      reflCount: reflCount,
      totalReflections: totalReflections,
      reqReflections: reqReflections,
      reflPct: reflPct,
      reflMet: reflMet,
      attCount: attCount,
      excusedCount: excusedCount,
      absentCount: absentCount,
      recordedSessions: recordedSessions,
      totalSessions: totalSessions,
      reqSessions: reqSessions,
      attPct: attPct,
      attMet: attMet,
      certificateEligible: readMet && reflMet && attMet,
      planStepsDone: planStepsDone,
      planPct: planPct,
      overallPct: overallPct,
      modules: modules,
      postedChapters: postedChapters,
      triggers: triggers,
      riskStatus: riskStatus
    };
  }

  function getCohortStats(cohortId) {
    var s = getState();
    var members = s.participants.filter(function (p) { return p.cohortId === cohortId && p.id !== "p-new"; });
    var count = members.length || 1;
    var onTrack = 0, followUp = 0, atRisk = 0;
    var totalRead = 0, totalRefl = 0, totalAtt = 0;
    var memberRows = members.map(function (m) {
      var pr = getParticipantProgress(m.id);
      if (pr.riskStatus === "at_risk") atRisk++;
      else if (pr.riskStatus === "needs_follow_up") followUp++;
      else onTrack++;
      totalRead += pr.readPct;
      totalRefl += pr.reflPct;
      totalAtt += pr.attPct;
      return { participant: m, progress: pr };
    });

    var sessionStats = s.sessions.map(function (sess) {
      var present = 0, excused = 0, absent = 0, unmarked = 0;
      members.forEach(function (m) {
        var st = m.attendance && m.attendance[sess.id] ? m.attendance[sess.id].status : "unmarked";
        if (st === "present") present++;
        else if (st === "excused") excused++;
        else if (st === "absent") absent++;
        else unmarked++;
      });
      var marked = present + excused + absent;
      var counted = present + excused;
      return {
        session: sess,
        present: present,
        excused: excused,
        absent: absent,
        unmarked: unmarked,
        marked: marked,
        pct: marked ? Math.round((counted / members.length) * 100) : null
      };
    });

    return {
      cohortId: cohortId,
      count: members.length,
      onTrack: onTrack,
      followUp: followUp,
      atRisk: atRisk,
      flagged: followUp + atRisk,
      avgReadPct: Math.round(totalRead / count),
      avgReflPct: Math.round(totalRefl / count),
      avgAttPct: Math.round(totalAtt / count),
      sessionStats: sessionStats,
      rows: memberRows
    };
  }

  // Common domain actions (keeps participant & staff pages synchronized)
  function toggleChapterRead(participantId, chapterId) {
    return mutate(function (s) {
      var p = s.participants.find(function (x) { return x.id === participantId; });
      if (!p) return false;
      p.readings = p.readings || {};
      var nowRead;
      if (p.readings[chapterId]) {
        delete p.readings[chapterId];
        nowRead = false;
      } else {
        p.readings[chapterId] = { chapterId: chapterId, readAt: new Date().toISOString() };
        p.lastActiveDaysAgo = 0;
        nowRead = true;
      }
      return nowRead;
    });
  }

  function submitReflectionVersion(participantId, chapterId, text) {
    return mutate(function (s) {
      var p = s.participants.find(function (x) { return x.id === participantId; });
      if (!p) return null;
      var ch = s.chapters.find(function (c) { return c.id === chapterId; });
      var existing = s.reflections.find(function (r) { return r.participantId === participantId && r.chapterId === chapterId; });
      var now = new Date().toISOString();
      if (existing) {
        var nextV = (existing.versions ? existing.versions.length : 0) + 1;
        existing.versions = existing.versions || [];
        existing.versions.push({ version: nextV, submittedAt: now, text: text, status: "under_review" });
        existing.currentVersion = nextV;
        existing.status = nextV >= 2 ? "v2_under_review" : "submitted";
        existing.draftText = "";
        s.staffQueue.unshift({
          id: "q-" + Date.now(),
          type: "reflection",
          priority: "high",
          assignedTo: "me",
          ownerName: "Pastor James Mutua",
          participantId: p.id,
          participantName: p.name,
          title: "Review Version " + nextV + " — Chapter " + (ch ? ch.number : chapterId) + " reflection",
          reason: nextV >= 2 ? "Participant submitted a revised version." : "New reflection posted for review.",
          ageLabel: "Just now",
          status: "open",
          link: "/staff/review?reflectionId=" + existing.id
        });
        s.notifications.unshift({
          id: "n-" + Date.now(),
          role: "facilitator",
          title: p.name + " submitted Version " + nextV + " (" + (ch ? "Chapter " + ch.number : chapterId) + ")",
          meta: "Just now · Review queue",
          link: "/staff/review?reflectionId=" + existing.id,
          unread: true
        });
        p.lastActiveDaysAgo = 0;
        return existing;
      } else {
        var rec = {
          id: "ref-" + participantId + "-" + chapterId,
          participantId: participantId,
          participantName: p.name,
          cohortId: p.cohortId,
          week: ch ? ch.week : s.meta.currentWeek,
          chapterId: chapterId,
          status: "submitted",
          currentVersion: 1,
          versions: [{ version: 1, submittedAt: now, text: text, status: "under_review" }],
          draftText: "",
          facilitatorRating: "",
          facilitatorFeedback: "",
          feedbackReleased: false,
          feedbackReleasedAt: "",
          privateStaffNotes: "",
          comments: []
        };
        s.reflections.unshift(rec);
        s.staffQueue.unshift({
          id: "q-" + Date.now(),
          type: "reflection",
          priority: "medium",
          assignedTo: "me",
          ownerName: "Pastor James Mutua",
          participantId: p.id,
          participantName: p.name,
          title: "Review Chapter " + (ch ? ch.number : chapterId) + " reflection",
          reason: "New reflection posted.",
          ageLabel: "Just now",
          status: "open",
          link: "/staff/review?reflectionId=" + rec.id
        });
        p.lastActiveDaysAgo = 0;
        return rec;
      }
    });
  }

  function exportUserDemoData(participantId) {
    var s = getState();
    var p = getParticipant(participantId);
    return deepClone({
      notice: "Fictional LEAP Experience demonstration export — no real personal data.",
      exportedAt: new Date().toISOString(),
      participant: p,
      progress: getParticipantProgress(p.id),
      plan: s.plan[p.id] || null,
      reflections: s.reflections
        .filter(function (r) { return r.participantId === p.id; })
        .map(global.LEAP_PERMISSIONS.sanitizeReflectionForParticipant),
      receipts: s.receipts.filter(function (rc) { return rc.participantId === p.id; })
    });
  }

  global.LEAP_DATA_ADAPTER = { mode: "demo-localStorage", storageKey: STORAGE_KEY };
  global.LEAP_STORE = {
    getState: getState,
    mutate: mutate,
    subscribe: subscribe,
    resetDemo: resetDemo,
    getDraft: getDraft,
    setDraft: setDraft,
    getParticipant: getParticipant,
    getCohort: getCohort,
    getParticipantProgress: getParticipantProgress,
    getCohortStats: getCohortStats,
    toggleChapterRead: toggleChapterRead,
    submitReflectionVersion: submitReflectionVersion,
    exportUserDemoData: exportUserDemoData
  };
})(window);

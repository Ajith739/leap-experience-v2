/* ==========================================================================
   LEAP Experience V2 — Deterministic Fictional Demonstration Data
   - All names, emails, dates, cohort codes, receipts and submissions are
     100% FICTIONAL sample records for frontend review only.
   - NO real participant records, payment credentials, or sensitive personal
     data exist in this file.
   - Official chapter titles, Wheel of Life categories, Heart/Head/Hands
     statements and final commitment wording remain flagged pending LAN
     confirmation where applicable.
   ========================================================================== */
(function (global) {
  "use strict";

  var DEMO_CODE_VALID = "246810";
  var DEMO_CODE_INVALID = "000000";
  var DEMO_CODE_EXPIRED = "999999";

  var TIMEZONES = [
    { id: "Africa/Nairobi", label: "East Africa Time (EAT, UTC+3) — Nairobi" },
    { id: "Africa/Kampala", label: "East Africa Time (EAT, UTC+3) — Kampala" },
    { id: "Africa/Dar_es_Salaam", label: "East Africa Time (EAT, UTC+3) — Dar es Salaam" },
    { id: "Africa/Kigali", label: "Central Africa Time (CAT, UTC+2) — Kigali" },
    { id: "Africa/Lusaka", label: "Central Africa Time (CAT, UTC+2) — Lusaka" },
    { id: "Africa/Johannesburg", label: "South Africa Standard Time (SAST, UTC+2) — Johannesburg" },
    { id: "Africa/Lagos", label: "West Africa Time (WAT, UTC+1) — Lagos" },
    { id: "Africa/Accra", label: "Greenwich Mean Time (GMT, UTC+0) — Accra" },
    { id: "Europe/London", label: "UK Time (GMT/BST) — London" },
    { id: "America/New_York", label: "Eastern Time (ET) — New York" }
  ];

  var RUBRIC_LEVELS = [
    { id: "exceeded", label: "Exceeded Expectations", desc: "Applies the module idea with specific evidence and explains why the result happened. Gives a clear, measurable next step." },
    { id: "met", label: "Met Expectations", desc: "Describes a specific situation with the action taken and result. Names a next step, though it may be general." },
    { id: "partly_met", label: "Partly Met Expectations", desc: "Mentions a situation or idea but gives little detail, or names a next step without a clear link to the module." },
    { id: "not_yet_met", label: "Not Yet Met", desc: "Summarises the chapter without applying it, or has no concrete example or action." }
  ];

  var WHEEL_CATEGORIES = [
    { id: "faith", label: "Faith (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "family", label: "Family (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "calling", label: "Work and calling (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "health", label: "Health (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "finances", label: "Finances (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "friendships", label: "Friendships (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "growth", label: "Personal growth (sample)", note: "Sample category (official LAN categories pending)" },
    { id: "rest", label: "Rest and recreation (sample)", note: "Sample category (official LAN categories pending)" }
  ];

  var ONBOARDING_STEPS = [
    { id: 1, title: "Confirm and sign commitment", category: "Commitment", description: "Read and sign the LEAP participant commitment pledge. (Final online vs. in-person wording awaits LAN approval.)" },
    { id: 2, title: "Set time zone", category: "Schedule", description: "Choose your local time zone so live session times and deadlines display accurately." },
    { id: 3, title: "Confirm sponsor or mentor", category: "Support", description: "Record the name and contact role of your sponsor, supervisor or mentoring partner." },
    { id: 4, title: "Set up My Plan", category: "Growth", description: "Open your 6-step Personal Development Plan and review the Wheel of Life assessment." },
    { id: 5, title: "Understand certificate requirements", category: "Certification", description: "Confirm you understand that readings, reflections and attendance must each independently reach 80%." },
    { id: 6, title: "Join WhatsApp group", category: "Community", description: "Review cohort WhatsApp group guidelines (groups operate outside LEAP; real invite links are issued after admission)." },
    { id: 7, title: "Understand peer group", category: "Community", description: "Learn how small peer groups discuss weekly prompts and rotate every two weeks." },
    { id: 8, title: "Review calendar", category: "Schedule", description: "Inspect the 12-week rhythm and six live online sessions in Weeks 1, 3, 5, 7, 9 and 11." },
    { id: 9, title: "Prepare for the first session", category: "Learning", description: "Check the Week 1 read-first chapters and reflection deadline ahead of Session 1." },
    { id: 10, title: "Configure reminders", category: "Preferences", description: "Choose which email reminder notifications you want from leap@lead-africa.com." },
    { id: 11, title: "Know who to ask for help", category: "Support", description: "Save the three support paths: Facilitator (LEAP Messages), WhatsApp peer group, and LEAP team (leap@lead-africa.com)." }
  ];

  var COMMITMENT_TEXT =
    "Having reviewed the program description, including the outlined activities and impact measurement methods, I clearly understand the expectations. I am eager to enroll in the program and commit to attending at least 80% of all sessions, whether in person or online. I also commit to completing all assigned tasks throughout the duration of the program.";

  function buildWeeks() {
    // Sample Cohort 26-02 dates starting Mon 24 Aug 2026 (demonstration dates only)
    var start = new Date("2026-08-24T00:00:00Z");
    var weeks = [];
    for (var w = 1; w <= 12; w++) {
      var modNum = w <= 4 ? 1 : (w <= 8 ? 2 : 3);
      var modId = "module-" + modNum;
      var mon = new Date(start.getTime() + (w - 1) * 7 * 86400000);
      var thu = new Date(mon.getTime() + 3 * 86400000);
      var sun = new Date(mon.getTime() + 6 * 86400000);
      var isSessionWeek = (w % 2 === 1);
      var sessionNum = isSessionWeek ? Math.ceil(w / 2) : null;
      weeks.push({
        week: w,
        moduleId: modId,
        moduleNumber: modNum,
        releaseDate: mon.toISOString().slice(0, 10),
        sessionDate: isSessionWeek ? thu.toISOString().slice(0, 10) : null,
        deadlineDate: sun.toISOString().slice(0, 10),
        hasSession: isSessionWeek,
        sessionNumber: sessionNum,
        midpointFeedback: w === 6,
        title: "Week " + w + " — Module " + modNum + (isSessionWeek ? " · Live Session " + sessionNum : " · Reading & Reflection Week")
      });
    }
    return weeks;
  }

  function buildChapters(weeks) {
    var chapters = [];
    var chNum = 1;
    var topics = ["Character", "Calling", "Stewardship", "Vision", "Communication", "Teamwork", "Servant Leadership", "Discernment", "Accountability"];
    for (var i = 0; i < weeks.length; i++) {
      var wk = weeks[i];
      for (var slot = 1; slot <= 3; slot++) {
        chapters.push({
          id: "ch-" + chNum,
          number: chNum,
          week: wk.week,
          slot: slot,
          moduleId: wk.moduleId,
          moduleNumber: wk.moduleNumber,
          title: "Chapter " + chNum + " (Module " + wk.moduleNumber + " · Week " + wk.week + " Reading)",
          officialTitlePending: true,
          topic: topics[(chNum - 1) % topics.length],
          type: slot === 3 ? "Worksheet + Reading" : "Chapter Reading",
          releaseDate: wk.releaseDate,
          reflectionDue: wk.deadlineDate,
          lockedInDemo: wk.week > 5,
          summary: "Placeholder demonstration entry for Chapter " + chNum + ". Official chapter title, page references and reading PDF await supply from Lead Africa Network.",
          previewText: "This demonstration preview confirms how LEAP displays assigned readings inside the portal without fabricating copyrighted book text. Once Lead Africa Network supplies the official PDF for Leadership Foundations " + wk.moduleNumber + ", participants will open or download the authorised chapter here.",
          pdfAvailable: false
        });
        chNum++;
      }
    }
    return chapters;
  }

  function buildSessions(weeks) {
    var titles = [
      "Session 1 — Foundations of Character & Calling",
      "Session 2 — Leading from the Heart in Practice",
      "Session 3 — Wisdom & Strategic Clarity",
      "Session 4 — Navigating Leadership Challenges",
      "Session 5 — Essential Skills & Team Alignment",
      "Session 6 — Legacy, Mentoring & Commissioning"
    ];
    return weeks.filter(function (w) { return w.hasSession; }).map(function (w, idx) {
      var startIso = w.sessionDate + "T16:00:00Z"; // 19:00 EAT (UTC+3)
      var endIso = w.sessionDate + "T17:30:00Z";   // 20:30 EAT (UTC+3)
      var chStart = (w.week - 1) * 3 + 1;
      return {
        id: "session-" + (idx + 1),
        number: idx + 1,
        week: w.week,
        moduleId: w.moduleId,
        moduleNumber: w.moduleNumber,
        title: titles[idx] + " (Sample Title)",
        date: w.sessionDate,
        startUtc: startIso,
        endUtc: endIso,
        durationMinutes: 90,
        format: "Online (Zoom / Google Meet link issued by LAN)",
        meetingUrlAvailable: false,
        readFirstChapterIds: ["ch-" + chStart, "ch-" + (chStart + 1), "ch-" + (chStart + 2)],
        prepInstructions: [
          "Complete all three chapters released on Monday of Week " + w.week + ".",
          "Post at least one reflection and read two cohort reflections beforehand.",
          "Bring one real leadership challenge to discuss in your rotating WhatsApp peer group after the call.",
          "Join up to 15 minutes before the start time. Clicking Join alone does not mark attendance — your facilitator records attendance after the session."
        ],
        followUpPrompt: "After Session " + (idx + 1) + ", meet your peer group on WhatsApp and agree on one practical action to record in My Plan."
      };
    });
  }

  var FICTIONAL_NAMES = [
    ["Amina", "Ochieng", "Nairobi, Kenya", "Africa/Nairobi"],
    ["David", "Kamau", "Nakuru, Kenya", "Africa/Nairobi"],
    ["Grace", "Nsubuga", "Kampala, Uganda", "Africa/Kampala"],
    ["Samuel", "Moyo", "Lusaka, Zambia", "Africa/Lusaka"],
    ["Esther", "Mensah", "Accra, Ghana", "Africa/Accra"],
    ["Daniel", "Mwangi", "Eldoret, Kenya", "Africa/Nairobi"],
    ["Ruth", "Uwimana", "Kigali, Rwanda", "Africa/Kigali"],
    ["Joseph", "Adeyemi", "Lagos, Nigeria", "Africa/Lagos"],
    ["Miriam", "Phiri", "Lilongwe, Malawi", "Africa/Lusaka"],
    ["Peter", "Juma", "Dar es Salaam, Tanzania", "Africa/Dar_es_Salaam"],
    ["Sarah", "Dube", "Harare, Zimbabwe", "Africa/Johannesburg"],
    ["Caleb", "Wanjiku", "Kiambu, Kenya", "Africa/Nairobi"],
    ["Naomi", "Kariuki", "Mombasa, Kenya", "Africa/Nairobi"],
    ["Isaac", "Boateng", "Kumasi, Ghana", "Africa/Accra"],
    ["Hannah", "Otieno", "Kisumu, Kenya", "Africa/Nairobi"],
    ["Timothy", "Banda", "Ndola, Zambia", "Africa/Lusaka"],
    ["Lydia", "Njoroge", "Thika, Kenya", "Africa/Nairobi"],
    ["Emmanuel", "Tadesse", "Addis Ababa, Ethiopia", "Africa/Nairobi"]
  ];

  function createSeedState() {
    var weeks = buildWeeks();
    var chapters = buildChapters(weeks);
    var sessions = buildSessions(weeks);

    var accounts = [
      {
        id: "acct-p1",
        role: "participant",
        participantId: "p-01",
        name: "Amina Ochieng",
        email: "amina.demo@leap-example.test",
        cohortId: "cohort-26-02",
        isDemo: true,
        label: "Participant (Week 4 · Active)"
      },
      {
        id: "acct-p-new",
        role: "participant",
        participantId: "p-new",
        name: "Kato Ssemwogerere",
        email: "new.participant@leap-example.test",
        cohortId: "cohort-26-02",
        isDemo: true,
        label: "New Participant (Onboarding 0/11)"
      },
      {
        id: "acct-fac",
        role: "facilitator",
        name: "Pastor James Mutua",
        email: "facilitator.demo@leap-example.test",
        assignedCohortIds: ["cohort-26-02"],
        isDemo: true,
        label: "Facilitator (Cohort 26-02)"
      },
      {
        id: "acct-staff",
        role: "staff",
        name: "Beatrice Wairimu",
        email: "staff.demo@leap-example.test",
        assignedCohortIds: ["cohort-26-02", "cohort-26-01"],
        isDemo: true,
        label: "Authorised LAN Staff"
      },
      {
        id: "acct-alumni",
        role: "alumni",
        participantId: "p-alum-1",
        name: "Rebecca Okello",
        email: "alumni.demo@leap-example.test",
        cohortId: "cohort-26-01",
        isDemo: true,
        label: "Alumni (Cohort 26-01)"
      }
    ];

    var participants = FICTIONAL_NAMES.map(function (row, idx) {
      var num = String(idx + 1).padStart(2, "0");
      var pid = "p-" + num;
      var fullName = row[0] + " " + row[1];
      var email = (row[0] + "." + row[1] + "@leap-example.test").toLowerCase();
      var peerGroup = "Group " + (["A", "B", "C"][idx % 3]);

      // Deterministic read & reflection counts (out of 12 released so far in Week 4)
      var readCount = 10;
      var reflCount = 9;
      var lastActiveDays = 1;
      var riskOverride = null;

      if (idx === 0) { readCount = 10; reflCount = 9; lastActiveDays = 0; }
      else if (idx === 3) { readCount = 4; reflCount = 3; lastActiveDays = 9; riskOverride = "at_risk"; }
      else if (idx === 6) { readCount = 6; reflCount = 5; lastActiveDays = 8; riskOverride = "at_risk"; }
      else if (idx === 9) { readCount = 8; reflCount = 6; lastActiveDays = 5; riskOverride = "needs_follow_up"; }
      else if (idx === 12) { readCount = 5; reflCount = 4; lastActiveDays = 11; riskOverride = "at_risk"; }
      else if (idx === 15) { readCount = 7; reflCount = 5; lastActiveDays = 7; riskOverride = "needs_follow_up"; }
      else { readCount = Math.min(12, 8 + (idx % 5)); reflCount = Math.min(12, 7 + (idx % 5)); lastActiveDays = (idx % 3); }

      var readings = {};
      for (var c = 1; c <= readCount; c++) {
        readings["ch-" + c] = {
          chapterId: "ch-" + c,
          readAt: "2026-09-" + String(Math.min(28, 1 + c)).padStart(2, "0") + "T10:15:00Z"
        };
      }

      // Session 1 & Session 2 attendance
      // For Session 2 register demo: 12 marked initially (6 unmarked so "Mark the other 6 present" works cleanly!)
      var s1Status = idx === 3 || idx === 12 ? "absent" : (idx === 9 ? "excused" : "present");
      var s2Status = idx < 12 ? (idx === 3 ? "absent" : (idx === 6 ? "excused" : "present")) : "unmarked";

      return {
        id: pid,
        leapCode: "LEAP-2602-" + num,
        firstName: row[0],
        lastName: row[1],
        name: fullName,
        email: email,
        phone: "+254 700 000 " + String(100 + idx),
        location: row[2],
        timezone: row[3],
        cohortId: "cohort-26-02",
        peerGroup: peerGroup,
        role: "participant",
        lastActiveDaysAgo: lastActiveDays,
        riskHint: riskOverride,
        paymentPlan: idx % 3 === 0 ? "full" : "instalments",
        paymentStatus: idx === 15 ? "partial_due" : "paid",
        commitmentSigned: true,
        commitmentSignedName: fullName,
        commitmentSignedDate: "2026-08-20",
        sponsorMentor: idx === 0 ? "Rev. Samuel Kimani (Senior Pastor)" : "Assigned Mentor (Demo)",
        reminders: {
          mondayReadings: true,
          reflectionDeadline: true,
          session24h: true,
          session1h: true,
          messagesEmail: true,
          weeklyDigest: idx % 2 === 0
        },
        onboarding: {
          completedSteps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          completedAt: "2026-08-21T09:00:00Z"
        },
        readings: readings,
        attendance: {
          "session-1": { status: s1Status, note: s1Status === "excused" ? "Travel notified in advance." : "", recordedBy: "Pastor James Mutua", updatedAt: "2026-08-27T18:00:00Z" },
          "session-2": { status: s2Status, note: s2Status === "excused" ? "Family emergency communicated." : "", recordedBy: s2Status === "unmarked" ? "" : "Pastor James Mutua", updatedAt: s2Status === "unmarked" ? "" : "2026-09-10T18:10:00Z" }
        },
        reflSeedCount: reflCount
      };
    });

    // Add fresh onboarding participant (0 of 11 done)
    participants.push({
      id: "p-new",
      leapCode: "LEAP-2602-19",
      firstName: "Kato",
      lastName: "Ssemwogerere",
      name: "Kato Ssemwogerere",
      email: "new.participant@leap-example.test",
      phone: "+256 700 000 199",
      location: "Kampala, Uganda",
      timezone: "Africa/Kampala",
      cohortId: "cohort-26-02",
      peerGroup: "Group A",
      role: "participant",
      lastActiveDaysAgo: 0,
      paymentPlan: "full",
      paymentStatus: "paid",
      commitmentSigned: false,
      commitmentSignedName: "",
      commitmentSignedDate: "",
      sponsorMentor: "",
      reminders: {
        mondayReadings: true,
        reflectionDeadline: true,
        session24h: true,
        session1h: false,
        messagesEmail: true,
        weeklyDigest: false
      },
      onboarding: { completedSteps: [], completedAt: null },
      readings: {},
      attendance: {},
      reflSeedCount: 0
    });

    // Add sample alumni participant (Cohort 26-01 completed)
    var alumReadings = {};
    for (var ac = 1; ac <= 34; ac++) alumReadings["ch-" + ac] = { chapterId: "ch-" + ac, readAt: "2026-06-15T10:00:00Z" };
    participants.push({
      id: "p-alum-1",
      leapCode: "LEAP-2601-04",
      firstName: "Rebecca",
      lastName: "Okello",
      name: "Rebecca Okello",
      email: "alumni.demo@leap-example.test",
      phone: "+254 700 000 204",
      location: "Nairobi, Kenya",
      timezone: "Africa/Nairobi",
      cohortId: "cohort-26-01",
      peerGroup: "Alumni",
      role: "alumni",
      lastActiveDaysAgo: 2,
      paymentPlan: "full",
      paymentStatus: "paid",
      commitmentSigned: true,
      commitmentSignedName: "Rebecca Okello",
      commitmentSignedDate: "2026-03-20",
      sponsorMentor: "Dr. Joyce Kinyua",
      reminders: { mondayReadings: false, reflectionDeadline: false, session24h: true, session1h: false, messagesEmail: true, weeklyDigest: true },
      onboarding: { completedSteps: [1,2,3,4,5,6,7,8,9,10,11], completedAt: "2026-03-22T09:00:00Z" },
      readings: alumReadings,
      attendance: {
        "session-1": { status: "present", note: "", recordedBy: "LAN Office", updatedAt: "2026-04-02T18:00:00Z" },
        "session-2": { status: "present", note: "", recordedBy: "LAN Office", updatedAt: "2026-04-16T18:00:00Z" },
        "session-3": { status: "present", note: "", recordedBy: "LAN Office", updatedAt: "2026-04-30T18:00:00Z" },
        "session-4": { status: "excused", note: "Approved travel", recordedBy: "LAN Office", updatedAt: "2026-05-14T18:00:00Z" },
        "session-5": { status: "present", note: "", recordedBy: "LAN Office", updatedAt: "2026-05-28T18:00:00Z" },
        "session-6": { status: "present", note: "", recordedBy: "LAN Office", updatedAt: "2026-06-11T18:00:00Z" }
      },
      certificate: {
        number: "LEAP-2601-0004-DEMO",
        issuedDate: "2026-06-28",
        status: "valid_demo",
        signedBy: "Program Director (Demo Record)",
        badgeClaimed: false
      },
      reflSeedCount: 33
    });

    // Reflections (including Version 2 under review for Amina on Chapter 7)
    var reflections = [
      {
        id: "ref-p01-ch7",
        participantId: "p-01",
        participantName: "Amina Ochieng",
        cohortId: "cohort-26-02",
        week: 3,
        chapterId: "ch-7",
        status: "v2_under_review", // draft | submitted | v2_under_review | changes_requested | accepted
        currentVersion: 2,
        versions: [
          {
            version: 1,
            submittedAt: "2026-09-12T14:20:00Z",
            text: "This chapter challenged me to look closely at how I handle conflict in our volunteer team. Usually I rush straight to tasks instead of listening first. I plan to pause and ask clarifying questions during our next planning meeting.",
            status: "changes_requested"
          },
          {
            version: 2,
            submittedAt: "2026-09-15T09:45:00Z",
            text: "Revising after facilitator coaching: In our Tuesday planning meeting I practised listening first before proposing solutions. Two quieter team members shared practical concerns we had missed. Over the next month I will add a 10-minute check-in question at the start of every team huddle and record this commitment inside My Plan.",
            status: "under_review"
          }
        ],
        draftText: "",
        facilitatorRating: "partly_met",
        facilitatorFeedback: "Strong personal honesty in Version 1, Amina. For Version 2, please share one specific example from your team meeting this week and how you will turn it into a repeatable habit.",
        feedbackReleased: true,
        feedbackReleasedAt: "2026-09-13T17:10:00Z",
        privateStaffNotes: "STAFF ONLY — Follow up briefly before Session 3 to check how her Tuesday meeting went; she is balancing church + work transition.",
        comments: [
          { id: "c-1", authorName: "Grace Nsubuga", authorRole: "participant", createdAt: "2026-09-15T11:30:00Z", text: "The 10-minute check-in idea is so practical — I want to try this with our youth leaders too." },
          { id: "c-2", authorName: "Pastor James Mutua", authorRole: "facilitator", createdAt: "2026-09-15T13:05:00Z", text: "Thank you for putting Version 1 into practice immediately. I will review Version 2 shortly." }
        ]
      }
    ];

    // Seed remaining posted reflections for Amina (ch-1..ch-6, ch-8, ch-9)
    [1, 2, 3, 4, 5, 6, 8, 9].forEach(function (ch) {
      var wk = Math.ceil(ch / 3);
      reflections.push({
        id: "ref-p01-ch" + ch,
        participantId: "p-01",
        participantName: "Amina Ochieng",
        cohortId: "cohort-26-02",
        week: wk,
        chapterId: "ch-" + ch,
        status: "accepted",
        currentVersion: 1,
        versions: [{
          version: 1,
          submittedAt: "2026-09-" + String(Math.min(20, 2 + ch)).padStart(2, "0") + "T16:00:00Z",
          text: "Sample reflection for Chapter " + ch + ": Reflecting on consistent leadership character and serving others humbly within my local ministry and workplace.",
          status: "accepted"
        }],
        draftText: "",
        facilitatorRating: ch % 2 === 0 ? "exceeded" : "met",
        facilitatorFeedback: ch === 6 ? "Well articulated reflection linking personal values with team accountability." : "",
        feedbackReleased: ch === 6,
        feedbackReleasedAt: ch === 6 ? "2026-09-11T10:00:00Z" : "",
        privateStaffNotes: "",
        comments: ch === 3 ? [{ id: "c-ch3-1", authorName: "David Kamau", authorRole: "participant", createdAt: "2026-09-05T19:20:00Z", text: "Resonated deeply with your point on stewardship of time." }] : []
      });
    });

    // Add realistic posted reflections for all other 17 cohort participants (so Avg Reflections & 5-of-18 flagged match prototype)
    for (var pIdx = 1; pIdx < 18; pIdx++) {
      var mate = participants[pIdx];
      var targetCount = mate.reflSeedCount || 8;
      for (var mc = 1; mc <= targetCount; mc++) {
        var mateCh = "ch-" + mc;
        var isFlaggedV2 = (pIdx === 3 && mc === 1);
        reflections.push({
          id: "ref-" + mate.id + "-" + mateCh,
          participantId: mate.id,
          participantName: mate.name,
          cohortId: "cohort-26-02",
          week: Math.ceil(mc / 3),
          chapterId: mateCh,
          status: isFlaggedV2 ? "v2_under_review" : "accepted",
          currentVersion: isFlaggedV2 ? 2 : 1,
          versions: [{
            version: 1,
            submittedAt: "2026-09-" + String(Math.min(20, 2 + mc)).padStart(2, "0") + "T15:10:00Z",
            text: "Sample cohort reflection from " + mate.name + " on Chapter " + mc + ": Applying intentional listening and accountability inside my leadership circle this week.",
            status: isFlaggedV2 ? "under_review" : "accepted"
          }],
          draftText: "",
          facilitatorRating: "met",
          facilitatorFeedback: "",
          feedbackReleased: false,
          feedbackReleasedAt: "",
          privateStaffNotes: isFlaggedV2 ? "STAFF ONLY — Check in on missed Session 1." : "",
          comments: []
        });
      }
    }

    // Seed Rebecca's completed reflections count marker so alumni progress reflects realistic values
    for (var ar = 1; ar <= 33; ar++) {
      reflections.push({
        id: "ref-alum-ch" + ar,
        participantId: "p-alum-1",
        participantName: "Rebecca Okello",
        cohortId: "cohort-26-01",
        week: Math.ceil(ar / 3),
        chapterId: "ch-" + ar,
        status: "accepted",
        currentVersion: 1,
        versions: [{ version: 1, submittedAt: "2026-05-01T10:00:00Z", text: "Archived Cohort 26-01 demonstration reflection.", status: "accepted" }],
        draftText: "",
        facilitatorRating: "met",
        facilitatorFeedback: "",
        feedbackReleased: false,
        privateStaffNotes: "",
        comments: []
      });
    }

    var cohorts = [
      {
        id: "cohort-26-02",
        name: "Cohort 26-02 (Sample)",
        status: "active",
        currentWeek: 4,
        startDate: "2026-08-24",
        endDate: "2026-11-15",
        facilitatorName: "Pastor James Mutua",
        scheduleNote: "Mondays: 3 chapters released · Odd-week Thursdays (W1, W3, W5, W7, W9, W11): live online session",
        peerRotationNote: "WhatsApp peer groups rotate every 2 weeks; both groupings for each module are set at the start of the module.",
        whatsappNotice: "Demo mode: Real WhatsApp invite links are distributed securely by LAN after admission.",
        peerGroups: [
          { name: "Group A", rotation: "Weeks 3–4", memberIds: ["p-01", "p-04", "p-07", "p-10", "p-13", "p-16"] },
          { name: "Group B", rotation: "Weeks 3–4", memberIds: ["p-02", "p-05", "p-08", "p-11", "p-14", "p-17"] },
          { name: "Group C", rotation: "Weeks 3–4", memberIds: ["p-03", "p-06", "p-09", "p-12", "p-15", "p-18"] }
        ]
      },
      {
        id: "cohort-26-01",
        name: "Cohort 26-01 (Alumni)",
        status: "completed",
        currentWeek: 12,
        startDate: "2026-03-30",
        endDate: "2026-06-21",
        facilitatorName: "Beatrice Wairimu",
        scheduleNote: "Completed cohort — eligible alumni retain lifetime reading access if paid in full and completed.",
        peerRotationNote: "Alumni cohort peer rotation concluded.",
        whatsappNotice: "Alumni WhatsApp group link managed directly by LAN.",
        peerGroups: []
      }
    ];

    var plan = {
      "p-01": {
        currentStep: 1,
        completedSteps: [1, 2],
        updatedAt: "2026-09-14T11:20:00Z",
        personalInfo: {
          fullName: "Amina Ochieng",
          role: "Ministry Team Coordinator",
          organisation: "Grace Community Fellowship (Sample)",
          location: "Nairobi, Kenya",
          missionStatement: "To equip emerging leaders with steady character, clarity and practical wisdom."
        },
        wheelOfLife: {
          faith: 4,
          family: 4,
          calling: 4,
          health: 2,
          finances: 2,
          friendships: 3,
          growth: 4,
          rest: 2
        },
        selectedGrowthAreas: ["health", "finances", "rest"],
        heartHeadHands: {
          heartNote: "Pending official LAN assessment statements and scoring rules.",
          headNote: "Pending official LAN assessment statements and scoring rules.",
          handsNote: "Pending official LAN assessment statements and scoring rules."
        },
        smartGoals: [
          {
            id: "goal-1",
            area: "Team Leadership",
            statement: "Run a 10-minute listening check-in at the start of every weekly team huddle for the next 8 weeks.",
            activity: "Weekly team huddle facilitation",
            startDate: "2026-09-15",
            targetDate: "2026-11-10",
            accountabilityPartner: "Rev. Samuel Kimani",
            status: "in_progress"
          },
          {
            id: "goal-2",
            area: "Health & Wellbeing",
            statement: "Protect one full rest evening and three 30-minute walks each week for 12 weeks.",
            activity: "Scheduled rest & walking routine",
            startDate: "2026-09-14",
            targetDate: "2026-12-07",
            accountabilityPartner: "Grace Nsubuga (Peer)",
            status: "in_progress"
          }
        ],
        mentors: [
          { id: "m-1", name: "Rev. Samuel Kimani", role: "Senior Pastor / Mentor", frequency: "Monthly", focus: "Character, conflict handling and pacing" }
        ],
        mentees: [
          { id: "me-1", name: "Joy Wambui (Sample)", role: "Youth Small-Group Lead", frequency: "Fortnightly", focus: "Delegation and preparing Bible study discussions" }
        ]
      }
    };

    var messageThreads = [
      {
        id: "thread-fac-p01",
        participantId: "p-01",
        title: "Pastor James Mutua",
        subtitle: "Cohort 26-02 Facilitator",
        category: "facilitator",
        unreadForParticipant: 1,
        unreadForStaff: 0,
        messages: [
          { id: "msg-1", senderRole: "participant", senderName: "Amina Ochieng", sentAt: "2026-09-12T08:15:00Z", text: "Good morning Pastor James, I have submitted my Chapter 7 reflection and look forward to your coaching note." },
          { id: "msg-2", senderRole: "facilitator", senderName: "Pastor James Mutua", sentAt: "2026-09-13T17:12:00Z", text: "Thank you Amina! I left feedback requesting a short Version 2 with one practical example from your team meeting. Well done staying consistent." },
          { id: "msg-3", senderRole: "facilitator", senderName: "Pastor James Mutua", sentAt: "2026-09-16T09:05:00Z", text: "Reminder: Session 3 is coming up next week (Week 5). Feel free to send any questions you want us to unpack together." }
        ]
      },
      {
        id: "thread-lan-p01",
        participantId: "p-01",
        title: "Lead Africa Network Office",
        subtitle: "leap@lead-africa.com",
        category: "office",
        unreadForParticipant: 0,
        unreadForStaff: 0,
        messages: [
          { id: "msg-4", senderRole: "staff", senderName: "Beatrice Wairimu (LAN Office)", sentAt: "2026-08-22T10:30:00Z", text: "Welcome to Cohort 26-02! Your US$120 full-payment receipt (demo record) has been verified and your participant ID is LEAP-2602-01." }
        ]
      }
    ];

    var staffQueue = [
      { id: "q-1", type: "reflection", priority: "high", assignedTo: "me", ownerName: "Pastor James Mutua", participantId: "p-01", participantName: "Amina Ochieng", title: "Review Version 2 — Chapter 7 reflection", reason: "Participant resubmitted after changes were requested.", ageLabel: "2 hours ago", status: "open", link: "/staff/review?reflectionId=ref-p01-ch7" },
      { id: "q-2", type: "attendance", priority: "high", assignedTo: "me", ownerName: "Pastor James Mutua", participantId: "", participantName: "Cohort 26-02", title: "Finish Session 2 attendance register", reason: "6 of 18 participants remain unmarked.", ageLabel: "1 day ago", status: "open", link: "/staff/attendance" },
      { id: "q-3", type: "alert", priority: "high", assignedTo: "me", ownerName: "Pastor James Mutua", participantId: "p-04", participantName: "Samuel Moyo", title: "At-risk check-in: 9 days inactive + Session 1 absent", reason: "Multiple risk triggers flagged (2+ triggers).", ageLabel: "1 day ago", status: "open", link: "/staff/dashboard" },
      { id: "q-4", type: "alert", priority: "medium", assignedTo: "anyone", ownerName: "Unassigned", participantId: "p-07", participantName: "Ruth Uwimana", title: "Follow up: 8 days inactive", reason: "7-day inactivity trigger reached.", ageLabel: "2 days ago", status: "open", link: "/staff/dashboard" },
      { id: "q-5", type: "alert", priority: "medium", assignedTo: "me", ownerName: "Pastor James Mutua", participantId: "p-13", participantName: "Naomi Kariuki", title: "At-risk check-in: 11 days inactive + missed session", reason: "2+ risk triggers active.", ageLabel: "3 days ago", status: "open", link: "/staff/dashboard" },
      { id: "q-6", type: "registration", priority: "medium", assignedTo: "anyone", ownerName: "Unassigned", participantId: "", participantName: "Martha Kibet (Sample Applicant)", title: "Review application & reported M-Pesa payment", reason: "Payment reported (unverified); admission decision pending.", ageLabel: "4 hours ago", status: "open", link: "/staff/registrations" },
      { id: "q-7", type: "alert", priority: "low", assignedTo: "anyone", ownerName: "Unassigned", participantId: "p-10", participantName: "Peter Juma", title: "Follow up: overdue Week 3 reflections", reason: "1 risk trigger (overdue reflection).", ageLabel: "2 days ago", status: "open", link: "/staff/dashboard" },
      { id: "q-8", type: "alert", priority: "low", assignedTo: "anyone", ownerName: "Unassigned", participantId: "p-16", participantName: "Timothy Banda", title: "Follow up: Week 3 reading backlog", reason: "1 risk trigger (7 days inactive).", ageLabel: "2 days ago", status: "open", link: "/staff/dashboard" }
    ];

    var applications = [
      {
        id: "app-201",
        reference: "APP-DEMO-201",
        submittedAt: "2026-09-14",
        firstName: "Martha",
        lastName: "Kibet",
        email: "martha.applicant@leap-example.test",
        phone: "+254 700 111 201",
        location: "Nairobi, Kenya",
        status: "under_review", // under_review | question_asked | approved | declined
        assignedCohortId: "",
        paymentPlan: "full",
        paymentAmount: 120,
        paymentMethod: "M-Pesa Till (Manual Report)",
        paymentStatus: "reported", // reported | verified | unpaid
        paymentCode: "DEMO8XK42M",
        paymentDate: "2026-09-14",
        refereeName: "Rev. Paul Ndegwa",
        refereeEmail: "paul.referee@leap-example.test",
        valuesSummary: "Stewardship, humility and listening well to communities.",
        goalsSummary: "Grow in structured team leadership and mentoring younger leaders.",
        notes: ""
      },
      {
        id: "app-202",
        reference: "APP-DEMO-202",
        submittedAt: "2026-09-12",
        firstName: "Brian",
        lastName: "Ouma",
        email: "brian.applicant@leap-example.test",
        phone: "+256 700 111 202",
        location: "Kampala, Uganda",
        status: "under_review",
        assignedCohortId: "",
        paymentPlan: "instalments",
        paymentAmount: 50,
        paymentMethod: "Pesapal (Demo Record)",
        paymentStatus: "verified",
        paymentCode: "PSP-DEMO-9811",
        paymentDate: "2026-09-12",
        refereeName: "Jane Namuli",
        refereeEmail: "jane.referee@leap-example.test",
        valuesSummary: "Consistency, faithfulness and serving people without seeking credit.",
        goalsSummary: "Build a clear Personal Development Plan and improve delegation.",
        notes: ""
      },
      {
        id: "app-203",
        reference: "APP-DEMO-203",
        submittedAt: "2026-09-10",
        firstName: "Lilian",
        lastName: "Chisomo",
        email: "lilian.applicant@leap-example.test",
        phone: "+260 970 111 203",
        location: "Lusaka, Zambia",
        status: "question_asked",
        assignedCohortId: "",
        paymentPlan: "full",
        paymentAmount: 120,
        paymentMethod: "M-Pesa Till (Manual Report)",
        paymentStatus: "reported",
        paymentCode: "DEMO3PL77Q",
        paymentDate: "2026-09-10",
        refereeName: "Elder Charles Mwape",
        refereeEmail: "charles.referee@leap-example.test",
        valuesSummary: "Encouragement, courage and accountability.",
        goalsSummary: "Strengthen character foundations before taking a regional role.",
        notes: "Asked for confirmation of referee email address."
      }
    ];

    var alumni = {
      announcements: [
        { id: "ann-1", date: "2026-09-10", title: "Cohort 26-03 Mentor Invitations Open", body: "Graduates who completed Cohort 26-01 are invited to express interest in mentoring incoming peer groups. Details are coordinated by the LAN office." },
        { id: "ann-2", date: "2026-08-29", title: "Quarterly Alumni Prayer & Reflection Call", body: "Save the date for our next online alumni gathering (sample event date — official schedule issued via email)." }
      ],
      events: [
        { id: "evt-1", title: "Alumni Leadership Forum (Sample Event)", date: "2026-10-22", time: "18:30 EAT", format: "Online", rsvped: false },
        { id: "evt-2", title: "Mentor Orientation Briefing (Sample Event)", date: "2026-11-05", time: "19:00 EAT", format: "Online", rsvped: true }
      ],
      directory: [
        { id: "dir-1", name: "Rebecca Okello", cohort: "Cohort 26-01", location: "Nairobi, Kenya", role: "Community Development Lead", optedIn: true },
        { id: "dir-2", name: "George Odhiambo", cohort: "Cohort 26-01", location: "Mombasa, Kenya", role: "Associate Pastor", optedIn: true },
        { id: "dir-3", name: "Tabitha Karanja", cohort: "Cohort 25-02", location: "Kigali, Rwanda", role: "Programme Coordinator", optedIn: true },
        { id: "dir-4", name: "Simon Mbewe", cohort: "Cohort 25-01", location: "Lusaka, Zambia", role: "Education Director", optedIn: true }
      ],
      cohortFiles: [
        { id: "file-1", title: "Cohort 26-01 Module 1–3 Study Summary (Demo Preview)", type: "PDF Guide", size: "1.2 MB", access: "Full payment & completion" },
        { id: "file-2", title: "Personal Development Plan Template (Alumni Copy)", type: "Worksheet", size: "420 KB", access: "All alumni" },
        { id: "file-3", title: "Mentoring Companion Checklist (Demo)", type: "PDF Guide", size: "610 KB", access: "All alumni" }
      ],
      records: [
        { id: "al-1", name: "George Odhiambo", email: "george.alum@leap-example.test", cohort: "Cohort 26-01", year: "2026", source: "platform", certNumber: "LEAP-2601-0002-DEMO" },
        { id: "al-2", name: "Tabitha Karanja", email: "tabitha.alum@leap-example.test", cohort: "Cohort 25-02", year: "2025", source: "imported", certNumber: "LEAP-2502-0011-IMP" }
      ],
      importLog: [
        { id: "imp-1", timestamp: "2026-08-18T11:20:00Z", by: "Beatrice Wairimu", count: 14, note: "Initial Cohort 25-02 historical alumni import (demo log)." }
      ]
    };

    var notifications = [
      { id: "n-1", role: "participant", participantId: "p-01", title: "Facilitator feedback released on Chapter 7", meta: "13 Sep 2026 · Coaching note", link: "/participant/submission", unread: true },
      { id: "n-2", role: "participant", participantId: "p-01", title: "New message from Pastor James Mutua", meta: "16 Sep 2026 · Messages", link: "/participant/messages", unread: true },
      { id: "n-3", role: "participant", participantId: "p-01", title: "Week 4 chapters are open", meta: "14 Sep 2026 · Resources", link: "/participant/resources", unread: false },
      { id: "n-4", role: "facilitator", title: "Amina Ochieng submitted Version 2 (Chapter 7)", meta: "2 hours ago · Review queue", link: "/staff/review?reflectionId=ref-p01-ch7", unread: true },
      { id: "n-5", role: "staff", title: "New application awaiting decision: Martha Kibet", meta: "4 hours ago · Registrations", link: "/staff/registrations", unread: true }
    ];

    var feedback = {
      openDate: "2026-10-05",
      closeDate: "2026-10-11",
      demoWindowMode: "open", // "before" | "open" | "closed" — reviewer toggle to inspect all 3 states
      submissions: {}
    };

    return {
      meta: {
        version: 2,
        seededAt: "2026-09-16T10:00:00Z",
        isDemo: true,
        currentCohortId: "cohort-26-02",
        currentWeek: 4
      },
      accounts: accounts,
      cohorts: cohorts,
      weeks: weeks,
      chapters: chapters,
      sessions: sessions,
      participants: participants,
      reflections: reflections,
      plan: plan,
      messageThreads: messageThreads,
      staffQueue: staffQueue,
      applications: applications,
      alumni: alumni,
      notifications: notifications,
      feedback: feedback,
      nudgeLog: [
        { id: "ng-1", participantId: "p-04", participantName: "Samuel Moyo", by: "Pastor James Mutua", sentAt: "2026-09-13T15:20:00Z", message: "Checking in after Session 1 — let us know if we can help you catch up this week." }
      ],
      exportLog: [
        { id: "exp-1", report: "Cohort Roster", format: "CSV", filter: "Cohort 26-02", rowCount: 18, exportedBy: "Beatrice Wairimu", exportedAt: "2026-09-14T16:40:00Z" }
      ],
      receipts: [
        {
          id: "rcp-demo-01",
          participantId: "p-01",
          reference: "RCP-DEMO-2602-01",
          amountUsd: 120,
          method: "Pesapal (Fictional Demo Record)",
          date: "2026-08-19",
          status: "verified_demo",
          note: "Pay in Full — qualifies for lifetime reading access upon completion."
        }
      ],
      sessionTimeScenario: "during" // "before" | "during" | "after" (demo control for 15-min join rule)
    };
  }

  global.LEAP_DEMO_SEED = {
    DEMO_CODE_VALID: DEMO_CODE_VALID,
    DEMO_CODE_INVALID: DEMO_CODE_INVALID,
    DEMO_CODE_EXPIRED: DEMO_CODE_EXPIRED,
    TIMEZONES: TIMEZONES,
    RUBRIC_LEVELS: RUBRIC_LEVELS,
    WHEEL_CATEGORIES: WHEEL_CATEGORIES,
    ONBOARDING_STEPS: ONBOARDING_STEPS,
    COMMITMENT_TEXT: COMMITMENT_TEXT,
    createSeedState: createSeedState
  };
})(window);

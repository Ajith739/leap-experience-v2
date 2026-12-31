/* ==========================================================================
   LEAP Experience V2 — Route Registry & Safe Redirect Helper
   ========================================================================== */
(function (global) {
  "use strict";

  var VISITOR_ROUTES = [
    { path: "/index.html", match: ["/", "/index.html"], label: "Home" },
    { path: "/about-us.html", match: ["/about-us.html", "/about-us"], label: "About LEAP" },
    { path: "/programme.html", match: ["/programme.html", "/programme"], label: "Programme overview" },
    { path: "/sample-week.html", match: ["/sample-week.html", "/sample-week"], label: "Sample week" },
    { path: "/free-resources.html", match: ["/free-resources.html", "/free-resources"], label: "Free resources" },
    { path: "/check.html", match: ["/check.html", "/check"], label: "Check a certificate" },
    { path: "/register.html", match: ["/register.html", "/register"], label: "Apply for LEAP" },
    { path: "/help.html", match: ["/help.html", "/help"], label: "Help & FAQs" },
    { path: "/privacy-policy.html", match: ["/privacy-policy.html", "/privacy", "/privacy-policy"], label: "Privacy notice" },
    { path: "/sign-in.html", match: ["/sign-in.html", "/sign-in"], label: "Sign in" }
  ];

  var PARTICIPANT_ROUTES = [
    { path: "/participant/", match: ["/participant", "/participant/", "/participant/index.html", "/participant/this-week", "/participant/this-week.html"], label: "This Week", group: "Learn" },
    { path: "/participant/calendar.html", match: ["/participant/calendar", "/participant/calendar.html"], label: "Calendar", group: "Learn" },
    { path: "/participant/session.html", match: ["/participant/session", "/participant/session.html"], label: "Session Details", group: "Learn" },
    { path: "/participant/resources.html", match: ["/participant/resources", "/participant/resources.html"], label: "Learning Resources", group: "Learn" },
    { path: "/participant/reflections.html", match: ["/participant/reflections", "/participant/reflections.html"], label: "Cohort Reflections", group: "Reflect" },
    { path: "/participant/submission.html", match: ["/participant/submission", "/participant/submission.html"], label: "My Reflection", group: "Reflect" },
    { path: "/participant/plan.html", match: ["/participant/plan", "/participant/plan.html"], label: "My Plan (PDP)", group: "Grow" },
    { path: "/participant/progress.html", match: ["/participant/progress", "/participant/progress.html"], label: "My Progress", group: "Grow" },
    { path: "/participant/messages.html", match: ["/participant/messages", "/participant/messages.html"], label: "Messages", group: "Connect" },
    { path: "/participant/feedback.html", match: ["/participant/feedback", "/participant/feedback.html"], label: "Midpoint Feedback", group: "Connect" },
    { path: "/participant/me.html", match: ["/participant/me", "/participant/me.html"], label: "My Account", group: "Account" },
    { path: "/participant/alumni.html", match: ["/participant/alumni", "/participant/alumni.html"], label: "Alumni", group: "Account" }
  ];

  var STAFF_ROUTES = [
    { path: "/staff/dashboard.html", match: ["/staff", "/staff/", "/staff/index.html", "/staff/dashboard", "/staff/dashboard.html"], label: "Cohort Dashboard", group: "Overview" },
    { path: "/staff/queue.html", match: ["/staff/queue", "/staff/queue.html"], label: "Work Queue", group: "Daily Work" },
    { path: "/staff/attendance.html", match: ["/staff/attendance", "/staff/attendance.html"], label: "Attendance", group: "Daily Work" },
    { path: "/staff/review.html", match: ["/staff/review", "/staff/review.html"], label: "Reflection Review", group: "Daily Work" },
    { path: "/staff/registrations.html", match: ["/staff/registrations", "/staff/registrations.html"], label: "Registrations", group: "Administration" },
    { path: "/staff/cohorts.html", match: ["/staff/cohorts", "/staff/cohorts.html"], label: "Cohorts", group: "Administration" },
    { path: "/staff/alumni-import.html", match: ["/staff/alumni-import", "/staff/alumni-import.html"], label: "Alumni Import", group: "Administration" },
    { path: "/staff/reports.html", match: ["/staff/reports", "/staff/reports.html"], label: "Reports & Exports", group: "Administration" }
  ];

  function normalizePath(p) {
    if (!p) return "/";
    var clean = String(p).split("?")[0].split("#")[0];
    if (!clean.startsWith("/")) clean = "/" + clean;
    if (clean.length > 1 && clean.endsWith("/") && clean !== "/participant/" && clean !== "/staff/") {
      clean = clean.slice(0, -1);
    }
    return clean;
  }

  function findSequenceIndex(seq, pathname) {
    var norm = normalizePath(pathname);
    for (var i = 0; i < seq.length; i++) {
      if (seq[i].match.indexOf(norm) !== -1) return i;
    }
    return -1;
  }

  function getSafeReturnUrl(candidate, roleId) {
    if (!candidate || typeof candidate !== "string") {
      return (global.LEAP_PERMISSIONS ? global.LEAP_PERMISSIONS.getRoleMeta(roleId).homeRoute : "/participant/");
    }
    var trimmed = candidate.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
      return (global.LEAP_PERMISSIONS ? global.LEAP_PERMISSIONS.getRoleMeta(roleId).homeRoute : "/participant/");
    }
    if (trimmed.indexOf("/staff") === 0 && global.LEAP_PERMISSIONS && !global.LEAP_PERMISSIONS.isStaffRole(roleId)) {
      return "/participant/";
    }
    return trimmed;
  }

  global.LEAP_ROUTER = {
    VISITOR_ROUTES: VISITOR_ROUTES,
    PARTICIPANT_ROUTES: PARTICIPANT_ROUTES,
    STAFF_ROUTES: STAFF_ROUTES,
    normalizePath: normalizePath,
    findSequenceIndex: findSequenceIndex,
    getSafeReturnUrl: getSafeReturnUrl
  };
})(window);

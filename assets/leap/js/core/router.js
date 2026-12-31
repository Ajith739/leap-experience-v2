/* ==========================================================================
   LEAP Experience V2 — Explicit Route Registry & Safe Relative URL Resolver
   - Uses explicit allow-listed route maps (NO arbitrary string + ".html"
     concatenation — impossible to emit "/participant/%20.html" or " .html").
   - Resolves cleanly on HTTP, Vercel static hosting, AND file://.
   ========================================================================== */
(function (global) {
  "use strict";

  var PUBLIC_ROUTE_MAP = {
    "": "index.html",
    "index": "index.html",
    "index.html": "index.html",
    "about-us": "about-us.html",
    "about-us.html": "about-us.html",
    "programme": "programme.html",
    "programme.html": "programme.html",
    "sample-week": "sample-week.html",
    "sample-week.html": "sample-week.html",
    "free-resources": "free-resources.html",
    "free-resources.html": "free-resources.html",
    "check": "check.html",
    "check.html": "check.html",
    "register": "register.html",
    "register.html": "register.html",
    "help": "help.html",
    "help.html": "help.html",
    "privacy": "privacy-policy.html",
    "privacy-policy": "privacy-policy.html",
    "privacy-policy.html": "privacy-policy.html",
    "sign-in": "sign-in.html",
    "sign-in.html": "sign-in.html",
    "no-access": "no-access.html",
    "no-access.html": "no-access.html",
    "session-ended": "session-ended.html",
    "session-ended.html": "session-ended.html",
    "offline": "offline.html",
    "offline.html": "offline.html",
    "loading": "loading.html",
    "loading.html": "loading.html"
  };

  var PARTICIPANT_ROUTE_MAP = {
    "": "participant/index.html",
    "home": "participant/index.html",
    "index": "participant/index.html",
    "index.html": "participant/index.html",
    "this-week": "participant/index.html",
    "this-week.html": "participant/index.html",
    "onboarding": "participant/onboarding.html",
    "onboarding.html": "participant/onboarding.html",
    "calendar": "participant/calendar.html",
    "calendar.html": "participant/calendar.html",
    "session": "participant/session.html",
    "session.html": "participant/session.html",
    "submission": "participant/submission.html",
    "submission.html": "participant/submission.html",
    "reflections": "participant/reflections.html",
    "reflections.html": "participant/reflections.html",
    "resources": "participant/resources.html",
    "resources.html": "participant/resources.html",
    "plan": "participant/plan.html",
    "plan.html": "participant/plan.html",
    "progress": "participant/progress.html",
    "progress.html": "participant/progress.html",
    "messages": "participant/messages.html",
    "messages.html": "participant/messages.html",
    "feedback": "participant/feedback.html",
    "feedback.html": "participant/feedback.html",
    "me": "participant/me.html",
    "me.html": "participant/me.html",
    "alumni": "participant/alumni.html",
    "alumni.html": "participant/alumni.html"
  };

  var STAFF_ROUTE_MAP = {
    "": "staff/dashboard.html",
    "index": "staff/dashboard.html",
    "index.html": "staff/dashboard.html",
    "dashboard": "staff/dashboard.html",
    "dashboard.html": "staff/dashboard.html",
    "queue": "staff/queue.html",
    "queue.html": "staff/queue.html",
    "attendance": "staff/attendance.html",
    "attendance.html": "staff/attendance.html",
    "review": "staff/review.html",
    "review.html": "staff/review.html",
    "registrations": "staff/registrations.html",
    "registrations.html": "staff/registrations.html",
    "cohorts": "staff/cohorts.html",
    "cohorts.html": "staff/cohorts.html",
    "alumni-import": "staff/alumni-import.html",
    "alumni-import.html": "staff/alumni-import.html",
    "reports": "staff/reports.html",
    "reports.html": "staff/reports.html"
  };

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
    { path: "/participant/index.html", match: ["/participant", "/participant/", "/participant/index.html", "/participant/this-week", "/participant/this-week.html"], label: "This Week", group: "Primary" },
    { path: "/participant/calendar.html", match: ["/participant/calendar", "/participant/calendar.html"], label: "Calendar", group: "Primary" },
    { path: "/participant/session.html", match: ["/participant/session", "/participant/session.html"], label: "Session Details", group: "Learn & Reflect" },
    { path: "/participant/resources.html", match: ["/participant/resources", "/participant/resources.html"], label: "Learning Resources", group: "Learn & Reflect" },
    { path: "/participant/reflections.html", match: ["/participant/reflections", "/participant/reflections.html"], label: "Cohort Reflections", group: "Learn & Reflect" },
    { path: "/participant/submission.html", match: ["/participant/submission", "/participant/submission.html"], label: "My Reflection", group: "Learn & Reflect" },
    { path: "/participant/plan.html", match: ["/participant/plan", "/participant/plan.html"], label: "My Plan (PDP)", group: "Primary" },
    { path: "/participant/progress.html", match: ["/participant/progress", "/participant/progress.html"], label: "My Progress", group: "Learn & Reflect" },
    { path: "/participant/messages.html", match: ["/participant/messages", "/participant/messages.html"], label: "Messages", group: "Connect & Alumni" },
    { path: "/participant/feedback.html", match: ["/participant/feedback", "/participant/feedback.html"], label: "Midpoint Feedback", group: "Connect & Alumni" },
    { path: "/participant/me.html", match: ["/participant/me", "/participant/me.html"], label: "My Account", group: "Primary" },
    { path: "/participant/alumni.html", match: ["/participant/alumni", "/participant/alumni.html"], label: "Alumni", group: "Connect & Alumni" }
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

  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch { return s; }
  }

  function getBasePrefix(pathname) {
    var p = String(pathname || global.location.pathname || "/").replace(/\\/g, "/");
    if (/\/(participant|staff)(\/|$)/i.test(p)) return "../";
    return "";
  }

  function getParticipantRoute(page) {
    var key = safeDecode(String(page == null ? "" : page)).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(PARTICIPANT_ROUTE_MAP, key)
      ? PARTICIPANT_ROUTE_MAP[key]
      : PARTICIPANT_ROUTE_MAP.home;
  }

  function getStaffRoute(page) {
    var key = safeDecode(String(page == null ? "" : page)).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(STAFF_ROUTE_MAP, key)
      ? STAFF_ROUTE_MAP[key]
      : STAFF_ROUTE_MAP.dashboard;
  }

  // Strictly maps logical app paths via explicit allow-listed maps.
  // Impossible to produce "/participant/%20.html" or arbitrary filenames.
  function resolveUrl(appPath, fromPathname) {
    if (appPath == null) return getBasePrefix(fromPathname) + "index.html";
    var s = String(appPath).trim();
    if (!s) return getBasePrefix(fromPathname) + "index.html";
    if (/^(https?:|mailto:|tel:|#)/i.test(s)) return s;
    if (/^javascript:/i.test(s)) return getBasePrefix(fromPathname) + "index.html";

    var hashParts = s.split("#");
    var hash = hashParts.length > 1 ? "#" + hashParts.slice(1).join("#") : "";
    var qParts = hashParts[0].split("?");
    var query = qParts.length > 1 ? "?" + qParts.slice(1).join("?") : "";
    var rawPath = safeDecode(qParts[0]).replace(/\\/g, "/").trim().replace(/^\/+/, "");

    var mapped = null;
    if (rawPath === "participant" || rawPath.indexOf("participant/") === 0) {
      var pKey = rawPath === "participant" ? "" : rawPath.slice("participant/".length).trim();
      mapped = getParticipantRoute(pKey);
    } else if (rawPath === "staff" || rawPath.indexOf("staff/") === 0) {
      var sKey = rawPath === "staff" ? "" : rawPath.slice("staff/".length).trim();
      mapped = getStaffRoute(sKey);
    } else {
      var lower = rawPath.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(PUBLIC_ROUTE_MAP, lower)) {
        mapped = PUBLIC_ROUTE_MAP[lower];
      } else {
        mapped = "index.html";
      }
    }
    return getBasePrefix(fromPathname) + mapped + query + hash;
  }

  function normalizePath(p) {
    if (!p) return "/";
    var clean = safeDecode(String(p)).replace(/\\/g, "/").split("?")[0].split("#")[0].trim();
    var m = clean.match(/(\/(?:participant|staff)(?:\/[^/]*)?|\/[^/]+\.html|\/)$/);
    if (m) clean = m[1];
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
    var fallback = global.LEAP_PERMISSIONS ? global.LEAP_PERMISSIONS.getRoleMeta(roleId).homeRoute : "/participant/index.html";
    if (!candidate || typeof candidate !== "string") {
      return resolveUrl(fallback);
    }
    var trimmed = safeDecode(candidate).trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /\/\s+(\.html)?$/i.test(trimmed)) {
      return resolveUrl(fallback);
    }
    if (trimmed.indexOf("/staff") === 0 && global.LEAP_PERMISSIONS && !global.LEAP_PERMISSIONS.isStaffRole(roleId)) {
      return resolveUrl("/participant/index.html");
    }
    return resolveUrl(trimmed);
  }

  global.LEAP_ROUTER = {
    VISITOR_ROUTES: VISITOR_ROUTES,
    PARTICIPANT_ROUTES: PARTICIPANT_ROUTES,
    STAFF_ROUTES: STAFF_ROUTES,
    PARTICIPANT_ROUTE_MAP: PARTICIPANT_ROUTE_MAP,
    STAFF_ROUTE_MAP: STAFF_ROUTE_MAP,
    getBasePrefix: getBasePrefix,
    getParticipantRoute: getParticipantRoute,
    getStaffRoute: getStaffRoute,
    resolveUrl: resolveUrl,
    normalizePath: normalizePath,
    findSequenceIndex: findSequenceIndex,
    getSafeReturnUrl: getSafeReturnUrl
  };
})(window);

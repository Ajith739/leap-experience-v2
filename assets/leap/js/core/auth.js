/* ==========================================================================
   LEAP Experience V2 — Demonstration Auth & Session Controller
   - Explicitly separated from genuine production OAuth / Email OTP auth.
   - Demo codes: 246810 (valid), 000000 (invalid), 999999 (expired).
   - Stores fictional session metadata only in localStorage.
   ========================================================================== */
(function (global) {
  "use strict";

  var SESSION_KEY = "leap_lms_demo_session_v1";

  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.accountId && parsed.role) return parsed;
    } catch {}
    return null;
  }

  function setSession(account) {
    var session = {
      accountId: account.id,
      role: account.role,
      name: account.name,
      email: account.email,
      participantId: account.participantId || "p-01",
      cohortId: account.cohortId || (account.assignedCohortIds && account.assignedCohortIds[0]) || "cohort-26-02",
      signedInAt: new Date().toISOString(),
      isDemo: true
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {}
    return session;
  }

  function signInAsAccount(accountId) {
    var s = global.LEAP_STORE.getState();
    var acct = s.accounts.find(function (a) { return a.id === accountId; });
    if (!acct) return null;
    return setSession(acct);
  }

  function findAccountByEmail(email) {
    var s = global.LEAP_STORE.getState();
    var norm = String(email || "").trim().toLowerCase();
    if (!norm) return null;
    return s.accounts.find(function (a) { return a.email.toLowerCase() === norm; }) || null;
  }

  function signInWithEmailDemo(email, code) {
    var seed = global.LEAP_DEMO_SEED;
    var matched = findAccountByEmail(email);
    if (!matched) {
      return { ok: false, error: "unknown_email", message: "No demonstration account matches that email address. Please enter the email provided in your access guide, or contact leap@lead-africa.com for help." };
    }
    var cleanCode = String(code || "").replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      return { ok: false, error: "invalid_format", message: "Please enter all six digits of your access code." };
    }
    if (cleanCode === seed.DEMO_CODE_EXPIRED) {
      return { ok: false, error: "expired", message: "This verification code has expired. Select Resend code to request a fresh code." };
    }
    if (cleanCode === seed.DEMO_CODE_INVALID || cleanCode !== seed.DEMO_CODE_VALID) {
      return { ok: false, error: "invalid", message: "That verification code did not match. Please check the six-digit access code provided for your demonstration account." };
    }
    return { ok: true, session: setSession(matched), account: matched };
  }

  function switchRoleDemo(accountId) {
    var sess = signInAsAccount(accountId);
    return sess;
  }

  function signOut(redirectUrl) {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    if (redirectUrl) global.location.href = global.LEAP_ROUTER ? global.LEAP_ROUTER.resolveUrl(redirectUrl) : redirectUrl;
  }

  function simulateSessionEnd() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    var cur = global.LEAP_ROUTER ? global.LEAP_ROUTER.normalizePath(global.location.pathname) : global.location.pathname;
    var dest = "/session-ended.html?from=" + encodeURIComponent(cur + global.location.search);
    global.location.href = global.LEAP_ROUTER ? global.LEAP_ROUTER.resolveUrl(dest) : dest;
  }

  // Guards portal pages: redirects unauthenticated users to sign-in, and
  // unauthorized roles to no-access.html without exposing restricted content.
  function requirePortalAccess(portal, options) {
    options = options || {};
    var sess = getSession();
    if (!sess) {
      var cur = global.LEAP_ROUTER ? global.LEAP_ROUTER.normalizePath(global.location.pathname) : global.location.pathname;
      var dest = "/sign-in.html?next=" + encodeURIComponent(cur + global.location.search);
      global.location.replace(global.LEAP_ROUTER ? global.LEAP_ROUTER.resolveUrl(dest) : dest);
      return null;
    }
    if (!global.LEAP_PERMISSIONS.canAccessPortal(sess.role, portal)) {
      var naDest = "/no-access.html?portal=" + encodeURIComponent(portal);
      global.location.replace(global.LEAP_ROUTER ? global.LEAP_ROUTER.resolveUrl(naDest) : naDest);
      return null;
    }
    return sess;
  }

  function getActiveParticipantId(sess) {
    sess = sess || getSession();
    if (sess && sess.participantId) return sess.participantId;
    return "p-01";
  }

  global.LEAP_AUTH = {
    getSession: getSession,
    setSession: setSession,
    findAccountByEmail: findAccountByEmail,
    signInAsAccount: signInAsAccount,
    signInWithEmailDemo: signInWithEmailDemo,
    switchRoleDemo: switchRoleDemo,
    signOut: signOut,
    simulateSessionEnd: simulateSessionEnd,
    requirePortalAccess: requirePortalAccess,
    getActiveParticipantId: getActiveParticipantId
  };
})(window);

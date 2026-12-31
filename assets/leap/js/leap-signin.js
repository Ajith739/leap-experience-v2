/* ==========================================================================
   LEAP Experience V2 — Sign In & 6-Digit Email Code Controller
   - Exact client interaction flow: Google, Facebook, or Email -> 6-digit code.
   - Demo mode codes: 246810 (valid), 000000 (invalid), 999999 (expired).
   - Provides clearly labelled fictional demo accounts (Participant Week 4,
     New Participant onboarding, Facilitator, LAN Staff, Alumni).
   - Never collects real OAuth credentials or sends real emails.
   - Production authentication integration points remain preserved.
   ========================================================================== */
(function () {
  "use strict";

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function init() {
    var emailForm = document.getElementById("leap-signin-email-form");
    var otpForm = document.getElementById("leap-signin-otp-form");
    if (!emailForm || !otpForm) return;

    var emailInput = document.getElementById("si-email");
    var emailErr = document.getElementById("err-si-email");
    var sendBtn = document.getElementById("si-send-btn");
    var otpInput = document.getElementById("si-code");
    var otpErr = document.getElementById("err-si-code");
    var verifyBtn = document.getElementById("si-verify-btn");
    var otpTarget = document.getElementById("si-email-display");
    var alertBox = document.getElementById("leap-auth-alert");
    var resendBtn = document.getElementById("si-resend");
    var changeEmailBtn = document.getElementById("si-change-email");
    var googleBtn = document.getElementById("si-google");
    var facebookBtn = document.getElementById("si-facebook");
    var successBox = document.getElementById("leap-auth-success");
    var demoAccountsWrap = document.getElementById("leap-demo-accounts");
    var resetBtn = document.getElementById("si-reset-demo");

    var params = new URLSearchParams(window.location.search);
    var nextParam = params.get("next") || "";
    var cooldownTimer = null;

    function showNotice(msg, tone) {
      if (!alertBox) return;
      if (!msg) { alertBox.hidden = true; alertBox.textContent = ""; return; }
      alertBox.hidden = false;
      alertBox.className = "leap-status-card leap-status-card--" + (tone || "pending");
      alertBox.style.padding = "13px 16px";
      alertBox.style.marginBottom = "16px";
      alertBox.style.fontSize = "13.5px";
      alertBox.textContent = msg;
    }

    function redirectAfterSignIn(session, account) {
      if (account && account.id === "acct-p-new" && !nextParam) {
        window.location.href = window.LEAP_ROUTER.resolveUrl("/participant/onboarding.html");
        return;
      }
      var target = window.LEAP_ROUTER.getSafeReturnUrl(nextParam, session.role);
      window.location.href = target;
    }

    function startCooldown(sec) {
      if (!resendBtn) return;
      var left = sec;
      clearInterval(cooldownTimer);
      resendBtn.disabled = true;
      resendBtn.textContent = "Resend code (" + left + "s)";
      cooldownTimer = setInterval(function () {
        left -= 1;
        if (left <= 0) {
          clearInterval(cooldownTimer);
          resendBtn.disabled = false;
          resendBtn.textContent = "Resend code";
        } else {
          resendBtn.textContent = "Resend code (" + left + "s)";
        }
      }, 1000);
    }

    function renderDemoAccounts() {
      if (!demoAccountsWrap || !window.LEAP_STORE) return;
      var accounts = window.LEAP_STORE.getState().accounts;
      demoAccountsWrap.innerHTML = accounts.map(function (a) {
        var badge = a.role === "staff" ? "LAN Staff" : (a.role === "facilitator" ? "Facilitator" : (a.role === "alumni" ? "Alumni" : "Participant"));
        return (
          '<button type="button" class="leap-demo-acct-btn" data-acct-id="' + a.id + '">' +
            '<span><strong>' + a.label + '</strong><small>' + a.name + ' &middot; ' + a.email + '</small></span>' +
            '<span class="leap-demo-acct-pill">' + badge + '</span>' +
          '</button>'
        );
      }).join("");

      demoAccountsWrap.querySelectorAll("[data-acct-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var acctId = btn.getAttribute("data-acct-id");
          var s = window.LEAP_STORE.getState();
          var acct = s.accounts.find(function (x) { return x.id === acctId; });
          var sess = window.LEAP_AUTH.signInAsAccount(acctId);
          if (!sess) return;
          emailForm.hidden = true;
          otpForm.hidden = true;
          showNotice("Signed in to fictional demo account: " + sess.name + ". Redirecting…", "verified");
          setTimeout(function () { redirectAfterSignIn(sess, acct); }, 300);
        });
      });
    }

    function handleOAuth(provider) {
      showNotice(
        "Demonstration mode: " + provider + " OAuth is simulated without collecting real credentials. Choose a fictional demo account below or use the email sign-in code (246810). Production OAuth connects once Lead Africa Network configures the live identity provider.",
        "pending"
      );
    }

    if (googleBtn) googleBtn.addEventListener("click", function () { handleOAuth("Google (Gmail)"); });
    if (facebookBtn) facebookBtn.addEventListener("click", function () { handleOAuth("Facebook"); });

    emailForm.addEventListener("submit", function (e) {
      e.preventDefault();
      showNotice("");
      if (emailErr) emailErr.textContent = "";
      var email = String(emailInput.value || "").trim();
      if (!email) {
        if (emailErr) emailErr.textContent = "Please enter your email address.";
        emailInput.focus();
        return;
      }
      if (!EMAIL_RE.test(email)) {
        if (emailErr) emailErr.textContent = "Please enter a valid email address.";
        emailInput.focus();
        return;
      }

      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = "Sending code…";
      }

      setTimeout(function () {
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.textContent = "Email Me a Sign-In Code";
        }
        if (otpTarget) otpTarget.textContent = email;
        emailForm.hidden = true;
        otpForm.hidden = false;
        otpInput.value = "";
        if (otpErr) otpErr.textContent = "";
        showNotice("Demo mode: No email was sent. Enter 246810 to sign in, 000000 to test an invalid code, or 999999 to test an expired code.", "pending");
        otpInput.focus();
        startCooldown(30);
      }, 350);
    });

    otpForm.addEventListener("submit", function (e) {
      e.preventDefault();
      showNotice("");
      if (otpErr) otpErr.textContent = "";
      var email = String(emailInput.value || "").trim();
      var code = String(otpInput.value || "").replace(/\D/g, "");
      if (code.length !== 6) {
        if (otpErr) otpErr.textContent = "Please enter the 6-digit sign-in code.";
        otpInput.focus();
        return;
      }

      if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.textContent = "Verifying…";
      }

      setTimeout(function () {
        if (verifyBtn) {
          verifyBtn.disabled = false;
          verifyBtn.textContent = "Sign In";
        }
        var res = window.LEAP_AUTH.signInWithEmailDemo(email, code);
        if (!res.ok) {
          if (otpErr) otpErr.textContent = res.message;
          if (res.error === "expired") {
            showNotice("Code expired (demo state). Select Resend code to request a fresh demonstration code.", "unavailable");
          }
          otpInput.focus();
          return;
        }
        otpForm.hidden = true;
        if (successBox) {
          successBox.hidden = false;
          successBox.innerHTML =
            '<div class="leap-status-card leap-status-card--verified">' +
              '<h2 class="leap-status-title" style="font-size:20px;">Signed In (Demonstration Mode)</h2>' +
              '<p class="leap-status-msg">Welcome, <strong>' + res.session.name + '</strong>. Redirecting to your permitted LEAP workspace…</p>' +
              '<div class="leap-btn-row" style="margin-top:8px;"><a href="' + window.LEAP_ROUTER.getSafeReturnUrl(nextParam, res.session.role) + '" class="leap-btn btn _primary">Continue Now</a></div>' +
            '</div>';
        }
        setTimeout(function () { redirectAfterSignIn(res.session, res.account); }, 450);
      }, 350);
    });

    if (resendBtn) {
      resendBtn.addEventListener("click", function () {
        if (resendBtn.disabled) return;
        showNotice("Demo mode: a new simulated code challenge is ready (enter 246810 to sign in; no email was actually sent).", "pending");
        startCooldown(30);
      });
    }

    if (changeEmailBtn) {
      changeEmailBtn.addEventListener("click", function () {
        clearInterval(cooldownTimer);
        otpForm.hidden = true;
        emailForm.hidden = false;
        showNotice("");
        emailInput.focus();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        window.LEAP_STORE.resetDemo();
        showNotice("Demonstration records have been reset to their default sample state.", "verified");
      });
    }

    renderDemoAccounts();

    // If user already has an active demo session, offer a quick link
    var existing = window.LEAP_AUTH && window.LEAP_AUTH.getSession();
    if (existing) {
      showNotice("Currently signed in (demo) as " + existing.name + " (" + existing.role + "). You may continue below or switch accounts.", "verified");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

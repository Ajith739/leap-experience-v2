/* ==========================================================================
   LEAP Experience V2 — Sign In & 6-Digit Email Code Controller
   - Exact client interaction flow: Google, Facebook, or Email -> 6-digit code.
   - In Production mode: NEVER accepts arbitrary OTP codes or fakes OAuth.
   - In explicit Demo mode (?demo=1 / ENABLE_DEMO_MODE=true): lets reviewers
     exercise code request, 000000 wrong-code error, resend cooldown, and
     change email state cleanly.
   ========================================================================== */
(function () {
  "use strict";

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function init() {
    const emailForm = document.getElementById("leap-signin-email-form");
    const otpForm = document.getElementById("leap-signin-otp-form");
    if (!emailForm || !otpForm) return;

    const emailInput = document.getElementById("si-email");
    const emailErr = document.getElementById("err-si-email");
    const otpInput = document.getElementById("si-code");
    const otpErr = document.getElementById("err-si-code");
    const otpTarget = document.getElementById("si-email-display");
    const alertBox = document.getElementById("leap-auth-alert");
    const demoNote = document.getElementById("leap-auth-demo-note");
    const resendBtn = document.getElementById("si-resend");
    const changeEmailBtn = document.getElementById("si-change-email");
    const googleBtn = document.getElementById("si-google");
    const facebookBtn = document.getElementById("si-facebook");
    const successBox = document.getElementById("leap-auth-success");

    let demoMode = false;
    let cooldownTimer = null;

    function showNotice(msg, tone) {
      if (!alertBox) return;
      if (!msg) { alertBox.hidden = true; alertBox.textContent = ""; return; }
      alertBox.hidden = false;
      alertBox.className = "leap-status-card leap-status-card--" + (tone || "unavailable");
      alertBox.style.padding = "14px 16px";
      alertBox.style.marginBottom = "18px";
      alertBox.style.fontSize = "14px";
      alertBox.textContent = msg;
    }

    function startCooldown(sec) {
      if (!resendBtn) return;
      let left = sec;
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

    (window.LEAP_MODE ? window.LEAP_MODE.getConfig() : Promise.resolve({ demoMode: false })).then(function (cfg) {
      demoMode = Boolean(cfg.demoMode);
      if (demoNote) demoNote.hidden = !demoMode;
    });

    function handleOAuth(provider) {
      if (demoMode) {
        showNotice("Demo mode: " + provider + " sign-in is simulated. Live OAuth connects once Lead Africa Network enables the participant portal.", "pending");
      } else {
        showNotice(provider + " sign-in is not currently enabled on this site. Please email leap@lead-africa.com for participant portal access.", "unavailable");
      }
    }

    if (googleBtn) googleBtn.addEventListener("click", function () { handleOAuth("Google (Gmail)"); });
    if (facebookBtn) facebookBtn.addEventListener("click", function () { handleOAuth("Facebook"); });

    emailForm.addEventListener("submit", function (e) {
      e.preventDefault();
      showNotice("");
      if (emailErr) emailErr.textContent = "";
      const email = String(emailInput.value || "").trim();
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
      if (!demoMode) {
        showNotice("Email sign-in codes are not yet enabled on this site. Accepted participants and alumni receive sign-in instructions from leap@lead-africa.com.", "unavailable");
        return;
      }
      // Explicit Demo Mode only
      if (otpTarget) otpTarget.textContent = email;
      emailForm.hidden = true;
      otpForm.hidden = false;
      otpInput.value = "";
      if (otpErr) otpErr.textContent = "";
      otpInput.focus();
      startCooldown(30);
    });

    otpForm.addEventListener("submit", function (e) {
      e.preventDefault();
      showNotice("");
      if (otpErr) otpErr.textContent = "";
      const code = String(otpInput.value || "").replace(/\D/g, "");
      if (code.length !== 6) {
        if (otpErr) otpErr.textContent = "Please enter the 6-digit sign-in code.";
        otpInput.focus();
        return;
      }
      if (!demoMode) {
        showNotice("Online sign-in verification is not currently available.", "unavailable");
        return;
      }
      if (code === "000000") {
        if (otpErr) otpErr.textContent = "That code did not match. Please check your email and try again (demo error state).";
        otpInput.focus();
        return;
      }
      otpForm.hidden = true;
      if (successBox) {
        successBox.hidden = false;
        successBox.innerHTML =
          '<div class="leap-status-card leap-status-card--verified">' +
            '<h2 class="leap-status-title" style="font-size:20px;">Demo Sign-In Complete</h2>' +
            '<p class="leap-status-msg">No real session was created. Live participant access redirects to the authorised LEAP portal once authentication is connected.</p>' +
            '<div class="leap-btn-row" style="margin-top:8px;"><a href="index.html" class="leap-btn btn _primary">Return Home</a></div>' +
          '</div>';
      }
    });

    if (resendBtn) {
      resendBtn.addEventListener("click", function () {
        if (resendBtn.disabled) return;
        showNotice("Demo mode: a new simulated 6-digit code request was triggered (use 000000 to test invalid code).", "pending");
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
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

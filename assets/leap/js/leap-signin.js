/* ==========================================================================
   LEAP Experience V2 — Sign In & 6-Box Verification Code Controller
   - Normal client-facing view: clean email + 6-digit code flow (NO exposed
     account cards, NO prominently displayed access codes).
   - Strict email matching against fictional demonstration accounts (unknown
     emails show a clear error rather than auto-signing in as another user).
   - Demo codes: 246810 (valid), 000000 (invalid), 999999 (expired).
   - Reviewer quick-switch panel is mounted ONLY when ?qa=1 is present.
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
    var otpHidden = document.getElementById("si-code");
    var otpBoxes = Array.prototype.slice.call(document.querySelectorAll("#si-otp-boxes .si-otp-box"));
    var otpErr = document.getElementById("err-si-code");
    var verifyBtn = document.getElementById("si-verify-btn");
    var otpTarget = document.getElementById("si-email-display");
    var subText = document.getElementById("si-sub");
    var headingText = document.getElementById("si-heading");
    var alertBox = document.getElementById("leap-auth-alert");
    var resendBtn = document.getElementById("si-resend");
    var changeEmailBtn = document.getElementById("si-change-email");
    var googleBtn = document.getElementById("si-google");
    var facebookBtn = document.getElementById("si-facebook");
    var successBox = document.getElementById("leap-auth-success");
    var qaPanel = document.getElementById("leap-qa-signin-panel");

    var params = new URLSearchParams(window.location.search);
    var nextParam = params.get("next") || "";
    var isQa = params.get("qa") === "1";
    var cooldownTimer = null;

    function showNotice(msg, tone) {
      if (!alertBox) return;
      if (!msg) {
        alertBox.hidden = true;
        alertBox.textContent = "";
        return;
      }
      alertBox.hidden = false;
      alertBox.className = "si-alert" + (tone === "err" ? " si-alert--err" : (tone === "warn" ? " si-alert--warn" : (tone === "ok" ? " si-alert--ok" : "")));
      alertBox.textContent = msg;
    }

    function redirectAfterSignIn(session, account) {
      var qaSuffix = isQa ? "?qa=1" : "";
      if (account && account.id === "acct-p-new" && !nextParam) {
        window.location.href = window.LEAP_ROUTER.resolveUrl("/participant/onboarding.html" + qaSuffix);
        return;
      }
      var target = window.LEAP_ROUTER.getSafeReturnUrl(nextParam, session.role);
      if (isQa && target.indexOf("qa=1") === -1) {
        target += (target.indexOf("?") === -1 ? "?qa=1" : "&qa=1");
      }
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

    function syncOtpValue() {
      var val = otpBoxes.map(function (b) { return b.value.replace(/\D/g, "").slice(0, 1); }).join("");
      otpBoxes.forEach(function (b) {
        b.classList.toggle("is-filled", Boolean(b.value));
      });
      if (otpHidden) otpHidden.value = val;
      return val;
    }

    function clearOtp() {
      otpBoxes.forEach(function (b) {
        b.value = "";
        b.classList.remove("is-filled");
      });
      if (otpHidden) otpHidden.value = "";
    }

    function bindOtpBoxes() {
      otpBoxes.forEach(function (box, idx) {
        box.addEventListener("input", function () {
          var digit = box.value.replace(/\D/g, "");
          if (digit.length > 1) {
            digit.split("").slice(0, otpBoxes.length - idx).forEach(function (d, off) {
              otpBoxes[idx + off].value = d;
            });
            var nextIdx = Math.min(idx + digit.length, otpBoxes.length - 1);
            otpBoxes[nextIdx].focus();
          } else {
            box.value = digit;
            if (digit && idx < otpBoxes.length - 1) otpBoxes[idx + 1].focus();
          }
          if (otpErr) otpErr.textContent = "";
          syncOtpValue();
        });

        box.addEventListener("keydown", function (e) {
          if (e.key === "Backspace" && !box.value && idx > 0) {
            otpBoxes[idx - 1].value = "";
            otpBoxes[idx - 1].focus();
            syncOtpValue();
          } else if (e.key === "ArrowLeft" && idx > 0) {
            e.preventDefault();
            otpBoxes[idx - 1].focus();
          } else if (e.key === "ArrowRight" && idx < otpBoxes.length - 1) {
            e.preventDefault();
            otpBoxes[idx + 1].focus();
          }
        });

        box.addEventListener("paste", function (e) {
          var pasted = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "");
          if (!pasted) return;
          e.preventDefault();
          pasted.split("").slice(0, otpBoxes.length).forEach(function (d, i) {
            otpBoxes[i].value = d;
          });
          var focusIdx = Math.min(pasted.length, otpBoxes.length - 1);
          otpBoxes[focusIdx].focus();
          if (otpErr) otpErr.textContent = "";
          syncOtpValue();
        });
      });
    }

    function showSuccess(session, account) {
      emailForm.hidden = true;
      otpForm.hidden = true;
      showNotice("");
      if (headingText) headingText.textContent = "Signed in";
      if (subText) subText.textContent = "Opening your LEAP Experience workspace.";
      if (successBox) {
        successBox.hidden = false;
        var destUrl = account && account.id === "acct-p-new" && !nextParam
          ? window.LEAP_ROUTER.resolveUrl("/participant/onboarding.html" + (isQa ? "?qa=1" : ""))
          : window.LEAP_ROUTER.getSafeReturnUrl(nextParam, session.role);
        successBox.innerHTML =
          '<div class="si-success-box">' +
            '<div class="si-success-icon" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
            '</div>' +
            '<h2 style="margin:0 0 6px;font-size:20px;color:#0C0C0C;">Welcome, ' + session.name + '</h2>' +
            '<p style="margin:0 0 18px;font-size:14px;color:#595959;">Redirecting you now…</p>' +
            '<a href="' + destUrl + '" class="si-btn-primary" style="text-decoration:none;max-width:220px;margin:0 auto;">Continue</a>' +
          '</div>';
      }
      setTimeout(function () { redirectAfterSignIn(session, account); }, 420);
    }

    function mountQaPanel() {
      if (!isQa || !qaPanel || !window.LEAP_STORE) return;
      var accounts = window.LEAP_STORE.getState().accounts;
      qaPanel.hidden = false;
      qaPanel.innerHTML =
        '<div class="si-qa-panel">' +
          '<p class="si-qa-panel__title">QA Reviewer Quick Access (?qa=1)</p>' +
          '<p class="si-qa-panel__sub">Hidden in normal client navigation. Demo code: 246810 (000000 invalid, 999999 expired).</p>' +
          '<div class="si-qa-list" id="leap-qa-accounts">' +
            accounts.map(function (a) {
              var badge = a.role === "staff" ? "LAN Staff" : (a.role === "facilitator" ? "Facilitator" : (a.role === "alumni" ? "Alumni" : "Participant"));
              return '<button type="button" class="si-qa-btn" data-acct-id="' + a.id + '">' +
                '<span><strong>' + a.label + '</strong><small>' + a.name + ' · ' + a.email + '</small></span>' +
                '<span class="si-qa-pill">' + badge + '</span>' +
              '</button>';
            }).join("") +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:10px;">' +
            '<button type="button" id="si-reset-demo" style="border:none;background:transparent;color:#FF8A70;font-size:12px;font-weight:600;text-decoration:underline;cursor:pointer;">Reset demonstration data</button>' +
          '</div>' +
        '</div>';

      qaPanel.querySelectorAll("[data-acct-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var acctId = btn.getAttribute("data-acct-id");
          var acct = window.LEAP_STORE.getState().accounts.find(function (x) { return x.id === acctId; });
          var sess = window.LEAP_AUTH.signInAsAccount(acctId);
          if (sess) showSuccess(sess, acct);
        });
      });

      var resetBtn = document.getElementById("si-reset-demo");
      if (resetBtn) resetBtn.addEventListener("click", function () {
        window.LEAP_STORE.resetDemo();
        showNotice("Demonstration records have been reset to their default sample state.", "ok");
      });
    }

    function handleOAuth(provider) {
      showNotice(
        provider + " sign-in is a future production integration and is not connected in this frontend demonstration. Please sign in using your email address and access code.",
        "warn"
      );
    }

    if (googleBtn) googleBtn.addEventListener("click", function () { handleOAuth("Google"); });
    if (facebookBtn) facebookBtn.addEventListener("click", function () { handleOAuth("Facebook"); });

    emailForm.addEventListener("submit", function (e) {
      e.preventDefault();
      showNotice("");
      if (emailErr) emailErr.textContent = "";
      emailInput.classList.remove("is-invalid");

      var email = String(emailInput.value || "").trim().toLowerCase();
      if (!email) {
        if (emailErr) emailErr.textContent = "Please enter your email address.";
        emailInput.classList.add("is-invalid");
        emailInput.focus();
        return;
      }
      if (!EMAIL_RE.test(email)) {
        if (emailErr) emailErr.textContent = "Please enter a valid email address.";
        emailInput.classList.add("is-invalid");
        emailInput.focus();
        return;
      }

      var matched = window.LEAP_AUTH.findAccountByEmail(email);
      if (!matched) {
        if (emailErr) emailErr.textContent = "No demonstration account found for that email address.";
        emailInput.classList.add("is-invalid");
        showNotice("Use the demonstration email supplied in your client access guide, or contact leap@lead-africa.com.", "err");
        emailInput.focus();
        return;
      }

      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.innerHTML = '<span class="si-spinner" aria-hidden="true"></span><span>Checking account…</span>';
      }

      setTimeout(function () {
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.textContent = "Continue with email";
        }
        emailInput.value = matched.email;
        if (otpTarget) otpTarget.textContent = matched.email;
        if (headingText) headingText.textContent = "Enter verification code";
        if (subText) subText.textContent = "A six-digit access code is required to complete sign-in.";
        emailForm.hidden = true;
        otpForm.hidden = false;
        clearOtp();
        if (otpErr) otpErr.textContent = "";
        showNotice("");
        if (otpBoxes[0]) otpBoxes[0].focus();
        startCooldown(30);
      }, 300);
    });

    otpForm.addEventListener("submit", function (e) {
      e.preventDefault();
      showNotice("");
      if (otpErr) otpErr.textContent = "";
      var email = String(emailInput.value || "").trim().toLowerCase();
      var code = syncOtpValue();
      if (code.length !== 6) {
        if (otpErr) otpErr.textContent = "Please enter all six digits of your access code.";
        var firstEmpty = otpBoxes.find(function (b) { return !b.value; }) || otpBoxes[0];
        if (firstEmpty) firstEmpty.focus();
        return;
      }

      if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.innerHTML = '<span class="si-spinner" aria-hidden="true"></span><span>Verifying…</span>';
      }

      setTimeout(function () {
        if (verifyBtn) {
          verifyBtn.disabled = false;
          verifyBtn.textContent = "Verify and Sign In";
        }
        var res = window.LEAP_AUTH.signInWithEmailDemo(email, code);
        if (!res.ok) {
          if (otpErr) otpErr.textContent = res.message;
          if (res.error === "expired") {
            showNotice("Code expired. Select Resend code to request a new demonstration code.", "warn");
          } else {
            showNotice(res.message, "err");
          }
          clearOtp();
          if (otpBoxes[0]) otpBoxes[0].focus();
          return;
        }
        showSuccess(res.session, res.account);
      }, 320);
    });

    if (resendBtn) {
      resendBtn.addEventListener("click", function () {
        if (resendBtn.disabled) return;
        showNotice("A new demonstration code challenge is ready (no external email is sent in demonstration mode).", "ok");
        startCooldown(30);
      });
    }

    if (changeEmailBtn) {
      changeEmailBtn.addEventListener("click", function () {
        clearInterval(cooldownTimer);
        otpForm.hidden = true;
        emailForm.hidden = false;
        if (headingText) headingText.textContent = "Welcome back";
        if (subText) subText.textContent = "Sign in with your LEAP email address to open your learning workspace.";
        showNotice("");
        emailInput.focus();
      });
    }

    bindOtpBoxes();
    mountQaPanel();

    var existing = window.LEAP_AUTH && window.LEAP_AUTH.getSession();
    if (existing) {
      var homeUrl = window.LEAP_ROUTER.getSafeReturnUrl("", existing.role);
      alertBox.hidden = false;
      alertBox.className = "si-alert si-alert--ok";
      alertBox.innerHTML = 'Already signed in as <strong>' + existing.name + '</strong>. <a href="' + homeUrl + '" style="color:#145A32;font-weight:700;text-decoration:underline;margin-left:4px;">Go to workspace →</a>';
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

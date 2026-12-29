/* ==========================================================================
   LEAP Experience V2 — Interactive 6-Step Registration, Payment & Receipt
   - Connects automatically to real /api/* endpoints when DATABASE_URL is live.
   - When no backend is configured, runs a clearly labelled interactive
     client-side Preview Mode so every workflow (sample fill, validation,
     plan/method selection, Pesapal success, failure & retry, M-Pesa report,
     confirmation, and printable preview receipt) works smoothly in browser.
   ========================================================================== */
(function () {
  "use strict";

  const STEP_NAMES = [
    "Personal Details",
    "Background",
    "Ministry Context",
    "Leadership Goals",
    "Referee Details",
    "Payment",
  ];

  const PLANS = {
    full: { code: "full", name: "Pay in Full", amount: 120, total: 120, currency: "USD", schedule: "One payment of US$120 at application.", conditions: "Lifetime access to readings after completing the programme." },
    instalments: { code: "instalments", name: "Pay in Instalments", amount: 50, total: 150, currency: "USD", schedule: "3 × US$50 (US$150 total): before Module 1, 2 & 3.", conditions: "First instalment due at application." },
  };

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const CC_RE = /^\+[1-9]\d{0,3}$/;
  const MPESA_RE = /^[A-Z0-9]{6,20}$/i;

  function makeIcon(name) {
    const map = {
      ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>',
      warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg>',
      err: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6m0-6l6 6"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>',
    };
    return map[name] || map.info;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function phoneValid(val) {
    const digits = String(val || "").replace(/\D/g, "");
    return digits.length >= 6 && digits.length <= 15;
  }

  function makeRef(prefix) {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rand = Math.random().toString(16).slice(2, 8).toUpperCase();
    return prefix + "-" + d + "-" + rand;
  }

  function genIdempotencyKey() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return "leap-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function init() {
    const form = document.getElementById("leap-apply-form");
    if (!form) return;

    const panels = Array.from(document.querySelectorAll(".leap-step-panel"));
    const pills = Array.from(document.querySelectorAll("[data-step]"));
    const statusEl = document.getElementById("leap-step-status");
    const fillEl = document.getElementById("leap-progress-fill");
    const prevBtn = document.getElementById("leap-prev-step");
    const nextBtn = document.getElementById("leap-next-step");
    const submitBtn = document.getElementById("leap-submit-pay");
    const alertEl = document.getElementById("leap-form-alert");
    const envNotice = document.getElementById("leap-env-notice");
    const demoBar = document.getElementById("leap-demo-bar");
    const demoFillBtn = document.getElementById("leap-demo-fill-btn");
    const summaryEl = document.getElementById("leap-payment-summary");
    const mpesaBox = document.getElementById("leap-mpesa-box");
    const mpesaInstructions = document.getElementById("leap-mpesa-instructions");
    const outcomeContainer = document.getElementById("leap-outcome-view");

    const state = {
      step: 0,
      maxVisited: 0,
      previewMode: true, // switches to false automatically when live DB is connected
      config: { demoMode: true, databaseConfigured: false, pesapalConfigured: false, mpesaConfirmed: false },
      idempotencyKey: genIdempotencyKey(),
      submittedApp: null,
      accessToken: null,
      previewReceipt: null,
      busy: false,
    };

    function activatePreviewUI() {
      state.previewMode = true;
      if (demoBar) {
        demoBar.hidden = false;
        const txt = demoBar.querySelector("span");
        if (txt) {
          txt.innerHTML = '<strong>Interactive preview mode:</strong> Walk through all six steps, payment selection, failure/retry, M-Pesa reporting, and receipt preview. No real payment or database submission occurs.';
        }
      }
      if (envNotice) {
        envNotice.innerHTML = '<strong>Preview mode — backend not connected.</strong> Every step and payment state works interactively in your browser for demonstration. No real charges are made and no personal data leaves your device.';
      }
      updateMpesaInstructions();
      updateSummary();
    }

    // Check server capabilities (falls back cleanly to interactive Preview Mode)
    fetch("/api/config", { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (!cfg || !cfg.databaseConfigured) {
          activatePreviewUI();
          return;
        }
        state.config = cfg;
        state.previewMode = false;
        if (cfg.demoMode && demoBar) demoBar.hidden = false;
        if (envNotice) {
          envNotice.innerHTML = cfg.demoMode
            ? '<strong>Isolated preview mode active.</strong> Applications use an isolated memory store and are <strong>not</strong> submitted to Lead Africa Network production records.'
            : '<strong>Application review notice:</strong> Submitting an application does not automatically guarantee a place. Lead Africa Network reviews every application separately from payment confirmation and emails you with the decision.';
        }
        updateMpesaInstructions();
        updateSummary();
      })
      .catch(function () {
        activatePreviewUI();
      });

    // Check if returning from Pesapal callback (?OrderTrackingId=...)
    const params = new URLSearchParams(window.location.search);
    const cbTracking = params.get("OrderTrackingId") || params.get("orderTrackingId");
    const cbPaymentRef = params.get("OrderMerchantReference") || params.get("paymentRef");
    if (cbTracking) {
      verifyCallbackTransaction(cbTracking, cbPaymentRef);
    }

    function showAlert(msg) {
      if (!alertEl) return;
      if (!msg) { alertEl.hidden = true; alertEl.textContent = ""; }
      else { alertEl.hidden = false; alertEl.textContent = msg; }
    }

    function setFieldError(id, msg) {
      const el = document.getElementById(id);
      const errEl = document.getElementById("err-" + id);
      if (errEl) errEl.textContent = msg || "";
      if (el) {
        el.setAttribute("aria-invalid", msg ? "true" : "false");
        const wrap = el.closest(".leap-field");
        if (wrap) wrap.classList.toggle("has-error", Boolean(msg));
      }
    }

    function clearStepErrors(stepIdx) {
      const panel = panels[stepIdx];
      if (!panel) return;
      panel.querySelectorAll(".leap-field-error").forEach(function (e) { e.textContent = ""; });
      panel.querySelectorAll(".leap-field").forEach(function (w) { w.classList.remove("has-error"); });
      panel.querySelectorAll("[aria-invalid]").forEach(function (el) { el.setAttribute("aria-invalid", "false"); });
      showAlert("");
    }

    function getVal(id) { const el = document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
    function getChecked(id) { const el = document.getElementById(id); return Boolean(el && el.checked); }
    function getRadio(name) { const el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ""; }

    function validateStep(stepIdx) {
      clearStepErrors(stepIdx);
      const errs = [];
      function fail(id, msg) { setFieldError(id, msg); errs.push(id); }

      if (stepIdx === 0) {
        if (getVal("fn").length < 2) fail("fn", "Please enter your first name.");
        if (getVal("ln").length < 2) fail("ln", "Please enter your last name.");
        const cc = getVal("cc") === "custom" ? getVal("cc-custom") : getVal("cc");
        if (!CC_RE.test(cc)) fail(getVal("cc") === "custom" ? "cc-custom" : "cc", "Please choose or enter a valid calling code (e.g. +254).");
        if (!phoneValid(getVal("ph"))) fail("ph", "Please enter a valid phone number (6–15 digits).");
        if (!EMAIL_RE.test(getVal("em"))) fail("em", "Please enter a valid email address.");
        if (!getChecked("c-privacy")) fail("c-privacy", "Please acknowledge the Privacy Notice.");
        if (!getChecked("c-storage")) fail("c-storage", "Please confirm consent to store and process your application.");
        if (!getChecked("c-age")) fail("c-age", "Please confirm that you are 18 years old or over.");
      } else if (stepIdx === 1) {
        if (getVal("q1").length < 10) fail("q1", "Please share a short answer (at least 10 characters).");
        if (getVal("q2").length < 10) fail("q2", "Please share a short answer (at least 10 characters).");
      } else if (stepIdx === 2) {
        if (getVal("q3").length < 10) fail("q3", "Please share a short answer (at least 10 characters).");
      } else if (stepIdx === 3) {
        if (getVal("q4").length < 10) fail("q4", "Please share a short answer (at least 10 characters).");
        if (getVal("q5").length < 10) fail("q5", "Please share a short answer (at least 10 characters).");
        if (getVal("q6").length < 10) fail("q6", "Please share a short answer (at least 10 characters).");
      } else if (stepIdx === 4) {
        if (getVal("rn").length < 2) fail("rn", "Please enter your referee’s full name.");
        if (getVal("rr").length < 2) fail("rr", "Please enter your referee’s role or relationship to you.");
        if (!EMAIL_RE.test(getVal("re"))) fail("re", "Please enter a valid referee email address.");
        const rcc = getVal("rcc") === "custom" ? getVal("rcc-custom") : getVal("rcc");
        if (!CC_RE.test(rcc)) fail(getVal("rcc") === "custom" ? "rcc-custom" : "rcc", "Please choose or enter a valid calling code.");
        if (!phoneValid(getVal("rph"))) fail("rph", "Please enter a valid referee phone number.");
      } else if (stepIdx === 5) {
        if (!PLANS[getRadio("paymentPlan")]) fail("plan-group", "Please choose a payment plan.");
        const method = getRadio("paymentMethod");
        if (!method) fail("method-group", "Please choose a payment method.");
        if (method === "manual_mpesa") {
          const pd = getVal("mpesa-date");
          const code = getVal("mpesa-code").toUpperCase().replace(/\s+/g, "");
          const amt = Number(getVal("mpesa-amount"));
          if (!pd || Number.isNaN(Date.parse(pd))) fail("mpesa-date", "Please enter the payment date.");
          if (!MPESA_RE.test(code)) fail("mpesa-code", "Please enter an M-Pesa confirmation code (6–20 letters/numbers).");
          if (!Number.isFinite(amt) || amt <= 0) fail("mpesa-amount", "Please enter a valid positive amount paid.");
        }
      }

      if (errs.length > 0) {
        showAlert("Please correct the highlighted field" + (errs.length > 1 ? "s" : "") + " before continuing.");
        const focusEl = document.getElementById(errs[0]);
        if (focusEl && typeof focusEl.focus === "function") focusEl.focus();
        return false;
      }
      return true;
    }

    function updateChoiceStyles() {
      form.querySelectorAll(".leap-choice-card").forEach(function (card) {
        const input = card.querySelector('input[type="radio"]');
        card.classList.toggle("is-selected", Boolean(input && input.checked));
      });
    }

    function updateSummary() {
      if (!summaryEl) return;
      const planCode = getRadio("paymentPlan") || "full";
      const plan = PLANS[planCode] || PLANS.full;
      const method = getRadio("paymentMethod") || "pesapal_card";
      const methodLabel = method === "pesapal_mobile_money"
        ? "Pesapal Mobile Money"
        : method === "manual_mpesa"
        ? "Manual M-Pesa Till Report"
        : "Pesapal Card Payment";
      summaryEl.innerHTML =
        '<div class="leap-summary-row"><span>Selected plan</span><strong>' + esc(plan.name) + '</strong></div>' +
        '<div class="leap-summary-row"><span>Payment method</span><strong>' + esc(methodLabel) + '</strong></div>' +
        '<div class="leap-summary-row"><span>Schedule</span><span>' + esc(plan.schedule) + '</span></div>' +
        '<div class="leap-summary-row"><span>Total programme fee</span><span>US$' + plan.total + ' (subject to confirmation)</span></div>' +
        '<div class="leap-summary-row leap-summary-row--total"><span>Amount due now</span><span>US$' + plan.amount + ' ' + esc(plan.currency) + '</span></div>' +
        '<p style="font-size:13px;color:#595959;margin:4px 0 0;line-height:1.45;">Card numbers, CVVs and mobile-money PINs are never collected on this website.' + (state.previewMode ? ' <strong>Preview mode:</strong> submitting simulates checkout inside this browser.' : ' Online payments use Pesapal’s secure hosted checkout.') + '</p>';
      if (mpesaBox) mpesaBox.hidden = method !== "manual_mpesa";
      if (submitBtn) {
        submitBtn.textContent = method === "manual_mpesa"
          ? "Submit Application & Report M-Pesa"
          : (state.previewMode ? "Continue to Simulated Payment" : "Submit Application & Continue to Payment");
      }
      updateChoiceStyles();
    }

    function updateMpesaInstructions() {
      if (!mpesaInstructions) return;
      if (state.config.mpesaConfirmed && state.config.mpesaTillNumber) {
        mpesaInstructions.innerHTML =
          '<strong>Approved M-Pesa Till:</strong> ' + esc(state.config.mpesaTillNumber) + ' — ' + esc(state.config.mpesaTillName) +
          '<br>After completing your payment, enter the exact confirmation details below. Status remains <strong>Reported — Awaiting Verification</strong> until confirmed by the LAN office.';
      } else {
        mpesaInstructions.innerHTML =
          '<strong>Preview mode M-Pesa report:</strong> Use any example date and code (e.g. <code>DEMO12345</code>) to test the reporting flow. Real till instructions appear once confirmed by Lead Africa Network.';
      }
    }

    function showStep(idx, scrollToHeading) {
      state.step = Math.max(0, Math.min(5, idx));
      if (state.step > state.maxVisited) state.maxVisited = state.step;

      panels.forEach(function (el, i) { el.classList.toggle("is-active", i === state.step); });
      pills.forEach(function (el) {
        const s = parseInt(el.dataset.step, 10);
        el.classList.toggle("is-active", s === state.step);
        el.classList.toggle("is-done", s < state.step);
        el.setAttribute("aria-selected", s === state.step ? "true" : "false");
        if (el.getAttribute("role") === "tab") el.setAttribute("aria-current", s === state.step ? "step" : "false");
      });

      if (statusEl) statusEl.textContent = "Step " + (state.step + 1) + " of 6 · " + STEP_NAMES[state.step];
      if (fillEl) fillEl.style.width = (((state.step + 1) / 6) * 100).toFixed(2) + "%";
      if (prevBtn) prevBtn.disabled = state.step === 0;
      if (nextBtn) nextBtn.style.display = state.step === 5 ? "none" : "inline-flex";
      if (submitBtn) submitBtn.style.display = state.step === 5 ? "inline-flex" : "none";
      if (outcomeContainer) outcomeContainer.hidden = true;
      form.hidden = false;

      if (scrollToHeading) {
        const heading = panels[state.step].querySelector("h2");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
          const hdr = document.querySelector(".leap-header");
          const off = (hdr ? hdr.getBoundingClientRect().height : 80) + 20;
          if (window.__leapSmoother && typeof window.__leapSmoother.scrollTo === "function") {
            window.__leapSmoother.scrollTo(Math.max(0, heading.getBoundingClientRect().top + window.__leapSmoother.scrollTop() - off), true);
          } else {
            window.scrollTo({ top: Math.max(0, heading.getBoundingClientRect().top + (window.pageYOffset || 0) - off), behavior: "smooth" });
          }
        }
      }
    }

    function collectPayload() {
      const cc = getVal("cc") === "custom" ? getVal("cc-custom") : getVal("cc");
      const rcc = getVal("rcc") === "custom" ? getVal("rcc-custom") : getVal("rcc");
      return {
        idempotencyKey: state.idempotencyKey,
        firstName: getVal("fn"),
        lastName: getVal("ln"),
        countryCode: cc,
        phoneNumber: getVal("ph"),
        email: getVal("em"),
        privacyAccepted: getChecked("c-privacy"),
        dataProcessingAccepted: getChecked("c-storage"),
        age18Confirmed: getChecked("c-age"),
        privacyNoticeVersion: "v1-draft",
        answers: {
          q1_values: getVal("q1"),
          q2_accomplishments: getVal("q2"),
          q3_hardest_part: getVal("q3"),
          q4_growth_areas: getVal("q4"),
          q5_interest: getVal("q5"),
          q6_outcomes: getVal("q6"),
        },
        referee: { fullName: getVal("rn"), relationshipRole: getVal("rr"), email: getVal("re"), countryCode: rcc, phoneNumber: getVal("rph") },
        paymentPlanCode: getRadio("paymentPlan") || "full",
      };
    }

    function renderOutcome(html) {
      if (!outcomeContainer) return;
      form.hidden = true;
      outcomeContainer.hidden = false;
      outcomeContainer.innerHTML = html;
      const hdr = document.querySelector(".leap-header");
      const off = (hdr ? hdr.getBoundingClientRect().height : 80) + 24;
      if (window.__leapSmoother && typeof window.__leapSmoother.scrollTo === "function") {
        window.__leapSmoother.scrollTo(Math.max(0, outcomeContainer.getBoundingClientRect().top + window.__leapSmoother.scrollTop() - off), true);
      } else {
        outcomeContainer.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function renderPreviewCheckout(app, method, plan) {
      const mLabel = method === "pesapal_mobile_money" ? "Pesapal Mobile Money" : "Pesapal Card";
      const pRef = makeRef("PREVIEW-PAY");
      renderOutcome(
        '<div class="leap-status-card leap-status-card--processing" role="region" aria-label="Simulated Pesapal checkout">' +
          '<div class="leap-status-head">' +
            '<span class="leap-status-icon">' + makeIcon("info") + '</span>' +
            '<h2 class="leap-status-title">Simulated Pesapal Checkout (' + esc(mLabel) + ')</h2>' +
          '</div>' +
          '<p class="leap-status-msg">This preview simulates what applicants experience on Pesapal’s hosted checkout. <strong>No real money is charged.</strong> Choose an outcome below to test every state:</p>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Ref</span><span class="leap-kv-value">' + esc(app.reference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Ref</span><span class="leap-kv-value">' + esc(pRef) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Plan</span><span class="leap-kv-value">' + esc(plan.name) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Amount Due</span><span class="leap-kv-value">US$' + plan.amount + ' ' + esc(plan.currency) + '</span></div>' +
          '</div>' +
          '<div class="leap-btn-row" style="margin-top:8px;">' +
            '<button type="button" class="leap-btn btn _primary" id="sim-success">Simulate Payment Success</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="sim-fail">Simulate Payment Failure</button>' +
            '<button type="button" class="leap-btn btn _white" id="sim-pending">Simulate Pending</button>' +
          '</div>' +
        '</div>'
      );

      document.getElementById("sim-success").addEventListener("click", function () {
        const rcNum = makeRef("PREVIEW-RCP");
        state.previewReceipt = {
          receiptNumber: rcNum,
          applicationReference: app.reference,
          paymentReference: pRef,
          applicantName: app.applicantName,
          planName: plan.name,
          instalmentNumber: plan.code === "instalments" ? 1 : null,
          amount: plan.amount,
          remainingBalance: Math.max(0, plan.total - plan.amount),
          currency: plan.currency,
          paymentMethod: mLabel + " (Simulated Preview)",
          confirmationReference: "SIM-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
          issuedAt: new Date().toISOString(),
          organisation: "Lead Africa Network (LEAP Experience)",
          contactEmail: "leap@lead-africa.com",
          preview: true,
        };
        renderConfirmation({
          app,
          paymentStatus: "verified",
          paymentRef: pRef,
          receiptNumber: rcNum,
          message: "Preview complete: payment simulated as verified. Your application remains subject to review by Lead Africa Network. No real charge occurred.",
        });
      });

      document.getElementById("sim-fail").addEventListener("click", function () {
        renderPaymentFailure({
          appRef: app.reference,
          paymentRef: pRef,
          amount: plan.amount,
          currency: plan.currency,
          reason: "Simulated provider response: Payment declined or timed out.",
          status: "failed",
        });
      });

      document.getElementById("sim-pending").addEventListener("click", function () {
        renderConfirmation({
          app,
          paymentStatus: "pending",
          paymentRef: pRef,
          message: "Preview state: payment is awaiting confirmation from Pesapal. Your application information has been retained and no paid receipt is issued yet.",
        });
      });
    }

    function renderPaymentFailure({ appRef, paymentRef, amount, currency, reason, status }) {
      const tone = status === "cancelled" || status === "verification_unavailable" ? "unavailable" : "failed";
      const heading = status === "cancelled"
        ? "Payment Was Cancelled"
        : status === "verification_unavailable"
        ? "Payment Verification Temporarily Unavailable"
        : "Payment Could Not Be Completed";
      const body = status === "verification_unavailable"
        ? "We could not confirm your payment status with Pesapal right now. Your payment has NOT been marked failed."
        : "Your application information has been retained. You can retry the payment or choose another available payment method.";

      renderOutcome(
        '<div class="leap-status-card leap-status-card--' + tone + '" role="alert">' +
          '<div class="leap-status-head">' +
            '<span class="leap-status-icon">' + makeIcon(tone === "failed" ? "err" : "info") + '</span>' +
            '<h2 class="leap-status-title">' + esc(heading) + '</h2>' +
          '</div>' +
          '<p class="leap-status-msg">' + esc(body) + '</p>' +
          (reason ? '<p class="leap-status-msg" style="font-size:14px;color:#595959;">' + esc(reason) + '</p>' : '') +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Ref</span><span class="leap-kv-value">' + esc(appRef || "—") + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Ref</span><span class="leap-kv-value">' + esc(paymentRef || "—") + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Amount</span><span class="leap-kv-value">' + esc((currency || "USD") + " " + (amount != null ? amount : "—")) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Status</span><span class="leap-kv-value">' + esc(String(status || "failed").replace(/_/g, " ")) + '</span></div>' +
          '</div>' +
          '<div class="leap-btn-row" style="margin-top:8px;">' +
            '<button type="button" class="leap-btn btn _primary" id="leap-retry-payment">Retry Payment</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="leap-change-method">Change Payment Method</button>' +
            '<a href="mailto:leap@lead-africa.com?subject=LEAP%20Payment%20Support" class="leap-btn btn _white">Contact the LEAP Team</a>' +
          '</div>' +
        '</div>'
      );

      document.getElementById("leap-retry-payment").addEventListener("click", function () { initiatePaymentForSavedApp(); });
      document.getElementById("leap-change-method").addEventListener("click", function () { showStep(5, true); });
    }

    function renderConfirmation({ app, paymentStatus, paymentRef, message, receiptNumber }) {
      const tone = paymentStatus === "verified" ? "verified" : (paymentStatus === "reported" || paymentStatus === "pending" ? "pending" : "unavailable");
      const title = paymentStatus === "verified"
        ? "Application Submitted & Payment Verified"
        : paymentStatus === "reported"
        ? "Application Submitted — Payment Reported"
        : "Application Submitted";

      renderOutcome(
        '<div class="leap-status-card leap-status-card--' + tone + '" role="status">' +
          '<div class="leap-status-head">' +
            '<span class="leap-status-icon">' + makeIcon(tone === "verified" ? "ok" : "warn") + '</span>' +
            '<h2 class="leap-status-title">' + esc(title) + '</h2>' +
          '</div>' +
          '<p class="leap-status-msg">' + esc(message || "Lead Africa Network reviews every application separately from payment confirmation.") + '</p>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Reference</span><span class="leap-kv-value">' + esc(app.reference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Applicant</span><span class="leap-kv-value">' + esc(app.applicantName) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Plan</span><span class="leap-kv-value">' + esc(app.paymentPlanName) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Status</span><span class="leap-kv-value">' + esc(app.applicationStatus) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Status</span><span class="leap-kv-value">' + esc(paymentStatus || app.paymentStatus) + '</span></div>' +
            (paymentRef ? '<div class="leap-kv-item"><span class="leap-kv-label">Payment Ref</span><span class="leap-kv-value">' + esc(paymentRef) + '</span></div>' : '') +
          '</div>' +
          '<div class="leap-btn-row" style="margin-top:8px;">' +
            (receiptNumber ? '<button type="button" class="leap-btn btn _primary" id="leap-view-receipt">' + (state.previewMode ? 'View Preview Receipt' : 'View Verified Receipt') + '</button>' : '') +
            '<button type="button" class="leap-btn btn _outline-dark" id="leap-back-to-payment">Return to Payment Options</button>' +
            '<a href="programme.html" class="leap-btn btn _white">Explore Programme</a>' +
          '</div>' +
        '</div>'
      );

      const rcBtn = document.getElementById("leap-view-receipt");
      if (rcBtn && receiptNumber) rcBtn.addEventListener("click", function () { loadAndRenderReceipt(receiptNumber); });
      const backPay = document.getElementById("leap-back-to-payment");
      if (backPay) backPay.addEventListener("click", function () { showStep(5, true); });
    }

    function renderReceiptHtml(receipt) {
      const badge = receipt.preview ? "Preview Receipt (Simulated)" : "Payment Verified";
      renderOutcome(
        '<article class="leap-receipt-card">' +
          '<div class="leap-receipt-head">' +
            '<div class="leap-brand leap-brand--plain">' +
              '<img class="leap-brand__leap" src="assets/leap/branding/official-leap-wordmark.png" alt="LEAP">' +
              '<span class="leap-brand__divider" aria-hidden="true"></span>' +
              '<img class="leap-brand__lan" src="assets/leap/branding/official-lan-emblem.png" alt="Lead Africa Network">' +
            '</div>' +
            '<span class="leap-receipt-badge">' + esc(badge) + '</span>' +
          '</div>' +
          '<div><h2 style="margin:0 0 4px;font-size:26px;font-weight:500;">' + (receipt.preview ? 'Preview Payment Receipt — No Real Charge' : 'Official Payment Receipt') + '</h2><p style="margin:0;color:#595959;font-size:14.5px;">' + esc(receipt.organisation) + ' &middot; ' + esc(receipt.contactEmail) + '</p></div>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Receipt Number</span><span class="leap-kv-value">' + esc(receipt.receiptNumber) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Reference</span><span class="leap-kv-value">' + esc(receipt.applicationReference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Applicant</span><span class="leap-kv-value">' + esc(receipt.applicantName) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Issued Date</span><span class="leap-kv-value">' + esc(new Date(receipt.issuedAt).toLocaleDateString()) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Plan</span><span class="leap-kv-value">' + esc(receipt.planName) + (receipt.instalmentNumber ? ' (Instalment ' + receipt.instalmentNumber + ' of 3)' : '') + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Amount</span><span class="leap-kv-value">' + esc(receipt.currency + " " + receipt.amount) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Remaining Balance</span><span class="leap-kv-value">' + esc(receipt.currency + " " + receipt.remainingBalance) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Method</span><span class="leap-kv-value">' + esc(receipt.paymentMethod) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Confirmation Ref</span><span class="leap-kv-value">' + esc(receipt.confirmationReference) + '</span></div>' +
          '</div>' +
          '<div class="leap-btn-row leap-no-print" style="margin-top:0;">' +
            '<button type="button" class="leap-btn btn _primary" onclick="window.print()">Print / Save as PDF</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="leap-restart-demo">Start Over</button>' +
          '</div>' +
        '</article>'
      );
      const restart = document.getElementById("leap-restart-demo");
      if (restart) restart.addEventListener("click", function () { state.submittedApp = null; state.previewReceipt = null; showStep(0, true); });
    }

    async function loadAndRenderReceipt(receiptNumber) {
      if (state.previewMode && state.previewReceipt) {
        renderReceiptHtml(state.previewReceipt);
        return;
      }
      const res = await fetch("/api/receipts/" + encodeURIComponent(receiptNumber), {
        headers: state.accessToken ? { Authorization: "Bearer " + state.accessToken } : {},
      });
      if (!res.ok) { showAlert("Verified receipt could not be retrieved."); return; }
      const { receipt } = await res.json();
      renderReceiptHtml(receipt);
    }

    async function verifyCallbackTransaction(orderTrackingId, paymentRef) {
      renderOutcome('<div class="leap-status-card leap-status-card--processing"><div class="leap-status-head"><span class="leap-spinner"></span><h2 class="leap-status-title">Verifying Your Payment…</h2></div></div>');
      try {
        const res = await fetch('/api/payments/pesapal/callback?OrderTrackingId=' + encodeURIComponent(orderTrackingId) + (paymentRef ? '&OrderMerchantReference=' + encodeURIComponent(paymentRef) : ''));
        const json = await res.json();
        if (json.status === "verified") {
          renderConfirmation({ app: { reference: json.paymentReference || "—", applicantName: "Applicant", paymentPlanName: "LEAP Experience", applicationStatus: "submitted", paymentStatus: "verified" }, paymentStatus: "verified", paymentRef: json.paymentReference, receiptNumber: json.receiptNumber, message: "Your payment has been verified directly with Pesapal." });
        } else {
          renderPaymentFailure({ appRef: "—", paymentRef: json.paymentReference || paymentRef, amount: null, currency: "USD", reason: json.message || "", status: json.status || "verification_unavailable" });
        }
      } catch {
        renderPaymentFailure({ appRef: "—", paymentRef, amount: null, currency: "USD", reason: "Network error while checking status.", status: "verification_unavailable" });
      }
    }

    async function initiatePaymentForSavedApp() {
      const method = getRadio("paymentMethod") || "pesapal_card";
      const planCode = getRadio("paymentPlan") || "full";
      const plan = PLANS[planCode];
      const app = state.submittedApp;
      if (!app) return;

      if (state.previewMode) {
        if (method === "manual_mpesa") {
          renderConfirmation({
            app,
            paymentStatus: "reported",
            paymentRef: makeRef("PREVIEW-MPESA"),
            message: "Preview complete: M-Pesa payment report recorded as Reported — Awaiting Verification. No paid receipt is issued until verified by the LAN office.",
          });
        } else {
          renderPreviewCheckout(app, method, plan);
        }
        return;
      }

      if (method === "manual_mpesa") {
        const res = await fetch("/api/payments/report-mpesa", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + (state.accessToken || "") },
          body: JSON.stringify({ applicationReference: app.reference, paidDate: getVal("mpesa-date"), confirmationCode: getVal("mpesa-code"), amount: getVal("mpesa-amount"), currency: getVal("mpesa-currency") || "KES", accessToken: state.accessToken }),
        });
        const json = await res.json();
        if (!res.ok) { showAlert(json.error || "Could not submit your M-Pesa report."); return; }
        renderConfirmation({ app, paymentStatus: "reported", paymentRef: json.paymentReference, message: "Your M-Pesa payment report has been recorded as Reported — Awaiting Verification." });
        return;
      }

      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (state.accessToken || "") },
        body: JSON.stringify({ applicationReference: app.reference, method, planCode, accessToken: state.accessToken }),
      });
      const json = await res.json();
      if (res.status === 503 && json.code === "PESAPAL_UNCONFIGURED") {
        renderPreviewCheckout(app, method, plan);
        return;
      }
      if (!res.ok) {
        renderPaymentFailure({ appRef: app.reference, paymentRef: json.paymentReference || null, amount: plan.amount, currency: plan.currency, reason: json.error || "Unable to reach Pesapal checkout.", status: "failed" });
        return;
      }
      if (json.redirectUrl) window.location.href = json.redirectUrl;
    }

    async function handleSubmit() {
      for (let i = 0; i <= 5; i += 1) {
        if (!validateStep(i)) { showStep(i, true); return; }
      }
      if (state.busy) return;
      state.busy = true;
      const origLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="leap-spinner" aria-hidden="true"></span> Processing…';

      try {
        if (state.previewMode) {
          const payload = collectPayload();
          const plan = PLANS[payload.paymentPlanCode];
          if (!state.submittedApp) {
            state.submittedApp = {
              reference: makeRef("PREVIEW-APP"),
              applicantName: (payload.firstName + " " + payload.lastName).trim(),
              paymentPlanCode: plan.code,
              paymentPlanName: plan.name,
              applicationStatus: "submitted (preview)",
              paymentStatus: "not_started",
            };
          }
          await initiatePaymentForSavedApp();
          return;
        }

        if (!state.submittedApp) {
          const res = await fetch("/api/applications", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(collectPayload()),
          });
          const json = await res.json();
          if (res.status === 400 && json.fieldErrors) { showAlert(json.error || "Please review the highlighted fields."); return; }
          if (!res.ok) {
            // Gracefully fall back to preview mode if backend is unconfigured
            if (res.status === 503) {
              activatePreviewUI();
              await handleSubmit();
              return;
            }
            showAlert(json.error || "Unable to submit application.");
            return;
          }
          state.submittedApp = json.application;
          if (json.accessToken) state.accessToken = json.accessToken;
        }
        await initiatePaymentForSavedApp();
      } catch {
        activatePreviewUI();
        const payload = collectPayload();
        const plan = PLANS[payload.paymentPlanCode];
        state.submittedApp = {
          reference: makeRef("PREVIEW-APP"),
          applicantName: (payload.firstName + " " + payload.lastName).trim(),
          paymentPlanCode: plan.code,
          paymentPlanName: plan.name,
          applicationStatus: "submitted (preview)",
          paymentStatus: "not_started",
        };
        await initiatePaymentForSavedApp();
      } finally {
        state.busy = false;
        submitBtn.disabled = false;
        submitBtn.textContent = origLabel;
      }
    }

    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        const target = parseInt(p.dataset.step, 10);
        if (target <= state.step || target <= state.maxVisited) showStep(target, true);
        else if (validateStep(state.step) && target === state.step + 1) showStep(target, true);
        else showAlert("Please complete the current step before skipping ahead.");
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", function () { showStep(state.step - 1, true); });
    if (nextBtn) nextBtn.addEventListener("click", function () { if (validateStep(state.step)) showStep(state.step + 1, true); });
    if (submitBtn) submitBtn.addEventListener("click", handleSubmit);

    form.querySelectorAll('input[name="paymentPlan"], input[name="paymentMethod"]').forEach(function (r) {
      r.addEventListener("change", updateSummary);
    });
    [["cc", "cc-custom-wrap"], ["rcc", "rcc-custom-wrap"]].forEach(function (pair) {
      const sel = document.getElementById(pair[0]);
      const wrap = document.getElementById(pair[1]);
      if (sel && wrap) sel.addEventListener("change", function () { wrap.hidden = sel.value !== "custom"; });
    });

    if (demoFillBtn) {
      demoFillBtn.addEventListener("click", function () {
        const set = function (id, v) { const e = document.getElementById(id); if (e) e.value = v; };
        const chk = function (id) { const e = document.getElementById(id); if (e) e.checked = true; };
        set("fn", "Demo");
        set("ln", "Applicant");
        set("cc", "+254");
        set("ph", "700000000");
        set("em", "demo.applicant@example.test");
        chk("c-privacy"); chk("c-storage"); chk("c-age");
        set("q1", "Integrity, humility, and consistent accountability to the people I serve.");
        set("q2", "Supporting a local leadership reading group and mentoring emerging volunteers.");
        set("q3", "Balancing competing responsibilities while investing adequate time in developing others.");
        set("q4", "Self-awareness, listening skills, and structured personal planning.");
        set("q5", "I want guided reading, peer accountability, and practical leadership habits.");
        set("q6", "A clearer personal development plan and stronger mentoring relationships.");
        set("rn", "Demo Referee");
        set("rr", "Mentor");
        set("re", "demo.referee@example.test");
        set("rcc", "+254");
        set("rph", "711000000");
        set("mpesa-date", new Date().toISOString().slice(0, 10));
        set("mpesa-code", "DEMO12345");
        set("mpesa-amount", "120");
        clearStepErrors(state.step);
        state.maxVisited = 5;
        showAlert("");
      });
    }

    updateSummary();
    showStep(0, false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ==========================================================================
   LEAP Experience V2 — 6-Step Horizontal Registration Controller
   - Strictly separates Production mode from explicit Demo mode (LEAP_MODE).
   - Never silently falls back to fake/demo success on API errors.
   - Zero custom calling-code inputs; single international Country Code select.
   - Exact client sample actions:
       1) Fill with sample answers (Amara Okafor, yesterday's date, M-Pesa)
       2) Sample: a Pesapal payment fails (navigates to Step 6 failure card)
   - Two principal payment methods:
       1) Pay Online Through Pesapal (Card / Mobile money sub-options)
       2) Record an M-Pesa Till Payment (How to pay card + Copy till number)
   - Exact Application Received screen keeping all 6 steps marked complete,
     3 separate status cards, submission metadata, What Happens Next,
     consent record, and separate printable acknowledgement vs demo receipt.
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
    full: { code: "full", name: "Pay in Full", amount: 120, total: 120, currency: "USD", dueLabel: "US$120 in full", schedule: "One payment now of US$120.", conditions: "If you pay in full and complete the programme, you keep access to the readings for life." },
    instalments: { code: "instalments", name: "Pay in 3 Instalments", amount: 50, total: 150, currency: "USD", dueLabel: "US$50 (instalment 1 of 3)", schedule: "US$150 in total: first US$50 now, next two before Modules 2 and 3 start.", conditions: "First instalment at application; second before Module 2; third before Module 3." },
  };

  // Sample M-Pesa fixture from client prototype — strictly Demo Mode ONLY, non-payable!
  const DEMO_MPESA = {
    tillNumber: "5727883",
    displayName: "BOOKS ON DEMAND - AFRICA",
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
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function phoneValid(val) {
    const digits = String(val || "").replace(/\D/g, "");
    return digits.length >= 6 && digits.length <= 15;
  }

  function parseAmount(raw) {
    const cleaned = String(raw || "").replace(/,/g, "").trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }

  function formatTodayLocal() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function formatYesterdayLocal() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  const CHECK_SVG = '<span class="leap-hstep__check" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg></span>';

  /* Zero-dependency minimal valid PDF-1.4 generator (A4, LEAP branded header,
     generous margins, unmistakable demonstration banner). Works offline/static. */
  function pdfEsc(str) {
    return String(str == null ? "" : str)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u00B7/g, "|")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  function wrapPdfText(text, maxChars) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    words.forEach(function (w) {
      if ((cur + (cur ? " " : "") + w).length <= maxChars) {
        cur = cur ? cur + " " + w : w;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [""];
  }

  function buildDemoPdfBytes(opts) {
    const W = 595; // A4 width pt
    const H = 842; // A4 height pt
    const M = 48;  // margin pt
    const cmds = [];

    // Header band (LEAP dark + orange accent bar)
    cmds.push("0.047 0.047 0.047 rg");
    cmds.push("0 " + (H - 86) + " " + W + " 86 re f");
    cmds.push("0.957 0.290 0.153 rg");
    cmds.push("0 " + (H - 92) + " " + W + " 6 re f");

    // Brand text in header
    cmds.push("1 1 1 rg");
    cmds.push("BT /F2 20 Tf " + M + " " + (H - 42) + " Td (" + pdfEsc("LEAP Experience") + ") Tj ET");
    cmds.push("0.85 0.85 0.85 rg");
    cmds.push("BT /F1 10 Tf " + M + " " + (H - 60) + " Td (" + pdfEsc("Leadership Enrichment Accelerated Program  |  Lead Africa Network") + ") Tj ET");

    // Demonstration watermark banner
    let y = H - 134;
    cmds.push("1.000 0.961 0.902 rg 0.910 0.780 0.557 RG 0.8 w");
    cmds.push(M + " " + y + " " + (W - M * 2) + " 28 re B");
    cmds.push("0.420 0.255 0.000 rg");
    cmds.push("BT /F2 9.5 Tf " + (M + 12) + " " + (y + 10) + " Td (" + pdfEsc(opts.banner || "DEMONSTRATION DOCUMENT - NOT PROOF OF PAYMENT") + ") Tj ET");

    // Document title & subtitle
    y -= 34;
    cmds.push("0.047 0.047 0.047 rg");
    cmds.push("BT /F2 18 Tf " + M + " " + y + " Td (" + pdfEsc(opts.title || "LEAP Document") + ") Tj ET");
    y -= 18;
    if (opts.subtitle) {
      cmds.push("0.349 0.349 0.349 rg");
      wrapPdfText(opts.subtitle, 82).forEach(function (line) {
        cmds.push("BT /F1 10 Tf " + M + " " + y + " Td (" + pdfEsc(line) + ") Tj ET");
        y -= 14;
      });
      y -= 6;
    }

    // Key-value table
    const rows = Array.isArray(opts.rows) ? opts.rows : [];
    const colLabelX = M + 12;
    const colValX = M + 190;
    rows.forEach(function (row, idx) {
      const valLines = wrapPdfText(row.value || "-", 50);
      const rowH = Math.max(26, valLines.length * 14 + 12);
      if (idx % 2 === 0) {
        cmds.push("0.973 0.969 0.953 rg");
        cmds.push(M + " " + (y - rowH) + " " + (W - M * 2) + " " + rowH + " re f");
      }
      cmds.push("0.882 0.882 0.867 RG 0.5 w");
      cmds.push(M + " " + (y - rowH) + " " + (W - M * 2) + " " + rowH + " re S");

      cmds.push("0.349 0.349 0.349 rg");
      cmds.push("BT /F2 9 Tf " + colLabelX + " " + (y - 17) + " Td (" + pdfEsc(String(row.label || "").toUpperCase()) + ") Tj ET");

      cmds.push("0.047 0.047 0.047 rg");
      valLines.forEach(function (vl, li) {
        cmds.push("BT /F1 10.5 Tf " + colValX + " " + (y - 17 - li * 14) + " Td (" + pdfEsc(vl) + ") Tj ET");
      });
      y -= rowH;
    });

    // Notes block
    if (opts.note) {
      y -= 26;
      cmds.push("0.28 0.28 0.28 rg");
      wrapPdfText(opts.note, 82).forEach(function (line) {
        if (y < 84) return;
        cmds.push("BT /F1 9.5 Tf " + M + " " + y + " Td (" + pdfEsc(line) + ") Tj ET");
        y -= 13;
      });
    }

    // Footer rule & line
    cmds.push("0.882 0.882 0.867 RG 0.6 w");
    cmds.push(M + " 56 m " + (W - M) + " 56 l S");
    cmds.push("0.349 0.349 0.349 rg");
    cmds.push("BT /F1 8.5 Tf " + M + " 40 Td (" + pdfEsc("Lead Africa Network  |  leap@lead-africa.com  |  Generated locally for client demonstration preview") + ") Tj ET");

    const stream = cmds.join("\n");
    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj",
      "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj",
      "6 0 obj << /Length " + stream.length + " >> stream\n" + stream + "\nendstream endobj",
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach(function (obj) {
      offsets.push(pdf.length);
      pdf += obj + "\n";
    });
    const xrefPos = pdf.length;
    pdf += "xref\n0 " + (objects.length + 1) + "\n";
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i += 1) {
      pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }
    pdf += "trailer << /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF";
    return pdf;
  }

  function triggerPdfDownload(filename, opts) {
    const pdfStr = buildDemoPdfBytes(opts);
    const bytes = new Uint8Array(pdfStr.length);
    for (let i = 0; i < pdfStr.length; i += 1) bytes[i] = pdfStr.charCodeAt(i) & 0xff;
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return pdfStr;
  }

  // Expose pure builder for automated verification (non-sensitive helper only)
  window.LEAP_DEMO_PDF = { build: buildDemoPdfBytes };

  function formatLocalTimestamp(dateObj) {
    const d = dateObj || new Date();
    try {
      const dateStr = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      const timeStr = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      return dateStr + " · " + timeStr + " your time";
    } catch {
      return d.toISOString();
    }
  }

  function makeRef(prefix) {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return prefix + "-" + d + "-" + Math.random().toString(16).slice(2, 6).toUpperCase();
  }

  function genIdem() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return "leap-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  function dispatchFieldEvents(el) {
    if (!el) return;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function init() {
    const form = document.getElementById("leap-apply-form");
    if (!form || form.dataset.leapInit === "1") return;
    form.dataset.leapInit = "1";

    const panels = Array.from(form.querySelectorAll(".leap-step-panel"));
    const pills = Array.from(document.querySelectorAll(".leap-hstep[data-step]"));
    const statusEl = document.getElementById("leap-step-status");
    const countsEl = document.getElementById("leap-step-counts");
    const pctEl = document.getElementById("leap-step-pct");
    const trackEl = document.getElementById("leap-progress-track");
    const fillEl = document.getElementById("leap-progress-fill");
    const prevBtn = document.getElementById("leap-prev-step");
    const nextBtn = document.getElementById("leap-next-step");
    const submitBtn = document.getElementById("leap-submit-pay");
    const alertEl = document.getElementById("leap-form-alert");
    const noticeEl = document.getElementById("leap-env-notice");
    const demoBar = document.getElementById("leap-demo-bar");
    const demoFillBtn = document.getElementById("leap-demo-fill-btn");
    const demoFailBtn = document.getElementById("leap-demo-fail-btn");
    const summaryEl = document.getElementById("leap-payment-summary");
    const pesapalBox = document.getElementById("leap-pesapal-box");
    const pesapalInlineFail = document.getElementById("leap-pesapal-inline-fail");
    const mpesaBox = document.getElementById("leap-mpesa-box");
    const mpesaDueEl = document.getElementById("leap-mpesa-due");
    const mpesaTillEl = document.getElementById("leap-mpesa-till");
    const mpesaNameEl = document.getElementById("leap-mpesa-name");
    const mpesaBannerEl = document.getElementById("leap-mpesa-banner");
    const mpesaFixtureTag = document.getElementById("leap-mpesa-fixture-tag");
    const copyTillBtn = document.getElementById("leap-copy-till-btn");
    const outcomeContainer = document.getElementById("leap-outcome-view");

    const state = {
      step: 0,
      maxVisited: 0,
      demoMode: false,
      completed: false,
      completedSteps: new Set(),
      consentAt: null,
      config: { demoMode: false, databaseConfigured: false, pesapalConfigured: false, mpesaConfirmed: false },
      idempotencyKey: genIdem(),
      submittedApp: null,
      accessToken: null,
      previewReceipt: null,
      activeTillValue: "",
      busy: false,
    };

    const mpesaDateEl = document.getElementById("mpesa-date");
    if (mpesaDateEl) mpesaDateEl.setAttribute("max", formatTodayLocal());

    const modePromise = window.LEAP_MODE ? window.LEAP_MODE.getConfig() : Promise.resolve({ demoMode: false, databaseConfigured: false });
    modePromise.then(function (cfg) {
      state.config = cfg;
      state.demoMode = Boolean(cfg.demoMode);
      if (demoBar) demoBar.hidden = !state.demoMode;
      if (noticeEl) {
        if (state.demoMode) {
          noticeEl.hidden = true;
        } else if (!cfg.databaseConfigured) {
          noticeEl.hidden = false;
          noticeEl.innerHTML = '<strong>Online applications are not currently open.</strong> You can review the six application steps below. For assistance, email <a href="mailto:leap@lead-africa.com">leap@lead-africa.com</a>.';
        } else {
          noticeEl.hidden = true;
        }
      }
      updateMpesaCard();
      updateSummary();
    });

    // Pesapal return callback handling (?OrderTrackingId=...)
    const params = new URLSearchParams(window.location.search);
    const cbTracking = params.get("OrderTrackingId") || params.get("orderTrackingId");
    const cbPaymentRef = params.get("OrderMerchantReference") || params.get("paymentRef");
    if (cbTracking) {
      verifyCallbackTransaction(cbTracking, cbPaymentRef);
    }

    function showAlert(msg) {
      if (!alertEl) return;
      alertEl.hidden = !msg;
      alertEl.textContent = msg || "";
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

    function setRadio(name, val) {
      const el = form.querySelector('input[name="' + name + '"][value="' + val + '"]');
      if (el) {
        el.checked = true;
        dispatchFieldEvents(el);
      }
    }

    function effectivePaymentMethod() {
      const m = getRadio("paymentMethod") || "pesapal";
      if (m === "manual_mpesa") return "manual_mpesa";
      return getRadio("pesapalChannel") || "pesapal_card";
    }

    function scrollToElement(el) {
      if (!el) return;
      const hdr = document.querySelector(".leap-header");
      const off = (hdr ? hdr.getBoundingClientRect().height : 80) + 20;
      if (window.__leapSmoother && typeof window.__leapSmoother.scrollTo === "function") {
        window.__leapSmoother.scrollTo(el, true, "top " + Math.round(off) + "px");
      } else {
        window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + (window.pageYOffset || 0) - off), behavior: "smooth" });
      }
    }

    function isStepValid(stepIdx) {
      if (stepIdx === 0) {
        return (
          getVal("fn").length >= 2 &&
          getVal("ln").length >= 2 &&
          CC_RE.test(getVal("cc")) &&
          phoneValid(getVal("ph")) &&
          EMAIL_RE.test(getVal("em")) &&
          getChecked("c-privacy") &&
          getChecked("c-storage") &&
          getChecked("c-age")
        );
      }
      if (stepIdx === 1) {
        return getVal("q1").length >= 10 && getVal("q2").length >= 10;
      }
      if (stepIdx === 2) {
        return getVal("q3").length >= 10;
      }
      if (stepIdx === 3) {
        return getVal("q4").length >= 10 && getVal("q5").length >= 10 && getVal("q6").length >= 10;
      }
      if (stepIdx === 4) {
        return (
          getVal("rn").length >= 2 &&
          getVal("rr").length >= 2 &&
          EMAIL_RE.test(getVal("re")) &&
          CC_RE.test(getVal("rcc")) &&
          phoneValid(getVal("rph"))
        );
      }
      if (stepIdx === 5) {
        if (!PLANS[getRadio("paymentPlan")]) return false;
        const method = getRadio("paymentMethod");
        if (!method) return false;
        if (method === "manual_mpesa") {
          const pd = getVal("mpesa-date");
          const code = getVal("mpesa-code").toUpperCase().replace(/\s+/g, "");
          const amt = parseAmount(getVal("mpesa-amount"));
          const cur = getVal("mpesa-currency");
          const today = formatTodayLocal();
          return Boolean(
            pd && !Number.isNaN(Date.parse(pd)) && pd <= today &&
            MPESA_RE.test(code) &&
            Number.isFinite(amt) && amt > 0 &&
            cur
          );
        }
        return Boolean(getRadio("pesapalChannel"));
      }
      return false;
    }

    function recalculateProgress() {
      const doneSet = new Set();
      for (let i = 0; i <= 4; i += 1) {
        if (isStepValid(i)) doneSet.add(i);
      }
      // Step 6 (Payment & Submit) only counts as completed AFTER submission,
      // so progress NEVER reaches 100% before successful application submission.
      if (state.completed) doneSet.add(5);
      state.completedSteps = doneSet;
      const doneCount = state.completed ? 6 : doneSet.size;
      const remainingCount = 6 - doneCount;
      const pct = Math.round((doneCount / 6) * 100);
      const paymentReady = !state.completed && state.maxVisited >= 5 && isStepValid(5) && doneSet.size === 5;

      if (fillEl) fillEl.style.width = pct + "%";
      if (trackEl) trackEl.setAttribute("aria-valuenow", String(pct));
      if (statusEl) {
        if (state.completed) {
          statusEl.innerHTML = "<strong>Application received</strong> &middot; All 6 steps completed";
        } else if (paymentReady) {
          statusEl.innerHTML = "<strong>Step 6 of 6</strong> &middot; Payment &mdash; Ready to submit";
        } else {
          statusEl.innerHTML = "<strong>Step " + (state.step + 1) + " of 6</strong> &middot; " + esc(STEP_NAMES[state.step]);
        }
      }
      if (countsEl) {
        countsEl.textContent = doneCount + " completed · " + remainingCount + " remaining";
      }
      if (pctEl) {
        pctEl.textContent = pct + "% complete";
        pctEl.classList.toggle("is-complete", state.completed && pct === 100);
      }

      pills.forEach(function (el) {
        const s = parseInt(el.dataset.step, 10);
        const isDone = state.completed || doneSet.has(s);
        const isActive = !state.completed && s === state.step;
        el.classList.toggle("is-active", isActive);
        el.classList.toggle("is-done", isDone && !isActive);
        el.setAttribute("aria-selected", isActive ? "true" : "false");
        const baseLabel = (s + 1) + ". " + STEP_NAMES[s];
        el.innerHTML = (isDone ? CHECK_SVG : "") + "<span>" + esc(baseLabel) + "</span>";
        el.setAttribute(
          "aria-label",
          baseLabel + (isActive ? ", current step" : "") + (isDone ? ", completed" : ", remaining")
        );
      });
    }

    function validateStep(stepIdx) {
      clearStepErrors(stepIdx);
      const errs = [];
      function fail(id, msg) { setFieldError(id, msg); errs.push(id); }

      if (stepIdx === 0) {
        if (getVal("fn").length < 2) fail("fn", "Please enter your first name.");
        if (getVal("ln").length < 2) fail("ln", "Please enter your last name.");
        if (!CC_RE.test(getVal("cc"))) fail("cc", "Please choose a country code.");
        if (!phoneValid(getVal("ph"))) fail("ph", "Please enter a valid phone number (6–15 digits).");
        if (!EMAIL_RE.test(getVal("em"))) fail("em", "Please enter a valid email address.");
        if (!getChecked("c-privacy")) fail("c-privacy", "Please acknowledge the Privacy Notice.");
        if (!getChecked("c-storage")) fail("c-storage", "Please confirm consent to store and process your application.");
        if (!getChecked("c-age")) fail("c-age", "Please confirm that you are 18 or over.");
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
        if (!CC_RE.test(getVal("rcc"))) fail("rcc", "Please choose a country code.");
        if (!phoneValid(getVal("rph"))) fail("rph", "Please enter a valid referee phone number (6–15 digits).");
      } else if (stepIdx === 5) {
        if (!PLANS[getRadio("paymentPlan")]) fail("plan-group", "Please choose a payment plan.");
        const method = getRadio("paymentMethod");
        if (!method) fail("method-group", "Please choose how you will pay.");
        if (method === "manual_mpesa") {
          const pd = getVal("mpesa-date");
          const code = getVal("mpesa-code").toUpperCase().replace(/\s+/g, "");
          const amt = parseAmount(getVal("mpesa-amount"));
          const cur = getVal("mpesa-currency");
          const today = formatTodayLocal();
          if (!pd || Number.isNaN(Date.parse(pd))) fail("mpesa-date", "Please enter the date you paid.");
          else if (pd > today) fail("mpesa-date", "Payment date cannot be in the future.");
          if (!MPESA_RE.test(code)) fail("mpesa-code", "Please enter a valid confirmation code (6–20 letters/numbers).");
          if (!Number.isFinite(amt) || amt <= 0) fail("mpesa-amount", "Please enter a valid positive amount.");
          if (!cur) fail("mpesa-currency", "Please choose a currency.");
        }
      }

      recalculateProgress();

      if (errs.length > 0) {
        showAlert("Please correct the highlighted field" + (errs.length > 1 ? "s" : "") + " before continuing.");
        const el = document.getElementById(errs[0]);
        if (el && typeof el.focus === "function") el.focus();
        return false;
      }
      return true;
    }

    function updateChoiceStyles() {
      form.querySelectorAll(".leap-choice-card").forEach(function (card) {
        const input = card.querySelector('input[type="radio"]');
        card.classList.toggle("is-selected", Boolean(input && input.checked));
      });
      form.querySelectorAll(".leap-pesapal-pill").forEach(function (pill) {
        const input = pill.querySelector('input[type="radio"]');
        pill.classList.toggle("is-selected", Boolean(input && input.checked));
      });
    }

    function updateMpesaCard() {
      const plan = PLANS[getRadio("paymentPlan") || "full"] || PLANS.full;
      if (mpesaDueEl) mpesaDueEl.textContent = plan.dueLabel;

      if (state.config.mpesaConfirmed && state.config.mpesaTillNumber) {
        state.activeTillValue = state.config.mpesaTillNumber;
        if (mpesaFixtureTag) mpesaFixtureTag.hidden = true;
        if (mpesaBannerEl) mpesaBannerEl.textContent = "LIPA NA MPESA TILL NO. " + state.config.mpesaTillNumber + " - " + (state.config.mpesaTillName || "Lead Africa Network");
        if (mpesaTillEl) mpesaTillEl.textContent = state.config.mpesaTillNumber;
        if (mpesaNameEl) mpesaNameEl.textContent = state.config.mpesaTillName || "Lead Africa Network";
        if (copyTillBtn) copyTillBtn.hidden = false;
      } else if (state.demoMode) {
        state.activeTillValue = DEMO_MPESA.tillNumber;
        if (mpesaFixtureTag) {
          mpesaFixtureTag.hidden = false;
          mpesaFixtureTag.textContent = "Unconfirmed prototype till details — do not transfer money";
        }
        if (mpesaBannerEl) mpesaBannerEl.textContent = "LIPA NA MPESA TILL NO. " + DEMO_MPESA.tillNumber + " - " + DEMO_MPESA.displayName + " (Unconfirmed — awaiting LAN confirmation)";
        if (mpesaTillEl) mpesaTillEl.textContent = DEMO_MPESA.tillNumber + " (unconfirmed)";
        if (mpesaNameEl) mpesaNameEl.textContent = DEMO_MPESA.displayName;
        if (copyTillBtn) copyTillBtn.hidden = false;
      } else {
        state.activeTillValue = "";
        if (mpesaFixtureTag) mpesaFixtureTag.hidden = true;
        if (mpesaBannerEl) mpesaBannerEl.textContent = "Till details pending confirmation — email leap@lead-africa.com before transferring any funds.";
        if (mpesaTillEl) mpesaTillEl.textContent = "Pending confirmation";
        if (mpesaNameEl) mpesaNameEl.textContent = "Pending confirmation";
        if (copyTillBtn) copyTillBtn.hidden = true;
      }
    }

    function updateSummary() {
      const planCode = getRadio("paymentPlan") || "full";
      const plan = PLANS[planCode] || PLANS.full;
      const method = getRadio("paymentMethod") || "pesapal";
      const channel = getRadio("pesapalChannel") || "pesapal_card";
      const methodLabel = method === "manual_mpesa"
        ? "Record an M-Pesa Till Payment"
        : "Pay Online Through Pesapal (" + (channel === "pesapal_mobile_money" ? "Mobile money" : "Card") + ")";

      if (pesapalBox) pesapalBox.hidden = method !== "pesapal";
      if (mpesaBox) mpesaBox.hidden = method !== "manual_mpesa";
      updateMpesaCard();

      if (summaryEl) {
        if (method === "pesapal") {
          summaryEl.innerHTML =
            '<div class="leap-summary-row"><span>Selected plan</span><strong>' + esc(plan.name) + '</strong></div>' +
            '<div class="leap-summary-row"><span>Payment method</span><strong>' + esc(methodLabel) + '</strong></div>' +
            '<div class="leap-summary-row"><span>Pesapal’s transaction fee</span><span>Added at checkout</span></div>' +
            '<div class="leap-summary-row"><span>Currency at checkout</span><span>Shown in your local currency</span></div>' +
            '<div class="leap-summary-row leap-summary-row--total"><span>Amount due now</span><span>' + esc(plan.dueLabel) + '</span></div>';
        } else {
          const cur = getVal("mpesa-currency") || "KES";
          const amt = getVal("mpesa-amount");
          summaryEl.innerHTML =
            '<div class="leap-summary-row"><span>Selected plan</span><strong>' + esc(plan.name) + '</strong></div>' +
            '<div class="leap-summary-row"><span>Payment method</span><strong>' + esc(methodLabel) + '</strong></div>' +
            '<div class="leap-summary-row"><span>Reported amount</span><span>' + esc(amt ? amt + " " + cur : "Enter amount paid above") + '</span></div>' +
            '<div class="leap-summary-row"><span>Verification status</span><span>Unverified until LAN checks till statement</span></div>' +
            '<div class="leap-summary-row leap-summary-row--total"><span>Programme amount due now</span><span>' + esc(plan.dueLabel) + '</span></div>';
        }
      }

      if (submitBtn) {
        if (method === "manual_mpesa") {
          submitBtn.textContent = "Send Application";
        } else {
          submitBtn.textContent = state.demoMode ? "Continue to Pesapal (Demo)" : "Continue to Pesapal";
        }
      }
      updateChoiceStyles();
    }

    function markAllStepsComplete() {
      state.completed = true;
      recalculateProgress();
    }

    function showStep(idx, shouldScroll) {
      state.completed = false;
      state.step = Math.max(0, Math.min(5, idx));
      if (state.step > state.maxVisited) state.maxVisited = state.step;

      panels.forEach(function (el, i) { el.classList.toggle("is-active", i === state.step); });
      recalculateProgress();
      if (prevBtn) prevBtn.disabled = state.step === 0;
      if (nextBtn) nextBtn.style.display = state.step === 5 ? "none" : "inline-flex";
      if (submitBtn) submitBtn.style.display = state.step === 5 ? "inline-flex" : "none";
      if (outcomeContainer) outcomeContainer.hidden = true;
      form.hidden = false;

      if (shouldScroll) {
        const h = panels[state.step].querySelector("h2");
        if (h) {
          h.setAttribute("tabindex", "-1");
          h.focus({ preventScroll: true });
          scrollToElement(h);
        }
      }
    }

    function collectPayload() {
      return {
        idempotencyKey: state.idempotencyKey,
        firstName: getVal("fn"),
        lastName: getVal("ln"),
        countryCode: getVal("cc"),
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
        referee: {
          fullName: getVal("rn"),
          relationshipRole: getVal("rr"),
          email: getVal("re"),
          countryCode: getVal("rcc"),
          phoneNumber: getVal("rph"),
        },
        paymentPlanCode: getRadio("paymentPlan") || "full",
      };
    }

    function renderOutcome(html, completeSteps) {
      if (!outcomeContainer) return;
      if (completeSteps) markAllStepsComplete();
      form.hidden = true;
      outcomeContainer.hidden = false;
      outcomeContainer.innerHTML = html;
      scrollToElement(outcomeContainer);
    }

    function renderInlinePesapalFail(refCode, email, amountLabel, reasonText) {
      if (!pesapalInlineFail) return;
      const ts = formatLocalTimestamp(new Date());
      pesapalInlineFail.hidden = false;
      pesapalInlineFail.innerHTML =
        '<div class="leap-pesapal-fail-card" role="alert" tabindex="-1">' +
          '<div class="leap-status-head" style="margin-bottom:8px;">' +
            '<span class="leap-status-icon" style="color:#A62626;">' + makeIcon("err") + '</span>' +
            '<div><span style="font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#8E2424;display:block;">' + esc(refCode) + '</span>' +
            '<h4 class="leap-status-title" style="color:#5B1414;font-size:19px;">Payment not completed</h4></div>' +
          '</div>' +
          '<p style="margin:0 0 8px;font-size:14.5px;line-height:1.55;">' + esc(reasonText || ("Pesapal did not complete your payment of " + amountLabel + ". It may have failed, or the checkout was closed before you finished. Payment verification and application admission are separate decisions, and LAN confirms admission after reviewing the application.")) + '</p>' +
          (email ? '<p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:#5B2626;">LEAP will email a reminder to <strong>' + esc(email) + '</strong> with a link to try again.</p>' : '') +
          '<div class="leap-btn-row" style="margin-top:0;">' +
            '<button type="button" class="leap-btn btn _primary" id="inline-retry-pesapal">Try again</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="inline-switch-mpesa">Change Payment Method</button>' +
            '<a href="mailto:leap@lead-africa.com?subject=LEAP%20Payment%20Support" class="leap-btn btn _white">Contact LEAP Team</a>' +
          '</div>' +
          '<div class="leap-pesapal-fail-card__meta"><span>Reported by Pesapal' + (state.demoMode ? ' (demonstration)' : '') + '</span><span>' + esc(ts) + '</span></div>' +
        '</div>';

      const card = pesapalInlineFail.querySelector(".leap-pesapal-fail-card");
      if (card) { card.focus({ preventScroll: true }); scrollToElement(card); }

      const retryBtn = document.getElementById("inline-retry-pesapal");
      if (retryBtn) {
        retryBtn.addEventListener("click", function () {
          pesapalInlineFail.hidden = true;
          pesapalInlineFail.innerHTML = "";
          handleSubmit();
        });
      }
      const swBtn = document.getElementById("inline-switch-mpesa");
      if (swBtn) {
        swBtn.addEventListener("click", function () {
          pesapalInlineFail.hidden = true;
          pesapalInlineFail.innerHTML = "";
          setRadio("paymentMethod", "manual_mpesa");
          updateSummary();
          scrollToElement(mpesaBox);
        });
      }
    }

    function renderApplicationReceived(opts) {
      const app = opts.app;
      const firstName = (opts.firstName || (app.applicantName || "").split(" ")[0] || "Applicant").trim();
      const email = opts.email || getVal("em");
      const sentAt = opts.sentAt || new Date();
      const consentAt = state.consentAt || sentAt;
      const isDemo = Boolean(opts.demo);
      const paymentType = opts.paymentType; // "mpesa_reported" | "pesapal_verified" | "pesapal_pending"
      const plan = PLANS[app.paymentPlanCode] || PLANS.full;

      let payStatusClass = "leap-received-status--warn";
      let payStatusTitle = "Payment — confirmation recorded, not yet verified";
      let payStatusCopy = "";
      if (paymentType === "mpesa_reported") {
        payStatusCopy = "You recorded an M-Pesa till payment of " + esc(opts.amount) + " " + esc(opts.currency) + " with code " + esc(opts.code) + ", for " + esc(plan.dueLabel) + ". LAN’s office checks it against the till statement before your place is confirmed.";
      } else if (paymentType === "pesapal_verified") {
        payStatusClass = "leap-received-status--ok";
        payStatusTitle = isDemo ? "Payment — simulated verification complete (demo)" : "Payment — verified";
        payStatusCopy = isDemo
          ? "Simulated Pesapal payment (" + esc(opts.paymentRef || "—") + ") for " + esc(plan.dueLabel) + " completed in this demonstration. No real money was charged."
          : "Pesapal verified your payment (" + esc(opts.paymentRef || "—") + ") for " + esc(plan.dueLabel) + ".";
      } else {
        payStatusTitle = "Payment — awaiting confirmation";
        payStatusCopy = "Your payment attempt (" + esc(opts.paymentRef || "—") + ") for " + esc(plan.dueLabel) + " is still awaiting confirmation. No verified receipt has been issued yet.";
      }

      const demoWatermark = isDemo ? '<span class="leap-demo-watermark">Demonstration — not sent to LAN</span>' : '';
      const receiptBtnHtml = opts.receiptNumber
        ? '<button type="button" class="leap-btn btn _primary" id="leap-view-receipt">' + (isDemo ? "View Demonstration Receipt" : "View Verified Receipt") + '</button>'
        : (paymentType === "mpesa_reported"
          ? '<button type="button" class="leap-btn btn _primary" id="leap-view-report-ack">View Payment Report Acknowledgement</button>'
          : (paymentType === "pesapal_pending" && isDemo
            ? '<button type="button" class="leap-btn btn _primary" id="leap-retry-from-pending">Retry Payment (Demo)</button>'
            : ''));
      const appAckBtnHtml = '<button type="button" class="leap-btn btn _outline-dark" id="leap-view-app-ack">View Application Acknowledgement</button>';
      const instalmentsNoteHtml = plan.code === "instalments"
        ? '<div class="leap-received-status">' +
            '<span class="leap-received-status__num">04</span>' +
            '<div><h3 class="leap-received-status__title">Instalments 2 and 3 — to pay later</h3>' +
            '<p class="leap-received-status__copy">US$50 each, due before Module 2 and Module 3 start. US$150 in total (subject to client confirmation).</p></div>' +
          '</div>'
        : '';

      state.lastReceivedOpts = Object.assign({}, opts, { sentAt: sentAt });

      renderOutcome(
        '<article class="leap-received-card" role="status" aria-live="polite">' +
          '<div class="leap-received-head">' +
            '<span class="leap-received-ref">' + esc(app.reference) + '</span>' +
            demoWatermark +
          '</div>' +
          '<h2 class="leap-received-title">Application Received</h2>' +
          '<p class="leap-received-lead">Thank you, ' + esc(firstName) + '. Your application is with LAN. Here is where each part stands.</p>' +
          '<div class="leap-received-plan-row">' +
            '<div><span class="leap-received-plan-label">Application Status</span><span class="leap-received-plan-val">' + (isDemo ? "Received (Demo)" : "Received") + '</span></div>' +
            '<div><span class="leap-received-plan-label">Selected Payment Plan</span><span class="leap-received-plan-val">' + esc(plan.name + " · " + plan.dueLabel) + '</span></div>' +
            '<div><span class="leap-received-plan-label">Payment Status</span><span class="leap-received-plan-val">' + esc(paymentType === "pesapal_verified" ? (isDemo ? "Simulated — Verified (Demo)" : "Verified") : (paymentType === "pesapal_pending" ? "Pending confirmation" : "Pending LAN verification")) + '</span></div>' +
          '</div>' +
          '<div class="leap-received-statuses">' +
            '<div class="leap-received-status leap-received-status--ok">' +
              '<span class="leap-received-status__num">01</span>' +
              '<div><h3 class="leap-received-status__title">Application — received</h3>' +
              '<p class="leap-received-status__copy">LAN has your personal details, background, goals and referee details. Submitting an application does not automatically mean admission to LEAP.</p></div>' +
            '</div>' +
            '<div class="leap-received-status ' + payStatusClass + '">' +
              '<span class="leap-received-status__num">02</span>' +
              '<div><h3 class="leap-received-status__title">' + esc(payStatusTitle) + '</h3>' +
              '<p class="leap-received-status__copy">' + payStatusCopy + '</p></div>' +
            '</div>' +
            '<div class="leap-received-status">' +
              '<span class="leap-received-status__num">03</span>' +
              '<div><h3 class="leap-received-status__title">Place in a cohort — not yet decided</h3>' +
              '<p class="leap-received-status__copy">Payment verification and application admission are separate decisions. LAN shortlists applications and then decides. Accepted applicants are named to a cohort and given a participant ID.</p></div>' +
            '</div>' +
            instalmentsNoteHtml +
          '</div>' +
          '<div class="leap-received-meta">' +
            '<span>Sent by <strong>' + esc(app.applicantName) + '</strong></span>' +
            '<span>' + esc(formatLocalTimestamp(sentAt)) + '</span>' +
          '</div>' +
        '</article>' +
        '<div class="leap-next-card">' +
          '<h3>What Happens Next</h3>' +
          '<ol class="leap-next-list">' +
            '<li><span class="leap-next-step-num">1</span><span>LAN shortlists your application and checks your payment confirmation.</span></li>' +
            '<li><span class="leap-next-step-num">2</span><span>You get an email at <strong>' + esc(email) + '</strong> with LAN’s decision and the next steps.</span></li>' +
            '<li><span class="leap-next-step-num">3</span><span>If you are accepted, sign in to LEAP Experience within 2 weeks of approval. You’ll confirm your commitment when you get ready.</span></li>' +
          '</ol>' +
          '<p style="font-size:14.5px;color:#1A1A1A;margin:0 0 14px;">Keep your reference code <strong>' + esc(app.reference) + '</strong>. Use it if you contact LAN about your application.</p>' +
          '<div class="leap-consent-record">' +
            'You confirmed that you are 18 or over, acknowledged the draft Privacy Notice (version 1), and consented to the secure storage and processing of your application details on ' + esc(formatLocalTimestamp(consentAt)) + '.' +
          '</div>' +
          '<div class="leap-btn-row leap-no-print" style="margin-top:0;">' +
            receiptBtnHtml +
            appAckBtnHtml +
            '<button type="button" class="leap-btn btn _outline-dark" onclick="window.print()">Print / Save as PDF</button>' +
            '<a href="index.html" class="leap-btn btn _white">Return to Homepage</a>' +
            '<a href="sample-week.html" class="leap-btn btn _white">See a Sample Week</a>' +
          '</div>' +
        '</div>',
        true
      );

      const rcBtn = document.getElementById("leap-view-receipt");
      if (rcBtn && opts.receiptNumber) rcBtn.addEventListener("click", function () { loadAndRenderReceipt(opts.receiptNumber); });
      const retryPendingBtn = document.getElementById("leap-retry-from-pending");
      if (retryPendingBtn) retryPendingBtn.addEventListener("click", function () { initiatePaymentForSavedApp(); });
      const appAckBtn = document.getElementById("leap-view-app-ack");
      if (appAckBtn) {
        appAckBtn.addEventListener("click", function () {
          renderApplicationAcknowledgement(opts, payStatusTitle, sentAt);
        });
      }
      const ackBtn = document.getElementById("leap-view-report-ack");
      if (ackBtn) {
        ackBtn.addEventListener("click", function () {
          renderReportAcknowledgement({
            app,
            datePaid: opts.datePaid,
            code: opts.code,
            amount: opts.amount,
            currency: opts.currency,
            demo: isDemo,
          });
        });
      }
    }

    function renderApplicationAcknowledgement(opts, payStatusTitle, sentAt) {
      const app = opts.app;
      const plan = PLANS[app.paymentPlanCode] || PLANS.full;
      const email = opts.email || getVal("em");
      renderOutcome(
        '<article class="leap-receipt-card">' +
          '<div class="leap-receipt-head">' +
            '<div class="leap-brand leap-brand--plain">' +
              '<img class="leap-brand__leap" src="assets/leap/branding/official-leap-wordmark.png" alt="LEAP">' +
              '<span class="leap-brand__divider" aria-hidden="true"></span>' +
              '<img class="leap-brand__lan" src="assets/leap/branding/official-lan-emblem.png" alt="Lead Africa Network">' +
            '</div>' +
            '<span class="leap-demo-watermark">' + (opts.demo ? "Demo Acknowledgement — Not Proof of Payment" : "Application Acknowledgement") + '</span>' +
          '</div>' +
          '<div><h2 style="margin:0 0 4px;font-size:26px;font-weight:500;">Application Acknowledgement</h2><p style="margin:0;color:#595959;font-size:14.5px;">Lead Africa Network (LEAP Experience) · leap@lead-africa.com</p></div>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Reference</span><span class="leap-kv-value">' + esc(app.reference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Applicant</span><span class="leap-kv-value">' + esc(app.applicantName) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Email</span><span class="leap-kv-value">' + esc(email || "—") + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Submission Date</span><span class="leap-kv-value">' + esc(formatLocalTimestamp(sentAt || new Date())) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Programme Plan</span><span class="leap-kv-value">' + esc(plan.name + " · " + plan.dueLabel) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Status</span><span class="leap-kv-value">Received</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Status</span><span class="leap-kv-value">' + esc(payStatusTitle) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Cohort Status</span><span class="leap-kv-value">Not yet decided</span></div>' +
          '</div>' +
          '<p style="margin:0;font-size:14px;line-height:1.55;color:#4A4A4A;">' + (opts.demo ? "This is a demonstration acknowledgement only. No details were submitted to Lead Africa Network and this document is not proof of payment." : "Lead Africa Network reviews every application separately from payment verification. Keep your reference code for future enquiries.") + '</p>' +
          '<div class="leap-btn-row leap-no-print" style="margin-top:0;">' +
            '<button type="button" class="leap-btn btn _primary" id="leap-dl-app-ack-pdf">Download PDF</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" onclick="window.print()">Print / Save as PDF</button>' +
            '<button type="button" class="leap-btn btn _white" id="leap-back-from-app-ack">Back to Application Received</button>' +
          '</div>' +
        '</article>',
        true
      );
      const dlAppAck = document.getElementById("leap-dl-app-ack-pdf");
      if (dlAppAck) {
        dlAppAck.addEventListener("click", function () {
          triggerPdfDownload("LEAP-Demo-Acknowledgement-" + app.reference + ".pdf", {
            banner: opts.demo ? "DEMONSTRATION ACKNOWLEDGEMENT - NOT PROOF OF PAYMENT" : "APPLICATION ACKNOWLEDGEMENT",
            title: "Application Acknowledgement",
            subtitle: "Confirms receipt of application details by Lead Africa Network.",
            rows: [
              { label: "Application Reference", value: app.reference },
              { label: "Applicant", value: app.applicantName },
              { label: "Email", value: email || "-" },
              { label: "Submission Date", value: formatLocalTimestamp(sentAt || new Date()) },
              { label: "Selected Plan", value: plan.name + " - " + plan.dueLabel },
              { label: "Application Status", value: opts.demo ? "Received (Demonstration)" : "Received" },
              { label: "Payment Status", value: payStatusTitle },
              { label: "Cohort Admission", value: "Not yet decided" },
            ],
            note: opts.demo
              ? "This is a frontend demonstration acknowledgement only. No personal details were sent to Lead Africa Network and this document is NOT proof of payment or admission."
              : "Lead Africa Network reviews applications separately from payment verification. Keep your reference code for all enquiries.",
          });
        });
      }
      const back = document.getElementById("leap-back-from-app-ack");
      if (back) back.addEventListener("click", function () { renderApplicationReceived(opts); });
    }

    function renderReportAcknowledgement(opts) {
      const app = opts.app;
      renderOutcome(
        '<article class="leap-receipt-card">' +
          '<div class="leap-receipt-head">' +
            '<div class="leap-brand leap-brand--plain">' +
              '<img class="leap-brand__leap" src="assets/leap/branding/official-leap-wordmark.png" alt="LEAP">' +
              '<span class="leap-brand__divider" aria-hidden="true"></span>' +
              '<img class="leap-brand__lan" src="assets/leap/branding/official-lan-emblem.png" alt="Lead Africa Network">' +
            '</div>' +
            '<span class="leap-demo-watermark">' + (opts.demo ? "Demo Acknowledgement — Not Proof of Payment" : "Awaiting Verification — Not Proof of Payment") + '</span>' +
          '</div>' +
          '<div><h2 style="margin:0 0 4px;font-size:26px;font-weight:500;">Payment Report Acknowledgement</h2><p style="margin:0;color:#595959;font-size:14.5px;">This document confirms your M-Pesa confirmation details were recorded. It is <strong>not</strong> a verified receipt until LAN checks the till statement.</p></div>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Reference</span><span class="leap-kv-value">' + esc(app.reference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Applicant</span><span class="leap-kv-value">' + esc(app.applicantName) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Confirmation Code</span><span class="leap-kv-value">' + esc(opts.code) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Date Paid</span><span class="leap-kv-value">' + esc(opts.datePaid) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Reported Amount</span><span class="leap-kv-value">' + esc(opts.amount + " " + opts.currency) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Status</span><span class="leap-kv-value">Awaiting Verification</span></div>' +
          '</div>' +
          '<div class="leap-btn-row leap-no-print" style="margin-top:0;">' +
            '<button type="button" class="leap-btn btn _primary" id="leap-dl-report-ack-pdf">Download PDF</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" onclick="window.print()">Print / Save as PDF</button>' +
            '<button type="button" class="leap-btn btn _white" id="leap-back-ack">Back to Application Received</button>' +
          '</div>' +
        '</article>',
        true
      );
      const dlRep = document.getElementById("leap-dl-report-ack-pdf");
      if (dlRep) {
        dlRep.addEventListener("click", function () {
          triggerPdfDownload("LEAP-Demo-MPesa-Report-" + app.reference + ".pdf", {
            banner: opts.demo ? "DEMONSTRATION ACKNOWLEDGEMENT - NOT PROOF OF PAYMENT" : "AWAITING VERIFICATION - NOT PROOF OF PAYMENT",
            title: "Payment Report Acknowledgement",
            subtitle: "M-Pesa confirmation details recorded. NOT a verified receipt until LAN checks the till statement.",
            rows: [
              { label: "Application Reference", value: app.reference },
              { label: "Applicant", value: app.applicantName },
              { label: "Confirmation Code", value: opts.code },
              { label: "Date Paid", value: opts.datePaid },
              { label: "Reported Amount", value: opts.amount + " " + opts.currency },
              { label: "Verification Status", value: "Awaiting Verification (Unverified)" },
            ],
            note: "This document confirms only that an M-Pesa confirmation code was reported. It is NOT a verified payment receipt and does NOT confirm a cohort place.",
          });
        });
      }
      const back = document.getElementById("leap-back-ack");
      if (back) {
        back.addEventListener("click", function () {
          renderApplicationReceived({
            app, firstName: getVal("fn"), email: getVal("em"), demo: opts.demo,
            paymentType: "mpesa_reported", amount: opts.amount, currency: opts.currency,
            code: opts.code, datePaid: opts.datePaid,
          });
        });
      }
    }

    function renderDemoCheckout(app, channel, plan) {
      const mLabel = channel === "pesapal_mobile_money" ? "Pesapal Mobile Money" : "Pesapal Card";
      const pRef = makeRef("DEMO-PAY");
      renderOutcome(
        '<div class="leap-status-card leap-status-card--processing" role="region" aria-label="Simulated Pesapal checkout">' +
          '<div class="leap-status-head"><span class="leap-status-icon">' + makeIcon("info") + '</span><h2 class="leap-status-title">Simulated Checkout — ' + esc(mLabel) + '</h2></div>' +
          '<p class="leap-status-msg">Isolated demonstration only — no real money is charged. Select an outcome below:</p>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Ref</span><span class="leap-kv-value">' + esc(app.reference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Ref</span><span class="leap-kv-value">' + esc(pRef) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Plan</span><span class="leap-kv-value">' + esc(plan.name) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Amount</span><span class="leap-kv-value">' + esc(plan.dueLabel) + '</span></div>' +
          '</div>' +
          '<div class="leap-btn-row" style="margin-top:8px;">' +
            '<button type="button" class="leap-btn btn _primary" id="sim-success">Simulate Success</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="sim-fail">Simulate Failure</button>' +
            '<button type="button" class="leap-btn btn _white" id="sim-pending">Simulate Pending</button>' +
            '<button type="button" class="leap-btn btn _white" id="sim-cancel">Simulate Cancelled</button>' +
          '</div>' +
        '</div>',
        false
      );

      let simChosen = false;
      function lockSim(fn) {
        if (simChosen) return;
        simChosen = true;
        ["sim-success", "sim-fail", "sim-pending", "sim-cancel"].forEach(function (id) {
          const el = document.getElementById(id);
          if (el) el.disabled = true;
        });
        fn();
      }

      document.getElementById("sim-success").addEventListener("click", function () {
        lockSim(function () {
          const rcNum = makeRef("DEMO-RCP");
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
            paymentMethod: mLabel + " (Demonstration)",
            confirmationReference: "DEMO-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
            issuedAt: new Date().toISOString(),
            organisation: "Lead Africa Network (LEAP Experience)",
            contactEmail: "leap@lead-africa.com",
            preview: true,
          };
          renderApplicationReceived({
            app, firstName: getVal("fn"), email: getVal("em"), demo: true,
            paymentType: "pesapal_verified", paymentRef: pRef, receiptNumber: rcNum,
          });
        });
      });
      document.getElementById("sim-fail").addEventListener("click", function () {
        lockSim(function () {
          renderPaymentFailure({ appRef: app.reference, paymentRef: pRef, amount: plan.amount, currency: plan.currency, reason: "The simulated payment could not be completed.", status: "failed" });
        });
      });
      document.getElementById("sim-pending").addEventListener("click", function () {
        lockSim(function () {
          renderApplicationReceived({
            app, firstName: getVal("fn"), email: getVal("em"), demo: true,
            paymentType: "pesapal_pending", paymentRef: pRef,
          });
        });
      });
      document.getElementById("sim-cancel").addEventListener("click", function () {
        lockSim(function () {
          renderPaymentFailure({ appRef: app.reference, paymentRef: pRef, amount: plan.amount, currency: plan.currency, reason: "The simulated checkout was cancelled before completion.", status: "cancelled" });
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
      renderOutcome(
        '<div class="leap-status-card leap-status-card--' + tone + '" role="alert">' +
          '<div class="leap-status-head"><span class="leap-status-icon">' + makeIcon(tone === "failed" ? "err" : "info") + '</span><h2 class="leap-status-title">' + esc(heading) + '</h2></div>' +
          '<p class="leap-status-msg">Your application information has been retained. You can retry the payment or choose another available payment method.</p>' +
          (reason ? '<p class="leap-status-msg" style="font-size:14px;color:#595959;">' + esc(reason) + '</p>' : '') +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Ref</span><span class="leap-kv-value">' + esc(appRef || "—") + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Ref</span><span class="leap-kv-value">' + esc(paymentRef || "—") + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Amount</span><span class="leap-kv-value">' + esc((currency || "USD") + " " + (amount != null ? amount : "—")) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Status</span><span class="leap-kv-value">' + esc(String(status || "failed").replace(/_/g, " ")) + '</span></div>' +
          '</div>' +
          '<div class="leap-btn-row" style="margin-top:8px;">' +
            '<button type="button" class="leap-btn btn _primary" id="leap-retry-payment">Retry Payment</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" id="leap-change-method">Change Payment Method</button>' +
            '<a href="mailto:leap@lead-africa.com?subject=LEAP%20Payment%20Support" class="leap-btn btn _white">Contact the LEAP Team</a>' +
          '</div>' +
        '</div>',
        false
      );
      document.getElementById("leap-retry-payment").addEventListener("click", function () { initiatePaymentForSavedApp(); });
      document.getElementById("leap-change-method").addEventListener("click", function () { showStep(5, true); });
    }

    function renderReceiptHtml(receipt) {
      const badge = receipt.preview ? "Demonstration Receipt — Not Proof of Payment" : "Payment Verified";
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
          '<div><h2 style="margin:0 0 4px;font-size:26px;font-weight:500;">' + (receipt.preview ? "Demonstration Payment Receipt" : "Official Payment Receipt") + '</h2><p style="margin:0;color:#595959;font-size:14.5px;">' + esc(receipt.organisation) + " · " + esc(receipt.contactEmail) + '</p></div>' +
          '<div class="leap-kv-grid">' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Receipt Number</span><span class="leap-kv-value">' + esc(receipt.receiptNumber) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Application Reference</span><span class="leap-kv-value">' + esc(receipt.applicationReference) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Applicant</span><span class="leap-kv-value">' + esc(receipt.applicantName) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Issued Date</span><span class="leap-kv-value">' + esc(new Date(receipt.issuedAt).toLocaleDateString()) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Plan</span><span class="leap-kv-value">' + esc(receipt.planName) + (receipt.instalmentNumber ? " (Instalment " + receipt.instalmentNumber + " of 3)" : "") + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Amount</span><span class="leap-kv-value">' + esc(receipt.currency + " " + receipt.amount) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Remaining Balance</span><span class="leap-kv-value">' + esc(receipt.currency + " " + receipt.remainingBalance) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Payment Method</span><span class="leap-kv-value">' + esc(receipt.paymentMethod) + '</span></div>' +
            '<div class="leap-kv-item"><span class="leap-kv-label">Confirmation Ref</span><span class="leap-kv-value">' + esc(receipt.confirmationReference) + '</span></div>' +
          '</div>' +
          '<div class="leap-btn-row leap-no-print" style="margin-top:0;">' +
            '<button type="button" class="leap-btn btn _primary" id="leap-dl-rcp-pdf">Download PDF</button>' +
            '<button type="button" class="leap-btn btn _outline-dark" onclick="window.print()">Print / Save as PDF</button>' +
            (state.lastReceivedOpts ? '<button type="button" class="leap-btn btn _outline-dark" id="leap-back-from-rcp">Back to Application Received</button>' : '') +
            '<a href="index.html" class="leap-btn btn _white">Return to Homepage</a>' +
            '<button type="button" class="leap-btn btn _white" id="leap-restart-demo">Start Over</button>' +
          '</div>' +
        '</article>',
        true
      );
      const dlRcp = document.getElementById("leap-dl-rcp-pdf");
      if (dlRcp) {
        dlRcp.addEventListener("click", function () {
          triggerPdfDownload((receipt.preview ? "LEAP-Demo-Receipt-" : "LEAP-Receipt-") + receipt.receiptNumber + ".pdf", {
            banner: receipt.preview ? "DEMONSTRATION RECEIPT - NOT PROOF OF PAYMENT" : "PAYMENT VERIFIED - OFFICIAL RECEIPT",
            title: receipt.preview ? "Demonstration Payment Receipt" : "Official Payment Receipt",
            subtitle: receipt.organisation + " | " + receipt.contactEmail,
            rows: [
              { label: "Receipt Number", value: receipt.receiptNumber },
              { label: "Application Reference", value: receipt.applicationReference },
              { label: "Applicant", value: receipt.applicantName },
              { label: "Issued Date", value: new Date(receipt.issuedAt).toLocaleDateString("en-GB") },
              { label: "Payment Plan", value: receipt.planName + (receipt.instalmentNumber ? " (Instalment " + receipt.instalmentNumber + " of 3)" : "") },
              { label: "Amount", value: receipt.currency + " " + receipt.amount },
              { label: "Remaining Balance", value: receipt.currency + " " + receipt.remainingBalance },
              { label: "Payment Method", value: receipt.paymentMethod },
              { label: "Confirmation Ref", value: receipt.confirmationReference },
            ],
            note: receipt.preview
              ? "Simulated Pesapal demonstration receipt generated locally. No real money was charged and this document is NOT proof of payment."
              : "Thank you for your verified LEAP Experience payment.",
          });
        });
      }
      const backRcp = document.getElementById("leap-back-from-rcp");
      if (backRcp && state.lastReceivedOpts) backRcp.addEventListener("click", function () { renderApplicationReceived(state.lastReceivedOpts); });
      const r = document.getElementById("leap-restart-demo");
      if (r) r.addEventListener("click", function () { state.submittedApp = null; state.previewReceipt = null; state.lastReceivedOpts = null; showStep(0, true); });
    }

    async function loadAndRenderReceipt(receiptNumber) {
      if (state.demoMode && state.previewReceipt) { renderReceiptHtml(state.previewReceipt); return; }
      const res = await fetch("/api/receipts/" + encodeURIComponent(receiptNumber), {
        headers: state.accessToken ? { Authorization: "Bearer " + state.accessToken } : {},
      });
      if (!res.ok) { showAlert("Verified receipt could not be retrieved."); return; }
      const { receipt } = await res.json();
      renderReceiptHtml(receipt);
    }

    async function verifyCallbackTransaction(orderTrackingId, paymentRef) {
      renderOutcome('<div class="leap-status-card leap-status-card--processing"><div class="leap-status-head"><span class="leap-spinner"></span><h2 class="leap-status-title">Verifying Your Payment…</h2></div></div>', false);
      try {
        const res = await fetch("/api/payments/pesapal/callback?OrderTrackingId=" + encodeURIComponent(orderTrackingId) + (paymentRef ? "&OrderMerchantReference=" + encodeURIComponent(paymentRef) : ""));
        const json = await res.json();
        if (json.status === "verified") {
          renderApplicationReceived({
            app: { reference: json.paymentReference || "—", applicantName: "Applicant", paymentPlanCode: "full", paymentPlanName: "LEAP Experience" },
            firstName: "Applicant", email: "", demo: false,
            paymentType: "pesapal_verified", paymentRef: json.paymentReference, receiptNumber: json.receiptNumber,
          });
        } else {
          renderPaymentFailure({ appRef: "—", paymentRef: json.paymentReference || paymentRef, amount: null, currency: "USD", reason: json.message || "", status: json.status || "verification_unavailable" });
        }
      } catch {
        renderPaymentFailure({ appRef: "—", paymentRef, amount: null, currency: "USD", reason: "Could not verify payment status right now.", status: "verification_unavailable" });
      }
    }

    async function initiatePaymentForSavedApp() {
      const effMethod = effectivePaymentMethod();
      const planCode = getRadio("paymentPlan") || "full";
      const plan = PLANS[planCode];
      const app = state.submittedApp;
      if (!app) return;

      if (state.demoMode) {
        if (effMethod === "manual_mpesa") {
          renderApplicationReceived({
            app,
            firstName: getVal("fn"),
            email: getVal("em"),
            demo: true,
            paymentType: "mpesa_reported",
            amount: getVal("mpesa-amount"),
            currency: getVal("mpesa-currency") || "KES",
            code: getVal("mpesa-code").toUpperCase(),
            datePaid: getVal("mpesa-date"),
          });
        } else {
          renderDemoCheckout(app, effMethod, plan);
        }
        return;
      }

      if (effMethod === "manual_mpesa") {
        const res = await fetch("/api/payments/report-mpesa", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + (state.accessToken || "") },
          body: JSON.stringify({
            applicationReference: app.reference,
            paidDate: getVal("mpesa-date"),
            confirmationCode: getVal("mpesa-code").toUpperCase(),
            amount: parseAmount(getVal("mpesa-amount")),
            currency: getVal("mpesa-currency") || "KES",
            accessToken: state.accessToken,
          }),
        });
        const json = await res.json();
        if (!res.ok) { showAlert(json.error || "Could not submit your M-Pesa report."); return; }
        renderApplicationReceived({
          app,
          firstName: getVal("fn"),
          email: getVal("em"),
          demo: false,
          paymentType: "mpesa_reported",
          amount: getVal("mpesa-amount"),
          currency: getVal("mpesa-currency") || "KES",
          code: getVal("mpesa-code").toUpperCase(),
          datePaid: getVal("mpesa-date"),
        });
        return;
      }

      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (state.accessToken || "") },
        body: JSON.stringify({ applicationReference: app.reference, method: effMethod, planCode, accessToken: state.accessToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        renderPaymentFailure({
          appRef: app.reference,
          paymentRef: json.paymentReference || null,
          amount: plan.amount,
          currency: plan.currency,
          reason: json.error || "Unable to initiate online payment.",
          status: res.status === 503 ? "verification_unavailable" : "failed",
        });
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
      state.consentAt = state.consentAt || new Date();
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="leap-spinner" aria-hidden="true"></span> Processing…';

      try {
        if (state.demoMode) {
          await new Promise(function (resolve) { setTimeout(resolve, 350); });
          const payload = collectPayload();
          const plan = PLANS[payload.paymentPlanCode];
          if (!state.submittedApp) {
            state.submittedApp = {
              reference: makeRef("DEMO-APP"),
              applicantName: (payload.firstName + " " + payload.lastName).trim(),
              paymentPlanCode: plan.code,
              paymentPlanName: plan.name,
              applicationStatus: "submitted (demo)",
              paymentStatus: "not_started",
            };
          }
          await initiatePaymentForSavedApp();
          return;
        }

        // Production mode: NEVER silently fall back to demo mode on failure!
        if (!state.submittedApp) {
          const res = await fetch("/api/applications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(collectPayload()),
          });
          const json = await res.json().catch(function () { return {}; });
          if (res.status === 400 && json.fieldErrors) { showAlert(json.error || "Please review the highlighted fields."); return; }
          if (!res.ok) {
            showAlert(json.error || "Online applications are temporarily unavailable. Please try again later or email leap@lead-africa.com.");
            return;
          }
          state.submittedApp = json.application;
          if (json.accessToken) state.accessToken = json.accessToken;
        }
        await initiatePaymentForSavedApp();
      } catch {
        showAlert("Could not reach the application service. Your entries are still here — please try again or email leap@lead-africa.com.");
      } finally {
        state.busy = false;
        submitBtn.disabled = false;
        updateSummary();
      }
    }

    function fillSampleAnswers(opts) {
      const options = opts || {};
      const set = function (id, v) {
        const el = document.getElementById(id);
        if (!el) return;
        el.value = v;
        dispatchFieldEvents(el);
      };
      const chk = function (id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.checked = true;
        dispatchFieldEvents(el);
      };
      set("fn", "Amara");
      set("ln", "Okafor");
      set("cc", "+234");
      set("ph", "803 555 0142");
      set("em", "amara.okafor@example.org");
      chk("c-privacy");
      chk("c-storage");
      chk("c-age");
      state.consentAt = new Date();
      set("q1", "Honesty, service and patience. I try to keep my word, and I listen before I decide.");
      set("q2", "I helped start a youth mentoring group at my church in Enugu. It grew from 6 to 40 young people in two years, and three of them now lead groups of their own.");
      set("q3", "Making hard decisions that disappoint people I care about, and giving honest feedback without discouraging them.");
      set("q4", "Delegating well, planning further ahead, and developing other leaders instead of doing everything myself.");
      set("q5", "I want a structured way to grow, and to learn alongside other leaders who face the same questions.");
      set("q6", "A clear personal growth plan, and two younger leaders I am actively mentoring by the end of the programme.");
      set("rn", "Pastor Grace Eze");
      set("rr", "Pastor, my church leader");
      set("re", "grace.eze@example.org");
      set("rcc", "+234");
      set("rph", "806 555 0177");
      setRadio("paymentPlan", "full");
      setRadio("paymentMethod", options.paymentMethod || "manual_mpesa");
      set("mpesa-date", formatYesterdayLocal());
      set("mpesa-code", "QH71XK2M9P");
      set("mpesa-amount", "15,500");
      set("mpesa-currency", "KES");
      panels.forEach(function (_, idx) { clearStepErrors(idx); });
      state.maxVisited = 5;
      showAlert("");
      if (pesapalInlineFail) { pesapalInlineFail.hidden = true; pesapalInlineFail.innerHTML = ""; }
      updateSummary();
      recalculateProgress();
      if (statusEl && !options.silentStatus) {
        statusEl.innerHTML = "<strong>Step " + (state.step + 1) + " of 6</strong> &middot; " + esc(STEP_NAMES[state.step]) + " — Sample answers filled in (nothing sent).";
      }
    }

    // Bind navigation — prevent bypassing mandatory fields forward
    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        const target = parseInt(p.dataset.step, 10);
        if (state.completed) { showStep(target, true); return; }
        if (target <= state.step) { showStep(target, true); return; }
        for (let i = 0; i < target; i += 1) {
          if (!isStepValid(i)) {
            showStep(i, true);
            validateStep(i);
            return;
          }
        }
        showStep(target, true);
      });
    });

    // Live progress recalculation as user types or toggles fields
    form.addEventListener("input", recalculateProgress);
    form.addEventListener("change", recalculateProgress);

    if (prevBtn) prevBtn.addEventListener("click", function () { showStep(state.step - 1, true); });
    if (nextBtn) nextBtn.addEventListener("click", function () { if (validateStep(state.step)) showStep(state.step + 1, true); });
    if (submitBtn) submitBtn.addEventListener("click", handleSubmit);

    // Prevent accidental Enter submit on Steps 1-5; advance cleanly instead
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "radio" && e.target.type !== "checkbox") {
        e.preventDefault();
        if (state.step < 5 && validateStep(state.step)) showStep(state.step + 1, true);
      }
    });

    form.querySelectorAll('input[name="paymentPlan"], input[name="paymentMethod"], input[name="pesapalChannel"]').forEach(function (r) {
      r.addEventListener("change", function () {
        if (pesapalInlineFail && r.name === "paymentMethod") {
          pesapalInlineFail.hidden = true;
          pesapalInlineFail.innerHTML = "";
        }
        updateSummary();
      });
    });

    const mpesaAmtEl = document.getElementById("mpesa-amount");
    const mpesaCurEl = document.getElementById("mpesa-currency");
    if (mpesaAmtEl) mpesaAmtEl.addEventListener("input", updateSummary);
    if (mpesaCurEl) mpesaCurEl.addEventListener("change", updateSummary);

    if (copyTillBtn) {
      copyTillBtn.addEventListener("click", function () {
        if (!state.activeTillValue) return;
        const done = function () {
          const orig = copyTillBtn.textContent;
          copyTillBtn.textContent = "Copied " + state.activeTillValue;
          setTimeout(function () { copyTillBtn.textContent = orig; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(state.activeTillValue).then(done).catch(done);
        } else {
          const tmp = document.createElement("textarea");
          tmp.value = state.activeTillValue;
          document.body.appendChild(tmp);
          tmp.select();
          try { document.execCommand("copy"); } catch {}
          document.body.removeChild(tmp);
          done();
        }
      });
    }

    // Client sample action 1: Fill with sample answers
    if (demoFillBtn) {
      demoFillBtn.addEventListener("click", function (e) {
        e.preventDefault();
        if (!state.demoMode) return;
        fillSampleAnswers({ paymentMethod: "manual_mpesa" });
      });
    }

    // Client sample action 2: Sample: a Pesapal payment fails
    if (demoFailBtn) {
      demoFailBtn.addEventListener("click", function (e) {
        e.preventDefault();
        if (!state.demoMode) return;
        if (!getVal("fn") || !getVal("em") || !getVal("q1")) {
          fillSampleAnswers({ paymentMethod: "pesapal", silentStatus: true });
        } else {
          setRadio("paymentPlan", getRadio("paymentPlan") || "full");
          setRadio("paymentMethod", "pesapal");
        }
        const plan = PLANS[getRadio("paymentPlan") || "full"] || PLANS.full;
        if (!state.submittedApp) {
          state.submittedApp = {
            reference: makeRef("DEMO-APP"),
            applicantName: (getVal("fn") + " " + getVal("ln")).trim(),
            paymentPlanCode: plan.code,
            paymentPlanName: plan.name,
            applicationStatus: "submitted (demo)",
            paymentStatus: "failed",
          };
        }
        showStep(5, false);
        updateSummary();
        renderInlinePesapalFail(
          makeRef("DEMO-PAY"),
          getVal("em"),
          plan.dueLabel,
          "Pesapal did not complete your payment of " + plan.dueLabel + ". It may have failed, or the checkout was closed before you finished. Payment verification and application admission are separate decisions, and LAN confirms admission after reviewing the application."
        );
      });
    }

    updateSummary();
    showStep(0, false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

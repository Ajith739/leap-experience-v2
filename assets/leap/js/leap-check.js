/* ==========================================================================
   LEAP Experience V2 — Certificate Verification Controller
   Queries POST /api/certificates/verify and GET /api/certificates/share/:token
   Never reveals holder name on number-only lookup. Never fakes validity.
   ========================================================================== */
(function () {
  "use strict";

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function icon(kind) {
    const map = {
      ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>',
      warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg>',
      err: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6m0-6l6 6"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>',
    };
    return map[kind] || map.info;
  }

  function renderCard(container, opts) {
    container.hidden = false;
    const rows = (opts.fields || []).map(function (f) {
      return '<div class="leap-kv-item"><span class="leap-kv-label">' + esc(f.label) + '</span><span class="leap-kv-value">' + esc(f.value) + '</span></div>';
    }).join("");
    container.innerHTML =
      '<div class="leap-status-card leap-status-card--' + esc(opts.tone) + '" role="status">' +
        '<div class="leap-status-head">' +
          '<span class="leap-status-icon">' + icon(opts.icon) + '</span>' +
          '<h2 class="leap-status-title">' + esc(opts.title) + '</h2>' +
        '</div>' +
        '<p class="leap-status-msg">' + esc(opts.message) + '</p>' +
        (rows ? '<div class="leap-kv-grid">' + rows + '</div>' : '') +
        (opts.actions || '') +
      '</div>';
  }

  function renderResponse(container, data, queriedRef) {
    const status = data.status || "service_unavailable";
    if (status === "valid") {
      const fields = [
        { label: "Certificate Number", value: data.certificateNumber || queriedRef },
        { label: "Status", value: "Valid" },
        { label: "Issued By", value: data.issuedBy || "Lead Africa Network" },
      ];
      if (data.holderName) fields.push({ label: "Holder Name", value: data.holderName });
      if (data.cohortLabel) fields.push({ label: "Cohort", value: data.cohortLabel });
      if (data.completionDate) fields.push({ label: "Completion Date", value: data.completionDate });
      renderCard(container, {
        tone: "verified",
        icon: "ok",
        title: "Certificate Verified",
        message: data.holderName
          ? "This authorised certificate link confirms the details the holder chose to share. Scores, reflections and attendance are never displayed."
          : "This certificate number matches a valid certificate issued by Lead Africa Network for LEAP. For privacy, the holder’s name is not shown on a number-only check.",
        fields,
      });
    } else if (status === "imported") {
      const fields = [
        { label: "Certificate Number", value: data.certificateNumber || queriedRef },
        { label: "Record Type", value: "Imported Record" },
        { label: "Issued By", value: data.issuedBy || "Lead Africa Network" },
      ];
      if (data.holderName) fields.push({ label: "Holder Name", value: data.holderName });
      renderCard(container, {
        tone: "imported",
        icon: "warn",
        title: "Certificate Verified — Imported Record",
        message: "This record belongs to an earlier LEAP cohort imported into Lead Africa Network records. Completion metrics from the newer platform were not measured for this record.",
        fields,
      });
    } else if (status === "withdrawn") {
      renderCard(container, {
        tone: "withdrawn",
        icon: "err",
        title: "Certificate Withdrawn",
        message: "This certificate is no longer valid in Lead Africa Network records. If you believe this is an error, contact leap@lead-africa.com.",
        fields: [{ label: "Certificate Number", value: data.certificateNumber || queriedRef }, { label: "Status", value: "Withdrawn" }],
      });
    } else if (status === "not_found") {
      renderCard(container, {
        tone: "not_found",
        icon: "err",
        title: "Certificate Not Found",
        message: "We could not find a matching certificate number in Lead Africa Network records. Please check the reference and try again.",
        fields: queriedRef ? [{ label: "Reference Checked", value: queriedRef }] : [],
      });
    } else if (status === "invalid_format") {
      renderCard(container, {
        tone: "unavailable",
        icon: "info",
        title: "Invalid Reference Format",
        message: data.error || "Please enter a valid certificate number (letters, numbers and hyphens, 5–49 characters).",
      });
    } else if (status === "rate_limited") {
      renderCard(container, {
        tone: "unavailable",
        icon: "warn",
        title: "Too Many Requests",
        message: data.error || "Please wait a minute before trying another verification.",
      });
    } else {
      renderCard(container, {
        tone: "unavailable",
        icon: "info",
        title: "Verification Temporarily Unavailable",
        message: data.error || "The verification service is not currently connected. Please try again later or email the certificate number to leap@lead-africa.com.",
        actions: '<div class="leap-btn-row" style="margin-top:4px;"><a href="mailto:leap@lead-africa.com?subject=Certificate%20Verification" class="leap-btn btn _black">Email Verification Request</a></div>',
      });
    }
  }

  function init() {
    const form = document.getElementById("leap-check-form");
    const input = document.getElementById("leap-cert-input");
    const btn = document.getElementById("leap-cert-submit");
    const errEl = document.getElementById("err-leap-cert-input");
    const resultEl = document.getElementById("leap-check-result");
    if (!form || !input || !resultEl) return;

    // Handle authorised share link (?share=...)
    const shareToken = new URLSearchParams(window.location.search).get("share");
    if (shareToken) {
      resultEl.hidden = false;
      resultEl.innerHTML = '<div class="leap-status-card leap-status-card--processing"><div class="leap-status-head"><span class="leap-spinner"></span><h2 class="leap-status-title">Checking Authorised Certificate Link…</h2></div></div>';
      fetch("/api/certificates/share/" + encodeURIComponent(shareToken))
        .then(function (r) { return r.json(); })
        .then(function (data) { renderResponse(resultEl, data, ""); })
        .catch(function () { renderResponse(resultEl, { status: "service_unavailable" }, ""); });
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const raw = String(input.value || "").trim();
      const wrap = input.closest(".leap-field");
      if (errEl) errEl.textContent = "";
      if (wrap) wrap.classList.remove("has-error");

      if (!raw) {
        if (errEl) errEl.textContent = "Please enter a certificate number.";
        if (wrap) wrap.classList.add("has-error");
        input.focus();
        return;
      }

      const orig = btn.textContent;
      btn.disabled = true;
      btn.innerHTML = '<span class="leap-spinner" aria-hidden="true"></span> Verifying…';
      try {
        const res = await fetch("/api/certificates/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ certificateNumber: raw }),
        });
        const data = await res.json();
        renderResponse(resultEl, data, raw.toUpperCase());
      } catch {
        renderResponse(resultEl, { status: "service_unavailable", error: "Could not reach the verification service. Please try again shortly." }, raw.toUpperCase());
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

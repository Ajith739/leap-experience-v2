/* ==========================================================================
   LEAP Experience V2 — Certificate Verification Controller
   - Production mode: calls POST /api/certificates/verify strictly; on any
     database/network error shows Verification Temporarily Unavailable.
     NEVER silently falls back to preview/mock certificates.
   - Explicit Demo mode (?demo=1 / ENABLE_DEMO_MODE=true): provides isolated
     clickable demo state buttons (Valid, Imported, Withdrawn, Not Found,
     Authorised Link).
   ========================================================================== */
(function () {
  "use strict";

  const DEMO_CERTS = {
    "DEMO-VALID-001": { status: "valid", certificateNumber: "DEMO-VALID-001", recordType: "standard", issuedBy: "Lead Africa Network" },
    "DEMO-IMPORTED-001": { status: "imported", certificateNumber: "DEMO-IMPORTED-001", recordType: "imported", issuedBy: "Lead Africa Network" },
    "DEMO-WITHDRAWN-001": { status: "withdrawn", certificateNumber: "DEMO-WITHDRAWN-001", recordType: "standard" },
  };
  const DEMO_SHARE = {
    "DEMO-SHARE-LINK": { status: "valid", certificateNumber: "DEMO-VALID-001", holderName: "Demo Certificate Holder", cohortLabel: "Demo Cohort", completionDate: "2026-01-15", issuedBy: "Lead Africa Network" },
  };

  function esc(str) {
    return String(str == null ? "" : str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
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
        '<div class="leap-status-head"><span class="leap-status-icon">' + icon(opts.icon) + '</span><h2 class="leap-status-title">' + esc(opts.title) + '</h2></div>' +
        '<p class="leap-status-msg">' + esc(opts.message) + '</p>' +
        (rows ? '<div class="leap-kv-grid">' + rows + '</div>' : '') +
        (opts.actions || '') +
      '</div>';
  }

  function renderResponse(container, data, queriedRef, isDemo) {
    const status = data.status || "service_unavailable";
    const note = isDemo ? " (Demonstration example — not a live certificate.)" : "";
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
        tone: "verified", icon: "ok", title: "Certificate Verified",
        message: (data.holderName
          ? "This authorised certificate link confirms the details the holder chose to share. Scores, reflections and attendance are never displayed."
          : "This certificate number matches a valid record issued by Lead Africa Network. For privacy, the holder’s name is not shown on a number-only check.") + note,
        fields,
      });
    } else if (status === "imported") {
      renderCard(container, {
        tone: "imported", icon: "warn", title: "Certificate Verified — Imported Record",
        message: "This record belongs to an earlier cohort imported into Lead Africa Network records. Newer platform completion requirements were not measured." + note,
        fields: [
          { label: "Certificate Number", value: data.certificateNumber || queriedRef },
          { label: "Record Type", value: "Imported Record" },
          { label: "Issued By", value: data.issuedBy || "Lead Africa Network" },
        ],
      });
    } else if (status === "withdrawn") {
      renderCard(container, {
        tone: "withdrawn", icon: "err", title: "Certificate Withdrawn",
        message: "This certificate is no longer valid in Lead Africa Network records." + note,
        fields: [{ label: "Certificate Number", value: data.certificateNumber || queriedRef }, { label: "Status", value: "Withdrawn" }],
      });
    } else if (status === "not_found") {
      renderCard(container, {
        tone: "not_found", icon: "err", title: "Certificate Not Found",
        message: "We could not find a matching certificate number. Please check the reference and try again." + note,
        fields: queriedRef ? [{ label: "Reference Checked", value: queriedRef }] : [],
      });
    } else if (status === "invalid_format") {
      renderCard(container, {
        tone: "unavailable", icon: "info", title: "Invalid Reference Format",
        message: data.error || "Please enter a valid certificate number (letters, numbers and hyphens, 5–49 characters).",
      });
    } else if (status === "rate_limited") {
      renderCard(container, {
        tone: "unavailable", icon: "warn", title: "Too Many Requests",
        message: data.error || "Please wait a minute before trying another check.",
      });
    } else {
      renderCard(container, {
        tone: "unavailable", icon: "info", title: "Verification Temporarily Unavailable",
        message: "We could not check certificates right now. Please try again later or email leap@lead-africa.com with the certificate number.",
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
    const demoBar = document.getElementById("leap-cert-demo-bar");
    if (!form || !input || !resultEl) return;

    let demoMode = false;

    (window.LEAP_MODE ? window.LEAP_MODE.getConfig() : Promise.resolve({ demoMode: false })).then(function (cfg) {
      demoMode = Boolean(cfg.demoMode);
      if (demoBar) {
        demoBar.hidden = !demoMode;
        if (demoMode) {
          demoBar.querySelectorAll("[data-demo]").forEach(function (b) {
            b.addEventListener("click", function () {
              input.value = b.dataset.demo;
              renderResponse(resultEl, DEMO_CERTS[b.dataset.demo] || { status: "not_found" }, b.dataset.demo, true);
            });
          });
          demoBar.querySelectorAll("[data-share]").forEach(function (b) {
            b.addEventListener("click", function () {
              input.value = "";
              if (errEl) errEl.textContent = "";
              renderResponse(resultEl, DEMO_SHARE[b.dataset.share], "", true);
            });
          });
        }
      }

      const shareToken = new URLSearchParams(window.location.search).get("share");
      if (shareToken) {
        if (demoMode && DEMO_SHARE[shareToken]) {
          renderResponse(resultEl, DEMO_SHARE[shareToken], "", true);
        } else {
          fetch("/api/certificates/share/" + encodeURIComponent(shareToken))
            .then(function (r) { return r.json(); })
            .then(function (data) { renderResponse(resultEl, data, "", false); })
            .catch(function () { renderResponse(resultEl, { status: "service_unavailable" }, "", false); });
        }
      }
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const raw = String(input.value || "").trim().toUpperCase();
      if (errEl) errEl.textContent = "";
      if (!raw) {
        if (errEl) errEl.textContent = "Please enter a certificate number.";
        input.focus();
        return;
      }
      if (!/^[A-Z0-9][A-Z0-9\-_/]{4,48}$/.test(raw)) {
        renderResponse(resultEl, { status: "invalid_format" }, raw, false);
        return;
      }

      if (demoMode) {
        renderResponse(resultEl, DEMO_CERTS[raw] || { status: "not_found" }, raw, true);
        return;
      }

      // Production mode: NO fallback to demo certificates!
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Checking…";
      try {
        const res = await fetch("/api/certificates/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ certificateNumber: raw }),
        });
        if (!res.ok && res.status >= 500) {
          renderResponse(resultEl, { status: "service_unavailable" }, raw, false);
        } else {
          const data = await res.json().catch(function () { return { status: "service_unavailable" }; });
          renderResponse(resultEl, data, raw, false);
        }
      } catch {
        renderResponse(resultEl, { status: "service_unavailable" }, raw, false);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

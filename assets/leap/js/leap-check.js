/* ==========================================================================
   LEAP Experience V2 — Certificate Verification Controller
   - Queries real /api/certificates/verify when a database is connected.
   - When no backend database is configured, offers clearly labelled Preview
     Demo example buttons so every verification state can be demonstrated
     immediately in the browser.
   ========================================================================== */
(function () {
  "use strict";

  const PREVIEW_CERTS = {
    "DEMO-VALID-001": { status: "valid", certificateNumber: "DEMO-VALID-001", recordType: "standard", issuedBy: "Lead Africa Network (Preview Example)", programme: "LEAP Experience" },
    "DEMO-IMPORTED-001": { status: "imported", certificateNumber: "DEMO-IMPORTED-001", recordType: "imported", issuedBy: "Lead Africa Network (Preview Example)", programme: "LEAP Experience" },
    "DEMO-WITHDRAWN-001": { status: "withdrawn", certificateNumber: "DEMO-WITHDRAWN-001", recordType: "standard" },
  };
  const PREVIEW_SHARE = {
    "DEMO-SHARE-LINK": { status: "valid", certificateNumber: "DEMO-VALID-001", holderName: "Demo Certificate Holder", cohortLabel: "Preview Cohort", completionDate: "2026-01-15", issuedBy: "Lead Africa Network (Preview Example)" },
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
        '<div class="leap-status-head">' +
          '<span class="leap-status-icon">' + icon(opts.icon) + '</span>' +
          '<h2 class="leap-status-title">' + esc(opts.title) + '</h2>' +
        '</div>' +
        '<p class="leap-status-msg">' + esc(opts.message) + '</p>' +
        (rows ? '<div class="leap-kv-grid">' + rows + '</div>' : '') +
      '</div>';
  }

  function renderResponse(container, data, queriedRef, isPreview) {
    const status = data.status || "not_found";
    const previewNote = isPreview ? " (Preview demo example — not a live certificate.)" : "";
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
        message: (data.holderName
          ? "This authorised certificate link confirms the details the holder chose to share. Scores, reflections and attendance are never displayed."
          : "This certificate number matches a valid record. For privacy, the holder’s name is not shown on a number-only check.") + previewNote,
        fields,
      });
    } else if (status === "imported") {
      renderCard(container, {
        tone: "imported",
        icon: "warn",
        title: "Certificate Verified — Imported Record",
        message: "This record belongs to an earlier LEAP cohort imported into Lead Africa Network records. Newer platform completion metrics were not measured." + previewNote,
        fields: [
          { label: "Certificate Number", value: data.certificateNumber || queriedRef },
          { label: "Record Type", value: "Imported Record" },
          { label: "Issued By", value: data.issuedBy || "Lead Africa Network" },
        ],
      });
    } else if (status === "withdrawn") {
      renderCard(container, {
        tone: "withdrawn",
        icon: "err",
        title: "Certificate Withdrawn",
        message: "This certificate is no longer valid in Lead Africa Network records." + previewNote,
        fields: [{ label: "Certificate Number", value: data.certificateNumber || queriedRef }, { label: "Status", value: "Withdrawn" }],
      });
    } else if (status === "invalid_format") {
      renderCard(container, {
        tone: "unavailable",
        icon: "info",
        title: "Invalid Reference Format",
        message: data.error || "Please enter a valid certificate number (letters, numbers and hyphens, 5–49 characters).",
      });
    } else {
      renderCard(container, {
        tone: "not_found",
        icon: "err",
        title: "Certificate Not Found",
        message: "We could not find a matching certificate number. Please check the reference and try again." + previewNote,
        fields: queriedRef ? [{ label: "Reference Checked", value: queriedRef }] : [],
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

    // Add subtle interactive Preview Demo chips when live DB isn't connected
    fetch("/api/config")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (cfg && cfg.databaseConfigured) return;
        injectDemoBar();
      })
      .catch(injectDemoBar);

    function injectDemoBar() {
      if (document.getElementById("leap-cert-demo-bar")) return;
      const bar = document.createElement("div");
      bar.id = "leap-cert-demo-bar";
      bar.className = "leap-demo-bar";
      bar.style.marginTop = "18px";
      bar.style.marginBottom = "0";
      bar.innerHTML =
        '<span><strong>Preview examples (click to test states):</strong></span>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          '<button type="button" class="leap-demo-btn" data-demo="DEMO-VALID-001">Valid</button>' +
          '<button type="button" class="leap-demo-btn" data-demo="DEMO-IMPORTED-001">Imported</button>' +
          '<button type="button" class="leap-demo-btn" data-demo="DEMO-WITHDRAWN-001">Withdrawn</button>' +
          '<button type="button" class="leap-demo-btn" data-demo="DEMO-UNKNOWN-999">Not Found</button>' +
          '<button type="button" class="leap-demo-btn" data-share="DEMO-SHARE-LINK">Authorised Link</button>' +
        '</div>';
      form.parentNode.insertBefore(bar, resultEl);
      bar.querySelectorAll("[data-demo]").forEach(function (b) {
        b.addEventListener("click", function () {
          input.value = b.dataset.demo;
          const rec = PREVIEW_CERTS[b.dataset.demo] || { status: "not_found" };
          renderResponse(resultEl, rec, b.dataset.demo, true);
        });
      });
      bar.querySelectorAll("[data-share]").forEach(function (b) {
        b.addEventListener("click", function () {
          renderResponse(resultEl, PREVIEW_SHARE[b.dataset.share], "", true);
        });
      });
    }

    const shareToken = new URLSearchParams(window.location.search).get("share");
    if (shareToken) {
      if (PREVIEW_SHARE[shareToken]) {
        renderResponse(resultEl, PREVIEW_SHARE[shareToken], "", true);
      } else {
        fetch("/api/certificates/share/" + encodeURIComponent(shareToken))
          .then(function (r) { return r.json(); })
          .then(function (data) { renderResponse(resultEl, data, "", false); })
          .catch(function () { renderResponse(resultEl, { status: "not_found" }, "", true); });
      }
    }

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

      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Verifying…";
      try {
        const res = await fetch("/api/certificates/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ certificateNumber: raw }),
        });
        if (res.status === 503) {
          const rec = PREVIEW_CERTS[raw] || { status: "not_found" };
          renderResponse(resultEl, rec, raw, true);
        } else {
          const data = await res.json();
          renderResponse(resultEl, data, raw, false);
        }
      } catch {
        const rec = PREVIEW_CERTS[raw] || { status: "not_found" };
        renderResponse(resultEl, rec, raw, true);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

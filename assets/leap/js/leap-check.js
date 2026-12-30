/* ==========================================================================
   LEAP Experience V2 — Public Certificate Verification Controller
   - No sign-in required.
   - Production mode: calls POST /api/certificates/verify and
     GET /api/certificates/share/:token strictly; on any database/network
     error shows Verification Temporarily Unavailable.
     NEVER silently falls back to preview/mock certificates.
   - Explicit Demo mode (window.LEAP_ENV.demoMode === true, ?demo=1, or
     server ENABLE_DEMO_MODE=true): handles ALL 5 scenarios and ALL ?share=
     tokens strictly locally with zero backend /api/* requests.
   - Privacy: manual certificate number checks NEVER reveal holder name,
     private scores, attendance records, reflections, or contact details.
   ========================================================================== */
(function () {
  "use strict";

  const DEMO_CERTS = {
    "DEMO-VALID-001": { status: "valid", certificateNumber: "DEMO-VALID-001", recordType: "standard", issuedBy: "Lead Africa Network" },
    "DEMO-IMPORTED-001": { status: "imported", certificateNumber: "DEMO-IMPORTED-001", recordType: "imported", issuedBy: "Lead Africa Network" },
    "DEMO-WITHDRAWN-001": { status: "withdrawn", certificateNumber: "DEMO-WITHDRAWN-001", recordType: "standard" },
  };

  const DEMO_SHARE = {
    "DEMO-SHARE-LINK": {
      status: "valid",
      certificateNumber: "DEMO-VALID-001",
      holderName: "Demo Certificate Holder",
      programme: "LEAP (Leadership Enrichment Accelerated Program)",
      cohortLabel: "Demo Cohort",
      completionDate: "2026-01-15",
      signedBy: "Program Director",
      issuedBy: "Lead Africa Network",
    },
  };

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

  function init() {
    const form = document.getElementById("leap-check-form");
    const input = document.getElementById("leap-cert-input");
    const btn = document.getElementById("leap-cert-submit");
    const errEl = document.getElementById("err-leap-cert-input");
    const resultEl = document.getElementById("leap-check-result");
    const demoBar = document.getElementById("leap-cert-demo-bar");
    const linkDemoBox = document.getElementById("leap-check-link-demo");
    if (!form || !input || !resultEl) return;

    let demoMode = false;

    function resetCheck() {
      input.value = "";
      if (errEl) errEl.textContent = "";
      input.setAttribute("aria-invalid", "false");
      resultEl.hidden = true;
      resultEl.innerHTML = "";
      input.focus();
    }

    function renderCard(opts) {
      resultEl.hidden = false;
      const rows = (opts.fields || []).map(function (f) {
        return '<div class="leap-kv-item"><span class="leap-kv-label">' + esc(f.label) + '</span><span class="leap-kv-value">' + esc(f.value) + '</span></div>';
      }).join("");
      const demoTag = opts.isDemo ? '<span class="leap-demo-watermark" style="margin-left:auto;">Demonstration</span>' : '';
      const mailSubject = opts.refForMail
        ? "Certificate Verification Issue: " + opts.refForMail
        : "Certificate Verification Issue";
      const actionsHtml =
        '<div class="leap-check-actions">' +
          '<button type="button" class="leap-btn btn _outline-dark" data-check-again="1">Check again</button>' +
          '<a href="mailto:leap@lead-africa.com?subject=' + encodeURIComponent(mailSubject) + '" class="leap-btn btn _white">Report a problem</a>' +
        '</div>';

      resultEl.innerHTML =
        '<div class="leap-status-card leap-status-card--' + esc(opts.tone) + '" role="status" aria-live="polite">' +
          '<div class="leap-status-head" style="flex-wrap:wrap;">' +
            '<span class="leap-status-icon">' + icon(opts.icon) + '</span>' +
            '<h2 class="leap-status-title">' + esc(opts.title) + '</h2>' +
            demoTag +
          '</div>' +
          '<p class="leap-status-msg">' + esc(opts.message) + '</p>' +
          (rows ? '<div class="leap-kv-grid">' + rows + '</div>' : '') +
          actionsHtml +
        '</div>';

      const againBtn = resultEl.querySelector('[data-check-again]');
      if (againBtn) againBtn.addEventListener("click", resetCheck);
    }

    function renderLoading() {
      resultEl.hidden = false;
      resultEl.innerHTML =
        '<div class="leap-status-card leap-status-card--processing" role="status" aria-live="polite">' +
          '<div class="leap-check-loading"><span class="leap-spinner" aria-hidden="true"></span><span>Checking certificate record…</span></div>' +
        '</div>';
    }

    function renderResponse(data, queriedRef, isDemo) {
      const status = data.status || "service_unavailable";
      const note = isDemo ? " (Demonstration example — not a live certificate record.)" : "";
      if (status === "valid") {
        const fields = [
          { label: "Certificate Number", value: data.certificateNumber || queriedRef },
          { label: "Status", value: "Valid" },
          { label: "Issued By", value: data.issuedBy || "Lead Africa Network" },
        ];
        if (data.holderName) fields.push({ label: "Holder Name", value: data.holderName });
        if (data.programme) fields.push({ label: "Programme", value: data.programme });
        if (data.cohortLabel) fields.push({ label: "Cohort", value: data.cohortLabel });
        if (data.completionDate) fields.push({ label: "Completion Date", value: data.completionDate });
        if (data.signedBy) fields.push({ label: "Signed By", value: data.signedBy });
        renderCard({
          tone: "verified",
          icon: "ok",
          title: data.holderName ? "Certificate Valid — Authorised Link" : "Certificate Valid (Number Only)",
          message: (data.holderName
            ? "Lead Africa Network issued this certificate, and it has not been withdrawn. Only the fictional details permitted through this authorised demonstration link are shown. Scores, reflections and attendance are never displayed."
            : "This certificate number matches a valid record issued by Lead Africa Network and has not been withdrawn. For privacy, the holder’s name, scores, attendance, reflections and contact details are never shown on a number-only check. Open the certificate’s authorised link or QR code to view permitted holder details.") + note,
          fields: fields,
          isDemo: isDemo,
          refForMail: data.certificateNumber || queriedRef,
        });
      } else if (status === "imported") {
        renderCard({
          tone: "imported",
          icon: "warn",
          title: "Certificate Valid — Imported Record",
          message: "Completed before LEAP Experience and imported from Lead Africa Network’s earlier records. Newer 80% platform completion requirements were not measured for this certificate." + note,
          fields: [
            { label: "Certificate Number", value: data.certificateNumber || queriedRef },
            { label: "Status", value: "Valid (Imported Record)" },
            { label: "Record Type", value: "Imported from LAN records" },
            { label: "Issued By", value: data.issuedBy || "Lead Africa Network" },
          ],
          isDemo: isDemo,
          refForMail: data.certificateNumber || queriedRef,
        });
      } else if (status === "withdrawn") {
        renderCard({
          tone: "withdrawn",
          icon: "err",
          title: "Certificate Withdrawn",
          message: "This certificate has been withdrawn, so it is no longer valid in Lead Africa Network records. No holder details are shown." + note,
          fields: [
            { label: "Certificate Number", value: data.certificateNumber || queriedRef },
            { label: "Status", value: "Withdrawn (No longer valid)" },
          ],
          isDemo: isDemo,
          refForMail: data.certificateNumber || queriedRef,
        });
      } else if (status === "share_not_found") {
        renderCard({
          tone: "not_found",
          icon: "err",
          title: "Authorised Share Link Not Found",
          message: "This demonstration share token does not match any sample certificate record. Try check.html?share=DEMO-SHARE-LINK or enter a sample certificate number below." + note,
          fields: queriedRef ? [{ label: "Share Token Checked", value: queriedRef }] : [],
          isDemo: isDemo,
          refForMail: queriedRef,
        });
      } else if (status === "not_found") {
        renderCard({
          tone: "not_found",
          icon: "err",
          title: "Certificate Not Found",
          message: "No certificate matches this number. Check the number on the certificate or the link you were sent, and try again." + note,
          fields: queriedRef ? [{ label: "Reference Checked", value: queriedRef }] : [],
          isDemo: isDemo,
          refForMail: queriedRef,
        });
      } else if (status === "invalid_format") {
        renderCard({
          tone: "unavailable",
          icon: "info",
          title: "Invalid Certificate Number Format",
          message: data.error || "Please enter a valid certificate number (5–49 characters using letters, numbers, hyphens, underscores or slashes).",
          isDemo: isDemo,
          refForMail: queriedRef,
        });
      } else if (status === "rate_limited") {
        renderCard({
          tone: "unavailable",
          icon: "warn",
          title: "Too Many Requests",
          message: data.error || "Please wait a minute before trying another check.",
          isDemo: isDemo,
        });
      } else {
        renderCard({
          tone: "unavailable",
          icon: "info",
          title: "Verification Temporarily Unavailable",
          message: "We could not check certificates right now. Please try again later or email leap@lead-africa.com with the certificate number.",
          isDemo: false,
          refForMail: queriedRef,
        });
      }
    }

    (window.LEAP_MODE ? window.LEAP_MODE.getConfig() : Promise.resolve({ demoMode: false })).then(function (cfg) {
      demoMode = Boolean(cfg.demoMode);
      if (linkDemoBox) linkDemoBox.hidden = !demoMode;
      if (demoBar) {
        demoBar.hidden = !demoMode;
        if (demoMode) {
          demoBar.querySelectorAll("[data-demo]").forEach(function (b) {
            b.addEventListener("click", function () {
              const code = b.dataset.demo;
              input.value = code;
              if (errEl) errEl.textContent = "";
              input.setAttribute("aria-invalid", "false");
              renderResponse(DEMO_CERTS[code] || { status: "not_found" }, code, true);
            });
          });
          demoBar.querySelectorAll("[data-share]").forEach(function (b) {
            b.addEventListener("click", function () {
              const tok = b.dataset.share;
              input.value = "";
              if (errEl) errEl.textContent = "";
              input.setAttribute("aria-invalid", "false");
              if (DEMO_SHARE[tok]) renderResponse(DEMO_SHARE[tok], tok, true);
              else renderResponse({ status: "share_not_found" }, tok, true);
            });
          });
        }
      }

      const shareToken = new URLSearchParams(window.location.search).get("share");
      if (shareToken) {
        if (demoMode) {
          // NEVER call /api/certificates/share/* in demonstration mode!
          if (DEMO_SHARE[shareToken]) {
            renderResponse(DEMO_SHARE[shareToken], shareToken, true);
          } else {
            renderResponse({ status: "share_not_found" }, shareToken, true);
          }
        } else {
          renderLoading();
          fetch("/api/certificates/share/" + encodeURIComponent(shareToken))
            .then(function (r) { return r.json(); })
            .then(function (data) { renderResponse(data, shareToken, false); })
            .catch(function () { renderResponse({ status: "service_unavailable" }, shareToken, false); });
        }
      }
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const raw = String(input.value || "").trim().toUpperCase();
      if (errEl) errEl.textContent = "";
      input.setAttribute("aria-invalid", "false");

      if (!raw) {
        if (errEl) errEl.textContent = "Please enter a certificate number.";
        input.setAttribute("aria-invalid", "true");
        input.focus();
        return;
      }
      if (!/^[A-Z0-9][A-Z0-9\-_/]{4,48}$/.test(raw)) {
        if (errEl) errEl.textContent = "Use 5–49 letters, numbers, hyphens, underscores or slashes.";
        input.setAttribute("aria-invalid", "true");
        renderResponse({ status: "invalid_format" }, raw, demoMode);
        return;
      }

      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Checking…";
      renderLoading();

      if (demoMode) {
        setTimeout(function () {
          renderResponse(DEMO_CERTS[raw] || { status: "not_found" }, raw, true);
          btn.disabled = false;
          btn.textContent = orig;
        }, 220);
        return;
      }

      // Production mode: NO fallback to demo certificates!
      try {
        const res = await fetch("/api/certificates/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ certificateNumber: raw }),
        });
        if (!res.ok && res.status >= 500) {
          renderResponse({ status: "service_unavailable" }, raw, false);
        } else {
          const data = await res.json().catch(function () { return { status: "service_unavailable" }; });
          renderResponse(data, raw, false);
        }
      } catch {
        renderResponse({ status: "service_unavailable" }, raw, false);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

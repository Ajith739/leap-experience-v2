/* ==========================================================================
   LEAP Experience V2 — Sample Week Interactive Preview Controller
   Pure frontend in-memory state — NO personal data saved to browser storage.
   - Interactive 7-activity sample progress preview (completed / 7 * 100)
   - Reset example action
   - Non-binding Commitment Pledge preview with required-field validation
   ========================================================================== */
(function () {
  "use strict";

  const TOTAL_ACTIVITIES = 7;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (Number.isNaN(d.getTime())) return iso;
    try {
      return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    } catch {
      return iso;
    }
  }

  function initProgressPreview() {
    const checkboxes = Array.from(document.querySelectorAll(".leap-sw-check"));
    const fillEl = document.getElementById("leap-sw-bar-fill");
    const trackEl = document.getElementById("leap-sw-bar-track");
    const pctEl = document.getElementById("leap-sw-pct");
    const completedEl = document.getElementById("leap-sw-completed");
    const remainingEl = document.getElementById("leap-sw-remaining");
    const resetBtn = document.getElementById("leap-sw-reset");
    const liveEl = document.getElementById("leap-sw-live");
    if (!checkboxes.length) return;

    function update() {
      let completed = 0;
      checkboxes.forEach(function (cb) {
        const card = cb.closest(".leap-sw-activity");
        const checked = Boolean(cb.checked);
        if (checked) completed += 1;
        if (card) card.classList.toggle("is-checked", checked);
        const textSpan = cb.parentElement ? cb.parentElement.querySelector(".leap-sw-check-text") : null;
        if (textSpan) textSpan.textContent = checked ? "Done (sample)" : "Mark done";
      });

      const remaining = Math.max(0, TOTAL_ACTIVITIES - completed);
      const pct = Math.round((completed / TOTAL_ACTIVITIES) * 100);

      if (fillEl) {
        fillEl.style.width = pct + "%";
        fillEl.classList.toggle("is-complete", completed === TOTAL_ACTIVITIES);
      }
      if (trackEl) trackEl.setAttribute("aria-valuenow", String(pct));
      if (pctEl) pctEl.textContent = pct + "%";
      if (completedEl) completedEl.textContent = completed + " of " + TOTAL_ACTIVITIES;
      if (remainingEl) remainingEl.textContent = remaining + " remaining";
      if (resetBtn) resetBtn.disabled = completed === 0;
      if (liveEl) {
        liveEl.textContent = completed === TOTAL_ACTIVITIES
          ? "Sample week complete: 7 of 7 activities checked (100%). Reset any time to try again."
          : "Sample progress updated: " + completed + " of " + TOTAL_ACTIVITIES + " completed, " + remaining + " remaining (" + pct + "%).";
      }
    }

    checkboxes.forEach(function (cb) {
      cb.addEventListener("change", update);
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        checkboxes.forEach(function (cb) { cb.checked = false; });
        update();
      });
    }

    update();
  }

  function initCommitmentPledge() {
    const form = document.getElementById("leap-pledge-form");
    const nameInput = document.getElementById("leap-pledge-name");
    const dateInput = document.getElementById("leap-pledge-date");
    const confirmInput = document.getElementById("leap-pledge-confirm");
    const errName = document.getElementById("err-leap-pledge-name");
    const errDate = document.getElementById("err-leap-pledge-date");
    const errConfirm = document.getElementById("err-leap-pledge-confirm");
    const resultEl = document.getElementById("leap-pledge-result");
    if (!form || !nameInput || !dateInput || !confirmInput || !resultEl) return;

    function clearErrors() {
      [errName, errDate, errConfirm].forEach(function (el) {
        if (el) el.textContent = "";
      });
      [nameInput, dateInput, confirmInput].forEach(function (el) {
        el.setAttribute("aria-invalid", "false");
        const wrap = el.closest(".leap-field");
        if (wrap) wrap.classList.remove("has-error");
      });
    }

    function setErr(el, errEl, msg) {
      if (errEl) errEl.textContent = msg;
      el.setAttribute("aria-invalid", "true");
      const wrap = el.closest(".leap-field");
      if (wrap) wrap.classList.add("has-error");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearErrors();
      const nameVal = String(nameInput.value || "").trim();
      const dateVal = String(dateInput.value || "").trim();
      const confirmed = Boolean(confirmInput.checked);
      let firstInvalid = null;

      if (!confirmed) {
        setErr(confirmInput, errConfirm, "Please tick the box to preview confirming the commitment.");
        firstInvalid = firstInvalid || confirmInput;
      }
      if (nameVal.length < 2) {
        setErr(nameInput, errName, "Please type your full name (at least 2 characters).");
        firstInvalid = firstInvalid || nameInput;
      }
      if (!dateVal || Number.isNaN(Date.parse(dateVal))) {
        setErr(dateInput, errDate, "Please choose a date for this preview.");
        firstInvalid = firstInvalid || dateInput;
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      form.hidden = true;
      resultEl.hidden = false;
      resultEl.innerHTML =
        '<div class="leap-pledge-confirmed" role="status">' +
          '<span class="leap-sw-badge">Demonstration preview only — not signed or legally binding</span>' +
          '<h3>Commitment Preview Confirmed</h3>' +
          '<p>In the live onboarding journey, Lead Africa Network records an accepted participant’s commitment confirmation with their typed name and date. Nothing from this public preview has been saved or submitted.</p>' +
          '<p class="leap-pledge-meta">Previewed as: <strong>' + esc(nameVal) + '</strong> &middot; ' + esc(formatDisplayDate(dateVal)) + '</p>' +
          '<div class="leap-btn-row" style="margin-top:14px;">' +
            '<button type="button" class="leap-btn btn _outline-dark" id="leap-pledge-reset">Reset Pledge Preview</button>' +
          '</div>' +
        '</div>';

      const resetPledge = document.getElementById("leap-pledge-reset");
      if (resetPledge) {
        resetPledge.addEventListener("click", function () {
          resultEl.hidden = true;
          resultEl.innerHTML = "";
          form.hidden = false;
          nameInput.value = "";
          dateInput.value = "";
          confirmInput.checked = false;
          clearErrors();
          nameInput.focus();
        });
      }
    });
  }

  function init() {
    initProgressPreview();
    initCommitmentPledge();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

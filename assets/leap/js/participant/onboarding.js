/* ==========================================================================
   LEAP Experience V2 — Participant First-Sign-In Onboarding (11 Steps)
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Get Ready — Onboarding",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "First-Sign-In Onboarding" }
      ],
      prevNextOpts: {
        customNeighbors: {
          prev: { path: "/sign-in.html", label: "Sign in" },
          next: { path: "/participant/", label: "This Week dashboard" }
        }
      }
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var seed = window.LEAP_DEMO_SEED;

    // Brief skeleton load state per checklist requirement
    window.LEAP_SHELL.showSkeleton(shell.bodyEl);
    setTimeout(render, 220);

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var onb = p.onboarding || { completedSteps: [] };
      var done = onb.completedSteps || [];
      var count = done.length;
      var total = seed.ONBOARDING_STEPS.length; // 11
      var pct = Math.round((count / total) * 100);
      var allDone = count >= total;

      var stepsHtml = seed.ONBOARDING_STEPS.map(function (st) {
        var isDone = done.indexOf(st.id) !== -1;
        var extra = "";
        if (st.id === 1) {
          extra =
            '<div class="lms-card lms-card--warm lms-card--tight" style="margin-top:10px;">' +
              '<p style="margin:0 0 8px;font-size:13px;line-height:1.5;font-style:italic;">“' + esc(seed.COMMITMENT_TEXT) + '”</p>' +
              '<div class="lms-row" style="gap:8px;">' +
                '<input class="lms-input" id="onb-commit-name" placeholder="Type your full name to sign" value="' + esc(p.commitmentSignedName || "") + '" style="max-width:260px;min-height:34px;">' +
                '<span class="lms-subtle">' + (p.commitmentSigned ? "Signed " + esc(p.commitmentSignedDate) : "Not yet signed") + '</span>' +
              '</div>' +
              '<p class="lms-subtle" style="margin:6px 0 0;">Pending LAN approval: confirm final “in person or online” wording before launch.</p>' +
            '</div>';
        } else if (st.id === 2) {
          extra =
            '<div style="margin-top:8px;max-width:340px;">' +
              '<select class="lms-select" id="onb-tz" aria-label="Select time zone" style="min-height:36px;">' +
                seed.TIMEZONES.map(function (tz) {
                  return '<option value="' + esc(tz.id) + '"' + (p.timezone === tz.id ? " selected" : "") + '>' + esc(tz.label) + '</option>';
                }).join("") +
              '</select>' +
            '</div>';
        } else if (st.id === 3) {
          extra =
            '<div style="margin-top:8px;max-width:340px;">' +
              '<input class="lms-input" id="onb-mentor" placeholder="e.g. Rev. Samuel Kimani (Senior Pastor)" value="' + esc(p.sponsorMentor || "") + '" style="min-height:36px;">' +
            '</div>';
        } else if (st.id === 4) {
          extra = '<div style="margin-top:8px;"><a href="plan.html" class="lms-btn lms-btn--outline lms-btn--sm">Open My Plan (PDP)</a></div>';
        } else if (st.id === 8) {
          extra = '<div style="margin-top:8px;"><a href="calendar.html" class="lms-btn lms-btn--outline lms-btn--sm">Review 12-Week Calendar</a></div>';
        } else if (st.id === 9) {
          extra = '<div style="margin-top:8px;"><a href="session.html?session=1" class="lms-btn lms-btn--outline lms-btn--sm">Inspect Session 1 Details</a></div>';
        } else if (st.id === 10) {
          extra =
            '<div class="lms-row" style="margin-top:8px;gap:14px;">' +
              '<label class="lms-check-row" style="font-size:12.5px;"><input type="checkbox" class="onb-rem" data-key="mondayReadings"' + (p.reminders.mondayReadings ? " checked" : "") + '><span>Monday readings</span></label>' +
              '<label class="lms-check-row" style="font-size:12.5px;"><input type="checkbox" class="onb-rem" data-key="reflectionDeadline"' + (p.reminders.reflectionDeadline ? " checked" : "") + '><span>Reflection deadline</span></label>' +
              '<label class="lms-check-row" style="font-size:12.5px;"><input type="checkbox" class="onb-rem" data-key="session24h"' + (p.reminders.session24h ? " checked" : "") + '><span>24h session reminder</span></label>' +
            '</div>';
        }

        return (
          '<article class="pt-onb-step' + (isDone ? " is-done" : "") + '">' +
            '<div class="pt-onb-step__num">' + (isDone ? "✓" : st.id) + '</div>' +
            '<div>' +
              '<div class="lms-row" style="gap:8px;margin-bottom:3px;">' +
                '<strong style="font-size:14.5px;color:#0C0C0C;">' + esc(st.title) + '</strong>' +
                '<span class="lms-badge lms-badge--neutral">' + esc(st.category) + '</span>' +
              '</div>' +
              '<p style="margin:0;font-size:13.25px;color:#595959;line-height:1.45;">' + esc(st.description) + '</p>' +
              extra +
            '</div>' +
            '<button type="button" class="lms-btn ' + (isDone ? "lms-btn--ok" : "lms-btn--dark") + ' lms-btn--sm" data-toggle-step="' + st.id + '">' +
              (isDone ? "Completed" : "Mark done") +
            '</button>' +
          '</article>'
        );
      }).join("");

      var donutHtml = window.LEAP_MOTION
        ? window.LEAP_MOTION.buildDonutSvg(pct, { size: 78, stroke: 7, color: allDone ? "#1F7A46" : "#F44A27", show80Tick: false })
        : "";

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-card lms-card--dark">' +
            '<div class="lms-row lms-row--between" style="margin-bottom:12px;align-items:center;">' +
              '<div>' +
                '<p class="lms-eyebrow" style="color:#FFA392;">First-Sign-In Checklist · Pending Approval Notices Preserved</p>' +
                '<h2 class="lms-h1 lms-h1--serif" style="margin:0 0 4px;color:#FFFFFF;">Welcome, ' + esc(p.firstName || p.name) + '</h2>' +
                '<p class="lms-lead" style="color:rgba(244,240,249,0.8);">Complete these 11 steps within two weeks of acceptance to prepare for Cohort 26-02.</p>' +
              '</div>' +
              '<div class="lms-row" style="gap:14px;align-items:center;">' +
                (donutHtml ? '<div style="background:rgba(255,255,255,0.96);border-radius:50%;padding:2px;">' + donutHtml + '</div>' : "") +
                '<div style="text-align:right;">' +
                  '<div style="font-size:24px;font-weight:700;color:#FFFFFF;line-height:1.1;" id="onb-count-label">' + count + ' of ' + total + ' done</div>' +
                  '<div style="font-size:12px;color:rgba(244,240,249,0.72);">' + pct + '% complete</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="lms-progress-track lms-progress-track--lg" style="background:rgba(255,255,255,0.16);" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + count + '" aria-label="Onboarding progress">' +
              '<div class="lms-progress-fill' + (allDone ? " lms-progress-fill--ok" : "") + '" style="width:' + pct + '%;"></div>' +
            '</div>' +
            '<div class="lms-row" style="margin-top:14px;justify-content:space-between;">' +
              '<div class="lms-row" style="gap:8px;">' +
                '<a href="index.html" class="lms-btn lms-btn--outline lms-btn--sm" style="background:rgba(255,255,255,0.1);color:#FFFFFF;border-color:rgba(255,255,255,0.28);">Finish later</a>' +
                '<button type="button" class="lms-btn lms-btn--ghost lms-btn--sm" style="color:rgba(255,255,255,0.8);" id="onb-reset-steps">Reset to 0 of 11</button>' +
              '</div>' +
              '<a href="index.html" class="lms-btn lms-btn--primary lms-btn--sm">Continue to This Week</a>' +
            '</div>' +
          '</div>' +
          (allDone
            ? '<div class="lms-alert lms-alert--ok">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Onboarding complete (11 of 11 done).</strong> You are ready to begin learning in Cohort 26-02. <a href="index.html" style="text-decoration:underline;font-weight:600;">Continue to This Week →</a></div></div>'
            : '<div class="lms-alert lms-alert--warn">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Pending client approval notice:</strong> Final commitment wording, official WhatsApp invite links, and exact cohort dates await confirmation from Lead Africa Network. Demo records are stored locally in your browser only.</div></div>'
          ) +
          '<div class="lms-stack-sm">' + stepsHtml + '</div>' +
          '<div class="lms-row lms-row--between" style="padding-top:4px;">' +
            '<span class="lms-subtle">Need help getting started? Email <a href="mailto:leap@lead-africa.com?subject=LEAP%20Support%20Enquiry" style="text-decoration:underline;">leap@lead-africa.com</a></span>' +
            '<a href="index.html" class="lms-btn lms-btn--primary">Continue to This Week</a>' +
          '</div>' +
        '</div>';

      // Bind actions
      shell.bodyEl.querySelectorAll("[data-toggle-step]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var stepId = Number(btn.getAttribute("data-toggle-step"));
          if (stepId === 1) {
            var nameEl = document.getElementById("onb-commit-name");
            var sig = nameEl ? nameEl.value.trim() : "";
            if (!sig && done.indexOf(1) === -1) {
              window.LEAP_SHELL.toast("Please type your full name to sign the commitment first.", "err");
              if (nameEl) nameEl.focus();
              return;
            }
          }
          window.LEAP_STORE.mutate(function (st) {
            var rec = st.participants.find(function (x) { return x.id === pId; });
            if (!rec) return;
            rec.onboarding = rec.onboarding || { completedSteps: [] };
            var idx = rec.onboarding.completedSteps.indexOf(stepId);
            if (idx === -1) {
              rec.onboarding.completedSteps.push(stepId);
              rec.onboarding.completedSteps.sort(function (a, b) { return a - b; });
              if (stepId === 1) {
                var n = document.getElementById("onb-commit-name");
                rec.commitmentSigned = true;
                rec.commitmentSignedName = n ? n.value.trim() : rec.name;
                rec.commitmentSignedDate = new Date().toISOString().slice(0, 10);
              }
            } else {
              rec.onboarding.completedSteps.splice(idx, 1);
            }
            if (stepId === 2) {
              var tz = document.getElementById("onb-tz");
              if (tz) rec.timezone = tz.value;
            }
            if (stepId === 3) {
              var mn = document.getElementById("onb-mentor");
              if (mn) rec.sponsorMentor = mn.value.trim();
            }
            rec.onboarding.completedAt = rec.onboarding.completedSteps.length === 11 ? new Date().toISOString() : null;
          });
          render();
        });
      });

      var tzEl = document.getElementById("onb-tz");
      if (tzEl) tzEl.addEventListener("change", function () {
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (rec) rec.timezone = tzEl.value;
        });
        window.LEAP_SHELL.toast("Time zone saved: " + tzEl.value, "ok");
      });

      var mnEl = document.getElementById("onb-mentor");
      if (mnEl) mnEl.addEventListener("change", function () {
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (rec) rec.sponsorMentor = mnEl.value.trim();
        });
      });

      shell.bodyEl.querySelectorAll(".onb-rem").forEach(function (cb) {
        cb.addEventListener("change", function () {
          var key = cb.getAttribute("data-key");
          window.LEAP_STORE.mutate(function (st) {
            var rec = st.participants.find(function (x) { return x.id === pId; });
            if (rec && rec.reminders) rec.reminders[key] = cb.checked;
          });
          window.LEAP_SHELL.toast("Reminder preference updated.", "ok");
        });
      });

      var resetBtn = document.getElementById("onb-reset-steps");
      if (resetBtn) resetBtn.addEventListener("click", function () {
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (rec) {
            rec.onboarding = { completedSteps: [], completedAt: null };
            rec.commitmentSigned = false;
            rec.commitmentSignedName = "";
            rec.commitmentSignedDate = "";
          }
        });
        render();
        window.LEAP_SHELL.toast("Onboarding checklist reset to 0 of 11.", "ok");
      });

      if (window.LEAP_MOTION) window.LEAP_MOTION.animateDonuts(shell.bodyEl);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

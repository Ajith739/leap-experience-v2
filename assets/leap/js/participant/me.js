/* ==========================================================================
   LEAP Experience V2 — My Account (/me)
   Profile editing, reminders, signed commitment, certificate, payment &
   receipts, demo data export & delete, updates, and sign out.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "My Account",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "My Account" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var prog = window.LEAP_STORE.getParticipantProgress(pId);
      var receipts = s.receipts.filter(function (r) { return r.participantId === p.id; });
      var cohort = window.LEAP_STORE.getCohort(p.cohortId);

      shell.bodyEl.innerHTML =
        '<div class="lms-grid-main-side">' +
          '<div class="lms-stack">' +
            '<div class="lms-card">' +
              '<div class="lms-card__head"><h2 class="lms-card__title">Your Details</h2><span class="lms-badge lms-badge--neutral">ID: ' + esc(p.leapCode) + '</span></div>' +
              '<div class="lms-stack-sm">' +
                '<div class="lms-row lms-row--between" style="padding:8px 0;border-bottom:1px solid #E1E1DD;"><div><div class="lms-subtle">Name</div><strong>' + esc(p.name) + '</strong></div><button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-edit="name">Change name</button></div>' +
                '<div class="lms-row lms-row--between" style="padding:8px 0;border-bottom:1px solid #E1E1DD;"><div><div class="lms-subtle">Email</div><strong>' + esc(p.email) + '</strong></div><button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-edit="email">Change email</button></div>' +
                '<div class="lms-row lms-row--between" style="padding:8px 0;border-bottom:1px solid #E1E1DD;"><div><div class="lms-subtle">Phone</div><strong>' + esc(p.phone) + '</strong></div><button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-edit="phone">Change phone</button></div>' +
                '<div class="lms-row lms-row--between" style="padding:8px 0;"><div><div class="lms-subtle">Time zone</div><strong>' + esc(p.timezone) + '</strong></div><select id="me-tz" class="lms-select" style="width:auto;max-width:260px;min-height:34px;">' +
                  window.LEAP_DEMO_SEED.TIMEZONES.map(function (tz) { return '<option value="' + esc(tz.id) + '"' + (p.timezone === tz.id ? " selected" : "") + '>' + esc(tz.label) + '</option>'; }).join("") +
                '</select></div>' +
              '</div>' +
            '</div>' +

            '<div class="lms-card">' +
              '<h2 class="lms-card__title" style="margin-bottom:8px;">Reminders (by email)</h2>' +
              '<p class="lms-subtle" style="margin:0 0 12px;">In production, reminder emails come from <strong>leap@lead-africa.com</strong>.</p>' +
              '<div class="lms-stack-sm" style="margin-bottom:14px;">' +
                '<label class="lms-check-row"><input type="checkbox" class="me-rem" data-k="mondayReadings"' + (p.reminders.mondayReadings ? " checked" : "") + '><span>Email me reminders for Monday chapter releases</span></label>' +
                '<label class="lms-check-row"><input type="checkbox" class="me-rem" data-k="reflectionDeadline"' + (p.reminders.reflectionDeadline ? " checked" : "") + '><span>Reflection deadline reminders</span></label>' +
                '<label class="lms-check-row"><input type="checkbox" class="me-rem" data-k="session24h"' + (p.reminders.session24h ? " checked" : "") + '><span>24-hour live session reminder</span></label>' +
                '<label class="lms-check-row"><input type="checkbox" class="me-rem" data-k="weeklyDigest"' + (p.reminders.weeklyDigest ? " checked" : "") + '><span>Also send a short summary each Monday (optional)</span></label>' +
              '</div>' +
              '<button type="button" class="lms-btn lms-btn--dark lms-btn--sm" id="me-save-rem">Save reminders</button>' +
            '</div>' +

            '<div class="lms-card">' +
              '<div class="lms-card__head"><h2 class="lms-card__title">Signed Commitment</h2><span class="lms-badge lms-badge--neutral">Read only</span></div>' +
              '<p style="margin:0 0 6px;font-size:13.5px;">Signed as: <strong>' + esc(p.commitmentSignedName || "Not signed") + '</strong> · Date: <strong>' + esc(p.commitmentSignedDate || "—") + '</strong></p>' +
              '<details style="margin-top:8px;"><summary style="cursor:pointer;font-size:13.5px;font-weight:600;color:#C93618;">Read what you signed</summary><p style="font-size:13px;color:#595959;line-height:1.55;margin:8px 0 0;">' + esc(window.LEAP_DEMO_SEED.COMMITMENT_TEXT) + '</p></details>' +
            '</div>' +

            '<div class="lms-card">' +
              '<h2 class="lms-card__title" style="margin-bottom:8px;">Payment &amp; Receipts (Read only demo record)</h2>' +
              (receipts.length
                ? receipts.map(function (rc) {
                    return '<div class="lms-row lms-row--between" style="padding:10px 12px;background:#F8F7F3;border:1px solid #E1E1DD;border-radius:10px;">' +
                      '<div><strong>' + esc(rc.reference) + ' — US$' + rc.amountUsd + '</strong><div class="lms-subtle">' + esc(rc.method) + ' · ' + esc(rc.date) + ' · ' + esc(rc.note) + '</div></div>' +
                      '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-dl-rcp="' + esc(rc.id) + '">Download receipt</button>' +
                    '</div>';
                  }).join("")
                : '<p class="lms-subtle" style="margin:0;">Plan: ' + esc(p.paymentPlan) + ' · No demo receipt attached.</p>'
              ) +
            '</div>' +

            '<div class="lms-card">' +
              '<h2 class="lms-card__title" style="margin-bottom:8px;">Your Data</h2>' +
              '<p class="lms-subtle" style="margin:0 0 12px;">Actions below affect <strong>fictional demonstration records only</strong>. Production deletion/export requests are processed by Lead Africa Network within 30 days (certificates kept permanently; payment records kept 7 years per law).</p>' +
              '<div class="lms-row">' +
                '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="me-export-data">Download my data (JSON)</button>' +
                '<button type="button" class="lms-btn lms-btn--danger lms-btn--sm" id="me-delete-data">Delete my demo data</button>' +
                '<a href="../privacy-policy.html" class="lms-btn lms-btn--ghost lms-btn--sm">Read Privacy Notice</a>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lms-stack">' +
            '<div class="lms-card lms-card--plum-soft">' +
              '<h2 class="lms-card__title" style="margin-bottom:8px;">Your Programme</h2>' +
              '<p style="margin:0 0 6px;font-size:13.5px;">Cohort: <strong>' + esc(cohort.name) + '</strong></p>' +
              '<p style="margin:0 0 6px;font-size:13.5px;">Peer group: <strong>' + esc(p.peerGroup) + '</strong></p>' +
              '<p style="margin:0 0 6px;font-size:13.5px;">Facilitator: <strong>' + esc(cohort.facilitatorName) + '</strong></p>' +
              '<p style="margin:0 0 12px;font-size:13.5px;">Certificate: <strong>' + (prog.certificateEligible ? "Eligible (pending signature)" : "Not available yet") + '</strong></p>' +
              '<div class="lms-stack-sm">' +
                '<a href="progress.html" class="lms-btn lms-btn--dark lms-btn--sm lms-btn--block">See My Progress</a>' +
                '<button type="button" class="lms-btn lms-btn--danger lms-btn--sm lms-btn--block" id="me-signout">Sign out</button>' +
              '</div>' +
            '</div>' +
            '<div class="lms-card">' +
              '<h2 class="lms-card__title" style="margin-bottom:8px;">Recent Updates</h2>' +
              '<div class="lms-stack-sm">' +
                s.notifications.filter(function (n) { return n.role === "participant"; }).slice(0, 4).map(function (n) {
                  return '<div style="font-size:13px;padding-bottom:8px;border-bottom:1px solid #E1E1DD;"><strong>' + esc(n.title) + '</strong><div class="lms-subtle">' + esc(n.meta) + '</div></div>';
                }).join("") +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-edit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var field = btn.getAttribute("data-edit");
          var cur = p[field] || "";
          var modal = window.LEAP_SHELL.openModal({
            title: "Update " + field,
            bodyHtml:
              '<form id="edit-f" class="lms-stack-sm">' +
                '<p class="lms-subtle" style="margin:0;">Demo update only. Whether name changes require LAN approval in production awaits confirmation.</p>' +
                '<input class="lms-input" id="edit-val" value="' + esc(cur) + '" required>' +
                '<button type="submit" class="lms-btn lms-btn--primary">Save</button>' +
              '</form>'
          });
          modal.el.querySelector("#edit-f").addEventListener("submit", function (e) {
            e.preventDefault();
            var val = modal.el.querySelector("#edit-val").value.trim();
            if (!val) return;
            window.LEAP_STORE.mutate(function (st) {
              var rec = st.participants.find(function (x) { return x.id === pId; });
              if (rec) rec[field] = val;
            });
            modal.close();
            window.LEAP_SHELL.toast("Updated " + field + " in demo record.", "ok");
            render();
          });
        });
      });

      document.getElementById("me-tz").addEventListener("change", function (e) {
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (rec) rec.timezone = e.target.value;
        });
        window.LEAP_SHELL.toast("Time zone saved.", "ok");
      });

      document.getElementById("me-save-rem").addEventListener("click", function () {
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (!rec) return;
          shell.bodyEl.querySelectorAll(".me-rem").forEach(function (cb) {
            rec.reminders[cb.getAttribute("data-k")] = cb.checked;
          });
        });
        window.LEAP_SHELL.toast("Reminder preferences saved.", "ok");
      });

      shell.bodyEl.querySelectorAll("[data-dl-rcp]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rc = receipts.find(function (x) { return x.id === btn.getAttribute("data-dl-rcp"); });
          if (!rc) return;
          var txt = "LEAP Experience — DEMONSTRATION RECEIPT\nNot a real financial document.\n\nReference: " + rc.reference + "\nParticipant: " + p.name + "\nAmount: US$" + rc.amountUsd + "\nMethod: " + rc.method + "\nDate: " + rc.date + "\n";
          window.LEAP_SHELL.downloadBlob(rc.reference + ".txt", txt, "text/plain");
          window.LEAP_SHELL.toast("Demo receipt downloaded.", "ok");
        });
      });

      document.getElementById("me-export-data").addEventListener("click", function () {
        var data = window.LEAP_STORE.exportUserDemoData(pId);
        window.LEAP_SHELL.downloadBlob("leap-my-demo-data.json", JSON.stringify(data, null, 2), "application/json");
        window.LEAP_SHELL.toast("Exported fictional demonstration data.", "ok");
      });

      document.getElementById("me-delete-data").addEventListener("click", function () {
        if (!window.confirm("Demonstration action: Clear only YOUR fictional participant data (readings, reflections, My Plan, and notifications for " + p.name + ")? Other cohort members remain intact. Certificates/receipts stay read-only per draft retention rules.")) return;
        window.LEAP_STORE.mutate(function (st) {
          var rec = st.participants.find(function (x) { return x.id === pId; });
          if (rec) {
            rec.readings = {};
            rec.sponsorMentor = "";
            rec.phone = "(deleted in demo)";
            rec.dataDeletedDemo = true;
          }
          st.reflections = st.reflections.filter(function (r) { return r.participantId !== pId; });
          delete st.plan[pId];
          st.notifications = st.notifications.filter(function (n) { return n.participantId !== pId; });
        });
        window.LEAP_SHELL.toast("Individual fictional account data cleared for " + p.name + ".", "ok");
        render();
      });

      document.getElementById("me-signout").addEventListener("click", function () {
        window.LEAP_AUTH.signOut("/sign-in.html");
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ==========================================================================
   LEAP Experience V2 — Staff Registrations & Payment Separation
   Payment verification and application approval are STRICTLY separate.
   Approving an applicant adds a fictional participant to the assigned cohort.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Registrations",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Registrations" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var statusFilter = "all";
    var search = "";

    function render() {
      var s = window.LEAP_STORE.getState();
      var q = search.trim().toLowerCase();
      var apps = s.applications.filter(function (a) {
        if (statusFilter !== "all" && a.status !== statusFilter) return false;
        if (q && (a.firstName + " " + a.lastName + " " + a.email + " " + a.reference).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });

      var rowsHtml = apps.length
        ? apps.map(function (a) {
            var payBadge = a.paymentStatus === "verified"
              ? '<span class="lms-badge lms-badge--ok">Payment verified</span>'
              : '<span class="lms-badge lms-badge--warn">Payment reported (unverified)</span>';
            var appBadge = a.status === "approved"
              ? '<span class="lms-badge lms-badge--ok">Approved</span>'
              : (a.status === "declined" ? '<span class="lms-badge lms-badge--err">Declined</span>'
                : (a.status === "question_asked" ? '<span class="lms-badge lms-badge--info">Question asked</span>' : '<span class="lms-badge lms-badge--orange">Under review</span>'));

            return (
              '<article class="lms-card">' +
                '<div class="lms-row lms-row--between" style="margin-bottom:8px;">' +
                  '<div><strong style="font-size:16px;">' + esc(a.firstName + " " + a.lastName) + '</strong> <span class="lms-subtle">· ' + esc(a.reference) + ' · Applied ' + esc(a.submittedAt) + '</span></div>' +
                  '<div class="lms-row" style="gap:6px;">' + payBadge + appBadge + '</div>' +
                '</div>' +
                '<div class="lms-grid-2" style="font-size:13.5px;margin-bottom:12px;">' +
                  '<div><strong>Contact:</strong> ' + esc(a.email) + ' · ' + esc(a.phone) + ' (' + esc(a.location) + ')<br><strong>Referee:</strong> ' + esc(a.refereeName) + ' (' + esc(a.refereeEmail) + ')</div>' +
                  '<div><strong>Payment:</strong> ' + esc(a.paymentMethod) + ' · US$' + a.paymentAmount + ' (' + esc(a.paymentPlan) + ')<br><strong>Code:</strong> <span class="lms-mono">' + esc(a.paymentCode) + '</span> · Date ' + esc(a.paymentDate) + '</div>' +
                '</div>' +
                '<p style="margin:0 0 6px;font-size:13.5px;"><strong>Values:</strong> ' + esc(a.valuesSummary) + '</p>' +
                '<p style="margin:0 0 12px;font-size:13.5px;"><strong>Goals:</strong> ' + esc(a.goalsSummary) + '</p>' +
                (a.notes ? '<p class="lms-subtle" style="margin:0 0 12px;"><strong>Staff note:</strong> ' + esc(a.notes) + '</p>' : "") +
                '<div class="lms-row lms-row--between" style="padding-top:12px;border-top:1px solid #E1E1DD;gap:10px;">' +
                  '<div class="lms-row" style="gap:8px;">' +
                    (a.paymentStatus !== "verified"
                      ? '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-verify-pay="' + esc(a.id) + '">Verify payment (demo)</button>'
                      : '<span class="lms-subtle">Payment checked separately ✓</span>') +
                  '</div>' +
                  '<div class="lms-row" style="gap:8px;">' +
                    (a.status !== "approved" && a.status !== "declined"
                      ? '<select class="lms-select" data-cohort-for="' + esc(a.id) + '" style="width:auto;min-height:32px;font-size:12.5px;">' +
                          s.cohorts.filter(function (c) { return c.status === "active" || c.status === "planned"; }).map(function (c) {
                            return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>';
                          }).join("") +
                        '</select>' +
                        '<button type="button" class="lms-btn lms-btn--primary lms-btn--sm" data-approve="' + esc(a.id) + '">Approve &amp; assign cohort</button>' +
                        '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-ask="' + esc(a.id) + '">Ask a question</button>' +
                        '<button type="button" class="lms-btn lms-btn--danger lms-btn--sm" data-decline="' + esc(a.id) + '">Decline</button>'
                      : '<span class="lms-subtle">' + (a.status === "approved" ? "Assigned to cohort: " + esc(a.assignedCohortId) : "Application declined") + '</span>') +
                  '</div>' +
                '</div>' +
              '</article>'
            );
          }).join("")
        : '<div class="lms-empty"><h3 class="lms-empty__title">No applications match</h3></div>';

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--warn">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Separate decisions rule:</strong> Verifying a reported payment (e.g. M-Pesa till code) does <strong>not</strong> approve the application. Admissions decisions are recorded separately below.</div></div>' +
          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:10px;">' +
              '<div class="lms-tabs">' +
                [["all", "All (" + s.applications.length + ")"], ["under_review", "Under review"], ["question_asked", "Question asked"], ["approved", "Approved"], ["declined", "Declined"]].map(function (t) {
                  return '<button type="button" class="lms-tab' + (statusFilter === t[0] ? " is-active" : "") + '" data-st="' + t[0] + '">' + esc(t[1]) + '</button>';
                }).join("") +
              '</div>' +
              '<input class="lms-input" id="reg-search" placeholder="Search name, email or ref…" value="' + esc(search) + '" style="max-width:240px;min-height:36px;">' +
            '</div>' +
          '</div>' +
          '<div class="lms-stack">' + rowsHtml + '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-st]").forEach(function (b) {
        b.addEventListener("click", function () { statusFilter = b.getAttribute("data-st"); render(); });
      });

      document.getElementById("reg-search").addEventListener("input", function (e) {
        search = e.target.value;
        var pos = e.target.selectionStart;
        render();
        var el = document.getElementById("reg-search");
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });

      shell.bodyEl.querySelectorAll("[data-verify-pay]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-verify-pay");
          window.LEAP_STORE.mutate(function (st) {
            var a = st.applications.find(function (x) { return x.id === id; });
            if (a) a.paymentStatus = "verified";
          });
          window.LEAP_SHELL.toast("Payment marked verified (application decision still separate).", "ok");
          render();
        });
      });

      shell.bodyEl.querySelectorAll("[data-approve]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-approve");
          var sel = shell.bodyEl.querySelector('[data-cohort-for="' + id + '"]');
          var cid = sel ? sel.value : "cohort-26-02";
          window.LEAP_STORE.mutate(function (st) {
            var a = st.applications.find(function (x) { return x.id === id; });
            if (!a) return;
            a.status = "approved";
            a.assignedCohortId = cid;
            var newPid = "p-app-" + Date.now();
            if (!st.participants.some(function (p) { return p.email === a.email; })) {
              st.participants.push({
                id: newPid,
                leapCode: "LEAP-NEW-" + String(st.participants.length + 1),
                firstName: a.firstName,
                lastName: a.lastName,
                name: a.firstName + " " + a.lastName,
                email: a.email,
                phone: a.phone,
                location: a.location,
                timezone: "Africa/Nairobi",
                cohortId: cid,
                peerGroup: "Unassigned",
                role: "participant",
                lastActiveDaysAgo: 0,
                paymentPlan: a.paymentPlan,
                paymentStatus: a.paymentStatus,
                commitmentSigned: false,
                commitmentSignedName: "",
                commitmentSignedDate: "",
                reminders: { mondayReadings: true, reflectionDeadline: true, session24h: true, session1h: true, messagesEmail: true, weeklyDigest: false },
                onboarding: { completedSteps: [], completedAt: null },
                readings: {},
                attendance: {},
                reflSeedCount: 0
              });
            }
          });
          window.LEAP_SHELL.toast("Application approved and fictional participant added to assigned cohort.", "ok");
          render();
        });
      });

      shell.bodyEl.querySelectorAll("[data-ask]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-ask");
          window.LEAP_STORE.mutate(function (st) {
            var a = st.applications.find(function (x) { return x.id === id; });
            if (a) { a.status = "question_asked"; a.notes = "Follow-up question flagged in demo mode."; }
          });
          window.LEAP_SHELL.toast("Status set to Question asked (demo).", "ok");
          render();
        });
      });

      shell.bodyEl.querySelectorAll("[data-decline]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-decline");
          window.LEAP_STORE.mutate(function (st) {
            var a = st.applications.find(function (x) { return x.id === id; });
            if (a) a.status = "declined";
          });
          window.LEAP_SHELL.toast("Application declined in demo records.", "ok");
          render();
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

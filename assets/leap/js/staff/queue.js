/* ==========================================================================
   LEAP Experience V2 — Staff Work Queue
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "staff",
      title: "Work Queue",
      breadcrumbs: [{ label: "Staff Portal", href: "/staff/dashboard.html" }, { label: "Work Queue" }]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var typeFilter = "all";
    var ownerFilter = "anyone";

    function render() {
      var s = window.LEAP_STORE.getState();
      var stats = window.LEAP_STORE.getCohortStats("cohort-26-02");
      var openItems = s.staffQueue.filter(function (q) { return q.status === "open"; });
      var filtered = s.staffQueue.filter(function (q) {
        if (typeFilter !== "all" && q.type !== typeFilter) return false;
        if (ownerFilter === "me" && q.assignedTo !== "me") return false;
        return true;
      });

      var tabs = [
        { id: "all", label: "All (" + s.staffQueue.length + ")" },
        { id: "reflection", label: "Reflections" },
        { id: "alert", label: "Alerts" },
        { id: "attendance", label: "Attendance" },
        { id: "registration", label: "Registrations" }
      ].map(function (t) {
        return '<button type="button" class="lms-tab' + (typeFilter === t.id ? " is-active" : "") + '" data-qtype="' + t.id + '">' + esc(t.label) + '</button>';
      }).join("");

      var rowsHtml = filtered.length
        ? filtered.map(function (q) {
            var isOpen = q.status === "open";
            return (
              '<div class="st-queue-item' + (isOpen && q.priority === "high" ? " is-urgent" : "") + (!isOpen ? " is-resolved" : "") + '">' +
                '<div>' +
                  '<div class="lms-row" style="gap:6px;margin-bottom:4px;">' +
                    '<span class="lms-badge ' + (q.type === "alert" ? "lms-badge--err" : (q.type === "reflection" ? "lms-badge--orange" : "lms-badge--info")) + '">' + esc(q.type) + '</span>' +
                    '<span class="lms-badge lms-badge--neutral">' + esc(q.ownerName) + '</span>' +
                    '<span class="lms-subtle">' + esc(q.ageLabel) + '</span>' +
                    (!isOpen ? '<span class="lms-badge lms-badge--ok">Done</span>' : "") +
                  '</div>' +
                  '<strong style="font-size:14.5px;color:#0C0C0C;display:block;">' + esc(q.title) + '</strong>' +
                  '<div class="lms-subtle">' + esc(q.participantName) + ' — ' + esc(q.reason) + '</div>' +
                '</div>' +
                '<div class="lms-row" style="gap:6px;">' +
                  (q.participantId && isOpen ? '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-nudge="' + esc(q.participantId) + '">Nudge</button>' : "") +
                  (q.assignedTo !== "me" && isOpen ? '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-assign="' + esc(q.id) + '">Assign to me</button>' : "") +
                  '<a href="' + esc(window.LEAP_ROUTER.resolveUrl(q.link)) + '" class="lms-btn lms-btn--dark lms-btn--sm">Open</a>' +
                  (isOpen ? '<button type="button" class="lms-btn lms-btn--ok lms-btn--sm" data-done="' + esc(q.id) + '">Done</button>' : "") +
                '</div>' +
              '</div>'
            );
          }).join("")
        : '<div class="lms-empty"><h3 class="lms-empty__title">No tasks match these filters</h3><p class="lms-empty__text">Switch owner or type tabs to view other queue items.</p></div>';

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-grid-4">' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Open Tasks</div><div class="lms-kpi__value">' + openItems.length + '</div><div class="lms-kpi__sub">Needs attention</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Flagged Alerts</div><div class="lms-kpi__value">' + stats.flagged + '<span style="font-size:15px;color:#6E6E6A;"> of ' + stats.count + '</span></div><div class="lms-kpi__sub">On track: ' + stats.onTrack + ' · At risk: ' + stats.atRisk + '</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">At Risk (2+ triggers)</div><div class="lms-kpi__value">' + stats.atRisk + '</div><div class="lms-kpi__sub">Follow-up recommended</div></div>' +
            '<div class="lms-kpi"><div class="lms-kpi__label">Needs Follow-Up</div><div class="lms-kpi__value">' + stats.followUp + '</div><div class="lms-kpi__sub">1 risk trigger active</div></div>' +
          '</div>' +

          '<div class="lms-card lms-card--tight">' +
            '<div class="lms-row lms-row--between" style="gap:10px;">' +
              '<div class="lms-tabs" role="tablist">' + tabs + '</div>' +
              '<div class="lms-tabs" role="tablist" aria-label="Owner filter">' +
                '<button type="button" class="lms-tab' + (ownerFilter === "me" ? " is-active" : "") + '" data-owner="me">Me</button>' +
                '<button type="button" class="lms-tab' + (ownerFilter === "anyone" ? " is-active" : "") + '" data-owner="anyone">Anyone</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lms-stack-sm">' + rowsHtml + '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-qtype]").forEach(function (b) {
        b.addEventListener("click", function () { typeFilter = b.getAttribute("data-qtype"); render(); });
      });
      shell.bodyEl.querySelectorAll("[data-owner]").forEach(function (b) {
        b.addEventListener("click", function () { ownerFilter = b.getAttribute("data-owner"); render(); });
      });
      shell.bodyEl.querySelectorAll("[data-assign]").forEach(function (b) {
        b.addEventListener("click", function () {
          var qid = b.getAttribute("data-assign");
          window.LEAP_STORE.mutate(function (st) {
            var item = st.staffQueue.find(function (x) { return x.id === qid; });
            if (item) { item.assignedTo = "me"; item.ownerName = shell.session.name; }
          });
          window.LEAP_SHELL.toast("Task assigned to you.", "ok");
          render();
        });
      });
      shell.bodyEl.querySelectorAll("[data-done]").forEach(function (b) {
        b.addEventListener("click", function () {
          var qid = b.getAttribute("data-done");
          window.LEAP_STORE.mutate(function (st) {
            var item = st.staffQueue.find(function (x) { return x.id === qid; });
            if (item) item.status = "done";
          });
          window.LEAP_SHELL.toast("Task marked complete.", "ok");
          render();
        });
      });
      shell.bodyEl.querySelectorAll("[data-nudge]").forEach(function (b) {
        b.addEventListener("click", function () {
          var pid = b.getAttribute("data-nudge");
          var p = window.LEAP_STORE.getParticipant(pid);
          window.LEAP_STORE.mutate(function (st) {
            st.notifications.unshift({
              id: "n-" + Date.now(),
              role: "participant",
              participantId: pid,
              title: "Reminder from " + shell.session.name,
              meta: "Just now · Work queue nudge",
              link: "/participant/",
              unread: true
            });
            st.nudgeLog.unshift({
              id: "ng-" + Date.now(),
              participantId: pid,
              participantName: p.name,
              by: shell.session.name,
              sentAt: new Date().toISOString(),
              message: "Check-in reminder sent from Work Queue."
            });
          });
          window.LEAP_SHELL.toast("Demo reminder sent to " + p.name + ".", "ok");
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

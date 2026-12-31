/* ==========================================================================
   LEAP Experience V2 — Messages Screen (Shared threads across roles)
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Messages",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Messages" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var pId = window.LEAP_AUTH.getActiveParticipantId(shell.session);
    var params = new URLSearchParams(window.location.search);
    var activeId = params.get("thread") || "thread-fac-p01";
    var mobileThreadOpen = Boolean(params.get("thread"));

    function render() {
      var s = window.LEAP_STORE.getState();
      var p = window.LEAP_STORE.getParticipant(pId);
      var threads = s.messageThreads.filter(function (t) { return !t.participantId || t.participantId === "p-01" || t.participantId === pId; });
      var active = threads.find(function (t) { return t.id === activeId; }) || threads[0];

      var listHtml = threads.map(function (t) {
        var last = t.messages[t.messages.length - 1];
        return '<button type="button" class="pt-thread-btn' + (active && t.id === active.id ? " is-active" : "") + '" data-thread="' + esc(t.id) + '">' +
          '<div class="lms-row lms-row--between"><strong style="font-size:13.5px;color:#0C0C0C;">' + esc(t.title) + '</strong>' + (t.unreadForParticipant ? '<span class="lms-badge lms-badge--orange">' + t.unreadForParticipant + '</span>' : "") + '</div>' +
          '<span class="lms-subtle">' + esc(t.subtitle) + '</span>' +
          '<span class="lms-subtle" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + (last ? esc(last.text.slice(0, 48)) + (last.text.length > 48 ? "…" : "") : "No messages yet") + '</span>' +
        '</button>';
      }).join("");

      var historyHtml = active && active.messages.length
        ? active.messages.map(function (m) {
            var mine = m.senderRole === "participant";
            return '<div class="pt-bubble' + (mine ? " pt-bubble--me" : "") + '">' +
              '<div>' + esc(m.text) + '</div>' +
              '<div class="pt-bubble__meta">' + esc(m.senderName) + ' · ' + window.LEAP_SHELL.formatDateTime(m.sentAt, p.timezone) + '</div>' +
            '</div>';
          }).join("")
        : '<div class="lms-empty"><h3 class="lms-empty__title">No messages yet</h3><p class="lms-empty__text">Send your first message to start this private thread.</p></div>';

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--info">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Private threads:</strong> In production, replies trigger email alerts from <strong>leap@lead-africa.com</strong>. In this demonstration, no external emails are sent — messages update the shared demo thread immediately.</div></div>' +
          '<div class="pt-msg-layout' + (mobileThreadOpen ? " is-thread-open" : "") + '">' +
            '<aside class="pt-msg-list" aria-label="Conversations">' +
              '<div style="padding:12px 16px;border-bottom:1px solid #E1E1DD;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#595959;">Conversations</div>' +
              listHtml +
              '<div style="padding:14px 16px;margin-top:auto;border-top:1px solid #E1E1DD;font-size:12.5px;color:#595959;">' +
                '<strong style="display:block;color:#0C0C0C;margin-bottom:4px;">Cohort WhatsApp Group</strong>' +
                'Peer groups chat on WhatsApp outside LEAP. Real invite links are issued by LAN after admission (no fake links invented).' +
              '</div>' +
            '</aside>' +
            '<div class="pt-msg-pane">' +
              '<div class="pt-msg-pane__head">' +
                '<div class="lms-row" style="gap:10px;">' +
                  '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm pt-msg-back-btn" id="msg-back-btn" aria-label="Back to conversations">← Back</button>' +
                  '<div><strong style="font-size:15px;">' + esc(active ? active.title : "") + '</strong><div class="lms-subtle">' + esc(active ? active.subtitle : "") + '</div></div>' +
                '</div>' +
                '<span class="lms-badge lms-badge--neutral">Private thread</span>' +
              '</div>' +
              '<div class="pt-msg-history" id="msg-history">' + historyHtml + '</div>' +
              '<form class="pt-msg-composer" id="msg-form">' +
                '<input class="lms-input" id="msg-input" placeholder="Write a message…" required style="flex:1;">' +
                '<button type="submit" class="lms-btn lms-btn--primary">Send message</button>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>';

      var histEl = document.getElementById("msg-history");
      if (histEl) histEl.scrollTop = histEl.scrollHeight;

      var backBtn = document.getElementById("msg-back-btn");
      if (backBtn) backBtn.addEventListener("click", function () {
        mobileThreadOpen = false;
        render();
      });

      shell.bodyEl.querySelectorAll("[data-thread]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeId = btn.getAttribute("data-thread");
          mobileThreadOpen = true;
          window.LEAP_STORE.mutate(function (st) {
            var th = st.messageThreads.find(function (t) { return t.id === activeId; });
            if (th) th.unreadForParticipant = 0;
          });
          render();
        });
      });

      document.getElementById("msg-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var inp = document.getElementById("msg-input");
        var txt = inp.value.trim();
        if (!txt || !active) return;
        window.LEAP_STORE.mutate(function (st) {
          var th = st.messageThreads.find(function (t) { return t.id === active.id; });
          if (th) {
            th.messages.push({
              id: "msg-" + Date.now(),
              senderRole: "participant",
              senderName: p.name,
              sentAt: new Date().toISOString(),
              text: txt
            });
            th.unreadForStaff = (th.unreadForStaff || 0) + 1;
            th.unreadForParticipant = 0;
          }
        });
        window.LEAP_SHELL.toast("Message added to shared demo thread (no external email sent).", "ok");
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

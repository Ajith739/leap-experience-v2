/* ==========================================================================
   LEAP Experience V2 — Alumni Screen
   Announcements, mentor invitation, events RSVP, opt-in directory w/ search,
   certificate sharing w/ privacy warning, badge claim demo, Cohort 26-01 files.
   ========================================================================== */
(function () {
  "use strict";

  function init() {
    var shell = window.LEAP_SHELL.mount({
      portal: "participant",
      title: "Alumni",
      breadcrumbs: [
        { label: "Participant Portal", href: "/participant/" },
        { label: "Alumni" }
      ]
    });
    if (!shell) return;

    var esc = window.LEAP_SHELL.esc;
    var query = "";
    var mentorInterested = false;
    var optIn = true;
    var badgeClaimed = false;

    function render() {
      var s = window.LEAP_STORE.getState();
      var al = s.alumni;
      var q = query.trim().toLowerCase();
      var dir = al.directory.filter(function (d) {
        if (!d.optedIn) return false;
        if (!q) return true;
        return d.name.toLowerCase().indexOf(q) !== -1 || d.location.toLowerCase().indexOf(q) !== -1 || d.cohort.toLowerCase().indexOf(q) !== -1;
      });

      shell.bodyEl.innerHTML =
        '<div class="lms-stack">' +
          '<div class="lms-alert lms-alert--info">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Alumni eligibility &amp; demonstration notice:</strong> Participants who pay in full and complete LEAP retain lifetime access to cohort files. No real certificates or badges are issued in this demonstration.</div></div>' +

          '<div class="lms-grid-main-side">' +
            '<div class="lms-stack">' +
              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:10px;">Announcements from LAN</h2>' +
                '<div class="lms-stack-sm">' + al.announcements.map(function (a) {
                  return '<div class="lms-card lms-card--warm lms-card--tight"><div class="lms-row lms-row--between" style="margin-bottom:4px;"><strong>' + esc(a.title) + '</strong><span class="lms-subtle">' + esc(a.date) + '</span></div><p style="margin:0;font-size:13.5px;color:#595959;">' + esc(a.body) + '</p></div>';
                }).join("") + '</div>' +
              '</div>' +

              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:10px;">Alumni Events</h2>' +
                '<div class="lms-stack-sm">' + al.events.map(function (ev) {
                  return '<div class="lms-row lms-row--between" style="padding:12px 14px;border:1px solid #E1E1DD;border-radius:12px;">' +
                    '<div><strong>' + esc(ev.title) + '</strong><div class="lms-subtle">' + esc(ev.date) + ' · ' + esc(ev.time) + ' · ' + esc(ev.format) + '</div></div>' +
                    '<button type="button" class="lms-btn ' + (ev.rsvped ? "lms-btn--ok" : "lms-btn--dark") + ' lms-btn--sm" data-rsvp="' + esc(ev.id) + '">' + (ev.rsvped ? "Going ✓" : "I’ll come") + '</button>' +
                  '</div>';
                }).join("") + '</div>' +
              '</div>' +

              '<div class="lms-card">' +
                '<div class="lms-card__head"><h2 class="lms-card__title">Opt-In Alumni Directory</h2><span class="lms-badge lms-badge--neutral">' + dir.length + ' listed</span></div>' +
                '<label class="lms-check-row" style="margin-bottom:12px;font-size:13px;"><input type="checkbox" id="al-optin"' + (optIn ? " checked" : "") + '><span>List me in the directory (other alumni see name, cohort and location — opt-in only)</span></label>' +
                '<input class="lms-input" id="al-search" placeholder="Find alumni by name, cohort or country…" value="' + esc(query) + '" style="margin-bottom:12px;">' +
                '<div class="lms-stack-sm">' +
                  (dir.length ? dir.map(function (d) {
                    return '<div class="lms-row lms-row--between" style="padding:10px 12px;background:#F8F7F3;border:1px solid #E1E1DD;border-radius:10px;">' +
                      '<div><strong>' + esc(d.name) + '</strong><div class="lms-subtle">' + esc(d.cohort) + ' · ' + esc(d.location) + ' · ' + esc(d.role) + '</div></div>' +
                      '<span class="lms-badge lms-badge--neutral">Opted in</span>' +
                    '</div>';
                  }).join("") : '<p class="lms-subtle">No matching alumni found.</p>') +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="lms-stack">' +
              '<div class="lms-card lms-card--dark">' +
                '<p class="lms-eyebrow" style="color:#FF8A70;">Mentor a New Cohort</p>' +
                '<h2 class="lms-card__title" style="margin-bottom:6px;">Give Back as a Mentor</h2>' +
                '<p style="font-size:13.5px;color:#CFCFCB;line-height:1.5;margin:0 0 14px;">Support incoming peer groups through encouragement and practical leadership conversations.</p>' +
                '<button type="button" class="lms-btn ' + (mentorInterested ? "lms-btn--ok" : "lms-btn--primary") + ' lms-btn--sm lms-btn--block" id="al-mentor-btn">' + (mentorInterested ? "Interest recorded (demo) ✓" : "I’d like to mentor") + '</button>' +
              '</div>' +

              '<div class="pt-embossed-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:6px;font-family:var(--lms-font-serif);">Your Certificate (Demo Preview)</h2>' +
                '<p class="lms-subtle" style="margin:0 0 10px;">Certificate ref: <strong>LEAP-2601-0004-DEMO</strong></p>' +
                '<div class="lms-alert lms-alert--warn" style="margin-bottom:12px;font-size:12.5px;">' + window.LEAP_SHELL.ICONS.info + '<div><strong>Public-link warning:</strong> Anyone with a shared verification link or QR code can confirm your certificate name and cohort. Sharing is always your choice.</div></div>' +
                '<div class="lms-row" style="gap:6px;flex-wrap:wrap;">' +
                  '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-al-share="LinkedIn">Share on LinkedIn</button>' +
                  '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-al-share="Facebook">Share on Facebook</button>' +
                  '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" data-al-share="WhatsApp">Share on WhatsApp</button>' +
                  '<button type="button" class="lms-btn lms-btn--outline lms-btn--sm" id="al-copy-cert">Copy link</button>' +
                  '<a href="../check.html" class="lms-btn lms-btn--dark lms-btn--sm">Check a Certificate</a>' +
                '</div>' +
              '</div>' +

              '<div class="lms-card lms-card--warm">' +
                '<h2 class="lms-card__title" style="margin-bottom:6px;">Your LEAP Badge (Demo)</h2>' +
                '<p class="lms-subtle" style="margin:0 0 12px;">A square badge for your profile or a post. Claim it once, then download or share it. Your name and completion year appear on it.</p>' +
                '<button type="button" class="lms-btn ' + (badgeClaimed ? "lms-btn--ok" : "lms-btn--dark") + ' lms-btn--sm lms-btn--block" id="al-badge-btn">' + (badgeClaimed ? "Badge preview claimed (demo) ✓" : "Claim your badge (demo)") + '</button>' +
              '</div>' +

              '<div class="lms-card">' +
                '<h2 class="lms-card__title" style="margin-bottom:10px;">Cohort 26-01 Files (Yours for life)</h2>' +
                '<div class="lms-stack-sm">' + al.cohortFiles.map(function (f) {
                  return '<div class="lms-row lms-row--between" style="font-size:13px;padding-bottom:8px;border-bottom:1px solid #E1E1DD;"><div><strong>' + esc(f.title) + '</strong><div class="lms-subtle">' + esc(f.type) + ' · ' + esc(f.size) + '</div></div><button type="button" class="lms-btn lms-btn--ghost lms-btn--sm" data-al-file="' + esc(f.title) + '">Notice</button></div>';
                }).join("") + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      shell.bodyEl.querySelectorAll("[data-rsvp]").forEach(function (b) {
        b.addEventListener("click", function () {
          var eid = b.getAttribute("data-rsvp");
          window.LEAP_STORE.mutate(function (st) {
            var ev = st.alumni.events.find(function (x) { return x.id === eid; });
            if (ev) ev.rsvped = !ev.rsvped;
          });
          window.LEAP_SHELL.toast("Alumni event RSVP updated.", "ok");
          render();
        });
      });

      document.getElementById("al-search").addEventListener("input", function (e) {
        query = e.target.value;
        var pos = e.target.selectionStart;
        render();
        var sEl = document.getElementById("al-search");
        if (sEl) { sEl.focus(); sEl.setSelectionRange(pos, pos); }
      });

      document.getElementById("al-optin").addEventListener("change", function (e) {
        optIn = e.target.checked;
        window.LEAP_SHELL.toast(optIn ? "Opted in to demo directory." : "Hidden from demo directory.", "ok");
      });

      document.getElementById("al-mentor-btn").addEventListener("click", function () {
        mentorInterested = !mentorInterested;
        window.LEAP_SHELL.toast(mentorInterested ? "Mentor interest recorded in demo." : "Mentor interest withdrawn.", "ok");
        render();
      });

      shell.bodyEl.querySelectorAll("[data-al-share]").forEach(function (b) {
        b.addEventListener("click", function () {
          var net = b.getAttribute("data-al-share");
          window.LEAP_SHELL.toast("Demo share preview for " + net + " (no real certificate link issued).", "ok");
        });
      });

      document.getElementById("al-copy-cert").addEventListener("click", function () {
        window.LEAP_SHELL.toast("Copied demo verification reference (no real certificate issued).", "ok");
      });

      document.getElementById("al-badge-btn").addEventListener("click", function () {
        badgeClaimed = true;
        window.LEAP_SHELL.toast("Demo badge preview claimed (official badge requires LAN issuance).", "ok");
        render();
      });

      shell.bodyEl.querySelectorAll("[data-al-file]").forEach(function (b) {
        b.addEventListener("click", function () {
          window.LEAP_SHELL.toast("Official PDF awaits supply from Lead Africa Network: " + b.getAttribute("data-al-file"), "ok");
        });
      });
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

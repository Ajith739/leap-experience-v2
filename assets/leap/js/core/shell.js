/* ==========================================================================
   LEAP Experience V2 — Signed-In LMS Application Shell
   Provides consistent desktop sidebar, mobile drawer, topbar, breadcrumbs,
   cohort indicator, notification panel, profile menu, review-mode role
   switcher, offline strip, skeleton helper, toast, modal, and Prev/Next bar.
   ========================================================================== */
(function (global) {
  "use strict";

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="15" height="12" rx="2"/><path d="M17 10l5-3v10l-5-3z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>',
    msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    wifiOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.58 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    chevronDown: '<svg class="lms-profile-btn__chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>',
    panelLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><polyline points="15 9 12 12 15 15"/></svg>',
    flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v5l-5.5 9.5A2 2 0 0 0 6.2 20h11.6a2 2 0 0 0 1.7-2.5L14 8V3"/><path d="M7.5 14h9"/></svg>'
  };

  function isQaMode() {
    try {
      return new URLSearchParams(global.location.search).get("qa") === "1";
    } catch {
      return false;
    }
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    return String(name || "L")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (p) { return p[0].toUpperCase(); })
      .join("");
  }

  function formatDate(iso, tz) {
    if (!iso) return "—";
    var d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
    if (isNaN(d.getTime())) return iso;
    try {
      return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: tz || undefined });
    } catch {
      return d.toISOString().slice(0, 10);
    }
  }

  function formatDateTime(iso, tz) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    try {
      return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: tz || undefined });
    } catch {
      return d.toISOString().slice(0, 16).replace("T", " ");
    }
  }

  function toast(message, tone) {
    var stack = document.getElementById("lms-toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "lms-toast-stack";
      stack.className = "lms-toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    var el = document.createElement("div");
    el.className = "lms-toast" + (tone === "ok" ? " lms-toast--ok" : (tone === "err" ? " lms-toast--err" : ""));
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 3600);
  }

  function openModal(opts) {
    var existing = document.getElementById("lms-active-modal");
    if (existing) existing.remove();
    var prevFocus = document.activeElement;
    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    var bd = document.createElement("div");
    bd.id = "lms-active-modal";
    bd.className = "lms-modal-backdrop";
    bd.setAttribute("role", "dialog");
    bd.setAttribute("aria-modal", "true");
    bd.setAttribute("aria-label", opts.title || "Dialog");
    bd.innerHTML =
      '<div class="lms-modal ' + (opts.wide ? "lms-modal--wide" : "") + '">' +
        '<div class="lms-modal__head">' +
          '<h2 class="lms-modal__title">' + esc(opts.title || "") + '</h2>' +
          '<button type="button" class="lms-modal__close" aria-label="Close dialog">' + ICONS.x + '</button>' +
        '</div>' +
        '<div class="lms-modal__body">' + (opts.bodyHtml || "") + '</div>' +
      '</div>';
    document.body.appendChild(bd);

    function close(force) {
      if (!force && typeof opts.confirmClose === "function" && !opts.confirmClose()) return;
      bd.remove();
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onEsc);
      if (prevFocus && typeof prevFocus.focus === "function") {
        try { prevFocus.focus(); } catch {}
      }
      if (typeof opts.onClose === "function") opts.onClose();
    }
    function onEsc(e) {
      if (e.key === "Escape") close(false);
    }
    var closeBtn = bd.querySelector(".lms-modal__close");
    closeBtn.addEventListener("click", function () { close(false); });
    bd.addEventListener("click", function (e) { if (e.target === bd) close(false); });
    document.addEventListener("keydown", onEsc);
    try { closeBtn.focus(); } catch {}
    return { el: bd, close: function () { close(true); } };
  }

  function downloadBlob(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function getSidebarGroups(portal, session) {
    var s = global.LEAP_STORE.getState();
    var openQueue = s.staffQueue.filter(function (q) { return q.status === "open"; }).length;
    var unreadMsgs = s.messageThreads.reduce(function (sum, t) {
      return sum + (portal === "staff" ? (t.unreadForStaff || 0) : (t.unreadForParticipant || 0));
    }, 0);

    if (portal === "staff") {
      return [
        {
          label: "Overview",
          items: [
            { href: "/staff/dashboard.html", match: "/staff/dashboard", label: "Cohort Dashboard", icon: "chart" }
          ]
        },
        {
          label: "Daily Work",
          items: [
            { href: "/staff/queue.html", match: "/staff/queue", label: "Work Queue", icon: "inbox", badge: openQueue || "" },
            { href: "/staff/attendance.html", match: "/staff/attendance", label: "Attendance", icon: "check" },
            { href: "/staff/review.html", match: "/staff/review", label: "Reflection Review", icon: "edit" }
          ]
        },
        {
          label: "Administration",
          items: [
            { href: "/staff/registrations.html", match: "/staff/registrations", label: "Registrations", icon: "file" },
            { href: "/staff/cohorts.html", match: "/staff/cohorts", label: "Cohorts", icon: "layers" },
            { href: "/staff/alumni-import.html", match: "/staff/alumni-import", label: "Alumni Import", icon: "upload" },
            { href: "/staff/reports.html", match: "/staff/reports", label: "Reports & Exports", icon: "chart" }
          ]
        },
        {
          label: "Preview",
          items: [
            { href: "/participant/", match: "__never__", label: "Participant View", icon: "users" },
            { href: "/index.html", match: "__never__", label: "Public Website", icon: "globe" }
          ]
        }
      ];
    }

    var pId = global.LEAP_AUTH.getActiveParticipantId(session);
    var participant = global.LEAP_STORE.getParticipant(pId);
    var onbDone = (participant && participant.onboarding && participant.onboarding.completedSteps) ? participant.onboarding.completedSteps.length : 0;

    return [
      {
        label: "Primary",
        items: [
          { href: "/participant/", match: "/participant/", label: "This Week", icon: "home" },
          { href: "/participant/calendar.html", match: "/participant/calendar", label: "Calendar", icon: "calendar" },
          { href: "/participant/plan.html", match: "/participant/plan", label: "My Plan", icon: "compass" },
          { href: "/participant/me.html", match: "/participant/me", label: "Me", icon: "user" }
        ]
      },
      {
        label: "Learn & Reflect",
        items: [
          { href: "/participant/onboarding.html", match: "/participant/onboarding", label: "Onboarding", icon: "check", badge: onbDone < 11 ? (onbDone + "/11") : "" },
          { href: "/participant/session.html", match: "/participant/session", label: "Session Details", icon: "video" },
          { href: "/participant/resources.html", match: "/participant/resources", label: "Learning Resources", icon: "book" },
          { href: "/participant/reflections.html", match: "/participant/reflections", label: "Cohort Reflections", icon: "users" },
          { href: "/participant/submission.html", match: "/participant/submission", label: "My Reflection", icon: "edit" },
          { href: "/participant/progress.html", match: "/participant/progress", label: "My Progress", icon: "chart" }
        ]
      },
      {
        label: "Connect & Alumni",
        items: [
          { href: "/participant/messages.html", match: "/participant/messages", label: "Messages", icon: "msg", badge: unreadMsgs || "" },
          { href: "/participant/feedback.html", match: "/participant/feedback", label: "Midpoint Feedback", icon: "mail" },
          { href: "/participant/alumni.html", match: "/participant/alumni", label: "Alumni", icon: "award" }
        ]
      }
    ];
  }

  function isNavActive(item, pathname) {
    var norm = global.LEAP_ROUTER.normalizePath(pathname);
    if (item.match === "/participant/") {
      return norm === "/participant" || norm === "/participant/" || norm === "/participant/index.html" || norm === "/participant/this-week" || norm === "/participant/this-week.html";
    }
    if (item.match === "/staff/dashboard") {
      return norm === "/staff" || norm === "/staff/" || norm === "/staff/index.html" || norm === "/staff/dashboard" || norm === "/staff/dashboard.html";
    }
    return norm === item.match || norm === item.match + ".html";
  }

  function showSkeleton(targetEl) {
    if (!targetEl) return;
    targetEl.innerHTML =
      '<div class="lms-stack" aria-busy="true" aria-label="Loading content">' +
        '<div class="lms-skeleton lms-skeleton--title"></div>' +
        '<div class="lms-grid-3">' +
          '<div class="lms-skeleton lms-skeleton--card"></div>' +
          '<div class="lms-skeleton lms-skeleton--card"></div>' +
          '<div class="lms-skeleton lms-skeleton--card"></div>' +
        '</div>' +
        '<div class="lms-skeleton lms-skeleton--line" style="width:92%;"></div>' +
        '<div class="lms-skeleton lms-skeleton--line" style="width:76%;"></div>' +
      '</div>';
  }

  function renderInitError(err) {
    var root = document.getElementById("lms-app") || document.body;
    root.innerHTML =
      '<div style="max-width:560px;margin:64px auto;padding:28px;background:#FFFFFF;border:1px solid #E1E1DD;border-radius:16px;font-family:Montreal,sans-serif;text-align:center;">' +
        '<h1 style="margin:0 0 8px;font-size:22px;color:#0C0C0C;">Unable to load this screen</h1>' +
        '<p style="margin:0 0 18px;font-size:14px;color:#595959;line-height:1.5;">' + esc(err && err.message ? err.message : "A temporary display issue occurred while opening the LEAP demonstration workspace.") + '</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
          '<a href="../sign-in.html" class="lms-btn lms-btn--primary">Back to Sign In</a>' +
          '<a href="../index.html" class="lms-btn lms-btn--outline">Public Website</a>' +
          '<button type="button" class="lms-btn lms-btn--ghost" onclick="localStorage.removeItem(\'leap_lms_demo_state_v2\');location.reload();">Reset Demo Data</button>' +
        '</div>' +
      '</div>';
  }

  function mount(opts) {
    try {
      return mountInner(opts);
    } catch (err) {
      console.error("LEAP_SHELL mount failed:", err);
      renderInitError(err);
      return null;
    }
  }

  function mountInner(opts) {
    var portal = opts.portal || "participant";
    var session = global.LEAP_AUTH.requirePortalAccess(portal);
    if (!session) return null;

    var s = global.LEAP_STORE.getState();
    var cohort = global.LEAP_STORE.getCohort(session.cohortId || s.meta.currentCohortId);
    var roleMeta = global.LEAP_PERMISSIONS.getRoleMeta(session.role);
    var pathname = global.location.pathname;

    document.documentElement.classList.add("lms-html");
    document.body.classList.add("lms-body");

    var notifs = s.notifications.filter(function (n) {
      if (portal === "staff") return n.role === "facilitator" || n.role === "staff";
      return n.role === "participant" && (!n.participantId || n.participantId === session.participantId);
    });
    var unreadNotifs = notifs.filter(function (n) { return n.unread; }).length;

    var collapsed = false;
    try { collapsed = localStorage.getItem("leap_lms_sidebar_collapsed") === "1"; } catch {}

    var groupsHtml = getSidebarGroups(portal, session).map(function (g) {
      var links = g.items.map(function (item) {
        var active = isNavActive(item, pathname);
        return '<a href="' + window.LEAP_ROUTER.resolveUrl(item.href) + '" title="' + esc(item.label) + '" class="lms-nav-link' + (active ? " is-active" : "") + '"' + (active ? ' aria-current="page"' : "") + '>' +
          ICONS[item.icon] +
          '<span>' + esc(item.label) + '</span>' +
          (item.badge ? '<span class="lms-nav-badge">' + esc(item.badge) + '</span>' : "") +
        '</a>';
      }).join("");
      return '<div class="lms-nav-group"><div class="lms-nav-group__label">' + esc(g.label) + '</div>' + links + '</div>';
    }).join("");

    var roleOpts = s.accounts.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (a.id === session.accountId ? " selected" : "") + '>' + esc(a.label) + '</option>';
    }).join("");

    var qaMode = isQaMode();

    var crumbs = (opts.breadcrumbs || [{ label: portal === "staff" ? "Staff Portal" : "Participant Portal", href: portal === "staff" ? "/staff/dashboard.html" : "/participant/" }, { label: opts.title }])
      .map(function (c, i, arr) {
        var sep = i < arr.length - 1 ? '<span aria-hidden="true">/</span>' : "";
        if (i === arr.length - 1 || !c.href) return '<span>' + esc(c.label) + '</span>' + sep;
        return '<a href="' + global.LEAP_ROUTER.resolveUrl(c.href) + '">' + esc(c.label) + '</a>' + sep;
      }).join("");

    var qaStripHtml = qaMode
      ? '<div class="lms-demo-strip lms-no-print" aria-label="QA reviewer testing controls">' +
          '<div class="lms-row" style="gap:8px;">' +
            '<span class="lms-demo-strip__badge">QA Mode</span>' +
            '<span>Reviewer controls active (?qa=1). Not visible in normal client navigation.</span>' +
          '</div>' +
          '<div class="lms-demo-strip__actions">' +
            '<label for="lms-demo-role-switch" style="font-size:12px;color:#CFCFCB;">View as:</label>' +
            '<select id="lms-demo-role-switch" aria-label="Switch demonstration account">' + roleOpts + '</select>' +
            '<button type="button" id="lms-demo-offline-btn" title="Toggle simulated offline banner">Test offline</button>' +
            '<button type="button" id="lms-qa-timeout-btn" title="Test session-ended recovery page">Test session ended</button>' +
            '<button type="button" id="lms-demo-reset-btn">Reset demo</button>' +
          '</div>' +
        '</div>'
      : "";

    var root = document.getElementById("lms-app");
    root.innerHTML =
      '<a href="#lms-main" class="lms-skip">Skip to main content</a>' +
      '<div class="lms-offline-strip" id="lms-offline-strip" role="status" aria-live="assertive" hidden>' +
        ICONS.wifiOff +
        '<span>You are offline. Keep reading; wait for the connection before sending.</span>' +
      '</div>' +
      qaStripHtml +
      '<div class="lms-mobile-backdrop" id="lms-mob-backdrop"></div>' +
      '<div class="lms-shell' + (qaMode ? " lms-shell--qa" : "") + (collapsed ? " is-collapsed" : "") + '" id="lms-shell">' +
        '<aside class="lms-sidebar lms-no-print" id="lms-sidebar" aria-label="' + (portal === "staff" ? "Staff navigation" : "Participant navigation") + '">' +
          '<div class="lms-sidebar__top">' +
            '<a href="../index.html" class="lms-sidebar__brand" aria-label="LEAP Experience home">' +
              '<img class="leap-w" src="../assets/leap/branding/official-leap-wordmark.png" alt="LEAP">' +
              '<span class="lms-sidebar__divider" aria-hidden="true"></span>' +
              '<img class="lan-e" src="../assets/leap/branding/official-lan-emblem.png" alt="Lead Africa Network">' +
            '</a>' +
            '<button type="button" class="lms-sidebar__collapse-btn" id="lms-collapse-btn" aria-label="Collapse navigation" aria-expanded="' + String(!collapsed) + '" title="Toggle sidebar">' + ICONS.panelLeft + '</button>' +
          '</div>' +
          '<div class="lms-sidebar__portal-strip">' +
            '<span class="lms-sidebar__portal-tag">' + (portal === "staff" ? "Staff Portal" : "Participant LMS") + '</span>' +
            '<span style="font-size:11px;color:#6E6E6A;">W' + s.meta.currentWeek + ' / 12</span>' +
          '</div>' +
          groupsHtml +
          '<div class="lms-sidebar__footer">' +
            '<a href="../help.html" class="lms-nav-link" title="Help & Support">' + ICONS.help + '<span>Help &amp; Support</span></a>' +
            '<a href="../index.html" class="lms-nav-link" title="Visitor Website">' + ICONS.globe + '<span>Visitor Website</span></a>' +
            '<button type="button" class="lms-nav-link" id="lms-sidebar-signout" title="Sign Out" style="width:100%;border:none;background:transparent;cursor:pointer;text-align:left;">' + ICONS.logout + '<span>Sign Out</span></button>' +
          '</div>' +
        '</aside>' +
        '<div class="lms-main-col">' +
          '<header class="lms-topbar lms-no-print">' +
            '<div class="lms-topbar__left">' +
              '<button type="button" class="lms-hamburger" id="lms-mob-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="lms-sidebar">' + ICONS.menu + '</button>' +
              '<div class="lms-topbar__titles">' +
                '<div class="lms-breadcrumbs" aria-label="Breadcrumb">' + crumbs + '</div>' +
                '<h1 class="lms-page-title">' + esc(opts.title || "LEAP Experience") + '</h1>' +
              '</div>' +
            '</div>' +
            '<div class="lms-topbar__right">' +
              '<span class="lms-context-chip"><span class="lms-context-dot" aria-hidden="true"></span>' + esc(cohort.name) + ' · Week ' + s.meta.currentWeek + ' of 12</span>' +
              '<div class="lms-popover-wrap">' +
                '<button type="button" class="lms-icon-btn" id="lms-notif-btn" aria-label="Notifications" aria-expanded="false">' +
                  ICONS.bell +
                  (unreadNotifs ? '<span class="lms-icon-btn__dot">' + unreadNotifs + '</span>' : "") +
                '</button>' +
                '<div class="lms-popover" id="lms-notif-pop" role="region" aria-label="Notifications" hidden>' +
                  '<div class="lms-popover__head"><span>Notifications</span><button type="button" class="lms-btn lms-btn--ghost lms-btn--sm" id="lms-notif-readall">Mark all read</button></div>' +
                  '<div class="lms-popover__list">' +
                    (notifs.length ? notifs.map(function (n) {
                      return '<a href="' + esc(window.LEAP_ROUTER.resolveUrl(n.link)) + '" class="lms-notif-item' + (n.unread ? " is-unread" : "") + '"><div class="lms-notif-item__title">' + esc(n.title) + '</div><div class="lms-notif-item__meta">' + esc(n.meta) + '</div></a>';
                    }).join("") : '<div class="lms-notif-item"><div class="lms-subtle">No notifications yet.</div></div>') +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="lms-popover-wrap">' +
                '<button type="button" class="lms-profile-btn" id="lms-prof-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Account menu">' +
                  '<span class="lms-avatar ' + (portal === "staff" ? "lms-avatar--orange" : "") + '">' + esc(initials(session.name)) + '</span>' +
                  '<span class="lms-profile-btn__name">' + esc(session.name.split(" ")[0]) + '</span>' +
                  ICONS.chevronDown +
                '</button>' +
                '<div class="lms-popover lms-popover--profile" id="lms-prof-pop" role="menu" hidden>' +
                  '<div class="lms-popover__profile-head">' +
                    '<span class="lms-avatar lms-avatar--md ' + (portal === "staff" ? "lms-avatar--orange" : "") + '">' + esc(initials(session.name)) + '</span>' +
                    '<div class="lms-popover__profile-meta">' +
                      '<div class="lms-popover__profile-name">' + esc(session.name) + '</div>' +
                      '<div class="lms-popover__profile-email">' + esc(session.email) + '</div>' +
                      '<span class="lms-badge lms-badge--neutral" style="margin-top:5px;">' + esc(roleMeta.label) + '</span>' +
                    '</div>' +
                  '</div>' +
                  '<div class="lms-menu-list">' +
                    (portal === "participant" ? '<a href="' + window.LEAP_ROUTER.resolveUrl("/participant/me.html") + '" class="lms-menu-item" role="menuitem">' + ICONS.user + '<span>My Account</span></a>' : "") +
                    '<a href="../help.html" class="lms-menu-item" role="menuitem">' + ICONS.help + '<span>Help &amp; Support</span></a>' +
                    '<div class="lms-menu-divider" role="separator"></div>' +
                    '<button type="button" class="lms-menu-item lms-menu-item--danger" id="lms-menu-signout" role="menuitem">' + ICONS.logout + '<span>Sign Out</span></button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</header>' +
          '<main class="lms-content" id="lms-main">' +
            '<div id="lms-page-body"></div>' +
            '<div id="lms-prevnext-mount">' + (opts.hidePrevNext ? "" : global.LEAP_NAV.renderPrevNextHtml(portal, pathname, opts.prevNextOpts)) + '</div>' +
          '</main>' +
          '<footer class="lms-footer lms-no-print">LEAP Experience · Leadership Enrichment Accelerated Program · Lead Africa Network &nbsp;·&nbsp; Frontend demonstration — fictional records only</footer>' +
        '</div>' +
      '</div>';

    // Bind sidebar drawer & collapse toggle
    var shellEl = document.getElementById("lms-shell");
    var sidebar = document.getElementById("lms-sidebar");
    var backdrop = document.getElementById("lms-mob-backdrop");
    var mobToggle = document.getElementById("lms-mob-toggle");
    var collapseBtn = document.getElementById("lms-collapse-btn");
    if (collapseBtn && shellEl) {
      collapseBtn.addEventListener("click", function () {
        var next = !shellEl.classList.contains("is-collapsed");
        shellEl.classList.toggle("is-collapsed", next);
        collapseBtn.setAttribute("aria-expanded", String(!next));
        try { localStorage.setItem("leap_lms_sidebar_collapsed", next ? "1" : "0"); } catch {}
      });
    }
    function setDrawer(open) {
      sidebar.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      mobToggle.setAttribute("aria-expanded", String(open));
    }
    mobToggle.addEventListener("click", function () { setDrawer(!sidebar.classList.contains("is-open")); });
    backdrop.addEventListener("click", function () { setDrawer(false); });

    // Bind popovers
    var notifBtn = document.getElementById("lms-notif-btn");
    var notifPop = document.getElementById("lms-notif-pop");
    var profBtn = document.getElementById("lms-prof-btn");
    var profPop = document.getElementById("lms-prof-pop");
    function closePopovers() {
      notifPop.hidden = true;
      profPop.hidden = true;
      notifBtn.setAttribute("aria-expanded", "false");
      profBtn.setAttribute("aria-expanded", "false");
    }
    notifBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var show = notifPop.hidden;
      closePopovers();
      notifPop.hidden = !show;
      notifBtn.setAttribute("aria-expanded", String(show));
    });
    profBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var show = profPop.hidden;
      closePopovers();
      profPop.hidden = !show;
      profBtn.setAttribute("aria-expanded", String(show));
    });
    document.addEventListener("click", closePopovers);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var wasNotif = !notifPop.hidden;
        var wasProf = !profPop.hidden;
        closePopovers();
        if (sidebar.classList.contains("is-open")) {
          setDrawer(false);
          try { mobToggle.focus(); } catch {}
        } else if (wasProf) {
          try { profBtn.focus(); } catch {}
        } else if (wasNotif) {
          try { notifBtn.focus(); } catch {}
        }
      }
    });
    document.getElementById("lms-notif-readall").addEventListener("click", function () {
      global.LEAP_STORE.mutate(function (st) {
        st.notifications.forEach(function (n) {
          if (portal === "staff" ? (n.role === "facilitator" || n.role === "staff") : (n.role === "participant")) {
            n.unread = false;
          }
        });
      });
      var dot = notifBtn.querySelector(".lms-icon-btn__dot");
      if (dot) dot.remove();
      notifPop.querySelectorAll(".is-unread").forEach(function (el) { el.classList.remove("is-unread"); });
      toast("Notifications marked as read.", "ok");
    });

    // Offline banner (real connectivity + QA simulation toggle)
    var offlineStrip = document.getElementById("lms-offline-strip");
    var simOffline = false;
    function syncOffline() {
      offlineStrip.hidden = navigator.onLine && !simOffline;
    }
    window.addEventListener("online", function () { simOffline = false; syncOffline(); });
    window.addEventListener("offline", syncOffline);
    syncOffline();

    var offlineBtn = document.getElementById("lms-demo-offline-btn");
    if (offlineBtn) offlineBtn.addEventListener("click", function (e) {
      simOffline = !simOffline;
      e.currentTarget.textContent = simOffline ? "Back online" : "Test offline";
      syncOffline();
    });

    // QA-only role switch
    var roleSwitch = document.getElementById("lms-demo-role-switch");
    if (roleSwitch) roleSwitch.addEventListener("change", function (e) {
      var nextSess = global.LEAP_AUTH.switchRoleDemo(e.target.value);
      if (!nextSess) return;
      if (nextSess.accountId === "acct-p-new") {
        global.location.href = global.LEAP_ROUTER.resolveUrl("/participant/onboarding.html?qa=1");
      } else {
        var dest = global.LEAP_PERMISSIONS.getRoleMeta(nextSess.role).homeRoute;
        global.location.href = global.LEAP_ROUTER.resolveUrl(dest + (dest.indexOf("?") === -1 ? "?qa=1" : "&qa=1"));
      }
    });

    // QA-only reset demo
    var resetBtn = document.getElementById("lms-demo-reset-btn");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      if (!global.confirm("Reset all demonstration progress, reflections, attendance, messages and applications back to the original sample state?")) return;
      global.LEAP_STORE.resetDemo();
      toast("Demonstration data reset.", "ok");
      setTimeout(function () { global.location.reload(); }, 450);
    });

    // Sign out & QA-only session ended test
    document.getElementById("lms-sidebar-signout").addEventListener("click", function () { global.LEAP_AUTH.signOut("/sign-in.html"); });
    document.getElementById("lms-menu-signout").addEventListener("click", function () { global.LEAP_AUTH.signOut("/sign-in.html"); });
    var timeoutBtn = document.getElementById("lms-qa-timeout-btn");
    if (timeoutBtn) timeoutBtn.addEventListener("click", function () { global.LEAP_AUTH.simulateSessionEnd(); });

    // Bind Prev/Next
    global.LEAP_NAV.bindPrevNext(document.getElementById("lms-prevnext-mount"), portal, pathname);

    // Trigger restrained page motion on next frame after controller renders
    var bodyEl = document.getElementById("lms-page-body");
    if (global.LEAP_MOTION && bodyEl) {
      setTimeout(function () { global.LEAP_MOTION.runPageEntrance(bodyEl); }, 20);
    }

    return {
      session: session,
      bodyEl: bodyEl,
      prevNextEl: document.getElementById("lms-prevnext-mount"),
      portal: portal
    };
  }

  global.LEAP_SHELL = {
    ICONS: ICONS,
    isQaMode: isQaMode,
    esc: esc,
    initials: initials,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    toast: toast,
    openModal: openModal,
    downloadBlob: downloadBlob,
    showSkeleton: showSkeleton,
    mount: mount
  };
})(window);

/* ==========================================================================
   LEAP Experience V2 — Role Permissions & Privacy Guard (DEMO ONLY)
   IMPORTANT: Frontend route checks are for review/UX separation ONLY.
   Production MUST enforce authentication & authorisation server-side.
   ========================================================================== */
(function (global) {
  "use strict";

  var ROLES = {
    participant: {
      id: "participant",
      label: "Participant",
      homeRoute: "/participant/",
      allowedPortals: ["participant"],
      canViewPrivateStaffNotes: false,
      canSwitchToStaff: false
    },
    alumni: {
      id: "alumni",
      label: "Alumni",
      homeRoute: "/participant/alumni",
      allowedPortals: ["participant"],
      canViewPrivateStaffNotes: false,
      canSwitchToStaff: false
    },
    facilitator: {
      id: "facilitator",
      label: "Facilitator",
      homeRoute: "/staff/queue",
      allowedPortals: ["staff", "participant"],
      canViewPrivateStaffNotes: true,
      canApproveApplications: false,
      canImportAlumni: false
    },
    staff: {
      id: "staff",
      label: "LAN Staff",
      homeRoute: "/staff/dashboard",
      allowedPortals: ["staff", "participant"],
      canViewPrivateStaffNotes: true,
      canApproveApplications: true,
      canImportAlumni: true
    }
  };

  function getRoleMeta(roleId) {
    return ROLES[roleId] || ROLES.participant;
  }

  function isStaffRole(roleId) {
    return roleId === "facilitator" || roleId === "staff";
  }

  function canAccessPortal(roleId, portal) {
    var meta = getRoleMeta(roleId);
    return meta.allowedPortals.indexOf(portal) !== -1;
  }

  // Ensures private staff review notes NEVER leak into participant-facing objects.
  function sanitizeReflectionForParticipant(ref) {
    if (!ref) return null;
    var copy = Object.assign({}, ref);
    delete copy.privateStaffNotes;
    if (!copy.feedbackReleased) {
      copy.facilitatorFeedback = "";
      copy.facilitatorRating = "";
    }
    return copy;
  }

  global.LEAP_PERMISSIONS = {
    ROLES: ROLES,
    getRoleMeta: getRoleMeta,
    isStaffRole: isStaffRole,
    canAccessPortal: canAccessPortal,
    sanitizeReflectionForParticipant: sanitizeReflectionForParticipant
  };
})(window);

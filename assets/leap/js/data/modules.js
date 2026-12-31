/* ==========================================================================
   LEAP Experience V2 — Leadership Modules Data
   Uses the EXACT three client-supplied book covers and metadata.
   Official chapter titles and full reading PDFs await client supply —
   no chapter titles or book contents are fabricated here.
   ========================================================================== */
(function (global) {
  "use strict";

  var LEAP_MODULES = [
    {
      id: "module-1",
      number: 1,
      code: "Leadership Foundations 1",
      shortTitle: "Leading from the Heart",
      title: "Leading from the Heart",
      subtitle: "The Character of a Leader",
      author: "Dr. Kirimi Barine",
      duration: "4 weeks",
      weekRange: "Weeks 1–4",
      weeks: [1, 2, 3, 4],
      sessionWeeks: [1, 3],
      cover: (typeof window !== "undefined" && /\/(participant|staff)(\/|$)/i.test(window.location.pathname) ? "../" : "") + "assets/leap/images/modules/leading-from-the-heart.webp",
      coverAlt: "Book cover: Leadership Foundations 1 — Leading from the Heart: The Character of a Leader by Dr. Kirimi Barine",
      accentColor: "#1E5E7A",
      description: "Proposed Module 1 allocation for Weeks 1–4 of the 12-week LEAP Experience. Focuses on the character foundations explored in Leadership Foundations 1 (official chapter-to-week mapping and reading PDFs pending client confirmation).",
      mappingStatus: "Proposed allocation — awaiting client confirmation of exact book-to-week and chapter mapping."
    },
    {
      id: "module-2",
      number: 2,
      code: "Leadership Foundations 2",
      shortTitle: "Leading with Your Head",
      title: "Leading with Your Head",
      subtitle: "What Every Christian Leader Should Know",
      author: "Dr. Kirimi Barine",
      duration: "4 weeks",
      weekRange: "Weeks 5–8",
      weeks: [5, 6, 7, 8],
      sessionWeeks: [5, 7],
      cover: (typeof window !== "undefined" && /\/(participant|staff)(\/|$)/i.test(window.location.pathname) ? "../" : "") + "assets/leap/images/modules/leading-with-your-head.webp",
      coverAlt: "Book cover: Leadership Foundations 2 — Leading with Your Head: What Every Christian Leader Should Know by Dr. Kirimi Barine",
      accentColor: "#7A5B36",
      description: "Proposed Module 2 allocation for Weeks 5–8 of the 12-week LEAP Experience. Centres on core leadership knowledge explored in Leadership Foundations 2 (official chapter-to-week mapping and reading PDFs pending client confirmation).",
      mappingStatus: "Proposed allocation — awaiting client confirmation of exact book-to-week and chapter mapping."
    },
    {
      id: "module-3",
      number: 3,
      code: "Leadership Foundations 3",
      shortTitle: "Leading with Your Hands",
      title: "Leading with Your Hands",
      subtitle: "Essential Skills for Every Christian Leader",
      author: "Dr. Kirimi Barine",
      duration: "4 weeks",
      weekRange: "Weeks 9–12",
      weeks: [9, 10, 11, 12],
      sessionWeeks: [9, 11],
      cover: (typeof window !== "undefined" && /\/(participant|staff)(\/|$)/i.test(window.location.pathname) ? "../" : "") + "assets/leap/images/modules/leading-with-your-hands.webp",
      coverAlt: "Book cover: Leadership Foundations 3 — Leading with Your Hands: Essential Skills for Every Christian Leader by Dr. Kirimi Barine",
      accentColor: "#9B5227",
      description: "Proposed Module 3 allocation for Weeks 9–12 of the 12-week LEAP Experience. Covers essential leadership skills explored in Leadership Foundations 3 (official chapter-to-week mapping and reading PDFs pending client confirmation).",
      mappingStatus: "Proposed allocation — awaiting client confirmation of exact book-to-week and chapter mapping."
    }
  ];

  function getModuleById(id) {
    return LEAP_MODULES.find(function (m) { return m.id === id; }) || null;
  }

  function getModuleByNumber(num) {
    return LEAP_MODULES.find(function (m) { return m.number === Number(num); }) || null;
  }

  function getModuleForWeek(weekNum) {
    var w = Number(weekNum);
    return LEAP_MODULES.find(function (m) { return m.weeks.indexOf(w) !== -1; }) || LEAP_MODULES[0];
  }

  global.LEAP_MODULES = {
    list: LEAP_MODULES,
    getById: getModuleById,
    getByNumber: getModuleByNumber,
    getForWeek: getModuleForWeek
  };
})(window);

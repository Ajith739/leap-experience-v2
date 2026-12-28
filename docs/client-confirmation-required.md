# Client Confirmation Required — LEAP Experience

Please confirm each item below with Lead Africa Network (LAN) prior to production launch:

1. **Programme Fees & Payment Gateway:**
   - Prototype `/register` lists **US$120** (full payment) or **3 × US$50 = US$150** (instalments before each module) via **Pesapal** (with Pesapal's checkout transaction fee paid by the applicant). Confirm final approved fees, currency, refund/deferral policy, and live payment gateway.
2. **Production Portal & Application URLs:**
   - Currently all "Apply for LEAP" / "Cohort Updates" actions connect cleanly to `mailto:leap@lead-africa.com` (the prototype Vercel app URL is **not** linked for live sign-in or payments). Provide confirmed production URLs for:
     - Application / Registration
     - Participant Learning Portal / Sign In
     - Alumni Portal
     - Certificate Verification (`leap.lead-africa.com/check/...` shown as sample in prototype)
     - Free Resources / Sample Week (if public)
3. **Attendance & Completion Pledge Wording:**
   - Prototype onboarding pledge mentions *"in person or online"* sessions while sessions are shown as live online every 2 weeks. Confirm exact pledge wording and whether certificates also require 80% readings and 80% reflections.
4. **Module Titles, Curriculum & Cohort Dates:**
   - Confirm official titles for Modules 1–3, exact session times/time zones, and upcoming cohort start/end dates.
5. **Assessment Content (Wheel of Life & Heart, Head, Hands):**
   - Prototype explicitly flags Wheel of Life categories, Heart/Head/Hands statements, and scoring rules as pending LAN supply.
6. **Privacy Notice Legal Approval:**
   - `privacy-policy.html` accurately carries the **Draft Version 1** status from the prototype (`/privacy`). Program Director and legal adviser must approve final wording, effective date, data retention rules, and governing jurisdiction.
7. **Brand Identity Approval:**
   - The new LEAP Experience geometric vector logo (`assets/leap/branding/`), favicon, pillar icons, and Heart-Head-Hands vector diagram are proposed creative assets adapted to the existing Educraftor colour palette (`#F44A27`, `#0C0C0C`, `#8F8F8F`, `#EFEFEF`, `#FFFFFF`). Confirm approval or supply official LAN/LEAP vector logo files if preferred.
8. **Real Testimonials, Partners & Social Media:**
   - No participant testimonials, partner logos, telephone numbers, physical office addresses, or social media handles were invented or carried over from Educraftor. Supply verified items with publication permission if you wish to display them.
9. **AI Media Notice & Final Video/Photo Sign-Off:**
   - Generated Nano Banana imagery is illustrative brand photography, not documentary records of actual LEAP cohorts. Approve pending Google Flow hero video and remaining Nano Banana image prompts in `docs/pending-media-generation.md`.
10. **Contact Form Backend:**
    - Educraftor's legacy ClickUp iframe intake (`main.js`) has been safely removed and replaced with a clean `mailto:leap@lead-africa.com` handler preserving the original form styling. Supply a live backend endpoint (or CRM form) if server-side submission is required.
11. **Canonical Domain:**
    - Provide the final production domain for canonical `<link rel="canonical">`, `sitemap.xml`, and absolute Open Graph `og:image` URLs.

# Client Content Gap Analysis — Previous Transformation vs. Prototype Requirements

> **Audit Date:** 2026-12-28  
> **Source of Truth:** `https://leap-experience-gilt.vercel.app/start` (all 32 screens extracted)  
> **Audited Implementation:** `/Users/abinesh/Documents/educraftor/` (prior pass before reconstruction)

---

## 1. What Was Previously Implemented Correctly
- Brand identity replaced (`LEAP Experience`, `Lead Africa Network`, `leap@lead-africa.com`).
- Design system preserved (`main.css` byte-identical, `Montreal` local `.woff` fonts, `#F44A27` / `#0C0C0C` / `#8F8F8F` / `#EFEFEF` / `#FFFFFF`, `960/961px` breakpoints).
- Original `<video class="main__video">` restored with Google Flow 1080p `assets/leap/videos/leap-hero.mp4` (`4.26 MB`, verified live).
- All 11 genuine Nano Banana editorial photos & conceptual still lifes generated locally.
- ClickUp CRM iframe intake removed from `main.js`.
- Draft Privacy Notice partially rewritten using `/privacy`.

---

## 2. Critical Gaps & Unacceptable Content in the Prior Pass
| Issue Category | What Was Wrong in Prior Pass | Required Correction |
|---|---|---|
| **Missing Client-Required Pages** | No `programme.html`, `programme-journey.html`, `sample-week.html`, `personal-development.html`, `assessments.html`, `mentoring.html`, `learning-experience.html`, `fees.html`, `register.html`, `certification.html`, `check.html`, `free-resources.html`, `alumni.html`, `help.html`, or `sign-in.html`. | Create all 18 meaningful LEAP public pages using existing design components. |
| **Unwanted Legacy Template Structure** | Retained all 20 Educraftor filenames including `finish-education.html`, `global-coaches.html`, `phenomenal-educators.html`, `phenomenal-educators-programme.html`, and 10 invented `project-1..10.html` pages masquerading as case studies/themes. | Retire & cleanly redirect legacy URLs to real LEAP pages; remove unrelated content completely. |
| **Missing Homepage Programme Depth** | Homepage still followed Educraftor's generic problem/solution/service-card marketing template with vague copy ("Purpose-Driven Leadership", "Outcomes That Shape Every Leader") rather than explaining the real LEAP lifecycle. | Rebuild `index.html` around the 13 actual client-required sections: Hero, About, At a Glance, 3-Stage Journey, Sample Week 3 (7 activities), 6-Step PDP, Learning Experience, Commitment & 3×80% Certification, Fees & Payment, Alumni, Free Resources, FAQs, Final CTA. |
| **Missing 6-Step Application (`register.html`)** | "Apply for LEAP" only opened `mailto:` instead of presenting the actual 6-step application structure and real 6 leadership questions from `/register`. | Build `register.html` with the real 6 steps, all 6 questions, referee fields, country codes, consents, and payment choices — clearly labelled as a frontend preview (no insecure persistence, no fake submission/payment success). |
| **Missing Payment Method Details (`fees.html`)** | Mentioned `$120` and `3 × $50` briefly, but omitted Pesapal card/mobile money fee disclosure, manual M-Pesa till verification rules, and separate approval vs. payment status. | Build complete `fees.html` + Homepage Section 09 with all details explicitly flagged for client confirmation. |
| **Missing Sample Week & Cohort Rules** | Did not explain Monday releases, 3 chapters/week, odd-week live sessions (1, 3, 5, 7, 9, 11), WhatsApp peer groups rotating every 2 weeks, or that reflections are **never private**. | Build `sample-week.html` + Homepage Section 05 explicitly marking Week 3 as an example. |
| **Missing Certification Rule Precision** | Did not state clearly that the three **80% thresholds are independent** (cannot be averaged) or explain the **excused absence** rule & Program Director signature. | Build `certification.html` + Homepage Section 08 + honest `check.html` verification page. |
| **Missing Free Resources, Help & Sign-In** | Zero public pages explaining Free Resources (recorded talks, sermon notes, devotional guides, reading lists), Help/Who to ask (Messages / WhatsApp / `leap@lead-africa.com`), or Sign-In methods (Google, Facebook, 6-digit email code). | Build `free-resources.html`, `help.html`, `sign-in.html`. |
| **Incomplete Modal/Link Mapping** | Navigation links still pointed to `training-programmes.html`, `innovation-hubs.html`, `ecosystem.html`, and old course URLs. | Rebuild desktop, mobile, fixed-nav, modal, and footer navigation to real LEAP routes. |
| **Generic Marketing Copy** | Retained filler phrases ("Create Lasting Impact", "Unlock Your Potential" without specifics, generic 9-objective lists copied from Educraftor `about-us.html`). | Replace with concrete, verified LEAP requirements from the prototype. |

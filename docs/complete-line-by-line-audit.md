# Complete Line-by-Line Forensic Audit — LEAP Experience

> **Audit Date:** 2026-12-28  
> **Client Reference:** `https://leap-experience-gilt.vercel.app/` (all 32 screens + `/gallery`)  
> **Active Local Website:** 18 public HTML pages + 17 retired redirects (35 HTML files total)

---

## Measured Summary Counts
- **Client screens reviewed:** 32 (+ `/gallery` design gallery = 33 routes)
- **Local HTML files reviewed:** 35 (18 active public pages + 17 legacy redirect files)
- **Tracked audit requirements:** 34
- **Matched before forensic correction:** 14
- **Logo mismatches found & corrected:** 1 global mismatch (across all 35 HTML files — header, footer, modals, favicon)
- **Missing / partial requirements closed in this pass:** 5 (`check.html` 5 states, `personal-development.html` review/export, `learning-experience.html` account/data items, `privacy-policy.html` draft legal clauses, `register.html` retry & confirmation separation)
- **Incorrect items fixed:** 6 (synthetic logo, `filter: brightness(0)` risk, `Not Yet Met Met` typo, dark-hero CTA contrast, inner-page subtitle overlap, unbordered wizard tabs)
- **Broken links remaining:** `0`
- **Forbidden / legacy / sample-name hits remaining:** `0`
- **Pending client approvals:** 10 (see `docs/pending-client-confirmation.md`)
- **Pending backend / portal integrations:** 8 areas (see `docs/pending-functional-integrations.md`)

---

## Line-by-Line Requirement Comparison Table
| Audit ID | Client URL | Client Section | Client Requirement | Local File | Current Content Status | Final Status | Evidence |
|---|---|---|---|---|---|---|---|
| AUD-01 | `/gallery`, `/start` | Header Branding | Official LEAP wordmark (`/brand/leap-wordmark.png`) | All 35 `.html` | Previously synthetic SVG -> **Corrected** with exact byte-identical PNG | MATCHED | `docs/logo-comparison-audit.md` |
| AUD-02 | `/gallery`, `/start` | Header Branding | Official LAN emblem (`/brand/lan-emblem.png`) | All 35 `.html` | Previously `"LAN"` circle SVG -> **Corrected** with exact byte-identical PNG | MATCHED | `docs/screenshots/rebuilt/home_1440x900.png` |
| AUD-03 | `/start` | Browser Tab | Official `/favicon.ico` (`256×256`) | All 35 `.html` | Previously synthetic ICO -> **Corrected** byte-identically | MATCHED | `assets/leap/branding/official-favicon.ico` |
| AUD-04 | `/register` | Step 1 Intro | Official programme name & LAN identity | `index.html`, `about-us.html`, `programme.html` | Exact wording present | MATCHED | All 18 pages |
| AUD-05 | `/register` | Step 1 Intro | Aspiring & experienced leaders, gifts/talents, styles, traits/character | `index.html`, `about-us.html`, `programme.html` | Exact meaning present | MATCHED | `index.html` Sec 01 |
| AUD-06 | `/sample-week`, `/cohorts` | Structure | 12 weeks, 3 modules × 4 weeks, 6 live odd-week sessions | `index.html`, `programme.html`, `programme-journey.html` | Complete; official module titles flagged pending | MATCHED / PENDING CLIENT APPROVAL | `programme-journey.html` |
| AUD-07 | `/sample-week`, `/resources` | Weekly Rhythm | 3 chapters/week released Mondays; 1 reflection each due Sunday | `index.html`, `sample-week.html` | Exact rule stated | MATCHED | `sample-week.html` |
| AUD-08 | `/sample-week`, `/reflections` | Visibility | Cohort reflections readable by cohort & facilitators (never private) | `index.html`, `sample-week.html`, `learning-experience.html` | Explicitly stated | MATCHED | `sample-week.html` |
| AUD-09 | `/sample-week`, `/cohorts` | Peer Groups | WhatsApp peer groups rotating every 2 weeks | `index.html`, `sample-week.html`, `help.html` | Exact rule stated | MATCHED | `sample-week.html` |
| AUD-10 | `/sample-week` | Week 3 Example | 7 activities (Ch 4, Ch 5, Ch 6, cohort reflections, Session 2, WhatsApp, My Plan) | `index.html`, `sample-week.html` | Explicitly labelled prototype example | MATCHED | `docs/screenshots/rebuilt/sample-week_1440.png` |
| AUD-11 | `/onboarding` | Get Ready | 2-week sign-in deadline, 11-step checklist, commitment pledge | `index.html`, `programme-journey.html`, `sign-in.html` | Present; in-person vs. online wording flagged | MATCHED / PENDING CLIENT APPROVAL | `programme-journey.html` |
| AUD-12 | `/register` | Step 1 Fields | First/last name, 14 country codes, phone, email, 3 consents (privacy, EU storage, 18+) | `register.html` | All fields present (preview only) | MATCHED / PENDING BACKEND INTEGRATION | `register.html` |
| AUD-13 | `/register` | Steps 2–4 | All 6 verbatim leadership questions (values, accomplishments, hardest part, growth areas, motivation, outcomes) | `register.html` | All 6 verbatim questions present | MATCHED | `register.html` |
| AUD-14 | `/register` | Step 5 | Referee full name, relationship/role, email, country code, phone | `register.html` | All fields present (preview only) | MATCHED | `register.html` |
| AUD-15 | `/register` | Step 6 Plans | Pay in full US$120 (lifetime access) / 3 × US$50 = US$150 | `index.html`, `fees.html`, `register.html` | Flagged for client confirmation | MATCHED / PENDING CLIENT APPROVAL | `fees.html` |
| AUD-16 | `/register` | Step 6 Methods | Pesapal card/mobile money (fee at checkout, local currency, retry link) + M-Pesa till `5727883` (`reported` vs `verified`) | `fees.html`, `register.html` | Updated with retry & status separation; till flagged pending | MATCHED / PENDING CLIENT APPROVAL | `docs/screenshots/rebuilt/register_step6_1440.png` |
| AUD-17 | `/plan` | 6 PDP Steps | Personal Info, Wheel of Life, Select Areas, SMART Goals, Mentor(s), Mentees | `index.html`, `personal-development.html` | All 6 steps & privacy note | MATCHED | `personal-development.html` |
| AUD-18 | `/plan` | Assessments | Scale 5 (Always)–1 (Never), <3 suggested, manual confirmation, retake behaviour, Heart/Head/Hands | `assessments.html`, `personal-development.html` | Exact rules; statements/categories flagged pending | MATCHED / PENDING CLIENT APPROVAL | `assessments.html` |
| AUD-19 | `/plan` | SMART & Mentoring | Goal fields, monthly review, mentor/mentee fields, facilitator/mentor review, PDP export | `personal-development.html`, `mentoring.html` | Export note added in this pass | MATCHED / PENDING BACKEND INTEGRATION | `personal-development.html` |
| AUD-20 | `/`, `/calendar`, `/session`, `/submission`, `/resources`, `/progress`, `/messages`, `/feedback`, `/me` | Participant Portal | 4 main tabs + supporting tools + account/data requests | `index.html`, `learning-experience.html` | Expanded in this pass with account/session/data items | MATCHED / PENDING BACKEND INTEGRATION | `learning-experience.html` |
| AUD-21 | `/sample-week`, `/progress`, `/attendance` | Certification | Three independent 80% thresholds (readings, reflections, attendance); excused counts; Program Director signature | `index.html`, `certification.html`, `help.html` | Explicitly states independence | MATCHED | `certification.html` |
| AUD-22 | `/check` | Verification | All 5 states (`Valid`, `Imported`, `Number-only`, `Not found`, `Withdrawn`); number-only hides name; imported disclaims digital 80% | `check.html` | Added all 5 states explicitly; lookup disabled pending DB | MATCHED / PENDING BACKEND INTEGRATION | `docs/screenshots/rebuilt/check_1440.png` |
| AUD-23 | `/sign-in`, `/session-ended`, `/no-access` | Auth & States | Google, Facebook, 6-digit email code from `leap@lead-africa.com`; role separation | `sign-in.html`, `learning-experience.html` | Honest guide (no fake OTP) | MATCHED / PENDING BACKEND INTEGRATION | `sign-in.html` |
| AUD-24 | `/alumni` | Alumni | Continued PDP/SMART goals, mentoring invites, announcements, events, opt-in directory, cohort files, imported alumni | `index.html`, `alumni.html` | Complete; rules flagged pending | MATCHED / PENDING CLIENT APPROVAL | `alumni.html` |
| AUD-25 | `/free-resources` | Public Library | Recorded talks, sermon notes, devotional guides, reading lists (no fake downloads) | `index.html`, `free-resources.html` | Categories shown; files pending LAN | MATCHED / PENDING CLIENT APPROVAL | `free-resources.html` |
| AUD-26 | `/help` | Support & FAQs | Facilitator via Messages, WhatsApp peer group, `leap@lead-africa.com` + 5 support topics | `index.html`, `help.html` | Complete; no fake phones/hours | MATCHED | `help.html` |
| AUD-27 | `/privacy` | Draft v1 Notice | All sections: controller, collected data, purposes, visibility, retention, unused accounts, consent version/date, EU storage, security incidents, applicable laws | `privacy-policy.html` | Expanded in this pass; marked Draft pending legal review | MATCHED / PENDING CLIENT APPROVAL | `privacy-policy.html` |
| AUD-28–AUD-34 | `/queue`, `/attendance`, `/review`, `/dashboard`, `/registrations`, `/cohorts`, `/alumni-import`, `/reports` | Staff / Admin | 8 staff screens & risk triggers (7-day inactivity, unexcused absence, overdue reflection; 1=follow-up, 2+=at risk, 2 consecutive=check-in) | Documented only (`client-source-content.md`) | Properly kept off public nav | NOT APPLICABLE TO PUBLIC WEBSITE / PENDING BACKEND INTEGRATION | `docs/pending-functional-integrations.md` |

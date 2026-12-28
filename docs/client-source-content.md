# Extracted Client Source Content — All 32 LEAP Prototype Screens

> **Source:** `https://leap-experience-gilt.vercel.app/` (extracted 2026-12-28 via SSR + JS chunks + headless Chromium rendering)  
> **Note:** Prototype explicitly marks participant names, dates, cohort IDs, sample scores, and draft legal notices as **sample/mockup data**. They are excluded from public claims.

---

## 1. Complete 32-Screen Inventory
| Group | Route | Title | Extracted Core Purpose |
|---|---|---|---|
| Visitor | `/register` | Apply for LEAP | 6-step application: Personal details, Background, Ministry context, Leadership goals, Referee details, Payment |
| Visitor | `/sample-week` | A week in LEAP | Week 3 example (7 parts), commitment pledge, 3×80% certification rule, LEAP at a glance |
| Visitor | `/free-resources` | Free resources | Public library: Reading lists, Recorded talks, Devotional guides, Sermon notes (9 sample files) |
| Visitor | `/check` | Check a certificate | Public certificate link/QR verification; confirms issued/withdrawn without exposing scores/reflections |
| Visitor | `/privacy` | Privacy notice | v1 plain-English draft (pending Program Director & legal approval) |
| First sign-in | `/onboarding` | Get ready | Sign in within 2 weeks of approval; 6-digit email code, Google, or Facebook; 11-step checklist & commitment signature |
| Participant | `/` | This week | Current week of 12 and one clear next action |
| Participant | `/calendar` | Calendar | All 12 weeks, biweekly live sessions, time zone conversion, export to calendar |
| Participant | `/session` | Session page | Prepare (3 chapters + prompt), join link (opens 15 min prior), attendance slip, follow-up |
| Participant | `/submission` | Reflection with feedback | Feedback, device draft, version history, 4-tier non-certificate rubric (Exceeded / Met / Partly Met / Not Yet Met) |
| Participant | `/reflections` | Cohort reflections | Shared reflections across cohort (never private); peer comments; filter by week/chapter |
| Participant | `/resources` | Resources | Private cohort library (3 chapters/week + slides/worksheets/guides); lifetime access if paid in full & completed |
| Participant | `/plan` | My plan | 6-step Personal Development Plan: Personal Info, Wheel of Life, Select Areas, SMART Goals, Mentor(s), Mentees + Heart/Head/Hands |
| Participant | `/progress` | My progress | Independent 80% bars (readings, reflections, attendance); facilitator view adds private note & reminder action |
| Participant | `/messages` | Messages | Private messaging with facilitators and LAN office (email alerts from `leap@lead-africa.com`) |
| Participant | `/feedback` | Midpoint feedback | Week 6 form: pace, what helps most, blockers, session time suitability, facilitator notes |
| Participant | `/me` | Me | Profile, participant ID, time zone, reminder preferences, payment record, commitment, certificate |
| Staff | `/queue` | Work queue | Items needing human attention with reason, owner, and age |
| Staff | `/attendance` | Take attendance | Present, absent, or excused (one tap per person; excused counts toward 80%) |
| Staff | `/review` | Review a reflection | Write feedback, rate, accept or request changes |
| Staff | `/dashboard` | Staff dashboard | Headline metrics, on track / needs follow-up / at risk (3 triggers: 7-day inactivity, unexcused absence, overdue reflection) |
| Staff | `/registrations` | Registrations | Shortlist & approve/decline into cohorts; payment remains a separate record |
| Staff | `/cohorts` | Cohorts | Groups, schedule (3 × 4 weeks, odd-week Thu sessions), peer groups rotating every 2 weeks, per-person progress |
| Staff | `/alumni-import` | Alumni import | Import pre-platform alumni individually or via CSV (marked Imported, excluded from active metrics) |
| Staff | `/reports` | Reports | 5 logged CSV/Excel exports (Participants, Roster, Registrations, Attendance, Progress) — never exports intake answers, plans, or payment codes |
| System | `/sign-in` | Sign in | Google (Gmail), Facebook, or 6-digit email code from `leap@lead-africa.com` |
| System | `/session-ended` | Session ended | Automatic sign-out notice after inactivity |
| System | `/no-access` | No access | Role restriction message for staff-only routes |
| System | `/help` | Help | Who to ask (Facilitator via Messages / WhatsApp peer group / `leap@lead-africa.com`) + 5 common questions |
| System | `/states/offline` | Offline notice | Strip shown when connection drops |
| System | `/states/loading` | Loading | Loading skeleton state |
| Alumni | `/alumni` | Alumni home | Announcements, mentor-a-new-cohort invitations, events, free resources, opt-in directory, cohort files |

---

## 2. Verbatim Programme Introduction & 6 Application Questions (`/register`)
> "The Leadership Enrichment Accelerated Program (LEAP) is a 12-week program designed for both aspiring and experienced leaders. It provides an opportunity to unlock leadership potential by helping participants understand their unique gifts and talents, explore various leadership styles, and develop the traits and character essential for effective leadership."

1. **Background Q1:** What are the most important values you demonstrate as a leader?
2. **Background Q2:** What are some accomplishments as a leader that you are proud of?
3. **Ministry context Q3:** What is the most difficult part of being a leader?
4. **Leadership goals Q4:** In which areas would you like to grow and develop?
5. **Leadership goals Q5:** Why are you interested in this program?
6. **Leadership goals Q6:** What outcomes would you like to achieve as a result of participating in it?

**Consents (Step 1):** Privacy notice agreement · Secure EU server storage agreement *(flagged for legal review)* · Confirmation of age 18+.  
**Referee Details (Step 5):** Full name · Role/relationship · Email · Phone (country code + number).  
**Country Codes Supported:** Kenya (+254), Uganda (+256), Tanzania (+255), Rwanda (+250), Burundi (+257), South Sudan (+211), Ethiopia (+251), Nigeria (+234), Ghana (+233), Zambia (+260), Malawi (+265), Zimbabwe (+263), South Africa (+27), Other.

---

## 3. Verbatim Fees, Payment Plans & Unresolved Business Rules (`/register`)
- **Pay in full:** US$120 (one payment; lifetime access to readings upon full payment & completion).
- **Pay in 3 instalments:** US$50 before each module (US$150 total; first US$50 now, next two due before Module 2 and Module 3 start).
- **Pesapal:** Card or mobile money; transaction fee added at checkout and total shown in local currency; LEAP never sees or stores card/wallet details.
- **Manual M-Pesa Till (flagged for confirmation):** Prototype lists `LIPA NA MPESA TILL NO. 5727883 - BOOKS ON DEMAND - AFRICA`. Fields: Date paid, Confirmation code, Amount paid, Currency. Stays unverified until LAN office checks till statement.
- **Unresolved mockup flags:** Exact exchange rate for shillings · Whether facilitator private notes are allowed · Final official Module 1–3 titles · Official Wheel of Life categories & Heart/Head/Hands statements/scoring · In-person vs. online wording in commitment pledge · Directory rules beyond opt-in · Final retention policy & EU storage legal wording · Participant ID format · Whether name changes require LAN approval.

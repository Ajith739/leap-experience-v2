# LEAP Experience — Content Mapping & Client Verification

> **Source Prototype:** `https://leap-experience-gilt.vercel.app/start`  
> **Organisation:** Lead Africa Network (LAN)  
> **Programme:** Leadership Enrichment Accelerated Program (LEAP Experience)  
> **Contact:** `leap@lead-africa.com`

---

## 1. Verified Facts Extracted from Client Prototype

| Category | Verified Prototype Detail | Client Confirmation Status |
|---|---|---|
| Full Programme Name | Leadership Enrichment Accelerated Program (LEAP) | Verified |
| Brand Name | LEAP Experience | Verified |
| Organisation | Lead Africa Network (LAN) | Verified |
| Official Email | `leap@lead-africa.com` | Verified |
| Duration | 12-week leadership development programme | Verified |
| Module Structure | 3 modules (4 weeks each) | Verified in `/register` & `/session` |
| Session Cadence | Live online discussion sessions every 2 weeks (90 min) | Verified in `/calendar` & `/session` |
| Weekly Rhythm | Readings (3 chapters/week), reflections, cohort group discussion | Verified in `/resources` & `/reflections` |
| Attendance Commitment | 80% attendance (plus 80% readings & 80% reflections for certificate) | Confirm in-person vs. online wording in pledge |
| Pricing — Full Payment | US$120 (full payment) | **Confirm before launch** |
| Pricing — Instalments | 3 × US$50 = US$150 (before each module) | **Confirm before launch** |
| Payment Gateway | Pesapal (card or mobile money; transaction fee added at checkout) | **Confirm production gateway** |
| Application Steps | 6 steps: Personal details, Background, Ministry context, Leadership goals, Referee details, Payment | Verified in `/register` |
| PDP Tool (6 Steps) | Personal Info, Wheel of Life, Select Growth Areas, SMART Goals, Mentor(s), Mentees | Wheel categories/scoring marked sample |
| Leadership Assessments | Heart, Head, and Hands assessments | Exact statements/scoring marked pending |
| Certificate | Signed by Program Director; public verification URL / QR code | Confirm production verification domain |
| Alumni Experience | Alumni home, opt-in directory, events, mentoring invitations, cohort files | Verified in `/alumni` |
| Privacy Notice | Plain-English v1 draft in `/privacy` (2-yr retention unless lifetime access) | **Requires Program Director & legal review** |

### Prototype Data Explicitly Excluded (NOT published as real facts)
- Sample participant/facilitator names: Amara Okafor, Grace Mwangi, Joel Mutasa, Ruth Nakato, Esther, Brian Otieno, Mercy Achieng, Daniel.
- Sample assessment scores (`Heart 38/50`, `Head 41/50`, `Hands 33/50`, Wheel of Life numbers).
- Sample cohort dates, IDs (`LA-2603-07`, `LA-CRT-0001`), and curriculum chapter titles explicitly marked as mockup/sample.
- Prototype Vercel app URL is **not** linked as a live production login/payment destination.

---

## 2. Navigation Mapping (Exact DOM Structure Preserved)
| Original Label | Replacement Label | Destination |
|---|---|---|
| Homepage | Home | `index.html` |
| About us | About LEAP | `about-us.html` |
| Our services | Our Programme | Dropdown trigger |
| Training Programmes | Leadership Programme | `training-programmes.html` |
| Innovation Hubs | Personal Development | `innovation-hubs.html` |
| Ecosystem in Action | Leadership in Action | `ecosystem.html` |
| Get in touch | Get in Touch | `#contact` / `mailto:leap@lead-africa.com` |
| Educraftor Academy (fixed nav) | Learning Portal | Opens `#modal-academy` (repurposed to LEAP Portal & Journey quick links) |

---

## 3. Page-by-Page Transformation Map
| Existing File | Transformed LEAP Page Title | Role |
|---|---|---|
| `index.html` | LEAP Experience \| Leadership Development by Lead Africa Network | Primary homepage (sections 01–07) |
| `about-us.html` | LEAP Experience \| About LEAP | Lead Africa Network, purpose, Heart-Head-Hands, leadership themes |
| `training-programmes.html` | LEAP Experience \| Leadership Programme | 12-week journey, 3 modules, fees (flagged for confirmation), application |
| `innovation-hubs.html` | LEAP Experience \| Personal Development & Mentoring | Wheel of Life, Heart/Head/Hands, SMART goals, mentoring |
| `ecosystem.html` | LEAP Experience \| Leadership in Action | Applied leadership, cohort learning, community & alumni pathways |
| `global-coaches.html` | LEAP Experience \| Programme Structure & 12-Week Journey | Deep dive into sessions, readings, reflections, attendance & completion |
| `phenomenal-educators.html` | LEAP Experience \| Assessments & Personal Development Plan | 6-step PDP, self-awareness assessments, SMART goals |
| `finish-education.html` | LEAP Experience \| Facilitated Cohort Learning | Live biweekly sessions, peer reflection, facilitator support |
| `phenomenal-educators-programme.html` | LEAP Experience \| Alumni & Mentoring Community | Alumni network, events, mentoring incoming cohorts |
| `privacy-policy.html` | LEAP Experience \| Privacy Notice | Plain-English draft based on prototype `/privacy` (marked draft) |
| `project-1.html` – `project-10.html` | LEAP Experience \| Leadership Pillars & Journey Guides (10 pages) | Individual thematic deep-dives (Purpose, Character, Self-Awareness, Mentoring, etc.) — no invented case studies or fake outcomes |

---

## 4. Homepage Section-by-Section Mapping (`index.html`)
| Section | Original Educraftor Content | New LEAP Experience Content | Asset Notes |
|---|---|---|---|
| Hero | Driving Innovation in Education... | Lead with Purpose. Grow with Intention. Create Lasting Impact. | Video slot (`leap-hero.mp4` pending Google Flow) + Nano Banana poster & mobile BG |
| (01) Challenge | Why Learning Ecosystems? | Why Leadership Development? / The Need for Purpose-Driven Leadership | Nano Banana `leadership-challenge.webp` |
| (02) Solution | What is a Learning Ecosystem? | What is LEAP Experience? (12-week guided journey) | Nano Banana `collaborative-learning.webp`, `mentoring-session.webp`, `group-leadership.webp` |
| (03) What We Do | 3 service cards | Leadership Programme, Personal Development, Leadership in Action | Nano Banana `purposeful-leader.webp` |
| (04) Framework | Innovation Framework / CRAFTOGOGY | Heart, Head & Hands Leadership Framework | Nano Banana panoramic banner + `leadership-framework.svg` |
| (05) Outcomes | Testimonials slider (4 Educraftor clients) | 4 Leadership Development Themes (no fake quotes/portraits) | 4 conceptual monochrome-on-`#F44A27` visuals |
| (06) Pillars | Partners & Clients ticker (50 logos) | Programme Pillars (Purpose, Character, Learning, Mentoring, Action, Community) | 6 original vector pillar SVGs |
| (07) Contact | Get in touch form | Apply / Enquire (`leap@lead-africa.com`) — ClickUp hook removed | Client-side mailto/confirmation pending backend |
| Footer | Educraftor Oy Ab, Finland | LEAP Experience · Lead Africa Network · `leap@lead-africa.com` | Original vector `leap-logo-light.svg` |

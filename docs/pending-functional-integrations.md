# Pending Functional & Backend Integrations

> This static public website intentionally **does not** fake authentication, form persistence, payments, or certificate verification.

| Feature / Portal Area | Prototype Screens | Current Static Website Status | Required Production Integration |
|---|---|---|---|
| 6-Step Application Submission | `/register` | Interactive frontend preview only (no persistence, no submission) | Secure backend API, database, referee emails, spam protection & legal consent logging |
| Pesapal & M-Pesa Payment Verification | `/register`, `/registrations` | Informational only (zero live charge) | Pesapal checkout webhooks + LAN office manual M-Pesa till verification workflow |
| Sign In & Onboarding | `/sign-in`, `/onboarding`, `/session-ended`, `/no-access` | Honest informational guide | Production OAuth (Google/Facebook) + 6-digit email OTP service from `leap@lead-africa.com` |
| Participant Portal | `/`, `/calendar`, `/session`, `/submission`, `/reflections`, `/resources`, `/plan`, `/progress`, `/messages`, `/feedback`, `/me` | Public overview (`learning-experience.html`) | Authenticated learner web application (separate from public marketing site) |
| Staff / Facilitator / Admin Portal | `/queue`, `/attendance`, `/review`, `/dashboard`, `/registrations`, `/cohorts`, `/alumni-import`, `/reports` | Documented only; kept off public nav | Role-restricted staff application with risk triggers, audit logs & logged CSV/Excel exports |
| Certificate Verification Lookup | `/check` | Honest disabled lookup UI + `mailto:` | Public tokenised QR/link lookup endpoint (never enumerating names from number alone) |
| Free Public Resources Library | `/free-resources` | 4 resource category cards; zero fake downloads | Verified CDN/file links supplied by LAN |
| Contact / Enquiry Forms | Footer & Contact Modal | Honest `mailto:leap@lead-africa.com` draft opener | Optional server-side intake API / CRM webhook |

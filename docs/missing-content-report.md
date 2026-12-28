# Missing Content Report (Before Forensic Correction)

| Item | Client Source | Previous Local State | Resolution Applied |
|---|---|---|---|
| Official LEAP wordmark & LAN emblem | `/start`, `/gallery`, `/brand/` | `LOGO MISMATCH` — replaced by synthetic chevron SVG | Replaced everywhere with unmodified `official-leap-wordmark.png`, `official-lan-emblem.png`, and `official-favicon.ico` |
| All 5 public certificate verification states (`Valid`, `Imported`, `Number-only lookup`, `Not found`, `Withdrawn`) | `/check` | `PARTIAL` — only general explainer present | Added all 5 states explicitly on `check.html` (noting imported certs never claim digital 80% measurement & number-only never reveals holder name) |
| PDP review & export requirement | `/plan` | `PARTIAL` — missing export mention | Added end-of-programme review & planned PDP export note on `personal-development.html` |
| Account, payment history, reminder prefs, session expiration & data request items | `/me`, `/session-ended`, `/states/*` | `PARTIAL` | Added explicit participant feature card on `learning-experience.html` |
| Privacy sections (unused accounts, consent version/date, security incident procedure, applicable laws) | `/privacy` | `PARTIAL` | Added explicitly to `privacy-policy.html` as draft items awaiting legal approval |
| Failed Pesapal payment retry flow & post-submission confirmation status separation | `/register` | `PARTIAL` | Added explicitly to Step 6 of `register.html` |
| Backend-dependent features (application API, Pesapal/M-Pesa live verification, OTP/OAuth auth, live portal, staff dashboards, certificate DB, real PDF/MP3 files) | All 32 screens | `PENDING BACKEND INTEGRATION` | Documented honestly in `docs/pending-functional-integrations.md`; no fake backend simulation |

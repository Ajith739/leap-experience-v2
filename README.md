# LEAP Experience V2 — Frontend-Only Interactive LMS Demonstration

Pure static HTML, CSS, and vanilla JavaScript frontend demonstration for **Lead Africa Network (LAN)** — no backend server, database, SMTP, or OAuth credentials required.

## Run Locally

```bash
npm run dev
# or with Python:
python3 -m http.server 8080
```

Open `http://localhost:8080/`.

> **Note on `file://`:** All internal links use relative paths so pages link cleanly from the filesystem, though modern browsers restrict `localStorage` isolation across `file://` origins. Use the static preview server above (or Vercel static hosting) for full cross-page state persistence.

## Client Demonstration Access

Visit `sign-in.html`:
- **Email 6-digit demo codes:** `246810` (valid), `000000` (invalid), `999999` (expired)
- **One-click fictional accounts:**
  - New Participant (Onboarding `0 of 11`): `new.participant@leap-example.test`
  - Existing Participant (Week 4): `amina.demo@leap-example.test`
  - Facilitator (Cohort 26-02): `facilitator.demo@leap-example.test`
  - Authorised LAN Staff: `staff.demo@leap-example.test`
  - Alumni (Cohort 26-01): `alumni.demo@leap-example.test`

Click **Reset demo** in the top bar (or on `sign-in.html`) to restore deterministic sample records.

## Important Notice

All authentication, role checks, payments, receipts, emails, certificates, and cohort records in this repository are **fictional frontend demonstrations only**. Production deployment requires server-side authentication, authorisation, database persistence, payment verification, and official content/legal approvals from Lead Africa Network.

## Automated Verification

```bash
npm test
npm run test:live
```

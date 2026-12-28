# Final Visual Verification — Reconstructed LEAP Experience

> **Date:** 2026-12-28  
> **Screenshots Archived:**
> - Original backup: `docs/screenshots/original/`
> - Prior LEAP & live H.264 hero video Chrome proof: `docs/screenshots/leap/` & `docs/screenshots/mobile/`
> - Reconstructed 18-page site: `docs/screenshots/rebuilt/`

## 1. Automated Headless Chromium 1260 QA Results
- **Responsive viewports (`1920`, `1440`, `1280`, `1024`, `961`, `960`, `768`, `390`, `360px`):** **`0/9` issues** (0 horizontal overflow, 0 broken visible images, 0 failed network requests, 0 console errors).
- **All 18 public pages (`1440 × 900`):** **`0/18` issues**.
- **6-step `register.html` wizard interaction:** `step2Visible: true`, `step6Visible: true`, `step6BtnText: "Backend Pending"`.

## 2. Design & Animation Parity
- **Typography:** `Montreal` local `.woff` files preserved verbatim (`main.css` byte-identical to original backup).
- **Colour Palette:** `#F44A27`, `#0C0C0C`, `#8F8F8F`, `#EFEFEF`, `#FFFFFF` preserved verbatim.
- **GSAP & Swiper Verification:** `ScrollSmoother` active (`smoothTransform: true`), `ScrollTrigger` header inversion (`headerActive: true`), `SplitText` active (`splitLines: 1146`), `Swiper` slider advance verified (`"01 · Learn..."` → `"02 · Reflect..."`).
- **Hero Video:** `<video class="main__video">` restored with Google Flow 1080p `assets/leap/videos/leap-hero.mp4` (`4.26 MB`, H.264, `10.0s`, live-verified in Chrome across Scene A & Scene B, `87/87` HTTP `200`).
- **Mobile Hero Portrait:** 2K Nano Banana 3 dark concrete/timber portrait integrated into `assets/7c153f3100d1f077c533.png`.

## 3. Visual Polish Fixes Applied After Screenshot Review
1. Added crisp white outline border to secondary hero button (`Explore the Programme`) on `index.html` so it reads clearly against the dark `#0C0C0C` video hero on both desktop and mobile.
2. Shortened inner-page hero subtitles with explicit `<br>` line breaks (`programme`, `programme-journey`, `sample-week`, `learning-experience`, `fees`, `certification`) so copy never collides with the fixed bottom-right `Portal & Sign In` button.
3. Added crisp `1px solid #0C0C0C` border to inactive step tabs on `register.html`.

## 4. Honest Open Items (Non-Technical / Backend Pending)
- Live backend APIs required for: 6-step application submission & persistence, Pesapal/M-Pesa payment verification, Google/Facebook/6-digit OTP sign-in, participant portal (`This Week`, `Calendar`, `My Plan`, `Me`), staff/admin workflows (8 screens), certificate lookup (`/check`), and verified public resource downloads (`/free-resources`).
- Client approvals required: official Module 1–3 titles, Wheel of Life categories, Heart/Head/Hands statements & scoring rules, final fees & M-Pesa till confirmation, legal approval of draft v1 Privacy Notice & EU storage wording, logo approval, and regionally enforced Flow sparkle watermark placement.

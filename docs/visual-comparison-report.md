# Visual Comparison Report — Original Backup vs. LEAP Experience

> **Date:** 2026-12-28  
> **Total Captured Screenshots:** **36 PNG files** in `docs/screenshots/{original,leap,mobile}/`  
> **Browsers Used:** Headless Chromium 1260 (CDP) across all 10 viewports + all 20 HTML pages; real Google Chrome for live H.264 `leap-hero.mp4` playback verification.

---

## 1. Critical Defect Found & Fixed During Live Browser QA
- **Bug Identified:** Our first live Chromium QA pass caught `SyntaxError: Invalid or unexpected token` (`Uncaught`) inside the replacement `mailto:` snippet in `main.js` (an unescaped literal newline inside `"..."`). This had halted GSAP, ScrollSmoother, SplitText, Swiper, modals, and mobile menu initialization.
- **Fix Applied:** Replaced with properly escaped `"\n"` strings and verified via `node --check main.js`.
- **Additional Fixes Caught in Visual Review:**
  1. Fixed **10 broken `<picture><source srcset>` mobile links** in `project-1.html`–`project-10.html` (missing original SVG files replaced with matching LEAP images).
  2. Updated **`leap-symbol-dark.svg`** (`#0C0C0C`, `#FFFFFF`, `#EFEFEF`) so all emblem chevrons pop sharply against the `#F44A27` inner-page heroes.
  3. Shortened the 4 footer pill labels (`About`, `Action`, `Alumni`, `Apply`) to single-line fit matching the original pill rhythm without altering `main.css`.
  4. Refined modal thank-you copy to honestly describe the `mailto:` email-draft action (does not falsely claim server submission).

---

## 2. Responsive Viewport Matrix (`index.html`, LEAP Experience)
| Viewport | Overflow | Broken Visible Imgs | Failed Reqs | Console Errors | Screenshot |
|---|---|---|---|---|---|
| `1920 × 1080` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/leap/index_1920x1080.png` |
| `1440 × 900` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/leap/index_1440x900.png` + `hero_video_sceneA/B.png` |
| `1280 × 720` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/leap/index_1280x720.png` |
| `1024 × 768` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/leap/index_1024x768.png` |
| `961 × 800` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/leap/index_961x800.png` |
| `960 × 800` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/mobile/index_960x800.png` |
| `768 × 1024` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/mobile/index_768x1024.png` |
| `430 × 932` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/mobile/index_430x932.png` |
| `390 × 844` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/mobile/index_390x844.png` |
| `360 × 780` | PASS (false) | 0 | 0 | 0 | `docs/screenshots/mobile/index_360x780.png` |

---

## 3. Live GSAP, Scroll, Interaction & State Verification
| Interaction / Animation | Expected | Actual Result | Status |
|---|---|---|---|
| `ScrollSmoother` (`#smooth-content` transform) | Active smooth scrolling | `hasSmoothContentTransform: true` | **PASS** |
| `ScrollTrigger` header inversion past `.main` | `.header.active` applied | `headerActiveAfterScroll: true` | **PASS** |
| `SplitText` character/word reveal | Splits animated headings | `splitTextLines: 946` | **PASS** |
| `Swiper` Outcomes slider navigation | Advances slide on click | `"Lead with greater..."` → `"Develop meaningful..."` | **PASS** |
| `Swiper` Pillar ticker marquees | 3-row alternating infinite ticker | Visually verified (`index_1440_sec06_pillars.png`) | **PASS** |
| Learning Portal modal (`#modal-academy`) | Opens & displays 5 items | Visually verified (`index_1440_modal_portal.png`) | **PASS** |
| Mobile hamburger menu (`390×844`) | Toggles full-screen menu | `menuActive: true` + visually verified (`index_390_menu_open.png`) | **PASS** |
| Live H.264 Hero Video (`leap-hero.mp4`) | Autoplay + multi-scene loop | Visually verified in Chrome (`sceneA.png` + `sceneB.png`, `87/87` HTTP 200) | **PASS** |

---

## 4. All 20 HTML Pages Audit (`1440 × 900`)
- **Result:** **0/19 internal page issues** (zero overflow, zero broken visible images, zero failed network requests, zero console errors across all 20 pages).
- **Visual screenshots archived** for `index`, `about-us`, `training-programmes`, `innovation-hubs`, `ecosystem`, `privacy-policy`, `global-coaches`, `phenomenal-educators`, `finish-education`, `phenomenal-educators-programme`, and `project-1`.
- **Design Parity Confirmed:** Exact `Montreal` font family, exact `#F44A27` / `#0C0C0C` / `#8F8F8F` / `#EFEFEF` / `#FFFFFF` colour palette, byte-identical `main.css`, and exact original layouts/scroll animations preserved.

---

## 5. Honest Remaining Observations
- **Watermark visibility:** The regionally enforced small Google Flow sparkle watermark sits in the bottom-right corner of `leap-hero.mp4` just above the right edge of the `Learning Portal` button at `1440×900` (retained per service terms).
- **Live `educraftor.com` comparison:** Compared against the exact local backup (`docs/screenshots/original/`), which was mirrored from `https://educraftor.com/`.
- **Client-side JS telemetry limit:** Real Chrome `evaluate_script` was blocked by a user deny rule; all live animation/DOM checks were performed via headless Chromium 1260 CDP while H.264 playback/looping was visually verified in real Chrome.

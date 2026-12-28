# Original Design Audit — Educraftor Local Clone

> **Audit Date:** 2026-12-28  
> **Source Directory:** `/Users/abinesh/Documents/educraftor/`  
> **Backup Location:** Scratch backup preserved before modifications.  
> **Git Status:** Directory is not a Git repository; safe full-copy backup created prior to edits.

---

## 1. Project Architecture & Tech Stack
- **Type:** Static multi-page website cloned via HTTrack from `https://educraftor.com/`
- **Total HTML Pages:** 20
- **Stylesheet:** Single compiled stylesheet `main.css` (195,245 bytes)
- **JavaScript Bundle:** Single compiled bundle `main.js` (306,341 bytes)
  - Contains **GSAP**, **ScrollTrigger**, **ScrollSmoother**, **SplitText**, **Swiper**, and dynamic adaptive placement (`data-da`).
  - Contains an appended third-party snippet (`EDUCRAFTOR_CLICKUP_INTAKE 2026-11-26`) replacing contact forms with an Educraftor ClickUp iframe (`https://forms.clickup.com/18318070/f/hf0qp-2752/G98P9B3OITRKGD3878`). This snippet **must be neutralized/removed** so forms do not submit to Educraftor's CRM.
- **Asset Inventory (`assets/`):**
  - 354 total files (~44 MB)
  - 229 `.png` files (29.47 MB)
  - 118 `.svg` files (1.35 MB)
  - 5 `.woff` font files (0.19 MB) — `"Montreal"` family (400 normal, 400 italic, 500 normal, 700 normal, 700 italic)
  - 1 `.ico` favicon (`assets/dfaed0561ddf1228f3c8.ico`)
  - 1 `.mp4` hero video (`assets/7d7c06776389caff5ad3.mp4`, 12.64 MB, duration ~10.08 s)

---

## 2. Protected Visual Design System (DO NOT MODIFY)

### Typography
- **Font Family:** `"Montreal"` (loaded locally via `@font-face` in `main.css` and preloaded in `<head>`)
  - `assets/2842e150d6666a9f53bb.woff` (400 normal)
  - `assets/fd6023d89dfd5a1bc19f.woff` (400 italic)
  - `assets/07070ee11dc38bfbd060.woff` (500 normal)
  - `assets/b44b93a780ecd8dbafec.woff` (700 normal)
  - `assets/74018b55c3bd739538a4.woff` (700 italic)

### Extracted Colour Palette
- **Primary Accent:** `#f44a27`
- **Dark / Ink:** `#0c0c0c`, `#000`, `#333`
- **Neutral Grays:** `#717171`, `#868686`, `#8f8f8f`, `#ccc`, `#dfdfdf`, `#e1e1e1`, `#e4e4e4`, `#e8e8e8`, `#efefef`, `#f6f6f6`
- **Light / Surface:** `#fff`
- **Swiper default utility:** `#007aff` (not part of brand visuals)

### Responsive Breakpoints
- Mobile: `@media only screen and (max-width: 960px)`
- Desktop: `@media only screen and (min-width: 961px)`

---

## 3. Existing Pages (20 HTML Files)
| File | Original Title | Key Purpose |
|---|---|---|
| `index.html` | Educraftor \| Home | Main landing page with hero video, sections 01–07 |
| `about-us.html` | Educraftor \| About Us | Mission, philosophy, team, testimonials |
| `training-programmes.html` | Educraftor \| Training Programmes | Core training overview |
| `innovation-hubs.html` | Educraftor \| Innovation Hubs | Hub & facilitation offering |
| `ecosystem.html` | Educraftor \| Ecosystem in Action | Portfolio / case studies listing |
| `privacy-policy.html` | Educraftor \| Privacy Policy | Privacy notice |
| `global-coaches.html` | Training Programme for Global Coaches | Programme detail page (linked from modal-academy) |
| `phenomenal-educators.html` | Design Thinking Course for Educators | Programme detail page (linked from modal-academy) |
| `finish-education.html` | Adopting Finnish Educational Practices | Programme detail page (linked from modal-academy) |
| `phenomenal-educators-programme.html` | Phenomenal Educators Programme | Programme detail page (linked from modal-academy) |
| `project-1.html` – `project-10.html` | 10 Educraftor Case Study pages | Linked from `ecosystem.html` |

---

## 4. Branded Assets Requiring Replacement
- **Header Logo Icon (Homepage light):** `assets/e7cc50cc4b94d49b53f3.svg` (38×39)
- **Header Logo Icon (Inner pages dark):** `assets/eee1d59b03637f25ecb6.svg` (38×39)
- **Footer Horizontal Logo:** `assets/64d3285da92882f14c23.svg` (152×39)
- **Modal Bottom Logo:** `assets/ba77f7d38b7e6cad2956.svg` (145×43)
- **Modal Bottom Founders Avatar:** `assets/58f3e704b63128e7fdc5.png` (89×49 — shows Educraftor founders wearing branded shirts)
- **Favicon:** `assets/dfaed0561ddf1228f3c8.ico`
- **Hero Video:** `assets/7d7c06776389caff5ad3.mp4` (12.64 MB, 10.08s) — currently Educraftor video
- **Mobile Hero CSS Background:** `assets/7c153f3100d1f077c533.png` (750×1334 — shows Educraftor banner and branded shirt)
- **Partner Logo Ticker (50 SVGs on `index.html`):** Third-party Educraftor partners/clients — replace with 6 original LEAP programme pillar badges (`Purpose`, `Character`, `Learning`, `Mentoring`, `Action`, `Community`).
- **Testimonial Slider Portraits (4 PNGs shared across 4 pages):** Real Educraftor client photos — replace with conceptual monochrome-on-`#F44A27` visuals representing LEAP outcomes (no fabricated participant quotes or fake endorsements).
- **Content Photographs:** Replace Educraftor-specific imagery with original LEAP Experience editorial assets generated via Nano Banana.

---

## 5. Animation & Interaction Dependencies
- **Smooth Scroll:** GSAP `ScrollSmoother` inside `#smooth-wrapper` > `#smooth-content`
- **Text Animations:** `.main-animated-text`, `.animated-text`, `.hl-text`, `.hl-text-black`
- **Hover Buttons:** `.text-hover` with duplicated `.text-hover__elem-1` and `.text-hover__elem-2` (both **must** receive identical text replacements)
- **Parallax & Reveal Images:** `.pixel` > `.pixel-wrap` > `.pixel-container` > `img.pixel-image` with `data-speed`
- **Decorative SVGs:** `.decor`, `.description__decor` (structural pixel-grid shapes — retained intact)
- **Sliders / Tickers:** Swiper instances `.reviews__slider`, `.reviews__slider-image`, `.partners__slider.ticker`, `.footer__ticker.ticker-footer`
- **Header Behavior:** `.header.active` toggles logo icon (`filter: brightness(0)`) and colors on scroll past `.main`
- **Loading Sequence:** No custom full-screen preloader overlay exists in the cloned site; fonts use `<link rel="preload">` and `font-display: swap`.
- **Responsive Menu:** `.header__hamburger`, `data-da` adaptive DOM mover, `.dropdown` accordion on mobile.

---

## 6. External URLs & References Found
- `academy.educraftor.com/courses`
- `forms.clickup.com/18318070/...` (3 forms including ClickUp injection in `main.js`)
- `www.craftorship.com`
- `www.facebook.com/educraftor/`, `www.instagram.com/educraftor/`, `x.com/educraftor`, `www.linkedin.com/company/educraftor/` (plus 24 personal/partner LinkedIn links)
- `www.youtube.com/watch?v=cSvcu9q-X9o`
- Contact emails: `team@educraftor.com`
- Phone numbers: `+358 505 331 278`, `+358 440 644 755`
- Address: `Educraftor Oy Ab, Yliopistonkatu 31, FI-20100 TURKU, Finland`
- Copyright: `© 2024 - Educraftor. All rights reserved`

---

## 7. Baseline Screenshot Note
Headless/Chrome DevTools browser automation was unavailable during audit because Chrome remote debugging (`DevToolsActivePort`) was not active on the host machine. Baseline DOM/asset inventory was completed programmatically via local file inspection. Once Chrome remote debugging is enabled, baseline and transformed viewport screenshots (1920, 1440, 1024, 768, 390, 360px) can be captured directly.

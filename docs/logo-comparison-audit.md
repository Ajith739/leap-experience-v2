# Logo Comparison Audit — LEAP Experience & Lead Africa Network

> **Audit Date:** 2026-12-28  
> **Client References Audited:** `https://leap-experience-gilt.vercel.app/start`, `/gallery`, `/register`, `/sign-in`, `/onboarding`, `/check`, `/privacy`, `/sample-week`, `/alumni`  
> **Status:** **LOGO MISMATCH CONFIRMED & CORRECTED** (all 35 local HTML files updated; `0` old generated logo references remain).

---

## 1. Root Cause Confirmed
The prior implementation generated a synthetic geometric chevron SVG logo (`assets/leap/branding/leap-symbol.svg`, `leap-logo-light.svg`, `leap-logo-dark.svg`, `modal-lan-badge.svg`, `leap-favicon.ico`) instead of extracting the **official client branding assets** already hosted on `https://leap-experience-gilt.vercel.app/`.

## 2. Official Client Assets Discovered & Copied Byte-Identically
| Client Source URL | Local Corrected Path | Dimensions / Alpha | Size | Usage |
|---|---|---|---|---|
| `https://leap-experience-gilt.vercel.app/brand/leap-wordmark.png` | `assets/leap/branding/official-leap-wordmark.png` | `371 × 225`, transparent PNG | 13,628 B | Rounded purple lowercase `leap` wordmark with orange leaping arc arrow & orange geometric cuts |
| `https://leap-experience-gilt.vercel.app/brand/lan-emblem.png` | `assets/leap/branding/official-lan-emblem.png` | `161 × 161`, transparent PNG | 15,513 B | Lead Africa Network hand-and-tree circular emblem |
| `https://leap-experience-gilt.vercel.app/favicon.ico` | `assets/leap/branding/official-favicon.ico` (+ `assets/dfaed0561ddf1228f3c8.ico`) | `256 × 256`, alpha ICO | 25,931 B | Browser tab favicon across all 35 HTML files |

*(Two additional sample assets discovered in `/brand/` — `leap-alumni-badge-daniel-kiptoo-2025.png` and `leap-alumni-badge-esther-wanjiru-2026.png` — belong to invented prototype holders and are intentionally NOT published on the website.)*

## 3. Before vs. After Comparison
| Property | Previous Local Generated Logo (`LOGO MISMATCH`) | Official Client Logo (`CORRECTED`) |
|---|---|---|
| Symbol / Wordmark | Abstract diagonal orange/white chevron + Montserrat-style text | Exact official rounded purple/orange `leap` wordmark + curved leaping arc arrow |
| LAN Emblem | Grey circle with text `"LAN"` | Official Lead Africa Network green/brown hand cradling Africa-shaped leafy tree |
| Lockup | Symbol + lowercase plain text `leap` | Matches `/gallery` exact lockup: `official-leap-wordmark.png` \| hairline \| `official-lan-emblem.png` |
| Favicon | Synthetic dark rounded square with chevron | Exact unmodified `/favicon.ico` (`256×256`) |
| Colour Integrity on Scroll | CSS `filter: brightness(0)` could silhouette icons | Empty hidden `.header__logo-icon` preserves `main.js` hamburger toggle while official colour PNGs stay 100% unmodified on a crisp `#FFFFFF` pill |

## 4. Verification Status & Evidence
- **Header (desktop + mobile + scrolled white state):** Updated on all 18 public pages.
- **Footer & Modals (`.modal__bottom`):** Updated on all 18 public pages.
- **Favicon & Apple Touch Icon:** Updated on all 18 public pages + all 17 redirects.
- **Old generated logo references remaining in HTML:** **`0`** across all 35 HTML files.
- **Side-by-side archived assets & screenshots:** `docs/screenshots/logo-audit/` (`client-official-leap-wordmark.png`, `client-official-lan-emblem.png`, `client-gallery.png`, `client-start.png`, `previous-incorrect-generated-symbol.svg`) + fresh live renders in `docs/screenshots/rebuilt/`.
- **Note:** Vector SVG originals of the official LEAP wordmark and LAN emblem were not present on the prototype; the official transparent PNGs are used unmodified at native aspect ratio until LAN supplies master SVG/AI files if desired.

# Video Restoration Report — LEAP Experience

> **Date:** 2026-12-28  
> **Project:** `/Users/abinesh/Documents/educraftor/`  
> **Google Flow Project:** `LEAP Experience — Website Brand Films`

---

## 1. Complete Original Video Inventory (All 20 Backup Pages + CSS + JS)
- **`index.html`:** **1** `<video>` element (`assets/7d7c06776389caff5ad3.mp4`)
- **All other 19 HTML pages:** **0** `<video>`, **0** `.mp4`/`.webm`, **0** `<canvas>` elements. *(The 10 `<source srcset=...>` tags in `project-1.html`–`project-10.html` are `<picture>` mobile SVG elements — their broken missing hash paths were also fixed cleanly.)*
- **`main.css`:** `.main__video` uses `object-fit: cover; object-position: center; width: 100%; height: 100%;`, `.main__video-container::before` adds `rgba(0,0,0,.4)` overlay, and `@media (max-width: 960px)` sets `.main__video-container { display: none }` falling back to `.page-home .main` background image (`assets/7c153f3100d1f077c533.png`, now replaced with the matching 2K Nano Banana 3 dark vertical portrait `leap-hero-mobile.png`).

---

## 2. Original vs. New Hero Video Specifications
| Spec | Original Backup (`assets/7d7c06776389caff5ad3.mp4`) | New LEAP Video (`assets/leap/videos/leap-hero.mp4`) |
|---|---|---|
| Source / Model | Educraftor branded footage | Google Flow — `Omni 1.2 Flash` (720p generated → 1080p free upscale) |
| Resolution | `1920 × 980` (`~1.96:1`) | `1920 × 1080` (`16:9`, `object-fit: cover`) |
| Duration | `10.0833 s` | `10.0060 s` |
| Frames / FPS | `242` frames (`24.0 fps`) | `240` frames (`24.0 fps`) |
| Codec | H.264 (`avc1`) + AAC (`mp4a`) | H.264 (`avc1`) + AAC (`mp4a`) |
| Bitrate | `10,517.9 kbps` | `3,570.3 kbps` |
| File Size | `12.64 MB` | **`4.26 MB`** (~66% lighter for faster startup) |
| Credits Used | N/A | 30 included Pro credits (0 extra paid credits) |
| Watermark | N/A | Regional visible Flow sparkle watermark retained untouched per service terms |

---

## 3. Restored HTML Markup Comparison (`index.html`)
- **Backup:**
  ```html
  <div class="main__video-container"> <video class="main__video" loop="loop" autoplay="autoplay" preload="auto" muted="muted" src="assets/7d7c06776389caff5ad3.mp4"></video> </div>
  ```
- **Current LEAP:**
  ```html
  <div class="main__video-container"> <video class="main__video" loop="loop" autoplay="autoplay" preload="auto" muted="muted" playsinline="playsinline" poster="assets/leap/posters/leap-hero-desktop.webp" src="assets/leap/videos/leap-hero.mp4"></video> </div>
  ```

---

## 4. Live Playback Verification (Real Google Chrome, `http://127.0.0.1:8765/index.html`, 1440×900)
- **Network Request:** `GET /assets/leap/videos/leap-hero.mp4` → **HTTP `200`** (`content-type: video/mp4`, `content-length: 4465603`, `range: bytes=0-`, `sec-fetch-dest: video`).
- **Console Health:** `0` errors/warnings; `87/87` requests returned HTTP `200`.
- **Live Frame Advancement & Loop Proof (2 time-separated screenshots):**
  - **Scene A:** [`docs/screenshots/leap/index_1440_hero_video_sceneA.png`](screenshots/leap/index_1440_hero_video_sceneA.png) — African leader beside floor-to-ceiling night windows with warm amber city bokeh lights.
  - **Scene B (~15s later):** [`docs/screenshots/leap/index_1440_hero_video_sceneB.png`](screenshots/leap/index_1440_hero_video_sceneB.png) — Wrapped/looped back to the concrete & dark timber slat architectural corridor.
- **Tooling Note:** `chrome_devtools/evaluate_script` is blocked by a user-configured deny rule, so raw JS properties (`readyState`, numeric `currentTime`) could not be dumped programmatically; playback and looping were confirmed via `HTTP 200` video streaming + visually distinct multi-scene screenshots.

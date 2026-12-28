# Incorrect Content Report (Found & Fixed)

| Audit Issue | Location (Before Fix) | Problem Found | Correction Applied |
|---|---|---|---|
| Synthetic chevron logo instead of official client logo | All 35 HTML `<header>`, `<footer>`, modals, `<link rel="icon">` | Used AI/hand-generated geometric SVG mark rather than client's official `/brand/leap-wordmark.png` & `/brand/lan-emblem.png` | Replaced with byte-identical official client assets inside clean white lockup pill (zero recolouring/distortion) |
| `header__logo-icon` CSS filter risk | `main.css` `.header.active .header__logo-icon { filter: brightness(0) }` | Would turn official colour logo solid black on scroll | Placed empty hidden `.header__logo-icon` span to keep `main.js` crash-free while official `<img>` tags stay crisp in full colour |
| Earlier `Not Yet Met Met` typo | `build_subpages.py` → `learning-experience.html` | Duplicated word `"Met"` | Corrected to `"Not Yet Met"` |
| Secondary hero CTA low contrast | `index.html` hero (`Explore the Programme`) | `_black-white` button blended against dark `#0C0C0C` hero backdrop | Applied clean `border:1px solid #FFFFFF; color:#FFFFFF; background:transparent;` |
| Inner-page hero subtitle touching fixed button | `sample-week.html`, `programme.html`, etc. | Long single-line subtitle extended beneath bottom-right `Portal & Sign In` pill | Wrapped cleanly with explicit `<br>` breaks |
| Unbordered inactive wizard tabs | `register.html` | Tabs 1–5 lacked clear separation | Added crisp `1px solid #0C0C0C` border matching Swiss-design UI |

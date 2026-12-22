# Umar Usmoni Portfolio — Design Contract

## 0. Research log

This document is the source of truth for the portfolio architecture so the page
stays fast, accessible, and free of inflated cyber-security positioning.

### Inputs used

- Static vanilla HTML, CSS, and JavaScript architecture deployed on GitHub Pages
  at `https://umarusmoni.github.io/`.
- Resume and academic record (`Physical-Mathematical Lyceum No. 1 named after
  M. S. Osimi` + `KhPITTI named after Academician M. S. Osimi`, Faculty FTR).
- Flagship shipped projects and verifiable credentials.

## 1. Product intent and audience

The site must make the following clear within the first viewport:

1. Umar Usmoni is a **Frontend & AI Media Engineer**.
2. He builds fast multilingual web systems (<350 KB initial load) and practical
   AI media pipelines.
3. The flagship proof is the Khujand museum portal (`https://khujand-museum.com`),
   supported by the «The Next Token» (`https://t.me/the_next_token`) AI media
   ecosystem and commercial freelance delivery.
4. A recruiter, client, or AI agent (`/llms.txt`) can inspect credentials and
   reach him immediately via `⌘K` or direct contact links.

Primary audiences are engineering teams, freelance clients, project
collaborators, and regional or remote organisations.

## 2. Content truth and claims ledger

### Approved facts

- Location: Khujand, Tajikistan (`Asia/Dushanbe`, UTC+5 live indicator).
- Availability: open to office, hybrid, or remote engineering collaboration.
- Education:
  - KhPITTI named after Academician M. S. Osimi (Faculty FTR · Information
    Resource Management, 2026–present, group monitor).
  - Physical-Mathematical Lyceum No. 1 named after M. S. Osimi (2020–2026).
- Flagship museum portal: `https://khujand-museum.com` (2025–2026) — 28,000+
  exhibits across 12 halls and 4 historical eras, RU/TJ/EN content, ElevenLabs
  AI audio guide for 5 halls, 90+ archival visuals converted to WebP (-85%).
- Media ecosystem: «The Next Token» (`https://t.me/the_next_token`) — AI news,
  visual identity, automated cover generation, and vertical video reels pipeline.
- Commercial work: Kwork & Workzilla (2024–2026) — 2+ years of responsive web
  builds, HTML/CSS/JS debugging, e-commerce creatives, and AI media production.
- Public contact links: `zunur007@gmail.com`, `https://t.me/cloudety`,
  `https://github.com/umarusmoni`, and
  `https://www.linkedin.com/in/umar-usmoni-b3730b402`.

### Prohibited claims

Do not present these as facts or live measurements:

- cybersecurity student, future pentester, security rank, or fabricated senior role;
- TLS, port, firewall, uptime, ping, vulnerability, or attack-surface scans;
- “0 vulnerabilities”, “99.99% uptime”, “audit verified”, or “system secure”;
- fake telemetry, fabricated museum screenshots, or unverified client logos.

## 3. Visual language

**Adras, woven live.** The site is dressed in the ikat silk of Khujand and the
Ferghana valley. One length of cloth hangs from the header, drawn in GLSL, and
everything else stays quiet around it: flat dye colours, one typeface, thin
rules, small corners.

- The cloth is the only spectacle. It can be pulled, split into threads and
  rippled, and it re-weaves when the language changes: lozenge for EN, cloud for
  RU, pomegranate for TJ.
- Colour comes from the dyes. Pomegranate, saffron, lime, emerald, ivory and ink
  appear as whole surfaces (the «Next Token» panel, the lime contact section, the
  year bars), never as gradients or glows.
- One idea per section: a spelling switcher for About, real captures for the
  museum, touchable experiments for the Lab, a year scale for Experience.
- Avoid numbered eyebrows, pill badges, two-tone headings, glass cards, floating
  blobs and entrance animations on scroll.
- Copy is first person, concrete and short. Every headline works in Latin,
  Cyrillic and Tajik (`Ғ Ӣ Қ Ӯ Ҳ Ҷ`).
- Dark and light are two concrete custom property sets (no unguarded CSS
  `light-dark()`), and `js/theme-init.js` sets the theme before first paint.
- Contrast: WCAG AA everywhere, AAA (>= 7:1) for body copy in both themes.

## 4. Tokens

All tokens live at the top of `css/index.css`.

| Token family | Dark | Light |
| --- | --- | --- |
| Ground / surface | `#07271D` / `#0D3528` | `#F4F8EF` / `#FFFFFF` |
| Text | `#F1F6EA` | `#07271D` |
| Accent | `#C7F36B` lime | `#0A6546` emerald |
| Primary action | lime with ink text | `#07271D` with `#D9FF8F` text |

| Dye (same in both themes) | Value |
| --- | --- |
| Pomegranate / saffron / lime | `#A8112F` / `#FAA61C` / `#C7F36B` |
| Emerald / ivory / ink | `#066647` / `#F4F0DD` / `#062118` |

| Token | Value |
| --- | --- |
| Typeface | Bundled SIL-OFL variable `Onest` 400–700 (Latin, Cyrillic, Cyrillic-Ext for Tajik). One family for everything |
| Headline | `clamp(2.875rem, 1.2rem + 6.1vw, 6.75rem)` |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64px; sections `clamp(52px, 6vw, 92px)` |
| Radius | 6px |
| Container | 1240px with fluid gutters; header 72px, 64px on phones |
| QA widths | 320, 360, 390, 600, 768, 1024, 1280, 1440 and 1920px |

## 5. Primitive inventory

- `site-header` (language switcher, `Ctrl+K` trigger, theme toggle) and `mobile-menu`
- `silk` (poster image on first paint, then the live cloth and its four buttons)
- `spellings` (Khujand / Худжанд / Хуҷанд, each switches the site language)
- `museum-shots` (captures of the live portal), hall route with 12 stops, plucked
  Web Audio phrase per hall, WebP payload slider
- `token` (pipeline of five drawn steps) and the commercial work panel
- `craft-card` x3 (damped spring, lit surface, page weight drawn to scale)
- `capability-row`, `timeline` with year bars, `certificate-card` and its viewer
- `contact` (lime), `cmdk-dialog` command palette, `toast`, `404.html`

## 6. Interaction and motion contract

- Motion lives in three places: the cloth, direct feedback to a pointer or key,
  and the year bars that fill as they scroll into view.
- The mobile menu, certificate viewer and command palette manage focus, Escape and
  arrow keys without `<form>` elements or inline event handlers.
- No preloader, fake command terminal, fake scan, or blocking 3D dependency.
- The cloth sways on its own, so it has a pause button. The choice is remembered.
- Under `prefers-reduced-motion: reduce`, `js/hero-webgl.js` is never requested.
  The poster stays and the cloth buttons change it statically.
- The shader drops its resolution, not its frame rate, on slow GPUs, and stops
  when the cloth is off screen or the tab is hidden.
- Dynamic text uses `textContent` and `setAttribute` only.
  `document.documentElement.lang` is `"en"`, `"ru"` or `"tg"`.
- Numbers shown on the page stay true: the Lab card quotes the measured weight, and
  a test fails when the real weight drifts from it.

## 7. SEO, performance, and asset policy

- Canonical URL: `https://umarusmoni.github.io/`.
- Raster Open Graph / Twitter Card image: `https://umarusmoni.github.io/assets/og-image.png` (`1200×630`).
- Local PWA and AI discovery assets: `apple-touch-icon.png` (`180×180`), `assets/icon-512.png`, `site.webmanifest`, `404.html`, `llms.txt`, `robots.txt`, `sitemap.xml`.
- Strict CSP (`default-src 'self'`; zero remote runtime CDNs; zero inline CSS/JS).
- First load, shader and fonts included, stays `< 350 KB` uncompressed in every
  language. English ships in the HTML; `js/i18n/<lang>.js` loads on demand.
- `js/i18n.js` is the source for all three dictionaries. `scripts/build.mjs` splits
  it, so edit the source and rebuild. English text in `index.html` must match it.
- `assets/museum/*.webp` are real captures of `https://khujand-museum.com` taken in
  December 2026. Retake them when the portal changes; never mock them up.
- `assets/silk-poster.webp` is a still of the shader. Re-render it when the cloth changes.
- `assets/certificates/*.png` and `assets/video/influentty.mp4` remain untouched on disk outside the runtime page flow.

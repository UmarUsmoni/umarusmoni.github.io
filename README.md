# Umar Usmoni — Portfolio

A high-performance, dependency-light static portfolio for **Frontend & AI Media Engineer**
work, cultural portals, and practical AI media automation. Flagship case study:
<https://khujand-museum.com> and AI media ecosystem <https://t.me/the_next_token>.

The site is vanilla HTML, compiled CSS/JS bundles and self-hosted multilingual fonts,
built directly for GitHub Pages. Its centrepiece is a length of adras, the ikat silk of
Central Asia, woven live in a GLSL shader. The pattern changes with the language.

## Live URLs

- Production site: <https://umarusmoni.github.io/>
- Repository: <https://github.com/umarusmoni/umarusmoni.github.io>
- AI summary endpoint: <https://umarusmoni.github.io/llms.txt>

## Runtime & Build

- Python `3.13.14` (`.python-version`) & `requirements.lock` for QA tests.
- Node `v24+` with zero external packages (`scripts/build.mjs`) for bundling CSS & JS.

```bash
make build
```

Run it after editing `css/*.css`, `js/main.js` or `js/i18n.js`. The page loads the built
`css/bundle.min.css`, `js/app.min.js` and `js/i18n/<lang>.js`.

## Run locally

```bash
make serve
```

Open <http://127.0.0.1:8000>.

The page is also served by the Docker image:

```bash
docker build --tag umarusmoni-portfolio .
docker run --rm --publish 8000:8000 umarusmoni-portfolio
```

## Test

`make test` is the canonical offline test command:

```bash
make test
```

The suite starts a local HTTP server and checks semantic HTML, `< 350 KB` initial
page weight, EN/RU/TJ switching, `⌘K` command palette, WebGL lazy loading, Web Audio
museum controls, mobile keyboard flows, zero overflow (`320–1920px`), and zero console errors.
Browser tests need Chromium (`python -m playwright install chromium`) and are skipped without it.

## Project structure

```text
.
├── index.html
├── 404.html
├── llms.txt
├── site.webmanifest
├── DESIGN.md
├── Dockerfile
├── Makefile
├── requirements.lock
├── .python-version
├── robots.txt
├── sitemap.xml
├── favicon.svg
├── apple-touch-icon.png
├── scripts/
│   └── build.mjs
├── assets/
│   ├── icon-512.png
│   ├── og-image.png
│   ├── og-image.svg
│   ├── silk-poster.webp   # Still of the hero cloth, shown before WebGL starts
│   ├── certificates/      # Runtime lazy *.webp + preserved archival *.png
│   ├── fonts/             # Self-hosted Onest (latin/cyrillic/cyrillic-ext)
│   ├── museum/            # Captures of the live museum portal
│   └── video/             # Untouched archive media
├── css/
│   ├── bundle.min.css
│   ├── index.css
│   ├── components.css
│   ├── sections.css
│   └── animations.css
├── js/
│   ├── theme-init.js
│   ├── app.min.js
│   ├── i18n.js            # Source of the EN / RU / TJ dictionaries
│   ├── i18n/              # Built, one file per language
│   ├── main.js
│   └── hero-webgl.js
└── tests/
    ├── conftest.py
    ├── test_repository.py
    └── test_site.py
```

## Content and asset policy

All claims match the resume and approved facts in `DESIGN.md`. Original certificate PNGs
and `assets/video/influentty.mp4` remain untouched in storage while the runtime loads lazy
WebP credentials. Never commit secrets, `.env` files, `.pytest_cache/`, or `.venv/`.

## License

© 2026 Umar Usmoni. All rights reserved.

from __future__ import annotations

import math
import re

import pytest

from conftest import SitePage


def test_semantic_shell_and_frontend_positioning(site_page: SitePage) -> None:
    page = site_page.page
    assert page.locator("header").count() == 1
    assert page.locator("main#main-content").count() == 1
    assert page.locator("footer").count() == 1
    assert page.locator("h1").count() == 1
    assert "Frontend & AI Media Engineer" in page.title()
    assert "junior" not in page.title().lower()
    h1_text = page.locator("h1").inner_text().strip()
    assert "Frontend &" in h1_text
    assert "AI Media Engineer" in h1_text
    assert "junior" not in h1_text.lower()


def test_museum_case_study_and_three_real_projects(site_page: SitePage) -> None:
    page = site_page.page
    body = page.locator("body").text_content() or ""
    assert page.locator('a[href="https://khujand-museum.com"]').count() >= 1
    assert page.locator('a[href="https://t.me/the_next_token"]').count() >= 1
    assert "28,000+" in body
    assert "12 halls" in body
    assert "RU / TJ / EN" in body or "RU/TJ/EN" in body
    assert "5 halls" in body
    assert "90+" in body
    experience = page.locator("#experience")
    experience.scroll_into_view_if_needed()
    page.wait_for_timeout(80)
    exp_text = experience.inner_text()
    assert "KhPITTI" in exp_text
    assert "Osimi" in exp_text


def test_metadata_is_canonical_and_og_image_is_png(site_page: SitePage) -> None:
    page = site_page.page
    canonical = "https://umarusmoni.github.io/"
    assert page.locator('link[rel="canonical"]').get_attribute("href") == canonical
    assert page.locator('meta[property="og:url"]').get_attribute("content") == canonical
    assert page.locator('meta[property="og:image"]').get_attribute("content") == f"{canonical}assets/og-image.png"
    assert page.locator('meta[property="og:image:width"]').get_attribute("content") == "1200"
    assert page.locator('meta[property="og:image:height"]').get_attribute("content") == "630"
    assert page.locator('meta[property="og:image:type"]').get_attribute("content") == "image/png"
    assert page.locator('meta[name="twitter:image"]').get_attribute("content") == f"{canonical}assets/og-image.png"
    assert page.locator('meta[name="description"]').get_attribute("content")
    json_ld = page.locator('script[type="application/ld+json"]').all_text_contents()
    assert json_ld
    banned_typo = "umarusm" + "omi"
    assert all(banned_typo not in item.lower() for item in json_ld)
    assert any("Frontend & AI Media Engineer" in item for item in json_ld)


def test_internal_anchors_resolve(site_page: SitePage) -> None:
    page = site_page.page
    missing = page.locator('a[href^="#"]').evaluate_all(
        "links => links.map(link => link.getAttribute('href')).filter(href => href !== '#' && !document.querySelector(href))"
    )
    assert missing == []


def test_new_tab_links_are_safe(site_page: SitePage) -> None:
    page = site_page.page
    links = page.locator('a[target="_blank"]')
    for index in range(links.count()):
        rel = links.nth(index).get_attribute("rel") or ""
        assert "noopener" in rel
        assert "noreferrer" in rel


def test_contact_paths_are_direct(site_page: SitePage) -> None:
    page = site_page.page
    assert page.locator('a[href="mailto:zunur007@gmail.com"]').count() >= 1
    assert page.locator('a[href="https://t.me/cloudety"]').count() == 1
    assert page.locator('a[href^="https://www.linkedin.com/"]').count() == 1
    assert page.locator('a[href="https://github.com/umarusmoni"]').count() >= 1
    assert page.locator("form").count() == 0


def test_images_have_alt_text_and_dimensions(site_page: SitePage) -> None:
    page = site_page.page
    invalid = page.locator("img").evaluate_all(
        "images => images.filter(image => !image.alt.trim() || !image.getAttribute('width') || !image.getAttribute('height')).map(image => image.outerHTML)"
    )
    assert invalid == []


@pytest.mark.parametrize("lang", ["en", "ru", "tj"])
def test_initial_page_weight_under_350kb(browser, base_url: str, lang: str) -> None:
    total_bytes = 0
    requested_urls: list[str] = []
    context = browser.new_context(viewport={"width": 1440, "height": 960}, service_workers="block")
    context.add_init_script(f"localStorage.setItem('portfolio-lang', '{lang}')")
    page = context.new_page()

    def on_response(response) -> None:
        nonlocal total_bytes
        if not response.url.startswith(base_url):
            return
        requested_urls.append(response.url)
        try:
            body = response.body()
            total_bytes += len(body)
        except Exception:
            pass

    page.on("response", on_response)
    page.goto(f"{base_url}/index.html", wait_until="load")
    # Counts the shader too, which loads once the page is idle
    page.wait_for_function(
        "() => performance.getEntriesByType('resource').some((entry) => entry.name.endsWith('js/hero-webgl.js') && entry.responseEnd)"
    )
    page.wait_for_timeout(100)
    assert total_bytes < 350 * 1024, f"Initial payload too large: {total_bytes} bytes"
    # The lab card quotes this number, so it has to stay true
    stated = int(re.findall(r"\d+", page.locator(".budget-after").text_content() or "")[0])
    assert abs(stated - total_bytes / 1024) <= 6, f"Card says {stated} KB, page weighs {total_bytes / 1024:.0f} KB"
    assert not any("assets/certificates/" in url for url in requested_urls), "Certificates loaded eagerly above the fold"
    context.close()


def test_mobile_menu_keyboard_flow(site_page: SitePage) -> None:
    page = site_page.page
    page.set_viewport_size({"width": 375, "height": 812})
    toggle = page.locator("#menu-toggle")
    menu = page.locator("#mobile-menu")
    toggle.click()
    assert toggle.get_attribute("aria-expanded") == "true"
    assert menu.is_visible()
    page.keyboard.press("Escape")
    assert toggle.get_attribute("aria-expanded") == "false"
    assert page.evaluate("document.activeElement && document.activeElement.id") == "menu-toggle"


@pytest.mark.parametrize("width", [320, 375, 390, 768, 1024, 1440, 1920])
def test_no_horizontal_overflow(site_page: SitePage, width: int) -> None:
    page = site_page.page
    page.set_viewport_size({"width": width, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")


def test_no_external_runtime_requests_or_errors(site_page: SitePage) -> None:
    page = site_page.page
    page.wait_for_timeout(350)
    assert site_page.external_requests == []
    assert site_page.console_errors == []
    assert site_page.page_errors == []


def test_fake_security_claims_are_absent(site_page: SitePage) -> None:
    body = (site_page.page.locator("body").text_content() or "").lower()
    banned = (
        "cybersecurity student",
        "future pentester",
        "vibe coder",
        "cyberrecon",
        "audit verified",
        "0 vulnerabilities",
        "99.99%",
        "port scan",
        "tls 1.3",
        "system secure",
        "fake telemetry",
    )
    assert [phrase for phrase in banned if phrase in body] == []


def test_hero_webgl_canvas_and_controls(site_page: SitePage) -> None:
    page = site_page.page
    page.wait_for_timeout(450)
    canvas = page.locator("#hero-3d-canvas")
    assert canvas.count() == 1
    wireframe_btn = page.locator("#hud-btn-wireframe")
    scan_btn = page.locator("#hud-btn-scan")
    reset_btn = page.locator("#hud-btn-reset")
    assert wireframe_btn.count() == 1
    assert scan_btn.count() == 1
    assert reset_btn.count() == 1

    wireframe_btn.click()
    assert "active" in (wireframe_btn.get_attribute("class") or "")
    wireframe_btn.click()
    assert "active" not in (wireframe_btn.get_attribute("class") or "")


def test_reduced_motion_skips_webgl_module(browser, base_url: str) -> None:
    requests: list[str] = []
    errors: list[str] = []
    context = browser.new_context(
        viewport={"width": 1440, "height": 960},
        reduced_motion="reduce",
        service_workers="block",
    )
    page = context.new_page()
    page.on("request", lambda req: requests.append(req.url))
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(f"{base_url}/index.html", wait_until="networkidle")
    page.wait_for_timeout(450)
    assert not any("hero-webgl.js" in url for url in requests)
    page.locator("#hud-btn-wireframe").click()
    assert "is-wireframe" in (page.locator("#hero-prism-poster").get_attribute("class") or "")
    assert errors == []
    context.close()


def test_theme_toggle_and_contrast_aaa_and_targets(site_page: SitePage) -> None:
    page = site_page.page
    theme_toggle = page.locator("#theme-toggle")
    assert theme_toggle.count() == 1

    for selector in ("#theme-toggle", "#hud-btn-wireframe", "#hud-btn-scan", "#hud-btn-reset"):
        box = page.locator(selector).bounding_box()
        assert box is not None
        assert box["height"] >= 44, f"{selector} height {box['height']} < 44px"

    contrast_fn = """(selectors) => {
        const parse = (rgb) => rgb.match(/[\\d.]+/g).slice(0, 3).map(Number);
        const lum = ([r, g, b]) => {
            const f = (c) => {
                const s = c / 255;
                return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const ratio = (c1, c2) => (Math.max(lum(c1), lum(c2)) + 0.05) / (Math.min(lum(c1), lum(c2)) + 0.05);
        const fg = getComputedStyle(document.querySelector(selectors.fg)).color;
        const bg = getComputedStyle(document.querySelector(selectors.bg)).backgroundColor;
        return ratio(parse(fg), parse(bg));
    }"""

    for target_theme in ("light", "dark"):
        if page.evaluate("document.documentElement.dataset.theme") != target_theme:
            theme_toggle.click()
        assert page.evaluate("document.documentElement.dataset.theme") == target_theme
        body_contrast = page.evaluate(contrast_fn, {"fg": "body", "bg": "body"})
        hud_contrast = page.evaluate(contrast_fn, {"fg": "#hud-btn-wireframe", "bg": "#hud-btn-wireframe"})
        assert body_contrast >= 7.0, f"{target_theme} body contrast {body_contrast:.2f} < AAA 7.0"
        assert hud_contrast >= 4.5, f"{target_theme} HUD button contrast {hud_contrast:.2f} < 4.5"


def test_multilingual_switcher_en_ru_tj(site_page: SitePage) -> None:
    page = site_page.page
    page.locator('header [data-lang-btn="ru"]').click()
    assert page.evaluate("document.documentElement.lang") == "ru"
    page.wait_for_function("() => document.title.includes('Умар Усмони')")

    page.locator('header [data-lang-btn="tj"]').click()
    assert page.evaluate("document.documentElement.lang") == "tg"
    page.wait_for_function("() => document.title.includes('Умар Усмонӣ')")

    page.reload(wait_until="domcontentloaded")
    assert page.evaluate("document.documentElement.lang") == "tg"


def test_command_palette_keyboard_and_search(site_page: SitePage) -> None:
    page = site_page.page
    page.keyboard.press("Control+k")
    dialog = page.locator("#cmdk-dialog")
    assert dialog.is_visible()

    search = page.locator("#cmdk-input")
    search.fill("museum")
    items = page.locator("#cmdk-list .cmdk-item")
    assert items.count() >= 1
    assert "museum" in items.first.inner_text().lower()

    page.keyboard.press("Escape")
    assert not dialog.is_visible()


def test_museum_halls_audio_and_optimization_slider(site_page: SitePage) -> None:
    page = site_page.page
    triggers = page.locator("[data-hall-trigger]")
    assert triggers.count() == 3
    for idx in range(triggers.count()):
        box = triggers.nth(idx).bounding_box()
        assert box is not None and box["height"] >= 44

    initial_title = page.locator("#museum-hall-title").inner_text()
    triggers.nth(1).click()
    assert triggers.nth(1).get_attribute("aria-pressed") == "true"
    assert page.locator("#museum-hall-title").inner_text() != initial_title
    assert "is-active" in (page.locator('[data-route-stop="05"]').get_attribute("class") or "")

    audio_btn = page.locator("#museum-audio-btn")
    audio_btn.click()
    assert audio_btn.get_attribute("aria-pressed") == "true"
    audio_btn.click()
    assert audio_btn.get_attribute("aria-pressed") == "false"

    slider = page.locator("#museum-opt-slider")
    slider.evaluate("el => { el.value = '50'; el.dispatchEvent(new Event('input', { bubbles: true })); }")
    assert "-43%" in page.locator("#museum-opt-saving").inner_text()


def test_craft_lab_demos_and_khujand_clock(site_page: SitePage) -> None:
    page = site_page.page
    clock_text = page.locator("#khujand-time").inner_text()
    assert re.search(r"\d{2}:\d{2}\s+UTC\+5", clock_text)

    page.locator("#craft-magnetic-btn").click()
    assert "Clicks: 1" in page.locator("#craft-magnetic-status").inner_text()

    page.locator("#craft-tilt-demo-btn").click()
    assert "--tilt-x" in (page.locator("#craft-tilt-card").get_attribute("style") or "")

    toggle = page.locator("#craft-opt-toggle")
    assert toggle.get_attribute("aria-pressed") == "true"
    toggle.click()
    assert toggle.get_attribute("aria-pressed") == "false"
    assert page.locator("#craft-budget-stage").get_attribute("data-mode") == "before"


def test_mobile_header_single_line_typography(site_page: SitePage) -> None:
    page = site_page.page
    page.set_viewport_size({"width": 320, "height": 740})
    line_count_js = """el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const tops = Array.from(range.getClientRects())
            .filter(r => r.width > 1 && r.height > 1)
            .map(r => Math.round(r.top / 4));
        return new Set(tops).size;
    }"""
    assert page.locator(".brand-name").evaluate(line_count_js) == 1


def test_certificate_dialog_carousel_and_verification_link(site_page: SitePage) -> None:
    page = site_page.page
    page.locator("[data-certificate-trigger]").first.click()
    dialog = page.locator("#certificate-dialog")
    assert dialog.is_visible()
    assert dialog.get_attribute("aria-modal") == "true"

    verify_link = page.locator("#certificate-dialog-verify")
    href = verify_link.get_attribute("href") or ""
    rel = verify_link.get_attribute("rel") or ""
    assert href.startswith("https://learn.deeplearning.ai/certificates/")
    assert "noopener" in rel and "noreferrer" in rel

    first_caption = page.locator("#certificate-dialog-caption").inner_text()
    page.locator("#certificate-dialog-next").click()
    assert page.locator("#certificate-dialog-caption").inner_text() != first_caption

    page.keyboard.press("ArrowLeft")
    assert page.locator("#certificate-dialog-caption").inner_text() == first_caption
    page.keyboard.press("Escape")
    assert not dialog.is_visible()


def test_copy_email_button_accessible_feedback(site_page: SitePage) -> None:
    page = site_page.page
    copy_btn = page.locator("#copy-email-btn")
    assert copy_btn.count() == 1
    box = copy_btn.bounding_box()
    assert box is not None and box["height"] >= 44

    copy_btn.click()
    assert "Copied" in copy_btn.inner_text()
    assert "copied" in page.locator("#copy-email-status").inner_text().lower()


def test_first_paint_state_matches_its_controls(site_page: SitePage) -> None:
    # text_content, not inner_text: sections off screen are not rendered yet
    page = site_page.page
    assert page.locator("#museum-opt-slider").input_value() == "100"
    assert "6.4 MB" in page.locator("#museum-opt-saving").text_content()
    assert "-85%" in page.locator("#museum-opt-saving").text_content()

    before, after = (
        int(re.sub(r"\D", "", page.locator(selector).text_content())) for selector in (".budget-before", ".budget-after")
    )
    scale = page.locator(".budget-fill").evaluate("el => new DOMMatrix(getComputedStyle(el).transform).a")
    assert abs(scale - math.sqrt(after / before)) < 0.015, "The budget square is not drawn to scale"


def test_translation_reaches_dynamic_controls(site_page: SitePage) -> None:
    page = site_page.page
    page.locator('#about [data-lang-btn="ru"]').click()
    page.wait_for_function("() => document.title.includes('Умар Усмони')")
    assert page.evaluate("document.documentElement.lang") == "ru"
    assert "Худжанд" in page.locator("#khujand-time").inner_text()
    assert "Клики: 0" in page.locator("#craft-magnetic-status").text_content()
    assert "МБ" in page.locator("#museum-opt-saving").text_content()
    assert re.search("[а-я]", page.locator("[data-hall-trigger]").nth(1).text_content())
    assert re.search("[а-я]", page.locator("#theme-toggle").get_attribute("aria-label") or "")

    page.keyboard.press("Control+k")
    assert "музей" in page.locator("#cmdk-list .cmdk-item").first.inner_text().lower()
    page.keyboard.press("Escape")

    page.locator('#about [data-lang-btn="en"]').click()
    page.wait_for_function("() => document.title.includes('Umar Usmoni')")
    assert "Clicks: 0" in page.locator("#craft-magnetic-status").text_content()


def test_navigation_lands_on_its_section(site_page: SitePage) -> None:
    page = site_page.page
    page.set_viewport_size({"width": 1440, "height": 900})
    page.locator('.desktop-nav a[href="#experience"]').click()
    page.wait_for_function(
        "() => { const top = document.querySelector('#experience').getBoundingClientRect().top; return top > 0 && top < 120; }"
    )


def test_cloth_can_be_paused(site_page: SitePage) -> None:
    page = site_page.page
    page.wait_for_load_state("load")
    page.wait_for_timeout(1500)
    pause = page.locator("#hud-btn-pause")
    if not pause.is_visible():
        pytest.skip("WebGL is not available, so nothing moves")
    stage = page.locator("#hero-3d-container")
    label = pause.get_attribute("aria-label")
    moving = stage.screenshot()
    page.wait_for_timeout(500)
    assert stage.screenshot() != moving, "The cloth should sway before it is paused"

    pause.click()
    assert pause.get_attribute("aria-label") != label
    page.mouse.move(5, 5)
    page.wait_for_timeout(1500)
    still = stage.screenshot()
    page.wait_for_timeout(500)
    assert stage.screenshot() == still, "The cloth still moves while paused"

    page.reload(wait_until="load")
    page.wait_for_timeout(200)
    assert page.locator("#hud-btn-pause").get_attribute("aria-label") != label, "The choice is not remembered"


@pytest.mark.parametrize("theme", ["dark", "light"])
def test_control_border_and_subtle_text_contrast(site_page: SitePage, theme: str) -> None:
    page = site_page.page
    page.emulate_media(color_scheme=theme)
    page.reload(wait_until="domcontentloaded")

    contrast_js = """({ borderSelectors, textSelectors }) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const toRgba = (colorStr) => {
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = 'rgba(0, 0, 0, 0)';
            ctx.fillStyle = colorStr;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
            return [r, g, b, a / 255];
        };

        const resolveToken = (tokenName) => {
            const probe = document.createElement('div');
            probe.style.color = `var(${tokenName})`;
            document.body.appendChild(probe);
            const computed = getComputedStyle(probe).color;
            probe.remove();
            return toRgba(computed);
        };

        const composite = (fg, bg) => {
            const a = fg[3];
            return [
                Math.round(fg[0] * a + bg[0] * (1 - a)),
                Math.round(fg[1] * a + bg[1] * (1 - a)),
                Math.round(fg[2] * a + bg[2] * (1 - a)),
                1,
            ];
        };

        const lum = ([r, g, b]) => {
            const f = (c) => {
                const s = c / 255;
                return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };

        const ratio = (c1, c2) => {
            const l1 = lum(c1);
            const l2 = lum(c2);
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        };

        const resolveEffectiveBg = (el) => {
            const chain = [];
            let cur = el;
            while (cur && cur.nodeType === 1) {
                chain.push(toRgba(getComputedStyle(cur).backgroundColor));
                cur = cur.parentElement;
            }
            let bg = toRgba(getComputedStyle(document.body).backgroundColor);
            for (let i = chain.length - 1; i >= 0; i--) {
                bg = composite(chain[i], bg);
            }
            return bg;
        };

        const borderResults = {};
        for (const selector of borderSelectors) {
            const el = document.querySelector(selector);
            if (!el) continue;
            const style = getComputedStyle(el);
            const outerBg = resolveEffectiveBg(el.parentElement || document.body);
            const innerBg = composite(toRgba(style.backgroundColor), outerBg);
            const borderColor = composite(toRgba(style.borderTopColor), outerBg);
            borderResults[selector] = {
                vsInner: ratio(borderColor, innerBg),
                vsOuter: ratio(borderColor, outerBg),
                borderWidth: style.borderTopWidth,
                borderStyle: style.borderTopStyle,
            };
        }

        const textResults = {};
        for (const selector of textSelectors) {
            const el = document.querySelector(selector);
            if (!el) continue;
            const style = getComputedStyle(el);
            const bg = resolveEffectiveBg(el);
            const fg = composite(toRgba(style.color), bg);
            textResults[selector] = ratio(fg, bg);
        }

        const subtle = resolveToken('--subtle');
        const surfaces = {
            ground: resolveToken('--ground'),
            surface: resolveToken('--surface'),
            raised: resolveToken('--raised'),
        };
        const surfaceTextResults = {};
        for (const [name, bg] of Object.entries(surfaces)) {
            surfaceTextResults[name] = ratio(subtle, bg);
        }

        return { borderResults, textResults, surfaceTextResults };
    }"""

    border_selectors = [
        ".hero-actions .button-secondary",
        "#hud-btn-wireframe",
        ".museum-hall-tab:not(.is-active)",
        "#museum-audio-btn",
        "#craft-tilt-demo-btn",
        "#copy-email-btn",
    ]
    text_selectors = [
        ".hero-status",
        ".silk-caption p",
        ".facts dt",
        ".timeline-org",
        ".certificate-kind",
    ]

    result = page.evaluate(
        contrast_js,
        {"borderSelectors": border_selectors, "textSelectors": text_selectors},
    )

    for selector in border_selectors:
        assert selector in result["borderResults"], f"Missing selector {selector}"
        entry = result["borderResults"][selector]
        assert entry["borderWidth"] == "1px", f"{selector} border width {entry['borderWidth']}"
        assert entry["borderStyle"] == "solid", f"{selector} border style {entry['borderStyle']}"
        assert entry["vsInner"] >= 3.0, (
            f"{theme} {selector} border vs inner bg contrast {entry['vsInner']:.2f} < 3.0"
        )
        assert entry["vsOuter"] >= 3.0, (
            f"{theme} {selector} border vs outer bg contrast {entry['vsOuter']:.2f} < 3.0"
        )

    for selector in text_selectors:
        assert selector in result["textResults"], f"Missing selector {selector}"
        value = result["textResults"][selector]
        assert value >= 4.5, f"{theme} {selector} contrast {value:.2f} < 4.5"

    for surface_name, value in result["surfaceTextResults"].items():
        assert value >= 4.5, f"{theme} --subtle on {surface_name} contrast {value:.2f} < 4.5"

    # Verify focus-visible outline remains intact on keyboard focus
    page.keyboard.press("Tab")
    page.keyboard.press("Tab")
    outline = page.evaluate(
        """() => {
            const el = document.activeElement;
            if (!el) return null;
            const s = getComputedStyle(el);
            return { style: s.outlineStyle, width: s.outlineWidth };
        }"""
    )
    assert outline is not None
    assert outline["style"] == "solid"
    assert outline["width"] == "2px"

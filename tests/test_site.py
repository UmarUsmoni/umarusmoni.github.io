from __future__ import annotations

import pytest

from conftest import SitePage


def test_semantic_shell_and_frontend_positioning(site_page: SitePage) -> None:
    page = site_page.page
    assert page.locator("header").count() == 1
    assert page.locator("main#main-content").count() == 1
    assert page.locator("footer").count() == 1
    assert page.locator("h1").count() == 1
    assert "Junior Frontend" in page.title()
    assert page.locator("h1").inner_text().strip()


def test_museum_case_study_is_the_featured_proof(site_page: SitePage) -> None:
    page = site_page.page
    body = page.locator("body").inner_text()
    assert page.locator('a[href="https://khujand-museum.com"]').count() >= 1
    assert "28,000+" in body
    assert "12 halls" in body
    assert "RU / TJ / EN" in body or "RU/TJ/EN" in body
    assert "5 halls" in body
    assert "90+" in body


def test_metadata_is_project_pages_safe(site_page: SitePage) -> None:
    page = site_page.page
    project_url = "https://umarusmomi.github.io/umarusmoni.github.io/"
    assert page.locator('link[rel="canonical"]').get_attribute("href") == project_url
    assert page.locator('meta[property="og:url"]').get_attribute("content") == project_url
    assert page.locator('meta[property="og:image"]').get_attribute("content")
    assert page.locator('meta[name="description"]').get_attribute("content")
    json_ld = page.locator('script[type="application/ld+json"]').all_text_contents()
    assert json_ld
    assert any("Junior Frontend" in item for item in json_ld)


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
    assert page.locator("form").count() == 0


def test_images_have_alt_text_and_dimensions(site_page: SitePage) -> None:
    page = site_page.page
    invalid = page.locator("img").evaluate_all(
        "images => images.filter(image => !image.alt.trim() || !image.getAttribute('width') || !image.getAttribute('height')).map(image => image.outerHTML)"
    )
    assert invalid == []


def test_mobile_menu_keyboard_flow(site_page: SitePage) -> None:
    page = site_page.page
    page.set_viewport_size({"width": 390, "height": 844})
    toggle = page.locator("#menu-toggle")
    menu = page.locator("#mobile-menu")
    toggle.click()
    assert toggle.get_attribute("aria-expanded") == "true"
    assert menu.is_visible()
    page.keyboard.press("Escape")
    assert toggle.get_attribute("aria-expanded") == "false"
    assert page.evaluate("document.activeElement && document.activeElement.id") == "menu-toggle"


def test_certificate_dialog_keyboard_flow(site_page: SitePage) -> None:
    page = site_page.page
    trigger = page.locator("[data-certificate-trigger]").first
    dialog = page.locator("dialog").first
    trigger.click()
    assert dialog.is_visible()
    assert dialog.get_attribute("aria-modal") == "true"
    page.keyboard.press("Escape")
    assert not dialog.is_visible()


@pytest.mark.parametrize("width", [390, 768, 1024, 1440, 1920])
def test_no_horizontal_overflow(site_page: SitePage, width: int) -> None:
    page = site_page.page
    page.set_viewport_size({"width": width, "height": 900})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")


def test_no_external_runtime_requests_or_errors(site_page: SitePage) -> None:
    page = site_page.page
    page.wait_for_timeout(250)
    assert site_page.external_requests == []
    assert site_page.console_errors == []
    assert site_page.page_errors == []


def test_fake_security_claims_are_absent(site_page: SitePage) -> None:
    body = site_page.page.locator("body").inner_text().lower()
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


def test_hero_3d_canvas_and_controls(site_page: SitePage) -> None:
    page = site_page.page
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


def test_hero_fits_desktop_viewport_and_names_author(site_page: SitePage) -> None:
    page = site_page.page
    page.set_viewport_size({"width": 1440, "height": 960})
    hero_text = page.locator("#hero").inner_text().lower()
    assert "umar usmoni" in hero_text

    buttons = page.locator(".hero-actions .button")
    assert buttons.count() >= 2
    for idx in range(buttons.count()):
        box = buttons.nth(idx).bounding_box()
        assert box is not None
        assert box["y"] + box["height"] <= 940


def test_theme_toggle_and_44px_interactive_targets(site_page: SitePage) -> None:
    page = site_page.page
    theme_toggle = page.locator("#theme-toggle")
    assert theme_toggle.count() == 1

    for selector in ("#theme-toggle", "#hud-btn-wireframe", "#hud-btn-scan", "#hud-btn-reset"):
        box = page.locator(selector).bounding_box()
        assert box is not None
        assert box["height"] >= 44, f"{selector} height {box['height']} < 44px"

    theme_toggle.click()
    first_theme = page.evaluate("document.documentElement.dataset.theme")
    assert first_theme in ("light", "dark")
    if first_theme == "dark":
        theme_toggle.click()
    assert page.evaluate("document.documentElement.dataset.theme") == "light"

    contrast_ratio = page.locator("#hud-btn-wireframe").evaluate(
        """el => {
            const parse = (rgb) => rgb.match(/[\\d.]+/g).slice(0, 3).map(Number);
            const lum = ([r, g, b]) => {
                const f = (c) => {
                    const s = c / 255;
                    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
                };
                return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
            };
            const style = getComputedStyle(el);
            const l1 = lum(parse(style.color));
            const l2 = lum(parse(style.backgroundColor));
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        }"""
    )
    assert contrast_ratio >= 4.5, f"Light-mode HUD button contrast too low: {contrast_ratio:.2f}"


def test_interactive_museum_hall_preview(site_page: SitePage) -> None:
    page = site_page.page
    triggers = page.locator("[data-hall-trigger]")
    assert triggers.count() == 3
    for idx in range(triggers.count()):
        box = triggers.nth(idx).bounding_box()
        assert box is not None
        assert box["height"] >= 44

    initial_title = page.locator("#museum-hall-title").inner_text()
    assert "is-active" in (page.locator('[data-route-stop="01"]').get_attribute("class") or "")
    second = triggers.nth(1)
    second.click()
    assert second.get_attribute("aria-pressed") == "true"
    assert triggers.nth(0).get_attribute("aria-pressed") == "false"
    assert page.locator("#museum-hall-title").inner_text() != initial_title
    assert "is-active" in (page.locator('[data-route-stop="05"]').get_attribute("class") or "")
    assert "is-active" not in (page.locator('[data-route-stop="01"]').get_attribute("class") or "")


def test_mobile_header_single_line_typography(site_page: SitePage) -> None:
    page = site_page.page
    page.set_viewport_size({"width": 390, "height": 844})
    line_count_js = """el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const tops = Array.from(range.getClientRects())
            .filter(r => r.width > 1 && r.height > 1)
            .map(r => Math.round(r.top / 4));
        return new Set(tops).size;
    }"""
    assert page.locator(".brand-name").evaluate(line_count_js) == 1
    assert page.locator(".site-header .nav-cta").evaluate(line_count_js) == 1


def test_certificate_dialog_carousel_and_verification_link(site_page: SitePage) -> None:
    page = site_page.page
    page.locator("[data-certificate-trigger]").first.click()
    dialog = page.locator("#certificate-dialog")
    assert dialog.is_visible()

    verify_link = page.locator("#certificate-dialog-verify")
    href = verify_link.get_attribute("href") or ""
    rel = verify_link.get_attribute("rel") or ""
    assert href.startswith("https://learn.deeplearning.ai/certificates/")
    assert "noopener" in rel and "noreferrer" in rel

    first_caption = page.locator("#certificate-dialog-caption").inner_text()
    page.locator("#certificate-dialog-next").click()
    second_caption = page.locator("#certificate-dialog-caption").inner_text()
    assert second_caption != first_caption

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


def test_hero_3d_aria_semantics_and_fallback_text(site_page: SitePage) -> None:
    page = site_page.page
    wrapper = page.locator(".hero-3d-wrapper")
    assert wrapper.get_attribute("role") == "region"
    assert wrapper.get_attribute("aria-label")

    status = page.locator("#hud-status-text")
    assert status.get_attribute("aria-live") == "polite"

    container = page.locator("#hero-3d-container")
    assert container.get_attribute("tabindex") == "0"
    assert container.get_attribute("role") == "group"
    assert container.get_attribute("aria-label") == "3D exploration rover viewport"
    assert container.get_attribute("aria-describedby") == "hero-3d-instructions"

    instructions = page.locator("#hero-3d-instructions").inner_text().lower()
    assert "drag" in instructions
    assert "arrow" in instructions
    assert "orbit" in instructions

    canvas = page.locator("#hero-3d-canvas")
    assert canvas.get_attribute("role") == "img"
    fallback_text = canvas.text_content() or ""
    assert len(fallback_text.strip()) > 20


def test_hero_3d_keyboard_and_single_pointer_orbit_controls(site_page: SitePage) -> None:
    page = site_page.page
    container = page.locator("#hero-3d-container")
    status = page.locator("#hud-status-text")

    orbit_selectors = (
        "#hud-btn-rotate-left",
        "#hud-btn-rotate-right",
        "#hud-btn-tilt-up",
        "#hud-btn-tilt-down",
        "#hud-btn-pause",
    )
    for selector in orbit_selectors:
        btn = page.locator(selector)
        assert btn.count() == 1
        box = btn.bounding_box()
        assert box is not None
        assert box["height"] >= 44, f"{selector} height {box['height']} < 44px"

    container.focus()
    assert page.evaluate("document.activeElement && document.activeElement.id") == "hero-3d-container"

    page.keyboard.press("ArrowLeft")
    assert "ROTATED LEFT" in status.inner_text()
    page.keyboard.press("ArrowRight")
    assert "ROTATED RIGHT" in status.inner_text()
    page.keyboard.press("ArrowUp")
    assert "TILTED UP" in status.inner_text()
    page.keyboard.press("ArrowDown")
    assert "TILTED DOWN" in status.inner_text()
    page.keyboard.press("Home")
    assert "ORIGIN RESET" in status.inner_text()

    page.locator("#hud-btn-rotate-left").click()
    assert "ROTATED LEFT" in status.inner_text()
    page.locator("#hud-btn-tilt-up").click()
    assert "TILTED UP" in status.inner_text()
    page.locator("#hud-btn-reset").click()
    assert "ORIGIN RESET" in status.inner_text()


def test_hero_3d_motion_pause_toggle_and_reduced_motion(browser, base_url: str) -> None:
    context = browser.new_context(
        viewport={"width": 1440, "height": 1000},
        service_workers="block",
        reduced_motion="no-preference",
    )
    page = context.new_page()
    try:
        page.goto(f"{base_url}/index.html", wait_until="domcontentloaded")
        wrapper = page.locator(".hero-3d-wrapper")
        pause_btn = page.locator("#hud-btn-pause")
        pulse_dot = page.locator(".hud-pulse-dot")

        assert pause_btn.get_attribute("aria-pressed") == "false"
        assert "is-motion-paused" not in (wrapper.get_attribute("class") or "")

        pause_btn.click()
        assert pause_btn.get_attribute("aria-pressed") == "true"
        assert "is-motion-paused" in (wrapper.get_attribute("class") or "")
        assert "Resume" in pause_btn.inner_text()
        assert pulse_dot.evaluate("el => getComputedStyle(el).animationName") == "none"

        pause_btn.click()
        assert pause_btn.get_attribute("aria-pressed") == "false"
        assert "is-motion-paused" not in (wrapper.get_attribute("class") or "")
        assert "Pause" in pause_btn.inner_text()
    finally:
        page.close()
        context.close()

    reduced_context = browser.new_context(
        viewport={"width": 1440, "height": 1000},
        service_workers="block",
        reduced_motion="reduce",
    )
    reduced_page = reduced_context.new_page()
    try:
        reduced_page.goto(f"{base_url}/index.html", wait_until="domcontentloaded")
        assert reduced_page.locator("#hud-btn-pause").get_attribute("aria-pressed") == "true"
        assert "is-motion-paused" in (reduced_page.locator(".hero-3d-wrapper").get_attribute("class") or "")
    finally:
        reduced_page.close()
        reduced_context.close()


def test_hero_3d_webgl_fallback_is_safe_noop(browser, base_url: str) -> None:
    context = browser.new_context(
        viewport={"width": 1440, "height": 1000},
        service_workers="block",
    )
    page = context.new_page()
    page_errors: list[str] = []
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.add_init_script(
        "HTMLCanvasElement.prototype.getContext = function() { return null; };"
    )
    try:
        page.goto(f"{base_url}/index.html", wait_until="domcontentloaded")
        assert "UNAVAILABLE" in page.locator("#hud-status-text").inner_text()
        assert len((page.locator("#hero-3d-canvas").text_content() or "").strip()) > 20
        page.locator("#hud-btn-rotate-left").click()
        page.locator("#hud-btn-pause").click()
        page.locator("#hero-3d-container").focus()
        page.keyboard.press("ArrowRight")
        assert page_errors == []
    finally:
        page.close()
        context.close()



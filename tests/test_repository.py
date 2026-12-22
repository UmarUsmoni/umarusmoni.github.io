from __future__ import annotations

import json
import re
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TEXT_EXTENSIONS = {".css", ".html", ".js", ".mjs", ".md", ".py", ".txt", ".webmanifest", ".xml", ".yml", ".yaml"}
SKIP_PARTS = {".git", ".omo", ".opencode", ".omnirush", ".od-skills", ".supergoal", ".pytest_cache", ".venv", "__pycache__"}


def text_files() -> list[Path]:
    return [
        path
        for path in ROOT.rglob("*")
        if path.is_file()
        and path.suffix.lower() in TEXT_EXTENSIONS
        and not SKIP_PARTS.intersection(path.parts)
    ]


def test_reproducibility_files_exist() -> None:
    required = (
        ".python-version",
        "requirements.lock",
        "Dockerfile",
        "Makefile",
        ".dockerignore",
        "DESIGN.md",
    )
    assert all((ROOT / path).is_file() for path in required)


def test_required_seo_and_pwa_files_exist() -> None:
    required = (
        "404.html",
        "site.webmanifest",
        "apple-touch-icon.png",
        "assets/icon-512.png",
        "assets/og-image.png",
        "llms.txt",
        "css/bundle.min.css",
        "js/theme-init.js",
        "js/app.min.js",
        "js/hero-webgl.js",
        "js/i18n/en.js",
        "js/i18n/ru.js",
        "js/i18n/tj.js",
        "assets/silk-poster.webp",
        "scripts/build.mjs",
    )
    missing = [path for path in required if not (ROOT / path).is_file()]
    assert missing == []
    manifest = json.loads((ROOT / "site.webmanifest").read_text(encoding="utf-8"))
    assert manifest["name"] and manifest["icons"]


def test_runtime_and_dependencies_are_pinned() -> None:
    assert (ROOT / ".python-version").read_text(encoding="utf-8").strip() == "3.13.14"
    lines = [line.strip() for line in (ROOT / "requirements.lock").read_text(encoding="utf-8").splitlines() if line.strip()]
    assert lines
    assert all("==" in line and not any(operator in line for operator in (">", "<", "~")) for line in lines)


def test_makefile_exposes_one_canonical_test_command() -> None:
    makefile = (ROOT / "Makefile").read_text(encoding="utf-8")
    assert re.search(r"^test:\s*$", makefile, re.MULTILINE)
    assert "python -m pytest -q" in makefile


def test_container_uses_the_pinned_runtime() -> None:
    dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
    assert "python:3.13.14-slim-bookworm" in dockerfile
    assert "playwright install --with-deps chromium" in dockerfile
    assert 'EXPOSE 8000' in dockerfile


def test_local_runtime_artifacts_are_ignored() -> None:
    gitignore = (ROOT / ".gitignore").read_text(encoding="utf-8")
    dockerignore = (ROOT / ".dockerignore").read_text(encoding="utf-8")
    for entry in ("/.omo/", "/.opencode/", ".pytest_cache/", ".venv/", ".env"):
        assert entry in gitignore
    for entry in (".omo", ".opencode", ".pytest_cache", ".env"):
        assert entry in dockerignore


def test_source_has_no_machine_paths_secret_files_or_typo_domains() -> None:
    source = "\n".join(path.read_text(encoding="utf-8") for path in text_files())
    assert "D:\\mysite" not in source
    assert "C:\\Users\\" not in source
    banned_typo = "umarusm" + "omi"
    assert banned_typo not in source.lower()
    assert not (ROOT / ".env").exists()
    assert not (ROOT / ".env.local").exists()


def test_local_asset_references_exist() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    references = re.findall(r"(?:src|href)=\"(assets/[^\"?#]+)", html)
    missing = [reference for reference in references if not (ROOT / reference).is_file()]
    assert missing == []


def test_design_contract_bans_fake_security_positioning() -> None:
    design = (ROOT / "DESIGN.md").read_text(encoding="utf-8").lower()
    assert "prohibited claims" in design
    assert "fake command terminal" in design
    assert "museum portal" in design


def test_readme_describes_the_real_project_url_and_commands() -> None:
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    assert "https://umarusmoni.github.io/" in readme
    assert "make test" in readme
    assert "make serve" in readme
    assert "docker build" in readme


def dictionary(lang: str) -> dict[str, str]:
    source = (ROOT / "js" / "i18n" / f"{lang}.js").read_text(encoding="utf-8")
    tree = json.loads(source.removeprefix("export default ").rstrip().removesuffix(";"))
    flat: dict[str, str] = {}

    def walk(node: dict, prefix: str) -> None:
        for key, value in node.items():
            path = f"{prefix}{key}"
            if isinstance(value, dict):
                walk(value, f"{path}.")
            else:
                flat[path] = value

    walk(tree, "")
    return flat


def test_dictionaries_share_the_same_keys() -> None:
    english = set(dictionary("en"))
    for lang in ("ru", "tj"):
        translated = dictionary(lang)
        # Palette commands keep their English titles in main.js
        keys = {key for key in translated if not key.startswith(("cmdk.items.", "cmdk.groups."))}
        assert keys == english, f"{lang}: {keys ^ english}"
        assert all(value.strip() for value in translated.values())
    assert {key for key in dictionary("ru") if key.startswith("cmdk.")} == {
        key for key in dictionary("tj") if key.startswith("cmdk.")
    }


class TranslatedNodes(HTMLParser):
    """Collects the English text and attributes that the dictionaries replace."""

    def __init__(self) -> None:
        super().__init__()
        self.found: list[tuple[str, str]] = []
        self.key: str | None = None
        self.text = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        for marker, attribute in (("data-i18n-aria", "aria-label"), ("data-i18n-alt", "alt")):
            if marker in values:
                self.found.append((values[marker] or "", values.get(attribute) or ""))
        if "data-i18n" in values:
            self.key, self.text = values["data-i18n"], ""

    def handle_data(self, data: str) -> None:
        if self.key is not None:
            self.text += data

    def handle_endtag(self, tag: str) -> None:
        if self.key is not None:
            self.found.append((self.key, self.text))
            self.key = None


def test_english_html_matches_the_english_dictionary() -> None:
    parser = TranslatedNodes()
    parser.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    english = dictionary("en")
    assert len(parser.found) > 100
    assert [(key, text) for key, text in parser.found if english.get(key) != text] == []

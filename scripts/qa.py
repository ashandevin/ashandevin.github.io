#!/usr/bin/env python3
"""Lightweight QA checks for the Devindu Charles portfolio.

Usage:
  python3 scripts/qa.py                # full run (includes W3C HTML validation)
  python3 scripts/qa.py --skip-online  # offline run (skips the W3C validator)

Checks:
  - required files and local asset/link/anchor integrity
  - required metadata, JSON-LD, canonical, robots.txt and sitemap.xml consistency
  - Content-Security-Policy presence and inline-script hash freshness
  - deployment workflow invariants for this SHA-256 repository
  - HTML validity via validator.w3.org/nu (unless --skip-online)
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_URL = "https://ashandevin.github.io/"
PAGES = ("index.html", "404.html")
REQUIRED_FILES = (
    "index.html",
    "404.html",
    "robots.txt",
    "sitemap.xml",
    ".nojekyll",
    "css/styles.css",
    "js/main.js",
    "scripts/qa.py",
    "assets/profile.webp",
    "assets/profile.jpg",
    "assets/github-avatar.jpg",
    "assets/Devindu_Charles_CV.pdf",
    "assets/og-card.jpg",
    "assets/favicon.svg",
    ".github/workflows/pages.yml",
    ".github/workflows/qa.yml",
)

passed: list[str] = []
failures: list[str] = []


def ok(message: str) -> None:
    passed.append(message)
    print(f"PASS  {message}")


def fail(message: str) -> None:
    failures.append(message)
    print(f"FAIL  {message}")


def check(condition: bool, pass_message: str, fail_message: str) -> None:
    if condition:
        ok(pass_message)
    else:
        fail(fail_message)


def read_text(relative: str) -> str:
    return (ROOT / relative).read_text(encoding="utf-8")


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.refs: list[tuple[str, str, str]] = []
        self.scripts: list[dict] = []
        self.metas: list[dict] = []
        self.links: list[dict] = []
        self.title_parts: list[str] = []
        self._script: dict | None = None
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: (v if v is not None else "") for k, v in attrs}
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "title":
            self._in_title = True
        if tag == "meta":
            self.metas.append(a)
        if tag == "link":
            self.links.append(a)
        if tag == "script":
            self._script = {"attrs": a, "content": []}
        for attr in ("href", "src", "poster"):
            if a.get(attr):
                self.refs.append((tag, attr, a[attr]))
        if a.get("srcset"):
            for part in a["srcset"].split(","):
                bits = part.strip().split()
                if bits:
                    self.refs.append((tag, "srcset", bits[0]))

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        if tag == "script" and self._script is not None:
            self.scripts.append(self._script)
            self._script = None

    def handle_data(self, data: str) -> None:
        if self._script is not None:
            self._script["content"].append(data)
        if self._in_title:
            self.title_parts.append(data)

    def meta(self, key: str) -> str | None:
        for m in self.metas:
            if m.get("name") == key or m.get("property") == key:
                return m.get("content")
        return None

    def link_href(self, rel: str) -> str | None:
        for link in self.links:
            if rel in (link.get("rel") or "").split():
                return link.get("href")
        return None


def is_external(url: str) -> bool:
    return bool(re.match(r"^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|//)", url))


def parse_page(page: str) -> PageParser:
    parser = PageParser()
    parser.feed(read_text(page))
    parser.close()
    return parser


def check_required_files() -> None:
    missing = [p for p in REQUIRED_FILES if not (ROOT / p).is_file()]
    check(not missing, f"required files present ({len(REQUIRED_FILES)})", f"missing required files: {', '.join(missing)}")


def check_local_refs(page: str, parser: PageParser) -> None:
    bad: list[str] = []
    for _tag, attr, raw in parser.refs:
        url = raw.strip()
        if not url:
            continue
        if url.startswith("#"):
            if len(url) > 1 and url[1:] not in parser.ids:
                bad.append(f"anchor {url} has no matching id")
            continue
        if is_external(url):
            continue
        path = re.split(r"[?#]", url, maxsplit=1)[0]
        if not path:
            continue
        target = (ROOT / path.lstrip("/")) if path.startswith("/") else ((ROOT / page).parent / path)
        target = target.resolve()
        if ROOT not in target.parents and target != ROOT:
            bad.append(f"{attr} escapes repository: {url}")
            continue
        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            bad.append(f"missing {attr} target: {url}")
    check(not bad, f"local links/assets: {page}", f"{page}: broken local references: {'; '.join(bad[:8])}")


def check_css_refs() -> None:
    css = read_text("css/styles.css")
    bad = []
    for match in re.finditer(r"url\(\s*['\"]?([^'\")]+)", css):
        url = match.group(1).strip()
        if not url or url.startswith(("data:", "#")) or is_external(url):
            continue
        if not (ROOT / "css" / url).resolve().is_file() and not (ROOT / url.lstrip("/")).is_file():
            bad.append(url)
    check(not bad, "CSS asset references resolve", f"css/styles.css: missing url() targets: {', '.join(bad)}")


def check_metadata(page: str, parser: PageParser) -> None:
    title = "".join(parser.title_parts).strip()
    description = parser.meta("description") or ""
    canonical = parser.link_href("canonical") or ""
    og_url = parser.meta("og:url") or ""
    og_image = parser.meta("og:image") or ""
    twitter = parser.meta("twitter:card") or ""
    problems = []
    if not title:
        problems.append("missing <title>")
    if not description:
        problems.append("missing meta description")
    if page == "index.html":
        if not canonical.startswith(SITE_URL):
            problems.append("canonical missing or not the live URL")
        if og_url != canonical:
            problems.append("og:url does not match canonical")
        if not og_image.startswith("https://"):
            problems.append("og:image must be an absolute https URL")
        if not twitter:
            problems.append("missing twitter:card")
    check(not problems, f"metadata: {page}", f"{page}: {'; '.join(problems)}")
    return canonical


def check_jsonld(parser: PageParser) -> None:
    blocks = [s for s in parser.scripts if (s["attrs"].get("type") or "").lower() == "application/ld+json"]
    if not blocks:
        fail("JSON-LD: no structured data block found")
        return
    problems = []
    for script in blocks:
        try:
            data = json.loads("".join(script["content"]))
        except json.JSONDecodeError as exc:
            problems.append(f"invalid JSON ({exc.lineno}:{exc.colno})")
            continue
        if "@context" not in data or "@type" not in data:
            problems.append("missing @context or @type")
    check(not problems, f"structured data parses ({len(blocks)} block(s))", f"JSON-LD: {'; '.join(problems)}")


def check_csp(page: str, parser: PageParser) -> None:
    csp_metas = [m for m in parser.metas if (m.get("http-equiv") or "").lower() == "content-security-policy"]
    if not csp_metas:
        fail(f"{page}: missing Content-Security-Policy meta tag")
        return
    content = csp_metas[0].get("content") or ""
    directives: dict[str, list[str]] = {}
    for part in content.split(";"):
        tokens = part.strip().split()
        if tokens:
            directives[tokens[0].lower()] = tokens[1:]
    problems = []
    for required in ("default-src", "script-src", "object-src", "base-uri"):
        if required not in directives:
            problems.append(f"missing {required}")
    if "'none'" not in directives.get("object-src", []):
        problems.append("object-src should be 'none'")
    if "'self'" not in directives.get("base-uri", []):
        problems.append("base-uri should be 'self'")
    if not directives.get("script-src"):
        problems.append("missing script-src")
    if page == "index.html":
        script_src = directives.get("script-src", [])
        for required in ("style-src", "font-src", "img-src", "connect-src", "form-action"):
            if required not in directives:
                problems.append(f"missing {required}")
        if "'self'" not in script_src:
            problems.append("script-src must include 'self'")
        if "'unsafe-inline'" in script_src or "'unsafe-eval'" in script_src:
            problems.append("script-src must not allow unsafe-inline/unsafe-eval")
        if "https://fonts.googleapis.com" not in directives.get("style-src", []):
            problems.append("style-src must allow fonts.googleapis.com")
        if "https://fonts.gstatic.com" not in directives.get("font-src", []):
            problems.append("font-src must allow fonts.gstatic.com")
        if "https://api.github.com" not in directives.get("connect-src", []):
            problems.append("connect-src must allow api.github.com")
        if "'self'" not in directives.get("img-src", []):
            problems.append("img-src must include 'self'")
        for script in parser.scripts:
            if script["attrs"].get("src"):
                continue
            body = "".join(script["content"])
            digest = base64.b64encode(hashlib.sha256(body.encode("utf-8")).digest()).decode("ascii")
            token = f"'sha256-{digest}'"
            if token not in script_src:
                problems.append(f"script-src missing hash for an inline script: {token}")
    elif page == "404.html":
        if "'none'" not in directives.get("script-src", []):
            problems.append("script-src should be 'none'")
    check(not problems, f"CSP: {page}", f"{page}: CSP problems: {'; '.join(problems)}")


def check_sitemap_and_robots(canonical: str) -> None:
    try:
        tree = ET.parse(ROOT / "sitemap.xml")
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [e.text.strip() for e in tree.getroot().findall("s:url/s:loc", ns) if e.text]
        check(locs == [SITE_URL], "sitemap.xml lists the live URL", f"sitemap.xml locations {locs} do not match {SITE_URL}")
    except ET.ParseError as exc:
        fail(f"sitemap.xml is not valid XML: {exc}")
    robots = read_text("robots.txt")
    problems = []
    if f"Sitemap: {SITE_URL}sitemap.xml" not in robots:
        problems.append("missing Sitemap directive")
    if not re.search(r"(?im)^\s*Allow:\s*/\s*$", robots):
        problems.append("missing Allow: /")
    if re.search(r"(?im)^\s*Disallow:\s*/\s*$", robots):
        problems.append("robots.txt disallows the whole site")
    check(not problems, "robots.txt allows crawling and references the sitemap", f"robots.txt: {'; '.join(problems)}")


def check_workflows() -> None:
    pages = read_text(".github/workflows/pages.yml")
    qa = read_text(".github/workflows/qa.yml")
    archive = "archive/${GITHUB_SHA}.tar.gz"
    checkout_use = re.compile(r"(?m)^\s*(?:-\s*)?uses:\s*actions/checkout\b")
    pages_problems = []
    guard = "github.ref == 'refs/heads/main'"
    for needle in ("actions/upload-pages-artifact", "actions/deploy-pages", archive, "branches: [main]", guard):
        if needle not in pages:
            pages_problems.append(f"missing {needle}")
    if checkout_use.search(pages):
        pages_problems.append("uses actions/checkout (incompatible with this SHA-256 repo)")
    check(not pages_problems, "deploy workflow is production-only and uses the SHA-256 snapshot workaround", f"pages.yml: {'; '.join(pages_problems)}")

    qa_problems = []
    for needle in (archive, "scripts/qa.py", "branches: [development]"):
        if needle not in qa:
            qa_problems.append(f"missing {needle}")
    if checkout_use.search(qa):
        qa_problems.append("uses actions/checkout (incompatible with this SHA-256 repo)")
    check(not qa_problems, "QA workflow uses the SHA-256 snapshot workaround", f"qa.yml: {'; '.join(qa_problems)}")

    repo = os.environ.get("GITHUB_REPOSITORY")
    sha = os.environ.get("GITHUB_SHA")
    if repo and sha:
        url = f"https://github.com/{repo}/archive/{sha}.tar.gz"
        try:
            req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "devindu-portfolio-qa/1.0"})
            with urllib.request.urlopen(req, timeout=30) as response:
                status = response.status
            check(status == 200, "commit archive is downloadable (deploy mechanism)", f"commit archive returned HTTP {status}")
        except Exception as exc:  # noqa: BLE001
            fail(f"commit archive check failed: {exc}")
    else:
        ok("commit archive check skipped locally (runs in CI)")


def validate_html(page: str) -> None:
    data = (ROOT / page).read_bytes()
    url = "https://validator.w3.org/nu/?out=json"
    headers = {"Content-Type": "text/html; charset=utf-8", "User-Agent": "devindu-portfolio-qa/1.0"}
    result = None
    last_error: Exception | None = None
    for _ in range(2):
        try:
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=45) as response:
                result = json.loads(response.read().decode("utf-8"))
            break
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            time.sleep(2)
    if result is None:
        fail(f"HTML validity: could not reach validator for {page}: {last_error}")
        return
    messages = result.get("messages", [])
    errors = [m for m in messages if m.get("type") == "error"]
    notes = [m for m in messages if m.get("type") != "error"]
    if errors:
        for m in errors[:10]:
            fail(f"{page}:{m.get('lastLine')} HTML error: {str(m.get('message', ''))[:160]}")
        if len(errors) > 10:
            fail(f"{page}: {len(errors) - 10} more HTML errors not shown")
    else:
        ok(f"HTML validity: {page} - 0 errors, {len(notes)} warnings/info")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--skip-online", action="store_true", help="skip the W3C HTML validator network call")
    args = ap.parse_args()

    print(f"QA root: {ROOT}")
    check_required_files()
    parsers = {page: parse_page(page) for page in PAGES}
    canonicals = {}
    for page, parser in parsers.items():
        check_local_refs(page, parser)
        if page == "index.html":
            canonicals[page] = check_metadata(page, parser)
        else:
            check_metadata(page, parser)
        check_csp(page, parser)
    check_css_refs()
    check_jsonld(parsers["index.html"])
    check_sitemap_and_robots(canonicals.get("index.html", SITE_URL))
    check_workflows()

    if args.skip_online:
        print("SKIP  HTML validity (--skip-online)")
    else:
        for page in PAGES:
            validate_html(page)

    print(f"\nQA summary: {len(passed)} passed, {len(failures)} failed")
    if failures:
        print("Failures:")
        for item in failures:
            print(f" - {item}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

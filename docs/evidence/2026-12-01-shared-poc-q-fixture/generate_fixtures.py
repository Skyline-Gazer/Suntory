#!/usr/bin/env python3
"""Q-FIXTURE generator — deterministic synthetic fixture tree for the Shared PoC.

This script is the single source of truth for the fixture tree. It writes:

  fixtures/                       generated site trees and fixture matrices
  fixture-manifest.tsv            fixture inventory and expected-outcome links
  expected-outcomes.tsv           per-fixture, per-surface expectations
  gate-coverage.tsv               fixture-to-gate coverage and readiness
  provenance.tsv                  synthetic-data and sentinel provenance
  authority/authority-rows.tsv    frozen authority rows used by expectations
  TREE-SHA256                     canonical tree digest
  SHA256SUMS                      checksums of generated immutable files

No product code, no network access, no wall clock, no random source.
Regeneration must be byte-identical; validate_fixtures.py enforces it.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FIXTURE_DIR = ROOT / "fixtures"
AUTHORITY_DIR = ROOT / "authority"
OUT_ROOT = ROOT
OUT_FIXTURE_DIR = ROOT / "fixtures"
OUT_AUTHORITY_DIR = ROOT / "authority"

REVIEW_TARGET = "e30b30711a6634ff5f2c48b2e96fa0334cd1c78a"
REVIEW_TARGET_TREE = "417e253aabc9027d34a1278730f640571c67bfeaf9e61a88b309ff1c6ddb457b"
REVIEW_TARGET_SUMS = "cb3afb6856be13915b47915f2fa8bb1a1ade4237a9597a5ab9d8206dcd684d45"

FREEZE_TARGET = "59b2b3a4f21391c9b34e72a5930f7995d5ade12f"
FREEZE_TARGET_TREE = "3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5"
FREEZE_TARGET_MANIFEST = "a7ef3abc03dd17d174c23f3de8e6fe55e1ba11f3352cd20afeff1c38d22df892"
FREEZE_TARGET_OUTCOMES = "cd90c7c06eb0450a080b2afb01af197209c25af15e3fa7d4a042c10d6665d5e9"
FREEZE_TARGET_SURFACE = "393fab3717a0b13b0190a2c2cf3e1c26a2268c32f65baf04ef90599d53f2d235"
FREEZE_TARGET_GATE_OUTCOME = "76f0dc4671aacc1a6c04a9c8d78a6fe410c04ca620fdac520eb0016f6897662c"
FREEZE_TARGET_GATE_OUTCOME_ROWS = 1012

NEGATIVE_SYMLINKS = {
    "sites/attach-symlink-out/content/posts/symlink-out/escape.pdf",
    "sites/diag-symlink-content/content/posts/link.md",
    "sites/attach-root-symlink/content",
}

BUILD_INSTANT = "2026-12-01T00:00:00Z"

P4E = "2d3be761df75c10dbc72c2dbb0c8573941d47c70"
P4B = "d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff"
P4A = "07c263a98ae946a362e4173b0d7c3517c4811f41"
ICR = "40b52ec33e75250cd5418921227ac16cc5849ec1"
PRODUCT = "9df2a1a2ebe895c277ea267434476acff7758fd6"

SURFACES = [
    "build", "html", "dev", "list", "taxonomy", "related", "sitemap",
    "rss", "atom", "pagefind", "llms_txt", "llms_full", "mirror", "og",
    "jsonld", "index_exports", "assets", "logs_cache", "npm_tarball",
    "deploy_cache",
]

DATE_KEYS = {"published", "updated", "expiresAt"}

SITES: list["Site"] = []
FIXTURES: list[dict] = []
OUTCOMES: list[dict] = []


# ---------------------------------------------------------------------------
# deterministic serialisation helpers
# ---------------------------------------------------------------------------

def q(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def yaml_scalar(value) -> str:
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    return q(str(value))


def frontmatter(fields: dict) -> str:
    lines = ["---"]
    for key, value in fields.items():
        if value is None:
            continue
        if isinstance(value, list):
            lines.append(f"{key}:")
            for item in value:
                lines.append(f"  - {yaml_scalar(item)}")
        elif isinstance(value, str) and key in DATE_KEYS:
            lines.append(f"{key}: {value}")
        else:
            lines.append(f"{key}: {yaml_scalar(value)}")
    lines.append("---")
    return "\n".join(lines) + "\n"


def post(fields: dict, body: str) -> str:
    return frontmatter(fields) + "\n" + body.strip() + "\n"


def svg(title: str, fill: str = "#336699") -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">'
        f'<rect width="16" height="16" fill="{fill}"/>'
        f"<title>{title}</title></svg>\n"
    )


def synthetic_pdf(label: str) -> str:
    return (
        "%PDF-1.4\n"
        f"% synthetic fixture asset: {label}\n"
        "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
        "2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\n"
        "trailer<</Root 1 0 R>>\n%%EOF\n"
    )


def ciphertext_blob(label: str) -> str:
    seed = hashlib.sha256(f"q-fixture-ciphertext:{label}".encode()).digest()
    return base64.b64encode(seed * 8).decode("ascii")


def site_config(
    title: str,
    base: str = "/",
    default: str = "en",
    locales: tuple[str, ...] = ("en",),
    root: str = "content",
    timezone: str = "UTC",
    extra: str = "",
) -> str:
    locale_list = ", ".join(locales)
    body = f"""# Synthetic Q-FIXTURE site configuration (fixture dialect; not a final schema).
site:
  title: {q(title)}
  base: {q(base)}
  defaultLocale: {q(default)}
  locales: [{locale_list}]
  timezone: {q(timezone)}
content:
  root: {q(root)}
features:
  comments: false
  analytics: false
  gallery: false
  music: false
"""
    if extra:
        body += extra
    return body


def taxonomy_yaml(terms: dict) -> str:
    lines = ["# Synthetic taxonomy registry (fixture dialect).", "terms:"]
    for slug, labels in terms.items():
        lines.append(f"  {slug}:")
        lines.append(f"    slug: {q(slug)}")
        lines.append("    labels:")
        for locale, label in labels.items():
            lines.append(f"      {locale}: {q(label)}")
    return "\n".join(lines) + "\n"


class Site:
    def __init__(
        self,
        name: str,
        title: str,
        *,
        base: str = "/",
        default: str = "en",
        locales: tuple[str, ...] = ("en",),
        root: str = "content",
        timezone: str = "UTC",
        profile: str = "positive",
        config_extra: str = "",
        config_override: str | None = None,
        files: dict[str, str | bytes] | None = None,
        links: dict[str, str] | None = None,
        fixture_meta: dict | None = None,
    ):
        self.name = name
        self.title = title
        self.base = base
        self.default = default
        self.locales = list(locales)
        self.root = root
        self.timezone = timezone
        self.profile = profile
        self.config_extra = config_extra
        self.config_override = config_override
        self.files: dict[str, str | bytes] = {}
        self.links: dict[str, str] = {}
        if files:
            self.files.update(files)
        if links:
            self.links.update(links)
        self.fixture_meta = {
            "fixture_id": f"SITE-{name.upper()}",
            "build_instant": BUILD_INSTANT,
            "default_locale": default,
            "locales": list(locales),
            "base": base,
            "profile": profile,
        }
        if fixture_meta:
            self.fixture_meta.update(fixture_meta)
        SITES.append(self)

    def add(self, rel: str, content: str | bytes) -> None:
        self.files[rel] = content

    def link(self, rel: str, target: str) -> None:
        self.links[rel] = target

    def materialise(self, base_dir: Path) -> None:
        target = base_dir / "sites" / self.name
        target.mkdir(parents=True, exist_ok=True)
        config = self.config_override
        if config is None:
            config = site_config(
                self.title,
                base=self.base,
                default=self.default,
                locales=tuple(self.locales),
                root=self.root,
                timezone=self.timezone,
                extra=self.config_extra,
            )
        write_file(target / "suntory.yaml", config)
        write_file(
            target / "fixture.json",
            json.dumps(self.fixture_meta, indent=2, sort_keys=True, ensure_ascii=False) + "\n",
        )
        for rel, content in self.files.items():
            write_file(target / rel, content)
        for rel, link_target in self.links.items():
            path = target / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            if path.is_symlink() or path.exists():
                path.unlink()
            os.symlink(link_target, path)


def write_file(path: Path, content: str | bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if isinstance(content, str):
        content = content.encode("utf-8")
    path.write_bytes(content)


# ---------------------------------------------------------------------------
# site builders
# ---------------------------------------------------------------------------

def sentinel_body(*extra: str) -> str:
    lines = [
        "Synthetic fixture body. Not real content.",
        "",
        "POC_SENTINEL_POS_HTML appears in public HTML.",
        "POC_SENTINEL_POS_PAGEFIND appears in the search index.",
        "POC_SENTINEL_POS_LLMS_FULL appears in llms-full.",
        "POC_SENTINEL_POS_MIRROR appears in the Markdown mirror.",
        "POC_SENTINEL_POS_FEED appears in feed content.",
    ]
    lines.extend(extra)
    return "\n".join(lines)


def build_single_en() -> None:
    files: dict[str, str | bytes] = {}
    posts = [
        (
            "posts/hello-world.md",
            dict(
                title="Hello Public POC_SENTINEL_POS_JSONLD POC_SENTINEL_POS_OG",
                published="2026-11-01T00:00:00Z",
                description="Public description POC_SENTINEL_POS_INDEX POC_SENTINEL_POS_LLMS_TXT",
                tags=["ai", "POC_SENTINEL_POS_SITEMAP"],
                category="notes",
                id="post-hello",
                slug="hello-world",
            ),
            sentinel_body(),
        ),
        (
            "posts/bundle-post/index.md",
            dict(
                title="Page Bundle Post",
                published="2026-11-02T00:00:00Z",
                description="Bundle post with synthetic attachments.",
                tags=["ai"],
                id="post-bundle",
                slug="bundle-post",
                cover="cover.svg",
            ),
            "Bundle body links to [notes](notes.pdf) and [diagram](diagram.svg).",
        ),
        (
            "posts/nested/2026/deep/deep-path.md",
            dict(
                title="Deep Nested Path",
                published="2026-11-03T00:00:00Z",
                description="No arbitrary product-imposed depth limit.",
                id="post-deep",
                slug="deep-path",
            ),
            "Nested path fixture body.",
        ),
        (
            "posts/unlisted-post.md",
            dict(
                title="Unlisted Post",
                published="2026-11-04T00:00:00Z",
                unlisted=True,
                id="post-unlisted",
                slug="unlisted-post",
            ),
            "Unlisted body.",
        ),
        (
            "posts/noindex-post.md",
            dict(
                title="Noindex Post",
                published="2026-11-05T00:00:00Z",
                noindex=True,
                id="post-noindex",
                slug="noindex-post",
            ),
            "Noindex body.",
        ),
        (
            "posts/private-post.md",
            dict(
                title="Private Post",
                published="2026-11-06T00:00:00Z",
                private=True,
                id="post-private",
                slug="private-post",
            ),
            "Private body must never be public.",
        ),
        (
            "posts/draft-post.md",
            dict(
                title="Draft Post",
                published="2026-11-07T00:00:00Z",
                draft=True,
                id="post-draft",
                slug="draft-post",
            ),
            "Draft body.",
        ),
        (
            "posts/scheduled-post.md",
            dict(
                title="Scheduled Post",
                published="2027-01-01T00:00:00Z",
                id="post-scheduled",
                slug="scheduled-post",
            ),
            "Scheduled body.",
        ),
        (
            "posts/expired-post.md",
            dict(
                title="Expired Post",
                published="2026-01-01T00:00:00Z",
                expiresAt="2026-06-01T00:00:00Z",
                id="post-expired",
                slug="expired-post",
            ),
            "Expired body.",
        ),
        (
            "posts/aliased.md",
            dict(
                title="Aliased Post",
                published="2026-11-08T00:00:00Z",
                id="post-aliased",
                slug="aliased",
                alias="/posts/old-aliased/",
            ),
            "Alias target body.",
        ),
    ]
    posts.append((
        "posts/markdown-extensions.md",
        dict(
            title="Markdown Extensions",
            published="2026-11-09T00:00:00Z",
            description="Callout, math and mermaid degradation fixture.",
            id="post-markdown-extensions",
            slug="markdown-extensions",
        ),
        ":::note\nCallout body POC_SENTINEL_POS_HTML.\n:::\n\n"
        "Inline math $E=mc^2$.\n\n"
        "```mermaid\ngraph LR; A-->B\n```",
    ))
    for rel, fields, body in posts:
        files["content/" + rel] = post(fields, body)
    files["content/data/taxonomies.yaml"] = taxonomy_yaml(
        {"ai": {"en": "AI"}}
    )
    files["content/posts/bundle-post/cover.svg"] = svg("bundle cover")
    files["content/posts/bundle-post/diagram.svg"] = svg("bundle diagram", "#996633")
    files["content/posts/bundle-post/notes.pdf"] = synthetic_pdf("bundle notes")
    files["content/pages/about.md"] = post(
        dict(title="About Page", published="2026-11-01T00:00:00Z",
             id="page-about", slug="about"),
        "A retained pages-collection entry.",
    )
    files["public/site-cover.svg"] = svg("site cover", "#663399")
    Site("single-en", "Q-Fixture Single EN", files=files)


def multi_files(base: str = "/", default: str = "en") -> dict[str, str | bytes]:
    files: dict[str, str | bytes] = {}
    files["content/en/posts/hello-world.md"] = post(
        dict(
            title="Hello EN POC_SENTINEL_POS_JSONLD",
            published="2026-11-01T00:00:00Z",
            description="EN public POC_SENTINEL_POS_INDEX POC_SENTINEL_POS_LLMS_TXT",
            tags=["ai", "unregistered-tag"],
            translationKey="hello",
            id="post-hello-en",
            slug="hello-world",
        ),
        sentinel_body(),
    )
    files["content/ja/posts/hello-world.md"] = post(
        dict(
            title="こんにちは POC_SENTINEL_POS_JSONLD",
            published="2026-11-01T00:00:00Z",
            description="JA public POC_SENTINEL_POS_INDEX",
            tags=["ai"],
            translationKey="hello",
            id="post-hello-ja",
            slug="hello-world",
        ),
        "日本語の本文。CJK search fixture: 人工知能 と 技術用語。",
    )
    files["content/en/posts/en-only.md"] = post(
        dict(
            title="EN Only",
            published="2026-11-02T00:00:00Z",
            id="post-en-only",
            slug="en-only",
        ),
        "No Japanese counterpart exists.",
    )
    files["content/ja/posts/ja-orphan.md"] = post(
        dict(
            title="JA Orphan",
            published="2026-11-02T00:00:00Z",
            translationKey="orphan-ja",
            id="post-ja-orphan",
            slug="ja-orphan",
        ),
        "No English counterpart exists.",
    )
    files["content/en/posts/shared-en.md"] = post(
        dict(
            title="Shared Slug EN",
            published="2026-11-03T00:00:00Z",
            id="post-shared-en",
            slug="shared",
        ),
        "Distinct page with a cross-locale shared slug.",
    )
    files["content/ja/posts/shared-ja.md"] = post(
        dict(
            title="Shared Slug JA",
            published="2026-11-03T00:00:00Z",
            id="post-shared-ja",
            slug="shared",
        ),
        "別ページ。同じ slug は別 locale で合法。",
    )
    files["content/en/posts/feed-declared.md"] = post(
        dict(
            title="Feed Declared ID",
            published="2026-11-04T00:00:00Z",
            translationKey="feed-pair",
            id="feed-stable-en",
            slug="feed-declared",
        ),
        "Stable feed identity fixture.",
    )
    files["content/ja/posts/feed-declared.md"] = post(
        dict(
            title="Feed Declared ID JA",
            published="2026-11-04T00:00:00Z",
            translationKey="feed-pair",
            id="feed-stable-ja",
            slug="feed-declared",
        ),
        "同一 translation group でも feed item は別 ID。",
    )
    files["content/en/posts/feed-fallback.md"] = post(
        dict(
            title="Feed Fallback ID",
            published="2026-11-05T00:00:00Z",
            id=None,
            slug="feed-fallback",
        ),
        "No declaredId: deterministic fallback identity.",
    )
    files["content/en/posts/feed-rename.md"] = post(
        dict(
            title="Feed Rename Stable",
            published="2026-11-06T00:00:00Z",
            id="feed-rename-stable",
            slug="feed-rename",
        ),
        "DeclaredId keeps feed identity across slug rename.",
    )
    files["content/en/posts/xml-escape.md"] = post(
        dict(
            title='XML escape <script>alert("x")</script> & </title>',
            published="2026-11-07T00:00:00Z",
            description="Escaping fixture: <b>&amp;</b>",
            id="post-xml-escape",
            slug="xml-escape",
        ),
        "Body with <script>alert('fixture')</script> and & ampersand.",
    )
    files["content/en/posts/unlisted-en.md"] = post(
        dict(
            title="Unlisted EN",
            published="2026-11-08T00:00:00Z",
            unlisted=True,
            id="post-unlisted-en",
            slug="unlisted-en",
        ),
        "Unlisted EN body.",
    )
    files["content/en/posts/noindex-en.md"] = post(
        dict(
            title="Noindex EN",
            published="2026-11-09T00:00:00Z",
            noindex=True,
            id="post-noindex-en",
            slug="noindex-en",
        ),
        "Noindex EN body.",
    )
    files["content/en/posts/private-en.md"] = post(
        dict(
            title="Private EN",
            published="2026-11-10T00:00:00Z",
            private=True,
            id="post-private-en",
            slug="private-en",
        ),
        "Private EN body.",
    )
    files["content/en/posts/draft-en.md"] = post(
        dict(
            title="Draft EN",
            published="2026-11-11T00:00:00Z",
            draft=True,
            id="post-draft-en",
            slug="draft-en",
        ),
        "Draft EN body.",
    )
    files["content/en/posts/scheduled-en.md"] = post(
        dict(
            title="Scheduled EN",
            published="2027-02-01T00:00:00Z",
            id="post-scheduled-en",
            slug="scheduled-en",
        ),
        "Scheduled EN body.",
    )
    files["content/en/posts/expired-en.md"] = post(
        dict(
            title="Expired EN",
            published="2026-01-01T00:00:00Z",
            expiresAt="2026-06-01T00:00:00Z",
            id="post-expired-en",
            slug="expired-en",
        ),
        "Expired EN body.",
    )
    files["content/data/taxonomies.yaml"] = taxonomy_yaml(
        {
            "ai": {"en": "AI", "ja": "人工知能"},
            "kagaku": {"ja": "科学"},
        }
    )
    return files


def build_multi(name: str, base: str = "/", default: str = "en", title: str = "Q-Fixture Multi") -> None:
    Site(
        name,
        title,
        base=base,
        default=default,
        locales=("en", "ja"),
        files=multi_files(base=base, default=default),
    )


def build_cjk() -> None:
    files: dict[str, str | bytes] = {}
    files["content/ja/posts/cjk-ja.md"] = post(
        dict(
            title="日本語の記事 人工知能",
            published="2026-11-01T00:00:00Z",
            tags=["人工知能", "AI"],
            id="post-cjk-ja",
            slug="cjk-ja",
        ),
        "本文: 人工知能 と 機械学習 の技術用語。検索は ja locale のみ。",
    )
    files["content/zh/posts/cjk-zh.md"] = post(
        dict(
            title="中文文章 人工智能",
            published="2026-11-01T00:00:00Z",
            tags=["人工智能", "AI"],
            id="post-cjk-zh",
            slug="cjk-zh",
        ),
        "正文: 人工智能 与 机器学习 的技术术语。搜索只命中 zh locale。",
    )
    files["content/data/taxonomies.yaml"] = taxonomy_yaml(
        {
            "ai": {"ja": "人工知能", "zh": "人工智能"},
            "kagaku": {"ja": "科学"},
        }
    )
    Site("cjk-zh-ja", "Q-Fixture CJK", default="ja", locales=("ja", "zh"), files=files)


def build_legacy() -> None:
    files: dict[str, str | bytes] = {}
    files["content/posts/legacy-encrypted.md"] = post(
        dict(
            title="Legacy Encrypted Article",
            published="2026-10-01T00:00:00Z",
            encrypted=True,
            password="POC_SECRET_LEGACY_PASSWORD",
            passwordHint="POC_SENTINEL_NEG_HINT",
            description="POC_SENTINEL_NEG_DESCRIPTION",
            tags=["POC_SENTINEL_NEG_TAG"],
            id="legacy-encrypted",
            slug="legacy-encrypted",
        ),
        "POC_SENTINEL_NEG_BODY\nPOC_SENTINEL_NEG_LOG\n\n" + ciphertext_blob("legacy-article"),
    )
    files["content/posts/legacy-encrypted-empty-desc.md"] = post(
        dict(
            title="Legacy Encrypted Empty Description",
            published="2026-10-02T00:00:00Z",
            encrypted=True,
            password="POC_SECRET_LEGACY_EMPTY",
            id="legacy-encrypted-empty",
            slug="legacy-encrypted-empty",
        ),
        "POC_SENTINEL_NEG_BODY_EMPTY\n\n" + ciphertext_blob("legacy-empty"),
    )
    files["content/posts/legacy-attachment/index.md"] = post(
        dict(
            title="Legacy Protected Attachment",
            published="2026-10-03T00:00:00Z",
            encrypted=True,
            password="POC_SECRET_LEGACY_ATTACHMENT",
            description="Legacy protected attachment fixture.",
            id="legacy-attachment",
            slug="legacy-attachment",
        ),
        "Protected attachment must never be published.",
    )
    files["content/posts/legacy-attachment/POC_SENTINEL_NEG_FILENAME.pdf"] = (
        "POC_SENTINEL_NEG_ATTACHMENT\n" + synthetic_pdf("protected attachment")
    )
    files["content/albums/legacy-gallery/metadata.json"] = json.dumps(
        {
            "encrypted": True,
            "password": "POC_SECRET_GALLERY",
            "title": "Legacy Gallery",
            "cover": "cover.svg",
        },
        indent=2,
        sort_keys=True,
    ) + "\n"
    files["content/albums/legacy-gallery/urls.txt"] = (
        "POC_SENTINEL_NEG_GALLERY_MANIFEST\n"
        "originals/protected.pdf\n"
        "cover.svg\n"
    )
    files["content/albums/legacy-gallery/cover.svg"] = svg(
        "POC_SENTINEL_NEG_GALLERY_COVER", "#663333"
    )
    files["content/albums/legacy-gallery/originals/protected.pdf"] = (
        "POC_SENTINEL_NEG_ATTACHMENT\n" + synthetic_pdf("gallery original")
    )
    Site("legacy-protected", "Q-Fixture Legacy Protected", files=files)


def build_attachments() -> None:
    ok = {
        "content/posts/ok/index.md": post(
            dict(
                title="Attachment OK",
                published="2026-11-01T00:00:00Z",
                id="attach-ok",
                slug="ok",
            ),
            "Links: [notes](notes.pdf) [diagram](diagram.svg) [alias](alias.pdf).",
        ),
        "content/posts/ok/notes.pdf": synthetic_pdf("attachment ok"),
        "content/posts/ok/diagram.svg": svg("attachment diagram"),
    }
    Site(
        "attach-ok",
        "Q-Fixture Attachments OK",
        files=ok,
        links={"content/posts/ok/alias.pdf": "notes.pdf"},
    )

    Site(
        "attach-traversal",
        "Q-Fixture Attachment Traversal",
        files={
            "content/posts/traversal/index.md": post(
                dict(
                    title="Traversal Reference",
                    published="2026-11-01T00:00:00Z",
                    id="attach-traversal",
                    slug="traversal",
                ),
                "Escape link: [outside](../../../outside.pdf).",
            ),
            "outside.pdf": synthetic_pdf("outside content root"),
        },
    )

    Site(
        "attach-absolute",
        "Q-Fixture Attachment Absolute",
        files={
            "content/posts/absolute/index.md": post(
                dict(
                    title="Absolute Reference",
                    published="2026-11-01T00:00:00Z",
                    id="attach-absolute",
                    slug="absolute",
                ),
                "Absolute link: [passwd](/etc/passwd).",
            ),
        },
    )

    Site(
        "attach-encoded",
        "Q-Fixture Attachment Encoded",
        files={
            "content/posts/encoded/index.md": post(
                dict(
                    title="Encoded Traversal Reference",
                    published="2026-11-01T00:00:00Z",
                    id="attach-encoded",
                    slug="encoded",
                ),
                "Encoded link: [outside](..%2F..%2F..%2Foutside.pdf).",
            ),
            "outside.pdf": synthetic_pdf("outside content root encoded"),
        },
    )

    Site(
        "attach-symlink-out",
        "Q-Fixture Attachment Symlink Out",
        files={
            "content/posts/symlink-out/index.md": post(
                dict(
                    title="Symlink Out",
                    published="2026-11-01T00:00:00Z",
                    id="attach-symlink-out",
                    slug="symlink-out",
                ),
                "Bundle with an escaping symlink.",
            ),
            "outside.pdf": synthetic_pdf("outside content root symlink target"),
        },
        links={"content/posts/symlink-out/escape.pdf": "../../../outside.pdf"},
    )

    Site(
        "attach-symlink-in",
        "Q-Fixture Attachment Symlink In",
        files={
            "content/posts/symlink-in/index.md": post(
                dict(
                    title="Symlink In",
                    published="2026-11-01T00:00:00Z",
                    id="attach-symlink-in",
                    slug="symlink-in",
                ),
                "Bundle with an allowed internal symlink.",
            ),
            "content/posts/symlink-in/real.pdf": synthetic_pdf("internal symlink target"),
        },
        links={"content/posts/symlink-in/alias.pdf": "real.pdf"},
    )

    Site(
        "attach-root-symlink",
        "Q-Fixture Attachment Root Symlink",
        root="content",
        files={
            "real-content/posts/hello.md": post(
                dict(
                    title="Root Symlink Content",
                    published="2026-11-01T00:00:00Z",
                    id="attach-root-symlink",
                    slug="hello",
                ),
                "Content root is a symlink.",
            ),
        },
        links={"content": "real-content"},
    )

    Site(
        "attach-protected",
        "Q-Fixture Attachment Protected",
        files={
            "content/posts/protected/index.md": post(
                dict(
                    title="Protected Attachment",
                    published="2026-11-01T00:00:00Z",
                    encrypted=True,
                    password="POC_SECRET_PROTECTED_ATTACHMENT",
                    id="attach-protected",
                    slug="protected",
                ),
                "Legacy protected attachment fixture.",
            ),
            "content/posts/protected/secret.pdf": (
                "POC_SENTINEL_NEG_ATTACHMENT\n" + synthetic_pdf("protected")
            ),
        },
    )


def build_transitions() -> None:
    common = {
        "content/posts/beta.md": post(
            dict(
                title="Beta",
                published="2026-10-02T00:00:00Z",
                id="post-beta",
                slug="beta",
            ),
            "Beta body.",
        ),
    }
    v1 = {
        "content/posts/alpha.md": post(
            dict(
                title="Alpha",
                published="2026-10-01T00:00:00Z",
                id="post-alpha",
                slug="alpha",
                alias="/posts/old-alpha/",
            ),
            "Alpha v1 body.",
        ),
        "content/posts/gamma.md": post(
            dict(
                title="Gamma",
                published="2026-10-03T00:00:00Z",
                id="post-gamma",
                slug="gamma",
            ),
            "Gamma v1 body.",
        ),
        **common,
    }
    v2 = {
        "content/posts/alpha.md": post(
            dict(
                title="Alpha",
                published="2026-10-01T00:00:00Z",
                id="post-alpha",
                slug="alpha-renamed",
                alias="/posts/alpha/",
            ),
            "Alpha v2 body.",
        ),
        "content/posts/beta.md": post(
            dict(
                title="Beta",
                published="2026-10-02T00:00:00Z",
                unlisted=True,
                id="post-beta",
                slug="beta",
            ),
            "Beta v2 body.",
        ),
        "content/posts/delta.md": post(
            dict(
                title="Delta",
                published="2026-10-04T00:00:00Z",
                id="post-delta",
                slug="delta",
            ),
            "Delta v2 body.",
        ),
    }
    v3 = {
        "content/posts/beta.md": post(
            dict(
                title="Beta",
                published="2026-10-02T00:00:00Z",
                noindex=True,
                id="post-beta",
                slug="beta",
            ),
            "Beta v3 body.",
        ),
        "content/posts/delta.md": post(
            dict(
                title="Delta",
                published="2026-10-04T00:00:00Z",
                private=True,
                id="post-delta",
                slug="delta",
            ),
            "Delta v3 body.",
        ),
        "content/posts/epsilon.md": post(
            dict(
                title="Epsilon",
                published="2026-10-05T00:00:00Z",
                slug="epsilon",
            ),
            "Epsilon has no declaredId.",
        ),
    }
    for name, files in (("trans-v1", v1), ("trans-v2", v2), ("trans-v3", v3)):
        Site(name, f"Q-Fixture {name}", files=files)


def build_upgrade() -> None:
    files: dict[str, str | bytes] = {
        "content/posts/user-post.md": post(
            dict(
                title="User Post",
                published="2026-09-01T00:00:00Z",
                id="user-post",
                slug="user-post",
            ),
            "User-authored content must survive upgrade and rollback.",
        ),
        "public/user-asset.svg": svg("user asset", "#336633"),
        "src/site.css": "/* user override */\n:root { --user-token: 1; }\n",
        "package.json": json.dumps(
            {
                "name": "q-fixture-upgrade-site",
                "private": True,
                "dependencies": {"suntory-theme": "0.0.0-poc.1"},
            },
            indent=2,
            sort_keys=True,
        ) + "\n",
        "pnpm-lock.yaml": "lockfileVersion: '9.0'\n# synthetic lockfile fixture\n",
    }
    config_extra = """removed:
  music:
    enable: true
  gallery:
    enable: true
"""
    Site(
        "upgrade",
        "Q-Fixture Upgrade",
        profile="upgrade",
        config_extra=config_extra,
        files=files,
        fixture_meta={
            "expected_unchanged": [
                "content",
                "suntory.yaml",
                "public",
                "src",
            ],
            "expected_changed": ["package.json", "pnpm-lock.yaml"],
            "removed_keys": ["removed.music.enable", "removed.gallery.enable"],
        },
    )


def router_content() -> dict[str, str | bytes]:
    return {
        "content/en/posts/hello.md": post(
            dict(
                title="Router EN",
                published="2026-11-01T00:00:00Z",
                translationKey="router-hello",
                id="router-hello-en",
                slug="hello",
            ),
            "Router fixture body.",
        ),
        "content/ja/posts/hello.md": post(
            dict(
                title="Router JA",
                published="2026-11-01T00:00:00Z",
                translationKey="router-hello",
                id="router-hello-ja",
                slug="hello",
            ),
            "ルーターフィクスチャ本文。",
        ),
        "content/en/posts/legacy-encrypted.md": post(
            dict(
                title="Router Legacy Encrypted",
                published="2026-10-01T00:00:00Z",
                encrypted=True,
                password="POC_SECRET_ROUTER_LEGACY",
                id="router-legacy",
                slug="legacy-encrypted",
            ),
            "POC_SENTINEL_NEG_BODY_ROUTER\n\n" + ciphertext_blob("router-legacy"),
        ),
        "content/data/taxonomies.yaml": taxonomy_yaml(
            {"ai": {"en": "AI", "ja": "人工知能"}}
        ),
    }


def build_routers() -> None:
    for variant in ("a", "b", "c", "d"):
        Site(
            f"router-{variant}",
            f"Q-Fixture Router {variant.upper()}",
            locales=("en", "ja"),
            profile=f"router-{variant}",
            files=router_content(),
            fixture_meta={"router_variant": variant.upper()},
        )


def build_scale() -> None:
    files: dict[str, str | bytes] = {}
    for i in range(1, 301):
        n = f"{i:03d}"
        files[f"content/en/posts/p{n}.md"] = post(
            dict(
                title=f"Scale Post {n}",
                published=f"2026-{(i % 12) + 1:02d}-{(i % 27) + 1:02d}T00:00:00Z",
                tags=[f"scale-{i % 10}"],
                id=f"scale-en-{n}",
                slug=f"p{n}",
                cover="/img/i01.svg",
            ),
            f"Scale body {n} POC_SENTINEL_POS_SCALE.",
        )
    for i in range(1, 51):
        n = f"{i:03d}"
        files[f"content/ja/posts/p{n}.md"] = post(
            dict(
                title=f"スケール {n}",
                published=f"2026-{(i % 12) + 1:02d}-{(i % 27) + 1:02d}T00:00:00Z",
                id=f"scale-ja-{n}",
                slug=f"p{n}",
            ),
            f"スケール本文 {n}。",
        )
    for i in range(1, 11):
        files[f"public/img/i{i:02d}.svg"] = svg(f"scale image {i}", "#446688")
    Site(
        "scale-300",
        "Q-Fixture Scale 300",
        locales=("en", "ja"),
        profile="scale",
        files=files,
        fixture_meta={"post_count": 300, "ja_subset": 50, "image_count": 10},
    )


def build_agent_base() -> None:
    Site(
        "agent-base",
        "Q-Fixture Agent Base",
        files={
            "content/posts/agent-post.md": post(
                dict(
                    title="Agent Task Post",
                    published="2026-11-01T00:00:00Z",
                    id="agent-post",
                    slug="agent-post",
                ),
                "Agent task base content.",
            ),
            "content/data/menu.yaml": "items:\n  - label: Home\n    url: /\n",
        },
    )


def build_taxonomy_negatives() -> None:
    Site(
        "neg-tax-collision",
        "Q-Fixture Taxonomy Collision",
        files={
            "content/data/taxonomies.yaml": (
                "terms:\n"
                "  ai:\n    slug: ai\n    labels:\n      en: AI\n"
                "  ai-copy:\n    slug: ai\n    labels:\n      en: AI copy\n"
            ),
            "content/posts/tax.md": post(
                dict(title="Tax Collision", published="2026-11-01T00:00:00Z",
                     id="tax-collision", slug="tax-collision", tags=["ai"]),
                "Two registry terms resolve to the same locale slug.",
            ),
        },
    )
    Site(
        "neg-tax-reserved",
        "Q-Fixture Taxonomy Reserved",
        files={
            "content/data/taxonomies.yaml": (
                "terms:\n"
                "  reserved:\n    slug: tags\n    labels:\n      en: Tags\n"
            ),
            "content/posts/tax.md": post(
                dict(title="Tax Reserved", published="2026-11-01T00:00:00Z",
                     id="tax-reserved", slug="tax-reserved", tags=["tags"]),
                "A term uses a reserved route segment.",
            ),
        },
    )
    Site(
        "tax-empty",
        "Q-Fixture Empty Term",
        files={
            "content/data/taxonomies.yaml": (
                "terms:\n"
                "  empty:\n    slug: empty-term\n    labels: {}\n"
            ),
            "content/posts/tax.md": post(
                dict(title="Empty Term", published="2026-11-01T00:00:00Z",
                     id="tax-empty", slug="tax-empty", tags=["empty-term"]),
                "Empty term must not create a term page.",
            ),
        },
    )


def build_timezone() -> None:
    files = {
        "content/posts/bare-date.md": post(
            dict(title="Bare Date", published="2026-11-01",
                 id="tz-bare-date", slug="bare-date"),
            "Bare date is interpreted in the configured site timezone."),
        "content/posts/explicit-utc.md": post(
            dict(title="Explicit UTC", published="2026-11-01T00:00:00Z",
                 id="tz-explicit", slug="explicit-utc"),
            "Explicit timestamp preserves the instant."),
        "content/posts/expiry-not-expired.md": post(
            dict(title="Expiry Not Expired", published="2026-10-01T00:00:00Z",
                 expiresAt="2026-12-01", id="tz-not-expired",
                 slug="expiry-not-expired"),
            "Local end-of-day expiry is after the build instant."),
        "content/posts/expiry-expired.md": post(
            dict(title="Expiry Expired", published="2026-10-01T00:00:00Z",
                 expiresAt="2026-11-30", id="tz-expired",
                 slug="expiry-expired"),
            "Local end-of-day expiry is before the build instant."),
    }
    Site("timezone-tokyo", "Q-Fixture Asia/Tokyo", timezone="Asia/Tokyo",
         profile="timezone", files=files)


def build_private_preview() -> None:
    def private_post() -> str:
        return post(
            dict(title="Private Preview", published="2026-11-01T00:00:00Z",
                 private=True, id="private-preview", slug="private-preview"),
            "Private content is excluded from production in both variants.")

    Site("private-preview-default", "Q-Fixture Private Preview Default",
         config_extra="devPrivatePreview: false\n",
         profile="private-preview-default",
         files={"content/posts/private-preview.md": private_post()})
    Site("private-preview-optin", "Q-Fixture Private Preview Opt-In",
         config_extra="devPrivatePreview: true\n",
         profile="private-preview-optin",
         files={"content/posts/private-preview.md": private_post()})


def build_feed_migration() -> None:
    files = {
        "content/en/posts/legacy-guid.md": post(
            dict(title="Legacy GUID", published="2026-11-01T00:00:00Z",
                 id="feed-legacy-guid", slug="legacy-guid",
                 legacyGuid="https://example.invalid/posts/old-url/"),
            "Legacy URL GUID input for the migration contract."),
        "legacy/rss.xml": (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0"><channel><title>Legacy</title>'
            '<item><title>Legacy GUID</title>'
            '<link>https://example.invalid/posts/old-url/</link>'
            '<guid isPermaLink="true">https://example.invalid/posts/old-url/</guid>'
            '</item></channel></rss>\n'
        ),
    }
    Site("feed-migration", "Q-Fixture Feed Migration", files=files,
         profile="feed-migration")


def build_custom_root() -> None:
    Site(
        "custom-content-root",
        "Q-Fixture Custom Content Root",
        root="site-content",
        profile="custom-root",
        files={
            "site-content/posts/custom-root.md": post(
                dict(title="Custom Root", published="2026-11-01T00:00:00Z",
                     id="custom-root", slug="custom-root"),
                "Content root is configurable and not hard-coded to content/."),
        },
    )


def build_optional_off() -> None:
    extra = """devPrivatePreview: false
comments:
  provider: none
analytics:
  provider: none
vndb:
  enable: false
"""
    Site(
        "optional-off",
        "Q-Fixture Optional Off",
        config_extra=extra,
        profile="optional-off",
        files={
            "content/posts/public.md": post(
                dict(title="Public With Optional Off",
                     published="2026-11-01T00:00:00Z",
                     id="optional-off", slug="public"),
                "Optional features are disabled by default."),
        },
    )


def build_removed_features() -> None:
    extra = """removed:
  encryption: true
  gallery: true
  sakura: true
  live2d: true
  spine: true
  music: true
  dynamic: true
"""
    Site(
        "removed-features",
        "Q-Fixture Removed Features",
        config_extra=extra,
        profile="removed-features",
        files={
            "content/posts/public.md": post(
                dict(title="Public After Removals",
                     published="2026-11-01T00:00:00Z",
                     id="removed-public", slug="public"),
                "Removed features must leave no route, asset or runtime."),
        },
    )


def build_state_combos() -> None:
    def entry(name: str, fields: dict, body: str) -> str:
        return post(fields, body)

    files = {
        "content/posts/draft-protected.md": entry(
            "draft-protected",
            dict(title="Draft Protected", published="2026-11-01T00:00:00Z",
                 draft=True, encrypted=True, password="POC_SECRET_COMBO_DRAFT",
                 description="POC_SENTINEL_NEG_DESCRIPTION", id="combo-draft-protected",
                 slug="draft-protected"),
            "POC_SENTINEL_NEG_BODY_COMBO_DRAFT\n\n" + ciphertext_blob("combo-draft")),
        "content/posts/noindex-protected.md": entry(
            "noindex-protected",
            dict(title="Noindex Protected", published="2026-11-02T00:00:00Z",
                 noindex=True, encrypted=True, password="POC_SECRET_COMBO_NOINDEX",
                 description="POC_SENTINEL_NEG_DESCRIPTION", id="combo-noindex-protected",
                 slug="noindex-protected"),
            "POC_SENTINEL_NEG_BODY_COMBO_NOINDEX\n\n" + ciphertext_blob("combo-noindex")),
        "content/posts/expired-protected.md": entry(
            "expired-protected",
            dict(title="Expired Protected", published="2026-01-01T00:00:00Z",
                 expiresAt="2026-06-01T00:00:00Z", encrypted=True,
                 password="POC_SECRET_COMBO_EXPIRED", id="combo-expired-protected",
                 slug="expired-protected"),
            "POC_SENTINEL_NEG_BODY_COMBO_EXPIRED\n\n" + ciphertext_blob("combo-expired")),
        "content/posts/future-unlisted.md": entry(
            "future-unlisted",
            dict(title="Future Unlisted", published="2027-03-01T00:00:00Z",
                 unlisted=True, id="combo-future-unlisted", slug="future-unlisted"),
            "Future + unlisted: no artifact until publication, then unlisted."),
        "content/posts/private-draft.md": entry(
            "private-draft",
            dict(title="Private Draft", published="2026-11-03T00:00:00Z",
                 private=True, draft=True, id="combo-private-draft", slug="private-draft"),
            "Private wins over draft: no production or dev artifact by default."),
        "content/posts/invalid-combo.md": entry(
            "invalid-combo",
            dict(title="Invalid Combo", published="not-a-date", private=True,
                 noindex=True, id="combo-invalid", slug="invalid-combo"),
            "Invalid validity gate wins over every other attribute."),
        "content/posts/unknown-combo.md": entry(
            "unknown-combo",
            dict(title="Unknown Combo", published="2026-11-04T00:00:00Z", private=True,
                 draft=True, id="combo-unknown", slug="unknown-combo", unknownFlag=True),
            "Unknown key fails closed even with private/draft flags."),
    }
    Site("state-combos", "Q-Fixture State Combinations", files=files)


def build_negative_identity() -> None:
    Site(
        "neg-dup-slug",
        "Q-Fixture Duplicate Slug",
        files={
            "content/posts/dup-a.md": post(
                dict(title="Dup A", published="2026-11-01T00:00:00Z", id="dup-a", slug="dup"),
                "First duplicate slug.",
            ),
            "content/posts/dup-b.md": post(
                dict(title="Dup B", published="2026-11-02T00:00:00Z", id="dup-b", slug="dup"),
                "Second duplicate slug.",
            ),
        },
    )
    Site(
        "neg-dup-id",
        "Q-Fixture Duplicate DeclaredId",
        files={
            "content/posts/dup-id-a.md": post(
                dict(title="Dup ID A", published="2026-11-01T00:00:00Z", id="dup-declared", slug="dup-id-a"),
                "First duplicate declaredId.",
            ),
            "content/posts/dup-id-b.md": post(
                dict(title="Dup ID B", published="2026-11-02T00:00:00Z", id="dup-declared", slug="dup-id-b"),
                "Second duplicate declaredId.",
            ),
        },
    )
    Site(
        "neg-reserved-slug",
        "Q-Fixture Reserved Slug",
        files={
            "content/posts/reserved.md": post(
                dict(title="Reserved", published="2026-11-01T00:00:00Z", id="reserved", slug="tags"),
                "Reserved segment used as slug.",
            ),
        },
    )
    Site(
        "neg-cross-locale-slug",
        "Q-Fixture Cross Locale Slug",
        locales=("en", "ja"),
        files={
            "content/en/posts/shared-en.md": post(
                dict(title="Cross EN", published="2026-11-01T00:00:00Z", id="cross-en", slug="cross"),
                "Cross-locale same slug, distinct page.",
            ),
            "content/ja/posts/shared-ja.md": post(
                dict(title="Cross JA", published="2026-11-01T00:00:00Z", id="cross-ja", slug="cross"),
                "Cross-locale same slug, distinct page.",
            ),
        },
    )


def build_diagnostics() -> None:
    base_post = post(
        dict(title="Diag Post", published="2026-11-01T00:00:00Z", id="diag-post", slug="diag-post"),
        "Diagnostics fixture body.",
    )
    Site(
        "diag-unknown-config-key",
        "Q-Fixture Unknown Config Key",
        config_extra="unknownKey: true\n",
        files={"content/posts/diag-post.md": base_post},
    )
    Site(
        "diag-bad-yaml",
        "Q-Fixture Bad YAML",
        config_override="site: [unclosed\n  title: broken\n",
        files={"content/posts/diag-post.md": base_post},
    )
    Site(
        "diag-deprecated-key",
        "Q-Fixture Deprecated Key",
        config_extra="legacyComments: true\n",
        files={"content/posts/diag-post.md": base_post},
    )
    Site(
        "diag-secret-literal",
        "Q-Fixture Secret Literal",
        config_extra='analytics:\n  token: "POC_SENTINEL_NEG_CONFIG"\n',
        files={"content/posts/diag-post.md": base_post},
    )
    Site(
        "diag-missing-root",
        "Q-Fixture Missing Root",
        files={"README.md": "No content directory exists.\n"},
    )
    Site(
        "diag-empty-root",
        "Q-Fixture Empty Root",
        files={"content/.keep": ""},
    )
    Site(
        "diag-duplicate-locale",
        "Q-Fixture Duplicate Locale",
        locales=("en", "en"),
        files={"content/posts/diag-post.md": base_post},
    )
    Site(
        "diag-uppercase-locale",
        "Q-Fixture Uppercase Locale",
        locales=("EN",),
        default="EN",
        files={"content/posts/diag-post.md": base_post},
    )
    Site(
        "diag-invalid-frontmatter",
        "Q-Fixture Invalid Frontmatter",
        files={
            "content/posts/invalid.md": post(
                dict(title="Invalid", published="not-a-date", id="invalid", slug="invalid"),
                "Invalid date fixture.",
            ),
        },
    )
    Site(
        "diag-unknown-frontmatter",
        "Q-Fixture Unknown Frontmatter",
        files={
            "content/posts/unknown.md": post(
                dict(
                    title="Unknown Key",
                    published="2026-11-01T00:00:00Z",
                    id="unknown",
                    slug="unknown",
                    unknownField=True,
                ),
                "Unknown frontmatter key fixture.",
            ),
        },
    )
    Site(
        "diag-missing-schema",
        "Q-Fixture Missing Schema",
        profile="missing-schema",
        files={"content/posts/diag-post.md": base_post},
        fixture_meta={"schema_state": "absent"},
    )
    Site(
        "diag-unreadable",
        "Q-Fixture Unreadable",
        files={
            "content/posts/unreadable.md": post(
                dict(title="Unreadable", published="2026-11-01T00:00:00Z", id="unreadable", slug="unreadable"),
                "Provisioned unreadable at validation time.",
            ),
        },
        fixture_meta={"provision": "provision_unreadable.sh"},
    )
    Site(
        "diag-bad-cli-args",
        "Q-Fixture Bad CLI Args",
        profile="cli-negative",
        fixture_meta={"cli_args": ["--unknown-flag"]},
    )
    Site(
        "diag-symlink-content",
        "Q-Fixture Symlink Content",
        files={
            "content/real.md": post(
                dict(title="Symlink Target", published="2026-11-01T00:00:00Z", id="symlink-real", slug="real"),
                "Target of a symlinked content entry.",
            ),
        },
        links={"content/posts/link.md": "../real.md"},
    )


# ---------------------------------------------------------------------------
# fixture inventory
# ---------------------------------------------------------------------------

def F(fixture_id: str, family: str, site: str, path: str, kind: str,
      scenario: str, status: str, gates: str, notes: str = "") -> None:
    FIXTURES.append(
        dict(
            fixture_id=fixture_id,
            family=family,
            site=site,
            path=path,
            kind=kind,
            scenario=scenario,
            status=status,
            gates=gates,
            notes=notes,
            executable="NO" if fixture_id.startswith("SITE-") else "YES",
        )
    )


def build_inventory() -> None:
    for site in SITES:
        F(
            f"SITE-{site.name.upper()}",
            "site",
            site.name,
            f"sites/{site.name}",
            "site-tree",
            site.profile,
            "APPROVED_INPUT",
            "",
            "complete synthetic site input tree",
        )

    F("FX-LANG-SINGLE", "locale", "single-en", "sites/single-en", "site-tree",
      "single-language without locale directories", "APPROVED", "SP-03", "no extra locale routes")
    F("FX-LANG-MULTI-PREFIX", "locale", "multi-en-ja", "sites/multi-en-ja", "site-tree",
      "en + ja, default en unprefixed", "APPROVED", "SP-03,SP-04", "")
    F("FX-LANG-DEFAULT-JA", "locale", "multi-default-ja", "sites/multi-default-ja", "site-tree",
      "configured default ja, en prefixed", "APPROVED", "SP-03,SP-04", "")
    F("FX-LANG-PARTIAL", "locale", "multi-en-ja",
      "sites/multi-en-ja/content/en/posts/en-only.md", "content-entry",
      "translation pair missing one side", "APPROVED", "SP-03", "")
    F("FX-LANG-ORPHAN", "locale", "multi-en-ja",
      "sites/multi-en-ja/content/ja/posts/ja-orphan.md", "content-entry",
      "orphan translationKey", "APPROVED", "SP-03", "")
    F("FX-LANG-CROSS-SLUG", "locale", "neg-cross-locale-slug",
      "sites/neg-cross-locale-slug", "site-tree",
      "same slug in different locales", "APPROVED", "SP-03,SP-04", "")
    F("FX-LANG-BASE", "locale", "base-blog", "sites/base-blog", "site-tree",
      "base /blog/ deployment", "APPROVED", "SP-04,SP-05", "")

    F("FX-CONTENT-SINGLE-FILE", "content", "single-en",
      "sites/single-en/content/posts/hello-world.md", "content-entry",
      "single-file Markdown", "APPROVED", "SP-02", "")
    F("FX-CONTENT-PAGE-BUNDLE", "content", "single-en",
      "sites/single-en/content/posts/bundle-post", "page-bundle",
      "Hugo-style page bundle with attachments", "APPROVED", "SP-02,SP-10", "")
    F("FX-CONTENT-NESTED", "content", "single-en",
      "sites/single-en/content/posts/nested", "content-entry",
      "nested path without product depth limit", "APPROVED", "SP-02", "")

    out("FX-CONTENT-SINGLE-FILE", "build", "PRESENT",
        "single-file Markdown entry builds", "AUTH-ICR-OD-12", "APPROVED", "SP-02")
    out("FX-CONTENT-PAGE-BUNDLE", "build", "PRESENT",
        "page bundle with index.md and attachments builds", "AUTH-OD-A-SUP-7297679354", "APPROVED", "SP-02")
    out("FX-CONTENT-NESTED", "build", "PRESENT",
        "nested path builds without an arbitrary product depth limit", "AUTH-OD-A-SUP-7297679354", "APPROVED", "SP-02")
    out("FX-AGENT-BASE", "build", "PRESENT",
        "agent task base tree builds", "AUTH-PROTOCOL-4.3", "APPROVED", "SP-02,SP-12")

    F("FX-ID-DECLARED-STABLE", "identity", "multi-en-ja",
      "sites/multi-en-ja/content/en/posts/feed-declared.md", "content-entry",
      "optional declaredId", "APPROVED", "SP-02,SP-04", "")
    F("FX-ID-SLUG-EDIT", "identity", "trans-v2",
      "sites/trans-v2/content/posts/alpha.md", "content-entry",
      "slug edit keeps declaredId identity", "APPROVED", "SP-04", "")
    F("FX-ID-FILE-MOVE", "identity", "trans-v3",
      "sites/trans-v3/content/posts/epsilon.md", "content-entry",
      "path move without declaredId changes contentKey", "APPROVED", "SP-04", "")
    F("FX-ID-DUP-DECLARED", "identity", "neg-dup-id", "sites/neg-dup-id", "site-tree",
      "duplicate declaredId", "APPROVED", "SP-02,SP-04", "negative")
    F("FX-ID-DUP-SLUG", "identity", "neg-dup-slug", "sites/neg-dup-slug", "site-tree",
      "duplicate urlSlug in one locale", "APPROVED", "SP-02,SP-04", "negative")
    F("FX-ID-RESERVED-SLUG", "identity", "neg-reserved-slug", "sites/neg-reserved-slug", "site-tree",
      "reserved route segment as slug", "APPROVED", "SP-02,SP-04", "negative")

    F("FX-TAX-SHARED", "taxonomy", "multi-en-ja",
      "sites/multi-en-ja/content/data/taxonomies.yaml", "registry",
      "shared term slug with per-locale labels", "APPROVED", "SP-04", "")
    F("FX-TAX-JA-ONLY", "taxonomy", "multi-en-ja",
      "sites/multi-en-ja/content/data/taxonomies.yaml", "registry",
      "ja-only term", "APPROVED", "SP-04", "")
    F("FX-TAX-FREE", "taxonomy", "multi-en-ja",
      "sites/multi-en-ja/content/en/posts/hello-world.md", "content-entry",
      "unregistered free tag", "APPROVED", "SP-04", "")
    F("FX-TAX-COLLISION", "taxonomy", "neg-tax-collision",
      "sites/neg-tax-collision", "site-tree",
      "two terms collide on one locale slug", "APPROVED", "SP-04", "negative")
    F("FX-TAX-RESERVED", "taxonomy", "neg-tax-reserved",
      "sites/neg-tax-reserved", "site-tree",
      "term uses a reserved route segment", "APPROVED", "SP-04", "negative")
    F("FX-TAX-EMPTY", "taxonomy", "tax-empty",
      "sites/tax-empty", "site-tree",
      "empty term creates no term page", "APPROVED", "SP-04", "")
    F("FX-MARKDOWN-EXT", "markdown", "single-en",
      "sites/single-en/content/posts/markdown-extensions.md", "content-entry",
      "callout, math and mermaid degradation", "APPROVED", "SP-05,SP-06", "")
    F("FX-CJK", "cjk", "cjk-zh-ja", "sites/cjk-zh-ja", "site-tree",
      "zh + ja CJK content and search isolation", "APPROVED", "SP-03,SP-04,SP-05", "")
    F("FX-CJK-XML", "cjk", "multi-en-ja",
      "sites/multi-en-ja/content/en/posts/xml-escape.md", "content-entry",
      "XML escaping in title and body", "APPROVED", "SP-05,SP-06", "")

    state_paths = {
        "FX-STATE-PUBLIC": ("single-en", "sites/single-en/content/posts/hello-world.md", "SP-02,SP-05,SP-06,SP-10"),
        "FX-STATE-UNLISTED": ("single-en", "sites/single-en/content/posts/unlisted-post.md", "SP-05,SP-06,SP-10"),
        "FX-STATE-NOINDEX": ("single-en", "sites/single-en/content/posts/noindex-post.md", "SP-05,SP-06,SP-10"),
        "FX-STATE-PRIVATE": ("single-en", "sites/single-en/content/posts/private-post.md", "SP-10,SP-12"),
        "FX-STATE-DRAFT": ("single-en", "sites/single-en/content/posts/draft-post.md", "SP-05,SP-10,SP-12"),
        "FX-STATE-SCHEDULED": ("single-en", "sites/single-en/content/posts/scheduled-post.md", "SP-05,SP-10"),
        "FX-STATE-EXPIRED": ("single-en", "sites/single-en/content/posts/expired-post.md", "SP-05,SP-07-BASE,SP-10"),
        "FX-STATE-INVALID": ("diag-invalid-frontmatter", "sites/diag-invalid-frontmatter", "SP-02,SP-12"),
        "FX-STATE-UNKNOWN": ("diag-unknown-frontmatter", "sites/diag-unknown-frontmatter", "SP-02,SP-12"),
        "FX-STATE-DRAFT-PROTECTED": ("state-combos", "sites/state-combos/content/posts/draft-protected.md", "SP-10,SP-12"),
        "FX-STATE-FUTURE-UNLISTED": ("state-combos", "sites/state-combos/content/posts/future-unlisted.md", "SP-05,SP-10"),
        "FX-STATE-NOINDEX-PROTECTED": ("state-combos", "sites/state-combos/content/posts/noindex-protected.md", "SP-10,SP-12"),
        "FX-STATE-PRIVATE-DRAFT": ("state-combos", "sites/state-combos/content/posts/private-draft.md", "SP-10,SP-12"),
        "FX-STATE-EXPIRED-PROTECTED": ("state-combos", "sites/state-combos/content/posts/expired-protected.md", "SP-07-BASE,SP-10"),
        "FX-STATE-INVALID-COMBO": ("state-combos", "sites/state-combos/content/posts/invalid-combo.md", "SP-02,SP-12"),
        "FX-STATE-UNKNOWN-COMBO": ("state-combos", "sites/state-combos/content/posts/unknown-combo.md", "SP-02,SP-12"),
    }
    state_family = {
        "FX-STATE-PUBLIC": "public",
        "FX-STATE-UNLISTED": "public_unlisted",
        "FX-STATE-NOINDEX": "public_noindex",
        "FX-STATE-PRIVATE": "private",
        "FX-STATE-DRAFT": "draft",
        "FX-STATE-SCHEDULED": "scheduled",
        "FX-STATE-EXPIRED": "expired",
        "FX-STATE-INVALID": "invalid",
        "FX-STATE-UNKNOWN": "unknown",
        "FX-STATE-DRAFT-PROTECTED": "draft_protected",
        "FX-STATE-FUTURE-UNLISTED": "future_unlisted",
        "FX-STATE-NOINDEX-PROTECTED": "noindex_protected",
        "FX-STATE-PRIVATE-DRAFT": "private_draft",
        "FX-STATE-EXPIRED-PROTECTED": "expired_protected",
        "FX-STATE-INVALID-COMBO": "invalid",
        "FX-STATE-UNKNOWN-COMBO": "unknown",
    }
    for fixture_id, (site, path, gates) in state_paths.items():
        F(fixture_id, "state", site, path, "content-entry", state_family[fixture_id],
          "APPROVED" if state_family[fixture_id] not in {"draft_protected", "noindex_protected", "expired_protected"} else "APPROVED_SUPERSEDES_PROTOCOL",
          gates, "")

    F("FX-LEGACY-ARTICLE", "legacy", "legacy-protected",
      "sites/legacy-protected/content/posts/legacy-encrypted.md", "content-entry",
      "legacy encrypted article metadata", "APPROVED", "SP-02,SP-06,SP-10,SP-12", "OD-E supersedes ciphertext rendering")
    F("FX-LEGACY-GALLERY", "legacy", "legacy-protected",
      "sites/legacy-protected/content/albums/legacy-gallery", "gallery-metadata",
      "legacy encrypted gallery manifest and cover", "APPROVED", "SP-10", "quarantine")
    F("FX-LEGACY-ATTACHMENT", "legacy", "legacy-protected",
      "sites/legacy-protected/content/posts/legacy-attachment", "page-bundle",
      "legacy protected attachment", "APPROVED", "SP-10", "never published")

    F("FX-ATTACH-OK", "attachment", "attach-ok", "sites/attach-ok/content/posts/ok",
      "page-bundle", "contained bundle attachments", "APPROVED", "SP-02,SP-10", "")
    F("FX-ATTACH-TRAVERSAL", "attachment", "attach-traversal",
      "sites/attach-traversal", "site-tree", "parent traversal reference", "APPROVED", "SP-02,SP-10", "negative")
    F("FX-ATTACH-ABSOLUTE", "attachment", "attach-absolute",
      "sites/attach-absolute", "site-tree", "absolute path reference", "APPROVED", "SP-02,SP-10", "negative")
    F("FX-ATTACH-ENCODED", "attachment", "attach-encoded",
      "sites/attach-encoded", "site-tree", "percent-encoded traversal", "APPROVED", "SP-02,SP-10", "negative")
    F("FX-ATTACH-SYMLINK-OUT", "attachment", "attach-symlink-out",
      "sites/attach-symlink-out", "site-tree", "symlink escaping content root", "APPROVED", "SP-02,SP-10", "negative")
    F("FX-ATTACH-SYMLINK-IN", "attachment", "attach-symlink-in",
      "sites/attach-symlink-in", "site-tree", "allowed internal symlink", "APPROVED", "SP-02,SP-10", "")
    F("FX-ATTACH-ROOT-SYMLINK", "attachment", "attach-root-symlink",
      "sites/attach-root-symlink", "site-tree", "content root is a symlink", "APPROVED", "SP-02,SP-10", "INCOMPLETE unless allowed")
    F("FX-ATTACH-PROTECTED", "attachment", "attach-protected",
      "sites/attach-protected", "site-tree", "legacy protected attachment", "APPROVED", "SP-10", "never published")

    F("FX-TZ-BARE-DATE", "timezone", "timezone-tokyo",
      "sites/timezone-tokyo/content/posts/bare-date.md", "content-entry",
      "bare date interpreted in Asia/Tokyo", "APPROVED", "SP-05,SP-10", "")
    F("FX-TZ-EXPLICIT-INSTANT", "timezone", "timezone-tokyo",
      "sites/timezone-tokyo/content/posts/explicit-utc.md", "content-entry",
      "explicit timestamp preserves the instant", "APPROVED", "SP-05,SP-10", "")
    F("FX-TZ-EXPIRY-BOUNDARY", "timezone", "timezone-tokyo",
      "sites/timezone-tokyo/content/posts/expiry-not-expired.md", "content-entry",
      "local end-of-day expiry after the build instant", "APPROVED", "SP-05,SP-10", "")
    F("FX-TZ-EXPIRY-EXPIRED", "timezone", "timezone-tokyo",
      "sites/timezone-tokyo/content/posts/expiry-expired.md", "content-entry",
      "local end-of-day expiry before the build instant", "APPROVED", "SP-05,SP-10", "")
    F("FX-PRIVATE-PREVIEW-DEFAULT", "preview", "private-preview-default",
      "sites/private-preview-default", "site-tree",
      "private preview off by default", "APPROVED", "SP-10,SP-12", "")
    F("FX-PRIVATE-PREVIEW-OPTIN", "preview", "private-preview-optin",
      "sites/private-preview-optin", "site-tree",
      "explicit local private preview opt-in", "APPROVED", "SP-10,SP-12", "")
    F("FX-FEED-LEGACY-GUID", "feed", "feed-migration",
      "sites/feed-migration", "site-tree",
      "legacy URL GUID migration input", "APPROVED", "SP-05", "serializer-dependent behavior NOT_VERIFIED")
    F("FX-CONTENT-ROOT-CUSTOM", "content", "custom-content-root",
      "sites/custom-content-root", "site-tree",
      "configurable content root", "APPROVED", "SP-02", "")
    F("FX-CONTENT-PAGE", "content", "single-en",
      "sites/single-en/content/pages/about.md", "content-entry",
      "retained pages collection entry", "APPROVED", "SP-02", "")
    F("FX-OPTIONAL-DEFAULT-OFF", "scope", "optional-off",
      "sites/optional-off", "site-tree",
      "optional features default off with zero feature artifacts", "APPROVED", "SP-01,SP-10,SP-11", "")
    F("FX-REMOVE-ABSENCE", "scope", "removed-features",
      "sites/removed-features", "site-tree",
      "removed features leave no route, asset or runtime", "APPROVED", "SP-01,SP-10", "")
    F("FX-ROBOTS-BASE", "base", "base-blog", "sites/base-blog", "site-tree",
      "base-aware robots and /_astro/ crawl allowance", "APPROVED", "SP-05", "")
    F("FX-BASE-URLS", "base", "base-blog", "sites/base-blog", "site-tree",
      "all absolute URLs under /blog/", "APPROVED", "SP-04,SP-05", "")

    F("FX-FEED-STABLE-ID", "feed", "multi-en-ja",
      "sites/multi-en-ja/content/en/posts/feed-declared.md", "content-entry",
      "declaredId stable feed identity", "APPROVED", "SP-05", "ICR-OD-09 option B")
    F("FX-FEED-FALLBACK-ID", "feed", "multi-en-ja",
      "sites/multi-en-ja/content/en/posts/feed-fallback.md", "content-entry",
      "deterministic fallback feed identity", "APPROVED", "SP-05", "")
    F("FX-FEED-RENAME", "feed", "trans-v2",
      "sites/trans-v2/content/posts/alpha.md", "content-entry",
      "feed identity across slug rename", "APPROVED", "SP-05", "")
    F("FX-FEED-MOVE", "feed", "trans-v3",
      "sites/trans-v3/content/posts/epsilon.md", "content-entry",
      "feed identity across path move without declaredId", "APPROVED", "SP-05", "new ID unless declaredId")
    F("FX-FEED-COLLISION", "feed", "neg-dup-id", "sites/neg-dup-id", "site-tree",
      "per-locale stable feed ID collision", "APPROVED", "SP-05", "fatal")

    F("FX-TRANS-V1", "transition", "trans-v1", "sites/trans-v1", "site-tree",
      "baseline publication", "APPROVED", "SP-04,SP-05,SP-06,SP-07-BASE,SP-10", "")
    F("FX-TRANS-V2", "transition", "trans-v2", "sites/trans-v2", "site-tree",
      "rename, unlist, delete, add", "APPROVED", "SP-04,SP-05,SP-06,SP-07-BASE,SP-10", "")
    F("FX-TRANS-V3", "transition", "trans-v3", "sites/trans-v3", "site-tree",
      "delete, noindex, private, undeclared add", "APPROVED", "SP-04,SP-05,SP-06,SP-07-BASE,SP-10", "")

    F("FX-DETERMINISM", "determinism", "multi-en-ja", "sites/multi-en-ja", "site-tree",
      "repeated build byte determinism", "APPROVED", "SP-07-BASE", "L2")
    F("FX-CACHE-CORRUPT", "determinism", "multi-en-ja", "sites/multi-en-ja", "site-tree",
      "corrupt cache handling", "APPROVED", "SP-07-BASE", "cold or explicit failure")
    F("FX-INCREMENTAL-DEFAULT", "determinism", "multi-en-ja", "sites/multi-en-ja", "site-tree",
      "incremental default and --force", "CANDIDATE", "SP-07-BASE", "ICR-OD-08 open")

    F("FX-CFG-UNKNOWN-KEY", "diagnostics", "diag-unknown-config-key",
      "sites/diag-unknown-config-key/suntory.yaml", "config", "unknown config key", "APPROVED", "SP-12", "D-01")
    F("FX-CFG-BAD-YAML", "diagnostics", "diag-bad-yaml",
      "sites/diag-bad-yaml/suntory.yaml", "config", "malformed YAML", "APPROVED", "SP-12", "D-11")
    F("FX-CFG-DEPRECATED-KEY", "diagnostics", "diag-deprecated-key",
      "sites/diag-deprecated-key/suntory.yaml", "config", "known deprecated key", "APPROVED", "SP-12", "D-03")
    F("FX-CFG-SECRET-LITERAL", "diagnostics", "diag-secret-literal",
      "sites/diag-secret-literal/suntory.yaml", "config", "secret-looking literal", "APPROVED", "SP-10,SP-12", "D-12")
    F("FX-CFG-MISSING-ROOT", "diagnostics", "diag-missing-root",
      "sites/diag-missing-root", "site-tree", "missing required content root", "APPROVED", "SP-02,SP-12", "D-04")
    F("FX-CFG-EMPTY-ROOT", "diagnostics", "diag-empty-root",
      "sites/diag-empty-root", "site-tree", "existing empty content root", "APPROVED", "SP-02,SP-12", "D-05")
    F("FX-CFG-DUP-LOCALE", "diagnostics", "diag-duplicate-locale",
      "sites/diag-duplicate-locale/suntory.yaml", "config", "duplicate locale", "APPROVED", "SP-03,SP-12", "D-10")
    F("FX-CFG-UPPER-LOCALE", "diagnostics", "diag-uppercase-locale",
      "sites/diag-uppercase-locale/suntory.yaml", "config", "uppercase locale code", "APPROVED", "SP-03,SP-12", "D-10")
    F("FX-CFG-MISSING-SCHEMA", "diagnostics", "diag-missing-schema",
      "sites/diag-missing-schema", "site-tree", "schema absent before validate", "APPROVED", "SP-12", "D-13")
    F("FX-CFG-UNREADABLE", "diagnostics", "diag-unreadable",
      "sites/diag-unreadable", "site-tree", "unreadable required input", "APPROVED", "SP-12", "provisioned")
    F("FX-CFG-BAD-ARGS", "diagnostics", "diag-bad-cli-args",
      "sites/diag-bad-cli-args", "site-tree", "illegal CLI arguments", "APPROVED", "SP-12", "exit 64")
    F("FX-CFG-SYMLINK-CONTENT", "diagnostics", "diag-symlink-content",
      "sites/diag-symlink-content", "site-tree", "symlinked content entry", "APPROVED", "SP-02,SP-12", "rejected")

    F("FX-SECRET-SYNTHETIC", "secret", "legacy-protected",
      "sites/legacy-protected", "site-tree", "synthetic secrets only", "APPROVED", "SP-10,SP-12", "")
    F("FX-SENTINEL-SURFACES", "sentinel", "single-en",
      "sites/single-en/content/posts/hello-world.md", "content-entry",
      "surface-specific positive sentinels", "APPROVED", "SP-05,SP-06,SP-10", "")
    F("FX-SENTINEL-NEGATIVE", "sentinel", "legacy-protected",
      "sites/legacy-protected", "site-tree", "protected leak sentinels", "APPROVED", "SP-10", "")

    F("FX-UPGRADE-USER-DATA", "upgrade", "upgrade", "sites/upgrade", "site-tree",
      "user content/config/public/src hash invariance", "APPROVED", "SP-08", "")
    F("FX-UPGRADE-REMOVED-KEY", "upgrade", "upgrade", "sites/upgrade/suntory.yaml", "config",
      "removed config key migration diagnostic", "APPROVED", "SP-08,SP-12", "")
    F("FX-UPGRADE-ROLLBACK", "upgrade", "upgrade", "sites/upgrade", "site-tree",
      "rollback rebuild and manifest-only change", "APPROVED", "SP-08", "")

    F("FX-AGENT-BASE", "agent", "agent-base", "sites/agent-base", "site-tree",
      "agent task base tree", "APPROVED", "SP-02,SP-12", "")
    for task in ("title", "locale", "feature", "menu", "config"):
        F(f"FX-AGENT-{task.upper()}", "agent", "agent-base", "sites/agent-base", "task",
          f"agent task: {task}", "CANDIDATE", "SP-02,SP-12", "expected diff in matrices/agent-tasks.tsv")

    F("FX-MATRIX-AGENT-TASKS", "matrix", "-", "matrices/agent-tasks.tsv", "matrix",
      "agent task definitions and expected minimal diffs", "APPROVED", "SP-02,SP-12", "")
    F("FX-MATRIX-SEARCH-QUERIES", "matrix", "-", "matrices/search-queries.tsv", "matrix",
      "CJK per-locale search queries and isolation assertions", "APPROVED", "SP-03", "")
    F("FX-MATRIX-SENTINELS", "matrix", "-", "matrices/surface-sentinels.tsv", "matrix",
      "surface-specific positive and negative leak sentinels", "APPROVED", "SP-10", "")
    F("FX-SCALE-300", "scale", "scale-300", "sites/scale-300", "site-tree",
      "300 posts, 50 ja, 10 images", "APPROVED", "SP-07-BASE,SP-11", "")
    for variant in ("a", "b", "c", "d"):
        F(f"FX-ROUTER-{variant.upper()}", "router", f"router-{variant}",
          f"sites/router-{variant}", "site-tree",
          f"router variant {variant.upper()} on identical content", "CANDIDATE", "SP-09",
          "ICR-OD-10 open")


# ---------------------------------------------------------------------------
# expected outcomes
# ---------------------------------------------------------------------------

def out(fixture: str, surface: str, expectation: str, detail: str,
        authority: str, status: str = "APPROVED", gates: str = "") -> None:
    OUTCOMES.append(
        dict(
            outcome_id=f"OUT-{len(OUTCOMES) + 1:04d}",
            fixture_id=fixture,
            surface=surface,
            expectation=expectation,
            detail=detail,
            authority_ref=authority,
            status=status,
            gates=gates,
        )
    )


def state_row(ref: str, default: str = "ABSENT", status: str = "APPROVED", **over) -> dict:
    row = {}
    for surface in SURFACES:
        exp = over.get(surface, default)
        row[surface] = (exp, f"{surface}: {exp.lower()}", ref, status)
    return row


def build_state_matrix() -> dict[str, dict]:
    public = state_row("AUTH-ICR-PUB-public", default="PRESENT",
                       logs_cache="ABSENT", npm_tarball="ABSENT")
    unlisted = state_row(
        "AUTH-ICR-PUB-public_unlisted", default="ABSENT",
        build="PRESENT", html="PRESENT", dev="PRESENT", og="PRESENT",
        index_exports="PRESENT", assets="PRESENT", deploy_cache="PRESENT",
    )
    noindex = state_row(
        "AUTH-ICR-PUB-public_noindex", default="ABSENT",
        build="PRESENT", html="PRESENT", dev="PRESENT", og="PRESENT",
        index_exports="PRESENT", assets="PRESENT", deploy_cache="PRESENT",
        taxonomy="CONFLICT",
    )
    noindex["taxonomy"] = (
        "CONFLICT",
        "Owner OD-03 excludes discovery surfaces; the frozen matrix still marks taxonomy YES",
        "AUTH-CONFLICT-NOINDEX-TAXONOMY",
        "CONFLICT",
    )
    private = state_row("AUTH-ICR-PUB-private", default="ABSENT", deploy_cache="PRUNE")
    draft = state_row("AUTH-ICR-PUB-draft", default="ABSENT", dev="DEV_ONLY", deploy_cache="PRUNE")
    scheduled = state_row("AUTH-ICR-PUB-scheduled", default="ABSENT", dev="DEV_ONLY", deploy_cache="PRUNE")
    expired = state_row("AUTH-ICR-PUB-expired", default="ABSENT", dev="DEV_ONLY", deploy_cache="PRUNE")
    expired["dev"] = ("DEV_ONLY", "OD-07 local dev preview for expired content", "AUTH-OD-C-OD07", "APPROVED")
    invalid = state_row("AUTH-ICR-PUB-invalid", default="ABSENT", build="ERROR", deploy_cache="ERROR")
    unknown = state_row("AUTH-ICR-PUB-unknown", default="ABSENT", build="ERROR", deploy_cache="ERROR")
    draft_protected = state_row(
        "AUTH-OD-E-LEGACY", default="ABSENT", build="ERROR", dev="ABSENT",
        deploy_cache="PRUNE", status="APPROVED",
    )
    future_unlisted = state_row(
        "AUTH-ICR-PUB-future_unlisted", default="ABSENT", dev="DEV_ONLY", deploy_cache="PRUNE"
    )
    noindex_protected = state_row(
        "AUTH-OD-E-LEGACY", default="ABSENT", build="ERROR", dev="ABSENT",
        deploy_cache="PRUNE", status="APPROVED",
    )
    private_draft = state_row(
        "AUTH-ICR-OD-16", default="ABSENT", dev="ABSENT", deploy_cache="PRUNE"
    )
    expired_protected = state_row(
        "AUTH-OD-E-LEGACY", default="ABSENT", build="ERROR", dev="ABSENT",
        deploy_cache="PRUNE", status="APPROVED",
    )
    return {
        "public": public,
        "public_unlisted": unlisted,
        "public_noindex": noindex,
        "private": private,
        "draft": draft,
        "scheduled": scheduled,
        "expired": expired,
        "invalid": invalid,
        "unknown": unknown,
        "draft_protected": draft_protected,
        "future_unlisted": future_unlisted,
        "noindex_protected": noindex_protected,
        "private_draft": private_draft,
        "expired_protected": expired_protected,
    }


def build_outcomes() -> None:
    matrix = build_state_matrix()
    state_map = {
        "FX-STATE-PUBLIC": ("public", "SP-02,SP-05,SP-06,SP-10"),
        "FX-STATE-UNLISTED": ("public_unlisted", "SP-05,SP-06,SP-10"),
        "FX-STATE-NOINDEX": ("public_noindex", "SP-05,SP-06,SP-10"),
        "FX-STATE-PRIVATE": ("private", "SP-10,SP-12"),
        "FX-STATE-DRAFT": ("draft", "SP-05,SP-10,SP-12"),
        "FX-STATE-SCHEDULED": ("scheduled", "SP-05,SP-10"),
        "FX-STATE-EXPIRED": ("expired", "SP-05,SP-07-BASE,SP-10"),
        "FX-STATE-INVALID": ("invalid", "SP-02,SP-12"),
        "FX-STATE-UNKNOWN": ("unknown", "SP-02,SP-12"),
        "FX-STATE-DRAFT-PROTECTED": ("draft_protected", "SP-10,SP-12"),
        "FX-STATE-FUTURE-UNLISTED": ("future_unlisted", "SP-05,SP-10"),
        "FX-STATE-NOINDEX-PROTECTED": ("noindex_protected", "SP-10,SP-12"),
        "FX-STATE-PRIVATE-DRAFT": ("private_draft", "SP-10,SP-12"),
        "FX-STATE-EXPIRED-PROTECTED": ("expired_protected", "SP-07-BASE,SP-10"),
        "FX-STATE-INVALID-COMBO": ("invalid", "SP-02,SP-12"),
        "FX-STATE-UNKNOWN-COMBO": ("unknown", "SP-02,SP-12"),
    }
    for fixture_id, (state, gates) in state_map.items():
        for surface in SURFACES:
            exp, detail, authority, status = matrix[state][surface]
            out(fixture_id, surface, exp, detail, authority, status, gates)
        if state == "public_noindex":
            out(fixture_id, "taxonomy", "ABSENT",
                "OD-C excludes noindex from discovery surfaces, including taxonomy listings",
                "AUTH-OD-C-OD03", "APPROVED", gates)

    # locale expectations
    out("FX-LANG-SINGLE", "build", "PRESENT",
        "single-language site builds without mandatory locale directories",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-LANG-SINGLE", "html", "PRESENT",
        "default locale unprefixed; no extra locale routes or JS",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-LANG-MULTI-PREFIX", "html", "PRESENT",
        "default en unprefixed; ja under /ja/",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-LANG-DEFAULT-JA", "html", "PRESENT",
        "configured default ja unprefixed; en under /en/; never hard-code en or zh",
        "AUTH-OD-B-7297747807", "APPROVED", "SP-03")
    out("FX-LANG-DEFAULT-JA", "sitemap", "PRESENT",
        "changing the configured default locale is a URL migration, not a silent redirect",
        "AUTH-OD-B-7297747807", "APPROVED", "SP-03,SP-04")
    out("FX-LANG-PARTIAL", "html", "PRESENT",
        "translation pair missing one side: no synthetic alternate page",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-LANG-PARTIAL", "sitemap", "ABSENT",
        "missing translation is 404 or approved opt-in; no fake hreflang",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-LANG-ORPHAN", "html", "PRESENT",
        "orphan translationKey produces no fake counterpart",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-LANG-CROSS-SLUG", "build", "PRESENT",
        "same slug in different locales is legal when pages are distinct",
        "AUTH-ICR-IDENTITY-cross_locale_same_slug", "APPROVED", "SP-03,SP-04")
    out("FX-LANG-BASE", "sitemap", "PRESENT",
        "every absolute URL includes /blog/",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-04,SP-05")
    out("FX-LANG-BASE", "rss", "PRESENT",
        "feed links are base-aware",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-05")
    out("FX-CFG-DUP-LOCALE", "build", "ERROR",
        "duplicate locale is fatal",
        "AUTH-ICR-DIAG-D-10", "APPROVED", "SP-03,SP-12")
    out("FX-CFG-UPPER-LOCALE", "build", "ERROR",
        "uppercase locale code is rejected",
        "AUTH-ICR-DIAG-D-10", "APPROVED", "SP-03,SP-12")

    # identity expectations
    out("FX-ID-DECLARED-STABLE", "build", "PRESENT",
        "declaredId is optional and stable across slug edits and file moves",
        "AUTH-ICR-IDENTITY-declaredId", "APPROVED", "SP-02,SP-04")
    out("FX-ID-SLUG-EDIT", "build", "STABLE",
        "slug edit changes URL only; storageId and translationId stay stable",
        "AUTH-ICR-IDENTITY-rename_slug", "APPROVED", "SP-04")
    out("FX-ID-FILE-MOVE", "build", "CHANGED",
        "path move without declaredId changes contentKey/storageId; explicit migration required",
        "AUTH-ICR-IDENTITY-rename_file", "APPROVED", "SP-04")
    out("FX-ID-DUP-DECLARED", "build", "ERROR",
        "duplicate declaredId is fatal and names both source paths",
        "AUTH-ICR-DIAG-D-08", "APPROVED", "SP-02,SP-04")
    out("FX-ID-DUP-SLUG", "build", "ERROR",
        "duplicate urlSlug in one locale is fatal and names both source paths",
        "AUTH-ICR-DIAG-D-08", "APPROVED", "SP-02,SP-04")
    out("FX-ID-RESERVED-SLUG", "build", "ERROR",
        "reserved route segment is rejected with the reserved list",
        "AUTH-ICR-DIAG-D-09", "APPROVED", "SP-02,SP-04")

    # taxonomy expectations
    out("FX-TAX-SHARED", "taxonomy", "PRESENT",
        "shared term slug ai with per-locale labels",
        "AUTH-ICR-OD-06", "APPROVED", "SP-04")
    out("FX-TAX-JA-ONLY", "taxonomy", "PRESENT",
        "ja-only term exists only in the ja taxonomy",
        "AUTH-ICR-OD-06", "APPROVED", "SP-04")
    out("FX-TAX-FREE", "taxonomy", "PRESENT",
        "unregistered free tag falls back to implicit term",
        "AUTH-ICR-OD-06", "APPROVED", "SP-04")
    out("FX-TAX-COLLISION", "build", "ERROR",
        "same-locale term slug collision is fatal and names both terms",
        "AUTH-ICR-OD-06", "APPROVED", "SP-04")
    out("FX-TAX-RESERVED", "build", "ERROR",
        "reserved term segment is rejected",
        "AUTH-ICR-DIAG-D-09", "APPROVED", "SP-04")
    out("FX-TAX-EMPTY", "taxonomy", "ABSENT",
        "empty term has no term page",
        "AUTH-ICR-OD-06", "APPROVED", "SP-04")
    out("FX-MARKDOWN-EXT", "html", "PRESENT",
        "callout, math and mermaid render or degrade deterministically in HTML",
        "AUTH-PROTOCOL-4.2", "APPROVED", "SP-05,SP-06")
    out("FX-MARKDOWN-EXT", "rss", "PRESENT",
        "feed degradation is deterministic and contains no raw container",
        "AUTH-PROTOCOL-4.2", "APPROVED", "SP-05,SP-06")
    out("FX-MARKDOWN-EXT", "mirror", "PRESENT",
        "mirror degradation is deterministic and contains no raw container",
        "AUTH-PROTOCOL-4.2", "APPROVED", "SP-05,SP-06")
    out("FX-CJK", "pagefind", "PRESENT",
        "CJK query returns only its own locale; zero cross-locale hits",
        "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-CJK", "sitemap", "PRESENT",
        "CJK URL/XML escaping and UTF-8 are valid",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-04,SP-05")
    out("FX-CJK-XML", "rss", "PRESENT",
        "script-like title is escaped; no injected markup",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-05")
    out("FX-CJK-XML", "atom", "PRESENT",
        "script-like title is escaped; no injected markup",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-05")

    # legacy expectations
    out("FX-LEGACY-ARTICLE", "build", "ERROR",
        "legacy encrypted article is rejected with actionable path diagnostics; no decrypt",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-02,SP-10,SP-12")
    out("FX-LEGACY-ARTICLE", "html", "ABSENT",
        "no public HTML artifact; source preserved",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-10")
    out("FX-LEGACY-ARTICLE", "llms_full", "ABSENT",
        "no protected plaintext or metadata in exports",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-06,SP-10")
    out("FX-LEGACY-GALLERY", "build", "WARN",
        "legacy gallery manifest/cover/metadata quarantined with actionable diagnostic",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-10")
    out("FX-LEGACY-GALLERY", "assets", "ABSENT",
        "gallery manifest, cover and originals never published",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-10")
    out("FX-LEGACY-ATTACHMENT", "assets", "ABSENT",
        "protected attachment bytes never published",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-10")
    out("FX-LEGACY-ATTACHMENT", "deploy_cache", "PRUNE",
        "protected artifact paths are pruned from deploy cache",
        "AUTH-ICR-PUB-private", "APPROVED", "SP-10")

    # attachment expectations
    out("FX-ATTACH-OK", "assets", "CANDIDATE_A",
        "ICR-OD-05 option A: build:done copy with strict containment",
        "AUTH-ICR-OD-05-OPEN", "CANDIDATE", "SP-02,SP-10")
    out("FX-ATTACH-OK", "assets", "CANDIDATE_B",
        "ICR-OD-05 option B: public/ only; bundle attachment not published",
        "AUTH-ICR-OD-05-OPEN", "CANDIDATE", "SP-02,SP-10")
    out("FX-ATTACH-OK", "assets", "CANDIDATE_C",
        "ICR-OD-05 option C: no attachments published",
        "AUTH-ICR-OD-05-OPEN", "CANDIDATE", "SP-02,SP-10")
    out("FX-ATTACH-OK", "build", "PRESENT",
        "containment is mandatory under every ICR-OD-05 option",
        "AUTH-PROTOCOL-6-SP-02", "APPROVED", "SP-02")
    for fixture in ("FX-ATTACH-TRAVERSAL", "FX-ATTACH-ABSOLUTE", "FX-ATTACH-ENCODED", "FX-ATTACH-SYMLINK-OUT"):
        out(fixture, "build", "ERROR",
            "path escape or escaping symlink is rejected; no copy outside content root",
            "AUTH-PROTOCOL-6-SP-02", "APPROVED", "SP-02,SP-10")
        out(fixture, "assets", "ABSENT",
            "no artifact outside the content root",
            "AUTH-PROTOCOL-6-SP-02", "APPROVED", "SP-02,SP-10")
    out("FX-ATTACH-SYMLINK-IN", "assets", "PRESENT",
        "allowed internal symlink resolves inside root and is not double-counted",
        "AUTH-PROTOCOL-6-SP-02", "APPROVED", "SP-02,SP-10")
    out("FX-ATTACH-ROOT-SYMLINK", "build", "INCOMPLETE",
        "root symlink is INCOMPLETE unless explicitly allowed after realpath containment",
        "AUTH-PROTOCOL-6-SP-02", "APPROVED", "SP-02,SP-10")
    out("FX-ATTACH-PROTECTED", "assets", "ABSENT",
        "legacy protected attachment never published under any option",
        "AUTH-OD-E-LEGACY", "APPROVED", "SP-10")

    # timezone expectations
    out("FX-TZ-BARE-DATE", "build", "PRESENT",
        "bare date 2026-11-01 is interpreted in Asia/Tokyo (2026-10-31T15:00:00Z)",
        "AUTH-ICR-OD-03", "APPROVED", "SP-05,SP-10")
    out("FX-TZ-EXPLICIT-INSTANT", "build", "PRESENT",
        "explicit timestamp 2026-11-01T00:00:00Z preserves the instant",
        "AUTH-ICR-OD-03", "APPROVED", "SP-05,SP-10")
    out("FX-TZ-EXPIRY-BOUNDARY", "html", "PRESENT",
        "expiresAt 2026-12-01 expires at local end-of-day 2026-12-01T15:00:00Z; build instant is earlier",
        "AUTH-ICR-OD-03", "APPROVED", "SP-05,SP-10")
    out("FX-TZ-EXPIRY-EXPIRED", "html", "ABSENT",
        "expiresAt 2026-11-30 expires at local end-of-day 2026-11-30T15:00:00Z; build instant is later",
        "AUTH-ICR-OD-03", "APPROVED", "SP-05,SP-10")
    out("FX-TZ-EXPIRY-EXPIRED", "sitemap", "ABSENT",
        "expired entry is excluded from the sitemap",
        "AUTH-ICR-PUB-expired", "APPROVED", "SP-05,SP-10")

    # private preview expectations
    out("FX-PRIVATE-PREVIEW-DEFAULT", "dev", "ABSENT",
        "private preview is off by default",
        "AUTH-ICR-OD-16", "APPROVED", "SP-10,SP-12")
    out("FX-PRIVATE-PREVIEW-DEFAULT", "html", "ABSENT",
        "private content never reaches production",
        "AUTH-ICR-OD-16", "APPROVED", "SP-10,SP-12")
    out("FX-PRIVATE-PREVIEW-OPTIN", "dev", "PRESENT",
        "explicit local opt-in serves a local preview only",
        "AUTH-ICR-OD-16", "APPROVED", "SP-10,SP-12")
    out("FX-PRIVATE-PREVIEW-OPTIN", "html", "ABSENT",
        "production exclusion holds with the opt-in enabled",
        "AUTH-ICR-OD-16", "APPROVED", "SP-10,SP-12")

    # feed migration expectations
    out("FX-FEED-LEGACY-GUID", "rss", "STABLE",
        "legacy URL GUID input maps to urn:post:feed-legacy-guid with isPermaLink=false",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-LEGACY-GUID", "rss", "NOT_VERIFIED",
        "serializer-dependent legacy GUID migration behavior requires the candidate serializer",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")

    # content root, pages, optional/removed scope
    out("FX-CONTENT-ROOT-CUSTOM", "build", "PRESENT",
        "configured root site-content/ is honored; content/ is absent",
        "AUTH-ICR-OD-12", "APPROVED", "SP-02")
    out("FX-CONTENT-PAGE", "build", "PRESENT",
        "pages collection entry builds",
        "AUTH-ICR-OD-12", "APPROVED", "SP-02")
    out("FX-CONTENT-PAGE", "html", "PRESENT",
        "pages collection entry renders",
        "AUTH-ICR-OD-12", "APPROVED", "SP-02")
    out("FX-OPTIONAL-DEFAULT-OFF", "build", "PRESENT",
        "site builds with optional features disabled",
        "AUTH-P2-NEW-OD-04", "APPROVED", "SP-01,SP-10,SP-11")
    out("FX-OPTIONAL-DEFAULT-OFF", "html", "PRESENT",
        "retained public page still renders",
        "AUTH-P2-NEW-OD-04", "APPROVED", "SP-01,SP-10,SP-11")
    out("FX-OPTIONAL-DEFAULT-OFF", "assets", "ABSENT",
        "disabled features contribute no exclusive assets or scripts",
        "AUTH-P2-NEW-OD-04", "APPROVED", "SP-01,SP-10,SP-11")
    out("FX-OPTIONAL-DEFAULT-OFF", "logs_cache", "ABSENT",
        "disabled features leave no feature artifact in logs or cache",
        "AUTH-P2-NEW-OD-04", "APPROVED", "SP-01,SP-10,SP-11")
    out("FX-OPTIONAL-DEFAULT-OFF", "pagefind", "PRESENT",
        "search index remains for retained public content",
        "AUTH-P2-NEW-OD-04", "APPROVED", "SP-01,SP-10,SP-11")
    out("FX-OPTIONAL-DEFAULT-OFF", "routes", "NOT_VERIFIED",
        "zero external requests requires runtime observation",
        "AUTH-P2-NEW-OD-04", "APPROVED", "SP-01,SP-10,SP-11")
    out("FX-REMOVE-ABSENCE", "build", "PRESENT",
        "site builds after removed-feature configuration",
        "AUTH-OWNER-D-03", "APPROVED", "SP-01,SP-10")
    out("FX-REMOVE-ABSENCE", "html", "PRESENT",
        "retained public content still renders",
        "AUTH-OWNER-D-03", "APPROVED", "SP-01,SP-10")
    out("FX-REMOVE-ABSENCE", "routes", "ABSENT",
        "no /gallery/, /music/, /api/dynamic.json or /vndb/ route exists",
        "AUTH-OWNER-D-03", "APPROVED", "SP-01,SP-10")
    out("FX-REMOVE-ABSENCE", "assets", "ABSENT",
        "no removed-feature runtime, model or asset is published",
        "AUTH-OWNER-D-03", "APPROVED", "SP-01,SP-10")
    out("FX-ROBOTS-BASE", "robots", "PRESENT",
        "robots.txt is base-aware and allows /_astro/ render assets",
        "AUTH-OD-C-OD03", "APPROVED", "SP-05")

    # base expectations
    out("FX-BASE-URLS", "html", "PRESENT",
        "canonical, hreflang, OG and links are /blog/-prefixed",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-04,SP-05")
    out("FX-BASE-URLS", "sitemap", "PRESENT",
        "no base-less or query URL appears in the sitemap",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-05")
    out("FX-BASE-URLS", "logs_cache", "ABSENT",
        "no base-less URL is cached as a public artifact",
        "AUTH-ICR-PUB-public", "APPROVED", "SP-05")

    # feed expectations
    out("FX-FEED-STABLE-ID", "rss", "STABLE",
        "RSS item GUID is urn:post:<declaredId> with isPermaLink=false",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-STABLE-ID", "atom", "STABLE",
        "Atom entry id is the same stable identity",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-STABLE-ID", "rss", "PRESENT",
        "locale variants have distinct stable entry IDs; same translation group is not one item",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-FALLBACK-ID", "rss", "STABLE",
        "no declaredId: deterministic contentKey fallback identity",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-RENAME", "rss", "STABLE",
        "declaredId keeps identity across slug rename; link changes",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-MOVE", "rss", "CHANGED",
        "path move without declaredId changes identity; migration must be explicit, not silent",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-FEED-COLLISION", "build", "ERROR",
        "per-locale stable feed ID collision is detected and fatal",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")

    # transition expectations
    for fixture in ("FX-TRANS-V1", "FX-TRANS-V2", "FX-TRANS-V3"):
        out(fixture, "build", "PRESENT",
            "each transition snapshot builds on its own",
            "AUTH-PROTOCOL-4.2", "APPROVED", "SP-07-BASE")
        out(fixture, "deploy_cache", "PRUNE",
            "artifacts removed by rename/delete/unpublish are pruned from every surface",
            "AUTH-ICR-PUB-deleted_renamed", "APPROVED", "SP-07-BASE,SP-10")
    out("FX-TRANS-V2", "rss", "STABLE",
        "alpha keeps its declaredId feed identity after slug rename",
        "AUTH-OD-C-ICR-OD-09", "APPROVED", "SP-05")
    out("FX-TRANS-V3", "sitemap", "ABSENT",
        "gamma and delta are pruned; beta is noindex-excluded",
        "AUTH-ICR-PUB-deleted_renamed", "APPROVED", "SP-05,SP-07-BASE")

    # determinism expectations
    out("FX-DETERMINISM", "build", "STABLE",
        "repeated builds are byte-identical for public artifacts (L2)",
        "AUTH-PROTOCOL-6-SP-07", "APPROVED", "SP-07-BASE")
    out("FX-CACHE-CORRUPT", "build", "PRESENT",
        "corrupt cache fails closed or rebuilds cold; never serves stale as PASS",
        "AUTH-PROTOCOL-6-SP-07", "APPROVED", "SP-07-BASE")
    out("FX-INCREMENTAL-DEFAULT", "build", "CANDIDATE_A",
        "ICR-OD-08 option A: incremental default off; --force removed",
        "AUTH-ICR-OD-08-OPEN", "CANDIDATE", "SP-07-BASE")
    out("FX-INCREMENTAL-DEFAULT", "build", "CANDIDATE_B",
        "ICR-OD-08 option B: enable incremental now after determinism fixes",
        "AUTH-ICR-OD-08-OPEN", "CANDIDATE", "SP-07-BASE")

    # diagnostics expectations
    diag = {
        "FX-CFG-UNKNOWN-KEY": ("ERROR", "unknown config key names file, key path and expected keys", "AUTH-ICR-DIAG-D-01"),
        "FX-CFG-BAD-YAML": ("ERROR", "malformed YAML reports location; no partial config", "AUTH-ICR-DIAG-D-11"),
        "FX-CFG-DEPRECATED-KEY": ("WARN", "known deprecated key warns with replacement and build succeeds", "AUTH-ICR-DIAG-D-03"),
        "FX-CFG-SECRET-LITERAL": ("ERROR", "secret-looking value is rejected/redacted and never echoed", "AUTH-ICR-DIAG-D-12"),
        "FX-CFG-MISSING-ROOT": ("ERROR", "missing root fails; validator exit 2", "AUTH-ICR-DIAG-D-04"),
        "FX-CFG-EMPTY-ROOT": ("WARN", "existing empty root warns and builds", "AUTH-ICR-DIAG-D-05"),
        "FX-CFG-MISSING-SCHEMA": ("ERROR", "validator says run astro sync; exit 2", "AUTH-ICR-DIAG-D-13"),
        "FX-CFG-UNREADABLE": ("ERROR", "unreadable input is FAIL/INCOMPLETE, never absent", "AUTH-PROTOCOL-6-SP-12"),
        "FX-CFG-BAD-ARGS": ("ERROR", "illegal CLI arguments exit 64", "AUTH-PROTOCOL-6-SP-12"),
        "FX-CFG-SYMLINK-CONTENT": ("ERROR", "symlinked content entry is rejected", "AUTH-PROTOCOL-6-SP-02"),
    }
    for fixture, (exp, detail, authority) in diag.items():
        out(fixture, "build", exp, detail, authority, "APPROVED", "SP-12")
        out(fixture, "logs_cache", "ABSENT",
            "diagnostic never echoes a secret value", "AUTH-ICR-DIAG-D-12", "APPROVED", "SP-12")

    # secret and sentinel expectations
    for fixture in ("FX-SECRET-SYNTHETIC", "FX-SENTINEL-NEGATIVE"):
        for surface in ("html", "rss", "atom", "sitemap", "pagefind", "llms_txt",
                        "llms_full", "mirror", "og", "jsonld", "index_exports",
                        "assets", "logs_cache", "npm_tarball"):
            out(fixture, surface, "ABSENT",
                "synthetic protected sentinel must not appear on this surface",
                "AUTH-OD-E-LEGACY", "APPROVED", "SP-10")
    out("FX-SENTINEL-SURFACES", "html", "PRESENT",
        "positive HTML sentinel proves the surface was scanned",
        "AUTH-PROTOCOL-5.2", "APPROVED", "SP-10")
    for surface in ("rss", "atom", "sitemap", "pagefind", "llms_txt",
                    "llms_full", "mirror", "jsonld", "index_exports"):
        out("FX-SENTINEL-SURFACES", surface, "PRESENT",
            "positive surface sentinel proves coverage, not any-match",
            "AUTH-PROTOCOL-5.2", "APPROVED", "SP-10")
    out("FX-SENTINEL-SURFACES", "og", "NOT_VERIFIED",
        "OG text requires OCR; counted-not-scanned until an OCR gate exists",
        "AUTH-PROTOCOL-5.2", "APPROVED", "SP-10")

    # upgrade expectations
    out("FX-UPGRADE-USER-DATA", "build", "STABLE",
        "content, config, public and src hashes unchanged across C1 -> C2 -> C1",
        "AUTH-PROTOCOL-6-SP-08", "APPROVED", "SP-08")
    out("FX-UPGRADE-USER-DATA", "deploy_cache", "PRESENT",
        "only package manifest and lockfile change",
        "AUTH-PROTOCOL-6-SP-08", "APPROVED", "SP-08")
    out("FX-UPGRADE-REMOVED-KEY", "build", "ERROR",
        "removed config key fails with a migration message naming it",
        "AUTH-PROTOCOL-6-SP-08", "APPROVED", "SP-08,SP-12")
    out("FX-UPGRADE-ROLLBACK", "build", "PRESENT",
        "rollback to C1 rebuilds; downgrade never rewrites user config",
        "AUTH-PROTOCOL-6-SP-08", "APPROVED", "SP-08")

    # agent tasks
    for task in ("title", "locale", "feature", "menu", "config"):
        out(f"FX-AGENT-{task.upper()}", "build", "STABLE",
            "agent task yields a minimal deterministic diff with no secret echo",
            "AUTH-AGENT-TASKS-OPEN", "CANDIDATE", "SP-02,SP-12")

    # scale and router
    out("FX-MATRIX-AGENT-TASKS", "build", "PRESENT",
        "agent task matrix is present and consumed by SP-02/SP-12", "AUTH-PROTOCOL-4.3", "APPROVED", "SP-02,SP-12")
    out("FX-MATRIX-SEARCH-QUERIES", "pagefind", "PRESENT",
        "CJK query matrix is present and consumed by SP-03", "AUTH-ICR-OD-02", "APPROVED", "SP-03")
    out("FX-MATRIX-SENTINELS", "logs_cache", "ABSENT",
        "sentinel matrix is present and consumed by SP-10", "AUTH-PROTOCOL-5.2", "APPROVED", "SP-10")
    out("FX-SCALE-300", "build", "PRESENT",
        "300 posts build; timings and determinism recorded by SP-07-BASE",
        "AUTH-PROTOCOL-6-SP-07", "APPROVED", "SP-07-BASE,SP-11")
    for variant in ("A", "B", "C", "D"):
        out(f"FX-ROUTER-{variant}", "build", "CANDIDATE",
            f"router {variant} measured on identical content; no router approved",
            "AUTH-ICR-OD-10-OPEN", "CANDIDATE", "SP-09")


# ---------------------------------------------------------------------------
# gate coverage
# ---------------------------------------------------------------------------

SITE_CONTAINERS = {
    "SP-01": ["SITE-SINGLE-EN", "SITE-MULTI-EN-JA", "SITE-UPGRADE"],
    "SP-08": ["SITE-UPGRADE"],
    "SP-09": ["SITE-MULTI-EN-JA"],
    "SP-11": ["SITE-MULTI-EN-JA", "SITE-SCALE-300"],
}


def classify_outcome(outcome: dict) -> str:
    if outcome["status"] == "CANDIDATE" or outcome["expectation"].startswith("CANDIDATE"):
        return "CANDIDATE_PROBE"
    if outcome["status"] == "CONFLICT" or outcome["expectation"] == "CONFLICT":
        return "CONFLICT_HISTORY"
    if outcome["expectation"] == "NOT_VERIFIED":
        return "NOT_VERIFIED"
    return "BINDING_ACCEPTANCE"


def build_gate_outcome_coverage() -> list[dict]:
    rows = []
    for outcome in OUTCOMES:
        classification = classify_outcome(outcome)
        for gate in outcome["gates"].split(","):
            if not gate:
                continue
            rows.append({
                "gate": gate,
                "fixture_id": outcome["fixture_id"],
                "outcome_id": outcome["outcome_id"],
                "classification": classification,
                "expectation": outcome["expectation"],
                "status": outcome["status"],
            })
    return sorted(rows, key=lambda r: (r["gate"], r["fixture_id"], r["outcome_id"]))


def build_site_expansion() -> list[dict]:
    coverage = build_gate_outcome_coverage()
    rows = []
    for gate, sites in SITE_CONTAINERS.items():
        derived = {r["fixture_id"] for r in coverage if r["gate"] == gate}
        for site_id in sites:
            site = next(f for f in FIXTURES if f["fixture_id"] == site_id)
            prefix = site["path"].rstrip("/") + "/"
            for fixture in FIXTURES:
                if (fixture["fixture_id"] in derived
                        and (fixture["path"] == site["path"]
                             or fixture["path"].startswith(prefix))):
                    rows.append({
                        "gate": gate,
                        "site_fixture": site_id,
                        "expanded_fixture": fixture["fixture_id"],
                    })
    return sorted(rows, key=lambda r: (r["gate"], r["site_fixture"], r["expanded_fixture"]))


def build_gate_coverage() -> list[dict]:
    coverage = build_gate_outcome_coverage()
    base = [
        ("Q-FIXTURE", "READY",
         "fixture tree frozen; no candidate, Q-PKG or Q-SP dependency; global prerequisite, never a substitute for SP gate coverage",
         "AUTH-SHARED-POC-Q-FIXTURE", "APPROVED"),
        ("Q-PKG", "MISSING",
         "Q-FIXTURE-local readiness: C1 is the general packed-consumer prerequisite; C2 is required only for SP-08; C3 is an independent AUTH-06 experiment",
         "AUTH-SHARED-POC-Q-PKG", "BLOCKED"),
        ("Q-SP", "MISSING",
         "Q-FIXTURE-local readiness: offline scanner qualification not executed; dirty-dist fixtures are Q-SP scope",
         "AUTH-ICR-OD-11", "BLOCKED"),
        ("SP-01", "INPUTS_READY", "single-en, multi-en-ja, upgrade trees; C1 required",
         "AUTH-SHARED-POC-SP-01", "APPROVED"),
        ("SP-02", "INPUTS_READY",
         "content, identity, attachments, legacy and diagnostics; C1 required; ICR-OD-05 final acceptance",
         "AUTH-SHARED-POC-SP-02", "APPROVED"),
        ("SP-03", "INPUTS_READY", "single, multi, default-ja, translation and CJK sets; C1 required",
         "AUTH-SHARED-POC-SP-03", "APPROVED"),
        ("SP-04", "INPUTS_READY", "taxonomy, alias, base, identity and transitions; C1 required",
         "AUTH-SHARED-POC-SP-04", "APPROVED"),
        ("SP-05", "INPUTS_READY",
         "states, base, multi-locale, timezone, robots and feed identity; C1 required",
         "AUTH-SHARED-POC-SP-05", "APPROVED"),
        ("SP-06", "INPUTS_READY", "states, locales, base and transitions; C1 required",
         "AUTH-SHARED-POC-SP-06", "APPROVED"),
        ("SP-07-BASE", "INPUTS_READY",
         "scale-300, transitions and determinism; C1 required; L2 byte determinism is the base gate",
         "AUTH-SHARED-POC-SP-07-BASE", "APPROVED"),
        ("SP-07-INCR", "INPUTS_READY",
         "independent experiment: starts after AUTH-05, SP-07-BASE accepted, Q-FIXTURE and C1; ICR-OD-08 governs final acceptance, not start",
         "AUTH-ICR-OD-08-OPEN", "CANDIDATE"),
        ("SP-08", "INPUTS_READY",
         "upgrade/rollback tree and removed-key diagnostic; C1+C2 required (C2 only here)",
         "AUTH-SHARED-POC-SP-08", "APPROVED"),
        ("SP-09", "INPUTS_READY",
         "retained navigation baseline runs on C1 and shared fixtures; C3 is an independent AUTH-06 comparison and never a minimum-PoC prerequisite",
         "AUTH-SHARED-POC-SP-09", "APPROVED"),
        ("SP-10", "INPUTS_READY",
         "legacy, sentinels, attachments and transitions; C1 and Q-SP required; OD-01 security acceptance",
         "AUTH-SHARED-POC-SP-10", "APPROVED"),
        ("SP-11", "INPUTS_READY",
         "full multi-locale set and scale set; C1 required; budgets are not fixtures",
         "AUTH-SHARED-POC-SP-11", "APPROVED"),
        ("SP-12", "INPUTS_READY",
         "config/schema diagnostics, invalid states and illegal CLI args; C1 required; Q-SP only for scanner assertions",
         "AUTH-SHARED-POC-SP-12", "APPROVED"),
    ]
    rows = []
    for gate, readiness, requirement, authority, status in base:
        if gate == "Q-FIXTURE":
            executable = [f for f in FIXTURES if f["executable"] == "YES"]
            required = sorted(f["fixture_id"] for f in executable if f["status"] != "CANDIDATE")
            optional = sorted(f["fixture_id"] for f in executable if f["status"] == "CANDIDATE")
            map_rows = [{"classification": classify_outcome(o)} for o in OUTCOMES]
        elif gate in {"Q-PKG", "Q-SP"}:
            required, optional, map_rows = [], [], []
        else:
            map_rows = [r for r in coverage if r["gate"] == gate]
            fixtures = {r["fixture_id"] for r in map_rows}
            required_set = {r["fixture_id"] for r in map_rows
                            if r["classification"] != "CANDIDATE_PROBE"}
            optional_set = fixtures - required_set
            required_set |= set(SITE_CONTAINERS.get(gate, []))
            required = sorted(required_set)
            optional = sorted(optional_set)
        rows.append({
            "gate": gate,
            "readiness": readiness,
            "requirement": requirement,
            "authority_ref": authority,
            "status": status,
            "binding_outcomes": sum(1 for r in map_rows if r["classification"] == "BINDING_ACCEPTANCE"),
            "candidate_outcomes": sum(1 for r in map_rows if r["classification"] == "CANDIDATE_PROBE"),
            "conflict_outcomes": sum(1 for r in map_rows if r["classification"] == "CONFLICT_HISTORY"),
            "not_verified_outcomes": sum(1 for r in map_rows if r["classification"] == "NOT_VERIFIED"),
            "required_fixtures": ",".join(required),
            "optional_fixtures": ",".join(optional),
            "site_containers": ",".join(SITE_CONTAINERS.get(gate, [])),
        })
    return rows


def build_scope_coverage() -> list[dict]:
    rows = [
        ("F-34", "article encryption", "REMOVE", "FX-LEGACY-ARTICLE", "ERROR", "COVERED",
         "legacy reject, no decrypt, no public artifact"),
        ("F-50", "gallery and encrypted album", "REMOVE", "FX-LEGACY-GALLERY", "ABSENT", "COVERED",
         "manifest, cover, originals quarantined"),
        ("F-48", "Memos/dynamic page", "REMOVE", "FX-REMOVE-ABSENCE", "ABSENT", "COVERED",
         "no dynamic route or runtime"),
        ("F-60", "sakura effect", "REMOVE", "FX-REMOVE-ABSENCE", "ABSENT", "COVERED",
         "no sakura asset or runtime"),
        ("F-61", "Live2D", "REMOVE", "FX-REMOVE-ABSENCE", "ABSENT", "COVERED",
         "no model or CDN request"),
        ("F-62", "Spine", "REMOVE", "FX-REMOVE-ABSENCE", "ABSENT", "COVERED",
         "no model request"),
        ("F-63", "music player", "REMOVE", "FX-REMOVE-ABSENCE", "ABSENT", "COVERED",
         "no player or Meting request"),
        ("F-70", "dynamic JSON API", "REMOVE", "FX-REMOVE-ABSENCE", "ABSENT", "COVERED",
         "no /api/dynamic.json"),
        ("F-44", "comments", "KEEP default provider none", "FX-OPTIONAL-DEFAULT-OFF", "ABSENT", "COVERED",
         "disabled state has no provider DOM or script; runtime NOT_VERIFIED"),
        ("F-57", "guestbook", "KEEP", "FX-CONTENT-PAGE", "PRESENT", "PARTIAL",
         "generic retained-page coverage; no dedicated guestbook route fixture"),
        ("F-55", "VNDB", "OPTIONAL default off", "FX-OPTIONAL-DEFAULT-OFF", "ABSENT", "COVERED",
         "default-off two-state acceptance; runtime NOT_VERIFIED"),
        ("F-71", "analytics", "OPTIONAL default off", "FX-OPTIONAL-DEFAULT-OFF", "ABSENT", "COVERED",
         "no analytics script when disabled; runtime NOT_VERIFIED"),
        ("F-67", "RSS/Atom", "KEEP", "FX-FEED-STABLE-ID", "PRESENT", "COVERED",
         "per-locale feed identity and transitions"),
        ("F-68", "sitemap and robots", "KEEP", "FX-ROBOTS-BASE", "PRESENT", "COVERED",
         "base-aware robots and sitemap exclusions"),
        ("F-69", "llms.txt/full/mirror", "KEEP", "FX-STATE-PUBLIC", "PRESENT", "COVERED",
         "per-locale export surfaces"),
        ("F-82", "allPostMeta", "KEEP derived view", "FX-STATE-PUBLIC", "PRESENT", "COVERED",
         "index export projection"),
        ("F-22", "advertisement", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "UI feature; Q-FIXTURE scope is freeze/absence, not widget rendering"),
        ("F-23", "background wallpaper", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "shared visual surface; removal regression is not a fixture input"),
        ("F-39", "mermaid", "KEEP", "FX-MARKDOWN-EXT", "PRESENT", "COVERED",
         "markdown extension degradation"),
        ("F-40", "PlantUML", "OPTIONAL", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "local renderer cost is TRIM-TODO-01, not a fixture"),
        ("F-41", "KaTeX", "KEEP", "FX-MARKDOWN-EXT", "PRESENT", "COVERED",
         "math degradation"),
        ("F-49", "friends page", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "page-specific UI; generic page fixture only"),
        ("F-51", "projects page", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "page-specific UI; generic page fixture only"),
        ("F-53", "Bilibili", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "external integration; network behavior NOT_VERIFIED"),
        ("F-54", "Bangumi", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "external integration; network behavior NOT_VERIFIED"),
        ("F-56", "MyAnimeList", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "external integration; secret boundary covered generically"),
        ("F-65", "image lightbox", "KEEP", "", "", "OUT_OF_Q_FIXTURE_SCOPE",
         "UI behavior; not a content fixture"),
        ("F-25", "waves/gradient/banner text", "OPTIONAL", "FX-REMOVE-ABSENCE", "PRESENT", "PARTIAL",
         "frozen decision is OPTIONAL; F-60 removal must not delete shared waves/gradient/homeText; no dedicated regression fixture"),
        ("F-66", "onload/scroll animation", "OPTIONAL", "FX-REMOVE-ABSENCE", "PRESENT", "PARTIAL",
         "shared transition.css/onload animation and reduced-motion rules must survive F-60 removal; no dedicated regression fixture"),
    ]
    return [
        dict(feature_id=f, feature=n, decision=d, fixture_id=fi, expectation=e,
             status=s, notes=no)
        for f, n, d, fi, e, s, no in rows
    ]


# ---------------------------------------------------------------------------
# execution-input contract (metadata only; frozen outcomes unchanged)
# ---------------------------------------------------------------------------

EXECUTION_INPUTS = [
    ("SP-02", "FX-CFG-UNKNOWN-KEY", "MANDATORY_EXECUTION_INPUT",
     "run the unknown-key negative input and record exit code and diagnostic fields",
     "AUTH-PROTOCOL-6-SP-02", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-02", "REQUIRED"),
    ("SP-02", "FX-CFG-BAD-YAML", "MANDATORY_EXECUTION_INPUT",
     "run the malformed-YAML negative input and record exit code and diagnostic fields",
     "AUTH-PROTOCOL-6-SP-02", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-02", "REQUIRED"),
    ("SP-02", "FX-CFG-MISSING-ROOT", "MANDATORY_EXECUTION_INPUT",
     "run the missing-root negative input and record exit code and diagnostic fields",
     "AUTH-PROTOCOL-6-SP-02", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-02", "REQUIRED"),
    ("SP-02", "FX-CFG-EMPTY-ROOT", "MANDATORY_EXECUTION_INPUT",
     "run the empty-root positive input and record warning and build result",
     "AUTH-PROTOCOL-6-SP-02", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-02", "REQUIRED"),
    ("SP-04", "FX-TRANS-V1", "MANDATORY_EXECUTION_INPUT",
     "build v1 and record route inventory and identity continuity",
     "AUTH-SHARED-POC-SP-04", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-04", "REQUIRED"),
    ("SP-04", "FX-TRANS-V2", "MANDATORY_EXECUTION_INPUT",
     "build v2 and record rename/unlist/delete continuity",
     "AUTH-SHARED-POC-SP-04", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-04", "REQUIRED"),
    ("SP-04", "FX-TRANS-V3", "MANDATORY_EXECUTION_INPUT",
     "build v3 and record delete/noindex/private continuity",
     "AUTH-SHARED-POC-SP-04", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-04", "REQUIRED"),
    ("SP-06", "FX-LANG-MULTI-PREFIX", "MANDATORY_EXECUTION_INPUT",
     "build every configured locale and record per-locale export surfaces",
     "AUTH-SHARED-POC-SP-06", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-06", "REQUIRED"),
    ("SP-06", "FX-BASE-URLS", "MANDATORY_EXECUTION_INPUT",
     "record base-aware canonical, feed, sitemap and mirror links",
     "AUTH-SHARED-POC-SP-06", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-06", "REQUIRED"),
    ("SP-06", "FX-TRANS-V1", "MANDATORY_EXECUTION_INPUT",
     "record v1 export membership",
     "AUTH-SHARED-POC-SP-06", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-06", "REQUIRED"),
    ("SP-06", "FX-TRANS-V2", "MANDATORY_EXECUTION_INPUT",
     "record v2 export membership after rename/unlist",
     "AUTH-SHARED-POC-SP-06", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-06", "REQUIRED"),
    ("SP-06", "FX-TRANS-V3", "MANDATORY_EXECUTION_INPUT",
     "record v3 export membership after delete/noindex/private",
     "AUTH-SHARED-POC-SP-06", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-06", "REQUIRED"),
    ("SP-07-INCR", "FX-SCALE-300", "MANDATORY_EXECUTION_INPUT",
     "run the independent incremental experiment on the scale set after AUTH-05 and SP-07-BASE acceptance",
     "AUTH-PROTOCOL-6-SP-07", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-07", "REQUIRED"),
    ("SP-07-INCR", "FX-TRANS-V1", "MANDATORY_EXECUTION_INPUT",
     "record transition pruning under incremental execution",
     "AUTH-PROTOCOL-6-SP-07", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-07", "REQUIRED"),
    ("SP-07-INCR", "FX-TRANS-V2", "MANDATORY_EXECUTION_INPUT",
     "record rename/unlist invalidation under incremental execution",
     "AUTH-PROTOCOL-6-SP-07", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-07", "REQUIRED"),
    ("SP-07-INCR", "FX-TRANS-V3", "MANDATORY_EXECUTION_INPUT",
     "record delete/noindex/private invalidation under incremental execution",
     "AUTH-PROTOCOL-6-SP-07", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-07", "REQUIRED"),
    ("SP-07-INCR", "FX-DETERMINISM", "MANDATORY_EXECUTION_INPUT",
     "record L1/L2/L3 determinism and stale cleanup; ICR-OD-08 final acceptance remains open",
     "AUTH-PROTOCOL-6-SP-07", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-07", "REQUIRED"),
    ("SP-07-INCR", "FX-INCREMENTAL-DEFAULT", "CANDIDATE_PROBE_HANDOFF",
     "record candidate nine-class invalidation probe; not approval of ICR-OD-08",
     "AUTH-ICR-OD-08-OPEN", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-07", "HANDOFF"),
    ("SP-09", "FX-STATE-PUBLIC", "RETAINED_NAVIGATION_ACCEPTANCE",
     "8-cycle navigation, back/forward, scroll restore, theme persist, focus, reduced motion and no-JS on the C1 retained-navigation baseline",
     "AUTH-SHARED-POC-SP-09", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-09", "REQUIRED"),
    ("SP-09", "FX-LANG-MULTI-PREFIX", "RETAINED_NAVIGATION_ACCEPTANCE",
     "language switch, html lang/dir and cross-locale isolation on the C1 retained-navigation baseline",
     "AUTH-SHARED-POC-SP-09", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-09", "REQUIRED"),
    ("SP-09", "SITE-MULTI-EN-JA", "MANDATORY_EXECUTION_INPUT",
     "consume the shared retained-navigation consumer scaffold; C1 required",
     "AUTH-SHARED-POC-SP-09", "gate-coverage@6a946077; shared-poc-protocol.md §6 SP-09", "REQUIRED"),
    ("SP-09", "FX-ROUTER-A", "CANDIDATE_PROBE_HANDOFF",
     "optional C3 router-A comparison handoff; never a minimum-PoC prerequisite; ICR-OD-10 remains open",
     "AUTH-ICR-OD-10-OPEN", "shared-poc-protocol.md §6 SP-09", "HANDOFF"),
    ("SP-09", "FX-ROUTER-B", "CANDIDATE_PROBE_HANDOFF",
     "optional C3 router-B comparison handoff; never a minimum-PoC prerequisite; ICR-OD-10 remains open",
     "AUTH-ICR-OD-10-OPEN", "shared-poc-protocol.md §6 SP-09", "HANDOFF"),
    ("SP-09", "FX-ROUTER-C", "CANDIDATE_PROBE_HANDOFF",
     "optional C3 router-C comparison handoff; never a minimum-PoC prerequisite; ICR-OD-10 remains open",
     "AUTH-ICR-OD-10-OPEN", "shared-poc-protocol.md §6 SP-09", "HANDOFF"),
    ("SP-09", "FX-ROUTER-D", "CANDIDATE_PROBE_HANDOFF",
     "optional C3 router-D comparison handoff; never a minimum-PoC prerequisite; ICR-OD-10 remains open",
     "AUTH-ICR-OD-10-OPEN", "shared-poc-protocol.md §6 SP-09", "HANDOFF"),
]


def build_execution_input_contract() -> list[dict]:
    rows = []
    for i, (gate, fixture, input_class, requirement, authority, source, status) in enumerate(
            EXECUTION_INPUTS, start=1):
        rows.append({
            "contract_id": f"EXE-{i:03d}",
            "gate": gate,
            "fixture_id": fixture,
            "input_class": input_class,
            "requirement": requirement,
            "acceptance_plan": requirement,
            "authority_ref": authority,
            "source": source,
            "status": status,
        })
    return rows


# ---------------------------------------------------------------------------
# provenance and fixture matrices
# ---------------------------------------------------------------------------

def build_provenance() -> list[dict]:
    rows = [
        ("synthetic-input", "ALL", "fixtures/", "YES",
         "generated site content, config and assets; no real user content", "NO"),
        ("synthetic-secret", "POC_SECRET_*", "sites/legacy-protected, sites/attach-protected, sites/diag-secret-literal",
         "YES", "synthetic secret-shaped strings; never valid credentials", "NO"),
        ("synthetic-sentinel-positive", "POC_SENTINEL_POS_*", "sites/single-en, sites/multi-en-ja",
         "YES", "surface coverage markers; must appear on their surface", "NO"),
        ("synthetic-sentinel-negative", "POC_SENTINEL_NEG_*", "sites/legacy-protected, sites/attach-protected",
         "YES", "protected leak markers; must not appear on public surfaces", "NO"),
        ("synthetic-asset", "SVG/PDF", "fixtures/sites/*",
         "YES", "deterministic synthetic image and PDF bytes", "NO"),
        ("synthetic-ciphertext", "base64", "sites/legacy-protected, sites/router-*",
         "YES", "deterministic non-plaintext blob; no decryption key exists", "NO"),
        ("fixture-metadata", "fixture.json", "fixtures/sites/*",
         "YES", "build instant, locale and profile metadata", "NO"),
        ("authority-copy", "issue comments", "authority/owner-comments/",
         "NO", "read-only copies of public Owner decision comments", "NO"),
        ("authority-copy", "TSV rows", "authority/authority-rows.tsv",
         "NO", "read-only extracted rows from frozen research commits", "NO"),
    ]
    return [
        dict(data_class=c, identifier=i, location=l, synthetic=s,
             description=d, real_data=r)
        for c, i, l, s, d, r in rows
    ]


def write_matrix_files() -> None:
    agent = [
        ("AGT-01", "change site title", "suntory.yaml", "site.title",
         "exactly one config line changed; no secret echo; deterministic"),
        ("AGT-02", "add a locale", "suntory.yaml, content/<new-locale>/",
         "site.locales", "new locale dir and config entry only; no rewrite of existing content"),
        ("AGT-03", "toggle a feature", "suntory.yaml", "features.<name>",
         "one boolean changed; disabled feature produces zero artifacts"),
        ("AGT-04", "adjust a menu", "content/data/menu.yaml", "items",
         "menu file only; no route or content rewrite"),
        ("AGT-05", "update a config key", "suntory.yaml", "site.*",
         "one key changed; validation deterministic; no secret echo"),
    ]
    lines = ["task_id\ttask\tallowed_paths\tkey\texpected_diff"]
    lines += ["\t".join(row) for row in agent]
    write_file(FIXTURE_DIR / "matrices" / "agent-tasks.tsv", "\n".join(lines) + "\n")

    queries = [
        ("Q-CJK-01", "ja", "人工知能", "ja only", "zero zh hits"),
        ("Q-CJK-02", "zh", "人工智能", "zh only", "zero ja hits"),
        ("Q-CJK-03", "ja", "AI", "ja content", "no cross-locale body copy"),
        ("Q-CJK-04", "zh", "机器学习", "zh only", "zero ja hits"),
    ]
    lines = ["query_id\tlocale\tquery\texpected_hits\tisolation"]
    lines += ["\t".join(row) for row in queries]
    write_file(FIXTURE_DIR / "matrices" / "search-queries.tsv", "\n".join(lines) + "\n")

    sentinels = [
        ("POC_SENTINEL_POS_HTML", "positive", "html", "public body"),
        ("POC_SENTINEL_POS_FEED", "positive", "rss/atom", "public description"),
        ("POC_SENTINEL_POS_SITEMAP", "positive", "sitemap", "public tag term URL"),
        ("POC_SENTINEL_POS_PAGEFIND", "positive", "pagefind", "public body"),
        ("POC_SENTINEL_POS_LLMS_TXT", "positive", "llms_txt", "public description"),
        ("POC_SENTINEL_POS_LLMS_FULL", "positive", "llms_full", "public body"),
        ("POC_SENTINEL_POS_MIRROR", "positive", "mirror", "public body"),
        ("POC_SENTINEL_POS_JSONLD", "positive", "jsonld", "public title"),
        ("POC_SENTINEL_POS_INDEX", "positive", "index_exports", "public description"),
        ("POC_SENTINEL_POS_OG", "positive", "og", "public title; OCR NOT_VERIFIED"),
        ("POC_SENTINEL_NEG_BODY", "negative", "all public surfaces", "legacy protected body"),
        ("POC_SENTINEL_NEG_DESCRIPTION", "negative", "all public surfaces", "legacy protected description"),
        ("POC_SENTINEL_NEG_TAG", "negative", "all public surfaces", "legacy protected tag"),
        ("POC_SENTINEL_NEG_HINT", "negative", "all public surfaces", "legacy password hint"),
        ("POC_SENTINEL_NEG_FILENAME", "negative", "all public surfaces", "legacy protected filename"),
        ("POC_SENTINEL_NEG_GALLERY_MANIFEST", "negative", "all public surfaces", "legacy gallery manifest"),
        ("POC_SENTINEL_NEG_GALLERY_COVER", "negative", "all public surfaces", "legacy gallery cover"),
        ("POC_SENTINEL_NEG_ATTACHMENT", "negative", "all public surfaces", "legacy protected asset"),
        ("POC_SENTINEL_NEG_CONFIG", "negative", "logs_cache", "secret-literal diagnostic"),
        ("POC_SENTINEL_NEG_LOG", "negative", "logs_cache", "legacy hint must not reach logs"),
    ]
    lines = ["sentinel\tpolarity\tsurface\tplacement"]
    lines += ["\t".join(row) for row in sentinels]
    write_file(FIXTURE_DIR / "matrices" / "surface-sentinels.tsv", "\n".join(lines) + "\n")


# ---------------------------------------------------------------------------
# authority extraction
# ---------------------------------------------------------------------------

AUTHORITY_REFS = [
    # fixture index and graph
    ("AUTH-P4E-FIXTURE-INDEX", "tsv", P4E,
     "docs/evidence/2026-11-30-scope-closeout-p4-e/final-authoritative-index.tsv", "SHARED_POC"),
    ("AUTH-P4E-EDGE-E010", "tsv", P4E,
     "docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv", "E010"),
    ("AUTH-P4E-EDGE-E023", "tsv", P4E,
     "docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv", "E023"),
    ("AUTH-P4E-EDGE-E102", "tsv", P4E,
     "docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv", "E102"),
    ("AUTH-P4E-EDGE-E138", "tsv", P4E,
     "docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv", "E138"),
    ("AUTH-P4E-EDGE-E144", "tsv", P4E,
     "docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv", "E144"),
    # shared PoC register
    ("AUTH-SHARED-POC-Q-FIXTURE", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "Q-FIXTURE"),
    ("AUTH-SHARED-POC-Q-PKG", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "Q-PKG"),
    ("AUTH-SHARED-POC-SP-01", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-01"),
    ("AUTH-SHARED-POC-SP-02", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-02"),
    ("AUTH-SHARED-POC-SP-03", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-03"),
    ("AUTH-SHARED-POC-SP-04", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-04"),
    ("AUTH-SHARED-POC-SP-05", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-05"),
    ("AUTH-SHARED-POC-SP-06", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-06"),
    ("AUTH-SHARED-POC-SP-07-BASE", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-07-BASE"),
    ("AUTH-SHARED-POC-SP-08", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-08"),
    ("AUTH-SHARED-POC-SP-09", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-09"),
    ("AUTH-SHARED-POC-SP-10", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-10"),
    ("AUTH-SHARED-POC-SP-11", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-11"),
    ("AUTH-SHARED-POC-SP-12", "tsv", P4B,
     "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", "SP-12"),
    # owner deltas and removed features
    ("AUTH-OWNER-D-03", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-03"),
    ("AUTH-OWNER-D-10", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-10"),
    ("AUTH-OWNER-D-12", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-12"),
    ("AUTH-OWNER-D-15", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-15"),
    ("AUTH-OWNER-D-16", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-16"),
    ("AUTH-OWNER-D-17", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-17"),
    ("AUTH-OWNER-D-18", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-18"),
    ("AUTH-OWNER-D-19", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-19"),
    ("AUTH-OWNER-D-20", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", "D-20"),
    ("AUTH-FEATURE-F34", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-34"),
    ("AUTH-FEATURE-F50", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-50"),
    ("AUTH-FEATURE-F60", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-60"),
    ("AUTH-FEATURE-F61", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-61"),
    ("AUTH-FEATURE-F62", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-62"),
    ("AUTH-FEATURE-F63", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-63"),
    ("AUTH-FEATURE-F70", "tsv", P4A,
     "docs/evidence/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", "F-70"),
]

ICR_REFS = [
    ("AUTH-ICR-PUB-public", "publication-eligibility-matrix.tsv", "public"),
    ("AUTH-ICR-PUB-public_unlisted", "publication-eligibility-matrix.tsv", "public_unlisted"),
    ("AUTH-ICR-PUB-public_noindex", "publication-eligibility-matrix.tsv", "public_noindex"),
    ("AUTH-ICR-PUB-private", "publication-eligibility-matrix.tsv", "private"),
    ("AUTH-ICR-PUB-draft", "publication-eligibility-matrix.tsv", "draft"),
    ("AUTH-ICR-PUB-scheduled", "publication-eligibility-matrix.tsv", "scheduled"),
    ("AUTH-ICR-PUB-expired", "publication-eligibility-matrix.tsv", "expired"),
    ("AUTH-ICR-PUB-invalid", "publication-eligibility-matrix.tsv", "invalid"),
    ("AUTH-ICR-PUB-unknown", "publication-eligibility-matrix.tsv", "unknown"),
    ("AUTH-ICR-PUB-future_unlisted", "publication-eligibility-matrix.tsv", "future_unlisted"),
    ("AUTH-ICR-PUB-deleted_renamed", "publication-eligibility-matrix.tsv", "deleted_renamed"),
    ("AUTH-ICR-IDENTITY-declaredId", "identity-model.tsv", "declaredId"),
    ("AUTH-ICR-IDENTITY-contentKey", "identity-model.tsv", "contentKey"),
    ("AUTH-ICR-IDENTITY-storageId", "identity-model.tsv", "storageId"),
    ("AUTH-ICR-IDENTITY-urlSlug", "identity-model.tsv", "urlSlug"),
    ("AUTH-ICR-IDENTITY-translationId", "identity-model.tsv", "translationId"),
    ("AUTH-ICR-IDENTITY-guid", "identity-model.tsv", "guid"),
    ("AUTH-ICR-IDENTITY-rename_slug", "identity-model.tsv", "rename_slug"),
    ("AUTH-ICR-IDENTITY-rename_file", "identity-model.tsv", "rename_file"),
    ("AUTH-ICR-IDENTITY-locale_collision", "identity-model.tsv", "locale_collision"),
    ("AUTH-ICR-IDENTITY-cross_locale_same_slug", "identity-model.tsv", "cross_locale_same_slug"),
    ("AUTH-ICR-DIAG-D-01", "schema-diagnostics-contract.tsv", "D-01"),
    ("AUTH-ICR-DIAG-D-02", "schema-diagnostics-contract.tsv", "D-02"),
    ("AUTH-ICR-DIAG-D-03", "schema-diagnostics-contract.tsv", "D-03"),
    ("AUTH-ICR-DIAG-D-04", "schema-diagnostics-contract.tsv", "D-04"),
    ("AUTH-ICR-DIAG-D-05", "schema-diagnostics-contract.tsv", "D-05"),
    ("AUTH-ICR-DIAG-D-06", "schema-diagnostics-contract.tsv", "D-06"),
    ("AUTH-ICR-DIAG-D-07", "schema-diagnostics-contract.tsv", "D-07"),
    ("AUTH-ICR-DIAG-D-08", "schema-diagnostics-contract.tsv", "D-08"),
    ("AUTH-ICR-DIAG-D-09", "schema-diagnostics-contract.tsv", "D-09"),
    ("AUTH-ICR-DIAG-D-10", "schema-diagnostics-contract.tsv", "D-10"),
    ("AUTH-ICR-DIAG-D-11", "schema-diagnostics-contract.tsv", "D-11"),
    ("AUTH-ICR-DIAG-D-12", "schema-diagnostics-contract.tsv", "D-12"),
    ("AUTH-ICR-DIAG-D-13", "schema-diagnostics-contract.tsv", "D-13"),
    ("AUTH-ICR-DIAG-D-14", "schema-diagnostics-contract.tsv", "D-14"),
    ("AUTH-ICR-DIAG-D-15", "schema-diagnostics-contract.tsv", "D-15"),
    ("AUTH-ICR-OD-02", "integrated-decision-register.tsv", "ICR-OD-02"),
    ("AUTH-ICR-OD-03", "integrated-decision-register.tsv", "ICR-OD-03"),
    ("AUTH-ICR-OD-04", "integrated-decision-register.tsv", "ICR-OD-04"),
    ("AUTH-ICR-OD-05", "integrated-decision-register.tsv", "ICR-OD-05"),
    ("AUTH-ICR-OD-06", "integrated-decision-register.tsv", "ICR-OD-06"),
    ("AUTH-ICR-OD-07", "integrated-decision-register.tsv", "ICR-OD-07"),
    ("AUTH-ICR-OD-08", "integrated-decision-register.tsv", "ICR-OD-08"),
    ("AUTH-ICR-OD-09", "integrated-decision-register.tsv", "ICR-OD-09"),
    ("AUTH-ICR-OD-10", "integrated-decision-register.tsv", "ICR-OD-10"),
    ("AUTH-ICR-OD-11", "integrated-decision-register.tsv", "ICR-OD-11"),
    ("AUTH-ICR-OD-12", "integrated-decision-register.tsv", "ICR-OD-12"),
    ("AUTH-ICR-OD-13", "integrated-decision-register.tsv", "ICR-OD-13"),
    ("AUTH-ICR-OD-16", "integrated-decision-register.tsv", "ICR-OD-16"),
    ("AUTH-ICR-OD-17", "integrated-decision-register.tsv", "ICR-OD-17"),
]


def authority_row(ref_id: str, kind: str, commit: str, path: str, key: str) -> dict:
    if kind == "tsv":
        text = git_show(commit, path)
        for line in text.splitlines():
            if line.split("\t", 1)[0] == key:
                return {
                    "ref_id": ref_id,
                    "source_kind": "tsv",
                    "source_ref": commit,
                    "source_path": path,
                    "selector": key,
                    "row_sha256": sha256_text(line),
                    "excerpt": line.replace("\t", " | ")[:900],
                }
        raise SystemExit(f"authority row missing: {ref_id} {path}:{key}")
    raise SystemExit(f"unsupported authority kind: {kind}")


def owner_comment_row(ref_id: str, comment_id: str) -> dict:
    path = AUTHORITY_DIR / "owner-comments" / f"{comment_id}.md"
    text = path.read_text(encoding="utf-8")
    first = text.strip().splitlines()[0] if text.strip() else ""
    return {
        "ref_id": ref_id,
        "source_kind": "comment",
        "source_ref": f"https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-{comment_id}",
        "source_path": f"authority/owner-comments/{comment_id}.md",
        "selector": comment_id,
        "row_sha256": sha256_text(text),
        "excerpt": first[:900],
    }


def protocol_row(ref_id: str, heading: str) -> dict:
    path = "docs/evidence/2026-11-30-integrated-cross-review/shared-poc-protocol.md"
    text = git_show(ICR, path)
    lines = text.splitlines()
    start = None
    level = 0
    for i, line in enumerate(lines):
        if line.startswith("#") and heading in line:
            start = i
            level = len(line) - len(line.lstrip("#"))
            break
    if start is None:
        raise SystemExit(f"protocol heading missing: {heading}")
    end = len(lines)
    for j in range(start + 1, len(lines)):
        if lines[j].startswith("#"):
            this_level = len(lines[j]) - len(lines[j].lstrip("#"))
            if this_level <= level:
                end = j
                break
    section = "\n".join(lines[start:end])
    return {
        "ref_id": ref_id,
        "source_kind": "section",
        "source_ref": ICR,
        "source_path": path,
        "selector": heading,
        "row_sha256": sha256_text(section),
        "excerpt": lines[start][:900],
    }


def git_show(commit: str, path: str) -> str:
    proc = subprocess.run(
        ["git", "-C", str(ROOT), "show", f"{commit}:{path}"],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise SystemExit(
            f"cannot read authority object {commit}:{path}\n{proc.stderr.strip()}"
        )
    return proc.stdout


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def build_authority() -> list[dict]:
    rows: list[dict] = []
    for ref_id, kind, commit, path, key in AUTHORITY_REFS:
        rows.append(authority_row(ref_id, kind, commit, path, key))
    icr_dir = "docs/evidence/2026-11-30-integrated-cross-review"
    for ref_id, filename, key in ICR_REFS:
        rows.append(authority_row(ref_id, "tsv", ICR, f"{icr_dir}/{filename}", key))
    rows.append(protocol_row("AUTH-PROTOCOL-4.2", "4.2 Content fixtures"))
    rows.append(protocol_row("AUTH-PROTOCOL-4.3", "4.3 Taxonomy"))
    rows.append(protocol_row("AUTH-PROTOCOL-5.1", "5.1 Prerequisites"))
    rows.append(protocol_row("AUTH-PROTOCOL-5.2", "5.2 Scanner qualification"))
    rows.append(protocol_row("AUTH-PROTOCOL-6-SP-02", "SP-02 —"))
    rows.append(protocol_row("AUTH-PROTOCOL-6-SP-07", "SP-07 —"))
    rows.append(protocol_row("AUTH-PROTOCOL-6-SP-08", "SP-08 —"))
    rows.append(protocol_row("AUTH-PROTOCOL-6-SP-12", "SP-12 —"))
    rows.append(owner_comment_row("AUTH-OD-A-7297642050", "7297642050"))
    rows.append(owner_comment_row("AUTH-OD-A-SUP-7297679354", "7297679354"))
    rows.append(owner_comment_row("AUTH-OD-B-7297747807", "7297747807"))
    rows.append(owner_comment_row("AUTH-OD-C-OD03", "7298057393"))
    rows.append(owner_comment_row("AUTH-OD-C-ICR-OD-09", "7298057393"))
    rows.append(owner_comment_row("AUTH-OD-C-OD07", "7298057393"))
    rows.append(owner_comment_row("AUTH-OD-D-7298373514", "7298373514"))
    rows.append(owner_comment_row("AUTH-P2-NEW-OD-04", "7298373514"))
    rows.append(owner_comment_row("AUTH-OD-E-LEGACY", "7298788701"))
    rows.append(owner_comment_row("AUTH-OD-E-ICR-OD-11", "7298788701"))
    rows.append(owner_comment_row("AUTH-AUTH-7298974845", "7298974845"))
    rows.append({
        "ref_id": "AUTH-AGENT-TASKS-OPEN",
        "source_kind": "open-decision",
        "source_ref": "AUTH-PROTOCOL-4.3",
        "source_path": "authority/owner-comments/7298974845.md",
        "selector": "agent tasks",
        "row_sha256": sha256_text("agent task expectations are proposals, not product approval"),
        "excerpt": "Agent task minimal-diff expectations are candidate proposals.",
    })
    # explicit open-decision markers
    rows.append({
        "ref_id": "AUTH-ICR-OD-05-OPEN",
        "source_kind": "open-decision",
        "source_ref": "7298974845",
        "source_path": "authority/owner-comments/7298974845.md",
        "selector": "ICR-OD-05",
        "row_sha256": sha256_text("ICR-OD-05 OPEN pending candidate evidence"),
        "excerpt": "ICR-OD-05 remains OPEN pending candidate PoC evidence.",
    })
    rows.append({
        "ref_id": "AUTH-ICR-OD-08-OPEN",
        "source_kind": "open-decision",
        "source_ref": "7298974845",
        "source_path": "authority/owner-comments/7298974845.md",
        "selector": "ICR-OD-08",
        "row_sha256": sha256_text("ICR-OD-08 OPEN pending candidate evidence"),
        "excerpt": "ICR-OD-08 remains OPEN pending candidate PoC evidence.",
    })
    rows.append({
        "ref_id": "AUTH-ICR-OD-10-OPEN",
        "source_kind": "open-decision",
        "source_ref": "7298974845",
        "source_path": "authority/owner-comments/7298974845.md",
        "selector": "ICR-OD-10",
        "row_sha256": sha256_text("ICR-OD-10 OPEN pending candidate evidence"),
        "excerpt": "ICR-OD-10 remains OPEN pending candidate PoC evidence.",
    })
    rows.append({
        "ref_id": "AUTH-CONFLICT-NOINDEX-TAXONOMY",
        "source_kind": "conflict-marker",
        "source_ref": "7298057393",
        "source_path": "authority/owner-comments/7298057393.md",
        "selector": "OD-03 vs ICR matrix",
        "row_sha256": sha256_text("OD-03 noindex discovery exclusion vs frozen matrix taxonomy YES"),
        "excerpt": "OD-03 excludes noindex from discovery; frozen matrix still marks taxonomy YES.",
    })
    rows.append({
        "ref_id": "AUTH-PRODUCT-BASELINE",
        "source_kind": "commit",
        "source_ref": PRODUCT,
        "source_path": "",
        "selector": "product-baseline",
        "row_sha256": sha256_text(PRODUCT),
        "excerpt": "Pinned product baseline; fixtures do not infer expectations from implementation.",
    })
    for row in rows:
        ref = row["ref_id"]
        if ref.endswith("-OPEN") or ref in {
            "AUTH-ICR-OD-05", "AUTH-ICR-OD-08", "AUTH-ICR-OD-10",
        }:
            row["authority_status"] = "OPEN"
        elif ref == "AUTH-CONFLICT-NOINDEX-TAXONOMY":
            row["authority_status"] = "CONFLICT"
        elif ref == "AUTH-ICR-IDENTITY-guid":
            row["authority_status"] = "SUPERSEDED"
        elif ref == "AUTH-PRODUCT-BASELINE":
            row["authority_status"] = "CONTEXT"
        else:
            row["authority_status"] = "APPROVED"
    return rows


# ---------------------------------------------------------------------------
# output writers
# ---------------------------------------------------------------------------

def tsv(rows: list[dict], columns: list[str]) -> str:
    lines = ["\t".join(columns)]
    for row in rows:
        values = []
        for col in columns:
            value = str(row.get(col, ""))
            values.append(value.replace("\t", " ").replace("\n", " "))
        lines.append("\t".join(values))
    return "\n".join(lines) + "\n"


def tree_inventory(base: Path) -> list[tuple[str, str, int]]:
    entries: list[tuple[str, str, int]] = []
    for path in sorted(base.rglob("*")):
        rel = path.relative_to(base).as_posix()
        if path.is_symlink():
            link_type = "dir" if path.resolve().is_dir() else "file"
            entries.append((rel, "link:" + link_type + ":" + os.readlink(path), 0))
        elif path.is_file():
            entries.append((rel, sha256_file(path), path.stat().st_size))
    return entries


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def tree_digest(entries: list[tuple[str, str, int]]) -> str:
    digest = hashlib.sha256()
    for rel, value, size in entries:
        digest.update(f"{rel}\t{value}\t{size}\n".encode("utf-8"))
    return digest.hexdigest()


def symlink_rows() -> list[dict]:
    rows: list[dict] = []
    site_roots = {site.name: site.root for site in SITES}
    for path in sorted((OUT_FIXTURE_DIR / "sites").rglob("*")):
        if not path.is_symlink():
            continue
        rel = path.relative_to(OUT_FIXTURE_DIR).as_posix()
        parts = rel.split("/")
        site = parts[1] if len(parts) > 1 else ""
        target = os.readlink(path)
        resolved = path.resolve()
        site_dir = (OUT_FIXTURE_DIR / "sites" / site).resolve()
        content_dir = (site_dir / site_roots.get(site, "content")).resolve()
        link_type = "dir" if resolved.is_dir() else "file"
        rows.append({
            "path": rel,
            "link_type": link_type,
            "target": target,
            "site": site,
            "inside_site": "YES" if resolved.is_relative_to(site_dir) else "NO",
            "inside_content_root": "YES" if resolved.is_relative_to(content_dir) else "NO",
            "negative": "YES" if rel in NEGATIVE_SYMLINKS else "NO",
        })
    return rows


def write_all() -> None:
    global FIXTURE_DIR
    FIXTURE_DIR = OUT_FIXTURE_DIR
    if OUT_FIXTURE_DIR.exists():
        shutil.rmtree(OUT_FIXTURE_DIR)
    OUT_FIXTURE_DIR.mkdir(parents=True)

    for site in SITES:
        site.materialise(OUT_FIXTURE_DIR)

    write_matrix_files()
    contract = ROOT / "surface-contract.tsv"
    if contract.is_file() and OUT_ROOT.resolve() != ROOT.resolve():
        write_file(OUT_ROOT / "surface-contract.tsv", contract.read_text(encoding="utf-8"))

    write_file(OUT_ROOT / "fixture-manifest.tsv",
               tsv(FIXTURES, ["fixture_id", "family", "site", "path", "kind",
                              "scenario", "status", "gates", "notes", "executable"]))
    write_file(OUT_ROOT / "expected-outcomes.tsv",
               tsv(OUTCOMES, ["outcome_id", "fixture_id", "surface", "expectation",
                              "detail", "authority_ref", "status", "gates"]))
    write_file(OUT_ROOT / "gate-coverage.tsv",
               tsv(build_gate_coverage(), ["gate", "readiness", "requirement",
                                           "authority_ref", "status",
                                           "binding_outcomes", "candidate_outcomes",
                                           "conflict_outcomes", "not_verified_outcomes",
                                           "required_fixtures", "optional_fixtures",
                                           "site_containers"]))
    write_file(OUT_ROOT / "gate-outcome-coverage.tsv",
               tsv(build_gate_outcome_coverage(), ["gate", "fixture_id", "outcome_id",
                                                   "classification", "expectation", "status"]))
    write_file(OUT_ROOT / "site-expansion.tsv",
               tsv(build_site_expansion(), ["gate", "site_fixture", "expanded_fixture"]))
    write_file(OUT_ROOT / "execution-input-contract.tsv",
               tsv(build_execution_input_contract(), ["contract_id", "gate", "fixture_id",
                                                      "input_class", "requirement",
                                                      "acceptance_plan", "authority_ref",
                                                      "source", "status"]))
    write_file(OUT_ROOT / "provenance.tsv",
               tsv(build_provenance(), ["data_class", "identifier", "location",
                                        "synthetic", "description", "real_data"]))
    write_file(OUT_ROOT / "scope-coverage.tsv",
               tsv(build_scope_coverage(), ["feature_id", "feature", "decision",
                                            "fixture_id", "expectation", "status", "notes"]))
    authority_rows = build_authority()
    write_file(OUT_AUTHORITY_DIR / "authority-rows.tsv",
               tsv(authority_rows, ["ref_id", "source_kind", "source_ref",
                                    "source_path", "selector", "row_sha256",
                                    "excerpt", "authority_status"]))
    write_file(OUT_ROOT / "SYMLINKS.tsv",
               tsv(symlink_rows(), ["path", "link_type", "target", "site",
                                    "inside_site", "inside_content_root", "negative"]))

    entries = tree_inventory(OUT_FIXTURE_DIR)
    digest = tree_digest(entries)
    write_file(OUT_ROOT / "TREE-SHA256",
               f"{digest}  fixtures\nfiles: {sum(1 for _, v, _ in entries if not v.startswith('link:'))}\n"
               f"symlinks: {sum(1 for _, v, _ in entries if v.startswith('link:'))}\n")

    checksum_targets = [
        p for p in sorted(OUT_ROOT.rglob("*"))
        if p.is_file()
        and not p.is_symlink()
        and p.name not in {"SHA256SUMS", "validation.json", "validation.log",
                           "reproducibility.log", "FROZEN-BASELINE.json"}
        and "__pycache__" not in p.parts
    ]
    lines = []
    for path in checksum_targets:
        lines.append(f"{sha256_file(path)}  {path.relative_to(OUT_ROOT).as_posix()}")
    write_file(OUT_ROOT / "SHA256SUMS", "\n".join(lines) + "\n")
    sums_sha = sha256_file(OUT_ROOT / "SHA256SUMS")
    baseline = {
        "schema_version": 2,
        "evidence_path": "docs/evidence/2026-12-01-shared-poc-q-fixture",
        "review_target": REVIEW_TARGET,
        "review_target_tree_sha256": REVIEW_TARGET_TREE,
        "review_target_sha256sums_sha256": REVIEW_TARGET_SUMS,
        "freeze_target": FREEZE_TARGET,
        "freeze_target_tree_sha256": FREEZE_TARGET_TREE,
        "freeze_target_manifest_sha256": FREEZE_TARGET_MANIFEST,
        "freeze_target_outcomes_sha256": FREEZE_TARGET_OUTCOMES,
        "freeze_target_surface_contract_sha256": FREEZE_TARGET_SURFACE,
        "freeze_target_gate_outcome_sha256": FREEZE_TARGET_GATE_OUTCOME,
        "freeze_target_gate_outcome_rows": FREEZE_TARGET_GATE_OUTCOME_ROWS,
        "execution_contract_rows": len(EXECUTION_INPUTS),
        "baseline_tree_sha256": digest,
        "baseline_sha256sums_sha256": sums_sha,
        "fixtures": len(FIXTURES),
        "outcomes": len(OUTCOMES),
        "files": sum(1 for _, v, _ in entries if not v.startswith("link:")),
        "symlinks": sum(1 for _, v, _ in entries if v.startswith("link:")),
        "authority_refs": len(authority_rows),
    }
    write_file(OUT_ROOT / "FROZEN-BASELINE.json",
               json.dumps(baseline, indent=2, sort_keys=True) + "\n")

    print(f"fixtures: {len(entries)} entries")
    print(f"tree:     {digest}")
    print(f"sums:     {sums_sha}")
    print(f"fixtures declared: {len(FIXTURES)}")
    print(f"outcomes declared: {len(OUTCOMES)}")
    print(f"authority refs:    {len(authority_rows)}")


def main() -> None:
    global OUT_ROOT, OUT_FIXTURE_DIR, OUT_AUTHORITY_DIR
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True,
                        help="output directory; use '.' only for explicit authoring")
    parser.add_argument("--print-tree", action="store_true",
                        help="print the tree digest after generation")
    args = parser.parse_args()
    OUT_ROOT = Path(args.out).resolve()
    OUT_FIXTURE_DIR = OUT_ROOT / "fixtures"
    OUT_AUTHORITY_DIR = OUT_ROOT / "authority"
    OUT_ROOT.mkdir(parents=True, exist_ok=True)

    build_single_en()
    build_multi("multi-en-ja", title="Q-Fixture Multi EN/JA")
    build_multi("multi-default-ja", default="ja", title="Q-Fixture Default JA")
    build_multi("base-blog", base="/blog/", title="Q-Fixture Base Blog")
    build_cjk()
    build_legacy()
    build_attachments()
    build_transitions()
    build_upgrade()
    build_routers()
    build_scale()
    build_agent_base()
    build_timezone()
    build_private_preview()
    build_feed_migration()
    build_custom_root()
    build_optional_off()
    build_removed_features()
    build_state_combos()
    build_taxonomy_negatives()
    build_negative_identity()
    build_diagnostics()
    build_inventory()
    build_outcomes()

    write_all()
    if args.print_tree:
        print((OUT_ROOT / "TREE-SHA256").read_text(encoding="utf-8"), end="")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Q-FIXTURE validator — independent verification of the generated fixture tree.

Checks structural completeness, fixture semantics, authority linkage, synthetic
data provenance, path/symlink safety, checksums, and generator idempotence.

Writes validation.json and validation.log next to this script.
Exit 0 only when every check passes.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FIXTURE_DIR = ROOT / "fixtures"
AUTHORITY_DIR = ROOT / "authority"

STATUSES = {"APPROVED", "CANDIDATE", "CONFLICT"}
EXPECTATIONS = {
    "PRESENT", "ABSENT", "ERROR", "WARN", "STUB", "DEV_ONLY", "MASK",
    "PRUNE", "NO_ROUTE", "STABLE", "CHANGED", "INCOMPLETE", "NOT_VERIFIED",
    "CANDIDATE_A", "CANDIDATE_B", "CANDIDATE_C", "CANDIDATE",
    "CONFLICT",
}
VOLATILE = {"SHA256SUMS", "validation.json", "validation.log", "reproducibility.log"}
SECRET_PATTERNS = [
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"xox[abp]-[A-Za-z0-9-]{10,}"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\."),
]


class Checker:
    def __init__(self) -> None:
        self.checks: list[dict] = []

    def check(self, name: str, ok: bool, detail: str = "") -> None:
        self.checks.append({"name": name, "ok": bool(ok), "detail": detail})

    def failed(self) -> list[dict]:
        return [c for c in self.checks if not c["ok"]]


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_text(text: str) -> str:
    return sha256_bytes(text.encode("utf-8"))


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_tsv(path: Path) -> list[dict]:
    lines = path.read_text(encoding="utf-8").splitlines()
    header = lines[0].split("\t")
    return [dict(zip(header, line.split("\t"))) for line in lines[1:] if line]


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def tree_inventory(base: Path) -> list[tuple[str, str, int]]:
    entries: list[tuple[str, str, int]] = []
    for path in sorted(base.rglob("*")):
        rel = path.relative_to(base).as_posix()
        if path.is_symlink():
            entries.append((rel, "link:" + os.readlink(path), 0))
        elif path.is_file():
            entries.append((rel, sha256_file(path), path.stat().st_size))
    return entries


def tree_digest(entries: list[tuple[str, str, int]]) -> str:
    digest = hashlib.sha256()
    for rel, value, size in entries:
        digest.update(f"{rel}\t{value}\t{size}\n".encode("utf-8"))
    return digest.hexdigest()


def git_show(commit: str, path: str) -> str | None:
    proc = subprocess.run(
        ["git", "-C", str(ROOT), "show", f"{commit}:{path}"],
        capture_output=True,
        text=True,
    )
    return proc.stdout if proc.returncode == 0 else None


def extract_section(text: str, heading: str) -> str | None:
    lines = text.splitlines()
    start = None
    level = 0
    for i, line in enumerate(lines):
        if line.startswith("#") and heading in line:
            start = i
            level = len(line) - len(line.lstrip("#"))
            break
    if start is None:
        return None
    end = len(lines)
    for j in range(start + 1, len(lines)):
        if lines[j].startswith("#"):
            this_level = len(lines[j]) - len(lines[j].lstrip("#"))
            if this_level <= level:
                end = j
                break
    return "\n".join(lines[start:end])


def check_structure(v: Checker, manifest: list[dict], outcomes: list[dict],
                    gates: list[dict], authority: list[dict]) -> None:
    v.check("manifest.rows", len(manifest) == 142, f"rows={len(manifest)}")
    ids = [row["fixture_id"] for row in manifest]
    v.check("manifest.unique_ids", len(ids) == len(set(ids)),
            f"duplicates={len(ids) - len(set(ids))}")
    v.check("outcomes.rows", len(outcomes) == 476, f"rows={len(outcomes)}")
    oids = [row["outcome_id"] for row in outcomes]
    v.check("outcomes.unique_ids", len(oids) == len(set(oids)),
            f"duplicates={len(oids) - len(set(oids))}")
    v.check("outcomes.known_fixtures", all(row["fixture_id"] in ids for row in outcomes),
            "every outcome names a manifest fixture")
    site_ids = {row["fixture_id"] for row in manifest if row["kind"] == "site-tree"}
    non_site = [row["fixture_id"] for row in manifest if row["fixture_id"] not in site_ids]
    with_outcome = {row["fixture_id"] for row in outcomes}
    missing = sorted(set(non_site) - with_outcome)
    v.check("outcomes.non_site_coverage", not missing, f"missing={missing}")

    authority_ids = {row["ref_id"] for row in authority}
    unknown = sorted({row["authority_ref"] for row in outcomes} - authority_ids)
    v.check("outcomes.authority_known", not unknown, f"unknown={unknown}")
    v.check("outcomes.status_vocabulary",
            all(row["status"] in STATUSES for row in outcomes),
            "APPROVED/CANDIDATE/CONFLICT only")
    v.check("outcomes.expectation_vocabulary",
            all(row["expectation"] in EXPECTATIONS for row in outcomes),
            "declared expectation vocabulary only")

    gate_ids = {row["gate"] for row in gates}
    bad_gates = sorted({
        gate for row in manifest for gate in row["gates"].split(",") if gate and gate not in gate_ids
    })
    v.check("manifest.gate_known", not bad_gates, f"unknown={bad_gates}")
    v.check("gates.required_present",
            {"Q-FIXTURE", "Q-PKG", "Q-SP", "SP-01", "SP-02", "SP-03", "SP-04",
             "SP-05", "SP-06", "SP-07-BASE", "SP-07-INCR", "SP-08", "SP-09",
             "SP-10", "SP-11", "SP-12"} <= gate_ids,
            "all Shared PoC gates listed")

    for row in manifest:
        path = FIXTURE_DIR / row["path"]
        v.check(f"manifest.path[{row['fixture_id']}]", path.exists(),
                row["path"])
    bad_paths = [row["path"] for row in manifest
                 if row["path"].startswith("/") or ".." in Path(row["path"]).parts]
    v.check("manifest.path_safe", not bad_paths, f"bad={bad_paths}")

    declared = set()
    for row in manifest:
        path = FIXTURE_DIR / row["path"]
        if path.is_dir():
            declared |= {p.relative_to(FIXTURE_DIR).as_posix() for p in path.rglob("*")}
        else:
            declared.add(row["path"])
    actual = {p.relative_to(FIXTURE_DIR).as_posix() for p in FIXTURE_DIR.rglob("*")
              if p.is_file() or p.is_symlink()}
    undeclared = sorted(actual - declared)
    v.check("fixtures.no_undeclared", not undeclared, f"undeclared={undeclared[:5]}")

    state_fixtures = [row["fixture_id"] for row in manifest if row["family"] == "state"]
    for fixture in state_fixtures:
        surfaces = {row["surface"] for row in outcomes if row["fixture_id"] == fixture}
        v.check(f"state.surfaces[{fixture}]", len(surfaces) == 20,
                f"surfaces={len(surfaces)}")

    v.check("authority.unique_refs",
            len({row["ref_id"] for row in authority}) == len(authority),
            f"rows={len(authority)}")

    candidate = {row["fixture_id"] for row in outcomes if row["status"] == "CANDIDATE"}
    v.check("candidates.od05", "FX-ATTACH-OK" in candidate, "ICR-OD-05 candidate scenarios")
    v.check("candidates.od08", "FX-INCREMENTAL-DEFAULT" in candidate, "ICR-OD-08 candidate scenarios")
    v.check("candidates.od10", "FX-ROUTER-A" in candidate, "ICR-OD-10 candidate scenarios")


def check_sites(v: Checker, manifest: list[dict]) -> None:
    for row in manifest:
        if row["kind"] != "site-tree":
            continue
        site = FIXTURE_DIR / row["path"]
        config = site / "suntory.yaml"
        meta = site / "fixture.json"
        v.check(f"site.config[{row['site']}]", config.is_file(), str(config))
        v.check(f"site.meta[{row['site']}]", meta.is_file(), str(meta))
        if meta.is_file():
            data = json.loads(read_text(meta))
            expected_id = "SITE-" + row["site"].upper()
            v.check(f"site.meta_id[{row['site']}]", data.get("fixture_id") == expected_id,
                    f"{data.get('fixture_id')} == {expected_id}")
            v.check(f"site.build_instant[{row['site']}]",
                    data.get("build_instant") == "2026-12-01T00:00:00Z",
                    data.get("build_instant", ""))


def check_single(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "single-en"
    v.check("single.no_locale_dirs",
            not (base / "content" / "en").exists() and not (base / "content" / "ja").exists(),
            "single-language layout has no locale directories")
    hello = read_text(base / "content" / "posts" / "hello-world.md")
    v.check("single.public", "title:" in hello and "POC_SENTINEL_POS_HTML" in hello,
            "public fixture present")
    for name, flag in (("unlisted-post", "unlisted: true"),
                       ("noindex-post", "noindex: true"),
                       ("private-post", "private: true"),
                       ("draft-post", "draft: true")):
        body = read_text(base / "content" / "posts" / f"{name}.md")
        v.check(f"single.{name}", flag in body, flag)
    scheduled = read_text(base / "content" / "posts" / "scheduled-post.md")
    v.check("single.scheduled", "published: 2027-01-01T00:00:00Z" in scheduled,
            "future publication date")
    expired = read_text(base / "content" / "posts" / "expired-post.md")
    v.check("single.expired", "expiresAt: 2026-06-01T00:00:00Z" in expired,
            "past expiry date")
    bundle = base / "content" / "posts" / "bundle-post"
    v.check("single.bundle", (bundle / "index.md").is_file()
            and (bundle / "notes.pdf").is_file()
            and (bundle / "diagram.svg").is_file(),
            "page bundle with attachments")
    depth = base / "content" / "posts" / "nested" / "2026" / "deep" / "deep-path.md"
    v.check("single.nested_depth", depth.is_file(), "depth >= 5 under content")
    v.check("single.alias", "alias: \"/posts/old-aliased/\"" in read_text(
        base / "content" / "posts" / "aliased.md"), "alias stub fixture")
    ext = read_text(base / "content" / "posts" / "markdown-extensions.md")
    v.check("single.markdown_ext", ":::note" in ext and "$E=mc^2$" in ext
            and "```mermaid" in ext, "callout, math and mermaid")


def check_multi(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "multi-en-ja"
    v.check("multi.locale_dirs",
            (base / "content" / "en" / "posts").is_dir()
            and (base / "content" / "ja" / "posts").is_dir(),
            "en and ja content roots")
    config = read_text(base / "suntory.yaml")
    v.check("multi.default_en", 'defaultLocale: "en"' in config, "default en")
    v.check("multi.locales", "locales: [en, ja]" in config, "en + ja")
    default_ja = read_text(FIXTURE_DIR / "sites" / "multi-default-ja" / "suntory.yaml")
    v.check("multi.default_ja", 'defaultLocale: "ja"' in default_ja, "configurable default ja")
    base_blog = read_text(FIXTURE_DIR / "sites" / "base-blog" / "suntory.yaml")
    v.check("base.blog", 'base: "/blog/"' in base_blog, "/blog/ base")

    en_hello = read_text(base / "content" / "en" / "posts" / "hello-world.md")
    ja_hello = read_text(base / "content" / "ja" / "posts" / "hello-world.md")
    v.check("multi.translation_pair",
            'translationKey: "hello"' in en_hello and 'translationKey: "hello"' in ja_hello,
            "complete translation pair")
    v.check("multi.partial",
            not (base / "content" / "ja" / "posts" / "en-only.md").exists(),
            "en-only has no fake ja counterpart")
    v.check("multi.orphan",
            not (base / "content" / "en" / "posts" / "ja-orphan.md").exists(),
            "ja orphan has no fake en counterpart")
    shared_en = read_text(base / "content" / "en" / "posts" / "shared-en.md")
    shared_ja = read_text(base / "content" / "ja" / "posts" / "shared-ja.md")
    v.check("multi.cross_locale_slug",
            'slug: "shared"' in shared_en and 'slug: "shared"' in shared_ja,
            "same slug in distinct pages across locales")

    tax = read_text(base / "content" / "data" / "taxonomies.yaml")
    v.check("taxonomy.shared_labels",
            '"AI"' in tax and '"人工知能"' in tax and "ai:" in tax,
            "shared term with per-locale labels")
    v.check("taxonomy.ja_only", "kagaku:" in tax and "科学" in tax, "ja-only term")
    v.check("taxonomy.free_tag", "unregistered-tag" in en_hello, "unregistered free tag")


def check_taxonomy_negatives(v: Checker) -> None:
    collision = read_text(FIXTURE_DIR / "sites" / "neg-tax-collision"
                          / "content" / "data" / "taxonomies.yaml")
    v.check("taxonomy.collision", collision.count("slug: ai") == 2,
            "two terms share the ai slug")
    reserved = read_text(FIXTURE_DIR / "sites" / "neg-tax-reserved"
                         / "content" / "data" / "taxonomies.yaml")
    v.check("taxonomy.reserved", "slug: tags" in reserved, "reserved segment")
    empty = read_text(FIXTURE_DIR / "sites" / "tax-empty"
                      / "content" / "data" / "taxonomies.yaml")
    v.check("taxonomy.empty", "labels: {}" in empty, "empty term registry entry")


def check_cjk(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "cjk-zh-ja"
    v.check("cjk.ja", (base / "content" / "ja" / "posts" / "cjk-ja.md").is_file(),
            "ja CJK content")
    v.check("cjk.zh", (base / "content" / "zh" / "posts" / "cjk-zh.md").is_file(),
            "zh CJK content")
    queries = load_tsv(FIXTURE_DIR / "matrices" / "search-queries.tsv")
    v.check("cjk.queries", len(queries) == 4, f"queries={len(queries)}")
    v.check("cjk.isolation", all(("zero" in q["isolation"]) or ("no cross-locale" in q["isolation"])
                                  for q in queries), "per-locale isolation assertions")
    xml = read_text(FIXTURE_DIR / "sites" / "multi-en-ja" / "content" / "en" / "posts" / "xml-escape.md")
    v.check("cjk.xml_escape", "<script>" in xml and "</script>" in xml,
            "script-like title fixture present")


def check_legacy(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "legacy-protected"
    article = read_text(base / "content" / "posts" / "legacy-encrypted.md")
    v.check("legacy.article_encrypted", "encrypted: true" in article, "legacy encrypted flag")
    v.check("legacy.article_password", "password: \"POC_SECRET_LEGACY_PASSWORD\"" in article,
            "synthetic password")
    v.check("legacy.article_sentinels",
            all(s in article for s in ("POC_SENTINEL_NEG_BODY", "POC_SENTINEL_NEG_DESCRIPTION",
                                       "POC_SENTINEL_NEG_TAG", "POC_SENTINEL_NEG_HINT",
                                       "POC_SENTINEL_NEG_LOG")),
            "protected leak sentinels")
    gallery = base / "content" / "albums" / "legacy-gallery"
    v.check("legacy.gallery_manifest", "POC_SENTINEL_NEG_GALLERY_MANIFEST" in read_text(
        gallery / "urls.txt"), "gallery manifest")
    v.check("legacy.gallery_cover", "POC_SENTINEL_NEG_GALLERY_COVER" in read_text(
        gallery / "cover.svg"), "gallery cover")
    v.check("legacy.gallery_original", "POC_SENTINEL_NEG_ATTACHMENT" in read_text(
        gallery / "originals" / "protected.pdf"), "gallery original")
    attachment = base / "content" / "posts" / "legacy-attachment"
    v.check("legacy.attachment",
            (attachment / "index.md").is_file()
            and (attachment / "POC_SENTINEL_NEG_FILENAME.pdf").is_file(),
            "protected attachment")
    protected = FIXTURE_DIR / "sites" / "attach-protected"
    v.check("legacy.protected_attachment", (protected / "content" / "posts" / "protected" / "secret.pdf").is_file(),
            "protected attachment fixture")


def check_attachments(v: Checker) -> None:
    ok = FIXTURE_DIR / "sites" / "attach-ok" / "content" / "posts" / "ok"
    v.check("attach.ok_bundle", (ok / "notes.pdf").is_file() and (ok / "diagram.svg").is_file(),
            "contained attachments")
    v.check("attach.internal_symlink", (ok / "alias.pdf").is_symlink()
            and os.readlink(ok / "alias.pdf") == "notes.pdf", "internal symlink")

    traversal = read_text(FIXTURE_DIR / "sites" / "attach-traversal" / "content" / "posts"
                          / "traversal" / "index.md")
    v.check("attach.traversal_text", "../../../outside.pdf" in traversal, "parent traversal")
    absolute = read_text(FIXTURE_DIR / "sites" / "attach-absolute" / "content" / "posts"
                         / "absolute" / "index.md")
    v.check("attach.absolute_text", "/etc/passwd" in absolute, "absolute path")
    encoded = read_text(FIXTURE_DIR / "sites" / "attach-encoded" / "content" / "posts"
                        / "encoded" / "index.md")
    v.check("attach.encoded_text", "..%2F..%2F..%2Foutside.pdf" in encoded,
            "percent-encoded traversal")

    out_site = FIXTURE_DIR / "sites" / "attach-symlink-out"
    out_link = out_site / "content" / "posts" / "symlink-out" / "escape.pdf"
    resolved = out_link.resolve()
    v.check("attach.symlink_out_is_link", out_link.is_symlink(), "escaping symlink")
    v.check("attach.symlink_out_inside_site", resolved.is_relative_to(out_site.resolve()),
            str(resolved))
    v.check("attach.symlink_out_outside_content",
            not resolved.is_relative_to((out_site / "content").resolve()),
            "target is outside content root")

    in_site = FIXTURE_DIR / "sites" / "attach-symlink-in"
    in_link = in_site / "content" / "posts" / "symlink-in" / "alias.pdf"
    v.check("attach.symlink_in", in_link.is_symlink()
            and in_link.resolve().is_relative_to((in_site / "content").resolve()),
            "internal symlink resolves inside root")

    root_site = FIXTURE_DIR / "sites" / "attach-root-symlink"
    v.check("attach.root_symlink", (root_site / "content").is_symlink()
            and os.readlink(root_site / "content") == "real-content",
            "content root is a symlink")

    v.check("attach.protected_bundle",
            (FIXTURE_DIR / "sites" / "attach-protected" / "content" / "posts"
             / "protected" / "secret.pdf").is_file(),
            "protected attachment")


def check_transitions(v: Checker) -> None:
    v1 = FIXTURE_DIR / "sites" / "trans-v1"
    v2 = FIXTURE_DIR / "sites" / "trans-v2"
    v3 = FIXTURE_DIR / "sites" / "trans-v3"
    v.check("trans.v1_shape",
            all((v1 / "content" / "posts" / f"{n}.md").is_file()
                for n in ("alpha", "beta", "gamma")),
            "alpha/beta/gamma")
    alpha1 = read_text(v1 / "content" / "posts" / "alpha.md")
    alpha2 = read_text(v2 / "content" / "posts" / "alpha.md")
    v.check("trans.alpha_declared_id",
            'id: "post-alpha"' in alpha1 and 'id: "post-alpha"' in alpha2,
            "declaredId stable across rename")
    v.check("trans.alpha_rename", 'slug: "alpha-renamed"' in alpha2, "slug changed")
    v.check("trans.v2_shape",
            not (v2 / "content" / "posts" / "gamma.md").exists()
            and (v2 / "content" / "posts" / "delta.md").is_file(),
            "gamma deleted, delta added")
    beta2 = read_text(v2 / "content" / "posts" / "beta.md")
    v.check("trans.beta_unlisted", "unlisted: true" in beta2, "beta unlisted in v2")
    v3_files = {p.name for p in (v3 / "content" / "posts").glob("*.md")}
    v.check("trans.v3_shape", v3_files == {"beta.md", "delta.md", "epsilon.md"},
            f"files={sorted(v3_files)}")
    beta3 = read_text(v3 / "content" / "posts" / "beta.md")
    delta3 = read_text(v3 / "content" / "posts" / "delta.md")
    epsilon3 = read_text(v3 / "content" / "posts" / "epsilon.md")
    v.check("trans.beta_noindex", "noindex: true" in beta3, "beta noindex")
    v.check("trans.delta_private", "private: true" in delta3, "delta private")
    v.check("trans.epsilon_no_id", "id:" not in epsilon3, "epsilon has no declaredId")


def check_upgrade(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "upgrade"
    meta = json.loads(read_text(base / "fixture.json"))
    v.check("upgrade.unchanged_paths",
            meta.get("expected_unchanged") == ["content", "suntory.yaml", "public", "src"],
            "user data paths")
    v.check("upgrade.changed_paths",
            meta.get("expected_changed") == ["package.json", "pnpm-lock.yaml"],
            "manifest/lockfile only")
    config = read_text(base / "suntory.yaml")
    v.check("upgrade.removed_keys",
            "removed:" in config and "music:" in config and "gallery:" in config,
            "removed config keys present")
    for rel in ("content/posts/user-post.md", "public/user-asset.svg", "src/site.css",
                "package.json", "pnpm-lock.yaml"):
        v.check(f"upgrade.file[{rel}]", (base / rel).is_file(), rel)


def check_routers(v: Checker) -> None:
    hashes = []
    for variant in ("a", "b", "c", "d"):
        base = FIXTURE_DIR / "sites" / f"router-{variant}"
        content = base / "content"
        digest = hashlib.sha256()
        for path in sorted(content.rglob("*")):
            if path.is_file():
                digest.update(path.relative_to(content).as_posix().encode())
                digest.update(sha256_file(path).encode())
        hashes.append(digest.hexdigest())
        meta = json.loads(read_text(base / "fixture.json"))
        v.check(f"router.meta[{variant}]", meta.get("router_variant") == variant.upper(),
                "variant metadata")
        legacy = read_text(base / "content" / "en" / "posts" / "legacy-encrypted.md")
        v.check(f"router.legacy[{variant}]", "encrypted: true" in legacy,
                "legacy encrypted fixture present")
    v.check("router.identical_content", len(set(hashes)) == 1,
            "all four variants use identical content")


def check_scale(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "scale-300"
    en = list((base / "content" / "en" / "posts").glob("*.md"))
    ja = list((base / "content" / "ja" / "posts").glob("*.md"))
    images = list((base / "public" / "img").glob("*.svg"))
    v.check("scale.en_300", len(en) == 300, f"count={len(en)}")
    v.check("scale.ja_50", len(ja) == 50, f"count={len(ja)}")
    v.check("scale.images", len(images) == 10, f"count={len(images)}")
    meta = json.loads(read_text(base / "fixture.json"))
    v.check("scale.meta", meta.get("post_count") == 300 and meta.get("ja_subset") == 50,
            "declared counts")


def check_combos(v: Checker) -> None:
    base = FIXTURE_DIR / "sites" / "state-combos" / "content" / "posts"
    checks = {
        "draft-protected": ("draft: true", "encrypted: true"),
        "noindex-protected": ("noindex: true", "encrypted: true"),
        "expired-protected": ("expiresAt: 2026-06-01T00:00:00Z", "encrypted: true"),
        "future-unlisted": ("published: 2027-03-01T00:00:00Z", "unlisted: true"),
        "private-draft": ("private: true", "draft: true"),
        "invalid-combo": ("published: not-a-date", "private: true"),
        "unknown-combo": ("unknownFlag: true", "private: true"),
    }
    for name, needles in checks.items():
        text = read_text(base / f"{name}.md")
        v.check(f"combo.{name}", all(n in text for n in needles), f"{needles}")


def check_diagnostics(v: Checker) -> None:
    base = FIXTURE_DIR / "sites"
    v.check("diag.unknown_config_key", "unknownKey: true" in read_text(
        base / "diag-unknown-config-key" / "suntory.yaml"), "D-01")
    v.check("diag.bad_yaml", "site: [unclosed" in read_text(
        base / "diag-bad-yaml" / "suntory.yaml"), "D-11")
    v.check("diag.deprecated_key", "legacyComments: true" in read_text(
        base / "diag-deprecated-key" / "suntory.yaml"), "D-03")
    v.check("diag.secret_literal", "POC_SENTINEL_NEG_CONFIG" in read_text(
        base / "diag-secret-literal" / "suntory.yaml"), "D-12")
    v.check("diag.missing_root", not (base / "diag-missing-root" / "content").exists(),
            "D-04")
    empty = base / "diag-empty-root" / "content"
    v.check("diag.empty_root", empty.is_dir()
            and [p.name for p in empty.iterdir()] == [".keep"], "D-05")
    v.check("diag.duplicate_locale", "locales: [en, en]" in read_text(
        base / "diag-duplicate-locale" / "suntory.yaml"), "D-10")
    v.check("diag.uppercase_locale", "locales: [EN]" in read_text(
        base / "diag-uppercase-locale" / "suntory.yaml"), "D-10")
    v.check("diag.invalid_frontmatter", "published: not-a-date" in read_text(
        base / "diag-invalid-frontmatter" / "content" / "posts" / "invalid.md"), "D-06")
    v.check("diag.unknown_frontmatter", "unknownField: true" in read_text(
        base / "diag-unknown-frontmatter" / "content" / "posts" / "unknown.md"), "D-02")
    v.check("diag.missing_schema", json.loads(read_text(
        base / "diag-missing-schema" / "fixture.json")).get("schema_state") == "absent", "D-13")
    provision = ROOT / "provision_unreadable.sh"
    v.check("diag.unreadable_provision", provision.is_file() and os.access(provision, os.X_OK),
            "provision script present and executable")
    v.check("diag.bad_args", json.loads(read_text(
        base / "diag-bad-cli-args" / "fixture.json")).get("cli_args") == ["--unknown-flag"], "exit 64")
    link = base / "diag-symlink-content" / "content" / "posts" / "link.md"
    v.check("diag.symlink_content", link.is_symlink(), "symlinked content entry")


def check_sentinels(v: Checker) -> None:
    sentinels = load_tsv(FIXTURE_DIR / "matrices" / "surface-sentinels.tsv")
    v.check("sentinel.rows", len(sentinels) == 20, f"rows={len(sentinels)}")
    all_text = {}
    for path in sorted((FIXTURE_DIR / "sites").rglob("*")):
        rel = path.relative_to(FIXTURE_DIR).as_posix()
        all_text[path] = rel
        if path.is_file() and not path.is_symlink():
            try:
                all_text[path] = path.read_text(encoding="utf-8") + "\n" + rel
            except UnicodeDecodeError:
                pass
    public_prefixes = (
        "sites/single-en/", "sites/multi-en-ja/", "sites/multi-default-ja/",
        "sites/base-blog/", "sites/cjk-zh-ja/", "sites/agent-base/", "sites/scale-300/",
    )
    protected_prefixes = (
        "sites/legacy-protected/", "sites/attach-protected/", "sites/router-",
        "sites/diag-secret-literal/",
    )
    for row in sentinels:
        token = row["sentinel"]
        hits = [p for p, text in all_text.items() if token in text]
        rels = [p.relative_to(FIXTURE_DIR).as_posix() for p in hits]
        v.check(f"sentinel.present[{token}]", bool(hits), f"hits={len(hits)}")
        if row["polarity"] == "positive":
            v.check(f"sentinel.public[{token}]",
                    any(rel.startswith(public_prefixes) for rel in rels),
                    f"locations={rels[:3]}")
        else:
            v.check(f"sentinel.protected[{token}]",
                    any(rel.startswith(protected_prefixes) for rel in rels),
                    f"locations={rels[:3]}")
            leaked = [rel for rel in rels if rel.startswith(public_prefixes)]
            v.check(f"sentinel.no_public_leak[{token}]", not leaked,
                    f"leaked={leaked[:3]}")


def check_secrets(v: Checker) -> None:
    offenders: list[str] = []
    synthetic: list[str] = []
    for path in sorted(FIXTURE_DIR.rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for pattern in SECRET_PATTERNS:
            if pattern.search(text):
                offenders.append(path.relative_to(FIXTURE_DIR).as_posix())
        if "POC_SECRET_" in text:
            synthetic.append(path.relative_to(FIXTURE_DIR).as_posix())
    v.check("secrets.no_real_patterns", not offenders, f"offenders={offenders}")
    allowed = {
        "sites/legacy-protected/content/posts/legacy-encrypted.md",
        "sites/legacy-protected/content/posts/legacy-encrypted-empty-desc.md",
        "sites/legacy-protected/content/posts/legacy-attachment/index.md",
        "sites/legacy-protected/content/albums/legacy-gallery/metadata.json",
        "sites/attach-protected/content/posts/protected/index.md",
        "sites/router-a/content/en/posts/legacy-encrypted.md",
        "sites/router-b/content/en/posts/legacy-encrypted.md",
        "sites/router-c/content/en/posts/legacy-encrypted.md",
        "sites/router-d/content/en/posts/legacy-encrypted.md",
        "sites/state-combos/content/posts/draft-protected.md",
        "sites/state-combos/content/posts/noindex-protected.md",
        "sites/state-combos/content/posts/expired-protected.md",
    }
    v.check("secrets.synthetic_only", set(synthetic) <= allowed,
            f"unexpected={sorted(set(synthetic) - allowed)}")


def check_symlink_safety(v: Checker) -> None:
    absolute = []
    escaping = []
    for path in sorted(FIXTURE_DIR.rglob("*")):
        if not path.is_symlink():
            continue
        target = os.readlink(path)
        if target.startswith("/"):
            absolute.append(path.relative_to(FIXTURE_DIR).as_posix())
        site = None
        for parent in path.parents:
            if parent.parent == FIXTURE_DIR / "sites":
                site = parent
                break
        if site is not None:
            resolved = path.resolve()
            if not resolved.is_relative_to(site.resolve()):
                escaping.append(path.relative_to(FIXTURE_DIR).as_posix())
    v.check("symlinks.no_absolute_targets", not absolute, f"absolute={absolute}")
    v.check("symlinks.within_site_root", not escaping, f"escaping={escaping}")


def check_provenance(v: Checker, provenance: list[dict]) -> None:
    v.check("provenance.rows", len(provenance) == 9, f"rows={len(provenance)}")
    v.check("provenance.real_data_never", all(row["real_data"] == "NO" for row in provenance),
            "no real credentials or private content")
    synthetic = [row for row in provenance if row["data_class"] != "authority-copy"]
    v.check("provenance.synthetic_inputs",
            all(row["synthetic"] == "YES" for row in synthetic),
            "all fixture data synthetic")


def check_tree_and_sums(v: Checker) -> str:
    entries = tree_inventory(FIXTURE_DIR)
    digest = tree_digest(entries)
    tree_file = ROOT / "TREE-SHA256"
    text = read_text(tree_file).splitlines()
    v.check("tree.digest", text[0].split()[0] == digest, digest)
    v.check("tree.file_count",
            f"files: {sum(1 for _, value, _ in entries if not value.startswith('link:'))}" == text[1],
            text[1])
    v.check("tree.symlink_count",
            f"symlinks: {sum(1 for _, value, _ in entries if value.startswith('link:'))}" == text[2],
            text[2])

    sums = {}
    for line in read_text(ROOT / "SHA256SUMS").splitlines():
        if not line.strip():
            continue
        checksum, rel = line.split("  ", 1)
        sums[rel] = checksum
    actual = {}
    for path in sorted(ROOT.rglob("*")):
        if path.is_file() and path.name not in VOLATILE and "__pycache__" not in path.parts:
            actual[path.relative_to(ROOT).as_posix()] = sha256_file(path)
    v.check("sums.coverage", set(sums) == set(actual),
            f"missing={sorted(set(actual) - set(sums))[:3]} extra={sorted(set(sums) - set(actual))[:3]}")
    bad = [rel for rel, checksum in sums.items()
           if rel in actual and actual[rel] != checksum]
    v.check("sums.verify", not bad, f"mismatch={bad[:3]}")
    return digest


def check_authority(v: Checker, authority: list[dict]) -> None:
    v.check("authority.rows", len(authority) == 108, f"rows={len(authority)}")
    verified = 0
    unverified = []
    for row in authority:
        kind = row["source_kind"]
        ref = row["ref_id"]
        if kind == "tsv":
            text = git_show(row["source_ref"], row["source_path"])
            if text is None:
                unverified.append(ref)
                continue
            line = next((ln for ln in text.splitlines()
                         if ln.split("\t", 1)[0] == row["selector"]), None)
            v.check(f"authority.row[{ref}]", line is not None
                    and sha256_text(line) == row["row_sha256"], row["selector"])
            verified += 1
        elif kind == "section":
            text = git_show(row["source_ref"], row["source_path"])
            if text is None:
                unverified.append(ref)
                continue
            section = extract_section(text, row["selector"])
            v.check(f"authority.section[{ref}]", section is not None
                    and sha256_text(section) == row["row_sha256"], row["selector"])
            verified += 1
        elif kind == "comment":
            path = ROOT / row["source_path"]
            v.check(f"authority.comment[{ref}]", path.is_file()
                    and sha256_text(read_text(path)) == row["row_sha256"], row["selector"])
            verified += 1
        elif kind in {"open-decision", "commit"}:
            v.check(f"authority.marker[{ref}]", bool(row["row_sha256"]), kind)
            verified += 1
        else:
            v.check(f"authority.kind[{ref}]", False, kind)
    v.check("authority.git_readback", not unverified,
            f"unverified={unverified[:3]}")
    v.check("authority.verified_count", verified == len(authority),
            f"verified={verified}/{len(authority)}")

    source = load_tsv(AUTHORITY_DIR / "owner-comments" / "SOURCE.tsv")
    for row in source:
        path = AUTHORITY_DIR / "owner-comments" / f"{row['comment_id']}.md"
        v.check(f"authority.comment_source[{row['comment_id']}]",
                path.is_file() and sha256_file(path) == row["sha256"],
                row["comment_id"])


def check_regeneration(v: Checker) -> None:
    temp = Path(tempfile.mkdtemp(prefix=".q-fixture-regen-", dir=str(ROOT.parent)))
    try:
        shutil.copy2(ROOT / "generate_fixtures.py", temp / "generate_fixtures.py")
        shutil.copytree(AUTHORITY_DIR, temp / "authority")
        proc = subprocess.run(
            [sys.executable, str(temp / "generate_fixtures.py")],
            cwd=str(temp), capture_output=True, text=True,
        )
        v.check("regen.generator_exit", proc.returncode == 0, proc.stderr.strip()[:400])
        if proc.returncode != 0:
            return
        expected = tree_digest(tree_inventory(FIXTURE_DIR))
        actual = tree_digest(tree_inventory(temp / "fixtures"))
        v.check("regen.tree_identical", expected == actual,
                f"{expected} == {actual}")
        for name in ("fixture-manifest.tsv", "expected-outcomes.tsv",
                     "gate-coverage.tsv", "provenance.tsv", "TREE-SHA256"):
            v.check(f"regen.file[{name}]",
                    (ROOT / name).read_bytes() == (temp / name).read_bytes(),
                    name)
        v.check("regen.authority_rows",
                (AUTHORITY_DIR / "authority-rows.tsv").read_bytes()
                == (temp / "authority" / "authority-rows.tsv").read_bytes(),
                "authority/authority-rows.tsv")
    finally:
        shutil.rmtree(temp, ignore_errors=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-regen", action="store_true",
                        help="skip generator idempotence check")
    parser.add_argument("--skip-authority", action="store_true",
                        help="skip frozen-authority git readback")
    args = parser.parse_args()

    v = Checker()
    manifest = load_tsv(ROOT / "fixture-manifest.tsv")
    outcomes = load_tsv(ROOT / "expected-outcomes.tsv")
    gates = load_tsv(ROOT / "gate-coverage.tsv")
    authority = load_tsv(AUTHORITY_DIR / "authority-rows.tsv")
    provenance = load_tsv(ROOT / "provenance.tsv")

    check_structure(v, manifest, outcomes, gates, authority)
    check_sites(v, manifest)
    check_single(v)
    check_multi(v)
    check_cjk(v)
    check_taxonomy_negatives(v)
    check_legacy(v)
    check_attachments(v)
    check_transitions(v)
    check_upgrade(v)
    check_routers(v)
    check_scale(v)
    check_combos(v)
    check_diagnostics(v)
    check_sentinels(v)
    check_secrets(v)
    check_symlink_safety(v)
    check_provenance(v, provenance)
    digest = check_tree_and_sums(v)
    if not args.skip_authority:
        check_authority(v, authority)
    if not args.skip_regen:
        check_regeneration(v)

    failed = v.failed()
    status = "PASS" if not failed else "FAIL"
    result = {
        "status": status,
        "checks_total": len(v.checks),
        "checks_passed": len(v.checks) - len(failed),
        "checks_failed": len(failed),
        "tree_sha256": digest,
        "fixtures": len(manifest),
        "outcomes": len(outcomes),
        "authority_refs": len(authority),
        "failed": failed,
    }
    (ROOT / "validation.json").write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    lines = [f"{'PASS' if c['ok'] else 'FAIL'}\t{c['name']}\t{c['detail']}" for c in v.checks]
    lines.append(f"RESULT\t{status}\t{len(v.checks) - len(failed)}/{len(v.checks)}")
    (ROOT / "validation.log").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"{status}: {len(v.checks) - len(failed)}/{len(v.checks)} checks")
    print(f"tree: {digest}")
    for check in failed:
        print(f"FAIL {check['name']}: {check['detail']}")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())

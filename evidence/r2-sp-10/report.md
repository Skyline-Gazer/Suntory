# B2-W4-SP10 Verification Report — Security & Privacy (`poc.7`)

- **Work Package**: `B2-W4-SP10`
- **Target Branch**: `r2/sp-10-poc`
- **Base Commit**: `45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Executed At (UTC)**: `2026-12-06T14:31:31.997Z`
- **Frozen Artifact**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, 49050 bytes)
- **TSV Row Accounting**: **6 PASS / 0 FAIL / 6 TOTAL** (matches `assertions.tsv` data rows = 6)
- **Overall Verdict**: **PASS**

## Security & Privacy Coverage

- **Q-SP v7 Secret/Leak Scan**: Scanned every built text surface (`html`, `xml`, `txt`, `md`, `json`, `js`, `css`, `_pagefind`) for 8 unique canaries (private, draft, expired, scheduled, env secret, private attachment, draft attachment, legacy gallery). **0 leaks found**; disabled Pagefind leaves zero `_pagefind/` footprint.
- **ICR-OD-05 Option A Attachment Containment**: Eligible leaf-bundle attachments copy deterministically; private/draft bundles copy 0 bytes; traversal (`../`), percent-encoded (`..%2F`), absolute (`/etc/passwd`), and escaping symlinks fail closed before output.
- **OUT-0361 Legacy Quarantine**: Legacy gallery trees emit `[LEGACY_GALLERY_QUARANTINE]` warnings and publish 0 bytes; legacy `password:` metadata and `:::encrypt` body fail closed with `[LEGACY_ENCRYPTED_FAIL_CLOSED]`.
- **OUT-0387 Private Preview**: `devPrivatePreview` defaults to `false`; explicit opt-in is dev-only and production `astro build` remains fail-closed with 0 private leakage.

## Assertion Results

| ID | Status | Detail |
|---|---|---|
| `sp10-build-with-restricted-and-legacy-gallery-quarantine` | **PASS** | astro build exit=0 with OUT-0361 LEGACY_GALLERY_QUARANTINE warning |
| `sp10-qsp-v7-secret-leak-scan-all-built-surfaces` | **PASS** | scanned 39/40 built files (html/xml/txt/md/json/_pagefind); 0 leaks across 8 canaries; 0 restricted routes |
| `sp10-icr-od-05-option-a-eligible-copied-private-draft-zero-bytes` | **PASS** | eligible posts/hero-bundle/photo.png copied; private & draft bundles copied 0 bytes |
| `sp10-icr-od-05-traversal-encoded-symlink-escape-rejected` | **PASS** | traversal, percent-encoded escape, absolute path, escaping symlink (CONTENT_SYMLINK + ATTACHMENT_SYMLINK_ESCAPE), and symlinked root (ATTACHMENT_SYMLINK_ROOT) all rejected fail-closed with 0 bytes written |
| `sp10-OUT-0361-legacy-password-and-encrypt-fail-closed` | **PASS** | legacy password metadata and :::encrypt body both fail closed with LEGACY_ENCRYPTED_FAIL_CLOSED |
| `sp10-OUT-0387-devPrivatePreview-default-off-and-prod-fail-closed` | **PASS** | devPrivatePreview defaults false; opt-in active in dev only; prod astro build fails closed with 0 private leaks |

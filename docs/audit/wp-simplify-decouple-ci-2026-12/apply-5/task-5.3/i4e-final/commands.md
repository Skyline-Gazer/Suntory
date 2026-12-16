# WP #154 task 5.3 I4E — executable commands and fixture inputs

All commands run in private scratch. The assigned source worktree is read-only.

```bash
SRC="$HOME/workspace/suntory-worktrees/simplify-decouple-ci"
ROOT="$HOME/workspace/tmp/s154-5-i4e"
CAND=300b08f147da1848eef3e969a14713360a092f17
BASE=352e4388e5ee061baf090021f2416002f0d04023

git -C "$SRC" rev-parse HEAD HEAD^{tree}
git -C "$SRC" status --short
df -h / "$ROOT"
node --version
pnpm --version
```

## Clean archives

```bash
mkdir -p "$ROOT"/{candidate,baseline,probes,evidence/artifacts,logs,archives,tmp,cache,data,config,home}
git -C "$SRC" archive -o "$ROOT/archives/candidate-300b08f1.tar" "$CAND"
git -C "$SRC" archive -o "$ROOT/archives/baseline-352e4388e.tar" "$BASE"
tar -xf "$ROOT/archives/candidate-300b08f1.tar" -C "$ROOT/candidate"
tar -xf "$ROOT/archives/baseline-352e4388e.tar" -C "$ROOT/baseline"
sha256sum "$ROOT/archives/candidate-300b08f1.tar" "$ROOT/archives/baseline-352e4388e.tar"
```

## Isolated frozen installs

```bash
export TMPDIR="$ROOT/tmp"
export HOME="$ROOT/home"
export XDG_CACHE_HOME="$ROOT/cache"
export XDG_DATA_HOME="$ROOT/data"
export XDG_CONFIG_HOME="$ROOT/config"
export CI=1

(cd "$ROOT/candidate" && pnpm install --frozen-lockfile --ignore-scripts \
  --store-dir "$ROOT/pnpm-store-candidate" --package-import-method=copy --reporter=append-only) \
  > "$ROOT/logs/install-candidate.log" 2>&1

(cd "$ROOT/baseline" && pnpm install --frozen-lockfile --ignore-scripts \
  --store-dir "$ROOT/pnpm-store-baseline" --package-import-method=copy --reporter=append-only) \
  > "$ROOT/logs/install-baseline.log" 2>&1
```

## Fresh candidate-bound probe

```bash
CAND_TREE=cbc117c6250d320cbdde3a002b1afd57be467c36
BASE_TREE=4048854eab0fed325cc4780b0ee11f4472f36459

(cd "$ROOT/candidate" && node --import tsx "$ROOT/probes/i4e-current-probe.mjs" \
  --root "$ROOT/candidate" --out "$ROOT/evidence" --label candidate \
  --commit "$CAND" --tree "$CAND_TREE") > "$ROOT/logs/probe-candidate.log" 2>&1

(cd "$ROOT/baseline" && node --import tsx "$ROOT/probes/i4e-current-probe.mjs" \
  --root "$ROOT/baseline" --out "$ROOT/evidence" --label baseline \
  --commit "$BASE" --tree "$BASE_TREE") > "$ROOT/logs/probe-baseline.log" 2>&1

node "$ROOT/probes/i4e-compare-evidence.mjs" "$ROOT"
```

## Manifest verification

```bash
(cd "$ROOT" && sha256sum -c manifest.sha256)
```

## Fixture inputs

The probe constructs these real bundle trees under isolated temporary content roots and calls `publishBundleAttachments` with `defaultLocale` as shown. Exact input file SHA-256 values and symlink targets are recorded in `evidence/candidate.json` and `evidence/baseline.json`.

| Scenario | Inputs |
| --- | --- |
| S1 non-default | `hello/index.md` with `lang: zh-CN`; `hello/photo.png` bytes `PNG-ZH`; `defaultLocale: en` |
| S2 default | `hello/index.md` with no `lang`; `a.bin` bytes `A`, `b.bin` bytes `B`, `photo.png` bytes `PNG-EN`; `defaultLocale: en` |
| S2 nested default | `hello/index.md` with no `lang`; `img/deep/photo.png` bytes `PNG-EN-NESTED`, `img/other.png` bytes `PNG-EN-OTHER`; `defaultLocale: en` |
| S3 locale separation | `hello/index.md` with `lang: zh-CN` and `photo.png` bytes `ZH`; `hello-en/index.md` with `slug: hello`, `lang: en`, and `photo.png` bytes `EN`; `defaultLocale: en` |
| S4 nested non-default | `hello/index.md` with `lang: zh-CN`; `img/deep/photo.png` bytes `PNG-NESTED`; `defaultLocale: en` |
| S5 configurable default | `defaultLocale: zh-CN`; `hello/index.md` with `lang: zh-CN` and `photo.png` bytes `ZH-DEFAULT`; `hello-en/index.md` with `slug: hello`, `lang: en`, and `photo.png` bytes `EN-PREFIXED` |
| S3 negative | `a/index.md` and `b/index.md` both `slug: dup`; `photo.png` bytes `A` and `B` |
| Eligibility exclusions | public bundle `ok.png` bytes `OK`; five bundles with `private: true`, `password: secret`, `passwordHint: hint`, `encrypted: true`, and `draft: true`, each with `leak.png` |
| Contained symlink | `linked/link.png` symlink to `../shared/real.png`; `shared/real.png` bytes `REAL` |
| Symlink escape | `linked/escape.png` symlink to `../../../../outside/external.png`; outside file bytes `EXTERNAL` |
| Protected source | `secret/index.md` with `private: true` and `leak.png`; `public/leak.png` symlink to `../secret/leak.png` |
| Missing dangling | `dangling/ghost.png` symlink to `never-committed.bin` |
| Output collision | `hello/a.png` bytes `A`, `hello/b.png` bytes `B`; pre-existing `dist/posts/hello/b.png` bytes `EXISTING` |
| Case collision | `lower/photo.png` bytes `A`; `upper/Photo.png` bytes `B`; both `slug: dup` |
| NFC collision | `nfc/café.png` bytes `NFC`; `nfd/cafe\u0301.png` bytes `NFD`; both `slug: dup` |
| File-directory collision | `file/photo.png` bytes `FILE`; `dir/photo.png/x.png` bytes `DIR`; both `slug: dup` |
| Nested Markdown excluded | `hello/photo.png` bytes `PHOTO`; `nested/note.md` bytes `NOTE` |
| Unloaded boundary excluded | `hello/ok.png` bytes `OK`; `sub/index.markdown` bytes `BOUNDARY`; `sub/leak.png` bytes `LEAK` |
| Lexical references | `../outside.png`, `/etc/passwd`, `C:\win\evil.png`, `//host/share.png`, `%2e%2e/evil.png`, `a%00b.png`, `a%5cb.png`, `a<NUL>b.png`, `a\b.png`, empty, `100%_chart.png` |

Historical RED/GREEN captures were not replayed. Their original hashes are referenced in `report.md` and `evidence/historical-reference-hashes.txt`.

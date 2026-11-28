# Evidence — Upstream tracking

- Date: 2026-11-28 (Beijing)
- Suntory baseline: `923da07e4b897c3b0040c3647809bf9b6f302f09`
- Tracker: [Suntory #15](https://github.com/markd3ng/Suntory/issues/15), [Project #3](https://github.com/users/markd3ng/projects/3)
- [Selective Adoption Register](../../analysis/2026-11-28-upstream-tracking-analysis.md)
- [Native Git ref and tree readback](metrics/git-refs.tsv)
- [Commands](commands/tracking-checks.md)
- [F-96 runtime observations](metrics/f-96-dev-start.tsv)

## Exact refs and publication safety

**VERIFIED_STATIC.** GitHub identifies `LyraVoid/Shirone` as the fork parent. Each of the seven upstream symbolic HEADs and named default branch SHAs equals the locally fetched remote-tracking SHA. Native destination readback returned exactly one `refs/heads/upstream/*` ref. Its SHA equals the upstream Shirone commit, including its original tree and ancestry. All six other destination refs were absent. No upstream ref was pushed in this pass.

| Source | License and redistribution inspection | Active workflow inspection at observed tip |
| --- | --- | --- |
| Shirone | Root MIT. Bundled media present. The existing mirror was verified without updating it | CI push and PR filter to `main`. CI dispatch and reusable content validation exist. Deploy example is inactive |
| Shirone-Content | Root MIT and an article attribution configuration. Bundled template and documentation media rights not established | Deploy hook example has secrets references. The `.yml.example` file is inactive |
| shirones | No LICENSE, NOTICE, or redistribution grant found in tracked history. No typical bundled media identified | Manual `publish.yml` uses the `npm` environment and a token reference |
| Fuwari | Root MIT. Demo avatar, banner, post cover, and favicon inventory checked. Historical media rights not established | Build and biome push and PR filter to `main` |
| Mizuki | Apache-2.0, `LICENSE.MIT`, and `THIRD_PARTY_NOTICES.md` cover core code and named upstream code. Bundled images and Pio media not cleared | Push filters to `main` or `master`. Dispatch exists. Pages deploy requests `contents: write` |
| Firefly | Root MIT. The [README](https://github.com/CuteLeaf/Firefly/blob/5de25c40cf3778451107dd2508e869536dac27ad/README.md#L270-L275) attributes some artwork to miHoYo. No grant for those assets established | CI and Pages push filter to `master`. Dispatch exists. Pages deploy requests `pages: write` |
| KIRARI | Root MIT plus `CREDITS.md`. Bundled media not cleared. `.ads` is a gitlink and submodule objects were excluded from fetch | CI push filters to `main`, `dev`, `config` and `v*` tags. PR and dispatch paths exist. Separate OCR PR and deployment-success dispatch workflows exist |

**VERIFIED_STATIC.** At the observed tips, no active source workflow declares `schedule` or a push filter matching the proposed `upstream/*` refs. Suntory has Actions enabled, all actions allowed, default `GITHUB_TOKEN` read permissions, and workflow PR approval disabled. The API returned zero repository Actions secrets, environments, repository hooks, deployments, and rulesets. Pages metadata reports `has_pages=false` and the Pages endpoint returned 404. The organization-secrets endpoint returned 422 for this user-owned repository. GitHub App installation discovery returned 403. Default token permissions do not provide a blanket execution boundary for branch workflows.

**NOT_VERIFIED.** Vercel CLI had access to one scope, with no matching project in a project-name query. The connected Suntory project and preview conditions could not be read. No Cloudflare account/project credentials were available to establish its branch controls. An empty GitHub deployments list or absent repository hooks does not rule out third-party Git integrations. Repository owner can clear this gate with authoritative provider linkage showing no integration, or provider-side controls excluding `upstream/*` from both preview and production builds. Keep project settings and mirror contents intact until verified. [Vercel Git integration](https://vercel.com/docs/git) · [Cloudflare branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/) · [GitHub event rules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)

## Initial delta review

**VERIFIED_STATIC.** The direct upstream and Suntory `main` ancestry comparison returned `0 1`. Only `AGENTS.md` and `rules/project-rules.md` differ. There is no product delta in the #13 Stage 0 files. Prior merged upstream PRs [#149](https://github.com/LyraVoid/Shirone/pull/149), [#150](https://github.com/LyraVoid/Shirone/pull/150) and [#157](https://github.com/LyraVoid/Shirone/pull/157) were checked for related validation work. Review scope is limited to the fork delta and Stage 0 paths.

## F-96

| Static evidence | Result |
| --- | --- |
| [Pin-to-HEAD compare](https://github.com/yCENzh/shirones/compare/4291a59d63b3aa3e4b9a5e954c9b518598573724...4a7fffb37c8acf384754c383d6e5ddee2dd7594c) | `ahead_by=2`, `behind_by=0`, `files=[]` |
| Tree at both endpoints | `b9c483b0b93120758a1415fb09e6f5030fd00f81` |
| SHA-256 of `scripts/validate.mjs` at both endpoints | `004950193a32be328ce96e89b7aacab587d52f8b3aad190742f0bd3470f01333` |
| [Launcher and readiness loop](https://github.com/yCENzh/shirones/blob/4a7fffb37c8acf384754c383d6e5ddee2dd7594c/scripts/validate.mjs#L633-L697) | Inherits the environment and waits for the foreground `ready in` banner. An otherwise successful background start exits the launcher without emitting that banner |
| Direct issue and PR readback | 13 issues and PRs inspected in the earlier readback. [#12](https://github.com/yCENzh/shirones/pull/12) and [#13](https://github.com/yCENzh/shirones/pull/13) account for the unchanged-tree commits. No matching issue or PR for this symptom was returned by direct title/body filtering |

**VERIFIED_RUNTIME.** On Linux x64 with Node `v26.13.0`, pnpm `11.28.2` and Astro `7.4.13`, the exact launcher and readiness loop from observed HEAD flagged agent-mode startup as an early exit. Its detached dev server returned HTTP 200 for a throwaway loopback fixture. With `ASTRO_DEV_BACKGROUND=0`, the same loop saw `ready in` and the fixture was served. The probe exited 0 because both expected results were observed. The foreground flag was a control. Full tarball-consumer validation was not run in this pass. [Historical baseline evidence](../2026-11-28-baseline-quality/README.md)

F-96 stays `EXTERNAL` with [Suntory #12](https://github.com/markd3ng/Suntory/issues/12) and [R4 #5](https://github.com/markd3ng/Suntory/issues/5) linkage. The adopted pin is `4291a59d63b3aa3e4b9a5e954c9b518598573724`. Upstream contribution and merge evidence are pending.

## Project membership

Project #3 returned 15 items and one matching #15 item. The existing item moved from `Todo` to `In Progress` and the project readback confirmed the new status. #15 remains open as the tracking register.

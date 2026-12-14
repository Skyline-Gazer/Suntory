# Errata — Node 24 and the packed multilingual CI step (2026-12-14)

Appended under the archive's append-only policy. Nothing already archived is modified or removed; this
record corrects one factual statement in the authoritative corrected closeout.

## What was wrong

The authoritative corrected closeout (`consolidated-pre-alpha-2026-12-14-corrected.md`) §1 records run
`49074198271` failing on Node 22 at the step "Test multilingual feeds and sitemap from the packed
theme", then states that "Node 24 passed the same step". That statement is incorrect.

In `.github/workflows/build.yml`, that step runs only when `matrix.node == 22` (`if: matrix.node == 22`
on the step at lines 175–177). On Node 24 the step does not execute; GitHub Actions records it as
**skipped**, not success.

## Step-level evidence

Measured from the GitHub Actions API (`actions/runs/<run_id>/jobs`, `steps[].conclusion`):

| Run ID | Revision (`head_sha`) | Node 22 — packed multilingual step | Node 24 — packed multilingual step |
| --- | --- | --- | --- |
| `49074198271` | `2b0b1cb5ef57f4674e6e33af32365376d4452fca` | failure | skipped |
| `49076753868` | `c8c1c2170a89032491fcc078a90ac9af7609af0d` | success | skipped |
| `49138965444` | `352e4388e5ee061baf090021f2416002f0d04023` | success | skipped |

On each run, the Node 24 **Astro Build** job can still conclude **success** because other matrix steps
that are not gated to Node 22 ran and passed; the packed multilingual step never ran on Node 24, so
its conclusion does not indicate execution.

## Supersession

For the claim that Node 24 executed and passed the packed multilingual step, `consolidated-pre-alpha-2026-12-14-corrected.md` is superseded by this errata only. All other statements in the corrected closeout remain as archived.

Readers should not infer from a green Node 24 job name alone that `bash scripts/r8-packed-test.sh` ran on
Node 24. Packed multilingual feed and sitemap proof in CI remains gated to Node 22 at this product
baseline.

## R8 contract text

Any proposal to amend the frozen R8 contract or acceptance wording to reflect Node-matrix coverage is
still awaiting Project Owner approval. Until that approval is recorded, the frozen R8 contract clause
text remains as archived; this errata records CI execution facts only and does not amend, approve, or
resolve that clause.
# WP-L5-I4B contract delta v1.3 — where RED evidence is retained, and F6's browser coverage (2026-12-13)

Amends `docs/wp-l5-i4b-contract.md` (`9d997bf3…`), delta v1.1 (`366797a4…`) and delta v1.2
(`01614dcb…`). Additive only.

## 1. Why this delta exists

The round-3 gate failed the candidate on one finding: "no retained RED captures ship with the
candidate". The captures exist. They are in the Contractor's own scratch at
`.scratch/evidence/red-reconstruct/` — six files, each opening with a `# command:` line and closing
with the shell's own `exit=` value — which is exactly what contract §7 asks for ("command, exit code,
log path under the worker's own scratch, and the digest of the log computed after it is final").

The ambiguity is mine: delta v1.1 §7 wrote "a candidate without retained RED captures fails §4", and
"retained" can be read as "committed to the branch". Base contract §7 already answers it the other
way. This delta states the rule once, so the same ambiguity cannot fail the next WP.

This delta does **not** lower the substantive bar. The requirement that each behaviour-changing
assertion genuinely fails for its intended predicate before the change is unchanged, and the gate
must still prove it by re-running rather than by reading a transcript.

## 2. The rule

RED and GREEN captures are retained evidence, not product artifacts.

- A capture is retained when it exists durably — the Contractor's own scratch, or the gate's own
  scratch for a capture the gate reconstructs — and records the command line and the shell's own
  exit status, taken in the same shell and not read after a pipe.
- The Contractor's report names each capture's path and the digest of the file after it is final.
- Committing captures to the repository is **not** required and is not an acceptance criterion. A
  candidate is not failed for their absence from the branch.
- The gate must re-derive at least one capture itself. A transcript it did not produce is not
  acceptance evidence, whether or not it is committed.

## 3. F6 must be covered in Playwright

Contract §3 sets F6 at browser level: "the retained keyboard paths listed in F6 still work". F6 names
five paths — Enter/Space toggle, ArrowDown opens and focuses the first item, ArrowDown/ArrowUp cycle,
Escape closes and returns focus to the trigger, and a click outside closes. The round-3 spec covers
Enter, Escape, and ArrowDown open/cycle. Space toggle, ArrowUp cycling and the click-outside close
must be asserted in the Playwright spec, not verified by hand.

## 4. Unchanged

Everything else: the base contract, delta v1.1 and delta v1.2 in full, including F2's server-render
level and F1's restated level. A candidate whose F1 evidence is only a source-text match still fails.

## 5. Acceptance effect

The gate evaluates the candidate against the base contract plus v1.1, v1.2 and this delta. The §4
evidence finding of the round-3 gate is withdrawn as a contract misreading; the candidate is judged
again on a new head that adds the F6 browser coverage. A candidate whose RED does not actually fire
for its predicate still fails, whichever way the capture is stored.

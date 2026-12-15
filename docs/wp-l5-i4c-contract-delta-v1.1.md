# WP-L5-I4C contract delta v1.1 — evidence paths and candidate identity (2026-12-13)

Amends `docs/wp-l5-i4c-contract.md` (`21cd6514…`). Issued after the first contractor round produced
a pull request whose receipt and RED captures live under `receipts/`, a path §1 does not list.

## 1. Why

`WP-L5-I4C` §8 requires a receipt at `receipts/wp-l5-i4c-contractor-<date>.json` and §4 requires RED
captures retained with their command and exit status. §1 lists only `scripts/`, `tests/` and the
contract itself, so it never permitted the receipt or the captures to be committed, and it gave no
rule for what a receipt names when it cannot name the commit that contains it.

## 2. §1 write scope, extended

Permitted in addition to §1's existing list:

- `receipts/wp-l5-i4c-contractor-2026-12-13.json` — the receipt §8 requires.
- `receipts/captures/wp-l5-i4c-*.txt` — captured command output only: each file is raw output of a
  documented command, with its command line and exit status. No source code, no product change.

Nothing else under `receipts/` is permitted.

## 3. Candidate identity

A receipt cannot contain the SHA of the commit that contains it. The rule is therefore:

- the receipt names, as `candidate`, the **last commit that changes product or test code**;
- the receipt states explicitly that the commit carrying the receipt and the captures changes only
  files under `receipts/`, and names the branch it is on;
- the gate evaluates the branch tip, and verifies that the only difference between the named
  candidate and the tip is under `receipts/` — `git diff --name-only <named> <tip>` must list nothing
  else. A tip that differs in any other path makes the receipt's evidence stale and is a finding.

## 4. Acceptance effect

No requirement changes. The gate evaluates the same C1–C5 and the same retained obligations, plus the
identity check in §3.

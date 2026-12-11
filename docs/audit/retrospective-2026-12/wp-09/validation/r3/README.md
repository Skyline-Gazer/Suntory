# G09 validation receipts

The authoritative receipts for this delivery are [validation-tip.json](validation-tip.json)
and [controls-tip.json](controls-tip.json). The validator's `git_commit` and the
controls' `tested_commit` both pin `d0eaecb48054822857621d25fdf33ca99519078e`.
This is the tested commit and the parent of the receipt commit.

Both pins resolve on origin. Before the receipt commit, `git ls-remote origin refs/heads/audit/rea-2026-12`
returned the line below. The pinned commit remains reachable from the advertised branch tip after the fast-forward.

```text
d0eaecb48054822857621d25fdf33ca99519078e	refs/heads/audit/rea-2026-12
```

At the pinned commit, all 15 validator checks passed with no skips. All 15 negative
controls fired the check they name. `finish.py --step regen` left `git status --porcelain` empty.

[validation-trial.json](validation-trial.json) and [controls-trial.json](controls-trial.json)
are superseded. Their pin, `ce94abbd989de96c703fc31cd21f6c1cc78497e4`, is on no ref and
absent from origin, so a fresh clone cannot resolve it.

The r2 receipts are preserved under [validation/superseded/](../superseded/).
[validation.json](../superseded/validation.json) records six checks and has no commit pin.
[controls-results.json](../superseded/controls-results.json) records one control.
Neither is authoritative for this delivery.

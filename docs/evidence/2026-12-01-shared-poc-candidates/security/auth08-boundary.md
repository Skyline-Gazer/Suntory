# AUTH-08 boundary for the candidates

AUTH-08 (limited security remediation SEC-R11-02/04/12/16) is authorized and running concurrently
against the product `dev` line. The candidates in this directory are **not** that work.

- C0/C1/C2 are built from a fresh minimal candidate tree at product baseline
  `9df2a1a2ebe895c277ea267434476acff7758fd6` plus candidate-only files under `poc/shared-poc/`.
- No AUTH-08 product fix, branch, commit or generated file is included in the candidate bytes.
- The candidate records presence/absence per fix in `security-fix-presence.tsv`. It does not claim
  that any security gate passed.
- If a later AUTH-08 fix must be exercised by a candidate, create a separately versioned derivative
  (for example `0.0.0-poc.3`) with its own source SHA, provenance and checksums, and rerun the
  affected gates. Never replace C1/C2 or reuse `0.0.0-poc.1`/`0.0.0-poc.2` for changed bytes.
- Candidate security evidence is candidate evidence, not product security acceptance. Q-SP,
  OD-01 and ICR-OD-11 remain OPEN; SP-10/SP-12 security subgates remain unexecuted.

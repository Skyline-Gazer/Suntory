# Evidence — Document Governance

- **Created:** 2026-11-28
- **Source baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Governance migration report](../../reports/2026-11-28-document-governance-report.md)

## Evidence

- [GitHub ref and commit verification](metrics/github-ref-verification.json) — VERIFIED_STATIC: normalized metadata from actual GitHub REST responses, not a fabricated terminal log.
- Query endpoints: `GET /repos/markd3ng/Suntory/branches/main`, `/branches/audit-and-analysis`, `/commits/{sha}`, `/branches?per_page=100`, `/pulls?state=open&per_page=100`. Git Trees were compared before the rewrite. No shell commands were executed.
- Limitations: local Git state, CI execution, Project V2 updates, tags and deployment settings not verified. The former commits may still be addressable by SHA; they are not in the new main ancestry.

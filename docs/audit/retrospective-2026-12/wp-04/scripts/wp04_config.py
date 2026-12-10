"""Shared constants for REA-WP-04 Audit-03."""
from __future__ import annotations

import os

WP04_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP04_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
BASELINE_TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
WP04_BASE_COMMIT = "6de9a1df2ee59b6dce3c84743539dc4cdf1afb9d"

G01_PRODUCER = "c6065984489456d3901028f0a256385adc7509c7"
G01_MANIFEST_SHA256 = "df343d944b37d7bb3b42322c3efd22fff85e16cfd2afc5350d1f0ecb309fe598"
G01_EVIDENCE_SHA256 = "b57813528ac413e6ad9583d25ed7052cb56827ab58b74cc7e66effc533cbb5ca"

G02_PRODUCER = "84c2da120f4d99e2f43a620a73aab4758b87cf89"
G02_MANIFEST_SHA256 = "8eefa7ea6001725096da25adcfe86dfb55cb41c6260f1c0211924496436b41f5"
G02_EVIDENCE_SHA256 = "e0da15cf3179197773e206f3df4d9dcfdadb80c0beadaa7bf0397ae87f1322a0"

G03_PRODUCER = "b45d7d97a7c328ffae2cbf6e3556ed2092a70de8"
G03_MANIFEST_SHA256 = "147db135f70856578ce5572510e8625ad96be9c13ea751d487fec73d1f4fc4e6"
G03_EVIDENCE_SHA256 = "749f3dff030c7e3441471b50f1fa7c76b67e8c19a52651aa347c192a24a4266c"

ROUND2_CLOSEOUT_SHA = "84e06ad5cce7da3546ef87e1f64fccbf1e654ebe"
L5_READINESS_SHA = "75e2350a23ff10fd765d4845882fe490d080a7d6"

DAG_PATH = "docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json"
R2_WP_SPEC_PATH = (
	"docs/analysis/2026-12-02-round2-neon-planning-closeout/03-corrected-work-package-specifications.md"
)
L5_PACKAGES_PATH = (
	"docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md"
)
L5_DISPATCH_PATH = (
	"docs/specs/2026-12-06-l5-implementation-readiness/04-wave1a-dispatch-payloads.md"
)

WP01_INVENTORY = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/decision-requirement-inventory.tsv",
)

ORCA_SESSION = "orca_session_id:872d6dee-0836-4092-bdf9-3ae4cd91fe34"
PRINCIPAL_MODEL = "composer-2.5"

CONTRACT_FIELDS = (
	"requirements",
	"exclusions",
	"write_scope",
	"semantic_dependencies",
	"acceptance_criteria",
	"wp_gate",
	"negative_controls",
	"tdd",
	"independent_qa",
)

L5_WP_IDS = tuple(f"L5-WP-{s}" for s in ("01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11A", "11B", "11C"))

# Substrings required in VERIFIED *-CF:* anchor quotes (field-owned bullets, not write-scope drift).
L5_CF_FIELD_ANCHOR_LABELS: dict[str, tuple[str, ...]] = {
	"requirements": ("Stable ID",),
	"exclusions": ("Exclusions",),
	"write_scope": ("Single-Writer Scope",),
	"semantic_dependencies": ("Dependencies",),
	"acceptance_criteria": ("RED→GREEN", "TDD RED"),
	"wp_gate": ("CONFIRMED", "PROVISIONAL_L5_GATE"),
	"negative_controls": ("Negative Controls",),
	"independent_qa": ("Independent QA Criteria",),
	"tdd": ("RED→GREEN", "TDD RED"),
}

R2_CF_FIELD_ANCHOR_LABELS: dict[str, tuple[str, ...]] = {
	"requirements": ("Engineering objective",),
	"exclusions": ("Forbidden modification scope",),
	"write_scope": ("Exclusive `owned_paths`",),
	"semantic_dependencies": ("Prerequisites & dependency type",),
	"acceptance_criteria": ("Acceptance criteria",),
	"wp_gate": ("Prerequisites & dependency type", "GATE-AUTH"),
	"negative_controls": ("Negative tests",),
	"independent_qa": ("Independent Reviewer requirements",),
	"tdd": ("Acceptance criteria",),
}

SHARD_WRITE_ROOT = os.path.join(WP04_ROOT, "shards")
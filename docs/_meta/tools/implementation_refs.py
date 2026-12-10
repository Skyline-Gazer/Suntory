"""Implementation disposition helpers and static maps."""

from __future__ import annotations

from pick_impl_path import pick_impl_path

FORBIDDEN_IMPL_PATHS = frozenset(
    {"docs/architecture.md", "docs/performance-baseline.md"}
)

REA_PRODUCER: dict[str, tuple[str, str]] = {
    "REA-WP-01": (
        "c6065984489456d3901028f0a256385adc7509c7",
        "docs/audit/retrospective-2026-12/wp-01/attempt-02/report.md",
    ),
    "REA-WP-02": (
        "84c2da120f4d99e2f43a620a73aab4758b87cf89",
        "docs/audit/retrospective-2026-12/wp-02/attempt-04/scripts/run_negative_controls.py",
    ),
    "REA-WP-03": (
        "afd0fb1c7a8671cbc25a240691c5a6313b8e44f7",
        "docs/audit/retrospective-2026-12/wp-03/report.md",
    ),
    "REA-WP-04": (
        "755104205d3363afc6d3f5b2560d7990378b9471",
        "docs/audit/retrospective-2026-12/wp-04/validation.json",
    ),
}

L5_IMPLEMENTATION: dict[str, tuple[str, str]] = {
    "L5-WP-01": ("edd5bc9450c1d1b0e11c83b245653d544eff32cd", "https://github.com/Skyline-Gazer/Suntory/pull/100"),
    "L5-WP-02": ("336dbe1a0c0f144196e6d2154b938433866f23c2", "https://github.com/Skyline-Gazer/Suntory/pull/99"),
    "L5-WP-03": ("a17ef58c972e53b9cedcddcc2b7571f000f5d613", "https://github.com/Skyline-Gazer/Suntory/pull/98"),
    "L5-WP-04": ("3703835200d38fa0a8effd24f86adeb4069f716f", "https://github.com/Skyline-Gazer/Suntory/pull/101"),
    "L5-WP-05": ("3fdbd34550ce35e64e556d80853fe2bd0a6d9113", "https://github.com/Skyline-Gazer/Suntory/pull/104"),
    "L5-WP-06": ("47f6d13d09d8b72e9189b10c986b1c47195fbcd0", "https://github.com/Skyline-Gazer/Suntory/pull/102"),
    "L5-WP-07": ("176e57366326a350e092e8383aaf2ada5463c278", "https://github.com/Skyline-Gazer/Suntory/pull/108"),
    "L5-WP-08": ("641ad5148bc3d989135639007a0c3daf783537e2", "https://github.com/Skyline-Gazer/Suntory/pull/109"),
    "L5-WP-09": ("8ca5e4d44c5737230a3d221532dd9b18b76cb9b7", "https://github.com/Skyline-Gazer/Suntory/pull/110"),
    "L5-WP-10": ("a0babe4ad812cf56bb3e6237aa152c8657ec91c1", "https://github.com/Skyline-Gazer/Suntory/pull/111"),
    "L5-WP-11A": ("c005c5bd5e574bf84d28cebd297f06da072f0a55", "https://github.com/Skyline-Gazer/Suntory/pull/112"),
    "L5-WP-11B": ("e0e7868ee4dde2021a8fdd8922b96e06302ea591", "https://github.com/Skyline-Gazer/Suntory/pull/113"),
    "L5-WP-11C": ("c8b3c13495d969da621df49d4135c0ec080cb7b3", "https://github.com/Skyline-Gazer/Suntory/pull/117"),
}

# Native B2 id -> implementation commit SHA (attempt branch tip or archive/attempt peel).
R2_IMPL_SHA: dict[str, str] = {
    "B2-W0-ERRATA": "cf174c97ae0db7abcedd78614b83e21db93fe8da",
    "B2-W0-TOOLCHAIN": "b4051d41c3127701be5951ced9cf8dfd6b215897",
    "B2-W0-PERF-BASE": "bf08b2857821c90364317fb94ba9b63f758c45ee",
    "B2-W0-GM-POC": "e6188087af5bf95f294a6ccd221dc3773e4d024a",
    "B2-W0-FAULT-POC": "7faf71e7673b447cc513c81ad3461a15af3b54cf",
    "B2-W1-CONFIG-DIAG-SEC": "ac6a01c2b7bec63017e7da135e0929d3666b5ed8",
    "B2-W1-TAX-ID-LEGACY": "3d5d38d75da27d1837b2d5b3691fc8cf6b4138ef",
    "B2-W1-ATTACH-CONTAIN": "7f7e5efd5c4490b549277d69dd4b56c6a6946db1",
    "B2-W1-SURFACES-FEEDS-INDEX": "783886795f76cff02815f9e7023b79fe6a33cb25",
    "B2-W1-PAGEFIND": "607011d142cd695d28fb9663677334819b1bb815",
    "B2-W2-CANDIDATE-INTEGRATE": "456e92a991409386cdf2d6f21d99390ac049e2ee",
    "B2-W3-QPKG-QUAL": "3cf81e2c90886ad048fc638fe5f1b1aaa228f57b",
    "B2-W4-SP01": "6f20f8334be253fbd9e34e3c868a210805a08bbf",
    "B2-W4-SP02": "7b0c66e5049bf5173f034e81293bca753e8fd131",
    "B2-W4-SP03": "2523aabf1ce7d7d65f41835e361fcfe6a072d453",
    "B2-W4-SP04": "f13d76aad64c6202fc8a53e010f710bea99bf3c2",
    "B2-W4-SP05": "c373513739dcc9f9886c4846f101b5bb3b89a19d",
    "B2-W4-SP06": "85dac9fc50712b2bc1dcff1fdad19861a96c2995",
    "B2-W4-SP07-BASE": "59f423557dce6626d70d803d5713929f74ef217e",
    "B2-W4-SP08": "818e0cbf266b05588645570dc462818feb0cc8ea",
    "B2-W4-SP09-BASE": "17e4177a909332f9f3dcbfce6fc5551cf550d64e",
    "B2-W4-SP10": "d26ce8222c2434c7edc4e70be6357153d12322b4",
    "B2-W4-SP11": "032268a1aea9563f929fd399365aed15dd32a348",
    "B2-W4-SP12": "405d2ad4dcb0087085f3c195eca03ee7f6e31029",
    "B2-W4-C3-ROUTERS": "52ddf8a2c821ef75d0c9d3d7f55fbda862a16dbd",
    "B2-W5-SP07-INCR": "91746ca69bfacbb3ea78b7a58fa142eb6a760ac6",
    "B2-W5-OD10-BRIEF": "624b70124760e6df0ac40f72ae11f061cbd90866",
    "B2-W5-PERF-PROPOSAL": "2160e92ec699e5d8d3e0cba5af8c4c7816be2ebd",
    "B2-W6-OD08-BRIEF": "76c784c43f218085e34c9715898f3f76216e608b",
    "B2-W6-SP09-FINAL": "d80dc66205277a5a4f864cd5bbc53f28d9f36ba7",
    "B2-W6-SP11-BUDGET-GATE": "1a9c26db2da71868eeb28003719ebadfdfb3ebbe",
    "B2-W7-CONSOLIDATE": "30efa8d1ece28ae689f8ab0e8b29282c20a0b465",
    "B2-W7-FINAL-ACCEPT": "9354b3b0b9d83b8e89b621b4e7fe7f76aed87d4d",
    "B2-W6B-ROUTER-INTEGRATE": "4718623628c5286ada6ac77b9ff387b8df91a2d1",
    "B2-W6B-QPKG-QUAL": "d399b2cbb6e08095ff0e3e938600fed74b462fb2",
    "B2-W6B-REGRESSION-GATES": "fdd05ea119388267d795cd181b5fba8e8a32c497",
}

def _attempt_tag_slug(native_id: str) -> str:
    slug = native_id.lower().replace("_", "-")
    if native_id == "B2-W6B-REGRESSION-GATES":
        slug = "b2-w6b-regression"
    return f"archive/attempt/{slug}/tip-2026-12-10"


R2_ATTEMPT_TAG: dict[str, str] = {
    nid: _attempt_tag_slug(nid) for nid in R2_IMPL_SHA
}

REA_AUDIT_NA = "REA audit work package; producer output is audit documentation on audit/rea-2026-12, not product code on dev."

PHASE1_NA = "Phase-1 scope/planning closeout (P1–P4); no single implementation commit—acceptance is closeout validation bundles on audit-and-analysis."

GATE_NA = "External or authorization gate; no product implementation commit—edges and Owner comments define authorization."

FIREFLY_IMPL_SHA = "f456ab77833a857b9d63cd544c19eb45d9588c89"


def impl_real(sha: str, path: str, pr: str | None = None, attempt_tag: str | None = None) -> dict:
    out: dict = {"disposition": "REAL", "sha": sha, "path": path}
    if pr:
        out["pr"] = pr
    if attempt_tag:
        out["attempt_tag"] = attempt_tag
    return out


def impl_na(reason: str) -> dict:
    return {"disposition": "NOT_APPLICABLE", "reason": reason}


def impl_missing(reason: str, search_record: str) -> dict:
    return {
        "disposition": "EVIDENCE_MISSING",
        "reason": reason,
        "search_record": search_record,
    }


def implementation_for_entry(entry_id: str, native_id: str | None, phase: str) -> dict:
    if entry_id == "FIREFLY-BASELINE":
        sha = FIREFLY_IMPL_SHA
        return impl_real(
            sha,
            pick_impl_path(sha),
            pr="https://github.com/Skyline-Gazer/Suntory/commit/f456ab77833a857b9d63cd544c19eb45d9588c89",
        )
    if entry_id.startswith("PHASE1-"):
        return impl_na(PHASE1_NA)
    if entry_id in REA_PRODUCER:
        sha, path = REA_PRODUCER[entry_id]
        return impl_real(sha, path)
    if entry_id.startswith("REA-WP-"):
        return impl_na(
            f"{entry_id} not started on REA tip; no producer handoff commit in docs/audit/retrospective-2026-12/."
        )
    if entry_id.startswith("GATE-"):
        return impl_na(GATE_NA)
    if entry_id == "SPEC-L5-2026-12-06":
        return impl_na("SPEC/PLAN revision row; L5 implementation tracked per L5-WP-* package rows.")
    if entry_id.startswith("WP-L5-") and native_id:
        if native_id in L5_IMPLEMENTATION:
            sha, pr = L5_IMPLEMENTATION[native_id]
            return impl_real(sha, pick_impl_path(sha), pr=pr)
    if entry_id.startswith("WP-R2-") and native_id:
        if native_id in R2_IMPL_SHA:
            sha = R2_IMPL_SHA[native_id]
            return impl_real(
                sha,
                pick_impl_path(sha),
                attempt_tag=R2_ATTEMPT_TAG.get(native_id),
            )
    return impl_missing(
        f"No implementation mapping for {entry_id}",
        f"implementation_for_entry fallback; native_id={native_id!r} phase={phase!r}",
    )
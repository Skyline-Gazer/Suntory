# REA-WP-06 — Audit-05 test contracts (remediation r1)

## Coverage

Total rows: 1211

| Family | Denominator |
| --- | ---: |
| ARTIFACT | 14 |
| TEST_CASE | 88 |
| CI_STEP | 4 |
| GATE_SCRIPT | 4 |
| MERGE_TREE | 57 |
| REQ_ASSERTION | 1044 |
| CONTROL | 0 |

## Disposition summary

| Disposition | Count |
| --- | ---: |
| ACTIVE | 151 |
| ASSERTION_GAP | 530 |
| DELETED | 4 |
| MAPPED | 27 |
| N/A_BY_DESIGN | 487 |
| WEAKENED | 12 |

## Verdict semantics

verdict=FINDING when finding_id is set (criterion not satisfied or unwired); verdict=VERIFIED when the row's disposition is accurately recorded with no finding_id.

## Findings (OD-09 record only)

| finding_id | stable_id | disposition | evidence_id | severity | proposed_repair |
| --- | --- | --- | --- | --- | --- |
| FIND-WP06-ART:0005 | ART:0005 | WEAKENED | EV-WP06-T3-00002 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-ART:0013 | ART:0013 | DELETED | EV-WP06-T3-00007 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-GATE:003 | GATE:003 | WEAKENED | EV-WP06-T4-00007 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-MERGE:0050 | MERGE:0050 | ACTIVE | EV-WP06-T4-00058 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0001 | RA:0001 | ASSERTION_GAP | EV-WP06-T5-00001 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0002 | RA:0002 | ASSERTION_GAP | EV-WP06-T5-00002 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0003 | RA:0003 | ASSERTION_GAP | EV-WP06-T5-00003 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0004 | RA:0004 | ASSERTION_GAP | EV-WP06-T5-00004 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0005 | RA:0005 | ASSERTION_GAP | EV-WP06-T5-00005 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0006 | RA:0006 | ASSERTION_GAP | EV-WP06-T5-00006 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0007 | RA:0007 | ASSERTION_GAP | EV-WP06-T5-00007 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0008 | RA:0008 | ASSERTION_GAP | EV-WP06-T5-00008 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0009 | RA:0009 | ASSERTION_GAP | EV-WP06-T5-00009 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0010 | RA:0010 | ASSERTION_GAP | EV-WP06-T5-00010 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0011 | RA:0011 | ASSERTION_GAP | EV-WP06-T5-00011 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0012 | RA:0012 | ASSERTION_GAP | EV-WP06-T5-00012 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0013 | RA:0013 | ASSERTION_GAP | EV-WP06-T5-00013 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0014 | RA:0014 | ASSERTION_GAP | EV-WP06-T5-00014 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0015 | RA:0015 | ASSERTION_GAP | EV-WP06-T5-00015 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0016 | RA:0016 | ASSERTION_GAP | EV-WP06-T5-00016 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0018 | RA:0018 | ASSERTION_GAP | EV-WP06-T5-00018 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0019 | RA:0019 | ASSERTION_GAP | EV-WP06-T5-00019 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0020 | RA:0020 | ASSERTION_GAP | EV-WP06-T5-00020 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0022 | RA:0022 | ASSERTION_GAP | EV-WP06-T5-00022 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0026 | RA:0026 | ASSERTION_GAP | EV-WP06-T5-00026 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0027 | RA:0027 | ASSERTION_GAP | EV-WP06-T5-00027 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0028 | RA:0028 | ASSERTION_GAP | EV-WP06-T5-00028 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0030 | RA:0030 | ASSERTION_GAP | EV-WP06-T5-00030 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0031 | RA:0031 | ASSERTION_GAP | EV-WP06-T5-00031 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0032 | RA:0032 | ASSERTION_GAP | EV-WP06-T5-00032 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0034 | RA:0034 | ASSERTION_GAP | EV-WP06-T5-00034 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0035 | RA:0035 | ASSERTION_GAP | EV-WP06-T5-00035 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0036 | RA:0036 | ASSERTION_GAP | EV-WP06-T5-00036 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0039 | RA:0039 | ASSERTION_GAP | EV-WP06-T5-00039 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0041 | RA:0041 | ASSERTION_GAP | EV-WP06-T5-00041 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0043 | RA:0043 | ASSERTION_GAP | EV-WP06-T5-00043 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0045 | RA:0045 | ASSERTION_GAP | EV-WP06-T5-00045 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0046 | RA:0046 | ASSERTION_GAP | EV-WP06-T5-00046 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0047 | RA:0047 | ASSERTION_GAP | EV-WP06-T5-00047 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0048 | RA:0048 | ASSERTION_GAP | EV-WP06-T5-00048 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0050 | RA:0050 | ASSERTION_GAP | EV-WP06-T5-00050 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0051 | RA:0051 | ASSERTION_GAP | EV-WP06-T5-00051 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0053 | RA:0053 | ASSERTION_GAP | EV-WP06-T5-00053 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0054 | RA:0054 | ASSERTION_GAP | EV-WP06-T5-00054 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0055 | RA:0055 | ASSERTION_GAP | EV-WP06-T5-00055 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0056 | RA:0056 | ASSERTION_GAP | EV-WP06-T5-00056 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0057 | RA:0057 | ASSERTION_GAP | EV-WP06-T5-00057 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0060 | RA:0060 | ASSERTION_GAP | EV-WP06-T5-00060 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0061 | RA:0061 | ASSERTION_GAP | EV-WP06-T5-00061 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0062 | RA:0062 | ASSERTION_GAP | EV-WP06-T5-00062 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0063 | RA:0063 | ASSERTION_GAP | EV-WP06-T5-00063 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0065 | RA:0065 | ASSERTION_GAP | EV-WP06-T5-00065 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0070 | RA:0070 | ASSERTION_GAP | EV-WP06-T5-00070 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0073 | RA:0073 | ASSERTION_GAP | EV-WP06-T5-00073 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0075 | RA:0075 | ASSERTION_GAP | EV-WP06-T5-00075 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0077 | RA:0077 | ASSERTION_GAP | EV-WP06-T5-00077 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0078 | RA:0078 | ASSERTION_GAP | EV-WP06-T5-00078 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0080 | RA:0080 | ASSERTION_GAP | EV-WP06-T5-00080 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0081 | RA:0081 | ASSERTION_GAP | EV-WP06-T5-00081 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0082 | RA:0082 | ASSERTION_GAP | EV-WP06-T5-00082 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0098 | RA:0098 | ASSERTION_GAP | EV-WP06-T5-00098 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0099 | RA:0099 | ASSERTION_GAP | EV-WP06-T5-00099 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0100 | RA:0100 | ASSERTION_GAP | EV-WP06-T5-00100 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0101 | RA:0101 | ASSERTION_GAP | EV-WP06-T5-00101 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0102 | RA:0102 | ASSERTION_GAP | EV-WP06-T5-00102 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0103 | RA:0103 | ASSERTION_GAP | EV-WP06-T5-00103 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0104 | RA:0104 | ASSERTION_GAP | EV-WP06-T5-00104 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0105 | RA:0105 | ASSERTION_GAP | EV-WP06-T5-00105 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0106 | RA:0106 | ASSERTION_GAP | EV-WP06-T5-00106 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0107 | RA:0107 | ASSERTION_GAP | EV-WP06-T5-00107 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0108 | RA:0108 | ASSERTION_GAP | EV-WP06-T5-00108 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0109 | RA:0109 | ASSERTION_GAP | EV-WP06-T5-00109 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0110 | RA:0110 | ASSERTION_GAP | EV-WP06-T5-00110 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0111 | RA:0111 | ASSERTION_GAP | EV-WP06-T5-00111 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0112 | RA:0112 | ASSERTION_GAP | EV-WP06-T5-00112 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0113 | RA:0113 | ASSERTION_GAP | EV-WP06-T5-00113 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0114 | RA:0114 | ASSERTION_GAP | EV-WP06-T5-00114 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0115 | RA:0115 | ASSERTION_GAP | EV-WP06-T5-00115 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0116 | RA:0116 | ASSERTION_GAP | EV-WP06-T5-00116 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0117 | RA:0117 | ASSERTION_GAP | EV-WP06-T5-00117 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0118 | RA:0118 | ASSERTION_GAP | EV-WP06-T5-00118 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0119 | RA:0119 | ASSERTION_GAP | EV-WP06-T5-00119 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0120 | RA:0120 | ASSERTION_GAP | EV-WP06-T5-00120 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0121 | RA:0121 | ASSERTION_GAP | EV-WP06-T5-00121 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0122 | RA:0122 | ASSERTION_GAP | EV-WP06-T5-00122 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0123 | RA:0123 | ASSERTION_GAP | EV-WP06-T5-00123 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0124 | RA:0124 | ASSERTION_GAP | EV-WP06-T5-00124 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0125 | RA:0125 | ASSERTION_GAP | EV-WP06-T5-00125 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0126 | RA:0126 | ASSERTION_GAP | EV-WP06-T5-00126 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0127 | RA:0127 | ASSERTION_GAP | EV-WP06-T5-00127 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0128 | RA:0128 | ASSERTION_GAP | EV-WP06-T5-00128 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0129 | RA:0129 | ASSERTION_GAP | EV-WP06-T5-00129 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0130 | RA:0130 | ASSERTION_GAP | EV-WP06-T5-00130 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0131 | RA:0131 | ASSERTION_GAP | EV-WP06-T5-00131 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0132 | RA:0132 | ASSERTION_GAP | EV-WP06-T5-00132 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0133 | RA:0133 | ASSERTION_GAP | EV-WP06-T5-00133 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0134 | RA:0134 | ASSERTION_GAP | EV-WP06-T5-00134 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0135 | RA:0135 | ASSERTION_GAP | EV-WP06-T5-00135 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0136 | RA:0136 | ASSERTION_GAP | EV-WP06-T5-00136 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0137 | RA:0137 | ASSERTION_GAP | EV-WP06-T5-00137 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0138 | RA:0138 | ASSERTION_GAP | EV-WP06-T5-00138 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0139 | RA:0139 | ASSERTION_GAP | EV-WP06-T5-00139 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0140 | RA:0140 | ASSERTION_GAP | EV-WP06-T5-00140 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0158 | RA:0158 | ASSERTION_GAP | EV-WP06-T5-00158 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0159 | RA:0159 | ASSERTION_GAP | EV-WP06-T5-00159 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0160 | RA:0160 | ASSERTION_GAP | EV-WP06-T5-00160 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0161 | RA:0161 | ASSERTION_GAP | EV-WP06-T5-00161 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0162 | RA:0162 | ASSERTION_GAP | EV-WP06-T5-00162 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0163 | RA:0163 | ASSERTION_GAP | EV-WP06-T5-00163 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0164 | RA:0164 | ASSERTION_GAP | EV-WP06-T5-00164 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0173 | RA:0173 | ASSERTION_GAP | EV-WP06-T5-00173 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0174 | RA:0174 | ASSERTION_GAP | EV-WP06-T5-00174 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0175 | RA:0175 | ASSERTION_GAP | EV-WP06-T5-00175 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0176 | RA:0176 | ASSERTION_GAP | EV-WP06-T5-00176 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0177 | RA:0177 | ASSERTION_GAP | EV-WP06-T5-00177 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0178 | RA:0178 | ASSERTION_GAP | EV-WP06-T5-00178 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0179 | RA:0179 | ASSERTION_GAP | EV-WP06-T5-00179 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0180 | RA:0180 | ASSERTION_GAP | EV-WP06-T5-00180 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0181 | RA:0181 | ASSERTION_GAP | EV-WP06-T5-00181 | unwired/deleted/gap | REA-WP-06 |
| FIND-WP06-RA:0182 | RA:0182 | ASSERTION_GAP | EV-WP06-T5-00182 | unwired/deleted/gap | REA-WP-06 |

… and 427 additional finding rows; see evidence.jsonl.

### Named findings

- **FIND-WP06-ART:0005 / TC:0015–0019** — `legacy-gallery-guard.test.mjs` exists at B but has no CI or package script invocation (WEAKENED).
- **FIND-WP06-TC:0006–0010** — `check-doc-links.test.mjs` is only reachable via `pnpm test:links`; CI runs `check:links` script, not the test module (WEAKENED).
- **FIND-WP06-ART:0013 / TC:0081–0083** — `EncryptedSurfaces.spec.ts` deleted before B; last seen at pinned historical commit.
- **Merge-tree** — rows with `finding_id` where PR CI ran on `pull_request` head only (see MERGE:\* evidence).

## Limitations

- G03/G04 receipt requirements without product-level assertions remain ASSERTION_GAP or N/A_BY_DESIGN; mapping uses literal test/receipt anchors only.
- Historical CI success is HISTORICAL_PASS event evidence only (OD-07).
- Independent QA owns gate verdict.

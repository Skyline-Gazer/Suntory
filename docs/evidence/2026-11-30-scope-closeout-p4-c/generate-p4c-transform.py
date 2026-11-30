#!/usr/bin/env python3
"""P4-C upstream remapping final reconciliation pipeline.

Deterministic transform over FROZEN P3 TSVs (docs/evidence/2026-11-30-scope-closeout-p3
@ 6185a544d21481a48a83f7d33ac9fec4012d0236, copied byte-identically into frozen-inputs/).

Closes the three P3 Freeze binding errata (#4 comment 7279996046):
  P4-E-P3-01  reproducible integrated generation/transform with corrected logic,
              tested against the actual frozen output; no regeneration from the
              stale generator (frozen-inputs/generate-remapping.py is evidence only).
  P4-E-P3-02  executable downstream filters with the literal applicability enum and an
              explicit retained_subset_adoption_candidate clause; counts computed
              from rows, never hard-coded.
  P4-E-P3-03  per-edge security evidence precision: direct-defect labels require
              specific source evidence; unsupported labels are downgraded.

Running the script twice must produce byte-identical outputs (see verification/).
Frozen P3 files, other worktrees, product code are never written.
"""
import csv, json, hashlib, os, re, collections, sys

HERE = os.path.dirname(os.path.abspath(__file__))
FI = os.path.join(HERE, 'frozen-inputs')
P3_SHA = '6185a544d21481a48a83f7d33ac9fec4012d0236'
P1_SHA = 'a4d32fbb38ef3912e0ba699d801bb1c8aa32f225'
P2_SHA = 'b9f1d003f7cb9b44c2b26bace13abcc5592f423a'
BASE_SHA = '422cf31e7aa0b4d5dda851062f13c31a34928b59'
# Evidence hashes of the final P1/P2 files and the P3 verification copies (recorded
# independently, see provenance.tsv; the pipeline does not re-read P1/P2 worktrees).
P1_FINAL_PROPOSAL_SHA = 'd103f7068bae338e17818dab9486cc68a2bdb07dcf7f29206fbfeb9861b20a5f'
P1_P3COPY_SHA = '3021628d1309d343a7b4a68ae08fbae154f13d070d9dc535a1491293d06d79b2'
P2_FINAL_LEDGER_SHA = 'a470ce1994c270f7960843b83e95f9e3bef3381858165cb3354a65638ae2e3f8'
P2_P3COPY_LEDGER_SHA = '23988c685b0aecb2cf9582720601d892eff44d1f99e29a50aff7122da6f24cb8'
P2_FINAL_OPTIONAL_SHA = '232e816b3f35b5def73257a4d6893ef75c0c2132415b9ae928eb1f823c5262ce'

FROZEN_HASHES = {  # byte identity of frozen inputs vs git show 6185a544 (P3 SHA256SUMS subset)
    'downstream-filters.tsv': '7b6c51a92aa144852afe4336d6381cf8ac249ce7082c8ad832a3c75b5b26b73d',
    'screening-cross-tab.tsv': 'c73fbe3e2aa9d47994c517230668bea013e8d7ceb3ab35e11bf52686167a73f0',
    'security-traceability.tsv': '5bd37c7525492d403301c266353f2607b5ef331629f682ed5ab8878037bed351',
    'upstream-issue-scope-remapping.tsv': '37c50dae669621a51e91529b72acc643b4cf015b427122da3b0bea5d5d3f048e',
    'upstream-pr-scope-remapping.tsv': 'fd10a924920388b5c1929890e76b675508dfd6e14acad6e6f8c5e1644615e5ae',
    'upstream-scope-delta.tsv': None, 'shared-security-dependency-register.tsv': None,
    'optional-activation-register.tsv': None, 'targeted-verification-register.tsv': None,
    'source-manifest.tsv': None, 'generate-remapping.py': None, 'validate-remapping.py': None,
}

def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()

def rd(path, d='\t'):
    with open(path, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f, delimiter=d))

def write_tsv(path, rows, fields):
    with open(path, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=fields, delimiter='\t', lineterminator='\n', extrasaction='ignore')
        w.writeheader()
        for r in rows:
            w.writerow({k: str(r.get(k) if r.get(k) is not None else '').replace('\r', ' ').replace('\n', ' ').replace('\t', ' ') for k in fields})

# ---------------------------------------------------------------- frozen input checks
for name, expected in FROZEN_HASHES.items():
    p = os.path.join(FI, name)
    got = sha256(p)
    if expected and got != expected:
        sys.exit(f'FROZEN INPUT MISMATCH: {name} {got} != {expected}')
with open(os.path.join(FI, 'SHA256SUMS')) as f:
    for line in f:
        h, name = line.strip().split(maxsplit=1)
        name = name.strip()
        if name == 'SHA256SUMS':
            continue
        if sha256(os.path.join(FI, name)) != h:
            sys.exit(f'FROZEN INPUT MISMATCH vs SHA256SUMS: {name}')

issues = rd(os.path.join(FI, 'upstream-issue-scope-remapping.tsv'))
prs = rd(os.path.join(FI, 'upstream-pr-scope-remapping.tsv'))
sec_trace = rd(os.path.join(FI, 'security-traceability.tsv'))
sec_by = {r['sec_id']: r for r in sec_trace}

# ============================================================== P4-E-P3-03 security evidence precision
# Per-edge adjudication of every DIRECT_DEFECT_EVIDENCE edge in the frozen data.
# Rule: an edge stays DIRECT_DEFECT only when the record's frozen source evidence
# (g3_evidence anchor / g3_note / original_reason) specifically supports the SEC's
# defect mechanism. Feature intersection or title keywords alone are NOT direct
# defect evidence -> downgrade to DIRECT_FEATURE_SECURITY_EXPOSURE (record DIRECT on
# the SEC feature) or SHARED_DEPENDENCY_EXPOSURE (record relation SHARED_DEPENDENCY).
SEC_SURFACE = {
    'SEC-R11-01': 'protected card renderer body fallback for private/draft (P2 PoC-A)',
    'SEC-R11-02': 'VNDB build-time fetch/write path traversal (P2 PoC-C1)',
    'SEC-R11-03': 'legacy read-only decrypt / new crypto absence (P2 PoC-B)',
    'SEC-R11-05a': 'JSON-LD safe serialization, no </script> injection (P2 VERIFIED_STATIC)',
    'SEC-R11-05c': 'TOC innerHTML injection (P2 VERIFIED_STATIC)',
    'SEC-R11-06': 'Memos/dynamic route/fetch/innerHTML injection (P2 VERIFIED_STATIC dataflow)',
    'SEC-R11-07': 'CDN asset SRI/pin for analytics/music external scripts (P2 VERIFIED_STATIC)',
    'SEC-R11-08': 'external integration timeout/retry ceiling (P2 VERIFIED_STATIC)',
    'SEC-R11-08e': 'dead MeiliSearch master key exposure (P2 VERIFIED_STATIC)',
    'SEC-R11-10a': 'OG image path containment (P2 VERIFIED_STATIC)',
    'SEC-R11-10b': 'font src path containment (P2 VERIFIED_STATIC)',
    'SEC-R11-11': 'analytics/comments OPTIONAL default-off / zero-request good practice (P2 GOOD_PRACTICE_RETAIN)',
    'SEC-R11-11b': 'comments/guestbook pageKey server/build validation (P2 VERIFIED_STATIC)',
    'SEC-R11-11c': 'referrer policy / noopener (P2 GOOD_PRACTICE_RETAIN)',
    'SEC-R11-12': 'packaging protection private/files/publishConfig + tarball audit (P2 VERIFIED_STATIC)',
    'SEC-R11-13': 'album noindex, surface removed with F-50 (P2 PoC-A)',
    'SEC-R11-14b': 'encryption metadata boundary docs / legacy migration (P2 VERIFIED_STATIC)',
    'SEC-R11-14c': 'ciphertext length / sessionStorage password (P2 VERIFIED_STATIC)',
    'SEC-R11-15': 'album urls.txt/cover/_astro resource leak, surface removed with F-50 (P2 PoC-D4)',
}
# Edges RETAINED as direct-defect under the C-F1 strict rule: same component/feature
# surface or file path is NOT the same defect mechanism; only records whose frozen
# evidence names the exact defect mechanism stay. No minimum retention.
RETAIN_DIRECT_DEFECT = {
    ('PR', '86', 'SEC-R11-08e'): 'PR title/note name the exact defect mechanism: removal of the client-side MeiliSearch master key configuration; direct evidence of the key-exposure mechanism and its remediation.',
}
# Record-specific downgrade rationales (all other downgrades use the generic rationale).
SPECIFIC_DOWNGRADE = {
    # C-F1 re-adjudication of the former retained edges: same component/feature surface
    # or file path is not the same defect mechanism.
    ('SEC-R11-01', '606'): 'record evidences wiki-link description output behavior for locked articles, not the protected-card renderer body-fallback mechanism; same F-34 component family, different defect mechanism.',
    ('SEC-R11-01', '623'): 'record is a paragraph-level protected-content feature gap (g3 GAP, feature not implemented); EncryptedContent.astro is the same component but the record does not evidence the protected-card body-fallback mechanism.',
    ('SEC-R11-02', '540'): 'record evidences VNDB page implementation; src/pages/vndb.astro is the same component as the PoC-C1 traversal surface but the record does not evidence the path-traversal mechanism itself.',
    ('SEC-R11-02', '542'): 'record evidences VNDB page implementation (g3 evidence anchor is .gitignore); same component as the PoC-C1 traversal surface but no path-traversal mechanism evidence.',
    ('SEC-R11-03', '623'): 'record evidences a paragraph-level protected-content feature gap, not the legacy read-only decrypt / new-crypto-absence mechanism of PoC-B.',
    ('SEC-R11-05a', '592'): 'record evidences that BlogPosting JSON-LD output exists, not unsafe serialization or </script> injection; same serialization surface, no defect mechanism evidence.',
    ('SEC-R11-06', '595'): 'record evidences adoption of marked-based rendering for Memos content, not an HTML injection defect; same rendering surface, no injection mechanism evidence.',
    ('SEC-R11-06', '596'): 'record evidences adding the marked library, not an HTML injection defect; same rendering surface, no injection mechanism evidence.',
    ('SEC-R11-06', '599'): 'record evidences a Memos parent-filter functional bug, not the route/fetch/innerHTML injection mechanism.',
    ('SEC-R11-06', '600'): 'record is the fix for the #599 Memos parent-filter functional bug, not the route/fetch/innerHTML injection mechanism.',
    ('SEC-R11-08e', '81'): 'record evidences generic index-script configuration/security hardening; the dead master-key exposure mechanism is not specifically evidenced.',
    ('SEC-R11-08e', '83'): 'record evidences generic index-script configuration/security hardening; the dead master-key exposure mechanism is not specifically evidenced.',
    ('SEC-R11-14b', '623'): 'record evidences a paragraph-level protected-content feature gap, not the encryption metadata boundary documentation mechanism.',
    ('SEC-R11-14c', '623'): 'record evidences a paragraph-level protected-content feature gap, not the ciphertext length / sessionStorage password mechanism.',
    ('SEC-R11-05a', '738'): 'record evidences protected-post metadata (sitemap/OG) exposure, not the JSON-LD </script> serialization mechanism.',
    ('SEC-R11-05c', '32'): 'record evidences mobile TOC layout/pio message box, not TOC innerHTML injection.',
    ('SEC-R11-05c', '639'): 'record evidences FloatingTOC max-height clipping, not innerHTML injection.',
    ('SEC-R11-05c', '452'): 'record evidences mobile TOC click-outside UX, not innerHTML injection.',
    ('SEC-R11-06', '726'): 'record evidences dynamic sidebar time display, not the route/fetch/innerHTML injection mechanism.',
    ('SEC-R11-10a', '738'): 'record evidences sitemap/OG metadata exposure, not OG image path containment.',
    ('SEC-R11-10a', '592'): 'record evidences JSON-LD structured data, not OG image path containment.',
    ('SEC-R11-10b', '337'): 'record evidences a noReferrer regex meta-character fix, not the font src containment mechanism; record stays security-relevant on a different surface.',
    ('SEC-R11-13', '229'): 'record implements the removed gallery surface; frozen evidence does not evidence the album noindex defect.',
    ('SEC-R11-13', '699'): 'record evidences gallery mobile back-button UI, not the album noindex defect.',
    ('SEC-R11-15', '229'): 'record implements the removed gallery surface; frozen evidence does not evidence the urls.txt/cover resource leak.',
    ('SEC-R11-15', '699'): 'record evidences gallery mobile back-button UI, not the resource-leak defect.',
    ('SEC-R11-11', '715'): 'code-group tab comments feature request (F-38 primary); mapped to comment security only via F-44 feature intersection.',
    ('SEC-R11-11b', '715'): 'code-group tab comments feature request; no pageKey validation evidence.',
    ('SEC-R11-11c', '715'): 'code-group tab comments feature request; no referrer/noopener evidence.',
    ('SEC-R11-11', '345'): 'comment background-image feature/style PR (closed unmerged); no relation to default-off/zero-request obligation; SEC-R11-11 is GOOD_PRACTICE_RETAIN, not a confirmed defect.',
    ('SEC-R11-11', '346'): 'comment background-image feature/style PR (duplicate of #345); no default-off/zero-request evidence.',
    ('SEC-R11-11', '347'): 'comment background-image feature/style PR; no default-off/zero-request evidence.',
    ('SEC-R11-11', '348'): 'comment background-image configuration guide PR; no default-off/zero-request evidence.',
    ('SEC-R11-11b', '345'): 'comment background-image PR; no pageKey validation evidence.',
    ('SEC-R11-11b', '346'): 'comment background-image PR; no pageKey validation evidence.',
    ('SEC-R11-11b', '347'): 'comment background-image PR; no pageKey validation evidence.',
    ('SEC-R11-11b', '348'): 'comment background-image guide PR; no pageKey validation evidence.',
    ('SEC-R11-11c', '345'): 'comment background-image PR; no referrer/noopener evidence.',
    ('SEC-R11-11c', '346'): 'comment background-image PR; no referrer/noopener evidence.',
    ('SEC-R11-11c', '347'): 'comment background-image PR; no referrer/noopener evidence.',
    ('SEC-R11-11c', '348'): 'comment background-image guide PR; no referrer/noopener evidence.',
}

CLASS_RANK = {'DIRECT_DEFECT_EVIDENCE': 4, 'DIRECT_FEATURE_SECURITY_EXPOSURE': 3,
              'SHARED_DEPENDENCY_EXPOSURE': 2, 'FEATURE_ASSOCIATED_RISK': 1}

# Parse every frozen per-record edge and apply verdicts.
frozen_direct_defect_edges = []   # (record_type, upstream_number, sec_id) from frozen data
for rows, typ in ((prs, 'PR'), (issues, 'ISS')):
    for r in rows:
        for part in (r.get('security_relations') or '').split(';'):
            part = part.strip()
            if part:
                sec, cls = part.rsplit(':', 1)
                if cls == 'DIRECT_DEFECT_EVIDENCE':
                    frozen_direct_defect_edges.append((typ, r['upstream_number'], sec))

rec_index = {r['upstream_number']: r for r in prs}
rec_index.update({r['upstream_number']: r for r in issues})


verdict = {}   # (record_type, upstream_number, sec_id) -> (verdict, class_after, rationale)
for typ, num, sec in frozen_direct_defect_edges:
    key = (typ, num, sec)
    if key in RETAIN_DIRECT_DEFECT:
        verdict[key] = ('RETAIN_DIRECT_DEFECT', 'DIRECT_DEFECT_EVIDENCE', RETAIN_DIRECT_DEFECT[key])
        continue
    # Downgrade class derives from the record's frozen relation to the SEC features.
    feats = set(re.findall(r'F-\d+', sec_by[sec]['related_features']))
    rels = {p.split(':', 1)[0]: p.split(':', 1)[1]
            for p in rec_index[num]['scope_relations'].split(';') if ':' in p}
    rel = [rels[f] for f in feats if f in rels]
    if 'DIRECT' in rel:
        dverdict, dclass = 'DOWNGRADE_DIRECT_FEATURE', 'DIRECT_FEATURE_SECURITY_EXPOSURE'
    elif 'SHARED_DEPENDENCY' in rel:
        dverdict, dclass = 'DOWNGRADE_SHARED_EXPOSURE', 'SHARED_DEPENDENCY_EXPOSURE'
    else:
        dverdict, dclass = 'DOWNGRADE_FEATURE_ASSOCIATED', 'FEATURE_ASSOCIATED_RISK'
    why = SPECIFIC_DOWNGRADE.get((sec, num))
    if not why:
        why = ('record relation to the SEC feature is %s; frozen evidence does not name the defect mechanism (%s); feature intersection only.'
               % ('/'.join(rel) or 'none', SEC_SURFACE[sec]))
    verdict[key] = (dverdict, dclass, why)
assert len(frozen_direct_defect_edges) == len(set(frozen_direct_defect_edges)), \
    'duplicate (record_type, upstream_number, sec_id) triples in frozen direct-defect edges'
# sanity: verdict covers every frozen direct-defect edge (full triple set)
for edge in frozen_direct_defect_edges:
    assert edge in verdict, edge

SECURITY_COLS = ['security_relevant', 'security_direct_defect', 'security_feature_exposure',
                 'security_shared_exposure', 'security_evidence_class', 'security_relations',
                 'security_direct_defect_refs', 'security_direct_feature_refs',
                 'security_feature_associated_refs', 'security_shared_refs']
CHANGED_COLS = {'security_direct_defect', 'security_feature_exposure', 'security_shared_exposure',
                'security_evidence_class', 'security_relations', 'security_direct_defect_refs',
                'security_direct_feature_refs', 'security_feature_associated_refs',
                'security_shared_refs', 'applicability_flags'}

diff_cells = []  # difference evidence: every changed cell (errata 01 requirement)

def recompute_record(r, is_pr):
    """Apply edge verdicts to one record's security columns; return changed-field list."""
    rel_parts = [p.strip() for p in (r['security_relations'] or '').split(';') if p.strip()]
    new_rel = []
    for part in rel_parts:
        sec, cls = part.rsplit(':', 1)
        key = (('PR' if is_pr else 'ISS'), r['upstream_number'], sec)
        if key in verdict and cls == 'DIRECT_DEFECT_EVIDENCE':
            new_rel.append(f'{sec}:{verdict[key][1]}')
        else:
            new_rel.append(part)
    classes = [p.rsplit(':', 1)[1] for p in new_rel]
    dd = [p.rsplit(':', 1)[0] for p in new_rel if p.rsplit(':', 1)[1] == 'DIRECT_DEFECT_EVIDENCE']
    df = [p.rsplit(':', 1)[0] for p in new_rel if p.rsplit(':', 1)[1] == 'DIRECT_FEATURE_SECURITY_EXPOSURE']
    sh = [p.rsplit(':', 1)[0] for p in new_rel if p.rsplit(':', 1)[1] == 'SHARED_DEPENDENCY_EXPOSURE']
    fa = [p.rsplit(':', 1)[0] for p in new_rel if p.rsplit(':', 1)[1] == 'FEATURE_ASSOCIATED_RISK']
    ev = ('DIRECT_DEFECT_EVIDENCE' if dd else
          'DIRECT_FEATURE_SECURITY_EXPOSURE' if df else
          'SHARED_DEPENDENCY_EXPOSURE' if sh else
          'FEATURE_ASSOCIATED_RISK' if fa else 'NOT_SECURITY')
    updates = {
        'security_direct_defect': 'Y' if dd else 'N',
        'security_feature_exposure': 'Y' if (df or fa) else 'N',
        'security_shared_exposure': 'Y' if sh else 'N',
        'security_evidence_class': ev,
        'security_relations': ';'.join(new_rel),
        'security_direct_defect_refs': ';'.join(dd),
        'security_direct_feature_refs': ';'.join(df),
        'security_feature_associated_refs': ';'.join(fa),
        'security_shared_refs': ';'.join(sh),
    }
    flags = [f for f in (r['applicability_flags'] or '').split(';') if f]
    if updates['security_feature_exposure'] == 'Y' and 'FEATURE_SEC_EXPOSURE' not in flags:
        flags.append('FEATURE_SEC_EXPOSURE')
    if updates['security_shared_exposure'] == 'Y' and 'SHARED_SECURITY_EXPOSURE' not in flags:
        flags.append('SHARED_SECURITY_EXPOSURE')
    updates['applicability_flags'] = ';'.join(flags)
    key = r.get('pr_key') or r.get('issue_key')
    changed = {}
    for col, val in updates.items():
        if (r.get(col) or '') != val:
            changed[col] = val
            diff_cells.append({'record': key, 'column': col, 'frozen_value': r.get(col) or '',
                               'p4_value': val,
                               'reason': 'P4-E-P3-03 security evidence precision reconciliation (per-edge verdict in security-evidence-reconciliation.tsv)'})
    return changed

for r in prs:
    r.update(recompute_record(r, True))
for r in issues:
    r.update(recompute_record(r, False))

# Per-SEC recomputation from the P4 record edges.
sec_stats = {}
for rows, typ in ((prs, 'PR'), (issues, 'ISS')):
    for r in rows:
        for part in (r['security_relations'] or '').split(';'):
            part = part.strip()
            if not part:
                continue
            sec, cls = part.rsplit(':', 1)
            st = sec_stats.setdefault(sec, {'DIRECT_DEFECT_EVIDENCE': [], 'DIRECT_FEATURE_SECURITY_EXPOSURE': [],
                                            'SHARED_DEPENDENCY_EXPOSURE': [], 'FEATURE_ASSOCIATED_RISK': []})
            st[cls].append(r['upstream_number'])
for sec in sec_stats:
    for k in sec_stats[sec]:
        sec_stats[sec][k] = sorted(set(sec_stats[sec][k]), key=int)

for row in sec_trace:
    sid = row['sec_id']
    st = sec_stats.get(sid, {k: [] for k in CLASS_RANK})
    row['p4_direct_defect_records'] = ','.join(st['DIRECT_DEFECT_EVIDENCE'])
    row['p4_direct_defect_count'] = str(len(st['DIRECT_DEFECT_EVIDENCE']))
    row['p4_direct_feature_records'] = ','.join(st['DIRECT_FEATURE_SECURITY_EXPOSURE'])
    row['p4_direct_feature_count'] = str(len(st['DIRECT_FEATURE_SECURITY_EXPOSURE']))
    row['p4_feature_associated_records'] = ','.join(st['FEATURE_ASSOCIATED_RISK'])
    row['p4_feature_associated_count'] = str(len(st['FEATURE_ASSOCIATED_RISK']))
    row['p4_shared_dependency_records'] = ','.join(st['SHARED_DEPENDENCY_EXPOSURE'])
    row['p4_shared_dependency_count'] = str(len(st['SHARED_DEPENDENCY_EXPOSURE']))
    row['p4_evidence_class'] = ('DIRECT_DEFECT_EVIDENCE' if st['DIRECT_DEFECT_EVIDENCE'] else
                                'DIRECT_FEATURE_SECURITY_EXPOSURE' if st['DIRECT_FEATURE_SECURITY_EXPOSURE'] else
                                'SHARED_DEPENDENCY_EXPOSURE' if st['SHARED_DEPENDENCY_EXPOSURE'] else
                                'FEATURE_ASSOCIATED_RISK')
    row['p4_relation_summary'] = ('DIRECT_DEFECT=%d;DIRECT_FEATURE=%d;FEATURE_ASSOCIATED=%d;SHARED_DEPENDENCY=%d'
                                  % (len(st['DIRECT_DEFECT_EVIDENCE']), len(st['DIRECT_FEATURE_SECURITY_EXPOSURE']),
                                     len(st['FEATURE_ASSOCIATED_RISK']), len(st['SHARED_DEPENDENCY_EXPOSURE'])))
    downgrades = len([1 for (_t, _n, s) in verdict if s == sid and verdict[(_t, _n, s)][0].startswith('DOWNGRADE')])
    if downgrades:
        row['p4_reconciliation_note'] = (f'{downgrades} frozen direct-defect edges downgraded per P4-E-P3-03 '
                                         f'(original frozen class {row["p3_evidence_class"]}); P2 status, severity, obligations '
                                         f'and all 35 SEC states unchanged.')
    else:
        row['p4_reconciliation_note'] = ''

# ============================================================== write remapping outputs
OUT = HERE
write_tsv(os.path.join(OUT, 'upstream-issue-scope-remapping-p4.tsv'), issues,
          list(issues[0].keys()) + ['security_reconciliation_note'])
for r in issues:
    r['security_reconciliation_note'] = 'P4-E-P3-03: security edge classes reconciled; see security-evidence-reconciliation.tsv' if any(
        d['record'] == r['issue_key'] for d in diff_cells) else ''
write_tsv(os.path.join(OUT, 'upstream-issue-scope-remapping-p4.tsv'), issues,
          list(issues[0].keys()) + ['security_reconciliation_note'])
write_tsv(os.path.join(OUT, 'upstream-pr-scope-remapping-p4.tsv'), prs,
          list(prs[0].keys()) + ['security_reconciliation_note'])
for r in prs:
    r['security_reconciliation_note'] = 'P4-E-P3-03: security edge classes reconciled; see security-evidence-reconciliation.tsv' if any(
        d['record'] == r['pr_key'] for d in diff_cells) else ''
write_tsv(os.path.join(OUT, 'upstream-pr-scope-remapping-p4.tsv'), prs,
          list(prs[0].keys()) + ['security_reconciliation_note'])

# Per-edge reconciliation evidence table.
rec_rows = []
edge_index = {}
for rows, typ in ((prs, 'PR'), (issues, 'ISS')):
    for r in rows:
        for part in (r['security_relations'] or '').split(';'):
            part = part.strip()
            if part:
                edge_index[(typ, r['upstream_number'], part.rsplit(':', 1)[0])] = r
seen = set()
for typ, num, sec in frozen_direct_defect_edges:
    if (typ, num, sec) in seen:
        continue
    seen.add((typ, num, sec))
    r = edge_index[(typ, num, sec)]
    v, cls_after, why = verdict[(typ, num, sec)]
    rec_rows.append({
        'sec_id': sec, 'record': num, 'record_type': typ, 'record_title': r['title'],
        'record_g3_status': r['g3_status'], 'record_evidence_anchor': r['g3_evidence'],
        'record_note': r['g3_note'],
        'record_scope_relations': r['scope_relations'],
        'sec_surface': SEC_SURFACE[sec],
        'p2_evidence_class': sec_by[sec]['evidence'],
        'frozen_edge_class': 'DIRECT_DEFECT_EVIDENCE',
        'frozen_sec_evidence_class': sec_by[sec]['p3_evidence_class'],
        'p4_verdict': v, 'p4_edge_class': cls_after, 'rationale': why,
        'errata_ref': 'P4-E-P3-03 (#4 comment 7279996046)',
    })
write_tsv(os.path.join(OUT, 'security-evidence-reconciliation.tsv'), rec_rows, list(rec_rows[0].keys()))
write_tsv(os.path.join(OUT, 'security-traceability-p4.tsv'), sec_trace, list(sec_trace[0].keys()))

# Difference evidence: frozen vs P4, changed cells only.
write_tsv(os.path.join(OUT, 'diff-frozen-vs-p4.tsv'),
          sorted(diff_cells, key=lambda d: (d['record'], d['column'])),
          ['record', 'column', 'frozen_value', 'p4_value', 'reason'])

# ============================================================== P4-E-P3-02 executable filters
GAP_PARTIAL = ('GAP_FIX_CANDIDATE', 'PARTIAL_MISSING_PART')
LITERAL_SCOPE_ENUM = ('RETAIN_RELEVANT', 'OPTIONAL_RELEVANT', 'SHARED_FOUNDATION')
NO_DEFAULT_ADOPTION_TECH = ('COVERED_REFERENCE_ONLY', 'SUPERSEDED_SUCCESSOR_CHECK',
                            'OBSOLETE_SUCCESSOR_CHECK', 'NOT_APPLICABLE_ARCHIVE', 'UNKNOWN_TARGETED_VERIFY')

def adoption_expr(r):
    """Corrected ADOPTION_CANDIDATE expression (literal enum + retained-subset clause)."""
    ordinary = (r['applicability_primary'] in LITERAL_SCOPE_ENUM
                and r['adoption_candidate'] == 'Y'
                and r['technical_disposition'] in GAP_PARTIAL)
    split = (r['retained_subset_adoption_candidate'] == 'Y'
             and r['retained_subset_technical_disposition'] in GAP_PARTIAL)
    return ordinary, split

FILTERS = [
    ('ADOPTION_CANDIDATE', 'PR',
     "applicability_primary IN ('RETAIN_RELEVANT','OPTIONAL_RELEVANT','SHARED_FOUNDATION') AND adoption_candidate='Y' "
     "AND technical_disposition IN ('GAP_FIX_CANDIDATE','PARTIAL_MISSING_PART') "
     "OR (retained_subset_adoption_candidate='Y' AND retained_subset_technical_disposition IN ('GAP_FIX_CANDIDATE','PARTIAL_MISSING_PART'))",
     lambda r, is_pr: (adoption_expr(r)[0] or adoption_expr(r)[1]) if is_pr else False,
     'Corrected P4-E-P3-02: literal applicability enum (frozen expression used nonliteral RETAIN/OPTIONAL/SHARED) and explicit '
     'retained_subset_adoption_candidate clause (frozen expression excluded TRIM_RELATED retained subsets). Counts computed from rows. '
     'COVERED/SUPERSEDED/OBSOLETE/NOT_APPLICABLE/UNKNOWN cannot enter default adoption (technical gate GAP/PARTIAL only).'),
    ('FIX_CANDIDATE', 'Issue', "work_adoption='Y'",
     lambda r, is_pr: (not is_pr) and r['work_adoption'] == 'Y', ''),
    ('SECURITY_REMEDIATION', 'Both', "work_security_remediation='Y'",
     lambda r, is_pr: r['work_security_remediation'] == 'Y', ''),
    ('REMOVAL_VERIFICATION', 'Both', "work_removal_verification='Y'",
     lambda r, is_pr: r['work_removal_verification'] == 'Y', ''),
    ('SUCCESSOR_CHECK', 'Both', "work_successor_check='Y'",
     lambda r, is_pr: r['work_successor_check'] == 'Y', ''),
    ('REFERENCE_ONLY', 'Both', "work_reference_only='Y'",
     lambda r, is_pr: r['work_reference_only'] == 'Y', ''),
    ('OPTIONAL_GATED', 'Both', "work_optional_gated='Y'",
     lambda r, is_pr: r['work_optional_gated'] == 'Y', ''),
    ('PLANTUML_LOCAL_RESEARCH', 'Both', "work_plantuml_local_research='Y'",
     lambda r, is_pr: r['work_plantuml_local_research'] == 'Y', ''),
    ('TARGETED_VERIFICATION', 'Both', "work_targeted_verification='Y'",
     lambda r, is_pr: r['work_targeted_verification'] == 'Y', ''),
    ('SHARED_FOUNDATION', 'Both', "work_shared_foundation='Y'",
     lambda r, is_pr: r['work_shared_foundation'] == 'Y', ''),
    ('NO_PRODUCT_ACTION', 'Both', 'applicability_primary=OUT_OF_SCOPE',
     lambda r, is_pr: r['applicability_primary'] == 'OUT_OF_SCOPE', ''),
]

filt_rows = []
for fid, applies, expr, fn, note in FILTERS:
    ic = sum(1 for r in issues if fn(r, False))
    pc = sum(1 for r in prs if fn(r, True))
    if not note:
        note = 'Recomputed from rows by generate-p4c-transform.py; expression validated against every row.'
    filt_rows.append({'filter_id': fid, 'applies_to': applies, 'expression': expr,
                      'issue_count': ic, 'pr_count': pc, 'note': note})
write_tsv(os.path.join(OUT, 'downstream-filters-p4.tsv'), filt_rows, list(filt_rows[0].keys()))

# Adoption evidence: the computed candidate set, per-item (no hard-coded 38).
cand_rows = []
for r in prs:
    ordinary, split = adoption_expr(r)
    if ordinary or split:
        cand_rows.append({'upstream_number': r['upstream_number'], 'title': r['title'],
                          'applicability_primary': r['applicability_primary'],
                          'technical_disposition': r['technical_disposition'],
                          'candidate_kind': 'ORDINARY' if ordinary else 'RETAINED_SUBSET',
                          'retained_subset_technical_disposition': r['retained_subset_technical_disposition'],
                          'security_evidence_class': r['security_evidence_class'],
                          'g3_status': r['g3_status'], 'upstream_state': r['upstream_state'],
                          'note': 'Computed by generate-p4c-transform.py; candidate != adoption approval.'})
write_tsv(os.path.join(OUT, 'adoption-candidates-p4.tsv'), cand_rows, list(cand_rows[0].keys()))

# Cross-tabs (PR reproduced against frozen; issues computed for the first time).
def cross_tab(rows, scope_col, tech_col, screen_col, cand_col, primary_col):
    g = collections.Counter((r[scope_col], r[tech_col], r[screen_col], r[cand_col], r[primary_col]) for r in rows)
    return [{'scope': k[0], 'technical_disposition': k[1], 'adoption_screen': k[2],
             'adoption_candidate': k[3], 'work_primary': k[4], 'count': v}
            for k, v in sorted(g.items())]

ct_pr = cross_tab(prs, 'applicability_primary', 'technical_disposition', 'adoption_screen',
                  'adoption_candidate', 'downstream_work_item')
ct_is = cross_tab(issues, 'applicability_primary', 'technical_disposition', 'downstream_filters',
                  'adoption_candidate', 'downstream_work_item')
write_tsv(os.path.join(OUT, 'screening-cross-tab-pr-p4.tsv'), ct_pr, ['scope', 'technical_disposition', 'adoption_screen', 'adoption_candidate', 'work_primary', 'count'])
write_tsv(os.path.join(OUT, 'screening-cross-tab-issues-p4.tsv'), ct_is, ['scope', 'technical_disposition', 'downstream_filters', 'adoption_candidate', 'work_primary', 'count'])

# ============================================================== P4-E-P3-01 provenance + errata disposition
prov = [
    {'provenance_id': 'PV-01', 'item': 'P1 final frozen source', 'value': P1_SHA,
     'comparison': 'P3 verification copy p1-proposal-owner-delta.tsv (sha256 ' + P1_P3COPY_SHA + ') vs final P1 proposal-owner-delta.tsv (sha256 ' + P1_FINAL_PROPOSAL_SHA + ')',
     'result': 'DIFFERENT_WORDING_ONLY: rows D-07 (F-44 rationale) and D-12 (F-55 two-state wording) refined between the P3 snapshot and final P1; delta_id/feature_id/scope/direction identical. P4 binds the final P1 SHA.',
     'binding': 'P1=' + P1_SHA},
    {'provenance_id': 'PV-02', 'item': 'P2 final frozen source', 'value': P2_SHA,
     'comparison': 'P3 verification copy p2-residual-security-ledger.tsv (sha256 ' + P2_P3COPY_LEDGER_SHA + ') vs final P2 residual-handoff.tsv (sha256 ' + P2_FINAL_LEDGER_SHA + ')',
     'result': 'DIFFERENT_WORDING_ONLY: final P2 appends "synthetic legacy negative fixtures required in minimum PoC, full migration tooling may be deferred" to p2_reason of SEC-R11-01/03/06/13/14b/14c/15. 35 SEC IDs, related_features, dispositions and status_after_p2 identical; obligations unchanged (the addition strengthens negative-test requirements).',
     'binding': 'P2=' + P2_SHA},
    {'provenance_id': 'PV-03', 'item': 'P2 optional activation copy', 'value': P2_FINAL_OPTIONAL_SHA,
     'comparison': 'P3 verification copy p2-optional-activation-register.tsv vs final P2 optional-activation-register.tsv',
     'result': 'BYTE_IDENTICAL (sha256 ' + P2_FINAL_OPTIONAL_SHA + '). P3 source-manifest row pointed to 5876ccad (file not present at that revision); P4 pins the final accepted P2 SHA ' + P2_SHA + ' and the copied evidence hash.',
     'binding': 'P2=' + P2_SHA},
    {'provenance_id': 'PV-04', 'item': 'P3 final frozen source', 'value': P3_SHA,
     'comparison': 'frozen-inputs/ copies vs git show ' + P3_SHA + ' blobs and P3 SHA256SUMS',
     'result': 'BYTE_IDENTICAL for all copied inputs; P3 report/evidence frozen and never rewritten.',
     'binding': 'P3=' + P3_SHA},
    {'provenance_id': 'PV-05', 'item': 'legacy before-D1-D7 vs final P3', 'value': 'see P3 SHA256SUMS',
     'comparison': 'frozen-inputs/generate-remapping.py + verification/legacy-before-d1-d7/ TSVs vs final P3 TSVs',
     'result': 'STALE_GENERATOR_CONFIRMED: frozen generate-remapping.py still contains EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE (line 300), old security_fields and SHARED_FOUNDATION_REVIEW early returns (lines 432/448); final frozen TSVs carry corrected fields (merge_target, baseline_time_plausibility, p3_direct_defect_* columns). P4 does not execute the stale generator.',
     'binding': 'P3=' + P3_SHA},
    {'provenance_id': 'PV-06', 'item': 'SEC-R11-11 wording reconciliation', 'value': 'F-44,F-57,F-71',
     'comparison': 'SEC-R11-11/11b/11c related_features and evidence wording in P3 copy vs final P2 ledger',
     'result': 'IDENTICAL: F-44/F-57 KEEP with provider none, F-71 OPTIONAL; P2 GOOD_PRACTICE_RETAIN/RETAINED_SECURITY_FIX dispositions unchanged.',
     'binding': 'P2=' + P2_SHA},
    {'provenance_id': 'PV-07', 'item': 'F-55 activation mode', 'value': 'explicit enable; content-driven; default off; two-state',
     'comparison': 'F-55 row in P3 copy vs final P2 optional-activation-register; P1 copy D-12 vs final P1 D-12',
     'result': 'ACTIVATION_IDENTICAL between P3 copy and final P2; P1 wording refined (two-state acceptance explicit); P1=' + P1_SHA + ' is authoritative.',
     'binding': 'P1=' + P1_SHA + ';P2=' + P2_SHA},
    {'provenance_id': 'PV-08', 'item': 'preserved record inventory', 'value': '184 issues / 557 PRs / 20 deltas',
     'comparison': 'row counts and keys of frozen vs P4 TSVs',
     'result': 'PRESERVED: 184/184 issue keys, 557/557 PR keys, 20/20 P1 delta IDs with historical aliases; original G3 status/evidence/note, buckets and original keys untouched.',
     'binding': 'P3=' + P3_SHA},
    {'provenance_id': 'PV-09', 'item': 'baseline ancestry inventory', 'value': '6 VERIFIED_ANCESTOR / 263 TIME_PLAUSIBLE_NOT_VERIFIED / 288 NOT_APPLICABLE',
     'comparison': 'baseline_ancestry distribution frozen vs P4',
     'result': 'PRESERVED: 6 recorded compare-behind ancestry samples (incl. #304 plantuml target), 263 merged time-plausible NOT_VERIFIED, 288 not applicable; per-PR merge-commit ancestry NOT_VERIFIED.',
     'binding': 'P3=' + P3_SHA},
    {'provenance_id': 'PV-10', 'item': 'runtime equivalence + targeted verification', 'value': '557+184 runtime NOT_VERIFIED; 12 NEEDS_VERIFICATION (10 issues + 2 PRs)',
     'comparison': 'runtime_equivalence and applicability_primary distributions frozen vs P4',
     'result': 'PRESERVED: runtime equivalence NOT_VERIFIED for all 741 records; 12 NEEDS_VERIFICATION retained; no full upstream re-audit executed.',
     'binding': 'P3=' + P3_SHA},
]
write_tsv(os.path.join(OUT, 'provenance.tsv'), prov, ['provenance_id', 'item', 'value', 'comparison', 'result', 'binding'])

stats = {
    'frozen_direct_defect_edges': len(frozen_direct_defect_edges),
    'frozen_direct_defect_records': len({n for _t, n, _s in frozen_direct_defect_edges}),
    'retained_direct_defect_edges': sum(1 for v in verdict.values() if v[0] == 'RETAIN_DIRECT_DEFECT'),
    'downgraded_to_direct_feature': sum(1 for v in verdict.values() if v[0] == 'DOWNGRADE_DIRECT_FEATURE'),
    'downgraded_to_shared': sum(1 for v in verdict.values() if v[0] == 'DOWNGRADE_SHARED_EXPOSURE'),
    'downgraded_to_feature_associated': sum(1 for v in verdict.values() if v[0] == 'DOWNGRADE_FEATURE_ASSOCIATED'),
    'retained_direct_defect_records': len({n for (_t, n, _s), v in verdict.items() if v[0] == 'RETAIN_DIRECT_DEFECT'}),
    'ordinary_candidates': sum(1 for r in prs if adoption_expr(r)[0]),
    'retained_subset_candidates': sum(1 for r in prs if adoption_expr(r)[1]),
    'candidate_gap': sum(1 for r in prs if (adoption_expr(r)[0] or adoption_expr(r)[1]) and r['technical_disposition'] == 'GAP_FIX_CANDIDATE'),
    'candidate_partial': sum(1 for r in prs if (adoption_expr(r)[0] or adoption_expr(r)[1]) and r['technical_disposition'] == 'PARTIAL_MISSING_PART'),
}
errata = [
    {'errata_id': 'P4-E-P3-01', 'title': 'Reproducibility',
     'disposition': 'CLOSED_P4',
     'evidence': 'generate-p4c-transform.py is an independent P4-C transformation pipeline over frozen-inputs/ (byte-identical P3 copies); frozen stale generator (frozen-inputs/generate-remapping.py) retained as evidence and never executed; '
                 + str(len(diff_cells)) + ' changed cells recorded in diff-frozen-vs-p4.tsv; double-run reproducibility in verification/reproducibility.log.',
     'stats': json.dumps(stats, sort_keys=True)},
    {'errata_id': 'P4-E-P3-02', 'title': 'Executable screening',
     'disposition': 'CLOSED_P4',
     'evidence': 'downstream-filters-p4.tsv uses the literal applicability enum and an explicit retained_subset_adoption_candidate clause; counts computed from rows: %d ordinary + %d retained-subset = %d candidates (%d GAP + %d PARTIAL); per-item evidence in adoption-candidates-p4.tsv; candidate != adoption approval.'
                 % (stats['ordinary_candidates'], stats['retained_subset_candidates'],
                    stats['ordinary_candidates'] + stats['retained_subset_candidates'],
                    stats['candidate_gap'], stats['candidate_partial']),
     'stats': json.dumps({'ordinary': stats['ordinary_candidates'], 'retained_subset': stats['retained_subset_candidates'],
                          'gap': stats['candidate_gap'], 'partial': stats['candidate_partial']}, sort_keys=True)},
    {'errata_id': 'P4-E-P3-03', 'title': 'Security evidence precision',
     'disposition': 'CLOSED_P4',
     'evidence': 'security-evidence-reconciliation.tsv adjudicates all %d frozen direct-defect edges over %d records: %d edges retained with specific source evidence; downgraded: %d to DIRECT_FEATURE_SECURITY_EXPOSURE (incl. #345/#346/#347/#348 and issue #715 on SEC-R11-11/11b/11c), %d to SHARED_DEPENDENCY_EXPOSURE, %d to FEATURE_ASSOCIATED_RISK; downgrade class derives from the record relation to the SEC feature. All 35 SEC original states, severities and obligations preserved in security-traceability-p4.tsv.'
                 % (stats['frozen_direct_defect_edges'], stats['frozen_direct_defect_records'],
                    stats['retained_direct_defect_edges'], stats['downgraded_to_direct_feature'],
                    stats['downgraded_to_shared'], stats['downgraded_to_feature_associated']),
     'stats': json.dumps({k: stats[k] for k in ['frozen_direct_defect_edges', 'frozen_direct_defect_records',
                                                'retained_direct_defect_edges', 'retained_direct_defect_records',
                                                'downgraded_to_direct_feature', 'downgraded_to_shared',
                                                'downgraded_to_feature_associated']}, sort_keys=True)},
]
write_tsv(os.path.join(OUT, 'errata-disposition.tsv'), errata, ['errata_id', 'title', 'disposition', 'evidence', 'stats'])

# SHA256SUMS over the outputs (frozen inputs keep their own SHA256SUMS).
out_files = sorted(
    os.path.relpath(os.path.join(dirpath, f), OUT)
    for dirpath, dirs, files in os.walk(OUT) for f in files
    if os.path.relpath(os.path.join(dirpath, f), OUT) != 'SHA256SUMS'
    and not os.path.relpath(os.path.join(dirpath, f), OUT).startswith('frozen-inputs/'))
with open(os.path.join(OUT, 'SHA256SUMS'), 'w', encoding='utf-8') as f:
    for name in out_files:
        if name == 'SHA256SUMS':
            continue
        f.write(f'{sha256(os.path.join(OUT, name))}  {name}\n')

print('P4-C transform complete:',
      json.dumps({'diff_cells': len(diff_cells), 'edges': stats['frozen_direct_defect_edges'],
                  'records': stats['frozen_direct_defect_records'],
                  'kept': stats['retained_direct_defect_edges'],
                  'down_direct_feature': stats['downgraded_to_direct_feature'],
                  'down_shared': stats['downgraded_to_shared'],
                  'candidates_ordinary': stats['ordinary_candidates'],
                  'candidates_split': stats['retained_subset_candidates']}, sort_keys=True))

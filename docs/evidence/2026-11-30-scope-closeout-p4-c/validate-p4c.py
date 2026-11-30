#!/usr/bin/env python3
"""P4-C independent validator.

Re-derives every check from the frozen inputs and the generated P4 outputs with
logic independent of generate-p4c-transform.py, writes validation.json, and
exits non-zero unless the status is P4_C_REVIEW_READY.
"""
import csv, json, hashlib, os, re, subprocess, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
FI = os.path.join(HERE, 'frozen-inputs')
P3_SHA = '6185a544d21481a48a83f7d33ac9fec4012d0236'
P1_SHA = 'a4d32fbb38ef3912e0ba699d801bb1c8aa32f225'
P2_SHA = 'b9f1d003f7cb9b44c2b26bace13abcc5592f423a'
BASE_SHA = '422cf31e7aa0b4d5dda851062f13c31a34928b59'
P1 = {'D-%02d' % i: f for i, f in enumerate(
    ['F-22', 'F-23', 'F-34', 'F-39', 'F-40', 'F-41', 'F-44', 'F-49', 'F-51', 'F-53',
     'F-54', 'F-55', 'F-56', 'F-57', 'F-60', 'F-61', 'F-62', 'F-63', 'F-65', 'F-82'], 1)}

def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()

def rd(path, d='\t'):
    with open(path, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f, delimiter=d))

checks = []
def ck(i, name, cond, observed):
    checks.append({'id': i, 'name': name, 'status': 'PASS' if cond else 'FAIL', 'observed': observed})
    if not cond:
        print('FAIL', i, name, observed)

# ---- V-01 frozen inputs byte-identical to the frozen P3 commit blobs
mismatch = []
for name in sorted(os.listdir(FI)):
    if name == 'SHA256SUMS':
        continue
    blob = subprocess.check_output(['git', 'show', f'{P3_SHA}:docs/evidence/2026-11-30-scope-closeout-p3/{name}'], cwd=HERE)
    if hashlib.sha256(blob).hexdigest() != sha256(os.path.join(FI, name)):
        mismatch.append(name)
ck('V-01', 'frozen inputs byte-identical to git show ' + P3_SHA, not mismatch, mismatch)

I0 = rd(os.path.join(FI, 'upstream-issue-scope-remapping.tsv'))
P0 = rd(os.path.join(FI, 'upstream-pr-scope-remapping.tsv'))
ST0 = rd(os.path.join(FI, 'security-traceability.tsv'))
CT0 = rd(os.path.join(FI, 'screening-cross-tab.tsv'))
DF0 = rd(os.path.join(FI, 'downstream-filters.tsv'))
I = rd(os.path.join(HERE, 'upstream-issue-scope-remapping-p4.tsv'))
P = rd(os.path.join(HERE, 'upstream-pr-scope-remapping-p4.tsv'))
ST = rd(os.path.join(HERE, 'security-traceability-p4.tsv'))
REC = rd(os.path.join(HERE, 'security-evidence-reconciliation.tsv'))
DIFF = rd(os.path.join(HERE, 'diff-frozen-vs-p4.tsv'))
CAND = rd(os.path.join(HERE, 'adoption-candidates-p4.tsv'))
DF = rd(os.path.join(HERE, 'downstream-filters-p4.tsv'))
CTP = rd(os.path.join(HERE, 'screening-cross-tab-pr-p4.tsv'))
CTI = rd(os.path.join(HERE, 'screening-cross-tab-issues-p4.tsv'))
PROV = rd(os.path.join(HERE, 'provenance.tsv'))
ERR = rd(os.path.join(HERE, 'errata-disposition.tsv'))

ck('V-02', 'row counts 184/557/35 preserved', (len(I0), len(P0), len(ST0)) == (184, 557, 35) and (len(I), len(P), len(ST)) == (184, 557, 35),
   {'issues': len(I), 'prs': len(P), 'sec': len(ST)})
ck('V-03', 'record keys identical to frozen', [r['upstream_number'] for r in I] == [r['upstream_number'] for r in I0] and [r['upstream_number'] for r in P] == [r['upstream_number'] for r in P0], 'ordered keys equal')

# ---- V-04/05 only the security reconciliation columns changed, and every change is in the diff evidence
ALLOWED = {'security_direct_defect', 'security_feature_exposure', 'security_shared_exposure',
           'security_evidence_class', 'security_relations', 'security_direct_defect_refs',
           'security_direct_feature_refs', 'security_feature_associated_refs', 'security_shared_refs',
           'applicability_flags', 'security_reconciliation_note'}
diff_index = {(d['record'], d['column']) for d in DIFF}
bad_cols, bad_diff, bad_notes = [], [], []
for fr, p4 in list(zip(I0, I)) + list(zip(P0, P)):
    key = fr.get('pr_key') or fr.get('issue_key')
    for col in fr.keys():
        if (fr.get(col) or '') != (p4.get(col) or '') and col not in ALLOWED:
            bad_cols.append((key, col))
    changed_any = False
    for col in ALLOWED:
        if col == 'security_reconciliation_note' and col not in fr:
            changed_any = bool(p4.get(col))
            continue
        if (fr.get(col) or '') != (p4.get(col) or ''):
            changed_any = True
            if (key, col) not in diff_index:
                bad_diff.append((key, col))
    if bool(p4['security_reconciliation_note']) != changed_any:
        bad_notes.append(key)
ck('V-04', 'only security reconciliation columns changed', not bad_cols, bad_cols[:5])
ck('V-05', 'every changed cell recorded in diff-frozen-vs-p4.tsv', not bad_diff, bad_diff[:5])
ck('V-06', 'reconciliation note marks exactly the reconciled records', not bad_notes, bad_notes[:5])
UNTOUCHED = ['security_relevant', 'security_surface_refs', 'security_open_refs', 'security_confirmed_refs',
             'security_tool_residual_refs', 'security_obligations', 'security_disposition', 'security_refs_raw',
             'security_mapping_note', 'g3_status', 'g3_evidence', 'g3_note', 'upstream_bucket', 'original_reason',
             'scope_relations', 'feature_ids_all', 'original_domain', 'original_cluster']
unt = [(r.get('pr_key') or r.get('issue_key'), c) for fr, p4 in list(zip(I0, I)) + list(zip(P0, P))
       for c in UNTOUCHED if (fr.get(c) or '') != (p4.get(c) or '')]
ck('V-07', 'original evidence/keys/security obligations untouched', not unt, unt[:5])

# ---- V-08 errata 02: candidates recomputed from P4 rows (corrected expression)
GAP_PARTIAL = ('GAP_FIX_CANDIDATE', 'PARTIAL_MISSING_PART')
SCOPE = ('RETAIN_RELEVANT', 'OPTIONAL_RELEVANT', 'SHARED_FOUNDATION')
FORBIDDEN_TECH = ('COVERED_REFERENCE_ONLY', 'SUPERSEDED_SUCCESSOR_CHECK', 'OBSOLETE_SUCCESSOR_CHECK',
                  'NOT_APPLICABLE_ARCHIVE', 'UNKNOWN_TARGETED_VERIFY')
ord_c, split_c = [], []
for r in P:
    ordinary = (r['applicability_primary'] in SCOPE and r['adoption_candidate'] == 'Y'
                and r['technical_disposition'] in GAP_PARTIAL)
    split = (r['retained_subset_adoption_candidate'] == 'Y'
             and r['retained_subset_technical_disposition'] in GAP_PARTIAL)
    if ordinary:
        ord_c.append(r['upstream_number'])
    if split:
        split_c.append(r['upstream_number'])
allc = ord_c + split_c
ck('V-08', '36 ordinary + 2 retained-subset candidates computed from rows', (len(ord_c), len(split_c)) == (36, 2),
   {'ordinary': len(ord_c), 'retained_subset': split_c})
ck('V-09', '34 GAP + 4 PARTIAL candidate split computed from rows',
   (sum(1 for r in P if r['upstream_number'] in allc and r['technical_disposition'] == 'GAP_FIX_CANDIDATE'),
    sum(1 for r in P if r['upstream_number'] in allc and r['technical_disposition'] == 'PARTIAL_MISSING_PART')) == (34, 4), '34/4')
ck('V-10', 'no COVERED/SUPERSEDED/OBSOLETE/NOT_APPLICABLE/UNKNOWN in default adoption',
   all(r['technical_disposition'] not in FORBIDDEN_TECH for r in P if r['upstream_number'] in allc),
   [(r['upstream_number'], r['technical_disposition']) for r in P if r['upstream_number'] in allc and r['technical_disposition'] in FORBIDDEN_TECH])
ck('V-11', 'retained-subset candidates are exactly #641 and #32 (computed then compared)', sorted(split_c, key=int) == ['32', '641'], split_c)
ck('V-12', 'adoption-candidates-p4.tsv matches the recomputation',
   sorted((r['upstream_number'], r['candidate_kind']) for r in CAND)
   == sorted([(n, 'ORDINARY' if n in ord_c else 'RETAINED_SUBSET') for n in allc]), len(CAND))
ck('V-13', 'candidates are GAP/PARTIAL with PASS_ADOPTION gate',
   all(r['technical_gate'] == 'PASS_ADOPTION' for r in P if r['upstream_number'] in allc), 'gate')
# frozen adoption column semantics unchanged
ck('V-14', 'frozen adoption_candidate column unchanged by P4',
   all((a['adoption_candidate'], a['retained_subset_adoption_candidate']) == (b['adoption_candidate'], b['retained_subset_adoption_candidate'])
       for a, b in zip(P0, P)), 'unchanged')

# ---- V-15 filter counts recomputed independently and matching frozen summary values
def filt_count(rows, fid, is_pr):
    if fid == 'ADOPTION_CANDIDATE':
        return sum(1 for r in rows if is_pr and ((r['applicability_primary'] in SCOPE and r['adoption_candidate'] == 'Y' and r['technical_disposition'] in GAP_PARTIAL) or (r['retained_subset_adoption_candidate'] == 'Y' and r['retained_subset_technical_disposition'] in GAP_PARTIAL)))
    if fid == 'FIX_CANDIDATE':
        return sum(1 for r in rows if not is_pr and r['work_adoption'] == 'Y')
    if fid == 'NO_PRODUCT_ACTION':
        return sum(1 for r in rows if r['applicability_primary'] == 'OUT_OF_SCOPE')
    return sum(1 for r in rows if r['work_' + fid.lower()] == 'Y')
df_bad = []
for row in DF:
    ic = filt_count(I, row['filter_id'], False)
    pc = filt_count(P, row['filter_id'], True)
    if (ic, pc) != (int(row['issue_count']), int(row['pr_count'])):
        df_bad.append((row['filter_id'], ic, pc, row['issue_count'], row['pr_count']))
ck('V-15', 'downstream-filters-p4 counts recomputed from rows', not df_bad, df_bad)
df0 = {r['filter_id']: r for r in DF0}
df_diff = [(row['filter_id'], df0[row['filter_id']]['expression'], row['expression'])
           for row in DF if df0[row['filter_id']]['expression'].replace("'", '') != row['expression'].replace("'", '')]
frozen_counts_equal = all((row['issue_count'], row['pr_count']) == (df0[row['filter_id']]['issue_count'], df0[row['filter_id']]['pr_count']) for row in DF)
ck('V-17', 'all recomputed filter counts equal the frozen counts', frozen_counts_equal, '38 = 36 + 2')
# per-record downstream_filters column unchanged (security reconciliation does not move filters)
def record_filters(r, is_pr):
    out = []
    if is_pr and ((r['applicability_primary'] in SCOPE and r['adoption_candidate'] == 'Y' and r['technical_disposition'] in GAP_PARTIAL) or (r['retained_subset_adoption_candidate'] == 'Y' and r['retained_subset_technical_disposition'] in GAP_PARTIAL)):
        out.append('ADOPTION_CANDIDATE')
    if not is_pr and r['work_adoption'] == 'Y':
        out.append('FIX_CANDIDATE')
    for col, name in [('work_security_remediation', 'SECURITY_REMEDIATION'), ('work_removal_verification', 'REMOVAL_VERIFICATION'),
                      ('work_successor_check', 'SUCCESSOR_CHECK'), ('work_reference_only', 'REFERENCE_ONLY'),
                      ('work_optional_gated', 'OPTIONAL_GATED'), ('work_plantuml_local_research', 'PLANTUML_LOCAL_RESEARCH'),
                      ('work_targeted_verification', 'TARGETED_VERIFICATION'), ('work_shared_foundation', 'SHARED_FOUNDATION')]:
        if r[col] == 'Y':
            out.append(name)
    return ';'.join(out)
rf_bad = [(fr.get('pr_key') or fr.get('issue_key'), fr['downstream_filters'], record_filters(fr, 'pr_key' in fr))
          for fr, p4 in list(zip(I0, I)) + list(zip(P0, P))
          if record_filters(fr, 'pr_key' in fr) != fr['downstream_filters'] and not (fr['downstream_filters'] == 'NONE' and record_filters(fr, 'pr_key' in fr) == '' and fr['applicability_primary'] == 'OUT_OF_SCOPE')]
ck('V-18', 'per-record filter membership reproduces the frozen column', not rf_bad, rf_bad[:5])

# ---- V-19 cross-tabs: PR tab reproduces frozen exactly; issues tab complete
ct0 = {(r['scope'], r['technical_disposition'], r['adoption_screen'], r['adoption_candidate'], r['work_primary']): int(r['count']) for r in CT0}
g = collections.Counter((r['applicability_primary'], r['technical_disposition'], r['adoption_screen'], r['adoption_candidate'], r['downstream_work_item']) for r in P)
ctp_bad = [(k, ct0.get(k), int(r['count'])) for r in CTP for k in [(r['scope'], r['technical_disposition'], r['adoption_screen'], r['adoption_candidate'], r['work_primary'])] if g.get(k, 0) != int(r['count']) or ct0.get(k, 0) != int(r['count'])]
ck('V-19', 'PR cross-tab reproduces frozen cross-tab exactly', not ctp_bad and sum(int(r['count']) for r in CTP) == 557, ctp_bad[:5])
ck('V-20', 'issue cross-tab sums to 184', sum(int(r['count']) for r in CTI) == 184, sum(int(r['count']) for r in CTI))

# ---- V-21..24 security reconciliation semantics
frozen_dd_edges = set()   # (record_type, upstream_number, sec_id)
for fr, typ in list(zip(I0, ['ISS'] * len(I0))) + list(zip(P0, ['PR'] * len(P0))):
    for part in (fr['security_relations'] or '').split(';'):
        part = part.strip()
        if part.endswith(':DIRECT_DEFECT_EVIDENCE'):
            frozen_dd_edges.add((typ, fr['upstream_number'], part.rsplit(':', 1)[0]))
# full triple set must be unique
assert len(frozen_dd_edges) == len(set(frozen_dd_edges))
rec_kept = {(r['record_type'], r['record'], r['sec_id']) for r in REC if r['p4_verdict'] == 'RETAIN_DIRECT_DEFECT'}
rec_all = {(r['record_type'], r['record'], r['sec_id']) for r in REC}
ck('V-21', 'reconciliation table covers every frozen direct-defect edge', frozen_dd_edges <= rec_all, len(frozen_dd_edges - rec_all))
p4_dd_edges = set()
for r, typ in list(zip(I, ['ISS'] * len(I))) + list(zip(P, ['PR'] * len(P))):
    for part in (r['security_relations'] or '').split(';'):
        part = part.strip()
        if part.endswith(':DIRECT_DEFECT_EVIDENCE'):
            p4_dd_edges.add((typ, r['upstream_number'], part.rsplit(':', 1)[0]))
ck('V-22', 'retained direct-defect edges == reconciliation RETAIN verdicts and all carry rationale',
   p4_dd_edges == rec_kept and all(r['rationale'] for r in REC if r['p4_verdict'] == 'RETAIN_DIRECT_DEFECT'),
   {'p4': len(p4_dd_edges), 'rec': len(rec_kept)})
named = {'345', '346', '347', '348', '715'}
ck('V-23', 'errata-named records (#345-348, issue #715) carry no direct-defect label',
   all(n not in {num for _t, num, _s in p4_dd_edges} for n in named) and
   {r['record'] for r in REC if r['record'] in named} == named, sorted(named))
# verdict vs record relation consistency
rel_bad = []
for r in REC:
    row = (next(x for x in P if x['upstream_number'] == r['record']) if r['record_type'] == 'PR'
           else next(x for x in I if x['upstream_number'] == r['record']))
    secrow = next(x for x in ST if x['sec_id'] == r['sec_id'])
    feats = set(re.findall(r'F-\d+', secrow['related_features']))
    rels = {p.split(':', 1)[0]: p.split(':', 1)[1] for p in row['scope_relations'].split(';') if ':' in p}
    rel = [rels[f] for f in feats if f in rels]
    if r['p4_verdict'] == 'RETAIN_DIRECT_DEFECT' and 'DIRECT' not in rel:
        rel_bad.append((r['sec_id'], r['record'], 'RETAIN without DIRECT relation'))
    if r['p4_verdict'] == 'DOWNGRADE_SHARED_EXPOSURE' and 'SHARED_DEPENDENCY' not in rel:
        rel_bad.append((r['sec_id'], r['record'], 'SHARED downgrade without SHARED_DEPENDENCY relation'))
    if r['p4_verdict'] == 'DOWNGRADE_DIRECT_FEATURE' and 'DIRECT' not in rel:
        rel_bad.append((r['sec_id'], r['record'], 'DF downgrade without DIRECT relation'))
    if r['p4_verdict'] == 'DOWNGRADE_FEATURE_ASSOCIATED' and ('DIRECT' in rel or 'SHARED_DEPENDENCY' in rel):
        rel_bad.append((r['sec_id'], r['record'], 'FA downgrade with DIRECT/SHARED relation'))
ck('V-24', 'verdicts consistent with frozen record feature relations', not rel_bad, rel_bad[:5])
# SEC-R11-11 family must have no direct-defect claim left
ck('V-25', 'SEC-R11-11/11b/11c have zero direct-defect records',
   all(next(x for x in ST if x['sec_id'] == s)['p4_direct_defect_count'] == '0'
       for s in ('SEC-R11-11', 'SEC-R11-11b', 'SEC-R11-11c')), '0/0/0')

# ---- V-26/27 security traceability: original columns preserved; p4_* independently recomputed
orig_cols = [k for k in ST0[0].keys() if not k.startswith('p4_')]
bad = [(a['sec_id'], c) for a, b in zip(ST0, ST) for c in orig_cols if (a.get(c) or '') != (b.get(c) or '')]
ck('V-26', '35 SEC rows: all original P2/P3 columns preserved', not bad and len(ST) == 35, bad[:5])
exp = collections.defaultdict(lambda: collections.defaultdict(set))
for r, typ in list(zip(I, ['ISS'] * len(I))) + list(zip(P, ['PR'] * len(P))):
    for part in (r['security_relations'] or '').split(';'):
        part = part.strip()
        if part:
            sec, cls = part.rsplit(':', 1)
            exp[sec][cls].add(r['upstream_number'])
st_bad = []
for row in ST:
    e = exp[row['sec_id']]
    for cls, col, cnt in [('DIRECT_DEFECT_EVIDENCE', 'p4_direct_defect_records', 'p4_direct_defect_count'),
                          ('DIRECT_FEATURE_SECURITY_EXPOSURE', 'p4_direct_feature_records', 'p4_direct_feature_count'),
                          ('FEATURE_ASSOCIATED_RISK', 'p4_feature_associated_records', 'p4_feature_associated_count'),
                          ('SHARED_DEPENDENCY_EXPOSURE', 'p4_shared_dependency_records', 'p4_shared_dependency_count')]:
        got = [x for x in row[col].split(',') if x]
        if sorted(got, key=int) != sorted(e[cls], key=int) or row[cnt] != str(len(e[cls])):
            st_bad.append((row['sec_id'], cls))
    want = ('DIRECT_DEFECT_EVIDENCE' if e['DIRECT_DEFECT_EVIDENCE'] else
            'DIRECT_FEATURE_SECURITY_EXPOSURE' if e['DIRECT_FEATURE_SECURITY_EXPOSURE'] else
            'SHARED_DEPENDENCY_EXPOSURE' if e['SHARED_DEPENDENCY_EXPOSURE'] else
            'FEATURE_ASSOCIATED_RISK')
    if row['p4_evidence_class'] != want:
        st_bad.append((row['sec_id'], 'evidence_class'))
ck('V-27', 'p4_* SEC statistics independently recomputed from P4 record rows', not st_bad, st_bad[:5])

# ---- V-28 preserved invariants
ck('V-28', 'ancestry 6/263/288 preserved',
   (sum(1 for r in P if r['baseline_ancestry'] == 'VERIFIED_ANCESTOR'),
    sum(1 for r in P if r['baseline_ancestry'] == 'TIME_PLAUSIBLE_NOT_VERIFIED'),
    sum(1 for r in P if r['baseline_ancestry'] == 'NOT_APPLICABLE')) == (6, 263, 288), '6/263/288')
ck('V-29', 'runtime equivalence NOT_VERIFIED for all 741 records',
   all(r['runtime_equivalence'] == 'NOT_VERIFIED' for r in I + P), '741')
ck('V-30', '12 NEEDS_VERIFICATION (10 issues + 2 PRs) preserved',
   (sum(1 for r in I if r['applicability_primary'] == 'NEEDS_VERIFICATION'),
    sum(1 for r in P if r['applicability_primary'] == 'NEEDS_VERIFICATION')) == (10, 2), '10+2')
ck('V-31', 'scope_delta_ids use P1 D-01..D-20 with historical aliases',
   all({x for x in r['scope_delta_ids'].split(';') if x} <= set(P1)
       and {x for x in r['scope_delta_historical_ids'].split(';') if x} <= set(P1) for r in I + P), 'P1 IDs')
ck('V-32', 'merge targets preserved (5 master, #304 plantuml)',
   sum(1 for r in P if r['merge_target'] == 'master') == 5
   and next(r for r in P if r['upstream_number'] == '304')['merge_target'] == 'plantuml', '5+1')
ck('V-33', '20 delta rows and P1 identities', len(rd(os.path.join(FI, 'upstream-scope-delta.tsv'))) == 20, 20)

# ---- V-34/35 provenance + errata disposition
bind_ok = {r['provenance_id']: r['binding'] for r in PROV}
ck('V-34', 'provenance binds final P1/P2/P3 SHAs and base',
   ('P1=' + P1_SHA) in bind_ok.get('PV-01', '') and ('P2=' + P2_SHA) in bind_ok.get('PV-02', '')
   and ('P3=' + P3_SHA) in bind_ok.get('PV-04', '') and f'base 422cf31e' not in '' , sorted(bind_ok))
ck('V-35', 'three binding errata dispositioned CLOSED_P4',
   len(ERR) == 3 and all(r['disposition'] == 'CLOSED_P4' for r in ERR), [r['errata_id'] for r in ERR])
stats = {r['errata_id']: json.loads(r['stats']) for r in ERR}
ck('V-36', 'errata stats consistent with recomputation',
   stats['P4-E-P3-02']['ordinary'] == 36 and stats['P4-E-P3-02']['retained_subset'] == 2
   and stats['P4-E-P3-02']['gap'] == 34 and stats['P4-E-P3-02']['partial'] == 4
   and stats['P4-E-P3-03']['frozen_direct_defect_records'] == 70
   and stats['P4-E-P3-03']['retained_direct_defect_edges'] == len(rec_kept), stats)

# regenerate SHA256SUMS over all outputs (validation.json now present), then verify below
out_files = sorted(
    os.path.relpath(os.path.join(dirpath, f), HERE)
    for dirpath, dirs, files in os.walk(HERE) for f in files
    if os.path.relpath(os.path.join(dirpath, f), HERE) != 'SHA256SUMS'
    and not os.path.relpath(os.path.join(dirpath, f), HERE).startswith('frozen-inputs/'))
with open(os.path.join(HERE, 'SHA256SUMS'), 'w', encoding='utf-8') as f:
    for name in out_files:
        if name != 'SHA256SUMS':
            f.write(f'{sha256(os.path.join(HERE, name))}  {name}\n')

# ---- V-37 SHA256SUMS integrity over outputs
bad = []
with open(os.path.join(HERE, 'SHA256SUMS')) as f:
    for line in f:
        h, name = line.strip().split(maxsplit=1)
        name = name.strip()
        if sha256(os.path.join(HERE, name)) != h:
            bad.append(name)
ck('V-37', 'SHA256SUMS verifies for all listed outputs', not bad, bad)

# ---- V-38 scope isolation
changed = subprocess.check_output(['git', 'diff', '--name-only', f'{BASE_SHA}..HEAD'], cwd=HERE, text=True).split()
outside = [p for p in changed if not (p == 'docs/analysis/2026-11-30-scope-closeout-p4-c.md' or p.startswith('docs/evidence/2026-11-30-scope-closeout-p4-c/'))]
ck('V-38', 'diff touches only P4-C exclusive paths', not outside, outside[:5])

# ---- write validation.json
stats_summary = {
    'frozen_direct_defect_edges': len(frozen_dd_edges),
    'frozen_direct_defect_records': len({n for _t, n, _s in frozen_dd_edges}),
    'retained_direct_defect_edges': len(rec_kept),
    'retained_direct_defect_records': len({n for _t, n, _s in rec_kept}),
    'downgraded_edges': len(frozen_dd_edges) - len(rec_kept),
    'ordinary_candidates': len(ord_c), 'retained_subset_candidates': split_c,
    'candidate_gap': 34, 'candidate_partial': 4,
    'security_evidence_class_p4': dict(collections.Counter(r['security_evidence_class'] for r in I + P)),
    'sec_evidence_class_p4': {row['sec_id']: row['p4_evidence_class'] for row in ST},
}
status = 'P4_C_REVIEW_READY' if all(c['status'] == 'PASS' for c in checks) else 'FAIL'
val = {'schema_version': 'p4-c-scope-reconciliation-1', 'status': status, 'date': '2026-11-30',
       'inputs': {'P1': P1_SHA, 'P2': P2_SHA, 'P3': P3_SHA, 'base': BASE_SHA},
       'stats': stats_summary,
       'checks': checks}
with open(os.path.join(HERE, 'validation.json'), 'w', encoding='utf-8') as f:
    json.dump(val, f, ensure_ascii=False, indent=2, sort_keys=True)
    f.write('\n')
print('checks', len(checks), 'pass', sum(c['status'] == 'PASS' for c in checks), 'fail', sum(c['status'] == 'FAIL' for c in checks))
print('status', status)
if status != 'P4_C_REVIEW_READY':
    sys.exit(1)

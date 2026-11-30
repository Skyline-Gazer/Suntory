import csv, os, json, hashlib, re, sys, collections, subprocess
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
E='docs/evidence/'
D='docs/evidence/2026-11-30-scope-closeout-p3'
def rd(p,d=','):
    with open(os.path.join(ROOT,p),newline='',encoding='utf-8-sig') as f: return list(csv.DictReader(f,delimiter=d))
def nz(s): return re.sub(r'\s+',' ',str(s or '')).strip()
def sha(p):
    h=hashlib.sha256(); h.update(open(os.path.join(ROOT,p),'rb').read()); return h.hexdigest()
issues_src=rd(E+'2026-11-29-g3-cross-audit/B-issues.csv')
prs_src=rd(E+'2026-11-29-g3-cross-audit/C-prs.csv')
fm=rd(E+'2026-11-30-product-trim-decision/feature-decision-matrix.tsv','\t')
I=rd(D+'/upstream-issue-scope-remapping.tsv','\t')
P=rd(D+'/upstream-pr-scope-remapping.tsv','\t')
DD=rd(D+'/upstream-scope-delta.tsv','\t')
SR=rd(D+'/shared-security-dependency-register.tsv','\t')
ST=rd(D+'/security-traceability.tsv','\t')
OA=rd(D+'/optional-activation-register.tsv','\t')
TV=rd(D+'/targeted-verification-register.tsv','\t')
F=rd(D+'/downstream-filters.tsv','\t')
CT=rd(D+'/screening-cross-tab.tsv','\t')
checks=[]
def ck(i,name,cond,observed):
    checks.append({'id':i,'name':name,'status':'PASS' if cond else 'FAIL','observed':observed})
    if not cond: print('FAIL',i,name,observed)
KEEP=set('F-01 F-02 F-03 F-04 F-07 F-08 F-09 F-10 F-11 F-12 F-13 F-14 F-15 F-16 F-18 F-21 F-22 F-23 F-27 F-28 F-29 F-30 F-31 F-32 F-33 F-35 F-36 F-38 F-39 F-41 F-42 F-43 F-44 F-45 F-46 F-47 F-49 F-51 F-53 F-54 F-56 F-57 F-58 F-64 F-65 F-67 F-68 F-69 F-72 F-74 F-75 F-76 F-77 F-78 F-79 F-80 F-81 F-82'.split())
OPT=set('F-05 F-06 F-17 F-19 F-20 F-24 F-25 F-26 F-37 F-40 F-52 F-55 F-59 F-66 F-71'.split())
REM=set('F-34 F-48 F-50 F-60 F-61 F-62 F-63 F-70'.split())
DOC={'F-73'}
ALL=set(r['feature_id'] for r in fm)
ck('C-01','feature register is 82 IDs',len(ALL)==82 and len(KEEP|OPT|REM|DOC)==82,sorted(ALL))
ck('C-02','owner scope 58/15/8/1',(len(KEEP),len(OPT),len(REM),len(DOC))==(58,15,8,1),{'keep':len(KEEP),'optional':len(OPT),'remove':len(REM),'doc_only':len(DOC)})
ck('C-03','owner scope disjoint',not(KEEP&OPT or KEEP&REM or OPT&REM),'disjoint')
ck('C-04','184 issue rows',len(I)==184,len(I))
ck('C-05','557 PR rows',len(P)==557,len(P))
ck('C-06','issue keys unique',len({r['issue_key'] for r in I})==184,len({r['issue_key'] for r in I}))
ck('C-07','PR keys unique',len({r['pr_key'] for r in P})==557,len({r['pr_key'] for r in P}))
ck('C-08','issue source numbers complete',set(r['upstream_number'] for r in I)==set(r['number'] for r in issues_src),len(set(r['upstream_number'] for r in I)))
ck('C-09','PR source numbers complete',set(r['upstream_number'] for r in P)==set(r['number'] for r in prs_src),len(set(r['upstream_number'] for r in P)))
allowed={'RETAIN_RELEVANT','OPTIONAL_RELEVANT','TRIM_RELATED','SHARED_FOUNDATION','SECURITY_RELEVANT','NEEDS_VERIFICATION','OUT_OF_SCOPE'}
ck('C-10','issue applicability allowed',all(r['applicability_primary'] in allowed for r in I),collections.Counter(r['applicability_primary'] for r in I))
ck('C-11','PR applicability allowed',all(r['applicability_primary'] in allowed for r in P),collections.Counter(r['applicability_primary'] for r in P))
bad=[]; badsub=[]
for r in I+P:
    fs=set(x for x in r['feature_ids_all'].split(';') if x)
    parts=set()
    for k in ['feature_ids_primary','feature_ids_secondary','feature_ids_shared','feature_ids_incidental','feature_ids_reference']:
        for x in [y for y in r[k].split(';') if y]:
            parts.add(x)
            if x not in fs: badsub.append((r.get('issue_key',r.get('pr_key')),k,x))
    for x in fs:
        if x not in ALL: bad.append((r.get('issue_key',r.get('pr_key')),x))
    if parts!=fs: badsub.append((r.get('issue_key',r.get('pr_key')),'union',sorted(fs-parts),sorted(parts-fs)))
ck('C-12','all Feature references valid',not bad,bad[:5])
ck('C-13','relation partitions equal feature_ids_all',not badsub,badsub[:5])
empty=[r.get('issue_key',r.get('pr_key')) for r in I+P if not r['feature_ids_all'] and r['applicability_primary']!='OUT_OF_SCOPE']
ck('C-14','no empty feature mapping outside OUT_OF_SCOPE',not empty,empty[:10])
badorig=[]
for r in I:
    sr=next(x for x in issues_src if x['number']==r['upstream_number'])
    if nz(r['title'])!=nz(sr['title']) or r['upstream_state']!=sr['state_issue']: badorig.append(r['issue_key'])
for r in P:
    sr=next(x for x in prs_src if x['number']==r['upstream_number'])
    if nz(r['title'])!=nz(sr['title']) or r['upstream_state']!=sr['state_pr']: badorig.append(r['pr_key'])
ck('C-15','original title/state preserved',not badorig,badorig[:10])
ck('C-16','issue original judgments preserved',all(r['original_applicability'] and r['original_classification_primary'] and r['original_feature_primary_key'] for r in I),'all non-empty')
ck('C-17','PR original judgments preserved',all(r['g3_status'] and r['upstream_bucket'] and r['original_domain'] and r['original_cluster'] for r in P),'all non-empty')
P1={'D-01':'F-22','D-02':'F-23','D-03':'F-34','D-04':'F-39','D-05':'F-40','D-06':'F-41','D-07':'F-44','D-08':'F-49','D-09':'F-51','D-10':'F-53','D-11':'F-54','D-12':'F-55','D-13':'F-56','D-14':'F-57','D-15':'F-60','D-16':'F-61','D-17':'F-62','D-18':'F-63','D-19':'F-65','D-20':'F-82'}
ck('C-18','20 P1 delta identities exact',len(DD)==20 and all(r['delta_id'] in P1 and r['feature_id']==P1[r['delta_id']] for r in DD),len(DD))
ck('C-19','all deltas impact-checked',all(r['impact_check']=='CHECKED' for r in DD),'20/20')
ck('C-20','P1 source SHA and historical aliases present',all(r['p1_source_sha']=='eb56a2b12a647d260bcd82f5ede553b93dc89da9' and r['historical_p3_delta_id'] for r in DD),'20/20')
# security
SEC_IDS={r['sec_id'] for r in ST}
ck('C-21','35 SEC authoritative rows mapped',len(ST)==35 and len(SEC_IDS)==35,len(ST))
r6=next(r for r in ST if r['sec_id']=='SEC-R11-06')
ck('C-22','SEC-R11-06 confirmed medium / F-48,F-70 / not F-44',r6['confirmation_status']=='confirmed_medium' and r6['status_after_p2']=='OPEN_NOT_PASSED' and 'F-48' in r6['related_features'] and 'F-70' in r6['related_features'] and 'F-44' not in r6['related_features'],r6['related_features'])
r7=next(r for r in ST if r['sec_id']=='SEC-R11-07')
ck('C-23','SEC-R11-07 remains OPEN_NOT_PASSED',r7['status_after_p2']=='OPEN_NOT_PASSED',r7['status_after_p2'])
badsec=[]
for r in I+P:
    for k in ['security_surface_refs','security_open_refs','security_confirmed_refs','security_tool_residual_refs']:
        for x in [y for y in r[k].split(';') if y]:
            if x not in SEC_IDS: badsec.append((r.get('issue_key',r.get('pr_key')),k,x))
ck('C-24','all security refs resolve to P2 SEC rows',not badsec,badsec[:5])
f44bad=[r.get('issue_key') for r in I if 'F-44' in r['feature_ids_primary'].split(';') and not ({'F-48','F-70'} & set(r['feature_ids_all'].split(';'))) and any('SEC-R11-06' in r[k] for k in ['security_surface_refs','security_open_refs','security_confirmed_refs'])]
f44bad+=[r.get('pr_key') for r in P if 'F-44' in r['feature_ids_primary'].split(';') and not ({'F-48','F-70'} & set(r['feature_ids_all'].split(';'))) and any('SEC-R11-06' in r[k] for k in ['security_surface_refs','security_open_refs','security_confirmed_refs'])]
ck('C-25','F-44 never carries SEC-R11-06',not f44bad,f44bad[:5])
ck('C-26','security-flagged records carry obligations/disposition',all((r['security_obligations'] or r['security_disposition']!='NOT_SECURITY' or r['security_evidence_class']!='NOT_SECURITY') for r in I+P if r['security_relevant']=='Y'),sum(1 for r in I+P if r['security_relevant']=='Y'))
# shared register corrections
def srow(i): return next(r for r in SR if r['register_id']==i)
ck('C-27','SD-02 sanitize-html is feed-only',('feed sanitization only' in srow('SD-02')['item']) and ('Memos dependency' not in srow('SD-02')['item']),srow('SD-02')['item'])
ck('C-28','SD-05 lightbox is article-images only',('article images only' in srow('SD-05')['required_downstream_action']) and ('dynamic images are removed' in srow('SD-05')['required_downstream_action']),srow('SD-05')['required_downstream_action'])
ck('C-29','SD-06 Mermaid is KEEP',('KEEP' in srow('SD-06')['required_downstream_action']),srow('SD-06')['required_downstream_action'])
ck('C-30','SD-09 PlantUML local-only / external forbidden',('local-render' in srow('SD-09')['item']) and ('FORBIDDEN' in srow('SD-09')['required_downstream_action']),srow('SD-09')['required_downstream_action'])
ck('C-31','SD-11 F-82 interface awaits ICR-OD-07',('ICR-OD-07' in srow('SD-11')['required_downstream_action']),srow('SD-11')['required_downstream_action'])
# PlantUML
f40=[r for r in P if 'F-40' in r['feature_ids_all'].split(';')]
ck('C-32','F-40 screening is local-research only',all(r['adoption_screen']=='PLANTUML_LOCAL_RESEARCH_ONLY' for r in f40) and any(r['upstream_number']=='304' for r in f40),[(r['upstream_number'],r['adoption_screen']) for r in f40])
# optional
ck('C-33','15 OPTIONAL activation rows',len(OA)==15 and {r['feature_id'] for r in OA}==OPT,len(OA))
ck('C-34','F-40 external service forbidden',any(r['feature_id']=='F-40' and 'FORBIDDEN' in r['external_service'] for r in OA),'F-40')
ck('C-35','OPTIONAL activation classes present',all(r['activation_class'] in {'SITE_CONFIG','PAGE_CONFIG','CONTENT_DRIVEN','PROVIDER_CONFIG'} for r in OA),collections.Counter(r['activation_class'] for r in OA))
# technical
TECH={'COVERED_REFERENCE_ONLY','GAP_FIX_CANDIDATE','PARTIAL_MISSING_PART','OBSOLETE_SUCCESSOR_CHECK','NOT_APPLICABLE_ARCHIVE','UNKNOWN_TARGETED_VERIFY','UPSTREAM_ONLY_REFERENCE','SUPERSEDED_SUCCESSOR_CHECK','DUPLICATE_REFERENCE'}
ck('C-36','technical disposition covers all G3 states',all(r['technical_disposition'] in TECH for r in I+P) and {'COVERED_REFERENCE_ONLY','GAP_FIX_CANDIDATE','PARTIAL_MISSING_PART','OBSOLETE_SUCCESSOR_CHECK','NOT_APPLICABLE_ARCHIVE','UNKNOWN_TARGETED_VERIFY','SUPERSEDED_SUCCESSOR_CHECK'}<= {r['technical_disposition'] for r in P}|{r['technical_disposition'] for r in I},collections.Counter(r['technical_disposition'] for r in P))
ck('C-37','adoption candidates pass technical gate',all(r['technical_disposition'] in {'GAP_FIX_CANDIDATE','PARTIAL_MISSING_PART'} for r in P if r['adoption_candidate']=='Y'),[(r['upstream_number'],r['technical_disposition']) for r in P if r['adoption_candidate']=='Y'])
ck('C-38','downstream work item is non-empty',all(r['downstream_work_item'] for r in I+P),'all')
# baseline D1
ck('C-39','no time-only or blanket baseline inference',all('MERGED_UPSTREAM_NOT_BASELINE' not in json.dumps(r,ensure_ascii=False) and 'EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE' not in json.dumps(r,ensure_ascii=False) for r in P),'absent')
ck('C-40','baseline provenance fields complete',all(r['upstream_merge_state'] and r['merge_target'] and r['baseline_time_plausibility'] and r['baseline_ancestry'] and r['baseline_ancestry_verification'] and r['baseline_artifact_provenance'] and r['g3_technical_coverage'] and r['runtime_equivalence'] for r in P),'all PRs')
ck('C-41','runtime equivalence never claimed',all(r['runtime_equivalence']=='NOT_VERIFIED' for r in P),'all PRs')
ck('C-42','merged/verbatim/provenance counts',sum(1 for r in P if r['upstream_merge_state']=='MERGED_UPSTREAM')==269 and sum(1 for r in P if r['baseline_artifact_provenance']=='VERBATIM_ARTIFACT_RECORD')==5 and sum(1 for r in P if r['baseline_ancestry']=='VERIFIED_ANCESTOR')==6 and sum(1 for r in P if r['baseline_ancestry']=='TIME_PLAUSIBLE_NOT_VERIFIED')==263,(sum(1 for r in P if r['upstream_merge_state']=='MERGED_UPSTREAM'),sum(1 for r in P if r['baseline_artifact_provenance']=='VERBATIM_ARTIFACT_RECORD')))
# D2 focus
def prow(n): return next(r for r in P if r['upstream_number']==n)
ck('C-43','D2 #229 shared split',prow('229')['mixed_scope_basis']=='DIRECT_TRIM_WITH_SHARED_RETAINED' and prow('229')['adoption_screen']=='SPLIT_REVIEW_SHARED_ONLY' and 'F-64' in prow('229')['retained_subset_shared'].split(';') and not prow('229')['retained_subset_direct'],prow('229')['mixed_scope_basis'])
ck('C-44','D2 #699 incidental trim',prow('699')['mixed_scope_basis']=='DIRECT_TRIM_WITH_INCIDENTAL_RETAINED' and prow('699')['adoption_screen']=='SECURITY_REMEDIATION' and not prow('699')['retained_subset_direct'] and not prow('699')['retained_subset_shared'],prow('699')['mixed_scope_basis'])
ck('C-45','D2 #114 no split',prow('114')['adoption_screen'] in {'REMOVAL_VERIFICATION','SECURITY_REMEDIATION'} and not prow('114')['retained_subset_direct'],prow('114')['adoption_screen'])
ck('C-46','D2 #32 retained split',prow('32')['adoption_screen']=='SPLIT_REVIEW_RETAINED_ONLY' and 'F-21' in prow('32')['retained_subset_direct'].split(';'),prow('32')['retained_subset_direct'])
ck('C-47','D2 #697/#725 no split',all(prow(n)['adoption_screen']!='SPLIT_REVIEW_RETAINED_ONLY' for n in ['697','725']),[(n,prow(n)['adoption_screen']) for n in ['697','725']])
ck('C-48','D2 #596 shared split',prow('596')['adoption_screen']=='SPLIT_REVIEW_SHARED_ONLY' and 'F-42' in prow('596')['retained_subset_shared'].split(';'),prow('596')['retained_subset_shared'])
ck('C-49','D2 #679/#641 retained split',prow('679')['adoption_screen']=='SPLIT_REVIEW_RETAINED_ONLY' and 'F-51' in prow('679')['retained_subset_direct'].split(';') and prow('641')['adoption_screen']=='SPLIT_REVIEW_RETAINED_ONLY' and {'F-23','F-25'}<=set(prow('641')['retained_subset_direct'].split(';')),'679/641')
# D6
ck('C-50','scope_delta_ids use P1 IDs',all({x for x in r['scope_delta_ids'].split(';') if x}<=set(P1) for r in I+P),'all')
ck('C-51','historical delta aliases use old P3 IDs',all({x for x in r['scope_delta_historical_ids'].split(';') if x}<=set('D-%02d'%i for i in range(1,21)) for r in I+P),'all')
# D7 report
report=open(os.path.join(ROOT,D.replace('evidence','analysis').replace('2026-11-30-scope-closeout-p3','2026-11-30-scope-closeout-p3.md')),encoding='utf-8').read() if os.path.exists(os.path.join(ROOT,'docs/analysis/2026-11-30-scope-closeout-p3.md')) else ''
ck('C-52','report uses 174/555 and D1-D7 wording',('174' in report and '555' in report and 'SEC-R11-06' in report and 'SEC-R11-07' in report and 'local renderer only' in report.lower() or 'local-only' in report.lower()),'report present')
ck('C-53','D1 #304 preserved plantuml merge target',prow('304')['merge_target']=='plantuml' and prow('304')['baseline_ancestry']=='VERIFIED_ANCESTOR' and prow('304')['baseline_ancestry_verification']=='GITHUB_COMPARE_BEHIND',(prow('304')['merge_target'],prow('304')['baseline_ancestry']))
ck('C-54','D1 silence is not absence',all(r['baseline_artifact_provenance']=='NO_ARTIFACT_RECORD' and 'not evidence' in r['baseline_evidence'] for r in P if r['original_suntory_artifact']=='none'),sum(1 for r in P if r['original_suntory_artifact']=='none'))
sc=collections.Counter(r['adoption_screen'] for r in P)
ck('C-55','D3 shared screening split by technical',sc['SHARED_SUCCESSOR_CHECK']==128 and sc['SHARED_REFERENCE_ONLY_COVERED']==83 and sc['SHARED_OBSOLETE_SUCCESSOR_CHECK']==43 and sc['SHARED_REFERENCE_ONLY_NOT_APPLICABLE']==6 and sc['SHARED_GAP_REVIEW']==3,{k:sc[k] for k in ['SHARED_SUCCESSOR_CHECK','SHARED_REFERENCE_ONLY_COVERED','SHARED_OBSOLETE_SUCCESSOR_CHECK','SHARED_REFERENCE_ONLY_NOT_APPLICABLE','SHARED_GAP_REVIEW']})
ck('C-56','D3 adoption separate from security/removal/successor',all(r['applicability_primary'] in ('RETAIN_RELEVANT','OPTIONAL_RELEVANT','SHARED_FOUNDATION') or (r['applicability_primary']=='TRIM_RELATED' and r['retained_subset_adoption_candidate']=='Y') for r in P if r['adoption_candidate']=='Y'),'adoption gate')
ck('C-57','D3 downstream filters and cross-tab present',len(F)==11 and len(CT)>0 and all(r['downstream_filters'] and r['downstream_filters']!='NONE' for r in I+P if r['applicability_primary']!='OUT_OF_SCOPE'),(len(F),len(CT)))
ck('C-58','D4 four security evidence classes',{'DIRECT_DEFECT_EVIDENCE','DIRECT_FEATURE_SECURITY_EXPOSURE','FEATURE_ASSOCIATED_RISK','SHARED_DEPENDENCY_EXPOSURE'}<= {r['security_evidence_class'] for r in I+P},collections.Counter(r['security_evidence_class'] for r in I+P))
ck('C-59','D4 direct defect refs are per-SEC and subset of open refs',all({x for x in r['security_direct_defect_refs'].split(';') if x}<=set(r['security_open_refs'].split(';')) for r in I+P),'all')
r6=next(r for r in ST if r['sec_id']=='SEC-R11-06'); r7=next(r for r in ST if r['sec_id']=='SEC-R11-07')
ck('C-60','D4 SEC-R11-06/07 relation classes present',int(r6['p3_direct_defect_count'])>0 and int(r6['p3_direct_feature_count'])>0 and int(r7['p3_direct_defect_count'])>0 and int(r7['p3_direct_feature_count'])>0,(r6['p3_relation_summary'],r7['p3_relation_summary']))
ck('C-61','D5 15 optional concrete assertions',len(OA)==15 and all(r['disabled_behavior_concrete'] and r['negative_verification_assertion'] and r['exclusive_incremental_cost'] and r['shared_resource_preserved'] and r['disabled_negative_assertion_id'].startswith('NEG-OPT-') for r in OA),len(OA))
ck('C-62','D5 F-40 local-only and F-55 two-state',next(r for r in OA if r['feature_id']=='F-40')['external_service']=='FORBIDDEN external rendering service' and 'two-state' in next(r for r in OA if r['feature_id']=='F-55')['two_state_evidence'],'F-40/F-55')
ck('C-63','D5 optional source uses actual SHA256 and P4 binding',all('sha256:' in r['source_ref'] and '5876ccad' not in r['source_ref'] and 'not present' in r['source_note'] and r['p2_accepted_sha']=='PENDING_P4_BINDING' for r in OA),'all optional rows')
# artifacts
def files():
    out=[]
    for base,_,fs in os.walk(os.path.join(ROOT,D)):
        for f in fs:
            p=os.path.join(base,f); rel=os.path.relpath(p,os.path.join(ROOT,D))
            if rel in {'SHA256SUMS','validation.json','verification/sha256-check.log','verification/remote-readback.txt','verification/git-diff-scope.log'}: continue
            out.append(rel)
    return sorted(out)
sha_map={f:sha(os.path.join(D,f)) for f in files()}
analysis_commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT).decode().strip()
rr_path=os.path.join(ROOT,D,'verification/remote-readback.txt'); remote={}
if os.path.exists(rr_path):
    for line in open(rr_path,encoding='utf-8'):
        if '=' in line:
            k,v=line.strip().split('=',1); remote[k]=v
val={'schema_version':'p3-scope-remap-2','status':'P3_REVIEW_READY' if all(c['status']=='PASS' for c in checks) else 'FAIL',
 'repository':'https://github.com/Skyline-Gazer/Suntory','branch':'research/scope-closeout-p3','base_commit':'422cf31e7aa0b4d5dda851062f13c31a34928b59','analysis_commit':analysis_commit,
 'inputs':{'matrix_v2':'ed769139d4cd8145c45d95013df5711a51dae592','research_brief':'a1732e98a7297c2903807ccafd874421dc34fd04','icr':'40b52ec33e75250cd5418921227ac16cc5849ec1','proposal':'422cf31e7aa0b4d5dda851062f13c31a34928b59','p1_delta':'eb56a2b12a647d260bcd82f5ede553b93dc89da9','p2_security':'5876ccad8df30a87a7cd206d1492d545ffc3a7cd'},
 'counts':{'issues':len(I),'prs':len(P),'delta_rows':len(DD),'security_rows':len(ST),'shared_security_rows':len(SR),'optional_activation_rows':len(OA),'targeted_verification_rows':len(TV)},
 'issue_applicability':dict(collections.Counter(r['applicability_primary'] for r in I)),
 'pr_applicability':dict(collections.Counter(r['applicability_primary'] for r in P)),
 'pr_adoption_screen':dict(collections.Counter(r['adoption_screen'] for r in P)),
 'technical_disposition_pr':dict(collections.Counter(r['technical_disposition'] for r in P)),
 'technical_disposition_issue':dict(collections.Counter(r['technical_disposition'] for r in I)),
 'baseline':{'merged':sum(1 for r in P if r['upstream_merge_state']=='MERGED_UPSTREAM'),'not_merged':sum(1 for r in P if r['upstream_merge_state']=='NOT_MERGED_UPSTREAM'),'ancestry':dict(collections.Counter(r['baseline_ancestry'] for r in P)),'artifact':dict(collections.Counter(r['baseline_artifact_provenance'] for r in P))},
 'security':{'rows':len(ST),'confirmed':sorted([r['sec_id'] for r in ST if r['confirmation_status'] in ('confirmed_open','confirmed_medium')]),'open_not_passed':sum(1 for r in ST if r['status_after_p2']=='OPEN_NOT_PASSED')},
 'deltas':[{'delta_id':r['delta_id'],'historical_p3_delta_id':r['historical_p3_delta_id'],'feature_id':r['feature_id'],'owner_scope':r['owner_scope'],'direct_issue_count':int(r['direct_issue_count']),'direct_pr_count':int(r['direct_pr_count']),'associated_issue_count':int(r['associated_issue_count']),'associated_pr_count':int(r['associated_pr_count'])} for r in DD],
 'artifacts':sha_map,'remote_readback':remote or {'status':'PENDING_DELIVERY'},'checks':checks}
with open(os.path.join(ROOT,D,'validation.json'),'w',encoding='utf-8') as f: json.dump(val,f,ensure_ascii=False,indent=2,sort_keys=True); f.write('\n')
print('checks',len(checks),'pass',sum(c['status']=='PASS' for c in checks),'fail',sum(c['status']=='FAIL' for c in checks))
print('status',val['status'])
if val['status']!='P3_REVIEW_READY': sys.exit(1)

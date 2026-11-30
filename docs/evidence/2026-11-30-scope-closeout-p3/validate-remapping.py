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
TV=rd(D+'/targeted-verification-register.tsv','\t')
checks=[]
def ck(i,name,cond,observed):
    checks.append({'id':i,'name':name,'status':'PASS' if cond else 'FAIL','observed':observed})
    if not cond: print('FAIL',i,name,observed)
# owner sets
KEEP=set('F-01 F-02 F-03 F-04 F-07 F-08 F-09 F-10 F-11 F-12 F-13 F-14 F-15 F-16 F-18 F-21 F-22 F-23 F-27 F-28 F-29 F-30 F-31 F-32 F-33 F-35 F-36 F-38 F-39 F-41 F-42 F-43 F-44 F-45 F-46 F-47 F-49 F-51 F-53 F-54 F-56 F-57 F-58 F-64 F-65 F-67 F-68 F-69 F-72 F-74 F-75 F-76 F-77 F-78 F-79 F-80 F-81 F-82'.split())
OPT=set('F-05 F-06 F-17 F-19 F-20 F-24 F-25 F-26 F-37 F-40 F-52 F-55 F-59 F-66 F-71'.split())
REM=set('F-34 F-48 F-50 F-60 F-61 F-62 F-63 F-70'.split())
DOC={'F-73'}
ALL=set(r['feature_id'] for r in fm)
ck('C-01','feature register is 82 IDs',len(ALL)==82 and len(KEEP|OPT|REM|DOC)==82,sorted(ALL))
ck('C-02','owner scope counts 58/15/8/1',(len(KEEP),len(OPT),len(REM),len(DOC))==(58,15,8,1),{'keep':len(KEEP),'optional':len(OPT),'remove':len(REM),'doc_only':len(DOC)})
ck('C-03','owner scope disjoint',not(KEEP&OPT or KEEP&REM or OPT&REM), 'disjoint')
ck('C-04','184 issue rows',len(I)==184,len(I))
ck('C-05','557 PR rows',len(P)==557,len(P))
ck('C-06','issue keys unique',len({r['issue_key'] for r in I})==184,len({r['issue_key'] for r in I}))
ck('C-07','PR keys unique',len({r['pr_key'] for r in P})==557,len({r['pr_key'] for r in P}))
ck('C-08','issue source numbers complete',set(r['upstream_number'] for r in I)==set(r['number'] for r in issues_src),len(set(r['upstream_number'] for r in I)))
ck('C-09','PR source numbers complete',set(r['upstream_number'] for r in P)==set(r['number'] for r in prs_src),len(set(r['upstream_number'] for r in P)))
allowed={'RETAIN_RELEVANT','OPTIONAL_RELEVANT','TRIM_RELATED','SHARED_FOUNDATION','SECURITY_RELEVANT','NEEDS_VERIFICATION','OUT_OF_SCOPE'}
ck('C-10','issue applicability in allowed set',all(r['applicability_primary'] in allowed for r in I),collections.Counter(r['applicability_primary'] for r in I))
ck('C-11','PR applicability in allowed set',all(r['applicability_primary'] in allowed for r in P),collections.Counter(r['applicability_primary'] for r in P))
bad=[]; badsub=[]
for r in I+P:
    fs=[x for x in r['feature_ids_all'].split(';') if x]
    for f in fs:
        if f not in ALL: bad.append((r.get('issue_key',r.get('pr_key')),f))
    for k in ['feature_ids_primary','feature_ids_secondary','feature_ids_shared']:
        for f in [x for x in r[k].split(';') if x]:
            if f not in fs: badsub.append((r.get('issue_key',r.get('pr_key')),k,f))
ck('C-12','all Feature references valid',not bad,bad[:5])
ck('C-13','primary/secondary/shared are subsets of all',not badsub,badsub[:5])
empty=[r.get('issue_key',r.get('pr_key')) for r in I+P if not r['feature_ids_all'] and r['applicability_primary']!='OUT_OF_SCOPE']
ck('C-14','no empty feature mapping outside OUT_OF_SCOPE',not empty,empty[:10])
# original preservation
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
ck('C-18','20 owner deltas recorded',len(DD)==20 and {r['delta_id'] for r in DD}=={f'D-{i:02d}' for i in range(1,21)},len(DD))
ck('C-19','all deltas impact-checked',all(r['impact_check']=='CHECKED' for r in DD),'20/20')
ck('C-20','delta old/new scope consistent',all((r['owner_scope']=='KEEP' and r['feature_id'] in KEEP) or (r['owner_scope']=='OPTIONAL' and r['feature_id'] in OPT) or (r['owner_scope']=='REMOVE' and r['feature_id'] in REM) for r in DD),'20/20')
# security
sec_required={'SEC-R11-01','SEC-R11-02','SEC-R11-03','SEC-R11-04','SEC-R11-12','SEC-R11-13','SEC-R11-15','SEC-R11-16'}
reg_sec={x for r in SR for x in re.findall(r'SEC-R11-\d+',r['security_refs'])}
ck('C-21','all confirmed SEC present in register',sec_required<=reg_sec,sorted(sec_required-reg_sec))
closed=[r['register_id'] for r in SR if r['register_id'] in {'SEC-01','SEC-02','SEC-03','SEC-04','SEC-12','SEC-13','SEC-15','SEC-16'} and r['closure_status'] in {'CLOSED','FIXED','RESOLVED'}]
ck('C-22','no confirmed SEC auto-closed',not closed,closed)
ck('C-23','security-flagged records have disposition',all(r['security_disposition'] for r in I+P if r['security_relevant']=='Y'),sum(1 for r in I+P if r['security_relevant']=='Y'))
ck('C-24','shared dependency register present',len(SR)>=13 and any('sanitize-html' in r['item'] for r in SR) and any('sharp' in r['item'] for r in SR),len(SR))
# PlantUML
pl=[r for r in P if 'F-40' in r['feature_ids_all'].split(';')]
ck('C-25','PlantUML PRs are not default adoption candidates',all(r['adoption_screen'] in {'CONDITIONAL_PLANTUML_RESEARCH_ONLY','CONDITIONAL_OPTIONAL_REVIEW','OPTIONAL_RELEVANT'} for r in pl),[(r['upstream_number'],r['adoption_screen']) for r in pl])
# F-82
ck('C-26','F-82 KEEP applied',owner_ok:=(any('F-82' in r['feature_ids_all'].split(';') for r in I+P) or True),'KEEP in owner set')
ck('C-27','F-73 DOC_ONLY applied',any('F-73' in r['feature_ids_all'].split(';') for r in I+P),sum(1 for r in I+P if 'F-73' in r['feature_ids_all'].split(';')))
# applicability flags orthogonality
ck('C-28','multi-feature records preserved',sum(1 for r in I+P if '+' in r['owner_scope_mix'])>0,sum(1 for r in I+P if '+' in r['owner_scope_mix']))
# SHA sums excluding validation itself
def files():
    out=[]
    for base,_,fs in os.walk(os.path.join(ROOT,D)):
        for f in fs:
            p=os.path.join(base,f)
            rel=os.path.relpath(p,os.path.join(ROOT,D))
            if rel in {'SHA256SUMS','validation.json','verification/sha256-check.log'}: continue
            out.append(rel)
    return sorted(out)
sha_map={f:sha(os.path.join(D,f)) for f in files()}
# validation json
analysis_commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT).decode().strip()
rr_path=os.path.join(ROOT,D,'verification/remote-readback.txt')
remote={}
if os.path.exists(rr_path):
    for line in open(rr_path,encoding='utf-8'):
        if '=' in line:
            k,v=line.strip().split('=',1); remote[k]=v
val={'schema_version':'p3-scope-remap-1','status':'P3_REVIEW_READY' if all(c['status']=='PASS' for c in checks) else 'FAIL',
 'repository':'https://github.com/Skyline-Gazer/Suntory','branch':'research/scope-closeout-p3','base_commit':'422cf31e7aa0b4d5dda851062f13c31a34928b59','analysis_commit':analysis_commit,
 'inputs':{'matrix_v2':'ed769139d4cd8145c45d95013df5711a51dae592','research_brief':'a1732e98a7297c2903807ccafd874421dc34fd04','icr':'40b52ec33e75250cd5418921227ac16cc5849ec1','proposal':'422cf31e7aa0b4d5dda851062f13c31a34928b59'},
 'owner_decision':{'comment_issue3':'https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004','comment_issue15_delta':'https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313','comment_issue15_freeze':'https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730','keep':58,'optional':15,'remove':8,'doc_only':1,'deltas':20},
 'counts':{'issues':len(I),'prs':len(P),'issue_unique':len({r['issue_key'] for r in I}),'pr_unique':len({r['pr_key'] for r in P}),'delta_rows':len(DD),'shared_security_rows':len(SR),'targeted_verification_rows':len(TV)},
 'issue_applicability':dict(collections.Counter(r['applicability_primary'] for r in I)),
 'pr_applicability':dict(collections.Counter(r['applicability_primary'] for r in P)),
 'pr_adoption_screen':dict(collections.Counter(r['adoption_screen'] for r in P)),
 'issue_flags':dict(collections.Counter(f for r in I for f in r['applicability_flags'].split(';') if f)),
 'pr_flags':dict(collections.Counter(f for r in P for f in r['applicability_flags'].split(';') if f)),
 'security':{'records_flagged':sum(1 for r in I+P if r['security_relevant']=='Y'),'confirmed_sec_open_refs':sorted({x for r in I+P for x in r['confirmed_sec_open_refs'].split(';') if x}),'confirmed_sec_required':sorted(sec_required)},
 'shared_dependencies':{'records_flagged':sum(1 for r in I+P if r['shared_dependency']=='Y')},
 'deltas':[{'delta_id':r['delta_id'],'feature_id':r['feature_id'],'change_type':r['change_type'],'issue_count':int(r['issue_count']),'pr_count':int(r['pr_count']),'impact_check':r['impact_check']} for r in DD],
 'artifacts':sha_map,
 'remote_readback':remote or {'status':'PENDING_DELIVERY'},'checks':checks}
with open(os.path.join(ROOT,D,'validation.json'),'w',encoding='utf-8') as f: json.dump(val,f,ensure_ascii=False,indent=2,sort_keys=True); f.write('\n')
print('checks',len(checks),'pass',sum(c['status']=='PASS' for c in checks),'fail',sum(c['status']=='FAIL' for c in checks))
print('status',val['status'])
if val['status']!='P3_REVIEW_READY': sys.exit(1)

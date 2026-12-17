import os,subprocess as sp,json,hashlib,pathlib
r=pathlib.Path(os.environ['R'])
os.environ['GIT_INDEX_FILE']=str(r/'isolated.index')
def git(*a,data=None):return sp.check_output(['git',*a],input=data)
def digest(b):return hashlib.sha256(b).hexdigest()
h='9504182b9da48af1dc2c553d15bc5cde9aef4677'
t='1a26702669da7ea427a3d9c11d9a1e0131318104'
e='625063afe9e8bace2817436961cba2df7a3c899f'
d='docs/audit/wp-simplify-decouple-ci-2026-12/'
def read(n):return git('show',e+':'+d+'p15-9504182b/'+n)
b=read('activation-bindings.json')
j=json.loads(b)
assert digest(b)=='65ab06c0a6ee2151dda3aef1f6d3927788138b901bee155f9f04eb14dc4d5661'
assert j['candidate']==h and j['tree']==t and git('rev-parse',h+'^{tree}').decode().strip()==t
for k,v in j['evidence_sha256'].items():assert digest(read(k))==v
p=digest(read('activation-proposal.md'))
assert p=='f53193a001536ea268c8ce0428ab0c6b37a46fea63b69ab5e560563968cb9330'
files=dict(line.split()[::-1] for line in read('impl1.sources').decode().splitlines())
assert set(files)==set(git('diff','--name-only',h+'^',h).decode().splitlines())
for k,v in files.items():assert digest(git('show',h+':'+k))==v
assert git('show',h+':.github/workflows/build.yml').count(b'run_package_tests WP-L5-DEP-COMPAT ')==1
a='4d2b66d6d3af7e3a33db84babfcf5367783b44f5'
delta=git('show',a+':'+d+'p15-03ed/p15-delta.md')
assert digest(delta)==j['amendment_sha256']
q='docs/wp-l5-dep-compat-contract-delta-p15.md'
f='docs/contract-activation-dep-compat-p15-2026-12-17.md'
graphs=['9b815fc05e823936b4616d2080695db9ee63597b45c4f228de0aa42c5eff7e64','ed049560073276523b08f3ccb1216a8ec96219e45f3b3b1dc8416bf03319d8bc']
for g in graphs:assert g.encode() in read('proof.json') and g.encode() in read('activation-proposal.md')
body=f"""# DEP-COMPAT v3 prospective P-15 activation for #154

The Owner authorizes only [the P-15 addendum](wp-l5-dep-compat-contract-delta-p15.md) from the commit adding this record. Preserve [v3 and its five duties](contract-activation-dep-compat-2026-12-14.md), P-01 through P-26 and all Gate jurisdictions. The pending header remains verbatim.

- Addendum {a} SHA-256 {digest(delta)}
- Reviewed candidate {h} tree {t} on dev {j['base']}
- Audit {e} at {d}p15-9504182b/
- activation-proposal.md SHA-256 {p}
- activation-bindings.json SHA-256 {digest(b)}
- npm graph {graphs[0]}
- pnpm graph {graphs[1]}

Both documents and all their included bindings govern this record. Exclude equivalence.json. The Owner accepts PASS_WITH_LIMITATIONS for missing raw runner preimages and coordinated policy and verifier replacement risk only. No assertion waiver or cross-graph credit.

Preserve the historical FAIL and UNVERIFIED at 03ed25f0. No retrospective credit. Task 5.2 stays open. R8 v1.6, R9 v1.3 and DEP-COMPAT v3.1 and v3.2 remain inactive. No Gate PASS, integration, cutover, protection change or lifecycle authority. Stage-2 remains locked.
""".encode()
def add(path,data):
 oid=git('hash-object','-w','--stdin',data=data).decode().strip()
 git('update-index','--add','--cacheinfo','100644',oid,path)
def tree():return git('write-tree').decode().strip()
git('read-tree',h)
add(q,delta)
prior=tree()
add(f,body)
effective=tree()
assert set(git('diff','--name-only',h,effective).decode().splitlines())=={f,q}
def valid():
 return git('ls-files','--',f) and git('show',':'+f)==body and digest(git('show',':'+q))==j['amendment_sha256'] and tree()==effective
assert valid()
controls={}
for name,x in [('digest',digest(delta)),('candidate',h),('tree',t),('graph',graphs[0]),('unrelated','only [the P-15 addendum]'),('authority','No Gate PASS')]:
 add(f,body.replace(x.encode(),b'INVALID' if name not in ['authority','unrelated'] else (b'Gate PASS and integration authorized' if name=='authority' else b'also v3.1')))
 assert not valid()
 controls[name]='rejected by exact fixture comparison'
 add(f,body)
 assert valid()
git('update-index','--force-remove',f)
assert not valid() and tree()==prior
controls['missing']='inactive'
add(f,body)
assert valid()
(r/'record.md').write_bytes(body)
(r/'delta.md').write_bytes(delta)
print(json.dumps(dict(scope='Isolated Git index rehearsal only. Exact byte comparison, no platform enforcement.',candidate=h,tree=t,baseline_with_inert_delta=prior,rollback=prior,with_record=effective,record_sha256=digest(body),amendment=digest(delta),controls=controls,guarded_calls=1,verified_files=files),indent=2))

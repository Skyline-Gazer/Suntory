import pathlib,json,hashlib,tarfile,re
from pathlib import Path
c=Path('/home/ian/workspace/suntory-continuity/receipts')
r=json.loads((c/'wp-l5-pkg-remediation-2026-12-12-r3.json').read_text())
print(r['artifacts'].__str__()[:600])
for name in ['red.final','red.prepack','red.confirm','green.audit','strict.audit','refactor.tests']:
 x=r['checks'][name];b=Path(x['output']).read_bytes(); assert hashlib.sha256(b).hexdigest()==x['sha256']
 print(name,x['exit'],x['sha256'],[l[:160] for l in b.decode().splitlines() if re.search('missing required tarball path|ℹ pass|ℹ fail|dist/ ready|Missing expected exception|3.1.8',l)][:6])
d=Path(r['evidence_root'])
for case in ['green','strict']:
 l=(d/case/'pnpm/pnpm-lock.yaml').read_text().split('  suntory-theme@file:')[-1].split('\n\n')[0]
 print(case,[s for s in l.splitlines() if '@iconify/utils' in s]);assert ('@iconify/utils' in l)==(case=='green')
with tarfile.open('suntory-theme-6.17.0.tgz') as t:
 code=t.extractfile('package/dist/integration/index.js').read().decode()
 for s in ['ATTACHMENT_PROTECTED_SOURCE','isProtectedPost(parseYaml(match[1]))','Object.hasOwn(fields, key) && fields[key] !== false','defaultYamlParse','CONTENT_ROOT_EMPTY','allowEmptyContent || emptyContent']:
  assert s in code,s
  print(s)
 for mgr in ['adapter','npm','pnpm']:
  p=Path(mgr)/'node_modules/suntory-theme'
  for f in t.getmembers():assert t.extractfile(f).read()==(p/f.name[8:]).read_bytes()
  print(mgr,'verified',len(t.getmembers()))
 pkg=json.load(t.extractfile('package/package.json'));assert 'yaml' in pkg['dependencies'] and '@iconify/utils' not in str(pkg)
print('archive',hashlib.sha256(Path('suntory-theme-6.17.0.tgz').read_bytes()).hexdigest())
print('integration',hashlib.sha256(code.encode()).hexdigest())
for m in ['npm','pnpm']:
 for d in ['string','dupe']:
  assert ('InvalidContentEntryDataError' if d=='string' else 'Map keys must be unique') in Path(m+'-'+d+'.log').read_text()
 for n in ['qp','qd']:assert Path(m+'-sample-'+n+'/index.md').read_bytes()==Path('oldsite-sample-'+n+'/index.md').read_bytes()

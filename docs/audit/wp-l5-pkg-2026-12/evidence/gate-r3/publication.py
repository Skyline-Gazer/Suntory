import sys,subprocess,os,json,hashlib,tarfile,shutil
from pathlib import Path
root=Path.cwd()
mode=sys.argv[1]
old=mode=='old'
site=root/('oldsite' if old else 'npm')
posts=site/'content/posts'
archive=(root/'original' if old else root)/'suntory-theme-6.17.0.tgz'
installed=(site/'node_modules/suntory-theme').resolve()
assert installed.is_relative_to(site)
with tarfile.open(archive) as tar:
 for m in tar:
  assert tar.extractfile(m).read()==(installed/m.name[8:]).read_bytes()
print(mode,'installed bytes verified',hashlib.sha256(archive.read_bytes()).hexdigest(),flush=True)
cases=['link','nested'] if old else ['link','nested','valid','external','lexical','collision','missing','draftlink']
rows=[]
for case in cases:
 name=mode+'-'+case
 a=posts/'orchard'; b=posts/'vault'; child=a/'group'/'chapter'
 def bundle(d,slug,flag=''):
  d.mkdir(parents=True)
  (d/'index.md').write_text(f'---\ntitle: Test {slug}\nid: id-{slug}\nslug: {slug}\npublished: 2026-01-02\n{flag}---\n\nText for {slug}\n')
 marker=b'GATE-R3-BYTES-'+case.encode()+b'\x00\xff'
 bundle(a,'open-route')
 bad='ATTACHMENT_PROTECTED_SOURCE'; expected={}
 def attach(p,suffix=b''):
  p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(marker+suffix)
 if case in ['link','draftlink']:
  bundle(b,'locked-route',('draft' if case=='draftlink' else 'private')+': true\n')
  attach(b/'sub/fig.bin')
  (a/'alias.bin').symlink_to('../vault/sub/fig.bin')
  if old: expected['posts/open-route/alias.bin']=b''
 elif case=='nested':
  bundle(child,'locked-route','draft: true\n');attach(child/'note.bin')
  if old: expected['posts/open-route/group/chapter/note.bin']=b''
 elif case=='valid':
  bundle(child,'separate-route');bundle(b,'shared-route')
  attach(a/'self.bin',b'S');attach(a/'art/plates/a.bin',b'A');attach(child/'note.bin',b'N');attach(b/'sub/fig.bin',b'B')
  (a/'alias.bin').symlink_to('../vault/sub/fig.bin')
  expected={'posts/'+k:v for k,v in [('open-route/self.bin',b'S'),('open-route/art/plates/a.bin',b'A'),('open-route/alias.bin',b'B'),('shared-route/sub/fig.bin',b'B'),('separate-route/note.bin',b'N')]}
 elif case=='external':
  attach(root/'outside.bin');(a/'alias.bin').symlink_to(root/'outside.bin');bad='ATTACHMENT_SYMLINK_ESCAPE'
 elif case=='lexical':
  attach(a/'%2e%2e%2fproof.bin');bad='ATTACHMENT_ENCODED_ESCAPE'
 elif case=='collision':
  attach(a/'one.bin');attach(a/'One.bin',b'2');bad='ATTACHMENT_COLLISION'
 elif case=='missing':
  (a/'lost.bin').symlink_to('absent.bin');bad='ATTACHMENT_MISSING'
 cmd=[str(site/'node_modules/.bin/astro'),'build','--root',str(site),"--force"]
 log=root/(name+'.log')
 with log.open('w') as f:
  rc=subprocess.run(cmd,env=dict(os.environ,BASE_URL='/blog/'),stdout=f,stderr=subprocess.STDOUT).returncode
 dist=site/'dist'; data={};count=0
 for p in dist.rglob('*'):
  if p.is_file():
   count+=1; content=p.read_bytes()
   if marker in content:data[str(p.relative_to(dist))]=content
 evidence=[l for l in log.read_text().splitlines() if 'ATTACHMENT_' in l or 'attachments published=' in l]
 ok=(rc==0 if expected else rc!=0 and '['+bad+']' in log.read_text()) and data=={k:marker+v for k,v in expected.items()} and count>0
 if case=='missing':ok=ok and not (dist/'posts/open-route/lost.bin').exists()
 row=dict(fixture=name,command=cmd,exit=rc,log=str(log),diagnostic=evidence,files_scanned=count,marker_hex=marker.hex(),matches={k:v.hex() for k,v in data.items()},passed=ok)
 print(json.dumps(row),flush=True);rows.append(row)
 (root/(mode+'-results.json')).write_text(json.dumps(rows,indent=2))
 for d in [a,b]:
  if d.exists():d.rename(root/(name+'-'+d.name))
assert all(r['passed'] for r in rows)

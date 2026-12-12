import os,subprocess,sys,json
from pathlib import Path
for m in ['npm','pnpm']:
 site=Path.cwd()/m
 a=site/'content/posts/local'
 a.mkdir()
 (a/'index.md').write_text('---\ntitle: Local\nid: local\nslug: local\npublished: 2026-01-01\n---\n\nLocal\n')
 (a/'media.bin').write_bytes(b'LOCAL-R3-CLIP')
 (a/'alias.bin').symlink_to('media.bin')
 try:
  cmd=[str(site/'node_modules/.bin/astro'),'build','--root',str(site),'--force']
  with open(m+'-same.log','w') as f:rc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,env=dict(os.environ,BASE_URL='/blog/')).returncode
  print(cmd,rc)
  paths=[p.relative_to(site/'dist').as_posix() for p in (site/'dist').rglob('*') if p.is_file() and p.read_bytes()==b'LOCAL-R3-CLIP']
  print(paths)
  assert rc==0 and sorted(paths)==['posts/local/alias.bin','posts/local/media.bin']
 finally:a.rename(m+'-local-fixture')

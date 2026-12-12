from pathlib import Path
import os,sys,subprocess as sp,json,shutil
s=Path.cwd(); mgr=sys.argv[1]; site=s/mgr; old=mgr=='oldsite'; posts=site/'content/posts'; dist=site/'dist'
def build(case):
 tag=mgr+'-'+case
 if dist.exists():shutil.rmtree(dist)
 cmd=[str(site/'node_modules/.bin/astro'),'build','--root',str(site),'--force']
 log=s/(tag+'.log')
 with log.open('w') as f: rc=sp.run(cmd,stdout=f,stderr=sp.STDOUT,env=dict(os.environ,BASE_URL='/blog/')).returncode
 text=log.read_text()
 files={str(p.relative_to(dist)):p.read_bytes() for p in dist.rglob('*') if p.is_file()}
 row=dict(tag=tag,cmd=cmd,exit=rc,files=len(files),log=str(log),diag=[l for l in text.splitlines() if any(x in l for x in ['CONTENT_ROOT','published=','Expected','duplicate','unique','[ERROR]','draft','private','InvalidContent','About page content'])][:12])
 return text,files,row
rows=[]
def record(row,result):
 row['ok']=result; rows.append(row);print(json.dumps(row),flush=True);(s/(mgr+'-matrix.json')).write_text(json.dumps(rows,indent=2))
groups=[{'qd':'"draft": true','qp':"'private': true"}]
if not old: groups += [{'space':'draft : true','anchor':'draft: &off false\nprivate: *off','tag':'private: !!bool false','off':'draft: false','regular':'','flow':'private: true','flowoff':'draft: false'}, {'string':'draft: "true"'},{'dupe':'draft: true\ndraft: false'}]
for group in groups:
 case=next(iter(group));expected={}
 for name,value in group.items():
  d=posts/name;d.mkdir()
  fm=f'title: Sample-{name}\nid: id-{name}\nslug: {name}\npublished: 2026-01-01\n'+value
  if name.startswith('flow'):fm='{'+fm.replace('\n',', ')+'}'
  (d/'index.md').write_text('---\n'+fm+'\n---\n\nR3BODY'+name+'END\n')
  token=('R3MARK'+name+'END').encode()
  (d/'clip.bin').write_bytes(token)
  if old or name in ['off','regular','anchor','tag','flowoff']:expected['posts/'+name+'/clip.bin']=token
 text,files,row=build(case)
 data={k:v for k,v in files.items() if b'R3MARK' in v}
 row['hits']={k:v[:70].hex() for k,v in data.items()}
 row['pages']=[n for n in group if 'posts/'+n+'/index.html' in files]
 record(row,data==expected and (row['exit']==0 if case not in ['string','dupe'] else True) and not set(row['pages']).intersection({'qd','qp','space','flow','string','dupe'}))
 for name in group:(posts/name).rename(s/(mgr+'-sample-'+name))
c=site/'content';backup=site/'saved-content';cfg=site/'astro.config.mjs';raw=cfg.read_text()
c.rename(backup)
try:
 c.mkdir()
 text,files,row=build('empty')
 record(row,'CONTENT_ROOT_EMPTY' in text and (('About page content not found' in text and row['exit']!=0) if old else (row['exit']==0 and 'index.html' in files)))
 c.rename(site/'empty-root')
 if not old:
  text,files,row=build('missing');record(row,row['exit']!=0 and 'CONTENT_ROOT_MISSING' in text)
  cfg.write_text(raw.replace('parseYaml: parse','parseYaml: parse, allowEmptyContent:true'))
  text,files,row=build('allowed');record(row,row['exit']==0 and 'index.html' in files)
finally:
 cfg.write_text(raw);backup.rename(c)
assert all(r['ok'] for r in rows)

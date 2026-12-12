import sys,os,pathlib
S=pathlib.Path(os.environ['S'])
errors=[]
def check(name,b):
 print(name, bool(b))
 if not b:errors.append(name)
for case in sys.argv[2:]:
 label=sys.argv[1]+'.'+case
 d=S/'results'/label/'dist'
 log=(S/(label+'.log')).read_text()
 rc=int((S/(label+'.exit')).read_text())
 print(label,'build exit',rc)
 check('inputs unchanged','FAILED' not in (d.parent/'check').read_text())
 if case=='public':
  check('success',rc==0)
  check('warning',all(k in log for k in ['CONFIG_REMOVED_KEY','devPrivatePreview','draft']))
  for route in ['group/chapter','local','default/nested','direct','robots']:
   p=d/'posts'/route
   check(route+' relative link','href="note.bin"' in (p/'index.html').read_text() and (p/'note.bin').exists() and (p/'note.bin').read_text().strip()=='ATTACH-'+route.split('/')[-1])
  check('markdown absent',not (d/'posts/mdtest').exists())
  check('no locale prefix',not (d/'posts/zh-cn').exists())
  check('hello',(d/'posts/hello/index.html').exists())
  check('draft absent',not (d/'posts/hidden').exists() and not any(any(k in f.read_bytes() for k in [b'ATTACH-hidden',b'BODY-hidden',b'TITLE-hidden']) for f in d.rglob('*') if f.is_file()))
  for f in ['index.html','archive/index.html','rss.xml','atom.xml','llms.txt','llms-full.txt','sitemap-0.xml','api/allPostMeta.json']:
   body=(d/f).read_text()
   check(f, 'posts/direct/' not in body and 'TITLE-direct' not in body and ('posts/robots/' in body or 'TITLE-robots' in body)==f.endswith('html') and ('hello' in body.lower()))
  check('robots meta','noindex' in (d/'posts/robots/index.html').read_text() and not (d/'posts/robots.md').exists())
 elif case in ('cross','escape','collision'):
  check(case,rc!=0 and {'cross':'ATTACHMENT_PROTECTED_SOURCE','escape':'ATTACHMENT_SYMLINK_ESCAPE','collision':'ATTACHMENT_COLLISION'}[case] in log and not list(d.rglob('*.bin')))
 else:
  encryption=case in ('password','passwordHint','encrypted')
  check(case+' diagnostic',rc!=0 and 'legacy/index.md' in log and (case if encryption else 'private') in log and ('LEGACY_ENCRYPTION_FORBIDDEN' if encryption else 'remove' if case=='off' else 'draft: true') in log)
  check(case+' no output',not any(f.is_file() for f in d.rglob('*')))
print('failures',errors)
sys.exit(bool(errors))

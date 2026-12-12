from pathlib import Path
import sys,os,hashlib,base64,json,re,tarfile
d=Path(sys.argv[1]);tar=Path(sys.argv[2]).resolve()
t='file:'+str(Path(os.path.relpath(tar, Path.cwd())))
with tarfile.open(tar) as f:m=json.load(f.extractfile('package/package.json'))
i='sha512-'+base64.b64encode(hashlib.sha512(tar.read_bytes()).digest()).decode()
p=json.loads((d/'package.json').read_text());p['dependencies']['suntory-theme']=t
if str(d)=='adapter':p['dependencies'].update({'@astrojs/cloudflare':'^14.4.11','wrangler':'^4.173.1'})
(d/'package.json').write_text(json.dumps(p,indent=2))
print(d,t,i)
if str(d)=='pnpm':
 s=Path('/home/ian/workspace/l5-pkg-gate-scratch/gate-r3/pnpm/pnpm-lock.yaml').read_text()
 s=re.sub('file:[^ ]*suntory-theme-6.17.0.tgz',lambda a:t if '(' not in a.group() else a.group(),s)
 s=re.sub(r'sha512-[^ ,]+(?=, tarball: file:../suntory-theme)',i,s)
 s=s.replace("    version: 6.17.0\n    engines:", "    version: "+m["version"]+"\n    engines:")
 a,b=s.split('  suntory-theme@file:',2)[0:2],s.split('  suntory-theme@file:')[2]
 b=b.replace("      '@iconify/utils': 3.1.8\n","",1)
 (d/'pnpm-lock.yaml').write_text('  suntory-theme@file:'.join(a+[b]))
else:
 l=json.loads((Path('/home/ian/workspace/l5-pkg-gate-scratch/gate-r3')/('adapter' if str(d)=='adapter' else 'npm')/'package-lock.json').read_text())
 l['packages']['']['dependencies']=p['dependencies']
 l['packages']['node_modules/suntory-theme'].update(version=m['version'],resolved=t,integrity=i,dependencies=m['dependencies'])
 (d/'package-lock.json').write_text(json.dumps(l,indent=2))

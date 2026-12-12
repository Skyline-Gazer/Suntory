import {auditTarballInventory,auditManifest} from './source/scripts/check-package-boundary.mjs'
import {readFileSync,writeFileSync,cpSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
for(const mode of ['vendored','bundled','postinstall']){
 let cwd='bad-'+mode
 cpSync('extracted/package',cwd,{recursive:true})
 let f=cwd+'/package.json',m=JSON.parse(readFileSync(f))
 if(mode==='postinstall') m.scripts.postinstall='echo gate-marker'
 else{
 let dep='@astrojs/cloudflare',prefix='dist/integration/vendor/'
 if(mode==='bundled'){prefix='node_modules/';m.dependencies[dep]='^14.4.10';delete m.devDependencies[dep];m.bundledDependencies=[dep]}
 cpSync('adapter/node_modules/'+dep,cwd+'/'+prefix+dep,{recursive:true})
 }
 writeFileSync(f,JSON.stringify(m))
 const files=JSON.parse(execFileSync('npm',['pack','--dry-run','--ignore-scripts','--json'],{cwd}))[0].files.map(f=>f.path)
 console.log(mode,files.length)
 if(mode!=='postinstall')assert.throws(()=>auditTarballInventory(files),e=>{console.log(e.message.split('\n')[0]);return e.message.includes('adapter present')})
 if(mode!=='vendored')assert.throws(()=>auditManifest(cwd),e=>{console.log(e.message);return e.message.includes(mode==='postinstall'?'postinstall':'deploy adapter')})
}

import * as audit from "./source/scripts/check-package-boundary.mjs";
import { readFileSync as read,existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const pkg=audit.auditManifest("extracted/package")
const inventory=JSON.parse(read("pack.json"))[0].files.map(f=>f.path)
assert.deepEqual(JSON.parse(read("dry.json"))[0].files.map(f=>f.path),inventory)
assert.equal(inventory.length,new Set(inventory).size)
audit.auditTarballInventory(inventory)
console.log(pkg.name,pkg.version,pkg.exports,pkg.peerDependencies,pkg.peerDependenciesMeta)
for(const p of ["dist/schemas/suntory-config.schema.json","src/styles/markdown.css","src/layouts/MainGridLayout.astro","src/components/layout/Footer.astro",...["integration","collections","config","public"].flatMap(n=>["js","d.ts"].map(ext=>"dist/"+n+"/index."+ext))])assert(inventory.includes(p),p)
const code=read('extracted/package/dist/integration/index.js','utf8')
assert.match(code,/ownerOf\(sourceReal\)\?\.protectedPost/)
assert.match(code,/child\?\.protectedPost/)
console.log("Integration",createHash("sha256").update(code).digest("hex"),code.split('\n').filter(l=>l.includes('ATTACHMENT_PROTECTED_SOURCE')))
const sources=new Map()
for(const p of inventory){
 assert(!/^(pnpm-lock.yaml|starter\/|public\/|content\/|scripts\/|tests\/|docs\/)|(^|\/)\.env|\.spec\.ts$/.test(p))
 const content=read("extracted/package/"+p)
 assert(!content.includes('/home/ian/'),p)
 if(/\.(?:svelte|js|mjs|css|ts|astro|styl)$/.test(p))sources.set(p,content.toString())
 console.log(p,createHash("sha256").update(content).digest("hex"))
}
for(const [n,v] of Object.entries(pkg.dependencies)){
 const refs=[...sources].filter(([p,s])=>s.includes(n.startsWith('@iconify-json/')?'@iconify-json/':n)).map(([p])=>p)
 console.log('DEPENDENCY',n,v,refs.slice(0,3))
}
for(const n of ['astro','@astrojs/svelte','svelte','sharp','@astrojs/check','typescript'])assert(pkg.peerDependencies[n] && !pkg.dependencies[n])
for(const n of ['npm','pnpm'])assert(!existsSync(n+'/node_modules/@astrojs/cloudflare'))
function reject(label,fn,expected){
 assert.throws(fn,e=>{console.log(label,e.message);return e.message.includes(expected)})
}
reject('postinstall',()=>audit.assertNoInstallScripts({...pkg,scripts:{postinstall:'echo fixture-marker'}}),'postinstall')
for (const field of ['dependencies','optionalDependencies','peerDependencies','peerDependenciesMeta','bundledDependencies','bundleDependencies']){
 const dep='@astrojs/cloudflare'
 const block=field.startsWith('bundle')?[dep]:{[dep]:'^14.4.10'}
 reject(field,()=>audit.assertDeployAdapterAbsent({...pkg,[field]:block}),field)
}
for(const p of ['node_modules/@astrojs/cloudflare/index.js','dist/vendor/@astrojs/cloudflare/index.js'])reject(p,()=>audit.auditTarballInventory([...inventory,p]),'adapter present')
reject('docs path',()=>audit.auditTarballInventory([...inventory,"docs/bad.md"]),'forbidden path')
reject('missing integration',()=>audit.auditTarballInventory(inventory.filter(p=>p!=='dist/integration/index.js')),'missing required')
for(const [p,s] of sources)assert(!s.includes('@astrojs/cloudflare'),p)

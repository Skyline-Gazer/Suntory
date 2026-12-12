set -ex
for mgr in npm pnpm;do
 (cd "$mgr"
 node --input-type=module - <<'JS'
import assert from "node:assert/strict"
for (const n of ["","/config","/public","/collections","/styles/markdown.css","/Footer.astro","/MainGridLayout.astro","/package.json","/bin/cli.mjs"]) {
 const req='suntory-theme'+n
 console.log(req,import.meta.resolve(req))
 if (['','/config','/public','/package.json'].includes(n))console.log(Object.keys(await import(req,n==='/package.json'?{with:{type:'json'}}:{})))
}
const {parseSuntoryConfig}=await import('suntory-theme/config')
const {publicProjection}=await import('suntory-theme/public')
const parse=val=>parseSuntoryConfig('',()=>({site:{title:'R2'},locales:{default:'en',supported:['en']},...val}))
const base=parse({}).config
for(const v of [true,false,'CANARY']){
 const result=parse({legacyComments:v})
 console.log(result.deprecations)
 assert.deepEqual(result.config,base)
 const p=publicProjection({...result.config,secret:'PRIVATE_R2',site:{...base.site,token:'PRIVATE_R2'},devPrivatePreview:true},{site:'https://example.test',isProd:true})
 assert(!JSON.stringify(p).includes('PRIVATE_R2') && !p.preview.private)
}
console.log('default-deny validated, removed key has no effect')
JS
 node --input-type=module -e 'await import("suntory-theme/bin/cli.mjs")'
 )
done

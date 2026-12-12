import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
for(const rev of ['old','source']){
const {planBundleAttachments}=await import(pathToFileURL(resolve(rev,'src/lib/attachment-containment.ts')))
const {publishBundleAttachments}=await import(pathToFileURL(resolve(rev,'src/integration/attachment-publisher.ts')))
for(const scenario of ['link','nested']){
 const contentRoot=resolve('plan-input',scenario)
 const entries=[['orchard','open-route',false],[scenario==='link'?'vault':'orchard/group/chapter','locked-route',true]].map(([path,qualifiedId,protectedPost])=>({filePath:resolve(contentRoot,path,'index.md'),qualifiedId,protectedPost}))
 const opts={entries,contentRoot,distDir:resolve('plan-output',rev,scenario),defaultLocale:'en'}
 console.log(rev,scenario,opts)
 for (const action of [planBundleAttachments,publishBundleAttachments]) {
 if(rev==='old'){
 const result=action(opts);console.log(action.name,result)
 assert.equal((result.files||result.published).length,1)
 }else assert.throws(()=>action(opts),e=>{console.log(action.name,e.message);return e.code==='ATTACHMENT_PROTECTED_SOURCE'})
 }
}}

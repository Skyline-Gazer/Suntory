import {resolve} from 'node:path'
import {readFileSync,cpSync} from 'node:fs'
import assert from 'node:assert/strict'
for (const dir of ['old','source']) {
 const {publishBundleAttachments}=await import('./'+dir+'/src/integration/attachment-publisher.ts')
 for (let f of ['qp','qd']) {
 const contentRoot=resolve('direct',dir,f),distDir=resolve('direct-out',dir,f)
 cpSync('oldsite-sample-'+f,contentRoot+'/'+f,{recursive:true})
 const result=publishBundleAttachments({contentRoot,distDir,defaultLocale:'en'})
 console.log(dir,f,result)
 assert.equal(result.published.length,dir==='old'?1:0)
 if(dir==='old')assert.deepEqual(readFileSync(distDir+'/posts/'+f+'/clip.bin'),readFileSync(contentRoot+'/'+f+'/clip.bin'))
 }
}

import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
let f='adapter/package-lock.json',l=JSON.parse(readFileSync(f))
for(let [name,version] of Object.entries(l.packages['node_modules/wrangler/node_modules/workerd'].optionalDependencies)){
 let key='node_modules/wrangler/node_modules/'+name
 if(l.packages[key])continue
 let {cpu,os,dist,license,engines}=JSON.parse(execFileSync('npm',['view',name+'@'+version,'--json','--registry=https://registry.npmjs.org']))
 console.log(name,os,cpu,version)
 l.packages[key]={version,resolved:dist.tarball,integrity:dist.integrity,cpu,os,license,engines,optional:true}
}
writeFileSync(f,JSON.stringify(l,null,2))

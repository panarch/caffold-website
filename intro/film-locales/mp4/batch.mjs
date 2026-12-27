import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {openSync,closeSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {locales} from '../strings.mjs'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'../../preview/film-locales')+'/'
const tmp=resolve(import.meta.dirname,'../../.captures/film-locales/export-mp4')+'/'
await mkdir(tmp,{recursive:true})
const sha=v=>createHash('sha256').update(v).digest('hex')
const start=Date.now()
const source={player:sha(await readFile(root+'index.html')),wav:JSON.parse(await readFile(root+'music.json')).sha256,packs:{}}
const queue=[]
for(const lang of locales)for(const theme of ['light','dark']){
 const path=(theme==='dark'?'dark/':'')+lang+'.json'
 source.packs[path]=sha(await readFile(root+path))
 queue.push([lang,theme])
}
const pins=tmp+'source.json'
try{await writeFile(pins,JSON.stringify(source,null,2),{flag:'wx'})}
catch(e){if(e.code!=='EEXIST')throw e;assert.deepEqual(JSON.parse(await readFile(pins)),source,'Inputs changed')}
const failed=[]
async function worker(){
 while(queue.length){
  const [lang,theme]=queue.shift(),name=lang+'-'+theme
  const log=openSync(tmp+name+'.log','w')
  const child=spawn(process.execPath,['encode.mjs',lang,theme],{cwd:import.meta.dirname,stdio:['ignore',log,log]})
  const ok=await new Promise(resolve=>child.on('exit',code=>resolve(code===0)))
  closeSync(log)
  console.log(new Date().toISOString(),name,ok?'ready':'FAILED')
  if(!ok){failed.push(name);if(failed.length>=3)break}
 }
}
await Promise.all(Array.from({length:Number(process.env.JOBS||5)},worker))
console.log({elapsed:(Date.now()-start)/1000,failed})
if(failed.length)process.exitCode=1

// Dry rehearsal for score changes. Write only inside a throwaway preview directory.
import {mkdtemp,copyFile,mkdir,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const dir=await mkdtemp(join(tmpdir(),'film-score-'))
const slot=join(dir,'video','preview','film-locales')
const tool=join(dir,'video','film-locales','music.mjs')
const renders=join(dir,'music','flow','renders')
const master=join(renders,'flow.wav')
const flow=new URL('../../music/flow/',import.meta.url)
const hash=s=>createHash('sha256').update(s).digest('hex')
const select=async (input,ok=true)=>{
 const t=performance.now()
 const path=input?fileURLToPath(new URL(input,flow)):master
 const r=spawnSync(process.execPath,input?[tool,path]:[tool],{encoding:'utf8'})
 assert.equal(r.status===0,ok,r.stderr)
 if(!ok)assert.match(r.stderr,/Expected a RIFF WAV/)
 const current=JSON.parse(await readFile(join(slot,'music.json')))
 if(ok){
   const wav=await readFile(path)
   assert.equal(hash(wav),current.sha256)
   assert(wav.equals(await readFile(join(slot,current.file))))
 }
 console.log(input??'default',Math.round(performance.now()-t)+' ms',ok?'selected':'rejected',current.file)
 return current.file
}
try{
 await mkdir(join(dir,'video','film-locales'),{recursive:true})
 await copyFile(new URL('music.mjs',import.meta.url),tool)
 const missing=spawnSync(process.execPath,[tool],{encoding:'utf8'})
 assert.notEqual(missing.status,0)
 assert.match(missing.stderr,/node render\.mjs/)
 await mkdir(renders,{recursive:true})
 await copyFile(new URL('renders/flow.wav',flow),master)
 const a=await select()
 // Use one generated stem as a distinct, valid WAV only in this temporary preview.
 const b=await select('renders/bed.wav')
 assert.notEqual(a,b)
 assert.equal(await select('flow.m4a',false),b)
 assert.equal(await select(),a)
}finally{await rm(dir,{recursive:true,force:true})}

// Only the shared soundtrack changes. Keep earlier masters and previews intact.
import {createHash} from 'node:crypto'
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=new URL('../preview/film-locales/',import.meta.url)
const tmp=new URL('../.captures/film-locales/',import.meta.url)
const input=process.argv[2]??new URL('../music/flow/renders/flow.wav',import.meta.url)
const wav=await readFile(input).catch(error=>{
  if(process.argv[2]!==undefined||error.code!=='ENOENT')throw error
  throw new Error('Missing intro/music/flow/renders/flow.wav. From the repository root run (cd intro/music/flow && node render.mjs && node verify.mjs), then retry.',{cause:error})
})
assert(wav.toString('ascii',0,4)==='RIFF'&&wav.toString('ascii',8,12)==='WAVE','Expected a RIFF WAV')
const chunks={}
for(let i=12;i+8<=wav.length;){
  const size=wav.readUInt32LE(i+4),key=wav.toString('ascii',i,i+4)
  assert(i+8+size<=wav.length,'Truncated WAV')
  if(key==='fmt '||key==='data'){
    assert(!chunks[key],'Duplicate '+key)
    chunks[key]=wav.subarray(i+8,i+8+size)
  }
  i+=8+size+(size%2)
}
const fmt=chunks['fmt '],data=chunks.data
assert(fmt&&data,'WAV requires format and data')
assert.deepEqual([fmt.readUInt16LE(0),fmt.readUInt16LE(2),fmt.readUInt32LE(4),fmt.readUInt16LE(12),fmt.readUInt16LE(14)],[1,2,48000,4,16],'Expected PCM stereo 48 kHz 16 bit')
assert.equal(data.length,3510*1600*4,'Expected 117 seconds')
const sha256=createHash('sha256').update(wav).digest('hex')
if(process.argv[3])assert.equal(sha256,process.argv[3])
const file='music-'+sha256.slice(0,16)+'.wav'
await mkdir(tmp,{recursive:true})
await mkdir(out,{recursive:true})
async function install(name,bytes){
 const stage=new URL(name+'.'+process.pid,tmp)
 await writeFile(stage,bytes)
 await rename(stage,new URL(name,out))
}
const score={file,sha256,frames:3510,fps:30,sampleRate:48000}
await install(file,wav)
await install('music.json',JSON.stringify(score)+'\n')
console.log(score)

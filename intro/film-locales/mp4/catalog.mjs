// Emit only portable relative MP4 paths. Nothing here configures a host or deploys.
import {readFile,writeFile,rename} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {languages,locales} from '../strings.mjs'
const root=resolve(import.meta.dirname,'../../preview/film-locales')+'/'
const tmp=resolve(import.meta.dirname,'../../.captures/film-locales/export-mp4')+'/'
const pin=JSON.parse(await readFile(tmp+'source.json'))
const sha=data=>createHash('sha256').update(data).digest('hex')
assert.equal(sha(await readFile(root+'index.html')),pin.player)
assert.equal(JSON.parse(await readFile(root+'music.json')).sha256,pin.wav)
const previewOnly=process.argv.includes('--draft')
const files=[],proof=[]
for(const lang of locales)for(const theme of ['light','dark']){
 const stem='caffold-'+lang+'-'+theme,folder=tmp+stem+'/'
 const media=await readFile(root+stem+'.mp4').catch(e=>{if(previewOnly&&e.code==='ENOENT')return null;throw e})
 if(!media)continue
 const info=JSON.parse(await readFile(folder+'info.json'))
 const {file,bytes,sha256}=info
 assert.equal(info.frames,3510)
 assert.deepEqual([info.lang,info.theme,file,bytes,sha256,info.player,info.master],[lang,theme,stem+'.mp4',media.length,sha(media),pin.player,pin.wav])
 const pack=(theme==='light'?'':'dark/')+lang+'.json'
 assert.equal(info.pack,pin.packs[pack])
 assert.equal(sha(await readFile(root+pack)),info.pack)
 assert(media.indexOf('moov')>0&&media.indexOf('moov')<media.indexOf('mdat'))
 files.push({lang,name:languages[lang],theme,file,bytes,sha256})
 if(!previewOnly){
  const test=JSON.parse(await readFile(folder+'web.json'))
  assert(test.sha===sha256&&test.ok&&test.tests.length===13)
  const decoded=(await readFile(folder+'decode.txt','utf8')).trim()
  assert(decoded.startsWith(file+' 3510 frames min_luma_span='))
  proof.push({file,decoded,minPSNR:test.low,maxMAE:test.maxError,checks:test.tests.length})
 }
}
assert.equal(new Set(files.map(f=>f.sha256)).size,files.length)
const manifest={format:'mp4',video:'H.264',width:1920,height:1080,fps:30,frames:3510,duration:117,audio:'AAC',sampleRate:48000,channels:2,totalBytes:files.reduce((s,item)=>s+item.bytes,0),files}
if(previewOnly){
 await writeFile(tmp+'draft.json',JSON.stringify(manifest,null,2))
}else{
 assert.equal(files.length,24)
 assert.equal(locales.length,12)
 const csv=[['locale','theme','filename','bytes','duration_seconds','width','height','fps','frames','sha256'],...files.map(f=>[f.lang,f.theme,f.file,f.bytes,117,1920,1080,30,3510,f.sha256])].map(line=>line.join(',')).join('\r\n')+'\r\n'
 for(const [name,body] of [['mp4.csv',csv],['mp4.json',JSON.stringify(manifest,null,2)+'\n'],['mp4.html',await readFile(new URL('./player.html',import.meta.url))]]){
   await writeFile(tmp+name+'.tmp',body)
   await rename(tmp+name+'.tmp',root+name)
 }
 await writeFile(tmp+'proof.json',JSON.stringify(proof,null,2))
}
const bySize=files.slice().sort((a,b)=>a.bytes-b.bytes)
console.log(files.length,manifest.totalBytes,bySize[0]?.file,bySize[0]?.bytes,bySize.at(-1)?.file,bySize.at(-1)?.bytes)

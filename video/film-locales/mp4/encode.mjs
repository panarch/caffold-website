// One worker per language/theme. Reuse the approved preview's exact renderer.
import {chromium} from '../../../../codger-worktrees/release-notes-v0.36.0/frontend/node_modules/playwright/index.mjs'
import {readFile,writeFile,stat,mkdir,rename,link,unlink} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {locales} from '../strings.mjs'
const sharp=createRequire(import.meta.url)('../../../../codger-worktrees/release-notes-v0.36.0/frontend/node_modules/sharp')
sharp.cache(false)
// Bound decoder threads per process while multiple independent cuts run.
sharp.concurrency(2)
const [lang,theme]=process.argv.slice(2)
assert(locales.includes(lang)&&['light','dark'].includes(theme))
const dark=theme==='dark',name='caffold-'+lang+'-'+theme
const cache=resolve(import.meta.dirname,'../../.captures/film-locales')
const root=resolve(import.meta.dirname,'../../preview/film-locales')+'/'
const job=cache+'/export-mp4/'+name+'/'
await mkdir(job,{recursive:true})
const sha=v=>createHash('sha256').update(v).digest('hex')
const score=JSON.parse(await readFile(root+'music.json'))
assert.match(score.file,/^music-[a-f0-9]{16}\.wav$/)
assert.equal(score.sha256,sha(await readFile(root+score.file)))
assert.equal(score.frames,3510);assert.equal(score.fps,30)
const movie=root+name+'.mp4',temp=job+'pending-'+process.pid+'.mp4'
const pack=(dark?'dark/':'')+lang+'.json'
const asset=JSON.parse(await readFile(cache+'/'+(dark?'dark/':'')+'assets.json'))[lang]
const pins=JSON.parse(await readFile(cache+'/export-mp4/source.json'))
const source=await readFile(root+'index.html','utf8')
assert.equal(sha(source),pins.player)
assert.equal(score.sha256,pins.wav)
assert.equal(sha(await readFile(root+pack)),pins.packs[pack])
assert.equal(asset.sha256,pins.packs[pack])
const trace={lang,theme,file:name+'.mp4',player:pins.player,pack:asset.sha256,master:score.sha256}
const html=source.replace('await change(lang,theme,true)','await change(lang,theme,true);window.render=n=>film.drawFrame(n)')
const types={'index.html':'text/html; charset=utf-8',[pack]:'application/json','geist.woff2':'font/woff2','PretendardVariable.woff2':'font/woff2','music.json':'application/json',[score.file]:'audio/wav'}
const marks=[0,90,478,770,1644,1658,2282,2293,2318,2630,3180,3450,3509]
const start=Date.now()
const record=async (data)=>{
 await writeFile(job+'info.tmp',JSON.stringify({...trace,...data},null,2))
 await rename(job+'info.tmp',job+'info.json')
}
function verify(path){
 const report=execFileSync(cache+'/export-mp4/check',[path,root+score.file],{encoding:'utf8',timeout:90000})
 assert.match(report,/avc1 start=0.000000 duration=117.000000 1920x1080 30.000 fps packets=3510 /)
 assert.match(report,/aac\s+start=0.000000 duration=117.000000 48000 Hz 2 channels/)
 assert.match(report,/source 5616000 decoded 5616000 stereo samples/)
 const offsets=Array.from(report.matchAll(/correlation=([.\d]+) offset=(-?\d+) samples/g))
 assert.equal(offsets.length,6)
 assert(offsets.every(([,r,s])=>+r>.99&&+s===0),report)
 return report
}
if(await stat(movie).catch(e=>{if(e.code!=='ENOENT')throw e})){
 const prior=JSON.parse(await readFile(job+'info.json'))
 for(const k in trace)assert.equal(prior[k],trace[k])
 assert.equal(sha(await readFile(movie)),prior.sha256)
 await writeFile(job+'tracks.txt',verify(movie))
 await record({bytes:prior.bytes,seconds:prior.seconds,sha256:prior.sha256,frames:3510})
 console.log('Verified existing',name)
 process.exit(0)
}
let encoder,code
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 const origin='http://127.0.0.1:41783/film-locales/'
 const errors=[],loaded=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',async r=>{
   const url=new URL(r.request().url())
   const path=url.pathname.slice('/film-locales/'.length)
   if(!url.href.startsWith(origin)||!Object.hasOwn(types,path)){errors.push(url.href.slice(0,100));return r.abort()}
   loaded.push(path)
   await r.fulfill({contentType:types[path],body:path==='index.html'?html:await readFile(root+path)})
 })
 await page.goto(origin+'index.html?lang='+lang+'&theme='+theme)
 await page.waitForFunction(()=>window.render&&document.querySelector('main').ariaBusy==='false'&&document.fonts.status==='loaded')
 const src=await page.evaluate(()=>[document.documentElement.lang,document.documentElement.dir,document.querySelector('[data-theme][aria-pressed=true]').dataset.theme,document.querySelector('audio').dataset.sha256,document.querySelector('canvas').width,document.querySelector('canvas').height])
 assert.deepEqual(src,[lang,lang==='ar'?'rtl':'ltr',theme,score.sha256,1920,1080])
 assert(loaded.includes(pack)&&loaded.includes(score.file)&&loaded.includes('geist.woff2'))
 assert.equal(loaded.includes('PretendardVariable.woff2'),lang==='ko')
 encoder=spawn(cache+'/export-mp4/movie',[root+score.file,temp],{stdio:['pipe','inherit','inherit']})
 const finished=new Promise(resolve=>encoder.on('exit',c=>{code=c;resolve(c);if(c!==0)void page.close()}))
 encoder.stdin.on('error',err=>errors.push(err.message))
 async function capture(n){
   const data=await page.evaluate(frame=>{window.render(frame);return document.querySelector('canvas').toDataURL('image/png').slice(22)},n)
   const png=Buffer.from(data,'base64')
   if(marks.includes(n))await writeFile(job+'frame-'+n+'.png',png)
   return sharp(png).ensureAlpha().raw().toBuffer()
 }
 let pending=capture(0)
 for(let f=0;f<3510;f++){
   const rgba=await pending
   assert.equal(rgba.length,1920*1080*4)
   if(f<3509)pending=capture(f+1)
   if(!encoder.stdin.write(rgba))await once(encoder.stdin,'drain')
   if(f%300===0)console.log(name,f,((Date.now()-start)/1000).toFixed(1)+'s')
 }
 encoder.stdin.end()
 assert.equal(await finished,0)
 assert.deepEqual(errors,[])
 const seconds=(Date.now()-start)/1000
 await writeFile(job+'tracks.txt',verify(temp))
 const bytes=await readFile(temp)
 assert(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'))
 await record({seconds,bytes:bytes.length,sha256:sha(bytes),frames:3510})
 await link(temp,movie) // never clobber an existing cut
 await unlink(temp)
 console.log(name,'done',bytes.length,seconds)
}finally{
 if(encoder&&code===undefined)encoder.kill()
 await browser.close()
}

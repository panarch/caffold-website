import {productFor} from '../../../tools/product.mjs'
// Verify MP4s as received over the private review server, independent of the live Canvas preview.
const {productRequire}=productFor('intro')
const {chromium}=productRequire('playwright')
import {readFile,writeFile,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {locales} from '../strings.mjs'
const base=process.argv[2]||'http://127.0.0.1:41783/film-locales/'
assert.equal(base,'http://127.0.0.1:41783/film-locales/')
const tmp=resolve(import.meta.dirname,'../../.captures/film-locales')+'/'
const frames=[0,90,478,770,1644,1658,2282,2293,2318,2630,3180,3450,3509]
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--disable-sync']})
let pass=0
try{
 for(const lang of locales)for(const theme of ['light','dark']){
  const key='caffold-'+lang+'-'+theme,job=tmp+'export-mp4/'+key+'/'
  const info=JSON.parse(await readFile(job+'info.json','utf8').catch(e=>{if(e.code==='ENOENT'&&process.argv.includes('--ready'))return 'null';throw e}))
  if(!info)continue
  const last=JSON.parse(await readFile(job+'web.json','utf8').catch(e=>{if(e.code==='ENOENT')return 'null';throw e}))
  if(last?.sha===info.sha256&&last.url===base+info.file&&last.tests.length===frames.length&&last.ok){pass++;continue}
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
    if(route.request().url()===base+'decoder-test')return route.fulfill({contentType:'text/html',body:'<link rel="icon" href="data:,"><video controls playsinline muted></video>'})
    if(route.request().url()===base+info.file)return route.continue()
    return route.abort()
  })
  await page.goto(base+'decoder-test')
  const video=page.locator('video')
  const data=await video.evaluate(async(v,url)=>{
    const response=await fetch(url,{cache:'no-store'})
    if(!response.ok)throw Error('HTTP '+response.status)
    const blob=await response.blob()
    const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
    const sha=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
    v.src=URL.createObjectURL(blob)
    v.muted=true
    await v.play()
    await new Promise(res=>setTimeout(res,550))
    v.pause()
    return {url,sha,type:blob.type,bytes:blob.size,w:v.videoWidth,h:v.videoHeight,seconds:v.duration,played:v.currentTime,decoded:v.webkitDecodedFrameCount,audio:v.webkitAudioDecodedByteCount}
  },base+info.file)
  assert.deepEqual([data.sha,data.type,data.bytes,data.w,data.h,data.seconds],[info.sha256,'video/mp4',info.bytes,1920,1080,117])
  assert(data.played>.1&&data.decoded>0&&data.audio>0)
  const tests=[]
  for(const n of frames){
   const ref='data:image/png;base64,'+(await readFile(job+'frame-'+n+'.png')).toString('base64')
   const {thumb,...metrics}=await video.evaluate(async(v,{n,ref})=>{
    const c=document.createElement('canvas');c.width=1920;c.height=1080
    const ctx=c.getContext('2d',{willReadFrequently:true})
    const img=new Image();img.src=ref;await img.decode()
    ctx.drawImage(img,0,0)
    const a=ctx.getImageData(0,0,1920,1080).data
    const seeked=new Promise((r,j)=>{const timeout=setTimeout(()=>j(new Error('seek '+n)),12000);v.onseeked=()=>{clearTimeout(timeout);r()}})
    v.currentTime=(n+.4)/30
    await seeked
    if(Math.abs(v.currentTime-(n+.4)/30)>.02)throw Error('Unexpected time '+v.currentTime)
    ctx.drawImage(v,0,0)
    const b=ctx.getImageData(0,0,1920,1080).data
    let mse=0,mae=0
    for(let i=0;i<b.length;i+=4){
      const dy=.2126*(a[i]-b[i])+.7152*(a[i+1]-b[i+1])+.0722*(a[i+2]-b[i+2])
      mse+=dy*dy;mae+=Math.abs(dy)
    }
    const s=document.createElement('canvas');s.width=480;s.height=270
    const g=s.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,480,270)
    return {frame:n,mae:mae/(1920*1080),psnr:10*Math.log10(255*255*1920*1080/mse),thumb:s.toDataURL('image/jpeg',.95).split(',')[1]}
   },{n,ref})
   await writeFile(job+'decoded-'+n+'.jpg',Buffer.from(thumb,'base64'))
   tests.push(metrics)
  }
  const low=Math.min(...tests.map(t=>t.psnr))
  const maxError=Math.max(...tests.map(t=>t.mae))
  const ok=errors.length===0&&low>=30&&maxError<4
  await writeFile(job+'web.json',JSON.stringify({...data,tests,low,maxError,errors,ok},null,2))
  await page.close()
  console.log(key,low.toFixed(1),maxError.toFixed(2),ok)
  assert(ok,key)
  pass++
 }
 console.log('Checked',pass,'MP4 files')
 if(!process.argv.includes('--ready'))assert.equal(pass,locales.length*2)
}finally{await browser.close()}

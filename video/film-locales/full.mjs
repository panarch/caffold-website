import {productFor} from '../../tools/product.mjs'
const {productRequire}=productFor('video')
const {chromium}=productRequire('playwright')
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const width=+(process.argv[2]||1440),touch=width===390
const url=process.argv[3]||'http://127.0.0.1:41783/film-locales/?lang=ko'
const dark=new URL(url).searchParams.get('theme')==='dark'
const files=name=>fileURLToPath(new URL('../.captures/film-locales/'+(dark?'dark/':'')+'logs/'+name,import.meta.url))
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width,height:touch?844:1000},hasTouch:touch,isMobile:touch})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message.slice(0,160));console.error(errors.at(-1))})
 const assets=new Set()
 page.on('request',r=>{
   if(r.url()===url||/^(data|blob):/.test(r.url()))return
   const base=new URL('.',url)
   const item=new URL(r.url())
   if(item.origin!==base.origin||!item.pathname.startsWith(base.pathname)){errors.push(r.url().slice(0,140));return}
   assets.add(item.pathname.slice(base.pathname.length))
 })
 const press=selector=>touch?page.tap(selector):page.click(selector)
 const shot=label=>page.screenshot({path:files(width+'-'+label+'.png'),fullPage:true})
 const res=await page.goto(url,{timeout:40000})
 if(res)assert.equal(res.status(),200)
 await page.waitForFunction(()=>document.querySelector('main').ariaBusy==='false'&&document.querySelector('audio').readyState>=3,null,{timeout:10000})
 const init=await page.evaluate(()=>{
   const a=document.querySelector('audio'), c=document.querySelector('canvas')
   return [document.querySelectorAll('audio').length,a.readyState>=3,a.duration,a.currentTime,a.playbackRate,a.volume,a.paused,a.loop,a.muted,c.width,c.height,document.documentElement.scrollWidth,+document.querySelector('#scrub').value]
 })
 console.log(width,'ready',init)
 assert.deepEqual(init,[1,true,117,0,1,1,true,true,false,1920,1080,width,0])
 // Verify the media resource selected by the player, independently of its label.
 const master=await page.evaluate(async()=>{
   const src=document.querySelector('audio').currentSrc
   if(!src.startsWith('blob:'))return null
   const pcm=await (await fetch(src)).arrayBuffer()
   const sha=await crypto.subtle.digest('SHA-256',pcm)
   return Array.from(new Uint8Array(sha),b=>b.toString(16).padStart(2,'0')).join('')
 })
 assert.equal(master,await page.locator('audio').getAttribute('data-sha256'))
 console.log(width,'selected WAV',master)
 const locale=await page.locator('html').getAttribute('lang')
 assert.equal(locale,new URL(url).searchParams.get('lang'))
 assert.deepEqual([...assets].sort(),[(dark?'dark/':'')+locale+'.json','geist.woff2',...(locale==='ko'?['PretendardVariable.woff2']:[]),'music.json','music-'+master.slice(0,16)+'.wav'].sort())
 await shot('ready')
 await page.evaluate(()=>{
   const a=document.querySelector('audio'), s=document.querySelector('#scrub')
   window.samples=[]
   window.stalls=[]
   a.addEventListener('waiting',()=>window.stalls.push([a.currentTime,+s.value,a.seeking,a.readyState]))
   a.addEventListener('playing',()=>{
     const start=performance.now()
     function sample(){
       const row=[a.currentTime,+s.value,performance.now()-start]
       if(window.samples.at(-1)?.[0]>116 && row[0]<1){window.wrapped=row;return}
       window.samples.push(row)
       requestAnimationFrame(sample)
     }
     sample()
   },{once:true})
 })
 await press('#start')
 await page.waitForFunction(()=>document.querySelector('audio').currentTime>0.2,null,{timeout:5000})
 console.log(width,'playing',await page.evaluate(()=>window.samples.slice(0,4)))
 if(process.argv.includes('--boundary')){
   await page.click('#toggle')
   await page.evaluate(()=>{const s=document.querySelector('#scrub');s.value=3480;s.dispatchEvent(new Event('input'))})
   await page.waitForFunction(()=>!document.querySelector('audio').seeking)
   await page.click('#toggle')
 }
 await page.waitForFunction(()=>window.wrapped!=null,null,{timeout:135000,polling:60})
 await press('#toggle')
 const {samples,wrapped,stalls}=await page.evaluate(()=>({samples,wrapped,stalls}))
 const errorsInFrames=samples.map(([t,f])=>Math.abs(f-Math.min(3509,Math.floor(Math.round(t*48000)/1600))))
 const seen=new Set(samples.map(s=>s[1]))
 const missing=Array.from({length:3510},(_,i)=>i).filter(i=>!seen.has(i))
 const marks=[0,78,151,193,360,552,744,840,909,1080,1200,1464,1532,1596,1776,2040,2090,2091,2097,2130,2247,2282,2319,2484,2742,3086,3165,3267,3348,3402,3509]
 const cues=marks.map(n=>[n,...(samples.find(([,f])=>f>=n)||[])])
 const stats={width,url,assets:[...assets],master,version:browser.version(),count:samples.length,unique:seen.size,
   maxDelta:Math.max(...errorsInFrames),overOne:errorsInFrames.filter(n=>n>1).length,
   changedDuringSample:errorsInFrames.filter(n=>n>0).length,first:samples[0],last:samples.at(-1),wrapped,stalls,errors}
 console.log(JSON.stringify(stats))
 await writeFile(files(width+(process.argv.includes('--boundary')?'-boundary':'-playback')+'.json'),JSON.stringify({...stats,cues,missing,samples}))
 assert.equal(stats.first[1],0); assert(stats.last[1]>=3508)
 assert(Math.abs(wrapped[0]*30-wrapped[1])<2)
 assert(stats.maxDelta<=1)
 assert.deepEqual(errors,[])
}finally{await browser.close()}

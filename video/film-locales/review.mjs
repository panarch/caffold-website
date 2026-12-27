import {productFor} from '../../tools/product.mjs'
const {productRequire}=productFor('video')
const {chromium}=productRequire('playwright')
import {writeFile,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {theme,dark,root} from './mode.mjs'
import {locales,dictionary,botNames} from './strings.mjs'
const width=+(process.argv[2]||390),mobile=width===390
const base=process.argv[3]||'http://127.0.0.1:41783/film-locales/'
const codes=process.argv[4]?.split(',')||['ar',...locales.filter(s=>s!=='ar')]
const file=name=>fileURLToPath(new URL(root+'logs/'+name,import.meta.url))
const audit=JSON.parse(await readFile(new URL(root+'assets.json',import.meta.url)))
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width,height:mobile?844:1000},isMobile:mobile,hasTouch:mobile})
 const errors=[],rows=[],requests=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 page.on('pageerror',e=>errors.push(e.message.slice(0,180)))
 page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
 const tap=sel=>mobile?page.tap(sel):page.click(sel)
 const inspect=()=>page.evaluate(()=>{
    const a=document.querySelector('audio'),s=document.querySelector('#scrub')
    return {theme:document.querySelector('[data-theme][aria-pressed=true]')?.dataset.theme,lang:document.documentElement.lang,dir:document.documentElement.dir,frame:+s.value,t:a.currentTime,source:a.currentSrc,paused:a.paused,
      muted:a.muted,width:document.documentElement.scrollWidth,msg:document.querySelector('#notice').textContent,chapter:document.querySelector('[aria-current=true]').textContent}
 })
 const choose=async lang=>{
   await page.selectOption('#locale',lang)
   await page.waitForFunction(l=>document.documentElement.lang===l&&document.querySelector('main').ariaBusy==='false',lang,{timeout:12000})
 }
 const seek=async n=>{
   await page.evaluate(n=>{const el=document.querySelector('#scrub');el.value=n;el.dispatchEvent(new Event('input'))},n)
   await page.waitForFunction(()=>!document.querySelector('audio').seeking)
 }
 await page.goto(base+'?lang='+codes[0]+'&f=2293'+(dark?'&theme=dark':''))
 await page.waitForFunction(()=>document.querySelector('main').ariaBusy==='false'&&document.querySelector('audio').readyState>=3)
 const first=await inspect()
 assert.equal(first.frame,2293)
 assert.equal(await page.locator('#locale option').count(),12)
 // Include both sides of the native board entry and both card crossings.
 const marks=[43,230,323,398,478,660,743,755,802,882,951,1045,
   1104,1189,1235,1440,1500,1633,1658,1821,1897,1945,2036,2118,2176,2220,2276,
   2303,2326,2385,2453,2557,2600,2714,2902,2932,2962,3077,3210,
   3310,3385,3460]
 for(const lang of codes){
   if(lang!==codes[0])await choose(lang)
   const start=await inspect()
   assert.equal(start.theme,theme)
   assert.equal(start.lang,lang)
   assert.equal(start.dir,lang==='ar'?'rtl':'ltr')
   assert.equal(start.msg,'')
   assert(start.paused&&start.frame===2293&&Math.abs(start.t-2293/30)<.00004)
   assert.equal(start.source,first.source)
   assert.equal(start.width,width)
   assert.equal(start.chapter,dictionary(lang).Devices)
   await page.screenshot({path:file(lang+'-'+width+'.png'),fullPage:true})
   const proof=await page.evaluate(async ({marks,rect,dark})=>{
     const c=document.querySelector('canvas'),s=document.querySelector('#scrub'),a=document.querySelector('audio')
     const g=c.getContext('2d')
     const set=n=>{s.value=n;s.dispatchEvent(new Event('input'))}
     const bounds=[],clips=[]
     const raw=CanvasRenderingContext2D.prototype.fillText
     g.fillText=function(text,x,y,...rest){
       const t=this.getTransform(),m=this.measureText(text)
       const l=t.a*(x-m.actualBoundingBoxLeft)+t.e,r=t.a*(x+m.actualBoundingBoxRight)+t.e
       if(this.globalAlpha>.5&&(l<0||r>1920)&&t.a<=1.1)clips.push([+s.value,text,l,r])
       if(this.globalAlpha>.9&&t.a===1)bounds.push([+s.value,text,Math.floor(l),Math.ceil(r),t.f+y+(m.actualBoundingBoxDescent-m.actualBoundingBoxAscent)/2])
       return raw.call(this,text,x,y,...rest)
     }
     const thumbs=[],brightness=[]
     for(let j=0;j<marks.length;j+=12){
       const dc=document.createElement('canvas')
       dc.width=1440;dc.height=270*Math.ceil(Math.min(12,marks.length-j)/3)
       const q=dc.getContext('2d')
       q.imageSmoothingQuality='high'
       for(const [i,n] of marks.slice(j,j+12).entries()){
         set(n)
         q.drawImage(c,480*(i%3),270*Math.floor(i/3),480,270)
       }
       for(let k=0;k<Math.min(12,marks.length-j);k++){
         const p=q.getImageData(480*(k%3),270*Math.floor(k/3),480,270).data
         let sum=0
         for(let i=1;i<p.length;i+=4)sum+=p[i]
         brightness.push(Math.round(4*sum/p.length))
       }
       thumbs.push(dc.toDataURL('image/jpeg',.93).split(',')[1])
     }
     delete g.fillText
     // Isolate the mark and word in the closing frame, above the tagline.
     set(3460)
     const pixels=g.getImageData(0,300,1920,230).data
     function ink(x0,x1){
       let l=x1,r=x0,t=230,b=0
       for(let y=0;y<230;y++)for(let x=x0;x<x1;x++){
         const v=pixels[4*(y*1920+x)+1]
         if(dark?v<65:v>183)continue
         l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y)
       }
       if(r<=l||b<=t)throw Error('Missing signature')
       return {l,r,cy:300+(t+b)/2}
     }
     const logo=ink(500,775),word=ink(775,1450)
     const signature={cx:(logo.l+word.r)/2,dy:logo.cy-word.cy,gap:word.l-logo.r}

     const w=2*Math.ceil((rect.w/2+5)*3.58),h=2*Math.ceil((rect.h/2+3)*3.58)
     const hash=async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',g.getImageData(960-w/2,580-h/2,w,h).data))).join('')
     const region=new Set()
     for(let f=2282;f<2319;f++){set(f);region.add(await hash())}
     set(2293)
     return {thumbs,clips,bounds,brightness,signature,stable:region.size,w,h}
   },{marks,dark,rect:audit[lang].sent})
   for(const [i,b64] of proof.thumbs.entries())await writeFile(file(lang+'-'+width+'-sheet'+i+'.jpg'),Buffer.from(b64,'base64'))
   delete proof.thumbs
   await page.waitForFunction(()=>!document.querySelector('audio').seeking)
   console.log(lang,width,'clips',proof.clips,'lock',proof.stable)
   rows.push({lang,width,marks,...proof})
   await writeFile(file(width+'-locales.json'),JSON.stringify({rows,errors,requests},null,2))
   const text=dictionary(lang)
   for(const [frame,key,y] of [[398,'Agents talk to each other.',693],[660,'Work in parallel.',924],
     [882,'Isolated worktrees.',693],[1235,'Shared notes.',764],[1500,'Keyboard first.',620],
     [3310,'Who keeps this board up to date?',166],[3385,'Your agents do.',166]]){
     const b=proof.bounds.find(r=>r[0]===frame&&r[1]===text[key])
     assert.ok(b&&Math.abs(b[4]-y)<.5,lang+' ink center '+key+' '+b)
   }
   const bots=botNames(lang)
   const names=['Build watch','Caffold PM'].map(k=>bots[k])
   const directed=lang==='ar'?[names[1],'←',names[0]]:[names[0],'→',names[1]]
   const roles=proof.bounds.filter(r=>r[0]===478&&directed.includes(r[1])).sort((a,b)=>a[2]-b[2])
   assert.deepEqual(roles.map(r=>r[1]),directed)
   assert(roles.every((r,i)=>Math.abs(r[4]-693)<.5&&(!i||r[2]>roles[i-1][3])))
   const {cx,dy,gap}=proof.signature
   assert(Math.abs(cx-960)<=1&&Math.abs(dy)<=1&&Math.abs(gap-48)<=1,lang+' '+JSON.stringify(proof.signature))
   if(dark)assert.ok(proof.brightness.every(v=>v<110),lang+' bright plate '+proof.brightness)
   assert.equal(proof.stable,1)
   assert.equal(proof.clips.length,0)
   await tap('#toggle')
   await page.waitForFunction(()=>document.querySelector('audio').currentTime>76.6)
   assert(!(await inspect()).paused)
   await tap('#toggle')
   await seek(2293)
 }
 await tap('#music')
 await tap('#toggle')
 await page.waitForFunction(()=>!document.querySelector('audio').paused)
 const before=await inspect()
 await choose(codes[0]===codes.at(-1)?'en':codes[0])
 await page.waitForFunction(t=>document.querySelector('audio').currentTime>t+.15,before.t)
 const after=await inspect()
 assert(!after.paused&&after.muted&&after.source===first.source&&after.t-before.t<2)
 const other=dark?'light':'dark'
 const swap=async mode=>{
   await tap('[data-theme="'+mode+'"]')
   await page.waitForFunction(m=>document.querySelector('[data-theme][aria-pressed=true]').dataset.theme===m&&document.querySelector('main').ariaBusy==='false',mode)
   assert.equal(new URL(page.url()).searchParams.get('theme'),mode)
 }
 await swap(other)
 const live=await inspect()
 assert(live.source===first.source&&!live.paused&&live.muted&&live.t>=after.t&&live.t-after.t<1)
 await tap('#toggle')
 const stop=await inspect()
 await swap(theme)
 const restored=await inspect()
 assert(restored.source===first.source&&restored.paused&&restored.muted&&restored.frame===stop.frame)
 await tap('#music')
 for(const n of await page.locator('[data-at]').evaluateAll(els=>els.map(e=>+e.dataset.at))){
   await tap('[data-at="'+n+'"]')
   await page.waitForFunction(n=>{const a=document.querySelector('audio');return !a.paused&&a.currentTime*30>=n&&a.currentTime*30<n+28},n)
 }
 await tap('#restart')
 await page.waitForFunction(()=>document.querySelector('audio').currentTime<1)
 await tap('#toggle')
 assert.equal(requests.filter(s=>s.endsWith('.wav')).length,1)
 assert.equal(requests.some(s=>s.endsWith('PretendardVariable.woff2')),codes.includes('ko'))
 assert(requests.every(s=>s.startsWith(base)))
 assert.deepEqual(errors,[])
 await writeFile(file(width+'-locales.json'),JSON.stringify({rows,errors,requests,before,after,live,stop,restored},null,2))
 console.log(width,'pass',rows.length)
}finally{await browser.close()}

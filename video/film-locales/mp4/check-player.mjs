import {productFor} from '../../../tools/product.mjs'
const {productRequire}=productFor('video')
const {chromium}=productRequire('playwright')
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const draft=process.argv.includes('--draft')
const tmp=resolve(import.meta.dirname,'../../.captures/film-locales/export-mp4')+'/'
const root=resolve(import.meta.dirname,'../../preview/film-locales')+'/'
const files=JSON.parse(await readFile(draft?tmp+'draft.json':root+'mp4.json')).files
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--disable-sync']})
try{
 for(const width of [1440,390]){
  const touch=width===390
  const base='http://127.0.0.1:41783/film-locales/'
  const page=await browser.newPage({viewport:{width,height:touch?844:960},isMobile:touch,hasTouch:touch,acceptDownloads:true})
  const errors=[],seen=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.route('**/*',async route=>{
    const url=route.request().url()
    if(!url.startsWith(base))return route.abort()
    if(draft&&url.startsWith(base+'mp4.html'))return route.fulfill({contentType:'text/html; charset=utf-8',path:resolve(import.meta.dirname,'player.html')})
    if(draft&&url===base+'mp4.json')return route.fulfill({contentType:'application/json',path:tmp+'draft.json'})
    if(url.endsWith('.mp4'))seen.push(url.slice(base.length))
    return route.continue()
  })
  const press=s=>touch?page.tap(s):page.click(s)
  const ready=async(lang,theme)=>{
    const name='caffold-'+lang+'-'+theme+'.mp4'
    await page.waitForFunction(n=>document.querySelector('main').ariaBusy==='false'&&document.querySelector('p').hidden&&document.querySelector('a.save').download===n,name,{timeout:20000})
    const state=await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,document.documentElement.scrollWidth,v.paused,v.currentTime,v.muted])
    assert.deepEqual(state.slice(0,4),[1920,1080,117,width])
    assert.equal(seen.at(-1),name)
    return state.slice(4)
  }
  const lang=touch?'ko':'en',other=draft?'ja':touch?'ar':'zh-Hant'
  await page.goto(base+'mp4.html?lang='+lang+'&theme=light')
  await ready(lang,'light')
  assert.equal(seen.length,1)
  assert.equal(await page.locator('option').count(),files.length/2)
  await page.locator('video').evaluate(async v=>{
    v.muted=true
    v.currentTime=478/30
    await new Promise(r=>v.addEventListener('seeked',r,{once:true}))
  })
  await page.waitForTimeout(420)
  await page.screenshot({path:tmp+width+'-light.png'})
  await press('[data-theme=dark]')
  const [pause,t,mute]=await ready(lang,'dark')
  assert(pause&&Math.abs(t-478/30)<.01&&mute)
  await page.locator('video').evaluate(v=>v.play())
  await page.waitForFunction(()=>document.querySelector('video').currentTime>16.15)
  await page.selectOption('select',other)
  const [stopped,s,muted]=await ready(other,'dark')
  assert(!stopped&&s>=16.15&&s<18&&muted)
  await page.locator('video').evaluate(async v=>{
    v.pause();v.currentTime=478/30
    await new Promise(r=>v.addEventListener('seeked',r,{once:true}))
  })
  await page.waitForTimeout(420)
  await page.screenshot({path:tmp+width+'-dark.png'})
  const [file]=await Promise.all([page.waitForEvent('download'),press('a.save')])
  const sha=createHash('sha256')
  for await(const chunk of await file.createReadStream())sha.update(chunk)
  assert.equal(sha.digest('hex'),files.find(f=>f.file===file.suggestedFilename()).sha256)
  assert.equal(seen.length,3);assert.deepEqual(errors,[])
  console.log(width,seen,'download and switching OK')
  await page.close()
 }
}finally{await browser.close()}

const fps=30,lengthFrames=3510
const canvas=document.querySelector('canvas')
const select=document.querySelector('#locale')
const main=document.querySelector('main')
const appearance=document.querySelector('.appearance')
const themeButtons=Array.from(appearance.querySelectorAll('[data-theme]'))
let film,lang
function choose(code){
  if(!code)return null
  if(code.toLowerCase()==='zh')return 'zh-Hans'
  const match=Object.keys(index).find(k=>k.toLowerCase()===code.toLowerCase())
  if(match)return match
  if(!/^[a-z]{2}[-_]/i.test(code))return null
  if(/^zh[-_]/i.test(code))return /-?(tw|hk|mo|hant)/i.test(code)?'zh-Hant':'zh-Hans'
  return choose(code.slice(0,2))
}
const query=new URL(location.href).searchParams
// Keep existing review links on Light unless Dark is explicitly selected.
let theme=query.get('theme')==='dark'?'dark':'light'
lang=choose(query.get('lang'))??choose(navigator.language)??'en'
const t=key=>index[lang].labels[key]??key
for(const [k,row] of Object.entries(index)){
  const o=new Option(row.name,k)
  o.lang=k;o.dir=row.rtl?'rtl':'ltr'
  select.add(o)
}
// The WAV is the sole transport. No offset, gain node or second timer.
const el=id=>document.getElementById(id)
const track=document.querySelector('audio')
const scrub=el('scrub'),toggle=el('toggle'),loop=el('loop'),music=el('music')
const first=el('start'),notice=el('notice'),readout=document.querySelector('output')
const jumps=Array.from(document.querySelectorAll('[data-at]'))
let frame=-1,raf=0,ready=false,dragging=false,continueAfterDrag=false
function show(n){
  n=Math.max(0,Math.min(lengthFrames-1,n))
  if(frame!==n){
    film.drawFrame(n)
    frame=n
    scrub.value=String(n)
    scrub.style.setProperty('--pos',100*n/(lengthFrames-1)+'%')
    scrub.setAttribute('aria-valuetext',t('Frame')+' '+n)
    readout.title=t('Frame')+' '+n
    const active=jumps.findLast(btn=>+btn.dataset.at<=n)
    for(const btn of jumps)btn.setAttribute('aria-current',String(btn===active))
  }
  readout.querySelector('b').textContent=(track.ended?lengthFrames/fps:n/fps).toFixed(2)
}
function follow(){
  // WAV seeks are exposed as fractional seconds. Round to the nearest
  // source sample before finding the containing video frame.
  // Native looping resets the audio clock before 'seeked'. Do not leave
  // the last frame on screen while the browser primes the first sample.
  const atLoopStart=track.loop&&track.currentTime===0
  if(ready&&!dragging&&(!track.seeking||atLoopStart)){
    show(track.ended?lengthFrames-1:Math.floor(Math.round(track.currentTime*48000)/1600))
  }
}
function tick(){
  follow()
  if(!track.paused&&!track.ended)raf=requestAnimationFrame(tick)
}
function update(){
  const active=!track.paused&&!track.ended
  toggle.dataset.paused=String(!active)
  toggle.setAttribute('aria-label',t(active?'Pause':'Play'))
  cancelAnimationFrame(raf)
  if(active)tick()
  else follow()
}
function sound(){
  music.setAttribute('aria-pressed',String(!track.muted))
  music.querySelector('span').textContent=t(track.muted?'Sound off':'Sound on')
  first.textContent=t(track.muted?'Play muted':'Play with sound')
}
function pause(){
  track.pause()
  update()
}
function position(n){
  if(!ready)return
  first.hidden=true
  notice.textContent=''
  const target=Math.max(0,Math.min(lengthFrames-1,n))
  track.currentTime=target/fps
  show(target)
}
function step(delta){
  if(!ready)return
  pause()
  position(frame+delta)
}
async function play(){
  if(!ready)return
  first.hidden=true
  notice.textContent=''
  if(track.ended||track.currentTime>=117)position(0)
  try{
    await track.play()
  }catch(e){
    if(e.name!=='AbortError'){
      notice.textContent=t('Retry')
      update()
    }
  }
}
function jump(n){
  if(!ready)return
  position(n)
  void play()
}
function switchPlay(){
  if(!ready)return
  if(track.paused||track.ended)void play()
  else pause()
}
function finishDrag(){
  if(!dragging)return
  dragging=false
  if(continueAfterDrag)void play()
  continueAfterDrag=false
}
track.onplaying=()=>{notice.textContent='';update()}
track.onpause=track.onended=update
track.onseeking=track.onseeked=follow
track.onerror=()=>{first.hidden=true;notice.textContent=t('Retry')}
track.onvolumechange=sound
track.onloadedmetadata=()=>{
  if(track.duration!==lengthFrames/fps)track.onerror()
}
first.onclick=toggle.onclick=canvas.onclick=switchPlay
music.onclick=()=>{track.muted=!track.muted;sound()}
el('restart').onclick=()=>jump(0)
el('prev').onclick=()=>step(-1)
el('next').onclick=()=>step(1)
loop.onclick=()=>{
  track.loop=!track.loop
  loop.setAttribute('aria-pressed',String(track.loop))
}
for(const button of jumps)button.onclick=()=>jump(+button.dataset.at)
scrub.onpointerdown=e=>{
  if(!ready)return
  continueAfterDrag=!track.paused
  dragging=true
  pause()
  scrub.setPointerCapture(e.pointerId)
}
scrub.oninput=()=>{
  const n=+scrub.value
  if(!dragging)pause()
  position(n)
}
scrub.onpointerup=scrub.onpointercancel=scrub.onlostpointercapture=finishDrag
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT'||!ready||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();switchPlay()}
  if(e.code==='KeyM'){e.preventDefault();music.click()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();step(e.key==='ArrowLeft'?-1:1)
  }
})
const chapters=jumps.map(btn=>btn.textContent)
function applyLanguage(){
  document.documentElement.lang=lang
  document.documentElement.dir=index[lang].rtl?'rtl':'ltr'
  canvas.lang=lang
  canvas.ariaLabel='Caffold · '+index[lang].name+' · '+t(theme==='dark'?'Dark':'Light')
  appearance.ariaLabel=t('Theme')
  for(const button of themeButtons){
    const name=t(button.dataset.theme==='dark'?'Dark':'Light')
    button.title=button.ariaLabel=button.querySelector('span').textContent=name
    button.setAttribute('aria-pressed',String(theme===button.dataset.theme))
  }
  document.title=canvas.ariaLabel
  select.value=lang
  select.ariaLabel=t('Language')
  music.ariaLabel=music.title=t('Sound on')+' / '+t('Sound off')+' (M)'
  toggle.title=t('Play')+' / '+t('Pause')
  loop.textContent=t('Loop')
  scrub.ariaLabel=t('Frame')
  for(const [id,label] of [['prev','Previous frame'],['next','Next frame'],['restart','Replay']]){
    el(id).title=el(id).ariaLabel=t(label)
  }
  document.querySelector('nav').ariaLabel=t('Overview')
  jumps.forEach((btn,i)=>btn.textContent=t(chapters[i]))
  sound()
}
async function get(path,opts){
 const res=await fetch(path,opts)
 if(!res.ok)throw Error(path+' HTTP '+res.status)
 return res
}
async function loadMusic(){
 const score=await (await get('music.json',{cache:'no-store'})).json()
 if(score.frames!==lengthFrames||score.fps!==fps||!/^music-[a-f0-9]{16}\.wav$/.test(score.file))throw Error('Bad score')
 const blob=await (await get(score.file)).blob()
 track.dataset.sha256=score.sha256
 track.src=URL.createObjectURL(blob)
 track.load()
}
async function loadCut(code,mode){
 const {scene,world}=await (await get(index[code].paths[mode])).json()
 if((world.theme??'light')!==mode)throw Error('Theme mismatch')
 const cut=localized(world,scene,code,index[code].labels,mode)
 await cut.loadFrames()
 return cut
}
async function change(code,mode,initial=false){
 if(!initial&&(!ready||(code===lang&&mode===theme)))return
 const resume=!track.paused
 if(resume)pause()
 select.disabled=true
 for(const button of themeButtons)button.disabled=true
 main.setAttribute('aria-busy','true')
 ready=false
 if(initial)first.textContent=t('Preparing…')
 else notice.textContent=index[code].labels['Preparing…']
 try{
   const [next]=await Promise.all([loadCut(code,mode),initial?loadMusic():null])
   if(track.error)throw Error('WAV')
   film=next
   lang=code
   theme=mode
   applyLanguage()
   if(!initial){
     const href=new URL(location.href)
     href.searchParams.set('lang',code)
     href.searchParams.set('theme',mode)
     history.replaceState(null,'',href)
   }
   const target=frame>=0?frame:Math.min(3509,Math.max(0,Number(query.get('f'))|0))
   if(initial&&target){track.currentTime=target/fps;first.hidden=true}
   frame=-1
   show(target)
   notice.textContent=''
   ready=true
   update()
   if(resume)await play()
 }catch(err){
   console.error(err)
   select.value=lang
   ready=!!film
   notice.textContent=t('Retry')
   if(!film){first.textContent=t('Retry');first.onclick=()=>location.reload()}
 }finally{
   first.disabled=select.disabled=false
   for(const button of themeButtons)button.disabled=false
   main.setAttribute('aria-busy','false')
 }
}
select.onchange=()=>change(select.value,theme)
for(const button of themeButtons)button.onclick=()=>change(lang,button.dataset.theme)
applyLanguage()
await change(lang,theme,true)

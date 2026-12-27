// Master clock, zero-based, 30 fps. A seek and a replay use the same world pose.
// The board remains live on its own clock even when we visit an app view.
const starts=[0,360,552,744,840,1080,1200,1464,1776,2070,2484,2742,3402]
const dissolve=[0,11,12,10,10,12,12,10,10,14,10,14,18]
const anchors=[0,21,46,72,104,124]
function interpolate(n:number,points:number[],source:number[]){
 for(let i=1;i<points.length;i++)if(n<=points[i])
    return mix(source[i-1],source[i],(n-points[i-1])/(points[i]-points[i-1]))
 return source.at(-1)!
}
function travel(f:number){
 board.drawFrame(f)
 const [x,y,z]=board.camera(f)
 if(f<360){
   title(f,8,75,rtl?1920-116-415:116,307,106,['On','schedule.'],415)
   const a=board.map[7120].ink
   layer(pulse(f,64,124),()=>{
     ctx.strokeStyle=gold;ctx.lineWidth=2.25
     round(960+(a.x-x-7)*z,540+(a.y-y-7)*z,(a.w+14)*z,(a.h+14)*z,6)
     ctx.stroke()
   })
 }else if(f<744){
   caption(f,618,695,'Work in parallel.',924,87)
   const card=board.map[1044]
   ring(960+z*(card.x+(rtl?card.w-147:147)-x),540+z*(card.y+35-y),motion(f,728,744))
 }else if(f>=2022&&f<2070){
   const q=board.map[1057].ink
   layer(pulse(f,2022,2070),()=>{
     ctx.strokeStyle=gold;ctx.lineWidth=2.6
     round(960+(q.x-x-5)*z,540+(q.y-y-5)*z,(q.w+10)*z,(q.h+10)*z,9)
     ctx.stroke()
   })
 }else if(f>=3267){
   caption(f,3267,3348,'Who keeps this board up to date?',166,94)
   caption(f,3348,3408,'Your agents do.',166,110)
 }
}
// Both conversations have the same viewport. Keep the app still and carry
// exactly one source text run between its two measured locations.
function exchange(n:number){
 const a=p.sender,b=p.receiver,r=runBox(a),q=runBox(b)
 const t=motion(n,83,105)
 if(t===0||t===1)desktop(t===0?a:b)
 else{
   // One selected bot and one header at a time, even in mid-flight.
   desktop(t<.5?p.senderBase:p.receiverBase)
   const d=a.dpr
   // The rest of each conversation, including the recipient bubble, stays
   // in its native screenshot. Only the text travels between measured runs.
   const x=Math.round(r.x*d)-2,y=Math.round(r.y*d)-2
   const w=Math.ceil(r.width*d)+4,h=Math.ceil(r.height*d)+4
   ctx.drawImage(a.bitmap,x,y,w,h,Math.round(x+(q.x-r.x)*d*t),Math.round(y+(q.y-r.y)*d*t),w,h)
 }
 const center=(a.panel.x+a.panel.width/2)*a.dpr
 caption(n,4,66,'Agents talk to each other.',693,84,center)
 agents(n,center,t)
}
function linked(n:number){
 if(n<75){
   desktop(n<23?p.site:p.linked)
   if(n<23)layer(motion(n,16,23),()=>desktop(p.linked))
   const b=p.linked.link,r=p.linked.linkedText
   ctx.save()
   ctx.scale(p.linked.dpr,p.linked.dpr)
   marker(rtl?r.x-10:b.x+3,b.y+2,rtl?b.x+b.width-r.x+7:r.x+r.width-b.x+8,b.height-4,pulse(n,37,74))
   hit(r,motion(n,59,75))
   ctx.restore()
 }else desktop(p.inside)
}
function worktrees(n:number){
 const pic=n<69?p.active0:n<78?p.changes0:n<121?p.patch0:n<147?p.returnList:
     n<182?p.active1:n<191?p.changes1:p.patch1
 desktop(pic,()=>{
   for(const [i,t] of [69,182].entries()){
     hit(p['active'+i].working,motion(n,t-14,t))
     hit(p['changes'+i].targetName,motion(n,t,t+9))
   }
   hit(p.returnList.targetName,motion(n,132,147))
 })
 const panel=p.active0.panel
 caption(n,13,65,'Isolated worktrees.',693,87,mx(panel)*p.active0.dpr)
}
function notes(n:number){
 const pic=n<42?p.folders:n<90?p.directory:n<146?p.selected:n<203?p.alongside:p.paired
 desktop(pic,()=>{
   hit(p.folders.label,motion(n,28,42))
   hit(p.directory.label,motion(n,75,90))
   hit(p.selected.side,motion(n,128,146))
   hit(p.alongside.label,motion(n,187,203))
 })
 caption(n,6,66,'Shared notes.',764,91,rtl?675:1245)
}
function keyboard(n:number){
 const shot=n<68?p.diff:n<189?p.hints:n<=263?p.pdf:n<291?p['scroll'+(n-263)]:p.scroll
 desktop(shot,()=>{
    const b=p.hints.badge,l=p.hints.label
    if(lang==='en')marker(b.x-5,b.y-2,l.x+l.width-b.x+12,b.height+4,pulse(n,154,189))
    else marker(Math.min(l.x,b.x)-6,Math.min(b.y,l.y)-3,Math.max(l.x+l.width,b.x+b.width)-Math.min(l.x,b.x)+12,Math.max(b.y+b.height,l.y+l.height)-Math.min(b.y,l.y)+6,pulse(n,154,189))
 })
 // Keep the previous/next-file controls, navigation and all actual hints clear.
 caption(n,1,57,'Keyboard first.',620,76,rtl?1074:1505)
 key(n,'F',rtl?1288:1796,695,51,68,132,1.00)
 key(n,p.hints.key,1796,695,156,189,210,1.00)
}
function decision(n:number){
 // In the second half the device projection advances at its native 30 fps.
 const k=n>=124?206+(n-124):interpolate(n,anchors,[0,30,73,114,174,206])
 devices(k)
}
function inspect(n:number){
 const k=interpolate(n,[0,44,62,105,143,193,258],[151,211,228,283,349,409,472])
 navigation(k)
}
function signature(n:number){
 // Center the visible artwork, not the transparent square. The pinned 500px
 // PNG has alpha >= 50% at [105,395) x [95,500). Keep the original 48px gap.
 const scale=209/500, markW=290*scale, gap=48, y=412
 ctx.save()
 ctx.font='715 147px FilmGeist, sans-serif'
 ctx.direction='ltr'
 ctx.textAlign='left'
 ctx.textBaseline='alphabetic'
 ctx.letterSpacing=(-147*.038)+'px'
 const m=ctx.measureText('Caffold')
 const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
 const x=(canvas.width-markW-gap-width)/2
 paint(p.brand,Math.round(x-105*scale),Math.round(y-297.5*scale),209,209)
 ctx.fillStyle=ink
 ctx.fillText('Caffold',x+markW+gap+m.actualBoundingBoxLeft,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
 ctx.restore()
 layer(motion(n,12,29),()=>type('Turn your AI agents into a team.',960,688,108))
}
const acts=[travel,exchange,travel,linked,worktrees,travel,notes,keyboard,travel,decision,inspect,travel,signature]
const still=document.createElement('canvas')
still.width=1920;still.height=1080
const cached=still.getContext('2d',{alpha:false})!
let previous=-1
function render(i:number,f:number){
 frameNumber=f
 ctx.save()
 const fn=acts[i]
 if(fn===inspect)fill(paper,0,0,1920,1080)
 if(fn===signature)ctx.drawImage(closingPaper,0,0)
 fn(fn===travel?f:f-starts[i])
 ctx.restore()
}
const warm:Record<number,string[]>={
  686:['site','linked','inside'],795:['active0','patch0','active1','patch1'],1156:['folders','directory','selected','alongside','paired'],
  1410:['diff','hints','pdf','scroll'],2030:['options','draft','sent'],2200:['tablet','reply','work'],2430:['symbol','menu','definition']
}
// Preflight one native board layer per tick after the full-screen PDF scroll.
 // This scratch context never feeds the film. Keep the identical V5 image type
 // and resampling path on the live canvas.
const preflight=document.createElement('canvas')
preflight.width=preflight.height=32
const sample=preflight.getContext('2d',{alpha:false})!
const warmSheets:Record<number,string>={1757:'overview',1761:'north',1765:'labels',1769:'release',1790:'columns'}
function drawFrame(f:number){
 if(warmSheets[f]){
   const plate=world.sheets[warmSheets[f]]
   sample.imageSmoothingQuality='medium'
   sample.drawImage(plate.image,0,0,plate.w?plate.w*1.20:plate.image.width,plate.h?plate.h*1.20:plate.image.height)
   sample.getImageData(0,0,1,1)
 }
 const i=starts.findLastIndex(t=>t<=f)
 if(f>=1695&&f<1723){
   const i=f-1694,img=p[i===28?'scroll':'scroll'+i].bitmap
   if(img instanceof HTMLImageElement)void img.decode().catch(()=>{})
 }
 if(warm[f])for(const key of warm[f]){
   const img=p[key].bitmap
   if(img instanceof HTMLImageElement)void img.decode().catch(()=>{})
 }
 if(f-starts[i]<dissolve[i]){
   // The same Task remains active on both sides of the Worktrees boundary.
   // Advance its real spinner phase on both layers during the dissolve.
   if(previous!==i||i===4){
     render(i-1,i===4?f:starts[i]-1)
     cached.drawImage(canvas,0,0)
     previous=i
   }
   render(i,f)
   layer(1-motion(f,starts[i]-1,starts[i]+dissolve[i]),()=>ctx.drawImage(still,0,0))
 }else render(i,f)
}

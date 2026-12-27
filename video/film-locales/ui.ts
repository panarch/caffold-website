// All moves are absolute-frame functions. A seek renders the same pose as playback.
type Box = { x:number, y:number, width:number, height:number }
type Plate = {
  [key:string]:any
  spinners?:{cx:number,cy:number,d:number,stroke:number,color:string,alpha:number,phase:number}[],
  folder:Box, heading:Box, first:Box, branch:Box, b:Box, label:Box, failed:Box, button:Box, model:Box, claude:Box, option:Box,
  bitmap:HTMLImageElement|ImageBitmap, file:Box, panel:Box, copy:Box, status:Box, ink:Box, side:Box, other:Box, layout:Box, one:Box, two:Box, working:Box, image:Box, toggle:Box, info:Box, go:Box, result:Box, src:string, width:number, height:number, run:number[], key:string,
  badge:Box, main:Box, dev:Box, mobile:Box, lang:Box, symbol:Box, paper:Box, definition:Box
}
declare const scene:{ frames:Record<string,Plate>, font?:{family:string,css:string} }
declare const labels:Record<string,string>
declare const lastShot:{
  canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D,fps:number,
  loadFrames:()=>Promise<void>, phone:(n:number)=>void, handoff:(n:number)=>void,
  tabletScene:(n:number)=>void, device:(w:number,h:number,t:number,g:number,kind?:string,lit?:number)=>void,
  mix:(a:number,b:number,t:number)=>number, zoom:(a:number,b:number,t:number)=>number,
  ease:(n:number,a:number,b:number)=>number,round:(x:number,y:number,w:number,h:number,r:number)=>void
}
const {canvas,ctx,fps,device,ease,mix,zoom,round}=lastShot

declare const world:{sheets:Record<string,{image:HTMLImageElement,w:number,h:number}>}
const p=scene.frames
const lockScreenDate=new Intl.DateTimeFormat(lang,{
  weekday:'long',month:'long',day:'numeric',timeZone:'UTC'
}).format(new Date('2026-12-21T10:24:00Z'))
async function loadFrames(){
  const fonts=[document.fonts.load('700 148px FilmGeist','Caffold')]
  if(lang==='ko')fonts.push(document.fonts.load('650 108px FilmPretendard','에이전트'))
  if(scene.font){
    if(!document.getElementById('font-'+lang)){
      const style=document.createElement('style')
      style.id='font-'+lang
      style.textContent=scene.font.css
      document.head.append(style)
    }
    // The date is formatted at runtime and may need a separate CJK slice.
    fonts.push(document.fonts.load('650 108px "'+scene.font.family+'"',lockScreenDate+Object.values(labels).join('')))
  }
  const [,faces]=await Promise.all([board.loadFrames(),Promise.all(fonts)])
  if(faces.some(list=>!list.length))throw Error('Missing film font for '+lang)
  // Keep the PNGs addressable so unused captures can be discarded.
  await Promise.all(Object.entries(p).map(([name,plate])=>new Promise<void>((resolve,reject)=>{
    const image=new Image()
    image.onload=()=>{plate.bitmap=image;resolve()}
    image.onerror=()=>reject(Error('Could not load '+name))
    image.src=plate.src
  })))
  // Keep the same tablet bitmaps used by Film 05.
  if(typeof createImageBitmap==='function'){
    await Promise.all([p.tablet,p.reply,p.work].map(async pic=>{
      try{pic.bitmap=await createImageBitmap(pic.bitmap)}catch{/* use decoded Image */}
    }))
  }
}
function at(x:number,y:number,s=1) {
  ctx.translate(x,y)
  ctx.scale(s,s)
}
function clip(x:number,y:number,w:number,h:number) {
  ctx.beginPath()
  ctx.rect(x,y,w,h)
  ctx.clip()
}
// busy-spin.css: 800ms per turn. Use film time even when paused, seeking or
// caching a dissolve. A stable phase follows a Task across plates and zooms.
let frameNumber=0
function spin(pic:Plate,x:number,y:number,w:number,h:number){
  if(!pic.spinners?.length)return
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w/pic.width,h/pic.height)
  const opacity=ctx.globalAlpha
  for(const {cx,cy,d,stroke,color,alpha,phase} of pic.spinners){
    const angle=2*Math.PI*((frameNumber%24)/24+(phase*167)%1)
    ctx.globalAlpha=opacity*alpha
    ctx.strokeStyle=color
    ctx.lineWidth=stroke
    ctx.lineCap='butt'
    ctx.beginPath()
    ctx.arc(cx,cy,(d-stroke)/2,angle+Math.PI*.25,angle+Math.PI*1.75)
    ctx.stroke()
  }
  ctx.restore()
}
function paint(pic:Plate,x=0,y=0,w=pic.width,h=pic.height) {
  if(pic.tile){
    const [l,t,width,height]=pic.tile
    ctx.drawImage(pic.bitmap,x+l*w/pic.width,y+t*h/pic.height,width*w/pic.width,height*h/pic.height)
  }else ctx.drawImage(pic.bitmap,x,y,w,h)
  spin(pic,x,y,w,h)
}
// Solid studio gray on the hardware shots. Only the closing card inherits
// the board's dots. The last board frame and the mark dissolve in place.
const paper=dark?'#202020':'#f2f2f2'
function boardPaper(){
  const bg=document.createElement('canvas')
  bg.width=1920; bg.height=1080
  const g=bg.getContext('2d')!
  g.fillStyle=paper
  g.fillRect(0,0,bg.width,bg.height)
  // In the captured board's coordinates, dots sit at (6,11) mod 16.
  // Thin along both axes without rescaling the grid or shifting its phase.
  const [x,y,z]=board.camera(3401)
  const step=16*4*z
  const x0=(960+(6-x)*z)%step, y0=(540+(11-y)*z)%step
  g.fillStyle=dark?'#3a3a3a':'#d7d7d7'
  g.beginPath()
  for(let v=y0;v<bg.height+2;v+=step)for(let u=x0;u<bg.width+2;u+=step){
    g.moveTo(u+1.12,v)
    g.arc(u,v,1.12,0,Math.PI*2)
  }
  g.fill()
  return bg
}
const closingPaper=boardPaper()
const ink=dark?'#f2f3f5':'#101c40', blue=dark?'#9cbaff':'#2d46ba'
const gold=dark?'#ffc861':'#ca840c'
function motion(n:number,a:number,b:number) {
  const t=Math.max(0,Math.min(1,(n-a)/(b-a)))
  return t*t*(3-2*t)
}
// Use the authored line breaks, then fit the entire group inside the free margin.
function lettering(size:number,weight=670){
  const family='FilmGeist'+(lang==='ko'?', FilmPretendard':scene.font?', "'+scene.font.family+'"':'')
  ctx.font=weight+' '+size+'px '+family+', system-ui, sans-serif'
  ctx.letterSpacing=rtl?'0px':(-size*(cjk?.01:.035))+'px'
  ctx.direction=rtl?'rtl':'ltr'
}
function fitted(text:string,size:number,max:number,weight=670){
  lettering(size,weight)
  const width=ctx.measureText(text).width
  return Math.min(size,size*max/Math.max(width,1))
}
function title(n:number,from:number,until:number,x:number,y:number,size:number,lines:string[],limit:number){
  if(n<from||n>=until)return
  const rise=ease(n,from,from+12), fade=ease(n,until-10,until)
  // Preserve the original English display titles outside the shared captions.
  if(lang==='en'){
    ctx.save()
    ctx.globalAlpha*=rise*(1-fade)
    ctx.font='690 '+size+'px FilmGeist'
    ctx.letterSpacing=(-.054*size)+'px'
    ctx.textBaseline='alphabetic'
    let y0=y+23*(1-rise)-9*fade
    for(const [i,text] of lines.entries()){
      const letters=text.endsWith('.')?text.slice(0,-1):text
      ctx.fillStyle=i===0?ink:blue
      ctx.fillText(letters,x,y0)
      if(letters!==text){
        ctx.fillStyle=blue
        ctx.fillText('.',x+ctx.measureText(letters).width+size*.02,y0)
      }
      y0+=size*.99
    }
    ctx.restore()
    return
  }
  const group=tr(lines.join('/')).split('/')
  ctx.save()
  ctx.globalAlpha*=rise*(1-fade)
  const h=Math.min(...group.map(line=>fitted(line,size,limit,690)))
  lettering(h,690)
  ctx.textAlign=rtl?'right':'left'
  ctx.textBaseline='alphabetic'
  const baseline=y+23*(1-rise)-9*fade
  for(const [i,text] of group.entries()){
    ctx.fillStyle=i===0?ink:blue
    ctx.fillText(text,rtl?x+limit:x,baseline+i*h*(rtl?1.28:1.08))
  }
  ctx.restore()
}

function layer(a:number,draw:()=>void){
  if(a<=0)return
  ctx.save()
  ctx.globalAlpha*=a
  draw()
  ctx.restore()
}
function fill(color:string,x:number,y:number,w:number,h:number,r=0){
  ctx.fillStyle=color
  if(r){round(x,y,w,h,r);ctx.fill()}else ctx.fillRect(x,y,w,h)
}
function type(s:string,x:number,y:number,size:number,color=ink,align:CanvasTextAlign='center',weight=650){
  ctx.save()
  const text=tr(s)
  let limit=1900
  if(s===lockScreenDate)limit=344
  if(s==='now'||s==='Homepage layout'||s==='Which layout do you prefer?'||s==='CAFFOLD'){
    if(rtl){x=390-x;align=align==='left'?'right':'left'}
    limit=s==='now'?115:268
  }
  if(s==='Turn your AI agents into a team.')limit=1730
  const fixed=lang==='en'||['CAFFOLD','10:24'].includes(s)
  if(fixed){
    ctx.font=weight+' '+size+(lang==='en'?'px FilmGeist, "Apple Color Emoji", sans-serif':'px FilmGeist, sans-serif')
    ctx.direction='ltr';ctx.letterSpacing=(-size*.038)+'px'
  }else lettering(fitted(text,size,limit,weight),weight)
  ctx.textAlign=align;ctx.fillStyle=color
  ctx.fillText(text,x,y)
  ctx.restore()
}
function hit(b:Box,t:number,dx=0,dy=0){
  ring(b.x+b.width/2+dx,b.y+b.height/2+dy,t)
}
function optionB(b:Box,dx:number,a:number){
  // In layouts(), B begins at (380,17) on the 720 x 355 sheet.
  const scale=b.width/720
  marker(b.x+dx+367*scale,b.y+7*scale,289*scale,341*scale,a)
}
function marker(x:number,y:number,w:number,h:number,a:number){
  layer(a,()=>{
    fill(dark?'#ffc86125':'#ffcd5038',x,y,w,h,6)
    ctx.lineWidth=2.2;ctx.strokeStyle=dark?gold:'#efaa18'
    round(x,y,w,h,6);ctx.stroke()
  })
}
const pulse=(n:number,a:number,b:number)=>motion(n,a,a+9)*(1-motion(n,b-8,b))

const mx=(b:Box)=>b.x+b.width/2, my=(b:Box)=>b.y+b.height/2
function runBox(pic:Plate):Box{
  const [x,y,width,height]=pic.run
  return {x,y,width,height}
}
// The desktop source is already a 1920 x 1080 bitmap. No backdrop, fit modes,
 // clipping or viewport offsets. Only pointer coordinates live in CSS pixels.
function desktop(pic:Plate,action?:()=>void){
  ctx.drawImage(pic.bitmap,0,0)
  ctx.save()
  ctx.scale(pic.dpr,pic.dpr)
  spin(pic,0,0,pic.width,pic.height)
  action?.()
  ctx.restore()
}
// A transient pointer is reserved for actual button / link hits.
function ring(x:number,y:number,t:number){
  if(t<=0||t>=1)return
  ctx.save()
  ctx.globalAlpha*=Math.min(1,t*5,(1-t)*5)
  const q=1-.2*Math.sin(t*Math.PI)
  at(x+22*(1-t)**2,y+16*(1-t)**2,q)
  const path=new Path2D('M0 0L5 25L11 18L17 29L22 26L16 15L26 14Z')
  ctx.fillStyle=dark?'#f1f2f5':'#1b2557';ctx.lineJoin='round';ctx.lineWidth=2;ctx.strokeStyle=dark?'#111':'white'
  ctx.stroke(path);ctx.fill(path);ctx.restore()
}
// Feather the local surface only behind the text. Cache the small mask for the entire
// hold, so moving board frames don't pay for blurring or allocating a canvas.
const washes=new Map<string,HTMLCanvasElement>()
function wash(width:number,height:number){
  const padX=150,padY=88
  const w=Math.ceil(width/2)*2+2*padX,h=Math.ceil(height/2)*2+2*padY
  const key=w+'x'+h
  let surface=washes.get(key)
  if(!surface){
    surface=document.createElement('canvas')
    surface.width=w;surface.height=h
    const paint=surface.getContext('2d')!
    function feather(g:CanvasGradient,edge:number){
      for(let i=0;i<=16;i++){
        const t=i/16,alpha=t*t*(3-2*t)
        const color=(dark?'rgba(27,27,27,':'rgba(255,255,255,')+alpha+')'
        g.addColorStop(edge*t,color)
        g.addColorStop(1-edge*t,color)
      }
      paint.fillStyle=g
      paint.fillRect(0,0,w,h)
    }
    feather(paint.createLinearGradient(0,0,w,0),padX/w)
    paint.globalCompositeOperation='destination-in'
    feather(paint.createLinearGradient(0,0,0,h),padY/h)
    washes.set(key,surface)
  }
  ctx.save()
  ctx.globalAlpha*=.975
  ctx.drawImage(surface,-w/2,-h/2)
  ctx.restore()
}
// Ink bounds include punctuation, descenders and script-specific shaping.
function centeredText(text:string,x:number,y:number,color:string,background=false){
  ctx.textAlign='center'
  ctx.textBaseline='alphabetic'
  const m=ctx.measureText(text)
  const {actualBoundingBoxAscent:a,actualBoundingBoxDescent:d,actualBoundingBoxLeft:l,actualBoundingBoxRight:r}=m
  if(background)wash(l+r,a+d)
  ctx.fillStyle=color
  ctx.fillText(text,x+(l-r)/2,y+(a-d)/2)
}
function caption(n:number,a:number,b:number,line:string,y=921,size=92,x=960){
  layer(pulse(n,a,b),()=>{
    const limit=b===57?585:b===66&&a===4?1150:b===65?1150:Math.min(1670,2*Math.min(x,1920-x)-180)
    const text=tr(line)
    lettering(fitted(text,size*.91,limit,650),650)
    at(x,y+13*(1-motion(n,a,a+13)))
    centeredText(text,0,0,ink,true)
  })
}
function agents(n:number,center:number,t:number){
  layer(pulse(n,67,165),()=>{
    const from=tr('Build watch'),to=tr('Caffold PM')
    const max=2*(Math.min(center,1920-center)-105)/2
    const size=Math.min(fitted(from,57,max,630),fitted(to,57,max,630))
    lettering(size,630)
    const width=(text:string)=>{
      ctx.textAlign='center'
      const m=ctx.measureText(text)
      return m.actualBoundingBoxLeft+m.actualBoundingBoxRight
    }
    const left=width(from),right=width(to),gap=70,dir=rtl?-1:1
    const arrow=center+dir*(left-right)/2
    const active=dark?[242,243,245]:[16,28,64],quiet=dark?[147,155,172]:[129,142,167]
    const mixColor=(u:number)=>'rgb('+active.map((v,i)=>Math.round(mix(v,quiet[i],u))).join(',')+')'
    centeredText(from,arrow-dir*(left/2+gap),693,mixColor(t))
    centeredText(to,arrow+dir*(right/2+gap),693,mixColor(1-t))
    ctx.direction='ltr'
    ctx.letterSpacing='0px'
    ctx.font='590 54px FilmGeist, sans-serif'
    centeredText(rtl?'←':'→',arrow,693,blue)
  })
}
function key(n:number,label:string,x:number,y:number,from:number,press:number,end:number,s=1) {
  if(n<=from||n>=end)return
  const down=motion(n,press-5,press)*(1-motion(n,press,press+6))
  ctx.save()
  ctx.globalAlpha*=motion(n,from,from+7)*(1-motion(n,end-7,end))
  at(x,y,s)
  ctx.shadowColor=dark?'#00000095':'#2439634d'
  ctx.shadowOffsetY=14
  ctx.shadowBlur=10
  ctx.fillStyle=dark?'#101114':'#7287b1'
  round(-88,-72,176,164,37)
  ctx.fill()
  ctx.shadowColor='transparent'
  at(0,14*down)
  const ivory=ctx.createLinearGradient(0,-80,0,80)
  ivory.addColorStop(0,dark?'#44474f':'#ffffff')
  ivory.addColorStop(1,dark?'#303238':'#eaf0ff')
  ctx.fillStyle=ivory
  round(-88,-87,176,164,37)
  ctx.fill()
  ctx.lineWidth=3
  ctx.strokeStyle=dark?'#686c76':'#fff'
  ctx.stroke()
  ctx.textAlign='center'
  ctx.font='660 '+(label.length>1?64:94)+'px FilmGeist'
  ctx.fillStyle=down>.5?blue:ink
  ctx.fillText(label,0,29)
  ctx.restore()
}


const phoneStatusHeight=44, tabletStatusHeight=24

function lockScreen(n:number){
  const lit=motion(n,25,46)
  fill(lockOff,0,0,390,782)
  layer(lit,()=>{
    fill(lockLit,0,0,390,782)
    type(lockScreenDate,195,87,18,'white','center',520)
    type('10:24',195,166,89,'white','center',550)
    const a=motion(n,30,49)
    layer(a,()=>{
      const y=215+62*a
      fill(dark?'#151515ee':'#ffffffef',13,y,364,101,21)
      paint(p.brand,rtl?315:24,y+20,51,51)
      type('CAFFOLD',83,y+23,11,dark?'#bbbfc9':'#565e7f','left')
      type('now',352,y+23,12,dark?'#bbbfc9':'#565e7f','right',510)
      type('Homepage layout',83,y+49,18,ink,'left')
      type('Which layout do you prefer?',83,y+76,19,ink,'left',490)
      ring(rtl?152:238,y+67,motion(n,87,102))
    })
  })

}
function devices(n:number){
  const day=motion(n,93,120)
  fill(dark?'#080808':'#151515',0,0,1920,1080)
  layer(day,()=>fill(paper,0,0,1920,1080))
  if(n<206){
    const read=motion(n,34,92)
    const s=zoom(1.12,1.93,read)
    ctx.save()
    at(960,540,s)
    ctx.translate(-195,-(p.options.height-phoneStatusHeight)/2)
    device(390,782,0,0,day<.5?'lock':'auto',motion(n,25,46))
    if(day<1)lockScreen(n)
    layer(day,()=>{
      const open=motion(n,93,115)
      round(13*(1-open),277*(1-open),364+26*open,101+681*open,19)
      ctx.clip()
      paint(p.options)
      optionB(p.options.image,0,pulse(n,142,181))
      layer(motion(n,192,205),()=>paint(p.draft))
    })
    ctx.restore()
    return
  }
  const local=n-206
  ctx.save()
  if(local<88)lastShot.phone(local)
  else if(local<125)lastShot.handoff(local)
  else lastShot.tabletScene(local)
  ctx.restore()
  title(n,438,502,79,476,132,['Any','device.'],565)
}
// Keep the film crop on the actual filename and the new side.
// Omit the diff metadata between header and hunk while the handset is outside the frame.
function navigation(n:number){
  const go=motion(n,216,222)
  const def=motion(n,273,283)
  const pull=ease(n,349,409)
  {
    const over=motion(n,189,211)
    layer(1,()=>{
      const s=zoom(4.925,1.11,pull)
      const x=mix(960,1310,pull)
      const h=mix(219.3,782,pull)
      ctx.save()
      at(x,540,s)
      ctx.translate(-195,-h/2+phoneStatusHeight/2*pull)
      if(pull>0){
        layer(motion(n,349,368),()=>device(390,782,0,Math.sin(Math.PI*pull),'code'))
        round(0,-phoneStatusHeight,390,p.definition.height+phoneStatusHeight,42)
        ctx.clip()
      }else clip(0,0,390,h)
      if(def<1){
        // End the scroll between code lines just below the fixed file header.
        const offset=mix(288,337,over)
        paint(p.symbol)
        ctx.save()
        clip(0,46,390,h-46)
        paint(p.symbol,0,-offset)
        layer(go,()=>paint(p.menu,0,-offset))
        const token=p.symbol.symbol
        const cell=token.width/'ProductVideo'.length
        // Include both delimiters of the JSX tag and keep adjacent lines clear.
        marker(token.x-cell-5,token.y-offset-1,token.width+4*cell+10,token.height+2,pulse(n,190,218))
        marker(p.menu.go.x+3,p.menu.go.y-offset+4,p.menu.go.width-6,p.menu.go.height-8,pulse(n,228,272))
        hit(p.menu.go,motion(n,258,277),0,-offset)
        ctx.restore()
        fill(dark?'#3c3c3c':'#cfd6e8',0,45,390,1)
      }
      layer(def,()=>{
        paint(p.definition)
        marker(35,p.definition.definition.y-4,316,p.definition.definition.height+8,pulse(n,281,389))
      })
      ctx.restore()
    })
  }
  title(n,386,470,96,462,147,['Even on','your phone.'],865)
}

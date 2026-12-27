// A single continuous camera. Units are CSS pixels on the 100% Caffold board.
// Logical (0, 0) is the top centre of the first In review card.
type Rect={x:number,y:number,w:number,h:number}
type Pose=[number,number,number]
type Spin={x:number,y:number,d:number,color:string,line:number}
type State={h:number,taskH:number,spin?:Spin,tag?:string}
type Plate=Rect & {src:string,image:HTMLImageElement}
type Path={path:string,matrix:[number,number,number,number,number,number]}
type BoardData={
  entry:{x:number,y:number},
  map:Record<number,Rect & {owner?:Rect,task:Rect,tags:Rect,list:boolean,schedule?:Rect[],sourceTaskH?:number}>,
  changes:Record<number,State[]>,lists:{items:Rect,tab:Rect,footer:Rect}[],lanes:number[][],
  sheets:Record<string,Plate>,sprites:Record<string,{u:number,v:number,width:number,height:number,w:number,h:number}>,
  fan:{ids:number[],d:number,stride:number,queued:number[],wires:{source:number,target:number,length:number,color:string,width:number,fill:string,body:Path,arrow:Path}[]},route:[number,number][]
}
declare const scene:BoardData
const {map,changes,lists,lanes,sheets,sprites,route}=scene
const canvas=document.querySelector('canvas')!
const ctx=canvas.getContext('2d',{alpha:false})!
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function move(f:number,a:number,b:number){
  const u=clamp((f-a)/(b-a))
  return u*u*(3-2*u)
}
function glide(f:number,a:number,b:number){
  const u=clamp((f-a)/(b-a))
  return u*u*u*(10-15*u+6*u*u)
}
const scale=(x:number,y:number,t:number)=>x*Math.pow(y/x,t)
const cx=(b:Rect)=>b.x+b.w/2
const cy=(b:Rect)=>b.y+b.h/2
async function loadFrames(){
  await Promise.all(Object.entries(sheets).map(([key,plate])=>new Promise<void>((resolve,reject)=>{
    const image=new Image()
    image.onload=()=>{plate.image=image;resolve()}
    image.onerror=()=>reject(Error('Board load '+key))
    image.src='data:image/png;base64,'+plate.src
  })))
}
const A=cx(lists[0].items), B=cx(lists[1].items), C=cx(lists[2].items)
// Use native card centers, including any gaps the product reserved for routing.
// Only the framing offsets change sign. The two visits share the same review pose.
type Key=[number,number,number,number]
const direction=rtl?-1:1
// Center the compact stack including the 28px title above its cards.
const checks:Pose=[(cx(map[7120])+cx(map[7122]))/2+direction*60,
 (cy(map[2149])+cy(map[2155]))/2-14,.86]
// Match the actual card under the issue dialog, including its assigned Bot.
const homepage:Pose=[scene.entry.x,scene.entry.y,1.20]
// Return from the Task at a wider framing. Pan at constant scale to show
// Design, the shot list and both stages of production in the same view.
const preview:Pose=[homepage[0]+direction*104,homepage[1]+48,.87]
const studio:Pose=[(cx(map[1034])+cx(map[1024]))/2,preview[1],preview[2]]
const review:Pose=[Math.round(C)+direction*32,206,1.16]
// One wide shot fits every locale. Only the horizontal center mirrors.
const wide:Pose=[direction*275,240,.38]
const routeKeys:Key[]=[
 [0,...checks],[587,...checks],[688,...homepage],[840,...homepage],
 [1080,...preview],[1104,...preview],
 [1189,...studio],[1821,...studio],[1897,...review],[3086,...review],[3165,...wide]
]
function camera(f:number):Pose{
 for(let i=1;i<routeKeys.length;i++){
   if(f>routeKeys[i][0])continue
   const [a,x,y,z]=routeKeys[i-1],[b,u,v,w]=routeKeys[i]
   if(x===u&&y===v&&z===w)return [x,y,z]
   const t=move(f,a,b)
   return [mix(x,u,t),mix(y,v,t),scale(z,w,t)]
 }
 return wide
}
const events:Record<number,number[][]>={
  7120:[[78,91],[252,265]],7122:[[223,237],[295,310],[563,577]],
  2149:[[151,161],[217,230]],2150:[[158,168],[242,254]],2151:[[165,175],[233,247]],
  2152:[[172,182],[209,222]],2153:[[179,189],[227,240]],2154:[[186,196],[250,263]],2155:[[193,203],[255,267]],
  7137:[[12,25]],7140:[[37,52]],7131:[[657,671]],1086:[[177,188]],1090:[[201,213]],
  1043:[[633,648]],1045:[[681,696]],1044:[[1089,1102],[2312,2325],[2754,2768]],
  1097:[[1130,1144]],1035:[[1144,1156],[2780,2795]],1037:[[1165,1177]],1017:[[618,635]],
  1018:[[1138,1154]],1022:[[1168,1181]],1026:[[1190,1202]],1027:[[1794,1808]],7130:[[1176,1190]],
  1034:[[1799,1812]],1039:[[1171,1186],[1814,1827]],1047:[[1848,1861]],
  1030:[[1807,1821]],1031:[[1851,1864]],1020:[[1831,1844]],7139:[[1870,1884]],7135:[[1890,1901]],
  1057:[[1997,2013],[2312,2325],[2791,2805],[2961,2974]],1054:[[1903,1916],[1967,1981]],
  1049:[[1940,1953]],1051:[[1968,1980]],1053:[[2021,2033]],
  1063:[[3050,3062],[3065,3082],[3140,3155]],1064:[[2970,2986],[2989,3005]],1065:[[3011,3023],[3024,3039]],1068:[[1921,1933]],
  1069:[[2802,2815]],1070:[[2789,2801]],1071:[[2812,2823],[2825,2837]],
  1072:[[3000,3014],[3130,3145]],1073:[[2780,2793]],1074:[[3098,3112]],
  1076:[[3117,3130],[3189,3202]],1077:[[3138,3153],[3262,3276]],1078:[[3168,3181]],
  1109:[[3120,3136]],7116:[[3151,3168]],7119:[[3177,3193]],1107:[[3218,3232]],
  1081:[[3228,3242]],1084:[[3244,3258]],1094:[[3174,3187]],1100:[[3198,3212]],
  1103:[[3162,3176]],1110:[[3279,3293]],1116:[[3313,3328]],7127:[[3237,3253]],7132:[[3330,3344]],
}
function state(n:number,f:number){
  const items=changes[n]
  let i=0,t=0
  for(const [start,stop] of events[n]??[]){
    if(f>=stop){i++;continue}
    t=move(f,start,stop);break
  }
  const a=items[i],b=items[i+1]??a
  return {a,b,t,h:mix(a.h,b.h,t),taskH:mix(a.taskH,b.taskH,t)}
}
function alpha(t:number,fn:()=>void){
  if(t<=0)return
  const prev=ctx.globalAlpha
  ctx.globalAlpha=prev*t;fn();ctx.globalAlpha=prev
}
function patch(key:string,x:number,y:number){
  const a=sprites[key]
  ctx.drawImage(sheets.labels.image,a.u,a.v,a.width,a.height,x,y,a.w,a.h)
}
function layer(p:Plate){
  ctx.drawImage(p.image,p.x,p.y,p.w,p.h)
}
function region(b:Rect,x:number,y:number){
  const q=sheets.columns
  ctx.drawImage(q.image,4*(b.x-q.x),4*(b.y-q.y),4*b.w,4*b.h,x,y,b.w,b.h)
}
function mark(n:number,f:number,x:number,y:number,s:ReturnType<typeof state>){
  const b=map[n],tags=b.tags
  if(s.a.tag&&tags){
    const u=x+tags.x-b.x-3,v=y+tags.y-b.y-2
    const scheduleOnly=s.a.h-s.b.h===24
    if(s.t>0&&s.b.tag&&!scheduleOnly){
      // Roll the measured label strip by one row. Never lay two texts on top
      // of one another or touch the stationary title or task below it.
      const q=sprites[s.a.tag]
      ctx.save()
      ctx.beginPath();ctx.rect(u,v,q.w,q.h);ctx.clip()
      ctx.fillStyle=cardSurface;ctx.fillRect(u-.5,v-.5,q.w+1,q.h+1)
      patch(s.a.tag,u,v-q.h*s.t)
      patch(s.b.tag,u,v+q.h*(1-s.t))
      ctx.restore()
    }else patch(s.a.tag,u,v)
  }
  const spin=s.a.spin??s.b.spin
  if(!spin)return
  alpha(mix(+!!s.a.spin,+!!s.b.spin,s.t),()=>{
    const a=Math.PI*2*(f/24+(n*137%251)/251)
    ctx.lineWidth=spin.line;ctx.strokeStyle=spin.color
    ctx.beginPath()
    const sy=b.list?(b.task.y-b.y+s.taskH/2):spin.y
    ctx.arc(x+spin.x,y+sy,(spin.d-spin.line)/2,a,a+Math.PI*1.5)
    ctx.stroke()
  })
}

// Smoothly relinquish a row and reserve the destination space. The actual row
// (including all glyphs) is painted just once above both lists throughout a move.
function transfer(f:number,start:number,stop:number){
  const u=clamp((f-start)/(stop-start))
  const travel=glide(u,.08,.93)
  const release=move(u,.26,.83),reserve=move(u,.04,.63)
  return {u,travel,release,reserve,lift:move(u,0,.19)*(1-move(u,.76,1))}
}
function arrangement(f:number){
  const first=transfer(f,1918,1970),main=transfer(f,2902,2962)
  const h=(id:number)=>state(id,f).h
  const rows:{n:number,x:number,y:number,lift:number}[]=[]
  const add=(n:number,i:number,y:number)=>rows.push({n,x:lists[i].items.x,y,lift:0})
  let y=(1-main.release)*h(1057)+(1-first.release)*h(1054)
  for(const n of lanes[0].slice(2)){add(n,0,y);y+=h(n)}
  y=main.reserve*h(1057)+first.reserve*h(1054)
  for(const n of lanes[1]){add(n,1,y);y+=h(n)}
  y=0
  for(const n of lanes[2]){add(n,2,y);y+=h(n)}
  const dx=B-A,x=lists[0].items.x
  const captions={n:1054,x:x+first.travel*dx,
    y:mix(h(1057),0,move(first.u,.29,.91))+main.reserve*h(1057),lift:first.lift}
  const hero={n:1057,x:x+main.travel*dx,y:-9*main.lift,lift:main.lift}
  rows.push(...(first.lift>0?[hero,captions]:[captions,hero]))
  return rows
}
function drawRow(f:number,row:ReturnType<typeof arrangement>[number]){
  const {n,x,y,lift}=row,s=state(n,f),b=map[n]
  const w=b.w,h=s.h
  ctx.save()
  ctx.translate(x+w/2,y+h/2)
  ctx.scale(1+lift*.023,1+lift*.023)
  ctx.translate(-w/2,-h/2)
  if(lift>0){
    ctx.save()
    ctx.shadowColor=(dark?'rgba(0,0,0,':'rgba(17,37,62,')+(.27*lift)+')'
    ctx.shadowBlur=ctx.getTransform().a*12*lift;ctx.shadowOffsetY=ctx.getTransform().a*6*lift
    ctx.fillStyle=cardSurface;ctx.beginPath();ctx.roundRect(0,0,w,h,10*lift);ctx.fill()
    ctx.shadowColor='transparent';ctx.strokeStyle=(dark?'rgba(197,215,255,':'rgba(45,81,127,')+(.24*lift)+')'
    ctx.lineWidth=.75;ctx.stroke();ctx.restore()
  }
  // Top, task and schedule use the same source throughout. Only the chip and
  // task height interpolate. A one-shot schedule rolls up into its old slot.
  const full=sprites['row-'+n]
  const strip=(src:number,ht:number,target:number)=>{
    if(full)ctx.drawImage(sheets.labels.image,full.u+8*4,full.v+src*4,(w-16)*4,ht*4,8,target,w-16,ht)
    else region({x:b.x+8,y:b.y+src,w:w-16,h:ht},8,target)
  }
  strip(6,28,6)
  if(!s.a.tag)strip(35,26,35)
  const sourceH=b.sourceTaskH??changes[n][0].taskH
  const shift=(s.taskH-sourceH)/2
  if(b.owner)strip(b.owner.y-b.y-2,b.owner.h+4,b.owner.y-b.y-2)
  const taskTop=b.task.y-b.y-2
  strip(taskTop,sourceH+4,taskTop+shift)
  if(b.schedule){
    const collapse=(n===1063||n===1064||n===1065)?move(f,events[n][1][0],events[n][1][1]):0
    const top=b.schedule[0].y-b.y+sourceH-changes[n][0].taskH
    if(collapse<1)alpha(1-move(collapse,0,.52),()=>strip(top-1,20,top-1+shift*2))
    if(b.schedule.length===2)strip(top+23,20,top+23+shift*2-collapse*24)
  }
  mark(n,f,0,0,s)
  const divider=move(y,0,12)*(1-lift)
  alpha(divider,()=>{ctx.fillStyle=dividerColor;ctx.fillRect(16,0,w-32,1)})
  ctx.restore()
}
function paintLists(f:number){
  const rows=arrangement(f)
  for(const [i,{items:r,footer}] of lists.entries()){
    ctx.save()
    ctx.fillStyle=cardSurface
    ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,[9,9,0,0]);ctx.fill()
    ctx.restore()
    if(i===2)continue
    const drawFooter=(s:number)=>patch('footer-'+i+'-'+s,rtl?footer.x+6:footer.x+footer.w-93,footer.y+3)
    alpha(move(f,1965,1977),()=>drawFooter(2))
    alpha(move(f,2956,2968),()=>drawFooter(3))
  }
  // The bottom of the scrollport clips the rows, including those in motion.
  ctx.save()
  ctx.beginPath()
  ctx.rect(sheets.columns.x,-16,sheets.columns.w,lists[0].footer.y+16)
  ctx.clip()
  for(const row of rows)drawRow(f,row)
  ctx.restore()
}
// The endpoints, routed SVG path, arrow and stroke all come from the actual
// graph. The projection progressively uncovers the path; it never adds a link.
const fan=scene.fan
const outbound=[91,104,120,143,145,150,154]
const inboundEnd=[278,287,264,223,252,283,295]
const connections=fan.wires.map((w,i)=>{
 const j=Math.floor(i/2),n=fan.ids[j],back=i%2
 const start=back?events[n][1][0]+4:outbound[j]
 const end=back?inboundEnd[j]:events[n][0][0]
 return {...w,start,end,line:new Path2D(w.body.path),tip:new Path2D(w.arrow.path)}
})
function dispatch(f:number){
 for(const w of connections){
   if(f<=w.start)continue
   const part=move(f,w.start,w.end)
   ctx.save()
   ctx.transform(...w.body.matrix)
   // Keep a fine stroke perceptible when the player scales down to phone width.
   // Ease back to the captured weight as we leave this group.
   ctx.strokeStyle=w.color;ctx.lineJoin='round'
   ctx.lineWidth=w.width*(1+.55*(1-move(f,587,688))+.4*Math.sin(Math.PI*part))
   if(part<1)ctx.setLineDash([w.length*part,w.length+1])
   ctx.stroke(w.line);ctx.restore()
   alpha(move(f,w.end-5,w.end),()=>{
     ctx.save()
     ctx.transform(...w.arrow.matrix);ctx.fillStyle=w.fill
     ctx.fill(w.tip);ctx.restore()
   })
 }
 // The compact and linked cards share an identical upper edge and width.
 // Preserve the assigned Bot while the linked Task opens below it.
 const image=sheets.fan.image,d=fan.d,z=ctx.getTransform().a
 for(const [j,n] of fan.ids.entries()){
   const b=map[n],s=state(n,f),t=move(f,events[n][0][0],events[n][0][1]+4)
   const compact=fan.queued[j],height=mix(compact,b.h,t)
   // The sprite ends at the card's edge. Match the product's two raised
   // shadows outside it as the Task opens. Canvas shadow metrics ignore zoom.
   ctx.save()
   ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,height,10)
   ctx.fillStyle=cardSurface
   ctx.shadowColor=dark?'#00000061':'#0000001c'
   ctx.shadowBlur=z*(dark?24:20);ctx.shadowOffsetY=z*(dark?8:6);ctx.fill()
   ctx.shadowColor=dark?'#0000004d':'#00000024'
   ctx.shadowBlur=z*3;ctx.shadowOffsetY=dark?z:0;ctx.fill()
   ctx.restore()
   ctx.save();ctx.clip()
   const strip=(u:number,from:number,h:number,to:number)=>ctx.drawImage(image,u*d,(j*fan.stride+from)*d,b.w*d,h*d,b.x,b.y+to,b.w,h)
   if(!t)strip(0,0,compact,0)
   else if(t===1)strip(210,0,b.h,0)
   else{
     strip(210,0,height-12,0)
     strip(0,compact-12,12,height-12)
   }
   mark(n,f,b.x,b.y,s)
   ctx.restore()
 }
}
const jobs=Object.keys(changes).map(Number).filter(n=>!map[n].list&&!fan.ids.includes(n))
function drawFrame(f:number){
  const [x,y,z]=camera(f)
  ctx.setTransform(z,0,0,z,960-z*x,540-z*y)
  const left=x-960/z,top=y-540/z,right=x+960/z,bottom=y+540/z
  const visible=(r:Rect)=>r.x+r.w>left&&r.y+r.h>top&&r.x<right&&r.y<bottom
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='medium'
  const base=sheets.overview
  if(left<base.x||top<base.y||right>base.x+base.w||bottom>base.y+base.h)throw Error('Outside map '+f)
  layer(base)
  for(const p of [sheets.north,sheets.west,sheets.release])if(visible(p))layer(p)
  if(visible(sheets.west))dispatch(f)
  if(visible(sheets.columns)){
    layer(sheets.columns)
    paintLists(f)
  }
  for(const n of jobs){
    const r=map[n]
    if(visible(r))mark(n,f,r.x,r.y,state(n,f))
  }
  ctx.resetTransform()
}

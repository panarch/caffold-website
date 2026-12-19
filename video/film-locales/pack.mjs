// Pack only captured Caffold pixels. All clips refer to the first list's top row.
// This is an offline step. No running product, storage or API is used by the player.
import { readFile, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { createRequire } from 'node:module'
const sharp=createRequire(import.meta.url)('../../../codger-worktrees/release-notes-v0.36.0/frontend/node_modules/sharp')
import {locales} from './strings.mjs'
import {dark,root,theme} from './mode.mjs'
// Keep the product's native grays on the dark board. Apply the same contrast
// curve to the light board sheets and animated chips.
const cardSurface=dark?'#1b1b1b':'#fff'
const curve=Uint8Array.from({length:256},(_,v)=>dark?v:Math.round(v<170?v*.868:v<223?147.56+(v-170)*.941:255-(255-v)*1.8))
async function pack(lang){
const path=s=>new URL(root+lang+'/'+s,import.meta.url)
const sheets={},sprites={},sources={}
let inputs,build,browser
for (const folder of ['overview','west','north','center','releaseArea']){
  const data=JSON.parse(await readFile(path(folder+'.json'),'utf8'))
  assert.equal(data.theme??'light',theme)
  assert.equal(data.lang,lang)
  if(!inputs){inputs=data;build=data.build;browser=data.browser}
  assert.equal(data.build,build)
  assert.equal(data.browser,browser)
  Object.assign(sources,data.frames)
}
const {board}=sources
const {lanes,states}=inputs
const origin=m=>[m.lists[0].items.x+138,m.lists[0].items.y]
const [ox,oy]=origin(board)
const norm=b=>({x:b.x-ox,y:b.y-oy,w:b.w,h:b.h})
const lists=board.lists.slice(0,3).map(({items,tab,footer})=>({items:norm(items),tab:norm(tab),footer:norm(footer)}))
const route=board.route.map(([x,y])=>[x-ox,y-oy])
const end=board.cards[1072],start=board.cards[1071]
assert.ok(Math.abs(route[0][0]-(start.x+start.w-ox))<1&&Math.abs(route.at(-1)[0]-(end.x-ox))<1)
const map={}
for(const [id,b] of Object.entries(board.cards)){
  if(b.list&&!lanes.slice(0,3).flat().includes(+id))continue
  map[id]={...norm(b),title:b.title,list:b.list}
  if(b.task)map[id].task=norm(b.task)
  if(b.tags)map[id].tags=norm(b.tags)
  if(b.schedule)map[id].schedule=b.schedule.map(s=>({...norm(s),title:s.title}))
}
for (const m of Object.values(sources)){
  const [x,y]=origin(m)
  for(const [id,b] of Object.entries(m.cards)){
    if(b.list)continue
    assert(Math.abs(b.x-x-map[id].x)<.02&&Math.abs(b.y-y-map[id].y)<.02,'geometry changed '+id)
  }
}
const patches={}
function patch(name,key,x,y,w,h,ratio=1){
  const m=sources[name],s=m.scale
  const left=Math.round(x*s),top=Math.round(y*s),width=Math.round(w*s),height=Math.round(h*s)
  assert(left>=0&&top>=0&&left+width<=m.width*s&&top+height<=m.height*s,key+' outside '+name)
  ;(patches[name]??=[]).push({key,left,top,width,height,ratio})
}
patch('board','overview',60,130,7520,4170,.57)
patch('tools0','west',110,300,1124,1620)
patch('studio0','north',355,350,2730,1080)
patch('core0','columns',215,274,942,942)
patch('right0','release',965,425,1730,625,.55)
const changes={}
for(const [id,b] of Object.entries(map)){
  const n=Number(id)
  const central=b.list
  const local=n>=1069&&n<1078
  const western=(n>=2149&&n<=2155)||n===7120||n===7122
  const northern=b.y<-120&&b.x>-1500&&b.x<950
  const captures=central?['core0','core1','core2','core3','core4']:western?['tools0','tools1','tools2','tools3']:northern?['studio0','studio1','studio2','studio3']:local?['right0','right1','right2']:['board','busy','done']
  const list=states[id]??[]
  const taskColor=captures.map(s=>sources[s].spinners.find(x=>x.n===n))
  if(!central&&!list.length&&taskColor.every(s=>!s))continue
  changes[id]=[]
  const steps=list.length?list.length:(!!taskColor[0]!==!!taskColor[1]?2:1)
  for(let i=0;i<steps;i++){
    const name=captures[i],m=sources[name],card=m.cards[id]
    const tag=card.tags,status=taskColor[i]
    const info={h:card.h,taskH:card.task?.h}
    if(status){
      info.spin={x:status.cx-card.x,y:status.cy-card.y,d:status.d,color:status.color,line:status.stroke}
    }
    if(steps>1){
      const key='tag-'+n+'-'+i
      info.tag=key
      patch(name,key,tag.x-3,tag.y-2,tag.w+6,tag.h+4)
    }
    changes[id].push(info)
  }
}
for(const [i,j] of [[0,1],[0,2],[0,3],[1,2],[1,3]]){
  const b=sources['core'+j].lists[i].footer
  patch('core'+j,'footer-'+i+'-'+j,(lang==='ar'?b.x+6:b.x+b.w-93),b.y+3,87,37)
}
// A gentle print curve keeps the light board legible at the final 35% scale.
// Apply once to all board layers, including every chip, so no seam changes tint.
for(const [n,k,slot] of [[7120,'tools0','schedule'],[1057,'core1','tags']]){
  const card=sources[k].cards[n],area=slot==='schedule'?card.schedule[0]:card.tags,d=sources[k].scale
  const width=Math.round(area.w*d),height=Math.round(area.h*d)
  const raw=await sharp(await readFile(path(k+'.png'))).removeAlpha()
    .extract({left:Math.round(area.x*d),top:Math.round(area.y*d),width,height}).raw().toBuffer()
  let l=width,r=0,t=height,b=0
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const at=(j*width+i)*3
    const rgb=raw.subarray(at,at+3)
    if(dark ? Math.max(...rgb)<=(slot==='schedule'?72:35)
            : Math.min(...rgb)>=(slot==='schedule'?205:242))continue
    l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)
  }
  assert(r>l && b>t)
  map[n].ink={x:map[n].x+area.x-card.x+l/d,y:map[n].y+area.y-card.y+t/d,w:(r-l+1)/d,h:(b-t+1)/d}
}
const images=[],boxes=[]
for(const [name,areas] of Object.entries(patches)){
  const {data,info}=await sharp(await readFile(path(name+'.png'))).removeAlpha().raw().toBuffer({resolveWithObject:true})
  for(const {key,left,top,width,height,ratio} of areas){
    const crop=sharp(data,{raw:info}).extract({left,top,width,height})
    if(ratio!==1)crop.resize(Math.round(width*ratio))
    const {data:rgb,info:raw}=await crop.raw().toBuffer({resolveWithObject:true})
    for(let j=0;j<rgb.length;j++)rgb[j]=curve[rgb[j]]
    const buffer=await sharp(rgb,{raw}).png().toBuffer()
    const d=sources[name].scale,[x,y]=origin(sources[name])
    const rect={x:left/d-x,y:top/d-y,w:width/d,h:height/d}
    if(['overview','west','north','columns','release'].includes(key)){
      sheets[key]={...rect,src:buffer.toString('base64')}
    }else boxes.push({key,width,height,buffer,...rect})
  }
}
let u=1,v=1,row=0
for(const {key,width,height,buffer,w,h} of boxes.sort((a,b)=>b.height-a.height)){
  if(u+width+1>=3100){u=1;v+=row+3;row=0}
  images.push({input:buffer,top:v,left:u})
  sprites[key]={u,v,width,height,w,h}
  u+=width+3;row=Math.max(row,height)
}
const labels=await sharp({create:{width:3100,height:v+row+2,channels:3,background:cardSurface}})
    .composite(images).png().toBuffer()
sheets.labels={src:labels.toString('base64')}
const out=JSON.stringify({...(dark?{theme}:{}),build,browser,map,lists,lanes,changes,route,sheets,sprites})
await attach(lang,JSON.parse(out))
console.log(build,browser,boxes.length,'measured clips',Object.keys(changes).length,'tasks',out.length,'bytes')
}
async function attach(lang,v){
const path=name=>new URL(root+lang+'/'+name,import.meta.url)
const json=async key=>JSON.parse(await readFile(path(key+'.json'),'utf8'))
const fan=await json('fan'),follow=await json('follow')
for(const layer of [fan,follow]){
 assert.equal(layer.theme??'light',theme)
 assert.equal(layer.lang,lang)
}
assert.equal(v.build,fan.build)
assert.equal(v.build,follow.build)
const {open,queued}=fan.frames
const ox=open.lists[0].items.x+138,oy=open.lists[0].items.y,d=open.scale
const nw=v.sheets.west
async function grade(crop) {
 const {data,info}=await crop.removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<data.length;i++)data[i]=curve[data[i]]
 return sharp(data,{raw:info}).png().toBuffer()
}
const empty=await grade(sharp(await readFile(path('open.png'))).extract({
 left:d*(nw.x+ox),top:d*(nw.y+oy),width:d*nw.w,height:d*nw.h}))
nw.src=empty.toString('base64')
const full=await readFile(path('tools0.png')),idle=await readFile(path('queued.png'))
const ids=[2149,2150,2151,2152,2153,2154,2155,7122],tiles=[]
for(const [index,n] of ids.entries()){
 const a=queued.cards[n],b=open.cards[n]
 assert.equal(a.x-ox,v.map[n].x);assert.equal(a.y-oy,v.map[n].y)
 assert.equal(a.h,80);assert.equal(b.h,120)
 assert(!a.task && b.task)
 for(const [src,rect,x] of [[idle,a,0],[full,b,210]]){
   const input=await grade(sharp(src).extract({left:d*rect.x,top:d*rect.y,width:d*rect.w,height:d*rect.h}))
   tiles.push({input,left:d*x,top:d*index*122})
 }
}
const cards=await sharp({create:{width:420*d,height:122*ids.length*d,channels:3,background:cardSurface}})
 .composite(tiles).png().toBuffer()
v.sheets.fan={src:cards.toString('base64')}
function touches(n,x,y){
 const b=v.map[n]
 return x>=b.x-.1&&x<=b.x+b.w+.1&&y>=b.y-.1&&y<=b.y+b.h+.1
   && Math.min(Math.abs(x-b.x),Math.abs(x-b.x-b.w),Math.abs(y-b.y),Math.abs(y-b.y-b.h))<.1
}
v.fan={ids,d,wires:open.wires.map((wire,j)=>{
 const n=ids[Math.floor(j/2)]
 const source=j%2?n:7120,target=j%2?7122:n
 for(const item of [wire.body,wire.arrow]){item.matrix[4]-=ox;item.matrix[5]-=oy}
 const [,u,vv]=/^M([\d.]+) ([\d.]+)/.exec(wire.body.path)
 assert(touches(source,+u+wire.body.matrix[4],+vv+wire.body.matrix[5]))
 assert(touches(target,wire.arrow.matrix[4],wire.arrow.matrix[5]))
 return {...wire,source,target}
})}
assert.equal(v.fan.wires.length,14)
for(const n of [1064,1065]){
 const b=follow.frames.monitored.cards[n]
 const before=v.changes[n][1]
 assert(!b.schedule && b.h===before.h-24)
 v.changes[n].push({...before,h:b.h})
}
await writeFile(path('plates.json'),JSON.stringify(v))
console.log(v.build,v.fan.wires.length,'real routes, measured attachment heights and two follow-up checks')
}
const requested=process.argv.slice(2)
assert(requested.length,'Specify language codes or all')
for(const lang of requested.length===1&&requested[0]==='all'?locales:requested){
 assert(locales.includes(lang),lang)
 console.log('Packing',lang)
 await pack(lang)
}

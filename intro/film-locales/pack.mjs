import {productFor} from '../../tools/product.mjs'
// Pack only captured Caffold pixels. All clips refer to the first list's top row.
// This is an offline step. No running product, storage or API is used by the player.
import { readFile, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const {commit,productRequire}=productFor('intro')
const sharp=productRequire('sharp')
import {locales,rtl} from './strings.mjs'
import {dark,root,theme,surfaces} from './mode.mjs'
// Keep the product's native grays on the dark board. Apply the same contrast
// curve to the light board sheets and animated chips.
const {cardSurface}=surfaces[theme]
const cardGray=parseInt(cardSurface.slice(1,3),16)
const curve=Uint8Array.from({length:256},(_,v)=>dark?v:Math.round(v<170?v*.868:v<223?147.56+(v-170)*.941:255-(255-v)*1.8))
// Keep the origin on the pixel grid even when a joined list has fractional edges.
const origin=({lists:[{items}]})=>[Math.round(items.x+items.w/2),items.y]
async function pack(lang){
const reverse=rtl(lang)
const path=s=>new URL(root+lang+'/'+s,import.meta.url)
const sheets={},sprites={},sources={}
let inputs,build,browser
for (const folder of ['overview','west','north','center','releaseArea','follow']){
  const data=JSON.parse(await readFile(path(folder+'.json'),'utf8'))
  assert.equal(data.theme??'light',theme)
  assert.equal(data.commit,commit)
  assert.equal(data.lang,lang)
  if(!inputs){inputs=data;build=data.build;browser=data.browser}
  assert.equal(data.build,build)
  assert.equal(data.browser,browser)
  Object.assign(sources,data.frames)
}
const {board}=sources
const {lanes,states}=inputs
const [ox,oy]=origin(board)
const norm=b=>({x:b.x-ox,y:b.y-oy,w:b.w,h:b.h})
const lists=board.lists.slice(0,3).map(({items,tab,footer})=>({items:norm(items),tab:norm(tab),footer:norm(footer)}))
const route=board.route.map(([x,y])=>[x-ox,y-oy])
const end=board.cards[1072],start=board.cards[1071]
const exit=start.x+(reverse?0:start.w)-ox,entry=end.x+(reverse?end.w:0)-ox
assert.ok(Math.abs(route[0][0]-exit)<1&&Math.abs(route.at(-1)[0]-entry)<1)
assert.ok(reverse?exit>entry:exit<entry,'Wrong publication direction')
for(let i=1;i<lists.length;i++)assert.equal(lists[i].items.x<lists[i-1].items.x,reverse,'Wrong list order')
const map={}
for(const [id,b] of Object.entries(board.cards)){
  if(b.list&&!lanes.slice(0,3).flat().includes(+id))continue
  map[id]={...norm(b),title:b.title,list:b.list}
  if(b.owner)map[id].owner={...norm(b.owner),title:b.owner.title}
  if(b.task)map[id].task=norm(b.task)
  if(b.owner&&b.task)assert(b.owner.y+b.owner.h<=b.task.y,'Overlapping Bot and Task on '+id)
  if(b.tags)map[id].tags=norm(b.tags)
  if(b.schedule)map[id].schedule=b.schedule.map(s=>({...norm(s),title:s.title}))
}
for (const m of Object.values(sources)){
  const [x,y]=origin(m)
  for(const [id,b] of Object.entries(m.cards)){
    if(b.list)continue
    assert(Math.abs(b.x-x-map[id].x)<.02&&Math.abs(b.y-y-map[id].y)<.02,'geometry changed '+id)
    for(const list of m.lists){
      assert(b.x+b.w<=list.x||list.x+list.w<=b.x||b.y+b.h<=list.y||list.y+list.h<=b.y,
        lang+' card '+id+' overlaps '+list.title)
    }
  }
}
const patches={}
function patch(name,key,x,y,w,h,ratio=1){
  const m=sources[name],s=m.scale
  const left=Math.round(x*s),top=Math.round(y*s),width=Math.round(w*s),height=Math.round(h*s)
  assert(left>=0&&top>=0&&left+width<=m.width*s&&top+height<=m.height*s,key+' outside '+name)
  ;(patches[name]??=[]).push({key,left,top,width,height,ratio})
}
// These windows follow the measured cards. Never reflect the captured pixels.
function sheet(name,key,left,right,top,height,ratio=1){
  const [x,y]=origin(sources[name])
  patch(name,key,x+(reverse?-right:left),y+top,right-left,height,ratio)
}
const leading=b=>reverse?-b.x-b.w:b.x
const trailing=b=>leading(b)+b.w
sheet('board','overview',-4050,3470,-1840,4170,.57)
sheet('tools0','west',leading(map[7120])-60,trailing(map[7122])+20,-530,1620)
const northEnd=1930
sheet('studio0','north',-1585,northEnd,-1180,1116)
sheet('core0','columns',-170,Math.ceil(trailing(lists[2].items))+32,-62,942)
sheet('right0','release',leading(map[1069])-24,2558,-110,650,.55)
const changes={}
for(const [id,b] of Object.entries(map)){
  const n=Number(id)
  const central=b.list
  const local=n>=1069&&n<1078
  const western=(n>=2149&&n<=2155)||n===7120||n===7122
  const northern=b.y<-120&&leading(b)>-1500&&trailing(b)<northEnd
  const captures=central?['core0','core1','core2','core3','core4']:western?['tools0','tools1','tools2','tools3']:northern?['studio0','studio1','studio2','studio3']:local?['right0','right1','right2']:['board','busy','done']
  const list=states[id]??[]
  const taskColor=captures.map(s=>sources[s].spinners.find(x=>x.n===n))
  if(!central&&!list.length&&taskColor.every(s=>!s))continue
  // The last row can begin below the list's clip. Recover its intact text
  // from a later native state, after cards move or schedules collapse.
  if(central){
    const lane=lanes.findIndex(ids=>ids.includes(n))
    if(b.y+b.h>lists[lane].footer.y){
      const name=['core3','monitored'].find(key=>{
        const m=sources[key],row=m.cards[n],items=m.lists[lane].items
        return Math.abs(row.x-items.x)<1&&row.y+row.h<=items.y+items.h
      })
      assert(name,'Missing full row '+id)
      const row=sources[name].cards[n]
      b.sourceTaskH=row.task.h
      patch(name,'row-'+n,row.x,row.y,row.w,row.h)
    }
  }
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
  patch('core'+j,'footer-'+i+'-'+j,(reverse?b.x+6:b.x+b.w-93),b.y+3,87,37)
}
// A gentle print curve keeps the light board legible in the final wide view.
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
    // Ignore the raised card background, including the empty part of the tag row.
    if(slot==='schedule' ? (dark?Math.max(...rgb)<=72:Math.min(...rgb)>=205)
                         : rgb.every(channel=>Math.abs(channel-cardGray)<=6))continue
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
 assert.equal(layer.commit,commit)
 assert.equal(layer.lang,lang)
}
assert.equal(v.build,fan.build)
assert.equal(v.build,follow.build)
const {open,queued}=fan.frames
const [ox,oy]=origin(open),d=open.scale
const nw=v.sheets.west
// RTL routing can put a card on a fractional CSS coordinate. Snap only the
// source crop to a physical pixel, keeping the original board and wire geometry.
function fanCrop(rect){
 return {left:Math.round(rect.x*d),top:Math.round(rect.y*d),
   width:Math.round(rect.w*d),height:Math.round(rect.h*d)}
}
async function grade(crop) {
 const {data,info}=await crop.removeAlpha().raw().toBuffer({resolveWithObject:true})
 for(let i=0;i<data.length;i++)data[i]=curve[data[i]]
 return sharp(data,{raw:info}).png().toBuffer()
}
const empty=await grade(sharp(await readFile(path('open.png'))).extract(
 fanCrop({...nw,x:nw.x+ox,y:nw.y+oy})))
nw.src=empty.toString('base64')
const full=await readFile(path('tools0.png')),idle=await readFile(path('queued.png'))
const ids=[2149,2150,2151,2152,2153,2154,2155,7122],tiles=[]
const stride=Math.max(...ids.map(n=>open.cards[n].h))+2
// Caffold centers the seven cards in their shorter box before Tasks open.
// Crop each state at its own position. The open state anchors the wires.
for(const shot of [queued,open]){
 const inside=(box,b)=>b.x>=box.x&&b.y>=box.y&&b.x+b.w<=box.x+box.w&&b.y+b.h<=box.y+box.h
 const group=shot.boxes.find(box=>inside(box,shot.cards[2149]))
 assert(group&&ids.slice(0,7).every(n=>inside(group,shot.cards[n])),'Missing Agent checks group')
 assert(!inside(group,shot.cards[7120])&&!inside(group,shot.cards[7122]))
}
for(const [index,n] of ids.entries()){
 const a=queued.cards[n],b=open.cards[n]
 assert.equal(b.x-ox,v.map[n].x);assert.equal(b.y-oy,v.map[n].y)
 assert.equal(a.x,b.x);assert.equal(a.w,b.w)
 if(n===7122)assert(a.owner&&b.owner&&b.h>a.h)
 else {assert.equal(a.h,80);assert.equal(b.h,120)}
 assert(!a.task && b.task)
 for(const [src,rect,x] of [[idle,a,0],[full,b,210]]){
   const input=await grade(sharp(src).extract(fanCrop(rect)))
   tiles.push({input,left:d*x,top:d*index*stride})
 }
}
const cards=await sharp({create:{width:420*d,height:stride*ids.length*d,channels:3,background:cardSurface}})
 .composite(tiles).png().toBuffer()
v.sheets.fan={src:cards.toString('base64')}
function touches(n,x,y){
 const b=v.map[n]
 return x>=b.x-.1&&x<=b.x+b.w+.1&&y>=b.y-.1&&y<=b.y+b.h+.1
   && Math.min(Math.abs(x-b.x),Math.abs(x-b.x-b.w),Math.abs(y-b.y),Math.abs(y-b.y-b.h))<.1
}
v.fan={ids,d,stride,queued:ids.map(n=>queued.cards[n].h),wires:open.wires.map((wire,j)=>{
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

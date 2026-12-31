// Compile one renderer and check the captures for every language and theme.
// Re-running this command never writes to any audio file or music manifest.
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
import {fontBytes,embeddedFont,locales as regional} from '../../fonts/prepare.mjs'
import fonts from '../../fonts/fonts.lock.json' with { type:'json' }
import {languages,locales,dictionary,botNames,rtl} from './strings.mjs'
import {chapterList,frames,makeCues} from './cues.mjs'
import {surfaces} from './mode.mjs'
import {productFor} from '../../tools/product.mjs'
const {commit,checkBuild}=productFor('intro')
const file=p=>new URL(p,import.meta.url)
const read=p=>readFile(file(p),'utf8')
const hash=s=>createHash('sha256').update(s).digest('hex')
const cache='../.captures/film-locales/',dest='../preview/film-locales/'
await mkdir(file(dest+'dark/'),{recursive:true})
await mkdir(file(cache+'dark/'),{recursive:true})
async function write(name,content){
 // Keep unchanged packs and fonts in place.
 const existing=await readFile(file(dest+name)).catch(e=>{if(e.code!=='ENOENT')throw e})
 if(existing&&hash(existing)===hash(content))return
 const tmp=file(cache+name+'.tmp')
 await writeFile(tmp,content)
 await rename(tmp,file(dest+name))
}
assert.equal(await read('cues.csv'),makeCues(),'Cue sheet differs from cues.mjs')
const js=async name=>stripTypeScriptTypes(await read(name))
const local=[
 'const lengthFrames='+frames,
 '    const lastShot=(()=>{',await js('device.ts'),
 'return {canvas,ctx,fps,device,ease,mix,zoom,round,phone,handoff,tabletScene}})()',
 'const board=((scene)=>{',await js('board.ts'),
 'return {drawFrame,loadFrames,state,arrangement,camera,map,changes,events,routeKeys}})(world)',
 await js('ui.ts'),await js('timeline.ts')
].join('\n')
const logo=await readFile(file('../fixtures/caffold.png'))
// The 500px product icon is laid out on a 512-unit plate in the end card.
assert.deepEqual([logo.readUInt32BE(16),logo.readUInt32BE(20)],[500,500])
const brand={width:512,height:512,src:'data:image/png;base64,'+logo.toString('base64')}
let productBuild,boardSize
const picker=await read('player.html')
const labels=(await read('player.txt')).trim().split('\n').filter(x=>x&&!x.startsWith('#')).map(x=>x.split('|')[0])
labels.push('Homepage layout','Which layout do you prefer?','Review','Agents')
const index={}
const audit={light:{},dark:{}}
const lightLayout=new Map()
const group={
  finale:'options draft sent tablet reply work', code:'symbol menu definition',
  worktrees:'active0 changes0 patch0 returnList active1 changes1 patch1',
  notes:'folders directory selected alongside paired',
  keyboard:['diff','hints','pdf',...Array.from({length:27},(_,i)=>'scroll'+(i+1)),'scroll'].join(' '),
  exchange:'sender receiver senderBase receiverBase site linked inside'
}
async function localized(lang,theme){
 const folder=cache+(theme==='dark'?'dark/':'')+lang+'/'
 const world=JSON.parse(await read(folder+'plates.json'))
 assert(world.build)
 checkBuild(world.build)
 productBuild??=world.build
 boardSize??=Object.keys(world.map).length
 assert.equal(world.build,productBuild)
 assert.equal(world.theme??'light',theme)
 assert.equal(world.map[2155].title,'Goose',lang+' requires a new Agent checks capture')
 const names=botNames(lang)
 for(const [id,role] of [[7120,'Build watch'],[7122,'Build watch'],[1044,'Caffold PM'],
   [1097,'Translation desk'],[1035,'Mobile QA'],[7135,'Docs editor'],
   [1054,'Film director'],[1057,'Caffold PM']]){
   const card=world.map[id]
   assert.equal(card.owner?.title,names[role],lang+' assigned Bot on '+id)
   assert(card.owner.y+card.owner.h<=card.task.y,lang+' Bot overlaps Task on '+id)
 }
 // Catch old LTR Arabic captures even when rebuilding from packed boards.
 const sign=rtl(lang)?-1:1
 const [review,shipped,watching]=world.lists.map(l=>l.items.x*sign)
 assert(review<shipped&&shipped<watching,lang+' requires a new board capture')
 // A grid change can shift all seven checks a row while leaving every edge valid.
 const middle=world.map[2152]
 for(const id of [7120,7122]){
   const side=world.map[id]
   assert(Math.abs(middle.y-side.y)<middle.h/2,lang+' Agent checks misaligned with '+id)
 }
 for(const {source,target} of world.fan.wires){
   assert((world.map[target].x-world.map[source].x)*sign>0,lang+' check route '+source+' to '+target)
 }
 const scene={dpr:3,frames:{brand}}
 if(lang!=='ko' && regional.includes(lang))scene.font=await embeddedFont(lang)
 for(const [key,names] of Object.entries(group)){
   const state=JSON.parse(await read(folder+key+'.json'))
   assert.equal(state.commit,commit)
   assert.equal(state.lang,lang)
   assert.equal(state.theme??"light",theme)
   assert.equal(state.build,world.build)
   if(key==='exchange')assert.deepEqual(state.botTitles,Object.values(botNames(lang)),lang+' bot titles')
   for(const name of names.split(' ')){
     const plate=state.frames[name]
     const buf=await readFile(file(folder+name+'.png'))
     const tablet=['tablet','reply','work'].includes(name)
     const mobile=key==='finale'||key==='code'
     const scale=plate.dpr??scene.dpr
     assert.deepEqual([plate.width,plate.height,scale],
       tablet?[1024,768,3]:mobile?[390,782,3]:[1280,720,1.5],lang+' '+name)
     assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],[plate.width*scale,plate.height*scale])
     plate.src='data:image/png;base64,'+buf.toString('base64')
     scene.frames[name]=plate
   }
 }
 // The issue and worktree sequences share a single screenshot after navigation.
 // Avoid a one-pixel antialiasing change on the Spanish composer edge.
 const {inside,active0}=scene.frames
 for(const k of ['composer','panel','current','spinners'])assert.deepEqual(inside[k],active0[k],lang+' '+k)
 inside.src=active0.src
 // Use the rendered card edges for the board-to-product transition.
 const {issue,dpr}=scene.frames.site
 const card=world.map[1044]
 const zoom=issue.width*dpr/card.w
 assert(Math.abs(zoom-1.2)<.001 && Math.abs(card.h*zoom-issue.height*dpr)<1,lang+' issue entry scale')
 world.entry={x:card.x+(960-issue.x*dpr)/zoom,y:card.y+(540-issue.y*dpr)/zoom}
 // The reference pack uses a different JSON key order. Keep the export
 // digest stable while using the same captures and checks for every locale.
 if(lang==='en'&&theme==='light'){
   const frames={}
   for(const key of ['finale','worktrees','notes','keyboard','code','exchange'])
     for(const name of group[key].split(' '))frames[name]=scene.frames[name]
   frames.brand=brand
   return {world,scene:{frames,dpr:scene.dpr}}
 }
 return {world,scene}
}
// Always publish a complete selector, even when only one capture was refreshed.
for(const lang of locales)for(const theme of ['light','dark']){
 const isDark=theme==='dark'
 const pack=await localized(lang,theme)
 const p=pack.scene.frames
 const text={...dictionary(lang),...botNames(lang)}
 assert.equal(p.hints.key,'E')
 assert.equal(p.sent.text.lines.length,1,lang)
 assert.equal(p.sent.text.w,p.tablet.text.w)
 assert.deepEqual(p.inside.src===p.active0.src,true,lang+' task seam')
 assert.equal(Object.keys(pack.world.map).length,boardSize)
 // Check shared geometry and visible titles, not incidental DOM ordering.
 const layout={
   board:Object.fromEntries(Object.entries(pack.world.map).map(([id,b])=>[id,[b.title,b.x,b.y,b.w,b.h,b.owner]])),
   decisionHighlight:pack.world.map[1057].ink,
   entry:pack.world.entry,
   key:p.hints.key,badge:p.hints.badge,file:p.hints.label,sent:p.sent.text,tablet:p.tablet.text
 }
 if(isDark)assert.deepEqual(layout,lightLayout.get(lang),'Light/dark layout mismatch: '+lang)
 else lightLayout.set(lang,layout)
 const payload=JSON.stringify(pack)
 const digest=hash(payload)
 const path=(isDark?'dark/':'')+lang+'.json'
 await write(path,payload)
 index[lang]??={name:languages[lang],rtl:rtl(lang),paths:{},labels:Object.fromEntries(labels.map(k=>[k,text[k]]))}
 index[lang].paths[theme]=path+'?v='+digest.slice(0,12)
 for(const [,name] of chapterList)assert(name==='Caffold'||index[lang].labels[name],name)
 audit[theme][lang]={sha256:digest,bytes:Buffer.byteLength(payload),build:pack.world.build,nav:p.folders.modes,
   sent:p.sent.text,tablet:p.tablet.text,slides:Object.keys(p).length,hero:pack.world.map[1057].title}
 if(isDark)assert.notEqual(audit.light[lang].sha256,digest)
 console.log(lang,theme,pack.world.map[1057].title,Buffer.byteLength(payload))
}
const factory=(name,code)=>`function ${name}(world,scene,lang,labels,theme){
 const dark=theme==='dark'
 const {appSurface,phoneHeader,headerSurface,cardSurface,dividerColor}=${JSON.stringify(surfaces)}[theme]
 const lockOff='#0c0c0c',lockLit=dark?'#2c2c2c':'#444444'
 const rtl=index[lang].rtl,cjk=/^(zh|ja|ko)/.test(lang),tr=s=>labels[s]??s
 ${code}
 return {drawFrame,loadFrames}
}`
const script=['const index='+JSON.stringify(index),factory('localized',local),await read('player.js')].join('\n')
await write('geist.woff2',await fontBytes('geist'))
await write('PretendardVariable.woff2',await fontBytes('ko'))
for(const key of ['geist',...regional]){
 const {license}=fonts[key]
 await write(license,await readFile(file('../../fonts/licenses/'+license)))
}
await write('index.html',picker.replace('/* FILM */',()=>script))
await writeFile(file(cache+'assets.json'),JSON.stringify(audit.light,null,2))
await writeFile(file(cache+'dark/assets.json'),JSON.stringify(audit.dark,null,2))
console.log('Built',Object.keys(index).length,'languages × light/dark')

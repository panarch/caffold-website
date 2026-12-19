// Compile one renderer and check the captures for every language and theme.
// Re-running this command never writes to any audio file or music manifest.
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
import {languages,locales,dictionary,botNames} from './strings.mjs'
import {chapterList,frames,makeCues} from './cues.mjs'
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
// The export manifest covers every byte of the player, including the first
// comment and whitespace left by type erasure. Keep that source layout here
// so a rebuild can reuse the verified MP4s without a second set of UI types.
const ui=await js('ui.ts')
const preamble=[ui.split('\n',1)[0],
 ...[62,14,18,98,126,274,91,1,51,24,90,81,108,86,102,1].map(width=>' '.repeat(width))
].join('\n')
const local=[
 'const lengthFrames='+frames,
 '    const lastShot=(()=>{',await js('device.ts'),
 'return {canvas,ctx,fps,device,ease,mix,zoom,round,phone,handoff,tabletScene}})()',
 'const board=((scene)=>{',await js('board.ts'),
 'return {drawFrame,loadFrames,state,arrangement,camera,map,changes,events,routeKeys}})(world)',
 preamble,ui,await js('timeline.ts')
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
 productBuild??=world.build
 boardSize??=Object.keys(world.map).length
 assert.equal(world.build,productBuild)
 assert.equal(world.theme??'light',theme)
 const scene={dpr:3,frames:{brand}}
 for(const [key,names] of Object.entries(group)){
   const state=JSON.parse(await read(folder+key+'.json'))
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
   board:Object.fromEntries(Object.entries(pack.world.map).map(([id,b])=>[id,[b.title,b.x,b.y,b.w,b.h]])),
   key:p.hints.key,badge:p.hints.badge,file:p.hints.label,sent:p.sent.text,tablet:p.tablet.text
 }
 if(isDark)assert.deepEqual(layout,lightLayout.get(lang),'Light/dark layout mismatch: '+lang)
 else lightLayout.set(lang,layout)
 const payload=JSON.stringify(pack)
 const digest=hash(payload)
 const path=(isDark?'dark/':'')+lang+'.json'
 await write(path,payload)
 index[lang]??={name:languages[lang],paths:{},labels:Object.fromEntries(labels.map(k=>[k,text[k]]))}
 index[lang].paths[theme]=path+'?v='+digest.slice(0,12)
 for(const [,name] of chapterList)assert(name==='Caffold'||index[lang].labels[name],name)
 audit[theme][lang]={sha256:digest,bytes:Buffer.byteLength(payload),build:pack.world.build,nav:p.folders.modes,
   sent:p.sent.text,tablet:p.tablet.text,slides:Object.keys(p).length,hero:pack.world.map[1057].title}
 if(isDark)assert.notEqual(audit.light[lang].sha256,digest)
 console.log(lang,theme,pack.world.map[1057].title,Buffer.byteLength(payload))
}
const factory=(name,code)=>`function ${name}(world,scene,lang,labels,theme){
 const dark=theme==='dark',appSurface=dark?'#1b1b1b':'#fff'
 const lockOff='#0c0c0c',lockLit=dark?'#2c2c2c':'#444444'
 const rtl=lang==='ar',cjk=/^(zh|ja|ko)/.test(lang),tr=s=>labels[s]??s
 ${code}
 return {drawFrame,loadFrames}
}`
const script=['const index='+JSON.stringify(index),factory('localized',local),await read('player.js')].join('\n')
const geist=await readFile(file('fonts/GeistSans-Variable.woff2'))
assert.equal(hash(geist),'a369fcf5628ea2aa4e1b9e2ec6a5b3624e365bda588e1f0f2f12b564f728fbb8')
await write('geist.woff2',geist)
await write('GeistSans-OFL.txt',await readFile(file('fonts/GeistSans-OFL.txt')))
for(const name of ['PretendardVariable.woff2','Pretendard-OFL.txt']){
 const bytes=await readFile(file('fonts/'+name))
 if(name.endsWith('.woff2'))assert.equal(hash(bytes),'9599f12fd42fc0bce1cd50b47a0c022e108d7aa64dd0d1bb0ed44f3282d900b4')
 await write(name,bytes)
}
await write('index.html',picker.replace('/* FILM */',()=>script))
await writeFile(file(cache+'assets.json'),JSON.stringify(audit.light,null,2))
await writeFile(file(cache+'dark/assets.json'),JSON.stringify(audit.dark,null,2))
console.log('Built',Object.keys(index).length,'languages × light/dark')

import {readFileSync} from 'node:fs'
import {rate} from '../lib/studio.mjs'
export const fps=30, spf=rate/fps
export const rows=readFileSync(new URL('./source.csv',import.meta.url),'utf8').trim()
 .split(/\r?\n/).slice(1).map(line=>{
   const [f,e,,,track,kind,...label]=line.split(',')
   return {f:+f,e:+e,track,kind,label:label.join(',').replaceAll('"','')}
 })
const all=k=>rows.filter(x=>x.kind===k)
export const frame=k=>all(k)[0].f
export const quiet=frame('silence'), phone=frame('push'), restart=frame('reentry')
export const count=rows.at(-1).e*spf
export const marks=[]
const cue=(f,kind,level,x=0,end=f,to=x,label='')=>marks.push({f,kind,level,x,end,to,label})
// Text moves as a block over 9–13 frames, across all localizations.
for(const {f,label} of [...all('type'),...all('question'),...all('answer')]){
  cue(f,'print',f===3267?.64:.83,0,f+12,.11,label)
}
for(const {f,e} of all('camera')) cue(f,'pan',.72,-.6,e,.52)
cue(78,'select',.79,-.56)
cue(91,'route',.76,-.47,165,-.14)
for(const [i,{f,label}] of all('task-start').slice(0,7).entries()){
  cue(f,'row',[.73,.48,.64,.56,.72,.51,.86][i],-.18+i*.039,f,0,label)
}
cue(213,'route',.6,-.18,294,.26)
cue(295,'seat',.87,.26)
cue(443,'slide',.73,-.33,465,.34)
cue(465,'seat',.63,.34)
cue(563,'row',.6,.22)
for(const {e} of all('click'))cue(e,'select',.87,-.06)
for (const [f,x] of [[909,-.22],[987,.04],[1022,.25]]) cue(f,'select',.75,x)
cue(1089,'seat',.56,.12)
cue(1290,'select',.68,-.16)
cue(1346,'slide',.56,-.2,1403,.37)
cue(1403,'seat',.67,.37)
for(const {f,label} of all('key'))cue(f,'key',1,.22,f,.22,label)
cue(1728,'slide',.5,.18,1755,.09)
cue(1799,'row',.56,-.21)
cue(1812,'row',.52,.16)
for(const {f,e,label} of all('move')){
  cue(f,'lift',.58,-.25)
  cue(f,'slide',.86,-.25,e-1,.19,label)
  cue(e-1,'seat',.93,.19)
}
cue(phone,'notify',1,0,phone+30)
cue(restart,'select',.55)
cue(2194,'print',.57,-.07,2206,.08)
cue(2247,'seat',.73,.09)
cue(2282,'pan',.84,-.28,2350,.52)
cue(2386,'row',.45,.19)
cue(2534,'select',.76,-.05)
cue(2589,'seat',.65,.05)
cue(2627,'pan',.59,-.2,2677,.36)
cue(2802,'select',.84,-.25)
cue(2825,'seat',.94,.27)
for(const [i,f] of [2970,2989,3011,3024,3050,3065].entries())
  cue(f,i%2?'lift':'row',.72-.052*i,.38-i*.11)
cue(frame('pullback'),'gather',.92,-.61,3165,.65)
cue(frame('logo')+7,'seat',.62)
marks.sort((a,b)=>a.f-b.f)

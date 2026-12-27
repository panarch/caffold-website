import { rate, tau, hz } from '../lib/studio.mjs'
import { marks, spf, restart } from './cues.mjs'
import { pair, write, ease, room } from './sound.mjs'

// One speed. A small revolving sound in the midrange, with a stable
// spectrum on both halves. Only dynamics, stereo image and length move.
const hop=rate*60/128/2
const windows=[
  [0,90,.75],[90,205,.94],[205,351,.99],
  [360,539,.68],[549,730,1],[743,833,.72],[840,1065,.84],
  [1074,1190,1],[1200,1457,.68],[1464,1630,.76],[1646,1760,.84],
  [1768,1912,.99],[1912,2003,.78],
  [restart,2274,.7],[2281,2467,.90],[2484,2620,.71],
  [2620,2730,.80],[2740,3068,1],[3068,3172,.88],[3172,3251,.62],
  [3268,3388,.44]
]
const fingers=[1,.46,.76,.64,.94,.58,.81,.50,.95,.56,.82,.49,.91,.57,.85,.6]
export const steps=[]
for(const [start,stop] of [[0,2040],[restart,3402]]) {
  for(let n=0;start*spf+n*hop<stop*spf;n++){
    const sample=start*spf+n*hop, f=sample/spf
    const w=windows.find(([a,b])=>f>=a&&f<b)
    if(!w) continue
    // Let the row entries provide their own eighths in the opening.
    if(f>=146&&f<=198) continue
    if([[418,430],[798,808],[954,965],[1258,1278],[1331,1342],[1420,1433],
        [1540,1555],[1612,1621],[1972,2003],[2158,2169],[2558,2567],
        [2921,2951],[3232,3251]].some(([a,b])=>f>=a&&f<b))continue
    const focus=marks.some(m=>Math.abs(m.f-f)<3.8 && m.end-m.f<=12)
    const focusLevel=focus?.18:1
    const amp=w[2]*focusLevel*fingers[n%16]*(1+.063*Math.sin(n*.61))
    steps.push({f,sample,amp,n})
  }
}
export function motion(){
  const out=pair()
  for(const {f,n,amp} of steps){
    const pan=.16*Math.sin(n*.39)
    const len=.168+.019*Math.sin(n*.43)
    write(out,f,len,.118*amp,pan,pan,t=>{
      const u=t/len
      const p=tau*(156*t+.55*(1-Math.exp(-44*t)))
      const core=.54*Math.sin(p)+.37*Math.sin(1.47*p+.3)+.22*Math.sin(1.85*p)
      const body=.17*Math.sin(2.14*p)+.10*Math.sin(2.7*p+.57)
      return ease(t/.024)*ease((1-u)/.75)*Math.exp(-u*1.54)*(core+body*Math.exp(-u*4))
    })
  }
  return out
}

// The board gesture is a short pair of voicings with a lift into the cut.
// A close view answers with one narrower chord, then leaves a gap.
const board=[50,57,64,66],up=[55,59,62,69],desk=[54,57,62],work=[52,57,62],link=[47,54,62,66]
const turns=[
 [0,board],[3.03,up],[7.10,board],[18.4,up],[28,link],
 [36,board],[48.8,work],[55.1,board],[59.2,up],
 [77.3,up],[87.57,desk],[91.4,up],[98.73,work],[102.867,board]
]
const rests=[
 [11.88,desk],[15.5,work],[24.78,desk],[30.3,link],[34.06,work],
 [39.96,desk],[43,desk],[46.77,[52,59,64]],[51.06,[55,59,64]],
 [63.94,work],[65.67,[55,59,64]],[71,desk],[74.90,work],
 [82.8,[52,59,64]],[86.3,desk],[94.16,up],[96.72,link],
 [108.9,desk],[111.60,up],[113.40,[50,57,62,66]]
]
function chord(bus,sec,notes,amp,len,rise,width,from=0){
  for (const [i,k] of notes.entries()){
    const p=width*[-.12,.4,-.68,.66][i]
    const w=tau*hz(k)
    write(bus,sec*30,len,amp*[.65,.78,.74,.53][i],p*(1-from),p,t=>{
      const a=w*t+.084*Math.sin(6*t+i)
      const key=.67*Math.sin(a)+.33*Math.sin(1.004*a)
      const edge=.29*Math.sin(2.001*a)+.074*Math.sin(3.007*a)
      return ease(t/rise)*ease((len-t)/(len-rise))*(key+edge*Math.exp(-5*t))*Math.exp(-1.85*Math.max(0,t-rise)/len)
    })
  }
}
export function music(){
  const bus=pair()
  for(const [s,notes] of turns){
    const wide=s>102
    if(s>0)chord(bus,s-.58,notes.slice(1),.026,.85,.51,.78,1)
    chord(bus,s+.036,notes,wide?.051:.037,wide?2.67:1.30,.073,1,.64)
    chord(bus,s+.741,notes.slice(1),.024,.61,.048,.91)
    if(s>15)chord(bus,s+1.92,notes,.020,.83,.052,.7)
  }
  for(const [s,notes] of rests){
    const logo=s>113
    chord(bus,s,notes,logo?.046:.024,logo?3.51:1.05,logo?.088:.041,logo?.77:.37)
  }
  for(const [s,notes] of [[1.84,board],[9.87,board],[13.94,desk],[21.41,up],[26.14,desk],
    [32.1,link],[38.95,board],[41.5,desk],[44.91,work],[53.28,work],[57.83,board],
    [62.5,up],[73.25,desk],[79.8,up],[84.46,desk],[90,desk],[100.4,work],[105.5,board]]){
    chord(bus,s,notes,.019,.68,.059,.6)
  }
  return room(bus,.128,.735)
}

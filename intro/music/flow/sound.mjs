import {rate,tau,ramp,hz} from '../lib/studio.mjs'
import {count,spf} from './cues.mjs'
export const ease=x=>.5-.5*Math.cos(Math.PI*ramp(x))
export const pair=()=>[new Float32Array(count),new Float32Array(count)]

// Interpolated positions are bounded to keep small sounds audible in mono.
export function write(out,f,len,level,pan,to,fn){
  const first=Math.round(f*spf)
  const size=Math.min(Math.round(len*rate),count-first)
  for(let i=0;i<size;i++){
    const u=i/size
    const p=pan+(to-pan)*ease(u)
    const x=level*fn(i/rate,u)*ease(i/38)*ease((size-i)/188)
    out[0][first+i]+=x*Math.sqrt(1-p)
    out[1][first+i]+=x*Math.sqrt(1+p)
  }
}

// Per-channel early reflections, followed by a small damped room.
// The direct sound never goes through feedback.
export function room(input,wet,feedback){
  const out=pair()
  const paths=[1193,1487,1907,2131,2467,2903,3251,3529].map(n=>new Float32Array(n))
  const cursor=new Uint32Array(8),high=new Float64Array(8),low=new Float64Array(8)
  for(let i=0;i<count;i++){
    let sum=0
    for(let k=0;k<8;k++){
      const x=paths[k][cursor[k]]
      low[k]+=.014*(x-low[k])
      high[k]+=.24*(x-low[k]-high[k])
      sum+=high[k]
    }
    for(let k=0;k<8;k++){
      const drive=input[k%2][i]*((k&2)?1:-1)
      paths[k][cursor[k]]=drive+feedback*(sum*.25-high[k])
      cursor[k]=(cursor[k]+1)%paths[k].length
    }
    out[0][i]=input[0][i]+wet*(high[0]-high[2]+high[5]-high[7])
    out[1][i]=input[1][i]+wet*(high[1]-high[3]+high[6]-high[4])
  }
  return out
}

// Match sustained pitches to the background at the point of contact.
// No subdivided hits. One smooth rise and one release per visual gesture.
export const harmony=[
  [0,57,64,66],[86,59,62,69],[209,57,64,66],[342,57,62,66],
  [442,57,62,64],[532,59,62,69],[716,57,62,64],[800,54,62,66],
  [942,57,62,64],[1058,57,64,66],[1183,57,62,66],[1334,59,64,66],
  [1450,57,62,64],[1540,55,59,64],[1636,57,64,66],[1750,59,62,69],
  [1898,55,59,64],[2130,57,62,66],[2230,57,62,64],[2299,59,62,69],
  [2464,59,64,66],[2576,57,62,66],[2709,59,62,69],[2849,54,62,66],
  [2951,57,62,64],[3069,57,64,66],[3230,57,62,66],[3330,59,62,69],
  [3401,57,62,66]
]
// Length, rise time, amplitude, simultaneous partials from the local chord.
// Entries with no length follow the duration of the screen movement.
const voices={
  print:  [.326,.032,.128,[0,.58,.42]],
  row:    [.172,.027,.115,[.24,.76,0]],
  key:    [.193,.027,.118,[.43,.57,0]],
  select: [.184,.028,.097,[0,1,0]],
  seat:   [.235,.027,.129,[.67,.33,0]],
  lift:   [.238,.038,.091,[0,.52,.48]],
  route:  [0,0,.043,[.47,.30,.23]],
  pan:    [0,0,.052,[0,.73,.27]],
  slide:  [0,0,.059,[.22,.78,0]],
  gather: [0,0,.068,[.34,.38,.28]]
}

export function actions(marks,dry=false){
  const bus=pair()
  for(const {f,kind,level,x,end,to} of marks){
    if(kind==='notify') continue
    const [duration,rise,volume,blend]=voices[kind]
    const len=duration || (end-f)/30
    const chord=harmony.findLast(c=>c[0]<=f)
    const target=kind==='gather'?0:(end>f?to:x)
    const attack=rise || len*.32
    const motion=({seat:.095,print:-.08,row:.075,key:.065,select:.058,lift:-.05})[kind]??.005
    const freqs=blend.map((_,i)=>tau*hz(chord[i+1]))
    write(bus,f,len,level*volume,x,target,(t,u)=>{
      const shape=ease(t/attack)*ease((len-t)/(len-attack))
      const v=t+motion*.078*(1-Math.exp(-t/.078))
      let s=0
      for(let i=0;i<3;i++){
        if(!blend[i]) continue
        const p=freqs[i]*v
        const tone=.86*Math.sin(p)+.14*Math.sin(p*1.0026)
        const color=duration ? .30 : .12
        s+=blend[i]*(tone+color*Math.sin(2*p)*Math.exp(-5*t))
      }
      return shape*s
    })
  }
  return dry ? bus : room(bus,.055,.56)
}

// A single two-note call. Rounded attacks, a natural decay and no sub bass.
export function notification(f){
  const out=pair()
  for(const [time,note,weight,decay] of [[0,69,.113,.158],[.166,74,.098,.226]]){
    write(out,f+time*30,.99-time,weight,0,0,(t,u)=>{
      const a=tau*hz(note)*t
      const core=.76*Math.sin(a)+.24*Math.sin(a*1.002)
      const partials=.28*Math.sin(2.002*a)*Math.exp(-6*t)+.095*Math.sin(3.01*a)*Math.exp(-18*t)
      return (core+partials)*ease(t/.013)*Math.exp(-t/decay)*ease((1-u)/.26)
    })
  }
  return out
}

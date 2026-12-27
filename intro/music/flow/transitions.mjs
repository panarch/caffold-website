import {tau,hz} from '../lib/studio.mjs'
import {pair,write,ease} from './sound.mjs'

// Hold the outside voices together so the change reads even in mono.
export function transitions(){
  const bus=pair()
  for(const [s,e,notes,g] of [
    [2.35,3.96,[59,62],.67],[10.96,12.22,[57,64],.64],
    [17.53,20.24,[59,62,69],1],[24.04,24.94,[57,64],.74],
    [35.08,37.71,[57,64,66],.98],[39.21,40.14,[57,62],.67],
    [48.17,49.41,[57,62],.78],[54.55,55.87,[57,66],.73],
    [58.41,60.85,[59,62,69],1],[75.98,79.04,[59,62,69],1],
    [82.09,83.22,[59,64],.72],[87.23,89.36,[57,62],.87],
    [90.61,92.73,[59,62,69],.93],[101.84,105.76,[57,64,66],1.05],
    [110.92,112.47,[59,62],.76]
  ]){
    const inward=e-s<1.35
    for(const [i,n] of notes.entries()){
      const left=[-.74,.78,.23][i], w=tau*hz(n)
      write(bus,30*s,e-s,g*[.040,.031,.024][i],inward?left:0,inward?0:left,(t,u)=>{
        const p=w*t+.23*Math.sin(4*t)
        const env=ease(u/.45)*ease((1-u)/.55)
        return env*(.8*Math.sin(p)+.2*Math.sin(p*1.004)+.18*Math.sin(2*p)*env)
      })
    }
  }
  return bus
}

import {mkdirSync,writeFileSync} from 'node:fs'
import {rate} from '../lib/studio.mjs'
import {integrated} from '../lib/meter.mjs'
import {music,motion,steps} from './motion.mjs'
import {marks,phone,quiet,restart,spf,count} from './cues.mjs'
import {actions,notification,ease,pair} from './sound.mjs'
const dir=new URL('./renders/',import.meta.url)
mkdirSync(dir,{recursive:true})
function save(name,channels) {
 const file=Buffer.alloc(44+count*4)
 file.write('RIFF')
 file.writeUInt32LE(file.length-8,4)
 file.write('WAVEfmt ',8)
 file.writeUInt32LE(16,16)
 file.writeUInt16LE(1,20)
 file.writeUInt16LE(2,22)
 file.writeUInt32LE(rate,24)
 file.writeUInt32LE(rate*4,28)
 file.writeUInt16LE(4,32)
 file.writeUInt16LE(16,34)
 file.write('data',36)
 file.writeUInt32LE(count*4,40)
 let peak=0
 for(let i=0;i<count;i++)for(let ch=0;ch<2;ch++){
   const v=channels[ch][i]
   if(!Number.isFinite(v)||Math.abs(v)>.87)throw Error(name+' amplitude '+v+' at '+i)
   peak=Math.max(peak,Math.abs(v))
   file.writeInt16LE(Math.round(v*32767),44+i*4+2*ch)
 }
 writeFileSync(new URL(name+'.wav',dir),file)
 console.log(name,integrated(channels).toFixed(2),'LUFS', (20*Math.log10(peak)).toFixed(2),'dBFS')
}
import {transitions} from './transitions.mjs'
const turn=transitions()
const bed=music(),line=motion(),fx=actions(marks),alert=notification(phone),mix=pair()
// Apply +9 dB once to the stereo sum before 16-bit conversion.
const masterGain=10**(9/20)
for(let i=0;i<count;i++){
  const f=i/spf
  const exit=ease((3509-f)/48)
  const flow=f<quiet?ease((quiet-f)/35):ease((f-restart)/7)
  for(let ch=0;ch<2;ch++){
    bed[ch][i]*=flow*exit*1.18
    line[ch][i]*=flow*exit
    fx[ch][i]*=(f>=quiet&&f<restart?0:1)*exit*1.69
    alert[ch][i]*=1.72
    mix[ch][i]=(bed[ch][i]+line[ch][i]+fx[ch][i]+alert[ch][i]+turn[ch][i])*masterGain
  }
}
save('flow',mix)
save('bed',bed)
save('motion',line)
save('transitions',turn)
save('actions',fx)
save('alert',alert)
writeFileSync(new URL('events.csv',dir),'frame,sample,seconds,action,end_frame,description\n'+
  marks.map(e=>[e.f,e.f*spf,(e.f/30).toFixed(3),e.kind,e.end,JSON.stringify(e.label)].join(',')).join('\n')+'\n')

writeFileSync(new URL('motion.csv',dir),'frame,sample,weight\n'+steps.map(e=>[e.f,e.sample,e.amp.toFixed(4)].join(',')).join('\n')+'\n')

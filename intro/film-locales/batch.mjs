// Run inside an isolated local fixture server per language. Only capture requested groups.
import {spawn} from 'node:child_process'
import {mkdirSync,openSync,closeSync} from 'node:fs'
import {locales} from './strings.mjs'
import {root} from './mode.mjs'
const [want='all',...groups]=process.argv.slice(2)
const queue=want==='all'?locales.slice():want.split(',')
if(!queue.every(l=>locales.includes(l)))throw Error(want)
const logDir=new URL(root+'logs/',import.meta.url)
mkdirSync(logDir,{recursive:true})
async function worker(){
 while(queue.length){
   const lang=queue.shift()
   const name=lang+'-'+(groups[0]||'all')+'.log'
   const log=openSync(new URL(name,logDir),'w')
   const job=spawn(process.execPath,['capture.mjs',...groups],{cwd:import.meta.dirname,stdio:['ignore',log,log],env:{...process.env,FILM_LANG:lang}})
   const ok=await new Promise(resolve=>job.on('exit',code=>resolve(code===0)))
   closeSync(log)
   console.log(name,ok?'done':'failed')
   if(!ok)process.exitCode=1
 }
}
await Promise.all(Array.from({length:Math.min(queue.length,Number(process.env.JOBS||2))},worker))

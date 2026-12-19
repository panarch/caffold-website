import {displayLanguages} from "../src/locales.ts"
export const locale=process.argv.find(x=>x.startsWith('--locale='))?.slice(9)??'en'
if(!Object.hasOwn(displayLanguages,locale)) throw Error("Unsupported product locale "+locale)
const pack=locale==="en"?{}:(await import("./samples/"+locale+".mjs")).default
export function tr(text){
 if(locale==='en'||['CLI','vite','0.36.0'].includes(text))return text
 const paths=[]
 const key=text.replace(/\]\((\/[^)]+)\)/g,(_,path)=>']({'+(paths.push(path)-1)+'})')
 const result=pack[key]
 if(!result)throw Error('Missing '+locale+' fixture: '+key)
 if(paths.some((_,index)=>!result.includes('{'+index+'}')))throw Error('Missing link in '+key)
 return result.replace(/\{(\d+)\}/g,(_,index)=>paths[index])
}

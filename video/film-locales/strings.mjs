import {readFileSync} from 'node:fs'
import {displayLanguages} from '../../site/src/locales.ts'
export const languages=displayLanguages
export const locales=Object.keys(languages)
export const rtl=lang=>lang==='ar'
export const rows={}
for(const file of ['story','board','player']){
 const csv=readFileSync(new URL(file+'.txt',import.meta.url),'utf8')
 for(const line of csv.trim().split('\n')){
   if(!line||line.startsWith('#'))continue
   const parts=line.split('|')
   if(parts.length!==locales.length||parts.some(x=>!x)||Object.hasOwn(rows,parts[0]))throw Error(file+': '+parts.length+' '+line)
   rows[parts[0]]=Object.fromEntries(locales.map((l,i)=>[l,parts[i]]))
 }
}
export function dictionary(lang){
 if(!locales.includes(lang))throw Error(lang)
 return Object.fromEntries(Object.entries(rows).map(([key,text])=>[key,text[lang]]))
}
// Only bot display names carry an icon. A Task may have the same title.
const botIcons={
 'Caffold PM':'📋','Build watch':'🚦','Docs editor':'📝',
 'Translation desk':'🌐','Orchard OSS':'🍎','Swim log':'🏊',
}
export function botNames(lang){
 return Object.fromEntries(Object.entries(botIcons).map(([key,icon])=>[key,icon+' '+rows[key][lang]]))
}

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
export const teams=[
  ['Caffold',{'Caffold PM':'📋','Build watch':'🚦','Mobile QA':'📱','Docs editor':'📝','Translation desk':'🌐','Film director':'🎬'}],
  ['Orchard OSS',{'Orchard PM':'🍎','Release watch':'📦'}],
  ['Personal',{'Swim log':'🏊','Travel planner':'✈️'}],
]
export function botNames(lang){
 return Object.fromEntries(teams.flatMap(([,members])=>Object.entries(members))
   .map(([key,icon])=>[key,icon+' '+rows[key][lang]]))
}

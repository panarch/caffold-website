import {frameData as raw,lanes,states} from '../fixtures/board.mjs'
import {dictionary,rtl} from './strings.mjs'
export {lanes,states}
export const lang=process.env.FILM_LANG
export const dict=dictionary(lang)
if(lang==='en')dict.introCopy='Give each agent a task, share your notes and follow the work from your desk or your phone. When a decision comes up, your team knows where to find you.'
const sameMeaning={
  'Inspect shaping':'Compare glyphs','Inspect layout':'Verify the layout','Read release checks':'Release checklist',
  'Track updates':'Release notes','Compare the first fold':'Test the first screen','Review the examples':'Open the example',
  'Check wrapping':'Check line breaks','Verify downloads':'Check downloads','Tomorrow morning':'Next morning',
  'The weekly run':'Weekly check','macOS audit':'Install on macOS'
}
const display=new Intl.DisplayNames([lang],{type:'language'})
for(const [code,name] of Object.entries({fr:'French',pt:'Portuguese',es:'Spanish',it:'Italian',ar:'Arabic',ja:'Japanese',de:'German','zh-Hant':'Traditional Chinese'}))dict[name]=display.of(code)
dict['Linux smoke test']='Linux · '+dict.Checks
export function tr(s){
  const prefix=s.match(/^\d\d +/)?.[0]??''
  const key=s.slice(prefix.length)
  return prefix+(dict[sameMeaning[key]??key]??key)
}
export function frameData(step){
  // Use the board titles directly in English for either theme.
  if(lang==='en')return raw(step)
  const {graph:g,schedules}=raw(step,rtl(lang))
  for(const set of [g.boxes,g.lists,g.labels,schedules]) for(const row of set)row.name=tr(row.name)
  for(const row of [...g.tasks,...g.issues])row.title=tr(row.title)
  return {graph:g,schedules}
}

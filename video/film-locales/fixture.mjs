import assert from 'node:assert/strict'
import {frameData as raw,id,lanes,states} from '../fixtures/board.mjs'
import {botNames,dictionary,rtl,teams} from './strings.mjs'
export {id,lanes,states}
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
// The workspaces, Bot conversations and board all refer to the same cast.
const names=botNames(lang)
export const spaces=teams.map(([name,members],index)=>({
  workspaceId:id(800+index),name:tr(name),members:Object.keys(members)
}))
const {workspaceId}=spaces[0]
export const roster=Object.fromEntries(Object.keys(names).map((key,index)=>[key,{
  botId:id(index),taskId:id(100+index),title:names[key],
  workspaceId:spaces.find(s=>s.members.includes(key)).workspaceId
}]))
// Keep individual CLI checks compact. Show the owner at both ends of the fan.
const owners={
  7120:'Build watch',7122:'Build watch',1002:'Caffold PM',1044:'Caffold PM',
  1097:'Translation desk',1035:'Mobile QA',1034:'Film director',1030:'Film director',
  7135:'Docs editor',1054:'Film director',1057:'Caffold PM',1069:'Caffold PM',
  1072:'Mobile QA',1063:'Build watch',
}
// Index by schedule ID so that removing the launch run leaves the next
// morning's check with its own time. The film's clock is Monday, in UTC.
const runs={
  6000:['Build watch','11:05'],6001:['Build watch','11:10'],
  6002:['Build watch','11:15'],6003:['Build watch','12:15'],6004:['Build watch','09:00',1],
  6006:['Build watch','10:20'],6011:['Translation desk','11:00'],
  6012:['Docs editor','11:40'],6013:['Docs editor','09:15',1],
  6026:['Mobile QA','10:45'],6027:['Mobile QA','10:50'],
  6034:['Docs editor','10:30'],6035:['Docs editor','11:20'],
  6042:['Build watch','11:30'],6043:['Build watch','08:00',1],
  6044:['Film director','11:31'],6045:['Docs editor','11:32'],
  6046:['Build watch','12:00'],6047:['Docs editor','11:45'],6048:['Translation desk','11:50'],
}
function assignRuns(schedules){
  for(const s of schedules){
    const [owner,time,tomorrow]=runs[Number(s.scheduleId.slice(-4))]
    const startLocal=(tomorrow?'2026-12-22T':'2026-12-21T')+time
    const {botId,title,workspaceId:space}=roster[owner]
    assert.equal(space,workspaceId)
    Object.assign(s,{botId,botName:title,startLocal,timeZone:'UTC',nextRunAt:startLocal+'Z'})
    if(s.scheduleId===id(6006)){
      s.recurrence={frequency:'weekly',interval:1,weekStart:'MO',weekdays:[{day:'MO'}],times:[time]}
      s.nextRunAt='2026-12-28T'+time+'Z'
    }
  }
}
export function frameData(step){
  const {graph:g,schedules}=raw(step,rtl(lang))
  delete g.botId
  g.workspaceId=workspaceId
  for(const row of [...g.boxes,...g.lists,...g.issues]){
    row.path=row.path.replace(/^\/bots\/[^/]+\//,'/workspaces/'+workspaceId+'/')
  }
  for(const i of g.issues){
    const owner=roster[owners[Number(i.issueId.slice(-4))]]
    if(owner)assert.equal(owner.workspaceId,workspaceId)
    i.botId=owner?.botId??null
  }
  assignRuns(schedules)
  if(lang!=='en'){
    for(const set of [g.boxes,g.lists,g.labels,schedules]) for(const row of set)row.name=tr(row.name)
    for(const row of [...g.tasks,...g.issues])row.title=tr(row.title)
  }
  return {graph:g,schedules}
}

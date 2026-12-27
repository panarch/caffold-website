// Fictional project, no saved Caffold account, board export or live events.
import { copy as walkCopy } from '../src/walk.locale.ts'
import { copy as contentCopy } from '../src/content.locale.ts'
import { copy as localeCopy } from './fixtures.locale.ts'
import {tr} from './sample.mjs'

export const key = n => '019b0c2e-7d41-7a3e-9f20-' + (100000000000 + n)
export const title = tr(localeCopy.chooseLayout)
export const check = tr(localeCopy.checkPlayback)
export const option = tr(contentCopy.pmReply)
export const weekly = tr(localeCopy.codexCheck)
export const schedule = {
  scheduleId:key(81),issueId:key(4),name:tr(localeCopy.mondayCodex),timeZone:'Asia/Seoul',
  startLocal:'2026-12-21T09:00',nextRunAt:'2026-12-21T00:00:00Z',
  recurrence:{frequency:'weekly',interval:1,weekStart:'MO',weekdays:[{day:'MO'}],times:['09:00']},
  prompt:tr(localeCopy.schedulePrompt)
}
export function boardData(workspaceId,tasks,phase,pmId,reviewerId){
  const base='/workspaces/'+workspaceId+'/board'
  const labels=[
    tr(localeCopy.needsDecision),tr(localeCopy.waiting),tr(localeCopy.done),tr(localeCopy.scheduled),
    tr(localeCopy.design),tr(localeCopy.mobile),phase==='share'?tr(contentCopy.development):'CLI',tr(localeCopy.inProgress),
    tr(localeCopy.inReview),tr(localeCopy.translation),tr(localeCopy.menu),
  ].map((name,i)=>({
    name,labelId:key(20+i),color:['amber','gray','green','sky','violet','blue','indigo','sky','amber','violet','green'][i],
    sectionId:i<4||i===7||i===8?'status':'area',position:i<4?i:i-4
  }))
  const labelSections=[tr(localeCopy.status),tr(localeCopy.area)].map((name,i)=>({name,position:i,sectionId:i?'area':'status'}))
  const issues=[], edges=[], boxes=[], lists=[]
  const add=(n,title,tag,area,fields={})=>issues.push({issueId:key(n),title,botId:null,taskId:null,
    labelIds:[labels[tag].labelId,labels[area].labelId],boxId:null,listId:null,listPosition:null,
    closedAt:null,path:base+'?issue='+key(n),column:null,row:null,...fields})
  const link=(a,b)=>edges.push({sourceNodeId:key(a),targetNodeId:key(b),labelId:null})
  const done=phase.endsWith('-done')
  const group=(name,color='blue')=>boxes.push({boxId:key(35),name,color})
  const card=(n,name,status,area,column,row,task)=>add(n,name,status,area,
    {column,row,boxId:key(35),taskId:task?.taskId??null})
  if(phase==='share'){
    const listId=key(50)
    lists.push({listId,name:tr(localeCopy.reviewDesigns),color:'amber',row:0,column:0,rowSpan:2,
      position:0,joinLeft:false,path:base+'?list='+listId})
    add(1,tr(localeCopy.layoutVote),0,5,{listId,listPosition:0,taskId:tasks[0].taskId})
    add(5,tr(localeCopy.reviewTablet),7,5,{listId,listPosition:1})
    add(2,tr(localeCopy.videoPosition),1,4,{listId,listPosition:2})
    group(tr(localeCopy.prepareDesigns),'green')
    card(3,tr(localeCopy.writeBrief),2,4,-1,0)
    card(8,tr(localeCopy.draftLayouts),2,5,-1,1)
    const build=key(36)
    boxes.push({boxId:build,name:tr(localeCopy.buildAndTest),color:'blue'})
    add(6,tr(localeCopy.buildLayout),1,6,{column:1,row:0,boxId:build})
    add(7,tr(localeCopy.testVideo),1,5,{column:1,row:1,boxId:build})
    // Neighbors beyond the crop keep the incoming and outgoing wires visible.
    add(9,tr(localeCopy.homepageLayout),2,4,{column:-2,row:0})
    add(4,check,1,5,{column:2,row:1})
    link(9,3)
    link(9,8)
    link(3,50)
    link(8,50)
    link(50,6)
    link(6,7)
    link(7,4)
  }else if(phase==='walk'){
    group(tr(walkCopy.event),'indigo')
    add(1,tr(walkCopy.fix),2,6,{column:0,row:0,boxId:key(35),labelIds:[labels[2].labelId]})
    add(2,tr(walkCopy.reconnect),7,6,{column:1,row:0,boxId:key(35),labelIds:[labels[7].labelId],botId:reviewerId})
    link(1,2)
  }else if(phase.startsWith('parallel')){
    group(tr(localeCopy.parallelBox))
    card(9,tr(localeCopy.implementLayout),done?8:7,4,0,0,tasks[0])
    card(8,tr(localeCopy.translateInstall),done?8:7,9,1,0,tasks[1])
  }else if(phase.startsWith('mobile')){
    group(tr(localeCopy.playbackBox),'violet')
    card(1,title,2,4,0,0,tasks[0])
    card(2,check,done?2:7,5,1,0)
    card(5,tr(localeCopy.reviewTablet),done?0:1,5,1,1)
  }else if(phase==='weekly-map'){
    group(tr(localeCopy.weeklyBox))
    const checks=[
      weekly,tr(localeCopy.claudeCheck),tr(localeCopy.grokCheck),
      tr(localeCopy.antigravityCheck),tr(localeCopy.copilotCheck),tr(localeCopy.museCheck),
    ]
    checks.forEach((name,i)=>card(i?60+i:4,name,i?1:3,6,i%3,Math.floor(i/3)))
  }else if(phase.startsWith('gathering')){
    group(tr(localeCopy.saturdayLunch),'green')
    card(1,tr(localeCopy.confirmGuests),done?2:7,10,0,0)
    card(2,tr(localeCopy.prepareShopping),done?2:1,10,1,0)
    card(3,tr(localeCopy.buySandwiches),done?0:1,10,1,1)
  }else if(phase==='weekly') {
    add(4,weekly,3,6,{row:0,column:0})
  } else if(phase==='map'){
    boxes.push({boxId:key(33),name:tr(localeCopy.homepage),color:'blue'})
    add(1,title,0,4,{column:0,row:0,boxId:key(33)})
    add(2,check,1,5,{column:1,row:0,boxId:key(33)})
    link(1,2)
  } else {
    const after=phase==='after'
    for(const [i,name] of [tr(localeCopy.inReview),tr(localeCopy.shipped)].entries()){
      lists.push({listId:key(50+i),name,color:i?'green':'amber',row:0,column:i,rowSpan:2,
        position:i,joinLeft:i===1,path:base+'?list='+key(50+i)})
    }
    add(1,title,after?2:0,4,{listId:key(after?51:50),listPosition:0,taskId:tasks[0].taskId})
    add(2,check,after?2:1,5,{listId:key(after?51:50),listPosition:1})
    add(3,tr(localeCopy.writeBrief),2,4,{listId:key(51),listPosition:after?2:0})
    add(5,tr(localeCopy.reviewTablet),after?0:1,5,{listId:key(50),listPosition:after?0:2})
    boxes.push({boxId:key(34),name:tr(localeCopy.player),color:'blue'})
    add(6,tr(localeCopy.preparePoster),2,4,{row:0,column:2,boxId:key(34)})
    add(7,tr(localeCopy.verifyContrast),1,5,{row:1,column:2,boxId:key(34)})
    link(6,7)
  }
  if(['review','after','map','mobile','mobile-done'].includes(phase)){
    issues.find(i=>i.issueId===key(1)).botId=pmId
    issues.find(i=>i.issueId===key(2)).botId=reviewerId
  }
  return {workspaceId,labels,labelSections,lists,boxes,issues,edges,tasks}
}

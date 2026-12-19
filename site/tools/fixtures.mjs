// Fictional project, no saved Caffold account, board export or live events.
export const key = n => '019b0c2e-7d41-7a3e-9f20-' + (100000000000 + n)
export const title = 'Choose a mobile layout'
export const check = 'Check playback at 390 px'
export const option = 'B, please. Put the intro below the video. Check playback at 390 px.'
export const weekly = 'Codex CLI check'
export const schedule = {
  scheduleId:key(81),issueId:key(4),name:'Monday · Codex CLI',timeZone:'Asia/Seoul',
  startLocal:'2026-12-21T09:00',nextRunAt:'2026-12-21T00:00:00Z',
  recurrence:{frequency:'weekly',interval:1,weekStart:'MO',weekdays:[{day:'MO'}],times:['09:00']},
  prompt:'Compare stable releases with the previous note. Notify only on integration impact.'
}
export function boardData(botId,tasks,phase){
  const base='/bots/'+botId+'/board'
  const labels=['Needs decision','Waiting','Done','Scheduled','Design','Mobile','CLI','In progress','In review','Translation','Menu'].map((name,i)=>({
    name,labelId:key(20+i),color:['amber','gray','green','sky','violet','blue','indigo','sky','amber','violet','green'][i],
    sectionId:i<4||i===7||i===8?'status':'area',position:i<4?i:i-4
  }))
  const labelSections=['Status','Area'].map((name,i)=>({name,position:i,sectionId:i?'area':'status'}))
  const issues=[], edges=[], boxes=[], lists=[]
  const add=(n,title,tag,area,fields={})=>issues.push({issueId:key(n),title,taskId:null,
    labelIds:[labels[tag].labelId,labels[area].labelId],boxId:null,listId:null,listPosition:null,
    closedAt:null,path:base+'?issue='+key(n),column:null,row:null,...fields})
  const link=(a,b)=>edges.push({sourceIssueId:key(a),targetIssueId:key(b),labelId:null})
  const done=phase.endsWith('-done')
  const group=(name,color='blue')=>boxes.push({boxId:key(35),name,color})
  const card=(n,name,status,area,column,row,task)=>add(n,name,status,area,
    {column,row,boxId:key(35),taskId:task?.taskId??null})
  if(phase.startsWith('parallel')){
    group('Homepage · Parallel changes')
    card(9,'Implement layout B',done?8:7,4,0,0,tasks[0])
    card(8,'Translate install button',done?8:7,9,1,0,tasks[1])
  }else if(phase.startsWith('mobile')){
    group('Homepage · Playback review','violet')
    card(1,title,2,4,0,0,tasks[0])
    card(2,check,done?2:7,5,1,0)
    card(5,'Review tablet layout',done?0:1,5,1,1)
  }else if(phase==='weekly-map'){
    group('Weekly · Agent updates')
    ;[weekly,'Claude Code check','Grok check','Antigravity check','Copilot check','Muse Code check']
      .forEach((name,i)=>card(i?60+i:4,name,i?1:3,6,i%3,Math.floor(i/3)))
  }else if(phase.startsWith('gathering')){
    group('Saturday lunch','green')
    card(1,'Confirm guests and diet',done?2:7,10,0,0)
    card(2,'Prepare shopping list',done?2:1,10,1,0)
    card(3,'Buy sandwiches',done?0:1,10,1,1)
  }else if(phase==='weekly') {
    add(4,weekly,3,6,{row:0,column:0})
  } else if(phase==='map'){
    boxes.push({boxId:key(33),name:'Homepage',color:'blue'})
    add(1,title,0,4,{column:0,row:0,boxId:key(33)})
    add(2,check,1,5,{column:1,row:0,boxId:key(33)})
    link(1,2)
  } else {
    const after=phase==='after'
    for(const [i,name] of ['In review','Shipped'].entries()){
      lists.push({listId:key(50+i),name,color:i?'green':'amber',row:0,column:i,rowSpan:2,
        position:i,joinLeft:i===1,path:base+'?list='+key(50+i)})
    }
    add(1,title,after?2:0,4,{listId:key(after?51:50),listPosition:0,taskId:tasks[0].taskId})
    add(2,check,after?2:1,5,{listId:key(after?51:50),listPosition:1})
    add(3,'Write the brief',2,4,{listId:key(51),listPosition:after?2:0})
    add(5,'Review tablet layout',after?0:1,5,{listId:key(50),listPosition:after?0:2})
    boxes.push({boxId:key(34),name:'Player',color:'blue'})
    add(6,'Prepare poster',2,4,{row:0,column:2,boxId:key(34)})
    add(7,'Verify contrast',1,5,{row:1,column:2,boxId:key(34)})
    link(6,7)
  }
  return {botId,labels,labelSections,lists,boxes,issues,edges,tasks}
}

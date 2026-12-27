// Only the sanctioned synthetic D graph is read. No Bot or schedule mutations.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {graph:source,schedules}=JSON.parse(await readFile(new URL('../fixtures/scene.json',import.meta.url),'utf8'))
export const id=n=>'019b0c2e-7d41-7a3e-9f20-'+(100000000000+n)
const issueId=n=>source.issues.find(i=>num(i)===n).issueId
const num=i=>+i.issueId.slice(-4)
export const lanes=[
 [1057,1054,1049,1051,1053,1050,1052,1055],
 [1058,1059,1060,1061,1062],
 [1063,1064,1065,1066,1067,1068],
 [2142,2143,2144,2145,2146,2147],
 [2156,2157,2158,2159],[2160,2161,2162,2163]
]
// Each box owns [issue, column, row] cells and can itself have a parent.
const boxId=n=>id(8000+n)
const fan=['Codex CLI · app-server','Claude Code','Grok','Antigravity','GitHub Copilot','Muse Code','Jev']
const checks=['Check the protocol','Test tool calls','Compare releases','Check permissions','Test the CLI','Verify streaming','Test approval model']
const zones=[
 // The nested group packs its own rows. Start below Homepage so the middle
 // check stays level with Weekly check and Review findings on the main grid.
 ['Agent checks',2,fan.map((_,j)=>[2149+j,2,4+j]),null,'indigo'],
 ['Homepage',7,[[1002,3,2],[1044,4,2],[1097,5,1],[1045,5,2],[1035,5,3],[1043,4,3]]],
 ['Design',1,[[1017,6,1],[1018,7,1],[1011,8,1]]],
 ['Mobile layouts',6,[[1034,6,3],[1039,7,3],[1047,8,3],[1037,6,2],[1038,7,2]]],
 ['Film studio',0,[]],
 ['Intro film',3,[[1021,10,1],[1022,11,1],[1023,12,1],[1024,13,1],[1025,13,2],[1026,12,2],[1027,11,2],[1028,10,2]],0],
 ['Post-production',4,[[1030,10,3],[1031,11,3],[7130,12,3],[7127,13,3]],0],
 ['Preflight',10,[[7137,4,5],[7140,5,5],[7131,6,5]]],
 ['Release',8,[[1069,10,5],[1071,11,5],[1070,10,6],[1073,11,6]]],
 ['Live checks',9,[[1072,12,5],[1076,13,5],[1077,12,6],[1074,13,6],[1078,12,7]]],
 ['Delivery',13,[[7116,14,5],[7117,15,5],[7132,14,6],[7119,15,6]]],
 ['User guide',11,[[1085,4,7],[1086,5,7],[1087,6,7],[1088,4,8],[1089,5,8],[1090,6,8],[1091,5,9]]],
 ['Device lab',15,[[1106,10,9],[1107,11,9],[1108,12,9],[1109,10,10],[1110,11,10]]],
 ['Playback',16,[[1114,13,8],[1115,14,8],[1116,14,9]]],
 ['Localization',12,[[7129,5,10]]],
 ['Type & direction',14,[[1100,8,10],[1101,9,10],[1103,8,11],[1104,9,11]],12],
]
const free=[[7120,1,6],[7122,3,6],
 [1016,8,0],[1013,7,0],[7139,8,4],[7135,9,4],[1020,7,4],
 [1093,4,10],[1094,4,11],[1095,4,12],[1081,13,10],[1082,14,10],[1084,15,10]]
const chains=[
 ...fan.map((_,i)=>[7120,2149+i,7122]),
 [1002,1044,1097],[1044,1045,1035],[1044,1043],[1013,1016],[1017,1018,1011],
 [1037,1038],[1034,1039,1047],[1037,1034],[1038,1039],
 [1021,1022,1023,1024,1025,1026,1027,1028],
 [1069,1071,1072,1076],[1070,1073],[1072,1077,1078],[1076,1074],
 [1085,1086,1087],[1088,1089,1090],[1086,1089,1091],[1106,1107,1108],[1106,1109,1110],
 [1114,1115,1116],[1100,1101],[1103,1104],[1093,1094,1095],[1081,1082,1084],[7116,7132],[7117,7119]]
// Name, context label, linked Task, then an ordered set of real label variants.
// A star captures the corresponding Task in its running state.
const roles={
 7120:['Weekly check','Agents','Run weekly checks','Scheduled','In progress','Pass'],
 7122:['Review findings','Reports','Summarize results','Waiting','In progress','1 to review','Reported'],
 ...Object.fromEntries(fan.map((name,j)=>[2149+j,[name,j===6?'Approval':'CLI',checks[j],'Queued','In progress',j===6?'Review':'Pass']])),
 1002:['Write the brief','Website','Website requirements','Ready'],
 1044:['Build the homepage','Website','Homepage layout','In progress','Preview','In progress','Ready'],
 1097:['Translate homepage','Languages','Translate the homepage','In progress','Ready'],
 1045:['Set breakpoints','Website','Match all sizes','In progress','Ready'],
 1043:['Prepare assets','Website','Assemble the hero','In progress','Ready'],
 1035:['Check 390 px','Checks','Mobile QA report','In progress','Review','Pass'],
 1034:['Design A and B','Design','Homepage layout options','In progress','Ready'],
 1039:['Review both layouts','Design','Compare the previews','Design','In progress','Ready'],
 1047:['Check the foldable','Design','Try two screens','In progress','Ready'],
 1020:['Publish styles','Design','Prepare the theme','In progress','Ready'],
 7139:['Social preview','Design','Choose a cover image','In progress','Ready'],
 7135:['Write release notes','Docs','Prepare the changelog','In progress','Ready'],
 1021:['Outline the story','Film','Storyboard the film','Ready'],
 1025:['Frame the phone','Film','Phone to tablet','Ready'],
 1030:['Align the cut','Film','Review timing','In progress','Ready'],
 1031:['Encode the film','Film','Prepare the film','In progress','Ready'],
 7132:['Check the download links','Release','Check downloads','Ready','In progress'],
 1057:['Choose a mobile layout','Design','Homepage layout','In progress','Needs decision','In progress','Ready','Live'],
 1054:['Video captions','Film','Review the captions','Review*','Ready','Live'],
 1049:['Guide to worktrees','Docs','Review the walkthrough','In progress','Ready'],
 1051:['Japanese examples','Languages','Check terminology','In progress','Ready'],
 1053:['FAQ for self-hosting','Docs','Read the answers','Review','In progress'],
 1050:['Record the next guide','Film','Choose a scene','In progress'],
 1052:['Review the shortcuts','Access','Review key hints','Ready'],
 1055:['Showcase clips','Film','Pick a thumbnail','Review'],
 1058:['Keyboard shortcuts','Access','Check shortcuts','Live'],
 1059:['Getting started','Docs','Write the guide','Live'],
 1060:['Install guides','Docs','Verify both paths','Live'],
 1061:['Tablet preview','Checks','Try landscape','Live'],
 1062:['Starter project','Website','Open the example','Live'],
 1063:['Homepage uptime','Website','Check production','Watching','In progress','In progress','Pass'],
 1064:['Video delivery','Film','Check edge cache','Watching','In progress'],
 1065:['Install links','Docs','Check downloads','Watching','In progress'],
 1066:['Agent versions','Agents','Compare releases','Watching*'],
 1067:['Guide links','Docs','Scan pages','Watching'],
 1068:['Missing strings','Languages','Review strings','Watching*','Pass'],
 1069:['Approve the preview','Release','Review the preview','Review*','Approved'],
 1070:['Stage the release','Release','Stage the build','In progress','Ready'],
 1071:['Publish caffold.dev','Release','Deploy the site','Ready','In progress','Live'],
 1072:['Check the live site','Checks','Verify the homepage','Checks','In progress','Pass'],
 1073:['Build locale pages','Languages','Render 12 locales','In progress','Ready'],
 1074:['Stage assets','Film','Publish the poster','Ready','In progress'],
 1076:['Probe the CDN','CDN','Check the cache','Checks','In progress','Pass'],
 1077:['Run link checks','Docs','Scan the links','Checks','In progress','Pass'],
 1078:['Check redirects','Routes','Verify redirects','Checks','In progress'],
 1109:['Check widths','390 px','Verify the layout','In progress','Pass'],
 7137:['Compare devices','Checks','Try the phone layout','In progress','Pass'],
 7140:['Test the shortcuts','Keys','Verify key hints','In progress','Pass'],
 7131:['Desktop preview','Website','Test the first screen','In progress','Ready'],
}
const placed=new Map()
for(const [,box,group] of [...zones,['',null,free]])for(const [n,x,y] of group)placed.set(n,{column:x,row:y,boxId:box==null?null:boxId(box),listId:null,listPosition:null})
const ids=new Set([...placed.keys(),...lanes.flat()])
const pulses=[7116,7119,1107,1086,1094,1100,1103,1116,1081,1022,1026,1027,1017,1018,1037,7130,7127,1090,1109,1110,1047,1084]
export const states=Object.fromEntries([...ids].map(n=>[n,roles[n]?.slice(3)??(pulses.includes(n)?n%2?['In progress','Ready']:['Ready','In progress']:[])]))
// Reflect occupied grid cells, leaving IDs, edges and list contents in story order.
// Caffold fits boxes to their members. A join belongs to the right-hand list,
// so each original right neighbor passes its join to the reflected list.
function mirrorColumns({issues,lists}){
 const cells=[...issues.filter(i=>i.column!=null),...lists]
 const columns=cells.map(i=>i.column)
 const sum=Math.min(...columns)+Math.max(...columns)
 const joins=lists.filter(i=>i.joinLeft)
 for(const list of lists){
   list.joinLeft=joins.some(right=>right.row===list.row&&right.rowSpan===list.rowSpan&&right.column===list.column+1)
 }
 for(const cell of cells)cell.column=sum-cell.column
}
export function frameData(step=0,rtl=false){
 const g=structuredClone(source)
 const label=(name,color='blue')=>{
   if(!g.labels.some(l=>l.name===name))g.labels.push({...g.labels[0],name,color,labelId:id(600+g.labels.length),position:g.labels.length})
   return g.labels.find(l=>l.name===name).labelId
 }
 for(const [s,c] of Object.entries({'Needs decision':'amber',Queued:'gray',CLI:'indigo',Approval:'violet','1 to review':'amber',Reported:'green',Scheduled:'sky',Waiting:'gray'}))label(s,c)
 g.issues=g.issues.filter(i=>ids.has(num(i)))
 assert.equal(g.issues.length,ids.size)
 g.boxes=zones.map(([name,j,,parent,color=g.boxes[j].color])=>({...g.boxes[j],name,color,parentBoxId:parent==null?null:boxId(parent)}))
 g.lists=[...g.lists.slice(0,4),...g.lists.slice(5,7)]
 g.lists[3].name='Shot list'
 for(const [j,x,y,len,parent] of [[3,9,1,3,0],[4,6,10,2,12],[5,7,10,2,12]])
   Object.assign(g.lists[j],{column:x,row:y,rowSpan:len,joinLeft:j===5,parentBoxId:boxId(parent)})
 g.edges=chains.flatMap(arr=>arr.slice(1).map((to,j)=>({sourceNodeId:issueId(arr[j]),targetNodeId:issueId(to)})))
 // Preserve the first 14 wires for the animated weekly checks. The product
 // routes the remaining handoffs between cards, lists and sibling boxes.
 const [review,,,shots,translation,qa]=g.lists
 for(const [sourceNodeId,targetNodeId] of [
   [boxId(1),boxId(6)],
   [shots.listId,boxId(3)], [boxId(3),boxId(4)],
   [boxId(10),review.listId], [boxId(9),boxId(13)],
   [issueId(7129),translation.listId], [qa.listId,boxId(14)]
 ])g.edges.push({sourceNodeId,targetNodeId})
 const order=structuredClone(lanes)
 if(step>=2)order[1].unshift(...order[0].splice(1,1))
 if(step>=3)order[1].unshift(order[0].shift())
 for(const i of g.issues){
   const n=num(i)
   if(placed.has(n)){
     Object.assign(i,placed.get(n))
   }else{
     const j=order.findIndex(a=>a.includes(n))
     Object.assign(i,{listId:g.lists[j].listId,listPosition:order[j].indexOf(n),boxId:null,row:null,column:null})
   }
   if(n>=2142&&n<=2147)i.title=['01   The weekly run','02   A message arrives','03   Parallel work','04   Keyboard hints','05   Phone to tablet','06   The full board'][n-2142]
   if(n===2145)g.tasks.find(t=>t.taskId===i.taskId).title='Check shortcuts'
   const st=states[n]
   if(!st.length)continue
   const status=st[Math.min(step,st.length-1)]
   const [title,area,task]=roles[n]??[i.title,null,null]
   i.title=title
   if(n===1044)i.taskId=id(2057)
   if(n===1057)i.taskId=id(2057)
   if(!i.taskId)i.taskId=id(30000+n)
   i.labelIds=[label(status.replace('*','')),...area?[label(n===1057&&step>=2?'Choice B':area)]:i.labelIds.slice(1,2)]
   let t=g.tasks.find(t=>t.taskId===i.taskId)
   if(!t){t={...g.tasks[0],taskId:i.taskId,title:i.title};g.tasks.push(t)}
   if(task)t.title=task
   t.threadStatus={type:status.includes('*')||status==='In progress'?'active':'idle'}
   t.unseen=false
 }
 if(rtl)mirrorColumns(g)
 checkBoard(g)
 g.tasks=g.tasks.filter(t=>g.issues.some(i=>i.taskId===t.taskId))
 const shown=schedules.filter(s=>[1047,7116,7117,7132,7129,1091,1112,1063,1064,1065,1066,1067,1068].includes(num(s))&&ids.has(num(s))&&!(step>=2&&s.name==='Launch check')).map(s=>({...s}))
 shown.push({...schedules.find(s=>s.issueId===id(7120)),name:'Every Monday',prompt:'Check all six CLIs and the approval model.'})
 return {graph:g,schedules:shown}
}

// The local snapshot bypasses server validation. Reserve the full height of
// each list, even when it has only a few visible items.
function checkBoard({issues,lists,boxes,edges}){
 const cells=new Map(),parents=new Map()
 for(const b of boxes)parents.set(b.boxId,b.parentBoxId)
 for(const node of [...lists,...issues.filter(i=>!i.listId)]){
   const name=node.name??node.title
   parents.set(node.listId??node.issueId,node.parentBoxId??node.boxId)
   for(let offset=0;offset<(node.rowSpan??1);offset++){
     const cell=node.column+','+(node.row+offset)
     assert(!cells.has(cell),name+' overlaps '+cells.get(cell)+' at '+cell)
     cells.set(cell,name)
   }
   if(node.joinLeft)assert(lists.some(l=>l.column===node.column-1&&l.row===node.row&&
     l.rowSpan===node.rowSpan&&l.parentBoxId===node.parentBoxId),'Invalid join: '+name)
 }
 const ancestors=new Map()
 for(const node of parents.keys()){
   const path=new Set()
   for(let n=node;n!=null;n=parents.get(n)){
     assert(parents.has(n)&&!path.has(n),'Invalid box hierarchy for '+node)
     path.add(n)
   }
   ancestors.set(node,path)
 }
 for(const {sourceNodeId:a,targetNodeId:b} of edges){
   assert(ancestors.has(a)&&ancestors.has(b)&&!ancestors.get(a).has(b)&&!ancestors.get(b).has(a),
     'Invalid board connection '+a+' -> '+b)
 }
}

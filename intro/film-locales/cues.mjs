import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
export const frames=3510
// Contiguous editorial regions. Detail cues may overlap these beds.
const cuts=[
 [0,'Schedule','board','Weekly check and seven agents'],
 [360,'Agents','app','Report from Build watch to Caffold PM'],
 [552,'Parallel','board','Reported, then a branch of parallel work'],
 [744,'Issue','app','Follow the linked Task'],
 [840,'Worktrees','app','Two independent changes in the website repository'],
 [1080,'Studio','board','Preview and the design and film groups'],
 [1200,'Notes','app','Website requirements alongside Mobile QA report'],
 [1464,'Keyboard','app','Open the design brief from the Working Tree'],
 [1776,'Review','board','Two designs ready, captions move and a decision is due'],
 [2070,'Devices','device','One request for a decision reaches a phone'],
 [2484,'Code','device','Open the definition in ProductVideo.tsx'],
 [2742,'Ship','board','Approve, publish, ship and check'],
 [3165,'Overview','wide','Hold the entire board with a fixed camera'],
 [3267,'Question','ending','Question and answer over the board'],
 [3402,'Caffold','ending','Logo and room for the music tail']
]
export const chapterList=cuts.map(([f,name])=>[f,name])
export const details=[
 [0,360,'hold','Weekly check, seven workers and Review findings share one fixed frame'],
 [8,75,'type','On schedule.'],
 [78,91,'schedule','Every Monday starts'],
 [91,193,'branch','Seven routes reach the check cards in sequence'],
 [151,207,'expand','Each new Task adds one row to its existing card'],
 ...['Codex CLI · app-server','Claude Code','Grok','Antigravity','GitHub Copilot','Muse Code','Goose'].map((name,i)=>[[151,158,165,172,179,186,193][i],[161,168,175,182,189,196,203][i],'task-start',name]),
 [209,267,'checks','Six pass, one change needs review'],
 [213,295,'collect','Seven results travel to the same report'],
 [223,237,'task-start','Review findings starts with the first result'],
 [295,310,'review','One item for review'],
 [364,426,'type','Agents talk to each other.'],
 [407,485,'speech','Build watch — One change needs review.'],
 [443,465,'send','One line travels to Caffold PM in a stationary viewport'],
 [563,577,'return','Review findings becomes Reported'],
 [587,688,'camera','Move to the homepage group'],
 [618,695,'type','Work in parallel.'],
 [728,744,'click','Build the homepage'],[760,819,'issue','Issue details and Linked task'],
 [803,819,'click','Homepage layout'],[819,909,'task','Homepage layout'],
 [840,1080,'hold','Task and Working Tree views switch in place'],
 [853,905,'type','Isolated worktrees.'],[909,961,'code','homepage / src/Homepage.tsx'],
 [987,1022,'switch','Translate the homepage'],[1022,1080,'code','translations / locales/de.json'],
 [1089,1102,'return','Preview becomes available'],[1206,1266,'type','Shared notes.'],
 [1104,1189,'camera','Pan to the studio at constant scale'],
 [1200,1464,'hold','Notes tree and side-by-side reading in one viewport'],
 [1242,1290,'notes','Choose Website requirements'],[1346,1403,'notes','Choose Mobile QA report beside it'],
 [1403,1464,'notes','Read both notes'],
 [1465,1521,'type','Keyboard first.'],[1532,1533,'key','F'],[1532,1596,'hold','All hints in the same framing'],
 [1532,1653,'framing','F through E with no camera move'],
 [1622,1653,'hold','E on hero.pdf'],[1653,1654,'key','E'],[1653,1776,'pdf','Open hero.pdf and scroll'],
 [1799,1827,'return','A and B are ready'],[1903,1916,'review','Video captions ready'],
 [1821,1897,'camera','Settle on the three columns and Release'],
 [1897,2070,'hold','Keep the entire review area in view'],
 [1918,1971,'move','Video captions moves to Shipped'],[1997,2013,'decision','Needs decision'],
 [2040,2091,'silence','Leave space before the single notification'],[2091,2102,'push','Homepage layout — Which layout do you prefer?'],
 [2102,2130,'hold','Read the notification'],[2130,2157,'reentry','Open the conversation'],[2157,2179,'choice','Compare A and B'],
 [2194,2247,'speech','Let’s go with the second one.'],[2247,2248,'send','Confirm choice B'],
 [2282,2319,'lock','Sent line stays fixed as the display widens'],[2319,2350,'reveal','Tablet'],
 [2350,2398,'speech','I’ll move the intro below the video.'],[2386,2399,'edit','Start editing the file'],
 [2426,2484,'type','Any device.'],[2484,2528,'code','ProductVideo comes before Intro'],
 [2534,2589,'code','Go to definition'],[2589,2627,'code','Read the definition'],[2627,2677,'reveal','Phone comes into view'],
 [2658,2740,'type','Even on your phone.'],[2742,2802,'return','Review and verify choice B'],
 [2742,3086,'hold','Match the same three columns through approval, release and monitoring'],
 [2802,2815,'approval','Approve the preview'],[2825,2837,'release','Publish caffold.dev goes live'],
 [2902,2963,'move','Choose a mobile layout moves to Shipped'],[3027,3050,'hold','Launch check and Next morning'],
 [2970,2986,'task-start','Video delivery starts'],
 [2989,3005,'schedule','Delivery check leaves the schedule'],
 [3011,3023,'task-start','Install links starts'],
 [3024,3039,'schedule','Install test leaves the schedule'],
 [3050,3062,'schedule','Start the launch check'],[3065,3083,'schedule','Only Next morning remains'],
 [3086,3165,'pullback','Return to the whole project'],[3165,3267,'hold','No titles, no camera motion'],
 [3267,3348,'question','Who keeps this board up to date?'],[3348,3408,'answer','Your agents do.'],
 [3402,3510,'logo','Caffold'],[3414,3510,'tagline','Turn your AI agents into a team.'],
 [3431,3510,'tail','Hold through the final frame']
]
export function makeCues(){
 const rows=cuts.map(([a,name,kind,descr],i)=>[a,cuts[i+1]?.[0]??frames,'scene',kind,name+' — '+descr])
 const main=rows.filter(r=>r[3]==='board').reduce((s,r)=>s+r[1]-r[0],0)
 console.log('Board action',main,main/30,'s, then full view',102/30,'s')
 for(const [a,b,kind,desc] of details)rows.push([a,b,'cue',kind,desc])
 const str=['start_frame,end_frame_exclusive,start_s,end_s_exclusive,track,kind,description']
 for(const [a,b,track,kind,d] of rows.sort((a,b)=>a[0]-b[0])){
  assert(a>=0&&a<b&&b<=frames&&Number.isInteger(a)&&Number.isInteger(b))
  str.push([a,b,(a/30).toFixed(3),(b/30).toFixed(3),track,kind,'"'+d.replaceAll('"','""')+'"'].join(','))
 }
 return str.join('\n')+'\n'
}

if(import.meta.main)await writeFile(new URL('cues.csv',import.meta.url),makeCues())

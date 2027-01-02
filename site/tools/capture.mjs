// Uses the same isolation approach as intro/film-locales/capture.mjs. Product e2e helpers, Apache-2.0.
// Only synthetic records from this file and tools/fixtures.mjs enter the UI.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { productFor } from '../../tools/product.mjs'
import { captureFonts, renderedFonts } from '../../fonts/capture.mjs'
import {locale,tr} from './sample.mjs'
import { copy as fixtureCopy } from './fixtures.locale.ts'
import { copy as docsCopy } from '../src/docs.locale.ts'
import { copy as walkCopy } from '../src/walk.locale.ts'
import { copy as contentCopy } from '../src/content.locale.ts'
import { copy as localeCopy } from './capture.locale.ts'
import { captureShare } from './share.mjs'

const { product: release, commit, checkProduct, checkBuild } = productFor('site')
checkProduct()
const here = resolve(import.meta.dirname, '..')
const sample=process.argv.includes("--sample")
const folder=locale==='en'?'':locale
const output = sample ? join(here,'review/fonts',locale) : join(here,'public/assets/scenes',folder)
const manifests=sample ? output : join(here,'tools',folder)
await mkdir(manifests,{recursive:true})
const frontend = path => import(pathToFileURL(join(release, 'frontend', path)))
const { chromium } = await frontend('node_modules/playwright/index.mjs')
const { expect } = await frontend('node_modules/@playwright/test/index.mjs')
const { selectPlaywrightServerPort } = await frontend('tests/playwright-server-port.mjs')
const { registerBrowser } = await frontend('tests/register-browser.mjs')
const { installBrowserDefaults } = await frontend('tests/e2e/support/browser-defaults.js')
const {
  activeListTask, activeTaskProjection, canonicalTaskState, emitTaskDetailBootstrap,
  installEventSourceMock, mockAgentModels,
} = await frontend('tests/e2e/support/task-fixtures.js')


const {AGENT_MODELS_ROUTE,fulfillAgentModels}=await frontend('tests/e2e/support/agent-catalog-fixture.js')
const castModels=[
  ['codex','gpt-6.3-astra','GPT-6.3-Astra','xhigh'],
  ['claude','opus','Opus 5.5','xhigh'],
  ['antigravity','gemini-4-neon','Gemini 4 Neon','high'],
  ['grok','grok-4.7','Grok 4.7','xhigh'],
  ['copilot','mai-code-2','MAI Code 2','high'],
  ['muse','muse-ember-1.1','muse-ember-1.1','high'],
  ['goose','opaque-gpt-oss-20b','gpt-oss-20b',null]
]
const catalog={models:castModels.map(([provider,model,displayName,defaultEffort])=>({
  provider,model,displayName,defaultEffort,description:null,isDefault:true,
  efforts:defaultEffort===null?[]:defaultEffort==='high'?['medium','high']:['medium','high','xhigh'],speeds:[],supportsAutoMode:provider==='claude'
})),unavailable:[]}
const baseAgent = {provider:'codex',model:castModels[0][1],reasoningEffort:castModels[0][3]}

const taskId = '019b0c2e-7d41-7a3e-9f20-100000002057'
const turnId = 'intro-below'


const now = Date.parse('2026-12-18T10:24:08Z')

const project = 'Workspace/caffold-website'
const tree = { rootPath:'Workspace/worktrees/homepage', repositoryRootPath:project, branch:'homepage', headSha:'b'.repeat(40), linked:true, relativeCwd:'' }
const event = (id, type, offset, fields) => ({
  id, taskId, type, summary: type.replaceAll('_', ' '),
  payload: { turnId: offset < -5000 ? 'layout-options' : turnId, itemId: id, ...fields },
  position: { anchorMs: now + offset, index: 0 },
  observedMs: now + offset,
})
const history=[]
const updates=[]
function snapshot(count) {
  const task = {
    ...baseAgent, taskId, title: tr(fixtureCopy.homepageLayout), cwd: project, cwdPath: project, relativeCwd: '',
    createdMs: now - 120000, updatedMs: now, recencyMs: now, lastCompletedMs: now - 59000,
    worktree: tree, unseen: false,
    ...count ? canonicalTaskState('active', {
      turnId, startedAtMs: now - 4000, latestTurnStatus: 'inProgress',
    }) : canonicalTaskState('idle', { latestTurnStatus: 'completed' }),
  }
  return {
    taskId, task, syncState: 'ready', revision: count + 1, eventRevision: count + 1,
    events: [...history, ...updates.slice(0, count)], eventsPage: { nextCursor: null },
    eventsRange: { from: null, to: null }, pendingApprovals: [], historyLoading: false,
    permissionMode: 'approveForMe', ...baseAgent,
  }
}

let theme='light'
const applyFonts = await captureFonts(locale)
async function openPage(browser, baseURL, viewport, mobile = false) {
  const context = await browser.newContext({
    baseURL, storageState, viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2,
    locale: locale==='en'?'en-US':locale, timezoneId: 'UTC', colorScheme: theme, reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  page.on('pageerror', error => console.error(error.message))
  await page.clock.setFixedTime(new Date(now))
  await page.addInitScript((themeMode) => {
    localStorage.setItem('caffold:settings', JSON.stringify({
      themeMode, uiTypefacePreset: 'geist-sans', interfaceScalePercent: 100,
      conversationTextPx: 17, codeTextPx: 15, codeTypefacePreset: 'geist-mono-nerd-font',
    }))
  },theme)
  await installBrowserDefaults(page)
  await applyFonts(page)
  await installEventSourceMock(page, { autoOpen: true })
  await page.route(AGENT_MODELS_ROUTE,r=>fulfillAgentModels(r,{json:catalog}))
  const json = (pattern, data) => page.route(pattern, route => route.fulfill({ json: data }))
  await json('**/api/server/settings', { displayLocale: locale, name: 'Caffold', icon: 'default', icons: [] })
  await json('**/api/current-plan?*', { status: 'absent', watchPath: project, plan: null, problems: [] })
  await json(/\/api\/workspaces(?:\?|$)/, workspaces)
  const initial = snapshot(0)
  await json(/\/api\/tasks(?:\?|$)/, activeTaskProjection([initial.task, ...cast.slice(1)]))
  return { page, json }
}


const id = n => '019b0c2e-7d41-7a3e-9f20-' + (100000000000 + n)
const bots = ['Caffold PM', tr(localeCopy.reviewer), tr(localeCopy.planner), tr(localeCopy.shopper), tr(localeCopy.buildWatch)].map((title, i) => ({
  ...snapshot(0).task, worktree:null, taskId: id(100 + i), botId: id(i), workspaceId: id(i===2||i===3?701:700), title, updatedMs: now - i * 840000, recencyMs: now - i * 840000,
  lastCompletedMs: now - i * 840000,
}))
const [pm, reviewer, planner, shopper, watch] = bots
const workspaces = [
  {workspaceId:pm.workspaceId, name:'Caffold'},
  {workspaceId:planner.workspaceId, name:tr(fixtureCopy.saturdayLunch)},
].map(space=>({...space,bots:bots.filter(b=>b.workspaceId===space.workspaceId)
  .map(b=>({...activeListTask(b),botId:b.botId,workspaceId:b.workspaceId}))}))

function detail(task,lines) {
  const events=[]
  let seq=0
  function add(type,payload){
    const key='story-'+events.length
    events.push({...event(key,type,-60000+events.length*4000,{...payload,turnId:'turn'+seq}),taskId:task.taskId})
  }
  for (const [type,text,extra] of lines) {
    if(type==='user_message') {
      if(seq) add('turn_completed',{status:'completed'})
      seq++
    }
    add(type,{text,phase:'final',...extra})
  }
  add('turn_completed',{status:'completed'})
  return {...snapshot(0),task,taskId:task.taskId,events}
}
async function openTask(page,json,data) {
  if (data.task.title===tr(localeCopy.runProject)) {
    await json(/\/api\/tasks(?:\?|$)/,activeTaskProjection([data.task]))
  }
  await json('**/api/tasks/'+data.taskId,data)
  await page.goto(data.task.botId?'/bots/'+data.task.botId:'/tasks/'+data.taskId)
  await emitTaskDetailBootstrap(page,data)
  await expect(page.locator('.task-follow-up-form')).toBeVisible()
}
const message=(text,from,n)=> {
  const meta={type:'task-prompt',...from,requestId:id(n)}
  const header=['```caffold',...Object.entries(meta).map(([k,v])=>k+' = "'+v+'"'),'```'].join('\n')
  return ['user_message',text,{sentByAgent:{...meta,header}}]
}

import {boardData,key,title,option,schedule as rawSchedule,weekly} from './fixtures.mjs'
import {createHash} from 'node:crypto'
const {default:sharp}=await frontend('node_modules/sharp/dist/index.cjs')
const {prompt:weeklyPrompt,...schedule}=rawSchedule
// Opening a linked schedule or a past run fetches its details separately.
function weeklyDetail(json,botId,row) {
  return json(`**/api/bots/${botId}/schedules/${row.scheduleId}`,{
    ...row,prompt:weeklyPrompt,active:true,previousScheduleId:null,nextScheduleId:null,
    dtstart:`TZID=${row.timeZone}:${row.startLocal.replace(/[-:]/g,'')}00`,
    rrule:'FREQ=WEEKLY;BYDAY=MO',
  })
}
const home=snapshot(0).task
const translate={...home,taskId:id(2058),title:tr(localeCopy.germanTranslation),worktree:{...tree,branch:'translation-de',rootPath:'Workspace/worktrees/translation-de'}}
const cast=[home,translate]
const frames={}
const user=text=>['user_message',text], bot=text=>['assistant_message',text]
const responsive=new Set(['bot-trace','pm-choice','pm-report','bot-delegate','first-result','weekly-report','shopping','pm-issue','weekly-issue','weekly-time','source-package','bot-files','bot-new','task-new','agents','closed','subscriptions','automation','history','diff-homepage','diff-translation','diff-readme'])
let compact=false
async function still(page,name,waitText) {
  if(compact){
    if(!responsive.has(name))return
    const view={
      'weekly-report':[410,794],shopping:[410,750],'pm-choice':[410,794], 'pm-report':[410,780],history:[410,783],
      'task-new':[410,610],
      'source-package':[410,332],'diff-homepage':[410,420],'diff-translation':[410,340],
      'diff-readme':[612,350],'bot-files':[410,400],subscriptions:[410,390],
    }[name]??[410,650]
    name+='-compact'
    await page.setViewportSize({width:view[0],height:view[1]})
    await page.waitForTimeout(450)
  }
  if(waitText) await expect(page.getByText(waitText,{exact:false}).filter({visible:true}).first()).toBeVisible({timeout:3800})
  await page.mouse.move(0,0)
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(255)
  const models=await page.locator('.task-model-button:visible').allInnerTexts()
  for (const model of models) assert.match(model,name==='task-handoff'?/(?:6\.3 Astra|Opus 5\.5).*xhigh/s:/6\.3 Astra.*xhigh/s)
  if(models.length) console.log('model',models)
  await expect(page.locator("html")).toHaveAttribute("data-theme",theme)
  await expect(page.locator("html")).toHaveAttribute("lang",locale)
  if(theme==='dark')name=name.replace(/(-compact)?$/, '-dark$1')
  const raw=await page.screenshot({animations:'disabled',caret:'hide'})
  const file=name+'.webp'
  const {width,height}=await sharp(raw).webp({quality:94}).toFile(join(output,file))
  frames[name]={file,locale,theme,commit,models,width,height,view:page.viewportSize(),path:new URL(page.url()).pathname,sha256:createHash('sha256').update(await readFile(join(output,file))).digest('hex')}
  if(sample){
    const fonts=await renderedFonts(page,page.getByText(title,{exact:true}).filter({visible:true}).first(),locale)
    frames[name].fonts=fonts
    console.log(locale,name,fonts.map(f=>f.familyName))
  }
  console.log(name,width,height)
  if(compact)await page.setViewportSize({width:1060,height:650})
}
async function chat(browser,url,name,task,lines,wait,view={width:1060,height:700},phone=false) {
  const {page,json}=await openPage(browser,url,view,phone)
  await openTask(page,json,detail(task,lines))
  await still(page,name,wait)
  await page.context().close()
}
async function showBoard(page,graph,schedules=[],focus=graph.issues[0].issueId) {
  await page.getByRole('button',{name:tr(localeCopy.board),exact:true}).click()
  await page.waitForFunction(()=>window.__botBoardSource?.readyState===1 && window.__botScheduleListSource?.readyState===1,null,{timeout:5000})
  await page.evaluate(({graph,schedules})=>{
    window.__botScheduleListSource.emit('workspace-schedule-list-snapshot',{workspaceId:graph.workspaceId,schedules})
    window.__botBoardSource.emit('workspace-board-snapshot',graph)
  },{graph,schedules})
  const card=page.locator('caffold-issue-graph [data-issue="'+focus+'"]').first()
  await expect(card).toBeVisible()
  await page.waitForTimeout(480)
  return card
}
async function panBoard(page,card,x,y) {
  const b=await card.boundingBox()
  await page.mouse.move(220,300)
  await page.mouse.wheel(b.x-x,b.y-y)
  await page.waitForTimeout(255)
}
async function board(browser,url,phase,small=false) {
  const view=phase==='share'?{width:1680,height:960}:small?{width:652,height:phase==="weekly-map"?786:628}:phase==="weekly"?{width:912,height:650}:{width:1140,height:585}
  const {page,json}=await openPage(browser,url,view)
  const owner=phase.startsWith('gathering')?planner:pm
  const {workspaceId,botId}=owner
  const graph=boardData(workspaceId,cast.map(task=>activeListTask(task)),phase,pm.botId,reviewer.botId)
  if(small && phase==='weekly-map')graph.issues.forEach((card,i)=>{card.column=i%2;card.row=Math.floor(i/2)})
  const schedules=phase.startsWith('weekly')?[{...schedule,botId,botName:owner.title}]:[]
  if(phase==='weekly')await weeklyDetail(json,botId,schedule)
  await json('**/api/workspaces/*/closed-issues*',{issues:[],nextCursor:null})
  await page.route('**/api/workspaces/*/issues/*',r=>{
    const issueId=new URL(r.request().url()).pathname.split('/').pop()
    const i=graph.issues.find(i=>i.issueId===issueId)
    const description=phase==='weekly'?tr(localeCopy.weeklyDescription):tr(localeCopy.layoutDescription)
    return r.fulfill({json:{...graph,issues:[{...i,description}],neighbors:graph.issues.filter(x=>x!==i)}})
  })
  await openTask(page,json,{...detail(owner,[]),events:[]})
  const card=await showBoard(page,graph,schedules,phase==='after'?key(5):undefined)
  if(phase==='share'){
    const share=await captureShare(page,graph,sharp)
    await page.context().close()
    return share
  }
  if (phase!=='weekly') {
    await panBoard(page,card,small?49:phase==='weekly-map'?178:graph.lists.length?182:270,
      small?268:phase==='map'||phase.startsWith('parallel')?257:182)
  }
  if(small){await still(page,'board-'+phase+'-compact');await page.context().close();return}
  if(phase!=='weekly') await still(page,'board-'+phase)
  if(phase==='review' || phase==='weekly') {
    await card.click()
    await expect(page.locator('caffold-bot-board caffold-content-dialog .body')).toBeVisible()
    await still(page,phase==='weekly'?'weekly-issue':'pm-issue',phase==='weekly'?weekly:title)
    if (phase==='weekly'){
      const body=page.locator('caffold-bot-board caffold-content-dialog .body')
      await body.getByRole('button',{name:tr(localeCopy.monday)}).click()
      await expect(body.locator('dl')).toContainText(schedule.timeZone)
      await expect(body.getByText(weeklyPrompt,{exact:true})).toBeVisible()
      await still(page,'weekly-time')
    }
  }
  await page.context().close()
}
async function walk(browser,url) {
  const qa={...reviewer,title:'QA'}
  const conversation=[user(tr(walkCopy.hide)),bot(tr(walkCopy.shadow))]
  const lines=[tr(walkCopy.statusRequest),tr(walkCopy.progress),tr(walkCopy.prompt),tr(walkCopy.sent)]
    .map((text,i)=>({speaker:i%2?'bot':'user',text,offsetMs:i*6100}))
  const title=tr(walkCopy.noteTitle)
  const body=tr(walkCopy.rule)+'\n\n## '+tr(walkCopy.test)+'\n\n'+tr(walkCopy.testQuestion)
  for(const mobile of [false,true]) {
    const suffix=mobile?'-compact':''
    const {page,json}=await openPage(browser,url,mobile?{width:410,height:680}:{width:850,height:458},mobile)
    await json(/\/api\/workspaces(?:\?|$)/,[{...workspaces[0],
      bots:[pm,qa].map(b=>({...activeListTask(b),botId:b.botId,workspaceId:b.workspaceId}))}])
    const session=await voiceSession(page,json,lines)
    await openTask(page,json,detail(pm,conversation))
    await still(page,'walk-chat'+suffix,tr(walkCopy.shadow))
    if(mobile) {
      await page.setViewportSize(phoneView)
      await page.goto('/bots/voice-chat')
      await page.locator('caffold-call-list .contact').filter({hasText:pm.title}).click()
      await session.connect()
      await still(page,'phone-walk-call',tr(walkCopy.sent))
    }else{
      await page.setViewportSize({width:1040,height:780})
      await dialFromBot(page)
      const panel=await session.connect()
      const graph=boardData(pm.workspaceId,[],'walk',pm.botId,qa.botId)
      await boardDuringCall(page,panel,graph,'walk-board')
    }
    await page.context().close()

    // Follow the link in the PM's message to the saved design note.
    const back=await openPage(browser,url,mobile?{width:410,height:540}:{width:850,height:380},mobile)
    const note=await mockNote(back.page,back.json,pm,910,title,body)
    const report=tr(walkCopy.report)
    const link=tr(walkCopy.saved).replace('{title}',title).replace('{note}','/notes/'+note.id)
    await openTask(back.page,back.json,detail(pm,[bot(report+'\n\n'+link)]))
    await still(back.page,'walk-report'+suffix,report)
    await back.page.getByRole('link',{name:title}).click()
    await still(back.page,'walk-note'+suffix,tr(walkCopy.testQuestion))
    await back.page.context().close()
  }
}
async function projectScenes(browser,url){
  for (const phase of ['map','review','after']) await board(browser,url,phase)
  await chat(browser,url,'pm-choice',home,[
    user(tr(localeCopy.layoutRequest)),
    bot(tr(localeCopy.layoutOptions)),
    user(option),bot(tr(localeCopy.layoutResponse))
  ],tr(localeCopy.layoutResponseMarker))
  await chat(browser,url,'pm-report',pm,[
    user(tr(docsCopy.followPrompt)),bot(tr(localeCopy.subscribedReview)),
    message(tr(localeCopy.layoutReady),{fromTaskId:taskId},233),
    bot(tr(localeCopy.mobileReport)
      .replace('{task}', '/tasks/'+taskId)
      .replace('{issue}', '/workspaces/'+pm.workspaceId+'/board?issue='+key(5)))
  ],tr(localeCopy.mobileReportMarker))
}
async function delivery(browser,url){
  for (compact of [false,true]) {
    await chat(browser,url,'bot-trace',pm,[
      user(tr(docsCopy.followUpPrompt)),
      bot(tr(localeCopy.deliveryResult).replace('{task}', '/tasks/'+taskId))
    ],tr(fixtureCopy.homepageLayout),{width:980,height:570})
  }
  compact=false
}

async function onboarding(browser,url){
  for (const small of [false,true]) {
    compact=small
    try { await captureIntro(browser,url) } finally { compact=false }
  }
}
async function captureIntro(browser,url){
  const {page,json}=await openPage(browser,url,{width:1010,height:560})
  await json(/\/api\/workspaces(?:\?|$)/,[])
  await page.goto('/bots/new')
  await page.locator("caffold-bot-new:visible textarea[name=prompt]").fill(tr(contentCopy.rolePrompt))
  await still(page,'bot-new',tr(localeCopy.newBot))
  await json(/\/api\/tasks(?:\?|$)/,activeTaskProjection([]))
  await page.goto('/tasks/new?cwd='+project)
  const form=page.locator('.task-new-form')
  await expect(page.locator('.task-examples p').last()).toBeVisible()
  await form.locator('textarea[name="prompt"]').fill(tr(contentCopy.firstPrompt))
  await still(page,'task-new')
  await form.locator('.task-model-button').click()
  await expect(form.locator('.task-model-popover').getByRole('button',{name:'Claude',exact:true})).toBeVisible()
  await still(page,'agents')
  await page.context().close()
  await chat(browser,url,'bot-delegate',pm,[
    user(tr(contentCopy.pmPrompt)),
    bot(tr(localeCopy.delegatedLayout)
      .replace('{issue}', '/workspaces/'+pm.workspaceId+'/board?issue='+key(1))
      .replace('{task}', '/tasks/'+taskId))
  ],tr(fixtureCopy.homepageLayout))
  await chat(browser,url,'first-result',{...home,worktree:null,title:tr(localeCopy.runProject)},[
    user(tr(contentCopy.firstPrompt)),
    bot(tr(localeCopy.runCommand))
  ],'vite')
}

async function planning(browser,url){
  await board(browser,url,'weekly')
  await chat(browser,url,'weekly-report',pm,[
    user(tr(contentCopy.samplePrompt)),
    bot(tr(localeCopy.sampleReport))
  ],tr(localeCopy.baselineMarker))
  const note=await showNote(browser,url,planner,904,tr(localeCopy.gatheringPlan),'gathering-note',tr(localeCopy.guestsMarker),
    tr(localeCopy.lunchNote))
  await chat(browser,url,'shopping',shopper,[
    user(tr(contentCopy.shoppingPrompt)),
    bot(tr(localeCopy.shoppingList).replace('{note}', '/notes/'+note.id))
  ],tr(localeCopy.sandwichesMarker))
}


const target=[
  'import { Player } from "./Player"',
  '',
  'export function ProductVideo() {',
  '  return (',
  '    <Player',
  '      title="'+tr(localeCopy.meetCaffold)+'"',
  '      poster="/hero.png"',
  '      src="/intro.webm"',
  '      controls',
  '    />',
  '  )',
  '}',
]
function syntax(line){
  return [...line.matchAll(/"[^"]+"|\b(?:export|import|function|return|from)\b|[A-Z]\w*/g)].map(m=>[m.index,m[0].length,m[0][0]==='"'?3:/^[A-Z]/.test(m[0])?4:1])
}

const {installManualLanguageServers}=await frontend('tests/e2e/support/manual-fixture.js')
const files={
  'homepage':['src/Homepage.tsx',[
    'export function Homepage() {','  return (','    <main>','      <Intro />','      <ProductVideo />','    </main>','  )','}'
  ],3,'      <Intro />','      <ProductVideo />'],
  'translation':['locales/de.json',['{','  "install": "Installieren"','}'],1,'  "install": "Installieren"','  "install": "Jetzt installieren"'],
  'readme':['README.md',['# '+tr(localeCopy.website),'','## '+tr(localeCopy.localDevelopment),''],3,'',tr(localeCopy.startServer)]
}
const laptopView={width:1024,height:640}
// Only the status bar sits outside the app in the 430 × 932 phone display.
const phoneView={width:430,height:873}
async function review(browser,url,name,phone=false){
  const [path,lines,i,before,after]=files[name]
  const desktop=name==='homepage'&&!compact?laptopView:{width:1050,height:540}
  const {page,json}=await openPage(browser,url,phone?phoneView:desktop,phone)
  await installManualLanguageServers(page)
  const item=name==='translation'?translate:name==='readme'?{...home,title:tr(localeCopy.runProject),worktree:{...tree,branch:'main',rootPath:project,linked:false}}:home
  const task={...item,cwd:item.worktree?.rootPath??project,cwdPath:item.worktree?.rootPath??project}
  const repository={rootPath:task.cwd,branch:item.worktree?.branch??'main',dirty:true}
  const changes= name==='homepage'?2:1
  const stats={repository,additions:changes,deletions:changes}
  await json(/\/api\/git\/status(?:\?|$)/,{...stats,
    files:[{path,status:'M',category:'unstaged',repoRelativePath:path,staged:false,unstaged:true,untracked:false}]})
  const diff=['diff --git a/'+path+' b/'+path,'index 3a41c7e..8d2f0b9 100644','--- a/'+path,'+++ b/'+path,'@@ -1,'+lines.length+' +1,'+lines.length+' @@',
    ...lines.slice(0,i).map(x=>' '+x),'-'+before,...(changes===2?['-'+after]:[]),'+'+after,...(changes===2?['+'+before]:[]),...lines.slice(i+changes).map(x=>' '+x)]
  await json(/\/api\/git\/diff\?/, {...stats,path,repoRelativePath:path,kind:'HEAD',diff:diff.join('\n'),
    syntaxSpans:diff.map((s,i)=>i<5?null:syntax(s.slice(1)))})
  await json(/\/api\/git\/diff-versions\?/,{repository,path,repoRelativePath:path,kind:'HEAD',
      before:{source:'blob',oid:'1'.repeat(40)},after:{source:'workingTree'}})
  await page.route(/\/api\/file\?/,route=>{
    const file=new URL(route.request().url()).searchParams.get('path')
    return route.fulfill({json:{path:file,name:file.split('/').at(-1),size:target.join('\n').length,modifiedMs:now,
      language:'tsx',content:target.join('\n'),syntaxSpans:target.map(syntax),lineChanges:[]}})
  })
  await json('**/api/language-servers/definition',{places:[{
    path:repository.rootPath+'/src/ProductVideo.tsx',name:'ProductVideo.tsx',line:3,character:16,length:12,text:target[2],
  }]})
  const linesInChat=[user(tr(localeCopy.showChanges)),bot(tr(localeCopy.changedFile).replace('{file}',path).replace('{branch}',repository.branch))]
  await openTask(page,json,detail(task,linesInChat))
  await page.getByRole('button',{name:tr(localeCopy.workingTree),exact:true}).click()
  const review=page.locator('caffold-task-review')
  await review.locator('button[data-file-tree-relative-path="'+path+'"]').click()
  await expect(review.locator('caffold-diff-viewer .diff-row').first()).toBeVisible()
  await still(page,phone?'phone-diff':'diff-'+name)
  if(phone){
    const symbol=review.locator('caffold-diff-viewer .diff-row[data-new-line="4"] .code-name').filter({hasText:/^ProductVideo$/}).first()
    await symbol.tap()
    await still(page,'phone-menu',tr(localeCopy.definition))
    await review.locator('caffold-code-name-menu').getByRole('button',{name:tr(localeCopy.definition)}).tap()
    await expect(page).toHaveURL(/view=source.*ProductVideo\.tsx.*line=3/)
    await expect(review.locator('caffold-code-viewer .code-name').filter({hasText:/^ProductVideo$/}).first()).toBeVisible()
    await still(page,'phone-definition')
  }
  await page.context().close()
}
const exchange=[user(tr(localeCopy.moveIntro)),bot(tr(localeCopy.movedIntro)),
  user(tr(contentCopy.mobilePrompt))]
async function laptop(browser,url){
  await review(browser,url,'homepage')
  await chat(browser,url,'desktop-request',home,exchange,tr(localeCopy.mobilePromptMarker),laptopView)
}
async function phoneScreens(browser,url){
  await review(browser,url,'homepage',true)
  await chat(browser,url,'phone-request',home,exchange,tr(localeCopy.mobilePromptMarker),phoneView,true)
}
async function development(browser,url){
  await chat(browser,url,'parallel',home,[
    user(tr(contentCopy.worktreesPrompt)),
    bot(tr(localeCopy.separateWorktrees))
  ],tr(localeCopy.worktreeMarker))
  await laptop(browser,url)
  for(const name of Object.keys(files))if(name!=='homepage')await review(browser,url,name)
  await phoneScreens(browser,url)
}

async function zones(browser,url){
  for(const name of ['parallel','parallel-done','mobile','mobile-done','weekly-map','gathering','gathering-done'])await board(browser,url,name)
  await chat(browser,url,'desktop-result',home,[
    user(tr(localeCopy.moveIntro)),bot(tr(localeCopy.movedIntro)),
    user(tr(contentCopy.mobilePrompt)),
    bot(tr(localeCopy.playbackResult).replace('{issue}', '/workspaces/'+pm.workspaceId+'/board?issue='+key(2)))
  ],tr(localeCopy.passedMarker))
}
async function actions(browser,url){
  const {page,json}=await openPage(browser,url,{width:1000,height:580})
  const running={...schedule,startLocal:'2026-12-07T09:00'}
  await weeklyDetail(json,pm.botId,running)
  const {mockRunHistory}=await frontend('tests/e2e/support/schedule-days-fixture.js')
  await mockRunHistory(page,pm.botId,[{runId:id(510),schedule:running,
    scheduledAt:'2026-12-14T00:00:00Z',attemptedAt:'2026-12-14T00:00:02Z',result:'accepted',reason:null}])
  await openTask(page,json,detail(pm,[user(tr(docsCopy.followPrompt)),bot(tr(localeCopy.subscribedCapture))]))
  await page.waitForFunction(()=>window.__botTaskListSource?.readyState===1)
  await page.evaluate(list=>window.__botTaskListSource.emit('bot-task-list-snapshot',list),
    {botId:pm.botId,sections:[{id:'website',name:'caffold-website',tasks:[activeListTask(home)]}],unsectioned:[]})
  await page.locator('caffold-bot-subscribed-tasks').getByRole('button',{name:tr(localeCopy.subscriptions)}).click()
  await still(page,'subscriptions',tr(fixtureCopy.homepageLayout))
  await page.keyboard.press('Escape')
  const automation=page.locator('caffold-bot-automation')
  await page.evaluate(list=>window.__botScheduleListSource.emit('workspace-schedule-list-snapshot',list),{workspaceId:pm.workspaceId,schedules:[{...running,botId:pm.botId,botName:pm.title}]})
  await automation.locator('.tool').click()
  await still(page,'automation',tr(localeCopy.monday))
  await automation.locator('.history').click()
  await automation.locator('caffold-schedule-items .entry > .row').first().click()
  await expect(automation.locator('caffold-schedule-details dl')).toContainText(running.timeZone)
  await still(page,'history',tr(localeCopy.monday))
  await page.context().close()
}
// Exercise the product's call UI with a silent local stream and synthetic events.
async function boardDuringCall(page,panel,graph,name) {
  await page.keyboard.press('Escape')
  await expect(panel.locator('dialog').first()).toBeHidden()
  const card=await showBoard(page,graph)
  const bar=page.locator('caffold-voice-chat .bar[data-state=live]')
  for(const [shot,width,height,top] of [[name,880,540,230],[name+'-compact',540,610,305]]){
    await page.setViewportSize({width,height})
    // Wait for the board to recenter before framing both columns below the call bar.
    await page.waitForTimeout(450)
    await panBoard(page,card,(width-428)/2,top)
    await expect(bar.locator('.name')).toHaveText(pm.title)
    await expect(bar.locator('.elapsed')).toBeVisible()
    for(const issue of graph.issues) {
      await expect(page.locator('caffold-issue-graph [data-issue="'+issue.issueId+'"]').first()).toBeInViewport({ratio:1})
    }
    await still(page,shot)
  }
  await bar.locator('.info').click()
  await expect(panel.locator('dialog').first()).toBeVisible()
}

async function dialFromBot(page) {
  const header=page.locator('caffold-bot-header')
  await header.locator('[popovertarget=info]').click()
  await header.locator('[aria-labelledby=call-label]').click()
}

// No microphone, preview generation, provider credentials or live call.
async function voiceSession(page,json,lines) {
  const callId=id(822)
  const record={
    callId,botId:pm.botId,voiceProvider:'openai',voiceModel:'gpt-live-1.2',voiceName:'sandeul',
    createdAt:now-975000,connectedAt:now-972000,endedAt:now-941000,
    result:'completed',summary:tr(localeCopy.callSummary),
  }
  const providers=[
    ['openai','gpt-live-1.2','noeul'],['google','gemini-live-1','Puck'],['meta','muse-realtime-voice-1.0','jade'],
  ].map(([provider,model,defaultVoice])=>({
    provider,models:[model],defaultVoice,configured:provider==='openai',
    inputRate:provider==='google'?16000:24000,languages:[...new Set([locale.split('-')[0],'en','ko','ja','es'])],
  }))
  await json('**/api/voice-chat/settings',{visible:true,providers,previewHashes:{}})
  await json('**/api/bots/*/last-voice',{provider:'openai',model:record.voiceModel,voice:record.voiceName})
  await json('**/api/voice-chat/voices/*',[
    {id:'noeul',name:'Noeul',language:'ko',gender:'f'},
    {id:'sandeul',name:'Sandeul',language:'ko',gender:'m'},
    {id:'pearl',name:'Pearl',language:'en',gender:'f'},
    {id:'stone',name:'Stone',language:'en',gender:'m'},
  ])
  const active={callId,botId:pm.botId,status:'connecting',progress:'preparing',connectedAt:null,paused:false,muted:false}
  let history=false
  await page.route(/\/api\/calls(?:\?|$)/,route=>route.fulfill({json:route.request().method()==='POST'
    ? {active,owner:'mock-owner'} : {calls:history?[record]:[],nextCursor:null}}))
  const live={...record,createdAt:now-31000,connectedAt:now-27000,endedAt:null,result:null,summary:null}
  await page.route('**/api/calls/'+callId,route=>route.fulfill({json:history
    ? {call:record,lines} : {call:live,lines:[]}}))
  await page.routeWebSocket('**/api/calls/*/socket',socket=>socket.onMessage(()=>{}))
  await page.addInitScript(()=>{
    const devices=new EventTarget()
    devices.enumerateDevices=async()=>[]
    devices.getUserMedia=async()=>new AudioContext().createMediaStreamDestination().stream
    Object.defineProperty(navigator,'mediaDevices',{value:devices})
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){ this.disconnect(); return start.apply(this,args) }
  })
  const panel=page.locator('caffold-voice-chat caffold-content-dialog')
  async function connect(captureDial=false) {
    const dial=page.locator('caffold-call-dial')
    const start=dial.locator('button[data-emphasis="primary"]')
    await expect(start).toBeEnabled()
    await expect(dial.locator('.choice')).toContainText('Sandeul')
    if(captureDial)await still(page,'phone-dial')
    await start.click()
    await page.waitForFunction(id=>window.__voiceSource?.context===id,callId)
    await page.evaluate(({active,lines})=>{
      const emit=message=>window.__voiceSource.emit('voice-chat',message)
      emit({type:'state',active})
      lines.forEach((line,index)=>emit({type:'line',callId:active.callId,line:{...line,index}}))
    },{active:{...active,status:'live',progress:null,connectedAt:now-27000},lines})
    await expect(panel.locator('.lines p')).toHaveCount(lines.length)
    return panel
  }
  return {connect,showHistory:()=>{history=true}}
}

async function calls(browser,url) {
  const lines=[tr(localeCopy.callQuestion), tr(localeCopy.callStatus),
    tr(localeCopy.callRequest), tr(localeCopy.callReply)].map((text,i)=>({
    speaker:i%2?'bot':'user', text, offsetMs:i*6100,
  }))
  for (const mobile of [true,false]) {
    const {page,json}=await openPage(browser,url,mobile?phoneView:{width:1040,height:780},mobile)
    const capture=name=>still(page,name+(mobile?'-compact':''))
    const session=await voiceSession(page,json,lines)
    await page.goto('/settings/voice-chat')
    await expect(page.locator('caffold-settings-voice-chat-page')).toContainText('OpenAI')
    await capture('settings-voice-chat')
    await page.goto('/bots/voice-chat')
    const list=page.locator('caffold-call-list')
    const contact=list.locator('.contact').filter({hasText:pm.title})
    await expect(contact).toBeVisible()
    await capture('call-contacts')
    if(mobile)await contact.click()
    else {
      await openTask(page,json,{...detail(pm,[]),events:[]})
      await dialFromBot(page)
    }
    const panel=await session.connect(mobile)
    if(mobile)await still(page,'phone-call')
    else {
      const graph=boardData(pm.workspaceId,cast.map(task=>activeListTask(task)),'mobile',pm.botId,reviewer.botId)
      await boardDuringCall(page,panel,graph,'call-board')
      await page.setViewportSize({width:1040,height:780})
    }
    session.showHistory()
    await page.goto('/bots/voice-chat')
    await list.locator('.record').first().click()
    await expect(panel.locator('.lines p')).toHaveCount(lines.length)
    await capture('call-record')
    await page.context().close()
  }
}

async function calendar(browser,url){
  const {page}=await openPage(browser,url,{width:1200,height:800})
  const {mockScheduleCalendar,schedule:row}=await frontend('tests/e2e/support/schedule-calendar-fixture.js')
  await mockScheduleCalendar(page,{
    now, runs:{}, bots:[pm,reviewer,watch].map(b=>({...b,workspace:'Caffold'})),
    schedules:[
      row(pm.botId,schedule.name,'09:00',['MO'],weeklyPrompt),
      row(reviewer.botId,tr(fixtureCopy.checkPlayback),'13:00',['WE']),
      row(watch.botId,tr(fixtureCopy.testVideo),'15:00',['FR']),
    ],
  })
  await page.goto('/bots/calendar')
  await expect(page.locator('caffold-schedule-calendar')).toContainText(schedule.name)
  await still(page,'calendar')
  await page.setViewportSize({width:410,height:760})
  await page.locator('caffold-month-picker .trigger').click()
  await expect(page.locator('caffold-month-picker .months')).toBeVisible()
  await still(page,'calendar-compact')
  await page.context().close()
}
async function pullRequest(browser,url){
  const {installManualRepository}=await frontend('tests/e2e/support/manual-fixture.js')
  const {page,json}=await openPage(browser,url,{width:1150,height:746})
  const data=detail(home,[user(tr(fixtureCopy.reviewQuestion)),bot(tr(fixtureCopy.reviewAnswer))])
  await openTask(page,json,data)
  await installManualRepository(page)
  await page.goto('/tasks/'+home.taskId+'/github/pulls/214')
  await emitTaskDetailBootstrap(page,data)
  await expect(page.locator('caffold-github-pull-detail-page')).toContainText('Resume interrupted photo uploads')
  await still(page,'github-pr')
  await page.setViewportSize({width:410,height:708})
  await page.waitForTimeout(450)
  await still(page,'github-pr-compact')
  await page.context().close()
}
async function resources(browser,url){
  const {page,json}=await openPage(browser,url,{width:1000,height:575})
  await mkdir(dir('work/'+project+'/materials'),{recursive:true})
  await writeFile(dir('work/'+project+'/materials/Brief.md'),tr(localeCopy.brief))
  await json('**/api/workspaces/*/files-root',{path:project+'/materials'})
  await openTask(page,json,detail(pm,[user(tr(localeCopy.keepBrief)),bot(tr(localeCopy.savedBrief))]))
  await page.locator('caffold-bot-header').getByRole('button',{name:tr(localeCopy.files),exact:true}).click()
  await page.locator('caffold-bot-files').getByText('Brief.md',{exact:true}).first().click()
  await still(page,'bot-files',tr(localeCopy.briefTitle))
  await page.context().close()
}
async function evidence(browser,url){
  const {page,json}=await openPage(browser,url,{width:1030,height:550})
  await writeFile(dir('work/'+project+'/package.json'),JSON.stringify({name:'caffold-website',private:true,scripts:{dev:'vite'}},null,2))
  await openTask(page,json,detail({...home,title:tr(localeCopy.runProject),worktree:null},[user(tr(localeCopy.runQuestion)),bot(tr(localeCopy.runAnswer))]))
  await page.getByRole('button',{name:new RegExp('^('+tr(localeCopy.workingTree)+'|'+tr(localeCopy.review)+')$')}).first().click()
  await page.getByText('package.json',{exact:true}).first().click()
  await still(page,'source-package','vite')
  await page.context().close()
}
async function closed(browser,url){
  const {page,json}=await openPage(browser,url,{width:1030,height:555})
  const graph=boardData(pm.workspaceId,[activeListTask(home)],'after',pm.botId,reviewer.botId)
  const card=graph.issues.shift()
  await json('**/api/workspaces/*/closed-issues*',{issues:[{...card,labels:graph.labels.filter(l=>card.labelIds.includes(l.labelId)),listId:null,listPosition:null,closedAt:new Date(now-50000).toISOString()}],nextCursor:null})
  await openTask(page,json,{...detail(pm,[]),events:[]})
  await page.getByRole('button',{name:tr(localeCopy.board),exact:true}).click()
  await page.waitForFunction(()=>window.__botBoardSource?.readyState===1)
  await page.waitForFunction(()=>window.__botScheduleListSource?.readyState===1)
  await page.evaluate(g=>{
    window.__botScheduleListSource.emit('workspace-schedule-list-snapshot',{workspaceId:g.workspaceId,schedules:[]})
    window.__botBoardSource.emit('workspace-board-snapshot',g)
  },graph)
  await page.waitForTimeout(900)
  await page.locator('[popovertarget="closed"]').click()
  await page.waitForTimeout(300)
  await still(page,'closed',title)
  await page.context().close()
}
async function switcher(browser,url){
  for(const mobile of [false,true]){
    const {page,json}=await openPage(browser,url,mobile?{width:410,height:550}:{width:940,height:570},mobile)
    await openTask(page,json,detail(home,[user(tr(fixtureCopy.reviewQuestion)),bot(tr(fixtureCopy.reviewAnswer))]))
    await page.keyboard.press('Escape')
    await page.keyboard.press('t')
    const dialog=page.locator('caffold-conversation-switcher-dialog > dialog:modal')
    await expect(dialog.locator('.switcher-row-title:visible').first()).toBeVisible()
    await still(page,mobile?'switcher-compact':'switcher')
    await page.context().close()
  }
}
async function dictation(browser,url){
  for(const mobile of [false,true]){
    const view=mobile?{width:410,height:510}:{width:850,height:430}
    const {page,json}=await openPage(browser,url,view,mobile)
    await json('**/api/voice/status',{provider:'whisper',ready:true,maxRecordingSeconds:300})
    await page.route('**/api/voice/transcribe',route=>route.abort())
    // Feed only a synthetic signal to the level meter. Never open a real device.
    await page.addInitScript(()=>{
      const devices=new EventTarget()
      devices.enumerateDevices=async()=>[]
      devices.getUserMedia=async()=>{
        const context=new AudioContext()
        const output=context.createMediaStreamDestination()
        const tone=context.createOscillator()
        const gain=context.createGain()
        gain.gain.value=0.08
        tone.connect(gain).connect(output)
        tone.start()
        return output.stream
      }
      Object.defineProperty(navigator,'mediaDevices',{value:devices})
    })
    await openTask(page,json,detail(home,[user(tr(fixtureCopy.reviewQuestion)),bot(tr(fixtureCopy.reviewAnswer))]))
    const composer=page.locator('.task-follow-up-form')
    await composer.locator('.task-voice-button').click()
    await expect(composer).toHaveAttribute('data-voice-state','recording')
    await expect(composer.locator('caffold-voice-level-meter')).toBeVisible()
    await expect(composer.getByRole('timer')).toHaveText(/0:0[1-9]/)
    await still(page,mobile?'voice-recording-compact':'voice-recording')
    await composer.locator('.task-voice-cancel-button').click()
    await page.context().close()
  }
}
async function menus(browser,url){
  const {page,json}=await openPage(browser,url,{width:1060,height:630})
  await openTask(page,json,detail(home,[user(tr(fixtureCopy.reviewQuestion)),bot(tr(fixtureCopy.reviewAnswer))]))
  await page.getByRole('button',{name:tr(localeCopy.taskListActions)}).click()
  await still(page,'task-menu',tr(localeCopy.newTask))
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:tr(fixtureCopy.taskDetails)}).click()
  await still(page,'task-details',tr(localeCopy.archiveTask))
  await page.keyboard.press('Escape')
  await page.keyboard.press('f')
  await still(page,'action-hints')
  await page.keyboard.press('Escape')
  const manifest=await readFile(join(release,'caffold/Cargo.toml'),'utf8')
  const version=manifest.match(/^version = "([^"]+)"/m)?.[1]
  assert(version)
  await json(/\/api\/caffold\/update(?:\?|$)/,{version,latestRelease:{version,url:'https://github.com/caffold/caffold/releases/tag/v'+version},updateAvailable:false})
  await page.goto('/settings/about')
  await still(page,'about',version)
  await page.context().close()
}
async function narrow(browser,url){
  compact=true
  for (const group of [projectScenes,planning,development,resources,evidence,actions,closed]){
    await group(browser,url)
  }
  compact=false
}
async function boards(browser,url){
  for(const name of ['review','after','map','parallel','parallel-done','mobile','mobile-done','weekly-map','gathering','gathering-done'])await board(browser,url,name,true)
}
async function mockNote(page,json,owner,number,name,content){
  const dir={id:id(903),name:'Bots',parentId:null,updatedAtMs:now}
  const note={id:id(number),directoryId:dir.id,name,updatedAtMs:now}
  const author={taskId:owner.taskId,displayName:owner.title,state:'active'}
  await page.route(/\/api\/notes(?:\?|$)/,route=>route.fulfill({json:new URL(route.request().url()).searchParams.get('directoryId')===dir.id
    ? {directories:[],notes:[note]} : {directories:[{...dir,directoryCount:0,noteCount:1}],notes:[]}}))
  await json('**/api/notes/'+note.id,{...note,createdAtMs:now,updatedBy:author,createdBy:author,version:1,location:[dir],
    content})
  return note
}
async function showNote(browser,url,owner,number,name,scene,text,content){
  const {page,json}=await openPage(browser,url,{width:965,height:575})
  const note=await mockNote(page,json,owner,number,name,content)
  await page.goto('/notes/'+note.id)
  await still(page,scene,text)
  await page.context().close()
  return note
}

async function results(browser,url){
  await showNote(browser,url,pm,905,tr(fixtureCopy.codexCheck),'weekly-note',tr(localeCopy.nextRunMarker),
    tr(localeCopy.weeklyNote))
  for(const task of cast){
    const {page,json}=await openPage(browser,url,{width:486,height:570})
    await openTask(page,json,detail({...task,cwd:task.worktree.rootPath,cwdPath:task.worktree.rootPath},[
      user(tr(contentCopy.branchPrompt)),
      bot(tr(localeCopy.branchSummary).replace('{branch}',task.worktree.branch).replace('{file}',task===home?'src/Homepage.tsx':'locales/de.json'))
    ]))
    await page.getByRole('button',{name:tr(fixtureCopy.taskDetails)}).click()
    await page.locator('[data-task-info-field="location"]').first().click()
    await still(page,'branch-'+task.worktree.branch,tr(localeCopy.archiveTask))
    await page.context().close()
  }
}
async function approval(browser,url) {
  const {page,json}=await openPage(browser,url,{width:1040,height:700})
  const data=detail(home,[user(tr(fixtureCopy.checkPlayback))])
  data.events.pop()
  data.events.push(
    event('decision','approval_resolved',-4000,{
      turnId:'turn1',approvalId:'test',targetItemId:'playback',outcome:'allow',
      reviewed:{provider:'Jev',concern:0.02,allows:true},
    }),
    event('command','command_execution',-3000,{
      turnId:'turn1',itemId:'playback',cwd:project,command:'npx playwright test tests/playback.spec.ts',
      status:'completed',exitCode:0,durationMs:1800,output:'Running 6 tests using 1 worker\n\n  6 passed (1.8s)',
    }),
  )
  await openTask(page,json,data)
  await page.locator('.task-command-summary-action').click()
  await expect(page.locator('caffold-command-dialog dd').filter({hasText:'Jev'})).toBeVisible()
  await still(page,'command-approval')
  await page.setViewportSize({width:410,height:760})
  await still(page,'command-approval-compact')
  await page.context().close()
}
// Keep recovery captures independent of account and notification setup.
async function help(browser,url) {
  await helpScreens(browser,url,false)
  await helpScreens(browser,url,true)
}
async function helpScreens(browser,url,small) {
  const {installManualSettings}=await frontend('tests/e2e/support/manual-fixture.js')
  const view=small?{width:410,height:760}:{width:1040,height:694}
  const {page,json}=await openPage(browser,url,view,small)
  const capture=name=>still(page,small?name+'-compact':name)
  await installManualSettings(page)
  await installManualLanguageServers(page)
  const memoryBytes=412*1024**2
  await json('**/api/language-servers/running',{totalMemoryBytes:memoryBytes,servers:[{
    repositoryBranch:home.worktree.branch,repositoryPath:home.worktree.rootPath,
    language:'typescript',languageName:'TypeScript/JavaScript',serverName:'typescript-language-server',state:'ready',memoryBytes,
  }]})
  await json('**/api/decision-model/settings',{
    selected:'jev',criteria:'',jev:{keyConfigured:true},openai:{keyConfigured:false},
  })
  const registeredAt=Math.floor(now/1000)-86400
  await json('**/api/auth/devices',[
    {alias:'MacBook',id:'AKBR28',browser:'Safari',isCurrent:!small,issuer:'host',registeredAt,lastUsedAt:registeredAt+86000},
    {alias:'Pixel',id:'Z2MY89',browser:'Chrome',isCurrent:small,issuer:'AKBR28',registeredAt,lastUsedAt:registeredAt+72000},
  ])
  const remote='https://studio.example.ts.net:8443'
  const items=tr(localeCopy.layoutOptions).split('\n\n').map((option,index)=>{
    const [,title,description]=option.split('**')
    const previewId='90000000-0000-4000-a000-00000000000'+(index+1)
    return {previewId,title,description:description.replace(/^\s*—?\s*/,''),url:remote+'/'+previewId+'/'}
  })
  await json('**/api/previews',{
    server:{localUrl:'http://localhost:5241',remote:{state:'ready',url:remote}},
    groups:[{kind:'task',id:home.taskId,name:tr(fixtureCopy.homepageLayout),items}],
  })
  await json('**/api/goose/**',{
    installation:{state:'ready',version:'1.64.0',executable:'/opt/bin/goose'},
    runtime:{running:false,restarting:false,error:null},
    providers:[{id:'openrouter',name:'OpenRouter',state:'ready',models:[
      {id:'gpt-oss-20b',key:'opaque-gpt-oss-20b',name:'gpt-oss-20b',group:null,visibility:'default'},
      {id:'gpt-oss-120b',key:'opaque-gpt-oss-120b',name:'gpt-oss-120b',group:null,visibility:'shown'},
    ]}],
  })
  const panels={fonts:'Pretendard','decision-model':'Jev','language-servers':'homepage',devices:'MacBook',previews:items[0].title,goose:'OpenRouter'}
  for (const [section,marker] of Object.entries(panels)) {
    await page.goto('/settings/'+section)
    const panel=page.locator('caffold-settings-'+section+'-page')
    await expect(panel).toBeVisible()
    await expect(panel).toContainText(marker)
    if(section==='goose'){
      await panel.locator('caffold-goose-model-tree').getByRole('button',{name:/OpenRouter/}).click()
      await expect(panel.getByText('gpt-oss-120b',{exact:true}).first()).toBeVisible()
    }
    await capture('settings-'+section)
  }
  const directory={status:'missing',message:null}
  const section={id:'website',name:'Workspace/website',repository:true,directory,tasks:[activeListTask(home)]}
  await json(/\/api\/tasks(?:\?|$)/,{sections:[section],unsectioned:[]})
  await json('**/api/tasks/sections/website/directory',{
    sectionId:section.id,path:section.name,directory,browsePath:'Workspace',reconnectUnavailableReason:null,
  })
  await page.route('**/api/list?*',route=>{
    const path=new URL(route.request().url()).searchParams.get('path')
    const entries=path==='Workspace'?[{
      name:'homepage',path:'Workspace/homepage',kind:'directory',isSymlink:false,supported:true,gitIgnored:false,git:null,
    }]:[]
    return route.fulfill({json:{root:'/',path,git:null,entries}})
  })
  await page.setViewportSize({width:view.width,height:small?540:510})
  await page.goto('/?section=website')
  const picker=page.locator('caffold-section-folder-recovery caffold-task-directory-field')
  await picker.locator('.task-directory-field-toggle').click()
  await picker.locator('.file-tree-entry').filter({hasText:'homepage'}).click()
  await expect(picker.locator('.task-directory-field-path')).toContainText('Workspace/homepage')
  await picker.locator('.task-directory-field-toggle[aria-expanded=true]').click()
  await capture('folder-recovery')
  await page.context().close()
}
import {manualGroups} from './manual.mjs'
const extras=await manualGroups({emitTaskDetailBootstrap,frontend,openPage,openTask,still,detail,user,bot,home,project,cast,activeListTask,now,event,expect})
const groups={...(locale==='en'?{manual:async (...args)=>{for(const run of Object.values(extras))await run(...args)}}:extras),walk,calls,dictation,switcher,help,approval,results,boards,menus,projectScenes,onboarding,delivery,planning,development,zones,calendar,actions,resources,evidence,closed,narrow,pullRequest,share:(browser,url)=>board(browser,url,'share')}

const port = await selectPlaywrightServerPort('PORT', {})
const origin = 'http://127.0.0.1:' + port
const sandbox = await mkdtemp(join(tmpdir(), 'caffold-stills-'))
const dir = name => join(sandbox, name)
await mkdir(output, { recursive: true })
for (const path of ['home', 'work/' + project, 'data', 'worktrees', 'codex']) {
  await mkdir(dir(path), { recursive: true })
}

const server = spawn(join(release, 'target/debug/caffold'), [
  'serve', '--host', '127.0.0.1', '--port', String(port), '--root', dir('work'),
  '--data-dir', dir('data'), '--worktree-root', dir('worktrees'),
], {
  cwd: sandbox, stdio: ['ignore', 'ignore', 'inherit'],
  env: {
    TMPDIR:dir('home'), HOME: dir('home'), PATH: resolve(process.execPath,'..')+':/usr/bin:/bin', SHELL: '/bin/sh', LANG: 'en_US.UTF-8',
    CODEX_HOME: dir('codex'), CAFFOLD_CODEX_BIN: join(release, 'caffold/tests/fixtures/fake-codex'),
    CAFFOLD_MUSE_BIN: dir('no-muse'), CAFFOLD_GOOSE_BIN: dir('no-goose'), CAFFOLD_LATEST_RELEASE_URL: 'http://127.0.0.1:9/',
  },
})
// Let the finally block stop this locale's server and remove its temporary data.
let browser, storageState, interrupted = false
function interrupt() {
  interrupted = true
  process.exitCode = 1
  void browser?.close()
}
process.on('SIGINT', interrupt)
process.on('SIGTERM', interrupt)
try {
  let health
  await expect.poll(async () => {
    health = await fetch(origin + '/api/health').then(r => r.json()).catch(() => null)
    return health?.buildId
  }, { timeout: 15000 }).toBeTruthy()
  checkBuild(health.buildId)
  storageState = await registerBrowser(origin, dir('data'))
  console.log('Caffold', health.buildId)
  browser = await chromium.launch({handleSIGINT:false,handleSIGTERM:false})
  const args=process.argv.slice(2)
  const requested=sample?['sample']:args.filter(a=>!a.startsWith('--'))
  const themes=args.includes('--dark')?['dark']:args.includes('--light')||sample?['light']:['light','dark']
  if(sample)groups.sample=(browser,url)=>board(browser,url,'review')
  for(const name of requested)assert(Object.hasOwn(groups,name),name)
  for (const [group,run] of Object.entries(groups)) {
    if(interrupted)break
    if (requested.length && !requested.includes(group)) continue
    const path=join(manifests,group+'.json')
    if(group==='share'){
      if(!themes.includes('light'))continue
      theme='light'
      const share=await run(browser,origin)
      await writeFile(path,JSON.stringify({build:health.buildId,browser:browser.version(),commit,share},null,2)+'\n')
      continue
    }
    const subset=group==='development' && (args.includes('--laptop')?laptop:args.includes('--phone')?phoneScreens:null)
    if(subset || themes.length===1){
      const old=JSON.parse(await readFile(path,'utf8').catch(e=>{if(e.code==='ENOENT')return '{"frames":{}}';throw e}))
      for(const [id,f] of Object.entries(old.frames)){
        const previous=f.theme??(id.match(/-dark(-compact)?$/)?'dark':'light')
        if(subset)frames[id]=f
        else if(!themes.includes(previous))frames[id]={...f,theme:previous}
      }
    }
    try {
      for(theme of themes)await (subset||run)(browser,origin)
    } catch(error) {
      if(interrupted)break
      console.error('Capture failed',locale,group,theme,error.message.slice(0,500))
      process.exitCode=1
      for(const context of browser.contexts())await context.close()
      for(const k of Object.keys(frames))delete frames[k]
      compact=false
      continue
    }
    await writeFile(path,JSON.stringify({build:health.buildId,browser:browser.version(),frames},null,2)+'\n')
    for(const k of Object.keys(frames)) delete frames[k]
  }
} finally {
  await browser?.close()
  if (server.exitCode === null && server.signalCode === null && server.pid) {
    server.kill('SIGTERM')
    await once(server, 'exit')
  }
  await rm(sandbox, { recursive: true, force: true })
}

// Uses the same isolation approach as video/film-locales/capture.mjs. Product e2e helpers, Apache-2.0.
// Only synthetic records from this file and tools/fixtures.mjs enter the UI.
import assert from 'node:assert/strict'
import { spawn,  } from 'node:child_process'
import { once } from 'node:events'
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { product as release, commit, checkProduct, checkBuild } from '../../tools/product.mjs'
import { captureFonts, renderedFonts } from '../../fonts/capture.mjs'
import {locale,tr} from './sample.mjs'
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
  ['muse','muse-ember-1.1','muse-ember-1.1','high']
]
const catalog={models:castModels.map(([provider,model,displayName,defaultEffort])=>({
  provider,model,displayName,defaultEffort,description:null,isDefault:true,
  efforts:defaultEffort==='high'?['medium','high']:['medium','high','xhigh'],speeds:[],supportsAutoMode:provider==='claude'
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
    ...baseAgent, taskId, title: tr('Homepage layout'), cwd: project, cwdPath: project, relativeCwd: '',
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
    baseURL, viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2,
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
  await json(/\/api\/bots(?:\?|$)/, bots.map(bot => ({ ...activeListTask(bot), botId: bot.botId })))
  const initial = snapshot(0)
  await json(/\/api\/tasks(?:\?|$)/, activeTaskProjection([initial.task, ...cast.slice(1)]))
  return { page, json }
}


const id = n => '019b0c2e-7d41-7a3e-9f20-' + (100000000000 + n)
const bots = ['Caffold PM', 'Build watch', 'Gathering planner', 'Shopping assistant'].map((title, i) => ({
  ...snapshot(0).task, worktree:null, taskId: id(100 + i), botId: id(i), title:i?tr(title):title, updatedMs: now - i * 840000, recencyMs: now - i * 840000,
  lastCompletedMs: now - i * 840000,
}))
const [pm, watch, planner, shopper] = bots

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
    add(type,{text:typeof text==='string'?tr(text):text.localized,phase:'final',...extra})
  }
  add('turn_completed',{status:'completed'})
  return {...snapshot(0),task,taskId:task.taskId,events}
}
async function openTask(page,json,data) {
  if (data.task.title===tr('Run the project')) {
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

import {boardData as originalBoard,key,title,option,schedule as rawSchedule,weekly} from './fixtures.mjs'
import {createHash} from 'node:crypto'
const {default:sharp}=await frontend('node_modules/sharp/dist/index.cjs')
const {prompt:weeklyPrompt,...weeklyRow}=rawSchedule
const schedule={...weeklyRow,name:tr(weeklyRow.name)}
// Opening a linked schedule or a past run fetches its details separately.
function weeklyDetail(json,botId,row) {
  return json(`**/api/bots/${botId}/schedules/${row.scheduleId}`,{
    ...row,prompt:tr(weeklyPrompt),active:true,previousScheduleId:null,nextScheduleId:null,
    dtstart:`TZID=${row.timeZone}:${row.startLocal.replace(/[-:]/g,'')}00`,
    rrule:'FREQ=WEEKLY;BYDAY=MO',
  })
}
function boardData(...args){
  const graph=originalBoard(...args)
  for(const list of [graph.labels,graph.labelSections,graph.lists,graph.boxes])for(const row of list)row.name=tr(row.name)
  for(const row of graph.issues)row.title=tr(row.title)
  return graph
}
const home=snapshot(0).task
const translate={...home,taskId:id(2058),title:tr('German translation'),worktree:{...tree,branch:'translation-de',rootPath:'Workspace/worktrees/translation-de'}}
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
      'source-package':[410,332],'diff-homepage':[410,420],'diff-translation':[410,340],
      'diff-readme':[612,350],'bot-files':[410,400],subscriptions:[410,390],
    }[name]??[410,650]
    name+='-compact'
    await page.setViewportSize({width:view[0],height:view[1]})
    await page.waitForTimeout(450)
  }
  if(waitText) await expect(page.getByText(tr(waitText),{exact:false}).filter({visible:true}).first()).toBeVisible({timeout:3800})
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
    const fonts=await renderedFonts(page,page.getByText(tr(title),{exact:true}).filter({visible:true}).first(),locale)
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
async function board(browser,url,phase,small=false) {
  const {page,json}=await openPage(browser,url,small?{width:652,height:phase==="weekly-map"?786:628}:phase==="weekly"?{width:912,height:650}:{width:1140,height:585})
  const owner=phase.startsWith('gathering')?planner:pm
  const botId=owner.botId
  const graph=boardData(botId,cast.map(task=>activeListTask(task)),phase)
  if(small && phase==='weekly-map')graph.issues.forEach((card,i)=>{card.column=i%2;card.row=Math.floor(i/2)})
  const schedules=phase.startsWith('weekly')?[schedule]:[]
  if(phase==='weekly')await weeklyDetail(json,botId,schedule)
  await json('**/api/bots/*/closed-issues*',{issues:[],nextCursor:null})
  await page.route('**/api/bots/*/issues/*',r=>{
    const issueId=new URL(r.request().url()).pathname.split('/').pop()
    const i=graph.issues.find(i=>i.issueId===issueId)
    const description=phase==='weekly'?'Compare with the last Monday note. Report only integration changes.':'A keeps the intro first. B moves the video above it. Open Homepage layout and choose before the phone check.'
    return r.fulfill({json:{...graph,issues:[{...i,description:tr(description)}],neighbors:graph.issues.filter(x=>x!==i)}})
  })
  await openTask(page,json,{...detail(owner,[]),events:[]})
  await page.getByRole('button',{name:tr('Board'),exact:true}).click()
  await page.waitForFunction(()=>window.__botBoardSource?.readyState===1 && window.__botScheduleListSource?.readyState===1,null,{timeout:5000})
  await page.evaluate(({botId,graph,schedules})=>{
    window.__botScheduleListSource.emit('bot-schedule-list-snapshot',{botId,schedules})
    window.__botBoardSource.emit('bot-board-snapshot',graph)
  },{botId,graph,schedules})
  const card=page.locator('caffold-issue-graph [data-issue="'+(phase==='after'?key(5):graph.issues[0].issueId)+'"]').first()
  await expect(card).toBeVisible()
  await page.waitForTimeout(480)
  if (phase!=='weekly') {
    const b=await card.boundingBox()
    await page.mouse.move(220,300)
    await page.mouse.wheel(b.x-(small?49:phase==='weekly-map'?178:graph.lists.length?182:270),b.y-(small?268:phase==='map'||phase.startsWith('parallel')?257:182))
    await page.waitForTimeout(255)
  }
  if(small){await still(page,'board-'+phase+'-compact');await page.context().close();return}
  if(phase!=='weekly') await still(page,'board-'+phase)
  if(phase==='review' || phase==='weekly') {
    await card.click()
    await expect(page.locator('caffold-bot-board caffold-content-dialog .body')).toBeVisible()
    await still(page,phase==='weekly'?'weekly-issue':'pm-issue',phase==='weekly'?weekly:title)
    if (phase==='weekly'){
      const body=page.locator('caffold-bot-board caffold-content-dialog .body')
      await body.getByRole('button',{name:tr('Monday')}).click()
      await expect(body.locator('dl')).toContainText(schedule.timeZone)
      await expect(body.getByText(tr(weeklyPrompt),{exact:true})).toBeVisible()
      await still(page,'weekly-time')
    }
  }
  await page.context().close()
}
async function projectScenes(browser,url){
  for (const phase of ['map','review','after']) await board(browser,url,phase)
  await chat(browser,url,'pm-choice',home,[
    user('Show me two mobile layouts for the homepage.'),
    bot('**A · Intro first** — Shorten the introduction and keep it above the video.\n\n**B · Video first** — Move the full intro below the player. The play button stays in view.'),
    user(option),bot('I’ll apply layout B in Homepage.tsx and check the phone view.')
  ],'I’ll apply')
  await chat(browser,url,'pm-report',pm,[
    user('Follow Homepage layout.'),bot('Subscribed. I’ll check the screenshot before moving the card.'),
    message('Layout B is ready. The 390 × 844 capture shows the full play button.',{fromTaskId:taskId},233),
    bot('**Mobile review · B passed**\n\nI checked the 390 × 844 screenshot from [Homepage layout](/tasks/'+taskId+'). Playback is visible before scrolling. I moved **Choose a mobile layout** to Shipped.\n\nNext card → [Review tablet layout](/bots/'+pm.botId+'/board?issue='+key(5)+')')
  ],'B passed')
}
async function delivery(browser,url){
  for (compact of [false,true]) {
    await chat(browser,url,'bot-trace',pm,[
      user('I haven’t heard back. Check that my layout request arrived and show me the conversation.'),
      bot('It arrived. [Homepage layout](/tasks/'+taskId+') is preparing both options. I’ll let you know when they reply.')
    ],'Homepage layout',{width:980,height:570})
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
  await json(/\/api\/bots(?:\?|$)/,[])
  await page.goto('/bots')
  const add=page.locator("caffold-bot-navigator").getByRole("button",{name:tr("New bot")})
  await add.click()
  await page.locator("caffold-bot-new:visible textarea[name=prompt]").fill(tr("Your name is Caffold PM. Coordinate reviews for our website."))
  await still(page,'bot-new')
  await json(/\/api\/tasks(?:\?|$)/,activeTaskProjection([]))
  await page.goto('/tasks/new?cwd='+project)
  const form=page.locator('.task-new-form')
  await form.locator('textarea[name="prompt"]').fill(tr("What command starts this project locally? Show me the file and line where it’s defined."))
  await still(page,'task-new')
  await form.locator('.task-model-button').click()
  await expect(form.locator('.task-model-popover').getByRole('button',{name:'Claude',exact:true})).toBeVisible()
  await still(page,'agents')
  await page.context().close()
  await chat(browser,url,'bot-delegate',pm,[
    user('I want the video visible as soon as I open caffold-website on my phone. Show me two layouts.'),
    bot('I put [Choose a mobile layout](/bots/'+pm.botId+'/board?issue='+key(1)+') and “Check playback at 390 px” on the board. I asked [Homepage layout](/tasks/'+taskId+') for both options. Once you pick one, I’ll review the playback screenshot.')
  ],'Homepage layout')
  await chat(browser,url,'first-result',{...home,worktree:null,title:tr('Run the project')},[
    user('What command starts this project locally? Show me the file and line where it’s defined.'),
    bot('Run **npm run dev** in the project folder. Line 5 of `package.json` defines the `dev` script as `vite`.')
  ],'vite')
}

async function planning(browser,url){
  await board(browser,url,'weekly')
  await chat(browser,url,'weekly-report',pm,[
    user('Show a sample report using the last two Monday notes before we schedule the next run.'),
    bot('**Example · 14 Dec 2026**\n\nBaseline 7 Dec: sample A → sample B. [Codex CLI releases](https://github.com/openai/codex/releases) · simulated change.\n\nThe example adds a required option. Our launch command lacks it. **Decision:** test the option in a sandbox before upgrading. I saved the comparison in Notes. No code changed.')
  ],'Baseline')
  const note=await showNote(browser,url,planner,904,'Gathering plan','gathering-note','12 guests',
    '# Saturday lunch\n\nGathering planner · Confirmed headcount\n\n- **12 guests**\n- **2 vegetarian** meals included in the total\n- One sandwich per guest\n')
  await chat(browser,url,'shopping',shopper,[
    user('Read Bots / Gathering plan. Make a sandwich list for everyone.'),
    bot('From [Gathering plan](/notes/'+note.id+') · 12 guests, including two vegetarians.\n\n**Shopping list**\n\n- 10 regular sandwiches\n- 2 vegetarian sandwiches\n\nTotal: 12. One per person.')
  ],'10 regular')
}


const target=[
  'import { Player } from "./Player"',
  '',
  'export function ProductVideo() {',
  '  return (',
  '    <Player',
  '      title="'+tr('Meet Caffold')+'"',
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
  'readme':['README.md',['# '+tr('Website'),'','## '+tr('Local development'),''],3,'',tr('Run `npm run dev` to start the development server.')]
}
const laptopView={width:1024,height:640}
// Only the status bar sits outside the app in the 430 × 932 phone display.
const phoneView={width:430,height:873}
async function review(browser,url,name,phone=false){
  const [path,lines,i,before,after]=files[name]
  const desktop=name==='homepage'&&!compact?laptopView:{width:1050,height:540}
  const {page,json}=await openPage(browser,url,phone?phoneView:desktop,phone)
  await installManualLanguageServers(page)
  const item=name==='translation'?translate:name==='readme'?{...home,title:tr('Run the project'),worktree:{...tree,branch:'main',rootPath:project,linked:false}}:home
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
  const linesInChat=[user('Show me the change before commit.'),bot({localized:tr('Changed {file} on `{branch}`. No commit.').replace('{file}',path).replace('{branch}',repository.branch)})]
  await openTask(page,json,detail(task,linesInChat))
  await page.getByRole('button',{name:tr('Working Tree'),exact:true}).click()
  const review=page.locator('caffold-task-review')
  await review.locator('button[data-file-tree-relative-path="'+path+'"]').click()
  await expect(review.locator('caffold-diff-viewer .diff-row').first()).toBeVisible()
  await still(page,phone?'phone-diff':'diff-'+name)
  if(phone){
    const symbol=review.locator('caffold-diff-viewer .diff-row[data-new-line="4"] .code-name').filter({hasText:/^ProductVideo$/}).first()
    await symbol.tap()
    await still(page,'phone-menu','Go to definition')
    await review.locator('caffold-code-name-menu').getByRole('button',{name:tr('Go to definition')}).tap()
    await expect(page).toHaveURL(/view=source.*ProductVideo\.tsx.*line=3/)
    await expect(review.locator('caffold-code-viewer .code-name').filter({hasText:/^ProductVideo$/}).first()).toBeVisible()
    await still(page,'phone-definition')
  }
  await page.context().close()
}
const exchange=[user('Move the intro below the video.'),bot('I moved ProductVideo above Intro in Homepage.tsx. No commit.'),
  user('Check at 390 px. Is the play button visible without scrolling? Send the screenshot and result.')]
async function laptop(browser,url){
  await review(browser,url,'homepage')
  await chat(browser,url,'desktop-request',home,exchange,'Check at 390',laptopView)
}
async function phoneScreens(browser,url){
  await review(browser,url,'homepage',true)
  await chat(browser,url,'phone-request',home,exchange,'Check at 390',phoneView,true)
}
async function development(browser,url){
  await chat(browser,url,'parallel',home,[
    user('Show the separate worktrees for homepage and translation before review.'),
    bot('**Homepage layout** → `homepage`\n\n**German translation** → `translation-de`\n\nEach has its own working directory. Open Working Tree in each Task before merging.')
  ],'Each has')
  await laptop(browser,url)
  for(const name of Object.keys(files))if(name!=='homepage')await review(browser,url,name)
  await phoneScreens(browser,url)
}

async function zones(browser,url){
  for(const name of ['parallel','parallel-done','mobile','mobile-done','weekly-map','gathering','gathering-done'])await board(browser,url,name)
  await chat(browser,url,'desktop-result',home,[
    user('Move the intro below the video.'),bot('I moved ProductVideo above Intro in Homepage.tsx. No commit.'),
    user('Check at 390 px. Is the play button visible without scrolling? Send the screenshot and result.'),
    bot('**390 × 844 · Passed** — The full play button is visible above the fold. Sent the capture to Caffold PM for [playback review](/bots/'+pm.botId+'/board?issue='+key(2)+'). No commit.')
  ],'Passed')
}
async function actions(browser,url){
  const {page,json}=await openPage(browser,url,{width:1000,height:580})
  const running={...schedule,startLocal:'2026-12-07T09:00'}
  await weeklyDetail(json,pm.botId,running)
  await json('**/api/bots/*/schedule-runs*',{runs:[{runId:id(510),schedule:running,
    scheduledAt:'2026-12-14T00:00:00Z',attemptedAt:'2026-12-14T00:00:02Z',result:'accepted',reason:null}],nextCursor:null})
  await openTask(page,json,detail(pm,[user('Follow Homepage layout.'),bot('Subscribed. I will review the capture before moving the card.')]))
  await page.waitForFunction(()=>window.__botTaskListSource?.readyState===1)
  await page.evaluate(list=>window.__botTaskListSource.emit('bot-task-list-snapshot',list),
    {botId:pm.botId,sections:[{id:'website',name:'caffold-website',tasks:[activeListTask(home)]}],unsectioned:[]})
  await page.locator('caffold-bot-subscribed-tasks').getByRole('button',{name:tr('Subscribed Tasks')}).click()
  await still(page,'subscriptions','Homepage layout')
  await page.keyboard.press('Escape')
  const automation=page.locator('caffold-bot-automation')
  await page.evaluate(list=>window.__botScheduleListSource.emit('bot-schedule-list-snapshot',list),{botId:pm.botId,schedules:[running]})
  await automation.locator('[popovertarget="automation"]').click()
  await still(page,'automation','Monday')
  await automation.locator('.history').click()
  await automation.locator('.run').first().click()
  await expect(automation.locator('.details dl')).toContainText(running.timeZone)
  await still(page,'history','Monday')
  await page.context().close()
}
async function resources(browser,url){
  const {page,json}=await openPage(browser,url,{width:1000,height:575})
  await mkdir(dir('work/'+project+'/materials'),{recursive:true})
  await writeFile(dir('work/'+project+'/materials/Brief.md'),tr('# Homepage review\n\n- **B** · Video before introduction\n- Check playback at 390 px\n- Next: review tablet layout'))
  await json('**/api/bots/*/files-root',{path:project+'/materials'})
  await openTask(page,json,detail(pm,[user('Keep the review brief.'),bot('I saved Brief.md in Files.')]))
  await page.locator('caffold-bot-header').getByRole('button',{name:tr('Files'),exact:true}).click()
  await page.locator('caffold-bot-files').getByText('Brief.md',{exact:true}).first().click()
  await still(page,'bot-files','Homepage review')
  await page.context().close()
}
async function evidence(browser,url){
  const {page,json}=await openPage(browser,url,{width:1030,height:550})
  await writeFile(dir('work/'+project+'/package.json'),JSON.stringify({name:'caffold-website',private:true,scripts:{dev:'vite'}},null,2))
  await openTask(page,json,detail({...home,title:tr('Run the project'),worktree:null},[user('How do I run the project?'),bot('Check package.json line 5 for npm run dev.')]))
  await page.getByRole('button',{name:new RegExp('^('+tr('Working Tree')+'|'+tr('Review')+')$')}).first().click()
  await page.getByText('package.json',{exact:true}).first().click()
  await still(page,'source-package','vite')
  await page.context().close()
}
async function closed(browser,url){
  const {page,json}=await openPage(browser,url,{width:1030,height:555})
  const graph=boardData(pm.botId,[activeListTask(home)],'after')
  const card=graph.issues.shift()
  await json('**/api/bots/*/closed-issues*',{issues:[{...card,labels:graph.labels.filter(l=>card.labelIds.includes(l.labelId)),listId:null,listPosition:null,closedAt:new Date(now-50000).toISOString()}],nextCursor:null})
  await openTask(page,json,{...detail(pm,[]),events:[]})
  await page.getByRole('button',{name:tr('Board'),exact:true}).click()
  await page.waitForFunction(()=>window.__botBoardSource?.readyState===1)
  await page.waitForFunction(()=>window.__botScheduleListSource?.readyState===1)
  await page.evaluate(g=>{
    window.__botScheduleListSource.emit('bot-schedule-list-snapshot',{botId:g.botId,schedules:[]})
    window.__botBoardSource.emit('bot-board-snapshot',g)
  },graph)
  await page.waitForTimeout(900)
  await page.locator('[popovertarget="closed"]').click()
  await page.waitForTimeout(300)
  await still(page,'closed',title)
  await page.context().close()
}
async function menus(browser,url){
  const {page,json}=await openPage(browser,url,{width:1060,height:630})
  await openTask(page,json,detail(home,[user('Which change is ready?'),bot('Homepage.tsx puts ProductVideo first on the homepage branch. Ready for review.')]))
  await page.getByRole('button',{name:tr('Task list actions')}).click()
  await still(page,'task-menu','New Task')
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:tr('Task details')}).click()
  await still(page,'task-details','Archive task')
  await page.keyboard.press('Escape')
  await page.keyboard.press('f')
  await still(page,'action-hints')
  await page.keyboard.press('Escape')
  await json(/\/api\/caffold\/update(?:\?|$)/,{version:'0.36.0',latestRelease:{version:'0.36.0',url:'https://github.com/panarch/caffold/releases/tag/v0.36.0'},updateAvailable:false})
  await page.goto('/settings/about')
  await still(page,'about','0.36.0')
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
async function showNote(browser,url,owner,number,name,scene,text,content){
  const {page,json}=await openPage(browser,url,{width:965,height:575})
  const dir={id:id(903),name:'Bots',parentId:null,updatedAtMs:now}
  const note={id:id(number),directoryId:dir.id,name:tr(name),updatedAtMs:now}
  const author={taskId:owner.taskId,displayName:owner.title,state:'active'}
  await page.route(/\/api\/notes(?:\?|$)/,route=>route.fulfill({json:new URL(route.request().url()).searchParams.get('directoryId')===dir.id
    ? {directories:[],notes:[note]} : {directories:[{...dir,directoryCount:0,noteCount:1}],notes:[]}}))
  await json('**/api/notes/'+note.id,{...note,createdAtMs:now,updatedBy:author,createdBy:author,version:1,location:[dir],
    content:tr(content)})
  await page.goto('/notes/'+note.id)
  await still(page,scene,text)
  await page.context().close()
  return note
}

async function results(browser,url){
  await showNote(browser,url,pm,905,'Codex CLI check','weekly-note','21 Dec',
    '# Weekly check · Sample\n\n[Codex CLI releases](https://github.com/openai/codex/releases) · fictional versions\n\n| Monday | Baseline | Impact |\n| --- | --- | --- |\n| 7 Dec | A | None |\n| 14 Dec | B | New required option |\n\n**Next · 21 Dec at 09:00 Asia/Seoul**\n\nTest the launch command before upgrading.')
  for(const task of cast){
    const {page,json}=await openPage(browser,url,{width:486,height:570})
    await openTask(page,json,detail({...task,cwd:task.worktree.rootPath,cwdPath:task.worktree.rootPath},[
      user('Show your branch and changed file.'),
      bot({localized:tr('**{branch}** · {file} only. No commit.').replace('{branch}',task.worktree.branch).replace('{file}',task===home?'src/Homepage.tsx':'locales/de.json')})
    ]))
    await page.getByRole('button',{name:tr('Task details')}).click()
    await page.locator('[data-task-info-field="location"]').first().click()
    await still(page,'branch-'+task.worktree.branch,'Archive task')
    await page.context().close()
  }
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
    selected:'jev',criteria:'',jev:{keyConfigured:true,lastCheck:{ok:true,message:null}},
    openai:{keyConfigured:false,lastCheck:null},
  })
  for (const section of ['fonts','decision-model','language-servers']) {
    await page.goto('/settings/'+section)
    const panel=page.locator('caffold-settings-'+section+'-page')
    await expect(panel).toBeVisible()
    await expect(panel).toContainText({'fonts':'Pretendard','decision-model':'Jev','language-servers':'homepage'}[section])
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
const groups={...(locale==='en'?{manual:async (...args)=>{for(const run of Object.values(extras))await run(...args)}}:extras),help,results,boards,menus,projectScenes,onboarding,delivery,planning,development,zones,actions,resources,evidence,closed,narrow}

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
    CAFFOLD_MUSE_BIN: dir('no-muse'), CAFFOLD_LATEST_RELEASE_URL: 'http://127.0.0.1:9/',
  },
})
// Let the finally block stop this locale's server and remove its temporary data.
let browser, interrupted = false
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

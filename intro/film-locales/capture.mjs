// Run with the prepared, locked product checkout.
import { stripTypeScriptTypes } from 'node:module'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import {lang,dict,tr,frameData,lanes,states,id,roster,spaces} from './fixture.mjs'
import {rtl} from './strings.mjs'
import {theme,dark,root} from './mode.mjs'
import { productFor } from '../../tools/product.mjs'
import { embeddedFont, locales as regional } from '../../fonts/prepare.mjs'
import { captureFonts } from '../../fonts/capture.mjs'
const { product: release, commit, checkProduct, checkBuild } = productFor('intro')
checkProduct()
const dirText=rtl(lang)?'rtl':'ltr'
const englishLight=lang==='en'&&!dark
const viewport={width:1280,height:720}
const here = resolve(import.meta.dirname, '..')
const output = resolve(import.meta.dirname,root,lang)
const frontend = path => import(pathToFileURL(join(release, 'frontend', path)))
const scope='pages/(task-workspace)/'
const taskScope=scope+'tasks/(detail)/'
const infoScope=taskScope+'(task)/components/summary/components/'
const copy={}
for(const part of [scope+'bots/(detail)/components/bot-header',taskScope+'components/header',scope+'notes/components/document',scope+'notes/components/navigator',infoScope+'info',infoScope+'info/components/actions','components/file-viewer/components/code-name-menu',taskScope+'(review)/layout',scope+'components/(conversation)/conversation-pane/components/conversation/active-turn']){
  const {copy:messages}=await frontend(part+'.locale.ts')
  for(const m of Object.values(messages))copy[m.en]=m[lang]
}
const ui=s=>{assert(copy[s],s);return copy[s]}
const { chromium } = await frontend('node_modules/playwright/index.mjs')
const { expect } = await frontend('node_modules/@playwright/test/index.mjs')
const { selectPlaywrightServerPort } = await frontend('tests/playwright-server-port.mjs')
const { registerBrowser } = await frontend('tests/register-browser.mjs')
const { installBrowserDefaults } = await frontend('tests/e2e/support/browser-defaults.js')
const {
  activeListTask, activeTaskProjection, canonicalTaskState, emitTaskDetailBootstrap,
  installEventSourceMock,
} = await frontend('tests/e2e/support/task-fixtures.js')

const {AGENT_MODELS_ROUTE,fulfillAgentModels}=await frontend('tests/e2e/support/agent-catalog-fixture.js')
const castModels=[
  ['codex','gpt-6.3-astra','GPT-6.3-Astra','xhigh'],
  ['claude','opus','Opus 5.5','xhigh'],
  ['antigravity','gemini-4-neon','Gemini 4 Neon','high'],
  ['grok','grok-4.7','Grok 4.7','xhigh'],
  ['copilot','mai-code-2','MAI Code 2','high'],
  ['muse','muse-ember-1.1','muse-ember-1.1','high'],
  ['goose',JSON.stringify(['openrouter','openai/gpt-4.1-nano']),'OpenRouter · GPT-4.1 Nano']
]
const catalog={models:castModels.map(([provider,model,displayName,defaultEffort])=>({
  provider,model,displayName,defaultEffort,description:null,isDefault:true,
  efforts:!defaultEffort?[]:defaultEffort==='high'?['medium','high']:['medium','high','xhigh'],speeds:[],supportsAutoMode:provider==='claude'
})),unavailable:[]}
const baseAgent = {provider:'codex',model:castModels[0][1],reasoningEffort:castModels[0][3]}

const taskId = '019b0c2e-7d41-7a3e-9f20-100000002057'
const turnId = 'intro-below'
const prompt = tr('Let’s go with the second one.')
const reply = tr('I’ll move the intro below the video.')
const now = Date.parse('2026-12-21T10:24:08Z')
const dpr = 3
const project = 'Workspace/caffold-website'
const tree = { rootPath:'Workspace/worktrees/homepage', repositoryRootPath:project, branch:'homepage', headSha:'b'.repeat(40), linked:true, relativeCwd:'' }
const event = (id, type, offset, fields) => ({
  id, taskId, type, summary: type.replaceAll('_', ' '),
  payload: { turnId: offset < -5000 ? 'layout-options' : turnId, itemId: id, ...fields },
  position: { anchorMs: now + offset, index: 0 },
  observedMs: now + offset,
})
const history = [
  event('brief', 'user_message', -120000, { text: tr('Show me two layouts for the homepage.') }),
  event('options', 'assistant_message', -60000, {
    text: tr('Which layout do you prefer?')+'\n\n![Homepage layouts](layouts.png)', phase: 'final',
  }),
  event('done', 'turn_completed', -59000, { status: 'completed' }),
]
const updates = [
  event('start', 'turn_started', -4000, { status: 'inProgress' }),
  event('choice', 'user_message', -3900, { itemId: 'prompt-b', text: prompt }),
  event('response', 'assistant_message', -1200, { phase: 'commentary', text: reply }),
  event('edit', 'command_execution', -100, { command: 'git diff -- src/Homepage.tsx', status: 'inProgress' }),
]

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

const applyFonts = await captureFonts(lang)
async function openPage(browser, baseURL, viewport, mobile = false, scale = mobile?dpr:1.5) {
  const context = await browser.newContext({
    baseURL, storageState, viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: scale,
    locale: lang, timezoneId: 'UTC', colorScheme: theme, reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  page.on('pageerror', error => console.error(error.message))
  await page.clock.setFixedTime(new Date(now))
  await page.addInitScript(theme => {
    localStorage.setItem('caffold:settings', JSON.stringify({
      themeMode: theme, uiTypefacePreset: 'geist-sans', interfaceScalePercent: 100,
      conversationTextPx: 22, codeTextPx: 15, codeTypefacePreset: 'geist-mono-nerd-font',
    }))
  },theme)
  await installBrowserDefaults(page)
  await applyFonts(page)
  await page.route('**/*',async route=>{
    const req=route.request()
    if(req.resourceType()!=='document'||new URL(req.url()).origin!==baseURL)return route.fallback()
    const response=await route.fetch()
    const body=(await response.text()).replace(/<html lang="[^"]*" dir="[^"]*">/,'<html lang="'+lang+'" dir="'+dirText+'">')
    await route.fulfill({response,body})
  })
  await installEventSourceMock(page, { autoOpen: true })
  await page.route(AGENT_MODELS_ROUTE,r=>fulfillAgentModels(r,{json:catalog}))
  const json = (pattern, data) => page.route(pattern, route => route.fulfill({ json: data }))
  await json('**/api/server/settings', { displayLocale: lang, name: 'Caffold', icon: 'default', icons: [] })
  await json('**/api/current-plan?*', { status: 'absent', watchPath: project, plan: null, problems: [] })
  await json(/\/api\/workspaces(?:\?|$)/, workspaces)
  const initial = snapshot(0)
  await json(/\/api\/tasks(?:\?|$)/, activeTaskProjection([initial.task, ...cast.slice(1)]))
  return { page, json }
}


async function openDevice(browser, baseURL, viewport, layouts) {
  const { page, json } = await openPage(browser, baseURL, viewport, true)
  const initial = snapshot(0)
  await json('**/api/tasks/' + taskId, initial)
  await json('**/api/tasks/' + taskId + '/prompts',
    { taskId, turnId, userMessageId: 'prompt-b', steered: false, revision: 3 })
  await page.route(/\/api\/(task-)?image\?/, route =>
    route.fulfill({ body: layouts, contentType: 'image/png' }))
  await page.goto('/tasks/' + taskId)
  await emitTaskDetailBootstrap(page, initial)
  await expect(page.locator('html')).toHaveAttribute('lang', lang)
  await expect(page.locator('img[alt="Homepage layouts"]')).toBeVisible()
  await page.locator('img[alt="Homepage layouts"]').evaluate(img => img.decode())
  return page
}

async function measure(locator) {
  return locator.evaluate(element => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const rect = element.getBoundingClientRect()
    const { font, lineHeight } = getComputedStyle(element)
    return { x: rect.x, y: rect.y, w: rect.width, h: rect.height, font, lineHeight,
      lines: Array.from(range.getClientRects(), r => [r.x, r.y, r.width, r.height]) }
  })
}

// The still must contain the area *behind* each live spinner. Hiding just
// the painted ring preserves layout, selection, background and chip size.
async function plateImage(page,name,meta){
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
  const rings='.task-status-spinner, .task-run-group-spinner, .task-picker-spinner'
  const spinners=await page.locator(rings).evaluateAll(elements=>elements.flatMap((e,index)=>{
    if(!e.checkVisibility({visibilityProperty:true,opacityProperty:true}))return []
    const r=e.getBoundingClientRect(), style=getComputedStyle(e)
    if(!r.width||r.right<0||r.left>=innerWidth||r.top>=innerHeight||r.bottom<0)return []
    const cx=r.x+r.width/2,cy=r.y+r.height/2
    // Modal backdrops and panels can obscure another running Task.
    let target=document.elementFromPoint(cx,cy)
    while(target?.shadowRoot){
      const child=target.shadowRoot.elementFromPoint(cx,cy)
      if(!child||child===target)break
      target=child
    }
    let seed=''+index,alpha=1,visible=false
    for(let node=e;node;node=node.parentElement??node.getRootNode().host){
      // The keyboard switcher puts its hint layer over the entire dialog.
      if(target===node||node.classList.contains('task-switcher-row-status'))visible=true
      if(node.task?.taskId)seed=node.task.taskId
      if(node.dataset.taskId)seed=node.dataset.taskId
      alpha*=Number(getComputedStyle(node).opacity)
    }
    if(!visible) return []
    const phase=Array.from(seed).reduce((a,ch)=>(a*31+ch.charCodeAt(0))%997,0)/997
    return [{cx,cy,d:r.width,stroke:parseFloat(style.borderTopWidth)*r.width/e.offsetWidth,
      color:style.borderTopColor,alpha,phase}]
  }))
  if(spinners.length){
    meta.spinners=spinners
    console.log('Animated',name,spinners.length)
  }
  return page.screenshot({path:join(output,name+'.png'),animations:'disabled',caret:'hide',
    style:rings+' { visibility: hidden !important }'})
}


async function shoot(page, name, count) {
  const elapsed = { draft: 0, sent: 1000, tablet: 2000, reply: 4000, work: 5000 }[name]
  await page.clock.setFixedTime(new Date(now - 4000 + elapsed))
  if (count) {
    await page.evaluate(detail => {
      window.__caffoldTaskSse.source(detail.taskId).emit('task-sync', {
        taskId: detail.taskId, revision: detail.revision, detail, reason: 'canonical',
      })
    }, snapshot(count))
    const row = page.locator('[data-event-id="choice"] caffold-user-message')
    await expect(row).toHaveCount(1)
    await expect(row).not.toHaveAttribute('data-delivery-state', /.+/)
    await expect(row.locator('.task-user-message-text')).toHaveText(prompt)
    await expect(page.locator('.task-turn-active')).toHaveAttribute('data-turn-id', turnId)
    const duration=page.locator('.task-turn-active-duration')
    // The timer updates independently of the message and command rows.
    if(englishLight)await expect(duration).toHaveText('Working for '+elapsed/1000+'s')
    else await expect(duration).toBeVisible()
    if (count >= 3) await expect(page.getByText(reply, { exact: true })).toBeVisible()
    if (count === 4) await expect(page.locator('.task-turn-active-state')).toHaveText(ui('Running command'))
  }
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  const image = page.locator('img[alt="Homepage layouts"]')
  const metrics = { ...page.viewportSize(), image: await image.boundingBox() }
  metrics.send = await page.locator('.task-follow-up-form .task-primary-action-button').boundingBox()
  metrics.scroller = await page.locator('.task-conversation-scroll').boundingBox()
  if (count) {
    const choice = page.locator('[data-event-id="choice"]')
    metrics.text = await measure(choice.locator('.task-user-message-text'))
    metrics.bubble = await choice.locator('.task-user-message-content').boundingBox()
    metrics.status = await page.locator('.task-turn-active').boundingBox()
    metrics.header = await choice.locator('.task-user-message-header').boundingBox()
    if (count >= 3) metrics.reply = await measure(page.getByText(reply, { exact: true }))
  }
  console.log(name, metrics.text?.lines, metrics.reply?.lines)
  await audit(page,name)
  await plateImage(page,name,metrics)
  return metrics
}


const bots = Object.values(roster).map((bot, i) => ({
  ...snapshot(0).task, worktree:null, ...bot, updatedMs:now-i*840000, recencyMs:now-i*840000,
  lastCompletedMs:now-i*840000,
}))
const pm=bots.find(b=>b.botId===roster['Caffold PM'].botId)
const watch=bots.find(b=>b.botId===roster['Build watch'].botId)
const workspaces=spaces.map(({workspaceId,name})=>({workspaceId,name,
  bots:bots.filter(bot=>bot.workspaceId===workspaceId)
    .map(bot=>({...activeListTask(bot),botId:bot.botId,workspaceId}))
}))
async function showBoard(page,graph,schedules){
  await page.evaluate(({graph,schedules})=>{
    const {workspaceId}=graph
    window.__botScheduleListSource.emit('workspace-schedule-list-snapshot',{workspaceId,schedules})
    window.__botBoardSource.emit('workspace-board-snapshot',graph)
  },{graph,schedules})
}

const { enterActionHints } = await frontend('tests/e2e/support/action-hints.js')

const {graph:source}=frameData(0)
const key = n => source.issues.find(i => i.issueId === id(n))
assert.equal(key(1057).taskId, taskId)
assert.equal(key(1044).taskId, taskId)
// The navigator and board must name the linked Task alike, even when its
// parent issue has a different title.
const makeTask = (n,active=false,cwd=project) => {
  const {taskId,title}=source.tasks.find(t=>t.taskId===key(n).taskId)
  return {
    ...snapshot(0).task, taskId, title,
    cwd,cwdPath:cwd,worktree:null,updatedMs:now-n*100,recencyMs:now-n*100,
    ...active ? canonicalTaskState('active',{turnId:'job',startedAtMs:now-14000,latestTurnStatus:'inProgress'}) : {},
  }
}
const cast = [snapshot(0).task,makeTask(1035),makeTask(1034),makeTask(1097,true),
  makeTask(12160,false,'Workspace/locales'),makeTask(1049,false,'Workspace/docs'),makeTask(1050,false,'Workspace/docs')]
const [home,,design] = cast
const translations={...tree,rootPath:'Workspace/worktrees/translations',branch:'translations'}
Object.assign(cast[3],{worktree:translations,cwd:translations.rootPath,cwdPath:translations.rootPath})
design.worktree={...tree,branch:'layout-options',rootPath:'Workspace/worktrees/options'}
const frames = {}
const active = process.argv.slice(2)
async function audit(page,name){
  const text=await page.locator('body').innerText()
  const controls=await page.locator('.task-model-button:visible').evaluateAll(els=>els.map(e=>({
    text:e.innerText,label:e.getAttribute('aria-label'),client:e.clientWidth,scroll:e.scrollWidth,
    box:e.getBoundingClientRect().toJSON()
  })))
  assert.doesNotMatch(text+JSON.stringify(controls),/5\.6[ -]sol|gemini 3\.8|mai code 2 flash|\bsol\b|\blow\b|opus\s+5(?!\.5)/i)
  for(const button of controls)assert.ok(button.scroll<=button.client+1,name+' composer overflow')
  if(controls.length)console.log(name,controls.map(c=>[c.text,c.label,c.client,c.scroll]))
}
async function still(page,name,tags={}) {
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  })
  const meta = { ...page.viewportSize(), dpr:await page.evaluate(()=>devicePixelRatio) }
  for (const [key,l] of Object.entries(tags)) {
    await expect(l).toBeVisible()
    meta[key] = await l.boundingBox()
    if (key==='line') meta.run=(await measure(l)).lines.at(-1)
    if(key==='linkedText'||key==='targetName'){
      const [x,y,width,height]=(await measure(l)).lines.at(-1)
      meta[key]={x,y,width,height}
    }
    if(key==='branch'&&name.startsWith('patch')){
      // The dirty marker is a separate text node.
      const boxes=(await measure(l)).lines
      const [x,y,,height]=boxes[0]
      meta.branch={x,y,width:Math.max(...boxes.map(b=>b[0]+b[2]))-x,height}
    }
  }
  await audit(page,name)
  await expect(page.locator('html')).toHaveAttribute('lang',lang)
  await expect(page.locator('html')).toHaveAttribute('dir',dirText)
  const pane=page.locator('.task-conversation-scroll:visible').first()
  if(await pane.count())meta.panel=await pane.boundingBox()
  if(!meta.panel&&await page.locator('.task-new-form:visible').count()){
    meta.panel=await page.locator('.task-new-form').first().evaluate(el=>{
      for(let n=el;n;n=n.parentElement){
        const r=n.getBoundingClientRect()
        if(r.x>0&&Math.abs(r.right-innerWidth)<1&&r.width>=500)return r.toJSON()
      }
      const split=el.closest('main')?.getBoundingClientRect()
      if(split?.x>0)return split.toJSON()
    })
  }
  if(meta.dpr===1.5)assert.equal(meta.width*meta.dpr,1920)
  if(meta.dpr===1.5)assert.equal(meta.height*meta.dpr,1080)
  const nav=page.locator('nav.task-workspace-navigation:visible').first()
  if(await nav.count()){
    const selected=nav.locator('button[aria-current]')
    meta.nav=await nav.boundingBox()
    meta.current=await selected.getAttribute('data-workspace-mode')
    meta.modes=await nav.locator('button').allInnerTexts()
    assert.equal(meta.modes.length,4)
    meta.tab=await selected.boundingBox()
  }
  const composer=page.locator('.task-follow-up-form:visible').first()
  if(await composer.count()) meta.composer=await composer.boundingBox()
  for(const what of ['composer','nav','tab','panel','working','link','linkedText','badge','file','label','first','goal','side','other','result','line']){
    const r=meta[what]
    if(r)assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=meta.width&&r.y+r.height<=meta.height,name+' '+what+' outside desktop')
  }
  const png=await plateImage(page,name,meta)
  if(tags.goal){
    const sample=[meta.goal.x,meta.goal.y,meta.goal.width,meta.goal.height]
    const temp=await page.context().browser().newPage()
    meta.ink=await temp.evaluate(async ({src,sample,d,dark})=>{
      const img=new Image();img.src=src;await img.decode()
      const c=document.createElement('canvas')
      const x=Math.floor(sample[0]*d),y=Math.floor(sample[1]*d)
      c.width=Math.ceil(sample[2]*d);c.height=Math.ceil(sample[3]*d)
      const g=c.getContext('2d');g.drawImage(img,-x,-y)
      const data=g.getImageData(0,0,c.width,c.height).data
      let l=c.width,t=c.height,b=0,r=0
      for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(dark?data[(j*c.width+i)*4]>140:data[(j*c.width+i)*4]<140){
        l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,j);b=Math.max(b,j)
      }
      return {x:(x+l)/d,y:(y+t)/d,width:(r-l+1)/d,height:(b-t+1)/d}
    },{src:'data:image/png;base64,'+png.toString('base64'),sample,d:meta.dpr,dark})
    assert.ok(meta.ink.width>80)
    await temp.close()
  }
  frames[name]=meta
  console.log(name,JSON.stringify(tags && Object.fromEntries(Object.keys(tags).map(k=>[k,meta[k]]))))
}


function detail(task,lines) {
  const events=lines.map(([type,text,extra],i)=>({
    ...event('item'+i,type,-35000+i*1000,{text,phase:'final',...extra,turnId:'scene'}),taskId:task.taskId,
  }))
  events.push({...event('finished','turn_completed',-10000,{status:'completed',turnId:'scene'}),taskId:task.taskId})
  return {...snapshot(0),task,taskId:task.taskId,events}
}
async function openTask(page,json,data) {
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

const criterion=tr('Visitors should see the video without scrolling.')
const copyText={
  1056:'Make it easy to discover Caffold. Start with the first screen.',
  1002:criterion,
  1044:tr('Share a preview with Caffold PM.'),
  1057:'Should we shorten the intro or move it below the video?',
  1072:'Check the homepage and play the video after release.'
}

const entries=[[home,tree,tr('Build the homepage.'),tr('I’m adding the video to the homepage.'),['src/Homepage.tsx','src/ProductVideo.tsx','src/Intro.tsx']],
  [cast[3],translations,tr('Translate the homepage.'),tr('I’m translating the headline and intro.'),['locales/de.json','locales/fr.json','locales/ja.json','locales/ko.json']]]
const tasks=entries.map(([base,worktree,line,reply,files],i)=>{
  const [provider,model,,reasoningEffort]=castModels[i?3:0]
  const task={...base,...canonicalTaskState('active',{turnId:'scene',startedAtMs:now-26000,latestTurnStatus:'inProgress'}),provider,model,reasoningEffort,cwd:worktree.rootPath,cwdPath:worktree.rootPath,worktree,recencyMs:now-i*5000}
  const data=detail(task,[message(line,{fromBotId:key(i?1097:1044).botId},898+i),['assistant_message',reply,{phase:'commentary'}]])
  data.events.pop()
  return {...data,provider,model,reasoningEffort}
})
const layoutDetail=tasks[0]
async function boardPage(browser,url,width=viewport.width,height=viewport.height){
  const {page,json}=await openPage(browser,url,{width,height})
  let g
  await json('**/api/workspaces/*/closed-issues*',{issues:[],nextCursor:null})
  await json('**/api/tasks/'+taskId,layoutDetail)
  await page.route('**/api/workspaces/*/issues/*',r=>{
    const issueId=new URL(r.request().url()).pathname.split('/').pop()
    const i=g.issues.find(i=>i.issueId===issueId)
    if(!i)return r.fulfill({status:404,json:{error:{code:'issue_not_found'}}})
    const neighbors=g.issues.filter(x=>x!==i)
    return r.fulfill({json:{...g,issues:[{...i,description:copyText[+issueId.slice(-4)]||''}],neighbors}})
  })
  await json(/\/api\/tasks(?:\?|$)/,activeTaskProjection([...tasks.map(t=>t.task),...cast.slice(4)]))
  const initial=detail(pm,[])
  initial.events=[]
  await openTask(page,json,initial)
  const tab=page.getByRole('button',{name:ui('Board'),exact:true})
  const board=page.locator('caffold-bot-board')
  const graph=board.locator('caffold-issue-graph')
  const surface=graph.locator('.viewport').first()
  const card=n=>graph.locator('[data-issue="'+id(n)+'"]').first()
  const change=async (phase,extra=0)=>{
    g=frameData(phase).graph
    // Match changes that landed by the time this issue was opened.
    const ready=frameData(1).graph
    for(const n of [1043,1045,1017,7131,7137,7140]){
      const updated=ready.issues.find(i=>i.issueId===id(n))
      const ix=g.issues.findIndex(i=>i.issueId===id(n))
      g.issues[ix]=updated
      if(updated.taskId)g.tasks[g.tasks.findIndex(t=>t.taskId===updated.taskId)]=ready.tasks.find(t=>t.taskId===updated.taskId)
    }
    const shownSchedules=frameData(phase).schedules
    await showBoard(page,g,shownSchedules)
    await expect(card(1002)).toBeAttached()
    await page.waitForTimeout(460)
  }
  const enter=async phase=>{
    await tab.click()
    await page.waitForFunction(()=>window.__botBoardSource?.readyState===1 && window.__botScheduleListSource?.readyState===1)
    await change(phase)
  }
  const pan=async(n,x=640,y=329.6)=>{
    for(let i=0;i<2;i++){
      const b=await card(n).boundingBox()
      const dx=b.x+b.width/2-x,dy=b.y+b.height/2-y
      if(Math.abs(dx)+Math.abs(dy)<1)break
      await page.mouse.move(rtl(lang)?150:1130,390)
      await page.mouse.wheel(dx,dy)
      await page.waitForTimeout(320)
    }
    await page.mouse.move(0,0)
  }
  const floating=page.locator('caffold-floating-conversation').last()
  const rest=async()=>{await page.mouse.move(0,0);await page.waitForTimeout(320)}
  return {page,tab,board,graph,surface,card,enter,change,pan,floating,rest,initial}
}

async function exchange(browser,url){
 const result=tr('One change needs review.')
 for(const [name,task,lines] of [
   ['sender',watch,[['assistant_message','**'+pm.title+'**'],['assistant_message',result]]],
   ['receiver',pm,[message(result,{fromBotId:watch.botId},873)]]
 ]){
   const {page,json}=await openPage(browser,url,viewport)
   await openTask(page,json,detail(task,lines))
   const rows=await page.locator('caffold-bot-navigator .row.open:visible').evaluateAll(items=>items.map(row=>{
     const title=row.querySelector('.title')
     return {title:title.textContent.trim(),age:row.querySelector('time')?.textContent.trim(),clipped:title.scrollWidth>title.clientWidth}
   }))
   assert.deepEqual(rows.map(r=>r.title),bots.map(b=>b.title),name+' bot names')
   assert.deepEqual(rows.slice(0,5).map(r=>r.age),['now','14m','28m','42m','56m'],name+' product ages')
   assert.deepEqual(await page.locator('caffold-bot-navigator .workspace').allTextContents(),spaces.map(s=>s.name))
   assert.ok(rows.every(r=>!r.clipped),name+' '+JSON.stringify(rows))
   console.log(name,JSON.stringify(rows))
   const line=page.getByText(result,{exact:true}).last()
   await still(page,name,{line,bot:page.getByText(task.title,{exact:true}).first()})
   // Additional background for the one travelling line only, without moving its box.
   await line.evaluate(el=>el.style.setProperty('color','transparent','important'))
   await still(page,name+'Base',{line})
   assert.deepEqual(frames[name].run,frames[name+'Base'].run)
   await page.context().close()
 }
 const {page,card,surface,enter,change,pan,rest,board}=await boardPage(browser,url)
 await enter(0)
 const body=board.locator('caffold-content-dialog .body')
 // Native Board pinch, so the 1.5x desktop capture shares the 1.20x world pose.
 await surface.dispatchEvent('wheel',{ctrlKey:true,deltaY:-100*Math.log(.8),clientX:640,clientY:359,bubbles:true,cancelable:true})
 await page.waitForTimeout(400)
 await pan(1044)
 const issue=card(1044)
 await still(page,'site',{issue,surface})
   await issue.click();await rest()
  const link=body.getByRole('button',{name:tr('Homepage layout')})
  await still(page,'linked',{body,link,linkedText:link.getByText(tr('Homepage layout'),{exact:true}).first()})
  await link.click()
  await expect(page).toHaveURL(new RegExp('/tasks/'+taskId))
  await emitTaskDetailBootstrap(page,layoutDetail)
  await expect(page.locator('.task-follow-up-form')).toBeVisible()
  await rest()
  await still(page,'inside',{line:page.getByText(tr('Build the homepage.'),{exact:true}).first()})
  await page.context().close()
}

async function assets(browser) {
  const art = await browser.newPage({viewport:{width:1000,height:600}})
  const brand = 'data:image/png;base64,' + (await readFile(resolve(here,'fixtures/caffold.png'))).toString('base64')
  await art.evaluate(async src=>{
    window.brand = new Image()
    brand.src = src
    await brand.decode()
  },brand)
  await art.evaluate(({lang,dict,dark})=>{document.documentElement.lang=lang;window.words=dict;window.darkArt=dark},{lang,dict,dark})
  const faces=await Promise.all(['geist',...(regional.includes(lang)?[lang]:[])].map(embeddedFont))
  const css=faces.map(face=>face.css).join('\n')
  const stack=faces.map(face=>'"'+face.family+'"').join(', ')
  await art.addStyleTag({content:css})
  await art.evaluate(async stack=>{
    window.artFont=stack
    await document.fonts.load('bold 21px '+stack,Object.values(window.words).join(''))
  },stack)
  await art.addScriptTag({content:stripTypeScriptTypes(await readFile(new URL('./homepage.ts',import.meta.url),'utf8'))})
  const png = async kind=>Buffer.from(await art.evaluate(kind=>{
    const canvas = document.createElement('canvas')
    const [w,h] = kind==='pair' ? [720,355] : kind==='desktop' ? [1000,552] : [390,575]
    canvas.width=w*3; canvas.height=h*3
    const c=canvas.getContext('2d')
    c.scale(3,3)
    if(kind==='pair') layouts(c)
    else homepage(c,w,kind==='desktop' ? 'original' : kind,kind==='original'?512:undefined)
    return canvas.toDataURL().split(',')[1]
  },kind),'base64')
  const pair=await png('pair'), a=await png('A'), b=await png('B'), desktop=await png('desktop')
  const pageCSS=dark?'background:#1b1b1b;color:#ededed;-webkit-print-color-adjust:exact':'color:#162151'
  const brief=englishLight?'Design brief':tr('App design')
  await art.setContent(`<html lang="${lang}" dir="${dirText}"><style>${css}@page{margin:0}body{margin:0;text-align:center;font:24px ${stack};${pageCSS}}img{width:94%}header{padding:28px 64px;border-bottom:2px solid ${dark?'#3c3c3c':'#e6ebf2'};text-align:start}b{float:${dark&&dirText==='rtl'?'left':'right'}}</style><header>${tr('Homepage')} · ${brief} <b dir="ltr">01 / Hero</b></header><img src="data:image/png;base64,${desktop.toString('base64')}"><p>${tr('Keep the video in view.')}</p></html>`)
  await art.locator('img').evaluate(img=>img.decode())
  await art.evaluate(()=>document.fonts.ready)
  const pdf=await art.pdf({width:'1000px',height:'760px',printBackground:true})
  await art.close()
  return {pair,a,b,pdf}
}

async function finale(browser,baseURL,{pair:layouts}) {
  const phone = await openDevice(browser, baseURL, { width: 390, height: 782 }, layouts)
  const tablet = await openDevice(browser, baseURL, { width: 1024, height: 768 }, layouts)
  const form = phone.locator('.task-follow-up-form')
  const input = form.locator('textarea[name="prompt"]')
  await still(phone,'options',{image:phone.locator('img[alt="Homepage layouts"]')})
  await input.fill(prompt)
  await input.blur()
  frames.draft = await shoot(phone, 'draft', 0)
  const posted = phone.waitForResponse(response => response.url().endsWith('/prompts'))
  await form.locator('.task-primary-action-button').tap()
  assert.equal((await posted).request().postDataJSON().prompt, prompt)
  await expect(input).toBeEmpty()
  frames.sent = await shoot(phone, 'sent', 2)
  frames.tablet = await shoot(tablet, 'tablet', 2)
  frames.reply = await shoot(tablet, 'reply', 3)
  frames.work = await shoot(tablet, 'work', 4)
  const reference = frames.sent.text
  for (const frame of [frames.tablet, frames.reply, frames.work]) {
    assert.equal(frame.text.font, reference.font)
    assert.equal(frame.text.lines.length, 1)
    assert.equal(frame.text.w, reference.w)
    assert.equal(frame.text.h, reference.h)
  }
  await phone.context().close()
  await tablet.context().close()
}

async function worktrees(browser,baseURL){
  const {page,json}=await openPage(browser,baseURL,viewport)
  await json(/\/api\/tasks(?:\?|$)/,activeTaskProjection([...tasks.map(t=>t.task),...cast.slice(4)]))
  for(const t of tasks)await json('**/api/tasks/'+t.taskId,t)
  await page.route(/\/api\/git\/status(?:\?|$)/,r=>{
    const url=decodeURIComponent(r.request().url())
    const i=Number(url.includes('translations')), [_,worktree,,,paths]=entries[i]
    console.log('Working Tree',url)
    const repository={rootPath:worktree.rootPath,branch:worktree.branch,dirty:true}
    return r.fulfill({json:{repository,additions:i?24:81,deletions:i?4:13,files:paths.map(path=>({
      path:worktree.rootPath+'/'+path,status:'M',category:'unstaged',repoRelativePath:path,staged:false,unstaged:true,untracked:false
    }))}})
  })
  await page.route(/\/api\/git\/diff-versions\?/,r=>{
    const url=new URL(r.request().url()), path=url.searchParams.get('file')
    const i=Number(decodeURIComponent(url.href).includes('translations'))
    return r.fulfill({json:{repository:entries[i][1],path,repoRelativePath:entries[i][4][0],kind:url.searchParams.get('base'),
      before:{source:'blob',oid:'1'.repeat(40)},after:{source:'workingTree'}}})
  })
  await page.route(/\/api\/git\/diff\?/,r=>{
    const i=Number(decodeURIComponent(r.request().url()).includes('translations'))
    const repository=entries[i][1], file=entries[i][4][0]
    const lines=i?['@@ -1,3 +1,4 @@',' {','-  "title": "Caffold"','+  "title": "Dein Team für KI-Agenten",','+  "play": "Video abspielen"',' }']:
      ['@@ -1,5 +1,9 @@',' export function Homepage() {','   return (','-    <Placeholder />','+    <main>','+      <Header />','+      <Intro />','+      <ProductVideo />','+    </main>','   )',' }']
    const diff=['diff --git a/'+file+' b/'+file,'index e31792a..be8e916 100644','--- a/'+file,'+++ b/'+file,...lines]
    return r.fulfill({json:{repository,path:repository.rootPath+'/'+file,repoRelativePath:file,kind:'HEAD',
      additions:i?2:5,deletions:1,diff:diff.join('\n'),syntaxSpans:diff.map((line,j)=>j<5?null:syntax(line.slice(1)))}})
  })
  await openTask(page,json,tasks[0])
  const row=i=>page.locator('.task-row[data-task-id="'+tasks[i].taskId+'"]')
  const icon=i=>row(i).locator('.task-row-worktree')
  const marks={a:row(0),b:row(1),one:icon(0),two:icon(1)}
  const working=page.getByRole('button',{name:ui('Working Tree'),exact:true})
  for(let i=0;i<2;i++){
    if(i){
      await row(i).click()
      await emitTaskDetailBootstrap(page,tasks[i])
    }
    await page.mouse.move(0,0)
    await expect(page.getByText(entries[i][3],{exact:true})).toBeVisible()
    await still(page,'active'+i,{...marks,working})
    await working.click()
    await page.waitForTimeout(290)
    const file=page.locator('button[data-file-tree-relative-path="'+entries[i][4][0]+'"]')
    await still(page,'changes'+i,{file,targetName:file.getByText(entries[i][4][0].split('/').pop(),{exact:true}).first()})
    await expect(row(0)).toBeHidden()
    await file.click()
    const viewer=page.locator('caffold-diff-viewer')
    await expect(viewer).toContainText(i?'Video abspielen':'ProductVideo')
    await page.mouse.move(0,0)
    await still(page,'patch'+i,{file,branch:page.locator('.changes-branch:visible').first(),
      heading:page.locator('.changes-tree-title-row h2:visible').first()})
    if(i===0){
      await page.getByRole('button',{name:ui('Conversation'),exact:true}).click()
      await expect(row(1)).toBeVisible()
      await page.mouse.move(0,0)
      await still(page,'returnList',{...marks,targetName:row(1).locator('.task-row-title')})
    }
  }
  await page.context().close()
}
async function notes(browser,baseURL){
  const {page,json}=await openPage(browser,baseURL,viewport)
  const labels=[tr('App design'),tr('Documentation'),tr('Homepage'),tr('Intro film'),tr('Translations')]
  const dirs=labels.map((name,i)=>({name,id:id(700+i),directoryCount:0,noteCount:i===2?4:1,updatedAtMs:now-i*3600000}))
  const notes=[tr('Website requirements'),tr('Mobile QA report'),tr('Design tokens'),tr('Release checklist')].map((name,i)=>
    ({id:id(500+i),name,directoryId:dirs[2].id,updatedAtMs:now-i*3600000}))
  await page.route(/\/api\/notes(?:\?|$)/,r=>{
    const folder=new URL(r.request().url()).searchParams.get('directoryId')
    return r.fulfill({json:folder?{directories:[],notes:folder===dirs[2].id?notes:[]}:{directories:dirs,notes:[]}})
  })
  const copy=[
    '## First screen\n\n**'+criterion+'**\n\nKeep the headline short. Make the play button easy to find.\n\n## Layout\n\n- One clear headline\n- A short introduction\n- Product video',
    '## First screen\n\n**Mobile · 390px**\n\nThe play button falls below the fold.\n\n## Viewports\n\n- Desktop · Pass\n- Tablet · Pass\n- **Mobile · Fail**'
  ]
  for(const [i,t] of [pm,roster['Mobile QA']].entries()){
    const author={taskId:t.taskId,displayName:t.title,state:'active'}
    await json('**/api/notes/'+notes[i].id,{...notes[i],createdAtMs:now-3600000,createdBy:author,updatedBy:author,version:3,location:[{name:dirs[2].name,id:dirs[2].id}],content:copy[i].replace(/[^*#\n]+/g,part=>{
      const text=part.replace(/^[ -]+/,'').trim()
      return text?part.replace(text,tr(text)):part
    })})
  }

  const nav=page.locator('caffold-notes-navigator')
  const entry=name=>nav.locator('button.file-tree-entry').filter({has:page.locator('.file-tree-name',{hasText:name})})
  const folder=entry(tr('Homepage')), first=entry(notes[0].name), other=entry(notes[1].name)
  const primary=page.locator('caffold-note-document[data-note-side="primary"]')
  const secondary=page.locator('caffold-note-document[data-note-side="secondary"]')
  const side=primary.getByRole('button',{name:ui('View side by side')})
  const goal=primary.getByText(criterion,{exact:true}).first()
  const result=secondary.getByText(tr('Mobile · 390px'),{exact:true}).first()
  await page.goto('/notes')
  await still(page,'folders',{folder,label:folder.locator('.file-tree-name')})
  await folder.click()
  await page.mouse.move(0,0)
  await still(page,'directory',{folder,first,other,label:first.locator('.file-tree-name')})
  await first.click()
  await page.mouse.move(0,0)
  await still(page,'selected',{first,goal,side})
  await side.click()
  await expect(nav.getByRole('heading',{name:ui('Choose a note to read alongside')})).toBeVisible()
  await page.mouse.move(0,0)
  await still(page,'alongside',{other,goal,label:other.locator('.file-tree-name')})
  await other.click()
  await page.mouse.move(0,0)
  await expect(result).toBeVisible()
  await expect(page).toHaveURL(new RegExp('beside='+notes[1].id))
  await expect(nav).toBeHidden()
  await still(page,'paired',{goal,result})
  await page.context().close()
}
const mainFile='src/Homepage.tsx'
const targetFile='src/ProductVideo.tsx'
const hero='design/hero.pdf', preview='design/mobile.png'
const body=[
  'import { Header } from "./Header"',
  'import { Intro } from "./Intro"',
  'import { ProductVideo } from "./ProductVideo"',
  'import { Footer } from "./Footer"',
  '',
  'export function Homepage() {',
  '  return (',
  '    <main>',
  '      <Header />',
  '      <Intro />',
  '      <ProductVideo />',
  '      <Footer />',
  '    </main>',
  '  )',
  '}',
]
const target=[
  'import { Player } from "./Player"',
  '',
  'export function ProductVideo() {',
  '  return (',
  '    <Player',
  '      title="Meet Caffold"',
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
async function reviewPage(browser,baseURL,art){
  const {page,json}=await openPage(browser,baseURL,viewport)
  await (await frontend('tests/e2e/support/manual-fixture.js')).installManualLanguageServers(page)
  const repository={rootPath:tree.rootPath,branch:tree.branch,dirty:true}
  const paths=[mainFile,targetFile,'src/Intro.tsx','src/Header.tsx','src/theme.css',hero,preview,'tests/mobile.spec.ts','README.md',...Array.from({length:18},(_,i)=>'tests/intro-'+(i+1)+'.json')]
  await json(/\/api\/git\/status(?:\?|$)/,{repository,additions:71,deletions:4,
    files:paths.map(path=>({path:path,status:'M',category:'unstaged',repoRelativePath:path,staged:false,unstaged:true,untracked:false}))})
  const diff=['diff --git a/'+mainFile+' b/'+mainFile,'index 3a41c7e..8d2f0b9 100644','--- a/'+mainFile,'+++ b/'+mainFile,'@@ -1,10 +1,15 @@',
    ...body.flatMap((line,i)=>i===10?['-      <Placeholder />','+'+line]:[([1,2,3,9,11].includes(i)?'+':' ')+line])]
  await json(/\/api\/git\/diff\?/, {repository,path:mainFile,repoRelativePath:mainFile,kind:'HEAD',additions:6,deletions:1,diff:diff.join('\n'),
    syntaxSpans:diff.map((s,i)=>i<5?null:syntax(s.slice(1)))})
  await page.route(/\/api\/git\/diff-versions\?/,route=>{
    const url=new URL(route.request().url())
    const path=url.searchParams.get('file')
    return route.fulfill({json:{repository,path,repoRelativePath:path,kind:url.searchParams.get('base'),
      before:{source:'blob',oid:'1'.repeat(40)},after:{source:'workingTree'}}})
  })
  await page.route('**/api/document?*',r=>r.fulfill({contentType:'application/pdf',body:art.pdf,headers:{ETag:'"v1"'}}))
  await openTask(page,json,detail({...home,cwd:tree.rootPath,cwdPath:tree.rootPath},[['user_message',tr('Build the homepage.')]]))
  await page.getByRole('button',{name:ui('Working Tree'),exact:true}).click()
  const review=page.locator('caffold-task-review')
  const file=path=>review.locator('button[data-file-tree-relative-path="'+path+'"]')
  await file(mainFile).click()
  const symbol=review.locator('caffold-diff-viewer .diff-row[data-new-line="11"] .code-name').filter({hasText:/^ProductVideo$/})
  await expect(symbol).toBeVisible()
  await page.mouse.move(0,0)
  return {page,review,file,symbol}
}
async function keyboard(browser,baseURL,art){
  const {page,review,file,symbol}=await reviewPage(browser,baseURL,art)
  await page.mouse.move(rtl(lang)?1170:110,250)
  await page.mouse.wheel(0,-900)
  await page.waitForTimeout(200)
  await page.mouse.move(0,0)
  await still(page,'diff',{symbol})
  const dialog=await enterActionHints(page)
  const badge=dialog.getByLabel(/hero\.pdf/i).first()
  await expect(badge).toBeVisible()
  const code=await badge.getAttribute('data-action-hint-code')
  await still(page,'hints',{badge,label:file(hero).getByText('hero.pdf',{exact:true}).first()})
  frames.hints.codes=await dialog.locator('[data-action-hint-code]').evaluateAll(els=>els.map(e=>({
    key:e.getAttribute('data-action-hint-code'),box:e.getBoundingClientRect().toJSON()
  })))
  frames.hints.key=code
  assert.equal(code,'E')
  await page.keyboard.type(code.toLowerCase())
  await expect(dialog).toBeHidden()
  const pdf=review.locator('caffold-pdf-viewer')
  const previewButton=review.getByRole('button',{name:ui('Preview'),exact:true})
  if(await previewButton.isVisible() && !await pdf.isVisible()) await previewButton.click()
  await expect(pdf).toHaveAttribute('data-render-state','pdf')
  const canvas=pdf.locator('.pdf-viewer-page canvas').first()
  await expect(canvas).toBeVisible()
  await expect.poll(()=>canvas.evaluate(e=>e.getContext('2d').getImageData(0,0,e.width,e.height).data.some(n=>n>0))).toBe(true)
  await page.waitForTimeout(200)
  await still(page,'pdf',{paper:canvas,viewer:pdf})
  // Capture each eased position in the product, including sticky controls.
  // Match the existing ~244 physical pixel travel. Leave space under the toolbar.
  const end=Math.min(162,await pdf.evaluate(e=>e.scrollHeight-e.clientHeight))
  assert(end>0)
  for(let i=1;i<=28;i++){
    const u=i/28
    await pdf.evaluate((e,top)=>e.scrollTo({top,behavior:'instant'}),end*u*u*(3-2*u))
    await still(page,i===28?'scroll':'scroll'+i,{paper:canvas,viewer:pdf})
  }
  assert(frames.scroll.paper.y<frames.pdf.paper.y)
  await page.context().close()
}
async function inspectPhone(browser,baseURL,art,phone){
  const {page,json}=await openPage(browser,baseURL,phone?{width:390,height:782}:{width:1190,height:680},phone)
  await (await frontend('tests/e2e/support/manual-fixture.js')).installManualLanguageServers(page)
  await json('**/api/language-servers/definition',{places:[{path:tree.rootPath+'/'+targetFile,name:'ProductVideo.tsx',line:3,character:16,length:12,text:target[2]}]})
  const repository={rootPath:tree.rootPath,branch:tree.branch,dirty:true}
  const paths=phone?[mainFile]:[mainFile,targetFile,'src/Intro.tsx','src/Header.tsx','src/theme.css',hero,preview,'tests/mobile.spec.ts','README.md',...Array.from({length:18},(_,i)=>'tests/intro-'+(i+1)+'.json')]
  await json(/\/api\/git\/status(?:\?|$)/,{repository,additions:phone?1:71,deletions:phone?1:4,
    files:paths.map(path=>({path:phone?tree.rootPath+'/'+path:path,status:'M',category:'unstaged',repoRelativePath:path,staged:false,unstaged:true,untracked:false}))})
  const diff=phone?realDiff:['diff --git a/'+mainFile+' b/'+mainFile,'index 3a41c7e..8d2f0b9 100644','--- a/'+mainFile,'+++ b/'+mainFile,'@@ -1,10 +1,15 @@',
    ...body.flatMap((line,i)=>i===10?['-      <Placeholder />','+'+line]:[([1,2,3,9,11].includes(i)?'+':' ')+line])]
  await json(/\/api\/git\/diff\?/, {repository,path:phone?tree.rootPath+'/'+mainFile:mainFile,repoRelativePath:mainFile,kind:'HEAD',additions:phone?1:6,deletions:1,diff:diff.join('\n'),
    syntaxSpans:diff.map((s,i)=>i<5?null:syntax(s.slice(1)))})
  await page.route(/\/api\/git\/diff-versions\?/,route=>{
    const url=new URL(route.request().url())
    const path=url.searchParams.get('file')
    return route.fulfill({json:{repository,path,repoRelativePath:phone?mainFile:path,kind:url.searchParams.get('base'),
      before:{source:'blob',oid:'1'.repeat(40)},after:{source:'workingTree'}}})
  })
  for(const [api,data,mime] of [['document',art.pdf,'application/pdf'],['git/blob',art.a,'image/png'],['image',art.b,'image/png']]){
    await page.route('**/api/'+api+'?*',route=>route.fulfill({contentType:mime,body:data,headers:{ETag:'"v1"'}}))
  }
  await page.route(/\/api\/file\?/,route=>{
    const path=new URL(route.request().url()).searchParams.get('path')
    const lines=path.endsWith(targetFile)?target:phone?edited:body
    return route.fulfill({json:{path,name:path.split('/').at(-1),size:lines.join('\n').length,modifiedMs:now,
      language:'tsx',content:lines.join('\n'),syntaxSpans:lines.map(syntax),lineChanges:[]}})
  })
  await json('**/api/tasks/'+design.taskId,detail(design,[message('Compare both layouts.',{fromBotId:pm.botId},812),['assistant_message','A shortens the intro. B keeps it below the video.']]))
  await openTask(page,json,detail({...home,cwd:tree.rootPath,cwdPath:tree.rootPath},phone?[['user_message',prompt],['assistant_message','Done. The intro is now below the video.']]:[['user_message',tr('Build the homepage.')]]))
  await page.getByRole('button',{name:ui('Working Tree'),exact:true}).click()
  const review=page.locator('caffold-task-review')
  const file=path=>review.locator('button[data-file-tree-relative-path="'+path+'"]')
  if(phone)await still(page,'tree',{file:file(mainFile)})
  if(!phone)await still(page,'files',{file:file(mainFile)})
  await file(mainFile).click()
  const symbol=review.locator('caffold-diff-viewer .diff-row[data-new-line="'+(phone?10:11)+'"] .code-name').filter({hasText:/^ProductVideo$/})
  if(phone){
    await page.waitForTimeout(500)
  }
  await expect(symbol).toBeVisible()
  await page.mouse.move(0,0)
  await still(page,phone?'symbol':'diff',{symbol})
  return {page,review,file,symbol}
}
async function code(browser,baseURL,art){
  const {page,review,symbol}=await inspectPhone(browser,baseURL,art,true)
  await symbol.tap()
  const menu=review.locator('caffold-code-name-menu')
  const go=menu.getByRole('button',{name:ui('Go to definition')})
  await expect(menu.locator('button .code-name-menu-icon:visible')).toHaveCount(2)
  await expect(menu).toBeInViewport({ratio:1})
  await still(page,'menu',{symbol,go})
  const hit=page.waitForRequest(/\/api\/language-servers\/definition/)
  await go.tap()
  const query=(await hit).postDataJSON()
  console.log('definition request',query)
  assert.ok(query.path.endsWith(mainFile))
  await expect(menu).toBeHidden()
  await page.waitForTimeout(550)
  console.log('navigated',page.url())

  await expect(page).toHaveURL(/view=source.*ProductVideo\.tsx.*line=3/)
  const definition=review.locator('caffold-code-viewer .code-name').filter({hasText:/^ProductVideo$/}).first()
  await still(page,'definition',{definition})
  await page.context().close()
}

const edited=body.slice()
;[edited[9],edited[10]]=[edited[10],edited[9]]
const indexLine=englishLight?'index 2534d03..87291f9 100644':'index 3a41c7e..8d2f0b9 100644'
const realDiff=['diff --git a/'+mainFile+' b/'+mainFile,indexLine,'--- a/'+mainFile,'+++ b/'+mainFile,'@@ -1,15 +1,15 @@',
      ...body.flatMap((l,i)=>i===9?['-'+l]:i===10?[' '+l,'+'+body[9]]:[' '+l])]

const linked=[2149,2150,2151,2152,2153,2154,2155,7122]
function special(step){
  const frame=frameData(0)
  if(step===1)for(const issue of frame.graph.issues){
    if(linked.includes(+issue.issueId.slice(-4)))issue.taskId=null
  }
  if(step===2){
    const active=frameData(1)
    active.schedules=active.schedules.filter(s=>![1064,1065].includes(+s.issueId.slice(-4)))
    return active
  }
  return frame
}
async function board(browser,url,width,height,scale,ax,ay,fanOnly=false){
  const fanData=fanOnly?special:frameData
  // Anchor the same logical review column on the opposite side of the viewport.
  if(rtl(lang))ax=width-ax
  const {page,json}=await openPage(browser,url,{width,height},false,scale)
  await json('**/api/workspaces/*/closed-issues*',{issues:[],nextCursor:null})
  const initial=detail(pm,[])
  initial.events=[]
  await openTask(page,json,initial)
  await page.getByRole('button',{name:ui('Board'),exact:true}).click()
  await page.waitForFunction(()=>window.__botBoardSource?.readyState===1 && window.__botScheduleListSource?.readyState===1)
  const graph=page.locator('caffold-issue-graph')
  const surface=graph.locator('.viewport').first()
  const card=n=>graph.locator('[data-issue="'+id(n)+'"]').first()
  const wait=async()=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(460)}
  async function change(step){
    const data=fanData(step)
    await showBoard(page,data.graph,data.schedules)
    await expect(card(1057)).toBeAttached()
    await wait()
  }
  await change(0)
  for(let i=0;i<2;i++){
    const a=await card(1057).boundingBox()
    await surface.evaluate((el,[x,y])=>el.scrollBy(x,y),[a.x+a.width/2-ax,a.y-ay])
    await wait()
  }
  await page.mouse.move(0,0)
  await expect(graph.locator('.sheet[data-ready]')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
  const shot=async(name,step)=>{
    if(step)await change(step)
    const base=fanData(step).graph
    const wire=base.edges.findIndex(e=>e.sourceNodeId===id(1071)&&e.targetNodeId===id(1072))
    assert.ok(wire>=0)
    await expect(graph.locator('path.wire')).toHaveCount(base.edges.length)
    const assignments=Object.fromEntries(base.issues.filter(i=>i.botId).map(i=>[
      +i.issueId.slice(-4),bots.find(b=>b.botId===i.botId).title]))
    const meta=await graph.evaluate((host,{idx,assignments})=>{
      const root=host.shadowRoot
      const box=e=>{
        const {x,y,width:w,height:h}=e.getBoundingClientRect()
        return {x,y,w,h}
      }
      const lists=[...root.querySelectorAll('.list-frame')].map(el=>({
        title:el.querySelector('.tab').innerText,...box(el),tab:box(el.querySelector('.tab')),
        footer:box(el.querySelector('.footer')),items:box(el.querySelector('.items'))}))
      const cards={},spinners=[]
      for(const el of root.querySelectorAll('[data-issue]')){
        const n=+el.dataset.issue.slice(-4)
        const part=el.querySelector('caffold-board-list-item')?.shadowRoot??el
        const text=part.querySelector('strong')
        const v=cards[n]={...box(el),title:text?.innerText,list:!!el.closest('.list-frame')}
        const tags=part.querySelector('.tags,.badges')
        if(tags)v.tags=box(tags)
        const links=[...part.querySelectorAll('.connection:not(.schedule),.link:not(.schedule)')]
        if(assignments[n]){
          const owner=links.shift()
          if(owner?.querySelector('bdi')?.textContent!==assignments[n])throw Error('Missing owner '+n)
          v.owner={...box(owner),title:assignments[n]}
        }
        const [task]=links
        if(task)v.task=box(task)
        const events=Array.from(part.querySelectorAll('.schedule'))
        if(events.length)v.schedule=events.map(e=>({...box(e),title:e.textContent.trim()}))
      }
      function visit(node){
        for(const el of node.querySelectorAll('*')){
          if(el.shadowRoot)visit(el.shadowRoot)
          if(!el.classList.contains('task-status-spinner'))continue
          const b=box(el)
          let parent=el
          while(parent&&!parent.dataset.issue)parent=parent.parentElement??parent.getRootNode().host
          const style=getComputedStyle(el)
          if(b.w&&parent)spinners.push({n:+parent.dataset.issue.slice(-4),cx:b.x+b.w/2,cy:b.y+b.h/2,d:b.w,stroke:parseFloat(style.borderTopWidth),color:style.borderTopColor})
        }
      }
      visit(root)
      const path=root.querySelectorAll('path.wire')[idx],m=path.getScreenCTM()
      const route=Array.from({length:41},(_,i)=>{
        const point=path.getPointAtLength(path.getTotalLength()*i/40).matrixTransform(m)
        return [point.x,point.y]
      })
      const wires=Array.from(root.querySelectorAll('path.wire')).slice(0,14).map(el=>{
        const head=el.nextElementSibling
        const extract=p=>{
          const {a,b,c,d,e,f}=p.getScreenCTM()
          return {path:p.getAttribute('d'),matrix:[a,b,c,d,e,f]}
        }
        const style=getComputedStyle(el)
        return {body:extract(el),arrow:extract(head),length:el.getTotalLength(),
          width:parseFloat(style.strokeWidth),color:style.stroke,fill:getComputedStyle(head).fill}
      })
      return {cards,lists,spinners,route,wires,scale:devicePixelRatio,width:innerWidth,height:innerHeight,
        boxes:Array.from(root.querySelectorAll('.frame:not(.list-frame)'),box)}
    },{idx:wire,assignments})
    const {cards,lists,route,spinners}=meta
    assert.equal(Object.values(cards).filter(c=>c.owner).length,Object.keys(assignments).length)
    console.log(name,cards[1057].x,cards[1057].y,'spinners',spinners.length,'1071-72',route[0],route.at(-1))
    frames[name]=meta
    const extra=name==='open'?',svg g.edge:nth-of-type(-n+14),'+linked.map(n=>'[data-issue$="'+n+'"]').join(','):''
    await page.screenshot({path:join(output,name+'.png'),animations:'disabled',caret:'hide',
       style:'.map-space,caffold-floating-conversation,.task-status-spinner,.task-run-group-spinner,.task-picker-spinner'+extra+' {visibility:hidden!important}'})
  }
  return {shot,close:()=>page.context().close()}
}
async function fan(browser,url){
  const {shot,close}=await board(browser,url,2048,2240,3,2480,830,true)
  await shot('open',0)
  await shot('queued',1)
  await close()
}
async function follow(browser,url){
  const {shot,close}=await board(browser,url,1392,1300,4,385,336,true)
  await shot('monitored',2)
  await close()
}
async function overview(browser,url){
  const {shot,close}=await board(browser,url,7660,4390,1,4110,1970)
  await shot('board',0)
  await shot('busy',1)
  await shot('done',2)
  await close()
}

async function center(browser,url){
  const {shot,close}=await board(browser,url,1392,1300,4,385,336)
  for(let j=0;j<=4;j++)await shot('core'+j,j)
  await close()
}
async function releaseArea(browser,url){
  const {shot,close}=await board(browser,url,2720,1080,3,137,535)
  for(let j=0;j<=2;j++)await shot('right'+j,j)
  await close()
}
async function west(browser,url){
  const {shot,close}=await board(browser,url,2048,2240,3,2480,830)
  for(let j=0;j<=3;j++)await shot('tools'+j,j)
  await close()
}
async function north(browser,url){
  const {shot,close}=await board(browser,url,3980,1790,2,1940,1530)
  for(let j=0;j<=3;j++)await shot('studio'+j,j)
  await close()
}
const groups={overview,west,north,center,releaseArea,fan,follow,exchange,worktrees,notes,keyboard,finale,code}
for(const group of active)assert(Object.hasOwn(groups,group),'Unknown capture group: '+group)
const port = await selectPlaywrightServerPort('PORT', {})
const origin = 'http://127.0.0.1:' + port
const sandbox = await mkdtemp(join(tmpdir(), 'caffold-film-'))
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
let browser, storageState
try {
  let health
  await expect.poll(async () => {
    health = await fetch(origin + '/api/health').then(r => r.json()).catch(() => null)
    return health?.buildId
  }, { timeout: 15000 }).toBeTruthy()
  checkBuild(health.buildId)
  console.log('Caffold', health.buildId)
  storageState = await registerBrowser(origin, dir('data'))
  browser = await chromium.launch()
  let art
  for(const [name,run] of Object.entries(groups)){
    if(active.length&&!active.includes(name))continue
    if(['keyboard','code','finale'].includes(name))art??=await assets(browser)
    await run(browser,origin,art)
    const data={lang,theme,commit,build:health.buildId,browser:browser.version(),dpr,taskId,lanes,states,frames}
    if(name==='exchange')data.botTitles=bots.map(b=>b.title)
    await writeFile(join(output,name+'.json'),JSON.stringify(data))
    for(const k of Object.keys(frames))delete frames[k]
    console.log('Done',lang,name)
  }
} finally {
  await browser?.close()
  if (server.exitCode === null && server.signalCode === null && server.pid) {
    server.kill('SIGTERM')
    await once(server, 'exit')
  }
  await rm(sandbox, { recursive: true, force: true })
}

// Real product views using the product e2e fixtures with isolated, translated sample data.
import {tr} from './sample.mjs'
import { copy as fixtureCopy } from './fixtures.locale.ts'
import { copy as localeCopy } from './manual.locale.ts'

export async function manualGroups({emitTaskDetailBootstrap,frontend,openPage,openTask,still,detail,user,bot,home,project,cast,activeListTask,now,event,expect}){
 const {installManualSettings,installManualNotifications,attachManualUploadFiles,installManualRepository}=await frontend('tests/e2e/support/manual-fixture.js')
 const {copilotSettings}=await frontend('tests/e2e/support/copilot-settings.js')
 const view={width:1230,height:810}
 async function settings(browser,url){
   const {page,json}=await openPage(browser,url,view)
   await installManualSettings(page)
   await installManualNotifications(page)
   // Use only the product test's simulated registration. Real service workers stay blocked.
   await page.addInitScript(()=>Object.defineProperty(navigator.serviceWorker,'ready',{
     value:Promise.resolve(Object.create(ServiceWorkerRegistration.prototype))
   }))
   await page.route('**/api/push/installations*',route=>route.request().method()!=='GET'?route.fallback():route.fulfill({json:{currentState:"subscribed",installations:[
     {clientId:"3f1a9c2e-6b4d-4c8e-8f7a-1d2e3f4a5b6c",installationLabel:"Android · "+tr(localeCopy.phone),createdAtMs:now,updatedAtMs:now}
   ]}}))
   await json('**/api/browser-use',{readiness:{state:"ready",channel:"chrome",version:"0.1.26"},
      profiles:[{id:"work",name:tr(localeCopy.workProfile),purpose:tr(localeCopy.orderingPortal)}],extraRules:tr(localeCopy.viewportRule)})
   await json('**/api/copilot/status',{...copilotSettings,login:"avery",models:[
     {model:"auto",displayName:"Auto"},{model:"claude-sonnet-5",displayName:"Claude Sonnet 5"},
     {model:"gpt-5.3-codex",displayName:"GPT-5.3-Codex"},{model:"mai-code-2-flash",displayName:"MAI Code 2 Flash"}]})
   for(const section of ['appearance','remote-access','voice','browser-use','copilot','notifications']){
     await page.goto('/settings/'+section)
     const panel=page.locator('caffold-settings-'+section+'-page')
     await expect(panel).toBeVisible()
     if(section==='remote-access')await panel.locator('img[data-qr-code]').evaluate(i=>i.decode())
     if(section==='notifications')await expect(panel.locator('.settings-notification-status')).toHaveAttribute('data-state','subscribed')
     if(section==='copilot')await expect(panel).toContainText('avery')
     await still(page,'settings-'+(section==='voice'?'voice-input':section))
   }
   await page.context().close()
 }
 const conversation=()=>({
   workspaceAccess:{mode:'readWrite',ownerTaskId:home.taskId},
   ...detail({...home,conversationAvailable:true},[
     user(tr(fixtureCopy.reviewQuestion)),bot(tr(fixtureCopy.reviewAnswer))
   ])
 })
 async function workspace(browser,url){
   const {page,json}=await openPage(browser,url,view)
   await json(/\/api\/tasks(?:\?|$)/,{sections:[{id:'website',name:project,repository:true,tasks:cast.map(activeListTask)}],unsectioned:[]})
   await page.goto('/?section=website')
   await expect(page.locator('caffold-section-detail .task-composer-panel')).toBeVisible()
   await still(page,'section-detail')
   await page.goto('/tasks/new?cwd='+project)
   const form=page.locator('.task-new-form')
   await form.locator('textarea[name=prompt]').fill(tr(localeCopy.reviewUpload))
   await attachManualUploadFiles(form)
   await expect(form.locator('.task-composer-file')).toContainText('upload.log')
   await still(page,'composer-attachments')
   await openTask(page,json,conversation())
   await page.locator('.task-workspace-surface').focus()
   await page.keyboard.press('?')
   await expect(page.locator('caffold-keyboard-shortcut-dialog > dialog:modal')).toBeVisible()
   await still(page,'keyboard-shortcuts')
   await page.keyboard.press('Escape')
   await page.locator('.task-follow-up-form .task-model-button').click()
   const picker=page.locator('.task-follow-up-form .task-model-popover')
   await picker.getByRole('button',{name:'Claude',exact:true}).click()
   await picker.getByRole('button',{name:tr(localeCopy.continueClaude),exact:true}).click()
   await expect(page.locator('dialog:modal').last()).toBeVisible()
   await still(page,'task-handoff')
   await page.keyboard.press('Escape')
   await page.route(/\/api\/list(?:\?|$)/,route=>{
     const path=new URL(route.request().url()).searchParams.get('path')??''
     return route.fulfill({json:{root:'/',path,git:null,entries:['src','tests','locales'].map(name=>({
       name,path:path+'/'+name,kind:'directory',isSymlink:false,supported:true,gitIgnored:false,git:null
     }))}})
   })
   await page.getByRole('button',{name:tr(fixtureCopy.taskDetails)}).click()
   await page.locator('.task-detail-popover button[data-task-info-action=fork]').click()
   await expect(page.locator('dialog:modal').last()).toBeVisible()
   await still(page,'task-fork')
   await page.context().close()
 }
 async function taskDocs(browser,url){
   const {page,json}=await openPage(browser,url,view)
   const data=detail(home,[user(tr(localeCopy.reviewLayout))])
   data.events.pop()
   data.events.push(event('approval_requested:playback','approval_requested',-2500,{
      turnId:'turn1',itemId:'playback',approvalId:'playback',title:tr(localeCopy.playbackTest),
      reason:tr(localeCopy.playbackReason),command:'npx playwright test tests/playback.spec.ts',
      cwd:project,decisions:['allow','allowForSession','deny','denyAndStop']
   }))
   await openTask(page,json,data)
   await expect(page.locator('.task-approval-card')).toBeVisible()
   await still(page,'approval-card')
   const watchPath=project+'/.caffold/plans/current'
   const content=[
     '# '+tr(fixtureCopy.homepageLayout),'',
     '- [x] '+tr(localeCopy.moveVideo),
     '- [x] '+tr(fixtureCopy.checkPlayback),
     '- [ ] '+tr(localeCopy.sendScreenshot),
   ].join('\n')
   const doc=name=>({path:watchPath+'/'+name,name,size:content.length,modifiedMs:now})
   await json('**/api/current-plan?*',{status:'ready',watchPath,plan:{title:tr(fixtureCopy.homepageLayout),completed:2,total:3,
     planDocument:doc('PLAN.md'),checklistDocument:doc('CHECKLIST.md')},problems:[]})
   await json(/\/api\/file\?/,{...doc('CHECKLIST.md'),content,language:'Markdown'})
   await openTask(page,json,conversation())
   await page.locator('.task-current-plan-checklist-action').click()
   await expect(page.locator('caffold-current-plan-document-dialog caffold-markdown-preview')).toContainText(tr(localeCopy.sendScreenshot))
   await still(page,'current-plan-checklist')
   await page.context().close()
 }
 async function technical(browser,url){
   const {page,json}=await openPage(browser,url,view)
   await page.route('**/api/terminal',route=>route.fulfill({status:204}))
   await page.routeWebSocket(/\/api\/terminal\/socket/,socket=>{
     socket.onMessage(()=>{})
     socket.send(JSON.stringify({type:'attached'}))
     socket.send(Buffer.from(['$ npm test','', '> vitest run','', '  ✓ tests/playback.spec.ts (6 tests)', '  ✓ tests/layout.spec.ts (4 tests)', '', '  Test Files  2 passed (2)','       Tests  10 passed (10)','', '$ '].join('\r\n')))
   })
   await openTask(page,json,conversation())
   await page.locator('caffold-task-detail-terminal > button').click()
   await expect(page.locator('caffold-terminal-page .xterm-rows')).toContainText('10 passed')
   await still(page,'terminal')
   await installManualRepository(page)
   await page.goto('/tasks/'+home.taskId+'/git/compare?base=origin%2Frelease%2F2.4&head=origin%2Fmain&file=src%2Fuploads%2FUploadButton.tsx')
   await emitTaskDetailBootstrap(page,conversation())
   await expect(page.locator('caffold-git-compare-page caffold-diff-viewer')).toContainText('ResumableUpload')
   await still(page,'git-compare')
   await page.context().close()
 }
 return {settings,workspace,taskDocs,technical}
}

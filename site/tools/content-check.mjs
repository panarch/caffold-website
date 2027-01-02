import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile, readdir} from "node:fs/promises";
import {dirname,join} from "node:path/posix";
import {agentNames,agents,content,languages} from "../.build/app/content.js";
import {manual} from "../.build/app/docs.js";
import {destinations,movedSections} from "../.build/app/reference.js";
import {sequences,featureShots,entry,outcome} from "../.build/app/paths.js";
import {scenes} from "../.build/app/scenes.js";
import ts from "typescript";
import {copy as contentCopy} from "../src/content.locale.ts";
import {copy as docsCopy} from "../src/docs.locale.ts";
import {copy as pageCopy} from "../src/pages.locale.ts";
import {displayLanguages,translator} from "../.build/app/locales.js";
import {frames,shares} from "./manifest.mjs";
import manifest from "../.build/assets.json" with {type:"json"};
import {assetId,fileHashes} from "./output.mjs";
import {waitForFonts} from "./offline-fonts.mjs";
import {checkPages} from "./page-check.mjs";

import {productFor} from "../../tools/product.mjs";

const {commit} = productFor("site");

const root = "assets/"+manifest.assetId+"/";
const lumen = root+"releases/v0.37.0/lumen-demo-workflow/";
const workspace = root+"releases/v0.38.0/";
const scenes038 = ["planning","shared-board","switcher","calendar"];
const voice = root+"releases/v0.39.0/";
const scenes039 = ["voice-call","choose-voice","call-bar","picture-in-picture","recent-calls","workspace","mobile-tabs"];
const access = root+"releases/v0.40.0/";
const scenes040 = ["devices","trails","previews","goose"];
const patch = root+"releases/v0.40.1/";
const scenes041 = ["calendar"];

async function checkOutput(){
  const files = fileHashes("dist");
  const names = Object.keys(files);
  assert.equal(names.length,Object.keys(manifest.files).length,"Unexpected file count in dist");
  for(const name of names) assert.equal(files[name],manifest.files[name],name+" changed since build");
  const assets = names.filter(name=>name.startsWith(root));
  const boards = languages.flatMap(lang=>["light","dark"].map(theme=>lumen+lang+"-"+theme+".webp"));
  assert.deepEqual(assets.filter(name=>name.startsWith(lumen)).sort(),boards.sort());
  assert.equal(new Set(boards.map(name=>files[name])).size,boards.length,"Repeated Lumen screenshot");
  for(const [folder,scenes] of [[workspace,scenes038],[voice,scenes039],[access,scenes040],[patch,scenes041]]){
    const snapshots = scenes.flatMap(scene=>languages.flatMap(lang=>
      ["light","dark"].map(theme=>folder+scene+"/"+lang+"-"+theme+".webp")));
    assert.deepEqual(assets.filter(name=>name.startsWith(folder)).sort(),snapshots.sort());
    assert.equal(new Set(snapshots.map(name=>files[name])).size,snapshots.length,"Repeated screenshot in "+folder);
  }
  assert.equal(assetId(Object.fromEntries(assets.map(name=>[name.slice(root.length),files[name]]))),manifest.assetId);
  assert.deepEqual(names.filter(name=>/\.(?:m?js|css)$/.test(name)),[root+"site.css",root+"site.js"]);
  await checkPages(files, root);
  const css = await readFile("dist/"+root+"site.css","utf8");
  for(const [,url] of css.matchAll(/url\(([^)]+)\)/g)){
    assert(files[join(root,url)],"Missing stylesheet asset "+url);
  }
  const js = await readFile("dist/"+root+"site.js","utf8");
  const tree = ts.createSourceFile("site.js",js,ts.ScriptTarget.Latest);
  function visit(node){
    assert(!ts.isImportDeclaration(node) && !(ts.isCallExpression(node) &&
      node.expression.kind===ts.SyntaxKind.ImportKeyword),"Unexpected import in site.js");
    ts.forEachChild(node,visit);
  }
  visit(tree);
  console.log("Verified standalone JS, CSS and",names.length,"files in dist");
}

export const required={
  walk:"walk-chat phone-dial phone-walk-call walk-board walk-report walk-note",
  pm:"board-review bot-delegate pm-issue pm-choice subscriptions pm-report board-after",
  parallel:"board-parallel parallel branch-homepage branch-translation-de diff-homepage diff-translation board-parallel-done",
  mobile:"board-mobile phone-diff phone-menu phone-definition phone-request desktop-result board-mobile-done",
  weekly:"board-weekly-map weekly-issue weekly-time automation weekly-report weekly-note",
  gathering:"board-gathering gathering-note shopping board-gathering-done"
};
const strip=id=>id.replace(/-compact$/,"").replace(/-dark$/,"");
// Include labels and dialog-only text even if a browser run never opens them.
// Capture scripts can share guide prompts or labels from another fixture.
async function checkMessages(){
  assert.deepEqual(languages,Object.keys(displayLanguages));
  assert.equal(languages.length,12);
  const used=new Map();
  const sources=[];
  for(const dir of ["src","src/releases","tools"]){
    for(const name of await readdir(dir)){
      const file=dir+"/"+name;
      if(name.endsWith(".locale.ts")) used.set(file,new Set());
      else if(/\.(ts|mjs)$/.test(name) && name!=="content-check.mjs") sources.push(file);
    }
  }
  for(const file of sources){
    const tree=ts.createSourceFile(file,await readFile(file,"utf8"),ts.ScriptTarget.Latest,true);
    const imports=new Map();
    for(const node of tree.statements){
      if(!ts.isImportDeclaration(node)) continue;
      const path=node.moduleSpecifier.text;
      if(!/\.locale\.(js|ts)$/.test(path)) continue;
      const target=join(dirname(file),path.replace(/\.js$/,".ts"));
      assert(used.has(target),file+" missing "+target);
      for(const item of node.importClause.namedBindings.elements){
        if((item.propertyName??item.name).text==="copy") imports.set(item.name.text,used.get(target));
      }
    }
    function visit(node){
      if(ts.isCallExpression(node) && /(^|\.)(t|tr)$/.test(node.expression.getText(tree))){
        const [arg]=node.arguments;
        assert(node.arguments.length===1 && ts.isPropertyAccessExpression(arg) &&
          imports.has(arg.expression.getText(tree)),file+" expected a locale message at "+node.getText(tree));
      }
      if(ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)){
        imports.get(node.expression.text)?.add(node.name.text);
      }
      ts.forEachChild(node,visit);
    }
    visit(tree);
  }
  const slots=text=>text.match(/\{\w+\}/g)?.sort()??[];
  const literals=text=>text.match(/`[^`]+`/g)?.sort()??[];
  // These short UI terms also occur unchanged in other languages.
  const sharedTerms=new Set(["board","website","review","design","mobile","status","area"]);
  let count=0;
  for(const [file,keys] of used){
    const {copy}=await import("../"+file);
    assert(keys.size,file+" has no consumers");
    assert.deepEqual(new Set(Object.keys(copy)),keys,file+" missing or unused messages");
    for(const [key,message] of Object.entries(copy)){
      const label=file+" "+key;
      assert.deepEqual(new Set(Object.keys(message)),new Set(languages),label);
      const checkEnglish=file.startsWith("tools/") ? !sharedTerms.has(key) : message.en.length>28;
      for(const [lang,value] of Object.entries(message)){
        const where=label+" "+lang;
        assert(value.trim() && !/@\d+|undefined/.test(value),where);
        assert.deepEqual(slots(value),slots(message.en),where+" placeholders");
        if(file.startsWith("src/releases/")){
          assert.deepEqual(literals(value),literals(message.en),where+" code spans");
          assert.equal(value.split("**").length,message.en.split("**").length,where+" emphasis");
        }
        if(lang!=="en" && checkEnglish) assert.notEqual(value,message.en,where+" untranslated text");
      }
      count++;
    }
  }
  console.log(count,"messages in",used.size,"locale modules verified for",languages.length,"languages");
}
// Compare the copyable messages to the vocabulary used in the isolated product.
function examples(locale){
  const {prompts,cases}=content(locale);
  const story=id=>cases.find(s=>s.id===id);
  const docs=manual(locale);
  function message(id,section){
    const answer=docs.find(d=>d.id===id).sections.find(s=>s.id===section);
    assert(answer?.prompt && answer.recipient,locale+" "+id+"#"+section);
    return answer.prompt;
  }
  assert.equal(message("bots","role"),prompts.role);
  assert.equal(message("bots","delegate"),story("pm").prompt);
  assert.equal(message("board","create"),prompts.organize);
  assert.equal(message("board","layout"),prompts.order);
  assert.equal(message("notes","memory"),story("gathering").prompt);
  assert.equal(message("schedules","create"),story("weekly").prompt);
  assert.notEqual(message("schedules","cancel"),story("weekly").prompt);
  const t=translator(locale);
  assert.deepEqual(
    [prompts.role,prompts.first,prompts.trees,prompts.sample,message("bots","messages"),
      story("pm").prompt,story("pm").reply,story("mobile").prompt,story("gathering").reply,
      message("subscriptions","report"),message("development","review")],
    [contentCopy.rolePrompt,contentCopy.firstPrompt,contentCopy.worktreesPrompt,contentCopy.samplePrompt,
      docsCopy.followUpPrompt,contentCopy.pmPrompt,contentCopy.pmReply,contentCopy.mobilePrompt,
      contentCopy.shoppingPrompt,docsCopy.followPrompt,contentCopy.branchPrompt].map(t),
    locale+" fixture dialogue"
  );
}

export async function assets(){
  await checkOutput();
  await checkMessages();
  for(const language of languages) examples(language);
  const hashes=new Map();
  const master=Object.keys(frames).filter(k=>!k.includes("/"));
  for(const id of ["github-pr","folder-recovery","settings-language-servers","settings-decision-model","settings-fonts",
    "settings-devices","settings-previews","settings-goose","calendar","task-new","command-approval",
    "walk-chat","walk-board","walk-report","walk-note","switcher","voice-recording","settings-voice-chat","call-contacts","call-board","call-record"]){
    assert(frames[id] && frames[id+"-compact"],id+" needs a narrow capture");
  }
  const keys=languages.flatMap(l=>master.map(id=>l==="en"?id:l+"/"+id));
  assert.deepEqual(Object.keys(frames).sort(),keys.sort(),"Every language must have a complete set");
  const expected={bots:["bot-new","bot-delegate","bot-trace"],board:["board-map","pm-issue","board-review","closed"],
    keyboard:["action-hints","switcher","keyboard-shortcuts"],
    input:["settings-voice-input","voice-recording"],
    "voice-chat":["settings-voice-chat","call-contacts","call-board","call-record"],
    schedules:["automation","history","calendar"],notes:["gathering-note","bot-files"],devices:["settings-remote-access","settings-devices","settings-notifications"],
    worktrees:["parallel","task-details"],agents:["agents"],"agent-setup":["settings-copilot","settings-goose"],
    permissions:["approval-card","settings-decision-model","command-approval","settings-browser-use"],updates:["about"],
    host:["settings-fonts"],development:["phone-menu","phone-definition","settings-language-servers","settings-previews"],troubleshooting:["folder-recovery"]};
  for(const doc of manual("ko")){
    for(const scene of expected[doc.id]??[])assert(doc.sections.some(s=>s.image===scene||s.comparison===scene),doc.id+" missing "+scene);
  }
  assert.equal(new Set(Object.values(destinations)).size,34);
  assert.equal(Object.values(sequences).flat().length,11);
  const ids=Object.values(required).flatMap(path=>path.split(" "));
  assert.equal(ids.length,new Set(ids).size);
  for(const [id,frame] of Object.entries(frames)){
    const data=await readFile("dist/"+root+"scenes/"+id+".webp");
    const name=id.split("/").at(-1);
    const locale=id.includes("/")?id.split("/")[0]:"en";
    const dark=/-dark(-compact)?$/.test(name);
    const other=dark?id.replace(/-dark(?=-compact$|$)/,""):id.replace(/(-compact)?$/,"-dark$1");
    assert.equal(frame.file,name+".webp");
    assert.equal(frame.locale,locale);
    assert.equal(frame.commit,commit,id+" product version");
    assert.equal(frame.theme,dark?"dark":"light",id);
    if (/^(diff-homepage|desktop-request)(-dark)?$/.test(name)) {
      assert.equal(frame.width*10,frame.height*16,id+" laptop screen");
    }
    if (name.startsWith("phone-")) {
      assert.deepEqual(frame.view,{width:430,height:873},id+" phone app viewport");
    }
    assert(frames[other] && frames[other].sha256!==frame.sha256,other);
    assert.deepEqual([frame.width,frame.height],[frames[other].width,frames[other].height],id);
    assert.equal(data.toString("ascii",8,12),"WEBP");
    const hash=createHash("sha256").update(data).digest("hex");
    assert.equal(frame.sha256,hash,id);
    // Only source code and icons are visible in this narrow view. LTR pixels can coincide.
    if(hashes.has(hash))assert(/^source-package(-dark)?-compact$/.test(name) && hashes.get(hash)===name,"repeated file "+id);
    hashes.set(hash,name);
    for(const value of frame.models??[]) assert.match(value,strip(name)==="task-handoff"?/(?:6\.3 Astra|Opus 5\.5).*xhigh/s:/6\.3 Astra.*xhigh/s);
    assert(scenes(locale,name.endsWith("-compact"))[strip(name)]?.trim().length>=5,id);
  }
  assert.deepEqual((await readdir("public/assets/scenes",{recursive:true})).filter(n=>n.endsWith(".webp")).sort(),keys.map(k=>k+".webp").sort());
  for(const lang of languages){
    const docs=manual(lang);
    const targets=new Set(docs.flatMap(d=>[d.id,...d.sections.map(s=>d.id+"#"+s.id)]));
    const {features,cases}=content(lang);
    assert.deepEqual(features.map(f=>f.id),content("en").features.map(f=>f.id));
    assert.deepEqual(features.map(f=>f.id).sort(),Object.keys(featureShots).sort());
    for(const feature of features){
      const label=lang+" #"+feature.id;
      assert(feature.name.trim() && feature.title.trim() && feature.intro.trim() && feature.group.trim(),label);
      if(feature.use)assert(cases.some(c=>c.id===feature.use),label+" case");
      if(feature.points)assert.equal(feature.headings.length,feature.points.length,label+" headings");
      for(const link of feature.links)assert(targets.has(link),label+" missing "+link);
      for(const id of featureShots[feature.id])assert(frames[id],label+" missing "+id);
    }
    for(const id of ["server","pairing","remote","pwa","agent","muse","board-location","no-report","stuck","folder","restore","notifications","voice","voice-chat","report"]){
      assert(targets.has("troubleshooting#"+id),lang+" missing troubleshooting#"+id);
    }
    const groups=docs.filter((d,i)=>d.group!==docs[i-1]?.group).map(d=>d.group);
    assert.equal(new Set(groups).size,groups.length,lang+" noncontiguous manual groups");
    assert.equal(new Set(docs.map(d=>d.id)).size,docs.length);
    assert.deepEqual(docs.find(d=>d.id==="agent-setup").sections.map(s=>[s.id,s.title]),Object.entries(agentNames));
    for(const [old,target] of movedSections){
      assert(!targets.has(old) && targets.has(target),lang+" moved section "+old);
    }
    for(const path of Object.values(destinations)){
      const [doc,id]=path.split("#");
      const answer=docs.find(d=>d.id===doc)?.sections.find(s=>s.id===id);
      assert(answer?.body.length>=(/^(ja|zh)/.test(lang)?20:40),lang+" "+path);
    }
    for(const doc of docs){
      assert.equal(new Set(doc.sections.map(x=>x.id)).size,doc.sections.length);
      for(const section of doc.sections){
        assert(section.body.trim() && section.title.trim());
        if(section.image) assert(frames[section.image],section.image);
        if(section.comparison) assert(section.image && frames[section.comparison],section.comparison);
        for(const link of section.related??[])assert(targets.has(link),lang+" broken reference "+link);
      }
    }
    for(const story of content(lang).cases){
      const path=required[story.id].split(" ");
      assert.equal(path[0],entry[story.id]);
      assert.equal(path.at(-1),outcome[story.id]);
      assert(story.prompt && story.result && story.lead);
      for(const id of path)assert(frames[id],id);
    }
  }
  console.log(keys.length,"localized files,",hashes.size,"distinct images, 34 answers in all locales, 11 core steps OK");
}

if (import.meta.main) await assets();

export async function walkthroughs(browser,base,save) {
  const p=await browser.newPage({colorScheme:"light"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(6000);
  const settle=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  const snap=async(name,fullPage=false)=>{
    if(save)await p.screenshot({path:"review/"+name+".png",fullPage});
  };
  const load=async()=>p.locator(".scene").evaluateAll(async figures=>{
    const result=[];
    for(const el of figures){
      const i=el.querySelector("img");
      i.scrollIntoView({block:"center"});
      await i.decode();
      if(i.loading!=="lazy"||!i.alt||el.querySelector("figcaption")?.textContent===i.alt||
        el.querySelector("a")||!el.querySelector(".scene-open[aria-haspopup=dialog]")||
        i.width<1||i.naturalWidth!==Number(i.getAttribute("width"))||i.naturalHeight!==Number(i.getAttribute("height")))throw Error(i.src);
      result.push(el.dataset.scene);
    }
    return result;
  });
  for(const [device,width,height] of [["desktop",1440,900],["phone",390,844]]){
    await p.setViewportSize({width,height});
    for(const lang of languages){
      const root=base+"/"+lang+"/";
      await p.goto(root+"use-cases/pm/");
      await p.waitForSelector(".scene");
      let geometry;
      for(const story of content(lang).cases){
        const slug=story.id;
        if(width<950) await p.click(".section-button");
        const link=':is(aside,.rail) a[href$="/'+slug+'/"]';
        await p.click(link);
        await p.mouse.move(1,1);
        await settle();
        assert.equal(p.url(),root+"use-cases/"+slug+"/");
        assert.equal(await p.locator(link).getAttribute("aria-current"),"page");
        const shape=await p.evaluate(()=>[...document.querySelectorAll("aside,aside a,article")].map(e=>{
          const r=e.getBoundingClientRect();
          return [r.x,r.y,r.width,e.matches("article")?0:r.height];
        }));
        if(geometry)assert.deepEqual(shape,geometry,lang+slug);
        geometry=shape;
        if(slug==="walk"){
          assert.equal(await p.locator("button.walk-cover img").count(),1);
          assert.equal(await p.locator("#movie video[preload=none]:not([src])").count(),1);
          assert.equal(await p.locator("#verify + p").textContent(),story.result);
          assert.equal(await p.locator("#request + .call-detail .request p").textContent(),story.prompt);
          await p.locator(".walk-cover img").evaluate(img=>img.decode());
        }else assert.equal(await p.locator("#request + .snippet p").textContent(),story.prompt);
        if(story.reply)assert.equal(await p.locator("#follow-up ~ .request").first().locator("p").textContent(),story.reply);
        assert(await p.locator(".request").evaluateAll(nodes=>nodes.length>0 && nodes.every(el=>
          el.querySelector("strong")?.textContent.trim() && el.querySelector(".snippet p")?.textContent.trim() &&
          el.querySelector("button[data-hint]"))),lang+" "+slug+" addressed follow-up");
        assert(await p.evaluate(selector=>document.querySelector(selector).getBoundingClientRect().top <
          document.querySelector(".snippet").getBoundingClientRect().top &&
          document.documentElement.scrollWidth<=innerWidth,slug==="walk"?".lead + .walk-cover":".lead + .scene"));
        await p.keyboard.press("f");
        await p.waitForSelector(".action-hint-dialog[open]");
        await p.keyboard.press("Escape");
        await p.keyboard.press("s");
        await p.waitForSelector(".scroll-outline");
        await p.keyboard.press("j");
        assert(await p.evaluate(()=>scrollY>0));
        await p.keyboard.press("Escape");
        assert.deepEqual(await load(),required[slug].split(" "));
        await p.evaluate(()=>scrollTo(0,0));await settle();
        if(lang==="ko"){
          await snap("case-"+slug+"-"+device);
          await snap("full-"+slug+"-"+device,true);
        }
        await p.click('.next a[href$="/docs/'+story.doc+'/"]');
        await p.waitForSelector(".manual h1");
        assert.equal(p.url(),root+"docs/"+story.doc+"/");
        await p.goBack();await p.waitForSelector(".scene");await settle();
        assert.equal(new URL(p.url()).pathname,"/"+lang+"/use-cases/"+slug+"/");
      }
      await p.goto(root+"#anywhere");await p.waitForSelector(".devices");await settle();
      assert.equal(await p.locator("#anywhere .device-pair .sample").count(),0);
      assert(await p.evaluate(()=>{
        const [a,b]=Array.from(document.querySelectorAll(".devices img"),i=>i.getBoundingClientRect());
        const status=document.querySelector(".devices .phone-status").getBoundingClientRect();
        const phone=document.querySelector(".devices .phone-status").parentElement;
        const bottom=phone.getBoundingClientRect().bottom-parseFloat(getComputedStyle(phone).borderBottomWidth);
        return a.width>b.width && b.width>60 && (a.right<=b.left||b.right<=a.left) &&
          Math.abs(status.bottom-b.top)<1 && Math.abs(bottom-b.bottom)<1;
      }));
      if(lang==="ko"){
        await p.locator(".devices img").evaluateAll(all=>Promise.all(all.map(i=>i.decode())));
        await snap("devices-"+device);
      }
      await p.goto(root+"docs/agents/#cli");await p.waitForSelector(".cli");await settle();
      assert.deepEqual(await p.locator("table tbody th bdi").allTextContents(),agents);
      assert.deepEqual(await p.locator(".cli tbody th a").evaluateAll(rows=>rows.map(a=>a.href)),
        Object.keys(agentNames).map(id=>root+"docs/agent-setup/#"+id));
      assert.match(await p.locator("table tbody tr").filter({hasText:"Goose"}).innerText(),/1\.64\.0/);
      if(lang==="ko")await snap("versions-"+device);
      await p.locator(".pager").scrollIntoViewIfNeeded();
      for(const [rel,side] of [["prev","left"],["next","right"]]){
        const arrow=p.locator(".pager a[rel="+rel+"] .arrow-"+side);
        assert.equal(await arrow.evaluate(e=>getComputedStyle(e).transform!=="none"),lang==="ar");
      }
      if(lang==="ko")await snap("pager-"+device);
      await p.goto(root+"changelog/#board");await p.waitForSelector("h1");
      const articles=p.locator(".releases article");
      const versions=["v0.40.1","v0.40.0","v0.39.0","v0.38.0","v0.37.0","v0.36.0"];
      assert.deepEqual(await articles.locator(".eyebrow").allTextContents(),
        versions.map(()=>content(lang).nav.changelog),lang);
      assert.deepEqual(await articles.locator(".lead + a").evaluateAll(links=>links.map(a=>a.href)),
        versions.map(version=>"https://github.com/caffold/caffold/releases/tag/"+version),lang);
      const current=p.locator("article[aria-labelledby=v0-40-1]");
      assert.deepEqual(await current.locator("h2,ul,figure").evaluateAll(nodes=>
        nodes.map(node=>node.tagName==="UL"?node.children.length:node.id||node.dataset.scene)),
        ["v0-40-1-improvements",5,"calendar","v0-40-1-bug-fixes",5],lang);
      assert.deepEqual(await current.locator("li a").evaluateAll(links=>links.map(a=>[a.textContent,a.href])),[
        ["Tailscale Serve","https://tailscale.com/docs/features/tailscale-serve"],["Goose","https://goose-docs.ai/"]
      ],lang);
      const devices=p.locator("article[aria-labelledby=v0-40-0]");
      assert.equal(await devices.locator("h3").count(),6,lang);
      assert.deepEqual(await devices.locator("ul").evaluateAll(lists=>lists.map(list=>list.children.length)),[2,2,2,11],lang);
      assert.equal(await devices.locator("blockquote").count(),1,lang);
      assert.equal(await devices.locator("li code").textContent(),"caffold auth pair",lang);
      assert.equal(await devices.locator('strong a[href="https://goose-docs.ai/"]').textContent(),"Goose",lang);
      const calls=p.locator("article[aria-labelledby=v0-39-0]");
      assert.equal(await calls.locator("h3").count(),6,lang);
      assert.deepEqual(await calls.locator("ul").evaluateAll(lists=>lists.map(list=>list.children.length)),[5,3,7],lang);
      assert.equal(await calls.locator("code").textContent(),"Esc",lang);
      const shared=p.locator("article[aria-labelledby=v0-38-0]");
      assert.equal(await shared.locator("h3").count(),5,lang);
      assert.deepEqual(await shared.locator("ul").evaluateAll(lists=>lists.map(list=>list.children.length)),[2,7],lang);
      assert.equal(await shared.locator("blockquote").count(),3,lang);
      for(const [article,folder,scenes] of [[current,patch,scenes041],[devices,access,scenes040],[calls,voice,scenes039],[shared,workspace,scenes038]]){
        assert.deepEqual(await article.locator("figure img").evaluateAll(images=>
          images.map(img=>img.alt.trim() && img.getAttribute("src"))),
          scenes.map(scene=>"/"+folder+scene+"/"+lang+"-light.webp"),lang);
        // The old #board anchor lands below these lazy images. Reserve their space before they load.
        assert(await article.locator("figure img").evaluateAll(images=>images.every(img=>
          img.clientWidth>0 && img.clientWidth<=Number(img.getAttribute("width")) && img.clientHeight>0)),lang);
      }
      const release=p.locator("article[aria-labelledby=v0-37-0]");
      assert.deepEqual(await release.locator("ul").evaluateAll(lists=>lists.map(list=>list.children.length)),[2,3,5,11,2],lang);
      assert.equal(await release.locator("blockquote").count(),4,lang);
      const workflow=release.locator("figure img");
      assert((await workflow.getAttribute("alt"))?.trim(),lang);
      assert.equal(await workflow.getAttribute("src"),"/"+lumen+lang+"-light.webp",lang);
      if(width<950)await p.click(".section-button");
      const indent=await p.evaluate(()=>{
        const bounds=s=>document.querySelector(s).getBoundingClientRect();
        const parent=bounds(".version"),child=bounds(".subsections a");
        return document.dir==="rtl"?parent.right-child.right:child.left-parent.left;
      });
      assert(indent>=10,lang+" release "+indent);
      if(lang==="ko")await snap("versions-tree-"+device);
    }
    if(save){
      for(const f of content("ko").features){
        await p.goto(base+"/ko/features/#"+f.id);await p.waitForSelector("article");
        assert.deepEqual(await load(),featureShots[f.id]);
      }
      for(const doc of manual("ko")){
        await p.goto(base+"/ko/docs/"+doc.id+"/");await p.waitForSelector(".toc");
        const ids=await load();
        assert.equal(ids.length,new Set(ids).size,doc.id);
        for(const s of doc.sections){
          if(s.image)assert(ids.includes(s.image));
          if(s.comparison)assert(ids.includes(s.comparison));
        }
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),Object.keys(required).length,"case paths ×",languages.length,"languages × 2 viewport sizes, geometry, lazy images, F/S and related docs OK");
  await p.close();
}

export async function fragments(browser,base){
  const paths=new Set([...Object.values(destinations),"troubleshooting#folder","updates#runtime","troubleshooting#voice-chat"]);
  for(const doc of manual("en").filter(d=>["keyboard","input","voice-chat"].includes(d.id))){
    for(const section of doc.sections) paths.add(doc.id+"#"+section.id);
  }
  const p=await browser.newPage({viewport:browser.browserType().name()==="webkit"?{width:390,height:844}:{width:1440,height:900}});
  p.setDefaultTimeout(4000);
  for(const lang of languages){
    const docs=manual(lang);
    for(const [old,target] of movedSections){
      const [source,hash]=old.split("#");
      const [article,id]=target.split("#");
      const root=base+"/"+lang+"/docs/";
      await p.goto(root+source+"/?from=bookmark#"+hash);
      await p.waitForSelector(".manual h2#"+id);
      assert.equal(p.url(),root+article+"/?from=bookmark#"+id);
      assert.equal(await p.locator(".toc [aria-current=location]").getAttribute("href"),"/"+lang+"/docs/"+article+"/#"+id);
    }
    for(const path of paths){
      const [page,section]=path.split("#");
      const answer=docs.find(d=>d.id===page).sections.find(s=>s.id===section);
      const url=base+"/"+lang+"/docs/"+page+"/#"+section;
      await p.goto(url);
      await p.waitForSelector("#"+section);
      await waitForFonts(p);
      const result=await p.evaluate(async id=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const node=document.getElementById(id);
        const rect=node.getBoundingClientRect();
        const bar=(document.querySelector(".section-button")??document.querySelector("header")).getBoundingClientRect();
        return {hash:document.querySelector(".toc [aria-current=location]")?.hash, body:node.nextElementSibling.textContent,
          top:rect.top, bottom:rect.bottom, bar:bar.bottom, height:innerHeight};
      },section);
      assert.equal(result.hash,"#"+section,url);
      assert.equal(result.body,answer.body,url);
      const {top,bottom,bar,height}=result;
      assert(top>=bar-1 && bottom<=height,`${url} heading [${top}, ${bottom}], visible [${bar}, ${height}]`);
    }
    // The old combined article is still a valid entry point for saved links.
    for(const [section,page] of [["keyboard","keyboard"],["voice","input"],["call-history","voice-chat"]]){
      const root=base+"/"+lang+"/docs/";
      const suffix="/?from=bookmark#"+section;
      await p.goto(root+"input"+suffix);
      await p.waitForSelector(".manual #"+section);
      assert.equal(p.url(),root+page+suffix);
    }
  }
  await p.close();
  console.log(browser.browserType().name(),paths.size,"×",languages.length,"docs deep links, active section, heading position and answer text OK");
}

export async function switching(browser,base){
  if(browser.browserType().name()==="chromium"){
    const page=await browser.newPage();
    await page.goto(base+"/ko/");
    // Check actual pixels too. A renamed light capture can have the correct path and hash.
    const measurements=await page.evaluate(async ({ids,root})=>{
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=20;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const results=[];
      for(const id of ids){
        const image=new Image();
        image.src="/"+root+"scenes/"+id+".webp";
        await image.decode();
        ctx.drawImage(image,0,0,20,20);
        const pixels=ctx.getImageData(0,0,20,20).data;
        let total=0;
        for(let i=0;i<pixels.length;i+=4)total+=pixels[i]+pixels[i+1]+pixels[i+2];
        results.push([id,image.naturalWidth,image.naturalHeight,total/1200]);
      }
      return results;
    },{ids:Object.keys(frames),root});
    for(const [id,w,h,brightness] of measurements){
      const frame=frames[id];
      assert.equal(frame.width,w,id);
      assert.equal(frame.height,h,id);
      assert.equal(brightness<124,frame.theme==="dark",id+" brightness "+brightness);
    }
    await page.close();
  }
  for(const width of [390,1440]){
    const p=await browser.newPage({colorScheme:"dark",viewport:{width,height:844}});
    p.setDefaultTimeout(5000);
    const route=base+"/ko/use-cases/pm/";
    const verify=async(lang,dark)=>{
      const prefix="/"+root+"scenes/"+(lang==="en"?"":lang+"/");
      const suffix=(dark?"-dark":"")+(width<=620?"-compact":"")+".webp";
      const url=prefix+"pm-choice"+suffix;
      await p.waitForSelector('[data-scene=pm-choice] img[src="'+url+'"]');
      await p.locator('[data-scene=pm-choice] img').scrollIntoViewIfNeeded();
      const state=await p.evaluate(async()=>{
        const figure=document.querySelector('[data-scene=pm-choice]');
        const i=figure.querySelector("img");
        await i.decode();
        return [document.documentElement.lang,document.documentElement.dataset.theme,new URL(i.currentSrc).pathname];
      });
      assert.deepEqual(state,[lang,dark?"dark":"light",url]);
      for (const selector of ['property="og:image"', 'name="twitter:image"']) {
        assert.equal(await p.locator(`meta[${selector}]`).getAttribute("content"),
          "https://caffold.dev/assets/brand/"+shares[lang].file);
      }
      assert.equal(await p.locator('meta[property="og:image:alt"]').getAttribute("content"),pageCopy.shareImage[lang]);
    };
    const toggle=async dark=>{
      if(width>620)return p.click(".theme");
      await p.click(".preferences");
      await p.locator(".segments button").nth(dark?2:1).click();
      await p.keyboard.press("Escape");
    };
    await p.goto(route);
    await verify("ko",true);
    await p.emulateMedia({colorScheme:"light"});
    await verify("ko",false);
    await toggle(true);
    await verify("ko",true);
    await p.reload();
    await verify("ko",true);
    for(const lang of [...languages.filter(l=>l!=="ar"&&l!=="ko"),"ar","ko"]){
      await p.click(".preferences");
      assert.equal(await p.locator(".language-grid a").count(),languages.length);
      assert(await p.locator("#options").evaluate(d=>d.scrollWidth<=d.clientWidth));
      await p.click(".segments [lang="+lang+"]");
      await verify(lang,true);
    }
    await p.goBack();
    await verify("ar",true);
    await toggle(false);
    await verify("ar",false);
    await p.reload();
    await verify("ar",false);
    await p.close();
  }
  console.log(browser.browserType().name(),"localized image on theme, locale, reload, history and system changes OK");
}


export async function imageViewer(browser,base){
  for(const width of [1440,390]){
    const page=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
    page.setDefaultTimeout(4500);
    const dialog=page.locator("#preview");
    const open=page.locator(".scene-open").first();
    const image=dialog.locator("img");
    const press=key=>page.keyboard.press(key);
    const state=()=>page.evaluate(()=>[scrollY,location.href,history.length]);
    let popups=0;
    page.on("popup",()=>popups++);
    for(const lang of languages){
      await page.goto(base+"/"+lang+"/features/#workspace");
      await open.waitFor();
      await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))});
      const menu=page.locator("aside,.rail").first();
      assert.deepEqual(await menu.locator("a").allTextContents().then(items=>items.map(s=>s.trim())),content(lang).features.map(f=>f.name));
      if(lang!=="en")assert.notDeepEqual(content(lang).featureNames,content("en").featureNames);
      assert.equal(await page.locator(".brand img").evaluate(img=>getComputedStyle(img).transform!=="none"),lang==="ar");
      assert(await page.evaluate(()=>document.querySelector(".feature h1").getBoundingClientRect().top>=(document.querySelector(".section-button")??document.querySelector("header")).getBoundingClientRect().bottom));
      await open.evaluate(el=>el.scrollIntoView({block:"center"}));
      await page.waitForTimeout(80);
      const before=await state();
      const src=await open.locator("img").getAttribute("src");
      if(lang==="ko"){
        await press("f");
        const badge=page.locator(".action-hint-badge");
        const code=await badge.evaluateAll((badges,label)=>badges.find(b=>b.ariaLabel.endsWith(label))?.textContent,await open.getAttribute("aria-label"));
        assert(code);
        await page.keyboard.type(code.toLowerCase());
      } else if(width===390) await open.tap();
      else await open.click();
      await image.waitFor();
      await image.evaluate(i=>i.decode());
      assert.equal(await image.getAttribute("src"),src);
      const fitted=await image.boundingBox();
      assert(fitted.width>(await open.boundingBox()).width);
      await press("f");
      await page.waitForSelector(".action-hint-dialog[open]");
      assert.equal(await page.locator(".action-hint-badge").count(),2);
      await press("Escape");
      assert(await dialog.isVisible());
      await image.click();
      await page.waitForSelector("#preview[data-zoomed]");
      assert((await image.boundingBox()).width>fitted.width);
      await press("s");
      await page.waitForSelector("#preview .scroll-outline");
      const pos=()=>dialog.locator(".preview-stage").evaluate(e=>[e.scrollLeft,e.scrollTop]);
      const [x,y]=await pos();
      await press("j");await press("l");
      const [xx,yy]=await pos();
      assert(xx>x&&yy>y);
      await press("Escape");
      await dialog.locator(".tool").first().click();
      await page.waitForSelector("#preview:not([data-zoomed])");
      if(lang==="ko")await press("Escape");
      else if(lang==="ar")await dialog.locator(".tool").last().click();
      else await page.mouse.click(5,5);
      await dialog.waitFor({state:"hidden"});
      assert(await open.evaluate(el=>document.activeElement===el));
      assert.deepEqual(await state(),before);
      assert.equal(popups,0);
      await page.goto(base+"/"+lang+"/docs/bots/");
      await page.waitForSelector(".snippet");
      assert(await page.locator(".snippet").first().evaluate(el=>{
        const p=el.querySelector("p").getBoundingClientRect();
        const b=el.querySelector("button").getBoundingClientRect();
        return Math.abs(p.top+p.height/2-b.top-b.height/2)<1 && (b.left>=p.right||b.right<=p.left) && el.scrollWidth<=el.clientWidth;
      }));
    }
    await page.close();
  }
  console.log(browser.browserType().name(),"translated feature menus, RTL logo, prompts and in-page image viewer with F/S, Esc, focus and scroll return OK");
}

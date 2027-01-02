import assert from "node:assert/strict";
import {waitForFonts} from "./offline-fonts.mjs";
import {manual} from "../.build/app/docs.js";
import {content} from "../.build/app/content.js";
import {pagePath} from "../.build/app/pages.js";

export async function navigation(browser, base, shots) {
  const page = await browser.newPage({colorScheme:"light"});
  page.setDefaultTimeout(3200);
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  const key = k=>page.keyboard.press(k);
  const el = s=>page.locator(s).first();
  const click = s=>el(s).click();
  const wait = s=>el(s).waitFor();
  const settle = ()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  const capture = async id=>{
    await settle();
    if (shots) await page.screenshot({path:"review/"+id+".png"});
  };
  const desktop = {width:1366,height:768};
  const phone = {width:390,height:844};
  const repos = ["https://github.com/caffold/caffold","https://github.com/caffold/caffold-website"];
  const hud = ".scroll-outline";
  const choices = ".scroll-selector[open]";
  const hints = ".action-hint-dialog:not(.scroll-selector)[open]";
  const clear = async ()=>assert.equal(await page.locator([hud,choices,hints].join(",")).count(),0);
  const position = ()=>page.evaluate(()=>[scrollY,document.querySelector("aside")?.scrollTop ?? 0]);
  const focus = s=>page.waitForFunction(s=>document.activeElement.matches(s),s);
  const current = async id=>{
    await settle();
    assert.equal(new URL(page.url()).hash,"#"+id);
    assert.equal(await el(".chapters [aria-current=location]").getAttribute("href"),new URL(page.url()).pathname+"#"+id);
    const coords = await el("#"+id).evaluate(node=>[
      node.getBoundingClientRect().top,node.getBoundingClientRect().bottom,
      document.querySelector(".section-button,header").getBoundingClientRect().bottom,
      document.querySelector(".section-button")?.getBoundingClientRect().bottom || 0,innerHeight]);
    assert(coords[0]>=Math.max(coords[2],coords[3])-1 && coords[1]<coords[4], id+" "+coords);
  };

  for (const [size,view] of [["desktop",desktop],["phone",phone]]) {
    await page.setViewportSize(view);
    const compact = size === "phone";
    for (const lang of ["ko","en","ar"]) {
      const root = "/"+lang+"/";
      const sections = Object.keys(content(lang).nav);
      const pages = sections.map(path=>pagePath(lang,path));
      const visit = async section=>{
        const i = sections.indexOf(section);
        if (compact) await click(".page-button");
        assert.deepEqual(await page.locator(".pages a").evaluateAll(links=>links.map(a=>a.pathname)),pages);
        await click(".pages a:nth-child("+(i+1)+")");
        await settle();
        assert.equal(page.url(),base+pages[i]);
        assert.equal(await el(".pages [aria-current=page]").getAttribute("href"),pages[i]);
        assert.equal(await page.evaluate(()=>scrollY),0);
      };
      await page.goto(base+root);
      await wait(".intro");
      const github = el("header a.github");
      assert.equal(await github.getAttribute("href"),repos[0]);
      assert.equal(await github.getAttribute("aria-label"),"GitHub · caffold/caffold");
      assert.equal(await github.getAttribute("title"),"GitHub · caffold/caffold");
      assert.equal(await github.getAttribute("target"),"_blank");
      assert.equal(await github.getAttribute("rel"),"noopener");
      await github.locator("img").evaluate(img=>img.decode());
      const descriptions = await page.locator(".footer-project p").allTextContents();
      assert.equal(descriptions.length,2);
      assert(descriptions.every(text=>text.trim()));
      const footer = await page.locator("footer a").evaluateAll(links=>links.map(a=>({
        href:a.href, external:a.target==="_blank" && a.relList.contains("noopener"),
        name:a.getAttribute("aria-label")
      })));
      assert.deepEqual(footer.map(link=>link.href),repos.flatMap(url=>[url,url+"/blob/main/LICENSE"]));
      assert(footer.every(link=>link.external && link.name));
      assert.equal(new Set(footer.map(link=>link.name)).size,footer.length);
      await visit("get-started");
      const pair=page.locator(".snippet code").filter({hasText:"caffold auth pair"});
      assert.equal(await pair.textContent(),"caffold auth pair");
      assert(await pair.isVisible());
      assert.equal(await page.locator('article a[href$="/troubleshooting/#pairing"]').count(),1);
      if (lang==="ko") await capture("guide-"+size);
      if (compact) {
        await click(".page-button");
        if(lang==="ko") await capture("pages-phone");
        await key("Escape");
        await focus(".page-button");
        await click(".section-button");
        if(lang==="ko") await capture("steps-phone");
        await key("Escape");
        await focus(".section-button");
      }
      for (const id of ["connect","first-task","optional","evidence","install"]) {
        if (compact) await click(".section-button");
        await click(".chapters a[href$='#"+id+"']");
        await current(id);
        await focus("#"+id);
        if (id==="optional" && lang==="ko") await capture("optional-"+size);
      }
      const historySize = await page.evaluate(()=>history.length);
      await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
      // The final chapter includes a full diff and now exceeds one screen.
      await settle();
      assert.equal(new URL(page.url()).hash,"#optional");
      assert.equal(await el(".chapters [aria-current=location]").getAttribute("href"),root+"get-started/#optional");
      assert(await el('[data-scene="diff-readme"]').evaluate(e=>e.getBoundingClientRect().top<innerHeight));
      await page.evaluate(()=>document.getElementById("connect").scrollIntoView());
      await current("connect");
      assert.equal(await page.evaluate(()=>history.length),historySize);
      await visit("get-started");
      await click("article a[href$='#first-task']");
      await current("first-task");
      await page.goto(base+root+"get-started/#evidence");
      await current("evidence");
      await page.reload();
      // A click retry while the sticky language button changes width can
      // scroll the page to another chapter before the dialog even opens.
      await waitForFonts(page);
      await current("evidence");
      await click(".preferences");
      assert.equal(new URL(page.url()).hash,"#evidence");
      await click(".segments a[lang="+(lang === "ar" ? "ko" : "ar")+"]");
      await waitForFonts(page);
      await current("evidence");
      await page.goBack();
      await current("evidence");
      assert.equal(await el("html").getAttribute("lang"),lang);
      if(lang==="ar") await capture("guide-rtl-"+size);
      for (const section of sections.filter(key=>key && key!=="get-started")) {
        await visit(section);
        if (section==="changelog") {
          if (compact) await click(".section-button");
          await click(".chapters a[href$='#across-boards']");
          await current("across-boards");
        } else {
          const index=page.locator('[data-index="'+section+'"]');
          await index.waitFor();
          if (section==="features") {
            const features=content(lang).features;
            const cards=index.locator(".capabilities a");
            assert.deepEqual(await cards.evaluateAll(links=>links.map(a=>a.hash)),features.map(f=>"#"+f.id));
            await index.locator("input").fill("GitHub");
            assert(await cards.count()>0 && await cards.count()<features.length);
            await index.locator("a[href$='#github']").click();
            await wait("article#github");
          } else if (section==="use-cases") {
            assert.equal(await index.locator(".casebook a").count(),content(lang).cases.length);
            await index.locator("a").first().click();
            await wait("article .decision");
          } else {
            assert.equal(await index.locator(".doc-list section").count(),manual(lang).length);
            assert.deepEqual(await index.locator(".doc-list h3").allTextContents(),
              [...new Set(manual(lang).map(doc=>doc.group))]);
            await index.locator("input").fill("--allow-workspace-trust");
            await index.locator("a[href$='#muse']").click();
            await wait(".manual #muse");
            assert.equal(await el(".toc [aria-current=location]").getAttribute("href"),root+"docs/troubleshooting/#muse");
            assert.equal(await el(".manual article a[href$='/issues']").getAttribute("href"),repos[0]+"/issues");
          }
          assert.equal(await page.locator(":is(.rail,aside) [aria-current=page]").count(),1);
        }
      }
      await visit("");
      const homeSections=await page.locator("section[data-section]").evaluateAll(nodes=>nodes.map(n=>n.id));
      assert.deepEqual(homeSections.slice(0,3),["workspace","voice-chat","anywhere"]);
      assert.deepEqual(await page.locator(".home-index a").evaluateAll(links=>links.map(a=>a.hash.slice(1))),homeSections);
      assert.equal(await page.locator(".home-index [aria-current=location]").count(),0);
      assert.equal(await el("#workspace a[href$='/use-cases/pm/']").getAttribute("href"),root+"use-cases/pm/");
      await click(".home-index a[href$='#voice-chat']");
      await click("section#voice-chat a[href$='/features/#voice-chat']");
      await wait("article#voice-chat .call-detail");
      assert.equal(new URL(page.url()).hash,"#voice-chat");
      await click("article a[href$='/voice-chat/#voice-chat']");
      await wait(".manual #voice-chat");
      await click(".brand");
      await click(".home-index a[href$='#anywhere']");
      await settle();
      assert.equal(await el(".home-index [aria-current=location]").getAttribute("href"),root+"#anywhere");
      await click(".brand");
      await settle();
      assert.equal(page.url(),base+root);
      assert.equal(await page.locator(".home-index [aria-current=location]").count(),0);
      await key("s");
      await wait(hud);
      await key("j");
      assert((await position())[0]>0);
      await key("k");
      await key("Escape");
      await clear();
    }
  }

  for (const lang of ["ko","en","ar","es","ru"]) {
    await page.goto(base+"/"+lang+"/get-started/#first-task");
    for (const width of [320,360,390,620,621,950,951,1024,949]) {
      await page.setViewportSize({width,height:740});
      await page.waitForFunction(w=>!!document.querySelector(".page-button")===(w<=950),width);
      await current("first-task");
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        document.querySelector("header .bar").scrollWidth<=document.querySelector("header .bar").clientWidth &&
        [...document.querySelectorAll("header .pages a")].every(a=>a.offsetHeight===document.querySelector("header .bar").offsetHeight && a.scrollWidth<=a.clientWidth)));
      if (lang==="en" && width<=951) await capture("boundary-"+width);
    }
  }
  console.log(browser.browserType().name(),"guide steps, scroll, deep links, navigation, breakpoint and back OK");

  // The search field and the current document must be visible together, both
  // when the menu opens and when it turns back into a desktop sidebar.
  await page.setViewportSize(phone);
  await page.goto(base+"/ko/docs/voice-chat/");
  await waitForFonts(page);
  await click(".section-button");
  const checkContents = async selector => {
    await wait(selector);
    await settle();
    assert(await el(selector).evaluate(panel => {
      const bounds = node => node.getBoundingClientRect();
      const heading = bounds(panel.querySelector(".search-field"));
      const current = bounds(panel.querySelector("a[aria-current=page]"));
      return bounds(panel).top <= heading.top && heading.bottom <= current.top && current.bottom <= bounds(panel).bottom;
    }),selector+" current document");
  };
  await checkContents("#sections[open]");
  await key("Escape");
  await focus(".section-button");
  await page.setViewportSize(desktop);
  await checkContents("aside");

  await page.setViewportSize({width:1200,height:490});
  await page.goto(base+"/ko/get-started/");
  await wait("aside");
  await page.setViewportSize({width:1200,height:300});
  await settle();
  await key("s");
  await wait(choices);
  await page.locator(".scroll-choice").filter({hasText:"시작하기"}).click();
  await wait(hud);
  await key("d");
  const [bodyY,stepY] = await position();
  assert(bodyY===0 && stepY>0);
  await key("Escape");
  await page.setViewportSize({width:1200,height:490});
  await page.goto(base+"/ko/docs/board/");
  await wait("aside");
  await el(".brand").focus();
  await key("s");
  await wait(choices);
  assert.equal(await page.locator(".scroll-choice").count(),2);
  await capture("scroll-select");
  await key("Escape");
  await focus(".brand");
  const choose = async label=>{
    await wait(choices);
    const badge = page.locator(".scroll-choice").filter({hasText:label});
    await key((await badge.locator("kbd").innerText()).toLowerCase());
    await wait(hud);
    assert.match(await el(hud).innerText(),new RegExp(label));
  };
  await key("s");
  await choose("문서");
  await focus(".brand");
  await key("j");
  const [y,a] = await position();
  assert(y===0 && a>0);
  await capture("scroll-tree");
  await key("s");
  await choose("본문");
  await key("d");
  assert.deepEqual(await position(),[245,a]);
  await key("u");
  assert.deepEqual(await position(),[0,a]);
  await page.keyboard.down("j");
  await page.keyboard.down("j");
  await page.keyboard.up("j");
  assert.deepEqual(await position(),[98,a]);
  for (const k of ["Control+j","Meta+j","Alt+d","h","l"]) await key(k);
  assert.deepEqual(await position(),[98,a]);
  await key("f");
  await wait(hints);
  await key("Escape");
  await clear();
  await key("s");
  await choose("본문");
  await click(".preferences");
  await clear();
  const behind = await position();
  const modalOverflow = await el("#options").evaluate(d=>d.scrollHeight>d.clientHeight+1);
  await key("s");
  await key("d");
  assert.deepEqual(await position(),behind);
  if (modalOverflow) assert(await el("#options").evaluate(d=>d.scrollTop>0));
  if(await el(hud).count()) await key("Escape");
  await click("[role=switch]");
  await key("Escape");
  await key("s");
  await clear();
  await click(".preferences");
  await click("[role=switch]");
  await key("Escape");
  await el("input").focus();
  await key("s");
  assert.equal(await el("input").inputValue(),"s");
  await clear();
  await el("input").fill("");
  await key("Escape");
  await page.evaluate(()=>{
    document.dispatchEvent(new CompositionEvent("compositionstart"));
    document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"s",code:"KeyS",bubbles:true}));
    document.dispatchEvent(new CompositionEvent("compositionend"));
    document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"s",code:"KeyS",bubbles:true,isComposing:true}));
  });
  await clear();
  await key("s");
  await wait(choices);
  await page.setViewportSize(phone);
  await settle();
  await clear();
  await click(".section-button");
  await key("s");
  await key("d");
  await key("Escape");
  if(await el("#sections[open]").count()) await key("Escape");
  await clear();
  await page.goto(base+"/ko/get-started/#install");
  await wait("#install");
  await settle();
  await click('details.install-option:has(summary:text("Linux")) summary');
  await wait('details.install-option[open] code');
  await settle();
  await key("s");
  await choose("Linux 설치 명령");
  const before = await position();
  await key("l");
  await key("j");
  assert(await page.locator(".snippet code").evaluateAll(all=>all[1].scrollLeft>0 && all[0].scrollLeft===0));
  assert.deepEqual(await position(),before);
  await capture("scroll-command");
  await key("h");
  assert(await page.locator(".snippet code").evaluateAll(all=>all.every(code=>code.scrollLeft===0)));
  await key("s");
  await choose("본문");
  await key("d");
  await settle();
  await page.setViewportSize({...desktop,height:880});
  await settle();
  await clear();
  await page.goto(base+"/ko/get-started/");
  // Two half-page steps should land the heading between the sticky bar and
  // the active-section threshold, even when the install examples change size.
  await wait("#connect");
  const height=await page.evaluate(async()=>{
    await document.fonts.ready;
    const top=document.getElementById("connect").getBoundingClientRect().top;
    const bar=document.querySelector("header").getBoundingClientRect().bottom;
    return 2*Math.round((top-bar-12)/2);
  });
  await page.setViewportSize({...desktop,height});
  await settle();
  await key("s");
  await wait(hud);
  await key("d");
  await key("d");
  await settle();
  assert.equal((await position())[0],height);
  await current("connect");
  await click(".pages a:nth-child(3)");
  await clear();
  await page.goBack();
  await current("connect");
  await clear();
  await click(".brand");
  await page.route("https://cdn.caffold.dev/**",route=>route.abort());
  await click("#play");
  await key("s");
  await clear();
  await click("#movie .tool:last-child");
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),"S region isolation, repeat, modal, input and invalidation OK");
  await page.close();
}


import assert from "node:assert/strict";
import {languages} from "../.build/app/content.js";

export async function shortcuts(browser, base) {
  const page=await browser.newPage({viewport:{width:1345,height:900}});
  page.setDefaultTimeout(4000);
  const press=k=>page.keyboard.press(k);
  const help=page.locator("#shortcut-help");
  const hud=page.locator(".scroll-outline");
  const go=async url=>{
    await page.goto(base+url);
    await page.waitForSelector("article");
    await page.evaluate(()=>document.fonts.ready);
  };
  const focused=s=>page.waitForFunction(s=>document.activeElement.matches(s),s);
  const closed=async()=>assert.equal(await page.locator("#shortcut-help[open]").count(),0);
  const selectPage=async()=>{
    const choices=page.locator(".scroll-choice");
    assert.equal(await choices.count(),2);
    const label=await page.locator("main").getAttribute("data-scroll");
    await choices.filter({hasText:label}).click();
  };
  const checkGutters=async()=>assert(await hud.evaluate(outline=>{
    const bounds=s=>document.querySelector(s).getBoundingClientRect();
    const r=outline.getBoundingClientRect(), side=bounds("aside"), body=bounds("article");
    const aligned=document.dir==="rtl" ? side.left-r.right : r.left-side.right;
    return Math.abs(aligned)<1 && body.left>r.left && r.right>body.right &&
      Math.abs((body.left-r.left)-(r.right-body.right))<1;
  }),page.url());
  try {
    for (const lang of languages) {
      await go("/"+lang+"/features/#development");
      await page.locator(".brand").focus();
      await press("s");
      await selectPage();
      await hud.waitFor();
      await checkGutters();
      if(lang==="ar") await page.locator(".brand").dispatchEvent("keydown",{key:"؟",shiftKey:true});
      else await press("Shift+/");
      await help.waitFor();
      assert.equal(await hud.count(),0);
      assert.equal(await help.locator(".shortcut-row").count(),9);
      await press("?");
      await closed();
      await focused(".brand");
    }
    await page.setViewportSize({width:320,height:740});
    await go("/ko/docs/keyboard/#shortcuts");
    assert.equal(await page.locator("#shortcuts").count(),1);
    assert(await page.locator("h2#shortcuts").isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await press("?");
    await help.waitFor();
    await press("Escape");
    await closed();
    assert.equal(new URL(page.url()).hash,"#shortcuts");
    await page.setViewportSize({width:2400,height:960});
    for(const lang of ["en","ar"]){
      await go("/"+lang+"/changelog/");
      await press("s");
      // The translated release index can scroll independently when its titles wrap.
      if(await page.locator("aside").evaluate(el=>el.scrollHeight>el.clientHeight+1)) await selectPage();
      await hud.waitFor();
      await checkGutters();
      await press("Escape");
    }
    await go("/ko/docs/bots/");
    await page.locator(".brand").focus();
    await press("f");
    await page.waitForSelector(".action-hint-dialog[open]");
    await press("?");
    await help.waitFor();
    assert.equal(await page.locator(".action-hint-dialog[open]").count(),0);
    await press("Escape");
    await focused(".brand");
    await page.locator("input[type=search]").focus();
    await press("?");
    await closed();
    for(const k of ["Control+?","Meta+?","Alt+?","/"]) {
      await page.locator(".brand").focus();
      await press(k);
      await closed();
    }
    await page.locator(".brand").evaluate(el=>{
      el.dispatchEvent(new KeyboardEvent("keydown",{key:"?",isComposing:true,bubbles:true}));
      el.dispatchEvent(new KeyboardEvent("keydown",{key:"?",repeat:true,bubbles:true}));
    });
    await closed();
    await page.setViewportSize({width:390,height:400});
    await page.locator(".preferences").click();
    await page.locator(".help-link").click();
    await help.waitFor();
    assert(await help.evaluate(el=>el.scrollWidth<=el.clientWidth));
    const behind=()=>page.evaluate(()=>[scrollY,document.querySelector("#options").scrollTop]);
    const start=await behind();
    await press("s");
    await hud.waitFor();
    await press("d");
    assert(await help.evaluate(el=>el.scrollTop>0));
    assert.deepEqual(await behind(),start);
    await press("Escape");
    await press("f");
    await page.waitForSelector(".action-hint-badge");
    assert.equal(await page.locator(".action-hint-badge").count(),1);
    await press("Escape");
    await press("Escape");
    await focused(".help-link");
    await page.locator("#options [role=switch]").click();
    await press("?");
    await closed();
    await press("Escape");
    await page.locator("footer button").click();
    await help.waitFor();
    await press("Escape");
    await focused("footer button");
    console.log(browser.browserType().name(),"wide page outline, shortcut help, modal isolation, input and focus OK");
  } finally {
    await page.close();
  }
}

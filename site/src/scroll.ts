// Apache-2.0 · Caffold frontend/keyboard-navigation/{model,components/hud}.ts,
// keyboard-navigation.ts and scroll-scope.ts. Adapted for a document scrollport
// and explicit site-owned regions. This site has at most one code per letter.
import { copy as localeCopy } from "./scroll.locale.js";
import { translator, type DisplayLocale } from "./locales.js";
import { intersectRects, sortByVisualOrder, TASK_HINT_ALPHABET, type Rect } from "./hint-model.js";

interface Surface {
  node: HTMLElement;
  port: HTMLElement;
  horizontal: boolean;
  visibleRect: Rect;
  x: number;
  y: number;
}

const selector = document.createElement("dialog");
selector.className = "action-hint-dialog scroll-selector";
document.body.append(selector);
const hud = document.createElement("div");
hud.className = "scroll-outline";
const status = document.createElement("strong");
status.setAttribute("role","status");
hud.append(status);
let active: Surface | undefined;
let choices: Surface[] = [];

// Shortcut help can sit above a still-open menu or preview.
export function activePanel() {
  return document.querySelector<HTMLDialogElement>("#shortcut-help[open]") ??
    document.querySelector<HTMLDialogElement>("caffold-site dialog[open]");
}

function capture(): Surface[] {
  const modal = activePanel();
  const root = document.documentElement;
  const viewport = {left:0, top:0, right:root.clientWidth, bottom:root.clientHeight};
  const header = document.querySelector("header")!.getBoundingClientRect();
  const index = document.querySelector(".section-button")?.getBoundingClientRect();
  const top = Math.max(header.bottom, index?.bottom ?? 0);
  const nodes = modal ? [modal.querySelector<HTMLElement>(".preview-stage") ?? modal] : [...document.querySelectorAll<HTMLElement>("main[data-scroll],aside[data-scroll],code[data-scroll]")];
  const surfaces: Surface[] = [];
  for (const node of nodes) {
    if (!node.dataset.scroll || !node.checkVisibility() || !node.getClientRects().length) continue;
    const body = node.matches("main");
    const port = body ? root : node;
    const horizontal = node.matches("code");
    const canPan = (horizontal || node.matches(".preview-stage")) && port.scrollWidth>port.clientWidth+1;
    if (!canPan && (horizontal || port.scrollHeight<=port.clientHeight+1)) continue;
    // Mirror the gap between navigation and article on the article's outer edge.
    const page = {...viewport};
    const rail = body && node.querySelector("aside")?.getBoundingClientRect();
    if (rail && rail.width) {
      const article = node.querySelector("article")?.getBoundingClientRect();
      if (article) {
        const gutter = document.dir === "rtl" ? rail.left - article.right : article.left - rail.right;
        page.left = article.left - gutter;
        page.right = article.right + gutter;
      }
    }
    const rect = body ? page : node.getBoundingClientRect();
    const visibleRect = intersectRects([rect, {...viewport, top:modal ? 0 : top}]);
    if (visibleRect && visibleRect.height >= 12) {
      surfaces.push({node,port,horizontal,visibleRect,x:port.scrollLeft,y:port.scrollTop});
    }
  }
  return sortByVisualOrder(surfaces, document.dir === "rtl");
}

function label() {
  const t = translator(document.documentElement.lang as DisplayLocale);
  return t(localeCopy.scroll);
}

function closeSelector() {
  if (selector.open) selector.close();
  selector.replaceChildren();
  choices = [];
}

export function stopScroll() {
  closeSelector();
  active = undefined;
  hud.remove();
}

function draw(surface: Surface) {
  const {left,top,width,height} = surface.visibleRect;
  Object.assign(hud.style, {left:left+"px",top:top+"px",width:width+"px",height:height+"px"});
  const compact = height < 65;
  status.style.top = compact ? (top > 52 ? "-35px" : "calc(100% + 5px)") : "8px";
  status.textContent = label()+" · "+surface.node.dataset.scroll;
}

function select(index: number) {
  const previous = choices[index];
  closeSelector();
  const current = capture().find(item => item.node === previous?.node);
  if (!current) return;
  active = current;
  draw(current);
  (current.node.closest("dialog") ?? document.body).append(hud);
}

function start() {
  const surfaces = capture();
  if (!surfaces.length) return false;
  if (active && surfaces.length === 1) return true;
  stopScroll();
  choices = surfaces;
  if (choices.length === 1) {
    select(0);
    return true;
  }
  selector.ariaLabel = label();
  choices.forEach(({node,visibleRect:rect}, i)=>{
    const button = document.createElement("button");
    button.className = "scroll-choice";
    const code = document.createElement("kbd");
    code.textContent = TASK_HINT_ALPHABET[i];
    button.append(code,document.createTextNode(node.dataset.scroll!));
    button.style.left = rect.left+rect.width/2+"px";
    button.style.top = Math.max(25,Math.min(innerHeight-25,rect.top+rect.height*(node.matches("main") ? .32 : .5)))+"px";
    button.onclick = ()=>select(i);
    selector.append(button);
  });
  selector.showModal();
  selector.focus({preventScroll:true});
  return true;
}

function refresh() {
  if (!active) return;
  const current = capture().find(item=>item.node === active!.node);
  if (!current) return stopScroll();
  active = current;
  draw(current);
}

const steps: Record<string,number> = { J:.1, K:-.1, D:.5, U:-.5, H:-.1, L:.1 };

export function scrollKey(event: KeyboardEvent, key: string, actions: ()=>void) {
  if (selector.open) {
    if (event.repeat) return true;
    if (event.key === "Escape") stopScroll();
    else if (event.key === "Backspace") { /* No partial codes on the site. */ }
    else if (key) select(TASK_HINT_ALPHABET.indexOf(key));
    else if (event.key.length === 1 && event.key !== " ") stopScroll();
    else return true;
    event.preventDefault();
    return true;
  }
  if (!event.repeat && key === "S") {
    if (start()) event.preventDefault();
    return true;
  }
  if (!active) return false;
  refresh();
  if (!active) return true;
  if (event.key === "Escape") {
    event.preventDefault();
    stopScroll();
  } else if (key === "F" && !event.repeat) {
    event.preventDefault();
    stopScroll();
    actions();
  } else if (Object.hasOwn(steps,key) && (active.node.matches(".preview-stage") || active.horizontal === (key==="H" || key==="L"))) {
    event.preventDefault();
    const {port} = active;
    const horizontal = key==="H" || key==="L";
    const size = horizontal ? port.clientWidth : port.clientHeight;
    const delta = Math.sign(steps[key])*Math.max(1,Math.round(Math.abs(steps[key])*size));
    if (horizontal) port.scrollLeft += delta;
    else port.scrollTop += delta;
  }
  return true;
}

selector.addEventListener("cancel",stopScroll);
selector.addEventListener("click",e=>{if(e.target === selector) stopScroll()});
window.addEventListener("scroll",()=>{
  if (!selector.open) return refresh();
  if (choices.some(({port,x,y})=>port.scrollTop !== y || port.scrollLeft !== x)) stopScroll();
},true);
document.addEventListener("close",e=>{
  if (active?.node.closest("dialog") === e.target) stopScroll();
},true);
window.visualViewport?.addEventListener("resize",stopScroll);


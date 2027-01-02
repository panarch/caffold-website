import { copy as walk } from "./walk.locale.js";
import { copy as indexCopy } from "./explore.locale.js";
import { copy as call } from "./voice-chat.locale.js";
import { copy as patchNotes, latest } from "./releases/v0.40.1.locale.js";
import { copy as accessNotes, latest as accessRelease } from "./releases/v0.40.0.locale.js";
import { copy as voiceNotes, latest as voiceRelease } from "./releases/v0.39.0.locale.js";
import { copy as workspaceNotes, latest as workspaceRelease } from "./releases/v0.38.0.locale.js";
import { copy as notes, latest as previous } from "./releases/v0.37.0.locale.js";
import { copy as localeCopy } from "./main.locale.js";
import { copy as docsCopy } from "./docs.locale.js";
import {context, entry, featureShots, instructions, outcome, sequences} from "./paths.js";
import {scenes, sceneNotes} from "./scenes.js";
import { LitElement, html, nothing } from "lit";
import { agentNames, agents, content, languages, type Locale } from "./content.js";
import { manual } from "./docs.js";
import { movedSections } from "./reference.js";
import { origin, pageHead, pageList, pagePath } from "./pages.js";
import { installHints, resetKeys } from "./hints.js";
import { displayLanguages, isDisplayLocale, preferredDisplayLocale } from "./locales.js";
import { film } from "./media.js";

// A tab keeps loading scenes from the same build, even after a new release.
const assetRoot = new URL(".", import.meta.url).pathname;
const fontSheets: Record<string,string> = JSON.parse(document.getElementById("font-sheets")!.textContent!);
const typefaces = new Map<string, Promise<void>>();
function loadTypeface(lang: string) {
  const href = fontSheets[lang];
  if (!href || typefaces.has(lang)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  // A pending stylesheet can prevent WebKit from focusing the new section.
  // Activate it after download so navigation also works on a slow connection.
  link.media = "print";
  typefaces.set(lang, new Promise<void>(resolve => {
    link.onload = () => { link.media = "all"; resolve(); };
    link.onerror = () => resolve();
  }));
  link.dataset.font = lang;
  link.href = href;
  document.head.append(link);
}

const sizes:Record<string,[number,number]>=JSON.parse(document.getElementById("capture-sizes")!.textContent!);
const themes = ["system", "light", "dark"] as const;
type Theme = typeof themes[number];
const system = matchMedia("(prefers-color-scheme: dark)");
const repoName = "caffold/caffold";
const repo = "https://github.com/" + repoName;
const repoLabel = "GitHub · " + repoName;
const websiteRepo = "https://github.com/caffold/caffold-website";
const icon = (name: string) => html`<svg aria-hidden="true" class="icon ${name}"><use href="#icon-${name}"></use></svg>`;

// Links may appear inside a bold label or in the surrounding sentence.
function noteLinks(text: string) {
  const parts = [];
  let start = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)) {
    const [token, label, href] = match;
    parts.push(text.slice(start, match.index), html`<a data-hint href=${href}>${label}</a>`);
    start = match.index + token.length;
  }
  return [...parts, text.slice(start)];
}

function inlineNotes(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map(part =>
    part.startsWith("**") ? html`<strong>${noteLinks(part.slice(2,-2))}</strong>` :
    part.startsWith("`") ? html`<code dir="ltr">${part.slice(1,-1)}</code>` : noteLinks(part));
}

function noteList(...items: string[]) {
  return html`<ul>${items.map(item=>html`<li>${inlineNotes(item)}</li>`)}</ul>`;
}

function preference(key: string) {
  try { return localStorage.getItem("site-" + key); } catch { return null; }
}
function remember(key: string, value: string) {
  try { localStorage.setItem("site-" + key, value); } catch { /* Session only. */ }
}

class CaffoldSite extends LitElement {
  private readonly compact = matchMedia("(max-width: 620px)");
  private readonly narrow = matchMedia("(max-width: 950px)");
  private section = "";
  private positionedAt = 0;
  private positioning = true;
  private locale: Locale = "en";
  private path = "";
  private theme = themes.find(item => item === preference("theme")) ?? "system";
  private hints = preference("hints") !== "off";
  private filter = "";
  private preview?: {source:()=>string; description:string};
  private zoomed = false;
  private movie: "intro" | "walk" = "intro";
  private movieExpanded = false;
  private movieFailed = false;
  private moviePlayed = false;
  private enteringFullscreen?: Promise<void>;
  private copy = content(this.locale);
  private docs = manual(this.locale);

  protected createRenderRoot() { return this; }

  constructor() {
    super();
    history.scrollRestoration = "manual";
    this.route();
    this.compact.addEventListener("change",()=>{
      this.requestUpdate();
      if (!this.preview && this.section && this.path!=="features") this.position(undefined,false);
    });
    this.narrow.addEventListener("change", () => {
      this.querySelectorAll<HTMLDialogElement>("#pages[open],#sections[open]").forEach(dialog => dialog.close());
      this.requestUpdate();
      if (!this.preview && this.section && this.path !== "features") this.position(undefined, false);
      else if (!this.preview && !this.narrow.matches) this.position(scrollY, false);
    });
    let width = innerWidth;
    window.addEventListener("resize", () => {
      if (innerWidth === width) return;
      width = innerWidth;
      if (this.section && this.path !== "features" && !this.querySelector("dialog[open]")) {
        this.position(undefined, false);
      }
    });
    window.addEventListener("scroll", () => this.track(), {passive:true});
    system.addEventListener("change", () => this.applyTheme());
    this.applyTheme();
    installHints(() => this.hints, () => this.toggleHelp());
    window.addEventListener("popstate", () => {
      this.route();
      this.position(history.state?.width === innerWidth ? history.state.top : undefined);
    });
    window.addEventListener("pagehide", () => this.savePosition());
    this.addEventListener("click", event => {
      const link = (event.target as Element).closest("a");
      if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.altKey || event.button || link.origin !== location.origin || link.target) return;
      event.preventDefault();
      this.go(link.href);
    });
    this.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.isComposing && !event.ctrlKey && !event.altKey &&
          !event.metaKey && event.target instanceof HTMLInputElement) {
        if (event.target.value) return;
        event.preventDefault();
        event.target.blur();
      }
    });
  }

  private route() {
    resetKeys();
    this.positioning = true;
    this.section = location.hash.slice(1);
    const [, lang, ...rest] = location.pathname.replace(/\/index\.html$/, "/").split("/");
    this.path = rest.filter(Boolean).join("/");
    if (isDisplayLocale(lang)) {
      this.locale = lang;
    } else {
      const saved = preference("language");
      this.locale = isDisplayLocale(saved) ? saved
        : preferredDisplayLocale(navigator.languages?.length ? navigator.languages : [navigator.language]);
      history.replaceState(null, "", this.url(this.path) + location.search + location.hash);
    }
    this.filter = "";
    this.copy = content(this.locale);
    this.docs = manual(this.locale);
    if (this.path.startsWith("docs/") && this.section) {
      const moved = movedSections.get(this.path.slice(5) + "#" + this.section);
      if (moved) {
        const [article, section] = moved.split("#");
        this.path = "docs/" + article;
        this.section = section;
        history.replaceState(history.state, "", this.url(this.path) + location.search + "#" + section);
      }
    }
    // Old bookmarks use /docs/input/ for all three articles.
    if (this.path === "docs/input" && this.section) {
      const moved = this.docs.find(doc => (doc.id === "keyboard" || doc.id === "voice-chat")
        && doc.sections.some(section => section.id === this.section));
      if (moved) {
        this.path = "docs/" + moved.id;
        history.replaceState(history.state, "", this.url(this.path) + location.search + location.hash);
      }
    }
    document.documentElement.lang = this.locale;
    loadTypeface(this.locale);
    document.querySelector(".action-hint-dialog")!.ariaLabel = this.copy.t(localeCopy.actionHints);
    document.documentElement.dir = this.locale === "ar" ? "rtl" : "ltr";
    this.updateHead();
    this.querySelectorAll("dialog[open]").forEach(item => (item as HTMLDialogElement).close());
    this.requestUpdate();
  }

  private url(path = "", locale = this.locale) {
    return pagePath(locale, path);
  }

  private updateHead() {
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')!;
    if (canonical.href === origin + this.url(this.path)) return;
    const page = pageList(this.copy, this.docs).find(item => item.path === this.path);
    if (!page) return;
    const head = pageHead(this.locale, page, this.copy.t);
    document.title = head.title;
    canonical.href = head.canonical;
    for (const [lang, href] of head.alternates) {
      document.head.querySelector<HTMLLinkElement>(`link[hreflang="${lang}"]`)!.href = href;
    }
    for (const [key, value] of Object.entries(head.meta)) {
      document.head.querySelector<HTMLMetaElement>(`meta[name="${key}"], meta[property="${key}"]`)!.content = value;
    }
  }

  private savePosition() {
    history.replaceState({top: scrollY, width: innerWidth}, "");
  }

  private go(href: string) {
    this.savePosition();
    if (location.href !== href) history.pushState(null, "", href);
    this.route();
    this.position();
  }

  protected firstUpdated() {
    this.position(location.hash ? undefined : history.state?.top, false);
  }

  private async position(top?: number, focus = true) {
    this.positioning = true;
    await this.updateComplete;
    const active = this.querySelector<HTMLElement>("aside :is([aria-current=page],[aria-current=location])");
    if (active) active.scrollIntoView({block:"center"});
    const target = document.getElementById(location.hash.slice(1)) ?? this.querySelector("main")!;
    if (focus) target.focus({ preventScroll: true });
    const anchor = top === undefined && location.hash && this.path !== "features";
    if (anchor) target.scrollIntoView({ block: "start" });
    else window.scrollTo(0, top ?? 0);
    // Several short sections can share the very same bottom scroll position.
    // Keep the chosen fragment until the reader actually moves.
    this.positionedAt = scrollY;
    this.positioning = false;
    if (!anchor) return;

    // The regional sheet can arrive after the initial scroll. If the text above
    // the heading rewraps, correct it only while the reader is still there.
    const start = scrollY;
    const url = location.href;
    await typefaces.get(this.locale);
    // Let the browser apply the newly enabled sheet and request its fonts.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await document.fonts.ready;
    if (!target.isConnected || location.href !== url || scrollY !== start || this.querySelector("dialog[open]")) return;
    const bar = this.querySelector(".section-button") ?? this.querySelector("header")!;
    const { top: y } = target.getBoundingClientRect();
    const bottom = bar.getBoundingClientRect().bottom;
    if (y < bottom - 1 || y >= innerHeight || (this.path.startsWith("docs/") && y > bottom + 55)) {
      target.scrollIntoView({ block: "start" });
      this.positionedAt = scrollY;
    }
  }

  private track() {
    if (this.positioning || Math.abs(scrollY-this.positionedAt)<1) return;
    // A layout shift behind the language picker must not change its target.
    if (this.querySelector("#options[open]")) return;
    this.positionedAt = scrollY;
    const sections = Array.from(this.querySelectorAll<HTMLElement>("[data-section]"));
    if (!sections.length) return;
    const bar = this.querySelector(".section-button") ?? this.querySelector("header")!;
    const line = bar.getBoundingClientRect().bottom + 55;
    let id = "";
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) id = section.id;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) id = sections.at(-1)!.id;
    if (scrollY < 2) id = "";
    if (id === this.section) return;
    this.section = id;
    history.replaceState({top:scrollY, width:innerWidth}, "", location.pathname + location.search + (id ? "#"+id : ""));
    this.requestUpdate();
  }

  private applyTheme() {
    const dark = this.theme === "system" ? system.matches : this.theme === "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    this.requestUpdate();
  }

  private get palette() { return document.documentElement.dataset.theme; }

  private anchor(path: string, label: string, style = "", hash = "") {
    return html`<a data-hint class=${style} href=${this.url(path) + hash}>
      ${label} ${style ? icon("arrow-right") : nothing}
    </a>`;
  }

  private async open(id: string, event: Event, movie: "intro" | "walk" = "intro") {
    (event.currentTarget as HTMLElement).focus({preventScroll:true});
    resetKeys();
    if (id === "movie") {
      // Set the correct title and accessible name before opening the shared player.
      this.movie = movie;
      this.movieFailed = false;
      this.requestUpdate();
      await this.updateComplete;
    }
    const dialog = this.querySelector<HTMLDialogElement>("#" + id)!;
    dialog.showModal();
    if (id === "sections") {
      // WebKit finishes sizing the modal after showModal returns.
      requestAnimationFrame(() => {
        if (dialog.open) dialog.querySelector("[aria-current=page], [aria-current=location]")?.scrollIntoView({block:"center"});
      });
    }
    if (id === "movie") {
      const video = dialog.querySelector("video")!;
      // Lock the applied theme for this viewing. Theme changes must not restart playback.
      video.src = movie === "walk" ? film.walk(this.locale)
        : film.src(this.locale, this.palette === "dark" ? "dark" : "light");
      void video.play().catch(() => { /* Native controls are available if autoplay is blocked. */ });
    }
  }

  private setMovieExpanded(value: boolean) {
    this.movieExpanded = value;
    this.requestUpdate();
  }

  private async leaveMovieFullscreen(dialog: HTMLDialogElement) {
    // Escape or close can arrive before the browser has finished entering.
    if (this.enteringFullscreen) await this.enteringFullscreen.catch(() => {});
    if (document.fullscreenElement && dialog.contains(document.fullscreenElement)) {
      await document.exitFullscreen().catch(() => { /* The browser may already be exiting. */ });
    }
    this.setMovieExpanded(false);
    if (dialog.open) dialog.querySelector<HTMLButtonElement>(".fullscreen")?.focus({preventScroll:true});
  }

  private async toggleMovieFullscreen(event: Event) {
    const button = event.currentTarget as HTMLButtonElement;
    const dialog = button.closest("dialog")!;
    if (this.movieExpanded) return this.leaveMovieFullscreen(dialog);
    button.focus({preventScroll:true});
    // A modal dialog itself cannot enter fullscreen. Keep the same player mounted.
    const inner = dialog.querySelector<HTMLElement>(".movie-inner")!;
    const video = inner.querySelector<HTMLVideoElement & {webkitEnterFullscreen?: () => void}>("video");
    try {
      if (document.fullscreenEnabled && inner.requestFullscreen) {
        this.enteringFullscreen = inner.requestFullscreen();
        this.setMovieExpanded(true);
        await this.enteringFullscreen;
        return;
      }
      if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
        return;
      }
    } catch { /* Restricted browsers can still use the whole page. */ }
    finally { this.enteringFullscreen = undefined; }
    if (dialog.open) this.setMovieExpanded(true);
  }

  private pages() {
    const {nav,t} = this.copy;
    return html`<nav class="pages" aria-label=${t(localeCopy.pages)}>
      ${Object.entries(nav).map(([key,label]) => html`
        <a data-hint href=${this.url(key)} aria-current=${this.path.split("/")[0] === key ? "page" : "false"}>${label}</a>`)}
    </nav>`;
  }

  private panel(id: string, title: string, body: unknown, search: unknown = nothing) {
    return html`<dialog id=${id} class="panel" aria-label=${title} data-scroll=${title}
      @click=${(e: MouseEvent) => { if (e.target === e.currentTarget) (e.target as HTMLDialogElement).close(); }}>
      <div class="panel-body">
        <div class="panel-heading">
          <div class="line"><strong>${title}</strong>${this.closeButton()}</div>
          ${search}
        </div>
        ${body}
      </div>
    </dialog>`;
  }

  private toggleHelp(event?: Event) {
    const dialog = this.querySelector<HTMLDialogElement>("#shortcut-help")!;
    if (dialog.open) return dialog.close();
    resetKeys();
    (event?.currentTarget as HTMLElement | undefined)?.focus({preventScroll:true});
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  private shortcutHelp() {
    const {t} = this.copy;
    const row = (keys: string, label: string) => html`
      <div class="shortcut-row">
        <dt dir="ltr">${keys.split(" ").map(key => html`<kbd>${key}</kbd>`)}</dt>
        <dd>${label}</dd>
      </div>`;
    return this.panel("shortcut-help", t(localeCopy.shortcuts), html`
      <small>${this.hints ? t(localeCopy.shortcutScope) : t(localeCopy.shortcutsDisabled)}</small>
      <dl>
        ${row("F", t(localeCopy.showHints))}
        ${row("Backspace", t(localeCopy.removeHintLetter))}
        ${row("S", t(localeCopy.selectScrollArea))}
        ${row("?", t(localeCopy.toggleHelp))}
        ${row("Esc", t(localeCopy.exitMode))}
      </dl>
      <section>
        <h3>${t(localeCopy.scrollMode)}</h3>
        <dl>
          ${row("J K", t(localeCopy.scrollLine))}
          ${row("D U", t(localeCopy.scrollHalfPage))}
          ${row("H L", t(localeCopy.scrollHorizontal))}
          ${row("F", t(localeCopy.switchToHints))}
        </dl>
      </section>`);
  }

  private options() {
    const { t } = this.copy;
    const modes: Record<Theme, string> = {
      system: t(localeCopy.system), light: t(localeCopy.light), dark: t(localeCopy.dark),
    };
    return this.panel("options",t(localeCopy.preferences),html`
        <section>
          <h3>${t(localeCopy.language)}</h3>
          <div class="segments language-grid">${languages.map(locale => html`
            <a data-hint lang=${locale} dir=${locale==="ar"?"rtl":"ltr"} aria-current=${this.locale === locale ? "true" : "false"}
              href=${this.url(this.path, locale) + location.search + location.hash}
              @click=${() => remember("language", locale)}>
              ${this.locale === locale ? icon("check") : nothing}${displayLanguages[locale]}</a>`)}
          </div>
        </section>
        <section>
          <h3>${t(localeCopy.theme)}</h3>
          <div class="segments">${themes.map(mode => html`
            <button data-hint aria-pressed=${this.theme === mode} @click=${() => {
              this.theme = mode;
              remember("theme", mode);
              this.applyTheme();
            }}>${icon(mode === "system" ? "monitor" : mode === "light" ? "sun" : "moon")} ${modes[mode]}</button>`)}
          </div>
        </section>
        <section>
          <button data-hint role="switch" aria-checked=${this.hints} class="line" @click=${() => {
            resetKeys();
            this.hints = !this.hints;
            remember("hints", this.hints ? "on" : "off");
            this.requestUpdate();
          }}>${t(localeCopy.shortcuts)}<span class="toggle"></span></button>
          <small>${t(localeCopy.shortcutIntro)}</small>
          <small>${t(localeCopy.scrollKeys)}</small>
          <button data-hint class="help-link" aria-haspopup="dialog" aria-controls="shortcut-help" @click=${this.toggleHelp}>
            ${t(localeCopy.viewShortcuts)} <kbd>?</kbd>
          </button>
        </section>`);
  }

  private closeButton(beforeClose?: (dialog: HTMLDialogElement) => Promise<void>) {
    return html`<button data-hint class="tool" aria-label=${this.copy.t(localeCopy.close)}
      @click=${async (e: MouseEvent) => {
        const dialog = (e.currentTarget as HTMLElement).closest("dialog")!;
        if (beforeClose) await beforeClose(dialog);
        dialog.close();
      }}>${icon("x")}</button>`;
  }

  private header() {
    const { t, nav } = this.copy;
    const currentPage = nav[this.path.split("/")[0] as keyof typeof nav];
    return html`<header><div class="shell bar">
      <a data-hint class="brand" href=${this.url()}><img src=${assetRoot+"caffold.png"} alt=""><span lang="en" dir="ltr">Caffold</span></a>
      ${this.narrow.matches ? nothing : this.pages()}
      <div class="actions">
        <a data-hint class="tool github" href=${repo} target="_blank" rel="noopener"
          aria-label=${repoLabel} title=${repoLabel}>
          <img src=${assetRoot+"github.svg"} alt="" width="20" height="20">
        </a>
        <button data-hint class="tool theme" aria-label=${t(localeCopy.switchTheme)}
          @click=${() => {
            this.theme = this.palette === "light" ? "dark" : "light";
            remember("theme", this.theme);
            this.applyTheme();
          }}>${icon(this.palette === "light" ? "sun" : "moon")}</button>
        <button data-hint class="preferences" aria-label=${t(localeCopy.preferenceLabel)} @click=${(e: Event) => this.open("options",e)}>
          ${icon("globe")} ${this.narrow.matches ? nothing : html`${displayLanguages[this.locale]} ${icon("chevron-down")}`}
        </button>
        ${this.narrow.matches ? html`<button data-hint class="page-button" aria-haspopup="dialog"
            aria-label=${currentPage+" · "+t(localeCopy.pages)} @click=${(e: Event) => this.open("pages",e)}>
          <span>${currentPage}</span> ${icon("menu")}</button>` : nothing}
      </div>
    </div></header>`;
  }

  private home() {
    const { t, nav } = this.copy;
    return html`<div class="shell home">
      <div class="home-hero">
        <section class="intro">
          <a data-hint class="release" href=${this.url("changelog")}>
            <bdi>${latest.version}</bdi> ${nav.changelog} ${icon("chevron-right")}
          </a>
          <h1>${t(localeCopy.heroDelegate)} <span>${t(localeCopy.heroDecide)}</span></h1>
          <p><span class="host-intro">${t(localeCopy.heroHost)}</span>
          ${t(localeCopy.heroDescription)}</p>
          <div class="buttons">
            ${this.anchor("get-started", nav["get-started"], "primary")}
            ${this.anchor("features", t(localeCopy.exploreFeatures), "secondary")}
          </div>
        </section>
        <button data-hint id="play" class="poster" aria-haspopup="dialog"
          aria-label=${t(localeCopy.playIntro)} ?data-played=${this.moviePlayed}
          @click=${(e: Event) => this.open("movie",e)}>
          <img class="board-shot" src=${this.asset(this.shot("board-review"))} alt="" fetchpriority="high">
          <span class="play-icon" aria-hidden="true">${icon("play")}</span>
        </button>
      </div>
      ${this.sectionLinks("home")}
      <section class="topology">
        <h2>${t(indexCopy.owner)}</h2>
        <dl class="host-guide">
          <div><dt>${icon("server")}${t(localeCopy.hostLabel)}</dt><dd>${t(localeCopy.hostRole)}</dd></div>
          <div><dt>${icon("globe")}${t(localeCopy.clientLabel)}</dt><dd>${t(localeCopy.clientRole)}</dd></div>
        </dl>
      </section>
      <section data-section tabindex="-1" id="workspace" class="spotlight">
        <div><p class="eyebrow">${this.copy.featureNames.workspace}</p>
          <h2>${t(localeCopy.workspaceHeadline)}</h2>
          <h3>${t(indexCopy.one)}</h3>
          <p>${t(localeCopy.directTask)}</p>
          ${this.anchor("get-started",t(localeCopy.directLink),"inline","#first-task")}
          <h3>${t(indexCopy.many)}</h3>
          <p>${t(localeCopy.workspaceDetail)}</p>
          <div class="links">
            ${this.anchor("features", t(localeCopy.pmWorkflow), "inline", "#workspace")}
            ${this.anchor("use-cases/pm", t(localeCopy.exploreWorkspace), "inline")}
          </div>
        </div>
        ${this.scene("board-map")}
      </section>
      <section data-section tabindex="-1" id="voice-chat" class="spotlight call-spotlight">
        <div>
          <p class="eyebrow">${t(call.name)}</p>
          <h2>${t(call.headline)}</h2>
          <p>${t(call.landing)}</p>
          <div class="links">
            ${this.anchor("features",t(call.title),"inline","#voice-chat")}
            ${this.anchor("use-cases/walk",t(walk.title),"inline")}
          </div>
        </div>
        ${this.scene("phone-call")}
      </section>
      <section data-section tabindex="-1" id="anywhere" class="spotlight mobile-feature">
        <div><p class="eyebrow">${this.copy.featureNames.anywhere}</p>
          <h2>${t(localeCopy.anywhereHeadline)}</h2>
          <p>${t(localeCopy.anywhereDetail)}</p>
          ${this.anchor("use-cases/mobile", t(localeCopy.reviewDevices), "inline")}
        </div>
        ${this.devices()}
      </section>
      <section data-section tabindex="-1" id="agents" class="spotlight">
        <div><p class="eyebrow">${this.copy.featureNames.agents}</p>
          <h2>${t(localeCopy.agentsHeadline)}</h2>
          <div class="agent-list">${agents.map(a=>html`<bdi>${a}</bdi>`)}</div>
          <p>${t(localeCopy.agentsDetail)}</p>
          <div class="links">${this.anchor("features",this.copy.featureNames.agents,"inline","#agents")}
            ${this.anchor("features",this.copy.featureNames.development,"inline","#development")}</div>
        </div>
        ${this.scene("agents")}
      </section>
      <section data-section tabindex="-1" id="keyboard" class="spotlight">
        <div><p class="eyebrow">${t(localeCopy.keyboard)}</p>
          <h2>${t(localeCopy.keyboardTitle)}</h2>
          <p>${t(localeCopy.keyboardIntro)}</p>
          ${this.hints ? html`<p>${t(localeCopy.tryKeys)}</p>` : nothing}
          ${this.anchor("features",t(localeCopy.keyboardGuide),"inline","#keyboard")}
        </div>
        ${this.scene("action-hints")}
      </section>
      <section data-section tabindex="-1" id="next" class="agents">
        <h2>${t(localeCopy.nextHeadline)}</h2>
        <div class="links">${this.copy.cases.filter(s=>s.id==="weekly" || s.id==="gathering").map(story=>this.anchor("use-cases/"+story.id,story.title,"inline"))}</div>
        <p>${t(localeCopy.nextDetail)}</p>
        <div class="buttons">${this.anchor("get-started", nav["get-started"], "primary")}${this.anchor("use-cases", nav["use-cases"], "secondary")}</div>
      </section>
    </div>
    ${this.player()}`;
  }

  private player() {
    const {t, nav} = this.copy;
    const intro = this.movie === "intro";
    const title = intro ? t(localeCopy.videoTitle) : t(walk.film);
    const play = intro ? t(localeCopy.playIntro) : t(walk.play);
    const fullscreen = this.movieExpanded
      ? t(localeCopy.exitFullscreen)
      : t(localeCopy.enterFullscreen);
    return html`<dialog class="player" id="movie" aria-label=${play} ?data-expanded=${this.movieExpanded}
      @fullscreenchange=${(e: Event) => {
        const dialog = e.currentTarget as HTMLDialogElement;
        this.setMovieExpanded(dialog.open && dialog.contains(document.fullscreenElement));
      }}
      @cancel=${(e: Event) => {
        if (!this.movieExpanded) return;
        e.preventDefault();
        void this.leaveMovieFullscreen(e.currentTarget as HTMLDialogElement);
      }}
      @close=${(e: Event) => {
        const dialog = e.currentTarget as HTMLDialogElement;
        if (dialog.open) return;
        if (this.movieExpanded) void this.leaveMovieFullscreen(dialog);
        const video = dialog.querySelector("video")!;
        video.pause();
        video.removeAttribute("src");
        video.load();
      }}
      @click=${(e: MouseEvent) => { if (e.target === e.currentTarget) (e.target as HTMLDialogElement).close(); }}>
      <div class="movie-inner"><div class="line">
        <strong>${title}</strong>
        <div class="actions">
          <button class="tool fullscreen" aria-label=${fullscreen} title=${fullscreen}
            @click=${this.toggleMovieFullscreen}>${icon(this.movieExpanded ? "minimize" : "maximize")}</button>
          ${this.closeButton(async dialog => {
            if (this.movieExpanded) await this.leaveMovieFullscreen(dialog);
          })}
        </div>
      </div>
        <video aria-label=${play} controls playsinline preload="none"
          @playing=${() => {
            if (!intro || this.moviePlayed) return;
            this.moviePlayed = true;
            this.requestUpdate();
          }}
          @error=${(e: Event) => {
            if (!(e.currentTarget as HTMLVideoElement).hasAttribute("src")) return;
            this.movieFailed = true;
            this.requestUpdate();
          }}></video>
        ${this.movieFailed ? html`<p role="alert">${t(localeCopy.videoUnavailable)}</p>` : nothing}
        ${intro || this.movieExpanded ? nothing : html`
          <div class="movie-links">
            <a href=${this.url("features")+"#voice-chat"}>
              <small>${nav.features}</small>
              <span>${t(call.name)}&NoBreak;${icon("arrow-right")}</span>
            </a>
          </div>`}
      </div>
    </dialog>`;
  }

  private shot(id:string) {
    const key=id+(this.palette==="dark"?"-dark":"");
    return this.locale==="en" ? key : this.locale+"/"+key;
  }

  private asset(id:string) { return assetRoot+"scenes/"+id+".webp"; }

  private phoneStatus() {
    return html`<svg class="phone-status" viewBox="0 0 430 59" aria-hidden="true" direction="ltr" fill="currentColor">
      <text x="51" y="36" font-size="19" font-weight="650">9:41</text>
      <rect x="152" y="11" width="126" height="37" rx="18.5" fill="#030304"/>
      <circle cx="259" cy="29.5" r="6" fill="#101219"/>
      <circle cx="259" cy="29.5" r="3.5" fill="#1f2739"/>
      <path d="M309 35v-4h4v4zm6 0v-7h4v7zm6 0V25h4v10zm6 0V22h4v13z"/>
      <path d="M336 25q11-10 22 0l-2.5 2.5q-8.5-7.5-17 0zm4 4q7-6 14 0l-2.5 2.5q-4.5-3.5-9 0zm4 4q3-3 6 0l-3 3z"/>
      <rect x="364" y="22" width="25" height="13" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <rect x="366" y="24" width="20" height="9" rx="2"/>
      <path d="M391 26q4 2.5 0 5z"/>
    </svg>`;
  }

  private scene(id:string, responsive=true) {
    const note=sceneNotes(this.locale)[id];
    const full=this.shot(id);
    const useSmall=responsive && this.compact.matches && sizes[full+"-compact"];
    const shot=useSmall?full+"-compact":full;
    const [width,height]=sizes[shot];
    const description=scenes(this.locale,!!useSmall)[id];
    return this.illustration(id, description, width, height,
      () => this.asset(this.shot(id)+(useSmall?"-compact":"")), note);
  }

  private illustration(id:string, description:string, width:number, height:number, source:()=>string, note?:string) {
    const {t}=this.copy;
    return html`<figure class="scene" data-scene=${id} style=${"--capture-width:"+width+"px"}>
      <button class="scene-open" data-hint aria-haspopup="dialog" aria-controls="preview"
        aria-label=${t(localeCopy.viewLarger)+" · "+description}
        @click=${(event:Event)=>{
          this.preview={source,description};
          this.zoomed=false;
          this.requestUpdate();
          this.open("preview",event);
        }}>
        ${id.startsWith("phone-")?this.phoneStatus():nothing}
        <img loading="lazy" width=${width} height=${height} style=${"aspect-ratio:"+width+"/"+height} alt=${description} src=${source()}>
      </button>
      ${note?html`<figcaption>${note}</figcaption>`:nothing}
    </figure>`;
  }

  private async toggleZoom(event:MouseEvent) {
    const image=this.querySelector<HTMLImageElement>("#preview img")!;
    const port=image.parentElement!;
    const rect=image.getBoundingClientRect();
    const atImage=event.target===image;
    const x=atImage?(event.clientX-rect.left)/rect.width:.5;
    const y=atImage?(event.clientY-rect.top)/rect.height:.5;
    resetKeys();
    this.zoomed=!this.zoomed;
    this.requestUpdate();
    await this.updateComplete;
    const next=image.getBoundingClientRect();
    const box=port.getBoundingClientRect();
    port.scrollBy(next.left+x*next.width-box.left-box.width/2,
      next.top+y*next.height-box.top-box.height/2);
  }

  private imageViewer() {
    const {t}=this.copy;
    const current=this.preview;
    const name=t(localeCopy.screenshot);
    const zoom=this.zoomed?t(localeCopy.fitScreen):t(localeCopy.actualSize);
    return html`<dialog id="preview" aria-label=${name} ?data-zoomed=${this.zoomed}
      @close=${(e:Event)=>{
        if((e.target as HTMLDialogElement).open)return;
        this.preview=undefined;
        this.requestUpdate();
      }}
      @click=${(e:MouseEvent)=>{
        if(!(e.target as Element).closest("button,img"))(e.currentTarget as HTMLDialogElement).close();
      }}>
      <div class="preview-tools">
        <button class="tool" data-hint aria-label=${zoom} title=${zoom} @click=${this.toggleZoom}>
          ${icon(this.zoomed?"zoom-out":"zoom-in")}
        </button>
        ${this.closeButton()}
      </div>
      <div class="preview-stage" data-scroll=${name} tabindex="0">
        ${current?html`<img src=${current.source()}
          alt=${current.description} @click=${this.toggleZoom}>`:nothing}
      </div>
    </dialog>`;
  }

  private devices(chat=false) {
    const {t}=this.copy;
    return html`<div class="device-pair"><div class="devices">
      ${this.scene(chat?"desktop-request":"diff-homepage",false)}
      ${this.scene(chat?"phone-request":"phone-diff")}
    </div>
      ${chat?html`<small class="sample">${t(localeCopy.deviceCaption)}</small>`:nothing}
    </div>`;
  }

  private versions() {
    const {t}=this.copy;
    const versions=["0.155.1","2.1.259","1.0.98","1.5.23",t(localeCopy.noMinimum),"1.4.28","1.64.0"];
    const settings=t(localeCopy.settings);
    const checks=["codex","claude","grok","agy","copilot login",
      t(localeCopy.museVersions),"goose --version"];
    return html`<table class="cli"><thead><tr><th>${t(localeCopy.agent)}</th><th>${t(localeCopy.minimum)}</th><th>${t(localeCopy.onHost)}</th></tr></thead>
      <tbody>${Object.entries(agentNames).map(([id,a],i)=>html`<tr>
        <th scope="row"><a data-hint href=${this.url("docs/agent-setup")+"#"+id}><bdi>${a}</bdi></a></th><td><bdi>${versions[i]}</bdi></td>
        <td><bdi>${checks[i]}</bdi><small>${settings} ${this.locale==="ar"?"←":"→"} <bdi>${a==="Claude Code"?"Claude":a}</bdi></small></td>
      </tr>`)}</tbody></table>`;
  }

  private rail(page: "features" | "use-cases" | "docs") {
    const { nav, t, features, cases: stories } = this.copy;
    const isDocs = page === "docs";
    const selected = this.path.split("/")[1] ?? (isDocs ? this.docs[0].id : "pm");
    const filtered = isDocs ? this.filteredDocs() : [];
    const current = page === "features" ? (features.find(f=>f.id === this.section) ?? features[0]).name :
      isDocs ? (this.docs.find(doc=>doc.id === selected) ?? this.docs[0]).title :
        (stories.find(story=>story.id === selected) ?? stories[0]).title;
    return this.sidebar(nav[page], current, html`
      ${isDocs ? html`
        ${!filtered.length ? html`<p role="status">${t(localeCopy.noResults)}</p>` : nothing}
        <nav class="files">${filtered.map((doc, index) => html`
          ${filtered[index-1]?.group !== doc.group ? html`<h3>${icon("folder-open")} ${doc.group}</h3>` : nothing}
          <a data-hint href=${this.url("docs/"+doc.id)+doc.hash} aria-current=${doc.id === selected ? "page" : "false"}>
            ${icon("file-text")} ${doc.title}</a>`)}</nav>
      ` : page === "features" ? features.map((item,i) => html`
        ${features[i-1]?.group !== item.group ? html`<h3>${item.group}</h3>` : nothing}
        <a data-hint href=${this.url(page)+"#"+item.id} aria-current=${this.section === item.id ? "page" : "false"}>
          ${icon(item.icon)} ${item.name}</a>`)
        : stories.map((story,i) => html`<a data-hint href=${this.url("use-cases/"+story.id)}
            aria-current=${selected === story.id ? "page" : "false"}>${icon(story.icon)}<span>${context(this.locale).labels[i]}</span></a>`)}
    `, isDocs ? this.searchField(t(localeCopy.searchDocs)) : nothing);
  }

  private sidebar(title: string, current: string, body: unknown, search: unknown = nothing) {
    if (this.narrow.matches) {
      return html`<button data-hint class="section-button" aria-haspopup="dialog"
          @click=${(e: Event) => this.open("sections",e)}>
          ${icon("panel-left")} <span>${current}</span> ${icon("chevron-down")}
        </button>
        ${this.panel("sections", title, html`<div class="rail">${body}</div>`, search)}`;
    }
    return html`<aside data-scroll=${title} aria-label=${title}>
      <div class="panel-heading"><h2>${title}</h2>${search}</div>
      ${body}
    </aside>`;
  }

  private sectionLinks(page: "get-started" | "home") {
    const {nav,t} = this.copy;
    const items = page === "get-started" ? [
      ["install", t(localeCopy.installation)],
      ["connect", t(localeCopy.connectAgent)],
      ["first-task", t(localeCopy.firstRequest)],
      ["evidence", t(localeCopy.verifySource)],
      ["optional", t(localeCopy.exercise)],
    ] : [
      ["workspace",this.copy.featureNames.workspace,"layers"],["voice-chat",t(call.name),"phone"],
      ["anywhere",this.copy.featureNames.anywhere,"smartphone"],["agents",this.copy.featureNames.agents,"bot"],
      ["keyboard",t(localeCopy.keyboard),"keyboard"],["next",t(localeCopy.nextSteps),"arrow-right"],
    ];
    const home = page === "home";
    const [step, stepLabel] = items.find(([id])=>id === this.section) ?? items[0];
    const current = home ? this.section : step;
    const title = home ? t(localeCopy.explore) : nav[page];
    const links = html`<nav class=${home ? "home-index" : "chapters"} aria-label=${title}>
      ${items.map(([id,label,glyph],index)=>html`<a data-hint href=${this.url(this.path)+"#"+id}
        aria-current=${id === current ? "location" : "false"}>
        ${glyph ? icon(glyph) : html`<bdi>0${index+1}</bdi>`}${label}</a>`)}
    </nav>`;
    return home ? links : this.sidebar(title,stepLabel,links);
  }

  private docLink(id: string) {
    const [page,fragment] = id.split("#");
    const doc = this.docs.find(doc => doc.id === page)!;
    const label = fragment ? doc.sections.find(s => s.id === fragment)!.title : doc.title;
    return this.anchor("docs/"+page, label, "inline", fragment ? "#"+fragment : "");
  }

  private heading(id: string, text: string) {
    return html`<h2 data-section tabindex="-1" id=${id}><a data-hint href=${this.url(this.path)+"#"+id}>${text}</a></h2>`;
  }

  private keyboardFeature() {
    const {t}=this.copy;
    const keys = [
      ["F",t(localeCopy.hintAction)], ["S",t(localeCopy.hintScroll)],
      ["G",t(localeCopy.hintCode)], ["T",t(localeCopy.hintTalk)],
    ];
    return html`<section class="keyboard-feature">
      <h2>${t(localeCopy.keyboardTitle)}</h2>
      <p>${t(localeCopy.keyboardIntro)}</p>
      <dl>${keys.map(([key,meaning])=>html`<div><dt><kbd dir="ltr">${key}</kbd></dt><dd>${meaning}</dd></div>`)}</dl>
    </section>`;
  }

  private searchField(label: string) {
    return html`<label class="search-field">${icon("search")}
      <input data-hint type="search" aria-label=${label} placeholder=${label}
        .value=${this.filter} @input=${(event: InputEvent) => {
          this.filter = (event.target as HTMLInputElement).value;
          this.requestUpdate();
        }}>
    </label>`;
  }

  private featureIndex() {
    const { features, t, nav } = this.copy;
    const query = this.filter.trim().toLocaleLowerCase(this.locale);
    const matches = features.filter(f => [f.name, f.title, f.intro, f.group, f.id,
      ...(f.headings ?? []), ...(f.points ?? []), ...(f.id === "agents" ? agents : [])]
      .some(s => s.toLocaleLowerCase(this.locale).includes(query)));
    const groups = [...new Set(matches.map(f => f.group))];
    return html`<div class="shell directory" data-index="features">
      <p class="eyebrow">${nav.features}</p>
      <div class="index-heading">
        <h1>${t(indexCopy.directory)}</h1>
        ${this.searchField(t(indexCopy.filter))}
      </div>
      <div class="feature-map">
        <nav aria-label=${nav.features}>
          ${groups.map(group => html`<button data-hint @click=${() => {
            const section = document.getElementById("band-" + features.find(f => f.group === group)!.id)!;
            section.focus({preventScroll:true});
            section.scrollIntoView();
          }}>${group}${icon("chevron-down")}</button>`)}
        </nav>
        <div>
          ${!matches.length ? html`<p role="status">${t(localeCopy.noResults)}</p>` : nothing}
          ${groups.map(group => html`
            <section tabindex="-1" id=${"band-" + features.find(f => f.group === group)!.id}>
              <h2>${group}</h2>
              <div class="capabilities">${matches.filter(f => f.group === group).map(f => html`
                <a data-hint href=${this.url("features")+"#"+f.id}>
                  ${icon(f.icon)}
                  <span><strong>${f.name}</strong><span>${f.title}</span></span>
                  ${icon("chevron-right")}
                </a>`)}
              </div>
            </section>`)}
        </div>
      </div>
    </div>`;
  }

  private decisions() {
    const {t} = this.copy;
    return {
      walk: [t(walk.question),t(walk.result)],
      pm: [t(indexCopy.pmChoice),t(localeCopy.pmDecision)],
      parallel: [t(indexCopy.parallelChoice),t(indexCopy.parallelAnswer)],
      mobile: [t(indexCopy.mobileChoice),t(indexCopy.mobileAnswer)],
      weekly: [t(indexCopy.weeklyChoice),t(indexCopy.weeklyAnswer)],
      gathering: [t(indexCopy.gatheringChoice),t(indexCopy.gatheringAnswer)],
    } as Record<string,string[]>;
  }

  private caseIndex() {
    const {cases, nav, t} = this.copy;
    const labels = context(this.locale).labels;
    const decisions = this.decisions();
    const covers: Record<string,string> = {
      pm:"board-review", parallel:"diff-translation", mobile:"desktop-result",
      weekly:"weekly-note", gathering:"shopping",
    };
    return html`<div class="shell directory" data-index="use-cases">
      <p class="eyebrow">${nav["use-cases"]}</p>
      <h1>${t(indexCopy.stories)}</h1>
      <div class="casebook">${cases.map((story, i) => html`
        <a data-hint href=${this.url("use-cases/"+story.id)}>
          <div class="case-cover"><img alt="" loading=${i===0?"eager":"lazy"}
            src=${story.id==="walk" ? assetRoot+"walk/cover.webp" : this.asset(this.shot(covers[story.id]))}></div>
          <div>
            <p class="eyebrow"><bdi>0${i+1}</bdi> · ${labels[i]}</p>
            <h2>${decisions[story.id][0]}</h2>
            <p>${story.lead}</p>
            <span class="inline">${t(indexCopy.readStory)} ${icon("arrow-right")}</span>
          </div>
        </a>`)}</div>
    </div>`;
  }

  private browserAccess() {
    const {t} = this.copy;
    return html`<div class="safety">
      <strong>${icon("shield-check")}${t(indexCopy.browserAccess)}</strong>
      <p>${t(indexCopy.browserAccessBody)}</p>
    </div>`;
  }

  private filteredDocs() {
    const term = this.filter.trim().toLocaleLowerCase(this.locale);
    const matches = (text:string) => text.toLocaleLowerCase(this.locale).includes(term);
    return this.docs.flatMap(doc => {
      if (!term || matches(doc.group) || matches(doc.title)) return [{...doc, hash:""}];
      const sections = doc.sections.filter(s => [s.title, s.body, s.prompt ?? "",
        ...(s.details ?? []), ...(s.steps ?? []), ...(s.commands ?? [])].some(matches));
      return sections.length ? [{...doc, sections, hash:"#"+sections[0].id}] : [];
    });
  }

  private docIndex() {
    const {nav,t} = this.copy;
    const term = this.filter.trim();
    const results = this.filteredDocs();
    const trouble = this.docs.find(d => d.id === "troubleshooting")!;
    return html`<div class="shell directory" data-index="docs">
      <p class="eyebrow">${nav.docs}</p>
      <div class="manual-search">
        <h1>${t(indexCopy.library)}</h1>
        ${this.searchField(t(localeCopy.searchDocs))}
      </div>
      ${term ? nothing : html`<div class="fast-help">
        <section><h2>${icon("shield-check")}${t(indexCopy.safety)}</h2>
          ${this.anchor("docs/host",t(indexCopy.browserAccess),"inline","#install")}
          ${this.docLink("devices#connect")}
          ${this.docLink("devices#manage")}
          ${this.docLink("permissions")}
          ${this.docLink("permissions#decides")}
          ${this.anchor("docs/updates",t(indexCopy.backup),"inline","#backup")}
          ${this.docLink("updates#recovery")}
        </section>
        <section><h2>${icon("life-buoy")}${trouble.title}</h2>
          ${["server","pairing","agent","stuck","board-location","no-report"].map(id=>this.docLink(trouble.id+"#"+id))}
          ${this.docLink(trouble.id)}
        </section>
      </div>`}
      <h2>${term ? t(indexCopy.lookup) : t(indexCopy.guide)}</h2>
      ${results.length ? nothing : html`<p role="status">${t(localeCopy.noResults)}</p>`}
      <div class="doc-list">
        ${results.map((doc,i) => html`
          ${results[i-1]?.group !== doc.group ? html`<h3>${doc.group}</h3>` : nothing}
          <section>
            <h4>${this.anchor("docs/"+doc.id, doc.title, "inline")}</h4>
            <div>${doc.sections.map(s => this.anchor("docs/"+doc.id, s.title, "", "#"+s.id))}</div>
          </section>`)}
      </div>
    </div>`;
  }


  private voiceChat([live,board,dial,history]:string[], headings:string[], points:string[]) {
    const {t}=this.copy;
    const topic=(i:number)=>html`<h2>${headings[i]}</h2><p>${points[i]}</p>`;
    return html`
      <div class="links">${this.docLink("voice-chat#voice-chat")}${this.docLink("voice-chat#call-data")}</div>
      <div class="call-detail">
        <div>${topic(0)}${topic(1)}</div>
        ${this.scene(live)}
      </div>
      ${topic(2)}
      ${this.scene(board)}
      <div class="links">${this.docLink("voice-chat#call-pip")}${this.docLink("voice-chat#call-device")}</div>
      <div class="call-detail">
        <div>
          <h2>${t(call.dial)}</h2>
          <p>${t(call.setupBody)}</p>
          <p>${t(call.dialBody)}</p>
          <p>${t(call.start)}</p>
          <div class="links">${this.docLink("devices#connect")}</div>
        </div>
        ${this.scene(dial)}
      </div>
      <h2>${t(call.history)}</h2>
      <p>${t(call.historyBody)}</p>
      ${this.scene(history)}
      ${this.docLink("voice-chat#call-history")}
      <p>${t(call.distinction)}</p>
      ${this.anchor("features",t(indexCopy.voicePitch),"inline","#voice")}`;
  }

  private featurePage() {
    const {features, cases: stories, nav, t} = this.copy;
    const current = features.find(f => "#"+f.id === location.hash);
    if (!current) return this.featureIndex();
    const story = stories.find(item => item.id === current.use);
    const shots=featureShots[current.id];
    const {prompts} = this.copy;
    const opening:Record<string,[string,string]> = {
      bots:[prompts.bot,prompts.role],
      development:[this.copy.cases[0].to,context(this.locale).setup.parallel],
    };
    const request = current.id==="automation" && story ? [story.to,story.prompt] : opening[current.id];
    const body = current.id==="voice-chat" && current.points
      ? this.voiceChat(shots,current.headings,current.points)
      : html`
        ${current.id==="anywhere" ? this.devices() : this.scene(shots[0])}
        ${current.id==="agents"?html`<div class="agent-list">${agents.map(a=>html`<bdi>${a}</bdi>`)}</div>`:nothing}
        ${current.points ? current.points.map((point,i)=>html`
          <h2>${current.headings[i]}</h2>
          <p>${point}</p>
          ${story && current.id==="automation" && i===2 ? this.ask(story.to,prompts.sample) : nothing}
          ${current.id==="anywhere" && i===0 ? this.devices(true)
            : this.scene(shots[current.id==="anywhere"?i+3:i+1])}
          ${story && current.id==="workspace" && i===1
            ? this.anchor("use-cases/"+story.id,t(localeCopy.seeChoice),"inline") : nothing}`)
          : html`${current.id==="keyboard" ? this.keyboardFeature() : nothing}
              ${shots.slice(1).map(id=>this.scene(id))}`}
        ${current.id==="host" ? this.browserAccess() : nothing}
      `;
    return html`<div class="shell layout">
      ${this.rail("features")}
      <article class="feature" id=${current.id} tabindex="-1">
        <div class="trail">${this.anchor("features",t(indexCopy.allTopics))}${icon("chevron-right")}${current.name}</div>
        <h1>${current.title}</h1>
        <p class="lead">${current.intro}</p>
        ${request ? this.ask(request[0],request[1]) : nothing}
        ${body}
        ${current.id==="voice" ? this.anchor("features",t(call.link),"inline","#voice-chat") : nothing}
        <div class="next">
          ${story ? this.anchor("use-cases/"+story.id, nav["use-cases"]+" · "+story.title, "primary") : nothing}
          <div class="links">${current.links.map(doc=>this.docLink(doc))}</div></div>
        <h2>${t(localeCopy.moreFeatures)}</h2>
        <div class="overview">${features.filter(item => item.group === current.group && item !== current).map(item => html`
          <a data-hint href=${this.url("features")+"#"+item.id}>
            ${icon(item.icon)}<span><b>${item.name}</b>${item.title}</span>${icon("chevron-right")}
          </a>`)}</div>
        ${this.anchor("features",nav.features,"inline")}
      </article>
    </div>`;
  }

  private ask(recipient:string, text:string) {
    return html`<div class="request"><strong>${recipient}</strong>${this.snippet(text)}</div>`;
  }

  private snippet(text: string, commandLabel?: string) {
    const {t} = this.copy;
    const copy = t(localeCopy.copy);
    async function write(event: MouseEvent) {
      const btn = event.currentTarget as HTMLButtonElement;
      const status = btn.querySelector("span")!;
      clearTimeout(Number(btn.dataset.timer));
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = t(localeCopy.copied);
      } catch {
        const selection = window.getSelection();
        selection?.selectAllChildren(btn.previousElementSibling!);
        status.textContent = t(localeCopy.copyManually);
      }
      btn.dataset.timer=String(setTimeout(() => { status.textContent = ""; }, 1800));
    }
    return html`<div class="snippet">
      ${commandLabel ? html`<code dir="ltr" data-scroll=${commandLabel}>${text}</code>` : html`<p>${text}</p>`}
      <button data-hint aria-label=${copy} title=${copy} @click=${write}>${icon("copy")}<span role="status"></span></button>
    </div>`;
  }

  private walkStory(story: ReturnType<typeof content>["cases"][number]) {
    const {t} = this.copy;
    const play = t(walk.play);
    return html`
      <button data-hint id="play" class="walk-cover" aria-haspopup="dialog" aria-label=${play}
        @click=${(e:Event)=>this.open("movie",e,"walk")}>
        <img src=${assetRoot+"walk/cover.webp"} width="1440" height="810" alt="">
        <span class="walk-caption">
          <span class="play-icon" aria-hidden="true">${icon("play")}</span>
          <span>${t(walk.film)}<small>${displayLanguages[this.locale]} · <bdi dir="ltr">0:49</bdi></small></span>
        </span>
      </button>
      ${this.player()}
      <p data-section id="project" tabindex="-1">${t(walk.project)}</p>
      ${this.scene(entry.walk)}

      ${this.heading("call",t(walk.callTitle))}
      <div class="call-detail">
        <div>
          <p>${t(walk.dial)}</p>
          <p>${t(walk.resume)}</p>
          <div class="links">${this.anchor("docs/devices",t(walk.remoteSetup),"inline","#connect")}${this.docLink("voice-chat#voice-chat")}</div>
        </div>
        ${this.scene("phone-dial")}
      </div>

      ${this.heading("request",t(walk.requestTitle))}
      <div class="call-detail">
        <div>
          <p>${t(walk.delegate)}</p>
          ${this.ask(story.to,story.prompt)}
          ${this.docLink("bots#delegate")}
        </div>
        ${this.scene("phone-walk-call")}
      </div>

      ${this.heading("board",t(walk.boardTitle))}
      <p>${t(walk.board)}</p>
      ${this.scene("walk-board")}

      ${this.heading("decision",t(walk.saveTitle))}
      <p>${t(walk.saveBody)}</p>
      ${this.ask(story.to,t(walk.save))}

      ${this.heading("verify",t(walk.returnTitle))}
      <p>${story.result}</p>
      ${this.scene("walk-report")}
      <h3>${t(walk.noteTitle)}</h3>
      ${this.scene(outcome.walk)}
      ${this.docLink("voice-chat#call-history")}
    `;
  }

  private casePage(id: string) {
    const {cases: stories, nav, t} = this.copy;
    const story = stories.find(item => item.id === id) ?? stories[0];
    const pm = stories.find(item => item.id==="pm")!;
    const [question, answer] = this.decisions()[story.id];
    const {prompts} = this.copy;
    const key=story.id, tips=instructions(this.locale), guide=context(this.locale);
    const step=(index:number)=>html`<div data-step=${index+1} class=${key==="parallel"&&index===1?"pair":""}>
      ${sequences[key][index].map(name=>this.scene(name))}</div>`;
    return html`<div class="shell layout">
      ${this.rail("use-cases")}
      <article class="reading story">
        <div class="trail">${this.anchor("use-cases",nav["use-cases"])}${icon("chevron-right")}${context(this.locale).labels[stories.indexOf(story)]}</div>
        <h1>${story.title}</h1>
        <p class="lead">${story.lead}</p>
        ${key==="walk" ? this.walkStory(story) : html`
        ${this.scene(entry[key])}
        <nav class="story-steps">
          ${this.anchor(this.path,story.to,"","#request")}
          ${story.reply ? this.anchor(this.path,t(localeCopy.followUp),"","#follow-up") : nothing}
          ${this.anchor(this.path,t(localeCopy.outcome),"","#verify")}
          ${this.anchor(this.path,t(indexCopy.decision),"","#decision")}
        </nav>

        ${key==="parallel" ? html`${this.ask(pm.to,guide.setup.parallel)}<p>${t(localeCopy.cleanBranch)}</p>`
          : html`<p>${guide.setup[key]}</p>`}
        ${key==="pm" ? this.anchor("docs/bots",this.docs.find(d=>d.id==="bots")!.sections[0].title,"inline","#role") : nothing}
        ${key==="mobile"?html`<p>${tips.mobile}</p>${step(0)}<p>${tips.definition}</p><div class="pair">${this.scene("phone-menu")}${this.scene("phone-definition")}</div>`:nothing}
        ${this.heading("request", story.to)}
        ${this.snippet(story.prompt)}
        ${key==="pm"?html`${this.scene("bot-delegate")}<p>${t(localeCopy.chooseIssue)}</p>${step(0)}`:key==="weekly"?html`<p>${tips.weekly}</p>${step(0)}${this.scene("automation")}`:
          key==="gathering"?html`<p>${tips.gathering}</p>${step(0)}`:
          key==="mobile"?html`<div data-step="2">${this.scene("phone-request")}</div>`:nothing}
        ${story.reply ? html`
          ${this.heading("follow-up", t(localeCopy.followUp))}
          <p>${story.step}</p>
          ${this.ask(key==="gathering"?prompts.shopping:key==="parallel"?prompts.translation:prompts.task, story.reply)}
          ${key==="parallel"?step(0):step(1)}` : nothing}
        ${this.heading("verify", t(localeCopy.outcome))}
        <p>${story.result}</p>
        ${key==="pm" ? html`${this.scene("subscriptions")}${step(2)}<div class="links">${this.docLink("bots")}${this.docLink("board")}</div>`:
          key==="parallel"?html`${this.ask(prompts.agent,prompts.branch)}<p>${tips.parallel}</p><div class="pair">${this.scene("branch-homepage")}${this.scene("branch-translation-de")}</div><p>${tips.diff}</p>${step(1)}`:
          key==="weekly"?html`${this.ask(story.to,prompts.sample)}${step(1)}`:nothing}
        ${key==="gathering"?this.ask(story.to,t(localeCopy.shoppingReply)):nothing}
        ${key==="gathering" || key==="weekly"?html`<p>${guide.finish[key]}</p>`:nothing}
        ${key==="mobile"?html`${this.scene("desktop-result")}<div class="links">${this.anchor("docs/development",t(localeCopy.definition),"inline","#symbols")}${this.anchor("docs/permissions",t(localeCopy.browserSetup),"inline","#browser")}</div>`:nothing}
        ${key==="parallel" || key==="mobile" ? this.ask(pm.to,guide.finish[key]) : nothing}
        ${this.scene(outcome[key])}
        <section class="decision">
          ${this.heading("decision",t(indexCopy.decision))}
          <h3>${question}</h3><p>${answer}</p>
        </section>
        ${key==="weekly"?this.ask(story.to,tips.reschedule):nothing}`}
        <div class="next">${this.anchor("get-started", t(localeCopy.firstTask), "primary")}${this.docLink(story.doc)}</div>
        <h2>${t(localeCopy.moreCases)}</h2>
        <div class="overview">${stories.filter(item => item !== story).map(item => html`
          <a data-hint href=${this.url("use-cases/"+item.id)}>${icon(item.icon)}<span>${item.title}</span>${icon("chevron-right")}</a>`)}</div>
      </article>
    </div>`;
  }

  private started() {
    const {t, nav} = this.copy;
    return html`<div class="shell layout guide">${this.sectionLinks("get-started")}<article class="reading">
      <p class="eyebrow">${nav["get-started"]}</p>
      <h1>${t(localeCopy.openFirstTask)}</h1>
      <p class="lead">${t(localeCopy.firstTaskIntro)}</p>
      ${this.anchor("get-started", t(localeCopy.skipSetup), "inline", "#first-task")}
      ${this.heading("install",t(localeCopy.installHost))}
      <p>${t(localeCopy.installGuide)}</p>
      <h3>${t(indexCopy.choice)}</h3>
      <details class="install-option" name="platform" open>
      <summary data-hint dir="ltr">macOS · Apple silicon · macOS 14+ · Homebrew</summary>
      ${this.snippet("brew install --cask panarch/tap/caffold",t(localeCopy.installCommand).replace("{os}","macOS"))}
      <p>${t(localeCopy.launchMac)}</p>
      </details>
      <details class="install-option" name="platform">
      <summary data-hint dir="ltr">Linux · x86_64 / aarch64 · glibc 2.28+ · systemd · curl · tar</summary>
      ${this.snippet("curl -fsSL https://caffold.dev/install.sh | sh",t(localeCopy.installCommand).replace("{os}","Linux"))}
      <p>${t(localeCopy.launchLinux)}</p>
      </details>
      <h3>${t(localeCopy.pairBrowser)}</h3>
      <p>${t(localeCopy.pairGuide)}</p>
      ${this.snippet("caffold auth pair", t(localeCopy.pairBrowser))}
      ${this.docLink("troubleshooting#pairing")}
      <details class="install-option">
      <summary data-hint>${this.copy.featureNames.anywhere} · ${t(indexCopy.optional)}</summary>
      ${this.browserAccess()}
      <p>${t(docsCopy.hostGuide)}</p>
      <p>${t(localeCopy.remoteChoice)}</p>
      ${this.docLink("devices")}
      </details>
      ${this.heading("connect",t(localeCopy.connectTitle))}
      <div class="agent-list">${agents.map(a=>html`<bdi>${a}</bdi>`)}</div>
      <p>${t(localeCopy.connectGuide)}</p>
      ${this.docLink("agents")}
      ${this.scene("agents")}
      ${this.heading("first-task",t(localeCopy.requestTitle))}
      <p>${t(localeCopy.requestGuide)}</p>
      ${this.scene("task-menu")}
      ${this.ask(this.copy.prompts.agent, this.copy.prompts.first)}
      ${this.scene("task-new")}
      ${this.heading("evidence", t(localeCopy.verifyTitle))}
      ${this.scene("first-result")}
      <p>${t(localeCopy.verifyGuide)}</p>
      <p>${t(localeCopy.verifyExample)}</p>
      ${this.scene("source-package")}
      <p class="finish">${icon("check-check")}${t(indexCopy.ready)}</p>
      ${this.heading("optional",t(localeCopy.editFile))}
      <p>${t(localeCopy.editGuide)}</p>
      ${this.docLink("worktrees")}
      ${this.ask(this.copy.prompts.agent, t(localeCopy.editPrompt))}
      ${this.scene("diff-readme")}
      <details class="install-option">
        <summary data-hint>${t(localeCopy.whenBot)}</summary>
        <p>${t(localeCopy.whenBotGuide)}</p>
      </details>
      <div class="next">${this.anchor("docs/bots",t(localeCopy.learnDelegation),"primary")}${this.docLink("board")}</div>
    </article></div>`;
  }

  private documentPage(id: string) {
    const {t, nav} = this.copy;
    const doc = this.docs.find(item => item.id === id) ?? this.docs[0];
    const prev = this.docs[this.docs.indexOf(doc)-1];
    const next = this.docs[this.docs.indexOf(doc)+1];
    const related:Record<string,string>={schedules:"weekly",notes:"gathering",devices:"mobile",worktrees:"parallel",development:"mobile",agents:"parallel","agent-setup":"parallel",permissions:"mobile",keyboard:"parallel",input:"mobile","voice-chat":"walk",tasks:"parallel"};
    const example=this.copy.cases.find(s=>s.id===(related[doc.id]??"pm"))!;
    return html`<div class="shell layout manual">
      ${this.rail("docs")}
      <article class="reading">
        <div class="trail">${this.anchor("docs",nav.docs)}${icon("chevron-right")}${doc.group}</div>
        <h1>${doc.title}</h1>
        <nav class=${doc.id==="troubleshooting"?"toc symptoms":"toc"}>${doc.sections.map(section => html`<a data-hint aria-current=${section.id === this.section ? "location" : "false"} href=${this.url(this.path)+"#"+section.id}>${section.title}</a>`)}</nav>
        ${doc.sections.map(section => html`
          ${this.heading(section.id, section.title)}
          <p>${section.body}</p>
          ${doc.id==="host" && section.id==="install" ? this.browserAccess() : nothing}
          ${section.steps ? html`<ol>${section.steps.map(step=>html`<li>${step}</li>`)}</ol>` : nothing}
          ${section.details?.map(text=>html`<p>${text}</p>`)}
          ${section.commands?.map(command=>html`<code class="manual-command" dir="ltr">${command}</code>`)}
          ${doc.id==="host"&&section.id==="install"?this.anchor("get-started",nav["get-started"],"inline","#install"):nothing}
          ${doc.id==="devices"&&section.id==="connect"?this.devices(true):nothing}
          ${section.id === "cli" ? this.versions() : nothing}
          ${section.id === "backup" ? html`<code dir="ltr">macOS · ~/Library/Application Support/Caffold/data<br>Linux · ~/.caffold</code>` : nothing}
          ${section.prompt && section.id!=="close" ? this.ask(section.recipient ?? this.copy.prompts.bot, section.prompt) : nothing}
          ${section.image && section.comparison ? html`<div class="pair">${this.scene(section.image)}${this.scene(section.comparison)}</div>`
            : section.image ? this.scene(section.image) : nothing}
          ${section.related ? html`<div class="links">${section.related.map(link=>this.docLink(link))}</div>` : nothing}
          ${doc.id==="troubleshooting" && section.id==="report" ? html`<a data-hint class="inline" href=${repo+"/issues"}>GitHub Issues ${icon("arrow-up-right")}</a>` : nothing}
          ${doc.id==="tasks" && section.id==="start" ? this.anchor("get-started",nav["get-started"],"inline","#first-task") : nothing}
          ${section.id==="follow" ? html`<div class="links">${this.docLink("subscriptions")}${this.docLink("schedules")}</div>` : nothing}
          ${section.prompt && section.id==="close" ? this.ask(this.copy.prompts.bot, section.prompt) : nothing}
          ${doc.id==="bots" && section.id==="role" ? this.docLink("board") : nothing}
        `)}
        ${doc.id==="troubleshooting"?nothing:["host","updates"].includes(doc.id)?this.anchor("get-started",nav["get-started"],"inline"):this.anchor("use-cases/"+example.id,nav["use-cases"]+" · "+example.title,"inline")}
        <nav class="pager" aria-label=${nav.docs}>
          ${prev?html`<a data-hint rel="prev" href=${this.url("docs/"+prev.id)}>${icon("arrow-left")}<span><small>${t(localeCopy.previous)}</small>${prev.title}</span></a>`:nothing}
          ${next?html`<a data-hint rel="next" href=${this.url("docs/"+next.id)}><span><small>${t(localeCopy.next)}</small>${next.title}</span>${icon("arrow-right")}</a>`:nothing}
        </nav>
      </article>
    </div>`;
  }

  private release() {
    const {t, nav} = this.copy;
    const pictureFor = (version: string) => (scene: string, alt: string, width: number, height: number) =>
      this.illustration(scene, alt, width, height, () =>
        `${assetRoot}releases/${version}/${scene}/${this.locale}-${this.palette}.webp`);
    const patchPicture = pictureFor(latest.version);
    const accessPicture = pictureFor(accessRelease.version);
    const voicePicture = pictureFor(voiceRelease.version);
    // The three preview descriptions wrap to different heights by language.
    const previewHeights: Partial<Record<Locale, number>> = { en:439, ko:419, "zh-Hant":419, "zh-Hans":398, ar:398 };
    const workspacePicture = pictureFor(workspaceRelease.version);
    // Leave room for all six turns when the translated transcript wraps.
    const callHeight = ["en","ko","zh-Hans","zh-Hant"].includes(this.locale) ? 795 : 910;
    // Longer card titles need one more row in the shared board snapshot.
    const boardHeight = ["en","ko","ja","zh-Hans","zh-Hant"].includes(this.locale) ? 1332 : 1668;
    const releases = [
      {
        ...latest, title:t(patchNotes.title), summary:t(patchNotes.summary),
        notice:nothing,
        sections: [
          {id:"v0-40-1-improvements", label:t(patchNotes.improvements), body:html`
            ${noteList(t(patchNotes.automatic),t(patchNotes.keys),t(patchNotes.task),t(patchNotes.icons),t(patchNotes.month))}
            ${patchPicture("calendar",t(patchNotes.calendarAlt),424,646)}`},
          {id:"v0-40-1-bug-fixes", label:t(patchNotes.fixes), body:html`
            ${noteList(t(patchNotes.badges),t(patchNotes.links),t(patchNotes.goose),t(patchNotes.review),t(patchNotes.phone))}`},
        ],
      },
      {
        ...accessRelease, title:t(accessNotes.title), summary:t(accessNotes.summary),
        notice:nothing,
        sections: [
          {id:"device-authentication", label:t(accessNotes.access), body:html`
            <p>${inlineNotes(t(accessNotes.afterUpdate))}</p>
            ${noteList(t(accessNotes.firstDevice),t(accessNotes.additionalDevices))}
            <p>${inlineNotes(t(accessNotes.connect))}</p>
            <p>${inlineNotes(t(accessNotes.manageDevices))}</p>
            ${accessPicture("devices",t(accessNotes.devicesAlt),645,508)}
            <p>${inlineNotes(t(accessNotes.lostDevice))}</p>`},
          {id:"web-previews", label:t(accessNotes.webPreviews), body:html`
            <p>${t(accessNotes.createPreview)}</p>
            <blockquote>${this.snippet(t(accessNotes.compareRoutes))}</blockquote>
            ${accessPicture("trails",t(accessNotes.trailsAlt),680,419)}
            <p>${t(accessNotes.revise)}</p>
            ${noteList(t(accessNotes.reopen),t(accessNotes.browse))}
            ${accessPicture("previews",t(accessNotes.previewsAlt),466,previewHeights[this.locale] ?? 459)}
            <p>${inlineNotes(t(accessNotes.deletePreview))}</p>`},
          {id:"goose", label:t(accessNotes.goose), body:html`
            <p>${inlineNotes(t(accessNotes.useGoose))}</p>
            <p>${inlineNotes(t(accessNotes.configureGoose))}</p>
            <p>${inlineNotes(t(accessNotes.models))}</p>
            ${accessPicture("goose",t(accessNotes.gooseAlt),480,353)}`},
          {id:"agent-settings", label:t(accessNotes.settings), body:html`
            <p>${inlineNotes(t(accessNotes.save))}</p>
            <p>${inlineNotes(t(accessNotes.delegate))}</p>`},
          {id:"file-downloads", label:t(accessNotes.files), body:html`
            ${noteList(t(accessNotes.details),t(accessNotes.download))}`},
          {id:"v0-40-0-improvements", label:t(accessNotes.improvements), body:html`
            ${noteList(t(accessNotes.dialogs),t(accessNotes.focus),t(accessNotes.headers),t(accessNotes.tabs),
              t(accessNotes.menu),t(accessNotes.gemini),t(accessNotes.claude),t(accessNotes.startup),
              t(accessNotes.safari),t(accessNotes.installed),t(accessNotes.checks))}`},
        ],
      },
      {
        ...voiceRelease, title:t(voiceNotes.title), summary:t(voiceNotes.summary),
        notice:nothing,
        sections: [
          {id:"call-a-bot", label:t(voiceNotes.call), body:html`
            <p>${inlineNotes(t(voiceNotes.chooseBot))}</p>
            ${noteList(t(voiceNotes.manage),t(voiceNotes.schedule),t(voiceNotes.edit),t(voiceNotes.delegate),t(voiceNotes.approvals))}
            ${voicePicture("voice-call",t(voiceNotes.callAlt),414,callHeight)}`},
          {id:"choose-a-voice", label:t(voiceNotes.setup), body:html`
            <p>${inlineNotes(t(voiceNotes.providers))}</p>
            <p>${inlineNotes(t(voiceNotes.choose))}</p>
            ${voicePicture("choose-voice",t(voiceNotes.pickerAlt),680,629)}
            <p>${t(voiceNotes.samples)}</p>`},
          {id:"during-a-call", label:t(voiceNotes.during), body:html`
            <p>${inlineNotes(t(voiceNotes.bar))}</p>
            ${voicePicture("call-bar",t(voiceNotes.barAlt),546,552)}
            ${noteList(t(voiceNotes.chat),t(voiceNotes.audio),t(voiceNotes.pip))}
            ${voicePicture("picture-in-picture",t(voiceNotes.pipAlt),320,180)}`},
          {id:"revisit-a-call", label:t(voiceNotes.history), body:html`
            <p>${inlineNotes(t(voiceNotes.recent))}</p>
            ${voicePicture("recent-calls",t(voiceNotes.recentAlt),584,694)}
            <p>${inlineNotes(t(voiceNotes.deleteCalls))}</p>
            <p>${inlineNotes(t(voiceNotes.privacy))}</p>`},
          {id:"workspace-redesign", label:t(voiceNotes.redesign), body:html`
            <p>${t(voiceNotes.appearance)}</p>
            ${voicePicture("workspace",t(voiceNotes.workspaceAlt),2048,1240)}
            <p>${t(voiceNotes.scrolling)}</p>
            ${voicePicture("mobile-tabs",t(voiceNotes.tabsAlt),390,768)}`},
          {id:"v0-39-0-improvements", label:t(voiceNotes.improvements), body:html`
            ${noteList(t(voiceNotes.focus),t(voiceNotes.names),t(voiceNotes.sections),t(voiceNotes.boards),
              t(voiceNotes.models),t(voiceNotes.calendar),t(voiceNotes.claude))}`},
        ],
      },
      {
        ...workspaceRelease, title:t(workspaceNotes.title), summary:t(workspaceNotes.summary),
        notice:nothing,
        sections: [
          {id:"shared-workspace", label:t(workspaceNotes.workspace), body:html`
            <p>${inlineNotes(t(workspaceNotes.existing))}</p>
            <p>${t(workspaceNotes.roles)}</p>
            <p>${inlineNotes(t(workspaceNotes.lumen))}</p>
            <blockquote>${this.snippet(t(workspaceNotes.delegate))}</blockquote>
            ${workspacePicture("planning",t(workspaceNotes.planningAlt),2160,1340)}
            <p>${inlineNotes(t(workspaceNotes.continuePlanning))}</p>`},
          {id:"assign-issues", label:t(workspaceNotes.assign), body:html`
            <p>${t(workspaceNotes.responsibility)}</p>
            <blockquote>${this.snippet(t(workspaceNotes.assignPrompt))}</blockquote>
            ${workspacePicture("shared-board",t(workspaceNotes.boardAlt),1436,boardHeight)}
            <p>${inlineNotes(t(workspaceNotes.openIssue))}</p>
            ${noteList(t(workspaceNotes.assigned),t(workspaceNotes.linked))}
            <p>${inlineNotes(t(workspaceNotes.move))}</p>`},
          {id:"switch-conversation", label:t(workspaceNotes.switcher), body:html`
            <p>${inlineNotes(t(workspaceNotes.switching))}</p>
            ${workspacePicture("switcher",t(workspaceNotes.switcherAlt),1436,984)}`},
          {id:"calendar", label:t(workspaceNotes.calendar), body:html`
            <p>${inlineNotes(t(workspaceNotes.month))}</p>
            ${workspacePicture("calendar",t(workspaceNotes.calendarAlt),2200,1360)}
            <p>${inlineNotes(t(workspaceNotes.run))}</p>`},
          {id:"v0-38-0-improvements", label:t(workspaceNotes.improvements), body:html`
            ${noteList(t(workspaceNotes.conversations),t(workspaceNotes.browser),t(workspaceNotes.claude),t(workspaceNotes.newTasks),
              t(workspaceNotes.unread),t(workspaceNotes.spacing),t(workspaceNotes.settings))}
            <blockquote class="notice"><p>${inlineNotes(t(workspaceNotes.links))}</p></blockquote>`},
        ],
      },
      {
        ...previous, title:t(notes.title), summary:t(notes.summary),
        notice: html`<blockquote class="notice"><p>${inlineNotes(t(notes.labels))}</p></blockquote>
          <blockquote class="notice"><p>${inlineNotes(t(notes.backup))}</p></blockquote>`,
        sections: [
          {id:"media-preview", label:t(notes.preview), body:html`
            <p>${inlineNotes(t(notes.playback))}</p>
            ${noteList(t(notes.audio), t(notes.video))}
            <p>${inlineNotes(t(notes.download))}</p>`},
          {id:"board-stages", label:t(notes.stages), body:html`
            ${noteList(t(notes.nesting), t(notes.arrows), t(notes.spacing))}
            <p>${t(notes.demo)}</p>
            <blockquote>${this.snippet(t(notes.boardPrompt))}</blockquote>
            ${pictureFor(previous.version)("lumen-demo-workflow",t(notes.boardAlt),1864,1104)}
            <p>${inlineNotes(t(notes.checks))}</p>
            <p>${inlineNotes(t(notes.incoming))}</p>`},
          {id:"new-bot", label:t(notes.bots), body:html`
            <p>${t(notes.assignment)}</p>
            <blockquote>${this.snippet(t(notes.botPrompt))}</blockquote>
            <p>${t(notes.firstMessage)}</p>`},
          {id:"improvements", label:t(notes.improvements), body:html`
            ${noteList(t(notes.chromium), t(notes.update), t(notes.claude), t(notes.schedule), t(notes.external))}
            <h3>${t(notes.fixes)}</h3>
            ${noteList(t(notes.reopen), t(notes.earlier), t(notes.status), t(notes.avoid), t(notes.minimap),
              t(notes.escape), t(notes.hints), t(notes.fileHeaders), t(notes.prFiles), t(notes.notifications), t(notes.translations))}`},
          {id:"mcp", label:t(notes.compatibility), body:html`
            <p>${t(notes.mcpIntro)}</p>
            ${noteList(t(notes.connections), t(notes.scheduledPrompts))}`},
        ],
      },
      {
        version:"v0.36.0", title:"v0.36.0", summary:t(localeCopy.releaseSummary),
        notice: html`<p class="notice">${t(localeCopy.backupWarning)}</p>${this.docLink("updates")}`,
        sections: [
          {id:"board", label:t(localeCopy.listsAndBoxes), title:t(localeCopy.relationships), body:html`
            ${this.scene("board-review")}<p>${t(localeCopy.labelSections)}</p>`},
          {id:"across-boards", label:t(localeCopy.otherBoards), title:t(localeCopy.acrossBoards), body:html`
            <p>${t(localeCopy.crossBoardGuide)}</p>
            <div class="next">${this.anchor("features",this.copy.featureNames.workspace,"inline","#workspace")}${this.docLink("board")}</div>`},
        ],
      },
    ].map(release => ({...release, id:release.version.replaceAll(".", "-")}));
    const items = releases.flatMap(r => [{id:r.id, label:r.version}, ...r.sections]);
    const active = items.find(item => item.id === this.section) ?? items[0];
    const link = (id:string, label:string, style = "") => html`<a data-hint class=${style}
      href=${this.url("changelog")+"#"+id} aria-current=${active.id===id?"location":"false"}>${label}</a>`;
    const links = html`<nav class="chapters" aria-label=${nav.changelog}>
      ${releases.map(r => html`${link(r.id,r.version,"version")}
        <div class="subsections" role="group" aria-label=${r.version}>
          ${r.sections.map(s=>link(s.id,s.label))}
        </div>`)}
    </nav>`;
    return html`<div class="shell layout">${this.sidebar(nav.changelog,active.label,links)}
      <div class="releases">${releases.map(r => html`<article class="reading" aria-labelledby=${r.id}>
        <p class="eyebrow">${nav.changelog}</p>
        ${r===releases[0] ? html`<h1 data-section id=${r.id} tabindex="-1">${r.title}</h1>`
          : html`<h2 class="past-version" data-section id=${r.id} tabindex="-1">${r.title}</h2>`}
        <p class="lead">${inlineNotes(r.summary)}</p>
        <a data-hint class="inline" href=${repo+"/releases/tag/"+r.version}>${t(localeCopy.releaseLink)} ${icon("arrow-up-right")}</a>
        ${r.notice}
        ${r.sections.map(s => {
          const title = "title" in s ? s.title : s.label;
          return html`${r===releases[0] ? this.heading(s.id,title) : html`
            <h3 data-section tabindex="-1" id=${s.id}><a data-hint href=${this.url(this.path)+"#"+s.id}>${title}</a></h3>`}
            ${s.body}`;
        })}
      </article>`)}</div>
    </div>`;
  }

  private footer() {
    const { t } = this.copy;
    const view = t(localeCopy.viewOnGitHub);
    const project = (href: string, title: string, description: string) => html`
      <div class="footer-project">
        <a data-hint class="github" href=${href} target="_blank" rel="noopener"
          aria-label=${title+" · "+view} title=${view}>
          <img src=${assetRoot+"github.svg"} alt="" width="16" height="16">
          ${title} ${icon("arrow-up-right")}
        </a>
        <a data-hint href=${href+"/blob/main/LICENSE"} target="_blank" rel="noopener"
          aria-label=${"Apache 2.0 · "+title}>Apache 2.0</a>
        <p>${description}</p>
      </div>`;
    return html`<footer class="shell" id="footer" tabindex="-1">
      <div class="footer-links">
        ${project(repo, "Caffold", t(localeCopy.footerProductDescription))}
        ${project(websiteRepo, t(localeCopy.footerWebsite), t(localeCopy.footerWebsiteDescription))}
      </div>
      <button data-hint aria-haspopup="dialog" aria-controls="shortcut-help" @click=${this.toggleHelp}>${icon("keyboard")} ${t(localeCopy.shortcuts)} ${this.hints ? html`<kbd>?</kbd>` : nothing}</button>
    </footer>`;
  }

  protected render() {
    const [page, id] = this.path.split("/");
    const { t } = this.copy;
    let body;
    switch (page) {
      case "features": body = this.featurePage(); break;
      case "use-cases": body = id ? this.casePage(id) : this.caseIndex(); break;
      case "get-started": body = this.started(); break;
      case "docs": body = id ? this.documentPage(id) : this.docIndex(); break;
      case "changelog": body = this.release(); break;
      default: body = this.home();
    }
    return html`${this.header()}<main tabindex="-1" data-scroll=${t(localeCopy.page)}>${body}</main>
      ${this.footer()}
      ${this.narrow.matches ? this.panel("pages",t(localeCopy.pages),this.pages()) : nothing}
      ${this.options()}${this.imageViewer()}${this.shortcutHelp()}`;
  }
}

customElements.define("caffold-site", CaffoldSite);

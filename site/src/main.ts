import {context, entry, featureShots, instructions, outcome, sequences} from "./paths.js";
import {scenes, sceneNotes} from "./scenes.js";
import { LitElement, html, nothing } from "lit";
import { agents, content, languages, type Locale } from "./content.js";
import { manual } from "./docs.js";
import { installHints, resetKeys } from "./hints.js";
import { displayLanguages, isDisplayLocale, preferredDisplayLocale } from "./locales.js";
import { film } from "./media.js";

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
const repo = "https://github.com/panarch/caffold";
const icon = (name: string) => html`<svg aria-hidden="true" class="icon ${name}"><use href="#icon-${name}"></use></svg>`;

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
  private preview?: {id:string; compact:boolean; description:string};
  private zoomed = false;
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
    const [, lang, ...rest] = location.pathname.split("/");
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
    document.documentElement.lang = this.locale;
    loadTypeface(this.locale);
    document.querySelector(".action-hint-dialog")!.ariaLabel = this.copy.t("동작 힌트","Action Hints","تلميحات الإجراءات");
    document.documentElement.dir = this.locale === "ar" ? "rtl" : "ltr";
    const page = this.path.split("/")[0] as keyof typeof this.copy.nav;
    const title = this.docs.find(item => this.path === "docs/" + item.id)?.title ?? this.copy.nav[page];
    document.title = title ? title + " · Caffold" : "Caffold";
    this.querySelectorAll("dialog[open]").forEach(item => (item as HTMLDialogElement).close());
    this.requestUpdate();
  }

  private url(path = "", locale = this.locale) {
    return "/" + locale + "/" + (path ? path + "/" : "");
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
    if (active) active.scrollIntoView({block:"nearest"});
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

  private open(id: string, event: Event) {
    (event.currentTarget as HTMLElement).focus({preventScroll:true});
    resetKeys();
    const dialog = this.querySelector<HTMLDialogElement>("#" + id)!;
    dialog.showModal();
    if (id === "movie") {
      const video = dialog.querySelector("video")!;
      // Lock the applied theme for this viewing. Theme changes must not restart playback.
      this.movieFailed = false;
      this.requestUpdate();
      video.src = film.src(this.locale, this.palette === "dark" ? "dark" : "light");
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
    return html`<nav class="pages" aria-label=${t("페이지","Pages","الصفحات")}>
      ${Object.entries(nav).map(([key,label]) => html`
        <a data-hint href=${this.url(key)} aria-current=${this.path.split("/")[0] === key ? "page" : "false"}>${label}</a>`)}
    </nav>`;
  }

  private panel(id: string, title: string, body: unknown) {
    return html`<dialog id=${id} class="panel" aria-label=${title} data-scroll=${title}
      @click=${(e: MouseEvent) => { if (e.target === e.currentTarget) (e.target as HTMLDialogElement).close(); }}>
      <div class="panel-body">
        <div class="line"><strong>${title}</strong>${this.closeButton()}</div>
        ${body}
      </div>
    </dialog>`;
  }

  private toggleHelp(event?: Event) {
    const dialog = this.querySelector<HTMLDialogElement>("#shortcuts")!;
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
    return this.panel("shortcuts", t("키보드 단축키", "Keyboard shortcuts", "اختصارات لوحة المفاتيح"), html`
      <small>${this.hints ? t("입력란 밖에서 사용할 수 있습니다.", "Available outside text fields.", "تعمل خارج حقول الكتابة.") : t("단축키가 꺼져 있습니다. 사이트 설정에서 켜세요.", "Shortcuts are off. Enable them in Preferences.", "الاختصارات معطلة. فعّلها من التفضيلات.")}</small>
      <dl>
        ${row("F", t("동작 코드를 표시합니다. 코드를 입력하면 실행됩니다.", "Show action hints. Type a code to activate it.", "اعرض الإجراءات واكتب الرمز لتنفيذ الإجراء."))}
        ${row("Backspace", t("입력한 코드에서 마지막 글자 지우기", "Remove the last letter of a hint code", "حذف آخر حرف من الرمز"))}
        ${row("S", t("스크롤할 영역 선택 또는 다시 선택", "Select or reselect a scroll area", "اختيار منطقة التمرير أو تغييرها"))}
        ${row("?", t("이 도움말 열기·닫기", "Show or hide this help", "فتح هذه المساعدة أو إغلاقها"))}
        ${row("Esc", t("모드 종료 또는 창 닫기", "Exit the mode or close the dialog", "الخروج من الوضع أو إغلاق النافذة"))}
      </dl>
      <section>
        <h3>${t("영역을 선택한 뒤", "With a scroll area selected", "بعد اختيار منطقة التمرير")}</h3>
        <dl>
          ${row("J K", t("조금 아래로 / 위로", "Scroll down / up a little", "قليلا إلى أسفل / أعلى"))}
          ${row("D U", t("반 화면 아래로 / 위로", "Half a page down / up", "نصف صفحة إلى أسفل / أعلى"))}
          ${row("H L", t("가로로 긴 내용에서 왼쪽 / 오른쪽", "Left / right in wide content", "إلى اليسار / اليمين في المحتوى العريض"))}
          ${row("F", t("동작 힌트로 전환", "Switch to action hints", "التبديل إلى تلميحات الإجراءات"))}
        </dl>
      </section>`);
  }

  private options() {
    const { t } = this.copy;
    const modes: Record<Theme, string> = {
      system: t("시스템", "System", "النظام"), light: t("라이트", "Light", "فاتح"), dark: t("다크", "Dark", "داكن"),
    };
    return this.panel("options",t("사이트 설정","Preferences","التفضيلات"),html`
        <section>
          <h3>${t("언어", "Language", "اللغة")}</h3>
          <div class="segments language-grid">${languages.map(locale => html`
            <a data-hint lang=${locale} dir=${locale==="ar"?"rtl":"ltr"} aria-current=${this.locale === locale ? "true" : "false"}
              href=${this.url(this.path, locale) + location.hash}
              @click=${() => remember("language", locale)}>${displayLanguages[locale]}</a>`)}
          </div>
        </section>
        <section>
          <h3>${t("테마", "Theme", "السمة")}</h3>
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
          }}>${t("키보드 단축키", "Keyboard shortcuts", "اختصارات لوحة المفاتيح")}<span class="toggle"></span></button>
          <small>${t("F로 동작을 선택하세요. S로 스크롤할 영역을 선택합니다. 한 곳이면 바로 시작합니다.", "Use F for actions. S selects a scrolling area or starts immediately if only one can scroll.", "اضغط F للإجراءات وS لاختيار منطقة التمرير. يبدأ مباشرة إذا كانت هناك منطقة واحدة.")}</small>
          <small>${t("J/K 아래·위, D/U 반 화면, H/L 왼쪽·오른쪽. S로 다시 선택하고 F로 동작으로 바꾸거나 Esc로 종료하세요.", "J/K down/up, D/U half a page, H/L left/right. S reselects, F switches to actions, Esc exits.", "J وK للأسفل والأعلى، D وU لنصف صفحة، H وL لليسار واليمين. S لإعادة الاختيار وF للإجراءات وEsc للخروج.")}</small>
          <button data-hint class="help-link" aria-haspopup="dialog" aria-controls="shortcuts" @click=${this.toggleHelp}>
            ${t("단축키 보기", "View shortcuts", "عرض الاختصارات")} <kbd>?</kbd>
          </button>
        </section>`);
  }

  private closeButton(beforeClose?: (dialog: HTMLDialogElement) => Promise<void>) {
    return html`<button data-hint class="tool" aria-label=${this.copy.t("닫기", "Close", "إغلاق")}
      @click=${async (e: MouseEvent) => {
        const dialog = (e.currentTarget as HTMLElement).closest("dialog")!;
        if (beforeClose) await beforeClose(dialog);
        dialog.close();
      }}>${icon("x")}</button>`;
  }

  private header() {
    const { t, nav } = this.copy;
    return html`<header><div class="shell bar">
      <a data-hint class="brand" href=${this.url()}><img src="/assets/caffold.png" alt=""><span lang="en" dir="ltr">Caffold</span></a>
      ${this.narrow.matches ? nothing : this.pages()}
      <div class="actions">
        <button data-hint class="preferences" aria-label=${t("언어, 테마 및 단축키","Language, theme and keyboard","اللغة والسمة ولوحة المفاتيح")} @click=${(e: Event) => this.open("options",e)}>
          ${icon("globe")} ${this.narrow.matches ? nothing : html`${displayLanguages[this.locale]} ${icon("chevron-down")}`}
        </button>
        <button data-hint class="tool theme" aria-label=${t("테마 전환","Switch theme","تبديل السمة")}
          @click=${() => {
            this.theme = this.palette === "light" ? "dark" : "light";
            remember("theme", this.theme);
            this.applyTheme();
          }}>${icon(this.palette === "light" ? "sun" : "moon")}</button>
        ${this.narrow.matches ? html`<button data-hint class="page-button" aria-haspopup="dialog"
            @click=${(e: Event) => this.open("pages",e)}>
          ${nav[this.path.split("/")[0] as keyof typeof nav]} ${icon("menu")}</button>` : nothing}
      </div>
    </div></header>`;
  }

  private home() {
    const { t, nav } = this.copy;
    const play = t("Caffold 소개 영상 재생", "Play the Caffold introduction", "تشغيل فيديو التعريف بـ Caffold");
    const fullscreen = this.movieExpanded
      ? t("전체화면 종료", "Exit fullscreen", "الخروج من ملء الشاشة")
      : t("전체화면", "Enter fullscreen", "ملء الشاشة");
    return html`<div class="shell home">
      <div class="home-hero">
        <section class="intro">
          <a data-hint class="release" href=${this.url("changelog")}><bdi>v0.36.0</bdi>
            ${t("보드에 리스트와 박스 추가", "Lists and boxes on the board", "قوائم ومربعات جديدة للوحة")} ${icon("chevron-right")}</a>
          <h1>${t("여러 작업을 맡기고,", "Delegate the work.", "وزّع المهام،")} <span>${t("다음 결정은 한곳에서.", "Decide in one place.", "واتخذ قراراتك في مكان واحد.")}</span></h1>
          <p><span class="host-intro">${t("내 Mac이나 Linux에서 쓰던 에이전트로 시작하세요.", "Run your coding agents on your own Mac or Linux machine.", "شغّل وكلاء البرمجة على جهاز Mac أو Linux الخاص بك.")}</span>
          ${t("원하는 결과를 이야기하세요. 봇이 일을 나누고 에이전트가 시안을 준비합니다.", "Describe what you want. A bot can split up the work and have agents prepare options.", "صف هدفك. يمكن للبوت تقسيم العمل وتكليف الوكلاء بإعداد الخيارات.")}</p>
          <div class="buttons">
            ${this.anchor("get-started", nav["get-started"], "primary")}
            ${this.anchor("features", t("기능 둘러보기", "Explore features", "استكشف الميزات"), "secondary", "#workspace")}
          </div>
        </section>
        <button data-hint id="play" class="poster" aria-label=${play} ?data-played=${this.moviePlayed}
          @click=${(e: Event) => this.open("movie",e)}>
          <img class="board-shot" src=${this.asset(this.shot("board-review"))} alt="" fetchpriority="high">
          <span class="play-icon" aria-hidden="true">${icon("play")}</span>
        </button>
        <div class="caption">
          <span>${t("Caffold PM의 프로젝트 보드", "Caffold PM’s project board", "لوحة مشروع Caffold PM")}</span>
          ${this.anchor("features", t("작업 공간 살펴보기", "Explore Workspace", "استكشف مساحة العمل"), "inline", "#workspace")}
        </div>
      </div>
      ${this.sectionLinks("home")}
      <section data-section tabindex="-1" id="workspace" class="spotlight">
        <div><p class="eyebrow">${this.copy.featureNames.workspace}</p>
          <h2>${t("봇이 정리한 일을 한눈에", "See how your bot organizes the work", "نظرة سريعة على المهام التي نظّمها البوت")}</h2>
          <p>${t("홈페이지 개편을 맡은 PM 봇이 시안 선택과 재생 검사를 나눴습니다. 두 안이 도착하면 담당 작업에서 마음에 드는 쪽을 선택합니다.", "The PM bot separates the design decision from the playback check. When both layouts arrive, choose one in the linked task.", "فصل بوت إدارة المشروع اختيار التصميم عن اختبار التشغيل. اختر أحد التصميمين في المهمة المرتبطة.")}</p>
          ${this.anchor("use-cases/pm", t("PM 봇 활용 사례", "See the PM bot workflow", "جرّب دور مدير المشروع"), "inline")}
        </div>
        ${this.scene("bot-delegate")}
      </section>
      <section data-section tabindex="-1" id="anywhere" class="spotlight mobile-feature">
        <div><p class="eyebrow">${this.copy.featureNames.anywhere}</p>
          <h2>${t("책상을 떠나도 같은 Task", "Pick up on your phone", "تابع المهمة على هاتفك")}</h2>
          <p>${t("호스트를 켜 두고 비공개 주소로 접속하세요. 바뀐 파일을 폰에서 읽고 같은 대화에 다음 요청을 보낼 수 있습니다.", "Keep your host awake and connect over its private address. Read the diff and send a follow-up in the same conversation.", "أبق المضيف مستيقظا واتصل بعنوانه الخاص. راجع الفروق وأرسل توجيها في المحادثة نفسها.")}</p>
          ${this.anchor("use-cases/mobile", t("기기를 바꿔 검토하기", "Review across devices", "المراجعة على الهاتف"), "inline")}
        </div>
        ${this.devices()}
      </section>
      <section data-section tabindex="-1" id="agents" class="spotlight">
        <div><p class="eyebrow">${this.copy.featureNames.agents}</p>
          <h2>${t("작업마다 어울리는 에이전트로", "Pick an agent for each Task", "اختر وكيلا لكل مهمة")}</h2>
          <div class="agent-list">${agents.map(a=>html`<bdi>${a}</bdi>`)}</div>
          <p>${t("모델을 바꿔도 파일을 열고 변경을 검토하는 곳은 같습니다.", "Choose a different model and keep the same file and review tools.", "اختر نموذجا مختلفا واستخدم أدوات الملفات والمراجعة نفسها.")}</p>
          <div class="links">${this.anchor("features",this.copy.featureNames.agents,"inline","#agents")}
            ${this.anchor("features",this.copy.featureNames.development,"inline","#development")}</div>
        </div>
        ${this.scene("agents")}
      </section>
      <section data-section tabindex="-1" id="next" class="agents">
        <h2>${t("다음에는 무엇을 맡길까요?", "What will you delegate next?", "ما الذي ستفوّضه تاليا؟")}</h2>
        <div class="links">${this.copy.cases.slice(3).map(story=>this.anchor("use-cases/"+story.id,story.title,"inline"))}</div>
        <p>${t("Mac이나 Linux 호스트와 에이전트 CLI 하나면 시작할 수 있습니다.", "Start with a Mac or Linux host and one supported agent CLI.", "ابدأ بجهاز Mac أو Linux وأداة وكيل واحدة مدعومة.")}</p>
        <div class="buttons">${this.anchor("get-started", nav["get-started"], "primary")}${this.anchor("use-cases", nav["use-cases"], "secondary")}</div>
      </section>
    </div>
    <dialog class="player" id="movie" aria-label=${play} ?data-expanded=${this.movieExpanded}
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
        <strong>${t("Caffold 소개 영상", "Introducing Caffold", "فيديو التعريف بـ Caffold")}</strong>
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
            if (this.moviePlayed) return;
            this.moviePlayed = true;
            this.requestUpdate();
          }}
          @error=${(e: Event) => {
            if (!(e.currentTarget as HTMLVideoElement).hasAttribute("src")) return;
            this.movieFailed = true;
            this.requestUpdate();
          }}></video>
        ${this.movieFailed ? html`<p role="alert">${t("영상을 불러오지 못했습니다. 창을 닫고 다시 재생해 주세요.", "Video unavailable. Close the player and try again.", "تعذر تحميل الفيديو. أغلق المشغّل وحاول مجددا.")}</p>` : nothing}</div>
    </dialog>`;
  }

  private shot(id:string) {
    const key=id+(this.palette==="dark"?"-dark":"");
    return this.locale==="en" ? key : this.locale+"/"+key;
  }

  private asset(id:string) { return "/assets/scenes/"+id+".webp"; }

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
    const {t}=this.copy;
    const note=sceneNotes(this.locale)[id];
    const full=this.shot(id);
    const useSmall=responsive && this.compact.matches && sizes[full+"-compact"];
    const shot=useSmall?full+"-compact":full;
    const [width,height]=sizes[shot];
    const src=this.asset(shot);
    const description=scenes(this.locale)[id];
    return html`<figure class="scene" data-scene=${id}>
      <button class="scene-open" data-hint aria-haspopup="dialog" aria-controls="preview"
        aria-label=${t("이미지 크게 보기","View larger image","عرض الصورة بحجم أكبر")+" · "+description}
        @click=${(event:Event)=>{
          this.preview={id,compact:!!useSmall,description};
          this.zoomed=false;
          this.requestUpdate();
          this.open("preview",event);
        }}>
        ${id.startsWith("phone-")?this.phoneStatus():nothing}
        <img loading="lazy" width=${width} height=${height} style=${"aspect-ratio:"+width+"/"+height} alt=${description} src=${src}>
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
    const name=t("제품 화면","Product screenshot","لقطة التطبيق");
    const zoom=this.zoomed?t("화면에 맞추기","Fit to screen","ملاءمة الشاشة"):t("원본 크기","Actual size","الحجم الأصلي");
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
        ${current?html`<img src=${this.asset(this.shot(current.id)+(current.compact?"-compact":""))}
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
      ${chat?html`<small class="sample">${t("홈페이지 레이아웃에 보낸 재검사 요청이 두 기기에 함께 보입니다.","Both devices show the same request in Homepage layout.","يظهر طلب الفحص نفسه في تخطيط الصفحة الرئيسية على الجهازين.")}</small>`:nothing}
    </div>`;
  }

  private versions() {
    const {t}=this.copy;
    const versions=["0.155.1","2.1.259","1.0.98","1.5.23",t("별도 하한 없음","No listed minimum","غير محدد"),"1.4.28"];
    const settings=t("설정","Settings","الإعدادات");
    const checks=["codex","claude","grok","agy","copilot login",
      t("CLI와 데몬 모두 1.x","CLI and daemon on 1.x","الأداة والخادم بإصدار 1.x")];
    return html`<table class="cli"><thead><tr><th>${t("에이전트","Agent","الوكيل")}</th><th>${t("최소 버전","Minimum","الحد الأدنى")}</th><th>${t("호스트에서 확인","On the host","على المضيف")}</th></tr></thead>
      <tbody>${agents.map((a,i)=>html`<tr>
        <th scope="row"><bdi>${a}</bdi></th><td><bdi>${versions[i]}</bdi></td>
        <td><bdi>${checks[i]}</bdi><small>${settings} ${this.locale==="ar"?"←":"→"} <bdi>${a==="Claude Code"?"Claude":a}</bdi></small></td>
      </tr>`)}</tbody></table>`;
  }

  private rail(page: "features" | "use-cases" | "docs") {
    const { nav, t, features, cases: stories } = this.copy;
    const isDocs = page === "docs";
    const selected = this.path.split("/")[1] ?? (isDocs ? "bots" : "pm");
    const term = this.filter.toLowerCase().trim();
    const matches = (text:string) => text.toLowerCase().includes(term);
    const filtered = this.docs.flatMap(doc => {
      if (!term || matches(doc.group) || matches(doc.title)) return [{...doc, hash:""}];
      const hit = doc.sections.find(s => [s.title, s.body, s.prompt ?? "",
        ...(s.details ?? []), ...(s.steps ?? []), ...(s.commands ?? [])].some(matches));
      return hit ? [{...doc, hash:"#"+hit.id}] : [];
    });
    const current = page === "features" ? (features.find(f=>f.id === this.section) ?? features[0]).name :
      isDocs ? (this.docs.find(doc=>doc.id === selected) ?? this.docs[0]).title :
        (stories.find(story=>story.id === selected) ?? stories[0]).title;
    return this.sidebar(nav[page], current, html`
      ${isDocs ? html`
        <label class="search-field">${icon("search")}
          <input data-hint type="search" aria-label=${t("문서 검색","Search docs","بحث في الوثائق")}
            placeholder=${t("문서 검색","Search docs","بحث في الوثائق")} .value=${this.filter}
            @input=${(e: InputEvent) => {
              this.filter = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}>
        </label>
        ${!filtered.length ? html`<p role="status">${t("일치하는 문서가 없습니다.", "No matching documents.", "لا توجد نتائج.")}</p>` : nothing}
        <nav class="files">${filtered.map((doc, index) => html`
          ${filtered[index-1]?.group !== doc.group ? html`<h3>${icon("folder-open")} ${doc.group}</h3>` : nothing}
          <a data-hint href=${this.url("docs/"+doc.id)+doc.hash} aria-current=${doc.id === selected ? "page" : "false"}>
            ${icon("file-text")} ${doc.title}</a>`)}</nav>
      ` : page === "features" ? features.map(item => html`
        <a data-hint href=${this.url(page)+"#"+item.id} aria-current=${(location.hash.slice(1) || "workspace") === item.id ? "page" : "false"}>
          ${icon(item.icon)} ${item.name}</a>`)
        : stories.map((story,i) => html`<a data-hint href=${this.url("use-cases/"+story.id)}
            aria-current=${selected === story.id ? "page" : "false"}>${icon(story.icon)}<span>${context(this.locale).labels[i]}</span></a>`)}
    `);
  }

  private sidebar(title: string, current: string, body: unknown) {
    if (this.narrow.matches) {
      return html`<button data-hint class="section-button" aria-haspopup="dialog"
          @click=${(e: Event) => this.open("sections",e)}>
          ${icon("panel-left")} <span>${current}</span> ${icon("chevron-down")}
        </button>
        ${this.panel("sections", title, html`<div class="rail">${body}</div>`)}`;
    }
    return html`<aside data-scroll=${title} aria-label=${title}>
      <h2>${title}</h2>${body}
    </aside>`;
  }

  private sectionLinks(page: "get-started" | "changelog" | "home") {
    const {nav,t} = this.copy;
    const items = page === "get-started" ? [
      ["install", t("설치","Installation","التثبيت")],
      ["connect", t("에이전트 연결","Connect an agent","ربط وكيل")],
      ["first-task", t("첫 요청","First request","الطلب الأول")],
      ["evidence", t("근거 확인","Verify the source","التحقق من المصدر")],
      ["optional", t("선택 실습","Optional exercise","تدريب اختياري")],
    ] : page === "changelog" ? [
      ["v0-36-0","v0.36.0"],
      ["board",t("리스트와 박스","Lists and boxes","القوائم والمربعات")],
      ["across-boards",t("다른 보드 확인","Other boards","اللوحات الأخرى")],
    ] : [
      ["workspace",this.copy.featureNames.workspace],["anywhere",this.copy.featureNames.anywhere],["agents",this.copy.featureNames.agents],
      ["next",t("다음 단계","Next steps","الخطوات التالية")],
    ];
    const active = items.find(([id])=>id === this.section) ?? items[0];
    const home = page === "home";
    const title = home ? t("둘러보기","Explore","استكشف") : nav[page];
    const links = page==="changelog" ? html`<nav class="chapters" aria-label=${title}>
      <a data-hint class="version" href=${this.url(page)+"#"+items[0][0]} aria-current=${active===items[0]?"location":"false"}>v0.36.0</a>
      <div class="subsections" role="group" aria-label="v0.36.0">${items.slice(1).map(([id,label])=>html`<a data-hint href=${this.url(page)+"#"+id} aria-current=${active[0]===id?"location":"false"}>${label}</a>`)}</div>
    </nav>` : html`<nav class=${home ? "home-index" : "chapters"} aria-label=${title}>
      ${items.map(([id,label],index)=>html`<a data-hint href=${this.url(this.path)+"#"+id}
        aria-current=${id === active[0] ? "location" : "false"}>
        ${page === "get-started" ? html`<bdi>0${index+1}</bdi>` : nothing}${label}</a>`)}
    </nav>`;
    return home ? links : this.sidebar(title,active[1],links);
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

  private featurePage() {
    const {features, cases: stories, nav, t} = this.copy;
    const current = features.find(f => "#"+f.id === location.hash) ?? features[0];
    const story = stories.find(item => item.id === current.use)!;
    const shots=featureShots[current.id];
    const {prompts} = this.copy;
    const pm = stories.find(item=>item.id==="pm")!;
    const introduction:Record<string,[string,string]> = {
      workspace:[pm.to, prompts.organize], bots:[prompts.bot, prompts.role],
      automation:[story.to, story.prompt], development:[pm.to, context(this.locale).setup.parallel],
    };
    const opening = introduction[current.id];
    const followups:Record<string, [string,string][]> = {
      workspace:[[pm.to,prompts.order]],
      bots:[[pm.to,pm.prompt],[pm.to,prompts.brief],[story.to,story.prompt]],
      anywhere:[[story.to,story.prompt]],
      agents:[[prompts.agent,prompts.trees]],
    };
    const more:Record<string,string[]>={workspace:["notes"],bots:["subscriptions","notes"],anywhere:["input"],agents:["tasks"],development:["development"],automation:["devices","subscriptions"]};
    return html`<div class="shell layout">
      ${this.rail("features")}
      <article class="feature" id=${current.id} tabindex="-1">
        <p class="eyebrow">${current.name}</p>
        <h1>${current.title}</h1>
        <p class="lead">${current.intro}</p>
        ${opening ? this.ask(...opening) : nothing}
        ${current.id==="anywhere" ? this.devices() : this.scene(shots[0])}
        ${current.id==="agents"?html`<div class="agent-list">${agents.map(a=>html`<bdi>${a}</bdi>`)}</div>`:nothing}
        ${current.points.map((point,i)=>html`<p>${point}</p>
          ${followups[current.id]?.[i] ? this.ask(...followups[current.id][i]) : nothing}
          ${current.id==="automation" && i===2 ? this.ask(story.to,prompts.sample) : nothing}
          ${current.id==="anywhere" ? (i===0?this.devices(true):this.scene(shots[i+3])) :
            current.id==="workspace" ? (i===1?nothing:this.scene(shots[i===0?1:2])) : this.scene(shots[i+1])}`)}
        <div class="next">${this.anchor("use-cases/"+story.id, "0"+(stories.indexOf(story)+1)+" · "+story.title, "primary")}
          <div class="links">${[current.doc,...more[current.id]].map(doc=>this.docLink(doc))}</div></div>
        <h2>${t("다른 기능", "More features", "ميزات أخرى")}</h2>
        <div class="overview">${features.filter(item => item !== current).map(item => html`
          <a data-hint href=${this.url("features")+"#"+item.id}>
            ${icon(item.icon)}<span><b>${item.name}</b>${item.title}</span>${icon("chevron-right")}
          </a>`)}</div>
        ${this.anchor("use-cases",nav["use-cases"],"inline")}
      </article>
    </div>`;
  }

  private ask(recipient:string, text:string) {
    return html`<div class="request"><strong>${recipient}</strong>${this.snippet(text)}</div>`;
  }

  private snippet(text: string, command?: "macOS"|"Linux") {
    const {t} = this.copy;
    const copy = t("복사", "Copy", "نسخ");
    async function write(event: MouseEvent) {
      const btn = event.currentTarget as HTMLButtonElement;
      const status = btn.querySelector("span")!;
      clearTimeout(Number(btn.dataset.timer));
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = t("복사됨", "Copied", "تم النسخ");
      } catch {
        const selection = window.getSelection();
        selection?.selectAllChildren(btn.previousElementSibling!);
        status.textContent = t("직접 복사", "Copy manually", "انسخ يدويا");
      }
      btn.dataset.timer=String(setTimeout(() => { status.textContent = ""; }, 1800));
    }
    return html`<div class="snippet">
      ${command ? html`<code dir="ltr" data-scroll=${t("{os} 설치 명령","{os} install command","أمر تثبيت {os}").replace("{os}",command)}>${text}</code>` : html`<p>${text}</p>`}
      <button data-hint aria-label=${copy} title=${copy} @click=${write}>${icon("copy")}<span role="status"></span></button>
    </div>`;
  }

  private casePage(id: string) {
    const {cases: stories, nav, t} = this.copy;
    const story = stories.find(item => item.id === id) ?? stories[0];
    const pm = stories.find(item => item.id==="pm")!;
    const {prompts} = this.copy;
    const key=story.id, tips=instructions(this.locale), guide=context(this.locale);
    const step=(index:number)=>html`<div data-step=${index+1} class=${key==="parallel"&&index===1?"pair":""}>
      ${sequences[key][index].map(name=>this.scene(name))}</div>`;
    return html`<div class="shell layout">
      ${this.rail("use-cases")}
      <article class="reading">
        <p class="eyebrow">${nav["use-cases"]} · 0${stories.indexOf(story)+1}</p>
        <h1>${story.title}</h1>
        <p class="lead">${story.lead}</p>
        ${this.scene(entry[key])}

        ${key==="parallel" ? html`${this.ask(pm.to,guide.setup.parallel)}<p>${t("이 예시에서는 변경이 없는 기본 브랜치에서 시작합니다. 각 카드의 ‘연결된 작업’을 열어 담당자에게 범위를 알려 줍니다. 두 작업의 위치가 같으면 수정 전에 멈추세요.", "Start on a clean default branch. Open “Linked task” on each card to give each agent its scope. If both paths match, stop before editing.", "ابدأ من الفرع الافتراضي النظيف. افتح «المهمة المرتبطة» في كل بطاقة. إذا تطابق المساران توقّف قبل التعديل.")}</p>`
          : html`<p>${guide.setup[key]}</p>`}
        ${key==="pm" ? this.anchor("docs/bots",this.docs.find(d=>d.id==="bots")!.sections[0].title,"inline","#role") : nothing}
        ${key==="mobile"?html`<p>${tips.mobile}</p>${step(0)}<p>${tips.definition}</p><div class="pair">${this.scene("phone-menu")}${this.scene("phone-definition")}</div>`:nothing}
        ${this.heading("request", story.to)}
        ${this.snippet(story.prompt)}
        ${key==="pm"?html`${this.scene("bot-delegate")}<p>${t("PM의 답에서 ‘모바일 시안 선택’을 누르면 이슈가 열립니다. 설명 위의 ‘홈페이지 레이아웃’이 두 안을 준비한 작업입니다.", "Open “Choose a mobile layout” in the PM’s reply. Above the description, “Homepage layout” leads to the task with both options.", "افتح «اختيار تصميم الهاتف» في رد المدير. يقودك «تخطيط الصفحة الرئيسية» فوق الوصف إلى المهمة التي تضم الخيارين.")}</p>${step(0)}`:key==="weekly"?html`<p>${tips.weekly}</p>${step(0)}${this.scene("automation")}`:
          key==="gathering"?html`<p>${tips.gathering}</p>${step(0)}`:
          key==="mobile"?html`<div data-step="2">${this.scene("phone-request")}</div>`:nothing}
        ${story.reply ? html`
          ${this.heading("follow-up", t("다음 대화", "Follow up", "المتابعة"))}
          <p>${story.step}</p>
          ${this.ask(key==="gathering"?prompts.shopping:key==="parallel"?prompts.translation:prompts.task, story.reply)}
          ${key==="parallel"?step(0):step(1)}` : nothing}
        ${this.heading("verify", t("어떻게 됐을까요?", "What happened next?", "ماذا حدث بعد ذلك؟"))}
        <p>${story.result}</p>
        ${key==="pm" ? html`${this.scene("subscriptions")}${step(2)}<div class="links">${this.docLink("bots")}${this.docLink("board")}</div>`:
          key==="parallel"?html`${this.ask(prompts.agent,prompts.branch)}<p>${tips.parallel}</p><div class="pair">${this.scene("branch-homepage")}${this.scene("branch-translation-de")}</div><p>${tips.diff}</p>${step(1)}`:
          key==="weekly"?html`<p>${tips.sample}</p>${this.ask(story.to,prompts.sample)}${step(1)}`:nothing}
        ${key==="gathering"?this.ask(story.to,t("인원하고 목록은 맞아. 이제 샌드위치 사는 일만 남겨 줘.", "The count and list look right. Leave only buying the sandwiches open.", "العدد والقائمة صحيحان. اترك شراء الشطائر فقط.")):nothing}
        ${key==="gathering" || key==="weekly"?html`<p>${guide.finish[key]}</p>`:nothing}
        ${key==="mobile"?html`${this.scene("desktop-result")}<div class="links">${this.anchor("docs/development",t("코드 정의 찾기","Look up a definition","معرفة التعريف"),"inline","#symbols")}${this.anchor("docs/agents",t("브라우저 준비","Browser setup","تجهيز المتصفح"),"inline","#browser")}</div>`:nothing}
        ${key==="parallel" || key==="mobile" ? this.ask(pm.to,guide.finish[key]) : nothing}
        ${this.scene(outcome[key])}
        ${key==="weekly"?this.ask(story.to,tips.reschedule):nothing}
        <div class="next">${this.anchor("get-started", t("첫 Task 시작하기", "Start your first Task", "ابدأ مهمتك الأولى"), "primary")}${this.docLink(story.doc)}</div>
        <h2>${t("다른 활용 사례","More use cases","حالات استخدام أخرى")}</h2>
        <div class="overview">${stories.filter(item => item !== story).map(item => html`
          <a data-hint href=${this.url("use-cases/"+item.id)}>${icon(item.icon)}<span>${item.title}</span>${icon("chevron-right")}</a>`)}</div>
      </article>
    </div>`;
  }

  private started() {
    const {t, nav} = this.copy;
    return html`<div class="shell layout guide">${this.sectionLinks("get-started")}<article class="reading">
      <p class="eyebrow">${nav["get-started"]}</p>
      <h1>${t("내 컴퓨터에서 첫 Task 열기", "Open your first Task", "افتح مهمتك الأولى")}</h1>
      <p class="lead">${t("첫 작업부터 에이전트에게 프로젝트에 대해 질문하거나 파일 수정을 맡길 수 있습니다. 여기서는 프로젝트 실행 방법을 묻고 답변의 근거를 확인합니다.", "You can ask a question or request a file edit in your first Task. This example shows how to find the project’s startup command and check where it comes from.", "يمكنك طرح سؤال أو طلب تعديل ملف من المهمة الأولى. في هذا المثال نسأل عن أمر تشغيل المشروع ونتحقق من مصدره.")}</p>
      ${this.anchor("get-started", t("설치를 마쳤다면 첫 요청으로", "Already set up? Skip to your first prompt", "انتقل إلى الطلب الأول"), "inline", "#first-task")}
      ${this.heading("install",t("호스트에 설치하기","Install on the host","التثبيت على المضيف"))}
      <p>${t("저장소와 에이전트가 있는 컴퓨터에 설치하세요. 기본 주소는 http://127.0.0.1:5178입니다. 개인용으로만 사용하고 공개 인터넷에 노출하지 마세요.", "Install on the computer with your agents and repositories. The default address is http://127.0.0.1:5178. Keep this personal workspace off the public internet.", "ثبّت على الجهاز الذي يحتوي على الوكلاء والمستودعات. العنوان الافتراضي هو http://127.0.0.1:5178. أبق مساحة العمل الشخصية بعيدة عن الإنترنت العام.")}</p>
      <h3>macOS · Apple silicon · macOS 14+ · Homebrew</h3>
      ${this.snippet("brew install --cask panarch/tap/caffold","macOS")}
      <p>${t("응용 프로그램에서 Caffold Server를 실행하고 메뉴 막대에서 Open Caffold를 선택하세요.", "Launch Caffold Server from Applications and select Open Caffold in the menu bar.", "شغّل Caffold Server من التطبيقات واختر Open Caffold في شريط القوائم.")}</p>
      <h3 dir="ltr">Linux · x86_64 / aarch64 · glibc 2.28+ · systemd</h3>
      ${this.snippet("curl -fsSL https://caffold.dev/install.sh | sh","Linux")}
      <p>${t("사용할 계정으로 실행한 뒤 설치기가 표시한 주소를 여세요. Tailscale이 있다면 Serve 활성화도 시도합니다.", "Run as the intended user and open the address shown. The installer also tries to enable Serve if Tailscale is installed.", "نفذ الأمر بحساب المستخدم المطلوب وافتح العنوان الظاهر. يحاول المثبت أيضا تفعيل Serve إذا توفر Tailscale.")}</p>
      ${this.docLink("devices")}
      ${this.heading("connect",t("에이전트 하나 연결하기","Connect one agent","ربط وكيل واحد"))}
      <div class="agent-list">${agents.map(a=>html`<bdi>${a}</bdi>`)}</div>
      <p>${t("호스트에서 지원 CLI 하나를 설치하고 로그인하세요. 설정에서 계정과 경로를 확인하고 새 작업에서 모델을 선택하세요.", "Install one supported CLI and sign in on the host. Check its account and path in Settings, then choose a model in New Task.", "ثبّت أداة مدعومة وسجل دخولك على المضيف. تحقق من الحساب والمسار في الإعدادات واختر نموذجا في مهمة جديدة.")}</p>
      ${this.docLink("agents")}
      ${this.scene("agents")}
      ${this.heading("first-task",t("첫 요청 보내기", "Send your first request", "إرسال طلبك الأول"))}
      <p>${t("작업 목록의 ☰ 메뉴에서 새 작업을 선택하세요. 입력창 위에서 프로젝트 폴더와 모델을 선택하고 승인 방식을 확인합니다. 원하는 작업을 입력하거나 아래 예문을 사용하세요. 권한 요청이 표시되면 대상과 범위를 확인하세요.", "Open ☰ in the Task list and select New Task. Select the project folder and model above the prompt, then check the approval mode. Describe the work you want or use the example below. Review the scope of any permission request.", "افتح قائمة ☰ في قائمة المهام واختر مهمة جديدة. حدّد مجلد المشروع والنموذج فوق حقل الإدخال وراجع وضع الموافقة. اكتب طلبك أو استخدم المثال أدناه. راجع نطاق أي إذن يُطلب منك.")}</p>
      ${this.scene("task-menu")}
      ${this.ask(this.copy.prompts.agent, this.copy.prompts.first)}
      ${this.scene("task-new")}
      ${this.heading("evidence", t("근거 파일 확인하기", "Verify the source", "تحقق من المصدر"))}
      ${this.scene("first-result")}
      <p>${t("작업 트리 → 파일에서 에이전트가 답변에 제시한 파일을 열어 보세요. Git 저장소가 아닌 폴더에서는 Review를 사용합니다. 파일 위치가 빠져 있다면 같은 대화에서 경로와 줄 번호를 요청하세요.", "Open the file cited in the answer under Working Tree → Files. For folders outside Git, use Review. If the answer omits the location, ask for the path and line number in the same conversation.", "افتح الملف المذكور في الإجابة من شجرة العمل ثم الملفات. استخدم Review للمجلدات خارج Git. إذا لم يظهر موقع الملف في الإجابة، فاطلب المسار ورقم السطر في المحادثة نفسها.")}</p>
      <p>${t("이 예시에서는 package.json 5행에 dev 스크립트가 vite로 지정되어 있습니다. npm run dev를 실행하면 Vite 개발 서버가 시작됩니다.", "Here, line 5 of package.json sets dev to vite. That’s why npm run dev starts the development server.", "في السطر 5 من package.json يرتبط dev بالأمر vite. لذا يشغّل npm run dev خادم التطوير.")}</p>
      ${this.scene("source-package")}
      ${this.docLink("worktrees")}
      ${this.heading("optional",t("선택 실습 · 한 파일 수정하기", "Optional · edit one file", "اختياري · تعديل ملف واحد"))}
      <p>${t("실행 방법을 문서에 남기고 싶다면 에이전트에게 README 수정을 맡겨 보세요. 이 예시에서는 README.md가 커밋되어 있고 다른 변경 사항이 없는 실습 저장소를 사용합니다. 작업 트리에서 추가된 내용을 확인할 수 있습니다.", "To document the command, ask the agent to update the README. This example uses a practice repository with README.md committed and a clean working tree. Open Working Tree to review the changes.", "لتوثيق الأمر، اطلب من الوكيل تحديث README. نستخدم في المثال مستودعًا للتجربة فيه ملف README.md مسجّل وشجرة عمل نظيفة. راجع التغييرات في شجرة العمل.")}</p>
      ${this.ask(this.copy.prompts.agent, t("README.md의 ‘로컬 개발’ 항목에 실행 명령을 추가하고 커밋 전에 변경 내용을 보여 줘.", "Add the startup command under Local development in README.md and show me the diff before committing.", "أضف أمر التشغيل إلى قسم التطوير المحلي في README.md واعرض عليّ التغييرات قبل تسجيلها."))}
      ${this.scene("diff-readme")}
      <div class="next">${this.anchor("docs/bots",t("문서에서 봇 위임 살펴보기","Read about delegation","اقرأ عن التفويض"),"primary")}${this.docLink("board")}</div>
    </article></div>`;
  }

  private documentPage(id: string) {
    const {t, nav} = this.copy;
    const doc = this.docs.find(item => item.id === id) ?? this.docs[0];
    const prev = this.docs[this.docs.indexOf(doc)-1];
    const next = this.docs[this.docs.indexOf(doc)+1];
    const related:Record<string,string>={schedules:"weekly",notes:"gathering",devices:"mobile",worktrees:"parallel",development:"mobile",agents:"parallel",input:"mobile",tasks:"parallel"};
    const example=this.copy.cases.find(s=>s.id===(related[doc.id]??"pm"))!;
    return html`<div class="shell layout manual">
      ${this.rail("docs")}
      <article class="reading">
        <p class="crumb">${nav.docs} ${icon("chevron-right")} ${doc.group}</p>
        <h1>${doc.title}</h1>
        <nav class=${doc.id==="troubleshooting"?"toc symptoms":"toc"}>${doc.sections.map(section => html`<a data-hint aria-current=${section.id === this.section ? "location" : "false"} href=${this.url(this.path)+"#"+section.id}>${section.title}</a>`)}</nav>
        ${doc.sections.map(section => html`
          ${this.heading(section.id, section.title)}
          <p>${section.body}</p>
          ${section.steps ? html`<ol>${section.steps.map(step=>html`<li>${step}</li>`)}</ol>` : nothing}
          ${section.details?.map(text=>html`<p>${text}</p>`)}
          ${section.commands?.map(command=>html`<code class="manual-command" dir="ltr">${command}</code>`)}
          ${doc.id==="host"&&section.id==="install"?this.anchor("get-started",nav["get-started"],"inline","#install"):nothing}
          ${doc.id==="devices"&&section.id==="connect"?this.devices(true):nothing}
          ${section.id === "cli" ? this.versions() : nothing}
          ${section.id === "backup" ? html`<code dir="ltr">macOS · ~/Library/Application Support/Caffold/data<br>Linux · ~/.caffold</code>` : nothing}
          ${section.prompt && section.id!=="close" ? this.ask(section.recipient ?? this.copy.prompts.bot, section.prompt) : nothing}
          ${"image" in section && section.image ? this.scene(section.image) : nothing}
          ${section.related ? html`<div class="links">${section.related.map(link=>this.docLink(link))}</div>` : nothing}
          ${doc.id==="troubleshooting" && section.id==="report" ? html`<a data-hint class="inline" href=${repo+"/issues"}>GitHub Issues ${icon("arrow-up-right")}</a>` : nothing}
          ${doc.id==="tasks" && section.id==="start" ? this.anchor("get-started",nav["get-started"],"inline","#first-task") : nothing}
          ${section.id==="follow" ? html`<div class="links">${this.docLink("subscriptions")}${this.docLink("schedules")}</div>` : nothing}
          ${section.prompt && section.id==="close" ? this.ask(this.copy.prompts.bot, section.prompt) : nothing}
          ${doc.id==="bots" && section.id==="role" ? this.docLink("board") : nothing}
        `)}
        ${doc.id==="troubleshooting"?nothing:["host","updates"].includes(doc.id)?this.anchor("get-started",nav["get-started"],"inline"):this.anchor("use-cases/"+example.id,nav["use-cases"]+" · "+example.title,"inline")}
        <nav class="pager" aria-label=${nav.docs}>
          ${prev?html`<a data-hint rel="prev" href=${this.url("docs/"+prev.id)}>${icon("arrow-left")}<span><small>${t("이전 문서","Previous","السابق")}</small>${prev.title}</span></a>`:nothing}
          ${next?html`<a data-hint rel="next" href=${this.url("docs/"+next.id)}><span><small>${t("다음 문서","Next","التالي")}</small>${next.title}</span>${icon("arrow-right")}</a>`:nothing}
        </nav>
      </article>
    </div>`;
  }

  private release() {
    const {t, nav} = this.copy;
    return html`<div class="shell layout guide">${this.sectionLinks("changelog")}<article class="reading">
      <p class="eyebrow">${nav.changelog}　<bdi>2026.12.18</bdi></p>
      <h1 data-section id="v0-36-0" tabindex="-1">v0.36.0</h1>
      <p class="lead">${t("이제 봇이 관련 이슈는 박스에 묶고, 검토할 일은 리스트에 순서대로 정리할 수 있습니다.", "Bots can now group related issues in boxes and put reviews in order with lists.", "يمكن للبوتات الآن تجميع البطاقات في إطارات وترتيب المراجعات في قوائم.")}</p>
      <a data-hint class="inline" href=${repo+"/releases/tag/v0.36.0"}>${t("GitHub 릴리즈 원문","Read the release on GitHub","الإصدار على GitHub")} ${icon("arrow-up-right")}</a>
      <p class="notice">${t("v0.35.0으로 돌아갈 수 있다면 업데이트 전 Caffold를 중지하고 데이터 폴더를 백업하세요. 구버전에서 새 Task 저장소를 열 수 없습니다.", "If you may return to v0.35.0, stop Caffold and back up your data folder first. The older version cannot open the upgraded Task store.", "إذا احتملت العودة إلى v0.35.0 فأوقف Caffold وانسخ البيانات احتياطيا أولا. الإصدار السابق لا يفتح مخزن المهام المحدث.")}</p>
      ${this.docLink("updates")}
      ${this.heading("board",t("보드 한 장에 순서와 관계를 함께","See order and relationships together","الترتيب والعلاقات على لوحة واحدة"))}
      ${this.scene("board-review")}
      <p>${t("라벨 섹션 순서에 따라 카드 배지가 정렬됩니다. 미니맵과 핀치로 큰 보드를 탐색하고 이슈 설명 위에서 Task와 예약을 확인하세요.", "Label sections control badge order. Use the minimap and pinch to navigate, then find linked Tasks and schedules above the issue description.", "تحدد أقسام التصنيفات ترتيب الشارات. تنقل بالخريطة المصغرة والتكبير وراجع المهمة والجداول فوق الوصف.")}</p>
      ${this.heading("across-boards",t("다른 보드의 진행 상황 확인","Look across boards","متابعة اللوحات الأخرى"))}
      <p>${t("같은 호스트의 Task와 봇은 이름으로 다른 봇을 찾고 보드를 읽을 수 있습니다. 보드 편집은 소유 봇이 맡습니다.", "Tasks and bots on the same host can find other bots by name and read their boards. Only the owner bot can edit its board.", "يمكن للمهام والبوتات على المضيف نفسه البحث عن بوتات بالاسم وقراءة لوحاتها. يحرر اللوحة البوت المالك فقط.")}</p>
      <div class="next">${this.anchor("features",this.copy.featureNames.workspace,"inline","#workspace")}${this.docLink("board")}</div>
    </article></div>`;
  }

  protected render() {
    const [page, id] = this.path.split("/");
    const { t } = this.copy;
    let body;
    switch (page) {
      case "features": body = this.featurePage(); break;
      case "use-cases": body = this.casePage(id); break;
      case "get-started": body = this.started(); break;
      case "docs": body = this.documentPage(id); break;
      case "changelog": body = this.release(); break;
      default: body = this.home();
    }
    return html`${this.header()}<main tabindex="-1" data-scroll=${t("본문","Page","المحتوى")}>${body}</main>
      <footer class="shell">
        <a data-hint href=${repo}>GitHub ${icon("arrow-up-right")}</a>
        <a data-hint href=${repo+"/blob/main/LICENSE"}>Apache 2.0</a>
        <button data-hint aria-haspopup="dialog" aria-controls="shortcuts" @click=${this.toggleHelp}>${icon("keyboard")} ${t("키보드 단축키", "Keyboard shortcuts", "اختصارات لوحة المفاتيح")} ${this.hints ? html`<kbd>?</kbd>` : nothing}</button>
      </footer>
      ${this.narrow.matches ? this.panel("pages",t("페이지","Pages","الصفحات"),this.pages()) : nothing}
      ${this.options()}${this.imageViewer()}${this.shortcutHelp()}`;
  }
}

customElements.define("caffold-site", CaffoldSite);

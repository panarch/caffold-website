// Isolated product capture for Walk. Reuses the site's verified product harness.
// Only the fake test backend can receive requests. No real microphone or call.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { productFor } from "../../tools/product.mjs";
import { captureFonts } from "../../fonts/capture.mjs";
import { studioBoard } from "./board.mjs";
import labels from "../locales/board.json" with { type: "json" };
import productText from "../locales/product.json" with { type: "json" };

const { product: release, commit, checkProduct, checkBuild } = productFor("walk");
checkProduct();
const locale = process.argv[2];
assert(Object.hasOwn(labels, locale), "Pass one Walk locale");
const ko = locale === "ko",
  copy = productText[locale];
function choose(key) {
  const value = labels[locale][key];
  if (!value) throw Error("Missing board text for " + locale + " / " + key);
  return value;
}
const output = resolve(import.meta.dirname, "../.captures/product", commit, locale);
const meta = { commit, locale };
const frontend = (path) => import(pathToFileURL(join(release, "frontend", path)));
const { chromium } = await frontend("node_modules/playwright/index.mjs");
const { expect } = await frontend("node_modules/@playwright/test/index.mjs");
const { selectPlaywrightServerPort } = await frontend("tests/playwright-server-port.mjs");
const { installBrowserDefaults } = await frontend("tests/e2e/support/browser-defaults.js");
const {
  activeListTask,
  activeTaskProjection,
  canonicalTaskState,
  emitTaskDetailBootstrap,
  installEventSourceMock,
} = await frontend("tests/e2e/support/task-fixtures.js");
const { default: sharp } = await frontend("node_modules/sharp/dist/index.cjs");
const { AGENT_MODELS_ROUTE, fulfillAgentModels } = await frontend(
  "tests/e2e/support/agent-catalog-fixture.js",
);
const baseAgent = { provider: "codex", model: "gpt-6.3-astra", reasoningEffort: "xhigh" };
const catalog = {
  models: [
    {
      ...baseAgent,
      displayName: "GPT-6.3-Astra",
      defaultEffort: "xhigh",
      isDefault: true,
      efforts: ["high", "xhigh"],
      speeds: [],
      description: null,
      supportsAutoMode: false,
    },
  ],
  unavailable: [],
};
const project = "NightLake",
  now = Date.parse("2026-12-25T07:14:00Z");
const id = (n) => "019b0c2e-7d41-7a3e-9f20-" + (100000000000 + n);
const task = (i, title) => ({
  ...baseAgent,
  taskId: id(100 + i),
  title,
  createdMs: now - 360000,
  updatedMs: now - i * 10000,
  recencyMs: now - i * 10000,
  lastCompletedMs: now - i * 10000,
  cwd: project,
  cwdPath: project,
  relativeCwd: "",
  worktree: null,
  unseen: false,
  ...canonicalTaskState("idle", { latestTurnStatus: "completed" }),
});
const bots = ["📋 Caffold PM", "🔎 QA", choose("🎣 Lake art"), choose("🌐 Translation")].map((t, i) => ({
  ...task(i, t),
  botId: id(i),
  workspaceId: id(700),
}));
const [pm, qa] = bots;
const workspaces = [
  {
    workspaceId: pm.workspaceId,
    name: choose("Night Lake"),
    bots: bots.map((b) => ({ ...activeListTask(b), botId: b.botId, workspaceId: b.workspaceId })),
  },
];
const cast = [
  task(10, choose("Reconnect test")),
  task(11, choose("Reward logic")),
  task(12, choose("Event copy")),
];
function detail(messages) {
  const events = messages.map(([type, text, time], i) => {
    const at = time ?? now - 80000 + i * 4000;
    return {
      id: "msg-" + i,
      taskId: pm.taskId,
      type,
      summary: type.replaceAll("_", " "),
      payload: { turnId: "turn-1", itemId: "msg-" + i, text, phase: "final" },
      position: { anchorMs: at, index: 0 },
      observedMs: at,
    };
  });
  if (events.length)
    events.push({
      ...events.at(-1),
      id: "complete",
      type: "turn_completed",
      payload: { turnId: "turn-1", status: "completed" },
      position: { anchorMs: events.at(-1).observedMs + 1000, index: 0 },
    });
  return {
    ...baseAgent,
    task: pm,
    taskId: pm.taskId,
    events,
    revision: 1,
    eventRevision: 1,
    syncState: "ready",
    eventsPage: { nextCursor: null },
    eventsRange: { from: null, to: null },
    pendingApprovals: [],
    historyLoading: false,
    permissionMode: "approveForMe",
  };
}
const applyFonts = await captureFonts(locale);
async function pageFor(browser, baseURL, width, height, mobile = false) {
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    locale,
    timezoneId: "Asia/Seoul",
    deviceScaleFactor: 2,
    colorScheme: "dark",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  await ctx.route("**/*", (r) => (new URL(r.request().url()).origin === baseURL ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  page.setDefaultTimeout(6500);
  await page.clock.setFixedTime(new Date(now));
  await page.addInitScript(() =>
    localStorage.setItem(
      "caffold:settings",
      JSON.stringify({
        themeMode: "dark",
        uiTypefacePreset: "geist-sans",
        interfaceScalePercent: 100,
        conversationTextPx: 22,
        codeTextPx: 15,
        codeTypefacePreset: "geist-mono-nerd-font",
      }),
    ),
  );
  await installBrowserDefaults(page);
  await applyFonts(page);
  await installEventSourceMock(page, { autoOpen: true });
  await page.route(AGENT_MODELS_ROUTE, (r) => fulfillAgentModels(r, { json: catalog }));
  const json = (p, data) => page.route(p, (r) => r.fulfill({ json: data }));
  await json("**/api/server/settings", {
    displayLocale: locale,
    name: "Caffold",
    icon: "default",
    icons: [],
  });
  await json("**/api/current-plan?*", { status: "absent", watchPath: project, plan: null, problems: [] });
  await json(/\/api\/workspaces(?:\?|$)/, workspaces);
  await json(/\/api\/tasks(?:\?|$)/, activeTaskProjection(cast));
  return { page, json };
}
async function scene(page, name, style = "") {
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(220);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  const raw = await page.screenshot({ animations: "disabled", caret: "hide", style });
  await sharp(raw)
    .webp({ quality: 96 })
    .toFile(join(output, name + ".webp"));
}
async function enter(page, json, lines) {
  const data = detail(lines);
  await json("**/api/tasks/" + pm.taskId, data);
  await page.goto("/bots/" + pm.botId);
  await emitTaskDetailBootstrap(page, data);
  await expect(page.locator(".task-follow-up-form")).toBeVisible();
}
async function chat(browser, url, end, proofOnly = false) {
  const { page, json } = await pageFor(browser, url, 900, 737);
  const lines = [
    ["user_message", copy.hide],
    ["assistant_message", copy.shadow],
  ];
  if (end) {
    const dusk = now + 80 * 60000;
    await page.clock.setFixedTime(new Date(dusk));
    const title = copy.noteTitle;
    const note = copy.saved.replace("{title}", title).replace("{note}", "/notes/" + id(910));
    lines.splice(0, 2, ["assistant_message", copy.report + (proofOnly ? "" : "\n\n" + note), dusk - 60000]);
    const author = { taskId: pm.taskId, displayName: pm.title, state: "active" };
    const doc = { id: id(910), name: title, updatedAtMs: dusk - 120000 };
    await json("**/api/notes/" + doc.id, {
      ...doc,
      createdAtMs: doc.updatedAtMs,
      createdBy: author,
      updatedBy: author,
      location: [],
      version: 1,
      content: copy.rule,
    });
  }
  await enter(page, json, lines);
  await expect(page.getByText(lines.at(-1)[1].split("\n")[0], { exact: false }).first()).toBeVisible();
  if (end && !proofOnly) await expect(page.locator('a[href="/notes/' + id(910) + '"]').first()).toBeVisible();
  await page.waitForTimeout(325);
  const first = page.getByText(lines[0][1].split("\n")[0], { exact: false }).first();
  await first.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await scene(page, proofOnly ? "proof" : end ? "report" : "chat");
  await page.context().close();
}
async function calls(browser, url) {
  const callId = id(822);
  const record = {
    callId,
    botId: pm.botId,
    voiceProvider: "openai",
    voiceModel: "gpt-live-1.2",
    voiceName: ko ? "noeul" : "pearl",
    createdAt: now - 975000,
    connectedAt: now - 972000,
    endedAt: now - 941000,
    result: "completed",
    summary: null,
  };
  const providers = [
    ["openai", "gpt-live-1.2", "noeul"],
    ["google", "gemini-live-1", "Puck"],
    ["meta", "muse-realtime-voice-1.0", "jade"],
  ].map(([provider, model, defaultVoice]) => ({
    provider,
    models: [model],
    defaultVoice,
    configured: provider === "openai",
    inputRate: provider === "google" ? 16000 : 24000,
    languages: [...new Set([locale.split("-")[0], "en", "ko", "ja", "es"])],
  }));
  const { page, json } = await pageFor(browser, url, 370, 722, true);
  await json("**/api/voice-chat/settings", { visible: true, providers, previewHashes: {} });
  await json("**/api/bots/*/last-voice", {
    provider: "openai",
    model: record.voiceModel,
    voice: record.voiceName,
  });
  await json("**/api/voice-chat/voices/*", [
    { id: "noeul", name: "Noeul", language: "ko", gender: "f" },
    { id: "sandeul", name: "Sandeul", language: "ko", gender: "m" },
    { id: "pearl", name: "Pearl", language: "en", gender: "f" },
    { id: "stone", name: "Stone", language: "en", gender: "m" },
  ]);
  const active = {
    callId,
    botId: pm.botId,
    status: "connecting",
    progress: "preparing",
    connectedAt: null,
    paused: false,
    muted: false,
  };
  await page.route(/\/api\/calls(?:\?|$)/, (route) =>
    route.fulfill({
      json:
        route.request().method() === "POST"
          ? { active, owner: "mock-owner" }
          : { calls: [], nextCursor: null },
    }),
  );
  const live = {
    ...record,
    createdAt: now - 31000,
    connectedAt: now,
    endedAt: null,
    result: null,
    summary: null,
  };
  await json("**/api/calls/" + callId, { call: live, lines: [] });
  await page.routeWebSocket("**/api/calls/*/socket", (socket) => socket.onMessage(() => {}));
  await page.addInitScript(() => {
    const devices = new EventTarget();
    devices.enumerateDevices = async () => [];
    devices.getUserMedia = async () => new AudioContext().createMediaStreamDestination().stream;
    Object.defineProperty(navigator, "mediaDevices", { value: devices });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      this.disconnect();
      return start.apply(this, args);
    };
  });
  await page.goto("/bots/voice-chat");
  await page.locator("caffold-call-list .contact").filter({ hasText: pm.title }).waitFor();
  await scene(page, "contacts");
  await page.locator("caffold-call-list .contact").filter({ hasText: pm.title }).click();
  const start = page.locator('caffold-call-dial button[data-emphasis="primary"]');
  await expect(start).toBeEnabled();
  await scene(page, "dial");
  meta.start = await start.boundingBox();
  await start.click();
  await page.waitForFunction((id) => window.__voiceSource?.context === id, callId);
  await page.evaluate((active) => window.__voiceSource.emit("voice-chat", { type: "state", active }), {
    ...active,
    status: "live",
    progress: null,
    connectedAt: now,
  });
  await expect(page.locator("caffold-voice-chat .bar[data-state=live]")).toBeVisible();
  for (let i = 0; i <= 3; i++) {
    await page.clock.setFixedTime(new Date(now + i * 1000));
    // The receiver stays on the call screen until the cut to the street.
    await expect(page.locator("caffold-voice-chat .lines p")).toHaveCount(0);
    if (i === 3)
      await page
        .locator("caffold-voice-chat caffold-voice-level-meter")
        .first()
        .evaluate((el) => [0.2, 0.7, 0.4, 0.9, 0.6, 0.35, 0.2, 0.48].forEach((v) => el.setLevel(v)));
    await page.waitForTimeout(820);
    await scene(page, "live" + i);
  }
  await page.context().close();
}
const port = await selectPlaywrightServerPort("PORT", {});
const origin = "http://127.0.0.1:" + port;
const sandbox = await mkdtemp(join(tmpdir(), "caffold-stills-"));
const dir = (name) => join(sandbox, name);
await mkdir(output, { recursive: true });
for (const path of ["home", "work/" + project, "data", "worktrees", "codex"]) {
  await mkdir(dir(path), { recursive: true });
}

const server = spawn(
  join(release, "target/debug/caffold"),
  [
    "serve",
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
    "--root",
    dir("work"),
    "--data-dir",
    dir("data"),
    "--worktree-root",
    dir("worktrees"),
  ],
  {
    cwd: sandbox,
    stdio: ["ignore", "ignore", "inherit"],
    env: {
      TMPDIR: dir("home"),
      HOME: dir("home"),
      PATH: resolve(process.execPath, "..") + ":/usr/bin:/bin",
      SHELL: "/bin/sh",
      LANG: "en_US.UTF-8",
      CODEX_HOME: dir("codex"),
      CAFFOLD_CODEX_BIN: join(release, "caffold/tests/fixtures/fake-codex"),
      CAFFOLD_MUSE_BIN: dir("no-muse"),
      CAFFOLD_LATEST_RELEASE_URL: "http://127.0.0.1:9/",
    },
  },
);
// Let the finally block stop this locale's server and remove its temporary data.
let browser,
  interrupted = false;
function interrupt() {
  interrupted = true;
  process.exitCode = 1;
  void browser?.close();
}
process.on("SIGINT", interrupt);
process.on("SIGTERM", interrupt);
try {
  let health;
  await expect
    .poll(
      async () => {
        health = await fetch(origin + "/api/health")
          .then((r) => r.json())
          .catch(() => null);
        return health?.buildId;
      },
      { timeout: 15000 },
    )
    .toBeTruthy();
  checkBuild(health.buildId);
  console.log(locale, health.buildId);
  browser = await chromium.launch({ handleSIGINT: false, handleSIGTERM: false });
  meta.build = health.buildId;
  await studioBoard({
    browser,
    url: origin,
    choose,
    task,
    id,
    meta,
    pm,
    qa,
    bots,
    pageFor,
    enter,
    scene,
    activeListTask,
    canonicalTaskState,
    expect,
  });
  await chat(browser, origin, false);
  await chat(browser, origin, true, true);
  await chat(browser, origin, true);
  await calls(browser, origin);
  await writeFile(join(output, "take.json"), JSON.stringify(meta, null, 2));
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null && server.pid) {
    server.kill("SIGTERM");
    await once(server, "exit");
  }
  await rm(sandbox, { recursive: true, force: true });
}

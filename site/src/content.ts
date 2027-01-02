import { copy as walk } from "./walk.locale.js";
import { copy as indexCopy } from "./explore.locale.js";
import { copy as call } from "./voice-chat.locale.js";
import { copy as localeCopy } from "./content.locale.js";
import { displayLanguages, translator, type DisplayLocale } from "./locales.js";

export const languages = Object.keys(displayLanguages) as DisplayLocale[];
export type Locale = typeof languages[number];
export const agentNames = {
  codex: "Codex", claude: "Claude Code", grok: "Grok", antigravity: "Antigravity",
  copilot: "GitHub Copilot", muse: "Muse Code", goose: "Goose",
};
export const agents = Object.values(agentNames);

export function content(locale: Locale) {
  const t = translator(locale);
  const nav = {
    "": t(localeCopy.home),
    "get-started": t(localeCopy.getStarted),
    features: t(localeCopy.features),
    "use-cases": t(localeCopy.useCases),
    docs: t(localeCopy.docs),
    changelog: t(localeCopy.changelog),
  };

  const featureNames = {
    workspace: t(localeCopy.workspace),
    bots: t(localeCopy.bots),
    anywhere: t(localeCopy.anywhere),
    agents: t(localeCopy.agents),
    development: t(localeCopy.development),
    automation: t(localeCopy.automation),
  };
  const features = [
    {
      id: "task", group: t(indexCopy.work), icon: "messages-square",
      name: t(indexCopy.task), title: t(indexCopy.taskPitch), intro: t(indexCopy.taskBody),
      links: ["tasks#start","tasks#conversation"],
    },
    {
      id: "agents", icon: "layers", name: featureNames.agents, use: "parallel", group: t(indexCopy.work),
      links: ["agents", "agent-setup", "permissions", "tasks#provider"],
      headings: [t(localeCopy.agentsFirst),t(localeCopy.agentsSecond),t(localeCopy.agentsThird)],
      title: t(localeCopy.agentsTitle),
      intro: t(localeCopy.agentsIntro),
      points: [
        t(localeCopy.agentsTask),
        t(localeCopy.agentsApproval),
        t(localeCopy.agentsSwitch),
      ],
    },
    {
      id: "attachments", group: t(indexCopy.work), icon: "paperclip",
      name: t(indexCopy.attachments), title: t(indexCopy.attachmentsPitch), intro: t(indexCopy.attachmentsBody),
      links: ["tasks#start"],
    },
    {
      id: "plan", group: t(indexCopy.work), icon: "list-checks",
      name: t(indexCopy.plan), title: t(indexCopy.planPitch), intro: t(indexCopy.planBody),
      links: ["tasks#plan"],
    },
    {
      id: "organize", group: t(indexCopy.work), icon: "folder-open",
      name: t(indexCopy.organize), title: t(indexCopy.organizePitch), intro: t(indexCopy.organizeBody),
      links: ["tasks#organize","worktrees#archive"],
    },
    {
      id: "fork", group: t(indexCopy.work), icon: "git-fork",
      name: t(indexCopy.fork), title: t(indexCopy.forkPitch), intro: t(indexCopy.forkBody),
      links: ["tasks#fork","tasks#existing"],
    },
    {
      id: "handoff", group: t(indexCopy.work), icon: "arrow-right",
      name: t(indexCopy.handoff), title: t(indexCopy.handoffPitch), intro: t(indexCopy.handoffBody),
      links: ["tasks#provider","bots#handoff"],
    },
    {
      id: "workspace", icon: "network", name: featureNames.workspace, use: "pm", group: t(indexCopy.coordinate),
      links: ["board", "notes"],
      headings: [t(localeCopy.workspaceFirst),t(localeCopy.workspaceSecond),t(localeCopy.workspaceThird)],
      title: t(localeCopy.workspaceTitle),
      intro: t(localeCopy.workspaceIntro),
      points: [
        t(localeCopy.workspaceCards),
        t(localeCopy.workspaceQueue),
        t(localeCopy.workspaceDecision),
      ],
    },
    {
      id: "bots", icon: "bot", name: featureNames.bots, use: "pm", group: t(indexCopy.coordinate),
      links: ["bots", "subscriptions", "notes"],
      headings: [t(localeCopy.botsFirst),t(localeCopy.botsSecond),t(localeCopy.botsThird)],
      title: t(localeCopy.botsTitle),
      intro: t(localeCopy.botsIntro),
      points: [
        t(localeCopy.botsTasks),
        t(localeCopy.botsMemory),
        t(localeCopy.botsNotes),
      ],
    },
    {
      id: "voice-chat", use: "walk", group: t(indexCopy.coordinate), icon: "phone",
      name: t(call.name), title: t(call.title), intro: t(call.intro),
      headings: [t(call.delegate),t(call.approval),t(call.controls)],
      points: [t(call.delegateBody),t(call.approvalBody),t(call.controlsBody)],
      links: ["voice-chat#call-approval","troubleshooting#voice-chat"],
    },
    {
      id: "board", group: t(indexCopy.coordinate), icon: "layout-list",
      name: t(indexCopy.board), title: t(indexCopy.boardPitch), intro: t(indexCopy.boardBody),
      links: ["board#layout","board#labels","board#close"],
    },
    {
      id: "issues", group: t(indexCopy.coordinate), icon: "network",
      name: t(indexCopy.issues), title: t(indexCopy.issuesPitch), intro: t(indexCopy.issuesBody),
      links: ["board#issue","board#follow"],
    },
    {
      id: "subscriptions", group: t(indexCopy.coordinate), icon: "bell",
      name: t(indexCopy.subscriptions), title: t(indexCopy.subscriptionsPitch), intro: t(indexCopy.subscriptionsBody),
      links: ["subscriptions#subscribe","subscriptions#report"],
    },
    {
      id: "files", group: t(indexCopy.coordinate), icon: "files",
      name: t(indexCopy.files), title: t(indexCopy.filesPitch), intro: t(indexCopy.filesBody),
      links: ["notes#files"],
    },
    {
      id: "notes", group: t(indexCopy.coordinate), icon: "notebook",
      name: t(indexCopy.notes), title: t(indexCopy.notesPitch), intro: t(indexCopy.notesBody),
      links: ["notes#memory","notes#details","notes#versions"],
    },
    {
      id: "automation", icon: "calendar-clock", name: featureNames.automation, use: "weekly", group: t(indexCopy.coordinate),
      links: ["schedules", "devices", "subscriptions"],
      headings: [t(localeCopy.automationFirst),t(localeCopy.automationSecond),t(localeCopy.automationThird)],
      title: t(localeCopy.automationTitle),
      intro: t(localeCopy.automationIntro),
      points: [
        t(localeCopy.automationSchedule),
        t(localeCopy.automationClock),
        t(localeCopy.automationSample),
      ],
    },
    {
      id: "calendar", group: t(indexCopy.coordinate), icon: "calendar-clock",
      name: t(indexCopy.calendar), title: t(indexCopy.calendarPitch), intro: t(indexCopy.calendarBody),
      links: ["schedules#calendar","schedules#history","schedules#cancel"],
    },
    {
      id: "development", icon: "git-branch", name: featureNames.development, use: "parallel", group: t(indexCopy.inspect),
      links: ["worktrees", "development"],
      headings: [t(localeCopy.developmentFirst),t(localeCopy.developmentSecond),t(localeCopy.developmentThird)],
      title: t(localeCopy.developmentTitle),
      intro: t(localeCopy.developmentIntro),
      points: [
        t(localeCopy.developmentLayout),
        t(localeCopy.developmentDiff),
        t(localeCopy.developmentPreview),
      ],
    },
    {
      id: "diff", group: t(indexCopy.inspect), icon: "git-compare",
      name: t(indexCopy.diff), title: t(indexCopy.diffPitch), intro: t(indexCopy.diffBody),
      links: ["development#review","worktrees#isolate"],
    },
    {
      id: "file-preview", group: t(indexCopy.inspect), icon: "file-text",
      name: t(indexCopy.preview), title: t(indexCopy.previewPitch), intro: t(indexCopy.previewBody),
      links: ["development#viewer"],
    },
    {
      id: "previews", group: t(indexCopy.inspect), icon: "panels-top-left",
      name: t(indexCopy.previews), title: t(indexCopy.previewsPitch), intro: t(indexCopy.previewsBody),
      links: ["development#previews"],
    },
    {
      id: "symbols", group: t(indexCopy.inspect), icon: "scan-search",
      name: t(indexCopy.symbols), title: t(indexCopy.symbolsPitch), intro: t(indexCopy.symbolsBody),
      links: ["development#symbols","development#language-servers"],
    },
    {
      id: "git", group: t(indexCopy.inspect), icon: "git-branch",
      name: t(indexCopy.git), title: t(indexCopy.gitPitch), intro: t(indexCopy.gitBody),
      links: ["development#git"],
    },
    {
      id: "github", group: t(indexCopy.inspect), icon: "git-pull-request",
      name: t(indexCopy.github), title: t(indexCopy.githubPitch), intro: t(indexCopy.githubBody),
      links: ["development#git","worktrees#isolate"],
    },
    {
      id: "terminal", group: t(indexCopy.inspect), icon: "terminal",
      name: t(indexCopy.terminal), title: t(indexCopy.terminalPitch), intro: t(indexCopy.terminalBody),
      links: ["development#terminal"],
    },
    {
      id: "keyboard", group: t(indexCopy.control), icon: "keyboard",
      name: t(indexCopy.keyboard), title: t(indexCopy.keyboardPitch), intro: t(indexCopy.keyboardBody),
      links: ["keyboard#keyboard","keyboard#scroll","keyboard#switch"],
    },
    {
      id: "voice", group: t(indexCopy.control), icon: "mic",
      name: t(indexCopy.voice), title: t(indexCopy.voicePitch), intro: t(indexCopy.voiceBody),
      links: ["input#voice","input#record"],
    },
    {
      id: "anywhere", icon: "smartphone", name: featureNames.anywhere, use: "mobile", group: t(indexCopy.control),
      links: ["devices", "input"],
      headings: [t(localeCopy.anywhereFirst),t(localeCopy.anywhereSecond),t(localeCopy.anywhereThird)],
      title: t(localeCopy.anywhereTitle),
      intro: t(localeCopy.anywhereIntro),
      points: [
        t(localeCopy.anywhereConnect),
        t(localeCopy.anywhereFiles),
        t(localeCopy.anywhereVoice),
      ],
    },
    {
      id: "notifications", group: t(indexCopy.control), icon: "bell",
      name: t(indexCopy.notifications), title: t(indexCopy.notificationsPitch), intro: t(indexCopy.notificationsBody),
      links: ["devices#push","troubleshooting#notifications"],
    },
    {
      id: "display", group: t(indexCopy.control), icon: "monitor",
      name: t(indexCopy.display), title: t(indexCopy.displayPitch), intro: t(indexCopy.displayBody),
      links: ["host#settings","host#fonts"],
    },
    {
      id: "host", group: t(indexCopy.trust), icon: "server",
      name: t(indexCopy.host), title: t(indexCopy.hostPitch), intro: t(indexCopy.hostBody),
      links: ["host#local","devices#connect"],
    },
    {
      id: "device-access", group: t(indexCopy.trust), icon: "tablet-smartphone",
      name: t(indexCopy.deviceAccess), title: t(indexCopy.devicePitch), intro: t(indexCopy.deviceBody),
      links: ["host#local","devices#manage","troubleshooting#pairing"],
    },
    {
      id: "permissions", group: t(indexCopy.trust), icon: "sliders-horizontal",
      name: t(indexCopy.permissions), title: t(indexCopy.permissionsPitch), intro: t(indexCopy.permissionsBody),
      links: ["permissions#manual","permissions#decides","permissions#command-approval"],
    },
    {
      id: "browser", group: t(indexCopy.trust), icon: "globe",
      name: t(indexCopy.browser), title: t(indexCopy.browserPitch), intro: t(indexCopy.browserBody),
      links: ["permissions#browser"],
    },
    {
      id: "backup", group: t(indexCopy.trust), icon: "folder-open",
      name: t(indexCopy.backup), title: t(indexCopy.backupPitch), intro: t(indexCopy.backupBody),
      links: ["updates#backup","updates#recovery","worktrees#restore"],
    },
  ];

  const cases = [
    {
      id: "pm", doc: "subscriptions", icon: "bot",
      title: t(localeCopy.pmTitle),
      lead: t(localeCopy.pmIntro),
      to: t(localeCopy.askPm),
      prompt: t(localeCopy.pmPrompt),
      step: t(localeCopy.pmOptions),
      reply: t(localeCopy.pmReply),
      result: t(localeCopy.pmOutcome),
    },
    {
      id: "walk", doc: "voice-chat", icon: "phone",
      title: t(walk.title),
      lead: t(walk.lead),
      to: t(localeCopy.askPm),
      prompt: t(walk.prompt),
      result: t(walk.result),
    },
    {
      id: "parallel", doc: "worktrees", icon: "git-branch",
      title: t(localeCopy.parallelTitle),
      lead: t(localeCopy.parallelIntro),
      to: t(localeCopy.firstTask),
      prompt: t(localeCopy.layoutPrompt),
      step: t(localeCopy.translationTask),
      reply: t(localeCopy.translationPrompt),
      result: t(localeCopy.parallelOutcome),
    },
    {
      id: "mobile", doc: "devices", icon: "smartphone",
      title: t(localeCopy.mobileTitle),
      lead: t(localeCopy.mobileIntro),
      to: t(localeCopy.browserTask),
      prompt: t(localeCopy.mobilePrompt),
      result: t(localeCopy.mobileOutcome),
    },
    {
      id: "weekly", doc: "schedules", icon: "calendar-clock",
      title: t(localeCopy.weeklyTitle),
      lead: t(localeCopy.weeklyIntro),
      to: t(localeCopy.askCaffoldPm),
      prompt: t(localeCopy.weeklyPrompt),
      result: t(localeCopy.weeklyOutcome),
    },
    {
      id: "gathering", doc: "notes", icon: "book-open",
      title: t(localeCopy.gatheringTitle),
      lead: t(localeCopy.gatheringIntro),
      to: t(localeCopy.askPlanner),
      prompt: t(localeCopy.gatheringPrompt),
      step: t(localeCopy.shoppingTask),
      reply: t(localeCopy.shoppingPrompt),
      result: t(localeCopy.gatheringOutcome),
    },
  ];
  // Reuse the same opening messages wherever the corresponding conversations appear.
  const prompts = {
    agent: t(localeCopy.askAgent), bot: t(localeCopy.askBot),
    task: t(localeCopy.linkedTask), shopping: t(localeCopy.askShopper), translation: t(localeCopy.germanTask),
    sample: t(localeCopy.samplePrompt),
    branch: t(localeCopy.branchPrompt),
    trees: t(localeCopy.worktreesPrompt),
    role: t(localeCopy.rolePrompt), first: t(localeCopy.firstPrompt),
    organize: t(localeCopy.organizePrompt), order: t(localeCopy.orderPrompt), brief: t(localeCopy.memoryPrompt),
  };
  return { t, nav, features, featureNames, cases, prompts };
}

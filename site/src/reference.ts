import { copy as ref } from "./reference.locale.js";
import { copy as docs } from "./docs.locale.js";
import { copy as help } from "./help.locale.js";
import { copy as start } from "./main.locale.js";
import { copy as indexCopy } from "./explore.locale.js";
import { translator, type DisplayLocale as Locale } from "./locales.js";
import { agentNames } from "./content.js";

export type Section = {
  id:string; title:string; body:string; image?:string; comparison?:string; prompt?:string; recipient?:string;
  details?:string[]; steps?:string[]; commands?:string[]; related?:string[];
};
export type Article = {id:string; title:string; sections:Section[]};

// Preserve published fragments independently of grouping or page names.
export const destinations:Record<string,string>={
  host:"host#install", devices:"devices#connect",settings:"host#settings",
  agents:"agents#cli",permissions:"permissions#manual",browser:"permissions#browser",
  start:"tasks#start",conversation:"tasks#conversation",plan:"tasks#plan",organize:"tasks#organize",fork:"tasks#fork",
  worktrees:"worktrees#isolate",archive:"worktrees#archive",
  bots:"bots#role",messages:"bots#messages",subscriptions:"subscriptions#subscribe",issues:"board#issue",layout:"board#layout",
  schedules:"schedules#create",runs:"schedules#history",push:"devices#push",
  notes:"notes#memory",files:"notes#files",
  review:"development#review",viewer:"development#viewer",symbols:"development#symbols",git:"development#git",terminal:"development#terminal",
  keyboard:"keyboard#keyboard",voice:"input#voice",
  data:"updates#data",updates:"updates#backup",recovery:"updates#recovery",uninstall:"updates#uninstall",
};

// Only old bookmarks use these pairs. New links point to the owning article.
export const movedSections = new Map([
  ["agents#goose", "agent-setup#goose"],
  ["agents#permissions", "permissions#manual"],
  ["agents#decides", "permissions#decides"],
  ["agents#command-approval", "permissions#command-approval"],
  ["agents#browser", "permissions#browser"],
  ["worktrees#definition", "development#symbols"],
]);

export function setup(locale:Locale):Article[] {
  const t=translator(locale);
  return [
    {id:"host", title:t(ref.host), sections:[
      {id:"install", title:t(ref.chooseHost), body:t(ref.chooseHostGuide)},
      {id:"local", title:t(ref.openLocally), body:t(ref.openLocallyGuide),
        details:[t(start.pairGuide)], commands:["caffold auth pair"],
        related:["devices#manage","troubleshooting#pairing","troubleshooting#server","troubleshooting#remote"]},
      {id:"settings", title:t(ref.browserSettings), body:t(ref.browserSettingsGuide), image:"settings-appearance"},
      {id:"fonts", title:t(help.fonts), body:t(help.fontsGuide), image:"settings-fonts"},
      {id:"menu", title:t(help.macServer), body:t(help.macServerGuide), related:["troubleshooting#server"]},
      {id:"external", title:t(help.externalServer), body:t(help.externalServerGuide), details:[t(help.restartWarning)]},
    ]},
    {id:"devices", title:t(docs.phone), sections:[
      {id:"connect", title:t(docs.host), body:t(docs.hostGuide), image:"settings-remote-access",
        details:[t(start.remoteChoice),t(help.hostNames)],
        related:["devices#manage","troubleshooting#remote","voice-chat#voice-chat"]},
      {id:"manage", title:t(indexCopy.deviceAccess), image:"settings-devices",
        body:t(help.manageDevices), details:[t(help.lostDevice)], related:["devices#push","troubleshooting#pairing"]},
      {id:"push", title:t(docs.notifications), body:t(docs.notificationsGuide), image:"settings-notifications",
        details:[t(help.iosInstall),t(help.notificationTypes)], related:["troubleshooting#notifications"]},
    ]},
  ];
}

export function agentGuides(locale:Locale):Article[] {
  const t=translator(locale);
  const agent = (id:keyof typeof agentNames, body:string, extra:Partial<Section> = {}):Section =>
    ({id,title:agentNames[id],body,...extra});
  return [
    {id:"agents", title:t(docs.agents), sections:[
      {id:"cli", title:t(docs.signIn), body:t(docs.signInGuide), related:["agent-setup"]},
      {id:"choices", title:t(help.choices), body:t(help.saveChoices), details:[t(help.modelChange)],
        image:"agents", related:["permissions","tasks#provider"]},
      {id:"missing", title:t(ref.models), body:t(ref.modelsGuide), details:[t(help.updateCheck)],
        related:["agent-setup","updates#runtime","troubleshooting#agent"]},
    ]},
    {id:"agent-setup", title:t(ref.agentSetup), sections:[
      agent("codex",t(ref.codex),{related:["updates#runtime"]}),
      agent("claude",t(ref.claude),{related:["updates#runtime"]}),
      agent("grok",t(ref.grok),{related:["permissions#manual"]}),
      agent("antigravity",t(ref.antigravity),{related:["permissions#manual"]}),
      agent("copilot",t(ref.copilot),{image:"settings-copilot",related:["permissions#manual"]}),
      agent("muse",t(ref.muse),{related:["troubleshooting#muse"]}),
      agent("goose",t(help.goose),{image:"settings-goose",
        details:[t(help.goosePicker),t(help.gooseReasoning),t(help.gooseRestore)]}),
    ]},
    {id:"permissions", title:t(indexCopy.permissions), sections:[
      {id:"manual", title:t(docs.approval), body:t(docs.approvalGuide), image:"approval-card",
        details:[t(help.allowAlways),t(help.antigravityPermissions)], related:["voice-chat#call-approval"]},
      {id:"decides", title:t(ref.autoApproval), body:t(ref.autoApprovalGuide),
        image:"settings-decision-model", details:[t(help.updateStatus)]},
      {id:"command-approval", title:t(ref.commandApproval), body:t(ref.commandApprovalGuide), image:"command-approval"},
      {id:"browser", title:t(ref.browserProfiles), body:t(ref.browserProfilesGuide),
        image:"settings-browser-use", details:[t(help.browserDialog),t(help.browserSessions)]},
    ]},
  ];
}

export function work(locale:Locale):Article[] {
  const t=translator(locale);
  return [
    {id:"tasks", title:t(ref.tasks), sections:[
      {id:"start", title:t(ref.attachments), body:t(ref.attachmentsGuide), image:"composer-attachments",
        details:[t(help.supportedImages),t(help.cancelUpload)]},
      {id:"conversation", title:t(ref.pendingInput), body:t(ref.pendingInputGuide), image:"approval-card",
        details:[t(help.screenshot),t(help.readImage),t(help.history)],
        related:["agents#choices","development#previews","troubleshooting#stuck"]},
      {id:"plan", title:t(ref.plan), body:t(ref.planGuide), image:"current-plan-checklist"},
      {id:"organize", title:t(ref.sections), body:t(ref.sectionsGuide), image:"task-menu",
        details:[t(help.collapseSection),t(help.archivedSection)], related:["troubleshooting#folder"]},
      {id:"existing", title:t(ref.existingConversations), body:t(ref.existingGuide), image:"section-detail",
        details:[t(help.codexThread)]},
      {id:"fork", title:t(ref.fork), body:t(ref.forkGuide), image:"task-fork", details:[t(help.forkRecovery)]},
      {id:"provider", title:t(ref.provider), body:t(ref.providerGuide), image:"task-handoff",
        details:[t(help.reconnectTask)]},
    ]},
    {id:"worktrees", title:t(docs.worktrees), sections:[
      {id:"isolate", title:t(docs.isolate), body:t(docs.isolateGuide), image:"parallel",
        details:[t(help.baseBranch),t(help.ignoredFiles)], related:["development#review","development#symbols"]},
      {id:"archive", title:t(docs.archive), body:t(docs.archiveGuide), image:"branch-homepage", details:[t(help.discardChanges)]},
      {id:"restore", title:t(ref.restore), body:t(ref.restoreGuide), image:"task-details",
        details:[t(help.deleteArchived)], related:["troubleshooting#restore"]},
    ]},
    {id:"development", title:t(ref.development), sections:[
      {id:"review", title:t(ref.changes), body:t(ref.changesGuide), image:"diff-homepage"},
      {id:"viewer", title:t(ref.files), body:t(ref.filesGuide), image:"source-package",
        details:[t(help.fileDetails),t(help.mediaPreview)],
        commands:[".wav  .m4a  .mp3  .aac  .flac",".mp4  .m4v  .mov  .webm"]},
      {id:"symbols", title:t(ref.definition), body:t(ref.definitionGuide), image:"phone-menu", comparison:"phone-definition",
        related:["development#language-servers"]},
      {id:"language-servers", title:t(help.definitionFailure), body:t(help.languageServer), image:"settings-language-servers"},
      {id:"previews", title:t(indexCopy.previews), body:t(ref.previewsGuide), image:"settings-previews",
        details:[t(help.previewLinks),t(help.previewFiles)]},
      {id:"git", title:t(ref.compare), body:t(ref.compareGuide), image:"git-compare",
        details:[t(help.githubAuth)], commands:["gh auth login"]},
      {id:"terminal", title:t(ref.shell), body:t(ref.shellGuide), image:"terminal", details:[t(help.terminalSession)]},
    ]},
  ];
}

import { copy as localeCopy } from "./help.locale.js";
import { copy as start } from "./main.locale.js";
import { copy as indexCopy } from "./explore.locale.js";
import { copy as call } from "./voice-chat.locale.js";
import { translator } from "./locales.js";
import type {Locale} from "./content.js";
import type {Article, Section} from "./reference.js";

export function extendManual(locale:Locale, articles:Article[]) {
  const t=translator(locale);
  const article=(page:string)=>articles.find(d=>d.id===page)!;
  function expand(page:string, id:string, extra:Pick<Section,"details"|"image"|"commands"|"related">) {
    Object.assign(article(page).sections.find(s=>s.id===id)!,extra);
  }

  article("host").sections.push(
    {id:"fonts", title:t(localeCopy.fonts), image:"settings-fonts",
      body:t(localeCopy.fontsGuide)},
    {id:"menu", title:t(localeCopy.macServer),
      body:t(localeCopy.macServerGuide),
      related:["troubleshooting#server"]},
    {id:"external", title:t(localeCopy.externalServer),
      body:t(localeCopy.externalServerGuide),
      details:[t(localeCopy.restartWarning)]},
  );
  expand("host","local",{details:[t(start.pairGuide)],commands:["caffold auth pair"],
    related:["devices#manage","troubleshooting#pairing","troubleshooting#server","troubleshooting#remote"]});
  expand("devices","connect",{details:[
    t(start.remoteChoice),
    t(localeCopy.hostNames),
  ],related:["devices#manage","troubleshooting#remote","voice-chat#voice-chat"]});
  article("devices").sections.splice(1,0,{
    id:"manage", title:t(indexCopy.deviceAccess), image:"settings-devices",
    body:t(localeCopy.manageDevices),details:[t(localeCopy.lostDevice)],
    related:["devices#push","troubleshooting#pairing"],
  });
  expand("devices","push",{details:[
    t(localeCopy.iosInstall),
    t(localeCopy.notificationTypes),
  ],related:["troubleshooting#notifications"]});
  article("agents").sections.splice(1,0,
    {id:"goose",title:"Goose",image:"settings-goose",body:t(localeCopy.goose),
      details:[t(localeCopy.goosePicker),t(localeCopy.gooseRestore)]},
    {id:"choices",title:t(localeCopy.choices),body:t(localeCopy.saveChoices),details:[t(localeCopy.modelChange)],
      related:["agents#permissions","agents#missing"]},
  );
  expand("agents","permissions",{details:[
    t(localeCopy.allowAlways),
    t(localeCopy.antigravityPermissions),
  ],related:["voice-chat#call-approval"]});
  expand("agents","missing",{details:[
    t(localeCopy.updateCheck),
  ],related:["agents#goose","updates#runtime","troubleshooting#agent","troubleshooting#muse"]});
  expand("agents","decides",{image:"settings-decision-model",details:[
    t(localeCopy.updateStatus),
  ]});
  expand("agents","browser",{details:[
    t(localeCopy.browserDialog),
    t(localeCopy.browserSessions),
  ]});

  expand("bots","role",{details:[
    t(localeCopy.createBot),
  ],related:["agents#choices","voice-chat#call"]});
  expand("bots","manage",{details:[
    t(localeCopy.deleteBot), t(localeCopy.deleteWorkspace),
  ],related:["schedules#cancel","notes#files"]});
  expand("board","layout",{details:[
    t(localeCopy.emptyList),
    t(localeCopy.nestedBoxes),
  ]});
  expand("schedules","cancel",{details:[
    t(localeCopy.editSchedule),
  ]});
  expand("notes","versions",{details:[
    t(localeCopy.noteDetails),
  ]});
  expand("tasks","start",{details:[
    t(localeCopy.supportedImages),
    t(localeCopy.cancelUpload),
  ]});
  expand("tasks","conversation",{details:[
    t(localeCopy.screenshot),
    t(localeCopy.readImage),
    t(localeCopy.history),
  ],related:["agents#choices","development#previews","troubleshooting#stuck"]});
  expand("tasks","organize",{details:[
    t(localeCopy.collapseSection),
    t(localeCopy.archivedSection),
  ],related:["troubleshooting#folder"]});
  expand("tasks","existing",{details:[
    t(localeCopy.codexThread),
  ]});
  expand("tasks","fork",{details:[
    t(localeCopy.forkRecovery),
  ]});
  expand("tasks","provider",{details:[
    t(localeCopy.reconnectTask),
  ]});
  expand("worktrees","isolate",{details:[
    t(localeCopy.baseBranch),
    t(localeCopy.ignoredFiles),
  ]});
  expand("worktrees","archive",{details:[
    t(localeCopy.discardChanges),
  ]});
  expand("worktrees","restore",{details:[
    t(localeCopy.deleteArchived),
  ],related:["troubleshooting#restore"]});

  expand("development","viewer",{details:[
    t(localeCopy.fileDetails),
    t(localeCopy.mediaPreview),
  ],
    commands:[".wav  .m4a  .mp3  .aac  .flac",".mp4  .m4v  .mov  .webm"]});
  expand("development","previews",{details:[t(localeCopy.previewLinks),t(localeCopy.previewFiles)]});
  expand("development","symbols",{related:["development#language-servers"]});
  article("development").sections.push({
    id:"language-servers",title:t(localeCopy.definitionFailure),image:"settings-language-servers",
    body:t(localeCopy.languageServer),
  });
  expand("development","git",{details:[
    t(localeCopy.githubAuth),
  ],commands:["gh auth login"]});
  expand("development","terminal",{details:[
    t(localeCopy.terminalSession),
  ]});
  expand("updates","backup",{details:[
    t(localeCopy.backupScope),
  ]});
  expand("updates","check",{details:[
    t(localeCopy.rateLimit),
    t(localeCopy.updateRecovery),
    t(localeCopy.startupRecovery)],commands:["brew upgrade --cask panarch/tap/caffold"]});
  expand("updates","update",{details:[
    t(localeCopy.serverUpdate),
    t(localeCopy.browserAccess),
  ],related:["troubleshooting#pairing","troubleshooting#pwa","updates#runtime"]});
  expand("updates","recovery",{related:["troubleshooting","troubleshooting#folder","troubleshooting#restore"]});
  expand("updates","data",{details:[
    t(localeCopy.notificationPrivacy),
    t(localeCopy.promptHistory),
    t(localeCopy.savedKeys),
  ],
    related:["devices#manage","devices#push","agents#decides","input#voice","voice-chat#call-data"]});
  expand("updates","uninstall",{details:[
    t(localeCopy.linuxData),
  ]});
  article("updates").sections.push({
    id:"runtime", title:t(localeCopy.agentUpdates),
    body:t(localeCopy.restartRuntime),
    details:[
      t(localeCopy.automaticUpdates),
      t(localeCopy.restartCodex),
      t(localeCopy.updateClaude)],
  });

  articles.push({id:"troubleshooting",title:t(localeCopy.troubleshooting),sections:[
    {id:"server",title:t(localeCopy.hostFailure),
      body:t(localeCopy.testHost),
      details:[
        t(localeCopy.macStatus),
        t(localeCopy.linuxStatus),
      ],
      commands:["systemctl --user status caffold","systemctl --user restart caffold"],
      related:["host#menu","host#external","troubleshooting#report"]},
    {id:"pairing",title:t(localeCopy.pairingFailed),
      body:t(localeCopy.pairingHelp),commands:["caffold auth pair"],
      related:["host#local","devices#manage"]},
    {id:"remote",title:t(localeCopy.remoteFailure),
      body:t(localeCopy.remoteAddress),
      details:[t(localeCopy.servePort),t(localeCopy.linuxLogout)],
      commands:["sudo tailscale set --operator=$USER"],
      related:["devices#connect","host#install"]},
    {id:"pwa",title:t(localeCopy.staleApp),
      body:t(localeCopy.reloadApp),
      related:["updates#update"]},
    {id:"agent",title:t(localeCopy.missingAgent),
      body:t(localeCopy.agentLogin),
      related:["agents#cli","agents#missing"]},
    {id:"muse",title:t(localeCopy.museTrust),
      body:t(localeCopy.museSandbox),
      commands:["muse serve --listen --allow-workspace-trust"]},
    {id:"board-location",title:t(localeCopy.missingBoard),
      body:t(localeCopy.boardLocation),related:["bots#manage","board#create","notes#files"]},
    {id:"no-report",title:t(localeCopy.noResponse),
      body:t(localeCopy.checkRequest),related:["board#issue","schedules#history","subscriptions#report"]},
    {id:"stuck",title:t(localeCopy.stalledTask),
      body:t(localeCopy.stalledGuide),
      related:["updates#runtime","agents#permissions"]},
    {id:"folder",title:t(localeCopy.missingFolder),
      body:t(localeCopy.restoreFolder),
      steps:[
        t(localeCopy.compareLocations),
        t(localeCopy.reconnectFolder),
      ],
      image:"folder-recovery",
      details:[t(localeCopy.partialMove)]},
    {id:"restore",title:t(localeCopy.restoreFailure),
      body:t(localeCopy.restoreGuide),
      related:["troubleshooting#folder","worktrees#archive"]},
    {id:"notifications",title:t(localeCopy.missingNotifications),
      body:t(localeCopy.notificationChecks),
      related:["devices#push"]},
    {id:"voice-chat",title:t(call.trouble),
      body:t(call.troubleBody),details:[t(call.window)],
      related:["voice-chat#voice-chat","devices#connect"]},
    {id:"voice",title:t(localeCopy.voiceSetup),
      body:t(localeCopy.downloadModel),
      related:["input#voice"]},
    {id:"report",title:t(localeCopy.reportProblem),
      body:t(localeCopy.reportGuide),
      commands:["macOS · ~/Library/Logs/Caffold/caffold.log",
        "macOS · ~/Library/Application Support/Caffold/data/diagnostics/stalls/",
        "Linux · journalctl --user -u caffold"]},
  ]});
}

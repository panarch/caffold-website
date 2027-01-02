import { copy as localeCopy } from "./help.locale.js";
import { copy as docs } from "./docs.locale.js";
import { copy as ref } from "./reference.locale.js";
import { copy as call } from "./voice-chat.locale.js";
import { translator } from "./locales.js";
import type {Locale} from "./content.js";
import type {Article} from "./reference.js";

export function maintenance(locale:Locale):Article[] {
  const t=translator(locale);
  const updates:Article = {id:"updates", title:t(docs.updates), sections:[
    {id:"data", title:t(ref.backup), body:t(ref.backupGuide),
      details:[t(localeCopy.notificationPrivacy),t(localeCopy.promptHistory),t(localeCopy.savedKeys)],
      related:["devices#manage","devices#push","permissions#decides","input#voice","voice-chat#call-data"]},
    {id:"backup", title:t(docs.beforeUpgrade), body:t(docs.beforeUpgradeGuide), details:[t(localeCopy.backupScope)]},
    {id:"check", title:t(ref.update), body:t(ref.updateGuide), image:"about",
      details:[t(localeCopy.rateLimit),t(localeCopy.updateRecovery),t(localeCopy.startupRecovery)],
      commands:["brew upgrade --cask panarch/tap/caffold"]},
    {id:"update", title:t(docs.afterUpgrade), body:t(docs.afterUpgradeGuide),
      details:[t(localeCopy.serverUpdate),t(localeCopy.browserAccess)],
      related:["troubleshooting#pairing","troubleshooting#pwa","updates#runtime"]},
    {id:"runtime", title:t(localeCopy.agentUpdates), body:t(localeCopy.restartRuntime),
      details:[t(localeCopy.automaticUpdates),t(localeCopy.restartCodex),t(localeCopy.updateClaude)],
      related:["agent-setup"]},
    {id:"recovery", title:t(ref.recovery), body:t(ref.recoveryGuide),
      related:["troubleshooting","troubleshooting#folder","troubleshooting#restore"]},
    {id:"uninstall", title:t(ref.uninstall), body:t(ref.uninstallGuide), details:[t(localeCopy.linuxData)]},
  ]};

  const troubleshooting:Article = {id:"troubleshooting",title:t(localeCopy.troubleshooting),sections:[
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
      related:["agents#cli","agent-setup","agents#missing"]},
    {id:"muse",title:t(localeCopy.museTrust),
      body:t(localeCopy.museSandbox),
      commands:["muse serve --listen --allow-workspace-trust"], related:["agent-setup#muse"]},
    {id:"board-location",title:t(localeCopy.missingBoard),
      body:t(localeCopy.boardLocation),related:["bots#manage","board#create","notes#files"]},
    {id:"no-report",title:t(localeCopy.noResponse),
      body:t(localeCopy.checkRequest),related:["board#issue","schedules#history","subscriptions#report"]},
    {id:"stuck",title:t(localeCopy.stalledTask),
      body:t(localeCopy.stalledGuide),
      related:["updates#runtime","permissions#manual"]},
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
  ]};
  return [updates,troubleshooting];
}

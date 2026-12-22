import { copy as localeCopy } from "./reference.locale.js";
import { translator, type DisplayLocale as Locale } from "./locales.js";
import {extendManual} from "./help.js";

export type Section = {
  id:string; title:string; body:string; image?:string; prompt?:string; recipient?:string;
  details?:string[]; steps?:string[]; commands?:string[]; related?:string[];
};
export type Article = {id:string; title:string; sections:Section[]};

// Preserve published fragments independently of grouping or page names.
export const destinations:Record<string,string>={
  host:"host#install", devices:"devices#connect",settings:"host#settings",
  agents:"agents#cli",permissions:"agents#permissions",browser:"agents#browser",
  start:"tasks#start",conversation:"tasks#conversation",plan:"tasks#plan",organize:"tasks#organize",fork:"tasks#fork",
  worktrees:"worktrees#isolate",archive:"worktrees#archive",
  bots:"bots#role",messages:"bots#messages",subscriptions:"subscriptions#subscribe",issues:"board#issue",layout:"board#layout",
  schedules:"schedules#create",runs:"schedules#history",push:"devices#push",
  notes:"notes#memory",files:"notes#files",
  review:"development#review",viewer:"development#viewer",symbols:"development#symbols",git:"development#git",terminal:"development#terminal",
  keyboard:"input#keyboard",voice:"input#voice",
  data:"updates#data",updates:"updates#backup",recovery:"updates#recovery",uninstall:"updates#uninstall",
};

export function reference(locale:Locale,core:Article[]) {
  const t = translator(locale);
  const find=(id:string)=>core.find(doc=>doc.id===id)!;
  const add=(id:string,title:string,body:string,image?:string):Section=>({id,title,body,image});
  const extra=(id:string,title:string,sections:Section[])=>core.push({id,title,sections});
  extra("host",t(localeCopy.host),[
    add("install",t(localeCopy.chooseHost),
      t(localeCopy.chooseHostGuide)),
    add("local",t(localeCopy.openLocally),
      t(localeCopy.openLocallyGuide)),
    add("settings",t(localeCopy.browserSettings),
      t(localeCopy.browserSettingsGuide),"settings-appearance")
  ]);
  find("agents").sections.push(
    add("missing",t(localeCopy.models),
      t(localeCopy.modelsGuide),"agents"),
    add("decides",t(localeCopy.autoApproval),
      t(localeCopy.autoApprovalGuide)),
    add("browser",t(localeCopy.browserProfiles),
      t(localeCopy.browserProfilesGuide),"settings-browser-use"));
  extra("tasks",t(localeCopy.tasks),[
    add("start",t(localeCopy.attachments),
      t(localeCopy.attachmentsGuide),"composer-attachments"),
    add("conversation",t(localeCopy.pendingInput),
      t(localeCopy.pendingInputGuide),"approval-card"),
    add("plan",t(localeCopy.plan),
      t(localeCopy.planGuide),"current-plan-checklist"),
    add("organize",t(localeCopy.sections),
      t(localeCopy.sectionsGuide),"task-menu"),
    add("existing",t(localeCopy.existingConversations),
      t(localeCopy.existingGuide),"section-detail"),
    add("fork",t(localeCopy.fork),
      t(localeCopy.forkGuide),"task-fork"),
    add("provider",t(localeCopy.provider),
      t(localeCopy.providerGuide),"task-handoff")
  ]);

  find("bots").sections.splice(2,0,add("messages",t(localeCopy.waiting),
    t(localeCopy.waitingGuide),"bot-trace"));
  find("worktrees").sections.push(add("restore",t(localeCopy.restore),
    t(localeCopy.restoreGuide),"task-details"));
  find("notes").sections.splice(1,0,add("versions",t(localeCopy.earlierText),
    t(localeCopy.earlierTextGuide)));
  extra("development",t(localeCopy.development),[
    add("review",t(localeCopy.changes),
      t(localeCopy.changesGuide),"diff-homepage"),
    add("viewer",t(localeCopy.files),
      t(localeCopy.filesGuide),"source-package"),
    add("symbols",t(localeCopy.definition),
      t(localeCopy.definitionGuide),"phone-menu"),
    add("git",t(localeCopy.compare),
      t(localeCopy.compareGuide),"git-compare"),
    add("terminal",t(localeCopy.shell),
      t(localeCopy.shellGuide),"terminal")
  ]);
  extra("input",t(localeCopy.input),[
    add("keyboard",t(localeCopy.typing),
      t(localeCopy.typingGuide),"action-hints"),
    add("scroll",t(localeCopy.scroll),
      t(localeCopy.scrollGuide),"keyboard-shortcuts"),
    add("voice",t(localeCopy.audio),
      t(localeCopy.audioGuide),"settings-voice-input")
  ]);

  find("updates").sections.unshift(add("data",t(localeCopy.backup),
    t(localeCopy.backupGuide)));
  find("updates").sections.splice(2,0,add("check",t(localeCopy.update),
    t(localeCopy.updateGuide),"about"));
  find("updates").sections.push(
    add("recovery",t(localeCopy.recovery),
      t(localeCopy.recoveryGuide)),
    add("uninstall",t(localeCopy.uninstall),
      t(localeCopy.uninstallGuide)));
  extendManual(locale,core);
  const groups:[string,string[]][]=[
    [t(localeCopy.botsGroup),["bots","board","subscriptions"]],
    [t(localeCopy.automationGroup),["schedules"]],
    [t(localeCopy.sharedGroup),["notes"]],
    [t(localeCopy.setupGroup),["host","devices"]],
    [t(localeCopy.agentsGroup),["agents"]],
    [t(localeCopy.tasksGroup),["tasks"]],
    [t(localeCopy.isolationGroup),["worktrees"]],
    [t(localeCopy.developmentGroup),["development"]],
    [t(localeCopy.inputGroup),["input"]],
    [t(localeCopy.maintenanceGroup),["updates","troubleshooting"]],
  ];
  return groups.flatMap(([group,ids])=>ids.map(id=>({...find(id),group})));
}


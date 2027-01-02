import { copy as walk } from "./walk.locale.js";
import { copy as localeCopy } from "./paths.locale.js";
import { translator, type DisplayLocale as Locale } from "./locales.js";

// A step may need more than one real view, e.g. the two independent diffs.
export const sequences:Record<string,string[][]>={
  pm:[["pm-issue"],["pm-choice"],["pm-report"]],
  parallel:[["parallel"],["diff-homepage","diff-translation"]],
  mobile:[["phone-diff"],["phone-definition","phone-request"]],
  weekly:[["weekly-issue","weekly-time"],["weekly-report"]],
  gathering:[["gathering-note"],["shopping"]],
};
export const featureShots:Record<string,string[]> = {
  task:["first-result","task-details"],
  attachments:["composer-attachments"],
  plan:["current-plan-checklist"],
  organize:["section-detail"],
  fork:["task-fork"],
  handoff:["task-handoff"],
  board:["board-review","closed"],
  issues:["pm-issue"],
  subscriptions:["subscriptions","pm-report"],
  files:["bot-files"],
  notes:["gathering-note"],
  calendar:["calendar","history"],
  diff:["diff-homepage"],
  "file-preview":["bot-files"],
  previews:["settings-previews"],
  symbols:["phone-definition","settings-language-servers"],
  git:["git-compare"],
  github:["github-pr"],
  terminal:["terminal"],
  keyboard:["action-hints","keyboard-shortcuts"],
  voice:["settings-voice-input"],
  "voice-chat":["phone-call","call-board","phone-dial","call-record"],
  notifications:["settings-notifications"],
  display:["settings-appearance","settings-fonts"],
  host:["settings-remote-access"],
  "device-access":["settings-devices"],
  permissions:["approval-card","settings-decision-model","command-approval"],
  browser:["settings-browser-use"],
  backup:["about","folder-recovery"],
  workspace:["board-map","board-review","pm-issue","bot-files"],
  bots:["bot-new","bot-delegate","subscriptions","pm-report"],
  anywhere:["diff-homepage","phone-diff","desktop-request","phone-request","phone-definition","settings-voice-input"],
  agents:["agents","parallel","approval-card","task-handoff"],
  development:["parallel","diff-homepage","phone-menu","terminal"],
  automation:["calendar","weekly-time","history","weekly-report"],
};

export function instructions(locale:Locale) {
  const t = translator(locale);
  return {
    parallel:t(localeCopy.parallelPaths),
    diff:t(localeCopy.separateViews),
    mobile:t(localeCopy.openDiff),
    definition:t(localeCopy.tapDefinition),
    weekly:t(localeCopy.weeklyIssue),
    gathering:t(localeCopy.openNote),
    reschedule:t(localeCopy.reschedulePrompt),
  };
}

export const entry:Record<string,string> = {pm:"board-review",walk:"walk-chat",parallel:"board-parallel",mobile:"board-mobile",weekly:"board-weekly-map",gathering:"board-gathering"};
export const outcome:Record<string,string> = {pm:"board-after",walk:"walk-note",parallel:"board-parallel-done",mobile:"board-mobile-done",weekly:"weekly-note",gathering:"board-gathering-done"};
export function context(locale:Locale) {
  const t = translator(locale);
  return {
    labels:[
      t(localeCopy.pmTitle),
      t(walk.label),
      t(localeCopy.parallelTitle),
      t(localeCopy.mobileTitle),
      t(localeCopy.weeklyTitle),
      t(localeCopy.gatheringTitle),
    ],
    setup:{
      pm:t(localeCopy.pmEntry),
      parallel:t(localeCopy.parallelEntry),
      mobile:t(localeCopy.mobileEntry),
      gathering:t(localeCopy.gatheringEntry),
      weekly:t(localeCopy.weeklyEntry),
    } as Record<string,string>,
    finish:{
      parallel:t(localeCopy.parallelOutcome),
      mobile:t(localeCopy.mobileOutcome),
      weekly:t(localeCopy.weeklyOutcome),
      gathering:t(localeCopy.gatheringOutcome),
    } as Record<string,string>
  };
}


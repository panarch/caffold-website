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
  workspace:["board-map","board-review","pm-issue"],
  bots:["bot-new","bot-delegate","bot-files","gathering-note"],
  anywhere:["diff-homepage","phone-diff","desktop-request","phone-request","action-hints","settings-voice-input"],
  agents:["agents","parallel","approval-card","task-handoff"],
  development:["parallel","diff-homepage","phone-menu","terminal"],
  automation:["weekly-time","automation","history","weekly-report"],
};

export function instructions(locale:Locale) {
  const t = translator(locale);
  return {
    parallel:t(localeCopy.parallelPaths),
    diff:t(localeCopy.separateViews),
    mobile:t(localeCopy.enableServer),
    definition:t(localeCopy.tapDefinition),
    weekly:t(localeCopy.weeklyIssue),
    sample:t(localeCopy.weeklySample),
    gathering:t(localeCopy.openNote),
    reschedule:t(localeCopy.reschedulePrompt),
  };
}

export const entry:Record<string,string> = {pm:"board-review",parallel:"board-parallel",mobile:"board-mobile",weekly:"board-weekly-map",gathering:"board-gathering"};
export const outcome:Record<string,string> = {pm:"board-after",parallel:"board-parallel-done",mobile:"board-mobile-done",weekly:"weekly-note",gathering:"board-gathering-done"};
export function context(locale:Locale) {
  const t = translator(locale);
  return {
    labels:[
      t(localeCopy.pmTitle),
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


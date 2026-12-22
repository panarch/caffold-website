import { copy as localeCopy } from "./content.locale.js";
import { displayLanguages, translator, type DisplayLocale } from "./locales.js";

export const languages = Object.keys(displayLanguages) as DisplayLocale[];
export type Locale = typeof languages[number];
export const agents = ["Codex", "Claude Code", "Grok", "Antigravity", "GitHub Copilot", "Muse Code"];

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
      id: "workspace", icon: "network", name: featureNames.workspace, use: "pm", doc: "board",
      title: t(localeCopy.workspaceTitle),
      intro: t(localeCopy.workspaceIntro),
      points: [
        t(localeCopy.workspaceCards),
        t(localeCopy.workspaceQueue),
        t(localeCopy.workspaceDecision),
      ],
    },
    {
      id: "bots", icon: "bot", name: featureNames.bots, use: "gathering", doc: "bots",
      title: t(localeCopy.botsTitle),
      intro: t(localeCopy.botsIntro),
      points: [
        t(localeCopy.botsTasks),
        t(localeCopy.botsMemory),
        t(localeCopy.botsNotes),
      ],
    },
    {
      id: "anywhere", icon: "smartphone", name: featureNames.anywhere, use: "mobile", doc: "devices",
      title: t(localeCopy.anywhereTitle),
      intro: t(localeCopy.anywhereIntro),
      points: [
        t(localeCopy.anywhereConnect),
        t(localeCopy.anywhereFiles),
        t(localeCopy.anywhereVoice),
      ],
    },
    {
      id: "agents", icon: "layers", name: featureNames.agents, use: "parallel", doc: "agents",
      title: t(localeCopy.agentsTitle),
      intro: t(localeCopy.agentsIntro),
      points: [
        t(localeCopy.agentsTask),
        t(localeCopy.agentsApproval),
        t(localeCopy.agentsSwitch),
      ],
    },
    {
      id: "development", icon: "git-branch", name: featureNames.development, use: "parallel", doc: "worktrees",
      title: t(localeCopy.developmentTitle),
      intro: t(localeCopy.developmentIntro),
      points: [
        t(localeCopy.developmentLayout),
        t(localeCopy.developmentDiff),
        t(localeCopy.developmentPreview),
      ],
    },
    {
      id: "automation", icon: "calendar-clock", name: featureNames.automation, use: "weekly", doc: "schedules",
      title: t(localeCopy.automationTitle),
      intro: t(localeCopy.automationIntro),
      points: [
        t(localeCopy.automationSchedule),
        t(localeCopy.automationClock),
        t(localeCopy.automationSample),
      ],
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

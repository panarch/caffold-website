import { copy as localeCopy } from "./docs.locale.js";
import {context, instructions} from "./paths.js";
import {reference} from "./reference.js";
import { content, type Locale } from "./content.js";

export function manual(locale: Locale) {
  const {t, cases, prompts} = content(locale);
  const story = (id:string) => cases.find(item => item.id===id)!;
  const pm = story("pm"), planner = story("gathering");
  const articles = reference(locale,[
    {
      id: "bots",
      title: t(localeCopy.bots),
      sections: [
        {
          id: "role", image:"bot-new", title: t(localeCopy.role),
          body: t(localeCopy.roleGuide),
        },
        {
          id: "delegate", image:"bot-delegate",
          title: t(localeCopy.delegate),
          body: t(localeCopy.delegateGuide),
        },
        {
          id: "handoff", title: t(localeCopy.changeAgent),
          body: t(localeCopy.changeAgentGuide),
        },
        {
          id: "manage", title: t(localeCopy.manageBots),
          body: t(localeCopy.moveGuide),
        },
      ],
    },
    {
      id: "board", title: t(localeCopy.board),
      sections: [
        {
          id: "create", title: t(localeCopy.create),
          body: t(localeCopy.createGuide),
          image:"board-map",
        },
        {
          id: "layout", title: t(localeCopy.layout),
          image:"board-review",
          body: t(localeCopy.layoutGuide),
        },
        {
          id:"labels", image:"board-after", title:t(localeCopy.labels),
          body:t(localeCopy.labelsGuide),
        },
        {
          id: "issue", title: t(localeCopy.linkedTask),
          image:"pm-issue",
          body: t(localeCopy.linkedTaskGuide),
        },
        {
          id:"follow",image:"weekly-issue",title:t(localeCopy.linkOrSubscribe),
          body:t(localeCopy.linkGuide),
          prompt:t(localeCopy.schedulePrompt),
        },
        {
          id: "close", image:"closed", prompt:t(localeCopy.reopenPrompt), title: t(localeCopy.closed),
          body: t(localeCopy.closedGuide),
        },
      ],
    },
    {
      id: "subscriptions", title: t(localeCopy.subscriptions),
      sections: [
        {
          id: "subscribe", image:"subscriptions", title: t(localeCopy.subscribe),
          body: t(localeCopy.subscribeGuide),
        },
        {
          id: "report", image:"pm-report", title: t(localeCopy.report),
          body: t(localeCopy.reportGuide),
        },
        {
          id: "unsubscribe", title: t(localeCopy.unsubscribe),
          body: t(localeCopy.unsubscribeGuide),
        },
      ],
    },
    {
      id: "notes", title: t(localeCopy.notes),
      sections: [
        {
          id: "memory", image:"gathering-note", title: t(localeCopy.memory),
          body: t(localeCopy.memoryGuide),
        },
        {
          id: "files", image:"bot-files", title: t(localeCopy.original),
          body: t(localeCopy.originalGuide),
        },
      ],
    },
    {
      id: "schedules", title: t(localeCopy.schedules),
      sections: [
        {
          id: "create", image:"automation", title: t(localeCopy.repeat),
          body: t(localeCopy.repeatGuide),
        },
        {
          id: "calendar", image:"calendar", title:t(localeCopy.calendar),
          body: t(localeCopy.calendarGuide),
        },
        {
          id: "history", image:"history", title: t(localeCopy.history),
          body: t(localeCopy.historyGuide),
        },
        {
          id: "cancel", title: t(localeCopy.cancel),
          body: t(localeCopy.cancelGuide),
        },
      ],
    },
    {
      id: "devices", title: t(localeCopy.phone),
      sections: [
        {
          id: "connect", image:"settings-remote-access", title: t(localeCopy.host),
          body: t(localeCopy.hostGuide),
        },
        {
          id: "push", image:"settings-notifications", title: t(localeCopy.notifications),
          body: t(localeCopy.notificationsGuide),
        },
      ],
    },
    {
      id: "worktrees", title: t(localeCopy.worktrees),
      sections: [
        {
          id: "isolate", image:"parallel", title: t(localeCopy.isolate),
          body: t(localeCopy.isolateGuide),
        },
        {
          id: "definition", image:"phone-definition", title: t(localeCopy.definition),
          body: t(localeCopy.definitionGuide),
        },
        {
          id: "archive", image:"branch-homepage", title: t(localeCopy.archive),
          body: t(localeCopy.archiveGuide),
        },
      ],
    },
    {
      id: "agents", title: t(localeCopy.agents),
      sections: [
        {
          id: "cli", image:"settings-copilot", title: t(localeCopy.signIn),
          body: t(localeCopy.signInGuide),
        },
        {
          id: "permissions", image:"approval-card", title: t(localeCopy.approval),
          body: t(localeCopy.approvalGuide),
        },
      ],
    },
    {
      id: "updates", title: t(localeCopy.updates),
      sections: [
        {
          id: "backup", title: t(localeCopy.beforeUpgrade),
          body: t(localeCopy.beforeUpgradeGuide),
        },
        {
          id: "update", title: t(localeCopy.afterUpgrade),
          body: t(localeCopy.afterUpgradeGuide),
        },
      ],
    },
  ]);
  // Keep examples with the searchable article. The recipient is never copied with the message.
  const requests: Record<string, [string, string]> = {
    "bots#role": [prompts.bot, prompts.role],
    "bots#delegate": [pm.to, pm.prompt],
    "bots#messages": [pm.to, t(localeCopy.followUpPrompt)],
    "board#create": [pm.to, prompts.organize],
    "board#layout": [pm.to, prompts.order],
    "board#labels": [pm.to, t(localeCopy.closePrompt)],
    "subscriptions#subscribe": [pm.to, t(localeCopy.subscribePrompt)],
    "subscriptions#report": [pm.to, t(localeCopy.followPrompt)],
    "schedules#create": [pm.to, story("weekly").prompt],
    "schedules#cancel": [pm.to, instructions(locale).reschedule],
    "notes#memory": [planner.to, planner.prompt],
    "notes#files": [pm.to, prompts.brief],
    "development#review": [prompts.agent, prompts.branch],
    "tasks#plan": [prompts.agent, t(localeCopy.planPrompt)],
    "worktrees#isolate": [pm.to, context(locale).setup.parallel],
  };
  for (const doc of articles) for (const section of doc.sections) {
    const example = requests[doc.id + "#" + section.id];
    if (example) [section.recipient, section.prompt] = example;
  }
  return articles;
}

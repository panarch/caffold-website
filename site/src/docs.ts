import {copy as localeCopy} from "./docs.locale.js";
import {copy as ref} from "./reference.locale.js";
import {copy as help} from "./help.locale.js";
import {copy as indexCopy} from "./explore.locale.js";
import {context, instructions} from "./paths.js";
import {setup, agentGuides, work, type Article} from "./reference.js";
import {controls} from "./controls.js";
import {maintenance} from "./help.js";
import {content, type Locale} from "./content.js";

export function manual(locale: Locale) {
  const {t, cases, prompts} = content(locale);
  const story = (id:string) => cases.find(item => item.id===id)!;
  const pm = story("pm"), planner = story("gathering");
  const collaboration: Article[] = [
    {
      id: "bots",
      title: t(localeCopy.bots),
      sections: [
        {
          id: "role", image:"bot-new", title: t(localeCopy.role),
          body: t(localeCopy.roleGuide), details: [t(help.createBot)],
          related: ["agents#choices","voice-chat#call"],
        },
        {
          id: "delegate", image:"bot-delegate",
          title: t(localeCopy.delegate),
          body: t(localeCopy.delegateGuide),
        },
        {
          id: "messages", title: t(ref.waiting), image: "bot-trace",
          body: t(ref.waitingGuide),
        },
        {
          id: "handoff", title: t(localeCopy.changeAgent),
          body: t(localeCopy.changeAgentGuide),
        },
        {
          id: "manage", title: t(localeCopy.manageBots),
          body: t(localeCopy.moveGuide),
          details: [t(help.deleteBot), t(help.deleteWorkspace)], related: ["schedules#cancel","notes#files"],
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
          body: t(localeCopy.layoutGuide), details: [t(help.emptyList), t(help.nestedBoxes)],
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
          body: t(localeCopy.cancelGuide), details: [t(help.editSchedule)],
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
          id: "details", title: t(localeCopy.noteDetails), body: t(help.noteDetails),
        },
        {
          id: "versions", title: t(ref.earlierText), body: t(ref.earlierTextGuide),
        },
        {
          id: "files", image:"bot-files", title: t(localeCopy.original),
          body: t(localeCopy.originalGuide), related: ["notes#versions"],
        },
      ],
    },
  ];

  // The directory, sidebar, article pager and static page inventory share this order.
  const group = (name:string, docs:Article[]) => docs.map(doc => ({...doc, group:name}));
  const articles = [
    ...group(t(ref.setupGroup), setup(locale)),
    ...group(t(ref.agentsGroup), agentGuides(locale)),
    ...group(t(ref.tasksGroup), work(locale)),
    ...group(t(indexCopy.coordinate), collaboration),
    ...group(t(ref.inputGroup), controls(locale)),
    ...group(t(ref.maintenanceGroup), maintenance(locale)),
  ];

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

import { copy } from "./controls.locale.js";
import { copy as feature } from "./explore.locale.js";
import { copy as call } from "./voice-chat.locale.js";
import { translator, type DisplayLocale } from "./locales.js";
import type { Article } from "./reference.js";

export function controls(locale:DisplayLocale):Article[] {
  const t=translator(locale);
  return [
    {id:"keyboard",title:t(feature.keyboard),sections:[
      {id:"keyboard",title:t(copy.actions),body:t(copy.actionHints),
        details:[t(copy.hintKeys),t(copy.coveredHints),t(copy.clearFocus)],image:"action-hints"},
      {id:"scroll",title:t(copy.scroll),body:t(copy.scrollKeys)},
      {id:"switch",title:t(copy.switcher),body:t(copy.switchKeys),
        image:"switcher",related:["tasks#organize"]},
      {id:"code",title:t(copy.symbols),body:t(copy.symbolKeys),
        related:["development#symbols"]},
      {id:"shortcuts",title:t(copy.shortcuts),body:t(copy.settings),
        details:[t(copy.panel),t(copy.terminal)],image:"keyboard-shortcuts",
        related:["development#terminal"]},
    ]},
    {id:"input",title:t(feature.voice),sections:[
      {id:"voice",title:t(copy.provider),body:t(copy.transcribe),
        details:[t(copy.whisper),t(copy.cloud),t(copy.keys)],image:"settings-voice-input",
        related:["voice-chat#voice-chat"]},
      {id:"record",title:t(copy.record),body:t(copy.microphone),
        details:[t(copy.selection)],image:"voice-recording"},
      {id:"send",title:t(copy.send),body:t(copy.stop),
        details:[t(copy.submit),t(copy.cancel)],
        related:["troubleshooting#voice","voice-chat#call-input"]},
      {id:"keywords",title:t(copy.keywords),body:t(copy.vocabulary)},
    ]},
    {id:"voice-chat",title:t(call.name),sections:[
      {id:"voice-chat",title:t(call.setup),body:t(call.distinction),
        details:[t(call.setupBody),t(copy.keys),t(copy.menu)],image:"settings-voice-chat",
        related:["voice-chat#call","voice-chat#call-data","input#voice"]},
      {id:"call",title:t(call.dial),body:t(call.dialBody),
        details:[t(call.preview),t(call.previewReuse),t(call.start),t(copy.connection)],image:"call-contacts",
        related:["devices#connect","troubleshooting#voice-chat"]},
      {id:"call-controls",title:t(copy.callBar),body:t(call.controlsBody),
        details:[t(call.window)],image:"call-board"},
      {id:"call-delegate",title:t(call.delegate),body:t(call.delegateBody),
        related:["bots#delegate","voice-chat#call-history"]},
      {id:"call-pip",title:t(call.picture),body:t(call.pictureBody),
        details:[t(call.pictureSupport)]},
      {id:"call-device",title:t(call.device),body:t(call.deviceBody),
        related:["troubleshooting#voice-chat"]},
      {id:"call-input",title:t(call.dictation),body:t(call.dictationBody),
        details:[t(call.dictationEnd)],related:["input#record"]},
      {id:"call-approval",title:t(call.approval),body:t(call.approvalBody),
        details:[t(call.pause),t(call.ownApproval)],related:["permissions#manual"]},
      {id:"call-data",title:t(call.privacy),body:t(call.privacyBody),
        details:[t(call.retention)],related:["voice-chat#call-history"]},
      {id:"call-history",title:t(call.manageHistory),body:t(call.historyBody),
        details:[t(call.deleteDay)],image:"call-record"},
    ]},
  ];
}

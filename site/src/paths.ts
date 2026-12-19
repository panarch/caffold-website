import {content, type Locale} from "./content.js";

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
  const {t}=content(locale);
  return {
    parallel:t("각 작업의 작업 상세 정보에서 경로와 브랜치를 펼칩니다. 이름이 같거나 같은 폴더라면 수정 전에 멈추세요. 한쪽의 작업 트리 → 변경 사항에서 파일을 열고, 대화로 돌아와 반대쪽 Task에서도 반복하세요.","Expand the path and branch in each Task’s details. Stop before editing if they match. Open Working Tree → Changes in each Task and select the changed file.","وسّع المسار والفرع في تفاصيل المهمتين وتوقف إذا تطابقا. افتح شجرة العمل ثم التغييرات واختر الملف في كل مهمة."),
    diff:t("각각 따로 연 두 화면입니다. 변경 파일이 섞였다면 병합하지 말고 어느 트리에서 수정했는지 두 담당자에게 다시 확인하세요.","These are separate views. If changes overlap, ask both Tasks to confirm their working directories before merging.","هاتان شاشتان منفصلتان. إذا تداخلت التعديلات فتحقق من مجلد كل مهمة قبل الدمج."),
    mobile:t("호스트의 ‘설정 → 언어 서버’와 ‘작업 상세 정보’에서 이 저장소의 TypeScript 서버를 켜고 준비 상태를 확인하세요. 폰으로 홈페이지 레이아웃 → 작업 트리 → 변경 사항에서 src/Homepage.tsx를 여세요.","Enable the TypeScript server in Settings → Language Servers and in Task details for this repository. On your phone open Homepage layout → Working Tree → Changes → src/Homepage.tsx.","فعّل خادم TypeScript في الإعدادات ثم خوادم اللغة وفي تفاصيل المهمة للمستودع. افتح تخطيط الصفحة الرئيسية ثم شجرة العمل ثم التغييرات ثم src/Homepage.tsx على الهاتف."),
    definition:t("변경 후 4행의 ProductVideo를 눌러 ‘정의로 이동’을 선택하세요. Player를 확인한 다음 대화로 돌아와 아래 요청을 보내세요. PR 또는 삭제된 줄에서는 현재 파일을 열어 다시 시도하세요.","Tap ProductVideo on new line 4 and choose Go to definition. Inspect Player, then return to the same conversation. From a PR or deleted line, open the current file first.","اضغط ProductVideo في السطر الجديد 4 واختر انتقل إلى التعريف. راجع Player وعد للمحادثة. من طلب دمج أو سطر محذوف افتح الملف الحالي أولا."),
    weekly:t("Caffold PM의 보드에서 Codex CLI 점검을 열고 ‘연결된 일정’에서 ‘월요일 · Codex CLI’를 누르세요. 시작일과 다음 실행이 의도한 월요일인지, 시간대와 요청 원문이 맞는지 확인하세요.","In Caffold PM open Board → Codex CLI check → Linked schedules. Check the first and next Mondays, time zone and prompt.","افتح اللوحة ثم فحص Codex CLI ثم الجداول المرتبطة لدى Caffold PM. تحقق من أول موعد والموعد التالي والمنطقة الزمنية ونص الطلب."),
    sample:t("아래는 예약 전에 요청한 예시 보고입니다. A와 B는 가상 버전이며 실제 릴리즈 내용이 아닙니다. 기준일과 출처가 없으면 먼저 확인하고, 검증 전에는 업데이트를 승인하지 마세요.","This sample was requested before scheduling. A and B are simulated versions. Verify dates and sources before approving any upgrade.","هذا نموذج قبل الجدولة. النسختان A وB افتراضيتان. راجع التاريخ والمصدر قبل الموافقة على التحديث."),
    gathering:t("노트에서 Bots 폴더를 펼쳐 ‘모임 계획’을 여세요. 경로와 인원이 맞으면 링크를 복사해 다른 봇의 대화에 붙입니다. 두 봇이 읽고 바꿔도 되는 집계만 남기세요.","Open Notes → Bots → Gathering plan. Check the headcount and paste the link into the other bot’s conversation. Use only totals both bots may read and edit.","افتح الملاحظات ثم Bots ثم خطة اللقاء. تحقق من العدد والصق الرابط في محادثة البوت الآخر. شارك فقط إجماليات يمكن للبوتين قراءتها وتعديلها."),
    reschedule:t("아침엔 회의가 있어. 월요일 점검을 오후 2시로 옮겨 줘.", "I have a morning meeting. Move Monday’s check to 2 pm.", "لدي اجتماع صباحًا. انقل فحص الاثنين إلى الثانية ظهرًا."),
  };
}

export const entry:Record<string,string> = {pm:"board-review",parallel:"board-parallel",mobile:"board-mobile",weekly:"board-weekly-map",gathering:"board-gathering"};
export const outcome:Record<string,string> = {pm:"board-after",parallel:"board-parallel-done",mobile:"board-mobile-done",weekly:"weekly-note",gathering:"board-gathering-done"};
export function context(locale:Locale) {
  const {t}=content(locale);
  return {
    labels:[
      t("PM과 시안 결정하기","Choose a layout","اختيار التصميم"),
      t("두 작업 병행하기","Parallel Tasks","مهمتان بالتوازي"),
      t("이어서 코드 검토하기","Review across devices","المراجعة عبر الأجهزة"),
      t("매주 변경 확인하기","Weekly checks","فحوص أسبوعية"),
      t("두 봇과 모임 준비하기","Plan a gathering","تخطيط لقاء"),
    ],
    setup:{
      pm:t("처음이라면 ‘작업’에서 사이트 폴더로 작업을 한 번 열어 두세요. ‘봇’에서 웹사이트 진행을 맡은 봇의 대화에 원하는 결과를 적습니다. 예시 프로젝트 이름은 내 폴더 이름으로 바꿔 주세요.", "First open a task in your site folder under Tasks. In Bots, tell your project bot what you want. Replace the sample project name with your folder name.", "افتح مهمة في مجلد الموقع ضمن «المهام». أخبر بوت المشروع في «الروبوتات» بهدفك. استبدل اسم المشروع باسم مجلدك."),
      parallel:t("홈 시안과 독일어 번역을 동시에 진행하고 싶어. 서로 파일이 섞이지 않게 나눠 맡기고 누가 맡았는지 알려 줘.", "I want the homepage and German translation done in parallel. Assign them separately so the changes stay apart and tell me who has each one.", "وزّع الصفحة الرئيسية والترجمة الألمانية بالتوازي دون خلط التعديلات وأخبرني من يتولى كل جزء."),
      mobile:t("‘모바일 시안 선택’에서 ‘홈페이지 레이아웃’을 열면 책상에서 보던 작업이 이어집니다. 폰은 접속 기기이고 390px은 확인할 페이지의 너비입니다.", "Open “Homepage layout” from “Choose a mobile layout” on any device connected to the same host. 390 px is the test width, independent of the phone you use.", "افتح «تخطيط الصفحة الرئيسية» من «اختيار تصميم الهاتف» على أي جهاز متصل بالمضيف نفسه. 390 بكسل هو عرض الاختبار."),
      gathering:t("주문 수량부터 정하면 인원이 바뀔 때 다시 계산해야 합니다. 우선 모임 준비 봇에게 확정된 인원만 전합니다.", "Start with the confirmed headcount. The shopping bot can calculate quantities later.", "أخبر المنظّم بالعدد المؤكد أولًا. يحسب بوت التسوق الكميات لاحقًا."),
      weekly:t("여기서는 Codex만 매주 살펴봅니다. 봇이 공식 변경 기록과 지난 버전을 볼 수 있어야 합니다. 기기로 알림을 받으려면 그 브라우저에서 먼저 허용하세요.", "Only Codex gets a weekly check here. The bot needs the official release notes and a previous version. Allow notifications in the browser where you want alerts.", "يُفحص Codex وحده أسبوعيًا. يحتاج البوت لسجل الإصدارات الرسمي والإصدار السابق. اسمح بالتنبيهات في المتصفح المطلوب."),
    } as Record<string,string>,
    finish:{
      parallel:t("두 파일 다 봤어. 이제 두 건 모두 검토 중으로 옮겨 줘.", "I’ve seen both files. Move both cards to In review.", "راجعت الملفين. انقل البطاقتين إلى قيد المراجعة."),
      mobile:t("보내온 화면에서 재생 버튼이 보이면 검사도 완료로 옮겨 줘.", "If the play button is visible in the screenshot, mark the check done.", "إذا ظهر زر التشغيل في اللقطة فضع علامة اكتمال على الفحص."),
      weekly:t("이 예시의 다음 확인은 12월 21일입니다. 그날 제출 기록만 있다면 대화에서 실패나 승인 대기를 확인하세요. 주기를 바꾸려면 같은 PM에게 요청하세요.","Check again on 21 December. If only submission is recorded, look for errors or pending approvals. Ask the same PM to change the interval.","تحقق مجددا في 21 ديسمبر. إذا سجل الإرسال فقط فابحث عن أخطاء أو موافقات معلقة. اطلب تعديل التكرار من المدير نفسه."),
      gathering:t("장보기 봇은 목록을 만들었습니다. 모임 보드에서 인원과 목록을 완료로 옮긴 건 모임 준비 봇입니다. 구매는 아직 남았습니다.", "The shopping bot made the list. The planner marked the count and list done on its own board. The purchase is still open.", "أعدّ بوت التسوق القائمة. علّم المنظّم العدد والقائمة كمكتملين على لوحته. بقي الشراء."),
    } as Record<string,string>
  };
}


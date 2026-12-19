import {context, instructions} from "./paths.js";
import {reference} from "./reference.js";
import { content } from "./content.js";
import type { Locale } from "./content.js";
export function manual(locale: Locale) {
  const {t, cases, prompts} = content(locale);
  const story = (id:string) => cases.find(item => item.id===id)!;
  const pm = story("pm"), planner = story("gathering");
  const team = t("봇과 보드", "Bots and boards", "البوتات واللوحات");
  const setup = t("작업 환경", "Your workspace", "بيئة العمل");
  const automation = t("예약과 알림", "Automation", "الجدولة والإشعارات");
  const task = t("Task와 코드", "Tasks and code", "المهام والشيفرة");
  const articles = reference(locale,[
    {
      id: "bots", group: team,
      title: t("봇에게 일 맡기기", "Delegate to a bot", "تفويض العمل لبوت"),
      sections: [
        {
          id: "role", image:"bot-new", title: t("역할 정하기", "Choose a role", "تحديد الدور"),
          body: t("왼쪽 아래 봇을 누르세요. 목록 위 + (새 봇)를 누르면 프로젝트 선택 없이 시작할 수 있습니다. 모델과 승인 방식을 확인하고 첫 메시지에 이름과 역할을 적어 보내세요. 목록에 새 봇이 생기면 그 대화를 이어 갑니다. 프로젝트를 조율하는 PM도 한 가지 예입니다. 봇은 자체 폴더에서 대화하고, 프로젝트 파일 작업은 지정한 섹션의 Task에 맡깁니다.", "Choose Bots → + (New bot). No project is needed. Check the model and permissions and send the name and job in the first message. A project manager is one example. The bot works in its own folder and delegates project changes to a Task in a Section.", "افتح «الروبوتات» وحدد الاسم والدور في الرسالة الأولى. إدارة المشروع مثال على ذلك. يعمل البوت في مجلده ويفوض تعديلات المشروع إلى مهمة في قسم محدد."),
        },
        {
          id: "delegate", image:"bot-delegate",
          title: t("봇이 맡긴 작업은 어디서 볼 수 있나요?", "Who works on your project?", "من ينفذ عمل المشروع؟"),
          body: t("프로젝트 폴더를 처음 쓴다면 ‘작업’에서 그 폴더로 작업을 한 번 여세요. 이제 PM과의 대화에서 폴더 이름과 원하는 결과를 말하면 됩니다. PM은 시안 준비를 에이전트에게 맡겼습니다. 답변 속 ‘홈페이지 레이아웃’을 누르면 시안 두 개를 볼 수 있습니다.", "For a new folder, first open a task there under Tasks. Tell the PM what you want. In this example, “Homepage layout” in the reply opens the conversation where the PM asked for two designs.", "افتح مهمة بالمجلد الجديد في «المهام» أولًا. أخبر المدير بهدفك. يفتح «تخطيط الصفحة الرئيسية» في الرد المحادثة التي طُلب فيها التصميمان."),
        },
        {
          id: "handoff", title: t("다른 에이전트로 이어가기", "Change agents", "تغيير الوكيل"),
          body: t("새 봇은 이전 대화를 요약하고 기다립니다. 기존 요청의 답장과 보드·구독·예약은 원래 봇에 남습니다. 원래 봇을 삭제하기 전에 파일과 남은 일정을 확인하세요.", "The new bot summarizes the conversation and waits. Replies, board, subscriptions and schedules stay with the original bot. Check its Files and schedules before deleting it.", "يلخص البوت الجديد المحادثة وينتظر. تظل الردود واللوحة والاشتراكات والجداول مع البوت الأصلي. راجع ملفاته وجداوله قبل حذفه."),
        },
      ],
    },
    {
      id: "board", group: team, title: t("보드와 이슈", "Boards and issues", "اللوحات والبطاقات"),
      sections: [
        {
          id: "create", title: t("봇에게 홈페이지 개편 맡기기", "Ask your bot to plan a homepage update", "اطلب من البوت تنظيم تحديث الصفحة"),
          body: t("‘봇’에서 프로젝트를 맡은 봇을 열고 대화에 아래처럼 적어 보세요. 봇이 답하면 같은 봇의 ‘보드’를 누릅니다. 비어 있다면 봇 이름과 답변이 끝났는지부터 살펴보세요.", "Open your project bot in Bots and send a message like this one. After its reply, open its Board. If it’s empty, check the bot’s name and whether it has finished replying.", "راسل بوت المشروع في «الروبوتات». بعد الرد افتح «اللوحة» للبوت نفسه. إن كانت فارغة فتحقق من اسمه واكتمال الرد."),
          image:"board-map",
        },
        {
          id: "layout", title: t("검토 순서를 바꾸고 싶을 때", "Change the review order", "تغيير ترتيب المراجعة"),
          image:"board-review",
          body: t("같은 대화에서 태블릿도 보고 싶다고 말해 보세요. 이번에는 봇이 두 카드를 박스에서 꺼내 검토 순서대로 리스트에 담았습니다. 카드는 리스트에 들어가면 박스에서 빠집니다. 긴 리스트는 ‘전체 보기’로 펼칩니다.", "Continue the same chat. Here the bot moved both cards out of the box and into an ordered list. A card leaves its box when it joins a list. Open View all for a long list.", "تابع في المحادثة نفسها. رتّب البوت البطاقتين. تغادر البطاقة الإطار عند دخولها القائمة. وسّع القائمة لرؤية الكل."),
        },
        {
          id:"labels", image:"board-after", title:t("검수 순서와 라벨 읽기","Read the queue and labels","افهم الترتيب والتصنيفات"),
          body:t("이 예시에서 봇은 검토할 일과 끝난 일을 나란히 놓아 칸반을 만들었습니다. ‘상태’를 ‘영역’보다 먼저 보여 달라고 하면 ‘결정 필요’가 ‘디자인’ 앞에 옵니다. 시안과 폰 검사가 끝나면 이렇게 이어 갑니다.", "Here the bot made a Kanban with review and finished lists. Ask for Status before Area to see Needs decision before Design. After testing the layout on a phone, tell the bot what’s done.", "أنشأ البوت لوحة كانبان. اطلب تقديم الحالة على المجال لعرض بانتظار قرار قبل تصميم. بعد الاختبار أخبره بما اكتمل."),
        },
        {
          id: "issue", title: t("담당자 찾기", "Find the linked Task", "العثور على المهمة المرتبطة"),
          image:"pm-issue",
          body: t("봇의 보드에서 카드를 누르세요. 설명 위에서 연결된 Task와 예약을 찾을 수 있습니다. 다른 봇과 Task도 보드를 읽을 수 있습니다. 변경은 그 보드의 봇에게 부탁하세요.", "Open a card on the bot’s Board. Its linked Task and schedules sit above the description. Other bots and Tasks can read the board. Ask its owner bot for changes.", "افتح بطاقة في اللوحة. تظهر المهمة والجداول فوق الوصف. يمكن للبوتات والمهام الأخرى قراءة اللوحة. اطلب التغييرات من البوت المالك."),
        },
        {
          id:"follow",image:"weekly-issue",title:t("연결·구독·예약 구별하기","Link, subscribe or schedule?","الربط أم الاشتراك أم الجدولة؟"),
          body:t("이슈에 Task를 연결하면 사용자가 그 대화로 이동할 수 있습니다. 구독은 봇이 그 Task의 턴 완료와 실패를 받는 절차라서 일을 보내기 전에 따로 부탁합니다. 예약은 정해진 시점에 새 요청을 제출합니다. 연결된 예약을 눌러 다음 시각을 확인하고 실행 뒤에는 대화에서 결과를 읽으세요.", "A link opens a conversation. Ask the bot to subscribe before sending work so it hears about completions and failures. A schedule submits a prompt at a chosen time. Open the linked schedule for timing and the conversation for the actual result.", "يفتح الرابط المحادثة. اطلب الاشتراك قبل إرسال العمل لتصل أخبار الإكمال والفشل. يرسل الجدول طلبا في وقت محدد. راجع الوقت في الجدول والنتيجة في المحادثة."),
          prompt:t("Codex CLI 점검을 언제 하는지 보드에서도 보고 싶어.", "Show me on the board when the Codex CLI check runs.", "أظهر لي على اللوحة موعد فحص Codex CLI."),
        },
        {
          id: "close", image:"closed", prompt:t("닫힌 시안 이슈를 찾아 검토 중 첫 번째로 다시 열어 줘. 예약은 바꾸지 마.", "Reopen the closed design issue first in In review. Leave schedules unchanged.", "أعد فتح بطاقة التصميم المغلقة أول قيد المراجعة دون تغيير الجداول."), title: t("이슈를 닫은 뒤", "After closing an issue", "بعد إغلاق البطاقة"),
          body: t("봇에게 처리한 이슈를 닫아 달라고 하세요. 보드 → 닫힌 이슈에서 제목을 찾아 상세를 엽니다. 닫으면 위치가 비워지고 연결과 예약은 남습니다. 다시 열 때는 새 위치나 리스트를 알려 주세요. 닫힌 이슈를 삭제해도 남은 예약은 따로 취소해야 합니다.", "Ask the bot to close the issue. Find it in Board → Closed issues. Closing frees the position and keeps links and schedules. Specify a new position or list when reopening. Even deleting a closed issue leaves the schedule running until canceled.", "يحرر الإغلاق الموضع وتبقى الروابط والجداول. حدد موضعا أو قائمة عند إعادة الفتح. حتى بعد حذف البطاقة المغلقة يجب إلغاء الجدول بشكل مستقل."),
        },
      ],
    },
    {
      id: "subscriptions", group: team, title: t("Task 구독과 보고", "Task subscriptions", "الاشتراك في المهام"),
      sections: [
        {
          id: "subscribe", image:"subscriptions", title: t("일을 보내기 전에 구독하기", "Subscribe before delegating", "الاشتراك قبل التفويض"),
          body: t("PM이 작업 결과까지 챙겼으면 할 때는 일을 맡기기 전에 한마디 덧붙이세요. PM이 해당 작업을 구독하면 작업이 끝나거나 실패했을 때 소식을 받습니다. PM 대화 상단의 ‘구독한 작업’에 이름이 있으면 준비된 겁니다.", "Linking a Task to an issue gives you a way to open it. To keep track, ask the bot to subscribe before sending work. Check Subscribed Tasks in the bot header.", "يوفر ربط المهمة بالبطاقة طريقة لفتحها. لمتابعتها اطلب من البوت الاشتراك قبل إرسال العمل. راجع المهام المُتابَعة أعلى المحادثة."),
        },
        {
          id: "report", image:"pm-report", title: t("결과 확인하기", "Verify the outcome", "التحقق من النتيجة"),
          body: t("예시에서는 아래 한마디로 PM이 작업을 구독했습니다. 이후 사용자가 담당 작업에 직접 답해도 PM은 응답이 끝나거나 실패하면 소식을 받습니다. 승인 대기와 중단은 제외되며 재시작 때 알림을 놓칠 수 있습니다. 검수 통과 여부는 대화의 보고와 실제 파일을 대조하세요.", "Direct messages keep the subscription active. The bot receives turn completions and failures, excluding approval waits and interruptions. Events may be lost on restart. Verify the report against the files.", "يستمر الاشتراك عند الحديث المباشر. يتلقى البوت أحداث اكتمال الجولة وفشلها دون انتظار الموافقة أو المقاطعة. قد تفقد أحداث عند إعادة التشغيل. قارن التقرير بالملفات."),
        },
        {
          id: "unsubscribe", title: t("구독 해제와 보관", "Unsubscribe and archive", "إلغاء الاشتراك والأرشفة"),
          body: t("그만 따라가려면 해당 봇에 구독 해제를 부탁하세요. Task를 보관하면 모든 봇의 구독이 끝납니다. 복원한 뒤에는 다시 구독을 요청하세요.", "Ask the bot to unsubscribe when finished. Archiving the Task ends all bot subscriptions. Subscribe again after restoring.", "اطلب من البوت إلغاء الاشتراك عند الانتهاء. تنهي الأرشفة جميع الاشتراكات. اطلب الاشتراك مجددا بعد الاستعادة."),
        },
      ],
    },
    {
      id: "notes", group: team, title: t("공유 노트와 파일", "Shared Notes and Files", "الملاحظات والملفات المشتركة"),
      sections: [
        {
          id: "memory", image:"gathering-note", title: t("공동 기억의 범위", "Shared memory", "نطاق الذاكرة المشتركة"),
          body: t("모든 Task가 같은 노트를 읽습니다. 이름이 정확히 Bots인 최상위 폴더는 기존 폴더까지 봇들이 공동 편집·병합·삭제합니다. 함께 정리할 자료만 여기에 두세요. 봇은 다른 봇의 대화 이력도 읽을 수 있습니다.", "All Tasks can read the same Notes. Bots jointly edit, merge and delete content in every top-level folder named exactly Bots, including existing folders. Keep only shared material there. Bots can also read one another’s histories.", "تقرأ المهام الملاحظات نفسها. تعدل البوتات وتدمج وتحذف محتويات كل مجلد رئيسي اسمه Bots بما فيه الموجود مسبقا. ضع فيه المواد المشتركة فقط. يمكن للبوتات قراءة محادثات بعضها أيضا."),
        },
        {
          id: "files", image:"bot-files", title: t("원본 남기기", "Keep the original", "الاحتفاظ بالأصل"),
          body: t("PM에게 검토 결과를 파일로 남겨 달라고 하면 나중에 그 봇의 ‘파일’에서 열어 볼 수 있습니다. 첨부한 원본도 보관하려면 함께 복사해 달라고 하세요. 봇 삭제 시 파일도 사라지고 공유 노트는 남습니다.", "Ask an agent to edit or restore a Note. To find an attachment later, ask the bot to copy it into Files. Deleting the bot removes its Files and keeps shared Notes.", "اطلب من الوكيل تعديل الملاحظة أو استعادتها. اطلب نسخ المرفق إلى الملفات للرجوع إليه لاحقا. يؤدي حذف البوت إلى إزالة ملفاته وتبقى الملاحظات المشتركة."),
        },
      ],
    },
    {
      id: "schedules", group: automation, title: t("예약과 실행 기록", "Schedules and run history", "الجداول وسجل التنفيذ"),
      sections: [
        {
          id: "create", image:"automation", title: t("한 번 또는 반복 예약하기", "Schedule once or repeat", "الجدولة مرة أو بتكرار"),
          body: t("언제 어떤 소식을 받고 싶은지 봇에게 말하세요. 한 번만 받을 때는 날짜와 시간대를, 반복할 때는 주기도 덧붙입니다. 봇이 일정을 잡으면 ‘자동화’에 다음 시각과 요청이 보입니다. 같은 일정이 이미 있다면 그 일정을 바꿔 달라고 하세요.", "Ask the bot to check existing schedules first. Specify a time zone, first run, recurrence and reporting conditions. Verify the saved prompt and next run in Automation. Ask to link the issue too.", "اطلب مراجعة الجداول الحالية ثم حدد المنطقة الزمنية والموعد الأول والتكرار وشروط الإبلاغ. راجع الطلب والموعد التالي في الأتمتة واطلب ربط البطاقة."),
        },
        {
          id: "history", image:"history", title: t("제출과 실제 결과 구별하기", "Check what actually ran", "التحقق مما نفذ فعلا"),
          body: t("자동화 → 실행 기록은 요청 제출 기록입니다. 접수돼도 대기하거나 실패할 수 있어 대화와 결과물을 확인해야 합니다. 호스트가 오래 꺼져 있었다면 예약별로 밀린 한 건만 제출됩니다. 결과가 불명확하면 다시 보내기 전에 이력부터 확인하세요.", "Automation → Run history records submissions. Accepted work can wait or fail, so check the conversation and output. After downtime only one missed prompt per schedule is submitted. Check history before repeating an uncertain request.", "يعرض سجل التشغيل في الأتمتة إرسال الطلبات. قد ينتظر الطلب المقبول أو يفشل. راجع المحادثة والناتج. بعد التوقف يرسل طلب فائت واحد لكل جدول. تحقق من السجل قبل التكرار."),
        },
        {
          id: "cancel", title: t("예약 변경과 취소", "Change or cancel a schedule", "تعديل الجدول وإلغاؤه"),
          body: t("예약을 만든 봇에게 다음 회차부터 변경하거나 취소해 달라고 하세요. 이미 제출된 요청과 구독은 남습니다. 이슈만 닫아도 예약은 계속됩니다.", "Ask the original bot to change or cancel future runs. Submitted prompts and subscriptions remain. Closing the issue keeps the schedule active.", "اطلب من البوت الأصلي تعديل المواعيد المقبلة أو إلغاءها. تبقى الطلبات المرسلة والاشتراكات. إغلاق البطاقة يبقي الجدول نشطا."),
        },
      ],
    },
    {
      id: "devices", group: automation, title: t("폰 연결과 알림", "Phone access and notifications", "الهاتف والإشعارات"),
      sections: [
        {
          id: "connect", image:"settings-remote-access", title: t("같은 호스트 열기", "Open the same host", "فتح المضيف نفسه"),
          body: t("호스트와 기기를 같은 Tailscale 네트워크에 연결하세요. 호스트의 설정 → 원격 접속에서 비공개 접속을 켜고 폰으로 QR을 스캔합니다. 호스트를 깨워 두세요. 자체 로그인이 없어 주소를 열 수 있는 사람은 작업할 수 있습니다.", "Connect both devices to the same Tailscale network. On the host enable Settings → Remote Access and scan the QR code on your phone. Keep the host awake. Anyone who can reach the address can use Caffold without a separate sign-in.", "اربط الجهازين بشبكة Tailscale نفسها. فعل الوصول عن بُعد في إعدادات المضيف وامسح الرمز بالهاتف. أبق المضيف مستيقظا. يستطيع من يصل إلى العنوان استخدام Caffold دون تسجيل دخول منفصل."),
        },
        {
          id: "push", image:"settings-notifications", title: t("폰에서 알림 받기", "Enable notifications", "تفعيل الإشعارات"),
          body: t("기기마다 설정 → 알림에서 허용하세요. iPhone과 iPad는 먼저 홈 화면에 추가합니다. 예약이나 구독으로 시작한 턴과 [ACK]로 답한 턴은 성공 알림이 생략될 수 있습니다. 필요한 경우 별도 기기 통지를 요청하세요.", "Enable Settings → Notifications in each browser. Add to Home Screen first on iPhone and iPad. Scheduled or subscription turns and successful [ACK] replies can be silent. Ask for a separate device notification when needed.", "فعل الإخطارات في كل متصفح بعد الإضافة إلى الشاشة الرئيسية على iPhone وiPad. قد لا يصلك إشعار نجاح للجولات المجدولة والاشتراكات وردود [ACK]. اطلب إشعارا منفصلا عند الحاجة."),
        },
      ],
    },
    {
      id: "worktrees", group: task, title: t("워크트리와 변경 검토", "Worktrees and review", "أشجار العمل والمراجعة"),
      sections: [
        {
          id: "isolate", image:"parallel", title: t("작업 분리하기", "Isolate a Task", "عزل المهمة"),
          body: t("Git 저장소의 Task에 별도 워크트리를 요청하세요. 기존 변경을 가져가려면 명시하세요. 깨끗한 비기본 브랜치는 그대로 이동할 수 있습니다. 수정 전 작업 상세 정보에서 실제 위치를 확인하세요. 기본은 변경을 원본에 남깁니다. 가져오기를 요청해도 Git이 무시한 파일은 옮겨지지 않습니다. 미커밋 변경이 있는 비기본 브랜치는 변경을 포함하거나 먼저 커밋하세요.", "Ask the Task for a separate Git worktree. Explicitly request existing changes if needed. A clean non-default branch can move with it. Check Task details for the actual path before editing.", "اطلب من المهمة شجرة عمل Git مستقلة وحدد إن أردت نقل التعديلات الحالية. قد ينتقل الفرع غير الافتراضي النظيف معها. راجع المسار في تفاصيل المهمة قبل التعديل."),
        },
        {
          id: "definition", image:"phone-definition", title: t("정의로 이동", "Go to definition", "الانتقال إلى التعريف"),
          body: t("작업 트리에서 현재 변경을 확인하세요. Rust 또는 TS/JS 언어 서버를 설치하고 설정 → 언어 서버와 해당 저장소의 작업 상세 정보에서 켜세요. 현재 원본이나 Diff의 새 쪽에서 이름을 누릅니다. PR·커밋·비교는 제외됩니다.", "Inspect current changes in Working Tree. Install a Rust or TS/JS server and enable it in Settings → Language Servers and in the repository’s Task details. Select a name in current Source or the new side of Diff. PRs, commits and Compare are excluded.", "راجع التغييرات في شجرة العمل. ثبت خادم لغة Rust أو TS/JS وفعله في إعدادات خوادم اللغة وتفاصيل المهمة. اضغط الاسم في المصدر الحالي أو الجانب الجديد من الفروق. لا يشمل ذلك طلبات الدمج والالتزامات والمقارنات."),
        },
        {
          id: "archive", image:"branch-homepage", title: t("보관 전 확인", "Before archiving", "قبل الأرشفة"),
          body: t("작업 상세 정보에서 관리 워크트리를 보관하면 폴더가 제거되고 브랜치는 남습니다. 첨부와 Git이 무시한 파일까지 먼저 복사하세요. 변경 사항을 버리고 보관은 미커밋 변경도 지웁니다.", "Archiving removes the managed worktree folder and keeps its branch. Copy attachments and ignored files first. Discard changes and archive also removes uncommitted changes.", "تزيل الأرشفة مجلد شجرة العمل المدارة وتحتفظ بالفرع. انسخ المرفقات والملفات المتجاهلة أولا. يؤدي خيار تجاهل التغييرات والأرشفة أيضا إلى حذف التعديلات غير المسجلة."),
        },
      ],
    },
    {
      id: "agents", group: setup, title: t("에이전트 연결과 권한", "Agents and permissions", "الوكلاء والأذونات"),
      sections: [
        {
          id: "cli", image:"settings-copilot", title: t("호스트에서 로그인", "Sign in on the host", "تسجيل الدخول على المضيف"),
          body: t("에이전트 하나를 선택해 호스트에 설치하고 로그인하세요. Codex는 공식 독립 실행 파일을 사용합니다. 설정에서 계정과 경로가 맞는지 확인하세요.", "One CLI is enough. Use official standalone Codex at ~/.local/bin/codex or run copilot login for Copilot. Muse requires both CLI and daemon in the 1.x series. Verify the path and account in Settings.", "تكفي أداة واحدة. استخدم Codex المستقل الرسمي في ~/.local/bin/codex أو نفذ copilot login لخدمة Copilot. يتطلب Muse إصدار 1.x للأداة والخادم. راجع المسار والحساب في الإعدادات."),
        },
        {
          id: "permissions", image:"approval-card", title: t("직접 승인할 때", "When approval is needed", "عندما تلزم الموافقة"),
          body: t("Composer의 Permissions에서 제공되는 범위를 확인하세요. Copilot도 일부 도구와 명령에 세션 허용을 제공합니다. 조직이 요구하는 승인은 Caffold가 결정에서도 직접 답해야 합니다. 자동 검토는 선택한 외부 모델에 요청과 최근 사용자 지시 등을 보냅니다.", "Read the scope in Composer → Permissions. Copilot can offer session grants for certain tools and commands. Organization-required approvals still need you under Caffold decides. Automatic review sends the request and recent user prompts to the selected external model.", "راجع النطاق في Permissions. يمكن أن يتيح Copilot إذنا للجلسة لبعض الأدوات والأوامر. تظل موافقات المؤسسة بحاجة إليك مع Caffold تقرر. ترسل المراجعة التلقائية الطلب والتوجيهات الأخيرة للنموذج الخارجي المختار."),
        },
      ],
    },
    {
      id: "updates", group: setup, title: t("업데이트와 백업", "Updates and backup", "التحديث والنسخ الاحتياطي"),
      sections: [
        {
          id: "backup", title: t("v0.36.0 설치 전", "Before v0.36.0", "قبل تثبيت v0.36.0"),
          body: t("v0.35.0은 변환된 Task 저장소를 열 수 없습니다. 돌아갈 가능성이 있다면 먼저 Caffold를 중지하고 데이터 폴더 전체를 백업하세요. 앱의 자동 복귀는 데이터 백업을 대신할 수 없습니다.", "Version 0.35.0 cannot open the upgraded Task store. If you may return to it, stop Caffold and back up the entire data folder first. Application rollback alone cannot restore that data.", "لا يستطيع الإصدار 0.35.0 فتح مخزن المهام المحدث. إذا احتملت العودة إليه فأوقف Caffold وانسخ مجلد البيانات كاملا قبل التحديث. استرجاع التطبيق وحده لا يعيد البيانات."),
        },
        {
          id: "update", title: t("설치 후 확인", "After updating", "بعد التحديث"),
          body: t("설정 → Caffold 정보에서 마지막 업데이트를 확인하고 각 창을 다시 불러오세요. 서버 재시작으로 터미널이 닫힙니다. 진행 중이던 대화와 대기 중인 승인도 확인하세요.", "Check Last update in Settings → About Caffold and reload each window. Restarting closes terminals. Recheck running conversations and pending approvals.", "راجع آخر تحديث في عن Caffold وأعد تحميل كل نافذة. تغلق إعادة التشغيل الطرفيات. تحقق من المحادثات الجارية والموافقات المعلقة."),
        },
      ],
    },
  ]);
  // Keep examples with the searchable article. The recipient is never copied with the message.
  const requests: Record<string, [string, string]> = {
    "bots#role": [prompts.bot, prompts.role],
    "bots#delegate": [pm.to, pm.prompt],
    "bots#messages": [pm.to, t("아직 답이 없네. 시안 부탁한 게 잘 전달됐는지 살펴보고 대화도 보여 줘.", "I haven’t heard back. Check that my layout request arrived and show me the conversation.", "لم يصلني رد بعد. تحقق من وصول طلب التصميمين وأرني المحادثة.")],
    "board#create": [pm.to, prompts.organize],
    "board#layout": [pm.to, prompts.order],
    "board#labels": [pm.to, t("시안은 골랐고 폰에서도 잘 보여. 이제 태블릿부터 볼 수 있게 정리해 줘.", "I picked the layout and it looks good on my phone. Put the tablet review first now.", "اخترت التصميم ويبدو جيدًا على الهاتف. ضع مراجعة الجهاز اللوحي أولًا.")],
    "subscriptions#subscribe": [pm.to, t("홈페이지 레이아웃 작업이 끝나면 결과를 살펴보고 알려 줘.", "Follow the homepage layout Task and review the result for me when it finishes.", "عند انتهاء مهمة تخطيط الصفحة الرئيسية راجع النتيجة وأخبرني.")],
    "subscriptions#report": [pm.to, t("홈페이지 레이아웃을 구독해 줘.", "Follow Homepage layout.", "تابع مهمة تخطيط الصفحة الرئيسية.")],
    "schedules#create": [pm.to, story("weekly").prompt],
    "schedules#cancel": [pm.to, instructions(locale).reschedule],
    "notes#memory": [planner.to, planner.prompt],
    "notes#files": [pm.to, prompts.brief],
    "development#review": [prompts.agent, prompts.branch],
    "tasks#plan": [prompts.agent, t("일단 할 일을 정리해 줘. 어디까지 됐는지도 알고 싶어.", "Make a plan so I can see what’s left as we go.", "ضع خطة كي أتابع ما تبقى من العمل.")],
    "worktrees#isolate": [pm.to, context(locale).setup.parallel],
  };
  for (const doc of articles) for (const section of doc.sections) {
    const example = requests[doc.id + "#" + section.id];
    if (example) [section.recipient, section.prompt] = example;
  }
  return articles;
}

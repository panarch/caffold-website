import {translator} from "./translations.js";
import type {Locale} from "./content.js";
import type {Article, Section} from "./reference.js";

export function extendManual(locale:Locale, articles:Article[]) {
  const t=translator(locale);
  const article=(page:string)=>articles.find(d=>d.id===page)!;
  function expand(page:string, id:string, extra:Pick<Section,"details"|"image"|"commands"|"related">) {
    Object.assign(article(page).sections.find(s=>s.id===id)!,extra);
  }

  article("host").sections.push(
    {id:"fonts", title:t("기기별 글꼴 선택", "Fonts by device", "خطوط كل جهاز"), image:"settings-fonts",
      body:t("설정 → 글꼴에서 인터페이스와 코드를 따로 선택하고 미리 보세요. 내려받거나 올린 파일은 다른 기기도 쓰므로 삭제 전 사용 여부를 확인하세요.",
        "In Settings → Fonts preview interface and code fonts separately. Check other devices before deleting a shared download or upload.",
        "عاين خط الواجهة والشيفرة كلًا على حدة في إعدادات الخطوط. تحقق من الأجهزة الأخرى قبل حذف ملف مشترك.")},
    {id:"menu", title:t("Mac 메뉴 막대에서 서버 관리하기", "Server controls on Mac", "التحكم بالخادم على Mac"),
      body:t("Caffold Server → Server Settings에서 이름·포트·주소를 정합니다. Local only로 두어도 Tailscale Serve를 켜고 Open Tailnet URL로 접속할 수 있습니다. Agents의 ✓는 실행 가능, 점선 원은 미설치, ×는 실행 실패입니다.",
        "Set name, port and address in Caffold Server → Server Settings. With Local only you can still enable Tailscale Serve and use Open Tailnet URL. Under Agents, ✓ means runnable, a dashed circle means missing and × means unable to run.",
        "حدد الاسم والمنفذ والعنوان في Server Settings ضمن Caffold Server. يعمل Tailscale Serve وOpen Tailnet URL مع Local only. في Agents تشير ✓ لإمكانية التشغيل والدائرة المتقطعة للغياب و× لتعذّر التشغيل."),
      related:["troubleshooting#server"]},
    {id:"external", title:t("Mac에서 직접 실행한 서버", "External server on Mac", "خادم خارجي على Mac"),
      body:t("Running · External에서 Stop 또는 Restart가 표시되려면 사용자와 실행 파일, 주소·포트·데이터 경로가 앱 설정과 호환돼야 합니다. Port in Use면 해당 프로세스를 메뉴에서 제어할 수 없습니다.",
        "Where Stop or Restart is offered for Running · External, Caffold checks the user, executable, address, port and data path first. Port in Use gives no control over that process.",
        "عند توفر Stop أو Restart لحالة Running · External يتحقق Caffold أولًا من المستخدم والملف التنفيذي والعنوان والمنفذ ومسار البيانات. لا تتيح Port in Use التحكم بالعملية."),
      details:[t("중지나 재시작을 확인하면 터미널이 닫힙니다. 재시작 시 정상 종료되고 포트가 비면 앱이 새 서버를 관리합니다. External 상태에서는 메뉴 업데이트 설치가 제한되며 Quit을 눌러도 서버는 계속 실행됩니다.",
        "Confirming either action closes terminals. Restart waits for clean exit and a free port, then the app manages the new server. External blocks update installation from the menu. Quit leaves the external server running.",
        "التأكيد يغلق الطرفيات. ينتظر Restart الخروج السليم وتحرر المنفذ ثم يدير التطبيق الخادم الجديد. يمنع External تثبيت التحديث من القائمة ويبقي Quit الخادم الخارجي يعمل.")]},
  );
  expand("host","local",{related:["troubleshooting#server","troubleshooting#remote"]});
  expand("devices","connect",{details:[
    t("여러 호스트를 쓴다면 설치 전 설정에서 이름과 아이콘을 구분하세요. iPhone·iPad Safari는 공유 → 홈 화면에 추가, Chrome은 메뉴 → 앱 설치를 선택하세요. 이름 변경은 앱을 다시 설치하면 반영됩니다.",
      "Give each host a distinct name and icon in Settings before installation. In Safari on iPhone or iPad choose Share → Add to Home Screen. In Chrome choose Install app. Reinstall to refresh the name.",
      "ميّز المضيفين بالاسم والأيقونة قبل التثبيت. في Safari على iPhone أو iPad اختر مشاركة ثم إضافة للشاشة الرئيسية. في Chrome اختر تثبيت التطبيق. أعد التثبيت لتحديث الاسم."),
  ],related:["troubleshooting#remote"]});
  expand("devices","push",{details:[
    t("알림을 받을 브라우저나 설치한 앱에서 각각 설정 → 알림 → 켜기를 누르고 권한을 허용하세요. iPhone과 iPad에서는 먼저 홈 화면에 추가한 앱을 여세요. ‘구독 중인 브라우저’에서 짧은 ID를 확인하고 ‘제거’를 누르면 해당 브라우저의 알림이 중단됩니다.",
      "On iPhone or iPad, add Caffold to the Home Screen and open it there first. In each browser or installed app, choose Settings → Notifications → Enable and allow notifications. Under Subscribed browsers, check the short ID and choose Remove to stop delivery to that browser.",
      "على iPhone وiPad أضف Caffold إلى الشاشة الرئيسية وافتحه منها أولًا. في كل متصفح أو تطبيق مثبّت اختر الإعدادات ← الإخطارات ← تمكين واسمح بالإشعارات. في «المتصفحات المشتركة» تحقّق من المعرّف القصير واختر «حذف» لإيقاف الإرسال إلى ذلك المتصفح."),
    t("완료·실패·중단 또는 승인 요청 알림을 누르면 해당 대화가 열립니다. 예약이나 구독으로 시작한 작업과 [ACK]로 끝난 작업은 성공 알림이 생략될 수 있습니다. 꼭 받아야 하는 소식은 별도 기기 알림으로 보내 달라고 요청하세요.",
      "Open a completion, failure, interruption or approval notification to return to the conversation. Scheduled turns, subscription turns and [ACK] replies can skip the success notification. Ask for a separate device notification for important updates.",
      "افتح إشعار الاكتمال أو الفشل أو الانقطاع أو طلب الموافقة للعودة إلى المحادثة. قد لا يصلك إشعار نجاح للجولات المجدولة أو الناتجة عن اشتراك أو لردود [ACK]. اطلب إشعارًا منفصلًا على الجهاز للمستجدات المهمة."),
  ],related:["troubleshooting#notifications"]});
  expand("agents","permissions",{details:[
    t("‘항상 허용’을 누르면 에이전트가 제안한 규칙이 저장됩니다. Grok은 같은 폴더의 모든 Task가 규칙을 공유하며, 거부하면 턴이 끝납니다. 모드 변경은 새 Task에서 하세요. 다른 에이전트에서 작업까지 멈추려면 ‘거부하고 중지’를 선택하세요.",
      "Allow Always saves the proposed rule. Grok shares it across Tasks in that folder. Denying ends its turn. Start a new Grok Task to change modes. For other agents choose Deny and Stop to end the turn.",
      "السماح الدائم يحفظ القاعدة المقترحة. يشاركها Grok بين مهام المجلد وينهي الرفض جولته. غيّر الوضع في مهمة Grok جديدة. لإنهاء دور وكيل آخر اختر الرفض والإيقاف."),
    t("Antigravity에서 ‘권한 확인 건너뛰기’를 켜면 자체 승인 절차를 건너뜁니다. 켜거나 끌 때 대기 중인 CLI 세션을 재시작해 같은 대화를 잇습니다.",
      "Antigravity’s Bypass permissions skips its native prompts. Switching it on or off restarts the idle CLI session and resumes the same conversation.",
      "يتجاوز وضع تخطي الأذونات في Antigravity طلباته الأصلية. تغييره يعيد تشغيل جلسة CLI الخاملة ويتابع المحادثة نفسها."),
  ]});
  expand("agents","missing",{details:[
    t("Codex·Claude·Grok 설정은 페이지를 열거나 창으로 돌아올 때 상태를 확인합니다. 열어 둔 화면에서 로그인이나 설치 결과를 바로 확인하려면 ‘새로고침’을 누르세요.",
      "Codex, Claude and Grok check their status when you open their settings or return to the window. On an open page, choose Refresh after installing or signing in.",
      "تتحدّث حالة Codex وClaude وGrok عند فتح إعدادات الوكيل أو الرجوع إلى النافذة. إذا بقيت الصفحة مفتوحة فاختر تحديث بعد التثبيت أو تسجيل الدخول."),
  ],related:["updates#runtime","troubleshooting#agent","troubleshooting#muse"]});
  expand("agents","decides",{image:"settings-decision-model",details:[
    t("저장 후 마지막 확인 결과를 보고 입력창의 권한에서 ‘Caffold가 결정’을 선택하세요. 추가 규칙도 Jev(TypeSafe) 또는 OpenAI로 전송되며 최근 직접 요청이 우선합니다. 모델은 한 번만 허용하거나 결정을 사용자에게 넘깁니다.",
      "After saving, check Last check and choose Caffold decides under Permissions in the composer. Jev (TypeSafe) or OpenAI also receives your extra rules. Recent prompts take priority. The model grants once or asks you.",
      "راجع آخر فحص بعد الحفظ واختر أن يقرر Caffold في أذونات المحرر. تُرسل القواعد الإضافية أيضًا إلى Jev ‏(TypeSafe) أو OpenAI والأولوية لطلباتك الأخيرة. النموذج يسمح مرة أو يسألك."),
  ]});
  expand("agents","browser",{details:[
    t("PIN을 입력하기 전에 다른 기기의 브라우저 보기를 닫으세요. 누른 숫자가 보일 수 있습니다. 로그인 결과가 불분명하면 재입력 전에 에이전트에게 탭 확인을 요청하세요. 로그인 데이터를 지우려면 연결된 Task를 분리한 뒤 설정에서 프로필을 삭제하세요.",
      "Close Browser view on other devices before typing a PIN. Key highlights may reveal it. If submission is uncertain, ask the agent to check the tab before retrying. To clear sign-ins detach Tasks, then delete the profile in Settings.",
      "أغلق عرض المتصفح على الأجهزة الأخرى قبل كتابة الرمز فقد تكشفه إضاءة الأزرار. إذا غابت النتيجة اطلب فحص التبويب قبل التكرار. لمسح بيانات الدخول افصل المهام ثم احذف الملف من الإعدادات."),
  ]});

  expand("bots","role",{details:[
    t("새 봇을 만들어 달라고 기존 봇에게 부탁할 수도 있습니다. 첫 요청까지 함께 주면 바로 시작하고, 생략하면 봇 목록에서 새 봇을 열어 첫 메시지를 보내면 됩니다.",
      "You can ask a bot to create another. Include its first request to start immediately, or open the new bot in Bots later and send it yourself.",
      "اطلب من بوت إنشاء آخر. أرفق الطلب الأول ليبدأ فورًا أو افتح البوت الجديد لاحقًا وأرسله بنفسك."),
  ]});
  expand("bots","handoff",{details:[
    t("봇을 삭제하면 보드·구독·예약과 실행 기록·대화·첨부·파일이 사라집니다. 공유 노트와 그 봇이 시작한 Task는 남습니다.",
      "Deleting a bot removes its board, subscriptions, schedules, run history, conversation, attachments and Files. Shared Notes and Tasks it started remain.",
      "حذف البوت يزيل لوحته واشتراكاته وجداوله وسجل التنفيذ والمحادثة والمرفقات والملفات. تبقى الملاحظات المشتركة والمهام التي بدأها."),
  ]});
  expand("board","layout",{details:[
    t("박스에 빈 리스트만 있어도 박스는 보입니다. 안에 보이는 항목이 하나도 없을 때는 봇이 보낸 링크를 열면 ‘라벨, 박스 및 리스트’에서 해당 박스를 찾을 수 있습니다.",
      "An empty list keeps a box visible. If nothing inside is visible, follow the bot’s link to find the box in Labels, boxes and lists.",
      "تُبقي القائمة الفارغة المربع ظاهرًا. إن لم يظهر شيء بداخله فاتبع رابط البوت للعثور عليه في «التصنيفات والمربعات والقوائم»."),
    t("박스 안에 목록이나 다른 박스를 넣을 수 있습니다. 카드를 목록으로 옮겨 연결선이 사라져도 연결은 남습니다. 박스와 연결된 항목을 그 박스 안으로 옮기려면 봇에게 둘 사이의 연결도 함께 끊어 달라고 하세요.",
      "Boxes can contain lists and boxes. A card moved into a list keeps its links even if arrows disappear. If a move would link a container to its contents, ask the bot to remove that link during the move.",
      "تقبل الصناديق قوائم وصناديق. تبقى روابط البطاقة بعد نقلها لقائمة ولو اختفت الأسهم. إذا ربط النقل الحاوية بمحتوياتها فاطلب من البوت إزالة الرابط أثناء النقل."),
  ]});
  expand("schedules","cancel",{details:[
    t("예약이 바뀌면 첫 실행 전에도 자동화에서 해당 예약의 ‘이전 버전’을 열 수 있습니다. 이전 예약으로 연결된 기록이 있을 때만 표시됩니다.",
      "After a change, open the schedule in Automation and follow Previous version even before its first run. This requires a recorded replacement link.",
      "بعد التغيير افتح الجدول في الأتمتة واتبع الإصدار السابق حتى قبل أول تشغيل. يظهر عند تسجيل رابط الاستبدال."),
  ]});
  expand("notes","versions",{details:[
    t("노트 상세 정보에서 작성·수정 시각을 확인하고 담당 Task를 열 수 있습니다. 노트를 따로 보관하려면 Markdown으로 다운로드하세요. 넓은 화면에서는 두 열 아이콘을 눌러 나란히 비교할 노트를 선택하세요.",
      "Open Note details for creation and edit times, links to the responsible Tasks and a Markdown download. On a wide screen use the two-column icon on the reference Note to choose another beside it.",
      "تعرض تفاصيل الملاحظة أوقات الإنشاء والتعديل وروابط المهام المسؤولة وتنزيل Markdown. على شاشة عريضة اختر أيقونة العمودين لفتح ملاحظة بجانبها."),
  ]});
  expand("tasks","start",{details:[
    t("10 MB 이하의 PNG, JPEG, GIF, WebP, AVIF 파일은 이미지로도 전달됩니다. 이미지를 읽을 수 있는 모델을 선택하세요. 그 밖의 파일은 에이전트가 경로로 엽니다.",
      "PNG, JPEG, GIF, WebP and AVIF files up to 10 MB also reach the agent as images. Choose a model that can read them. The agent opens other files by path.",
      "تصل ملفات PNG وJPEG وGIF وWebP وAVIF بحجم يصل إلى 10 ميغابايت أيضًا كصور. اختر نموذجًا يقرأها. يفتح الوكيل الملفات الأخرى من مساراتها."),
    t("업로드 취소 시 요청은 입력창으로 돌아옵니다. 실행 중에는 ‘현재 턴 중지’가 업로드와 작업을 함께 멈춥니다. 관리 워크트리를 보관하면 첨부도 지워지므로 필요한 파일을 먼저 복사하세요.",
      "Cancel upload returns the prompt to the composer. During a turn Stop current turn stops both. Back up attachments before archiving a managed worktree, which removes them.",
      "يعيد إلغاء الرفع الطلب إلى المحرر. أثناء الجولة يوقف زر الإيقاف الجولة والرفع معًا. انسخ المرفقات قبل أرشفة شجرة العمل المُدارة لأنها تُحذف."),
  ]});
  expand("tasks","conversation",{details:[
    t("답변에 스크린샷을 넣으려면 에이전트에게 작업 폴더에 저장해 Markdown 이미지로 보여 달라고 하세요. 외부 이미지나 열 수 없는 파일은 설명만 표시됩니다.",
      "For a screenshot in the reply, ask the agent to save it in the workspace and embed it as a Markdown image. External or unreadable images show only a description.",
      "لإظهار لقطة شاشة في الرد، اطلب من الوكيل حفظها في مجلد العمل وإدراجها كصورة Markdown. يظهر الوصف فقط للصور الخارجية أو التي يتعذر فتحها."),
    t("맨 위에서 이전 메시지를 불러오세요. 명령의 ‘출력 보기’와 도구의 ‘상세 정보 보기’를 열면 실행 결과가 보입니다. 답변의 Mermaid는 미리 보기로 열고, Claude Code와 Grok 명령은 입력창 첫 글자로 /를 쳐서 선택하세요.",
      "Scroll up for older messages. Open command output or tool details to inspect results. Preview Mermaid diagrams in replies. In Claude Code and Grok type / first to pick a command.",
      "مرّر للأعلى للرسائل القديمة وافتح مخرجات الأمر أو تفاصيل الأداة. عاين مخططات Mermaid في الردود. في Claude Code وGrok ابدأ بـ / لاختيار أمر."),
  ],related:["troubleshooting#stuck"]});
  expand("tasks","organize",{details:[
    t("섹션 이름을 누르면 이 브라우저에서만 접힙니다. 순서 변경은 모든 기기에 적용됩니다. 섹션의 +를 열면 Task를 시작하기 전에 저장소 변경이나 터미널을 확인할 수 있습니다.",
      "Select a Section name to collapse it in this browser. Reordering applies on all devices. Open + to review repository changes or use Terminal before starting a Task.",
      "اضغط اسم القسم لطيّه في هذا المتصفح. الترتيب مشترك بين الأجهزة. افتح + لمراجعة تغييرات المستودع أو استخدام الطرفية قبل بدء مهمة."),
  ],related:["troubleshooting#folder"]});
  expand("tasks","existing",{details:[
    t("Codex는 Thread ID나 codex://threads/ 링크를, Grok·Copilot·Antigravity는 각 CLI의 세션 ID를 씁니다. 기존 Caffold Task라면 상세 정보에서 복제하면 현재 세션을 찾아줍니다.",
      "Use a Codex Thread ID or codex://threads/ link, or the native CLI session ID for Grok, Copilot or Antigravity. Fork from Task details to resolve the current session automatically.",
      "استخدم معرّف محادثة Codex أو رابط codex://threads/ ومعرّف جلسة CLI الأصلي لـ Grok أو Copilot أو Antigravity. النسخ من التفاصيل يجد الجلسة الحالية تلقائيًا."),
  ]});
  expand("tasks","fork",{details:[
    t("복제한 Task가 바로 열리지 않으면 작업 목록에서 새 Task를 찾아 여세요. 생성 결과를 받기 전에 연결이 끊겨도 복제는 끝났을 수 있습니다.",
      "If the fork fails to open, find the new Task in the list and open it there. A fork may succeed even if the connection drops before you see the result.",
      "إن لم تفتح النسخة فابحث عن المهمة الجديدة في القائمة وافتحها من هناك. قد يكتمل النسخ حتى لو انقطع الاتصال قبل ظهور النتيجة."),
  ]});
  expand("tasks","provider",{details:[
    t("생성 후 연결이 끊기면 ‘생성한 작업 열기’나 목록에서 새 Task를 찾아 다시 여세요. 요약을 받기 전에 Task가 이미 만들어졌을 수 있습니다.",
      "After a disconnect use Open created Task or find it in the list. Creation can succeed before the summary arrives.",
      "بعد الانقطاع افتح المهمة المنشأة أو ابحث عنها في القائمة. قد ينجح الإنشاء قبل وصول الملخص."),
  ]});
  expand("worktrees","isolate",{details:[
    t("기본 브랜치나 분리된 HEAD에서는 새 브랜치를 만듭니다. 다른 브랜치를 옮기면 원래 폴더는 기본 브랜치로 돌아갑니다. 미커밋 변경은 함께 옮겨 달라고 하거나 먼저 커밋하세요.",
      "The default branch or detached HEAD gets a new branch. Moving another branch returns the checkout to the default. Ask to bring uncommitted changes with that branch or commit first.",
      "ينشأ فرع جديد من الفرع الافتراضي أو HEAD المنفصل. نقل فرع آخر يعيد المجلد للأصل الافتراضي. اطلب نقل التغييرات معه أو ثبّتها أولًا."),
    t("무시된 파일과 빌드 결과는 원래 위치에 남습니다. 병합이나 리베이스가 진행 중이거나 서브모듈에 변경이 있으면 먼저 정리한 뒤 다시 요청하세요.",
      "Ignored files and builds stay behind. Finish merges or rebases and resolve submodule changes before retrying.",
      "تبقى الملفات المتجاهلة ونواتج البناء في مكانها. أنهِ الدمج أو إعادة التأسيس وعالج تغييرات الوحدات الفرعية قبل التكرار."),
  ]});
  expand("worktrees","archive",{details:[
    t("‘변경 사항을 버리고 보관’은 추적하지 않는 파일과 Git이 무시한 파일까지 워크트리 폴더와 함께 삭제합니다. 대화와 브랜치는 남지만 버린 변경은 복원할 수 없습니다. 확인 창의 경로에서 필요한 파일을 먼저 복사하세요.",
      "Discard changes and archive deletes the worktree, including untracked and ignored files. Conversation and branches survive. Discarded edits are unrecoverable. Copy needed files from the path in the confirmation first.",
      "تجاهل التغييرات والأرشفة يحذف شجرة العمل بما فيها الملفات غير المتتبعة والمتجاهلة. تبقى المحادثة والفروع وتضيع التعديلات نهائيًا. انسخ ما تحتاجه من مسار التأكيد أولًا."),
  ]});
  expand("worktrees","restore",{details:[
    t("보관함에서 영구 삭제하면 대화와 Task 데이터가 사라지고 Git 브랜치는 남습니다. 손상된 워크트리의 오류 화면에서 Task를 삭제하면 남은 파일도 함께 사라집니다.",
      "Permanent deletion in Archived erases conversations and Task data but keeps Git branches. Deleting a broken Task from its worktree error screen also removes remaining files.",
      "الحذف النهائي من الأرشيف يمحو المحادثة وبيانات المهمة ويبقي فروع Git. الحذف من شاشة خطأ شجرة العمل يزيل الملفات المتبقية أيضًا."),
  ],related:["troubleshooting#restore"]});

  expand("development","viewer",{details:[
    t("미리 보기에서 오디오와 영상은 브라우저 플레이어로 재생합니다. 지원하는 확장자는 다음과 같습니다.", "Preview plays these audio and video formats in the browser’s player.", "تستخدم المعاينة مشغّل المتصفح للصوت والفيديو بهذه الصيغ."),
  ],
    commands:[".wav  .m4a  .mp3  .aac  .flac",".mp4  .m4v  .mov  .webm"]});
  expand("development","symbols",{related:["development#language-servers"]});
  article("development").sections.push({
    id:"language-servers",title:t("정의로 이동할 수 없을 때", "When definition lookup fails", "عند تعذر الانتقال إلى التعريف"),image:"settings-language-servers",
    body:t("Task 상세 정보에 미설치로 표시되면 에이전트에게 설치를 요청하세요. 홈 폴더에 설치용 Task가 열립니다. Rust는 저장소의 도구 체인에 설치합니다. 완료되면 상세 정보를 다시 열어 시작 상태나 오류 출력을 확인하세요.",
      "If Task details says a server is missing, choose Ask an agent to install. A Task opens in your home folder. Rust uses the repository’s toolchain. Reopen details after installation to check startup or read errors.",
      "إذا غاب الخادم في تفاصيل المهمة فاطلب من وكيل تثبيته. تفتح مهمة في المجلد الرئيسي. يستخدم Rust سلسلة أدوات المستودع. افتح التفاصيل مجددًا لفحص التشغيل والأخطاء."),
  });
  expand("development","git",{details:[
    t("호스트에서 아래 명령으로 GitHub CLI에 로그인하세요. PR에서 대화·리뷰·커밋을 읽고 파일 수를 눌러 변경을 엽니다. 목록은 다시 열면 갱신됩니다. PR의 통합 diff에는 구문 색상이 없습니다.",
      "Sign in to GitHub CLI on the host with the command below. Open a PR for discussion, reviews and commits. Select its file count for unified diffs without syntax colors. Reopen lists to refresh.",
      "سجّل الدخول إلى GitHub CLI على المضيف بالأمر أدناه. افتح طلب الدمج للنقاش والمراجعات والالتزامات واضغط عدد الملفات للفروق الموحّدة بلا تلوين. أعد فتح القوائم لتحديثها."),
  ],commands:["gh auth login"]});
  expand("development","terminal",{details:[
    t("Task별 셸 하나가 브라우저를 닫아도 계속 실행됩니다. 워크트리로 이동하거나 보관하면 닫힙니다. 전체 터미널이 10개를 넘으면 화면에 보이지 않는 터미널 하나가 닫힙니다.",
      "One shell per Task survives closing the browser. Moving to a worktree or archiving closes it. Above ten terminals, Caffold closes one that no screen is showing.",
      "تبقى طرفية واحدة لكل مهمة بعد إغلاق المتصفح. يغلقها النقل لشجرة عمل أو الأرشفة. عند تجاوز عشر طرفيات تُغلق واحدة غير معروضة."),
  ]});
  expand("input","keyboard",{details:[
    t("파일에서 G와 이름 옆 코드를 입력한 뒤 Enter로 정의를 열거나 Tab으로 참조 찾기를 선택하세요. 작업 목록에서 T와 행 코드를 누르면 해당 Task가 열립니다. 패널 버튼이 보이면 ⌘B 또는 Ctrl+Shift+B로 전환하세요.",
      "In a file press G and the name’s code, then Enter for its definition or Tab for references. In Tasks press T and a row code. Toggle the panel with ⌘B or Ctrl+Shift+B when its button is visible.",
      "في الملف اضغط G ورمز الاسم ثم Enter للتعريف أو Tab للمراجع. في المهام اضغط T ورمز الصف. عند ظهور زر اللوحة بدّلها بـ ⌘B أو Ctrl+Shift+B."),
  ]});
  expand("input","voice",{details:[
    t("외부 서비스의 키는 ‘키 제거’로 지울 수 있습니다. 키워드는 줄마다 하나씩 저장하세요. Whisper는 키워드를 쓰지 않습니다. iOS의 Safari 설정에서 마이크를 항상 허용하면 모든 사이트에 적용됩니다.",
      "Remove key clears that provider’s key. Save one keyword per line for cloud services. Whisper ignores them. Always allowing the microphone in iOS Safari settings affects every site.",
      "حذف المفتاح يمحو مفتاح المزوّد. احفظ كلمة في كل سطر للخدمات السحابية. يتجاهلها Whisper. السماح الدائم بالميكروفون في إعدادات Safari على iOS يشمل كل المواقع."),
  ]});

  expand("updates","backup",{details:[
    t("업그레이드 직전의 .bak 파일은 데이터베이스 사본입니다. 복구할 때는 서버를 멈추고 현재 폴더도 따로 보관한 뒤, 돌아갈 버전과 그때 백업한 폴더 전체를 함께 복원하세요.",
      "The pre-upgrade .bak covers the database alone. To roll back, stop the server, set aside the current folder, then restore the earlier version and its complete matching folder backup.",
      "يشمل ملف ‎.bak قاعدة البيانات وحدها. للرجوع أوقف الخادم واحتفظ بالمجلد الحالي جانبًا ثم استعد الإصدار السابق ونسخة مجلده الكاملة المطابقة."),
  ]});
  expand("updates","check",{details:[
    t("업데이트용 Task가 복구까지 맡으려면 ‘전체 접근’이나 ‘모두 허용’처럼 넓은 권한이 필요할 수 있습니다. 그 범위를 맡기기 어렵다면 호스트에서 직접 업데이트하세요.",
      "Recovery by the update Task may require broad permissions such as Full access or Allow all. If that scope is too wide, update directly on the host.",
      "قد تحتاج مهمة التحديث إلى الوصول الكامل أو السماح بالكل للاستعادة. إن كانت صلاحيات واسعة فحدّث مباشرة على المضيف."),
    t("새 버전의 서버가 시작되지 않으면 이전 앱 버전으로 자동 복귀합니다. Homebrew는 예외입니다. 아래 명령으로 업데이트한 경우 Caffold Server를 종료하고 다시 여세요. 서버가 재시작하는 동안에는 승인 요청에 답할 수 없습니다.",
      "If startup fails, the previous app returns automatically except with Homebrew. After the command below, quit and reopen Caffold Server. Approvals are unavailable during server restart.",
      "يعود التطبيق السابق تلقائيًا عند فشل التشغيل إلا مع Homebrew. بعد الأمر التالي أغلق Caffold Server وافتحه مجددًا. تتعذر الموافقات أثناء إعادة تشغيل الخادم.")],commands:["brew upgrade --cask panarch/tap/caffold"]});
  expand("updates","update",{details:[
    t("서버 업데이트 중 Codex와 Grok 작업은 계속됩니다. Claude Code와 Antigravity는 10분 안에 서버가 돌아오면 작업을 이어갑니다. 시간이 지나 중단됐다면 Task를 다시 열어 저장된 대화에서 이어가세요.",
      "During a server update Codex and Grok continue working. Claude Code and Antigravity continue if the server returns within ten minutes. Otherwise reopen the Task to resume from history.",
      "يواصل Codex وGrok العمل أثناء تحديث الخادم. يستمر Claude Code وAntigravity إذا عاد خلال عشر دقائق، وإلا فأعد فتح المهمة للمتابعة من السجل."),
  ],related:["troubleshooting#pwa","updates#runtime"]});
  expand("updates","recovery",{related:["troubleshooting","troubleshooting#folder","troubleshooting#restore"]});
  expand("updates","data",{details:[
    t("알림은 암호화되어 브라우저 제공업체의 푸시 서비스를 거쳐 기기에 전달됩니다. 잠금 화면에서 보이는 내용은 기기의 미리보기 설정에 따라 달라집니다.",
      "Encrypted notifications reach your device through the browser vendor’s push service. Your device’s preview settings control what appears on the lock screen.",
      "تمرّ الإشعارات مشفّرة عبر خدمة الدفع لدى مزوّد المتصفح. تتحكم إعدادات المعاينة على جهازك بما يظهر على شاشة القفل."),
    t("Caffold는 Task마다 최근에 보낸 요청 10개를 보관합니다. 전체 대화가 필요하면 호스트에서 해당 에이전트의 저장소도 백업하세요.",
      "Caffold keeps your last ten prompts per Task. To preserve full conversations, also back up each agent’s own storage on the host.",
      "يحتفظ Caffold بآخر عشرة طلبات أرسلتها لكل مهمة. لحفظ المحادثات كاملة انسخ أيضًا بيانات كل وكيل احتياطيًا على المضيف."),
    t("저장한 API 키는 다시 표시되지 않습니다. 교체할 키를 준비한 뒤 해당 설정에서 새 키를 저장하세요. 외부 서비스로 전달되는 정보는 아래의 승인 모델과 음성 입력 안내에서 확인하세요.",
      "Saved API keys stay hidden. Have the replacement ready and save it in the relevant settings. See approval models and voice input below for what goes to external services.",
      "تبقى المفاتيح المحفوظة مخفية. جهّز البديل واحفظه في الإعدادات المناسبة. راجع نماذج الموافقة والإدخال الصوتي أدناه لمعرفة ما يرسل للخدمات الخارجية."),
  ],
    related:["devices#push","agents#decides","input#voice"]});
  expand("updates","uninstall",{details:[
    t("Linux에서 ~/.caffold까지 지우면 노트와 관리 워크트리의 미커밋 변경을 잃습니다. Mac과 Linux 모두 외부 저장소와 에이전트 자체 대화 이력은 별도로 남습니다.",
      "Deleting ~/.caffold on Linux also loses Notes and uncommitted managed work. On both systems external repositories and agent histories survive removal.",
      "حذف ‎~/.caffold في Linux يفقد الملاحظات والتغييرات غير المثبتة في الأشجار المُدارة. تبقى المستودعات الخارجية وسجلات الوكلاء على النظامين."),
  ]});
  article("updates").sections.push({
    id:"runtime", title:t("에이전트 업데이트와 재시작", "Agent updates and restarts", "تحديث الوكيل وإعادة تشغيله"),
    body:t("설정에서 해당 에이전트의 ‘런타임 재시작’은 설치된 버전을 다시 실행합니다. Claude와 Antigravity는 진행 중인 턴이 끝나므로 먼저 작업을 마치세요. Grok CLI는 자체 도구로 업데이트합니다.",
      "Restart runtime in the agent’s settings reloads the installed version. Finish work first as this ends active Claude or Antigravity turns for that agent. Update Grok CLI with its own tools.",
      "تعيد إعادة تشغيل بيئة الوكيل تحميل الإصدار المثبت. أنهِ العمل أولًا لأنها تقطع الجولات الجارية للوكيل في Claude أو Antigravity. حدّث Grok CLI بأدواته."),
    details:[
      t("Codex와 Claude Code는 설정을 열거나 창으로 돌아오면 최신 버전을 확인합니다. ‘새로고침’을 누르거나 런타임을 재시작·업데이트한 뒤에도 확인합니다. Claude 설정에서는 업데이트 채널을 확인하고 열린 세션과 설치본의 버전을 비교하세요. 업데이트는 확인을 거쳐 한 번 실행됩니다.",
        "Codex and Claude Code check for new releases when you open their settings, return to the window, choose Refresh or finish a runtime restart or update. In Claude, check the release channel and whether open sessions match the installed version. Confirm the one-time update and wait for it to finish.",
        "يتحقق Codex وClaude Code من الإصدارات عند فتح الإعدادات أو العودة للنافذة أو اختيار تحديث أو بعد إعادة تشغيل بيئة التشغيل أو تحديثها. في Claude راجع قناة الإصدار وهل تطابق الجلسات المفتوحة الإصدار المثبّت. أكّد التحديث لمرة واحدة وانتظر اكتماله."),
      t("Codex는 설정에 재시작 안내가 뜰 때 재시작하세요. ‘Codex 업데이트’와 재시작 모두 App-server를 공유하는 다른 Task와 앱을 중단할 수 있습니다. CLI 버전 차이만으로는 업데이트가 필요하지 않습니다.",
        "Restart Codex when Settings requests it. Both Update Codex and restart can interrupt other Tasks and apps sharing the App-server. A CLI version difference alone is harmless.",
        "أعد تشغيل Codex عند طلب الإعدادات. قد يقطع التحديث أو إعادة التشغيل عمل المهام والتطبيقات المشتركة في App-server. اختلاف إصدار CLI وحده طبيعي."),
      t("설정 → Claude에서 ‘Claude Code 업데이트’를 선택할 수 있는 버전이라면 이 버튼으로 호스트의 네이티브 설치본을 갱신할 수 있습니다. 다른 앱도 새 버전을 사용합니다. npm·Homebrew는 설치한 도구로 갱신하세요. 업데이트로 버전이 바뀌거나 열린 세션과 설치 버전이 다르면 실행 중인 Claude 턴은 즉시 끝납니다. Task를 다시 열면 대화가 이어집니다.",
        "Where available, Settings → Claude → Update Claude Code updates the native installation for all apps on the host. Use npm or Homebrew for their installations. If the version changes or sessions differ from the installed version, active Claude turns stop immediately. Reopen Tasks to resume conversations.",
        "عند توفر تحديث Claude Code في إعدادات Claude، يُحدّث التثبيت الأصلي لكل تطبيقات المضيف. لتثبيت npm أو Homebrew استخدم الأداة نفسها. إذا تغير الإصدار أو اختلف عن الجلسات المفتوحة تتوقف جولات Claude فورًا. أعد فتح المهام للمتابعة.")],
  });

  articles.push({id:"troubleshooting",group:"",title:t("문제 해결", "Troubleshooting", "حل المشكلات"),sections:[
    {id:"server",title:t("호스트에서 열리지 않아요", "Caffold won’t open on the host", "لا يفتح Caffold على المضيف"),
      body:t("설치한 컴퓨터에서 http://127.0.0.1:5178을 여세요. Mac에서 포트를 바꿨다면 Server Settings의 포트로 접속하세요.",
        "Open http://127.0.0.1:5178 on the host. On Mac, substitute the port in Server Settings if you changed it.",
        "افتح http://127.0.0.1:5178 على المضيف. على Mac استخدم المنفذ المحدد في Server Settings إن غيّرته."),
      details:[
        t("Mac 메뉴 막대의 Caffold Server가 Stopped면 Start Server, Not responding이면 Restart Server를 누르세요. 재시작하면 터미널이 닫힙니다. 다시 열리지 않으면 Show Logs에서 오류를 찾으세요.",
          "In the Mac menu bar open Caffold Server. Choose Start Server for Stopped or Restart Server for Not responding. Restarting closes terminals. Try again, then check Show Logs if needed.",
          "من شريط Mac افتح Caffold Server. اختر Start Server لحالة Stopped أو Restart Server لحالة Not responding. تُغلق الطرفيات عند إعادة التشغيل. جرّب مجددًا ثم راجع Show Logs إن لزم."),
        t("Linux에서는 첫 명령으로 상태를 확인하세요. 재시작이 필요하면 터미널 작업을 저장하고 두 번째 명령을 실행한 뒤 같은 주소를 다시 여세요.",
          "On Linux check the service with the first command. If it needs a restart, save terminal work, run the second command and reopen the address.",
          "في Linux افحص الخدمة بالأمر الأول. إن لزم تشغيلها مجددًا فاحفظ عمل الطرفية ونفّذ الأمر الثاني وأعد فتح العنوان."),
      ],
      commands:["systemctl --user status caffold","systemctl --user restart caffold"],
      related:["host#menu","host#external","troubleshooting#report"]},
    {id:"remote",title:t("다른 기기에서만 안 열려요", "Only remote devices fail", "يتعذر الاتصال من جهاز آخر"),
      body:t("폰에서 127.0.0.1은 폰 자신입니다. 같은 Tailscale 네트워크에서 원격 접속의 비공개 HTTPS 주소를 여세요. Serve port in use가 뜨면 기존 서비스의 용도를 확인하고 포트를 비운 뒤 다시 켜세요. 실패 사유는 로그에도 남습니다.",
        "On a phone 127.0.0.1 points to the phone. Use the private HTTPS URL in Remote Access on the same tailnet. For Serve port in use, identify the existing service before freeing the port and retrying. The log repeats the error detail.",
        "يشير 127.0.0.1 على الهاتف إلى الهاتف نفسه. استخدم رابط HTTPS الخاص من الوصول البعيد على شبكة Tailscale نفسها. عند تعارض منفذ Serve تحقق من الخدمة التي تستخدمه قبل إخلائه وإعادة المحاولة. تجد التفاصيل في السجل أيضًا."),
      details:[t("Linux에서 로그아웃하면 서비스가 멈출 때는 설치기가 안내한 명령으로 사용자 서비스의 지속 실행을 켜세요. Serve 권한이 거부되면 이 계정에 Tailscale 관리 권한을 줘도 되는지 확인한 뒤 아래 명령을 실행하고 설치기를 다시 실행하세요.",
        "If logout stops the Linux service, enable lingering with the command shown by the installer. If Serve is denied, confirm this user should manage Tailscale before running the command below and rerunning the installer.",
        "إذا توقفت خدمة Linux بعد الخروج ففعّل استمرارها بأمر المثبّت. عند رفض Serve تأكد من صلاحية المستخدم لإدارة Tailscale ثم نفّذ الأمر أدناه وأعد تشغيل المثبّت.")],
      commands:["sudo tailscale set --operator=$USER"],
      related:["devices#connect","host#install"]},
    {id:"pwa",title:t("설치한 웹 앱이 이전 버전이에요", "Web app still shows the old version", "تطبيق الويب ما زال بالإصدار السابق"),
      body:t("각 창에서 ‘새로고침하여 업데이트’를 선택하세요. ‘나중에’를 눌렀다면 설정 → Caffold 정보에서 시작하세요. 시작 후 창 안의 대화상자를 닫아도 준비되면 자동으로 새로고침됩니다. 오래 걸리면 기다리거나 ‘다시 시도’를 누르세요.",
        "Choose Reload to update in each window. After Later, start from Settings → About Caffold. Closing the dialog after starting still lets the window reload automatically. If delayed, wait or choose Try again.",
        "اختر إعادة التحميل للتحديث في كل نافذة. بعد اختيار لاحقًا ابدأ من الإعدادات ← حول Caffold. إغلاق الحوار بعد البدء يترك إعادة التحميل التلقائية تعمل. إذا تأخر التحديث فانتظر أو أعد المحاولة."),
      related:["updates#update"]},
    {id:"agent",title:t("새 Task에 에이전트가 없어요", "Agent missing from New Task", "الوكيل غائب عن المهمة الجديدة"),
      body:t("호스트에서 Caffold 실행 계정으로 CLI에 다시 로그인하세요. 설정에서 해당 에이전트를 새로고침하고 계정과 경로를 대조하세요. 로그인 후에도 요청이 실패하면 제공자 서비스 상태를 확인하세요.",
        "Sign in to the CLI as the host user running Caffold. Refresh the agent in Settings and compare account and path. If requests still fail, check the provider’s service status.",
        "سجّل الدخول إلى أداة الوكيل بحساب مشغّل Caffold على المضيف. حدّث صفحة الوكيل في الإعدادات وقارن الحساب والمسار. إذا استمر الفشل فتحقق من حالة خدمة المزوّد."),
      related:["agents#cli","agents#missing"]},
    {id:"muse",title:t("Muse가 작업 공간 신뢰를 요청해요", "Muse workspace trust error", "خطأ الثقة بمساحة Muse"),
      body:t("데몬을 직접 실행할 때 샌드박스를 켜 둔 채 아래 명령을 쓰세요. 신뢰 설정이 없는 복제 세션은 데몬 기본값을 따릅니다. --trust-workspace는 이 데몬의 모든 작업 공간을 신뢰할 때만 사용하세요.",
        "For a manual daemon keep sandboxing on and use the command below. Forks without saved trust inherit daemon defaults. Use --trust-workspace only if you trust every workspace it serves.",
        "أبقِ العزل مفعّلًا عند تشغيل الخدمة يدويًا بالأمر أدناه. ترث النسخ بلا إعداد ثقة إعدادات الخدمة. استخدم ‎--trust-workspace فقط إذا وثقت بكل مساحات عملها."),
      commands:["muse serve --listen --allow-workspace-trust"]},
    {id:"stuck",title:t("Task가 응답하지 않아요", "Task stops responding", "المهمة لا تستجيب"),
      body:t("대화에서 에이전트가 승인이나 답변을 기다리는지 살펴보세요. 연결이 끊겼다면 다시 연결된 뒤 ‘다시 시도’를 누르세요. 그래도 응답이 없으면 에이전트를 재시작하기 전에 어떤 작업이 함께 중단되는지 확인하세요.",
        "Check the conversation for an approval or question. If disconnected, choose Retry once the agent is back. If still stuck, check what restarting that agent will interrupt below.",
        "ابحث عن موافقة أو سؤال في المحادثة. أعد المحاولة بعد عودة الاتصال بالوكيل. إن استمر التعطل فراجع أدناه أثر إعادة تشغيله."),
      related:["updates#runtime","agents#permissions"]},
    {id:"folder",title:t("섹션 폴더를 찾지 못해요", "Section folder missing", "مجلد القسم مفقود"),
      body:t("원래 위치에 폴더를 복원했거나 접근 권한을 고쳤다면 섹션에서 ‘다시 확인’을 누르세요. 폴더 이름이나 위치를 바꿨다면 다음 순서로 연결하세요.",
        "If you restored the folder or its permissions, select Check again in the Section. If you renamed or moved it, reconnect it as follows.",
        "إذا استعدت المجلد أو صلاحياته فاختر التحقق مجددًا في القسم. إذا تغيّر اسمه أو موقعه فأعد ربطه بالخطوات التالية."),
      steps:[
        t("‘이전 위치’와 대조해 ‘새 위치’에서 호스트의 폴더를 선택하거나 경로를 입력하세요.",
          "Compare Previous location with the host folder you select or type under New location.",
          "قارن الموقع السابق بمسار المجلد على المضيف الذي تختاره أو تكتبه في الموقع الجديد."),
        t("진행 중인 Task를 마치고 ‘폴더 다시 연결’을 누르세요. 순서는 유지되며 삭제된 워크트리는 별도로 복구해야 합니다.",
          "Finish active Tasks and choose Reconnect folder. Order is preserved. Deleted worktrees need separate recovery.",
          "أنه المهام الجارية وأعد ربط المجلد. يبقى الترتيب وتحتاج أشجار العمل المحذوفة إلى استعادة منفصلة."),
      ],
      image:"folder-recovery",
      details:[t("일부만 연결되면 섹션에는 이전 경로가 남습니다. 표시된 Task의 문제를 해결하고 같은 새 경로로 재시도하세요. 먼저 연결된 Task는 계속 쓸 수 있습니다.",
        "A partial failure leaves the old Section path. Fix the named Task and retry with the same new path. Repaired Tasks still work.",
        "عند الفشل الجزئي يبقى المسار القديم. أصلح المهمة المحددة وأعد المحاولة بالمسار الجديد نفسه. تبقى المهام التي أُصلحت متاحة.")]},
    {id:"restore",title:t("보관한 Task가 복원되지 않아요", "Restore fails in Archived", "فشل استعادة مهمة مؤرشفة"),
      body:t("다시 만들어진 워크트리는 그대로 두세요. 섹션 폴더, Git, 에이전트 연결을 복구한 뒤 보관함에서 ‘복원’을 다시 누르세요. Git이 손상된 채 변경을 버리고 보관했다면 대화만 보관함에 남을 수 있습니다.",
        "Keep any recreated worktree. Reconnect the Section, Git and the agent, then select Restore again in Archived. If you discarded changes while Git was broken, only the archived conversation may remain.",
        "اترك شجرة العمل التي أُعيد إنشاؤها. أعد ربط القسم وGit والوكيل ثم اختر الاستعادة مجددًا من الأرشيف. إذا تجاهلت التغييرات مع تعطل Git فقد تبقى المحادثة فقط."),
      related:["troubleshooting#folder","worktrees#archive"]},
    {id:"notifications",title:t("알림이 오지 않아요", "Notifications don’t arrive", "الإشعارات لا تصل"),
      body:t("알림을 놓친 시점에 호스트가 깨어 있고 서버가 실행 중이었는지 확인하세요. 알림을 받을 기기의 브라우저와 운영체제에서 알림을 허용한 뒤 Caffold 설정 → 알림에서 ‘새로고침’을 누르세요. 권한만 있고 구독하지 않은 상태라면 ‘켜기’를 누르세요. 전송에 실패한 알림은 다시 보내지 않으므로 놓친 내용은 대화에서 확인하세요.",
        "Check that the host was awake and the server running at the time. Allow notifications in the receiving browser and operating system, then choose Refresh in Settings → Notifications. If permission is granted but there is no subscription, choose Enable. Failed deliveries aren’t retried. Open the conversation to catch up.",
        "تحقّق من أن المضيف كان مستيقظًا والخادم يعمل وقتها. اسمح بالإشعارات في المتصفح ونظام التشغيل على الجهاز المستلم ثم اختر «تحديث» في الإعدادات ← الإخطارات. إذا مُنح الإذن دون اشتراك فاختر «تمكين». لا تُعاد محاولة التسليم عند الفشل، فراجع المحادثة لمعرفة ما فاتك."),
      related:["devices#push"]},
    {id:"voice",title:t("음성 입력 설정 버튼만 보여요", "Voice button opens setup", "زر الصوت يفتح الإعداد"),
      body:t("버튼을 누르고 음성 입력에서 Whisper 모델 다운로드를 마치거나 선택한 제공자의 키를 저장하세요. 대화로 돌아가 이 브라우저에서 마이크를 허용하세요.",
        "Tap it to download the Whisper model or save the selected provider’s key in Voice Input. Return to the conversation and allow the microphone in this browser.",
        "اضغط لتنزيل نموذج Whisper أو حفظ مفتاح المزوّد في الإدخال الصوتي. عُد للمحادثة واسمح بالميكروفون في هذا المتصفح."),
      related:["input#voice"]},
    {id:"report",title:t("문제 신고하기", "Report a problem", "الإبلاغ عن مشكلة"),
      body:t("설정 → Caffold 정보에서 ‘진단 정보 복사’를 눌러 버전과 빌드를 가져오세요. 재현 순서와 오류 전후 로그만 골라 민감한 정보를 가린 뒤 GitHub에 첨부하세요. Mac에서 서버가 응답하지 않았다면 stalls 폴더의 해당 보고서도 확인하세요.",
        "Use Settings → About Caffold → Copy diagnostics for versions and builds. Share steps and relevant log lines on GitHub after redacting secrets. For a Mac hang, include the matching stalls report.",
        "انسخ معلومات التشخيص من الإعدادات ← حول Caffold للحصول على الإصدارات والبناء. أرفق الخطوات والسطور المهمة في GitHub بعد حجب الأسرار. لتعليق Mac أضف تقرير stalls المقابل."),
      commands:["macOS · ~/Library/Logs/Caffold/caffold.log",
        "macOS · ~/Library/Application Support/Caffold/data/diagnostics/stalls/",
        "Linux · journalctl --user -u caffold"]},
  ]});
}

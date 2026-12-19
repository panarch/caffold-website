import { translator } from "./translations.js";
import { displayLanguages, type DisplayLocale } from "./locales.js";

export const languages = Object.keys(displayLanguages) as DisplayLocale[];
export type Locale = typeof languages[number];
export const agents = ["Codex", "Claude Code", "Grok", "Antigravity", "GitHub Copilot", "Muse Code"];

export function content(locale: Locale) {
  const t = translator(locale);
  const nav = {
    "": t("홈", "Home", "الرئيسية"),
    "get-started": t("시작하기", "Get Started", "ابدأ الآن"),
    features: t("기능", "Features", "الميزات"),
    "use-cases": t("활용 사례", "Use Cases", "حالات الاستخدام"),
    docs: t("문서", "Docs", "الوثائق"),
    changelog: t("변경 기록", "Changelog", "سجل التغييرات"),
  };

  const featureNames = {
    workspace: t("작업 공간","Workspace","مساحة العمل"),
    bots: t("봇","Bots","الروبوتات"),
    anywhere: t("기기 간 전환","Anywhere","التنقل بين الأجهزة"),
    agents: t("에이전트","Agents","الوكلاء"),
    development: t("개발","Development","التطوير"),
    automation: t("자동화","Automation","الأتمتة"),
  };
  const features = [
    {
      id: "workspace", icon: "network", name: featureNames.workspace, use: "pm", doc: "board",
      title: t("봇이 정리한 일에서 내 차례 찾기", "See where your bot needs a decision", "ما الذي ينتظر قرارك على اللوحة؟"),
      intro: t("홈페이지를 고치는데 시안부터 고를지, 작은 화면부터 검사할지 헷갈립니다. 프로젝트를 맡은 봇에게 이렇게 이야기해 보세요.", "You’re updating the homepage. Which comes first, picking a design or testing a small screen? Tell the project bot what you need.", "هل تختار التصميم أم تختبر الشاشة الصغيرة أولًا؟ أخبر بوت المشروع بما تحتاجه."),
      points: [
        t("이 예시에서 봇은 두 일을 한 박스에 묶었습니다. 선을 따라가면 시안을 고른 뒤 재생 검사가 이어집니다.", "Here the bot grouped both cards in one box. The line shows the plan to test playback after you pick a layout.", "جمع البوت البطاقتين في إطار. يشير الخط إلى أن الاختبار يأتي بعد الاختيار."),
        t("검토할 일이 늘자 PM이 순서대로 정리했습니다. ‘결정 필요’가 표시된 시안부터 선택하세요.", "As more reviews came in, the PM put them in order. The design marked “Needs decision” comes first.", "رتّب المدير المراجعات. تأتي البطاقة «بانتظار قرار» أولًا."),
        t("‘검토 중’ 목록에서 ‘모바일 시안 선택’을 누르고 연결된 작업 ‘홈페이지 레이아웃’을 여세요.", "Open Choose a mobile layout under In review to find the linked Homepage layout Task.", "افتح اختيار تصميم الهاتف في قيد المراجعة للوصول إلى مهمة تخطيط الصفحة الرئيسية المرتبطة."),
      ],
    },
    {
      id: "bots", icon: "bot", name: featureNames.bots, use: "gathering", doc: "bots",
      title: t("다음 일까지 기억하는 봇", "Give a bot an ongoing role", "امنح البوت دورا مستمرا"),
      intro: t("시안 검토를 챙기는 PM이나 모임을 준비하는 도우미처럼, 계속 맡길 역할을 대화로 정하세요.", "Give your bot a job that lasts beyond one Task, from coordinating a launch to planning a gathering.", "حدد للبوت دورا يتجاوز مهمة واحدة، من تنسيق إطلاق الموقع إلى التحضير للقاء."),
      points: [
        t("웹사이트를 맡은 PM에게 폰에서 겪은 불편을 이야기했습니다. PM은 시안 두 개를 준비할 작업을 만들고 답변에 링크를 남겼습니다.", "Bots can start project Tasks and ask for reports.", "يمكن للبوت إنشاء مهام المشروع وطلب التقارير."),
        t("결정한 내용은 PM에게 파일로 남겨 달라고 했습니다. 다음에 이 봇의 ‘파일’을 열면 Brief.md가 있습니다.", "Each bot has its own conversation, board and Files.", "لكل بوت محادثة ولوحة وملفات خاصة به."),
        t("다른 봇과도 나눌 내용이라면 공유 노트가 편합니다. 가령 모임 준비 봇이 Bots 폴더에 인원을 적어 두면 장보기 봇도 그 노트를 읽을 수 있습니다.", "Read shared memory in the top-level Bots folder in Notes and ask for corrections.", "راجع الذاكرة المشتركة في مجلد Bots الرئيسي في الملاحظات واطلب التصحيح."),
      ],
    },
    {
      id: "anywhere", icon: "smartphone", name: featureNames.anywhere, use: "mobile", doc: "devices",
      title: t("기기를 바꿔도 같은 작업을 이어서", "One Task across devices", "مهمة واحدة عبر الأجهزة"),
      intro: t("이동 중에도 같은 Task를 열어 변경을 읽고 후속 요청을 보낼 수 있습니다.", "Reopen the same Task on the move, inspect a change and send a follow-up.", "افتح المهمة نفسها أثناء التنقل وراجع التغيير وأرسل توجيها جديدا."),
      points: [
        t("호스트를 켜 둔 채 폰에서 Tailscale 비공개 주소를 열면 같은 대화가 보입니다. 재생 버튼이 잘 보이는지 그 자리에서 다시 물어봤습니다.", "Keep your host awake and connect over its private Tailscale address.", "أبق الجهاز المضيف مستيقظا واتصل بعنوان Tailscale الخاص."),
        t("폰에서는 파일을 눌러 읽고 키보드에서는 F로 동작을 찾으세요.", "Tap a file on your phone or press F on a keyboard to find actions.", "اضغط على ملف في الهاتف أو استخدم F لإظهار الإجراءات."),
        t("음성 입력을 설정하면 말로 다음 요청을 작성할 수 있습니다.", "Set up voice input to dictate your next request.", "جهز الإدخال الصوتي لإملاء طلبك التالي."),
      ],
    },
    {
      id: "agents", icon: "layers", name: featureNames.agents, use: "parallel", doc: "agents",
      title: t("작업에 맞는 에이전트 선택", "Choose an agent for each Task", "اختر الوكيل المناسب لكل مهمة"),
      intro: t("호스트에 로그인한 CLI 하나로 시작하세요. 선택한 모델을 제공하는 에이전트가 그 Task를 맡습니다.", "Start with one signed-in CLI. The agent that provides the selected model owns that Task.", "ابدأ بأداة واحدة مسجل دخولك فيها. يتولى المهمة الوكيل الذي يوفر النموذج المختار."),
      points: [
        t("같은 저장소에서 두 작업이 진행 중입니다. 담당 에이전트에게 작업 위치를 물었더니 두 브랜치를 따로 알려 줬습니다.","Open the assigned Task and review its files in Working Tree.","افتح المهمة وراجع الملفات في شجرة العمل."),
        t("직접 승인이 필요한 경우 실행할 명령과 허용 범위를 먼저 확인하세요.", "Review the command and its scope before granting access.", "راجع الأمر ونطاقه قبل الموافقة."),
        t("다른 제공자로 이어가면 새 Task가 이전 대화를 요약하고 다음 요청을 기다립니다.", "Continue with a different provider in a new Task that reads and summarizes the earlier work.", "تابع مع مزود آخر في مهمة جديدة تقرأ العمل السابق وتلخصه."),
      ],
    },
    {
      id: "development", icon: "git-branch", name: featureNames.development, use: "parallel", doc: "worktrees",
      title: t("두 작업을 맡기고 따로 검토하기", "Delegate two changes and review each one", "فوّض تعديلين وراجع كلًا على حدة"),
      intro: t("홈과 번역이 같은 저장소에 있어도 각각의 워크트리에서 작업할 수 있습니다.", "Give the homepage and its translation separate worktrees in the same repository.", "خصص شجرة عمل للصفحة الرئيسية وأخرى للترجمة في المستودع نفسه."),
      points: [
        t("여기서는 홈페이지 담당자가 소개 문구를 영상 아래로 옮겼습니다. 독일어 번역은 다른 작업에 남아 있습니다.", "The layout agent moved the intro below the video. The translation stays in the other task.", "نقل الوكيل المقدمة أسفل الفيديو. بقيت الترجمة في المهمة الأخرى."),
        t("작업 트리에서 변경을 보고 지원되는 코드의 정의를 따라가세요.", "Inspect the Working Tree diff and jump to definitions in supported code.", "راجع الفروق في شجرة العمل وانتقل إلى تعريفات الشيفرة المدعومة."),
        t("파일을 미리 보고 같은 폴더의 터미널에서 직접 확인하세요.", "Preview a file or open a terminal in the same folder.", "عاين الملف أو افتح الطرفية في المجلد نفسه."),
      ],
    },
    {
      id: "automation", icon: "calendar-clock", name: featureNames.automation, use: "weekly", doc: "schedules",
      title: t("매주 챙기던 업데이트를 봇에게", "Let a bot watch releases each week", "دع البوت يتابع الإصدارات أسبوعيًا"),
      intro: t("새 버전이 나와도 매번 우리 코드를 고칠 필요는 없죠. 어떤 소식만 듣고 싶은지 PM에게 말해 보세요.", "A new release may change nothing for you. Tell the PM which changes deserve a heads-up.", "قد لا يؤثر الإصدار في مشروعك. أخبر المدير متى تريد تنبيهًا."),
      points: [
        t("PM이 서울 시간으로 월요일 오전 9시에 반복하는 일정을 잡았습니다. 자동화에서 다음 날짜를 볼 수 있습니다.", "The PM scheduled Mondays at 9 am in Seoul. Open Automation for the next date.", "حدد المدير كل اثنين في التاسعة بتوقيت سيول. الموعد القادم في «الأتمتة»."),
        t("시계 아이콘을 누르면 요청이 언제 전달됐는지 나옵니다.", "The clock shows when the request was submitted.", "تعرض الساعة وقت إرسال الطلب."),
        t("PM에게 보고 예시를 부탁했습니다. 실행 명령에 어떤 영향이 있는지, 다음에 무엇을 시험할지 짚어 줍니다.", "We asked for a sample report. The PM explains the impact on the launch command and suggests a test.", "يوضح التقرير النموذجي من المدير أثر التغيير على أمر التشغيل ويقترح اختبارًا."),
      ],
    },
  ];

  const cases = [
    {
      id: "pm", doc: "subscriptions", icon: "bot",
      title: t("홈페이지 시안 두 개를 받아 하나 고르기", "Get two homepage designs and choose one", "الاختيار بين تصميمين للصفحة الرئيسية"),
      lead: t("폰에서 재생 버튼이 잘 안 보입니다. 홈페이지를 맡은 PM 봇은 시안을 고르는 일과 선택한 안을 검사하는 일을 나눴습니다. 지금은 내 선택을 기다립니다.", "The play button is hard to find on a phone. The PM bot split the work into choosing a layout and testing it. It’s waiting for your choice.", "يصعب العثور على زر التشغيل بالهاتف. فصل المدير الاختيار عن الاختبار وينتظر قرارك."),
      to: t("PM 봇에게", "Ask the PM bot", "اطلب من بوت مدير المشروع"),
      prompt: t("caffold-website를 폰으로 열었을 때 영상이 바로 보이면 좋겠어. 시안 두 개만 준비해 줘.", "I want the video visible as soon as I open caffold-website on my phone. Show me two layouts.", "أريد رؤية الفيديو فور فتح caffold-website على هاتفي. اقترح تصميمين."),
      step: t("A는 소개를 줄여 영상 앞에 둡니다. B는 소개를 그대로 두고 영상부터 보여 줍니다. 소개를 줄이고 싶지 않다면 이 작업에 바로 답하세요.", "A shortens the intro. B keeps it intact below the video. To keep the full text, reply in this task.", "يختصر A المقدمة، ويضعها B كاملة تحت الفيديو. للاحتفاظ بالنص أجب في المهمة."),
      reply: t("B로 해 줘. 소개는 영상 아래로 옮기고 390px에서 재생을 확인해 줘.", "B, please. Put the intro below the video. Check playback at 390 px.", "أختار B. ضع المقدمة أسفل الفيديو وتحقق من التشغيل بعرض 390 بكسل."),
      result: t("B안을 고른 뒤 PM 대화로 돌아가 보세요. ‘구독한 작업’에 홈페이지 레이아웃이 있습니다. 덕분에 PM은 작업이 끝났다는 소식을 받았고, 390 × 844 화면에서 재생 버튼이 보인다고 보고했습니다.", "The task appears in the PM’s “Subscribed Tasks”. That tells the PM when work ends. In the report below, the PM also checked the 390 × 844 screenshot for the play button.", "تظهر المهمة في «المهام المُتابَعة» لدى المدير فيُبلّغ عند انتهائها. وفي التقرير راجع أيضًا زر التشغيل على لقطة 390 × 844."),
    },
    {
      id: "parallel", doc: "worktrees", icon: "git-branch",
      title: t("한 저장소에서 두 작업 병행하기", "Work in parallel in one repository", "أنجز مهمتين في مستودع واحد"),
      lead: t("영상 위치와 독일어 버튼 문구를 동시에 바꾸려고 합니다. PM이 두 일을 각각 다른 담당자에게 맡겼습니다.", "You want the video moved and a German button relabeled at the same time. The PM gave each change its own task.", "تريد نقل الفيديو وتعديل نص الزر الألماني بالتوازي. خصص المدير مهمة لكل تغيير."),
      to: t("홈페이지 레이아웃에", "First Task", "للمهمة الأولى"),
      prompt: t("소개는 영상 아래로 옮겨 줘. 커밋하기 전에 보여 줘.", "Move the intro below the video. Show me before committing.", "انقل المقدمة أسفل الفيديو وأرني التغيير قبل تثبيته."),
      step: t("독일어 번역을 열고 번역만 맡기세요.", "Give the second Task only the translation.", "اطلب الترجمة من المهمة الثانية فقط."),
      reply: t("독일어 설치 버튼만 ‘Jetzt installieren’으로 바꿔 줘. 커밋은 기다려 줘.", "Change only the German install button to “Jetzt installieren”. Hold off on committing.", "غيّر زر التثبيت الألماني فقط إلى «Jetzt installieren». انتظر قبل تثبيت التغيير."),
      result: t("두 담당자가 각자 작업할 폴더를 마련했습니다. 홈 쪽 변경은 Homepage.tsx에, 번역 쪽 변경은 locales/de.json에만 있어야 합니다.", "Each agent has its own folder. Expect only Homepage.tsx for layout and locales/de.json for translation.", "لكل وكيل مجلد مستقل. يتغيّر Homepage.tsx وحده للتصميم وlocales/de.json للترجمة."),
    },
    {
      id: "mobile", doc: "devices", icon: "smartphone",
      title: t("자리를 비워도 이어지는 코드 검토", "Continue a code review across devices", "تابع مراجعة الشيفرة عبر الأجهزة"),
      lead: t("책상에서 시작한 코드 검토를 이동 중에 이어 갑니다. 돌아오면 같은 Task에서 검사 결과를 확인합니다.", "Start at your desk, review the change on the move and return to the same Task for the result.", "ابدأ على الحاسوب وراجع التعديلات أثناء التنقل ثم ارجع إلى المهمة نفسها للنتيجة."),
      to: t("브라우저 검사가 가능한 Task에", "In a Task with browser access", "في مهمة يمكنها استخدام المتصفح"),
      prompt: t("너비 390px에서 스크롤 없이 재생 버튼이 보이는지 확인하고 화면과 결과를 보내 줘.", "Check at 390 px. Is the play button visible without scrolling? Send the screenshot and result.", "تحقق بعرض 390 بكسل. هل يظهر زر التشغيل دون تمرير؟ أرسل اللقطة والنتيجة."),
      result: t("책상에 돌아와서도 ‘홈페이지 레이아웃’에 폰으로 보낸 질문과 답이 남아 있습니다. 담당 에이전트가 보낸 화면을 열어 재생 버튼이 아래로 밀리지 않았는지 살펴보세요.", "Check the play button in the screenshot. Definition lookup needs a language server and works on current files and the new side of the diff.", "راجع موضع الزر في الصورة. يحتاج الانتقال إلى التعريف إلى خادم لغة ويعمل في الملفات الحالية والجانب الجديد من الفروق."),
    },
    {
      id: "weekly", doc: "schedules", icon: "calendar-clock",
      title: t("매주 바뀐 것만 보고받기", "Get a weekly report only when something changes", "تلق تقريرا أسبوعيا عند وجود تغييرات فقط"),
      lead: t("매번 릴리즈 노트를 읽는 대신 우리 프로젝트에 영향을 줄 때만 알고 싶습니다. PM은 에이전트별로 점검할 일을 정리했습니다.", "You only want to hear about releases that affect your project. The PM has grouped checks by agent.", "تريد معرفة الإصدارات التي تؤثر في مشروعك فقط. رتّب المدير الفحوص حسب الوكيل."),
      to: t("Caffold PM에게", "Ask Caffold PM", "اطلب من Caffold PM"),
      prompt: t("매주 월요일 아침 9시 서울 시간에 Codex CLI 새 버전을 살펴봐 줘. 우리 코드에 영향이 있을 때만 이유와 함께 알려 줘.", "Check Codex CLI releases every Monday at 9 am Seoul time. Only notify me if our code is affected, and tell me why.", "راجع إصدارات Codex CLI كل اثنين في التاسعة صباحًا بتوقيت سيول. نبّهني فقط إذا تأثر كودنا واذكر السبب."),
      result: t("다음 월요일이 잡혔다면 예약은 된 겁니다. 실행일에는 PM의 답과 노트에서 어떤 버전을 비교했고 무엇이 달라졌는지 읽어 보세요.", "A date next Monday confirms the schedule. After that date, the PM’s reply and notes should tell you which versions changed and how.", "يؤكد تاريخ الاثنين الجدولة. بعد التشغيل راجع رد المدير وملاحظاته لمعرفة الإصدارات والفروق."),
    },
    {
      id: "gathering", doc: "notes", icon: "book-open",
      title: t("두 봇과 모임 준비하기", "Plan a gathering with two bots", "خطط للقاء مع بوتين"),
      lead: t("토요일 점심에 샌드위치를 몇 개씩 사야 할까요? 모임 준비 봇이 인원 확정과 장보기 목록을 따로 챙깁니다.", "How many sandwiches of each kind do you need for Saturday lunch? The planner tracks the guest count and shopping list separately.", "كم شطيرة من كل نوع لغداء السبت؟ يتابع المنظّم العدد وقائمة المشتريات كلًا على حدة."),
      to: t("모임 준비 봇에게", "Ask the planner", "لبوت التخطيط"),
      prompt: t("토요일 점심은 12명이고 그중 두 명은 채식을 해. 한 명에 하나씩 먹을 거야. 장보기 봇도 볼 수 있게 적어 둬.", "There are 12 of us for lunch on Saturday, including two vegetarians. One sandwich each. Write it down where the shopping bot can read it.", "نحن 12 للغداء يوم السبت، بينهم نباتيان. شطيرة لكل شخص. دوّن ذلك ليراه بوت التسوق."),
      step: t("노트를 확인하고 장보기 봇에게 부탁하세요.", "Check the Note and ask the shopping bot.", "راجع الملاحظة ثم اطلب من بوت التسوق."),
      reply: t("Bots / 모임 계획을 읽고 모두를 위한 샌드위치 목록을 만들어 줘.", "Read Bots / Gathering plan. Make a sandwich list for everyone.", "اقرأ «خطة اللقاء» في Bots وأعد قائمة شطائر للجميع."),
      result: t("장보기 봇이 열두 명 중 두 명을 채식으로 계산해 일반 10개와 채식 2개를 제안했습니다. 인원이 바뀌면 모임 준비 봇에게 먼저 알려 주세요. 노트가 바뀌면 장보기 봇에게 다시 계산을 부탁하면 됩니다.", "Check for 10 regular and 2 vegetarian sandwiches. If the count changes, ask to update the Note and calculate again.", "تأكد من وجود 10 شطائر عادية واثنتين نباتيتين. عند تغير العدد اطلب تحديث الملاحظة وإعادة الحساب."),
    },
  ];
  // Reuse the same opening messages wherever the corresponding conversations appear.
  const prompts = {
    agent: t("에이전트에게", "Ask the agent", "للوكيل"), bot: t("봇에게", "Ask your bot", "للبوت"),
    task: t("담당 작업에", "In the linked Task", "في المهمة المرتبطة"), shopping: t("장보기 봇에게", "Ask the shopping bot", "لبوت التسوق"), translation: t("독일어 번역 작업에", "In the German translation Task", "في مهمة الترجمة الألمانية"),
    sample: t("다음 예약 전에 지난 두 월요일 노트로 보고서 예시를 보여 줘.", "Show a sample report using the last two Monday notes before we schedule the next run.", "اعرض مثالا من ملاحظتي الاثنين الماضيتين قبل جدولة التشغيل التالي."),
    branch: t("브랜치와 변경한 파일을 보여 줘.", "Show your branch and changed file.", "أرني الفرع والملف المعدّل."),
    trees: t("검토 전에 홈페이지와 번역의 작업 디렉터리를 각각 보여 줘.", "Show the separate worktrees for homepage and translation before review.", "اعرض شجرتي عمل الصفحة الرئيسية والترجمة قبل المراجعة."),
    role: t("이름은 Caffold PM이야. 우리 웹사이트 검토를 조율해 줘.", "Your name is Caffold PM. Coordinate reviews for our website.", "اسمك Caffold PM. نسّق مراجعات موقعنا."), first: t("이 프로젝트를 로컬에서 실행하려면 어떤 명령을 쓰면 돼? 그 명령이 나온 파일과 줄도 알려 줘.", "What command starts this project locally? Show me the file and line where it’s defined.", "ما الأمر الذي يشغّل هذا المشروع محليًا؟ أرني الملف والسطر الذي يعرّفه."),
    organize: t("홈페이지를 개편할 거야. 시안부터 고르고 나서 폰에서도 영상이 잘 보이는지 살펴보고 싶어. 할 일 좀 정리해 줘.", "We’re redoing the homepage. I want to pick a layout first, then check the video on a phone. Organize the work for me.", "سنجدّد الصفحة الرئيسية. أريد اختيار التصميم ثم اختبار الفيديو على الهاتف. رتّب لي العمل."), order: t("폰 다음엔 태블릿도 보자. 내가 볼 순서대로 정리하고, 끝난 건 옆에 따로 모아 줘.", "Let’s check tablets after phones. Put things in review order and keep finished items to the side.", "بعد الهاتف لنراجع الجهاز اللوحي. رتّب العمل حسب المراجعة وضع ما اكتمل جانبًا."), brief: t("B안으로 정한 이유와 폰에서 확인한 내용을 Brief.md로 남겨 줘.", "Save why we chose B and what you checked on the phone in Brief.md.", "احفظ في Brief.md سبب اختيار B وما راجعته على الهاتف."),
  };
  return { t, nav, features, featureNames, cases, prompts };
}

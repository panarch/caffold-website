import {content,type Locale} from "./content.js";

type Section = {id:string; title:string; body:string; image?:string; prompt?:string; recipient?:string};
export type Article = {id:string; group:string; title:string; sections:Section[]};

// Preserve published fragments independently of grouping or page names.
export const destinations:Record<string,string>={
  host:"host#install", devices:"devices#connect",settings:"host#settings",
  agents:"agents#cli",permissions:"agents#permissions",browser:"agents#browser",
  start:"tasks#start",conversation:"tasks#conversation",plan:"tasks#plan",organize:"tasks#organize",fork:"tasks#fork",
  worktrees:"worktrees#isolate",archive:"worktrees#archive",
  bots:"bots#role",messages:"bots#messages",subscriptions:"subscriptions#subscribe",issues:"board#issue",layout:"board#layout",
  schedules:"schedules#create",runs:"schedules#history",push:"devices#push",
  notes:"notes#memory",files:"notes#files",
  review:"development#review",viewer:"development#viewer",symbols:"development#symbols",git:"development#git",terminal:"development#terminal",
  keyboard:"input#keyboard",voice:"input#voice",
  data:"updates#data",updates:"updates#backup",recovery:"updates#recovery",uninstall:"updates#uninstall",
};

export function reference(locale:Locale,core:Article[]) {
  const {t}=content(locale);
  const find=(id:string)=>core.find(doc=>doc.id===id)!;
  const add=(id:string,title:string,body:string,image?:string):Section=>({id,title,body,image});
  const extra=(id:string,title:string,sections:Section[])=>core.push({id,title,sections,group:""});
  extra("host",t("호스트와 설정","Host and settings","المضيف والإعدادات"),[
    add("install",t("어느 컴퓨터에 설치할까?","Choose a host","اختيار المضيف"),
      t("저장소가 있는 컴퓨터에 서버와 CLI를 함께 둡니다. Apple silicon Mac은 macOS 14 이상에서 Homebrew로 설치하고 응용 프로그램의 Caffold Server → Open Caffold를 선택하세요. Linux는 x86_64 또는 aarch64, glibc 2.28 이상, systemd 사용자 세션에서 설치 스크립트를 실행합니다. 설치 명령은 시작하기에 있습니다.",
        "Install the server and CLI together on the machine with the repository. On Apple silicon with macOS 14+, install with Homebrew and choose Caffold Server → Open Caffold. On x86_64 or aarch64 Linux, use the installer with glibc 2.28+ and a systemd user session. See Get Started for commands.",
        "ثبّت الخادم وأداة الوكيل على جهاز المستودع. على Apple silicon مع macOS 14 أو أحدث استخدم Homebrew وافتح Caffold Server ثم Open Caffold. على Linux استخدم المثبت مع x86_64 أو aarch64 وglibc 2.28 وجلسة systemd للمستخدم. الأوامر في دليل البدء.")),
    add("local",t("로컬 주소 열기","Open locally","الاتصال المحلي"),
      t("호스트에서 http://127.0.0.1:5178을 엽니다. 원격 Linux에 SSH로 접근한다면 내 컴퓨터에서 ssh -L 5178:127.0.0.1:5178 your-host를 실행하고 호스트 이름만 바꾸세요. 연결을 유지한 채 같은 주소를 엽니다. 자체 로그인이 없으므로 공개 포트로 열지 마세요.",
        "Open http://127.0.0.1:5178 on the host. For a remote Linux host, run ssh -L 5178:127.0.0.1:5178 your-host locally with your hostname. Keep the tunnel open and use the same address. There is no sign-in, so keep the port private.",
        "افتح http://127.0.0.1:5178 على المضيف. لخادم Linux بعيد نفذ محليا ssh -L 5178:127.0.0.1:5178 your-host باسم مضيفك وأبق النفق مفتوحا. لا تعرض المنفذ للعامة فلا يوجد تسجيل دخول.")),
    add("settings",t("이 기기만 바꾸기","Browser or host?","المتصفح أم المضيف؟"),
      t("하단 설정에서 모양·글꼴·키보드·파일 선택은 브라우저마다 다릅니다. 글꼴 파일은 호스트가 공유합니다. 표시 언어와 이름 및 아이콘은 연결된 기기에도 적용됩니다. 코드를 고치려면 에이전트에게 요청하거나 터미널을 여세요. 노트와 계획을 바꿀 때는 해당 에이전트에게 원하는 내용을 말하세요.",
        "Appearance, Fonts, Keyboard and Files choices under Settings are local to this browser. Font files, display language and host identity are shared. Ask the agent to edit Notes and plans. For code changes you can also open Terminal.",
        "خيارات المظهر والخطوط ولوحة مفاتيح والملفات خاصة بالمتصفح. ملفات الخطوط واللغة وهوية المضيف مشتركة. اطلب من الوكيل تحرير الملاحظات والخطط واستخدم الطرفية أيضا لتعديل الشيفرة."),"settings-appearance")
  ]);
  find("agents").sections.push(
    add("missing",t("모델이나 계정이 다를 때","Missing models or wrong account","اختفاء النماذج أو اختلاف الحساب"),
      t("호스트의 CLI에서 원하는 계정으로 로그인한 뒤 해당 에이전트 설정에서 실행 경로와 계정을 대조하세요. Codex는 CLI와 App-server 버전이 다를 수 있습니다. Claude의 runner, Grok의 Leader 상태를 확인하세요. Antigravity와 Muse는 Refresh 후 다시 봅니다. Muse는 폴더 신뢰와 샌드박스도 필요합니다. Copilot은 계정이 허용한 모델만 선택할 수 있습니다.",
        "Sign in through the host CLI. Match its path and account in Settings. Codex CLI and App-server versions can differ. Check Claude’s runner or Grok’s Leader. Refresh Antigravity or Muse and verify workspace trust and sandbox for Muse. Copilot models depend on the account.",
        "سجل الدخول على المضيف وقارن المسار والحساب في الإعدادات. قد يختلف إصدار Codex عن App-server. تحقق من runner أو Leader ثم حدّث Antigravity أو Muse وتحقق من الثقة والعزل في Muse. نماذج Copilot حسب الحساب."),"agents"),
    add("decides",t("자동 검토를 선택하기 전에","Before enabling Caffold decides","قبل تفعيل Caffold تقرر"),
      t("설정 → 에이전트 도구 → 권한 승인 모델에서 Jev 또는 OpenAI 키를 확인하고 규칙을 저장합니다. ‘Caffold가 결정’을 선택하면 승인 요청, 작업 위치와 최근 직접 입력한 요청 최대 10개가 검토 모델로 갑니다. 5초를 넘기거나 검토가 실패하면 카드에서 직접 판단하세요. 모르는 명령은 거절하고 더 좁은 범위로 요청하세요.",
        "Check a Jev or OpenAI key and save rules in Settings → Agent Tools → Approval Model. Caffold decides shares approval details, working location and up to ten recent direct prompts. Review the card yourself on failure or a five-second timeout. Deny unfamiliar commands and request a narrower scope.",
        "تحقق من مفتاح Jev أو OpenAI واحفظ القواعد في نموذج الموافقة. يرسل Caffold تقرر تفاصيل الطلب والمجلد وآخر عشرة طلبات مباشرة بحد أقصى. قرر يدويا عند الفشل أو بعد خمس ثوان. ارفض الأمر المجهول واطلب نطاقا أضيق.")),
    add("browser",t("브라우저와 로그인 맡기기","Browser profiles and sign-in","ملفات المتصفح وتسجيل الدخول"),
      t("설정 → 에이전트 도구 → 브라우저 사용에서 호스트에 Playwright CLI와 Mac용 Chrome 또는 Linux용 Chromium을 준비하고 Refresh를 누르세요. 계정별 프로필과 주소를 지정해 열어 달라고 한 뒤 작업 상세 정보의 브라우저 보기에서 확인하세요. 로그인은 프로필에 남습니다. 자물쇠 링크에서 탭과 도메인을 확인하고 직접 입력하세요. 대상이 다르면 Later로 미루세요.",
        "Set up Playwright CLI and Chrome on Mac or Chromium on Linux in Browser Use. Refresh, request a specific profile and URL, then check Browser view in Task details. Profiles retain sign-ins. Use the lock link to enter secrets yourself after checking the tab and origin, or choose Later.",
        "جهّز Playwright CLI وChrome على Mac أو Chromium على Linux من استخدام المتصفح. اضغط Refresh وحدد الملف والرابط وافحص عرض المتصفح. يبقى الدخول محفوظا في الملف. أدخل السر بنفسك عبر القفل بعد فحص التبويب والنطاق أو اختر Later."),"settings-browser-use"));
  extra("tasks",t("첫 입력부터 인계까지","From prompt to handoff","من الطلب إلى التسليم"),[
    add("start",t("폴더와 첨부 선택하기","Folder and attachments","المجلد والمرفقات"),
      t("작업 → ☰ → 새 작업에서 호스트 폴더와 모델, 권한을 확인하세요. 클립·붙여넣기·드롭으로 파일을 최대 10개, 개당 5 GiB까지 붙입니다. 폴더는 제외합니다. 호스트에 10 GiB를 남겨야 합니다. 전송 전 이름을 확인하세요. 업로드는 작업 폴더의 .caffold/uploads/에 남습니다. 중단되면 초안과 전송 목록부터 확인하세요.",
        "In Tasks → ☰ → New Task check the host folder, model and permissions. Attach up to ten files, 5 GiB each, via clip, paste or drop. Leave 10 GiB free on the host. Check names and drafts after cancellation. Uploads remain in .caffold/uploads/ in the working directory.",
        "من المهام ثم ☰ ثم مهمة جديدة راجع المجلد والنموذج والأذونات. أرفق حتى عشرة ملفات، 5 GiB لكل ملف، واترك 10 GiB فارغة. تحقق من الأسماء والمسودة بعد الإلغاء. تبقى الملفات في ‎.caffold/uploads/‎."),"composer-attachments"),
    add("conversation",t("대기 중인 일과 중단 구분하기","Pending input and stopping","الانتظار والإيقاف"),
      t("목록에서 대화를 열어 질문에는 답하고 승인 카드에서는 대상과 경로를 확인하세요. 작업 시간이 표시된 줄을 펼쳐 실행 결과를 읽습니다. 진행 중 추가 지시는 대기할 수 있습니다. Antigravity는 승인부터 처리하세요. 현재 턴 중지는 이미 쓴 파일을 되돌리지 않습니다. 남은 변경과 입력창으로 돌아온 메시지를 확인한 뒤 재개하세요.",
        "Open a Task to answer questions or inspect approval cards. Expand Worked for to review output. New instructions may queue. Resolve Antigravity approvals first. Stop current turn leaves file edits in place. Inspect changes and any text returned to the composer before resuming.",
        "افتح المهمة وأجب عن الأسئلة وراجع الأذونات. وسّع Worked for للنتائج. قد ينتظر الطلب الجديد. عالج أذونات Antigravity أولا. يترك إيقاف التحول الحالي تعديلات الملفات. راجعها والنص المعاد للحقل قبل المتابعة."),"approval-card"),
    add("plan",t("진행률과 남은 일 보기","Read the current plan","قراءة الخطة"),
      t("일이 길어지면 담당 에이전트에게 계획과 체크리스트를 부탁하세요. 계획이 생기면 입력창 위에 제목과 완료 수가 나타납니다. 누르면 남은 일도 보입니다. 경고가 뜨면 작업 폴더의 .caffold/plans/current/에 PLAN.md와 CHECKLIST.md가 모두 있는지 확인하세요. 완료 표시는 체크 항목 수입니다. 종료하려면 두 파일을 함께 옮겨 달라고 하세요.",
        "Ask for a plan and checklist. Open the title and count above the composer. If warned, check for both PLAN.md and CHECKLIST.md in .caffold/plans/current/. The count reflects checked items. Ask to move both files together to close the plan.",
        "اطلب خطة وقائمة تحقق واضغط العنوان والعدد فوق الحقل. عند التحذير تأكد من وجود PLAN.md وCHECKLIST.md في ‎.caffold/plans/current/‎. العدد للعناصر المحددة. اطلب نقل الملفين معا للإنهاء."),"current-plan-checklist"),
    add("organize",t("섹션에서 작업 찾기","Find a Task by Section","ابحث في القسم"),
      t("섹션의 +로 최근 설정을 이어 새 작업을 열 수 있습니다. 같은 이름이 있다면 작업 상세 정보에서 경로와 ID를 대조하세요. 자주 쓰는 작업은 ‘작업 고정’으로 위에 두고 목록 위 ☰에서 작업이나 섹션 순서를 바꾸세요.",
        "Use + in a Section to reuse its recent settings. Verify paths and IDs in Task details. Pin frequently used Tasks and open ☰ to reorder Tasks or Sections.",
        "استخدم + في القسم لإعادة استخدام إعداداته. تحقق من المسار والمعرف في التفاصيل. ثبت المهام المهمة وأعد ترتيب المهام والأقسام من ☰."),"task-menu"),
    add("existing",t("외부 대화 가져오기","Existing conversations","المحادثات السابقة"),
      t("섹션 → 기존 대화 → Fork conversation에서 세션 ID를 입력하고 미리 봅니다. 실행 여부가 불명확하면 원래 작업부터 확인하세요. 새 대화가 보이지 않으면 목록을 다시 확인한 뒤에만 재시도하세요.",
        "Enter the session ID under Existing conversations → Fork conversation. Check the preview and original session state. Look for a new Task before retrying.",
        "أدخل معرف الجلسة في المحادثات الجارية ثم Fork conversation. تحقق من المعاينة والحالة الأصلية وابحث عن المهمة قبل إعادة المحاولة."),"section-detail"),
    add("fork",t("대화만 복제하기","Fork the conversation","نسخ المحادثة"),
      t("실행과 백그라운드 작업이 끝나면 작업 상세 정보 → 작업 복제에서 대상 폴더를 선택합니다. 같은 제공자의 새 대화가 생깁니다. 브랜치나 파일, 미커밋 변경은 복제되지 않으므로 수정 전 작업 위치를 확인하세요.",
        "After background work stops, choose Task details → Fork task and a folder. This starts an independent conversation with the same provider. Branches, files and local edits are not copied.",
        "بعد انتهاء العمل الخلفي اختر مهمة الشفرة ومجلدا. تبدأ محادثة مستقلة مع المزود نفسه دون نسخ الملفات والفروع والتغييرات."),"task-fork"),
    add("provider",t("담당 에이전트 바꾸기","Change the provider","تغيير المزود"),
      t("다른 제공자를 선택하고 ‘다른 에이전트로 계속’에서 모델을 확인하세요. 새 Task가 이력과 파일을 요약하고 기다립니다. 관리 워크트리는 변경과 함께 새 Task로 넘어갑니다. 일반 폴더라면 양쪽에서 같은 파일을 고칠 수 있으니 담당자를 정한 뒤 지시하세요.",
        "Select another provider and confirm Continue with. The new Task summarizes history and waits. A managed worktree transfers with its changes. In an ordinary folder both Tasks still share files, so choose one writer.",
        "اختر مزودا آخر وأكد Continue with. تلخص المهمة الجديدة السجل وتنتظر. تنتقل الشجرة المدارة بتغييراتها، أما المجلد العادي فمشترك فحدد من يكتب."),"task-handoff")
  ]);

  find("bots").sections.splice(2,0,add("messages",t("답이 오지 않을 때", "When you’re waiting for a reply", "عندما يتأخر الرد"),
    t("같은 부탁을 두 번 보내기 전에 PM에게 먼저 물어보세요. PM은 요청 ID로 보관된 작업까지 찾아볼 수 있습니다. 쉬던 작업은 새 답변을 시작하고, 일하는 중이면 추가로 전달받습니다. 모델과 권한은 새 답변을 시작할 때 적용됩니다. 다른 봇이 받은 내용도 PM에게 물어볼 수 있어요.", "Before sending the request again, ask the PM to trace it by ID, even for an archived Task. An idle Task starts a turn. A busy one receives additional input. Model and permission choices apply to new turns. The PM can also look up what another bot received.", "قبل تكرار الطلب اسأل مدير المشروع عنه. يمكنه تتبع المعرّف حتى في المهام المؤرشفة. تبدأ المهمة الخاملة جولة وتتلقى المشغولة توجيها إضافيا. يسري اختيار النموذج والأذونات على الجولات الجديدة. ويمكن للمدير مراجعة ما وصل إلى بوت آخر."),"bot-trace"));
  find("worktrees").sections.push(add("restore",t("복원과 삭제","Restore or delete","الاستعادة والحذف"),
    t("진행 중인 일과 미커밋 변경을 정리하고 작업 상세 정보 → 작업 보관을 선택합니다. 보관됨 → 복원은 브랜치에서 관리 트리를 다시 만듭니다. 터미널은 다시 열고 구독도 다시 요청하세요. 영구 삭제는 이슈의 Task 연결을 끊습니다. 복원이 실패하면 남은 폴더를 보존하고 원래 저장소와 에이전트 연결을 확인하세요.",
      "Resolve running work and pending edits before Archive task. Archived → Restore recreates the tree from its branch. Reopen the terminal and request subscriptions again. Deletion removes issue links. On restore failure preserve the folder and reconnect the repository and provider.",
      "أنه العمل والتغييرات قبل مهمة المحفوظات. يعيد استعادة في المؤرشف الشجرة من الفرع. أعد فتح الطرفية واطلب الاشتراك مجددا. يحذف الحذف النهائي روابط البطاقات. عند الفشل احتفظ بالمجلد وأعد ربط المستودع والوكيل."),"task-details"));
  find("notes").sections.splice(1,0,add("versions",t("같은 노트의 이전 본문 복원","Restore an earlier text","استعادة نص سابق"),
    t("노트에서 경로와 작성자를 확인해 링크를 복사하세요. 에이전트에게 그 노트의 이전 버전을 보여 달라고 한 뒤 원하는 본문을 새 버전으로 저장해 달라고 합니다. 사이에 바뀌었다면 최신 본문과 병합할 내용을 먼저 선택하세요. 노트를 삭제하면 과거 버전도 사라집니다.",
      "Copy the link after checking path and author in Notes. Ask to inspect a past version and save the chosen text as a new version. Reconcile any intervening edits first. Deleting the note removes its versions.",
      "انسخ الرابط بعد التحقق من المسار والكاتب. اطلب معاينة نسخة سابقة وحفظ نصها كنسخة جديدة بعد دمج أي تغييرات. يحذف حذف الملاحظة نسخها أيضا.")));
  extra("development",t("변경과 파일 검토","Code and files","الشيفرة والملفات"),[
    add("review",t("어떤 변경이 보일까?","Which changes are shown?","ما التغييرات المعروضة؟"),
      t("Task나 섹션의 작업 트리 → 변경 사항은 HEAD를 기준으로 스테이징한 변경과 아직 올리지 않은 변경, 새 파일을 함께 보여 줍니다. 브랜치 탭은 선택한 기준 브랜치와 비교합니다. Git 밖에서는 리뷰를 여세요. Diff에서 빨강은 이전 줄, 초록은 새 줄입니다. 전체 파일은 원본으로 전환하세요.",
        "Open Working Tree → Changes for staged, unstaged and new files against HEAD. Use Branch for a selected base branch, or Review outside Git. Red lines are old and green lines new. Switch to Source for the full file.",
        "يعرض شجرة العمل ثم التغييرات الملفات المرحلية والمحلية والجديدة مقابل HEAD. اختر Branch لفرع أساس أو Review خارج Git. الأحمر للقديم والأخضر للجديد. يعرض المصدر الملف كاملا."),"diff-homepage"),
    add("viewer",t("원본 찾기와 다운로드","Inspect or download","المعاينة والتنزيل"),
      t("파일에서 경로를 따라가 파일을 여세요. Markdown·이미지·PDF·지원되는 오피스 문서는 미리보기로 봅니다. 이미지가 바뀌었다면 Visual에서 전후를 대조하세요. 형식이나 크기 때문에 열리지 않으면 상세 정보 표시 → Download로 원본을 받습니다.",
        "Open the path in Files. Preview Markdown, images, PDFs and supported office files. Use Visual to compare image changes. For large or unsupported files choose Show details → Download.",
        "افتح المسار في الملفات. استخدم معاينة للمستندات والصور وVisual لمقارنة الصور. للملفات الكبيرة أو غير المدعومة اختر عرض التفاصيل ثم Download."),"source-package"),
    add("symbols",t("정의와 참조 메뉴 열기","Definitions and references","التعريفات والمراجع"),
      t("호스트 설정 → 언어 서버에서 Rust나 TS/JS를 켜고 작업 상세 정보에서도 저장소를 켜세요. 준비되면 원본 또는 변경 후 줄의 이름을 눌러 ‘정의로 이동’이나 ‘참조 찾기’를 선택하세요. PR·비교·커밋·삭제 줄에서는 현재 파일로 돌아오세요.",
        "Enable Rust or TS/JS under Settings → Language Servers and the repository in Task details. Once ready, select a name in Source or the new diff side. Choose Go to definition or Find references. From a PR, comparison, commit or deleted line return to current source.",
        "فعّل Rust أو TS/JS في خوادم اللغة والمستودع في تفاصيل المهمة. اضغط اسما في المصدر أو سطر جديد واختر انتقل إلى التعريف أو ابحث عن المراجع. عد للملف الحالي من المقارنة أو طلب الدمج أو سطر محذوف."),"phone-menu"),
    add("git",t("브랜치 비교와 GitHub 작업","Compare and start from GitHub","المقارنة والعمل من GitHub"),
      t("Git → 비교에서 Base와 Head를 정하고 파일을 여세요. 로그는 커밋별로 봅니다. 원격 기본 브랜치가 오래됐다면 원격에서 가져오기로 갱신하세요. GitHub 원격과 호스트의 gh 로그인이 있으면 이슈나 풀 리퀘스트에서 작업 시작을 엽니다. 이슈는 기준 브랜치, PR은 원격 head를 사용합니다. 새 트리가 준비되면 검토 요청을 보내세요. 커밋과 푸시는 별도 요청입니다.",
        "Set Base and Head under Git → Compare. Check commits in Log or refresh the remote default branch with Fetch remote. With a GitHub remote and signed-in gh, open Start Task on an issue or PR. Select the issue base or use the PR head. Send instructions after setup. Request commits and pushes separately.",
        "حدد Base وHead في مقارنة وافحص السجل أو حدّث الفرع عبر استرجع عن بعد. مع مستودع GitHub ودخول gh اختر بدء المهمة من قضية أو طلب دمج. حدد أساس القضية أو استخدم رأس الطلب. أرسل التوجيه بعد الإعداد واطلب التسجيل والدفع منفصلين."),"git-compare"),
    add("terminal",t("호스트 셸을 이어 쓰거나 종료하기","Resume or close a shell","متابعة الصدفة وإغلاقها"),
      t("Task·섹션 헤더의 터미널 또는 ⌘J, Ctrl과 백틱으로 대화와 셸을 전환합니다. 다른 기기에서 열었다면 여기서 열기로 가져오세요. Esc는 셸에 전달됩니다. 폰에서 명령을 중단하려면 Ctrl 다음 C를 누르세요. 셸 자체는 exit·Ctrl+D·Kill로 닫습니다. 서버를 재시작해도 종료됩니다.",
        "Use Terminal in the Task or Section header, ⌘J or Ctrl with backtick. Use Open here after switching devices. Esc goes to the shell. On a phone press Ctrl then C to interrupt a command. End the shell with exit, Ctrl+D or Kill. Server restarts also close it.",
        "بدّل من الطرفية في المهمة أو القسم أو ⌘J أو Ctrl مع العلامة الخلفية. استعد الجلسة عبر افتح هنا. يذهب Esc للصدفة. على الهاتف اضغط Ctrl ثم C لإيقاف أمر. أغلق عبر exit أو Ctrl+D أو Kill. تنتهي الجلسة بإعادة تشغيل الخادم."),"terminal")
  ]);
  extra("input",t("키보드와 음성","Keyboard and voice","لوحة المفاتيح والصوت"),[
    add("keyboard",t("입력 중 화면 바꾸기","Navigate while typing","التنقل أثناء الكتابة"),
      t("제품에서 입력 중이면 Esc로 입력창을 벗어나 F를 누르세요. 버튼 곁의 코드를 입력하면 실행됩니다. Backspace는 한 글자, Esc는 전체를 취소합니다. 입력 중이나 터미널에서는 ⇧⌘F 또는 Ctrl+Shift+F로 바로 표시합니다. T는 작업에서 작업 전환, G는 언어 서버가 준비된 파일에서 이름 찾기입니다.",
        "In the app leave a field with Esc and press F. Type the action code, Backspace to erase or Esc to exit. While typing or in Terminal use ⇧⌘F or Ctrl+Shift+F directly. T switches Tasks and G selects symbols with a language server.",
        "في التطبيق اخرج من الحقل بـ Esc واضغط F واكتب الرمز. احذف حرفا بـ Backspace أو اخرج بـ Esc. أثناء الكتابة وفي الطرفية استخدم ⇧⌘F أو Ctrl+Shift+F. يبدل T المهام ويحدد G الأسماء عند توفر خادم اللغة."),"action-hints"),
    add("scroll",t("영역 하나만 스크롤하기","Scroll one area","تمرير منطقة واحدة"),
      t("S를 누르고 영역의 코드를 입력합니다. 테두리 안에서 J/K는 아래·위, D/U는 반 화면, H/L은 왼쪽·오른쪽입니다. S로 영역을 다시 선택하고 F로 동작을 찾거나 Esc로 끝냅니다. 제품의 ?로 전체 키를 보고 설정 → 키보드에서 한 글자 키를 끕니다. 이 사이트는 F와 S를 지원합니다.",
        "Press S and enter an area code. J/K move down/up, D/U half a view, H/L left/right. S reselects, F switches, Esc exits. Use ? in the product for help and Settings → Keyboard to disable single keys. This site supports F and S.",
        "اضغط S واكتب رمز المنطقة. J/K لأسفل وأعلى وD/U لنصف الشاشة وH/L لليسار واليمين. أعد الاختيار بـ S وبدّل بـ F واخرج بـ Esc. استخدم ? للمساعدة ولوحة مفاتيح لتعطيل المفاتيح المفردة. يدعم الموقع F وS."),"keyboard-shortcuts"),
    add("voice",t("녹음이 전송되는 곳","Where audio goes","وجهة التسجيل"),
      t("설정 → 음성 입력에서 Whisper 모델을 내려받으면 호스트가 변환합니다. OpenAI·Gemini·Grok은 저장한 API 키를 사용하며 녹음과 키워드가 해당 업체에 전달됩니다. 입력창의 마이크를 누르고 브라우저에서 허용하세요. 녹음을 멈춰 문구를 확인한 뒤 보내거나 취소합니다. 5분이 되면 변환이 시작됩니다.",
        "Download Whisper in Voice Input to transcribe on the host. OpenAI, Gemini and Grok use your API key and receive recordings and keywords. Allow microphone access in the composer. Stop and review before sending or cancel. Transcription starts after five minutes.",
        "نزّل Whisper للنسخ على المضيف. تتلقى OpenAI أو Gemini أو Grok التسجيل والكلمات بمفتاحك. اسمح بالميكروفون وأوقف التسجيل وراجع النص قبل الإرسال أو الإلغاء. يبدأ النسخ بعد خمس دقائق."),"settings-voice-input")
  ]);

  find("updates").sections.unshift(add("data",t("백업할 범위","What to back up","ما الذي تحفظه؟"),
    t("호스트 주소를 열 수 있는 사람은 Task와 파일에도 접근합니다. 데이터 폴더에는 노트, 설정, 저장한 키, 관리 워크트리 등이 있습니다. 대화 이력과 로그인은 각 에이전트 저장소에, 일반 프로젝트와 첨부는 작업 폴더에 남습니다. 백업은 이 위치들을 구분하고 접근 권한을 제한하세요.",
      "Anyone who can open the host can reach Tasks and files. The data directory holds Notes, settings, keys and managed worktrees. Agent histories and sign-ins use separate stores. Ordinary projects and attachments remain in working folders. Back up each location privately.",
      "كل من يصل للمضيف يستطيع الوصول للمهام والملفات. يحفظ مجلد البيانات الملاحظات والإعدادات والمفاتيح والأشجار المدارة. يحتفظ كل وكيل بسجله وحسابه وتبقى المرفقات في مجلد العمل. احفظ كل موقع بشكل خاص.")));
  find("updates").sections.splice(2,0,add("check",t("새 버전 설치하기","Install an update","تثبيت تحديث"),
    t("실행 중인 일과 터미널을 정리한 후 설정 → Caffold 정보 → Check for Updates를 누르세요. Update Caffold는 업데이트용 Task를 시작합니다. Mac 메뉴에서 갱신하거나 Homebrew로 업그레이드하고 앱을 다시 열 수도 있습니다. Linux는 설치 스크립트를 다시 실행하세요.",
      "Finish running work and terminals. Select Settings → About Caffold → Check for Updates. Update Caffold starts an update Task. On Mac use the menu bar or upgrade through Homebrew and reopen the app. On Linux rerun the installer.",
      "أنه العمل والطرفيات ثم اختر عن Caffold ثم Check for Updates. يبدأ Update Caffold مهمة تحديث. على Mac استخدم القائمة أو Homebrew وأعد فتح التطبيق. على Linux أعد تشغيل المثبت."),"about"));
  find("updates").sections.push(
    add("recovery",t("열리지 않거나 작업이 사라졌을 때","Connection or recovery problems","مشكلات الاتصال والاستعادة"),
      t("먼저 호스트의 127.0.0.1:5178을 확인하세요. Mac은 메뉴에서 Server 상태와 Show Logs, Linux는 systemctl --user status caffold와 journalctl --user -u caffold를 봅니다. 로컬만 된다면 절전과 원격 접속을 확인하세요. 폴더를 옮겼다면 섹션에서 폴더 다시 연결, 원래 위치로 돌렸다면 다시 확인을 누릅니다. Task Recovery는 에이전트 측 보관 여부를 먼저 확인하고 삭제 전 원본을 보존하세요.",
        "Test 127.0.0.1:5178 on the host first. On Mac check Server and Show Logs. On Linux run systemctl --user status caffold and journalctl --user -u caffold. If only local works check sleep and Remote Access. Use Reconnect folder after moving a Section or Check again after restoring it. In Task Recovery check provider archives and preserve files before deletion.",
        "اختبر 127.0.0.1:5178 محليا. راجع Server وShow Logs على Mac أو systemctl --user status caffold وjournalctl --user -u caffold على Linux. افحص السكون والوصول البعيد. استخدم إعادة ربط المجلد بعد النقل أو تحقق مرة أخرى بعد الإعادة. افحص أرشيف الوكيل واحفظ الملفات قبل الحذف.")),
    add("uninstall",t("재설치를 위한 제거","Uninstall and keep data","إزالة مع حفظ البيانات"),
      t("Mac에서 brew uninstall --cask panarch/tap/caffold는 데이터를 남깁니다. --zap은 노트와 미커밋 관리 트리까지 삭제하므로 백업부터 확인하세요. Linux는 systemctl --user disable --now caffold로 멈추고 ~/.config/systemd/user/caffold.service, ~/.local/bin/caffold, ~/.local/share/caffold만 제거합니다. 재설치하려면 ~/.caffold를 남기세요. 기존 Tailscale과 다른 사용자 서비스의 사용 여부도 확인하세요.",
        "On Mac, brew uninstall --cask panarch/tap/caffold keeps data. Back up before --zap, which deletes Notes and managed changes. On Linux stop with systemctl --user disable --now caffold and remove ~/.config/systemd/user/caffold.service, ~/.local/bin/caffold and ~/.local/share/caffold. Keep ~/.caffold for reinstall. Check other users of Serve and lingering.",
        "يحفظ brew uninstall --cask panarch/tap/caffold البيانات على Mac. احفظ نسخة قبل ‎--zap لأنه يحذف الملاحظات والتعديلات. على Linux أوقف الخدمة عبر systemctl --user disable --now caffold وأزل ملف الخدمة والمثبت من ‎~/.local/bin/caffold و‎~/.local/share/caffold واترك ‎~/.caffold لإعادة التثبيت.")));
  const groups:[string,string[]][]=[
    [t("봇과 보드","Bots and boards","البوتات واللوحات"),["bots","board","subscriptions"]],
    [t("예약과 알림","Automation","الجدولة والإشعارات"),["schedules"]],
    [t("공유 자료","Shared material","المواد المشتركة"),["notes"]],
    [t("접속과 환경","Access and setup","الاتصال والإعداد"),["host","devices"]],
    [t("에이전트와 권한","Agents and access","الوكلاء والأذونات"),["agents"]],
    [t("Task 실행","Running Tasks","تشغيل المهام"),["tasks"]],
    [t("작업 분리와 정리","Isolation and cleanup","العزل والتنظيف"),["worktrees"]],
    [t("개발과 검토","Development","التطوير"),["development"]],
    [t("입력과 탐색","Input and navigation","الإدخال والتنقل"),["input"]],
    [t("운영과 복구","Maintenance","الصيانة"),["updates"]],
  ];
  return groups.flatMap(([group,ids])=>ids.map(id=>({...find(id),group})));
}


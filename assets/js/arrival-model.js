/* Arrival is a manual, route-scoped state, never inferred from a planned date. */
(function (root) {
    "use strict";
    const l = (ru, en, jp) => ({ ru, en, jp });
    const words = {
        title: l("Я уже в Японии", "I'm in Japan", "日本での新生活"),
        welcome: l("Добро пожаловать в новую главу", "Welcome to your next chapter", "新しい生活へ、ようこそ"),
        overview: l("Твой маршрут, первые дела и важные контакты на месте.", "Your route, first tasks and useful contacts on arrival.", "ルート・到着後のタスク・大切な連絡先。"),
        startTitle: l("Приехал в Японию?", "Arrived in Japan?", "日本に到着しましたか？"),
        startHint: l("Переключи этот маршрут на первые дела на месте. Подготовка, бюджет и сохранения останутся доступны.", "Switch this route to your first steps on arrival. Preparation, budgets and saved items stay available.", "このルートを来日後のタスクに切り替えます。準備・予算・保存項目はそのまま残ります。"),
        enable: l("Я уже приехал", "I've arrived", "到着済みにする"),
        disable: l("Вернуться к подготовке", "Back to preparation", "準備モードに戻す"),
        intro: l("Новая глава начинается с маленьких шагов. Здесь — дела на месте, нужные адреса и помощь под рукой.", "A new chapter, one step at a time. Your first tasks, useful addresses and help in one place.", "新しい生活を、一歩ずつ。到着後のタスク、必要な住所、困ったときの連絡先をまとめました。"),
        choose: l("Твой маршрут", "Your route", "ルート"),
        noRoute: l("Сначала сохрани маршрут — режим приезда будет привязан именно к нему.", "Save a route first so arrival details belong to that journey.", "まずルートを保存してください。来日後の情報はそのルートに紐づきます。"),
        create: l("Составить маршрут →", "Create a route →", "ルートを作る →"),
        unknown: l("Пока не указано", "Not provided yet", "未入力"),
        city: l("Город по маршруту", "Planned city", "ルートの都市"),
        school: l("Школа / учебное заведение", "School / institution", "学校・教育機関"),
        official: l("Официальный сайт школы ↗", "Official school website ↗", "学校の公式サイト ↗"),
        schoolHint: l("Адрес кампуса и время первого визита уточни у школы. Адрес не подставляется по названию города.", "Confirm the campus address and your first visit with the school. A city name is not a campus address.", "キャンパスの住所と初回訪問日時は学校に確認してください。都市名から住所は推測しません。"),
        details: l("Адреса и личный контакт", "Addresses & a personal contact", "住所・自分の連絡先メモ"),
        arrivalDate: l("Фактическая дата приезда · необязательно", "Actual arrival date · optional", "実際の到着日・任意"),
        accommodationAddress: l("Адрес жилья / отеля", "Accommodation / hotel address", "住居・ホテルの住所"),
        schoolAddress: l("Подтверждённый адрес школы", "Confirmed school address", "確認済みの学校住所"),
        contactNote: l("Кому обратиться: имя, телефон или заметка", "Who to contact: name, phone or note", "相談先の名前・電話番号・メモ"),
        privacy: l("Эти сведения сохраняются только в твоём аккаунте. Не записывай паспортные данные, пароли и номера банковских карт.", "These details stay in your account. Do not enter passport details, passwords or payment card numbers.", "この情報は自分のアカウントに保存されます。旅券情報・パスワード・カード番号は入力しないでください。"),
        save: l("Сохранить сведения", "Save details", "情報を保存"),
        saved: l("Сохранено в аккаунте. Расчёт маршрута и прежние задачи не изменены.", "Saved to your account. Route estimates and previous tasks are unchanged.", "保存しました。ルートの概算や以前のタスクは変更していません。"),
        error: l("Не удалось сохранить. Текст остался в форме — попробуй ещё раз.", "Could not save. Your text is still in the form; please retry.", "保存できませんでした。入力内容はフォームに残っています。再試行してください。"),
        conflict: l("Эти сведения уже изменены на другом устройстве. Твой текст остался в форме. Скопируй нужное и загрузи сохранённую версию перед повторной правкой.", "These details changed on another device. Your text is still in the form. Copy anything you need, then load the saved version before editing again.", "別の端末で更新されています。入力内容は残っています。必要な内容をコピーし、保存済みの情報を読み込んでから編集してください。"),
        reload: l("Загрузить сохранённую версию", "Load saved version", "保存済みの情報を読み込む"),
        reloadConfirm: l("Заменить несохранённый текст сведениями из аккаунта?", "Replace unsaved text with the account's saved details?", "未保存の入力内容を保存済みの情報に置き換えますか？"),
        dateError: l("Укажи действительную дату приезда, не позднее сегодняшнего дня в Японии.", "Enter a valid arrival date, no later than today in Japan.", "日本の今日以前の、有効な到着日を入力してください。"),
        tasks: l("Первые дела на месте", "Your first steps", "到着後の最初のタスク"),
        taskHint: l("Это ориентир, не обязательный график. Сроки и названия добавленных дел можно изменить в «Моих делах». Старые отметки не переносятся автоматически.", "A suggested checklist, not a mandatory schedule. Edit added tasks and dates in To-do. Earlier completion marks are not copied automatically.", "目安のリストであり、必須の日程ではありません。追加したタスクの名前・期限は「やること」で編集できます。以前の完了記録は自動転記しません。"),
        add: l("Добавить первые дела", "Add arrival tasks", "到着後のタスクを追加"),
        restore: l("Добавить недостающие дела", "Add missing tasks", "不足しているタスクを追加"),
        tasksAdded: l("Дела добавлены. Уже существующие записи, даты и отметки сохранены.", "Tasks added. Existing entries, dates and completion marks were preserved.", "追加しました。既存の記録・期限・完了状況はそのままです。"),
        tasksError: l("Не удалось подтвердить добавление дел. Обнови список и попробуй ещё раз — повторное добавление не создаёт дубликатов.", "Could not confirm the task update. Refresh and retry; adding again will not duplicate tasks.", "追加を確認できませんでした。再読み込みして再試行してください。繰り返しても重複しません。"),
        taskLimit: l("В кабинете можно показать до 500 дел. Освободи место в «Моих делах», прежде чем добавлять новый список. Ничего не удалено.", "The account displays up to 500 tasks. Make room in To-do before adding this list. Nothing was deleted.", "表示できるタスクは500件までです。「やること」で整理してから追加してください。何も削除していません。"),
        openTasks: l("Все мои дела →", "All my tasks →", "やること一覧 →"),
        first: l("Сначала — устроиться", "First, settle in", "まずは落ち着く準備"),
        next: l("Затем — освоиться", "Then, find your feet", "次に、生活を整える"),
        missing: l("Ещё не добавлено", "Not added yet", "未追加"),
        progress: l("Выполнено {done} из {total}", "{done} of {total} complete", "{total}件中{done}件完了"),
        legal: l("Для переезда: процедуры зависят от статуса и ситуации. Срок регистрации адреса связан с установлением места проживания, а не автоматически с датой прилёта. Уточни сроки в муниципалитете и у ISA.", "For residents: procedures depend on your status and situation. Address-registration timing is linked to establishing residence, not automatically to your flight date. Confirm deadlines with your municipality and ISA.", "居住者向けの手続きは在留資格・状況により異なります。住所届出の期限は住居地を定めた日が基準で、到着日と同じとは限りません。自治体・入管に確認してください。"),
        guidance: l("Официальная памятка для приехавших · ISA ↗", "Official new-entrant guidance · ISA ↗", "新規入国者向け案内・入管 ↗"),
        help: l("Если нужна помощь", "If you need help", "困ったとき"),
        ambulance: l("Скорая помощь / пожар", "Ambulance / fire", "救急・消防"),
        police: l("Полиция · экстренный вызов", "Police · emergency", "警察・緊急通報"),
        hotline: l("JNTO · помощь туристам", "JNTO · visitor assistance", "JNTO・旅行者向け相談"),
        hotlineHint: l("JNTO: круглосуточно, английский, китайский и корейский. Русский не заявлен. При непосредственной опасности — экстренные службы.", "JNTO: 24/7, English, Chinese and Korean. For immediate danger, call emergency services.", "JNTO：24時間、英語・中国語・韓国語。差し迫った危険は緊急通報へ。"),
        checked: l("Контакты проверены: 25.10.2026 · JNTO ↗", "Contacts checked: 25 Oct 2026 · JNTO ↗", "連絡先確認日：2026年10月25日・JNTO ↗"),
        guides: l("Под рукой", "Keep handy", "すぐ使えるガイド"),
        arrivalGuide: l("Первые шаги после приезда", "First steps after arrival", "来日後の最初の一歩"),
        apps: l("Связь, транспорт и полезные приложения", "Connectivity, transport & useful apps", "通信・交通・便利なアプリ"),
        phrases: l("Японский для повседневных ситуаций", "Japanese for everyday situations", "日常で使う日本語"),
        urgent: l("Понятные действия в сложной ситуации", "Practical help when things go wrong", "困ったときの行動ガイド"),
        offline: l("Памятка без интернета", "Your offline pocket guide", "オフライン用メモ"),
        offlineHint: l("Скачай HTML-файл и открой его на телефоне или компьютере без сети. Внутри — маршрут, список дел, контакты и короткие подсказки. Полные статьи открываются по ссылкам с интернетом.", "Download an HTML file and open it on your phone or computer offline. It contains your route, checklist, contacts and short tips. Full linked articles need internet.", "HTMLファイルを保存すれば、スマートフォンやパソコンでネットなしでも開けます。ルート・タスク・連絡先・短いヒントを収録。リンク先の全文には通信が必要です。"),
        includePrivate: l("Включить мои адреса, дату приезда и личный контакт", "Include my addresses, arrival date and personal contact", "住所・到着日・個人の連絡先メモを含める"),
        download: l("Скачать памятку", "Download pocket guide", "メモをダウンロード"),
        offlinePrivacy: l("Это отдельная копия: она не обновляется и не удаляется при выходе из аккаунта. Храни её на своём устройстве. Финансы, почта и документы в файл не входят.", "This is a separate copy: it does not update or disappear on logout. Keep it on your own device. It contains no finances, account email or documents.", "独立したコピーです。自動更新されず、ログアウトしても削除されません。自分の端末で保管してください。家計・アカウントのメール・書類は含みません。"),
        offlineSaved: l("Памятка подготовлена для скачивания. В ней сохранённые сведения; несохранённый текст формы не включён.", "Pocket guide prepared for download. It uses saved details, not unsaved form text.", "ダウンロード用メモを作成しました。保存済みの情報のみを使い、フォームの未保存内容は含みません。"),
        offlineError: l("Не удалось создать файл. Попробуй другой браузер или сохрани памятку позже.", "Could not create the file. Try another browser or save it later.", "ファイルを作成できませんでした。別のブラウザーで試すか、後で保存してください。"),
        snapshot: l("Снимок на", "Snapshot date", "作成日"),
        privateDetails: l("Личные сведения · не пересылай файл без проверки", "Personal details · review before sharing this file", "個人情報・共有前に内容を確認"),
        offlineTip: l("Сохрани адрес жилья на японском, проверь путь до него и держи телефон заряженным. В экстренной ситуации сначала сообщи своё местоположение. Актуальные предупреждения о погоде и бедствиях проверяй отдельно — этот файл их не получает.", "Keep your accommodation address in Japanese, check the route and keep your phone charged. In an emergency, give your location first. Check live weather and disaster warnings separately; this file receives no alerts.", "宿泊先の日本語住所と道順を確認し、携帯電話を充電しておきましょう。緊急時はまず現在地を伝えます。天気・災害の最新情報は別途確認してください。このファイルには警報は届きません。")
    };
    const taskRows = [
        ["settle", "first", l("Проверить заселение, ключи и адрес жилья на японском", "Check accommodation, keys and its address in Japanese", "入居・鍵・宿泊先の日本語住所を確認する")],
        ["connection", "first", l("Настроить связь и сохранить путь до жилья", "Set up connectivity and save the route to your accommodation", "通信手段を用意し、宿泊先への道順を保存する")],
        ["safety", "first", l("Сохранить контакты помощи и сообщить близким о приезде", "Save help contacts and tell someone you trust you have arrived", "相談先を保存し、家族などに到着を知らせる")],
        ["school", "next", l("Уточнить у школы первый визит, адрес кампуса и расписание", "Confirm your first visit, campus address and timetable with the school", "学校に初回訪問・キャンパス住所・時間割を確認する"), "school"],
        ["work", "next", l("Связаться с работодателем и уточнить первый рабочий день", "Contact your employer to confirm your first working day", "勤務先に連絡し、初出勤について確認する"), "work"],
        ["local", "next", l("Проверить местный транспорт и ближайшие необходимые места", "Check local transport and the nearby places you will need", "交通手段と近くの必要な施設を確認する")],
        ["municipality", "next", l("Уточнить регистрацию адреса и необходимые процедуры в муниципалитете", "Confirm address registration and applicable municipal procedures", "自治体に住所届出と必要な手続きを確認する"), "resident"],
        ["insurance", "next", l("Проверить действующее страховое покрытие и порядок обращения за помощью", "Check your current insurance cover and how to obtain assistance", "現在の保険と、相談・受診の方法を確認する")]
    ];
    const language = lang => ["ru", "en", "jp"].includes(lang) ? lang : "ru";
    const copy = lang => Object.fromEntries(Object.entries(words).map(([key, value]) => [key, value[language(lang)]]));
    const normalize = value => ({ enabled: value?.enabled === true, arrivalDate: validDate(value?.arrivalDate) ? value.arrivalDate : null,
        ...Object.fromEntries([["accommodationAddress",400],["schoolAddress",400],["contactNote",600]].map(([key,max]) => [key, typeof value?.[key] === "string" ? value[key].slice(0,max) : ""])) });
    function validDate(value) { return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value; }
    function tasks(route, lang, existing = []) {
        const goal = route.metadata?.goal, school = goal === "study" || ["move", "work"].includes(goal) && route.metadata?.answers?.languagePath === "school";
        return taskRows.filter(([, , , when]) => !when || when === "school" && school || when === "work" && goal === "work" && !school || when === "resident" && goal !== "travel")
            .map(([key, group, title]) => {
                const itemKey = `arrival-v1:${route.id}:${key}`;
                const task = existing.find(item => item.category === "arrival" && item.itemKey === itemKey);
                return { key, group, itemKey, title: task?.title || title[language(lang)], task };
            });
    }
    function https(value) { try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; } }
    const sources = Object.freeze({ isa: "https://www.moj.go.jp/isa/support/guidance/index.html?hl=en", jnto: "https://faq.japan-travel.jnto.go.jp/en/plan/hotline/" });
    const guides = lang => {
        const c = copy(lang);
        return [{ title:c.arrivalGuide, href:"guide.html#arrival" }, { title:c.apps, href:"guide.html#arrival-apps" }, { title:c.phrases, href:"guide.html#everyday-japanese" }, { title:c.urgent, href:"guide.html#urgent-help" }];
    };
    const contacts = lang => {
        const c = copy(lang);
        return [{title:c.ambulance,number:"119"}, {title:c.police,number:"110"}, {title:c.hotline,number:"050-3816-2787"}];
    };
    const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
    function offlineDocument(model, includePrivate = false, date = new Date()) {
        const c = copy(model.lang), state = normalize(model.route.arrivalState);
        const row = (label,value) => `<p><strong>${escape(label)}</strong><br>${escape(value || c.unknown)}</p>`;
        const link = (label,url) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
        return `<!doctype html><html lang="${language(model.lang) === "jp" ? "ja" : language(model.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${escape(c.title)} · Japan Start Guide</title><style>body{margin:0;background:#111b30;color:#eef1ff;font:16px/1.65 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:26px 20px}section{background:#1c2840;border:1px solid #63718d;border-radius:18px;margin:18px 0;padding:20px}h1{color:#edade0}h2{font-size:1.2rem}a{color:#b5e9df}p,li{overflow-wrap:anywhere;white-space:pre-line}li{margin:12px 0}small{color:#c2cce0}@media print{body{background:white;color:#17213a}section{background:white;break-inside:avoid}a,h1{color:#35416d}}</style></head><body><main><small>Japan Start Guide · ${escape(c.snapshot)} ${escape(date.toISOString().slice(0,10))}</small><h1>${escape(c.title)}</h1><p>${escape(c.offlinePrivacy)}</p><section><h2>${escape(model.route.title)}</h2>${row(c.city,model.city)}${model.schoolName ? row(c.school,model.schoolName) : ""}${https(model.schoolUrl) ? link(c.official,https(model.schoolUrl)) : ""}</section><section><h2>${escape(c.tasks)}</h2><ul>${model.steps.map(step=>`<li>${step.task?.completed ? "✓" : "□"} ${escape(step.title)}${step.task?.dueDate && validDate(step.task.dueDate) ? ` · ${escape(step.task.dueDate)}` : ""}</li>`).join("")}</ul><p>${escape(c.taskHint)}</p>${model.route.metadata?.goal !== "travel" ? `<p>${escape(c.legal)}</p>${link(c.guidance,sources.isa)}` : ""}</section>${includePrivate ? `<section><h2>${escape(c.privateDetails)}</h2>${row(c.arrivalDate,state.arrivalDate)}${row(c.accommodationAddress,state.accommodationAddress)}${row(c.schoolAddress,state.schoolAddress)}${row(c.contactNote,state.contactNote)}</section>` : ""}<section><h2>${escape(c.help)}</h2>${contacts(model.lang).map(item=>row(item.title,item.number)).join("")}<p>${escape(c.hotlineHint)}</p>${link(c.checked,sources.jnto)}</section><section><h2>${escape(c.guides)}</h2><p>${escape(c.offlineTip)}</p><ul>${guides(model.lang).map(item=>`<li>${link(item.title,`https://japan-start-guide-ru.onrender.com/${item.href}`)}</li>`).join("")}</ul><p>${escape(c.offlineHint)}</p></section></main></body></html>`;
    }
    root.JSGArrival = Object.freeze({ copy, normalize, validDate, tasks, https, sources, guides, contacts, offlineDocument });
})(typeof window !== "undefined" ? window : globalThis);

(function () {
    "use strict";
    const copy = {
        ru: { eyebrow: "ЛИЧНЫЙ ОПЫТ", heading: "Твой вопрос о Японии. Мой ответ в видео.", intro: "От первых планов до жизни на месте. Выбери вопрос — начнём с нужного момента.", channel: "Мой YouTube-канал ↗", searchLabel: "Что хочешь узнать?", search: "Например: школа, квартира, расходы", all: "Все вопросы", move: "Переезд", study: "Учёба", money: "Деньги", housing: "Жильё", work: "Работа", travel: "Путешествия", life: "Жизнь в Японии", count: "Найдено вопросов: ", emptyTitle: "Пока нет такого вопроса", emptyText: "Попробуй другое слово или предложи тему Максу.", reset: "Показать всё", privacy: "Плеер YouTube загрузится только после нажатия. Если видео недоступно здесь, открой его на YouTube.", language: "Видео и вопросы на русском", watch: "Смотреть на YouTube ↗", save: "Сохранить в кабинет", saved: "Сохранено ✓", saving: "Сохраняю…", share: "Поделиться вопросом", copied: "Ссылка на вопрос скопирована.", copyFallback: "Ссылка на вопрос: ", login: "Войти или зарегистрироваться →", needLogin: "Войди в кабинет, чтобы сохранить видео. Затем вернись сюда и нажми «Сохранить».", next: "Следующий шаг на сайте", disclaimer: "Это личный опыт на дату выпуска, а не индивидуальная консультация. Цены и правила меняются: перед решениями проверяй актуальные условия в официальных источниках.", suggestTitle: "Не нашёл свой вопрос?", suggestText: "Предложи тему для следующего выпуска или расскажи, что осталось непонятным.", suggest: "Предложить тему в Telegram ↗", play: "▶ Открыть видео", published: "Выпуск: ", loadError: "Не удалось загрузить подборку. Попробуй ещё раз или открой канал на YouTube.", retry: "Попробовать снова", saveError: "Не удалось сохранить. Проверь соединение и попробуй ещё раз.", saveDone: "Видео добавлено в кабинет → Сохранённое → Видео.", next_study: "Сравнить варианты учёбы →", next_move: "Составить план переезда →", next_work: "Посмотреть пути трудоустройства →", next_travel: "Выбрать города и места →", next_budget: "Посчитать свой бюджет →", next_preparation: "Добавить дела в подготовку →", invalidLink: "Этот вопрос не найден. Выбери другой из списка.", editor: "Управление видео", editorHelp: "Видно только владельцу. Добавь ссылку на свой ролик, сформулируй вопрос и выбери тему. Черновики не видны посетителям. Вопросы и описания — на русском.", add: "+ Добавить вопрос", edit: "Изменить", draft: "Черновик", public: "Опубликовано", question: "Вопрос посетителя", url: "Ссылка на YouTube", title: "Название выпуска", summary: "Кратко: о чём ответ", date: "Дата выпуска", topic: "Тема", nextStep: "Следующий шаг", chapters: "Главы: время и название, по одной на строку (необязательно)", publish: "Показывать посетителям", submit: "Сохранить вопрос", cancel: "Отменить", invalidVideo: "Укажи корректную ссылку youtube.com/watch, youtube.com/shorts или youtu.be.", invalidChapters: "Формат главы: 03:20 Название. До 12 глав, максимум 24 часа.", editorSaved: "Вопрос сохранён. Подборка обновлена.", editorError: "Не удалось сохранить вопрос. Проверь поля и повтори попытку.", confirmLeave: "Отменить несохранённые изменения?" },
        en: { eyebrow: "PERSONAL EXPERIENCE", heading: "Your question about Japan. My answer on video.", intro: "From your first plans to daily life. Choose a question and find the relevant chapter.", channel: "My YouTube channel ↗", searchLabel: "What would you like to know?", search: "Search questions in Russian: школа, квартира…", all: "All questions", move: "Moving", study: "Study", money: "Money", housing: "Housing", work: "Work", travel: "Travel", life: "Daily life", count: "Questions found: ", emptyTitle: "No matching questions yet", emptyText: "Try another word or suggest a topic to Max.", reset: "Show all", privacy: "The YouTube player loads only after a click. If playback is unavailable here, open the video on YouTube.", language: "Videos and questions in Russian", watch: "Watch on YouTube ↗", save: "Save to my account", saved: "Saved ✓", saving: "Saving…", share: "Share question", copied: "Question link copied.", copyFallback: "Question link: ", login: "Sign in or register →", needLogin: "Sign in to save this video. Then return here and click Save.", next: "Next step on this site", disclaimer: "Personal experience as of the episode date, not individual advice. Prices and rules change: check current official information before making decisions.", suggestTitle: "Didn't find your question?", suggestText: "Suggest a future episode or tell Max what needs more explanation.", suggest: "Suggest a topic on Telegram ↗", play: "▶ Open video", published: "Published: ", loadError: "Could not load the collection. Try again or visit the YouTube channel.", retry: "Try again", saveError: "Could not save. Check your connection and try again.", saveDone: "Added to your account → Saved → Videos.", next_study: "Compare study options →", next_move: "Plan your move →", next_work: "Explore work options →", next_travel: "Choose cities and places →", next_budget: "Plan your own budget →", next_preparation: "Add preparation tasks →", invalidLink: "Question not found. Choose another question from the list." },
        jp: { eyebrow: "実体験から", heading: "日本についての疑問に、動画で答えます。", intro: "最初の計画から日常生活まで。質問を選んで、知りたい内容を見つけましょう。", channel: "YouTubeチャンネル ↗", searchLabel: "何を知りたいですか？", search: "ロシア語で検索：школа、квартира…", all: "すべて", move: "移住", study: "留学", money: "お金", housing: "住まい", work: "仕事", travel: "旅行", life: "日本での生活", count: "質問数：", emptyTitle: "該当する質問がありません", emptyText: "別の言葉で検索するか、テーマを提案してください。", reset: "すべて表示", privacy: "クリックした後にYouTubeプレーヤーを読み込みます。再生できない場合はYouTubeで開いてください。", language: "動画・質問はロシア語です", watch: "YouTubeで見る ↗", save: "アカウントに保存", saved: "保存済み ✓", saving: "保存中…", share: "質問を共有", copied: "リンクをコピーしました。", copyFallback: "質問のリンク：", login: "ログイン・新規登録 →", needLogin: "保存するにはログインしてください。その後ここに戻って保存を押してください。", next: "サイトでの次のステップ", disclaimer: "公開時点の個人的な経験であり、個別の助言ではありません。料金や規則は変わるため、判断する前に最新の公式情報を確認してください。", suggestTitle: "知りたい質問がありませんか？", suggestText: "次回のテーマや、もっと説明してほしいことを教えてください。", suggest: "Telegramでテーマを提案 ↗", play: "▶ 動画を開く", published: "公開日：", loadError: "動画一覧を読み込めませんでした。再試行するかYouTubeで開いてください。", retry: "再試行", saveError: "保存できませんでした。接続を確認して再試行してください。", saveDone: "アカウント → 保存済み → 動画に追加しました。", next_study: "留学先を比較する →", next_move: "移住計画を立てる →", next_work: "就職の選択肢を見る →", next_travel: "都市・場所を選ぶ →", next_budget: "自分の予算を立てる →", next_preparation: "準備タスクを追加する →", invalidLink: "質問が見つかりません。一覧から選択してください。" }
    };
    copy.ru.saveLimit = "В аккаунте уже 500 сохранений. Открой «Кабинет → Сохранено» и удали ненужное, чтобы добавить видео. Старые записи не изменены.";
    copy.en.saveLimit = "Your account has 500 saved items. Open Account → Saved and remove an unused item before adding this video. Existing items are unchanged.";
    copy.jp.saveLimit = "保存項目が500件に達しています。マイページ → 保存済みで不要な項目を削除してから動画を追加してください。既存の項目は変更されていません。";
    Object.assign(copy.ru, { topicsLabel: "Темы", questionsLabel: "Вопросы", chaptersLabel: "Главы видео", chaptersExample: "00:00 Вступление\n03:20 Главный вопрос" });
    Object.assign(copy.en, {
        topicsLabel: "Topics", questionsLabel: "Questions", chaptersLabel: "Video chapters", chaptersExample: "00:00 Introduction\n03:20 Main question",
        editor: "Manage videos", editorHelp: "Owner only. Add a video link, write a question and choose a topic. Drafts are hidden from visitors. Questions and descriptions are in Russian.",
        add: "+ Add a question", edit: "Edit", draft: "Draft", public: "Published", question: "Visitor question", url: "YouTube link", title: "Episode title", summary: "Answer summary", date: "Publication date", topic: "Topic", nextStep: "Next step",
        chapters: "Chapters: timestamp and title, one per line (optional)", publish: "Show to visitors", submit: "Save question", cancel: "Cancel",
        invalidVideo: "Enter a valid youtube.com/watch, youtube.com/shorts or youtu.be link.", invalidChapters: "Use 03:20 Chapter title. Up to 12 chapters; timestamps cannot exceed 24 hours.",
        editorSaved: "Question saved. The collection has been updated.", editorError: "Could not save the question. Check the fields and try again.", confirmLeave: "Discard unsaved changes?"
    });
    Object.assign(copy.jp, {
        topicsLabel: "テーマ", questionsLabel: "質問", chaptersLabel: "動画のチャプター", chaptersExample: "00:00 はじめに\n03:20 メインの質問",
        editor: "動画を管理", editorHelp: "管理者にのみ表示されます。動画リンクと質問を入力し、テーマを選んでください。下書きは公開されません。質問と説明文はロシア語で入力してください。",
        add: "+ 質問を追加", edit: "編集", draft: "下書き", public: "公開済み", question: "視聴者の質問", url: "YouTubeリンク", title: "動画タイトル", summary: "回答の要約", date: "公開日", topic: "テーマ", nextStep: "次のステップ",
        chapters: "チャプター：時刻とタイトルを1行ずつ入力（任意）", publish: "公開する", submit: "質問を保存", cancel: "キャンセル",
        invalidVideo: "youtube.com/watch、youtube.com/shorts、youtu.beの有効なリンクを入力してください。", invalidChapters: "「03:20 タイトル」の形式で入力してください。最大12件、時刻は24時間以内です。",
        editorSaved: "質問を保存し、一覧を更新しました。", editorError: "保存できませんでした。入力内容を確認して再試行してください。", confirmLeave: "未保存の変更を破棄しますか？"
    });
    Object.assign(copy.ru, { language: "Видео и обложка — на русском", translationMissing: "Перевод этого описания пока не добавлен. Ниже — русский оригинал.", translationEn: "Английский перевод", translationJp: "Японский перевод", translationHelp: "Необязательно. Заполни все поля выбранного языка. Названия глав — по одному на строку, в том же порядке, без времени.", translatedChapters: "Перевод названий глав", invalidTranslation: "Заполни вопрос, название и описание перевода, а также название каждой главы в исходном порядке." });
    Object.assign(copy.en, { language: "Audio and thumbnail are in Russian", search: "For example: school, apartment, costs", translationMissing: "This description has not been translated yet. The Russian original is shown below.", translationEn: "English translation", translationJp: "Japanese translation", translationHelp: "Optional. Complete all fields for a language. Enter one translated chapter title per line, in the original order, without timestamps.", translatedChapters: "Translated chapter titles", invalidTranslation: "Complete the translated question, title and summary, and translate every chapter in its original order." });
    Object.assign(copy.jp, { language: "音声とサムネイルはロシア語です", search: "例：学校、住まい、生活費", translationMissing: "この説明の翻訳はまだありません。以下にロシア語の原文を表示しています。", translationEn: "英語の翻訳", translationJp: "日本語の翻訳", translationHelp: "任意です。翻訳する言語の全項目を入力してください。チャプター名は元の順番で1行ずつ入力し、時刻は付けないでください。", translatedChapters: "チャプター名の翻訳", invalidTranslation: "質問・タイトル・説明を翻訳し、すべてのチャプター名を元の順番で入力してください。" });
    copy.ru.editorHelp = "Видно только владельцу. Добавь ролик и русский оригинал вопроса. Ниже можно заполнить английский и японский переводы. После правки оригинала обнови переводы. Черновики не видны посетителям.";
    copy.en.editorHelp = "Owner only. Add a video and the Russian original. English and Japanese translations can be added below; update them whenever the original changes. Drafts are hidden from visitors.";
    copy.jp.editorHelp = "管理者にのみ表示されます。動画とロシア語の原文を入力し、必要に応じて下の欄に英語・日本語の翻訳を追加してください。原文を変更したら翻訳も更新してください。下書きは公開されません。";
    const topics = ["all", "move", "study", "money", "housing", "work", "travel", "life"];
    const nextSteps = { study: "move.html#study", move: "move.html", work: "move.html#work", travel: "travel.html", budget: "account.html#budget", preparation: "account.html#tasks" };
    const el = (id) => document.getElementById(id);
    const t = (key) => (copy[window.appI18n?.getLanguage()] || copy.ru)[key] || copy.ru[key] || key;
    function localizedItem(item) {
        const language = window.appI18n?.getLanguage() || "ru";
        const translated = language !== "ru" && item.translations?.[language];
        if (!translated) return { ...item, contentLanguage: "ru" };
        return { ...item, ...translated, contentLanguage: language === "jp" ? "ja" : language,
            chapters: item.chapters.map((chapter, index) => ({ ...chapter, title: translated.chapterTitles[index] || chapter.title })) };
    }
    const node = (tag, text, className) => { const item = document.createElement(tag); if (text) item.textContent = text; if (className) item.className = className; return item; };
    const translatedNode = (tag, key) => { const item = node(tag, t(key)); item.dataset.videoText = key; return item; };
    const state = { items: [], selected: null, topic: new URLSearchParams(location.search).get("topic") || "all", search: "", start: 0, csrf: "", signedIn: false, saved: new Set(), saving: new Set(), editorItems: [], editorId: null, editorDirty: false };
    if (!topics.includes(state.topic)) state.topic = "all";
    const timestamp = (seconds) => seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    const videoUrl = (item, start = 0) => `https://www.youtube.com/watch?v=${item.videoId}${start ? `&t=${start}s` : ""}`;
    const selectedUrl = () => { const url = new URL("videos.html", location.href); url.hash = state.selected.id; return url.href; };
    const notice = (message) => { el("videoNotice").textContent = message; };
    async function api(path, options = {}) {
        const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...options, headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json", "X-CSRF-Token": state.csrf } : {}), ...(options.headers || {}) } });
        if (!response.ok) {
            const payload = await response.json().catch(() => ({}));
            const error = new Error("Request failed"); error.status = response.status; error.code = payload.error?.code; throw error;
        }
        return response.json();
    }
    function translate() {
        document.querySelectorAll("[data-video-text]").forEach((item) => { item.textContent = t(item.dataset.videoText); });
        document.querySelectorAll("[data-video-aria]").forEach((item) => { item.setAttribute("aria-label", t(item.dataset.videoAria)); });
        document.querySelectorAll("[data-video-placeholder]").forEach((item) => { item.placeholder = t(item.dataset.videoPlaceholder); });
        el("videoSearch").placeholder = t("search");
        document.title = `${t("all")} · Max in Japan — Japan Start Guide`;
        renderTopics();
        if (state.items.length) renderResults();
    }
    function renderTopics() {
        el("videoTopics").replaceChildren(...topics.map((topic) => {
            const button = node("button", t(topic)); button.type = "button"; button.dataset.topic = topic;
            button.setAttribute("aria-pressed", String(state.topic === topic));
            button.addEventListener("click", () => { state.topic = topic; renderTopics(); renderResults(); });
            return button;
        }));
    }
    function filtered() {
        const terms = state.search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
        return state.items.filter((item) => (state.topic === "all" || state.topic === item.topic)
            && terms.every((term) => [item, ...Object.values(item.translations || {})].some((view) => `${view.question} ${view.title} ${view.summary} ${t(item.topic)}`.toLocaleLowerCase().includes(term))));
    }
    function renderResults() {
        const items = filtered();
        el("videoCount").textContent = t("count") + items.length;
        el("videoEmpty").hidden = Boolean(items.length);
        el("videoAnswer").hidden = !items.length;
        if (!items.some((item) => item.id === state.selected?.id)) state.selected = items[0] || null;
        if (!state.selected) el("videoPlayer").replaceChildren();
        el("videoQuestions").replaceChildren(...items.map((item) => {
            const button = node("button", "", "video-question"); button.type = "button"; button.dataset.question = item.id;
            const view = localizedItem(item); const question = node("strong", view.question); question.lang = view.contentLanguage;
            button.append(node("small", `${t(item.topic)} · MAX IN JAPAN`), question);
            button.setAttribute("aria-controls", "videoAnswer");
            button.addEventListener("click", () => { state.selected = item; state.start = 0; renderSelection(); if (window.matchMedia?.("(max-width: 820px)").matches) el("videoQuestionTitle").focus(); });
            return button;
        }));
        if (state.selected) { state.start = 0; renderSelection(); }
    }
    function renderSelection() {
        const item = state.selected;
        const view = localizedItem(item);
        document.querySelectorAll("[data-question]").forEach((button) => { const active = button.dataset.question === item.id; button.classList.toggle("is-selected", active); button.setAttribute("aria-pressed", String(active)); });
        el("videoQuestionTitle").textContent = view.question;
        el("videoSummary").textContent = view.summary;
        ["videoQuestionTitle", "videoSummary", "videoOriginalTitle", "videoChapters"].forEach((id) => { el(id).lang = view.contentLanguage; });
        const untranslated = view.contentLanguage === "ru" && (window.appI18n?.getLanguage() || "ru") !== "ru";
        el("videoTranslationNote").hidden = !untranslated;
        el("videoTranslationNote").textContent = untranslated ? t("translationMissing") : "";
        el("videoCategory").textContent = t(item.topic);
        const locale = { ru: "ru-RU", en: "en-GB", jp: "ja-JP" }[window.appI18n?.getLanguage()] || "ru-RU";
        el("videoPublished").textContent = `${t("published")}${new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${item.publishedOn}T12:00:00Z`))}`;
        el("videoOriginalTitle").textContent = view.title;
        el("videoNext").href = nextSteps[item.nextStep];
        el("videoNextTitle").textContent = t(`next_${item.nextStep}`);
        el("videoWatch").href = videoUrl(item);
        el("videoChapters").replaceChildren(...view.chapters.map((chapter) => {
            const button = node("button", `${timestamp(chapter.seconds)} · ${chapter.title}`); button.type = "button";
            button.dataset.seconds = chapter.seconds; button.setAttribute("aria-pressed", "false");
            button.addEventListener("click", () => openPlayer(chapter.seconds));
            return button;
        }));
        const poster = node("button", "", "video-poster"); poster.type = "button"; poster.setAttribute("aria-label", `${t("play")}: ${view.question}`);
        const thumbnail = node("img"); thumbnail.src = `https://i.ytimg.com/vi/${item.videoId}/maxresdefault.jpg`; thumbnail.alt = view.title; thumbnail.referrerPolicy = "no-referrer";
        thumbnail.width = 1280; thumbnail.height = 720; thumbnail.decoding = "async";
        const fallback = () => {
            if (thumbnail.src.endsWith("/maxresdefault.jpg")) thumbnail.src = `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`;
        };
        thumbnail.addEventListener("error", fallback, { once: true });
        thumbnail.addEventListener("load", () => { if (thumbnail.naturalWidth > 0 && thumbnail.naturalWidth <= 120) fallback(); }, { once: true });
        poster.append(thumbnail, node("span", t("play"), "video-play-label"));
        poster.addEventListener("click", () => openPlayer(0)); el("videoPlayer").replaceChildren(poster);
        notice(""); el("videoLogin").hidden = true; el("videoShare").disabled = false;
        updateSave();
        const url = new URL(location.href); url.hash = item.id; history.replaceState(null, "", url);
    }
    function openPlayer(start) {
        const item = state.selected;
        if (!item || !/^[A-Za-z0-9_-]{11}$/.test(item.videoId)) return;
        state.start = start;
        const frame = node("iframe");
        frame.src = `https://www.youtube-nocookie.com/embed/${item.videoId}?start=${start}&autoplay=0`;
        frame.title = `${localizedItem(item).title} — ${timestamp(start)}`;
        frame.allow = "encrypted-media; picture-in-picture; fullscreen";
        frame.allowFullscreen = true; frame.referrerPolicy = "strict-origin-when-cross-origin";
        el("videoPlayer").replaceChildren(frame);
        el("videoWatch").href = videoUrl(item, start);
        el("videoChapters").querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.seconds) === start)));
    }
    function updateSave() {
        const id = state.selected?.id;
        el("videoSave").disabled = !id || state.saving.has(id) || state.saved.has(id);
        el("videoSave").textContent = t(state.saved.has(id) ? "saved" : state.saving.has(id) ? "saving" : "save");
    }
    async function session() {
        try {
            const payload = await api("/api/auth/me"); state.csrf = payload.csrfToken; state.signedIn = Boolean(state.csrf);
            const saved = await api("/api/saved-items"); state.saved = new Set((saved.savedItems || []).filter((item) => item.itemType === "video").map((item) => item.itemKey));
        } catch (error) { if (error.status === 401) { state.signedIn = false; state.csrf = ""; state.saved.clear(); } }
        updateSave();
    }
    async function save() {
        const item = state.selected; if (!item || state.saving.has(item.id)) return;
        state.saving.add(item.id); updateSave();
        try {
            if (!state.signedIn) await session();
            if (!state.signedIn) { if (state.selected?.id === item.id) { notice(t("needLogin")); el("videoLogin").hidden = false; } return; }
            const url = new URL("videos.html", location.href); url.hash = item.id;
            const view = localizedItem(item);
            await api("/api/saved-items", { method: "POST", body: JSON.stringify({ itemType: "video", itemKey: item.id, title: view.question, metadata: { url: url.href, videoId: item.videoId, note: view.title } }) });
            state.saved.add(item.id); if (state.selected?.id === item.id) notice(t("saveDone"));
        } catch (error) {
            if (error.status === 401 || error.status === 403) { state.signedIn = false; state.csrf = ""; }
            if (state.selected?.id === item.id) notice(t(error.code === "SAVED_LIMIT_REACHED" ? "saveLimit" : "saveError"));
        } finally { state.saving.delete(item.id); updateSave(); }
    }
    async function load() {
        el("videoLoadError").hidden = true;
        try {
            const payload = await api("/api/videos");
            state.items = payload.items.filter((item) => /^[A-Za-z0-9_-]{11}$/.test(item.videoId) && topics.includes(item.topic) && nextSteps[item.nextStep])
                .sort((a, b) => String(b.publishedOn).localeCompare(String(a.publishedOn)) || a.id.localeCompare(b.id));
            const requested = location.hash.slice(1);
            const selected = state.items.find((item) => item.id === requested);
            if (selected) { state.selected = selected; state.topic = "all"; }
            renderTopics(); renderResults();
            if (requested && !selected && state.selected) notice(t("invalidLink"));
        } catch {
            const error = el("videoLoadError"); error.replaceChildren(node("span", t("loadError")));
            const retry = node("button", t("retry"), "video-text-button"); retry.type = "button"; retry.addEventListener("click", load); error.append(retry); error.hidden = false;
        }
    }
    function parseVideoUrl(value) {
        try {
            const url = new URL(value);
            if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
            let id;
            if (url.hostname === "youtu.be") id = url.pathname.slice(1);
            if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) id = url.pathname === "/watch" ? url.searchParams.get("v") : /^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)?.[2];
            return /^[A-Za-z0-9_-]{11}$/.test(id || "") ? id : null;
        } catch { return null; }
    }
    function parseChapters(value) {
        return value.trim() ? value.trim().split(/\r?\n/).map((line) => {
            const match = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)\s+(.{1,80})$/.exec(line.trim());
            if (!match || (match[1] && Number(match[2]) > 59)) throw new Error(t("invalidChapters"));
            const seconds = Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
            if (seconds > 86400) throw new Error(t("invalidChapters"));
            return { seconds, title: match[4] };
        }) : [];
    }
    // Narrow, pure helpers also used by non-browser tests.
    window.JSGVideos = Object.freeze({ parseVideoUrl, parseChapters });
    function editorField(form, name, label, tag = "input", options = {}, translationKey) {
        const key = translationKey || { publishedOn: "date", published: "publish" }[name] || name;
        const wrapper = node("label"); wrapper.append(translatedNode("span", key)); const input = node(tag); input.name = name;
        if (["question", "title", "summary", "chapters"].includes(name)) input.lang = "ru";
        Object.assign(input, options); wrapper.append(input); form.append(wrapper); return input;
    }
    function editorForm(item) {
        if (state.editorDirty && !window.confirm(t("confirmLeave"))) return;
        state.editorDirty = false; state.editorId = item?.id || `video-${crypto.randomUUID()}`;
        const form = node("form"); form.id = "videoEditorForm";
        const question = editorField(form, "question", t("question"), "input", { required: true, minLength: 8, maxLength: 180, value: item?.question || "" });
        editorField(form, "url", t("url"), "input", { type: "url", required: true, value: item ? videoUrl(item) : "", placeholder: "https://www.youtube.com/watch?v=…" });
        editorField(form, "title", t("title"), "input", { required: true, minLength: 3, maxLength: 180, value: item?.title || "" });
        editorField(form, "publishedOn", t("date"), "input", { type: "date", required: true, value: item?.publishedOn || new Date().toISOString().slice(0, 10) });
        const topic = editorField(form, "topic", t("topic"), "select"); topics.slice(1).forEach((value) => { const option = translatedNode("option", value); option.value = value; topic.append(option); }); topic.value = item?.topic || "move";
        const next = editorField(form, "nextStep", t("nextStep"), "select"); Object.keys(nextSteps).forEach((value) => { const option = translatedNode("option", `next_${value}`); option.value = value; next.append(option); }); next.value = item?.nextStep || "move";
        const summary = editorField(form, "summary", t("summary"), "textarea", { required: true, minLength: 15, maxLength: 700, value: item?.summary || "" }); summary.parentElement.className = "editor-wide";
        const chapters = editorField(form, "chapters", t("chapters"), "textarea", { maxLength: 1400, value: (item?.chapters || []).map((chapter) => `${timestamp(chapter.seconds)} ${chapter.title}`).join("\n"), placeholder: t("chaptersExample") }); chapters.dataset.videoPlaceholder = "chaptersExample"; chapters.parentElement.className = "editor-wide";
        const published = editorField(form, "published", t("publish"), "input", { type: "checkbox", checked: item?.published || false });
        const translationFields = {};
        for (const language of ["en", "jp"]) {
            const details = node("details", "", "editor-wide video-translation-fields");
            details.append(translatedNode("summary", language === "en" ? "translationEn" : "translationJp"), translatedNode("p", "translationHelp"));
            const pack = item?.translations?.[language]; const fields = {};
            for (const key of ["question", "title", "summary", "chapterTitles"]) {
                const value = key === "chapterTitles" ? (pack?.chapterTitles || []).join("\n") : pack?.[key] || "";
                fields[key] = editorField(details, `${language}_${key}`, "", ["summary", "chapterTitles"].includes(key) ? "textarea" : "input", { value, maxLength: key === "summary" ? 700 : key === "chapterTitles" ? 1100 : 180, lang: language === "jp" ? "ja" : language }, key === "chapterTitles" ? "translatedChapters" : key);
            }
            translationFields[language] = fields; form.append(details);
        }
        const actions = node("div", "", "editor-wide"); const submit = translatedNode("button", "submit"); submit.type = "submit"; const cancel = translatedNode("button", "cancel"); cancel.type = "button"; const feedback = node("p"); feedback.setAttribute("role", "status");
        cancel.addEventListener("click", () => { if (!state.editorDirty || window.confirm(t("confirmLeave"))) { form.remove(); state.editorDirty = false; } });
        actions.append(submit, cancel, feedback); form.append(actions);
        form.addEventListener("input", () => { state.editorDirty = true; });
        form.addEventListener("submit", async (event) => {
            event.preventDefault(); const fields = form.elements; const videoId = parseVideoUrl(fields.url.value);
            if (!videoId) { feedback.textContent = t("invalidVideo"); fields.url.focus(); return; }
            let chapterData; try { chapterData = parseChapters(chapters.value); if (chapterData.length > 12) throw new Error(t("invalidChapters")); } catch (error) { feedback.textContent = error.message; chapters.focus(); return; }
            submit.disabled = true; cancel.disabled = true;
            try {
                const translations = {};
                for (const [language, inputs] of Object.entries(translationFields)) {
                    const values = Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value.trim()]));
                    if (!Object.values(values).some(Boolean)) continue;
                    const chapterTitles = values.chapterTitles ? values.chapterTitles.split(/\r?\n/).map((line) => line.trim()) : [];
                    if (values.question.length < 3 || values.title.length < 3 || values.summary.length < 10 || chapterTitles.length !== chapterData.length || chapterTitles.some((title) => !title || title.length > 80)) {
                        feedback.textContent = t("invalidTranslation"); inputs.question.closest("details").open = true; inputs.question.focus(); return;
                    }
                    translations[language] = { ...values, chapterTitles };
                }
                const data = { question: question.value, videoId, title: fields.title.value, publishedOn: fields.publishedOn.value, topic: topic.value, nextStep: next.value, summary: summary.value, chapters: chapterData, published: published.checked, translations };
                await api(`/api/video-editor/${state.editorId}`, { method: "PUT", body: JSON.stringify(data) });
                state.editorDirty = false; feedback.textContent = t("editorSaved");
                await loadEditor(false); await load();
            } catch { feedback.textContent = t("editorError"); }
            finally { submit.disabled = false; cancel.disabled = false; }
        });
        el("videoEditorForm")?.remove(); el("videoEditorList").before(form); question.focus();
    }
    async function loadEditor(initial = true) {
        try {
            const payload = await api("/api/video-editor"); state.editorItems = payload.items;
            const editor = el("videoEditor"); editor.hidden = false; editor.removeAttribute("lang");
            if (initial) {
                editor.replaceChildren(translatedNode("h2", "editor"), translatedNode("p", "editorHelp"));
                const add = translatedNode("button", "add"); add.type = "button"; add.addEventListener("click", () => editorForm());
                const list = node("div"); list.id = "videoEditorList"; editor.append(add, list);
            }
            el("videoEditorList").replaceChildren(...state.editorItems.map((item) => {
                const row = node("div", "", "editor-row"); const question = node("span", item.question); question.lang = "ru"; row.append(question, translatedNode("span", item.published ? "public" : "draft"));
                const edit = translatedNode("button", "edit"); edit.type = "button"; edit.addEventListener("click", () => editorForm(item)); row.append(edit); return row;
            }));
        } catch { /* No editor UI or draft data for guests and non-owners. */ }
    }
    el("videoSearch").addEventListener("input", (event) => { state.search = event.target.value; renderResults(); });
    el("videoReset").addEventListener("click", () => { state.search = ""; state.topic = "all"; el("videoSearch").value = ""; renderTopics(); renderResults(); });
    el("videoSave").addEventListener("click", save);
    el("videoShare").addEventListener("click", async () => {
        if (!state.selected) return; const url = selectedUrl();
        try { await navigator.clipboard.writeText(url); notice(t("copied")); } catch { notice(t("copyFallback") + url); }
    });
    window.addEventListener("languageChanged", translate);
    window.addEventListener("hashchange", () => { const item = state.items.find((entry) => entry.id === location.hash.slice(1)); if (item) { state.selected = item; state.topic = "all"; state.search = ""; el("videoSearch").value = ""; renderTopics(); renderResults(); } });
    window.addEventListener("beforeunload", (event) => { if (state.editorDirty) { event.preventDefault(); event.returnValue = ""; } });
    translate();
    load();
    session().then(() => { if (state.signedIn) loadEditor(); });
})();

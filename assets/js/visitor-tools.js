/* Reading and currency aids. Original prices, form values and saved budgets stay unchanged. */
(function () {
    "use strict";
    const main = document.querySelector("main");
    if (!main) return;
    const currencies = ["RUB", "USD", "EUR", "KZT", "UAH", "GBP", "CNY", "KRW"];
    const copy = {
        ru: { launch: "Конвертер валют", hint: "Цены указаны в иенах (JPY)", title: "Сколько это в моей валюте?", amount: "Сумма в иенах (JPY)", to: "Перевести в", rate: "Курс: сколько выбранной валюты за 1 JPY", manual: "Ввести свой курс", auto: "Использовать справочный курс", loading: "Загружаю справочные курсы…", error: "Курс недоступен. Введи свой курс — без него сумму не считаем.", stale: "Курс сохранён ранее — проверь его перед оплатой.", date: "Дата курса", own: "По твоему курсу", note: "Приблизительный пересчёт, без комиссий банка и обменника. Цены и расчёты сайта остаются в иенах. Суммы не отправляются в сервис курсов.", close: "Закрыть", invalid: "Введи сумму от 0 до 1 трлн и положительный курс.", price: "В другой валюте", about: "Как читать японские слова", reading: "Рядом с японскими терминами добавлено чтение латиницей (ромадзи). Черта над гласной означает долгий звук: ō ≈ oo. Например, senmon gakkō — профессиональный колледж; tokutei ginō — «специальные навыки», рабочий статус для определённых сфер; arubaito — подработка.", source: "Источник курсов: Frankfurter", names: ["Российский рубль", "Доллар США", "Евро", "Казахстанский тенге", "Украинская гривна", "Фунт стерлингов", "Китайский юань", "Южнокорейская вона"] },
        en: { launch: "Currency converter", hint: "Prices are in Japanese yen (JPY)", title: "How much is that in my currency?", amount: "Amount in Japanese yen (JPY)", to: "Convert to", rate: "Rate: selected currency per 1 JPY", manual: "Enter my own rate", auto: "Use reference rate", loading: "Loading reference rates…", error: "Rate unavailable. Enter your own rate to calculate an estimate.", stale: "Previously saved rate — check before paying.", date: "Rate date", own: "Using your rate", note: "Approximate conversion, excluding bank and exchange fees. Site prices and calculations remain in yen. Amounts are not sent to the rate provider.", close: "Close", invalid: "Enter an amount from 0 to 1 trillion and a positive rate.", price: "In another currency", about: "Reading Japanese terms", reading: "Japanese terms include their Latin reading (romaji). A bar marks a long vowel: ō ≈ oo. For example, senmon gakkō means vocational college; tokutei ginō means specified skills, a work status for designated fields; arubaito means part-time work.", source: "Rates source: Frankfurter", names: ["Russian ruble", "US dollar", "Euro", "Kazakhstani tenge", "Ukrainian hryvnia", "Pound sterling", "Chinese yuan", "South Korean won"] },
        jp: { launch: "通貨換算", hint: "料金は日本円（JPY）です", title: "自分の通貨ではいくら？", amount: "日本円の金額（JPY）", to: "換算先", rate: "レート：1 JPYあたりの換算先通貨", manual: "自分のレートを入力", auto: "参考レートを使う", loading: "参考レートを読み込み中…", error: "レートを取得できません。自分のレートを入力してください。", stale: "以前保存したレートです。支払前に確認してください。", date: "レートの日付", own: "入力したレートで計算", note: "銀行・両替手数料を含まない概算です。サイトの料金・計算は円のままです。金額は外部の為替サービスへ送信しません。", close: "閉じる", invalid: "0〜1兆の金額と正のレートを入力してください。", price: "別の通貨で見る", about: "日本語の読み方", reading: "ロシア語・英語版では、日本語の用語にローマ字の読み方を表示します。", source: "レート出典：Frankfurter", names: ["ロシア・ルーブル", "米ドル", "ユーロ", "カザフスタン・テンゲ", "ウクライナ・フリヴニャ", "英ポンド", "中国・人民元", "韓国ウォン"] }
    };
    const lang = () => window.appI18n?.getLanguage() || ({ ja: "jp", en: "en" }[document.documentElement.lang] || "ru");
    const c = () => copy[lang()] || copy.ru;
    const locale = () => ({ ru: "ru-RU", en: "en-US", jp: "ja-JP" }[lang()] || "ru-RU");
    const storageKey = "jsg-currency-v1";
    let selected = lang() === "ru" ? "RUB" : "USD", rates = null, loadedAt = 0, loading = false, failed = false, manual = false;
    try { const saved = localStorage.getItem(storageKey); if (currencies.includes(saved)) selected = saved; } catch { /* Optional preference only. */ }
    const el = (tag, text, cls) => { const node = document.createElement(tag); if (text) node.textContent = text; if (cls) node.className = cls; return node; };
    const button = (text, cls) => { const node = el("button", text, cls); node.type = "button"; return node; };
    const dialog = el("dialog", "", "visitor-currency");
    dialog.id = "currencyConverter"; dialog.setAttribute("aria-labelledby", "currencyTitle");
    const top = el("div", "", "visitor-dialog-top"), title = el("h2"); title.id = "currencyTitle";
    const close = button("", "visitor-close"); top.append(title, close);
    function field(name, input) { const label = el("label"), caption = el("span"); label.append(caption, input); input.name = name; return { label, caption, input }; }
    const amount = field("yen", el("input")); Object.assign(amount.input, { type: "number", min: "0", max: "1000000000000", step: "any", value: "100000", inputMode: "decimal" });
    const target = field("currency", el("select"));
    for (const code of currencies) { const option = el("option", code); option.value = code; target.input.append(option); }
    target.input.value = selected;
    const manualLabel = el("label", "", "visitor-manual"), manualCheck = el("input"), manualText = el("span"); manualCheck.type = "checkbox"; manualLabel.append(manualCheck, manualText);
    const rate = field("rate", el("input")); Object.assign(rate.input, { type: "number", min: "0.000000001", max: "1000000", step: "any", inputMode: "decimal" }); rate.label.hidden = true;
    const rangeNote = el("p", "", "visitor-note"); rangeNote.hidden = true;
    const status = el("p", "", "visitor-rate-status"), output = el("output", "", "visitor-result"); output.setAttribute("aria-live", "polite"); output.setAttribute("aria-atomic", "true");
    const refresh = button("", "visitor-refresh"), source = el("a"), note = el("p", "", "visitor-note"); source.href = "https://frankfurter.dev/"; source.target = "_blank"; source.rel = "noopener noreferrer";
    dialog.append(top, rangeNote, amount.label, target.label, manualLabel, rate.label, output, status, refresh, source, note); document.body.append(dialog);
    let opener;
    function currentRate() { const value = manual ? Number(rate.input.value) : rates?.rates?.[selected]?.rate; return Number.isFinite(value) && value > 0 && value <= 1e6 ? value : null; }
    const formatted = (value) => new Intl.NumberFormat(locale(), { style: "currency", currency: selected, maximumFractionDigits: 2 }).format(value);
    function update() {
        const text = c(), value = amount.input.value.trim() === "" ? NaN : Number(amount.input.value), factor = currentRate(), item = rates?.rates?.[selected];
        output.textContent = factor && Number.isFinite(value) && value >= 0 && value <= 1e12 ? `≈ ${formatted(value * factor)}` : "—";
        status.textContent = manual ? (factor && Number.isFinite(value) && value >= 0 && value <= 1e12 ? text.own : text.invalid) : loading ? text.loading : item ? `${text.date}: ${item.date} · 1 JPY = ${item.rate} ${selected}${failed || rates.stale ? ` · ${text.stale}` : ""}` : text.error;
        if (!manual && factor && (!Number.isFinite(value) || value < 0 || value > 1e12)) status.textContent = text.invalid;
        refresh.disabled = loading;
        refresh.hidden = Boolean(item) && !failed && !rates.stale && !manual;
        window.dispatchEvent(new Event("jsg:exchange-rates-updated"));
    }
    async function loadRates() {
        if (loading) return;
        loading = true; failed = false; update();
        const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12_000);
        try {
            // The site's maintenance gate needs the owner's session. Cookies
            // stay on our origin; the server sends no user data to the provider.
            const response = await fetch("/api/exchange-rates", { credentials: "same-origin", signal: controller.signal });
            if (!response.ok) throw new Error("Unavailable");
            const data = await response.json();
            if (data.base !== "JPY" || !data.rates || typeof data.rates !== "object") throw new Error("Invalid rates");
            const clean = {};
            for (const code of currencies) { const item = data.rates[code]; if (item && typeof item.rate === "number" && Number.isFinite(item.rate) && item.rate > 0 && item.rate <= 1e6 && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) clean[code] = { rate: item.rate, date: item.date }; }
            rates = { rates: clean, stale: Boolean(data.stale) }; loadedAt = Date.now();
        } catch { failed = true; }
        finally { clearTimeout(timer); loading = false; update(); }
    }
    function open(event, value, low) {
        opener = event?.currentTarget;
        if (Number.isFinite(value)) amount.input.value = String(value);
        rangeNote.hidden = !Number.isFinite(low) || low === value;
        rangeNote.textContent = ({ru:"Выбран диапазон. В поле — его верхняя граница:",en:"A range was selected. The input uses its upper end:",jp:"範囲の上限を入力しています："}[lang()] || "") + ` ${low}–${value} JPY`;
        localize(); dialog.showModal(); amount.input.focus();
        if ((!rates || Date.now() - loadedAt > 6 * 60 * 60_000) && !loading) loadRates();
    }
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => { if (opener?.isConnected) opener.focus(); });
    amount.input.addEventListener("input", update); rate.input.addEventListener("input", update);
    target.input.addEventListener("change", () => { selected = target.input.value; manual = false; manualCheck.checked = false; rate.label.hidden = true; rate.input.value = ""; try { localStorage.setItem(storageKey, selected); } catch {} update(); });
    manualCheck.addEventListener("change", () => { manual = manualCheck.checked; rate.label.hidden = !manual; if (manual && !rate.input.value) rate.input.value = rates?.rates?.[selected]?.rate || ""; update(); });
    refresh.addEventListener("click", () => { manual = false; manualCheck.checked = false; rate.label.hidden = true; loadRates(); });
    function localize() {
        const text = c(); title.textContent = text.title; close.textContent = text.close;
        amount.caption.textContent = text.amount; target.caption.textContent = text.to; rate.caption.textContent = text.rate; manualText.textContent = text.manual;
        refresh.textContent = text.auto; source.textContent = text.source; note.textContent = text.note;
        [...target.input.options].forEach((option, i) => { option.textContent = `${option.value} · ${text.names[i]}`; }); update();
    }

    // Only standalone, explicitly yen-denominated price outputs get a shortcut.
    // Do not infer currencies from bare numbers, editable fields, notes or account entries.
    function parseYen(text) {
        if (!/[¥￥円]|\bJPY\b|иен/i.test(text) || /万|億|%/.test(text)) return null;
        const clean = text.replace(/[¥￥円]|\bJPY\b|иен/gi, "").replace(/[≈~]/g, "").trim();
        const parts = clean.split(/\s*[–—]\s*/);
        if (parts.length > 2) return null;
        const values = parts.map(part => /^\+?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(part.trim()) ? Number(part.replace(/[ ,\s]/g, "")) : NaN);
        return values.every(value => Number.isSafeInteger(value) && value >= 0 && value <= 1e12) && (values.length === 1 || values[0] <= values[1]) ? values : null;
    }
    const prices = new Map();
    function priceShortcuts() {
        for (const [node, action] of prices) if (!node.isConnected || !node.contains(action)) { action.remove(); prices.delete(node); }
        for (const node of main.querySelectorAll("strong, b, dd, output, .yen-range, .yen-amount, .route-cost, .price-value, .summary-value, .tuition-amount")) {
if (node.closest("button,a,label,select,textarea,[contenteditable],[data-summary-root],[data-quiz-frame-root],[data-planner-shell-root],[data-questionnaire-field],[data-school-question],[data-questionnaire-content],[data-work-regions-root],[data-housing-currency-root],.journey-housing-report,[data-inline-currency],.visitor-tools,.visitor-reading,.planner-saved-note,.saved-note,.saved-item-note")) continue;
            if (node.matches('.yen-amount') && node.closest('.yen-range')) continue;
            if ([...node.children].some(child => !child.matches(".visitor-price,.yen-amount,.yen-separator"))) continue;
            const raw = [...node.childNodes].filter(child => child.nodeType === 3 || child.nodeType === 1 && child.matches('.yen-amount,.yen-separator')).map(child => child.textContent).join("");
            const values = parseYen(raw); const previous = prices.get(node);
            if (!values) { if (previous) { previous.remove(); prices.delete(node); } continue; }
            if (previous) { previous.textContent = c().price; previous.dataset.amount = values.at(-1); previous.dataset.low = values[0]; previous.title = values.length === 2 ? `${raw.trim()} · ${values.at(-1)} JPY` : raw.trim(); continue; }
            const action = button(c().price, "visitor-price"); action.dataset.amount = values.at(-1); action.dataset.low = values[0];
            action.addEventListener("click", event => open(event, Number(action.dataset.amount), Number(action.dataset.low)));
            action.title = values.length === 2 ? `${raw.trim()} · ${values.at(-1)} JPY` : raw.trim(); node.append(action); prices.set(node, action);
        }
    }
    const terms = {
        "技術・人文知識・国際業務": "gijutsu / jinbun chishiki / kokusai gyōmu", "日本語学校": "nihongo gakkō", "専門学校": "senmon gakkō", "特定技能": "tokutei ginō", "技人国": "gijinkoku", "技能実習": "ginō jisshū", "高度専門職": "kōdo senmonshoku", "企業内転勤": "kigyōnai tenkin", "資格外活動許可": "shikakugai katsudō kyoka", "在留資格": "zairyū shikaku", "在留カード": "zairyū kādo", "在留": "zairyū", "留学": "ryūgaku", "アルバイト": "arubaito", "ハローワーク": "harō wāku", "履歴書": "rirekisho", "職務経歴書": "shokumu keirekisho", "介護": "kaigo", "技能": "ginō", "敷金": "shikikin", "礼金": "reikin", "保証人": "hoshōnin", "管理費": "kanrihi", "共益費": "kyōekihi", "国民健康保険": "kokumin kenkō hoken", "住民票": "jūminhyō", "大学": "daigaku", "短大": "tandai", "専門士": "senmonshi", "高等専門士": "kōtō senmonshi", "特別進学": "tokubetsu shingaku"
    };
    Object.assign(terms, {"学生":"gakusei", "生活費":"seikatsuhi", "就労ビザ":"shūrō biza", "会社員":"kaishain", "日本語":"nihongo", "進学":"shingaku", "就職":"shūshoku", "学費":"gakuhi", "入学金":"nyūgakukin", "授業料":"jugyōryō", "奨学金":"shōgakukin", "卒業":"sotsugyō", "入学":"nyūgaku"});
    Object.assign(terms, {"学士課程":"gakushi katei", "区役所":"kuyakusho", "市役所":"shiyakusho", "納付特例":"nōfu tokurei", "転入届":"tennyū todoke", "国民年金":"kokumin nenkin", "高度専門士":"kōdo senmonshi"});
    Object.assign(terms, {"留学生":"ryūgakusei", "大学院":"daigakuin", "入国管理局":"nyūkoku kanrikyoku"});
    Object.assign(terms, {
        "コンビニ":"konbini", "ホテル":"hoteru", "レストラン":"resutoran", "マイナンバー":"mai nanbā", "マイナンバーカード":"mai nanbā kādo", "ゴミの日":"gomi no hi", "分別":"bunbetsu",
        "エンジニア":"enjinia", "インフラ":"infura", "バックエンド":"bakkuendo", "フロントエンド":"furontoendo", "マーケティング":"māketingu", "ビザサポート":"biza sapōto", "シフト自由":"shifuto jiyū",
        "交通費支給":"kōtsūhi shikyū", "人文知識":"jinbun chishiki", "国際業務":"kokusai gyōmu", "技術":"gijutsu", "住居":"jūkyo", "保険":"hoken", "健康保険":"kenkō hoken", "光熱費":"kōnetsuhi",
        "在留資格変更サポート":"zairyū shikaku henkō sapōto", "固定残業代":"kotei zangyōdai", "外国人採用":"gaikokujin saiyō", "外国人歓迎":"gaikokujin kangei", "外国人":"gaikokujin", "留学生歓迎":"ryūgakusei kangei",
        "契約社員":"keiyaku shain", "正社員":"seishain", "派遣":"haken", "業務委託":"gyōmu itaku", "年収":"nenshū", "月給":"gekkyū", "給料":"kyūryō", "給与明細":"kyūyo meisai", "残業代":"zangyōdai", "残業":"zangyō",
        "求人":"kyūjin", "未経験":"mikeiken", "登録支援機関":"tōroku shien kikan", "社会保険完備":"shakai hoken kanbi", "社会保険":"shakai hoken", "税金":"zeikin", "試用期間":"shiyō kikan", "賞与":"shōyo", "運輸係員":"un'yu kakariin", "風俗関連":"fūzoku kanren",
        "学生納付特例":"gakusei nōfu tokurei", "年金":"nenkin", "家賃":"yachin", "寮あり":"ryō ari", "寮費":"ryōhi", "食費":"shokuhi", "費用":"hiyō", "入学条件":"nyūgaku jōken", "学生生活":"gakusei seikatsu", "学校":"gakkō", "英語":"eigo", "アルバイト許可":"arubaito kyoka",
        "宿泊":"shukuhaku", "外食":"gaishoku", "京都駅":"Kyōto-eki", "烏丸":"Karasuma", "大阪":"Ōsaka", "部屋探し":"heya sagashi", "予算":"yosan", "収入":"shūnyū", "コース":"kōsu"
    });
    const termPattern = new RegExp(`(?<![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])(?:${Object.keys(terms).sort((a, b) => b.length - a.length).join("|")})(?![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])`, "gu");
    const annotated = new Map();
    function readings() {
        for (const [node, record] of annotated) {
            if (!node.isConnected || node.textContent !== record.result) { annotated.delete(node); continue; }
            if (lang() === "jp") {
                if (record.rich) node.replaceWith(document.createTextNode(record.original));
                else node.textContent = record.original;
                annotated.delete(node);
            }
        }
        if (lang() === "jp") return;
        const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) {
            const node = walker.currentNode;
            if (annotated.has(node) || node.parentElement?.closest("script,style,textarea,input,option:not([value]),[contenteditable],[data-summary-root],[data-quiz-frame-root],[data-planner-shell-root],[data-questionnaire-field],[data-school-question],[data-questionnaire-content],[data-work-regions-root],[aria-hidden=true],.visitor-tools,.visitor-price,.visitor-term,.planner-saved-note,.saved-note,.saved-item-note")) continue;
            nodes.push(node);
        }
        for (const node of nodes) {
            const original = node.textContent;
            const result = original.replace(termPattern, (term, offset, text) => text.slice(offset + term.length).startsWith(` (${terms[term]})`) ? term : `${term} (${terms[term]})`);
            if (result === original) continue;
            // Native options must stay plain text; elsewhere keep each short Japanese
            // term and its reading intact rather than splitting a word across lines.
            if (node.parentElement.closest("option")) { node.textContent = result; annotated.set(node, { original, result }); continue; }
            const fragment = document.createDocumentFragment();
            let offset = 0;
            for (const match of original.matchAll(termPattern)) {
                const term = match[0];
                if (original.slice(match.index + term.length).startsWith(` (${terms[term]})`)) continue;
                fragment.append(document.createTextNode(original.slice(offset, match.index)));
                const wrapper = el("span", "", "visitor-term"), japanese = el("span", term, "visitor-term-original"), roman = el("span", `(${terms[term]})`, "visitor-term-reading");
                japanese.lang = "ja";
                wrapper.append(japanese, document.createTextNode(" "), roman);
                fragment.append(wrapper);
                annotated.set(wrapper, { original: term, result: `${term} (${terms[term]})`, rich: true });
                offset = match.index + term.length;
            }
            fragment.append(document.createTextNode(original.slice(offset)));
            node.replaceWith(fragment);
        }
    }
    let scheduled = false;
    const observer = new MutationObserver(() => {
        if (scheduled) return;
        scheduled = true;
        setTimeout(() => { scheduled = false; observer.disconnect(); priceShortcuts(); readings(); observe(); }, 0);
    });
    function observe() { observer.observe(main, { childList: true, subtree: true, characterData: true }); }
    window.addEventListener("languageChanged", () => { localize(); observer.disconnect(); priceShortcuts(); readings(); observe(); });
    // React owns the summary DOM; reuse the converter through an explicit event.
    window.addEventListener('jsg:convert-yen', event => {
        const {text, trigger} = event.detail || {};
        if (typeof text !== 'string' || !(trigger instanceof HTMLButtonElement) || !trigger.isConnected || !trigger.closest('[data-summary-root],[data-work-regions-root],[data-housing-currency-root]') || trigger.disabled) return;
        const values = parseYen(text);
        if (values) open({currentTarget:trigger}, values.at(-1), values[0]);
    });
    localize(); priceShortcuts(); readings(); observe();
    window.JSGVisitorTools = Object.freeze({ parseYen,
        // Read-only reference rates shared with the inline travel calculator.
        getRateState: () => ({ loading, failed, stale: Boolean(rates?.stale), rates: Object.fromEntries(Object.entries(rates?.rates || {}).map(([code, item]) => [code, { ...item }])) }),
        requestRates: (force = false) => { if ((force || !rates || failed || Date.now() - loadedAt > 6 * 60 * 60_000) && !loading) return loadRates(); }
    });
})();

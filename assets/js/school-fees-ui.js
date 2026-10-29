(function (root) {
    "use strict";
    const labels = {
        ru: { option: "Кампус и программа для расчёта", academic: "Подготовка к поступлению", career: "Японский для карьеры", culture: "Язык и культура", general: "Долгосрочный японский", heading: "Стоимость по официальному источнику", automatic: "В расчёте — опубликованный тариф", manual: "В расчёте — твоя сумма", apply: "Использовать тариф школы", unsupported: "Для этого города или школы подтверждённого тарифа пока нет. Введи полный счёт школы вручную.", schedule: "Для выбранного месяца начала и срока нет подтверждённой программы. Измени дату или срок либо введи счёт школы.", date: "Выбранная дата выходит за период проверенного тарифа. Новую цену нужно уточнить у школы.", checked: "Проверено", intake: "Период набора", study: "Период действия ставок", source: "Официальные тарифы ↗", months: "мес.", schedules: "Подтверждённые сочетания срока и месяца начала", application: "Рассмотрение заявления", admission: "Вступительный взнос", tuition: "Обучение за весь срок", materials: "Учебные материалы", facilities: "Инфраструктура и обслуживание", activities: "Учебные мероприятия", package: "Полный учебный пакет", total: "Сумма для бюджета", range: "Включена верхняя граница стоимости учебников из примеров школы. Фактический комплект может отличаться.", derived: "Обучение, материалы и обслуживание рассчитаны по ставкам школы за выбранный срок. Вступительные сборы учтены один раз. Это расчёт, не персональный счёт.", excludes: "Жильё, перелёт и личные расходы считаются отдельно. Банковские комиссии, внешние экзамены и дополнительные услуги уточни у школы; не учитывай один и тот же расход дважды.", genki: "Пакет включает учебные сборы и материалы. Поддержка студенческой визы зависит от гражданства и условий школы; наличие тарифа не гарантирует поступление.", note: "Тариф подставляется только при совпадении кампуса, программы, срока и даты начала. Можно заменить его полным счётом школы. При изменении условий цена пересчитывается, неподтверждённая — очищается.", provisional: "Цены и программы могут измениться. Перед оплатой запроси актуальный счёт.", badge: "есть тарифы" },
        en: { option: "Campus and programme for the budget", academic: "Academic preparation", career: "Career Japanese", culture: "Language and culture", general: "Long-term Japanese", heading: "Fees from an official source", automatic: "Budget uses the published fees", manual: "Budget uses your own amount", apply: "Use the school's fees", unsupported: "No verified fee is available for this school or city yet. Enter the school's full quote manually.", schedule: "No verified programme matches this start month and duration. Adjust them or enter your school quote.", date: "Your dates are outside the verified fee period. Ask the school for an updated quote.", checked: "Checked", intake: "Intake period", study: "Fee coverage period", source: "Official fees ↗", months: "months", schedules: "Verified duration / start-month combinations", application: "Application", admission: "Admission", tuition: "Tuition for the entire course", materials: "Course materials", facilities: "Facilities and management", activities: "Course activities", package: "Full study package", total: "Amount used in the budget", range: "The upper end of the school's sample book costs is included. Your actual materials may differ.", derived: "Tuition, materials and facilities are calculated for your duration using school rates. Admission charges are counted once. This is a calculation, not a personal invoice.", excludes: "Housing, flights and personal costs are separate. Confirm bank charges, external examinations and extra services with the school; avoid double counting.", genki: "The package includes school fees and materials. Student visa support depends on nationality and school conditions; fees do not guarantee admission.", note: "Fees are filled only when campus, programme, duration and start date match. You can replace them with a full school quote. Changes recalculate the fees or clear an unverified amount.", provisional: "Fees and programmes can change. Request a current invoice before payment.", badge: "fees available" },
        jp: { option: "費用計算のキャンパス・コース", academic: "進学準備", career: "キャリア日本語", culture: "日本語・文化", general: "長期日本語", heading: "公式資料に基づく学費", automatic: "公表料金を計算に使用", manual: "入力した金額を計算に使用", apply: "学校の公表料金を使う", unsupported: "この学校・都市の確認済み料金はまだありません。学校の見積総額を入力してください。", schedule: "開始月と期間に一致する確認済みコースがありません。日程を調整するか、見積額を入力してください。", date: "確認済み料金の適用期間外です。学校に最新の見積を確認してください。", checked: "確認日", intake: "入学対象期間", study: "料金適用期間", source: "公式の学費資料 ↗", months: "か月", schedules: "確認済みの期間・開始月の組合せ", application: "選考料", admission: "入学金", tuition: "全期間の授業料", materials: "教材費", facilities: "施設・管理費", activities: "課外活動費", package: "学習パッケージ総額", total: "予算に使用する金額", range: "学校が示す教材費の例の上限を計上しています。実際の教材費は異なる場合があります。", derived: "学校の料金を期間に応じて計算。入学時の手数料は一度だけ計上しています。個別の請求書ではありません。", excludes: "住居・航空券・個人の生活費は別途計算。送金手数料、外部試験や追加サービスは学校に確認し、二重計上を避けてください。", genki: "パッケージには学費・教材が含まれます。在留資格の申請支援は国籍や学校の条件によります。料金情報は入学を保証しません。", note: "キャンパス・コース・期間・開始日が一致する場合のみ自動入力します。学校の見積総額に変更可能です。条件を変えると再計算し、未確認の金額はクリアされます。", provisional: "料金・コースは変更される場合があります。支払前に最新の請求書を確認してください。", badge: "料金あり" }
    };
    const escape = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    function mount(form, state, schoolName, language, notify) {
        const c = labels[language] || labels.ru;
        const locale = language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU";
        const money = amount => new Intl.NumberFormat(locale, { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(amount);
        const field = document.createElement("label");
        field.htmlFor = "study-feeOption";
        field.className = "study-wide";
        field.innerHTML = `${escape(c.option)}<select id="study-feeOption" name="feeOption"></select>`;
        form.querySelector(".study-fields").append(field);
        const panel = document.createElement("div");
        panel.className = "study-tariff";
        panel.setAttribute("aria-live", "polite");
        form.elements.tuition.closest(".study-wide").after(panel);
        form.querySelector("#study-tuition-hint").textContent = c.note;
        const monthLabel = month => new Intl.DateTimeFormat(locale, { month: "short" }).format(new Date(2027, month - 1, 1));
        function syncOptions(auto = false) {
            const available = JSGSchoolFees.list(schoolName(), state.city);
            field.hidden = !available.length;
            form.elements.feeOption.disabled = !available.length;
            const matching = available.filter(x => JSGSchoolFees.quote(schoolName(), { ...state, feeOption: x.id }).status === "available");
            if (!available.some(x => x.id === state.feeOption) || auto && !matching.some(x => x.id === state.feeOption) && matching.length === 1) {
                state.feeOption = matching[0]?.id || available[0]?.id || "";
            }
            form.elements.feeOption.innerHTML = available.map(x => `<option value="${escape(x.id)}"${x.id === state.feeOption ? " selected" : ""}>${escape(x.campus)} · ${escape(c[x.program])}</option>`).join("");
        }
        function render() {
            const quote = JSGSchoolFees.quote(schoolName(), state);
            let content = `<h4>${escape(c.heading)}</h4>`;
            if (quote.status === "available") {
                content += `<p class="study-tariff-status">${escape(state.feeMode === "official" ? c.automatic : c.manual)}</p><dl>${quote.parts.map(([key, high, low]) => `<div><dt>${escape(c[key])}</dt><dd>${escape(low !== undefined && low !== high ? `${money(low)}–${money(high)}` : money(high))}</dd></div>`).join("")}<div class="study-tariff-total"><dt>${escape(c.total)}</dt><dd>${escape(money(quote.total))}</dd></div></dl>`;
                if (quote.estimatedMaterials) content += `<p>${escape(c.range)}</p>`;
                if (quote.derived) content += `<p>${escape(c.derived)}</p>`;
                content += `<p>${escape(quote.option.group === "genki" ? c.genki : c.excludes)}</p>`;
                if (state.feeMode !== "official") content += `<button type="button" class="btn btn-secondary" data-apply-tariff>${escape(c.apply)}</button>`;
            } else content += `<p>${escape(c[quote.status])}</p>`;
            if (quote.option) {
                const { source, schedules } = quote.option;
                content += `<p>${escape(c.schedules)}: ${Object.entries(schedules).map(([months, starts]) => escape(`${months} ${c.months} — ${starts.map(monthLabel).join(", ")}`)).join("; ")}</p><p class="study-tariff-meta">${escape(c.checked)}: ${source.checked} · ${escape(c[source.scope])}: ${source.from} → ${source.until}</p><a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(c.source)}</a><p>${escape(c.provisional)}</p>`;
            }
            panel.innerHTML = content;
            panel.querySelector("[data-apply-tariff]")?.addEventListener("click", () => { apply(); notify(); });
        }
        function apply() {
            const quote = JSGSchoolFees.quote(schoolName(), state);
            state.feeMode = "official";
            state.tuition = quote.status === "available" ? quote.total : null;
            state.feeVersion = quote.status === "available" ? quote.version : "";
            form.elements.tuition.value = state.tuition ?? "";
            render();
        }
        syncOptions();
        // Existing manual quotes survive upgrades and language changes.
        if (state.feeMode === "official" || state.tuition === null && !state.feeMode) apply();
        else { state.feeMode = "manual"; render(); }
        return { change(key) {
            if (key === "tuition") { state.feeMode = "manual"; state.feeVersion = ""; render(); }
            else if (["school", "city", "months", "start", "feeOption"].includes(key)) { syncOptions(key !== "feeOption"); apply(); }
        } };
    }
    // Data-only presentation: React owns the school option nodes.
    function schoolLabel(name, language) {
        const c = labels[language] || labels.ru;
        return name + (JSGSchoolFees.list(name).length ? ` · ${c.badge}` : "");
    }
    root.JSGSchoolFeesUI = Object.freeze({ mount, schoolLabel });
})(globalThis);

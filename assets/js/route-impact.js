/* A local-only, transactional preview. All prices and dates use the existing route models. */
(function (root) {
    "use strict";
    const clone = value => JSON.parse(JSON.stringify(value));
    const copy = {
        ru: { title: "Что изменится в плане?", intro: "Это предварительный просмотр. До подтверждения прежний план и сохранённые ответы остаются без изменений.", metric: "В плане", before: "Сейчас", after: "После изменения", apply: "Применить изменение", cancel: "Оставить прежний вариант", first: "Первая учёба", second: "Следующая учёба", work: "После учёбы", institution: "Школа и город", period: "Плановые даты", monthly: "Жильё и коммуналка в месяц", housing: "Жильё за весь этап", moving: "Переезд между городами", total: "Расходы по маршруту", partial: "Известная часть расходов", unknown: "Нужно уточнить", absent: "Не добавлено", choose: "Нужно выбрать школу", months: "мес.", difference: "Разница плановых сумм", incomplete: "Точную разницу пока не показываем: часть расходов или дат неизвестна. Известная часть — не полный бюджет и не обещание экономии.", ranges: "Суммы указаны диапазонами. Точную разницу нужно уточнить по выбранным программам.", missing: "Что ещё уточнить", overlap: "Периоды пересекаются. Исправь даты перед использованием общего бюджета.", note: "Суммы и даты плановые. Стоимость и набор подтверди у школ; доход будущей работы не вычитается. Отмена не удаляет твой план.", costs: { tuition: "обучение", extras: "дополнительные сборы школы", rent: "аренда", living: "жизнь без аренды", flight: "перелёт", setup: "въезд и обустройство", food: "питание", utilities: "коммуналка", transport: "транспорт", health: "страховка", personal: "личные расходы", firstYear: "первый год обучения", later: "следующие годы обучения", transition: "экзамены и документы", gap: "пауза между этапами", dates: "даты", location: "город работы", field: "сфера работы", choice: "учебное заведение" } },
        en: { title: "What will change in your plan?", intro: "This is a preview. Your previous plan and saved answers remain unchanged until you confirm.", metric: "In your plan", before: "Now", after: "After the change", apply: "Apply change", cancel: "Keep the previous plan", first: "First study stage", second: "Further study", work: "After study", institution: "School and city", period: "Planned dates", monthly: "Monthly housing and utilities", housing: "Housing for the whole stage", moving: "Intercity move", total: "Route costs", partial: "Known costs only", unknown: "To confirm", absent: "Not added", choose: "Choose a school", months: "months", difference: "Difference between planning amounts", incomplete: "No exact difference is shown: some costs or dates are unknown. Known costs are not the full budget or a promise of savings.", ranges: "Amounts are ranges. Confirm the difference for the selected programmes.", missing: "Still to confirm", overlap: "Periods overlap. Correct the dates before using the combined budget.", note: "These are planning amounts and dates. Confirm fees and intakes with schools; future salary is not deducted. Cancelling does not delete your plan.", costs: { tuition: "study fees", extras: "extra school fees", rent: "rent", living: "living costs excluding rent", flight: "flights", setup: "move-in costs", food: "food", utilities: "utilities", transport: "transport", health: "insurance", personal: "personal costs", firstYear: "first-year fees", later: "later study years", transition: "exams and documents", gap: "gap between stages", dates: "dates", location: "work city", field: "work field", choice: "institution" } },
        jp: { title: "プランはどう変わりますか？", intro: "変更前のプレビューです。確定するまで、以前のプランと保存済み回答は変更しません。", metric: "項目", before: "現在", after: "変更後", apply: "変更を確定", cancel: "以前のプランを保持", first: "最初の留学", second: "次の進学", work: "卒業後", institution: "学校・都市", period: "予定期間", monthly: "月額住居費・光熱費", housing: "期間全体の住居費", moving: "都市間の引越し", total: "ルートの費用", partial: "判明している費用のみ", unknown: "要確認", absent: "未追加", choose: "学校を選択してください", months: "か月", difference: "計画額の差", incomplete: "不明な費用・日程があるため、正確な差額は表示しません。判明分は総予算でも節約の保証でもありません。", ranges: "費用は範囲で表示しています。選択課程の差額は学校に確認してください。", missing: "確認が必要な項目", overlap: "期間が重複しています。総予算を使う前に日程を修正してください。", note: "費用・日程は計画用です。学費と募集時期は学校に確認し、将来の給与は差し引きません。キャンセルしてもプランは削除されません。", costs: { tuition: "学費", extras: "学校の追加費用", rent: "家賃", living: "家賃以外の生活費", flight: "航空券", setup: "入居費", food: "食費", utilities: "光熱費", transport: "交通費", health: "保険", personal: "個人支出", firstYear: "初年度学費", later: "次年度以降の学費", transition: "試験・書類", gap: "段階間の空白期間", dates: "日程", location: "就職先の都市", field: "就職分野", choice: "教育機関" } }
    };
    const detailCopy = {
        ru: { tuition: 'Обучение за весь этап', workCity: 'Город работы', workPeriod: 'Период расчёта жизни после учёбы' },
        en: { tuition: 'Study fees for the whole stage', workCity: 'Work city', workPeriod: 'Post-study living budget period' },
        jp: { tuition: '段階全体の学費', workCity: '就職先の都市', workPeriod: '卒業後の生活費計算期間' }
    };
    function signature(answers) {
        const s = answers.studyPlan || {}, n = s.continuation || {}, career = answers.careerPlan || {}, h = answers.journeyPlan || {};
        return JSON.stringify([s.school, s.city, s.months, s.start, n.enabled, ...(n.enabled ? [n.type, n.city, n.school, n.months, n.start] : []), career.enabled, ...(career.enabled ? [career.city] : []), h.first?.housing, h.second?.housing, h.work?.housing, h.work?.months]);
    }
    function describe(answers) {
        // Some legacy models normalize nested settings. Never lend them committed objects.
        const value = clone(answers), state = value.studyPlan;
        if (!state?.confirmed || !state.school) return { selected: false, stages: state ? [{ key: 'first', city: state.city, start: state.start, end: root.JSGJourneyPlan?.addMonths(state.start, state.months), months: state.months }] : [], missing: [{ stage: 'first', key: 'choice' }], total: null, low: null, complete: false };
        const schools = root.JSGStudyPlan.schools(root.JSGGuideCatalog), school = schools.find(s => s.id === state.school);
        const journey = root.JSGJourneyPlan?.calculate(value);
        const budget = journey?.budget || (school && root.JSGRouteBudget.calculate(state, school));
        const path = journey?.path || root.JSGStudyContinuation?.calculate(state);
        const missing = (budget?.missing || []).map(key => ({ stage: 'first', key }));
        if (path?.status === 'ready') missing.push(...path.missing.map(key => ({ stage: 'second', key })), ...(path.gapCost === null ? [{ stage: 'second', key: 'gap' }] : []));
        else if (state.continuation?.enabled) missing.push({ stage: 'second', key: path?.status === 'overlap' || path?.status === 'dates' ? 'dates' : 'choice' });
        if (journey) missing.push(...journey.missing.map(item => ({ stage: item.stage || 'first', key: item.key === 'overlap' ? 'dates' : item.key })));
        const stages = [{ key: 'first', title: school ? root.JSGGuideCatalog.campusName(school, state.city) : '', city: state.city, start: state.start, end: budget?.end, months: state.months, tuition: budget?.tuition }];
        if (state.continuation?.enabled) {
            const next = root.JSGStudyContinuation.normalize(state.continuation, state), institution = schools.find(s => s.id === next.school);
            stages.push({ key: 'second', title: institution ? root.JSGGuideCatalog.campusName(institution, next.city) : '', city: next.city, start: next.start, end: root.JSGJourneyPlan?.addMonths(next.start, next.months), months: next.months, tuition: path?.status === 'ready' && !path.missing.some(key => ['firstYear', 'later'].includes(key)) ? { low: path.tuitionLow, high: path.tuitionHigh } : null });
        }
        if (journey?.work) stages.push({ key: 'work', city: journey.work.city, start: journey.work.start, end: journey.work.end, months: journey.work.months });
        for (const stage of stages) Object.assign(stage, { housing: journey?.housing?.find(h => h.key === stage.key) });
        return { selected: true, stages, missing, overlap: journey?.overlap || path?.status === 'overlap', complete: Boolean(journey ? journey.complete : path ? path.status === 'ready' && path.complete : budget?.complete), total: journey ? journey.knownTotal : path?.status === 'ready' ? path.total : budget?.total ?? null, low: journey ? journey.knownLow : path?.status === 'ready' ? path.totalLow : budget?.totalLow ?? null };
    }
    const node = (tag, text, cls) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; return el; };
    function mount(result, getAnswers, language, onCancel, busy = () => false) {
        const c = { ...(copy[language] || copy.ru), ...(detailCopy[language] || detailCopy.ru) }, locale = language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU';
        let committed = clone(getAnswers()), pending = null, dialog = null, queued = false, alive = true;
        let trigger, stage;
        const money = n => Number.isFinite(n) ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(n) : c.unknown;
        const range = x => x.total === null ? c.unknown : x.low === x.total ? money(x.total) : `${money(x.low)} – ${money(x.total)}`;
        const date = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value || '') ? new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short' }).format(new Date(Number(value.slice(0, 4)), Number(value.slice(5)) - 1, 1)) : c.unknown;
        const city = value => value ? root.JSGGuideCatalog.cityLabel(value, language) : c.unknown;
        const period = s => s ? `${date(s.start)} → ${date(s.end)} · ${s.months} ${c.months}` : c.absent;
        function close(apply = false) {
            if (!pending) return;
            const change = pending; pending = null;
            const old = dialog; dialog = null;
            if (old?.open) old.close(); old?.remove();
            if (!alive) return;
            if (apply && !busy()) { change.apply(); committed = clone(getAnswers()); }
            else onCancel(clone(committed), stage, trigger);
        }
        function show() {
            queued = false;
            if (!alive || !pending) return;
            if (signature(committed) === signature(pending.next)) { const change = pending; pending = null; change.apply(); committed = clone(getAnswers()); return; }
            const before = describe(committed), after = describe(pending.next);
            dialog = node('dialog', undefined, 'route-impact-dialog');
            dialog.setAttribute('aria-labelledby', 'route-impact-title'); dialog.setAttribute('aria-describedby', 'route-impact-intro');
            const title = node('h2', c.title); title.id = 'route-impact-title';
            const intro = node('p', c.intro); intro.id = 'route-impact-intro';
            const scroll = node('div', undefined, 'route-impact-content'), table = node('table'), head = node('thead'), headings = node('tr'), body = node('tbody');
            for (const text of [c.metric, c.before, c.after]) { const th = node('th', text); th.scope = 'col'; headings.append(th); }
            head.append(headings); table.append(head, body); scroll.append(table);
            function row(key, label, oldValue, newValue, always = false) {
                if (!always && oldValue === newValue) return;
                const tr = node('tr'); tr.dataset.impactRow = key; const th = node('th', label); th.scope = 'row';
                tr.append(th, node('td', oldValue), node('td', newValue)); body.append(tr);
            }
            for (const key of ['first', 'second', 'work']) {
                const old = before.stages.find(s => s.key === key), next = after.stages.find(s => s.key === key);
                if (!old && !next) continue;
                const identity = s => s ? `${s.title || (key === 'work' ? c.work : c.choose)} · ${city(s.city)}` : c.absent;
                row(`${key}.school`, `${c[key]} · ${key === 'work' ? c.workCity : c.institution}`, identity(old), identity(next));
                row(`${key}.dates`, `${c[key]} · ${key === 'work' ? c.workPeriod : c.period}`, period(old), period(next));
                if (key !== 'work') {
                    const tuition = s => !s ? c.absent : !Number.isFinite(s.tuition?.high) || !Number.isFinite(s.tuition?.low) ? c.unknown : s.tuition.low === s.tuition.high ? money(s.tuition.high) : `${money(s.tuition.low)} – ${money(s.tuition.high)}`;
                    row(`${key}.tuition`, `${c[key]} · ${c.tuition}`, tuition(old), tuition(next));
                }
                for (const [name, property] of [['monthly', 'monthly'], ['housing', 'total'], ['moving', 'moving']]) {
                    const amount = s => !s ? c.absent : !s.housing ? c.unknown : money(property === 'moving' ? s.housing.moving?.total ?? 0 : s.housing[property]);
                    row(`${key}.${name}`, `${c[key]} · ${c[name]}`, amount(old), amount(next));
                }
            }
            row('total', before.complete && after.complete ? c.total : c.partial, range(before), range(after), true);
            if (before.complete && after.complete && before.low === before.total && after.low === after.total) {
                const difference = after.total - before.total;
                scroll.append(node('p', `${c.difference}: ${difference > 0 ? '+' : ''}${money(difference)}`, 'route-impact-difference'));
            } else scroll.append(node('p', !before.complete || !after.complete ? c.incomplete : c.ranges, 'route-impact-warning'));
            if (after.overlap) scroll.append(node('p', c.overlap, 'route-impact-warning'));
            if (after.missing.length) {
                const warning = node('section', undefined, 'route-impact-missing'); warning.append(node('h3', c.missing)); const list = node('ul');
                for (const item of new Map(after.missing.map(item => [`${item.stage}.${item.key}`, item])).values()) list.append(node('li', `${c[item.stage] || c.first}: ${c.costs[item.key] || c[item.key] || c.unknown}`));
                warning.append(list); scroll.append(warning);
            }
            scroll.append(node('p', c.note, 'route-impact-note'));
            const actions = node('footer'), cancel = node('button', c.cancel, 'btn btn-secondary'), apply = node('button', c.apply, 'btn btn-primary');
            cancel.type = apply.type = 'button'; cancel.dataset.impactCancel = ''; apply.dataset.impactApply = '';
            cancel.autofocus = true; actions.append(cancel, apply); dialog.append(title, intro, scroll, actions);
            cancel.addEventListener('click', () => close()); apply.addEventListener('click', () => close(true));
            dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
            dialog.addEventListener('close', () => { if (pending) close(); });
            document.body.append(dialog); dialog.showModal(); cancel.focus();
        }
        function deferMonthInput(event) {
            if (event.target.type === 'month' && event.target.closest('.study-config, .study-continuation')) event.stopImmediatePropagation();
        }
        result.addEventListener('input', deferMonthInput, true);
        return {
            current: () => clone(pending?.next || committed),
            isPending: () => Boolean(pending),
            remember() { if (alive && !pending) committed = clone(getAnswers()); },
            request(next, apply) {
                if (!alive) return false;
                if (busy()) { onCancel(clone(committed), result.dataset.flowStage); return true; }
                if (!pending && (!committed.studyPlan?.confirmed || signature(committed) === signature(next))) return false;
                if (!pending) { stage = result.dataset.flowStage; const active = document.activeElement; trigger = active && result.contains(active) ? { id: active.id, name: active.getAttribute('name'), school: active.dataset.studySchool } : null; }
                pending = { next: clone(next), apply };
                if (!queued) { queued = true; root.queueMicrotask(show); }
                return true;
            },
            destroy() { alive = false; pending = null; result.removeEventListener('input', deferMonthInput, true); if (dialog?.open) dialog.close(); dialog?.remove(); dialog = null; }
        };
    }
    root.JSGRouteImpact = Object.freeze({ mount, describe, signature, clone });
})(globalThis);

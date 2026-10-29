/* School-step layout only. Keep original forms, listeners and model-owned choices. */
(function (root) {
    "use strict";
    const views = new WeakMap();
    const copy = {
        ru: { hint: "Выбери первый учебный этап своего пути. От этого зависят сроки и дальнейшие шаги.", photo: "Фото школы · источник ↗", selected: "Выбрано для расчёта ✓", question: "Вопросы?", help: "Посмотри гиды: документы, поступление и подготовка к жизни в Японии.", guide: "Перейти к гидам →", compare: "Выбери несколько школ, чтобы сравнить условия и стоимость." },
        en: { hint: "Choose the first study stage of your journey. It shapes your dates and next steps.", photo: "School photo · source ↗", selected: "Selected for your budget ✓", question: "Questions?", help: "Explore the guides to documents, admission and preparing for life in Japan.", guide: "Explore the guides →", compare: "Choose a few schools to compare conditions and fees." },
        jp: { hint: "最初の留学先を選びましょう。日程と次のステップにつながります。", photo: "学校写真・出典 ↗", selected: "費用計算に選択済み ✓", question: "疑問がありますか？", help: "書類・出願・日本での生活準備について、ガイドで確認できます。", guide: "ガイドを見る →", compare: "複数の学校を選び、条件や学費を比較できます。" }
    };
    const node = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
    function update(result, controller, language, answers) {
        if (!result.classList.contains("route-journey") || !result.querySelector(".next-route-panel")) return;
        const c = copy[language] || copy.ru, active = result.dataset.flowPage === "school";
        let view = views.get(result);
        if (!view || !result.contains(view.main)) {
            const main = node("div", "", "school-step-main"), side = node("aside", "", "school-step-side");
            const help = node("section", "", "school-step-help"), art = node("div", "", "school-help-art"); art.setAttribute("aria-hidden", "true");
            const link = node("a", c.guide, "btn btn-secondary"); link.href = "guide.html";
            help.append(art, node("h3", c.question), node("p", c.help), link); side.append(help);
            result.append(main, side); view = { main, side, help, homes: new Map() }; views.set(result, view);
        }
        view.main.hidden = view.side.hidden = !active;
        // Restore entire nodes when leaving School, so the existing later-step
        // selectors, form.elements and React roots keep their original structure.
        if (!active) {
            for (const [element, home] of view.homes) {
                if (element.isConnected && home.isConnected) home.replaceWith(element); else home.remove();
            }
            view.homes.clear(); return;
        }
        for (const [element, home] of view.homes) if (!element.isConnected) { home.remove(); view.homes.delete(element); }
        const study = result.querySelector(".study-plan"), catalogue = result.querySelector(".route-catalog");
        const place = (element, host, before) => {
            if (!element) return;
            if (!view.homes.has(element)) {
                const home = document.createComment("School layout return position");
                // A city change recreates the catalogue beside the temporarily
                // relocated study form. Its return anchor must remain outside.
                if (element === catalogue && view.main.contains(element) && view.homes.has(study)) view.homes.get(study).after(home);
                else element.before(home);
                view.homes.set(element, home);
            }
            if (before) host.insertBefore(element, before); else host.append(element);
        };
        const focused = document.activeElement;
        const left = result.querySelector(".next-left"), advice = result.querySelector(".route-path-advice")?.closest(".flow-details");
        const compare = result.querySelector("#schoolCompare")?.closest(".flow-details");
        place(left, view.main); place(advice, view.main); place(study, view.main); place(catalogue, view.main); place(compare, view.main);
        place(result.querySelector(".flow-controls"), view.main);
        place(result.querySelector(".next-route-panel"), view.side, view.help);
        if (focused?.isConnected && focused !== document.body && document.activeElement !== focused) focused.focus({preventScroll:true});
        root.JSGRouteLanguages.flowNavigationFor(result)?.hint(c.hint);
        const picker = study.querySelector(".study-config > fieldset"); picker.classList.add("school-step-picker");
        picker.querySelector('[name="city"]')?.closest("label").classList.add("school-step-city");
        picker.querySelector('[name="school"]')?.closest(".study-wide").classList.add("school-step-school");
        if (compare && !compare.querySelector(".school-compare-note")) compare.querySelector(":scope > summary").append(node("small", c.compare, "school-compare-note"));
        const state = controller.state();
        const matches = root.JSGRouteMatcher.match({...answers, studyPlan:state, city:state.city?.toLowerCase() || "any"}, root.JSGGuideCatalog).items;
        for (const card of catalogue?.querySelectorAll(".route-catalog-card") || []) {
            const choose = card.querySelector("[data-study-school]"), item = matches.find(item => item.id === choose?.dataset.studySchool);
            if (!item) continue;
            const selected = state.confirmed && state.school === item.id;
            card.classList.toggle("school-card-selected", selected);
            choose.dataset.schoolChoiceLabel ||= choose.textContent;
            choose.textContent = selected ? c.selected : choose.dataset.schoolChoiceLabel;
            choose.setAttribute("aria-pressed", String(selected));
            const reasons = card.querySelector(":scope > details > ul");
            if (reasons) { reasons.classList.add("school-card-facts"); card.querySelector(".route-catalog-meta").after(reasons); }
            if (card.querySelector(".school-card-photo")) continue;
            // Exact campus only. Never substitute another school's building.
            const media = root.JSGSchoolMedia?.get(item.schoolName, item.campusCity);
            if (!media?.src) continue;
            const figure = node("figure", "", "school-card-photo"), image = node("img"), caption = node("figcaption"), credit = node("a", media.author ? `${media.author} ↗` : c.photo);
            image.src = media.src; image.alt = language === "ru" ? media.alt : `${item.schoolName} · ${item.campusCity}`;
            image.width = 600; image.height = 330; image.loading = "lazy"; image.decoding = "async"; image.style.objectPosition = media.position || "center";
            image.addEventListener("error", () => { figure.hidden = true; });
            credit.href = media.source; credit.target = "_blank"; credit.rel = "noopener noreferrer"; caption.append(credit);
            if (media.license && media.licenseUrl) { const license = node("a", media.license); license.href = media.licenseUrl; license.target = "_blank"; license.rel = "noopener noreferrer"; caption.append(" · ", license); }
            figure.append(image, caption); card.prepend(figure);
        }
    }
    root.JSGJourneySchool = Object.freeze({ update });
})(globalThis);

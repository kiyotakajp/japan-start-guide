/* Dates-step presentation only. Existing controllers retain inputs, fees and dates. */
(function (root) {
    "use strict";
    const views = new WeakMap();
    const copy = {
        ru: { title: "Ориентировочная стоимость", photo: "Фото школы · источник ↗", programs: "Программы и условия на сайте школы ↗", hint: "Укажи срок и начало обучения. Без дат общий календарь останется предварительным." },
        en: { title: "Estimated tuition", photo: "School photo · source ↗", programs: "Programmes and conditions on the school website ↗", hint: "Choose the duration and start of study. Without dates, the overall calendar remains preliminary." },
        jp: { title: "学費の目安", photo: "学校の写真・出典 ↗", programs: "学校公式サイトでコース・条件を確認 ↗", hint: "学習期間と開始月を選択してください。日程未定の場合、全体のカレンダーは仮のものです。" }
    };
    const node = (tag, text, className) => {
        const element = document.createElement(tag);
        if (text) element.textContent = text;
        if (className) element.className = className;
        return element;
    };
    function update(result, controller, language) {
        if (!root.JSGJourneyNext || !result.classList.contains("route-journey")) return;
        const receipt = result.querySelector(".study-quick-receipt");
        if (!receipt) return;
        const c = copy[language] || copy.ru;
        let view = views.get(result);
        if (!view || !result.contains(view.cost)) {
            const basic = result.querySelector(".study-config > fieldset");
            const cost = node("section", "", "dates-cost-card");
            cost.dataset.flowAt = "1";
            const title = node("h3", c.title, "dates-cost-title");
            title.id = "dates-cost-title";
            cost.setAttribute("aria-labelledby", title.id);
            receipt.before(cost);
            cost.append(title);
            // Only non-input output moves. form.elements and all listeners stay intact.
            const note = basic.querySelector(":scope > p:not(.study-selection-status):not(.flow-course-status)");
            if (note) { note.classList.add("dates-cost-note"); cost.append(note); }
            cost.append(receipt);
            const status = basic.querySelector(".flow-course-status");
            if (status) cost.append(status);
            const official = basic.querySelector(".study-school-link");
            if (official) cost.append(official);
            const calendar = basic.querySelector(".route-academic-calendar");
            const tariff = basic.querySelector(".study-tariff")?.closest(".flow-details");
            if (tariff) { tariff.classList.add("dates-tariff"); (calendar || cost).after(tariff); }
            basic.querySelector(":scope > .study-fields")?.classList.add("dates-fields");
            view = { cost, title }; views.set(result, view);
        }
        view.title.textContent = c.title;
        view.cost.classList.toggle("flow-off", result.dataset.flowPage !== "dates");
        view.cost.hidden = receipt.hidden;
        if (result.dataset.flowPage === "dates") root.JSGRouteLanguages.flowNavigationFor(result)?.hint(c.hint);
        // The fee renderer replaces its children on edits. Decorate each fresh output once.
        let body = receipt.querySelector(":scope > .dates-receipt-body");
        if (!body) {
            body = node("div", "", "dates-receipt-body");
            body.append(...receipt.childNodes); receipt.append(body);
        }
        // Keep the price and its limitations, but send programme details to the school.
        // Other uses of the shared tuition receipt retain their detailed breakdowns.
        body.querySelectorAll("details, :scope > a").forEach(element => element.remove());
        const state = controller.state(), city = state.city;
        const school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item => item.id === state.school);
        const media = root.JSGSchoolMedia?.get(school?.name, city);
        const official = view.cost.querySelector(".study-school-link");
        if (official) {
            official.textContent = c.programs;
            official.href = media?.programs || root.JSGGuideCatalog.campusUrl(school, city);
            official.hidden = !school;
        }
        let figure = receipt.querySelector(":scope > .dates-school-photo");
        if (!media?.src) figure?.remove();
        else {
            if (!figure) {
                figure = node("figure", "", "dates-school-photo");
                const img = node("img"); img.alt = ""; img.width = 240; img.height = 180;
                img.loading = "lazy"; img.decoding = "async";
                img.addEventListener("error", () => { figure.hidden = true; receipt.classList.remove("dates-has-art"); });
                const caption = node("figcaption"), credit = node("a");
                credit.target = "_blank"; credit.rel = "noopener noreferrer";
                caption.append(credit); figure.append(img, caption); receipt.prepend(figure);
            }
            const image = figure.querySelector("img"), credit = figure.querySelector("a");
            if (image.getAttribute("src") !== media.src) { image.src = media.src; figure.hidden = false; }
            image.alt = language === "ru" ? media.alt : `${school.name} · ${city}`;
            image.style.objectPosition = media.position || "center";
            credit.textContent = media.author ? `${media.author} ↗` : c.photo; credit.href = media.source;
            const caption = figure.querySelector("figcaption"); caption.replaceChildren(credit);
            if (media.license && media.licenseUrl) {
                const license = node("a", media.license); license.href = media.licenseUrl;
                license.target = "_blank"; license.rel = "noopener noreferrer";
                caption.append(document.createTextNode(" · "), license);
            }
        }
        receipt.classList.toggle("dates-has-art", Boolean(media?.src && !figure?.hidden));
    }
    root.JSGJourneyDates = Object.freeze({ update });
})(globalThis);

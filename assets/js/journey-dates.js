/* Dates-step presentation only. Existing controllers retain inputs, fees and dates. */
(function (root) {
    "use strict";
    const views = new WeakMap();
    const copy = {
        ru: { title: "Ориентировочная стоимость", city: "Иллюстрация города", hint: "Укажи срок и начало обучения. Без дат общий календарь останется предварительным." },
        en: { title: "Estimated tuition", city: "City illustration", hint: "Choose the duration and start of study. Without dates, the overall calendar remains preliminary." },
        jp: { title: "学費の目安", city: "都市のイメージ", hint: "学習期間と開始月を選択してください。日程未定の場合、全体のカレンダーは仮のものです。" }
    };
    const cityArt = {
        Tokyo: "tokyo", Kyoto: "kyoto", Osaka: "osaka", Fukuoka: "fukuoka",
        Sapporo: "sapporo", Hiroshima: "hiroshima", Nara: "nara", Kanazawa: "kanazawa"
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
        if (result.dataset.flowPage === "dates") result.querySelector(".flow-hint").textContent = c.hint;
        // The fee renderer replaces its children on edits. Decorate each fresh output once.
        let body = receipt.querySelector(":scope > .dates-receipt-body");
        if (!body) {
            body = node("div", "", "dates-receipt-body");
            body.append(...receipt.childNodes); receipt.append(body);
        }
        const city = controller.state().city;
        const art = cityArt[city];
        let figure = receipt.querySelector(":scope > .dates-city-art");
        if (!art) figure?.remove();
        else {
            if (!figure) {
                figure = node("figure", "", "dates-city-art");
                const img = node("img"); img.alt = ""; img.width = 240; img.height = 260;
                img.loading = "lazy"; img.decoding = "async";
                img.addEventListener("error", () => { figure.hidden = true; receipt.classList.remove("dates-has-art"); });
                figure.append(img, node("figcaption")); receipt.prepend(figure);
            }
            const image = figure.querySelector("img"), src = `assets/images/travel/${art}-card.webp`;
            if (image.getAttribute("src") !== src) { image.src = src; figure.hidden = false; }
            figure.querySelector("figcaption").textContent = `${c.city} · ${city}`;
        }
        receipt.classList.toggle("dates-has-art", Boolean(art && !figure?.hidden));
    }
    root.JSGJourneyDates = Object.freeze({ update });
})(globalThis);

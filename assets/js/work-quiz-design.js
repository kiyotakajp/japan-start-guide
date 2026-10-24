/* Shared quiz presentation. The quiz remains the sole owner of answers and gates. */
(function (root) {
    "use strict";
    const previous = new WeakMap();
    const copy = {
        ru: { choice: "Твой выбор", answers: "Предыдущие ответы", edit: "Изменить", help: "Покажем отличия путей и поможем выбрать, исходя из твоей ситуации." },
        en: { choice: "Your choice", answers: "Previous answers", edit: "Change", help: "Compare the routes and find a starting point for your situation." },
        jp: { choice: "選んだルート", answers: "これまでの回答", edit: "変更", help: "ルートの違いを比べ、今の状況に合う出発点を探しましょう。" }
    };
    const shapes = {
        company: "M8 7V4h8v3M3 7h18v13H3V7Zm0 5c6 3 12 3 18 0M10 13v3h4v-3",
        ssw: "M3 21V11l6 3V9l6 3V4h4l2 17H3Zm3-3h1m4 0h1m4 0h1M16 7h3",
        transfer: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6M2 21v-3a6 6 0 0 1 12 0v3H2Zm15-7a5 5 0 0 1 5 5v2h-5",
        hsp: "M3 21h18M5 21V13h3v8m3 0V8h3v13m3 0V3h3v18",
        baito: "m2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6M22 9v8",
        spark: "m10 3 2.5 6.5L19 12l-6.5 2.5L10 21l-2.5-6.5L1 12l6.5-2.5L10 3Zm9-2v6m-3-3h6",
        audience: "M5 21V8l7-5 7 5v13H5Zm4-4a3 3 0 0 1 6 0M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
        example: "M8 16h8m-7 3h6m-5 3h4M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7M12 5v5l3 2",
        start: "M12 3a9 9 0 1 0 9 9M12 3v9l6 3M17 3l4 4m-4 0 4-4",
        caution: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v2m0 3v5",
        edit: "m4 16 12-12 4 4L8 20l-5 1 1-5Zm10-10 4 4"
    };
    const node = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
    function icon(kind, cls = "work-path-icon") {
        const box = node("span", "", cls), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        box.setAttribute("aria-hidden", "true"); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor"); svg.setAttribute("stroke-width", "1.7"); svg.setAttribute("stroke-linecap", "round"); svg.setAttribute("stroke-linejoin", "round");
        path.setAttribute("d", shapes[kind] || shapes.spark); svg.append(path); box.append(svg); return box;
    }
    function update(form, key, lang, index, total) {
        const app = form.closest(".route-app"), active = key === "workTarget";
        app.classList.add("journey-quiz");
        app.dataset.quizGoal = form.elements.goal.value;
        app.dataset.quizPage = key;
        app.classList.toggle("work-path-quiz", active);
        const note = app.querySelector(".quiz-resume"), actions = form.querySelector(".route-form-actions");
        const c = copy[lang] || copy.ru;
        form.querySelector('.quiz-trail > summary').textContent = c.answers;
        let percent = app.querySelector(".work-progress-percent");
        if (!percent) { percent = node("span", "", "work-progress-percent"); percent.setAttribute("aria-hidden", "true"); app.querySelector(".route-progress-wrap").append(percent); }
        percent.textContent = `${Math.round((index + 1) / total * 100)}%`;
        if (note && note.parentElement !== actions) actions.prepend(note);
        // A separate sibling summary never reparents or edits React-owned choices.
        let selection = form.querySelector(".quiz-choice-summary");
        if (!selection) { selection = node("section", "", "quiz-choice-summary"); form.querySelector(".quiz-trail").before(selection); }
        const field = form.elements[key], options = form.querySelector(`[data-quiz-options="${key}"]`);
        selection.hidden = active || !options || field?.tagName !== "SELECT" || !field.value;
        if (!selection.hidden) {
            const caption = node("strong", c.choice, "work-choice-caption"), detail = node("div", "", "work-choice-detail"), edit = node("button", "", "work-choice-edit");
            const kind = key === "studyTarget" || key === "education" ? "baito" : key === "experience" ? "company" : "spark";
            caption.prepend(icon("spark"));
            detail.append(icon(kind), node("strong", field.selectedOptions[0].textContent), node("small", form.querySelector('[data-route-step]:not([hidden]) h2').textContent));
            edit.type = "button"; edit.append(icon("edit", "work-edit-icon"), document.createTextNode(c.edit));
            edit.addEventListener("click", () => {
                const target = options.querySelector('[aria-pressed="true"]') || options.querySelector("button");
                target?.focus({preventScroll:true}); target?.scrollIntoView({block:"center",behavior:"auto"});
            });
            selection.replaceChildren(caption, detail, edit);
        }
        if (!active) return;
        const group = form.querySelector('[data-quiz-options="workTarget"]');
        if (!group) return;
        const selected = form.elements.workTarget.value, old = previous.get(group);
        const paths = root.JSGWorkExplorer.paths, path = paths[selected], tr = values => values[lang === "en" ? 1 : lang === "jp" ? 2 : 0];
        const help = group.querySelector('.work-undecided > button');
        if (!help.querySelector(".work-path-icon")) {
            const text = node("span", "", "work-help-copy"); text.append(node("strong", root.JSGWorkExplorer.label("unknown", lang)), node("small", c.help));
            help.replaceChildren(icon("spark"), text);
        }
        for (const card of group.querySelectorAll(".work-explorer-paths > details")) {
            const summary = card.querySelector(":scope > summary");
            if (!summary.querySelector(".work-path-icon")) summary.append(icon(card.dataset.workOption));
            [...card.querySelectorAll(".work-explanation")].forEach((block, i) => {
                if (!block.querySelector(".work-detail-icon")) block.prepend(icon(["audience", "example", "start", "caution"][i], "work-detail-icon"));
            });
            // Expand a newly chosen route, but do not reopen a card the user closed.
            if (!old || old.value !== selected) card.open = card.dataset.workOption === selected;
        }
        const current = group.querySelector("[data-work-selection]");
        if (path) current.replaceChildren(node("span", `${root.JSGWorkExplorer.label("selected", lang)}:`), node("strong", tr(path.title)));
        let choice = group.querySelector(".work-choice-summary");
        if (!choice) { choice = node("section", "", "work-choice-summary"); group.append(choice); }
        const title = node("strong", c.choice, "work-choice-caption"), detail = node("div", "", "work-choice-detail"), change = node("button", "", "work-choice-edit");
        title.prepend(icon("spark"));
        detail.append(icon(selected), node("strong", path ? tr(path.title) : root.JSGWorkExplorer.label("unknown", lang)), node("small", path ? tr(path.short) : c.help));
        change.type = "button"; change.append(icon("edit", "work-edit-icon"), document.createTextNode(c.edit));
        change.addEventListener("click", () => {
            const card = [...group.querySelectorAll(".work-explorer-paths > details")].find(item => item.dataset.workOption === form.elements.workTarget.value);
            const target = card?.querySelector(":scope > summary") || help;
            if (card) { for (const other of group.querySelectorAll(".work-explorer-paths > details")) other.open = other === card; }
            target.focus({ preventScroll: true }); target.scrollIntoView({ block: "center", behavior: "auto" });
        });
        choice.replaceChildren(title, detail, change);
        // Keep the glossary available inside the requirements, without a second outer accordion.
        const glossary = group.querySelector(".work-glossary"), requirements = group.querySelector(`[data-work-option="${path ? selected : "company"}"] .work-mini-requirements`);
        if (glossary && requirements) requirements.append(glossary);
        previous.set(group, { value: selected });
    }
    root.JSGWorkQuizDesign = Object.freeze({ update });
})(globalThis);

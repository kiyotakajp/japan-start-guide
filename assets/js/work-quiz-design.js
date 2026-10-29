/* Layout outside React roots only; WorkPathPicker owns the work-path question. */
(function (root) {
    "use strict";
    function update(form, key, lang, index, total) {
        const app = form.closest(".route-app"), active = key === "workTarget";
        app.classList.toggle("work-path-quiz", active);
        const note = app.querySelector(".quiz-resume"), actions = form.querySelector(".route-form-actions");
        if (!active) { if (note && form.contains(note)) form.after(note); return; }
        let percent = app.querySelector(".work-progress-percent");
        if (!percent) {
            percent = document.createElement("span"); percent.className = "work-progress-percent";
            percent.setAttribute("aria-hidden", "true"); app.querySelector(".route-progress-wrap").append(percent);
        }
        percent.textContent = `${Math.round((index + 1) / total * 100)}%`;
        if (note) actions.prepend(note);
    }
    root.JSGWorkQuizDesign = Object.freeze({ update });
})(globalThis);

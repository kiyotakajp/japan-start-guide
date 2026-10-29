/* Layout outside React roots only; WorkPathPicker owns the work-path question. */
(function (root) {
    "use strict";
    function update(form, key) {
        const app = form.closest(".route-app"), active = key === "workTarget";
        app.classList.toggle("work-path-quiz", active);
        const note = app.querySelector(".quiz-resume"), actions = form.querySelector(".route-form-actions");
        if (!active) { if (note && form.contains(note)) form.after(note); return; }
        if (note) actions.prepend(note);
    }
    root.JSGWorkQuizDesign = Object.freeze({ update });
})(globalThis);

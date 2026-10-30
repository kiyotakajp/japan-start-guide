/* Compatibility entry; typed React composition lives in frontend/route/quiz-adapter.ts. */
(function (root) {
    "use strict";
    const api = root.JSGRouteLanguages;
    root.JSGRouteQuiz = Object.freeze({
        mount: api.mountRouteQuiz,
        copy: api.quizCopy,
        selectedSchool: api.selectedQuizSchool,
        selectedInstitution: api.selectedQuizInstitution
    });
})(globalThis);

(function (root) {
    "use strict";
    // Compatibility only: the typed controller and React own the tariff UI.
    root.JSGSchoolFeesUI = Object.freeze({
        mount(...args) { return root.JSGRouteLanguages.mountStudyFees(...args); },
        schoolLabel(...args) { return root.JSGRouteLanguages.schoolFeeLabel(...args); }
    });
})(globalThis);

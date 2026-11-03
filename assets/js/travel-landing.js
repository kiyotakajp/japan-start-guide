/* Compatibility mount only. Native mode/map coordination stays authoritative. */
(function () {
    "use strict";
    const root = document.querySelector(".travel-page .tl-landing");
    if (!root || !window.appI18n || typeof window.activateTravelMode !== "function") return;
    window.JSGTravelLandingView.mount(root, {
        language: () => window.appI18n.getLanguage(),
        translate: key => window.appI18n.t(key),
        activate: (mode, options) => window.activateTravelMode(mode, options)
    });
})();

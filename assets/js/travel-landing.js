/* Idempotent compatibility entry. Travel bootstrap already supplied typed effect ports. */
(function () {
    "use strict";
    const root = document.querySelector(".travel-page .tl-landing");
    if (root) window.JSGTravelLandingView.mount(root)?.completeBootstrap();
})();

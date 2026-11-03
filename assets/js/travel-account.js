/* Compatibility entry. The typed React view owns the complete explicit-save flow. */
(function () {
    "use strict";
    const root = document.getElementById("tripBudgetCalculator"), account = window.JapanStartAccount;
    if (!root || !account || !window.JSGTravelCalculator || !window.JSGTripPlan || !window.JSGTripBudget) return;
    window.JSGTravelAccountView.mount(root, {
        account, models: window.JSGTripBudget,
        snapshot: () => window.JSGTravelCalculator.snapshot(),
        tasks: language => window.JSGTripPlan.tasks(language),
        language: () => window.appI18n?.getLanguage() || "ru"
    });
})();

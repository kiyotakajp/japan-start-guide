/* Compatibility entry only. React owns presentation; JSGTripBudget owns yen totals. */
(function () {
    "use strict";
    const root = document.getElementById("tripBudgetCalculator"), api = window.JSGVisitorTools;
    if (root && api) window.JSGTravelView.mountBudgetCurrency(root, api, () => window.appI18n?.getLanguage() || "ru");
})();

/* Typed trip budget compatibility entry; retain the original captured rates object. */
(function(root){
    const rates=root.JSGTripRates;
    const {tripCities:cities,tripDay:day,tripDateRange:dateRange,tripSeason:season}=root.JSGPlanningModels;
    function suggestedTransport(routeId){return root.JSGPlanningModels.suggestedTripTransport(routeId,root);}
    function normalize(input={},answers={}){return root.JSGPlanningModels.normalizeTripBudget(input,answers,rates,root);}
    function calculate(input,answers={}){return root.JSGPlanningModels.calculateTripBudget(input,answers,rates,root);}
    root.JSGTripBudget=Object.freeze({normalize,calculate,day,dateRange,season,cities,suggestedTransport});
})(window);

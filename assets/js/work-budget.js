/* Typed work budget compatibility entry; no duplicate calculator. */
(function(root){
    const housingKeys=root.JSGPlanningModels.workHousingKeys;
    function normalize(input={},answers={}){return root.JSGPlanningModels.normalizeWorkBudget(input,answers,root);}
    function calculate(input,answers={}){return root.JSGPlanningModels.calculateWorkBudget(input,answers,root);}
    root.JSGWorkBudget=Object.freeze({normalize,calculate,housingKeys});
})(globalThis);

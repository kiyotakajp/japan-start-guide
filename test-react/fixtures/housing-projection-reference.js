// Frozen pre-migration cross-stage projection; test-only, not application code.
(function(root, {duration, stage}) {
    function project(answers) {
        const original = answers.studyPlan, first = {...original, budgetOptions:{...original.budgetOptions}};
        const settings = answers.journeyPlan || {}, stages = [];
        const schools = root.JSGStudyPlan.schools(root.JSGGuideCatalog);
        const institution = schools.find(item=>item.id===first.school);
        const fixed=duration(institution);if(fixed&&first.months!==fixed){first.months=fixed;first.tuition=null;first.feeMode="";first.feeOption="";}
        const firstHome = stage({key:"first",city:first.city,type:settings.first?.housing||first.housing,months:first.months,start:first.start,school:institution});
        stages.push(firstHome);
        const apply = (target, housing) => {
            target.rent = housing.rent+housing.management;
            // The old all-in living allowance includes utilities; replace its utility part,
            // never add the entire housing allowance on top of that same money.
            const parts = target.budgetOptions?.livingParts;
            if (parts) target.budgetOptions = {...target.budgetOptions,livingParts:{...parts,utilities:housing.utilities}};
            else target.living = Math.max(0,(root.JSGHousingData.money(target.living)??64000)-8000)+housing.utilities;
        };
        apply(first,firstHome); first.setup=firstHome.setup+firstHome.renewal; first.residenceCity="";
        let previous=firstHome;
        if(root.JSGStudyContinuation.eligible(first)&&original.continuation?.enabled){
            first.continuation={...root.JSGStudyContinuation.normalize(original.continuation,first)};
            const next=first.continuation;
            // Old transition amounts may already contain a move. Retain the original answer,
            // but do not count it with the automatic move until its new scope is confirmed.
            if(next.transitionScope!=="exams")next.transition=null;
            if(next.school){
                const second=stage({key:"second",city:next.city,type:settings.second?.housing||"dorm",months:next.months,start:next.start,school:schools.find(item=>item.id===next.school),previousCity:previous.city});
                stages.push(second);apply(next,second);previous=second;
            }
        }
        if(answers.careerPlan?.enabled){
            const city=root.JSGHousingData.cityKey(answers.careerPlan.city);
            if(city){
                const months=[1,3,6,12,24].includes(Number(settings.work?.months))?Number(settings.work.months):3;
                stages.push(stage({key:"work",city,type:settings.work?.housing||"apartment",months,start:original.continuation?.enabled&&previous.key==="first"?"":previous.end,previousCity:previous.city}));
            }
        }
        return {first,stages};
    }
    return project;
})

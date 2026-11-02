// Frozen pre-migration journey normalization/calculation; test-only.
(function(root){
    const number=value=>["number","string"].includes(typeof value)&&String(value).trim()!==""&&Number.isSafeInteger(Number(value))&&Number(value)>=0&&Number(value)<=100000000?Number(value):null;
    const month=value=>typeof value==="string"&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
    const index=value=>Number(value.slice(0,4))*12+Number(value.slice(5))-1;
    const addMonths=(value,n)=>{if(!month(value))return null;const i=index(value)+n,result=`${Math.floor(i/12)}-${String(i%12+1).padStart(2,"0")}`;return month(result)?result:null;};
    const cities=()=>[...new Set([...root.JSGHousingData.cities,...root.JSGStudyPlan.schools(root.JSGGuideCatalog).flatMap(root.JSGStudyPlan.cities)])].sort();
    const city=value=>cities().find(item=>item.toLowerCase()===String(value||"").toLowerCase())||"";
    const types=["dorm","share","apartment","other"];
    function normalize(value){
        const home=(v,work=false)=>({city:city(v?.city),housing:types.includes(v?.housing)?v.housing:work?"apartment":"dorm",moving:number(v?.moving),setup:number(v?.setup),...(work?{start:month(v?.start)?v.start:"",months:[1,3,6,12,24].includes(Number(v?.months))?Number(v.months):3,rent:number(v?.rent),living:number(v?.living)}:{})});
        return {version:2,first:{housing:types.includes(value?.first?.housing)?value.first.housing:""},second:home(value?.second),work:home(value?.work,true)};
    }
    function calculate(answers){
        if(answers?.goal!=="study"||!answers.studyPlan?.confirmed)return null;
        const projected=root.JSGJourneyHousing?.project(answers);
        const first=projected?.first||answers.studyPlan,school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===first.school);
        const budget=school&&root.JSGRouteBudget.calculate(first,school),path=root.JSGStudyContinuation.calculate(first);
        if(!budget)return null;
        const state=normalize(answers.journeyPlan),career=root.JSGStudyCareer.normalize(answers.careerPlan),hasSecond=Boolean(path);
        const last=hasSecond?first.continuation:first,lastEnd=hasSecond?path.end:budget.end;
        const homes=projected?.stages||[],secondHousing=homes.find(h=>h.key==="second"),workHousing=homes.find(h=>h.key==="work");
        if(projected){
            state.second.city="";state.work.city="";state.work.start="";
            state.second.moving=secondHousing?.moving?.total??null;state.second.setup=secondHousing?secondHousing.setup+secondHousing.renewal:null;
            state.work.moving=workHousing?.moving?.total??null;state.work.setup=workHousing?workHousing.setup+workHousing.renewal:null;
            state.work.rent=workHousing?workHousing.rent+workHousing.management:null;state.work.living=workHousing?56000+workHousing.utilities:null;
        }
        const firstHome=projected?first.city:first.residenceCity||first.city,secondHome=projected?first.continuation?.city:state.second.city||first.continuation?.city;
        const workCity=city(career.city),workHome=projected?workCity:state.work.city||workCity;
        const missing=[],lines=[],transitions=[];
        let datesReady=Boolean(!hasSecond&&!career.enabled||budget.dateKnown&&(!path||path.status==="ready")),overlap=path?.status==="overlap";
        const add=(key,value,group,stage)=>{lines.push({key,low:value,high:value,group,stage});if(value===null)missing.push({key,stage});};
        if(hasSecond){
            add("moving",state.second.moving,"arrival","second");add("setup",state.second.setup,"arrival","second");
            transitions.push({from:firstHome,to:secondHome,start:first.continuation.start,moving:state.second.moving,setup:state.second.setup,stage:"second"});
        }
        let work=null;
        if(career.enabled){
            const start=state.work.start||lastEnd,end=addMonths(start,state.work.months);
            const gapMonths=month(start)&&month(lastEnd)?index(start)-index(lastEnd):null;
            overlap ||= gapMonths!==null&&gapMonths<0;
            datesReady &&= gapMonths!==null&&gapMonths>=0&&Boolean(end)&&Boolean(workCity);
            if(!workCity)missing.push({key:"location",stage:"work"});
            if(career.regions.field==="undecided")missing.push({key:"field",stage:"work"});
            add("rent",state.work.rent===null?null:state.work.rent*state.work.months,"rent","work");
            add("living",state.work.living===null?null:state.work.living*state.work.months,"living","work");
            add("moving",state.work.moving,"arrival","work");add("setup",state.work.setup,"arrival","work");
            const monthly=hasSecond?path.monthly:budget.monthly;
            const gap=gapMonths===0?0:gapMonths>0&&monthly!==null&&monthly!==undefined?monthly*gapMonths:null;
            if(gapMonths!==0)add("gap",gap,"gap","work");
            work={...state.work,start,end,gapMonths,gap,city:workCity,home:workHome};
            transitions.push({from:hasSecond?secondHome:firstHome,to:workHome,start,moving:state.work.moving,setup:state.work.setup,stage:"work"});
        }
        if(!datesReady)missing.push({key:overlap?"overlap":"dates"});
        const extraBase=lines.reduce((sum,line)=>sum+(line.high??0),0),reserve=Math.ceil(extraBase*Number(first.reserve)/100);
        const studyTotal=path?.status==="ready"?path.total:budget.total,studyLow=path?.status==="ready"?path.totalLow:budget.totalLow;
        const knownTotal=studyTotal+extraBase+reserve,knownLow=studyLow+extraBase+reserve;
        const complete=Boolean((path?path.status==="ready"&&path.complete:budget.complete)&&!missing.length);
        const fundingGap=complete&&number(first.funds)!==null?Math.max(0,knownTotal-number(first.funds)):null;
        return {version:2,state,budget,path,work,housing:homes,lines,transitions,missing,datesReady,overlap,complete,extraBase,reserve,knownTotal,knownLow,fundingGap,monthlySavings:fundingGap!==null&&budget.monthsLeft?Math.ceil(fundingGap/budget.monthsLeft):null,total:datesReady?knownTotal:null,totalLow:datesReady?knownLow:null,start:first.start,end:work?.end||lastEnd,months:month(first.start)&&month(work?.end||lastEnd)?index(work?.end||lastEnd)-index(first.start):null};
    }
    return {normalize,calculate,addMonths,number,month,index,city,types};
})

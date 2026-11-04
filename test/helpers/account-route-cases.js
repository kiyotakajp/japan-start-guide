import {addPersonalRoute} from './account-planner-fixture.js';

export const accountRouteKinds=['empty','study','study-partial','continuation','continuation-choose','continuation-overlap','career','stage-second','stage-work','expanded','tasks-missing','tasks-done','work','work-partial','work-undecided','trip','trip-invalid','trip-days-pending','move','move-school','work-school','multi-routes','requested-travel','untrusted-title'];
export const accountRouteOptions=kind=>({empty:true,fixedNow:'2026-11-04T12:00:00.000Z',url:'https://guide.example/account.html'+(kind==='requested-travel'?'?route=travel':'')+'#overview'});
export function configureAccountRouteFixture(ctx,kind,lang){
    const {w,document:d}=ctx,state=w.testAccount.state;
    let route;
    if(kind!=='empty'){
        route=addPersonalRoute(ctx);
        if(['continuation','continuation-choose','continuation-overlap','stage-second','stage-work'].includes(kind)){
            Object.assign(route.metadata.answers.studyPlan,{confirmed:true,continuation:{enabled:true,type:'college',school:kind==='continuation-choose'?'':'college-2',city:'Osaka',months:24,start:kind==='continuation-overlap'?'2028-07':'2029-04',fullTuition:2300000,laterAnnual:1150000,rent:41000,living:64000,transition:50000,transitionScope:'exams'}});
        }
        if(['career','stage-work'].includes(kind))route.metadata.answers.careerPlan={enabled:true,workTarget:'ssw',workSector:'accommodation',city:'osaka'};
        if(kind==='study-partial')route.metadata.answers.studyPlan.flight=null;
        if(kind==='tasks-missing')state.checklistItems=state.checklistItems.filter(task=>task.itemKey.endsWith(':1'));
        if(kind==='tasks-done')state.checklistItems.forEach(task=>task.completed=true);
        if(kind.startsWith('work')&&!kind.endsWith('school')){
            const workPlan=w.JSGWorkBudget.normalize({city:'Kyoto',start:'2027-04',flight:kind==='work-partial'?null:100000,documents:50000,insurance:20000});
            Object.assign(route,{id:'saved-work',itemKey:'personal:work',title:'Работа · Киото',metadata:{goal:'work',planKey:'work',answers:{goal:'work',city:'tokyo',workTarget:kind==='work-undecided'?'undecided':'ssw',workSector:'hotel',japanese:'n3',workPlan},workBudget:{total:1,complete:true}}});
            state.checklistItems=w.JSGWorkPlan.tasks(route.metadata.answers,'ru').map((task,index)=>({...task,id:'work-task-'+index}));
        }
        if(['move','move-school','work-school','untrusted-title'].includes(kind)){
            const goal=kind==='work-school'?'work':'move';route.itemKey='personal:'+goal;route.metadata.goal=goal;route.metadata.answers.goal=goal;
            route.metadata.answers.city='Osaka';route.metadata.answers.targetDate='2027-06';route.metadata.answers.budget=1200000;
            if(kind.endsWith('school'))route.metadata.answers.languagePath='school';else delete route.metadata.answers.studyPlan;
            if(kind==='untrusted-title')route.title='<img src=x onerror=alert(1)> — synthetic title';
        }
        if(['trip','trip-invalid','trip-days-pending','multi-routes','requested-travel'].includes(kind)){
            const trip={id:'saved-trip',itemType:'route',itemKey:'personal:travel',title:'Поездка',metadata:{goal:'travel',planKey:'travelCulture',tripBudget:{total:1,complete:true},answers:{goal:'travel',city:'tokyo',tripDays:3,budget:999,tripPlan:{version:1,city:'kyoto',routeId:'culture-kyoto-nara',days:kind==='trip-days-pending'?null:7,month:'2027-04',start:kind==='trip-invalid'?'bad':kind==='trip-days-pending'?'':'2027-04-05',end:kind==='trip-days-pending'?'':'2027-04-11',travelers:2,country:'russia',origin:'moscow',arrival:'osaka',housing:'hostel',style:'standard',transport:'regional',reserve:30000,extra:0,funds:300000}}}};
            if(['multi-routes','requested-travel'].includes(kind))state.savedItems.push(trip);else state.savedItems=[trip];
            state.checklistItems.push(...w.JSGTripPlan.tasks('ru').map((task,index)=>({...task,id:'trip-task-'+index})));
        }
    }
    w.testAccount.changeLanguage(lang);w.testAccount.renderAccount();
    const host=d.getElementById('accountRoute');
    if(kind==='expanded')for(const details of host.querySelectorAll('details'))details.open=true;
    if(kind==='stage-second')host.querySelector('[data-route-focus="stage-1"]').click();
    if(kind==='stage-work')host.querySelector('[data-route-focus="stage-2"]').click();
    return route;
}
export function accountRouteSemantic(node){
    if(node.nodeType===3)return node.textContent;if(node.nodeType!==1)return null;
    const attrs=Array.from(node.attributes).filter(a=>!['selected','checked','value'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
    return[node.localName,attrs,...(['INPUT','TEXTAREA','SELECT','PROGRESS'].includes(node.tagName)?[{value:node.value,disabled:node.disabled??false,required:node.required??false}]:[]),...Array.from(node.childNodes,accountRouteSemantic)];
}

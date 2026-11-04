import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import vm from "node:vm";
import {JSDOM} from "jsdom";

const files=["guide-catalog","institution-data","college-data","school-profiles","study-plan","campus-access","school-neighborhood-model"];
const sources=await Promise.all(files.map(name=>readFile(new URL(`../assets/js/${name}.js`,import.meta.url),"utf8")));
const ui=await readFile(new URL("../assets/js/account-neighborhood.js",import.meta.url),"utf8");
// The production entry borrows the page's one shared React runtime. The isolated
// UI fixture loads those same prerequisites; every original test body stays intact.
const accountRuntime=(await Promise.all(['arrival-model','account-arrival'].map(name=>readFile(new URL(`../assets/js/${name}.js`,import.meta.url),'utf8')))).join('\n;\n');
function modelFixture() {
    const w={URL,URLSearchParams};w.window=w;vm.createContext(w);sources.forEach(source=>vm.runInContext(source,w));
    const schools=w.JSGStudyPlan.schools(w.JSGGuideCatalog);
    return {w,m:w.JSGSchoolNeighborhood,schools,stages:route=>w.JSGSchoolNeighborhood.stages(route,w.JSGGuideCatalog,schools)};
}
function route(school="language-0",city="Osaka",id="route-1",goal="study") {
    return {id,itemType:"route",itemKey:`personal:${goal}`,title:"Saved route",metadata:{goal,answers:{languagePath:goal === "study" ? undefined : "school",studyPlan:{school,city,months:12,start:"2028-04"}}}};
}

test("campus directory matches catalogue identities and cities; every factual address/station has a dated official source",()=>{
    const {w,m,schools}=modelFixture();const ids=new Set();
    assert.equal(w.JSGCampusAccess.length,8);assert.equal(w.JSGCampusAccess.flatMap(item=>item.campuses).length,23);
    for(const entry of w.JSGCampusAccess) {
        const school=schools.find(item=>item.id === entry.schoolId);assert.equal(school.name,entry.schoolName);
        assert.ok(Object.isFrozen(entry.campuses));
        for(const campus of entry.campuses) {
            assert.ok(!ids.has(campus.id));ids.add(campus.id);
            assert.ok(w.JSGGuideCatalog.schoolCities(school).includes(campus.city));assert.equal(m.address(campus.address),campus.address);
            assert.equal(campus.checked,"2026-10-26");assert.match(campus.source,/^https:\/\/(?:www\.)?(?:isi-education\.com|kyotominsai\.co\.jp|kcg\.ac\.jp|hal\.ac\.jp|oca\.ac\.jp|iup\.kyoto-u\.ac\.jp)\//);
            assert.ok(Object.isFrozen(campus));assert.ok(Object.isFrozen(campus.stations));
            for(const station of campus.stations) {assert.ok(m.search(station.query));assert.ok(station.minutes > 0);assert.ok(m.https(station.source));}
        }
    }
    const nagano=w.JSGCampusAccess[0].campuses.find(item=>item.city === "Nagano");assert.match(nagano.address,/Ueda-shi/);assert.match(nagano.name,/Ueda/);
});

test("study stages inherit only valid saved choices and never mutate the route",()=>{
    const {stages}=modelFixture(),r=route();
    r.metadata.answers.studyPlan.continuation={enabled:true,type:"college",school:"college-0",city:"Kyoto"};
    const before=JSON.stringify(r),result=stages(r);
    assert.equal(result.length,2);assert.equal(result[0].city,"Osaka");assert.equal(result[1].city,"Kyoto");assert.equal(result[1].campuses.length,3);
    assert.equal(result[1].key,"next");assert.equal(JSON.stringify(r),before);
    r.metadata.answers.studyPlan.continuation.enabled=false;assert.equal(stages(r).length,1);
    r.metadata.answers.studyPlan.continuation.enabled=true;r.metadata.answers.studyPlan.continuation.type="university";assert.equal(stages(r).length,1);
    r.metadata.answers.studyPlan.continuation.school="university-0";assert.equal(stages(r).length,2);
});

test("invalid, travel and non-school work routes cannot manufacture a campus; valid unknown campuses remain manual",()=>{
    const {stages}=modelFixture();
    for(const value of [null,{},route("missing"),route("language-0","Kyiv"),route("language-0","Tokyo","route-1","travel")]) assert.equal(stages(value).length,0);
    const work=route("language-0","Tokyo","route-2","work");assert.equal(stages(work).length,1);work.metadata.answers.languagePath="direct";assert.equal(stages(work).length,0);
    const move=route("language-0","Tokyo","route-2","move");assert.equal(stages(move).length,1);
    const forged=route();forged.itemKey="personal:travel";assert.equal(stages(forged).length,0);
    const manual=stages(route("language-3","Tokyo"));assert.equal(manual.length,1);assert.equal(manual[0].campuses.length,0);assert.ok(manual[0].official);
});

test("catalogue index reuse cannot reuse a different school's verified addresses; metadata cannot inject a link",()=>{
    const {w,m,schools}=modelFixture();
    const r=route();r.metadata.answers.studyPlan.name="<img src=x onerror=alert(1)>";r.metadata.answers.studyPlan.url="javascript:alert(1)";
    const first=m.stages(r,w.JSGGuideCatalog,schools)[0];assert.doesNotMatch(first.name,/img/);assert.match(first.official,/^https:/);
    const changed=schools.map(s=>s.id === "language-0" ? {...s,name:"Another school"} : s);
    assert.equal(m.stages(r,w.JSGGuideCatalog,changed)[0].campuses.length,0);
});

test("map URLs are fixed-origin, encoded, keyless and contain only explicitly supplied locations",()=>{
    const {m}=modelFixture();
    const address="大阪市中央区南船場3-5-8 日本 &mode=evil #test";
    const search=new URL(m.search(address,"supermarket"));assert.equal(search.origin,"https://www.google.com");assert.equal(search.pathname,"/maps/search/");
    assert.equal(search.searchParams.get("api"),"1");assert.equal(search.searchParams.get("query"),`supermarkets near ${address}`);assert.equal(search.searchParams.has("mode"),false);assert.equal(search.hash,"");
    const directions=new URL(m.directions("心斎橋駅 大阪 日本",address,"walking"));assert.equal(directions.searchParams.get("origin"),"心斎橋駅 大阪 日本");assert.equal(directions.searchParams.get("destination"),address);
    assert.deepEqual([...directions.searchParams.keys()].sort(),["api","destination","origin","travelmode"]);assert.equal(directions.searchParams.get("travelmode"),"walking");
    for(const mode of ["transit","walking","bicycling"]) assert.ok(m.directions("Osaka Station, Japan",address,mode));
});

test("invalid inputs, URL injections, unsupported modes and overlong encoded URLs fail closed",()=>{
    const {m}=modelFixture();
    for(const address of [null,{},12,"Tokyo","", " ","x".repeat(401),"https://evil.test/address","ftp://example.test","mailto:person@example.test","javascript:alert(1)","<img onerror=x>","Kyoto\nJapan","Osaka\u0000Japan","Osaka\u202eJapan"]) {assert.equal(m.address(address),"");assert.equal(m.search(address),null);}
    assert.equal(m.search("Osaka Station, Japan","__proto__"),null);assert.equal(m.directions("Osaka Station, Japan","Kyoto Station, Japan","driving"),null);
    assert.equal(m.search("あ".repeat(400)),null);assert.equal(m.directions("あ".repeat(170),"い".repeat(170)),null);
    for(const url of ["javascript:alert(1)","http://example.com","https://user:pass@example.com/","//evil.test",null]) assert.equal(m.https(url),null);
});

function uiFixture(t,r=route()) {
    const dom=new JSDOM('<main id="schoolNeighborhood"></main>',{url:"https://guide.example/account.html#neighborhood",runScripts:"outside-only"});
    t.after(()=>dom.window.close());const w=dom.window;
    w.eval(`const translations={ru:{},en:{},jp:{}};let currentLanguage="ru";const accountState={user:{id:"user-one"},savedItems:[]};let selectedKey="personal:study";\n${sources.join("\n;\n")}\n;
        window.JSGAccountRoute={currentBudget:()=>({route:accountState.savedItems.find(r=>r.itemKey===selectedKey)||accountState.savedItems[0]}),displayTitle:r=>r.title,selectRoute:key=>{selectedKey=key;JSGAccountNeighborhood.render();}};
        function setPlannerView(){JSGAccountNeighborhood.render();}\n${accountRuntime}\n;${ui}\nwindow.fixture={state:accountState,lang:value=>{currentLanguage=value;JSGAccountNeighborhood.render();}};`);
    w.fixture.state.savedItems=[structuredClone(r)];
    const navigation=[],confirmations=[],writes=[];let consent=false;
    w.confirm=message=>{confirmations.push(message);return consent;};
    w.document.addEventListener("click",event=>{const a=event.target.closest("a");if(a){event.preventDefault();navigation.push({href:a.href,target:a.target,rel:a.rel});}});
    w.fetch=(...args)=>{writes.push(args);throw new Error("No network expected");};
    for(const storage of [w.localStorage,w.sessionStorage]) Object.defineProperty(storage,"setItem",{value:()=>{throw new Error("No storage expected");}});
    w.JSGAccountNeighborhood.render();
    const $=key=>w.document.querySelector(`[data-neighborhood-focus="${key}"]`);
    const change=(key,value)=>{const control=$(key);control.value=value;control.dispatchEvent(new w.Event(control.tagName === "SELECT" ? "change" : "input",{bubbles:true}));};
    return {w,$,change,navigation,confirmations,writes,consent:value=>{consent=value;},host:w.document.getElementById("schoolNeighborhood")};
}

test("multiple campuses require an explicit choice; station and place links are never created before consent",t=>{
    const f=uiFixture(t,route("language-0","Tokyo"));
    assert.equal(f.$("campus").value,"");assert.equal(f.$("campus-map").disabled,true);assert.equal(f.$("nearby-atm").disabled,true);
    assert.equal(f.host.querySelectorAll('a[href*="google.com"]').length,0);
    f.change("campus","isi-shinjuku-main");assert.equal(f.$("campus-map").disabled,false);assert.match(f.host.textContent,/Nishi-Shinjuku/);
    f.$("nearby-atm").click();assert.equal(f.navigation.length,0);assert.equal(f.confirmations.length,1);assert.match(f.host.textContent,/отменено/);
    f.consent(true);f.$("nearby-atm").click();assert.equal(f.navigation.length,1);assert.equal(new URL(f.navigation[0].href).searchParams.get("query"),"ATMs near 8-15-1 Nishi-Shinjuku, Shinjuku-ku, Tokyo 160-0023, Japan");assert.equal(f.navigation[0].rel,"noopener noreferrer");assert.equal(f.navigation[0].target,"_blank");
    assert.equal(f.host.querySelectorAll('a[href*="google.com"]').length,0);assert.equal(f.writes.length,0);
});

test("home and campus imports require a click, manual overrides remove verification and stations, clear preserves saved data",t=>{
    const r=route();r.arrivalState={schoolAddress:"Confirmed campus address, Osaka, Japan",accommodationAddress:"Private housing address, Osaka, Japan"};
    const f=uiFixture(t,r);assert.equal(f.$("origin").value,"");assert.equal(f.$("address"),null);assert.doesNotMatch(f.host.textContent,/Private housing/);
    f.$("import-school").click();assert.equal(f.$("campus").value,"manual");assert.equal(f.$("address").value,r.arrivalState.schoolAddress);assert.doesNotMatch(f.host.textContent,/Сверено с источником|≈ 2 мин/);
    f.$("import-housing").click();assert.equal(f.$("origin").value,r.arrivalState.accommodationAddress);
    f.change("mode","walking");f.$("directions").click();assert.equal(f.navigation.length,0);assert.match(f.confirmations[0],/Private housing address/);assert.match(f.confirmations[0],/Confirmed campus address/);
    f.consent(true);f.$("directions").click();const url=new URL(f.navigation[0].href);assert.equal(url.searchParams.get("travelmode"),"walking");assert.equal(url.searchParams.get("origin"),r.arrivalState.accommodationAddress);
    f.$("clear").click();assert.equal(f.$("origin").value,"");assert.equal(f.$("campus").value,"isi-osaka");assert.equal(f.w.fixture.state.savedItems[0].arrivalState.accommodationAddress,r.arrivalState.accommodationAddress);
    assert.equal(f.writes.length,0);
});

test("stage, city, route and owner switches isolate or forget drafts without changing saved choices",t=>{
    const r=route();r.metadata.answers.studyPlan.continuation={enabled:true,type:"college",school:"college-0",city:"Kyoto"};
    const f=uiFixture(t,r);const before=JSON.stringify(f.w.fixture.state.savedItems);
    f.change("origin","First stage home, Osaka, Japan");f.change("stage","next:college-0:Kyoto");assert.equal(f.$("origin").value,"");assert.equal(f.$("campus").value,"");assert.equal(f.$("import-school"),null);
    f.change("campus","kcg-ekimae");f.change("origin","Second stage home, Kyoto, Japan");f.change("stage","first:language-0:Osaka");assert.equal(f.$("origin").value,"First stage home, Osaka, Japan");
    assert.equal(JSON.stringify(f.w.fixture.state.savedItems),before);
    f.w.fixture.state.savedItems.push(route("language-0","Osaka","route-2","move"));f.w.JSGAccountNeighborhood.render();f.change("route","route-2");assert.equal(f.$("origin").value,"");f.change("route","route-1");assert.equal(f.$("origin").value,"First stage home, Osaka, Japan");
    f.w.fixture.state.savedItems[0].metadata.answers.studyPlan.city="Kyoto";f.w.JSGAccountNeighborhood.render();assert.equal(f.$("origin").value,"");
    f.w.fixture.state.savedItems[0].metadata.answers.studyPlan.city="Osaka";f.w.JSGAccountNeighborhood.render();assert.equal(f.$("origin").value,"");
    f.change("origin","Private address, Osaka, Japan");f.w.fixture.state.user={id:"other-user"};f.w.JSGAccountNeighborhood.render();assert.equal(f.$("origin").value,"");
    f.change("origin","Another address, Osaka, Japan");f.w.fixture.state.user=null;f.w.JSGAccountNeighborhood.render();assert.equal(f.host.textContent,"");
});

test("unknown campus has a manual fallback, hostile text stays text, invalid addresses cannot open maps",t=>{
    const f=uiFixture(t,route("language-3","Tokyo"));assert.equal(f.$("campus").value,"manual");assert.match(f.host.textContent,/пока нет/);
    f.change("address","<img src=x onerror=alert(1)>");assert.equal(f.host.querySelector("img"),null);assert.equal(f.$("campus-map").disabled,true);
    f.change("address","Confirmed campus, Tokyo, Japan");f.change("origin","javascript:alert(1)");assert.equal(f.$("directions").disabled,true);
    f.change("origin","Tokyo Station, Tokyo, Japan");assert.equal(f.$("directions").disabled,false);assert.equal(f.writes.length,0);
    f.w.fixture.state.savedItems=[];f.w.JSGAccountNeighborhood.render();assert.equal(f.$("directions"),null);assert.ok(f.host.querySelector('a[href="personal-route.html"]'));
});

test("translations preserve drafts and focus without leaking Russian interface copy into English or Japanese",t=>{
    const f=uiFixture(t);f.change("origin","Shinsaibashi Station, Osaka, Japan");f.$("origin").focus();
    for(const lang of ["en","jp","ru"]) {
        f.w.fixture.lang(lang);assert.equal(f.$("origin").value,"Shinsaibashi Station, Osaka, Japan");assert.equal(f.w.document.activeElement,f.$("origin"));
        if(lang !== "ru") assert.doesNotMatch(f.host.textContent,/[А-Яа-яЁё]/);
    }
    assert.equal(f.writes.length,0);
});

test("detached controls cannot send an earlier owner or stage address, including a session change at confirmation",t=>{
    const f=uiFixture(t);f.change("origin","Private home, Osaka, Japan");const old=f.$("directions");
    f.w.fixture.state.user={id:"new-owner"};f.w.JSGAccountNeighborhood.render();f.consent(true);old.click();assert.equal(f.navigation.length,0);assert.equal(f.confirmations.length,0);
    f.change("origin","Another home, Osaka, Japan");f.w.confirm=()=>{f.w.fixture.state.user=null;return true;};f.$("directions").click();assert.equal(f.navigation.length,0);
});

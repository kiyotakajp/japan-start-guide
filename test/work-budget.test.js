import test from "node:test";
import assert from "node:assert/strict";
import {readStudyFixtureFile as readFile} from './helpers/study-budget-source.js';
import {JSDOM} from "jsdom";
const dom = new JSDOM("<!doctype html>",{runScripts:"outside-only"});
for(const name of ["housing-data","work-budget"])dom.window.eval(await readFile(new URL(`../assets/js/${name}.js`,import.meta.url),"utf8"));
const api=dom.window.JSGWorkBudget;
test("work estimate inherits city and funds; missing costs stay unknown",()=>{
    const state=api.normalize(undefined,{city:"kyoto",targetDate:"2027-04",budget:1000000});
    const estimate=api.calculate(state);
    assert.equal(state.city,"Kyoto");assert.equal(state.months,3);assert.equal(state.start,"2027-04");assert.equal(state.funds,1000000);
    assert.equal(estimate.complete,false);assert.deepEqual(Array.from(estimate.missing),["insurance","flight","documents"]);assert.equal(estimate.gap,null);
    assert.ok(estimate.total>estimate.totalLow);assert.equal(estimate.lines.find(x=>x.key==="rent").high,68800*3);
    const complete=api.calculate({...state,insurance:20000,flight:100000,documents:50000});
    assert.equal(complete.complete,true);assert.equal(complete.total,complete.lines.reduce((s,x)=>s+x.high,0));
    assert.equal(api.calculate({...state,insurance:0,flight:0,documents:0,salary:99999999}).total,api.calculate({...state,insurance:0,flight:0,documents:0}).total);
});
test("housing references change with city and never substitute dorms or unknown employer terms",()=>{
    const kyoto=api.calculate({city:"Kyoto"}),tokyo=api.calculate({city:"Tokyo"});assert.ok(tokyo.total>kyoto.total);
    for(const input of [{city:"Nagano"},{city:"Osaka",housing:"share"},{city:"Tokyo",housing:"employer"}]){
        const data=api.calculate(input);assert.equal(data.complete,false);assert.ok(data.missing.includes("rent"));assert.equal(data.sources.length,0);
    }
});
test("manual housing counts rent per month but deposit and moving fees only once; bad amounts stay unknown",()=>{
    const state={city:"Kyoto",months:2,housingMode:"manual",rent:60000,utilities:10000,management:5000,fees:80000,deposit:60000,living:40000,transport:5000,insurance:20000,flight:100000,documents:20000,reserve:50000};
    const result=api.calculate(state);assert.equal(result.total,2*(60000+10000+5000+40000+5000+20000)+80000+60000+100000+20000+50000);assert.equal(result.complete,true);
    for(const value of [-1,1.5,"",null,"oops",1e12])assert.equal(api.calculate({...state,flight:value}).complete,false);
    assert.equal(api.calculate(api.normalize({...state,months:13})).complete,false);
    assert.equal(api.calculate({...state,city:""}).complete,false);
});

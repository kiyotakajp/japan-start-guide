import test from "node:test";
import assert from "node:assert/strict";
import {readStudyFixtureFile as readFile} from './helpers/study-budget-source.js';
import {JSDOM} from "jsdom";
const sources = await Promise.all(["guide-catalog","route-matcher","trip-rates","trip-budget"].map(name=>readFile(new URL(`../assets/js/${name}.js`,import.meta.url),"utf8")));
const dom = new JSDOM("<!doctype html><p></p>",{runScripts:"outside-only"});
for(const source of sources)dom.window.eval(source);
const api=dom.window.JSGTripBudget;
const valid={city:"kyoto",routeId:"culture-kyoto-nara",month:"2027-04",days:7,start:"2027-04-05",end:"2027-04-11",travelers:1,country:"russia",origin:"moscow",arrival:"osaka",housing:"business",style:"standard",transport:"regional",reserve:30000,extra:0,funds:200000};

test("trip draft inherits month, city and duration without inventing dates, origin or family size",()=>{
    const state=api.normalize(undefined,{goal:"travel",city:"kyoto",targetDate:"2027-04",tripDays:12,budget:300000,companions:"family",travelStyle:"culture"});
    assert.equal(state.city,"kyoto");assert.equal(state.arrival,"osaka");assert.equal(state.month,"2027-04");assert.equal(state.start,"");assert.equal(state.end,"");assert.equal(state.days,12);
    assert.equal(state.country,"");assert.equal(state.origin,"");assert.equal(state.travelers,null);
    const result=api.calculate(state);assert.equal(result.total,null);assert.equal(result.complete,false);assert.ok(result.warnings.includes("peoplePending"));
    assert.equal(api.normalize(undefined,{...valid,goal:"travel",companions:"partner"}).travelers,2);
});

test("one trip total sums each category once and all group costs scale per traveler",()=>{
    const a=api.calculate(valid),b=api.calculate({...valid,travelers:3});
    assert.equal(a.days,7);assert.equal(a.nights,6);assert.equal(a.complete,true);
    assert.equal(a.total,a.lines.reduce((sum,row)=>sum+row.high,0));assert.equal(a.totalLow,a.lines.reduce((sum,row)=>sum+row.low,0));
    for(const row of a.lines) {const other=b.lines.find(x=>x.key===row.key);assert.ok(Math.abs(other.high-row.high*3)<=2,row.key);}
    assert.equal(b.funds,600000);assert.equal(b.gap,Math.max(0,b.total-600000));
    const custom=api.calculate({...valid,routeId:"custom"});assert.equal(custom.total,a.total); // Never add the route bundle again.
    assert.ok(a.warnings.includes("durationMismatch"));
});

test("blank flight or additional costs remain unknown, explicit zero and no-flight are distinct",()=>{
    const partial=api.calculate({...valid,country:"",origin:"",extra:null});
    assert.equal(partial.complete,false);assert.equal(partial.lines.find(x=>x.key==="flight").high,null);assert.equal(partial.gap,null);
    assert.ok(partial.missing.includes("other"));assert.ok(partial.total>0);
    const manual=api.calculate({...valid,flightMode:"manual",flight:123456});assert.equal(manual.lines[0].high,123456);
    const none=api.calculate({...valid,flightMode:"none",housing:"free"});assert.equal(none.lines[0].high,0);assert.equal(none.lines[1].high,0);assert.equal(none.complete,true);
});

test("dates determine all trip days and nights, including leap years, not catalogue duration",()=>{
    const one=api.calculate({...valid,start:"2028-02-29",end:"2028-02-29"});assert.equal(one.nights,0);assert.equal(one.lines.find(x=>x.key==="stay").high,0);
    const longer=api.calculate({...valid,end:"2027-04-18"});assert.equal(longer.days,14);assert.equal(longer.nights,13);assert.ok(longer.total>api.calculate(valid).total);
    for(const change of [{start:"2027-02-29"},{end:"2027-04-04"},{end:""},{end:"2028-01-01"},{start:"bad"},{days:999,start:"",end:""}]){const result=api.calculate({...valid,...change});assert.equal(result.total,null);assert.equal(result.complete,false);assert.ok(result.invalid.length);}
    assert.equal(api.day("2027-04-31"),null);
});

test("untrusted values cannot forge totals, prices, cities or a complete estimate",()=>{
    const result=api.calculate({...valid,total:1,complete:true,flightMode:"manual",flight:-100,travelers:500,city:"<script>"});
    assert.equal(result.total,null);assert.equal(result.complete,false);assert.equal(result.state.city,"");assert.equal(result.state.flight,null);
    assert.equal(api.calculate({...valid,total:1,totalLow:1}).total,api.calculate(valid).total);
});

test('missing duration is pending, not zero days or an invalid draft; exact dates can supply it', () => {
    const result = api.calculate({ ...valid, days: null, start: '', end: '' });
    assert.equal(result.days, null); assert.equal(result.total, null); assert.equal(result.complete, false);
    assert.equal(result.invalid.length, 0); assert.ok(result.warnings.includes('daysPending'));
    assert.equal(api.normalize({ days: null }, { tripDays: 7 }).days, null);
    assert.equal(api.calculate({ ...valid, days: null }).days, 7);
    assert.equal(api.calculate({ ...valid, days: null }).complete, true);
    const state = api.normalize(undefined, { goal: 'travel', city: 'kyoto', tripDays: null, tripDaysUnknown: true, travelStyle: 'any' });
    assert.equal(state.routeId, 'custom');
});

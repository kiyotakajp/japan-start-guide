import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createVisitorRates} from '../frontend/visitor/rates';
import type {VisitorRatePorts} from '../frontend/visitor/rates';
import {visitorCopy,visitorTerms,visitorCurrencies} from '../frontend/visitor/data';
import {parseVisitorYen,isVisitorCurrency,visitorPresentation} from '../frontend/visitor/model';
import type {VisitorModel} from '../frontend/visitor/model';

const payload=()=>({base:'JPY',stale:false,rates:{USD:{rate:0.006,date:'2026-11-04'},RUB:{rate:0.5,date:'2026-11-04'}}});
function fixture(){
  let now=0,changes=0,settle!:(reply:{ok:boolean;json:()=>Promise<unknown>})=>void;
  const requests:{url:string;options:Parameters<VisitorRatePorts['fetch']>[1]}[]=[],timers=new Map<number,()=>void>(),delays:number[]=[],cancelled:number[]=[];
  const rates=createVisitorRates({fetch:(url,options)=>{requests.push({url,options});return new Promise(resolve=>{settle=resolve;});},now:()=>now,
    controller:()=>new AbortController(),later:(work,ms)=>{delays.push(ms);timers.set(delays.length,work);return delays.length;},
    cancel:id=>{cancelled.push(id);timers.delete(id);},changed:()=>{changes++;}});
  return{rates,requests,timers,delays,cancelled,get changes(){return changes;},advance:(ms:number)=>{now+=ms;},
    reply:(data:unknown=payload(),ok=true)=>settle({ok,json:async()=>data}),deferJSON:()=>{let json!:(value:unknown)=>void;settle({ok:true,json:()=>new Promise(resolve=>{json=resolve;})});return()=>json(payload());}};
}
test('visitor copy, terms and currency ordering exactly preserve the original authored dictionary',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify({copy:visitorCopy,terms:visitorTerms})).digest('hex'),'790a98c5cf69ffeb18395d6ec24870a8db7d613fb07f86497c9d7a4d4ef24a88');
  assert.deepEqual(visitorCurrencies,['RUB','USD','EUR','KZT','UAH','GBP','CNY','KRW']);
  for(const code of ['JPY','__proto__',null,1,'usd'])assert.equal(isVisitorCurrency(code),false);
});
test('visitor parser requires bounded explicit yen, keeps zero/ranges and rejects foreign or ambiguous amounts',()=>{
  for(const [text,want] of [['0 ¥',[0]],['10,000 – 20,000 JPY',[10000,20000]],['≈ 1\u202f234 円',[1234]],['+100 иен',[100]]] as const)assert.deepEqual(parseVisitorYen(text),want);
  for(const bad of ['2000','20 USD','1.5 ¥','10万 円','5% ¥','20 — 10 ¥','1–2–3 円','1000000000001 円','-10 ¥',null])assert.equal(parseVisitorYen(bad as string),null);
});
test('visitor rates start synchronously and coalesce opening, retry and concurrent subscribers into one GET',async()=>{
  const f=fixture(),first=f.rates.request();assert.equal(f.requests.length,1);f.rates.open();assert.equal(f.rates.request(true),first);
  assert.deepEqual(Object.keys(f.requests[0]!.options).sort(),['credentials','signal']);assert.equal(f.requests[0]!.url,'/api/exchange-rates');assert.equal(f.requests[0]!.options.credentials,'same-origin');
  assert.deepEqual(f.delays,[12000]);assert.equal(f.rates.snapshot().loading,true);f.reply();await first;
  assert.equal(f.changes,2);assert.equal(f.rates.snapshot().failed,false);assert.deepEqual(f.cancelled,[1]);assert.equal(f.timers.size,0);
});
test('visitor rate notification reentry cannot start a second acquisition',async()=>{
  let calls=0,reentrant:Promise<void>|void;let resolve!:(value:{ok:boolean;json:()=>Promise<unknown>})=>void;
  const rates=createVisitorRates({fetch:()=>{calls++;return new Promise(done=>{resolve=done;});},now:()=>0,controller:()=>new AbortController(),later:()=>1,cancel:()=>{},changed:()=>{reentrant=rates.request();}});
  const first=rates.request();assert.equal(reentrant!,first);assert.equal(calls,1);resolve({ok:true,json:async()=>payload()});await first;assert.equal(calls,1);rates.dispose();
});
test('visitor synchronous navigation during loading notification cancels before starting network',async()=>{
  let requests=0,changes=0,cancelled=0;
  const rates=createVisitorRates({fetch:async()=>{requests++;assert.fail('A retired subscriber cannot start network');},now:()=>0,controller:()=>new AbortController(),later:()=>1,cancel:()=>{cancelled++;},changed:()=>{changes++;rates.dispose();}});
  await rates.request();assert.equal(requests,0);assert.equal(changes,1);assert.ok(cancelled>=1);assert.equal(rates.snapshot().loading,false);assert.equal(rates.request(true),undefined);
});
test('visitor six-hour cache boundary is exact and returned records cannot mutate it',async()=>{
  const f=fixture(),p=f.rates.request();f.reply();await p;
  const copy=f.rates.snapshot();copy.rates.USD!.rate=999;delete copy.rates.RUB;assert.equal(f.rates.snapshot().rates.USD!.rate,0.006);assert.ok(f.rates.snapshot().rates.RUB);
  f.advance(6*60*60000);assert.equal(f.rates.request(),undefined);f.rates.open();assert.equal(f.requests.length,1);
  f.advance(1);const next=f.rates.request();assert.equal(f.requests.length,2);f.reply();await next;
});
test('visitor validator keeps only supported finite positive dated currency records',async()=>{
  const f=fixture(),p=f.rates.request();f.reply({base:'JPY',stale:true,rates:{...payload().rates,JPY:{rate:1,date:'2026-11-04'},EUR:{rate:'0.1',date:'2026-11-04'},KZT:{rate:0,date:'2026-11-04'},GBP:{rate:Infinity,date:'2026-11-04'},CNY:{rate:1e7,date:'2026-11-04'},KRW:{rate:1,date:'<img>'}}});await p;
  assert.deepEqual(f.rates.snapshot(),{loading:false,failed:false,stale:true,rates:payload().rates});
});
for(const bad of [null,[],{base:'USD',rates:{}},{base:'JPY',rates:[]}])test('visitor invalid response is unavailable rather than fabricated: '+JSON.stringify(bad),async()=>{
  const f=fixture(),p=f.rates.request();f.reply(bad);await p;assert.deepEqual(f.rates.snapshot(),{loading:false,failed:true,stale:false,rates:{}});
});
test('visitor failed refresh preserves cached values and reopening retains original retry policy',async()=>{
  const f=fixture(),p=f.rates.request();f.reply();await p;const retry=f.rates.request(true);f.reply({},false);await retry;
  assert.equal(f.rates.snapshot().failed,true);assert.deepEqual(f.rates.snapshot().rates,payload().rates);f.rates.open();assert.equal(f.requests.length,2);
  const explicit=f.rates.request();assert.equal(f.requests.length,3);f.reply();await explicit;assert.equal(f.rates.snapshot().failed,false);
});
test('visitor timeout aborts acquisition and ignored late success cannot become a valid quote',async()=>{
  const f=fixture(),p=f.rates.request();f.timers.get(1)!();assert.equal(f.requests[0]!.options.signal.aborted,true);f.reply();await p;
  assert.equal(f.rates.snapshot().failed,true);assert.deepEqual(f.rates.snapshot().rates,{});
});
test('visitor disposal aborts pending fetch/JSON, ignores late results and makes API inert',async()=>{
  const f=fixture(),p=f.rates.request(),json=f.deferJSON();await Promise.resolve();f.rates.dispose();f.rates.dispose();const changes=f.changes;
  assert.equal(f.requests[0]!.options.signal.aborted,true);assert.equal(f.timers.size,0);json();await p;assert.equal(f.changes,changes);assert.deepEqual(f.rates.snapshot().rates,{});
  assert.equal(f.rates.request(true),undefined);f.rates.open();assert.equal(f.requests.length,1);
});
for(const language of ['ru','en','jp'] as const)test('visitor manual/automatic/range presentation retains original locale and invalid-edit semantics: '+language,()=>{
  const model:VisitorModel={language,currency:'USD',amount:'10000',rate:'',manual:false,state:{loading:false,failed:false,stale:false,rates:payload().rates},low:5000,high:10000};
  const before=structuredClone(model),view=visitorPresentation(model);assert.equal(view.result,'≈ '+new Intl.NumberFormat({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language],{style:'currency',currency:'USD',maximumFractionDigits:2}).format(60));assert.equal(view.rangeHidden,false);assert.equal(view.retryHidden,true);assert.deepEqual(model,before);
  assert.equal(visitorPresentation({...model,amount:'0'}).result.includes('0'),true);
  for(const amount of ['','-1','Infinity','1000000000001'])assert.equal(visitorPresentation({...model,amount}).result,'—');
  for(const rate of ['','0','-1','1e7','NaN']){const manual=visitorPresentation({...model,manual:true,rate});assert.equal(manual.result,'—');assert.equal(manual.status,visitorCopy[language].invalid);}
  assert.equal(visitorPresentation({...model,manual:true,rate:'0.01'}).status,visitorCopy[language].own);
  assert.ok(visitorPresentation({...model,state:{...model.state,failed:true}}).status.includes(visitorCopy[language].stale));
});

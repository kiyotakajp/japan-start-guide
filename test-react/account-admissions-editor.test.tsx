import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdmissionsModel,readAdmissionCard,readAdmissionDetails,readAdmissionList,confirmedAdmission} from '../frontend/account/admissions-model';
import type {AdmissionDetails} from '../frontend/account/admissions-model';
import {fixture,details,first,cards,tick} from './helpers/account-admissions-fixture';

test('the pure and compiled models keep canonical copy, catalogue projections and unchanged blank dates',async t=>{
  const f=await fixture(t,'source'),typed=createAdmissionsModel((item,catalogue,schools)=>f.w.JSGSchoolNeighborhood?.stages(item,catalogue,schools)??[]);
  for(const lang of ['ru','en','jp'])assert.deepEqual(JSON.parse(JSON.stringify(typed.copy(lang))),JSON.parse(JSON.stringify(f.w.JSGAdmissions.copy(lang))));
  assert.deepEqual(JSON.parse(JSON.stringify(f.w.JSGAdmissions.blank())),typed.blank());assert.equal(typed.blank().deadlineDate,null);assert.equal(typed.blank().nextActionDate,null);
  for(const value of ['',null,{},'http://school.example','https://user:pass@school.example','https://school.example'])assert.equal(typed.https(value),f.w.JSGAdmissions.https(value));
  assert.equal(f.calls.filter(call=>call.method).length,0);
});
test('native field identity, complete caret selection and non-bubbling input survive locales and catalogue filters',async t=>{
  const f=await fixture(t,'catalogue');f.change('schoolName','Manual school');const note=f.change('notes','Private raw notes') as HTMLTextAreaElement;note.focus();note.setSelectionRange(2,11);
  for(const lang of ['en','jp','ru'] as const){f.w.fixture.lang(lang);assert.equal(f.field('notes'),note);assert.equal(f.d.activeElement,note);assert.equal(note.selectionStart,2);assert.equal(note.selectionEnd,11);}
  const search=f.change('catalogue-search','Kyoto') as HTMLInputElement;search.focus();search.setSelectionRange(1,4);f.change('catalogue-city','Tokyo');assert.equal(f.field('catalogue-search'),search);assert.equal(search.selectionStart,1);assert.equal(search.selectionEnd,4);assert.equal(f.field('notes'),note);assert.equal(note.value,'Private raw notes');
  f.change('stage','submitted');assert.equal(f.field('stage').value,'submitted');assert.equal(f.calls.filter(call=>call.method).length,0);
});
test('a catalogue replacement is confirmed and changes only three draft school fields, never dates or saved choices',async t=>{
  const f=await fixture(t,'catalogue'),before=JSON.stringify(f.w.fixture.state.savedItems);f.change('catalogue-school',JSON.stringify(['college-2','Osaka']));f.change('program','Keep programme');f.change('deadlineDate','2027-01-01');f.change('deadlineSource','Verified email');f.change('notes','Keep raw notes');
  const note=f.field('notes'),firstName=f.field('schoolName').value;f.consent(false);f.change('catalogue-school',JSON.stringify(['college-0','Kyoto']));assert.equal(f.field('schoolName').value,firstName);
  f.consent(true);f.change('catalogue-school',JSON.stringify(['college-0','Kyoto']));assert.notEqual(f.field('schoolName').value,firstName);assert.equal(f.field('notes'),note);assert.equal(f.field('notes').value,'Keep raw notes');assert.equal(f.field('deadlineDate').value,'2027-01-01');assert.equal(f.field('program').value,'Keep programme');assert.equal(JSON.stringify(f.w.fixture.state.savedItems),before);assert.equal(f.calls.filter(call=>call.method).length,0);
});
test('offline and malformed create replies keep the exact draft and stable retry identity instead of false success',async t=>{
  const f=await fixture(t,'catalogue');f.change('schoolName',' Manual school ');f.change('notes','Raw draft');const field=f.field('notes');
  f.respond(async()=>{throw Error('Offline');});await f.submit();assert.equal(f.field('notes'),field);assert.equal(field.value,'Raw draft');assert.match(f.host.querySelector('[role="alert"]')!.textContent!,/Не удалось/);
  f.respond(async()=>({admission:{id:'wrong-id',details:{...f.w.JSGAdmissions.blank(),schoolName:'Wrong'},version:0}}));await f.submit();assert.equal(f.field('notes'),field);
  const writes=f.calls.filter(call=>call.method),id=(writes[0]!.body as {id:string}).id;assert.equal((writes[1]!.body as {id:string}).id,id);
  f.respond(async(_path,options)=>{const body=options!.body as {id:string;details:AdmissionDetails};return{admission:{id:body.id,details:{...body.details,schoolName:'Manual school'},version:0}};});await f.submit();assert.equal(f.host.querySelector('form'),null);assert.match(f.host.textContent!,/Raw draft/);
});
test('conflicts block stale saves and only a successful explicitly confirmed reload clears a dirty editor',async t=>{
  const f=await fixture(t,'conflict');assert.equal(f.button('save').disabled,true);const draft=f.field('notes').value;
  f.consent(false);const count=f.calls.length;f.button('reload').click();await tick();assert.equal(f.calls.length,count);assert.equal(f.field('notes').value,draft);
  f.consent(true);f.respond(async()=>({admissions:[{id:'broken'}]}));f.button('reload').click();await tick();assert.equal(f.field('notes').value,draft);assert.match(f.host.textContent!,/Не удалось загрузить/);
  f.respond(async()=>({admissions:cards()}));f.button('reload').click();await tick();assert.equal(f.host.querySelector('form'),null);assert.match(f.host.textContent!,/Sample saved notes/);
});
test('double submit sends one immutable request while busy controls prevent a save/reload/edit race',async t=>{
  const f=await fixture(t,'catalogue');f.change('schoolName','One school');f.change('notes','Submitted note');let resolve!:(value:unknown)=>void;f.respond(async()=>new Promise(done=>{resolve=done;}));const first=f.submit();await f.submit();f.button('refresh').click();f.change('notes','Blocked pending edit');
  const writes=f.calls.filter(call=>call.method);assert.equal(writes.length,1);const body=writes[0]!.body as {id:string;details:AdmissionDetails};assert.equal(body.details.notes,'Submitted note');assert.equal(f.button('save').disabled,true);
  resolve({admission:{id:body.id,details:body.details,version:0}});await first;await tick();assert.equal(f.host.querySelector('form')===null,true,f.host.querySelector('[role="alert"]')?.textContent??'The acknowledged form must close');assert.match(f.host.textContent!,/Submitted note/);assert.doesNotMatch(f.host.textContent!,/Blocked pending edit/);
});
test('invalid list replies retain confirmed cards and the editor atomically without inventing an empty account',async t=>{
  const f=await fixture(t,'edit'),before=f.host.querySelectorAll('[data-admission-id]').length;f.change('notes','Keep this draft');f.respond(async()=>({admissions:[first(),first()]}));f.button('refresh').click();await tick();assert.equal(f.host.querySelectorAll('[data-admission-id]').length,before);assert.equal(f.field('notes').value,'Keep this draft');assert.match(f.host.textContent!,/Не удалось загрузить/);
  f.respond(async()=>({admissions:cards()}));f.button('retry').click();await tick();assert.equal(f.field('notes').value,'Keep this draft');assert.equal(f.host.querySelectorAll('[data-admission-id]').length,2);
});
test('wire readers reject malformed dates, credentials, oversized text and missing provenance without mutating input',()=>{
  const valid=first(),before=JSON.stringify(valid);assert.deepEqual(readAdmissionCard(valid),valid);assert.equal(JSON.stringify(valid),before);
  for(const change of [{schoolName:''},{notes:'x'.repeat(2001)},{schoolUrl:'https://user:pass@school.example/'},{deadlineDate:'2026-02-30'},{deadlineSource:''},{nextAction:''},{stage:'enrolled'}])assert.throws(()=>readAdmissionDetails({...details(),...change}));
  assert.throws(()=>readAdmissionList({admissions:[valid,valid]}));assert.throws(()=>readAdmissionCard({...valid,version:-1}));assert.equal(confirmedAdmission({...details(),notes:' \r\nTrim\u0000 me '},{...details(),notes:'Trim me'}),true);assert.equal(confirmedAdmission(details(),{...details(),schoolName:'Another school'}),false);
});

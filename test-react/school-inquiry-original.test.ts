import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inquiryFixture,inquirySnapshot,inquiryTick,closeInquiryFixtures} from '../test/helpers/school-inquiry-cases.js';
import type {Language} from '../frontend/route/languages';
type Frame={kind:string;language:Language;letterLanguage:Language}&ReturnType<typeof inquirySnapshot>;
type Letter={uiLanguage:Language;language:unknown;japanese:unknown;patch:Record<string,unknown>;hash:string;exists:boolean};
const proof=JSON.parse(await readFile(new URL('../test/helpers/school-inquiry-original.json',import.meta.url),'utf8')) as {cases:Frame[];letters:Letter[]};
for(const language of ['ru','en','jp'] as const)for(const kind of ['language','isi-nagano','missing-quote','undated','hidden-school','unconfirmed','college','university'])test('original local-letter frames '+language+'/'+kind,async()=>{
 try{const ctx=await inquiryFixture(kind,language);for(const letterLanguage of ['en','jp','ru'] as const){
  const select=ctx.d.querySelector<HTMLSelectElement>('.school-inquiry select');if(select){select.value=letterLanguage;select.dispatchEvent(new ctx.w.Event('change'));await inquiryTick();}
  const row=proof.cases.find(item=>item.kind===kind&&item.language===language&&item.letterLanguage===letterLanguage)!;
  const {kind:_kind,language:_language,letterLanguage:_letterLanguage,...expected}=row;
  assert.deepEqual(inquirySnapshot(ctx),expected,letterLanguage);
 }
 if(kind==='language'){const answers=ctx.answers() as {studyPlan:Record<string,unknown>};for(const row of proof.letters.filter(item=>item.uiLanguage===language)){
  const draft=ctx.w.JSGSchoolInquiry.build({...answers.studyPlan,...row.patch},{japanese:row.japanese,email:'private@example.test',funds:12345678},row.language);
  assert.equal(createHash('sha256').update(JSON.stringify(draft)).digest('hex'),row.hash);assert.equal(Boolean(draft),row.exists);
 }}assert.equal(ctx.saved.length,0);assert.deepEqual(ctx.errors,[]);
 }finally{closeInquiryFixtures();}
});

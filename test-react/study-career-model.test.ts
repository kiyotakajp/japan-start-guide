import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {careerFixture,careerInputs,careerFirstVariants,careerAnswersVariants,careerPreferences,careerHash,closeCareerFixtures} from '../test/helpers/study-career-cases.js';
const proof=JSON.parse(await readFile(new URL('../test/helpers/study-career-original.json',import.meta.url),'utf8')) as {models:Record<string,unknown>[]};
for(const language of ['ru','en','jp'] as const)test('all original career model results '+language,async()=>{
 try{const f=await careerFixture('modern',language),expected=proof.models.filter(row=>row.language===language);let index=0;
  const check=(row:Record<string,unknown>)=>{assert.deepEqual(row,expected[index],String(index));index++;};
  for(const[index,value]of careerInputs().entries()){const before=JSON.stringify(value);check({language,kind:'normalize',index,hash:careerHash(f.api.normalize(value))});assert.equal(JSON.stringify(value),before);}
  try{careerPreferences(f,false);for(const[index,value]of careerInputs().entries())check({language,kind:'without-preferences',index,hash:careerHash(f.api.normalize(value))});}finally{careerPreferences(f,true);}
  for(const[index,state]of careerFirstVariants(f.first).entries())for(const[answerIndex,answers]of careerAnswersVariants(state).entries()){const before=JSON.stringify({state,answers});check({language,kind:'summary',index,answerIndex,hash:careerHash({summary:f.api.summary(state,answers,language),note:f.api.accountNote(answers,language),tasks:f.api.tasks(answers,language)})});assert.equal(JSON.stringify({state,answers}),before);}
  assert.equal(index,398);assert.equal(f.saves.length,0);assert.deepEqual(f.errors,[]);
 }finally{closeCareerFixtures();}
});

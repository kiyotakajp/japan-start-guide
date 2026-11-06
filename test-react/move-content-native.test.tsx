import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {renderToStaticMarkup} from 'react-dom/server';
import {originalMoveFixture} from '../test/helpers/move-original-fixture.js';
import {moveContentCases} from '../test/helpers/move-content-cases.js';
import {emptyMoveFilters,moveLanguages} from '../test/helpers/move-model-cases.js';
import {createMoveModel} from '../frontend/move/model';
import {MoveRequirements} from '../frontend/move/MoveRequirements';
import {MoveStudentContent,MoveArrivalChecklist} from '../frontend/move/MoveStudentContent';
import {MoveWorkContent} from '../frontend/move/MoveWorkContent';
import {MoveInstitutionCards,MoveInstitutionDialogContent} from '../frontend/move/MoveInstitutionContent';
import {MoveInstitutionFilters} from '../frontend/move/MoveInstitutionFilters';
import type {InstitutionType} from '../frontend/move/types';
import type {StudyContext} from '../frontend/route/study-context';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex'),noop=()=>{};
const proof=JSON.parse(await readFile(new URL('../test/helpers/move-content-native.json',import.meta.url),'utf8')) as {profiles:{initialLanguage:string;frames:number;sha256:string}[]};
assert.equal(proof.profiles.length,3);

for(const initialLanguage of moveLanguages)test(`all original move content DOM, links, attributes, form controls and sourced facts remain identical: initial ${initialLanguage}`,()=>{
 const fixture=originalMoveFixture(initialLanguage,{guide:true});
 try{
  const original=moveContentCases(fixture,fixture.ui),recorded=proof.profiles.find(item=>item.initialLanguage===initialLanguage)!;
  assert.equal(original.length,363);assert.equal(original.length,recorded.frames);assert.equal(hash(original),recorded.sha256,'Independent native content changed');
  const filters=emptyMoveFilters();let language=initialLanguage,context:StudyContext=fixture.window.JSGStudyContext.normalize();
  const model=createMoveModel(fixture.window,{initialLanguage,state:filters,language:()=>language,context:()=>context});
  const props=(type:InstitutionType)=>({model,services:fixture.window,type,language,filters});
  const observed=moveContentCases(fixture,{
   setLanguage(value){language=value;},setState(value){Object.assign(filters,value);},setContext(value){context=fixture.window.JSGStudyContext.normalize(value);},
   requirements(type){return renderToStaticMarkup(<MoveRequirements model={model} type={type}/>);},
   filters(type){return renderToStaticMarkup(<MoveInstitutionFilters {...props(type)} context={context} count={model.getFilteredInstitutions(type).length} onAction={noop}/>);},
   cards(type){return renderToStaticMarkup(<MoveInstitutionCards {...props(type)} schools={model.getFilteredInstitutions(type)} openId={null} onOpen={noop} onReset={noop} onEnglish={noop}/>);},
   details(type,index){const school={...model.data[type].institutions[index]!,originalIndex:index,estimatedCost:Infinity};return renderToStaticMarkup(<MoveInstitutionDialogContent {...props(type)} school={school} selectedId={undefined} favorite={false} onSelect={noop} onFavorite={noop} onClose={noop}/>);},
   work(path){return renderToStaticMarkup(<MoveWorkContent model={model} path={path} language={language}/>);},
   student(tab){return renderToStaticMarkup(<MoveStudentContent model={model} tab={tab} language={language}/>);},
   arrival(done){return renderToStaticMarkup(<MoveArrivalChecklist model={model} language={language} done={done} onToggle={noop} onReset={noop}/>);}
  });
  assert.equal(observed.length,original.length);
  const mismatches=[];
  for(const[index,frame]of observed.entries()){
   const a=JSON.stringify(original[index]),b=JSON.stringify(frame);
   if(a!==b){let at=0;while(at<a.length&&a[at]===b[at])at++;mismatches.push({frame:index,kind:frame.kind,at,expected:a.slice(Math.max(0,at-80),at+200),observed:b.slice(Math.max(0,at-80),at+200)});}
  }
  assert.equal(mismatches.length,0,JSON.stringify(mismatches.slice(0,12),null,2));
  assert.equal(hash(observed),recorded.sha256);assert.deepEqual(fixture.errors,[]);
 }finally{fixture.close();}
});

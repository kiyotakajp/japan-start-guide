import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {createWorkExplorerModel} from '../frontend/work/explorer-model';
import type {ExplorerModels,ExplorerSettings} from '../frontend/work/explorer-model';
import type {Language} from '../frontend/route/languages';
const read=(file:string)=>readFile(new URL('../'+file,import.meta.url),'utf8');
const [raw,facade,guide,renderer]=await Promise.all([read('test/helpers/work-explorer-native.json'),read('assets/js/work-explorer.js'),read('assets/js/work-guide.js'),read('dist/client/assets/route-languages.js')]);
assert.equal(createHash('sha256').update(raw.replaceAll('\r\n','\n')).digest('hex'),'eff0961ea000210be8186d59a1e04db9a90e3d22612b1425a7ea6d619cc294f0');
const original=JSON.parse(raw) as {words:Record<string,unknown>;models:{kind:string;language:Language;settings?:ExplorerSettings;value:unknown}[];frames:{kind:string;language:Language;id:string;html:unknown;returned?:boolean;prior:boolean}[];signatures:unknown;live:{language:Language;sectors:unknown;choices:unknown}[]};
type Model=ReturnType<typeof createWorkExplorerModel>;
type Public=Omit<Model,'fieldFrame'|'resultFrame'>&{fieldBody:(host:HTMLElement,id:string,language:Language)=>void;explainResult:(host:HTMLElement,id:string,language:Language)=>void;quizOptions:(...args:never[])=>boolean};
const json=(value:unknown)=>JSON.parse(JSON.stringify(value));
function semantic(node:Node):unknown{return node.nodeType===3?node.textContent:node.nodeType!==1?null:[(node as Element).localName,[...(node as Element).attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!,'en')),...[...node.childNodes].map(semantic).filter(value=>value!==null)];}
for(const mode of ['typed','facade'] as const)test(`explorer ${mode} preserves every original catalogue, label, field and excluded-path combination (102)`,()=>{
 const dom=new JSDOM('<body>',{runScripts:'outside-only'}),w=dom.window,host=w as unknown as ExplorerModels&{JSGWorkExplorer:Model};
 try{w.eval(facade);w.eval(guide);const api=mode==='typed'?createWorkExplorerModel(host):host.JSGWorkExplorer;
  for(const record of original.models){const language=record.language,value=record.kind==='choices'?api.workChoiceData(language,record.settings):{language,sectors:api.sectors,paths:api.paths,labels:Object.fromEntries(Object.keys(original.words).map(key=>[key,api.label(key as Parameters<Model['label']>[0],language)])),fieldOptions:api.fieldOptions(language),pathLabels:Object.fromEntries(['undecided','other','company','ssw','transfer','hsp','baito'].map(id=>[id,api.pathLabel(id,language)])),sectorsData:api.sectorChoiceData(language)};assert.deepEqual(json(value),record.value,record.kind+'/'+language+'/'+JSON.stringify(record.settings));}
  assert.equal(original.models.length,102);
 }finally{w.close();}
});
test('generated facade preserves all 180 native append DOM states, prior identity and exact public signatures',()=>{
 const dom=new JSDOM('<body><section id="owner"><b data-prior="">Keep me</b></section>',{url:'https://guide.example/',runScripts:'outside-only'}),w=dom.window,d=w.document,host=w as unknown as {JSGWorkExplorer:Public;JSGRouteLanguages:{retireWorkExplorerAppends:(document:Document)=>void}};
 try{w.eval(renderer);w.eval(facade);w.eval(guide);const api=host.JSGWorkExplorer;
  assert.deepEqual(json({keys:Object.keys(api),frozen:Object.isFrozen(api),arities:Object.fromEntries(Object.entries(api).filter(([,value])=>typeof value==='function').map(([key,value])=>[key,(value as (...args:never[])=>unknown).length]))}),original.signatures);
  const owner=d.getElementById('owner')!,prior=owner.firstChild!;
  for(const record of original.frames){if(!record.kind.endsWith('-repeat'))owner.replaceChildren(prior);else if(record.kind==='result-repeat')owner.querySelectorAll('details').forEach(node=>{node.open=true;});const returned=record.kind.startsWith('field')?api.fieldBody(owner,record.id,record.language):api.explainResult(owner,record.id,record.language);assert.equal(returned,undefined);assert.equal(owner.firstChild,prior);assert.deepEqual(semantic(owner),record.html,record.kind+'/'+record.language+'/'+record.id);}
  assert.equal(original.frames.length,180);host.JSGRouteLanguages.retireWorkExplorerAppends(d);
 }finally{w.close();}
});
for(const mode of ['typed','facade'] as const)test(`explorer ${mode} keeps guide source/requirement/caution references live`,()=>{
 const dom=new JSDOM('<body>',{runScripts:'outside-only'}),w=dom.window,host=w as unknown as ExplorerModels&{JSGWorkExplorer:Model};
 try{w.eval(facade);w.eval(guide);const api=mode==='typed'?createWorkExplorerModel(host):host.JSGWorkExplorer;
  for(const record of original.live){const language=record.language;host.JSGWorkGuide.copy[language].careLanguage='Live care < & '+language;host.JSGWorkGuide.copy[language].foodWarning='Live food < & '+language;host.JSGWorkGuide.sources.ssw=[host.JSGWorkGuide.sources.ssw![0],'https://live.example/ssw/'];host.JSGWorkGuide.sources.tests=[host.JSGWorkGuide.sources.tests![0],'https://live.example/tests/'];
   assert.deepEqual(json(api.sectorChoiceData(language)),record.sectors);assert.deepEqual(json(api.workChoiceData(language)),record.choices);assert.equal(api.workChoiceData(language).items[0]!.requirements,host.JSGWorkGuide.copy[language].paths.company[2]);
  }
 }finally{w.close();}
});

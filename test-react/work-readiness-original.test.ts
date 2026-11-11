import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
import {JSDOM} from 'jsdom';
import {browserFixtures,runBrowserScript} from '../test/helpers/browser-fixtures.js';
import {createReadinessAssessment} from '../frontend/work/readiness-model';
import type {ReadinessModels,ReadinessAnswers,ReadinessAssessment} from '../frontend/work/readiness-model';
import type {Language} from '../frontend/route/languages';

const raw=await readFile(new URL('../test/helpers/work-readiness-original.json',import.meta.url),'utf8');
const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
assertSourceFingerprint(raw,'c6f4df1b6faa78f3334ac60bda9a22a6a2642b69c577d48bb6c283b060227197');
const original=JSON.parse(raw) as {models:{language:Language;input:ReadinessAnswers;result:string;firstIndex:number}[];frames:{language:Language;index:number;input:ReadinessAnswers;html:string;model:string;firstIndex:number;opens:string[]}[]};
const native=await Promise.all(['work-explorer','work-guide'].map(name=>readFile(new URL('../assets/js/'+name+'.js',import.meta.url),'utf8')));
const renderer=await readFile(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8'),entry=await readFile(new URL('../assets/js/work-readiness.js',import.meta.url),'utf8');
const tick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};
const pages=browserFixtures();
function semantic(node:Node):unknown{
  if(node.nodeType===3)return node.textContent?.trim()?node.textContent:null;
  if(node.nodeType!==1)return null;
  const el=node as Element;
  // Only these two new, non-visual ownership markers differ from native output.
  return[el.localName,[...el.attributes].filter(a=>!(el.hasAttribute('data-work-readiness-root')&&['data-work-readiness-root','data-summary-root'].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!,'en')),...[...el.childNodes].map(semantic).filter(value=>value!==null)];
}
for(const language of ['ru','en','jp'] as const){
  test('all original readiness models, first-row identities and input preservation '+language,()=>{
    const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;
    try{
      native.forEach(source=>w.eval(source));const assess=createReadinessAssessment(w as unknown as ReadinessModels);
      for(const record of original.models.filter(item=>item.language===language)){
        const before=JSON.stringify(record.input),data=assess(record.input,language);
        assert.equal(digest(data),record.result,JSON.stringify(record.input));assert.equal(data.items.indexOf(data.first),record.firstIndex);assert.equal(JSON.stringify(record.input),before);
      }
    }finally{w.close();}
  });
  test('all complete original readiness cards and callbacks in the actual shared result renderer '+language,async()=>{
    const dom=pages.track(new JSDOM('<main></main>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://guide.example'})),w=dom.window,d=w.document,errors:unknown[]=[];
    const api=()=>w.JSGWorkReadiness as {mount:(host:HTMLElement,input:ReadinessAnswers,language:Language,onOpen:(target:string)=>void,context:{result:HTMLElement})=>ReadinessAssessment};
    try{
      w.addEventListener('error',event=>errors.push(event.error));runBrowserScript(renderer,dom.getInternalVMContext());native.forEach(source=>w.eval(source));w.eval(entry);
      for(const frame of original.frames.filter(item=>item.language===language)){
        const host=d.createElement('section');host.id='readiness';const result=d.querySelector('main')!;result.append(host);const opens:string[]=[];
        const data=api().mount(host,frame.input,language,target=>opens.push(target),{result});
        for(const button of host.querySelectorAll<HTMLButtonElement>('button'))button.click();
        assert.equal(digest(semantic(host)),frame.html,`${language}/${frame.index}`);assert.equal(digest(data),frame.model);assert.equal(data.items.indexOf(data.first),frame.firstIndex);assert.deepEqual(opens,frame.opens);
        assert.equal(result.querySelectorAll('[data-result-shell-root]').length,1);w.JSGRouteLanguages.unmount(host);host.remove();
      }
      await tick();assert.deepEqual(errors,[]);
    }finally{await tick();pages.closeAll();}
  });
}

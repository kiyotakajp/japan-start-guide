import {createHash} from 'node:crypto';
import {datesFixture,datesTick,closeDatesFixtures} from './journey-dates-cases.js';
export {datesTick as inquiryTick,closeDatesFixtures as closeInquiryFixtures};
export async function inquiryFixture(kind,language){const ctx=await datesFixture(kind,language);ctx.w.JSGRouteFlow.goPage('plan');await datesTick();return ctx;}
/** Ignore only newly declared ownership and textarea default-value/spellcheck
 * reflection. Its actual readonly value is independently compared in every frame. */
export function inquirySemantic(node){
 if(!node)return null;if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const owned=node.hasAttribute('data-school-inquiry-owned');
 const attrs=[...node.attributes].filter(a=>!(owned&&['data-school-inquiry-owned','data-summary-root'].includes(a.name))&&!(node.localName==='textarea'&&a.name==='spellcheck')).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 return [node.localName,attrs,...(node.localName==='textarea'?[]:[...node.childNodes].map(inquirySemantic).filter(v=>v!==null))];
}
export function inquirySnapshot(ctx){const host=ctx.d.querySelector('.school-inquiry'),select=host?.querySelector('select');return {exists:Boolean(host),htmlHash:createHash('sha256').update(JSON.stringify(inquirySemantic(host))).digest('hex'),hidden:host?.hidden??null,open:host?.open??null,selected:select?.value??null,letter:host?.querySelector('textarea')?.value??null,status:host?.querySelector('[role=status]')?.textContent??null,href:host?.querySelector('a')?.getAttribute('href')??null,buttonDisabled:host?.querySelector('button')?.disabled??null};}

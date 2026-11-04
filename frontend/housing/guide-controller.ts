import {useRef,useState,useLayoutEffect} from 'react';
import {flushSync} from 'react-dom';
import {housingCopy,housingTypes,housingPlaceNames} from './copy';
import type {HousingGuideProps,HousingUi,HousingFields,HousingGuideActions,HousingContext,HousingDisplayRange} from './contract';
import type {HousingField,HousingType} from './model';
import type {Language} from '../lib/preferences';
const fields=['months','rent','utilities','management','fees','deposit'] as const;
const isType=(value:unknown):value is HousingType=>value==='dorm'||value==='share'||value==='apartment';
const languageFor=(value:unknown):Language=>value==='en'||value==='jp'?value:'ru';
/** React owns this comparison draft only; it is never an answer/budget store. */
export function useHousingGuide(p:HousingGuideProps){
 const props=useRef(p),initialLanguage=useRef(languageFor(p.context.language)),previous=useRef(p.context),mounted=useRef(true),version=useRef(0),nodes=useRef<Partial<Record<HousingField,HTMLInputElement>>>({});props.current=p;
 const language=initialLanguage.current,c=housingCopy[language];
 function makeUi(context:HousingContext,selected:HousingType,city:string):HousingUi{
  const item=p.ports.data.get(city,context.school?.name).examples.find(row=>row.type===selected);
  const stale=Boolean(item&&p.ports.now()-Date.parse(item.checked+'T00:00:00Z')>90*86400000);
  const defaults={months:context.months||12,rent:item?.applicable&&!stale?item.high??'':'',utilities:item?.applicable&&!stale?item.utilities??'':'',management:'',fees:'',deposit:''};
  return{selected,city,fields:Object.fromEntries(fields.map(key=>[key,{value:String(defaults[key]),invalid:false,badInput:false}])) as HousingFields,estimated:false,applied:false,filled:false,confirmation:null,confirmOpen:false};
 }
 const[ui,setUi]=useState(()=>makeUi(p.context,isType(p.context.housing)?p.context.housing:'apartment',p.ports.data.cityKey(p.context.city)));
 const uiRef=useRef(ui);uiRef.current=ui;
 const generation=version.current;
 const root=()=>props.current.host();
 const live=(generation:number)=>mounted.current&&generation===version.current&&props.current.active()&&Boolean(root()?.isConnected)&&root()?.ownerDocument===p.ports.window.document;
 const enabled=(source:HTMLElement,generation:number)=>live(generation)&&source.ownerDocument===p.ports.window.document&&source.isConnected&&Boolean(root()?.contains(source))&&!source.matches(':disabled,[readonly]')&&!source.closest('[inert],fieldset[disabled]');
 const update=(value:HousingUi)=>{flushSync(()=>setUi(value));};
 function readFields():HousingFields{
  return Object.fromEntries(fields.map(key=>{const node=nodes.current[key];return[key,node?{value:node.value,invalid:!node.validity.valid,badInput:node.validity.badInput}:uiRef.current.fields[key]];})) as HousingFields;
 }
 function calculation(values:HousingFields){
  const valid=fields.every(key=>values[key].value===''?!values[key].badInput:!values[key].invalid),raw=Object.fromEntries(fields.map(key=>[key,values[key].value]));
  return{valid,result:valid?p.ports.data.calculate(raw):null,rent:valid?p.ports.data.money(values.rent.value):null};
 }
 useLayoutEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useLayoutEffect(()=>{
  const prior=previous.current,next=p.context,typeChanged=next.housing!==undefined&&next.housing!==prior.housing&&next.housing!==uiRef.current.selected;
  previous.current=next;
  if(next.city!==undefined&&p.ports.data.cityKey(next.city)!==uiRef.current.city||next.school?.name!==undefined&&next.school.name!==prior.school?.name||next.months!==undefined&&next.months!==prior.months||typeChanged){
   version.current++;setUi(makeUi(next,typeChanged&&isType(next.housing)?next.housing:uiRef.current.selected,p.ports.data.cityKey(next.city)));return;
  }
 },[p.context]);
 useLayoutEffect(()=>{
  if(version.current!==generation)return;
  const actual=readFields();if(JSON.stringify(actual)!==JSON.stringify(uiRef.current.fields))setUi({...uiRef.current,fields:actual});
 },[p.context,generation]);
 const data=p.ports.data.get(ui.city,p.context.school?.name),item=data.examples.find(row=>row.type===ui.selected),stale=Boolean(item&&p.ports.now()-Date.parse(item.checked+'T00:00:00Z')>90*86400000);
 const focus=(selector:string)=>root()?.querySelector<HTMLElement>(selector)?.focus();
 const actions:HousingGuideActions={
  register:(key,node)=>{if(node)nodes.current[key]=node;else delete nodes.current[key];},
  input:(key,source)=>{if(nodes.current[key]!==source||!enabled(source,generation))return;update({...uiRef.current,fields:readFields(),confirmOpen:false,applied:false});},
  city:source=>{if(!enabled(source,generation)||p.ports.data.cityKey(props.current.context.city))return;version.current++;update(makeUi(props.current.context,uiRef.current.selected,source.value));focus('[data-housing-city]');},
  type:(value,source)=>{if(!enabled(source,generation)||!housingTypes.includes(value))return;version.current++;update(makeUi(props.current.context,value,uiRef.current.city));focus(`[data-housing-type="${value}"]`);},
  fill:source=>{if(!enabled(source,generation))return;const values=readFields(),plan=p.ports.data.planning({type:uiRef.current.selected,rent:values.rent.value,city:uiRef.current.city,school:props.current.context.school?.name});
   for(const[key,cost]of Object.entries(plan.costs)){
    const field=key as HousingField,value=values[field];if(cost&&value.value===''&&!value.badInput)values[field]={value:String(cost.value),invalid:false,badInput:false};
   }
   update({...uiRef.current,fields:values,estimated:true,filled:true,confirmOpen:false});
  },
  request:source=>{if(!enabled(source,generation)||!props.current.context.onApply||uiRef.current.city!==p.ports.data.cityKey(props.current.context.city))return;
   const values=readFields(),rent=calculation(values).rent;
   if(rent===null){update({...uiRef.current,fields:values,confirmOpen:false});const details=root()?.querySelector<HTMLDetailsElement>('.housing-calculator');if(details)details.open=true;focus('[data-housing-input="rent"]');return;}
   update({...uiRef.current,fields:values,confirmOpen:true,confirmation:{rent,oldRent:p.ports.data.money(props.current.context.rent),reference:item?.applicable&&!stale?{id:item.id,rent}:null,version:generation}});focus('.housing-confirm button');
  },
  confirm:(yes,source)=>{const confirmation=uiRef.current.confirmation;if(!enabled(source,generation)||!confirmation||!uiRef.current.confirmOpen||confirmation.version!==version.current)return;
   if(!yes){update({...uiRef.current,confirmOpen:false});focus('[data-housing-apply]');return;}
   if(uiRef.current.city!==p.ports.data.cityKey(props.current.context.city)||!props.current.context.onApply)return;
   const result=props.current.context.onApply({housing:uiRef.current.selected,rent:confirmation.rent,reference:confirmation.reference});
   if(!live(generation))return;update({...uiRef.current,applied:result!==false,confirmOpen:false});focus('[data-housing-apply]');
  },
  convert:(source,text)=>{if(enabled(source,generation)&&p.ports.price(text))p.ports.convert(source,text);}
 };
 const index=language==='jp'?2:language==='en'?1:0;
 const money=(value:number|null)=>value===null?c.unknown:new Intl.NumberFormat(language==='jp'?'ja-JP':language==='en'?'en-US':'ru-RU',{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
 const range=(value:HousingDisplayRange)=>value.high===null?`${c.from} ${money(value.low)}`:value.low===value.high?money(value.low):`${money(value.low)} – ${money(value.high)}`;
 const local=(values:readonly [string,string,string])=>values[index];
 const cityLabel=(value:string)=>Object.hasOwn(housingPlaceNames,value)?local(housingPlaceNames[value]!):p.ports.cityLabel(value,language)||value;
 const plan=p.ports.data.planning({type:ui.selected,rent:ui.fields.rent.value,city:ui.city,school:p.context.school?.name});
 return{ui,c,language,version:generation,data,item,stale,plan,summary:p.ports.data.planningTotal(plan,ui.fields.months.value),calculation:calculation(ui.fields).result,actions,money,range,local,cityLabel,canApply:Boolean(p.context.onApply)&&ui.city===p.ports.data.cityKey(p.context.city)};
}
export type HousingGuidePresentation=ReturnType<typeof useHousingGuide>;

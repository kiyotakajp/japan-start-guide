import {useRef,useLayoutEffect} from 'react';
import {useHousingGuide} from './guide-controller';
import type {HousingGuidePresentation} from './guide-controller';
import {housingTypes} from './copy';
import {PriceShortcut} from '../account/QuoteButton';
import type {HousingGuideProps} from './contract';
import type {HousingField} from './model';
function Link({label,href,p}:{label:string;href:string;p:HousingGuideProps}){
 return <a href={href} {...(href.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{p.ports.text(label,p.context.language??'ru')}</a>;
}
function Input({field,m,p}:{field:HousingField;m:HousingGuidePresentation;p:HousingGuideProps}){
 const ref=useRef<HTMLInputElement>(null),value=m.ui.fields[field];
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const change=()=>m.actions.input(field,node);node.addEventListener('input',change);return()=>node.removeEventListener('input',change);},[field,m.actions]);
 return <label>{p.ports.text(field==='rent'?m.c.monthly:m.c[field],m.language)}<input ref={node=>{ref.current=node;m.actions.register(field,node);}} type="number" min={field==='months'?'1':'0'} max={field==='months'?'72':'100000000'} step="1" inputMode="numeric" data-housing-input={field} placeholder={m.c.unknown} value={value.value} readOnly={field==='months'&&Boolean(p.context.months)} aria-invalid={value.invalid} onChange={()=>{}}/></label>;
}
function CityPicker({p,m}:{p:HousingGuideProps;m:HousingGuidePresentation}){
 const ref=useRef<HTMLSelectElement>(null);
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const change=()=>m.actions.city(node);node.addEventListener('change',change);return()=>node.removeEventListener('change',change);},[m.actions]);
 return <select ref={ref} data-housing-city="" disabled={Boolean(p.ports.data.cityKey(p.context.city))} value={m.ui.city} onChange={()=>{}}>{['',...p.ports.data.cities].map(city=><option key={city} value={city}>{city?m.cityLabel(city):m.c.choose}</option>)}</select>;
}
function Planning({p,m}:{p:HousingGuideProps;m:HousingGuidePresentation}){
 const{c,ui,plan,summary}=m,text=(value:string)=>p.ports.text(value,m.language),quote=(value:string)=><PriceShortcut text={value} quote={p.ports.price(value)} convert={m.actions.convert}/>;
 const costs=Object.entries(plan.costs) as [keyof typeof plan.costs,typeof plan.costs[keyof typeof plan.costs]][];
 return <div className="housing-planning">
  <h4>{text(c.planning)}</h4><p className="housing-muted">{text(c.planningNote)}</p>
  {p.ports.now()-Date.parse(plan.checked+'T00:00:00Z')>90*86400000&&<p className="housing-warning">{text(c.stale)}</p>}
  {plan.rent!==null&&<small>{text(c.planningRent.replace('{rent}',m.money(plan.rent)))}</small>}
  <dl className="housing-cost-lines">{costs.map(([key,cost])=>{const amount=cost?`≈ ${m.range(cost)}`:c.needsRent;return <div key={key} data-housing-cost={key}><dt>{text(c[key])}</dt><dd>{amount}{cost?.high===0?<small>{text(c.modelZero)}</small>:quote(amount)}</dd></div>;})}</dl>
  {summary&&<dl className="housing-plan-summary">{(['monthly','upfront','total'] as const).map(key=>{const duration=`${ui.fields.months.value} ${m.language==='jp'?'か月':m.language==='en'?'months':'мес.'}`,label=key==='monthly'?c.estimatedMonthly:key==='upfront'?c.estimatedUpfront:`${c.estimatedTotal} · ${duration}`,amount=`≈ ${m.range(summary[key])}`;return <div key={key}><dt>{text(label)}</dt><dd>{amount}{quote(amount)}</dd></div>;})}</dl>}
  <p className="housing-muted">{text(c.exclusions)}</p>
  <details><summary>{text(c.planningBasis)}</summary>{costs.filter((row):row is [typeof row[0],NonNullable<typeof row[1]>]=>Boolean(row[1])).map(([key,cost])=><p key={key}><strong>{`${c[key]}: `}</strong>{text(c[cost.basis])}</p>)}{plan.sources.map(source=><Link key={source.url} label={`${source.name} ↗`} href={source.url} p={p}/>)}<small>{`${c.checked}: ${plan.checked}`}</small></details>
 </div>;
}
function Example({p,m}:{p:HousingGuideProps;m:HousingGuidePresentation}){
 const{c,ui,item,stale,calculation,actions}=m,text=(value:string)=>p.ports.text(value,m.language),quote=(value:string)=><PriceShortcut text={value} quote={p.ports.price(value)} convert={actions.convert}/>;
 const amount=item?m.range(item):'',total=calculation?`${ui.estimated?'≈ ':''}${m.money(calculation.subtotal)}`:'';
 return <section className="housing-example">
  <h4>{text(c.types[housingTypes.indexOf(ui.selected)]!)}</h4>
  {item?[
   <p key="area" className="housing-muted">{text(m.local(item.area))}</p>,
   <strong key="amount" className="housing-price">{amount}{quote(amount)}</strong>,
   <small key="monthly">{text(c.monthly)}</small>,
   item.high!==null&&Number.isInteger(Number(p.context.months))&&Number(p.context.months)>0&&<p key="period">{`${c.period.replace('{n}',String(p.context.months))}: ${m.range({...item,low:item.low*Number(p.context.months),high:item.high*Number(p.context.months)})}`}</p>,
   <p key="method" className="housing-muted">{text(c[item.method])}</p>,
   !item.applicable&&<p key="school" className="housing-warning">{text(c.notSchool)}</p>,
   item.high===null&&<p key="lower" className="housing-warning">{text(c.onlyLower)}</p>,
   stale&&<p key="stale" className="housing-warning">{text(c.stale)}</p>,
   <Link key="source" label={c.source} href={item.url} p={p}/>,<small key="checked">{`${c.checked}: ${item.checked}`}</small>
  ]:<p>{text(c.none)}</p>}
  <Planning p={p} m={m}/>
  {ui.selected==='dorm'&&typeof p.context.school?.url==='string'&&/^https:\/\//.test(p.context.school.url)&&<Link label={c.schoolSite} href={p.context.school.url} p={p}/>}
  <details className="housing-calculator"><summary>{text(c.estimate)}</summary>
   <button type="button" className="btn btn-secondary" data-housing-fill="" onClick={event=>actions.fill(event.currentTarget)}>{text(c.estimateFill)}</button><p role="status">{ui.filled?text(c.estimateFilled):''}</p>
   <div className="housing-fields">{(['months','rent','utilities','management','fees','deposit'] as const).map(field=><Input key={field} field={field} m={m} p={p}/>)}</div>
   <p className="housing-muted">{text(c.utilitiesNote)}</p><p className="housing-muted">{text(c.draftNote)}</p>
   <div className="housing-totals" role="status">{calculation?[
    <span key="label">{text(calculation.complete?ui.estimated?c.estimatedTotal:c.total:c.incomplete)}</span>,
    <strong key="amount">{total}{quote(total)}</strong>,<p key="upfront">{`${c.upfront}: ${m.money(calculation.upfront)}`}</p>
   ]:<p>{text(c.invalid)}</p>}</div><p className="housing-muted">{text(c.formula)}</p>
  </details>
  <div className="housing-actions">{m.canApply?[
   <button key="apply" type="button" className="btn btn-secondary" data-housing-apply="" onClick={event=>actions.request(event.currentTarget)}>{text(c.apply)}</button>,<small key="transfer">{text(c.transfer)}</small>
  ]:p.context.routeUrl?<Link label={c.openRoute} href={p.context.routeUrl} p={p}/>:null}</div>
  <div className="housing-confirm" hidden={!ui.confirmOpen}>{ui.confirmation&&[
   <p key="message">{text(c.change.replace('{old}',m.money(ui.confirmation.oldRent)).replace('{new}',m.money(ui.confirmation.rent)))}</p>,
   <button key="yes" type="button" className="btn btn-primary" onClick={event=>actions.confirm(true,event.currentTarget)}>{text(c.confirm)}</button>,
   <button key="no" type="button" className="btn btn-secondary" onClick={event=>actions.confirm(false,event.currentTarget)}>{text(c.cancel)}</button>
  ]}</div><p role="status">{ui.applied?text(c.applied):''}</p>
 </section>;
}
export function HousingGuide(p:HousingGuideProps){
 const m=useHousingGuide(p),{c,ui,data}=m,text=(value:string)=>p.ports.text(value,m.language);
 const head=[<h3 key="title">{text(c.title)}</h3>,<p key="intro" className="housing-muted">{text(c.intro)}</p>];
 if(p.context.travel)return [...head,<p key="travel">{text(c.travel)}</p>,<Link key="link" label={c.tripLink} href="travel.html#tripBudgetCalculator" p={p}/>];
 const controls=<div key="controls" className="housing-controls"><label>{text(c.city)}<CityPicker p={p} m={m}/></label></div>;
 if(!ui.city)return [...head,controls];
 const statistic=data.statistic,links=[...data.platforms];
 if(m.item)links.unshift({name:new URL(m.item.url).hostname.replace(/^www\./,''),url:m.item.url,kind:m.item.method==='room'||m.item.method==='school'?'operator':'portal',cities:[],checked:m.item.checked});
 return [...head,controls,
  <div key="types" className="housing-types" role="group" aria-label={c.details}>{housingTypes.map((type,index)=>{const example=data.examples.find(row=>row.type===type&&row.applicable);return <button key={type} type="button" data-housing-type={type} aria-pressed={type===ui.selected} onClick={event=>m.actions.type(type,event.currentTarget)}><strong>{text(c.types[index]!)}</strong><span>{example?m.range(example):c.unknown}</span></button>;})}</div>,
  <Example key={`example:${m.version}`} p={p} m={m}/>,
  <details key="statistics" className="housing-statistic"><summary>{text(c.stats)}</summary>{statistic?[
   <p key="value">{`${m.cityLabel(statistic.area)} · ${m.money(statistic.amount)} / ${m.language==='jp'?'月':m.language==='en'?'month':'мес.'}`}</p>,
   <p key="note">{text(c.statsNote)}</p>,<Link key="source" label="JASSO · 2023 ↗" href={statistic.url} p={p}/>,<small key="checked">{`${c.checked}: ${statistic.checked}`}</small>
  ]:<p>{text(c.statisticMissing)}</p>}</details>,
  <details key="search" className="housing-search"><summary>{text(c.search)}</summary>{links.map((platform,index)=><div key={`${platform.url}:${index}`} className="housing-provider"><Link label={`${platform.name} ↗`} href={platform.url} p={p}/><small>{text(c[platform.kind])}</small></div>)}{!links.length&&<Link label="LIFULL HOME’S ↗" href="https://www.homes.co.jp/chintai/" p={p}/>}<p className="housing-muted">{text(c.safety)}</p></details>
 ];
}

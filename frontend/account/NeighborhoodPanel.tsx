import {useLayoutEffect,useRef} from 'react';
import type {ReactNode} from 'react';
import type {NeighborhoodPresentation} from './neighborhood-contract';
import type {NeighborhoodCategory} from './neighborhood-model';
import {readVisitorText} from '../visitor/ReadVisitorText';
import {visitorReadingText} from '../visitor/readings';

const marks={stations:'駅',supermarket:'食',pharmacy:'薬',convenience:'店',atm:'¥',post:'〒'} as const;
// Preserve the original native property contract, including DOM implementations
// that do not yet reflect these properties as attributes.
const schoolRef=(node:HTMLAnchorElement|null)=>{if(node)node.referrerPolicy='no-referrer';};
const addressRef=(node:HTMLInputElement|null)=>{if(node)node.spellcheck=false;};
function SchoolLink({href,children}:{href:string;children:ReactNode}){
  return <a href={href} className="neighborhood-link" target="_blank" rel="noopener noreferrer" ref={schoolRef}>{children}</a>;
}
function Field({label,children}:{label:string;children:ReactNode}){
  return <label className="account-field"><span>{label}</span>{children}</label>;
}
const controlledChange=()=>{};
function NativeSelect({focus,value,onValue,children}:{focus:string;value:string;onValue:(source:HTMLSelectElement)=>void;children:ReactNode}){
  const ref=useRef<HTMLSelectElement>(null);
  // React's change plugin depends on a bubbling native event, while retained
  // integrations also dispatch non-bubbling changes. This component owns one
  // direct subscription; React still owns the control and its selected value.
  useLayoutEffect(()=>{const node=ref.current;if(!node)return;const changed=()=>onValue(node);node.addEventListener('change',changed);return()=>node.removeEventListener('change',changed);},[onValue]);
  return <select ref={ref} data-neighborhood-focus={focus} value={value} onChange={controlledChange}>{children}</select>;
}
export function NeighborhoodPanel(p:NeighborhoodPresentation){
  const {copy:c,actions:a,stage,draft,selected,language}=p;
  const text=(value:string)=>readVisitorText(value,language);
  const button=(label:string,key:string,run:(source:HTMLButtonElement)=>void,className='btn btn-secondary',disabled=false)=>
    <button type="button" className={className} data-neighborhood-focus={key} disabled={disabled} onClick={event=>run(event.currentTarget)}>{label}</button>;
  const controls=<div className="neighborhood-controls">
    {p.routes.length>1&&<Field label={c.route}><NativeSelect focus="route" value={p.routeId} onValue={a.route}>{p.routes.map(route=><option key={route.id} value={route.id}>{visitorReadingText(route.title,language)}</option>)}</NativeSelect></Field>}
    {p.stages.length>1&&<Field label={c.stage}><NativeSelect focus="stage" value={stage?.identity??''} onValue={a.stage}>{p.stages.map(item=><option key={item.identity} value={item.identity}>{visitorReadingText(`${item.key==='first'?c.first:c.next} · ${item.name}`,language)}</option>)}</NativeSelect></Field>}
  </div>;
  const header=<header className="neighborhood-hero"><span className="neighborhood-kicker">{c.kicker}</span><h2>{c.hero}</h2><p>{c.intro}</p></header>;
  if(!stage)return <>{header}{p.routes.length>1&&controls}<section className="neighborhood-card"><p>{c.empty}</p><a href="personal-route.html" className="btn btn-primary">{c.choose}</a></section></>;
  return <>{header}{(p.routes.length>1||p.stages.length>1)&&controls}
    <section className="neighborhood-card neighborhood-campus">
      <span className="neighborhood-kicker">{stage.key==='first'?c.first:c.next}</span><h3>{text(stage.name)}</h3>
      {stage.official&&<SchoolLink href={stage.official}>{c.official}</SchoolLink>}
      <Field label={c.campus}><NativeSelect focus="campus" value={draft.campus} onValue={a.campus}>
        {stage.campuses.length>0&&<><option value="">{c.pick}</option>{stage.campuses.map(campus=><option key={campus.id} value={campus.id}>{visitorReadingText(campus.name,language)}</option>)}</>}
        <option value="manual">{c.manualOption}</option>
      </NativeSelect></Field>
      {stage.campuses.length>1&&<p className="neighborhood-muted">{c.multi}</p>}
      {stage.campuses.length===0&&<p className="neighborhood-muted">{c.missing}</p>}
      {draft.campus==='manual'&&<><AddressField key={'address:'+p.draftKey} presentation={p} field="address"/><p id="neighborhoodAddressHint" className="neighborhood-muted">{c.addressHint}</p><p className="neighborhood-muted">{c.privateSource}</p></>}
      {stage.key==='first'&&p.hasSchoolAddress&&<>{button(c.schoolImport,'import-school',a.importSchool)}<p className="neighborhood-muted">{c.schoolImportHint}</p></>}
      {selected?<><p className="neighborhood-campus-name">{text(selected.name)}</p><p className="neighborhood-address">{text(selected.address)}</p><div className="neighborhood-source"><SchoolLink href={selected.source}>{c.source}</SchoolLink><small>{c.verified.replace('{date}',selected.checked)}</small></div></>:draft.campus!=='manual'&&<p className="neighborhood-muted">{c.pending}</p>}
      <p className="neighborhood-muted">{c.check}</p>{button(c.onMap,'campus-map',source=>a.map(source,{kind:'campus'}),'btn btn-secondary',!p.destinationValid)}
    </section>
    <div className="neighborhood-columns"><div className="neighborhood-local">
      <section className="neighborhood-card"><h3>{c.stations}</h3>
        {selected?.stations.length?<><p className="neighborhood-muted">{c.stationHint}</p><ul className="neighborhood-stations">{selected.stations.map(station=><li key={station.query}><strong>{text(station.name)}</strong><span>{c.minutes.replace('{minutes}',new Intl.NumberFormat(language==='jp'?'ja':language).format(station.minutes))}</span><div className="neighborhood-station-actions">{button(c.stationMap,`station-${station.query}`,source=>a.map(source,{kind:'station',station}),'neighborhood-text-button')}<SchoolLink href={station.source}>{c.stationSource}</SchoolLink></div></li>)}</ul></>:<p className="neighborhood-muted">{c.noStations}</p>}
      </section>
      <section className="neighborhood-card"><h3>{c.nearby}</h3><p className="neighborhood-muted">{c.nearbyHint}</p><div className="neighborhood-places">{(Object.keys(marks) as NeighborhoodCategory[]).map(category=><button key={category} type="button" className="neighborhood-place" data-neighborhood-focus={`nearby-${category}`} disabled={!p.destinationValid} onClick={event=>a.map(event.currentTarget,{kind:'nearby',category})}><span className="neighborhood-place-icon" aria-hidden="true">{marks[category]}</span><span>{c[category==='stations'?'stationsCategory':category]}</span></button>)}</div></section>
    </div><div className="neighborhood-side">
      <section className="neighborhood-card neighborhood-commute"><h3>{c.commute}</h3><p className="neighborhood-muted">{c.commuteHint}</p>
        <AddressField key={'origin:'+p.draftKey} presentation={p} field="origin"/>
        {p.hasHousingAddress&&button(c.housingImport,'import-housing',a.importHousing)}
        <Field label={c.mode}><NativeSelect focus="mode" value={draft.mode} onValue={a.mode}>{(['transit','walking','bicycling'] as const).map(mode=><option key={mode} value={mode}>{c[mode]}</option>)}</NativeSelect></Field>
        {button(c.directions,'directions',source=>a.map(source,{kind:'directions'}),'btn btn-primary',!p.destinationValid||!p.originValid)}
      </section>
      <section className="neighborhood-card neighborhood-privacy"><p>{c.privacy}</p>{button(c.clear,'clear',a.clear)}</section>
    </div></div>
    <p className="neighborhood-status" role="status" aria-live="polite">{p.notice?c[p.notice]:''}</p>
  </>;
}
function AddressField({presentation:p,field}:{presentation:NeighborhoodPresentation;field:'address'|'origin'}){
  // Keep the browser's live text/caret through locale and validity refreshes.
  // The parent changes draftKey only for an explicit import/clear or scope change.
  const initial=useRef(p.draft[field]).current,c=p.copy;
  return <Field label={field==='address'?c.manual:c.origin}><input type="text" maxLength={400} defaultValue={initial} autoComplete="off" ref={addressRef} data-neighborhood-focus={field}
    {...(field==='address'?{'aria-describedby':'neighborhoodAddressHint'}:{placeholder:c.originPlaceholder})}
    onInputCapture={event=>p.actions.edit(field,event.currentTarget)}/></Field>;
}

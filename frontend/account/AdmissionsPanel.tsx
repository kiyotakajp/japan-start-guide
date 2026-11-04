import {useRef} from 'react';
import type {ReactNode} from 'react';
import {NativeSelect} from './NativeSelect';
import type {AdmissionCard} from './admissions-model';
import type {AdmissionField,AdmissionsPresentation} from './admissions-contract';

function Link({href,children}:{href:string;children:ReactNode}){
  return <a href={href} className="planner-link" {...(href.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{children}</a>;
}
function Field({label,children,className='account-field'}:{label:string;children:ReactNode;className?:string}){
  return <label className={className}><span>{label}</span>{children}</label>;
}
export function AdmissionsPanel(p:AdmissionsPresentation){
  const {copy:c,actions:a}=p;
  const button=(label:string,key:string,run:(source:HTMLButtonElement)=>void,className='btn btn-secondary',disabled=p.busy||p.loading)=>
    <button type="button" className={className} data-admission-focus={key} disabled={disabled} onClick={event=>run(event.currentTarget)}>{label}</button>;
  const initial=<><section className="admissions-hero admissions-card"><span className="admissions-kicker">01 — 05</span><h2>{c.hero}</h2><p>{c.intro}</p><div className="admissions-actions">
    {button(c.add,'add',a.add,'btn btn-primary',p.busy||p.loading||!p.loaded)}{button(c.refresh,'refresh',a.refresh)}
  </div></section><p className="admissions-status" role={['conflict','error','limit'].includes(p.message)?'alert':'status'}>{p.message?c[p.message]:''}</p>
    {p.message==='conflict'&&button(c.reload,'reload',a.reload)}
    {p.loading&&<p className="planner-muted">{c.loading}</p>}
    {p.loadError&&<><p className="admissions-warning">{c.loadError}</p>{button(c.retry,'retry',a.retry)}</>}
  </>;
  if(!p.loaded)return initial;
  return <>{initial}
    {p.suggestions.length>0&&!p.editor&&<Field label={c.fromSaved} className="account-field admissions-source"><NativeSelect surface="admission" focus="source" value="" disabled={p.busy||p.loading} onValue={a.source}><option value="">{c.choose}</option>{p.suggestions.map((value,index)=><option key={index} value={String(index)}>{p.plainText([value.schoolName,value.city].filter(Boolean).join(' · '))}</option>)}</NativeSelect><small>{c.sourceHint}</small></Field>}
    {p.editor&&<Editor key={p.editor.serial} presentation={p} button={button}/>}
    <div className="admissions-filters"><Field label={c.search}><Search initial={p.search} presentation={p}/></Field><Field label={c.stage}><NativeSelect surface="admission" focus="filter" value={p.filter} onValue={a.filter}><option value="">{c.all}</option>{p.stages.map(stage=><option key={stage} value={stage}>{c[stage]}</option>)}</NativeSelect></Field></div>
    <p className="planner-muted">{c.count.replace('{count}',String(p.items.length))}</p>
    <div className="admissions-list">{p.shown.map(card=><Card key={card.id} item={card} presentation={p} button={button}/>)}</div>
    {p.items.length===0?<section className="admissions-card admissions-empty"><h2>{c.empty}</h2><p>{c.emptyHint}</p></section>:p.shown.length===0&&<p>{c.noMatches}</p>}
    <aside className="admissions-disclaimer"><p>{c.disclaimer}</p><p>{c.noReminders}</p><div className="admissions-actions"><Link href="guide.html#admission">{c.guide}</Link><Link href="https://www.studyinjapan.go.jp/en/planning/flow-chart/">{c.flow}</Link></div></aside>
  </>;
}
type Button=(label:string,key:string,run:(source:HTMLButtonElement)=>void,className?:string,disabled?:boolean)=>ReactNode;
function Search({initial,presentation:p}:{initial:string;presentation:AdmissionsPresentation}){
  const value=useRef(initial).current;
  return <input type="search" maxLength={180} defaultValue={value} data-admission-focus="search" onInputCapture={event=>p.actions.search(event.currentTarget)}/>;
}
function Editor({presentation:p,button}:{presentation:AdmissionsPresentation;button:Button}){
  const {copy:c,actions:a}=p,editor=p.editor!;
  const fields:readonly (readonly [AdmissionField,'text'|'url'|'select'|'date'|'textarea',number?])[]=[['schoolName','text',180],['city','text',120],['program','text',180],['schoolUrl','url',2048],['stage','select'],['deadlineDate','date'],['deadlineSource','text',300],['nextAction','text',240],['nextActionDate','date'],['notes','textarea',2000]];
  return <section className="admissions-editor admissions-card"><h2 id="admissionEditorTitle" tabIndex={-1}>{editor.version===null?c.newTitle:c.editTitle}</h2>
    <form className="admissions-fields" onSubmitCapture={event=>{event.preventDefault();a.submit(event.currentTarget,(event.nativeEvent as SubmitEvent).submitter);}}>
      <Catalogue presentation={p}/>
      {fields.map(([name,type,max])=><EditorField key={`${name}:${['schoolName','city','schoolUrl'].includes(name)?editor.schoolRevision:0}`} presentation={p} name={name} type={type} {...(max?{max}:{})}/>)}
      <p className="admissions-wide planner-muted">{c.privacy}</p><div className="admissions-actions admissions-wide"><button type="submit" className="btn btn-primary" data-admission-focus="save" disabled={p.busy||p.loading||editor.conflict}>{p.busy?c.saving:c.save}</button>{button(c.cancel,'cancel',a.cancel)}</div>
    </form>
  </section>;
}
function EditorField({presentation:p,name,type,max}:{presentation:AdmissionsPresentation;name:AdmissionField;type:'text'|'url'|'select'|'date'|'textarea';max?:number}){
  const initial=useRef(p.editor!.value[name]??'').current,c=p.copy,disabled=p.busy||p.loading;
  const props={name,disabled,'data-admission-focus':name,ref:(node:HTMLInputElement|HTMLTextAreaElement|null)=>{if(node)node.autocomplete='off';}};
  const required=name==='schoolName'||name==='deadlineSource'&&Boolean(p.editor!.value.deadlineDate)||name==='nextAction'&&Boolean(p.editor!.value.nextActionDate);
  const input=type==='select'?<NativeSelect surface="admission" focus={name} name={name} autocomplete="off" value={p.editor!.value.stage} disabled={disabled} onValue={source=>p.actions.field(name,source)}>{p.stages.map(stage=><option key={stage} value={stage}>{c[stage]}</option>)}</NativeSelect>
    :type==='textarea'?<textarea {...props} maxLength={max} defaultValue={initial} onInputCapture={event=>p.actions.field(name,event.currentTarget)}/>
    :<input {...props} type={type} {...(max?{maxLength:max}:{})} defaultValue={initial} required={required}
      {...(name==='schoolUrl'?{pattern:'https://.*'}:name==='deadlineDate'?{'aria-describedby':'admissionDeadlineHint'}:name==='deadlineSource'?{placeholder:c.deadlineSourceHint}:{})}
      onInputCapture={event=>p.actions.field(name,event.currentTarget)}/>;
  return <Field label={c[name]} className={`account-field${['deadlineSource','notes','nextAction'].includes(name)?' admissions-wide':''}`}>{input}{name==='deadlineDate'&&<small id="admissionDeadlineHint">{c.deadlineHint}</small>}</Field>;
}
function Catalogue({presentation:p}:{presentation:AdmissionsPresentation}){
  const c=p.copy,editor=p.editor!,picker=editor.picker,choices=p.choices;
  if(!choices.length)return <fieldset className="admissions-catalogue admissions-wide"><legend>{c.catalogueTitle}</legend><p className="planner-muted">{c.catalogueMissing}</p></fieldset>;
  const city=(value:string)=>p.catalogue?.cityLabel(value,p.language)??value;
  const fold=(value:string)=>value.toLocaleLowerCase().replace(/ё/g,'е').trim();
  const filtered=choices.filter(choice=>(!picker.type||choice.type===picker.type)&&(!picker.city||choice.city===picker.city)&&fold([choice.schoolName,choice.city,city(choice.city)].join(' ')).includes(fold(picker.query)));
  const current=choices.find(choice=>choice.schoolName===editor.value.schoolName&&choice.city===editor.value.city&&choice.schoolUrl===p.safeUrl(editor.value.schoolUrl));
  const label=(choice:typeof choices[number])=>[choice.schoolName,city(choice.city),c[choice.type]].join(' · ');
  const options:[string,string][]=[['',c.choose],...filtered.map(choice=>[choice.key,label(choice)] as [string,string])];
  if(current&&!filtered.includes(current))options.splice(1,0,[current.key,`${c.catalogueCurrent}: ${label(current)}`]);
  const select=(title:string,key:'type'|'city'|'school',values:readonly (readonly [string,string])[],value:string)=><Field label={title}><NativeSelect surface="admission" focus={`catalogue-${key}`} value={value} disabled={p.busy||p.loading} onValue={source=>p.actions.picker(key,source)}>{values.map(([value,text])=><option key={value} value={value}>{p.plainText(text)}</option>)}</NativeSelect></Field>;
  return <fieldset className="admissions-catalogue admissions-wide"><legend>{c.catalogueTitle}</legend><p className="planner-muted">{c.catalogueHint}</p><div className="admissions-catalogue-filters">
    {select(c.catalogueType,'type',[['',c.catalogueAllTypes],...(['language','college','university'] as const).map(type=>[type,c[type]] as const)],picker.type)}
    {select(c.catalogueCity,'city',[['',c.catalogueAllCities],...[...new Set(choices.map(choice=>choice.city))].sort((a,b)=>city(a).localeCompare(city(b))).map(value=>[value,city(value)] as const)],picker.city)}
    <Field label={c.catalogueSearch}><CatalogueSearch presentation={p}/></Field>
  </div>{select(c.catalogueSchool,'school',options,current?.key??'')}{!filtered.length&&<p className="planner-muted">{c.catalogueEmpty}</p>}{editor.schoolChanged&&<p className="admissions-warning">{c.catalogueChanged}</p>}</fieldset>;
}
function CatalogueSearch({presentation:p}:{presentation:AdmissionsPresentation}){
  const value=useRef(p.editor!.picker.query).current;
  return <input type="search" maxLength={180} defaultValue={value} disabled={p.busy||p.loading} data-admission-focus="catalogue-search" onInputCapture={event=>p.actions.picker('query',event.currentTarget)}/>;
}
function Card({item,presentation:p,button}:{item:AdmissionCard;presentation:AdmissionsPresentation;button:Button}){
  const value=item.details,c=p.copy,index=p.stages.indexOf(value.stage),url=p.safeUrl(value.schoolUrl);
  return <article className="admissions-card" data-admission-id={item.id}><div className="admissions-card-head"><div><h2>{p.text(value.schoolName)}</h2>{(value.city||value.program)&&<p className="planner-muted">{p.text([value.city,value.program].filter(Boolean).join(' · '))}</p>}</div><span className="admissions-stage">{c[value.stage]}</span></div>
    <ol className="admissions-rail" aria-label={c.stage}>{p.stages.map(stage=><li key={stage} {...(stage===value.stage?{'aria-current':'step' as const}:{})}>{c[stage]}</li>)}</ol>
    <div className="admissions-facts"><section><h3>{value.nextAction?c.ownStep:c.suggestedStep}</h3><p>{p.text(value.nextAction||c.suggested[index]||'')}</p>{value.nextActionDate&&<><p className="admissions-date">{p.dateText(value.nextActionDate)}</p>{value.nextActionDate<=p.today&&<p className="admissions-warning">{value.nextActionDate===p.today?c.today:c.stepOverdue}</p>}</>}</section>
      <section><h3>{c.deadlineDate}</h3><p className="admissions-date">{value.deadlineDate?p.dateText(value.deadlineDate):c.noDeadline}</p>{value.deadlineDate&&<><p className="planner-muted">{p.text(c.confirmedBy.replace('{source}',value.deadlineSource))}</p>{value.stage!=='response'&&value.stage!=='submitted'&&value.deadlineDate<=p.today&&<p className="admissions-warning">{value.deadlineDate===p.today?c.today:c.past}</p>}</>}</section></div>
    {value.notes&&<section className="admissions-notes"><h3>{c.notes}</h3><p>{p.text(value.notes)}</p></section>}
    <div className="admissions-actions">{button(c.edit,`edit:${item.id}`,source=>p.actions.edit(source,item.id))}{button(c.remove,`delete:${item.id}`,source=>p.actions.remove(source,item.id),'btn btn-quiet')}{url&&<Link href={url}>{c.official}</Link>}</div>
  </article>;
}

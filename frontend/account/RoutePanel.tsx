import {useLayoutEffect,useRef} from 'react';
import type {ReactNode} from 'react';
import {NativeSelect} from './NativeSelect';
import {TripBudgetSummary,WorkBudgetSummary} from './BudgetSummaries';
import {QuoteButton} from './QuoteButton';
import {routeCompactCopy} from './route-copy';
import type {RoutePresentation,RouteTask,RouteFact} from './route-contract';

const string=(value:unknown)=>String(value);
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const locales={ru:'ru-RU',en:'en-US',jp:'ja-JP'} as const;
export function RoutePanel({p}:{p:RoutePresentation}):ReactNode{
  const c=p.copy,v=routeCompactCopy[p.language],context=p.context;
  const heading=<h2 key="heading" id="accountRouteHeading">{c.heading}</h2>;
  if(!context)return[heading,<div key="empty" className="account-route-empty"><img src="assets/images/ui/site-background.webp" alt="" width={140} height={140}/><div><p>{c.empty}</p><a href="personal-route.html" className="btn btn-primary">{c.create}</a></div></div>];
  const{route,m,a,state,trip,study,work,path,budget}=context,lang=p.language,read=(value:string)=>p.ports.text(value,lang);
  const month=(value:unknown)=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(string(value))?new Intl.DateTimeFormat(locales[lang],{year:'numeric',month:'long'}).format(new Date(`${value}-01T12:00:00`)):c.unknown;
  const stage=p.stages[p.selectedStage]!,school=study?p.models.study.schools(p.models.catalogue).find(school=>school.id===state?.school):undefined;
  const firstTitle=study&&school?`${p.models.catalogue.campusName(school,state?.city)} · ${state?.months} ${c.month}`:p.title;
  const tripDates=trip?(p.models.tripBudget!.day(trip.state.start)!==null&&p.models.tripBudget!.day(trip.state.end)!==null?`${new Intl.DateTimeFormat(locales[lang]).format(new Date(`${trip.state.start}T12:00:00`))} – ${new Intl.DateTimeFormat(locales[lang]).format(new Date(`${trip.state.end}T12:00:00`))}`:month(trip.state.month)):'';
  const city=p.models.catalogue.cityLabel(stage.city,lang)||c.unknown,photo=p.ports.photo(stage.city),nearby=study?p.ports.neighborhood():null;
  const career=Boolean(study&&a.careerPlan?.enabled===true&&p.models.career?.summary(state!,{...a,goal:m.goal},lang));
  const pathWords=p.models.continuation?.copy[lang]??p.models.continuation?.copy.en??{};
  const amount=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?p.ports.money(value,'JPY'):c.unknown;
  const range=(low:unknown,high:unknown)=>typeof low==='number'&&low!==high?`${amount(low)} – ${amount(high)}`:amount(high);
  const facts:RouteFact[]=[{name:c.city,value:p.models.catalogue.cityLabel(study?state?.city:a.city,lang)||c.unknown},{name:c.start,value:month(study?state?.start:a.targetDate)}];
  if(study||m.goal==='travel')facts.push({name:c.duration,value:`${study?state?.months:a.tripDays} ${study?c.month:c.days}`});
  if(path)facts.push({name:pathWords.next??'',value:path.name||c.unknown},{name:pathWords.finish??'',value:month(path.end)});
  if(!trip&&!work){
    if(budget){facts.push({name:path?(budget.complete?pathWords.total:pathWords.partial)??'':budget.complete?c.total:c.partial,value:range(budget.totalLow,budget.total),kind:'total'});
      if(budget.version===1)facts.push({name:budgetLabels[lang][0],value:range(budget.startupLow,budget.startup)});
      facts.push({name:c.monthly,value:state?.rent===null||state?.living===null?c.unknown:amount(budget.monthly)},{name:c.funds,value:amount(state?.funds)});if(budget.complete)facts.push({name:c.gap,value:amount(budget.gap)});
    }else facts.push({name:c.budget,value:amount(a.budget)});
  }
  const estimatePreview=budget&&Number.isFinite(budget.total)?`${budget.complete?v.estimate:v.incomplete}: ${Number.isFinite(budget.totalLow)?`${amount(budget.totalLow===budget.total?budget.total:budget.totalLow)}${budget.totalLow!==budget.total?` – ${amount(budget.total)}`:''}`:amount(budget.total)}`:'';
  const tasks=p.tasks,done=tasks.items.filter(task=>task.completed).length,next=tasks.items.find(task=>!task.completed),progressLabel=`${c.progress} · ${done} / ${tasks.expected} ${c.done}`;
  const source=p.models.workGuide?.sources[a.workTarget==='ssw'?'ssw':'statuses'][1];
  return[
    heading,
    <label className="account-field" hidden={p.routes.length===1} key="select">{c.choose}<NativeSelect surface="route" focus="select" value={route.itemKey} onValue={p.actions.select}>{p.routes.map(item=><option key={item.itemKey} value={item.itemKey}>{c.types[item.metadata.goal]}</option>)}</NativeSelect></label>,
    <div className="account-route-destination" id="accountStagePreview" key="preview">{photo&&<RoutePhoto photo={photo}/>}<div className="account-destination-copy">
      <span className="account-destination-type">{read(stage.typeLabel)}</span><h3>{read(trip?`${p.models.catalogue.cityLabel(p.destination,lang)||c.unknown} · ${trip.days??'—'} ${c.days}`:p.selectedStage===0?firstTitle:stage.name)}</h3>
      <p className="account-destination-city">{read(trip?tripDates:`${city}${stage.start?` · ${month(stage.start)}`:''}`)}</p><p className="account-stage-note" hidden={p.selectedStage===0||!stage.note}>{p.selectedStage===0?'':read(stage.note)}</p>
      <a href={`personal-route.html?saved=${m.goal}${study?'&edit=study':''}#result`} className="btn btn-primary" data-route-focus="edit">{study?c.edit:c.open}</a>{nearby&&<a href="#neighborhood" className="btn btn-secondary account-neighborhood-entry" data-route-focus="neighborhood">{nearby}</a>}
    </div><span className="site-sr-only" aria-live="polite">{read(p.announcement)}</span></div>,
    p.stages.length>1?<details className="planner-disclosure" data-route-section="stages" open={p.details.get('stages')??false} key="stages" onToggle={event=>{if(event.target===event.currentTarget)p.actions.disclosure('stages',event.currentTarget);}}><summary>{v.stages}</summary><p className="account-stage-hint">{{ru:'Нажми на этап, чтобы посмотреть его',en:'Select a stage to explore it',jp:'段階を選んで内容を確認'}[lang]}</p><ol className="account-route-stages" aria-label={v.stages}>{p.stages.map((item,index)=><li data-stage-type={item.type} key={index}><button type="button" className="account-stage-button" data-route-focus={`stage-${index}`} aria-controls="accountStagePreview" aria-pressed={index===p.selectedStage?'true':'false'} onClick={event=>p.actions.stage(index,event.currentTarget)}><span className="account-stage-number">{String(index+1).padStart(2,'0')}</span><div><span className="account-stage-type">{read(item.typeLabel)}</span><strong>{read(item.name)}</strong>{item.note&&<small>{read(item.note)}</small>}</div></button></li>)}</ol></details>:null,
    career?<p className="planner-muted" key="career">{v.careerCosts}</p>:null,
    path&&path.status!=='ready'?<p className="planner-balance-note" key="warning">{path.status==='overlap'?pathWords.overlap:pathWords.incomplete}</p>:null,
    <details className="planner-disclosure" data-route-section="estimate" key="estimate" open={p.details.get('estimate')??false} onToggle={event=>{if(event.target===event.currentTarget)p.actions.disclosure('estimate',event.currentTarget);}}>
      <summary data-route-focus="estimate">{v.details}{estimatePreview&&<span className="account-estimate-preview">{estimatePreview}</span>}</summary><p className="planner-muted">{v.separation}</p>
      {path&&<p className="planner-muted">{path.status==='overlap'?pathWords.overlap:path.status!=='ready'?pathWords.incomplete:pathWords.planNote}</p>}
      {trip&&p.models.tripPlan?<TripBudgetSummary key={`${route.id}:${lang}`} data={trip} copy={p.models.tripPlan.copy[lang]} language={lang} text={p.ports.text} price={value=><QuoteButton text={value} p={p}/>}/>:null}
      {trip?.route&&p.models.tripPlan?<Itinerary key={`itinerary:${route.id}:${lang}`} data={trip.route} title={p.models.tripPlan.copy[lang].itinerary} language={lang}/>:null}
      {work&&p.models.workPlan?<WorkBudgetSummary key={`${route.id}:${lang}`} data={work} copy={p.models.workPlan.copy[lang]} language={lang} text={p.ports.text} price={value=><QuoteButton text={value} p={p}/>}/>:null}
      {work&&p.models.workGuide&&<details key={`requirements:${route.id}:${lang}`}><summary>{p.models.workGuide.copy[lang].requirements}</summary><p>{read(p.models.workGuide.languageAdvice(a,lang))}</p><a href={source} target="_blank" rel="noopener noreferrer">{p.models.workGuide.copy[lang].source}</a></details>}
      {!work&&!trip&&budget?.version===1&&<p className="planner-muted">{budgetLabels[lang][1]}</p>}
      {!work&&!trip&&<dl className="account-route-facts">{facts.map((fact,index)=><div key={index} {...(fact.kind?{'data-fact':fact.kind}:{})}><dt>{fact.name}</dt><dd>{read(fact.value)}<QuoteButton text={fact.value} p={p}/></dd></div>)}</dl>}
      <div className="account-route-actions">{budget?.complete&&<button type="button" className="btn btn-secondary" data-route-focus="goal" onClick={event=>p.actions.goal(event.currentTarget)}>{c.goal}</button>}</div>
      {!trip&&!work&&<p className="planner-muted">{c.note}</p>}{budget?.complete&&<p className="planner-muted">{c.goalNote}</p>}
    </details>,
    <details className="planner-disclosure" data-route-section="preparation" key="preparation" open={p.details.get('preparation')??false} onToggle={event=>{if(event.target===event.currentTarget)p.actions.disclosure('preparation',event.currentTarget);}}><summary data-route-focus="preparation">{progressLabel}</summary><progress className="planner-progress" max={tasks.expected} value={done} aria-label={progressLabel}/><div className="account-step-rail" aria-hidden="true">{p.ports.stepStates(tasks.keys.map(key=>tasks.items.find(task=>task.itemKey===key)?.completed)).map((step,index)=><span data-state={step.state} key={index}>{step.label}</span>)}</div>
      {!next&&<p>{tasks.items.length<tasks.expected?c.missing:c.complete}</p>}{next&&tasks.items.length<tasks.expected&&<p className="planner-muted">{c.missing}</p>}
      {tasks.items.map(task=><TaskRow key={task.id} task={task} focus={task===next?'next':task.id} presentation={p}/>)}<p className="planner-muted">{c.scope}</p>
    </details>
  ];
}
const budgetLabels={ru:['Подготовить к приезду · часть бюджета','Оценка пересчитана по сохранённым настройкам и текущему справочнику. Это не подтверждённый счёт.'],en:['Prepare before arrival · part of budget','Estimate recalculated from saved settings and the current catalogue, not a confirmed invoice.'],jp:['来日前の準備資金・総予算の一部','保存した設定と現在の資料による再計算です。確定した請求額ではありません。']} as const;
function RoutePhoto({photo}:{photo:{src:string;width:number;height:number}}){
  const ref=useRef<HTMLImageElement>(null);
  // Same native properties as the original helper, including hosts that do not
  // reflect these newer properties as attributes. React owns the element.
  useLayoutEffect(()=>{if(ref.current){ref.current.loading='lazy';ref.current.decoding='async';}},[]);
  return <img className="account-city-image" src={photo.src} alt="" width={photo.width} height={photo.height} ref={ref}/>;
}
function Itinerary({data,title,language}:{data:Record<string,unknown>;title:string;language:'ru'|'en'|'jp'}){
  const plan=record(data.plan)[language],name=record(data.title)[language];if(!Array.isArray(plan))return null;
  return <details className="planner-disclosure"><summary>{title}</summary><p>{string(name)}</p><ol>{plan.map((item,index)=>{const row=record(item);return <li key={index}>{`${row.day}: ${row.text}`}</li>;})}</ol></details>;
}
function TaskRow({task,focus,presentation:p}:{task:RouteTask;focus:string;presentation:RoutePresentation}){
  const ref=useRef<HTMLInputElement>(null),changed=p.actions.task;
  // Real clicks/keyboard changes use React onChange before controlled-value
  // restoration. The direct subscription also accepts retained non-bubbling
  // change integrations; the controller deduplicates their pending intent.
  useLayoutEffect(()=>{const input=ref.current;if(!input)return;const listener=()=>changed(task,input);input.addEventListener('change',listener);return()=>input.removeEventListener('change',listener);},[changed,task]);
  const title=p.ports.taskTitle?.(task,p.language)??task.title;
  const overdue=!task.completed&&task.dueDate&&task.dueDate.slice(0,10)<p.ports.today();
  return <article className={`account-list-item${task.completed?' is-complete':''}`} data-task-id={task.id}><input type="checkbox" className="account-check-toggle" checked={p.pending.get(task.id)??Boolean(task.completed)} disabled={p.pending.has(task.id)} aria-label={title} data-route-task={task.id} data-route-focus={focus} ref={ref} onChange={event=>changed(task,event.currentTarget)}/><div className="account-list-copy"><strong>{p.ports.text(title,p.language)}<QuoteButton text={title} p={p}/></strong>{task.dueDate&&<small {...(overdue?{className:'planner-overdue'}:{})}>{`${p.ports.taskWord(overdue?'overdue':'duePrefix')} · ${p.ports.date(task.dueDate)}`}</small>}</div></article>;
}

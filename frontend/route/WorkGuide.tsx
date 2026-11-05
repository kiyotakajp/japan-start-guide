import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {useRef} from 'react';
import { workGuideParts, workGuideView } from './work-guide';
import type { WorkGuideData, WorkGuidePart, WorkGuidePatch, WorkGuideView } from './work-guide';

function Links({ values }: { values: { title: string; url: string }[] }) {
  return <>{values.map((link, index) => <a key={`${link.url}:${index}`} href={link.url} target="_blank" rel="noopener noreferrer">{link.title}</a>)}</>;
}
type Props = { data: WorkGuideData; disabled: boolean; onChange: (value: WorkGuidePatch) => void };
function content({ data, disabled, onChange }: Props): Record<WorkGuidePart, ReactNode> {
  const { copy: c, value, profile } = data, view = workGuideView(data);
  const external = (key: string, title?: string) => {
    const item = data.sources[key];
    return item ? <a key={key} href={item[1]} target="_blank" rel="noopener noreferrer">{title ?? item[0]}</a> : null;
  };
  const picker = <div className="work-route-options">{data.paths.items.filter(item => !data.excludeTargets.includes(item.id)).map(item => <article key={item.id}>
    <h4>{item.title}</h4><p>{c.paths[item.id][1]}</p>
    {!view.chosen && item.id === view.recommended && <p className="work-note">{item.id === 'company' ? c.suggestedDegree : c.suggestedPractical}</p>}
    <button type="button" className="btn btn-secondary" data-work-choose={item.id} aria-pressed={item.id === value.workTarget} disabled={disabled}
      onClick={() => { if (!disabled) onChange({ workTarget: item.id, workSector: item.id === value.workTarget ? value.workSector : 'undecided' }); }}>{c.choose}</button>
  </article>)}</div>;
  return {
    heading: c.heading,
    reviewed: `${c.checked}: ${data.checked}`,
    note: c.note,
    requirements: <>
      <h4>{view.chosen ? c.requirements : c.compare}</h4>
      {!view.chosen ? picker : <>
        {view.explanation && <details className="work-fold work-beginner-result"><summary>{data.overview}</summary>
          {view.explanation.blocks.map(block => <div className="work-explanation" key={block.key}><h4>{block.title}</h4><p>{block.text}</p></div>)}
        </details>}
        <details className="work-glossary"><summary>{data.paths.terms}</summary>
          {data.paths.glossary.map((line, index) => <p key={index}>{line}</p>)}<Links values={data.paths.glossarySources}/>
        </details>
        <p className="work-selected">{view.chosen[0]}</p><ul>{view.chosen[2].map((line, index) => <li key={index}>{line}</li>)}</ul><p>{view.advice}</p>
        {['none', 'n5'].includes(profile.japanese) && <p className="work-note">{c.lower}</p>}
        {view.cautions.company!==null && <p className="work-caution">{view.cautions.company}</p>}
        {value.workTarget === 'ssw' && <>
          {!data.externalSectorPicker && <label>{c.sectorQuestion[0]}<select data-work-sector="" value={value.workSector} disabled={disabled}
            onChange={event => { if (!disabled) onChange({ workSector: event.currentTarget.value }); }}>
            {data.sectorOptions.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>}
          {view.field && <section className="work-selected-field"><h4>{data.fieldHeading}</h4>
            {view.field.paragraphs.map((line, index) => <p key={index} className={line.caution ? 'work-caution' : undefined}>{line.text}</p>)}
            <a href={view.field.url} target="_blank" rel="noopener noreferrer">{data.sectors.official}</a>
          </section>}
          {view.cautions.family!==null && <p className="work-caution">{view.cautions.family}</p>}
          {external('ssw', c.allSectors)}
        </>}
        <div className="work-links">{view.sources.map(key => external(key))}</div>
      </>}
    </>,
    other: view.chosen ? <><summary>{c.other}</summary>{picker}</> : null,
    search: <><summary>{c.search}</summary>
      <p>{view.city}</p><p>{c.abroad}</p>{view.boards.map(([key, description]) => <div className="work-search-item" key={key}>{external(key)}<p>{description}</p></div>)}
      <a className="btn btn-secondary" href="guide.html#job-search">{view.guideTitles[0]} ↗</a>
    </>,
    documents: <><summary>{c.documents}</summary>
      <p>{c.docText}</p><p>{value.workTarget === 'baito' ? c.paths.baito[2][0] : c.process}</p>{external(value.workTarget === 'baito' ? 'baito' : 'procedure')}
      <a className="btn btn-secondary" href="guide.html#resume">{view.guideTitles[1]} ↗</a>
    </>,
    offer: <><summary>{c.offer}</summary>
      <p>{c.offerText}</p><p className="work-caution">{c.safety}</p>{external('conditions')}{external('foreign')}
      <a className="btn btn-secondary" href="guide.html#job-offer">{view.guideTitles[2]} ↗</a>
    </>,
    more: <><summary>{c.more}</summary><p>{c.moreText}</p>{external('statuses')}</>,
    steps: view.chosen ? <><h4>{c.steps}</h4><ol>{view.chosen[3].map((line, index) => <li key={index}>{line}</li>)}</ol></> : null,
  };
}

/** Static preview/parity uses the same content without requiring native targets. */
export function WorkGuide(props: Props) {
  const parts = content(props);
  return <>
    <h3 tabIndex={-1}>{parts.heading}</h3><p className="work-reviewed">{parts.reviewed}</p><p className="work-note">{parts.note}</p>
    <section className="work-requirements" id="work-requirements" tabIndex={-1}>{parts.requirements}</section>
    {parts.other && <details className="work-fold" id="work-other">{parts.other}</details>}
    <details className="work-fold" id="work-search">{parts.search}</details>
    <details className="work-fold" id="work-documents">{parts.documents}</details>
    <details className="work-fold" id="work-offer">{parts.offer}</details>
    <details className="work-fold" id="work-more">{parts.more}</details>
    {parts.steps && <section className="work-steps">{parts.steps}</section>}
  </>;
}

/** React owns the actual structural tags as well as their content. Legacy
 * placement adapters may move whole targets, returning them before teardown. */
export function WorkGuidePortals(props: WorkGuideView) {
  const parts = content(props);
  const ids:Partial<Record<WorkGuidePart,string>>={requirements:'work-requirements',other:'work-other',search:'work-search',documents:'work-documents',offer:'work-offer',more:'work-more'};
  const classes:Record<WorkGuidePart,string>={heading:'',reviewed:'work-reviewed',note:'work-note',requirements:'work-requirements',other:'work-fold',search:'work-fold',documents:'work-fold',offer:'work-fold',more:'work-fold',steps:'work-steps'};
  return createPortal(<>{workGuideParts.map(key=>{
    const Tag=key==='heading'?'h3':key==='reviewed'||key==='note'?'p':key==='requirements'||key==='steps'?'section':'details';
    return <Tag key={key} ref={props.attach[key]} className={classes[key]} data-summary-root="" id={ids[key]} tabIndex={key==='heading'||key==='requirements'?-1:undefined} hidden={(key==='other'||key==='steps')&&props.data.value.workTarget==='undecided'}>{props.suppressed?.includes(key)?null:parts[key]}</Tag>;
  })}</>,props.host);
}

/** Complete guide JSX for a nested career screen; shares the existing content
 * presenter and result renderer, without imperative slot builders or roots. */
export function WorkGuideInline(props:Props) {
 const parts=content(props),host=useRef<HTMLElement>(null),ids:Partial<Record<WorkGuidePart,string>>={requirements:'work-requirements',other:'work-other',search:'work-search',documents:'work-documents',offer:'work-offer',more:'work-more'};
 const classes:Record<WorkGuidePart,string>={heading:'',reviewed:'work-reviewed',note:'work-note',requirements:'work-requirements',other:'work-fold',search:'work-fold',documents:'work-fold',offer:'work-fold',more:'work-fold',steps:'work-steps'};
 return <section ref={host} className="work-guide" id="work-guide" data-summary-root="" data-work-guide-root="" onClick={event=>{
  const view=event.currentTarget.ownerDocument.defaultView;if(!view||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||!(event.target instanceof view.Element))return;
  const hash=event.target.closest('a')?.getAttribute('href');if(!hash||!Object.values(ids).some(id=>'#'+id===hash))return;
  const target=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[id]')).find(node=>'#'+node.id===hash);if(!target)return;
  event.preventDefault();if(target.tagName==='DETAILS')(target as HTMLDetailsElement).open=true;(target.querySelector<HTMLElement>('summary')??target).focus();target.scrollIntoView({block:'start',behavior:'auto'});
 }}>{workGuideParts.map(key=>{
  const Tag=key==='heading'?'h3':key==='reviewed'||key==='note'?'p':key==='requirements'||key==='steps'?'section':'details';
  return <Tag key={key} className={classes[key]} data-summary-root="" id={ids[key]} tabIndex={key==='heading'||key==='requirements'?-1:undefined} hidden={(key==='other'||key==='steps')&&props.data.value.workTarget==='undecided'}>{parts[key]}</Tag>;
 })}</section>;
}

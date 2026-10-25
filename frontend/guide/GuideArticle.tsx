import { usePreferences } from '../lib/i18n';
import { categories, guideHref, guides } from './content';
import { guideCopy } from './copy';
import { GuideFeedback } from './GuideFeedback';
import { guideReading, readingCopy } from './expanded-content';
import { referenceChecked } from './reference-model';
import { ResumeDownloads } from './ResumeDownloads';
import { PracticalTools, practicalToolLabel } from './PracticalTools';
import { isPracticalId } from './practical-model';
import { visaHubHref, visaTopics } from './visa-taxonomy';
import { plannerTitles } from './planning-documents';
import type { GuideArticleProps } from './article-types';

export function GuideArticle({ guide, status, onSave }: GuideArticleProps) {
  const { language } = usePreferences();
  const c = guideCopy[language];
  const reading = guideReading[guide.id];
  const checked = reading.checked ?? referenceChecked;
  const r = readingCopy[language];
  const references = [...new Map([...reading.sections.flatMap(section => section.sources), ...guide.sources].map(source => [source.url, source])).values()];
  const extraTool = ['admission','eju','attendance'].includes(guide.id) ? 'after-school' : ['jlpt','daily-life','arrival'].includes(guide.id) ? 'everyday-japanese' : ['job-offer','salary','changing-jobs','job-search'].includes(guide.id) ? 'work-problems' : ['visa-talent-business','visa-work','visa-permanent'].includes(guide.id) ? 'hsp-calculator' : null;
  function jumpTo(id: string) {
    const heading = document.getElementById(`guide-section-${id}`);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  return <article className="guide-article" aria-labelledby="guide-heading">
    <a className="guide-back" href={guide.visaTopic ? visaHubHref(guide.visaTopic) : guide.category === 'practical' ? '#life' : '#guides'}>← {guide.visaTopic ? visaTopics[guide.visaTopic][language] : guide.category === 'practical' ? categories.practical[language] : c.back}</a>
    <header className="guide-article-head">
      <div><p className="guide-kicker">{categories[guide.category][language]}</p>
        <h1 id="guide-heading" tabIndex={-1}>{guide.title[language]}</h1>
        <p className="guide-summary">{reading.intro[language]}</p>
        <p className="guide-meta">{guide.audience[language]} · {c.checked}: <time dateTime={checked}>{checked.split('-').reverse().join('.')}</time></p>
      </div>
      <img src={guide.image} alt="" width="1200" height="400" />
    </header>
    <div className="guide-reading">
      <div>
        <section className="guide-overview" aria-labelledby="guide-overview-title">
          <h2 id="guide-overview-title">{r.overview}</h2>
          <dl className="guide-facts">{reading.facts.map((fact, index) => <div key={index}><dt>{fact.label[language]}</dt><dd>{fact.value[language]}</dd></div>)}</dl>
        </section>
        <nav className="guide-toc" aria-label={r.contents}>
          <p className="guide-kicker">{r.contents}</p>
          <ol>{reading.sections.map((section, index) => <li key={section.id}><button type="button" onClick={() => jumpTo(section.id)}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title[language]}</button></li>)}</ol>
          {guide.id === 'resume' && <button type="button" className="guide-toc-download" onClick={() => jumpTo('downloads')}>↓ {r.documents}</button>}
          {isPracticalId(guide.id) && <button type="button" className="guide-toc-download" onClick={() => jumpTo('tool')}>↓ {practicalToolLabel[language]}</button>}
        </nav>
        {guide.id === 'resume' && <ResumeDownloads />}
        {guide.id !== 'insurance-pension' && <PracticalTools id={guide.id} />}
        {reading.sections.map((section, index) => <section className="guide-reference-section" key={section.id} aria-labelledby={`guide-section-${section.id}`}>
          <h2 id={`guide-section-${section.id}`} tabIndex={-1}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{section.title[language]}</h2>
          {section.lead && <p className="guide-reference-lead">{section.lead[language]}</p>}
          {section.table && <div className="guide-table-wrap" role="region" aria-label={section.title[language]} tabIndex={0}><table className="guide-table" role={section.id === 'insurance-phrases' ? 'table' : undefined}>
            <caption className="guide-visually-hidden">{section.title[language]}</caption>
            <thead><tr>{section.table.headers.map((cell, i) => <th scope="col" key={i}>{cell[language]}</th>)}</tr></thead>
            <tbody>{section.table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell[language]}</th> : <td key={j}>{cell[language]}</td>)}</tr>)}</tbody>
          </table></div>}
          {section.rows && <dl className="guide-definitions">{section.rows.map((row, i) => <div key={i}><dt>{row.term[language]}</dt><dd>{row.text[language]}</dd></div>)}</dl>}
          {section.example && <div className="guide-worked-example"><h3>{r.example}</h3><p>{section.example[language]}</p></div>}
          <div className="guide-section-sources"><span>{r.source}:</span>{section.sources.map(source => <a href={source.url} key={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a>)}</div>
        </section>)}
        {guide.id === 'insurance-pension' && <PracticalTools id={guide.id} />}
        <details className="guide-detail guide-next"><summary>{r.next}</summary>
        <ol className="guide-steps">{guide.steps.map((step, index) => <li key={index}>
          <span aria-hidden="true">{index + 1}</span><div><h3>{step.title[language]}</h3><p>{step.text[language]}</p>
            {step.links && <div className="guide-step-links">{step.links.map(link => <a href={link.url} key={link.url} target="_blank" rel="noopener noreferrer">{link.title} ↗</a>)}</div>}
          </div>
        </li>)}</ol></details>
        <section className="guide-review" aria-labelledby="guide-review-title">
          <h2 id="guide-review-title">{r.checklist}</h2>
          <p className="guide-meta">{r.checklistNote}</p>
          <ul>{reading.checklist.map((item, index) => <li key={index}>{item[language]}</li>)}</ul>
        </section>
        <details className="guide-detail"><summary>{guide.detail.title[language]}</summary><p>{guide.detail.text[language]}</p></details>
        {guide.examples && <details className="guide-detail guide-examples"><summary>{guide.examples.title[language]}</summary>
          <p>{guide.examples.note[language]}</p>
          {guide.examples.items.map((item, index) => <section key={index}><h3>{item.title[language]}</h3><p lang="ja">{item.japanese}</p>
            {language !== 'jp' && <p className="guide-example-reading" lang="ja-Latn">{item.romaji}</p>}<p>{item.meaning[language]}</p></section>)}
        </details>}
        <p className="guide-caution">{guide.caution[language]}</p>
        <div className="guide-actions"><a className="btn btn-primary" href={guide.action.href}>{guide.action.title[language]} →</a>
          <button className="btn btn-secondary" type="button" disabled={status === 'saving' || status === 'saved'} onClick={onSave}>{status === 'saving' ? c.saving : status === 'saved' ? c.saved : c.save}</button>
        </div>
        <div className="guide-save-status" role="status" aria-live="polite">{status && status !== 'saving' && <p>{c[status]} {status !== 'failed' && <a href="account.html#saved">{c.account} →</a>}</p>}</div>
        <GuideFeedback guide={guide} />
      </div>
      <aside className="guide-aside">
        <h2>{c.related}</h2>
        {['arrival','daily-life','insurance-pension','leaving-japan'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#pension-help">{plannerTitles['pension-help'][language]} →</a>}
        {['arrival','daily-life','insurance-pension','tax-calendar','visa-renewal'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#japanese-letters">{plannerTitles['japanese-letters'][language]} →</a>}
        {['salary','tax-calendar','money-from-russia','job-search','arrival','insurance-pension'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#income-abroad">{plannerTitles['income-abroad'][language]} →</a>}
        {['arrival','daily-life','jlpt','money-from-russia'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#arrival-apps">{plannerTitles['arrival-apps'][language]} →</a>}
        {['visa-family','arrival','daily-life','tax-calendar','insurance-pension','money-from-russia'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#family-life">{plannerTitles['family-life'][language]} →</a>}
        {['jlpt','eju','attendance'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#jlpt-calendar">{plannerTitles['jlpt-calendar'][language]} →</a>}
        {['daily-life','arrival','leaving-japan'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#rental-help">{plannerTitles['rental-help'][language]} →</a>}
        {['attendance','job-search','job-offer','visa-work'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#student-work">{plannerTitles['student-work'][language]} →</a>}
        {['admission','coe','visa-documents','visa-study-travel'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#study-funding">{plannerTitles['study-funding'][language]} →</a>}
        {['admission','coe','eju'].includes(guide.id) && <a className="guide-related guide-tool-related" href="#scholarships">{plannerTitles.scholarships[language]} →</a>}
        {extraTool && <a className="guide-related guide-tool-related" href={`#${extraTool}`}>{plannerTitles[extraTool][language]} →</a>}
        {guide.related.map(id => { const item = guides.find(g => g.id === id)!; return <a className="guide-related" href={guideHref(id)} key={id}><img src={item.image} alt="" width="90" height="30" /><span>{item.title[language]} <span aria-hidden="true">↗</span></span></a>; })}
        <details className="guide-source-list"><summary>{c.sources} · {references.length}</summary><ul className="guide-sources">{references.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a></li>)}</ul></details>
        <p className="guide-meta">{c.note}</p>
      </aside>
    </div>
  </article>;
}

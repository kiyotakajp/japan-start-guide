import type {Language} from './languages';
type Views=Pick<typeof import('./language-entry'),'flowNavigationFor'|'resultFlowLayoutFor'|'overviewFor'>;
interface Models {JSGRouteLanguages:Views;JSGJourneyNext?:unknown;JSGJourneySummary?:{update:typeof update}}
const root=globalThis as unknown as Models;
const copy={
 ru:{subtitle:"Твой план на одной странице",hint:"Все выбранные этапы, сроки и расходы собраны вместе. Неизвестные суммы отмечены отдельно."},
 en:{subtitle:"Your plan at a glance",hint:"Your selected stages, dates and costs in one place. Unknown amounts are marked separately."},
 jp:{subtitle:"プランをひと目で",hint:"選択した段階・日程・費用をまとめました。不明な金額は別に表示しています。"}
} as const;
/** Final-step projection only: never writes answers, dates or financial values. */
function update(result:HTMLElement,language:Language) {
 if(!result.isConnected||!result.classList.contains('route-journey')||!root.JSGJourneyNext)return;
 const c=copy[language],active=result.dataset.flowPage==='plan',navigation=root.JSGRouteLanguages.flowNavigationFor(result),layout=root.JSGRouteLanguages.resultFlowLayoutFor(result);
 if(!layout)return;
 navigation?.subtitle({text:c.subtitle,hidden:!active});navigation?.level(active?1:undefined);if(active)navigation?.hint(c.hint);
 const mark=(element:HTMLElement|null,key:string)=>{if(element&&!root.JSGRouteLanguages.overviewFor(result)?.planDetail(element,key)&&!layout.patch(element,{planDetail:key}))element.dataset.planDetail=key;};
 mark(result.querySelector('.result-details'),'stages');mark(result.querySelector('.journey-housing-report'),'housing');
 mark(result.querySelector('.study-budget')?.closest<HTMLElement>('.flow-details')??null,'budget');
 mark(result.querySelector('[data-flow-expenses]'),'expenses');mark(result.querySelector('.study-timeline')?.closest<HTMLElement>('.flow-details')??null,'timeline');
 mark(result.querySelector('.route-result-grid')?.closest<HTMLElement>('.flow-details')??null,'reasons');mark(result.querySelector('.school-inquiry'),'inquiry');
 const actions=result.querySelector('.route-result-actions'),tools=result.querySelector('.study-tools');if(actions&&tools&&!actions.contains(tools))actions.append(tools);
}
root.JSGJourneySummary=Object.freeze({update});


import type {Language} from './languages';
import type {RouteFlowController} from './route-flow-entry';
import {schoolLayoutCopy} from './journey-layout-copy';
type Views=Pick<typeof import('./language-entry'),'resultFlowLayoutFor'|'flowNavigationFor'|'resultCatalogueFor'>;
interface Models {JSGRouteLanguages:Views;JSGJourneySchool?:{update:typeof update}}
const root=globalThis as unknown as Models;
/** Project the existing state; JSX owns columns and help, the layout binding
 * moves whole existing targets and restores their original homes. */
function update(result:HTMLElement,controller:RouteFlowController,language:Language) {
 if(!result.isConnected||!result.classList.contains('route-journey')||!result.querySelector('.next-route-panel'))return;
 const layout=root.JSGRouteLanguages.resultFlowLayoutFor(result);if(!layout)return;
 const c=schoolLayoutCopy[language],active=result.dataset.flowPage==='school';
 const view=layout.schoolLayout(c);if(!view)return;
 const study=result.querySelector<HTMLElement>('.study-plan');if(!study)return;
 const catalogue=result.querySelector<HTMLElement>('.route-catalog'),compare=result.querySelector('#schoolCompare')?.closest<HTMLElement>('.flow-details')??null;
 view.place(active,{
  left:result.querySelector<HTMLElement>('.next-left'),advice:result.querySelector('.route-path-advice')?.closest<HTMLElement>('.flow-details')??null,
  study,catalogue,compare,controls:result.querySelector<HTMLElement>('.flow-controls'),panel:result.querySelector<HTMLElement>('.next-route-panel'),
 });
 if(!active)return;
 root.JSGRouteLanguages.flowNavigationFor(result)?.hint(c.hint);
 const picker=study.querySelector<HTMLElement>('.study-config > fieldset');if(!picker)return;
 picker.classList.add('school-step-picker');
 picker.querySelector('[name="city"]')?.closest('label')?.classList.add('school-step-city');
 picker.querySelector('[name="school"]')?.closest('.study-wide')?.classList.add('school-step-school');
 if(compare&&!compare.querySelector('.school-compare-note'))layout.patch(compare,{note:c.compare});
 const state=controller.state();root.JSGRouteLanguages.resultCatalogueFor(catalogue)?.view({schoolLayout:true,selected:state.school,confirmed:Boolean(state.confirmed)});
}
root.JSGJourneySchool=Object.freeze({update});


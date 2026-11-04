import type {TravelPageServices} from './page-contract';
import type {TravelShellView} from './shell';
import type {TravelCompositionContent} from './composition-contract';
import type {LandingState} from './landing-binding';
import type {CalculatorField} from './calculator-copy';

export interface InitialTravelFrame {root:HTMLElement;view:TravelShellView;seed:Partial<TravelCompositionContent>}
/** Read before adopting the root. No storage, mutations, commands or requests.
 * Component factories are borrowed from the same installed view extensions. */
export function readInitialTravelFrame(doc:Document,ports:TravelPageServices):InitialTravelFrame|null {
  try{
    const roots=doc.querySelectorAll<HTMLElement>('[data-travel-ssr]');if(roots.length!==1)return null;
    const root=roots[0]!,win=doc.defaultView,shell=ports.JSGTravelShell,calculator=ports.JSGTripCalculatorView,landing=ports.JSGTravelLandingView;
    const scripts=doc.querySelectorAll<HTMLScriptElement>('#travelInitialData');
    if(!win||!root.matches('div[data-travel-page][data-travel-react-root][data-travel-ssr="1"]')||!root.isConnected||!shell||scripts.length!==1||scripts[0]!.type!=='application/json')return null;
    const data=landing.frame(scripts[0]!.textContent??'',{calculator:calculator.decode,shellKeys:shell.copyKeys,landingKeys:landing.copyKeys,amountIds:calculator.amountIds,text:ports.JSGTravelView.budgetText});
    const disabled=new Set<CalculatorField>(),readOnly=new Set<CalculatorField>();
    for(const id of calculator.fields){
      const nodes=root.querySelectorAll(`[id="${id}"]`),node=nodes[0];
      if(nodes.length!==1||!(node instanceof win.HTMLInputElement||node instanceof win.HTMLSelectElement))return null;
      if(node.disabled)disabled.add(id);if(node instanceof win.HTMLInputElement&&node.readOnly)readOnly.add(id);
    }
    const modeFlags={} as LandingState['modeFlags'];
    for(const mode of ['build','routes'] as const){const nodes=root.querySelectorAll<HTMLButtonElement>(`[data-travel-target="${mode==='build'?'buildTripSection':'readyRoutes'}"]`),node=nodes[0];
      if(nodes.length!==1||!(node instanceof win.HTMLButtonElement))return null;modeFlags[mode]={disabled:node.disabled,hidden:Boolean(node.hidden),inert:node.hasAttribute('inert')};}
    const currency=root.querySelector<HTMLSelectElement>('#tripCurrencySelect');if(!(currency instanceof win.HTMLSelectElement))return null;
    return{root,view:data.shell,seed:{calculator:calculator.initial(data.calculator,{disabled,readOnly}),landing:landing.initial(data.landing,modeFlags),currency:calculator.currency({...data.currency,defaults:{...data.currency.defaults,disabled:currency.disabled}})}};
  }catch{return null;}
}

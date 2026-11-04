import {renderBudgetCurrency,renderCurrencyContent,renderCurrencyDecoration} from './CurrencyView';
import {readTravelComposition} from './composition-contract';
import type {CurrencyTargets} from './CurrencyView';
import type {PrepareCurrency} from './currency-controller';

/** Compatibility DOM targeting is isolated from the request/input controller. */
export const prepareCurrency:PrepareCurrency=(setup,runtime,dispose)=>{
  const {root,oldSelect,oldManual,manual,manualSummary,manualLabel,manualHint,status,date,oldRetry}=setup;
  const doc=root.ownerDocument,content=readTravelComposition(doc)?.join('currency',root,dispose),owner=content?.owner??runtime.joinTravelTree(root,dispose);
  if(!owner)return null;
  const holder=(old:HTMLElement)=>{
    if(content){const host=old.parentElement!;old.remove();return host;}
    const host=doc.createElement('span');host.style.display='contents';host.dataset.travelCurrencyOwned='';
    old.before(host);old.remove();return host;
  };
  const select=holder(oldSelect),retry=holder(oldRetry);
  const labels:CurrencyTargets['labels']=[];
  if(!content){
    manual.dataset.travelCurrencyOwned='';
    for(const target of [manualSummary,manualLabel,manualHint,status,date]){target.replaceChildren();target.dataset.travelCurrencyOwned='';}
    for(const target of root.querySelectorAll<HTMLElement>('[data-budget-copy]')){
      if(!manual.contains(target)&&setup.copyKey(target.dataset.budgetCopy)){
        target.replaceChildren();labels.push({host:target,key:`copy:${labels.length}`,copy:target.dataset.budgetCopy});
      }
    }
  }
  if(!content)select.dataset.travelCurrencyRoot='';
  const identities=new WeakMap<Element,string>();let nextIdentity=0;
  const key=(target:Element)=>{let value=identities.get(target);if(!value){value=`target:${++nextIdentity}`;identities.set(target,value);}return value;};
  const active=()=>owner.active()&&root.contains(select);
  return {owner,active,dispose:()=>{delete select.dataset.travelCurrencyRoot;},render(state){
    if(!active())return false;
    if(content){
      const parts=renderCurrencyContent(runtime,state),wrap=(node:typeof parts.currency,root?:string)=>runtime.createElement('span',{style:{display:'contents'},'data-travel-currency-owned':'','data-travel-currency-root':root},node);
      return content.render({...renderCurrencyDecoration(runtime,state,setup.symbols),content:{...parts,currency:wrap(parts.currency,''),retry:wrap(parts.retry)},invalid:state.view.manualInvalid});
    }
    const amounts:CurrencyTargets['amounts']=[],icons:CurrencyTargets['icons']=[];
    for(const id of setup.amountIds){
      const yen=doc.getElementById(id);if(!yen||!root.contains(yen))continue;
      let out=root.querySelector<HTMLElement>(`[data-trip-converted="${id}"]`);
      if(!out){out=doc.createElement('small');out.dataset.tripConverted=id;yen.parentElement?.append(out);}
      if(!identities.has(out))out.replaceChildren();
      out.dataset.summaryRoot='';amounts.push({host:out,key:key(out),amount:id});
    }
    for(const [id,symbol] of Object.entries(setup.symbols)){
      const row=doc.getElementById(id)?.parentElement;if(!row||!root.contains(row))continue;
      let icon=row.querySelector<SVGElement>('.tb-line-icon');
      if(!icon){icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('class','tl-icon tb-line-icon');icon.setAttribute('aria-hidden','true');row.prepend(icon);}
      if(!identities.has(icon))icon.replaceChildren();icons.push({host:icon,key:key(icon),symbol});
    }
    const info=root.querySelector('#tripBudgetTips p');
    if(info){
      let icon=info.querySelector<SVGElement>('svg');
      if(!icon){icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('class','tl-icon tb-line-icon');icon.setAttribute('aria-hidden','true');info.prepend(icon);}
      if(!identities.has(icon))icon.replaceChildren();icons.push({host:icon,key:key(icon),symbol:'tb-info'});
    }
    for(const target of amounts)target.host.toggleAttribute('hidden',state.view.manualHidden);
    manual.hidden=state.view.manualHidden;oldManual.setAttribute('aria-invalid',String(state.view.manualInvalid));
    for(const target of labels)target.host.setAttribute('data-summary-root','');
    return owner.render(renderBudgetCurrency(runtime,{...state,targets:{labels:labels.filter(item=>root.contains(item.host)),amounts,icons,
      controls:{currency:select,'manual-summary':manualSummary,'manual-label':manualLabel,'manual-hint':manualHint,status,retry,date}}}));
  }};
};

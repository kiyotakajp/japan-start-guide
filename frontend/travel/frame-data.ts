import type {TripCalculatorView,CalculatorSummaryState,readTripCalculator,YenRange} from './calculator';
import type {TravelShellView,shellCopyKeys} from './shell';
import type {LandingState} from './landing-binding';
import type {landingDictionaryKeys} from './landing-copy';
import type {BudgetCurrencyState} from './CurrencyView';
import type {amountIds} from './calculator-state';
import {record,text} from './projection';
import type {budgetText} from './budget-currency';

export const initialFrameId='travelInitialData';
export interface TravelFrameData {
  version:1;shell:TravelShellView;
  calculator:{view:TripCalculatorView;summary:Omit<CalculatorSummaryState,'view'>};
  landing:Pick<LandingState,'language'|'dictionary'>;currency:BudgetCurrencyState;
}
export interface FrameValidators {calculator:typeof readTripCalculator;shellKeys:typeof shellCopyKeys;landingKeys:typeof landingDictionaryKeys;amountIds:typeof amountIds;text:typeof budgetText}
/** Bounded inert data. Only the fixed Russian hydration snapshot is accepted;
 * local preferences and drafts are adopted later by their existing controllers. */
export function decodeTravelFrame(json:string,ports:FrameValidators):TravelFrameData {
  if(typeof json!=='string'||json.length>65536)throw Error('Invalid initial travel frame');
  const raw=record(JSON.parse(json));if(raw.version!==1)throw Error('Unknown travel frame');
  const dictionary=<K extends string>(value:unknown,keys:readonly K[])=>{const raw=record(value);return Object.fromEntries(keys.map(key=>[key,text(raw[key])])) as Record<K,string>;};
  const flag=(value:unknown)=>{if(typeof value!=='boolean')throw Error('Invalid initial flag');return value;};
  const range=(value:unknown):YenRange=>{if(value===null)return null;if(!Array.isArray(value)||value.length!==2||!value.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)||value[1]<value[0])throw Error('Invalid initial range');return[value[0] as number,value[1] as number];};
  const shell=record(raw.shell),calculator=record(raw.calculator),summary=record(calculator.summary),ranges=record(summary.ranges),landing=record(raw.landing),currency=record(raw.currency),view=record(currency.view),defaults=record(currency.defaults);
  const packet=ports.calculator(calculator.view);
  if(!packet||packet.language!=='ru'||shell.language!=='ru'||shell.mode!==''||shell.activeRoute!==false||landing.language!=='ru'||currency.language!=='ru'||defaults.currency!=='USD'||defaults.disabled!==false||view.draft!==ports.text('private','ru'))throw Error('Invalid initial snapshot');
  const converted=record(view.converted);if(Object.keys(converted).length>10)throw Error('Invalid initial conversions');
  return{version:1,shell:{language:'ru',mode:'',activeRoute:false,copy:dictionary(shell.copy,ports.shellKeys)},calculator:{view:packet,summary:{
    status:text(summary.status),error:flag(summary.error),tips:flag(summary.tips),routeText:text(summary.routeText),
    ranges:Object.fromEntries(ports.amountIds.map(id=>[id,range(ranges[id])])) as CalculatorSummaryState['ranges'],perPerson:range(summary.perPerson),perDay:range(summary.perDay)}},
    landing:{language:'ru',dictionary:dictionary(landing.dictionary,ports.landingKeys)},currency:{language:'ru',defaults:{currency:'USD',disabled:false},view:{
      converted:Object.fromEntries(Object.entries(converted).map(([key,value])=>[text(key,80),text(value,1000)])),
      message:text(view.message),manualLabel:text(view.manualLabel),dateBadge:text(view.dateBadge),draft:ports.text('private','ru'),
      source:flag(view.source),retryHidden:flag(view.retryHidden),retryDisabled:flag(view.retryDisabled),manualHidden:flag(view.manualHidden),manualInvalid:flag(view.manualInvalid)}}};
}

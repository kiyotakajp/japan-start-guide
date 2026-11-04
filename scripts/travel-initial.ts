import {readFile} from 'node:fs/promises';
import {createContext,runInContext} from 'node:vm';
import {createElement,Fragment} from 'react';
import {renderToString} from 'react-dom/server';
import {legacyMessages} from '../frontend/preferences/legacy-copy';
import {calculatorDefaults,calculatorCopyKeys} from '../frontend/travel/calculator-copy';
import {readTripCalculator} from '../frontend/travel/calculator';
import {calculatorState,amountIds} from '../frontend/travel/calculator-state';
import {shellCopyKeys} from '../frontend/travel/shell';
import {landingDictionaryKeys} from '../frontend/travel/landing-copy';
import {renderInitialCalculator} from '../frontend/travel/TripCalculator';
import {renderInitialLanding} from '../frontend/travel/TravelLanding';
import {renderCurrencyComposition} from '../frontend/travel/CurrencyView';
import {renderTravelShell} from '../frontend/travel/TravelShell';
import {budgetText,currencyPresentation,lineSymbols} from '../frontend/travel/budget-currency';
import {decodeTravelFrame} from '../frontend/travel/frame-data';
import type {TravelFrameData} from '../frontend/travel/frame-data';
import {calculateTripBudget,tripDay,tripDateRange} from '../frontend/route/trip-budget-model';
import type {TripRates,TripRoute} from '../frontend/route/trip-budget-model';
import type {TravelPageRates,TravelPageRoute} from '../frontend/travel/page-contract';

const validators={calculator:readTripCalculator,shellKeys:shellCopyKeys,landingKeys:landingDictionaryKeys,amountIds,text:budgetText};
export interface TravelPrerender {markup:string;json:string}
/** Borrow the authoritative build-time providers, as the map adapter does.
 * Only inert checked data reaches HTML; no browser runs this adapter. */
export async function createTravelFrameData():Promise<TravelFrameData>{
  const sandbox:Record<string,unknown>={};sandbox.window=sandbox;const context=createContext(sandbox);
  for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js'])runInContext(await readFile(file,'utf8'),context,{filename:file,timeout:2000});
  const serialized:unknown=runInContext('JSON.stringify({rates:JSGTripRates,routes:JSGGuideCatalog.routes})',context,{timeout:2000});
  if(typeof serialized!=='string')throw Error('Travel providers did not serialize');
  const providers=JSON.parse(serialized) as {rates:TripRates&TravelPageRates;routes:(TravelPageRoute&TripRoute)[]},copy=legacyMessages.ru;
  const view=readTripCalculator({language:'ru',copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,copy[key]])),
    countries:Object.entries(providers.rates.origins).map(([id,item])=>({id,label:item.label.ru,cities:Object.entries(item.cities).map(([id,item])=>({id,label:item.label.ru}))})),
    arrivals:Object.entries(providers.rates.arrivals).map(([id,item])=>({id,label:item.label.ru})),routes:providers.routes.map(route=>({id:route.id,label:route.title.ru,days:route.days}))});
  if(!view)throw Error('Invalid initial travel catalogue');
  const projection=calculatorState(view,calculatorDefaults,{calculate:input=>calculateTripBudget(input,{},providers.rates,{JSGGuideCatalog:{routes:providers.routes}}),day:tripDay,dateRange:tripDateRange});
  const summary=projection.summary,currency=currencyPresentation({language:'ru',currency:'USD',manual:'',badInput:false,state:{loading:false,failed:true,stale:false,rates:{}},
    amounts:{...summary.ranges,tripPerPersonRange:summary.perPerson,tripPerDayRange:summary.perDay},start:'',end:'',draftStatus:undefined});
  return decodeTravelFrame(JSON.stringify({version:1,shell:{language:'ru',mode:'',activeRoute:false,copy:Object.fromEntries(shellCopyKeys.map(key=>[key,copy[key]]))},
    calculator:{view,summary},landing:{language:'ru',dictionary:Object.fromEntries(landingDictionaryKeys.map(key=>[key,copy[key]]))},currency:{language:'ru',defaults:{currency:'USD',disabled:false},view:currency}}),validators);
}
export function serializeTravelFrame(data:TravelFrameData):string{
  const checked=decodeTravelFrame(JSON.stringify(data),validators);
  return JSON.stringify(checked).replace(/[<>&\u2028\u2029]/g,char=>'\\u'+char.charCodeAt(0).toString(16).padStart(4,'0'));
}
export function prerenderTravelFrame(data:TravelFrameData):TravelPrerender{
  const json=serializeTravelFrame(data),checked=decodeTravelFrame(json,validators),runtime={createElement,budgetText};
  const currency=renderCurrencyComposition(runtime,checked.currency,lineSymbols),calculator=renderInitialCalculator(runtime,checked.calculator)(currency);
  const main=renderTravelShell(runtime,checked.shell,{manual:{value:'',disabled:false,readOnly:false},budgetDetails(){},manualDetails(){}},
    {...calculator,currency,landing:renderInitialLanding(runtime,checked.landing)});
  return{json,markup:renderToString([createElement(Fragment,{key:0},main)])};
}

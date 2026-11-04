import type {Language} from '../lib/i18n';
import type * as TravelView from '../travel-view';
import type {TripCalculatorPorts,TripCalculatorBinding} from './calculator';
import type {calculatorCopyKeys} from './calculator-copy';
import type {bindTravelShell} from './shell';
import type {bindTravelChrome} from './chrome';
import type {LandingBinding,LandingPorts} from './landing-binding';
import type {TravelMapController,createTravelMapController} from './map-controller';
import type {attachTravelMap,MapEngineBinding} from './map-engine';
import type {createTravelPlaceRecords,TravelPlacePayload,TravelPlaceRecords} from './place-records';
import type {CustomPlacesBinding} from './custom-places-binding';
import type {TravelCatalogue} from './catalogue';
import type {readTravelCatalogue} from './catalogue';
import type {RouteFilter} from './ready-routes';
import type {CitySeason} from './cities';
import type {TravelMode} from './modes';
import type {Map as LeafletMap,Marker,LayerGroup} from 'leaflet';
import type {shellCopyKeys} from './shell';
import type {initialCalculator,initialCurrency} from './calculator-entry';
import type {initialLanding} from './landing-entry';
import type {readTripCalculator} from './calculator';
import type {amountIds} from './calculator-state';
import type {calculatorFields} from './calculator-copy';
import type {landingDictionaryKeys} from './landing-copy';
import type {decodeTravelFrame} from './frame-data';

export type TravelLocalized<T> = Record<Language,T>;
/** Borrowed catalogue/rates, never a second data owner or calculator. */
export interface TravelPageRoute {
  id:string;icon:string;category:Exclude<RouteFilter,'all'>;days:number;cityIds:string[];
  title:TravelLocalized<string>;summary:TravelLocalized<string>;budget:TravelLocalized<string>;
  plan:TravelLocalized<{day:string;text:string}[]>;transport:TravelLocalized<string>;
  highlights:TravelLocalized<string[]>;advice:TravelLocalized<string[]>;
}
export interface TravelPageRates {
  origins:Record<string,{label:TravelLocalized<string>;cities:Record<string,{label:TravelLocalized<string>}>}>;
  arrivals:Record<string,{label:TravelLocalized<string>}>;
}
export interface TravelPageServices {
  appI18n:{getLanguage:()=>Language;t:(key:string)=>string;changeLanguage:(language:Language)=>void;toggleTheme:()=>void};
  JSGGuideCatalog:{routes:TravelPageRoute[]};JSGTripRates:TravelPageRates;JSGTripBudget:TripCalculatorPorts['model'];
  JSGTravelCatalogue:{read:typeof readTravelCatalogue};
  JSGTravelView:typeof TravelView;
  JSGTravelShell?:{mount:(doc:Document,ports:Parameters<typeof bindTravelShell>[1])=>ReturnType<typeof bindTravelShell>;copyKeys:typeof shellCopyKeys};
  JSGTravelDocument:{mountChrome:(doc:Document,ports:Parameters<typeof bindTravelChrome>[1])=>ReturnType<typeof bindTravelChrome>};
  JSGTripCalculatorView:{copyKeys:typeof calculatorCopyKeys;mount:(root:HTMLElement,packet:unknown,ports:TripCalculatorPorts)=>TripCalculatorBinding|null;initial:typeof initialCalculator;currency:typeof initialCurrency;decode:typeof readTripCalculator;amountIds:typeof amountIds;fields:typeof calculatorFields};
  JSGTravelLandingView:{mount:(root:HTMLElement,ports?:LandingPorts)=>LandingBinding|null;initial:typeof initialLanding;copyKeys:typeof landingDictionaryKeys;frame:typeof decodeTravelFrame};
  JSGTravelMap:{createRecords:typeof createTravelPlaceRecords;createController:typeof createTravelMapController;attach:typeof attachTravelMap};
  JapanStartAccount?:{saveItem:(item:TravelPlacePayload)=>unknown;removeItem:(kind:'place',id:string)=>unknown};
}
export interface TravelPageInspection {
  readonly catalogue:TravelCatalogue;readonly readyRoutes:TravelPageRoute[];
  readonly currentSeason:CitySeason;readonly selectedCityId:string;readonly currentRouteFilter:RouteFilter;
  readonly activeRouteId:string;readonly currentTravelMode:TravelMode|'';readonly isAddingCustomMarker:boolean;
  readonly mapController:TravelMapController|null;readonly explorer:MapEngineBinding|null;readonly customView:CustomPlacesBinding|null;
  readonly records:TravelPlaceRecords;
  readonly japanMap:LeafletMap|null;readonly isMapReady:boolean;
  readonly cityPlaceLayer:LayerGroup|null;readonly routeMapLayer:LayerGroup|null;
  readonly mapMarkers:Record<string,Marker>;readonly customMarkers:Record<string,Marker>;
}
export interface TravelPageCommands {
  setPlaceStatus:(id:unknown,status:unknown)=>boolean;saveCustomPlace:(lat:number,lng:number)=>boolean;
  setCustomPlaceStatus:(id:unknown,status:unknown)=>void;deleteCustomPlace:(id:unknown)=>void;
  focusCustomPlace:(id:unknown)=>void;focusCityPlace:(id:unknown,index:unknown)=>boolean;
  selectCity:(id:unknown)=>boolean;activateRouteOnMap:(id:unknown)=>boolean;clearActiveRouteMap:()=>void;
  activateTravelMode:(mode:unknown,options?:unknown)=>void;
}
export interface TravelPageController {
  active:()=>boolean;destroy:()=>void;readonly inspect:TravelPageInspection;readonly commands:TravelPageCommands;
  readonly calculator:{snapshot:()=>ReturnType<TripCalculatorBinding['snapshot']>};
}
export type TravelPageWindow=Window & typeof globalThis & TravelPageServices & Partial<TravelPageCommands> & {JSGTravelCalculator?:TravelPageController['calculator']};

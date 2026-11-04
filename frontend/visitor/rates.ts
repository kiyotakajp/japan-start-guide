import {readRateState} from '../travel/budget-currency';
import type {RateState} from '../travel/budget-currency';
import {visitorCurrencies} from './data';

export interface VisitorRatePorts {
  fetch:(url:string,options:{credentials:'same-origin';signal:AbortSignal})=>Promise<{ok:boolean;json:()=>Promise<unknown>}>;
  now:()=>number;controller:()=>AbortController;later:(work:()=>void,ms:number)=>number;cancel:(id:number)=>void;changed:()=>void;
}
export interface VisitorRates {
  snapshot:()=>RateState;request:(force?:boolean)=>Promise<void>|void;open:()=>void;dispose:()=>void;
}
const object=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
/** One document's sole rate cache. Amounts and personal fields never leave the browser. */
export function createVisitorRates(ports:VisitorRatePorts):VisitorRates {
  let state:RateState={loading:false,failed:false,stale:false,rates:{}},cached=false,loadedAt=0,disposed=false;
  let pending:{controller:AbortController;timer:number;promise:Promise<void>}|null=null;
  const snapshot=():RateState=>({...state,rates:Object.fromEntries(Object.entries(state.rates).map(([key,item])=>[key,{...item}]))});
  function load():Promise<void>|void {
    if(disposed)return;if(pending)return pending.promise;
    const controller=ports.controller(),timer=ports.later(()=>controller.abort(),12000);
    state={...state,loading:true,failed:false};
    // Reserve the acquisition before notifying subscribers. Fetch still starts
    // synchronously, preserving existing callers that observe its promise.
    let complete:()=>void=()=>{};
    const promise=new Promise<void>(resolve=>{complete=resolve;});
    pending={controller,timer,promise};
    const run=async()=>{
      try{
        if(disposed||controller.signal.aborted)return;
        const response=await ports.fetch('/api/exchange-rates',{credentials:'same-origin',signal:controller.signal});
        if(!response.ok)throw Error('Unavailable');
        const data=await response.json();if(disposed)return;if(controller.signal.aborted)throw Error('Aborted');
        if(!object(data)||data.base!=='JPY'||!object(data.rates))throw Error('Invalid rates');
        const clean=readRateState({rates:data.rates,stale:Boolean(data.stale)}),rates:RateState['rates']={};
        for(const code of visitorCurrencies){const item=clean.rates[code];if(item)rates[code]=item;}
        state={loading:false,failed:false,stale:Boolean(data.stale),rates};cached=true;loadedAt=ports.now();
      }catch{if(!disposed)state={...state,loading:false,failed:true};}
      finally{
        ports.cancel(timer);pending=null;
        try{if(!disposed){state={...state,loading:false};ports.changed();}}finally{complete();}
      }
    };
    ports.changed();void run();return promise;
  }
  return {snapshot,
    request(force=false){if(disposed)return;if(pending)return pending.promise;if(force||!cached||state.failed||ports.now()-loadedAt>6*60*60000)return load();},
    open(){if(!disposed&&(!cached||ports.now()-loadedAt>6*60*60000))void load();},
    dispose(){if(disposed)return;disposed=true;if(pending){pending.controller.abort();ports.cancel(pending.timer);}state={...state,loading:false};}
  };
}

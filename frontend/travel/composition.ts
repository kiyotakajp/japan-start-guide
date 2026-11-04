import type {TripCalculatorRuntime} from './calculator';
import type {TravelComposition,TravelCompositionContent,TravelContentChannel} from './composition-contract';
import type {TravelViewOwner} from './view-tree';

const compositions=new WeakMap<Document,TravelComposition>();
/** A cache of authored React children, not another root, calculation, store of
 * user choices or copy of markup. The real shell owner performs every paint. */
export function createTravelComposition(root:HTMLElement,invalidate:()=>boolean,runtime:Pick<TripCalculatorRuntime,'joinTravelTree'>,seed:Partial<TravelCompositionContent>={}):TravelComposition|null {
  const doc=root.ownerDocument,win=doc.defaultView,previous=compositions.get(doc);
  if(previous)return previous.root===root&&previous.active()?previous:null;
  if(!win||!root.isConnected||!root.matches('[data-travel-page][data-travel-react-root]')||typeof invalidate!=='function')return null;
  const descriptor=Object.getOwnPropertyDescriptor(win,'JSGTravelComposition');
  if(Reflect.get(win,'JSGTravelComposition')!==undefined||descriptor&&!descriptor.configurable)throw Error('A different travel composition is installed');
  let retired=false,painting=false,snapshot:Readonly<Partial<TravelCompositionContent>>=Object.freeze({...seed});
  const channels=new Map<keyof TravelCompositionContent,TravelViewOwner>();
  const active=()=>!retired&&root.isConnected;
  function paint(){if(!active()||painting)return false;painting=true;try{return invalidate();}finally{painting=false;}}
  const api:TravelComposition={document:doc,root,active,read:()=>snapshot,
    join(group,scope,dispose){
      if(!active()||painting||!['calculator','landing','account','currency'].includes(group)||channels.has(group)||scope===root||scope.ownerDocument!==doc||!scope.isConnected||!root.contains(scope)||typeof dispose!=='function')return null;
      const owner=runtime.joinTravelTree(scope,()=>{
        channels.delete(group);
        const next={...snapshot};delete next[group];snapshot=Object.freeze(next);
        try{dispose();}finally{if(active())paint();}
      });
      if(!owner)return null;channels.set(group,owner);
      const channel:TravelContentChannel<TravelCompositionContent[typeof group]>={owner,render(content){
        if(!active()||painting||!owner.active()||!root.contains(scope))return false;
        if(snapshot[group]===content)return true;
        const previous=snapshot;snapshot=Object.freeze({...snapshot,[group]:content});
        try{if(paint()&&active()&&owner.active())return true;}catch(error){if(active()&&owner.active())snapshot=previous;throw error;}
        if(active()&&owner.active())snapshot=previous;return false;
      }};
      return Object.freeze(channel);
    },
    retire(){
      if(retired)return;retired=true;const errors:unknown[]=[];
      for(const owner of [...channels.values()])try{owner.retire();}catch(error){errors.push(error);}
      channels.clear();snapshot=Object.freeze({});
      if(root.isConnected)try{invalidate();}catch(error){errors.push(error);}
      if(errors.length)throw new AggregateError(errors,'Travel content cleanup failed');
    },
  };
  Object.freeze(api);
  Object.defineProperty(win,'JSGTravelComposition',{value:api,writable:true,configurable:true});compositions.set(doc,api);
  return api;
}

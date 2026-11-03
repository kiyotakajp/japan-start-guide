export type TravelMode = 'build'|'routes';
/** Borrow the existing map/model; there is no second route store or persistence. */
export interface TravelModePorts {
  getMode:()=>unknown; setMode:(mode:TravelMode)=>void;
  clearRoute:()=>void; clearCities:()=>void; cancelFocus:()=>void;
  stopAdding:()=>void; closePopup:()=>void; renderMap:()=>void;
  hasMap:()=>boolean; hasExplorer:()=>boolean; invalidate:()=>void;
  hasRoute:()=>boolean; redrawRoute:()=>void;
}
export interface TravelModes {
  mode:()=>TravelMode|''; activate:(value:unknown,options?:unknown)=>boolean;
  refreshMap:()=>boolean; start:(deferInitialBuild?:boolean)=>void; completeBootstrap:()=>void; dispose:()=>void;
}
const isMode=(value:unknown):value is TravelMode=>value==='build'||value==='routes';
export function createTravelModes(root:HTMLElement,ports:TravelModePorts,isActive:()=>boolean,changed:()=>void):TravelModes|null {
  const win=root.ownerDocument.defaultView;
  if(!win || !root.isConnected || !ports || ['getMode','setMode','clearRoute','clearCities','cancelFocus','stopAdding','closePopup','renderMap','hasMap','hasExplorer','invalidate','hasRoute','redrawRoute'].some(key=>typeof ports[key as keyof TravelModePorts]!=='function'))return null;
  const find=(id:string)=>{const matches=root.querySelectorAll<HTMLElement>(`#${id}`);return matches.length===1?matches[0]!:null;};
  const build=find('buildTripSection'),routes=find('readyRoutes'),map=find('travelMapSection'),places=find('customPlacesList');
  if(!build || !routes)return null;
  let disposed=false,started=false,bootstrapDone=true;const timers=new Set<number>();
  const live=()=>!disposed && isActive() && !root.closest('[inert],[hidden]') && root.contains(build) && root.contains(routes) && (!map || root.contains(map));
  const read=()=>{try{const value=ports.getMode();return value===''||isMode(value)?value:null;}catch{return null;}};
  const mode=()=>read()||'';
  function refreshMap():boolean {
    if(!live())return false;
    const value=read();if(value===null)return false;
    ports.cancelFocus();if(places && root.contains(places) && !root.hasAttribute('data-travel-shell'))places.classList.toggle('hidden-content',value==='routes');
    if(value==='routes'){ports.stopAdding();if(ports.hasMap())ports.closePopup();}
    ports.renderMap();return true;
  }
  function invalidateSoon(){
    if(!ports.hasMap())return;
    const timer=win!.setTimeout(()=>{timers.delete(timer);if(!live() || !ports.hasMap())return;ports.invalidate();if(ports.hasRoute())ports.redrawRoute();},120);
    timers.add(timer);
  }
  function activate(value:unknown,options?:unknown):boolean {
    if(!live() || !isMode(value) || read()===null)return false;
    ports.setMode(value);if(read()!==value)return false;
    if(!root.hasAttribute('data-travel-shell')){
      build!.classList.toggle('hidden-content',value!=='build');routes!.classList.toggle('hidden-content',value!=='routes');
      if(map){map.classList.remove('hidden-content');map.dataset.travelMapMode=value;}
    }
    changed();if(!live())return false;
    if(value==='build')ports.clearRoute();else ports.clearCities();
    if(!live())return false;refreshMap();invalidateSoon();
    const scroll=!(options && typeof options==='object' && (options as {scroll?:unknown}).scroll===false);
    if(scroll)(value==='routes' && ports.hasExplorer() && map?map:value==='routes'?routes!:build!).scrollIntoView({behavior:'smooth',block:'start'});
    return true;
  }
  function reveal(){
    const value=win?.location.hash==='#readyRoutes'?'routes':win?.location.hash==='#buildTripSection'?'build':null;
    // A clicked React shortcut already committed this mode before native hashchange.
    if(value && mode()!==value)activate(value,{scroll:false});
  }
  return{mode,activate,refreshMap,
    start(deferInitialBuild=false){if(!started && live()){started=true;bootstrapDone=!deferInitialBuild;win.addEventListener('hashchange',reveal);if(!deferInitialBuild || win.location.hash!=='#buildTripSection')reveal();}},
    completeBootstrap(){if(!started || bootstrapDone || !live())return;bootstrapDone=true;if(win.location.hash==='#buildTripSection')reveal();},
    dispose(){if(disposed)return;disposed=true;win.removeEventListener('hashchange',reveal);for(const timer of timers)win.clearTimeout(timer);timers.clear();}};
}

export interface HeaderState { readonly open: boolean; readonly ready: boolean; readonly scrolled: boolean }
export type HeaderWindow = Window & typeof globalThis;
/** Shared interaction state for every React header; preferences stay with its caller. */
export function createSiteHeaderController(initial: Partial<HeaderState> = {}) {
  const serverState: HeaderState = { open:initial.open ?? false, ready:false, scrolled:initial.scrolled ?? false };
  let state=serverState, header:HTMLElement|null=null, toggle:HTMLButtonElement|null=null, win:HeaderWindow|null=null;
  let cleanup:()=>void=()=>{}, pointer=false;
  const listeners=new Set<()=>void>();
  const update=(patch:Partial<HeaderState>)=>{
    const next={...state,...patch};if(next.open===state.open && next.ready===state.ready && next.scrolled===state.scrolled)return;
    state=next;for(const listener of listeners)listener();
  };
  const active=()=>Boolean(win && header?.isConnected && header.ownerDocument===win.document);
  const close=()=>{if(active())update({open:false});};
  const stop=()=>{cleanup();cleanup=()=>{};win=null;pointer=false;};
  return {
    snapshot:()=>state, serverSnapshot:()=>serverState,
    subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};},
    headerRef:(node:HTMLElement|null)=>{header=node;}, toggleRef:(node:HTMLButtonElement|null)=>{toggle=node;},
    close, toggleMenu:()=>{if(active())update({open:!state.open});},
    keyDown(event:{key:string;preventDefault:()=>void}){if(active() && event.key==='Escape' && state.open){event.preventDefault();close();if(toggle?.isConnected)toggle.focus();}},
    blur(event:{relatedTarget:EventTarget|null;currentTarget:HTMLElement}){
      if(active() && !pointer && event.relatedTarget instanceof win!.Node && !event.currentTarget.contains(event.relatedTarget))close();
    },
    start(environment:HeaderWindow){
      if(win)return stop;
      if(!header?.isConnected || header.ownerDocument!==environment.document)return()=>{};
      win=environment;const doc=win.document,media=win.matchMedia?.('(max-width: 1240px)');
      const click=(event:MouseEvent)=>{if(event.target instanceof environment.Node && !header?.contains(event.target))close();};
      const down=()=>{pointer=true;},up=()=>{pointer=false;};
      const scroll=()=>{if(active())update({scrolled:environment.scrollY>16});};
      environment.addEventListener('scroll',scroll,{passive:true});doc.addEventListener('click',click);
      doc.addEventListener('pointerdown',down,true);doc.addEventListener('pointerup',up,true);doc.addEventListener('pointercancel',up,true);
      media?.addEventListener('change',close);
      cleanup=()=>{environment.removeEventListener('scroll',scroll);doc.removeEventListener('click',click);
        doc.removeEventListener('pointerdown',down,true);doc.removeEventListener('pointerup',up,true);doc.removeEventListener('pointercancel',up,true);media?.removeEventListener?.('change',close);};
      update({ready:true,scrolled:environment.scrollY>16});return stop;
    }, stop,
  };
}
export type SiteHeaderController = ReturnType<typeof createSiteHeaderController>;

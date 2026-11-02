import { VideoApiError } from './api';
import type { VideoApi } from './api';
import { filterVideos, localizedVideo, videoFilters } from './model';
import type { VideoFilter, VideoItem, VideoWrite } from './model';
import { videoText } from './copy';
import type { VideoCopyKey } from './copy';
import type { Language } from '../lib/i18n';

interface Notice { key: VideoCopyKey; url?: string }
export interface VideoEditorState { id: string; initial: VideoItem | null; generation: number; dirty: boolean; busy: boolean; notice: VideoCopyKey | null }
export interface VideoState {
  items: readonly VideoItem[]; selectedId: string | null; filter: VideoFilter; search: string;
  phase: 'loading' | 'ready' | 'error'; player: { id: string; start: number } | null;
  signedIn: boolean; saved: ReadonlySet<string>; saving: ReadonlySet<string>;
  notice: Notice | null; loginVisible: boolean; ownerItems: readonly VideoItem[] | null;
  editor: VideoEditorState | null; focusTitle: number;
}
export const initialVideoState = (): VideoState => ({ items:[],selectedId:null,filter:'all',search:'',phase:'loading',player:null,signedIn:false,saved:new Set(),saving:new Set(),notice:null,loginVisible:false,ownerItems:null,editor:null,focusTitle:0 });
export interface VideoPorts {
  api: VideoApi; language: () => Language; href: () => string; replaceHref: (href: string) => void;
  mobile: () => boolean; copy: (text: string) => Promise<void>; confirmDiscard: () => boolean; newId: () => string;
}

/** A page-local controller. It never reads the DOM, stores tokens, or writes browser drafts. */
export function createVideoController(ports: VideoPorts) {
  let state=initialVideoState(),retired=false,loadEpoch=0,editorEpoch=0,editorGeneration=0;
  const listeners=new Set<()=>void>();
  const active=()=>!retired;
  const commit=(patch:Partial<VideoState>)=>{if(retired)return;state={...state,...patch};for(const listener of [...listeners])listener();};
  const visible=()=>filterVideos(state.items,state.filter,state.search,topic=>videoText(ports.language(),topic));
  const selected=()=>state.items.find(item=>item.id===state.selectedId) || null;
  const questionUrl=(id:string)=>{const url=new URL('videos.html',ports.href());url.hash=id;return url.href;};
  const selection=(id:string|null,focus=false)=>{
    commit({selectedId:id,player:null,notice:null,loginVisible:false,...(focus?{focusTitle:state.focusTitle+1}:{})});
    if(id&&active()){const url=new URL(ports.href());url.hash=id;ports.replaceHref(url.href);}
  };
  function reconcile(){const items=visible();selection(items.some(item=>item.id===state.selectedId)?state.selectedId:items[0]?.id||null);}
  async function load(){
    if(!active())return;const epoch=++loadEpoch;commit({phase:'loading'});
    try{
      const items=await ports.api.catalogue();if(!active()||epoch!==loadEpoch)return;
      const requested=new URL(ports.href()).hash.slice(1),match=items.find(item=>item.id===requested);
      commit({items,phase:'ready',...(match?{selectedId:match.id,filter:'all'}:{})});reconcile();
      if(requested&&!match&&state.selectedId)commit({notice:{key:'invalidLink'}});
    }catch{if(active()&&epoch===loadEpoch)commit({phase:'error'});}
  }
  async function loadEditor(){
    const epoch=++editorEpoch;
    try{const items=await ports.api.editor();if(active()&&epoch===editorEpoch)commit({ownerItems:items});}
    catch{ /* No draft data or editor controls are exposed to non-owners. */ }
  }
  async function session(){
    try{
      const signedIn=await ports.api.session();if(!active())return;
      commit({signedIn,...(!signedIn?{saved:new Set<string>(),ownerItems:null}:{})});
      if(!signedIn)return;
      await Promise.all([
        ports.api.savedIds().then(saved=>{if(active())commit({saved:new Set([...state.saved,...saved])});}).catch(()=>{}),
        loadEditor(),
      ]);
    }catch{ /* A failed read must not erase a known collection or an unsaved form. */ }
  }
  async function save(){
    const item=selected();if(!active()||!item||state.saved.has(item.id)||state.saving.has(item.id))return;
    const saving=new Set(state.saving);saving.add(item.id);commit({saving});
    const language=ports.language(),view=localizedVideo(item,language);
    try{
      const result=await ports.api.save(item,view.question,view.title,questionUrl(item.id));if(!active())return;
      if(result==='login'){commit({signedIn:false,...(state.selectedId===item.id?{notice:{key:'needLogin'},loginVisible:true}:{})});return;}
      const saved=new Set(state.saved);saved.add(item.id);commit({signedIn:true,saved,...(state.selectedId===item.id?{notice:{key:'saveDone'},loginVisible:false}:{})});
    }catch(error){
      if(active()&&state.selectedId===item.id)commit({notice:{key:error instanceof VideoApiError&&error.code==='SAVED_LIMIT_REACHED'?'saveLimit':'saveError'},...(error instanceof VideoApiError&&[401,403].includes(error.status)?{signedIn:false}:{})});
    }finally{if(active()){const saving=new Set(state.saving);saving.delete(item.id);commit({saving});}}
  }
  async function share(){
    const item=selected();if(!active()||!item)return;const url=questionUrl(item.id);
    try{await ports.copy(url);if(active()&&state.selectedId===item.id)commit({notice:{key:'copied'}});}
    catch{if(active()&&state.selectedId===item.id)commit({notice:{key:'copyFallback',url}});}
  }
  function openEditor(id:string|null){
    if(!active()||!state.ownerItems||state.editor?.busy||state.editor?.dirty&&!ports.confirmDiscard())return false;
    const item=id?state.ownerItems.find(item=>item.id===id):null;if(id&&!item)return false;
    const key=item?.id||ports.newId();if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(key))return false;
    commit({editor:{id:key,initial:item||null,generation:++editorGeneration,dirty:false,busy:false,notice:null}});return true;
  }
  async function publish(value:VideoWrite){
    const editor=state.editor;if(!active()||!editor||editor.busy||!state.ownerItems)return;
    commit({editor:{...editor,busy:true,notice:null}});
    try{
      const result=await ports.api.publish(editor.id,value);if(!active()||state.editor?.generation!==editor.generation)return;
      if(result==='login'){commit({signedIn:false,editor:{...state.editor,busy:false,notice:'editorError'}});return;}
      commit({editor:{...state.editor,busy:false,dirty:false,notice:'editorSaved'}});
      await Promise.all([loadEditor(),load()]);
    }catch{if(active()&&state.editor?.generation===editor.generation)commit({editor:{...state.editor,busy:false,notice:'editorError'}});}
  }
  return {
    snapshot:()=>state,
    subscribe(listener:()=>void){listeners.add(listener);return()=>listeners.delete(listener);},
    start(){if(!active())return;const query=new URL(ports.href()).searchParams.get('topic');if(videoFilters.includes(query as VideoFilter))commit({filter:query as VideoFilter});void load();void session();},
    load,save,share,openEditor,publish,
    topic(value:VideoFilter){if(!active()||!videoFilters.includes(value))return;commit({filter:value});reconcile();},
    search(value:string){if(!active())return;commit({search:value.slice(0,100)});reconcile();},
    reset(){if(!active())return;commit({filter:'all',search:''});reconcile();},
    choose(id:string){if(active()&&visible().some(item=>item.id===id))selection(id,ports.mobile());},
    play(id:string,start:number){const item=selected();if(active()&&item?.id===id&&Number.isInteger(start)&&(start===0||item.chapters.some(chapter=>chapter.seconds===start)))commit({player:{id,start}});},
    languageChanged(){if(active()&&state.items.length)reconcile();},
    hashChanged(){if(!active())return;const id=new URL(ports.href()).hash.slice(1);if(state.items.some(item=>item.id===id)){commit({filter:'all',search:''});selection(id);}},
    dirty(){if(active()&&state.editor&&!state.editor.busy)commit({editor:{...state.editor,dirty:true}});},
    editorNotice(key:VideoCopyKey){if(active()&&state.editor&&!state.editor.busy)commit({editor:{...state.editor,notice:key}});},
    closeEditor(){if(!active()||state.editor?.busy||state.editor?.dirty&&!ports.confirmDiscard())return false;commit({editor:null});return true;},
    retire(){retired=true;loadEpoch++;editorEpoch++;listeners.clear();},
    active,
  };
}
export type VideoController = ReturnType<typeof createVideoController>;

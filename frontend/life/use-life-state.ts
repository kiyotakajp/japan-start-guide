import {useEffect,useRef,useState} from 'react';
import {emptyLifeState,parseLifeStorage} from './model';
import {lifeStorageKey} from './types';
import type {LifeState} from './types';

export function useLifeState(){
 const [state,setState]=useState(emptyLifeState),current=useRef(state);
 const [ready,setReady]=useState(false),[problem,setProblem]=useState(false),[undo,setUndo]=useState<LifeState|null>(null);
 useEffect(()=>{
  try{const result=parseLifeStorage(window.localStorage.getItem(lifeStorageKey));current.current=result.state;setState(result.state);setProblem(result.invalid);}catch{setProblem(true);}
  setReady(true);
  const listener=(event:StorageEvent)=>{if(event.key!==null&&event.key!==lifeStorageKey)return;const result=parseLifeStorage(event.newValue);current.current=result.state;setState(result.state);setUndo(null);setProblem(result.invalid);};
  window.addEventListener('storage',listener);return()=>window.removeEventListener('storage',listener);
 },[]);
 const write=(next:LifeState)=>{
  current.current=next;setState(next);
  try{window.localStorage.setItem(lifeStorageKey,JSON.stringify(next));setProblem(false);}catch{setProblem(true);}
 };
 const change=(update:(previous:LifeState)=>LifeState)=>{
  if(!ready)return;
  const previous=current.current,next=update(previous);if(next===previous)return;
  setUndo(previous);write(next);
 };
 const restore=()=>{if(undo){const previous=undo;setUndo(null);write(previous);}};
 return {state,ready,problem,change,canUndo:undo!==null,restore};
}

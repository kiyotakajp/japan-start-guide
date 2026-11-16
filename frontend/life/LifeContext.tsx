import {createContext,useContext,useState} from 'react';
import type {PropsWithChildren} from 'react';
import {usePreferences} from '../lib/i18n';
import {lifeCopy} from './copy';
import {useLifeState} from './use-life-state';
import type {Unit} from './types';

type Notice=keyof typeof lifeCopy.ru;
function useLifeValue(){
 const {language}=usePreferences(),store=useLifeState(),c=lifeCopy[language];
 const [notice,notify]=useState<Notice|null>(null);
 const money=(value:number)=>new Intl.NumberFormat(language==='ru'?'ru-RU':language==='jp'?'ja-JP':'en-US',{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
 const unit=(value:Unit)=>value==='g'?c.gram:value==='ml'?c.millilitre:c.piece;
 return {...store,language,c,money,unit,notice,notify};
}
const Context=createContext<ReturnType<typeof useLifeValue>|null>(null);
export function LifeProvider({children}:PropsWithChildren){return <Context value={useLifeValue()}>{children}</Context>;}
export function useLife(){const value=useContext(Context);if(!value)throw Error('LifeProvider is required');return value;}

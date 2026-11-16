import {useEffect,useState} from 'react';
import {usePreferences} from '../lib/i18n';
import {stageStorageKey} from './types';
const words={
 ru:{title:'На каком ты сейчас этапе?',planning:'Хочу в Японию',planningHint:'Путь, школы, документы и бюджет переезда',life:'Уже живу в Японии',lifeHint:'Продукты, простые рецепты и покупки на неделю',hint:'Выбор запоминается в этом браузере. Оба направления остаются доступны.'},
 en:{title:'Which stage are you at?',planning:'I want to go to Japan',planningHint:'Routes, schools, documents and moving costs',life:'I already live in Japan',lifeHint:'Ingredients, simple recipes and weekly shopping',hint:'This choice stays in this browser. Both directions remain available.'},
 jp:{title:'今、どの段階ですか？',planning:'これから日本へ',planningHint:'進路・学校・書類・移住費用',life:'すでに日本で生活',lifeHint:'食材・簡単な料理・1週間の買い物',hint:'選択はこのブラウザーだけに保存。どちらの情報も引き続き利用できます。'},
};
export function AudienceGateway(){
 const {language}=usePreferences(),c=words[language],[stage,setStage]=useState<string|null>(null);
 useEffect(()=>{try{setStage(window.localStorage.getItem(stageStorageKey));}catch{/* Optional preference only. */}},[]);
 const remember=(next:string)=>{setStage(next);try{window.localStorage.setItem(stageStorageKey,next);}catch{/* The links remain usable. */}};
 return <section className="container life-gateway" aria-labelledby="lifeGatewayTitle"><h2 id="lifeGatewayTitle">{c.title}</h2><div className="life-gateway-grid">
  <a href="#homePlanTitle" data-selected={stage==='planning'} onClick={()=>remember('planning')}><span aria-hidden="true">01</span><div><strong>{c.planning}</strong><p>{c.planningHint}</p></div><b aria-hidden="true">→</b></a>
  <a href="life.html" data-selected={stage==='life'} onClick={()=>remember('life')}><span aria-hidden="true">02</span><div><strong>{c.life}</strong><p>{c.lifeHint}</p></div><b aria-hidden="true">→</b></a>
 </div><p className="life-gateway-note">{c.hint}</p></section>;
}

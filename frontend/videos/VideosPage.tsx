import { useLayoutEffect, useRef, useState } from 'react';
import type { Language } from '../lib/i18n';
import { useVideoPage } from './use-video';
import { VideoEditor } from './VideoEditor';
import { videoCopy } from './copy';
import { filterVideos, localizedVideo, videoFilters, videoNextSteps, videoTimestamp, videoWatchUrl } from './model';
import type { VideoItem, VideoView } from './model';
import type { VideoState } from './controller';

function VideoPlayer({item,view,language,player,onPlay}:{item:VideoItem;view:VideoView;language:Language;player:VideoState['player'];onPlay:(start:number)=>void}){
  const [fallback,setFallback]=useState(false),c=videoCopy[language];
  if(player?.id===item.id)return <iframe src={`https://www.youtube-nocookie.com/embed/${item.videoId}?start=${player.start}&autoplay=0`} title={`${view.title} — ${videoTimestamp(player.start)}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>;
  return <button type="button" className="video-poster" aria-label={`${c.play}: ${view.question}`} onClick={()=>onPlay(0)}><img src={`https://i.ytimg.com/vi/${item.videoId}/${fallback?'hqdefault':'maxresdefault'}.jpg`} alt={view.title} referrerPolicy="no-referrer" width={1280} height={720} decoding="async" onError={()=>{if(!fallback)setFallback(true);}} onLoad={event=>{if(!fallback&&event.currentTarget.naturalWidth>0&&event.currentTarget.naturalWidth<=120)setFallback(true);}}/><span className="video-play-label">{c.play}</span></button>;
}
export function VideosPage(){
  const {state,controller,language}=useVideoPage(),c=videoCopy[language],title=useRef<HTMLHeadingElement>(null);
  const items=filterVideos(state.items,state.filter,state.search,topic=>c[topic]),item=items.find(item=>item.id===state.selectedId),view=item?localizedVideo(item,language):null;
  useLayoutEffect(()=>{if(state.focusTitle)title.current?.focus();},[state.focusTitle]);
  const hasResults=Boolean(items.length&&item),loaded=state.phase==='ready'||Boolean(state.items.length),empty=state.phase==='ready'&&!items.length;
  const notice=state.notice?c[state.notice.key]+(state.notice.url||''):'';
  return <main className="container video-hub" id="siteMain" tabIndex={-1}>
    <div className="video-heading"><div><p className="video-eyebrow">MAX IN JAPAN · <span data-video-text="eyebrow">{c.eyebrow}</span></p><h1 data-video-text="heading">{c.heading}</h1><p data-video-text="intro">{c.intro}</p></div><a className="video-channel" href="https://www.youtube.com/@muss0n" target="_blank" rel="noopener noreferrer" data-video-text="channel">{c.channel}</a></div>
    <div className="video-controls"><label htmlFor="videoSearch" data-video-text="searchLabel">{c.searchLabel}</label><input id="videoSearch" type="search" maxLength={100} placeholder={c.search} autoComplete="off" value={state.search} onInput={event=>controller.current?.search(event.currentTarget.value)} onChange={()=>{}}/><div id="videoTopics" className="video-topics" role="group" aria-label={c.topicsLabel} data-video-aria="topicsLabel">{videoFilters.map(topic=><button type="button" key={topic} data-topic={topic} aria-pressed={state.filter===topic} onClick={()=>controller.current?.topic(topic)}>{c[topic]}</button>)}</div></div>
    <p id="videoCount" className="video-count" role="status" aria-live="polite">{loaded?c.count+items.length:''}</p>
    <div className="video-layout"><aside className="video-questions" aria-label={c.questionsLabel} data-video-aria="questionsLabel"><div id="videoQuestions">{items.map(item=>{const localized=localizedVideo(item,language);return <button type="button" key={item.id} data-question={item.id} className={`video-question${item.id===state.selectedId?' is-selected':''}`} aria-controls="videoAnswer" aria-pressed={item.id===state.selectedId} onClick={()=>controller.current?.choose(item.id)}><small>{c[item.topic]} · MAX IN JAPAN</small><strong lang={localized.contentLanguage}>{localized.question}</strong></button>;})}{!loaded&&<a className="video-question" href="https://www.youtube.com/@muss0n/videos">{c.channel}</a>}</div>
      <div id="videoEmpty" hidden={!empty}><h2 data-video-text="emptyTitle">{c.emptyTitle}</h2><p data-video-text="emptyText">{c.emptyText}</p><button type="button" id="videoReset" data-video-text="reset" onClick={()=>controller.current?.reset()}>{c.reset}</button></div><p id="videoLoadError" hidden={state.phase!=='error'} role="alert"><span>{c.loadError}</span><button className="video-text-button" type="button" onClick={()=>{void controller.current?.load();}}>{c.retry}</button></p>
    </aside>
    <article className="video-answer" id="videoAnswer" aria-labelledby="videoQuestionTitle" hidden={!hasResults}>
      <p id="videoCategory" className="video-eyebrow">{item?c[item.topic]:''}</p><h2 id="videoQuestionTitle" ref={title} tabIndex={-1} lang={view?.contentLanguage}>{view?.question}</h2>
      <p id="videoTranslationNote" className="video-privacy" hidden={!view||view.contentLanguage!=='ru'||language==='ru'}>{c.translationMissing}</p><p id="videoSummary" lang={view?.contentLanguage}>{view?.summary}</p>
      <div id="videoPlayer" className="video-player">{item&&view&&<VideoPlayer key={item.id} item={item} view={view} language={language} player={state.player} onPlay={start=>controller.current?.play(item.id,start)}/>}</div>
      <p className="video-privacy" data-video-text="privacy">{c.privacy}</p><div className="video-meta"><span id="videoPublished">{item?c.published+new Intl.DateTimeFormat(language==='jp'?'ja-JP':language==='en'?'en-GB':'ru-RU',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(`${item.publishedOn}T12:00:00Z`)):''}</span><span data-video-text="language">{c.language}</span></div><p id="videoOriginalTitle" className="video-original" lang={view?.contentLanguage}>{view?.title}</p>
      <div id="videoChapters" className="video-chapters" aria-label={c.chaptersLabel} data-video-aria="chaptersLabel" lang={view?.contentLanguage}>{view?.chapters.map((chapter,index)=><button type="button" key={index} data-seconds={chapter.seconds} aria-pressed={Boolean(state.player&&state.player.id===item?.id&&state.player.start===chapter.seconds)} onClick={()=>{if(item)controller.current?.play(item.id,chapter.seconds);}}>{videoTimestamp(chapter.seconds)} · {chapter.title}</button>)}</div>
      <div className="video-actions"><a id="videoWatch" className="btn btn-primary" href={item?videoWatchUrl(item,state.player?.id===item.id?state.player.start:0):'https://www.youtube.com/@muss0n/videos'} target="_blank" rel="noopener noreferrer" data-video-text="watch">{c.watch}</a><button id="videoSave" className="btn btn-secondary" type="button" disabled={!item||state.saving.has(item.id)||state.saved.has(item.id)} onClick={()=>{void controller.current?.save();}}>{item&&state.saved.has(item.id)?c.saved:item&&state.saving.has(item.id)?c.saving:c.save}</button><button id="videoShare" className="video-text-button" type="button" disabled={!item} data-video-text="share" onClick={()=>{void controller.current?.share();}}>{c.share}</button></div>
      <p id="videoNotice" className="video-notice" role="status" aria-live="polite">{notice}</p><a id="videoLogin" href="account.html#saved" hidden={!state.loginVisible} data-video-text="login">{c.login}</a>
      <a id="videoNext" className="video-next" href={item?videoNextSteps[item.nextStep]:'move.html#study'}><span data-video-text="next">{c.next}</span><strong id="videoNextTitle">{item?c[`next_${item.nextStep}`]:c.next_study}</strong></a><p className="video-disclaimer" data-video-text="disclaimer">{c.disclaimer}</p>
    </article></div>
    <section className="video-suggest"><div><h2 data-video-text="suggestTitle">{c.suggestTitle}</h2><p data-video-text="suggestText">{c.suggestText}</p></div><a className="btn btn-secondary" href="https://t.me/Russiatojapan" target="_blank" rel="noopener noreferrer" data-video-text="suggest">{c.suggest}</a></section>
    <VideoEditor state={state} language={language} controller={controller}/>
    <noscript><p>Для поиска и просмотра видео на сайте включи JavaScript. Все выпуски доступны на <a href="https://www.youtube.com/@muss0n/videos">канале Max in Japan</a>.</p></noscript>
  </main>;
}

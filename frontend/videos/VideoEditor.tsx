import { useLayoutEffect, useRef } from 'react';
import type { HTMLInputTypeAttribute, RefObject } from 'react';
import type { Language } from '../lib/i18n';
import { videoCopy } from './copy';
import type { VideoCopyKey } from './copy';
import { readVideoEditor, VideoValidationError, videoNextSteps, videoTimestamp, videoTopics, videoWatchUrl } from './model';
import type { VideoEditorFields } from './model';
import type { VideoController, VideoEditorState, VideoState } from './controller';

interface Props { state: VideoState; language: Language; controller: RefObject<VideoController | null> }
interface FieldProps { name:string; label:VideoCopyKey; language:Language; value:string; tag?:'input'|'textarea'; type?:HTMLInputTypeAttribute; contentLanguage?:string; required?:boolean; minLength?:number; maxLength?:number; wide?:boolean; placeholder?:string; disabled:boolean }
function Field({name,label,language,value,tag='input',type='text',contentLanguage,required,minLength,maxLength,wide,placeholder,disabled}:FieldProps){
  const attributes={name,defaultValue:value,lang:contentLanguage,required,minLength,maxLength,placeholder,disabled};
  return <label className={wide?'editor-wide':undefined}><span data-video-text={label}>{videoCopy[language][label]}</span>{tag==='textarea'?<textarea {...attributes}/>:<input {...attributes} type={type}/>}</label>;
}
function EditorForm({editor,language,controller}:Pick<Props,'language'|'controller'>&{editor:VideoEditorState}){
  const c=videoCopy[language],item=editor.initial,form=useRef<HTMLFormElement>(null);
  useLayoutEffect(()=>{form.current?.querySelector<HTMLInputElement>('[name="question"]')?.focus();},[]);
  function submit(event:React.SubmitEvent<HTMLFormElement>){
    event.preventDefault();if(editor.busy||!controller.current?.active())return;
    const element=event.currentTarget,get=(name:string)=>(element.elements.namedItem(name) as HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement|null)?.value||'';
    const translations=Object.fromEntries((['en','jp'] as const).map(language=>[language,Object.fromEntries(['question','title','summary','chapterTitles'].map(key=>[key,get(`${language}_${key}`)]))])) as VideoEditorFields['translations'];
    try{const value=readVideoEditor({question:get('question'),url:get('url'),title:get('title'),publishedOn:get('publishedOn'),topic:get('topic'),nextStep:get('nextStep'),summary:get('summary'),chapters:get('chapters'),published:(element.elements.namedItem('published') as HTMLInputElement).checked,translations});void controller.current.publish(value);}
    catch(error){const issue=error instanceof VideoValidationError?error:new VideoValidationError('editorError','question');controller.current.editorNotice(issue.key);const field=element.elements.namedItem(issue.field) as HTMLElement|null;const details=field?.closest('details');if(details)details.open=true;field?.focus();}
  }
  return <form id="videoEditorForm" ref={form} onInput={()=>controller.current?.dirty()} onSubmit={submit}>
    <Field name="question" label="question" language={language} value={item?.question||''} contentLanguage="ru" required minLength={8} maxLength={180} disabled={editor.busy}/>
    <Field name="url" label="url" language={language} value={item?videoWatchUrl(item):''} type="url" required placeholder="https://www.youtube.com/watch?v=…" disabled={editor.busy}/>
    <Field name="title" label="title" language={language} value={item?.title||''} contentLanguage="ru" required minLength={3} maxLength={180} disabled={editor.busy}/>
    <Field name="publishedOn" label="date" language={language} value={item?.publishedOn||new Date().toISOString().slice(0,10)} type="date" required disabled={editor.busy}/>
    <label><span data-video-text="topic">{c.topic}</span><select name="topic" defaultValue={item?.topic||'move'} disabled={editor.busy}>{videoTopics.map(topic=><option key={topic} value={topic} data-video-text={topic}>{c[topic]}</option>)}</select></label>
    <label><span data-video-text="nextStep">{c.nextStep}</span><select name="nextStep" defaultValue={item?.nextStep||'move'} disabled={editor.busy}>{(Object.keys(videoNextSteps) as (keyof typeof videoNextSteps)[]).map(step=><option key={step} value={step}>{c[`next_${step}`]}</option>)}</select></label>
    <Field name="summary" label="summary" language={language} value={item?.summary||''} contentLanguage="ru" tag="textarea" required minLength={15} maxLength={700} wide disabled={editor.busy}/>
    <Field name="chapters" label="chapters" language={language} value={item?.chapters.map(chapter=>`${videoTimestamp(chapter.seconds)} ${chapter.title}`).join('\n')||''} contentLanguage="ru" tag="textarea" maxLength={1400} placeholder={c.chaptersExample} wide disabled={editor.busy}/>
    <label><span data-video-text="publish">{c.publish}</span><input type="checkbox" name="published" defaultChecked={item?.published||false} disabled={editor.busy}/></label>
    {(['en','jp'] as const).map(target=><details key={target} className="editor-wide video-translation-fields"><summary data-video-text={target==='en'?'translationEn':'translationJp'}>{target==='en'?c.translationEn:c.translationJp}</summary><p data-video-text="translationHelp">{c.translationHelp}</p>{(['question','title','summary','chapterTitles'] as const).map(key=><Field key={key} name={`${target}_${key}`} label={key==='chapterTitles'?'translatedChapters':key} language={language} value={key==='chapterTitles'?item?.translations?.[target]?.chapterTitles.join('\n')||'':item?.translations?.[target]?.[key]||''} contentLanguage={target==='jp'?'ja':target} tag={key==='summary'||key==='chapterTitles'?'textarea':'input'} maxLength={key==='summary'?700:key==='chapterTitles'?1100:180} disabled={editor.busy}/>)}</details>)}
    <div className="editor-wide"><button type="submit" disabled={editor.busy} data-video-text="submit">{c.submit}</button><button type="button" disabled={editor.busy} data-video-text="cancel" onClick={()=>controller.current?.closeEditor()}>{c.cancel}</button><p role="status">{editor.notice?c[editor.notice]:''}</p></div>
  </form>;
}
export function VideoEditor({state,language,controller}:Props){
  const c=videoCopy[language];
  return <section id="videoEditor" className="video-editor" hidden={!state.ownerItems}>{state.ownerItems&&<><h2 data-video-text="editor">{c.editor}</h2><p data-video-text="editorHelp">{c.editorHelp}</p><button type="button" disabled={state.editor?.busy||false} data-video-text="add" onClick={()=>controller.current?.openEditor(null)}>{c.add}</button>
    {state.ownerItems&&state.editor&&<EditorForm key={state.editor.generation} editor={state.editor} language={language} controller={controller}/>}
    <div id="videoEditorList">{state.ownerItems?.map(item=><div className="editor-row" key={item.id}><span lang="ru">{item.question}</span><span data-video-text={item.published?'public':'draft'}>{item.published?c.public:c.draft}</span><button type="button" disabled={state.editor?.busy||false} data-video-text="edit" onClick={()=>controller.current?.openEditor(item.id)}>{c.edit}</button></div>)}</div>
  </>}</section>;
}

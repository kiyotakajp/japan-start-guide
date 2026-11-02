import test from 'node:test';
import assert from 'node:assert/strict';
import { createVideoApi, VideoApiError } from '../frontend/videos/api';
import type { VideoApi } from '../frontend/videos/api';
import { createVideoController } from '../frontend/videos/controller';
import { filterVideos, localizedVideo, parseVideoChapters, parseVideoUrl, readVideoEditor, videoCatalogue, videoItemSchema, VideoValidationError } from '../frontend/videos/model';
import type { VideoEditorFields, VideoItem } from '../frontend/videos/model';
import type { Language } from '../frontend/lib/i18n';

const item: VideoItem = {id:'first-video',videoId:'dP34Q06F7BM',question:'Как выбрать языковую школу?',title:'Выпуск про школу',summary:'Подробное описание выбора языковой школы.',topic:'study',nextStep:'study',publishedOn:'2026-09-01',published:true,chapters:[{seconds:0,title:'Начало'},{seconds:200,title:'Проверка'}],translations:{en:{question:'How can I choose a school?',title:'School episode',summary:'A detailed explanation of the school choice.',chapterTitles:['Start','Checks']},jp:{question:'日本語学校の選び方は？',title:'学校について',summary:'日本語学校を選ぶときに確認すること。',chapterTitles:['はじめに','確認']}}};
const later: VideoItem = {...item,id:'second-video',publishedOn:'2026-09-02'};
const fields: VideoEditorFields = {question:item.question,url:'https://youtu.be/'+item.videoId,title:item.title,publishedOn:item.publishedOn,topic:item.topic,nextStep:item.nextStep,summary:item.summary,chapters:'00:00 Начало\n03:20 Проверка',published:true,translations:{en:{...item.translations!.en!,chapterTitles:'Start\nChecks'},jp:{...item.translations!.jp!,chapterTitles:'はじめに\n確認'}}};
const deferred = <T,>() => { let resolve!:(value:T)=>void; const promise=new Promise<T>(done=>{resolve=done;}); return {promise,resolve}; };
const tick = async () => { for(let i=0;i<6;i++)await new Promise(setImmediate); };
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status});
function fixture(overrides:Partial<VideoApi>={},options:{href?:string;signedIn?:boolean}={}){
  let href=options.href||'https://guide.example/videos.html',language:Language='en',confirm=true;
  const api:VideoApi={catalogue:async()=>[later,item],session:async()=>options.signedIn||false,signedIn:()=>options.signedIn||false,savedIds:async()=>new Set(),editor:async()=>[item,later],save:async()=> 'saved',publish:async()=> 'saved',...overrides};
  const copied:string[]=[],controller=createVideoController({api,language:()=>language,href:()=>href,replaceHref:value=>{href=value;},mobile:()=>true,copy:async value=>{copied.push(value);},confirmDiscard:()=>confirm,newId:()=> 'video-new'});
  return {api,controller,copied,href:()=>href,language:(value:Language)=>{language=value;controller.languageChanged();},confirm:(value:boolean)=>{confirm=value;}};
}

test('video input parsers retain the supported hosts, timestamps and strict boundaries',()=>{
  for(const prefix of ['https://youtu.be/','https://youtube.com/watch?v=','https://www.youtube.com/shorts/','https://m.youtube.com/embed/','https://youtube.com/live/'])assert.equal(parseVideoUrl(prefix+item.videoId),item.videoId);
  for(const value of ['javascript:alert(1)','http://youtu.be/'+item.videoId,'https://youtube.com.evil.test/watch?v='+item.videoId,'https://user:password@youtube.com/watch?v='+item.videoId,'https://youtu.be:444/'+item.videoId,'https://youtu.be/not-an-id'])assert.equal(parseVideoUrl(value),null);
  assert.deepEqual(parseVideoChapters('03:20 Title\n1:02:03 Hour\n24:00:00 End').map(chapter=>chapter.seconds),[200,3723,86400]);
  for(const text of ['03:99 Bad','24:00:01 Bad','01:60:00 Bad','03:20','not a timestamp'])assert.throws(()=>parseVideoChapters(text),VideoValidationError);
});
test('catalogues validate data, preserve separate public/editor order and never mutate source records',()=>{
  const raw={items:[item,{...later,videoId:'<script>'},later,{...item,title:'Last value'}]},before=structuredClone(raw);
  assert.deepEqual(videoCatalogue(raw).map(item=>item.id),[later.id,item.id]);assert.deepEqual(videoCatalogue(raw,false).map(item=>item.id),[item.id,later.id]);
  assert.equal(videoCatalogue(raw)[1]!.title,'Last value');assert.deepEqual(raw,before);
  assert.throws(()=>videoCatalogue({items:'not an array'}));assert.throws(()=>videoCatalogue({items:Array(1001).fill(item)}));assert.equal(videoCatalogue({items:Array(501).fill(item)}).length,1);
  assert.equal(videoItemSchema.safeParse({...item,publishedOn:'2026-02-31'}).success,false);
});
test('localized text, original chapter fallback and cross-language search preserve the catalogue',()=>{
  const before=structuredClone(item),jp=localizedVideo(item,'jp');assert.equal(jp.contentLanguage,'ja');assert.equal(jp.chapters[1]!.title,'確認');
  assert.equal(localizedVideo({...item,translations:{}},'en').contentLanguage,'ru');
  assert.equal(localizedVideo({...item,translations:{en:{...item.translations!.en!,chapterTitles:['Only one']}}},'en').chapters[1]!.title,'Проверка');
  for(const search of ['日本語学校','choose school','выбрать school'])assert.equal(filterVideos([item],'all',search,()=> 'Study').length,1);
  assert.equal(filterVideos([item],'work','',()=> 'Work').length,0);assert.deepEqual(item,before);
});
test('editor input preserves both translations and chapter times, permits explicit removal and rejects partial packs',()=>{
  const before=structuredClone(fields),value=readVideoEditor(fields);assert.equal(value.videoId,item.videoId);assert.equal(value.chapters[1]!.seconds,200);assert.deepEqual(value.translations,item.translations);assert.deepEqual(fields,before);
  const blank={question:'',title:'',summary:'',chapterTitles:''};assert.deepEqual(readVideoEditor({...fields,translations:{en:blank,jp:blank}}).translations,{});
  for(const patch of [{url:'https://evil.test'},{chapters:'03:99 Bad'},{chapters:Array(13).fill('00:00 Title').join('\n')},{translations:{...fields.translations,jp:{...fields.translations.jp,chapterTitles:'Wrong count'}}}])assert.throws(()=>readVideoEditor({...fields,...patch}),VideoValidationError);
});
test('video transport follows every owned saved page and rejects repeated or malformed cursors',async()=>{
  const calls:string[]=[],abort=new AbortController();
  const api=createVideoApi(async(input,init)=>{calls.push(String(input));assert.equal(init?.credentials,'same-origin');assert.equal(init?.cache,'no-store');return response(calls.length===1?{savedItems:[{itemType:'video',itemKey:item.id}],nextCursor:'next-page'}:{savedItems:[{itemType:'video',itemKey:later.id}]});},abort.signal);
  assert.deepEqual([...await api.savedIds()],[item.id,later.id]);assert.deepEqual(calls,['/api/saved-items','/api/saved-items?cursor=next-page']);
  for(const cursor of ['bad<cursor>',123])await assert.rejects(createVideoApi(async()=>response({savedItems:[],nextCursor:cursor}),new AbortController().signal).savedIds());
  await assert.rejects(createVideoApi(async()=>response({savedItems:[],nextCursor:'repeat'}),new AbortController().signal).savedIds());
});
test('writes refresh the same-origin session and use CSRF; guests and retired requests cannot write',async()=>{
  const calls:{path:string;init:RequestInit}[]=[],abort=new AbortController();
  const api=createVideoApi(async(input,init={})=>{const path=String(input);calls.push({path,init});return path==='/api/auth/me'?response({user:{id:'owner'},csrfToken:'test-video-csrf'}):response({});},abort.signal);
  assert.equal(await api.save(item,'Question','Title','https://guide.example/videos.html#'+item.id),'saved');assert.equal(calls.length,2);assert.equal(calls[1]!.init.method,'POST');assert.equal(new Headers(calls[1]!.init.headers).get('X-CSRF-Token'),'test-video-csrf');assert.equal(calls[1]!.init.redirect,'error');
  const guestCalls:string[]=[],guest=createVideoApi(async input=>{guestCalls.push(String(input));return response({},401);},new AbortController().signal);assert.equal(await guest.save(item,'Q','T','https://guide.example'),'login');assert.deepEqual(guestCalls,['/api/auth/me']);
  const auth=deferred<Response>(),lateCalls:string[]=[],signal=new AbortController(),late=createVideoApi(async input=>{lateCalls.push(String(input));return auth.promise;},signal.signal),pending=late.save(item,'Q','T','https://guide.example');signal.abort();auth.resolve(response({user:{id:'owner'},csrfToken:'test-video-csrf'}));assert.equal(await pending,'login');assert.deepEqual(lateCalls,['/api/auth/me']);
});
test('denied owner-editor reads do not sign out ordinary members and error codes stay data',async()=>{
  const api=createVideoApi(async input=>String(input)==='/api/auth/me'?response({user:{id:'member'},csrfToken:'test-video-csrf'}):response({error:{code:'FORBIDDEN'}},403),new AbortController().signal);
  assert.equal(await api.session(),true);await assert.rejects(api.editor(),VideoApiError);assert.equal(api.signedIn(),true);
});
test('controller preserves query/deep links, rejects stale player controls and retires every action',async()=>{
  const f=fixture({}, {href:'https://guide.example/videos.html?topic=study#first-video'});f.controller.start();await tick();assert.equal(f.controller.snapshot().selectedId,item.id);assert.match(f.href(),/\?topic=study#first-video$/);
  f.controller.play(item.id,200);assert.equal(f.controller.snapshot().player?.start,200);f.controller.choose(later.id);f.controller.play(item.id,200);assert.equal(f.controller.snapshot().player,null);f.controller.play(later.id,123);assert.equal(f.controller.snapshot().player,null);
  await f.controller.share();assert.deepEqual(f.copied,['https://guide.example/videos.html#second-video']);f.controller.retire();const before=f.controller.snapshot();f.controller.reset();f.controller.choose(item.id);await f.controller.save();assert.equal(f.controller.snapshot(),before);
});
test('stale catalogue responses cannot overwrite a retry and failed reads never become a false empty success',async()=>{
  const first=deferred<VideoItem[]>(),second=deferred<VideoItem[]>();let calls=0;
  const f=fixture({catalogue:()=>++calls===1?first.promise:second.promise});f.controller.start();const refresh=f.controller.load();second.resolve([later]);await refresh;first.resolve([item]);await tick();assert.deepEqual(f.controller.snapshot().items,[later]);
  const bad=fixture({catalogue:async()=>{throw Error('offline');}});bad.controller.start();await tick();assert.equal(bad.controller.snapshot().phase,'error');assert.equal(bad.controller.snapshot().selectedId,null);
});
test('duplicate saves are locked, late collection reads retain new saves and selection changes do not borrow success notices',async()=>{
  const saving=deferred<'saved'|'login'>(),savedRead=deferred<Set<string>>();let writes=0;
  const f=fixture({save:()=>{writes++;return saving.promise;},savedIds:()=>savedRead.promise},{signedIn:true});f.controller.start();await tick();
  const pending=f.controller.save();void f.controller.save();assert.equal(writes,1);f.controller.choose(item.id);saving.resolve('saved');await pending;savedRead.resolve(new Set());await tick();assert.equal(f.controller.snapshot().saved.has(later.id),true);assert.equal(f.controller.snapshot().notice,null);assert.equal(f.controller.snapshot().saving.size,0);
});
test('editor cancellation preserves the draft, in-flight writes lock edits and retirement rejects late completion',async()=>{
  const publishing=deferred<'saved'|'login'>();let writes=0;
  const f=fixture({publish:()=>{writes++;return publishing.promise;}},{signedIn:true});f.controller.start();await tick();assert.equal(f.controller.openEditor(item.id),true);f.controller.dirty();const generation=f.controller.snapshot().editor!.generation;
  f.confirm(false);assert.equal(f.controller.openEditor(later.id),false);assert.equal(f.controller.closeEditor(),false);assert.equal(f.controller.snapshot().editor!.generation,generation);
  const pending=f.controller.publish(readVideoEditor(fields));void f.controller.publish(readVideoEditor(fields));assert.equal(writes,1);assert.equal(f.controller.openEditor(null),false);assert.equal(f.controller.snapshot().editor!.busy,true);f.language('jp');assert.equal(f.controller.snapshot().editor!.generation,generation);
  f.controller.retire();publishing.resolve('saved');await pending;assert.equal(f.controller.snapshot().editor!.dirty,true);assert.equal(f.controller.snapshot().editor!.notice,null);
});

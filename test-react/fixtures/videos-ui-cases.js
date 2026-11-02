import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act, createElement } from 'react';
import { PreferencesProvider, usePreferences } from '../../frontend/lib/i18n.tsx';
import { VideosPage } from '../../frontend/videos/VideosPage.tsx';
import { parseVideoUrl, parseVideoChapters } from '../../frontend/videos/model.ts';
import { videoText } from '../../frontend/videos/copy.ts';
import { seedVideos, mergeVideos } from '../../server/video-catalog.js';
const csrf='test-editor-csrf';
const install=w=>{for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'])Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});};
const tick=async()=>{await act(async()=>{for(let i=0;i<6;i++)await new Promise(setImmediate);});};
async function domFixture(t,{signedIn=false,editor=false,failLoad=false,failSave=false,url='https://guide.example/videos.html',items=mergeVideos([])}={}){
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url,pretendToBeVisual:true}),w=dom.window;install(w);
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=function(){};
 const calls=[],errors=[],savedItems=[];w.addEventListener('error',event=>errors.push(event.error));
 w.fetch=async(path,options={})=>{
  const body=options.body?JSON.parse(options.body):null;calls.push({path,options,body});let status=200,payload={};
  if(path==='/api/videos'){if(failLoad)status=503;else payload={items};}
  else if(path==='/api/auth/me'){if(!signedIn)status=401;else payload={user:{email:'owner@example.com'},csrfToken:csrf};}
  else if(path==='/api/saved-items'){if(options.method==='POST'){if(failSave)status=503;else savedItems.push(body);}payload={savedItems};}
  else if(path==='/api/video-editor'){if(!editor)status=403;else payload={items};}
  else if(path.startsWith('/api/video-editor/')&&options.method==='PUT'){const id=path.split('/').at(-1),index=items.findIndex(item=>item.id===id),entry={...body,id};if(index<0)items.push(entry);else items[index]=entry;payload={item:entry};}
  else throw Error('Unexpected fetch '+path);
  return{ok:status<400,status,json:async()=>structuredClone(payload)};
 };
 const nativeClick=w.HTMLElement.prototype.click,nativeDispatch=w.EventTarget.prototype.dispatchEvent;
 w.HTMLElement.prototype.click=function(){let result;act(()=>{result=nativeClick.call(this);});return result;};
 w.EventTarget.prototype.dispatchEvent=function(event){if(this instanceof w.HTMLElement&&['input','change','submit','load','error'].includes(event.type)){let result;act(()=>{result=nativeDispatch.call(this,event);});return result;}return nativeDispatch.call(this,event);};
 let changeLanguage;
 function Content(){changeLanguage=usePreferences().setLanguage;return createElement(VideosPage);}
 const {createRoot}=await import('react-dom/client'),root=createRoot(w.document.querySelector('#root'));
 act(()=>root.render(createElement(PreferencesProvider,null,createElement(Content))));
 w.changeVideoLanguage=language=>{install(w);act(()=>changeLanguage(language));};
 w.JSGVideos={parseVideoUrl,parseChapters:value=>{try{return parseVideoChapters(value);}catch(error){throw Error(videoText(w.localStorage.getItem('siteLanguage')||'ru',error.key));}}};
 t.after(()=>{install(w);act(()=>root.unmount());assert.deepEqual(errors,[]);w.close();});
 await tick();assert.deepEqual(errors,[]);
 return{w,d:w.document,calls,errors,retry:()=>{failLoad=false;failSave=false;}};
}

test("September videos are unique, newest first, and retain deep links and source chapter times", async t => {
    assert.equal(new Set(seedVideos.map(item => item.id)).size,seedVideos.length);
    assert.equal(new Set(seedVideos.map(item => item.videoId)).size,seedVideos.length);
    const {d}=await domFixture(t);
    assert.deepEqual([...d.querySelectorAll('[data-question]')].slice(0,4).map(el=>el.dataset.question),["part-time-real-budget","move-through-work","relocation-budget-2026","school-documents-arrival"]);
    for (const [id,videoId,date] of [["part-time-real-budget","buqZpPMt4AE","2026-09-24"],["move-through-work","8i49V1E5_6U","2026-09-18"],["relocation-budget-2026","PsAjKjLJzO8","2026-09-12"],["school-documents-arrival","cJKWGO92isE","2026-09-03"]]) {
        const entry = seedVideos.find(item=>item.id===id);
        assert.equal(entry.videoId,videoId); assert.equal(entry.publishedOn,date);
        d.querySelector(`[data-question="${id}"]`).click();
        assert.ok(d.getElementById('videoWatch').href.includes(videoId));
        assert.equal(d.querySelector('iframe'),null);
    }
    d.querySelector('[data-seconds="346"]').click();
    assert.match(d.querySelector('iframe').src,/cJKWGO92isE\?start=346&autoplay=0$/);
});

test("FAQ filters, searches and empty states work without loading a third-party player", async (t) => {
    const { w, d } = await domFixture(t);
    assert.equal(d.querySelectorAll("[data-question]").length, seedVideos.length);
    assert.equal(d.querySelector("iframe"), null);
    d.querySelector('[data-topic="housing"]').click(); assert.equal(d.querySelectorAll("[data-question]").length, 2);
    const search = d.getElementById("videoSearch"); search.value = "невозможныйзапрос"; search.dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.equal(d.getElementById("videoEmpty").hidden, false); assert.equal(d.getElementById("videoAnswer").hidden, true);
    d.getElementById("videoReset").click(); assert.equal(d.querySelectorAll("[data-question]").length, seedVideos.length);
    d.querySelector('[data-question="student-budget"]').click();
    assert.match(d.getElementById("videoNext").href, /account\.html#budget$/);
    assert.equal(w.location.hash, "#student-budget");
    d.querySelector('[data-question="rent-apartment"]').click();
    assert.match(d.getElementById("videoNext").href, /account\.html#tasks$/);
    w.changeVideoLanguage("en"); assert.equal(d.getElementById("videoSave").textContent, "Save to my account");
    w.changeVideoLanguage("jp"); assert.equal(d.getElementById("videoSave").textContent, "アカウントに保存");
});
test("question deep links and chapter selection create one privacy-enhanced player without autoplay", async (t) => {
    const { d } = await domFixture(t, { url: "https://guide.example/videos.html#student-budget" });
    assert.match(d.getElementById("videoQuestionTitle").textContent, /студента/);
    d.querySelector('[data-seconds="219"]').click();
    assert.equal(d.querySelectorAll("iframe").length, 1);
    assert.match(d.querySelector("iframe").src, /youtube-nocookie\.com\/embed\/PptECX9lbSs\?start=219&autoplay=0$/);
    assert.equal(d.querySelector("iframe").getAttribute('referrerpolicy'), "strict-origin-when-cross-origin");
    assert.match(d.getElementById("videoWatch").href, /t=219s$/);
    d.querySelector('[data-question="choose-school"]').click(); assert.equal(d.querySelector("iframe"), null);
});

test("video posters prefer HD, fall back once on missing images, and still open only on request", async t => {
    for (const failure of ["error", "placeholder"]) {
        const { w, d } = await domFixture(t, { url: "https://guide.example/videos.html#student-budget" });
        const image = d.querySelector(".video-poster img");
        assert.match(image.src, /PptECX9lbSs\/maxresdefault\.jpg$/);
        assert.equal(image.width, 1280); assert.equal(image.height, 720);
        if (failure === "placeholder") {
            Object.defineProperty(image, "naturalWidth", { value: 120 }); image.dispatchEvent(new w.Event("load"));
        } else image.dispatchEvent(new w.Event("error"));
        assert.match(image.src, /PptECX9lbSs\/hqdefault\.jpg$/);
        image.dispatchEvent(new w.Event("error")); assert.match(image.src, /\/hqdefault\.jpg$/);
        assert.equal(d.querySelector("iframe"), null);
        d.querySelector(".video-poster").click();
        assert.match(d.querySelector("iframe").src, /youtube-nocookie\.com\/embed\/PptECX9lbSs/);
    }
});
test("guests get a login path, signed-in users save once with CSRF and failures remain retryable", async (t) => {
    const guest = await domFixture(t); guest.d.getElementById("videoSave").click(); await tick();
    assert.equal(guest.d.getElementById("videoLogin").hidden, false);
    assert.ok(!guest.calls.some((call) => call.options.method === "POST"));
    const member = await domFixture(t, { signedIn: true, failSave: true }); member.d.getElementById("videoSave").click(); await tick();
    assert.equal(member.d.getElementById("videoSave").disabled, false); assert.match(member.d.getElementById("videoNotice").textContent, /Не удалось/);
    member.retry(); member.d.getElementById("videoSave").click(); await tick();
    assert.equal(member.d.getElementById("videoSave").textContent, "Сохранено ✓");
    const save = member.calls.filter((call) => call.options.method === "POST").at(-1);
    assert.equal(save.options.headers["X-CSRF-Token"], csrf); assert.equal(save.body.itemType, "video");
    assert.equal(save.body.metadata.url, "https://guide.example/videos.html#part-time-real-budget");
    assert.equal(member.d.getElementById("videoEditor").hidden, true);
});
test("a full saved collection explains the limit in all languages without a false success", async (t) => {
    const { w, d } = await domFixture(t, { signedIn: true });
    const original = w.fetch;
    w.fetch = async (path, options) => options?.method === "POST" ? { ok: false, status: 409, json: async () => ({ error: { code: "SAVED_LIMIT_REACHED" } }) } : original(path, options);
    for (const language of ["ru", "en", "jp"]) {
        w.changeVideoLanguage(language); await tick();
        d.getElementById("videoSave").click(); await tick();
        assert.match(d.getElementById("videoNotice").textContent, /500/);
        assert.equal(d.getElementById("videoSave").disabled, false);
        if (language !== "ru") assert.doesNotMatch(d.getElementById("videoNotice").textContent, /[А-Яа-яЁё]/);
    }
});

test("failed catalogue loads offer retry and never pretend to be an empty successful result", async (t) => {
    const { d, retry } = await domFixture(t, { failLoad: true });
    assert.equal(d.getElementById("videoLoadError").hidden, false);
    retry(); d.querySelector("#videoLoadError button").click(); await tick();
    assert.equal(d.querySelectorAll("[data-question]").length, seedVideos.length);
    assert.equal(d.getElementById("videoLoadError").hidden, true);
});
test("owner form handles real YouTube URL parsing, draft edits and strict chapter formats", async (t) => {
    const { w, d, calls } = await domFixture(t, { signedIn: true, editor: true });
    const parse = w.JSGVideos.parseVideoUrl;
    assert.equal(parse("https://youtu.be/dP34Q06F7BM?t=10"), "dP34Q06F7BM");
    assert.equal(parse("https://www.youtube.com/watch?v=dP34Q06F7BM&list=test"), "dP34Q06F7BM");
    for (const url of ["javascript:alert(1)", "https://youtube.com.attacker.example/watch?v=dP34Q06F7BM", "https://user@youtube.com/watch?v=dP34Q06F7BM", "https://youtu.be/not-valid", "http://youtube.com/watch?v=dP34Q06F7BM"]) assert.equal(parse(url), null);
    assert.equal(w.JSGVideos.parseChapters("03:20 Проверка")[0].seconds, 200);
    assert.throws(() => w.JSGVideos.parseChapters("03:99 Ошибка"));
    d.querySelector("#videoEditor > button").click();
    const form = d.getElementById("videoEditorForm");
    assert.equal(form.elements.published.checked, false);
    form.elements.question.value = "Новый вопрос об учёбе в Японии?";
    form.elements.url.value = "https://youtu.be/dP34Q06F7BM";
    form.elements.title.value = "Выпуск про учёбу";
    form.elements.summary.value = "Подробное описание нового выпуска про учёбу.";
    form.elements.chapters.value = "00:00 Начало\n03:20 Подготовка";
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await tick();
    const put = calls.find((call) => call.options.method === "PUT");
    assert.ok(put); assert.equal(put.body.published, false); assert.equal(put.body.chapters[1].seconds, 200);
    assert.ok(d.getElementById("videoEditorList").textContent.includes("Новый вопрос"));
});
test("owner editor translates labels live without losing an unsaved Russian draft", async (t) => {
    const { w, d, calls } = await domFixture(t, { signedIn: true, editor: true });
    d.querySelector('#videoEditor > button').click();
    const form = d.getElementById("videoEditorForm");
    form.elements.question.value = "Мой ещё не сохранённый вопрос";
    form.elements.summary.value = "Моё описание видео, которое нельзя потерять.";
    form.elements.question.dispatchEvent(new w.Event("input", { bubbles: true }));
    for (const language of ["en", "jp"]) {
        w.changeVideoLanguage(language);
        assert.equal(d.getElementById("videoEditorForm"), form);
        assert.equal(form.elements.question.value, "Мой ещё не сохранённый вопрос");
        assert.equal(form.elements.summary.value, "Моё описание видео, которое нельзя потерять.");
        for (const label of d.querySelectorAll("#videoEditor [data-video-text]")) assert.doesNotMatch(label.textContent, /[А-Яа-яЁё]/);
        for (const element of d.querySelectorAll("[data-video-aria]")) assert.doesNotMatch(element.getAttribute("aria-label"), /[А-Яа-яЁё]/);
        assert.doesNotMatch(form.elements.chapters.placeholder, /[А-Яа-яЁё]/);
        assert.equal(form.elements.question.lang, "ru");
    }
    assert.ok(!calls.some((call) => call.options.method === "PUT"));
});

test("owner translation fields preserve drafts, validate chapter counts and save both locales", async (t) => {
    const { w, d, calls } = await domFixture(t, { signedIn: true, editor: true });
    d.querySelector("#videoEditorList button").click();
    const form = d.getElementById("videoEditorForm");
    const original = mergeVideos([])[0];
    assert.equal(form.elements.en_question.value, original.translations.en.question);
    assert.equal(form.elements.jp_question.lang, "ja");
    form.elements.en_question.value = "My edited English question?";
    form.elements.en_question.dispatchEvent(new w.Event("input", { bubbles: true }));
    w.changeVideoLanguage("jp");
    assert.equal(form.elements.en_question.value, "My edited English question?");
    form.elements.jp_chapterTitles.value = "数が合わないチャプター";
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await tick();
    assert.ok(!calls.some((call) => call.options.method === "PUT"));
    assert.equal(form.elements.jp_question.closest("details").open, true);
    assert.equal(form.querySelector('[type="submit"]').disabled, false);
    form.elements.jp_chapterTitles.value = original.translations.jp.chapterTitles.join("\n");
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await tick();
    const saved = calls.find((call) => call.options.method === "PUT").body;
    assert.equal(saved.translations.en.question, "My edited English question?");
    assert.deepEqual(saved.translations.jp.chapterTitles, original.translations.jp.chapterTitles);
    assert.equal(saved.chapters[0].seconds, original.chapters[0].seconds);
    for (const language of ["en", "jp"]) for (const key of ["question", "title", "summary", "chapterTitles"]) form.elements[`${language}_${key}`].value = "";
    form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await tick();
    assert.deepEqual(calls.filter((call) => call.options.method === "PUT").at(-1).body.translations, {});
});

test("video question, description, chapters, title and search follow the selected language", async (t) => {
    const { w, d } = await domFixture(t);
    for (const language of ["en", "jp", "ru"]) {
        w.changeVideoLanguage(language);
        for (const button of d.querySelectorAll("[data-question]")) {
            button.click();
            for (const id of ["videoQuestionTitle", "videoSummary", "videoOriginalTitle", "videoChapters"]) {
                const el = d.getElementById(id);
                if (language !== "ru") assert.doesNotMatch(el.textContent, /[А-Яа-яЁё]/);
                assert.equal(el.lang, language === "jp" ? "ja" : language);
            }
            assert.equal(d.getElementById("videoTranslationNote").hidden, true);
        }
    }
    w.changeVideoLanguage("jp");
    d.getElementById("videoSearch").value = "日本語学校";
    d.getElementById("videoSearch").dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.ok(d.querySelectorAll("[data-question]").length > 0);
    assert.doesNotMatch(d.getElementById("videoSearch").placeholder, /[А-Яа-яЁё]/);
});

test("new untranslated answers have an explicit fallback and localized text stays safe", async (t) => {
    const { w, d } = await domFixture(t, { items: [{ ...seedVideos[0], id: "untranslated" }] });
    w.changeVideoLanguage("en");
    assert.equal(d.getElementById("videoTranslationNote").hidden, false);
    assert.equal(d.getElementById("videoSummary").lang, "ru");
    const attack = { ...mergeVideos([])[0], translations: { en: { question: "<img src=x onerror=alert(1)>", title: "<script>alert(1)</script>", summary: "<svg onload=alert(1)>", chapterTitles: ["<b>unsafe</b>"] } } };
    const other = await domFixture(t, { items: [attack] }); other.w.changeVideoLanguage("en");
    assert.equal(other.d.querySelector("#videoQuestionTitle img,#videoSummary svg,#videoOriginalTitle script,#videoChapters b"), null);
});

test("question and summary text cannot inject executable HTML", async (t) => {
    const { d } = await domFixture(t, { items: [{ ...seedVideos[0], question: '<img src=x onerror="alert(1)">', summary: "<script>alert(1)</script>" }] });
    assert.equal(d.getElementById("videoQuestionTitle").querySelector("img"), null);
    assert.equal(d.getElementById("videoSummary").querySelector("script"), null);
    assert.match(d.getElementById("videoQuestionTitle").textContent, /onerror/);
});

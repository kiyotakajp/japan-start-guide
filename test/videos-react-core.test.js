import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');

test('the 23 original video cases remain present exactly once after moving interface checks to React',async()=>{
  const sources=await Promise.all(['test/videos.test.js','test-react/fixtures/videos-ui-cases.js'].map(read));
  const titles=sources.flatMap(source=>[...source.matchAll(/test\("([^"]+)"/g)].map(match=>match[1]));
  const original=[
  "public video catalogue needs no session, excludes drafts and shares a bounded server cache",
  "video editing requires a session, verified owner email, same-origin request and CSRF",
  "owner edits survive reload, invalidate public cache and can hide a seeded question",
  "editor validates IDs, topic, lengths, chapters, links and rejects extra fields before writes",
  "all published seed answers have complete English and Japanese editorial translations",
  "video translations persist with strict locale, length and chapter validation",
  "authenticated saved videos use the existing owned collection",
  "owner configuration is explicit and can be disabled",
  "video page, Docker assets and CSP include only narrow player origins",
  "new sharing card is served without exposing other public files and keeps the previous card",
  "September videos are unique, newest first, and retain deep links and source chapter times",
  "FAQ filters, searches and empty states work without loading a third-party player",
  "question deep links and chapter selection create one privacy-enhanced player without autoplay",
  "video posters prefer HD, fall back once on missing images, and still open only on request",
  "guests get a login path, signed-in users save once with CSRF and failures remain retryable",
  "a full saved collection explains the limit in all languages without a false success",
  "failed catalogue loads offer retry and never pretend to be an empty successful result",
  "owner form handles real YouTube URL parsing, draft edits and strict chapter formats",
  "owner editor translates labels live without losing an unsaved Russian draft",
  "owner translation fields preserve drafts, validate chapter counts and save both locales",
  "video question, description, chapters, title and search follow the selected language",
  "new untranslated answers have an explicit fallback and localized text stays safe",
  "question and summary text cannot inject executable HTML"
];
  for(const title of original)assert.equal(titles.filter(value=>value===title).length,1,title);
});
test('videos use a real React page while the old asset can no longer install a second DOM renderer',async()=>{
  const [legacy,pages,entry,server]=await Promise.all(['assets/js/videos.js','frontend/pages.ts','frontend/videos-main.tsx','server/app.js'].map(read));
  assert.doesNotMatch(legacy,/createElement|innerHTML|addEventListener|fetch\(/);
  assert.match(pages,/videos:.*file: 'videos.html'/);
  assert.match(entry,/hydratePage\('videos', <VideosPage/);
  assert.match(entry,/JSGVideos: Object.freeze/);
  assert.match(server,/const reactPages = new Set\(\[[^\]]*"videos.html"/);
});

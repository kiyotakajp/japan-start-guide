import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
test('questionnaire controls/resume and storage-notice semantic wrappers are authored as JSX, not visible native builders',async()=>{
 const [entry,frame,notice]=await Promise.all(['frontend/route/language-entry.tsx','frontend/route/QuizFrameScaffold.tsx','frontend/route/PlannerStorageNotice.tsx'].map(read));
 const block=entry.slice(entry.indexOf('interface PlannerShellBinding'),entry.indexOf('interface CalendarBinding'));
 assert.doesNotMatch(block,/createElement\(['"](?:p|button|label|section|aside)['"]\)|\.className\s*=|\.textContent\s*=|\.innerHTML|dangerouslySetInnerHTML/);
 assert.match(frame,/<span className="quiz-frame-controls" data-quiz-frame-root=""/);assert.match(frame,/<p className="quiz-resume" data-quiz-frame-root=""/);assert.match(notice,/<p id="routeStorageWarning" className="route-privacy" role="status"/);
 assert.doesNotMatch(frame+notice,/localStorage|sessionStorage|fetch\(|createRoot|createElement\(|innerHTML|@ts-ignore|@ts-nocheck|:\s*any\b/);
});
test('original scaffold excerpt remains independently pinned before replacement',async()=>{
 const native=JSON.parse(await read('test/helpers/questionnaire-scaffold-native.json'));
 assert.equal(native.frames.length,57);assert.equal(native.base,'f747ea5d911fb33c078128621aa87def6c24e887');
 assert.equal(createHash('sha256').update(await read('test/helpers/questionnaire-scaffold-native-source.txt')).digest('hex'),'53587f2f9aee0388fdfd1e1cdffd30f369042e296cc4ad88aeb5b5b46c9f0148');
 assert.equal(createHash('sha256').update((await read('test/helpers/questionnaire-scaffold-cases.js')).replaceAll('\r\n','\n')).digest('hex'),'bb47053a9a6dd8f83781fe810c5a45c6f332260a1e428874e35a120200919411');
});
test('CRLF portability changes only three source-reader prerequisites, preserving every prior assertion and expected hash',async()=>{
 const migratedPath = '.replace("\'frontend/route/path-model.ts\'","\'assets/js/route-path.js\'")';
 const prerequisite=".then(source=>source.replaceAll('\\r\\n','\\n'))";
 const files=['test/account-sync-react-owner.test.js','test/planner-entry-owner.test.js','test/site-access-owner.test.js'];
 // Canonical SHA-256 fingerprints of the three unchanged original test files.
 const digests=['35afc9b3ab8b5a10b320d7b8e3f552dc1d5766a9256eb498cf7ef824536702b1','867f4b2286e9383d321f4153ca177ddf87c087c5b8782cfedcebaf9d61ad4dcc','4c1e6c24221df11c1994d390a29636e7f0db948c1a05796b537b3bbbad52f99f'];
 for(const[index,file]of files.entries()){
  const source=(await read(file)).replaceAll('\r\n','\n').replace(migratedPath,'');assert.equal(source.split(prerequisite).length,2,file);
  assert.equal(createHash('sha256').update(source.replace(prerequisite,'')).digest('hex'),digests[index],file);
 }
});

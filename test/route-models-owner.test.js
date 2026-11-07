import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {createModelsFixture,collectModelFrames} from './helpers/route-model-cases.js';
const read=name=>readFileSync(new URL('../'+name,import.meta.url)),sha=value=>createHash('sha256').update(value).digest('hex');
const packetBytes=read('test/helpers/route-models-native.json'),packet=JSON.parse(packetBytes);
test('immutable independent source, case generator and complete native frames retain their original fingerprints',()=>{
 assert.equal(sha(packetBytes),'8ff2be12d3e42aea0edfefcda8d979cde5d9a7683bb8750c0e44ae75ebb8fa8e');
 assert.equal(sha(read('test/helpers/route-model-cases.js')),'f8896e6c854bcf90494de182c1df20f359dbaf2ca85e7eb5fa99be52ef23d303');
 for(const name of ['matcher','path'])assert.equal(sha(read(`test/helpers/route-${name}-native-source.txt`)),packet.sources[name]);
});
test('actual stable generated matcher/path URLs replay every native frame without changing calculators or catalogue state',()=>{
 const root=fileURLToPath(new URL('..',import.meta.url)).replace(/[\\/]$/,''),fixture=createModelsFixture(root);
 try{for(const name of ['matcher','path'])fixture.win.eval(read(`assets/js/route-${name}.js`).toString());assert.deepEqual(collectModelFrames(fixture.win),packet.frames);assert.deepEqual(fixture.errors,[]);}finally{fixture.dom.window.close();}
});
test('the two original source-inspection tests retain their entire bodies after reversible TypeScript path setup',()=>{
 const preparation=read('test/result-preparation-react.test.js').toString().replace("'frontend/route/path-model.ts'","'assets/js/route-path.js'");
 assert.equal(sha(preparation),'b8a2029c86aa617215b6982794977ad2f3e1ece0e5693f84072489eb1e13041d');
 const calendar=read('test/study-calendar-react.test.js').toString().replace("  const typedPath = await read('frontend/route/path-model.ts');\n",'').replaceAll('assert.doesNotMatch(typedPath,','assert.doesNotMatch(routePath,').replaceAll('assert.match(typedPath,','assert.match(routePath,');
 assert.equal(sha(calendar),'a489f3ef6ecaced12b45e805f3cff9b2ead0ac55eaa8fb626ee4acf485fc86f2');
 const guard=read('test/planner-entry-owner.test.js').toString().replace('.replace("\'frontend/route/path-model.ts\'","\'assets/js/route-path.js\'")','');
 assert.equal(sha(guard),'02664283bff87be1ee4c0a59c3a807883270744e20ef847c8642e578b40e50b2');
 const portability=read('test/questionnaire-scaffold-owner.test.js').toString().replace(' const migratedPath = \'.replace("\\\'frontend/route/path-model.ts\\\'","\\\'assets/js/route-path.js\\\'")\';\n','').replace(".replace(migratedPath,'')",'');
 assert.equal(sha(portability),'b851dd7ab99d78de136ab74a8554c944263f07d97de2af5c19638252fb7c2017');
});
test('served model mirrors stay below their exact original raw/gzip footprints and contain no renderer or DOM builders',()=>{
 for(const [name,raw,gzip]of [['matcher',5682,2109],['path',27035,9286]]){const value=read(`assets/js/route-${name}.js`);assert.ok(value.length<=raw);assert.ok(gzipSync(value).length<=gzip);assert.match(value.toString(),new RegExp('GENERATED from frontend/route/'+name+'-entry.ts'));assert.doesNotMatch(value.toString(),/createElement|createRoot|react-dom|replaceChildren/);}
 const page=read('dist/pages/personal-route.html').toString();for(const name of ['matcher','path'])assert.equal([...page.matchAll(new RegExp(`assets/js/route-${name}\\.js[^\"]*route-models=typescript-live-v1`,'g'))].length,1);
});

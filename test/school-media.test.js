import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import {createContext,runInContext} from 'node:vm';
import {createHash} from 'node:crypto';
const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');
const root=createContext();
for(const name of ['guide-catalog','institution-data','college-data','study-plan','school-media'])runInContext(await read(`assets/js/${name}.js`),root);

test('school media uses school names and exact campus cities, never index IDs or a city-wide fallback',()=>{
  const schools=root.JSGStudyPlan.schools(root.JSGGuideCatalog);
  for(const school of schools){
    for(const city of root.JSGStudyPlan.cities(school)){
      const photo=root.JSGSchoolMedia.get(school.name,city);
      assert.ok(photo,`${school.name} / ${city} needs a reviewed media entry`);
      assert.ok(photo.src,`${school.name} / ${city} needs its own school photograph`);
      assert.match(photo.programs,/^https:\/\//);
      if(photo.src){assert.ok(photo.alt);assert.match(photo.source,/^https:\/\//);assert.match(photo.image,/^https:\/\//);}
      assert.equal(root.JSGSchoolMedia.get(school.name,'unlisted-campus'),null);
    }
  }
  assert.equal(root.JSGSchoolMedia.get('unlisted-school','Tokyo'),null);
  const keys=root.JSGSchoolMedia.records.map(row=>`${row.name}/${row.city}`);
  assert.equal(new Set(keys).size,keys.length);
});

test('reviewed school photos are local image bytes with source attribution and hashes',async()=>{
  for(const row of root.JSGSchoolMedia.records){
    if(!row.src)continue;
    assert.match(row.src,/^assets\/images\/schools\/[a-f0-9]{20}\.(jpg|png|webp)$/);
    const file=await readFile(new URL(`../${row.src}`,import.meta.url));
    assert.equal(createHash('sha256').update(file).digest('hex'),row.sha256);
    assert.equal(file.length,row.bytes);
    assert.ok(file.length>500 && file.length<=8_000_000);
    if(row.license){assert.ok(row.author);assert.match(row.licenseUrl,/^https:\/\//);}
    assert.match(row.checked,/^\d{4}-\d{2}-\d{2}$/);
  }
});

test('school photo changes preserve self-only image hosting and direct programme navigation',async()=>{
  const html=await read('personal-route.html');
  assert.ok(html.indexOf('school-media.js')<html.indexOf('journey-dates.js'));
  const server=await read('server/app.js');
  assert.match(server,/imgSrc: \["'self'", "data:", "https:\/\/unpkg.com", "https:\/\/\*\.tile.openstreetmap.org", "https:\/\/i.ytimg.com"\]/);
  const design=await read('frontend/route/journey-dates-entry.ts');
  assert.doesNotMatch(design,/cityArt|images\/travel\//);
  assert.match(design,/tuitionReceiptFor\(receipt\)\?\.dates\(/);
  assert.doesNotMatch(design,/body\.querySelectorAll|receipt\.childNodes/);
  const receipt=await read('frontend/route/TuitionReceipt.tsx');
  assert.match(receipt,/compact=\{view\.mode === 'dates'\}/);
});

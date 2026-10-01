import test from 'node:test';
import assert from 'node:assert/strict';
import { checked, mapUrl, normalizePreferences, recommend, regions } from '../frontend/work/regions';
import { workMapRows } from '../frontend/work/WorkMap';

test('work preferences whitelist values and discard incompatible specialisations', () => {
  for(const input of [null,42,[],{field:'__proto__'},{field:'<script>',specialty:'chips'}]) assert.deepEqual(normalizePreferences(input),{field:'undecided',specialty:'any'});
  assert.deepEqual(normalizePreferences({field:'software',specialty:'chips'}),{field:'software',specialty:'any'});
  assert.deepEqual(normalizePreferences({field:'engineering',specialty:'chips'}),{field:'engineering',specialty:'chips'});
});
test('regional evidence separates web, embedded, industrial and creative specialisations', () => {
  const ids=(field:string,specialty='any')=>recommend({field,specialty}).map(row=>row.id);
  assert.deepEqual(ids('software').slice(0,3),['tokyo','fukuoka','sapporo']);
  assert.deepEqual(ids('software','embedded'),['aichi','kanagawa']);
  assert.ok(!ids('software','web').includes('aichi'));
  assert.deepEqual(ids('engineering','chips'),['kanagawa','kumamoto','hiroshima']);
  assert.deepEqual(ids('creative'),['fukuoka','kyoto']);
  assert.equal(recommend({field:'creative'},'Kyoto')[0]?.id,'kyoto');
  for(const field of ['care','construction','hospitality','other']) assert.deepEqual(ids(field),[]);
});
test('nine sourced profiles have explicit geographic scope and are not vacancy counts', () => {
  assert.equal(regions.length,9);assert.equal(new Set(regions.map(row=>row.cityId)).size,9);
  for(const row of regions){assert.equal(new URL(row.source.url).protocol,'https:');for(const lang of ['ru','en','jp'] as const){assert.ok(row.name[lang]);assert.ok(row.scope[lang]);assert.ok(row.why[lang]);assert.ok(row.check[lang]);assert.ok(row.source.period[lang]);}}
  assert.match(checked,/^\d{4}-\d{2}-\d{2}$/);
  assert.match(regions.find(row=>row.id==='aichi')!.scope.ru,/Префектура/);
  const rows=workMapRows({field:'creative'});
  assert.equal(rows.filter(row=>row.matches).length,2);
  assert.equal(rows.filter(row=>row.hasWorkProfile).length,9);
  assert.ok(rows.every(row=>row.available.length===0&&row.counts.university===0));
  assert.equal(workMapRows({field:'care'}).filter(row=>row.matches).length,0);
});
test('map links contain only validated work preferences and never personal profile answers', () => {
  const url=new URL(mapUrl({field:'software',specialty:'web',budget:3000000,english:'advanced'},'Tokyo'),'https://guide.example');
  assert.equal(url.searchParams.get('mode'),'work');assert.equal(url.searchParams.get('city'),'tokyo');
  assert.deepEqual([...url.searchParams.keys()].sort(),['city','field','mode','specialty']);
  assert.equal(new URL(mapUrl({field:'bad'},'javascript:evil'),'https://guide.example').searchParams.has('city'),false);
});

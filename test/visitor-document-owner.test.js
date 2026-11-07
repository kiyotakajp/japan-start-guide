import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import {createApp} from '../server/app.js';
const paths=['/move.html','/account.html','/personal-route.html','/assets/js/visitor-tools.js','/react-assets/assets/visitor-tools-compat.js'];
function fixture(mode){return createApp({database:{query:async()=>{assert.fail('Converter transport must not query an account');}},config:{isProduction:true,trustProxy:0,appOrigin:'https://guide.example',siteAccess:{mode,ownerEmail:'owner@example.test'}}});}
test('private converter documents, stable URLs and compiled artifact remain blocked for unauthenticated GET and HEAD/cache probes',async()=>{
 const app=fixture('owner-only');for(const path of paths)for(const method of ['get','head']){const result=await request(app)[method](path).set('If-None-Match','"synthetic-probe"').expect(503);assert.equal(result.headers['cache-control'],'private, no-store');if(method==='get')assert.doesNotMatch(result.text,/currencyConverter|VisitorCompatModule/);}
});
test('public converter scripts revalidate and generated document revisions do not expose source/test paths or access private records',async()=>{
 const app=fixture('public');for(const path of paths){const response=await request(app).get(path).expect(200);if(path.endsWith('.js'))assert.equal(response.headers['cache-control'],'no-cache');else assert.equal((response.text.match(/converter=react-document-v1/g)||[]).length,1);await request(app).head(path).expect(200);}
 for(const path of ['/frontend/visitor/entry-binding.ts','/frontend/visitor/document-controls.ts','/test/helpers/visitor-native-view.ts','/test/helpers/visitor-converter-native-source.txt'])await request(app).get(path).expect(404);
});

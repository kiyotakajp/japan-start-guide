import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';

test('housing design stylesheet parses and every decorative local asset exists',async()=>{
  const url=new URL('../assets/css/journey-housing.css',import.meta.url),css=await readFile(url,'utf8');
  const errors=[],vc=new VirtualConsole();vc.on('jsdomError',error=>errors.push(error.message));
  const dom=new JSDOM(`<style>${css}</style>`,{virtualConsole:vc});
  try{
    assert.deepEqual(errors,[]);assert.ok(dom.window.document.styleSheets[0].cssRules.length>60);
    const images=[...css.matchAll(/url\("([^\"]+)"\)/g)].map(match=>new URL(match[1],url));
    assert.ok(images.length>=6);for(const image of images)await access(image);
    const html=await readFile(new URL('../personal-route.html',import.meta.url),'utf8');
    assert.ok(html.indexOf('journey-housing.css')>html.indexOf('housing-guide.css'));
    assert.match(css,/@media\(max-width:700px\)/);assert.match(css,/@media print/);
    assert.match(css,/prefers-reduced-motion/);assert.match(css,/prefers-reduced-transparency/);assert.match(css,/forced-colors/);
  }finally{dom.window.close();}
});

import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {JSDOM} from "jsdom";
const dom=new JSDOM("<!doctype html>",{runScripts:"outside-only"});
for(const name of ["work-explorer","work-guide","work-readiness"])dom.window.eval(await readFile(new URL(`../assets/js/${name}.js`,import.meta.url),"utf8"));
const api=dom.window.JSGWorkReadiness;
test("work priorities use answers without equating a degree, N2 or vague experience to eligibility",()=>{
    const base={workTarget:"company",japanese:"n5",education:"school",experience:"3plus"};
    assert.equal(api.assess(base).first.id,"language");
    const advanced=api.assess({...base,japanese:"n2"});assert.equal(advanced.first.id,"qualifications");assert.match(advanced.first.body,/точный стаж/);
    const degree=api.assess({...base,japanese:"n2",education:"bachelor"});assert.match(degree.first.body,/не проверяли/);assert.match(degree.items[0].body,/самооценка/);
    assert.match(degree.items[2].body,/не спрашивалось/);
});
test("SSW first chooses a field, distinguishes N5 from N4, and surfaces sector caveats",()=>{
    for(const field of ["undecided","warehouse","food","other"]){const data=api.assess({workTarget:"ssw",workSector:field,japanese:"n2"});assert.equal(data.first.target,"field");}
    const normal=api.assess({workTarget:"ssw",workSector:"accommodation",japanese:"n5"});assert.match(normal.first.body,/N5 ниже/);
    const n4=api.assess({workTarget:"ssw",workSector:"accommodation",japanese:"n4"});assert.doesNotMatch(n4.first.body,/N5 ниже/);assert.match(n4.first.body,/N4/);
    const care=api.assess({workTarget:"ssw",workSector:"care",japanese:"n3"});assert.equal(care.first.id,"language");assert.match(care.first.body,/отличаются/);
    assert.equal(api.assess({workTarget:"ssw",workSector:"care",japanese:"n2"}).first.id,"qualifications");
});
test("HR, HSP and student permission take priority over generic language advice and translate",()=>{
    for(const lang of ["ru","en","jp"]){
        for(const workTarget of ["transfer","hsp","baito","undecided"]){const result=api.assess({workTarget,japanese:"none"},lang);assert.equal(result.first.id,"qualifications");assert.equal(result.items.length,3);if(lang!=="ru")assert.doesNotMatch(JSON.stringify(result),/[А-Яа-яЁё]/);}
    }
    assert.match(api.assess({workTarget:"transfer"}).first.title,/HR/);
    assert.match(api.assess({workTarget:"baito"}).first.body,/не самостоятельный/);
});

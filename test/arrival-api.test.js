import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import request from "supertest";
import { createApp } from "../server/app.js";

const owner = "11111111-1111-4111-8111-111111111111", itemId = "22222222-2222-4222-8222-222222222222";
const token = "arrival-test-csrf", path = `/api/saved-items/${itemId}/arrival`;
const config = {isProduction:false,trustProxy:0,appOrigin:"http://localhost:3000",sessionDays:30,bcryptRounds:10};
const state = {enabled:true,arrivalDate:"2026-01-01",accommodationAddress:"大阪市\nHotel",schoolAddress:"Confirmed campus",contactNote:"School office"};
const input = {arrivalState:state,arrivalVersion:0};
function fixture(query) {
    const calls = [];
    const database = {async query(sql,params=[]) {
        if (sql.includes("FROM sessions s")) return {rowCount:1,rows:[{user_id:owner,session_id:"session",csrf_token_hash:createHash("sha256").update(token).digest("hex"),last_seen_at:new Date().toISOString(),email_verified_at:new Date().toISOString()}]};
        calls.push({sql,params}); return query(sql,params);
    }};
    const app = createApp({database,config});
    const write = () => request(app).patch(path).set("Origin",config.appOrigin).set("Cookie","jsg_session=arrival").set("X-CSRF-Token",token);
    return {app,calls,write};
}
test("arrival uses one owner/version-scoped update without touching route, notes, finances or tasks",async()=> {
    const {write,calls} = fixture((sql,params)=> {
        assert.match(sql,/WHERE id = \$2 AND user_id = \$3 AND arrival_version = \$4/);
        assert.match(sql,/item_type = 'route'/); assert.match(sql,/metadata->>'goal'/);
        assert.doesNotMatch(sql,/SET metadata|SET title|personal_note =|DELETE|checklist_items|budget_/);
        assert.deepEqual(params,[state,itemId,owner,0]);
        return {rowCount:1,rows:[{id:itemId,item_type:"route",item_key:"personal:study",metadata:{goal:"study"},arrival_state:state,arrival_version:1,personal_note:"Keep me"}]};
    });
    const result = await write().send(input);
    assert.equal(result.status,200); assert.equal(result.body.savedItem.arrivalVersion,1);
    assert.deepEqual(result.body.savedItem.arrivalState,state); assert.equal(result.body.savedItem.personalNote,"Keep me");
    assert.equal(calls.length,1);
});
test("arrival rejects malformed, oversized, future and unexpected values before SQL",async()=> {
    const {write,calls} = fixture(()=>{throw new Error("Unexpected query");});
    for (const body of [{}, {...input,userId:owner}, {...input,arrivalVersion:-1}, {...input,arrivalVersion:"0"}, {...input,arrivalVersion:1.1},
        ...[{enabled:"true"},{arrivalDate:"2026-02-30"},{arrivalDate:"2999-01-01"},{arrivalDate:""},{accommodationAddress:"x".repeat(401)},{schoolAddress:"x".repeat(401)},{contactNote:"x".repeat(601)},{extra:"not allowed"}].map(patch=>({...input,arrivalState:{...state,...patch}}))]) {
        assert.equal((await write().send(body)).status,400,JSON.stringify(body).slice(0,100));
    }
    assert.equal(calls.length,0);
});
test("arrival can be disabled without deleting saved details and accepts an unknown actual date",async()=> {
    const value = {...state,enabled:false,arrivalDate:null};
    const {write} = fixture((_sql,params)=>({rowCount:1,rows:[{arrival_state:params[0],arrival_version:1}]}));
    const result=await write().send({...input,arrivalState:value});
    assert.equal(result.status,200); assert.deepEqual(result.body.savedItem.arrivalState,value);
});
test("another user's route, deleted routes and non-personal items are not exposed",async()=> {
    const {write,calls} = fixture((sql,params)=> {
        assert.match(sql,/user_id = \$[23]/); assert.ok(params.includes(owner));
        return {rowCount:0,rows:[]};
    });
    const result = await write().send(input);
    assert.equal(result.status,404); assert.equal(result.body.savedItem,undefined); assert.equal(calls.length,2);
});
test("a stale arrival version returns 409 and never retries an unconditional write",async()=> {
    const {write,calls} = fixture(sql=>sql.startsWith("UPDATE") ? {rowCount:0,rows:[]} : {rowCount:1,rows:[{arrival_state:{contactNote:"private"},arrival_version:8}]});
    const result = await write().send(input);
    assert.equal(result.status,409); assert.equal(result.body.error.code,"ARRIVAL_CONFLICT");
    assert.equal(JSON.stringify(result.body).includes("private"),false); assert.equal(calls.filter(item=>item.sql.startsWith("UPDATE")).length,1);
});
test("arrival writes require session, origin and CSRF; reads require the same owner",async()=> {
    const {app,calls} = fixture((sql,params)=> {
        assert.match(sql,/SELECT arrival_state, arrival_version/); assert.deepEqual(params,[itemId,owner]);
        return {rowCount:1,rows:[{arrival_state:state,arrival_version:2}]};
    });
    assert.equal((await request(app).patch(path).set("Origin",config.appOrigin).send(input)).status,401);
    assert.equal((await request(app).patch(path).set("Origin",config.appOrigin).set("Cookie","jsg_session=arrival").send(input)).status,403);
    assert.equal((await request(app).patch(path).set("Origin","https://evil.example").set("Cookie","jsg_session=arrival").set("X-CSRF-Token",token).send(input)).status,403);
    assert.equal((await request(app).get(path)).status,401); assert.equal(calls.length,0);
    const result = await request(app).get(path).set("Cookie","jsg_session=arrival");
    assert.equal(result.status,200); assert.equal(result.body.arrivalVersion,2); assert.match(result.headers["cache-control"],/no-store/);
});
test("arrival migration is additive; ordinary saves/imports cannot reset arrival details",async()=> {
    const migration=await readFile(new URL("../db/migrations/006_arrival_mode.sql",import.meta.url),"utf8");
    const app=await readFile(new URL("../server/app.js",import.meta.url),"utf8");
    assert.match(migration,/ADD COLUMN arrival_state jsonb NOT NULL DEFAULT '\{\}'::jsonb/);
    assert.match(migration,/ADD COLUMN arrival_version/); assert.doesNotMatch(migration,/\b(DROP|DELETE|TRUNCATE|UPDATE)\b/i);
    assert.match(app,/SELECT id, item_type, item_key, title, metadata, created_at, personal_note, progress_status, note_version, arrival_state, arrival_version/);
    const upsert=app.slice(app.indexOf('app.post("/api/saved-items"'),app.indexOf('app.delete("/api/saved-items"'));
    assert.doesNotMatch(upsert,/arrival_state|arrival_version/);
});

import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import request from "supertest";
import {createApp} from "../server/app.js";

const owner = "11111111-1111-4111-8111-111111111111", other = "22222222-2222-4222-8222-222222222222", id = "33333333-3333-4333-8333-333333333333";
const token = "admission-csrf", config = {isProduction:false,trustProxy:0,appOrigin:"http://localhost:3000",sessionDays:30,bcryptRounds:10};
const details = {schoolName:"京都の学校",city:"Kyoto",program:"April 2028",schoolUrl:"https://school.example/",stage:"choosing",deadlineDate:null,deadlineSource:"",nextAction:"Ask about requirements",nextActionDate:null,notes:"Private\nnote"};
function fixture() {
    const rows = new Map(), calls = [];
    const query = async (sql,p=[]) => {
        calls.push({sql,p});
        if (sql.includes("FROM sessions s")) return {rowCount:1,rows:[{user_id:owner,session_id:"s",csrf_token_hash:createHash("sha256").update(token).digest("hex"),last_seen_at:new Date().toISOString(),email_verified_at:new Date().toISOString()}]};
        const result = value => ({rowCount:value.length,rows:structuredClone(value)});
        if (["BEGIN","COMMIT","ROLLBACK"].includes(sql)) return result([]);
        if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") return result([{id:owner}]);
        if (sql.startsWith("SELECT count(*)")) return result([{count:[...rows.values()].filter(row=>row.user_id === p[0]).length}]);
        if (sql.startsWith("INSERT INTO admissions")) {
            if (rows.has(p[0])) return result([]);
            const row = {id:p[0],user_id:p[1],details:p[2],version:0,created_at:"2026-10-27T00:00:00Z",updated_at:"2026-10-27T00:00:00Z"}; rows.set(row.id,row); return result([row]);
        }
        if (sql.startsWith("UPDATE admissions")) {
            const row = rows.get(p[1]);
            if (!row || row.user_id !== p[2] || row.version !== p[3]) return result([]);
            row.details = p[0]; row.version++; return result([row]);
        }
        if (sql.startsWith("DELETE FROM admissions")) {
            const row = rows.get(p[0]);
            if (!row || row.user_id !== p[1] || row.version !== p[2]) return result([]);
            rows.delete(p[0]); return result([row]);
        }
        if (sql.includes("FROM admissions WHERE id")) {const row = rows.get(p[0]);return result(row?.user_id === p[1] ? [row] : []);}
        if (sql.includes("FROM admissions WHERE user_id")) return result([...rows.values()].filter(row=>row.user_id === p[0]));
        throw new Error(`Unexpected SQL ${sql}`);
    };
    const database = {query,connect:async()=>({query,release(){}})}, app = createApp({database,config});
    const call = (method,path="/api/admissions") => request(app)[method](path).set("Origin",config.appOrigin).set("Cookie","jsg_session=admission").set("X-CSRF-Token",token);
    return {app,call,rows,calls};
}

test("admissions persist separately, support idempotent creation, all stages and clearing dates",async()=> {
    const {call,rows,calls} = fixture();
    const input = {id,details};
    const first = await call("post").send(input); assert.equal(first.status,201); assert.equal(first.body.admission.version,0);
    const retry = await call("post").send(input); assert.equal(retry.status,200); assert.equal(rows.size,1);
    const changedRetry = await call("post").send({...input,details:{...details,notes:"New draft after a lost response"}});
    assert.equal(changedRetry.status,409); assert.equal(rows.get(id).details.notes,details.notes);
    for (const [version,stage] of ["contacted","conditions","submitted","response"].entries()) {
        const result = await call("patch",`/api/admissions/${id}`).send({version,details:{...details,stage}});
        assert.equal(result.status,200); assert.equal(result.body.admission.version,version+1);
    }
    const listed = await call("get"); assert.equal(listed.body.admissions.length,1); assert.equal(listed.body.admissions[0].details.stage,"response");
    assert.match(listed.headers["cache-control"],/no-store/);
    assert.equal((await call("patch",`/api/admissions/${id}`).send({version:4,details:{...details,deadlineDate:"2027-01-01",deadlineSource:"School email",nextActionDate:"2026-12-01"}})).status,200);
    const cleared = await call("patch",`/api/admissions/${id}`).send({version:5,details});
    assert.equal(cleared.status,200);assert.equal(cleared.body.admission.details.deadlineDate,null);assert.equal(cleared.body.admission.details.nextActionDate,null);
    assert.equal((await call("delete",`/api/admissions/${id}`).send({version:6})).status,204); assert.equal(rows.size,0);
    assert.equal(calls.some(call=>/saved_items|budget_plans|checklist_items/.test(call.sql)),false);
});

test("admission input validation blocks unsupported fields, URLs, dates, missing sources and overflow before writes",async()=> {
    const {call,calls} = fixture();
    for (const patch of [{schoolName:" "},{stage:"admitted"},{schoolUrl:"javascript:alert(1)"},{schoolUrl:"http://school.example/"},{schoolUrl:"https://user:pass@school.example/"},{deadlineDate:"2026-02-30",deadlineSource:"School"},{deadlineDate:"2027-01-01"},{deadlineSource:"x".repeat(301)},{notes:"x".repeat(2001)},{nextAction:"",nextActionDate:"2027-01-01"},{unexpected:"data"}]) {
        assert.equal((await call("post").send({id,details:{...details,...patch}})).status,400,JSON.stringify(patch));
    }
    assert.equal((await call("post").send({id,details,userId:other})).status,400);
    assert.equal((await call("patch",`/api/admissions/${id}`).send({details,version:"0"})).status,400);
    assert.equal(calls.some(call=>/INSERT|UPDATE admissions|DELETE FROM admissions/.test(call.sql)),false);
    const result = await call("post").send({id,details:{...details,deadlineDate:"2027-02-28",deadlineSource:"Email from admissions",nextActionDate:"2027-01-01"}}); assert.equal(result.status,201);
});

test("all admissions writes require session, Origin and CSRF; private reads require authentication",async()=> {
    const {app,call} = fixture();
    for (const [method,path,payload] of [["post","/api/admissions",{id,details}],["patch",`/api/admissions/${id}`,{details,version:0}],["delete",`/api/admissions/${id}`,{version:0}]]) {
        assert.equal((await request(app)[method](path).set("Origin",config.appOrigin).send(payload)).status,401);
        assert.equal((await request(app)[method](path).set("Origin",config.appOrigin).set("Cookie","jsg_session=admission").send(payload)).status,403);
        assert.equal((await call(method,path).set("Origin","https://evil.example").send(payload)).status,403);
    }
    assert.equal((await request(app).get("/api/admissions")).status,401);
});

test("cross-user IDs never expose or overwrite another application; stale edits and deletes return conflicts",async()=> {
    const {call,rows} = fixture();
    rows.set(id,{id,user_id:other,details:{...details,notes:"other owner secret"},version:0});
    assert.deepEqual((await call("get")).body.admissions,[]);
    assert.equal((await call("patch",`/api/admissions/${id}`).send({details,version:0})).status,404);
    assert.equal((await call("delete",`/api/admissions/${id}`).send({version:0})).status,404);
    const create = await call("post").send({id,details}); assert.equal(create.status,409); assert.doesNotMatch(JSON.stringify(create.body),/other owner secret/);
    rows.get(id).user_id = owner; rows.get(id).version = 5;
    for (const method of ["patch","delete"]) {
        const result = await call(method,`/api/admissions/${id}`).send({...(method === "patch" ? {details} : {}),version:0});
        assert.equal(result.status,409); assert.equal(result.body.error.code,"ADMISSION_CONFLICT"); assert.doesNotMatch(JSON.stringify(result.body),/other owner secret/);
    }
    assert.equal(rows.get(id).version,5); assert.equal(rows.get(id).details.notes,"other owner secret");
});

test("capacity is bounded per owner under a transaction, while retries do not consume another slot",async()=> {
    const {call,rows,calls} = fixture();
    for (let i=0;i<100;i++) rows.set(`f${i}`,{id:`f${i}`,user_id:owner,details,version:0});
    assert.equal((await call("post").send({id,details})).body.error.code,"ADMISSION_LIMIT");
    assert.ok(calls.some(call=>call.sql === "ROLLBACK"));
    rows.delete("f0"); assert.equal((await call("post").send({id,details})).status,201);
    assert.equal((await call("post").send({id,details})).status,200); assert.equal(rows.size,100);
    const migration = await readFile(new URL("../db/migrations/007_admissions.sql",import.meta.url),"utf8");
    assert.match(migration,/CREATE TABLE admissions/); assert.doesNotMatch(migration,/\b(DROP|TRUNCATE|ALTER|UPDATE)\b/i);
});

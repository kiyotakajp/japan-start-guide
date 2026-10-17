import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import request from "supertest";
import {createApp} from "../server/app.js";
const owner="11111111-1111-4111-8111-111111111111", id="22222222-2222-4222-8222-222222222222", csrf="trip-test-csrf";
const config={isProduction:false,trustProxy:0,appOrigin:"http://localhost:3000",sessionDays:30,bcryptRounds:4};
const item={itemType:"route",itemKey:"personal:travel",title:"New trip",metadata:{goal:"travel",answers:{goal:"travel",tripPlan:{days:7,travelers:2}}}};
function fixture(previous=null) {
 const calls=[];let current=previous;
 const result=rows=>({rows,rowCount:rows.length});
 const db={async query(sql,p=[]){
  calls.push({sql,p});
  if(sql.includes("FROM sessions s"))return result([{user_id:owner,session_id:id,csrf_token_hash:createHash("sha256").update(csrf).digest("hex"),last_seen_at:new Date().toISOString(),email_verified_at:"2026-01-01"}]);
  if(["BEGIN","COMMIT","ROLLBACK"].includes(sql))return result([]);
  if(sql==="SELECT id FROM users WHERE id = $1 FOR UPDATE"){assert.deepEqual(p,[owner]);return result([{id:owner}]);}
  if(sql.startsWith("SELECT item_type, item_key"))return result(current?[{item_type:"route",item_key:"personal:travel"}]:[]);
  if(sql.startsWith("SELECT id, title, metadata")){assert.match(sql,/user_id = \$1 AND item_type = \$2 AND item_key = \$3 FOR UPDATE/);assert.deepEqual(p,[owner,"route","personal:travel"]);return result(current?[current]:[]);}
  if(sql.includes("INSERT INTO saved_items")){assert.doesNotMatch(sql,/SET personal_note|note_version|budget_plans|checklist/);current={...current,id,title:p[3],metadata:p[4]};return result([current]);}
  throw Error(sql);
 },async connect(){return {query:db.query,release(){}};}};
 const app=createApp({database:db,config});
 return {calls,current:()=>current,app,save:body=>request(app).post("/api/saved-items").set("Origin",config.appOrigin).set("Cookie","jsg_session=fixture").set("X-CSRF-Token",csrf).send(body)};
}
test("confirmed trip creates only when absent and compares owned snapshot under account and row locks",async()=>{
 const fresh=fixture();assert.equal((await fresh.save({...item,expectedRoute:null})).status,201);
 assert.equal(fresh.current().title,"New trip");
 const previous={id,title:"Before",metadata:{answers:{tripPlan:{days:5}},goal:"travel"},personal_note:"Keep note",progress_status:"chosen",note_version:7};
 const f=fixture(structuredClone(previous));
 const response=await f.save({...item,expectedRoute:{id,title:previous.title,metadata:{goal:"travel",answers:{tripPlan:{days:5}}}}});
 assert.equal(response.status,201);assert.equal(f.current().personal_note,"Keep note");assert.equal(f.current().note_version,7);
 const statements=f.calls.map(c=>c.sql);assert.ok(statements.indexOf("SELECT id FROM users WHERE id = $1 FOR UPDATE")<statements.findIndex(s=>s.startsWith("SELECT id, title, metadata")));
 assert.equal(statements.at(-1),"COMMIT");
});
test("stale, deleted and concurrently created trips are rejected without writes",async()=>{
 const previous={id,title:"Before",metadata:{goal:"travel",answers:{tripPlan:{days:5}}}};
 for(const [current,expected] of [[previous,null],[null,previous],[{...previous,title:"Changed"},previous],[{...previous,metadata:{goal:"travel"}},previous],[{...previous,id:owner},previous]]){
  const f=fixture(current),response=await f.save({...item,expectedRoute:expected});
  assert.equal(response.status,409);assert.equal(response.body.error.code,"SAVED_ROUTE_CONFLICT");assert.ok(!f.calls.some(c=>c.sql.includes("INSERT")));assert.equal(f.calls.at(-1).sql,"ROLLBACK");
 }
});
test("confirmed save rejects malformed preconditions and requires session, trusted origin and CSRF",async()=>{
 const f=fixture();
 for(const body of [{...item,expectedRoute:{}},{...item,expectedRoute:{id:"bad",title:"X",metadata:{}}},{...item,itemKey:"personal:study",expectedRoute:null},{...item,expectedRoute:null,userId:owner}])assert.equal((await f.save(body)).status,400);
 assert.equal((await request(f.app).post("/api/saved-items").set("Origin",config.appOrigin).send({...item,expectedRoute:null})).status,401);
 assert.equal((await request(f.app).post("/api/saved-items").set("Origin",config.appOrigin).set("Cookie","jsg_session=fixture").send({...item,expectedRoute:null})).status,403);
 assert.equal((await request(f.app).post("/api/saved-items").set("Origin","https://evil.example").set("Cookie","jsg_session=fixture").set("X-CSRF-Token",csrf).send({...item,expectedRoute:null})).status,403);
 assert.ok(!f.calls.some(c=>c.sql.includes("INSERT")));
});
test("legacy save callers retain the existing upsert contract",async()=>{
 const f=fixture({id,title:"Before",metadata:{goal:"travel"}});
 assert.equal((await f.save(item)).status,201);
 assert.ok(!f.calls.some(c=>c.sql.startsWith("SELECT id, title, metadata")));
});

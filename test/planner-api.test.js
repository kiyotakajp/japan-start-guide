import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import request from "supertest";
import { createApp } from "../server/app.js";

const owner = "11111111-1111-4111-8111-111111111111";
const planId = "22222222-2222-4222-8222-222222222222";
const token = "test-csrf-token";
const config = { isProduction: false, trustProxy: 0, appOrigin: "http://localhost:3000", sessionDays: 30, bcryptRounds: 10 };
const plan = { name: "Study in Kyoto", planType: "study", currency: "JPY", targetAmount: 800000, startDate: null, targetDate: "2027-09-01" };

function fixture(query) {
    const calls = [];
    const database = {
        async query(sql, params = []) {
            calls.push({ sql, params });
            if (sql.includes("FROM sessions s")) return { rowCount: 1, rows: [{ user_id: owner, session_id: "session", csrf_token_hash: createHash("sha256").update(token).digest("hex"), last_seen_at: new Date().toISOString(), email_verified_at: new Date().toISOString() }] };
            if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rows: [], rowCount: 0 };
            return query(sql, params);
        },
        async connect() { return { query: (sql, params) => database.query(sql, params), release() {} }; }
    };
    const app = createApp({ database, config });
    const write = (method, path) => request(app)[method](path).set("Origin", config.appOrigin).set("Cookie", "jsg_session=test-session").set("X-CSRF-Token", token);
    return { app, calls, write };
}

test("currency cannot relabel existing entries, even through a direct API call", async () => {
    const { calls, write } = fixture((sql, params) => {
        assert.deepEqual(params, [planId, owner]);
        if (sql.includes("SELECT currency")) { assert.match(sql, /FOR UPDATE/); return { rowCount: 1, rows: [{ currency: "JPY" }] }; }
        if (sql.includes("SELECT 1 FROM budget_entries")) return { rowCount: 1, rows: [{}] };
        throw new Error(`Unexpected write: ${sql}`);
    });
    const response = await write("patch", `/api/budget-plans/${planId}`).send({ ...plan, currency: "USD" });
    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, "CURRENCY_LOCKED");
    assert.equal(calls.at(-1).sql, "ROLLBACK");
    assert.ok(!calls.some(({ sql }) => sql.includes("UPDATE budget_plans")));
});
test("owned plans can update their goal while keeping the currency", async () => {
    const { calls, write } = fixture((sql, params) => {
        if (sql.includes("SELECT currency")) return { rowCount: 1, rows: [{ currency: "JPY" }] };
        assert.match(sql, /WHERE id = \$7 AND user_id = \$8/);
        assert.equal(params[7], owner);
        return { rowCount: 1, rows: [{ id: planId, name: params[0], plan_type: params[1], currency: params[2], target_amount: params[3] }] };
    });
    const response = await write("patch", `/api/budget-plans/${planId}`).send(plan);
    assert.equal(response.status, 200);
    assert.equal(response.body.plan.targetAmount, 800000);
    assert.equal(calls.at(-1).sql, "COMMIT");
});
test("a plan without entries can choose another currency", async () => {
    const { write } = fixture((sql, params) => {
        if (sql.includes("SELECT currency")) return { rowCount: 1, rows: [{ currency: "JPY" }] };
        if (sql.includes("SELECT 1 FROM budget_entries")) return { rowCount: 0, rows: [] };
        return { rowCount: 1, rows: [{ id: planId, currency: params[2], target_amount: params[3] }] };
    });
    const response = await write("patch", `/api/budget-plans/${planId}`).send({ ...plan, currency: "USD" });
    assert.equal(response.status, 200);
    assert.equal(response.body.plan.currency, "USD");
});
test("foreign plans cannot be edited or receive entries", async () => {
    const { write, calls } = fixture((sql, params) => {
        assert.match(sql, /WHERE id = \$1 AND user_id = \$2 FOR UPDATE/);
        assert.deepEqual(params, [planId, owner]);
        return { rowCount: 0, rows: [] };
    });
    assert.equal((await write("patch", `/api/budget-plans/${planId}`).send(plan)).status, 404);
    assert.equal((await write("post", `/api/budget-plans/${planId}/entries`).send({ entryType: "expense", category: "Rent", amount: 1000, occurredOn: "2026-09-03" })).status, 404);
    assert.ok(!calls.some(({ sql }) => sql.includes("INSERT") || sql.includes("UPDATE budget_plans")));
});
test("entry creation locks the owned plan before writing money", async () => {
    const { calls, write } = fixture((sql, params) => {
        if (sql.startsWith("SELECT id")) { assert.match(sql, /FOR UPDATE/); return { rowCount: 1, rows: [{ id: planId }] }; }
        assert.match(sql, /INSERT INTO budget_entries/);
        assert.deepEqual(params.slice(0, 2), [planId, owner]);
        return { rowCount: 1, rows: [{ id: planId, entry_type: params[2], amount: params[4], occurred_on: params[5] }] };
    });
    const response = await write("post", `/api/budget-plans/${planId}/entries`).send({ entryType: "saving", category: "Savings", amount: 500, occurredOn: "2026-09-03" });
    assert.equal(response.status, 201);
    assert.equal(response.body.entry.amount, 500);
    assert.equal(calls.at(-1).sql, "COMMIT");
});
test("repeated imports are idempotent and do not overwrite existing tasks or saves", async () => {
    const seen = new Set();
    const { write } = fixture((sql, params) => {
        if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") return { rowCount: 1, rows: [{ id: owner }] };
        if (sql.startsWith("SELECT item_type, item_key")) return { rowCount: 0, rows: [] };
        assert.match(sql, /DO NOTHING/);
        assert.doesNotMatch(sql, /DO UPDATE/);
        assert.equal(params[0], owner);
        const key = `${params[1]}:${params[2]}`;
        const exists = seen.has(key);
        seen.add(key);
        return { rowCount: exists ? 0 : 1, rows: [] };
    });
    for (const [path, item] of [
        ["checklist-items", { title: "Check school", itemKey: "study-v1-0", category: "starter", completed: false }],
        ["saved-items", { title: "School", itemKey: "school-1", itemType: "school", metadata: {} }]
    ]) {
        assert.equal((await write("post", `/api/${path}/import`).send({ items: [item] })).body.imported, 1);
        assert.equal((await write("post", `/api/${path}/import`).send({ items: [item] })).body.imported, 0);
    }
});
test("practical guide dates survive API import and repeats preserve completed tasks", async () => {
    let saved;
    const { app, write } = fixture((sql, params) => {
        if (sql.includes("INSERT INTO checklist_items")) {
            assert.match(sql, /DO NOTHING/);
            assert.deepEqual(params.slice(0, 3), [owner, "guide-tools", "tax-calendar:resident-tax"]);
            if (saved) return { rowCount: 0, rows: [] };
            saved = { id: planId, category: params[1], item_key: params[2], title: params[3], completed: params[4], due_date: params[5] };
            return { rowCount: 1, rows: [] };
        }
        assert.match(sql, /FROM checklist_items WHERE user_id = \$1/);
        assert.deepEqual(params, [owner]);
        return { rowCount: 1, rows: [saved] };
    });
    const task = { category: "guide-tools", itemKey: "tax-calendar:resident-tax", title: "Check my tax notice", completed: false, dueDate: "2026-11-20" };
    assert.equal((await write("post", "/api/checklist-items/import").send({ items: [task] })).body.imported, 1);
    const readTasks = () => request(app).get("/api/checklist-items").set("Cookie", "jsg_session=test-session");
    assert.equal((await readTasks()).body.checklistItems[0].dueDate, "2026-11-20");
    saved.completed = true;
    assert.equal((await write("post", "/api/checklist-items/import").send({ items: [{ ...task, dueDate: "2026-12-01" }] })).body.imported, 0);
    const result = (await readTasks()).body.checklistItems[0];
    assert.equal(result.dueDate, "2026-11-20");
    assert.equal(result.completed, true);
});

test("planner imports and writes still require authentication, trusted Origin and CSRF", async () => {
    const { app } = fixture(() => { throw new Error("Must not write"); });
    const path = "/api/checklist-items/import";
    assert.equal((await request(app).post(path).set("Origin", config.appOrigin).send({ items: [] })).status, 401);
    assert.equal((await request(app).post(path).set("Origin", config.appOrigin).set("Cookie", "jsg_session=test-session").send({ items: [] })).status, 403);
    assert.equal((await request(app).post(path).set("Origin", "https://foreign.example").set("Cookie", "jsg_session=test-session").set("X-CSRF-Token", token).send({ items: [] })).status, 403);
});

test("route links persist for the owner, are repeatable and never change goals or money", async () => {
    let routeKey = null;
    const {write,calls,app} = fixture((sql,params) => {
        if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") { assert.deepEqual(params,[owner]); return {rowCount:1,rows:[{id:owner}]}; }
        if (sql.startsWith("SELECT currency")) { assert.deepEqual(params,[planId,owner]); return {rowCount:1,rows:[{currency:"JPY",route_key:routeKey}]}; }
        if (sql.startsWith("SELECT id FROM saved_items")) { assert.deepEqual(params,[owner,"personal:study","study"]); return {rowCount:1,rows:[{id:planId}]}; }
        if (sql.startsWith("SELECT id FROM budget_plans")) { assert.deepEqual(params,[owner,"personal:study",planId]); return {rowCount:0,rows:[]}; }
        if (sql.startsWith("UPDATE budget_plans SET route_key")) { assert.deepEqual(params.slice(1),[planId,owner]); routeKey=params[0]; return {rowCount:1,rows:[]}; }
        if (sql.includes("SELECT p.*")) return {rowCount:1,rows:[{id:planId,route_key:routeKey,currency:"JPY",target_amount:800000,saved_total:200000}]};
        throw new Error(`Unexpected query: ${sql}`);
    });
    const path=`/api/budget-plans/${planId}/route`;
    for (let i=0;i<2;i++) assert.equal((await write("patch",path).send({routeKey:"personal:study"})).status,200);
    const get=await request(app).get("/api/budget-plans").set("Cookie","jsg_session=test-session");
    assert.equal(get.body.plans[0].routeKey,"personal:study");
    assert.equal(get.body.plans[0].savedTotal,200000);
    assert.equal(get.body.plans[0].targetAmount,800000);
    assert.equal((await write("patch",path).send({routeKey:null})).status,200);
    assert.equal(routeKey,null);
    assert.ok(calls.filter(c=>c.sql.startsWith("UPDATE")).every(c=>c.sql.startsWith("UPDATE budget_plans SET route_key")));
});

test("route links reject foreign plans, missing routes, currencies and conflicting associations", async () => {
    for (const scenario of ["foreign","missing","currency","plan-linked","route-linked"]) {
        const {write,calls}=fixture((sql,params)=>{
            if (sql.startsWith("SELECT id FROM users")) return {rowCount:1,rows:[{id:owner}]};
            if (sql.startsWith("SELECT currency")) return scenario==="foreign" ? {rowCount:0,rows:[]} : {rowCount:1,rows:[{currency:scenario==="currency"?"USD":"JPY",route_key:scenario==="plan-linked"?"personal:travel":null}]};
            if (sql.startsWith("SELECT id FROM saved_items")) { assert.equal(params[0],owner); return {rowCount:scenario==="missing"?0:1,rows:[]}; }
            if (sql.startsWith("SELECT id FROM budget_plans")) return {rowCount:scenario==="route-linked"?1:0,rows:[]};
            throw new Error(`Unexpected write in ${scenario}: ${sql}`);
        });
        const r=await write("patch",`/api/budget-plans/${planId}/route`).send({routeKey:"personal:study"});
        assert.equal(r.status,["foreign","missing"].includes(scenario)?404:409,scenario);
        assert.ok(!calls.some(c=>c.sql.startsWith("UPDATE")),scenario);
        assert.equal(calls.at(-1).sql,"ROLLBACK");
    }
});

test("route association endpoint validates input and preserves auth, Origin and CSRF", async () => {
    const {app,write}=fixture(()=>{throw new Error("Should not reach database");});
    const path=`/api/budget-plans/${planId}/route`;
    assert.equal((await request(app).patch(path).set("Origin",config.appOrigin).send({routeKey:null})).status,401);
    assert.equal((await request(app).patch(path).set("Origin",config.appOrigin).set("Cookie","jsg_session=test-session").send({routeKey:null})).status,403);
    assert.equal((await request(app).patch(path).set("Origin","https://foreign.example").set("Cookie","jsg_session=test-session").set("X-CSRF-Token",token).send({routeKey:null})).status,403);
    for (const body of [{routeKey:"personal:foreign"},{routeKey:"personal:study",userId:owner},{},{routeKey:"javascript:alert(1)"}]) assert.equal((await write("patch",path).send(body)).status,400);
});

test("linked budgets cannot change currency even without entries", async () => {
    const {write}=fixture(sql=>{
        assert.match(sql,/SELECT currency, route_key/);
        return {rowCount:1,rows:[{currency:"JPY",route_key:"personal:study"}]};
    });
    const r=await write("patch",`/api/budget-plans/${planId}`).send({...plan,currency:"USD"});
    assert.equal(r.status,409); assert.equal(r.body.error.code,"ROUTE_CURRENCY_MISMATCH");
});

test("route link migration is additive and protects uniqueness and currency at database level", async () => {
    const sql=await readFile(new URL("../db/migrations/005_budget_route_link.sql",import.meta.url),"utf8");
    assert.match(sql,/ADD COLUMN route_key/);
    assert.match(sql,/route_key IS NULL OR currency = 'JPY'/);
    assert.match(sql,/UNIQUE INDEX[^;]+\(user_id, route_key\)[^;]+WHERE route_key IS NOT NULL/);
    assert.doesNotMatch(sql,/\b(DROP|DELETE|TRUNCATE|UPDATE)\b/);
});

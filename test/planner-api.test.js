import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
test("planner imports and writes still require authentication, trusted Origin and CSRF", async () => {
    const { app } = fixture(() => { throw new Error("Must not write"); });
    const path = "/api/checklist-items/import";
    assert.equal((await request(app).post(path).set("Origin", config.appOrigin).send({ items: [] })).status, 401);
    assert.equal((await request(app).post(path).set("Origin", config.appOrigin).set("Cookie", "jsg_session=test-session").send({ items: [] })).status, 403);
    assert.equal((await request(app).post(path).set("Origin", "https://foreign.example").set("Cookie", "jsg_session=test-session").set("X-CSRF-Token", token).send({ items: [] })).status, 403);
});

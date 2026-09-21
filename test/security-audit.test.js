import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../server/app.js";

const owner = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";
const token = "audit-csrf-token";
const config = { isProduction: false, trustProxy: 0, appOrigin: "http://localhost:3000", sessionDays: 30, bcryptRounds: 4 };
const result = (rows = []) => ({ rows, rowCount: rows.length });
function fixture(query, connect) {
    const calls = [];
    const database = { async query(sql, params = []) {
        calls.push({ sql, params });
        if (sql.includes("FROM sessions s")) return result([{ user_id: owner, session_id: itemId, csrf_token_hash: createHash("sha256").update(token).digest("hex"), last_seen_at: new Date().toISOString(), email_verified_at: "2026-01-01" }]);
        if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return result();
        return query(sql, params);
    }, async connect() { return connect ? connect(database) : { query: database.query, release() {} }; } };
    const app = createApp({ database, config });
    const read = (path) => request(app).get(path).set("Cookie", "jsg_session=test");
    const write = (method, path, body) => request(app)[method](path).set("Cookie", "jsg_session=test").set("Origin", config.appOrigin).set("X-CSRF-Token", token).send(body);
    return { app, calls, read, write };
}

test("a login that read the old password before a reset cannot create a session afterwards", async () => {
    const oldHash = await bcrypt.hash("old-password-1234", 4);
    const newHash = await bcrypt.hash("new-password-1234", 4);
    const { app, calls } = fixture((sql, params) => {
        if (sql.includes("FROM users WHERE email")) return result([{ id: owner, password_hash: oldHash, email_verified_at: "2026-01-01" }]);
        assert.match(sql, /SELECT password_hash, email_verified_at FROM users WHERE id = \$1 FOR UPDATE/);
        assert.deepEqual(params, [owner]);
        // The reset committed while bcrypt was checking the previously read hash.
        return result([{ password_hash: newHash, email_verified_at: "2026-01-01" }]);
    });
    const response = await request(app).post("/api/auth/login").set("Origin", config.appOrigin).send({ email: "audit@example.test", password: "old-password-1234" });
    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, "INVALID_CREDENTIALS");
    assert.equal(response.headers["set-cookie"], undefined);
    assert.ok(!calls.some(({ sql }) => sql.includes("INSERT INTO sessions")));
    assert.equal(calls.at(-1).sql, "ROLLBACK");
});

test("valid login holds the user lock through session insertion and commits before responding", async () => {
    const passwordHash = await bcrypt.hash("current-password-1234", 4);
    const { app, calls } = fixture((sql) => {
        if (sql.includes("FROM users WHERE email")) return result([{ id: owner, password_hash: passwordHash, email_verified_at: "2026-01-01" }]);
        if (sql.includes("FROM users WHERE id")) return result([{ password_hash: passwordHash, email_verified_at: "2026-01-01" }]);
        assert.match(sql, /INSERT INTO sessions/);
        return result([{ id: itemId }]);
    });
    const response = await request(app).post("/api/auth/login").set("Origin", config.appOrigin).send({ email: "audit@example.test", password: "current-password-1234" });
    assert.equal(response.status, 200);
    assert.match(response.headers["set-cookie"][0], /HttpOnly/);
    const statements = calls.map(({ sql }) => sql);
    assert.equal(statements[1], "BEGIN");
    assert.match(statements[2], /FOR UPDATE/);
    assert.match(statements[3], /INSERT INTO sessions/);
    assert.equal(statements[4], "COMMIT");
});

test("independent concurrent task edits are atomic and explicit false/null are preserved", async () => {
    const task = { id: itemId, title: "Before", completed: false, due_date: "2027-04-01" };
    const { write, calls } = fixture((sql, params) => {
        assert.match(sql, /title = COALESCE\(\$1, title\), completed = COALESCE\(\$2, completed\)/);
        assert.match(sql, /CASE WHEN \$3::boolean THEN \$4::date ELSE due_date END/);
        assert.match(sql, /WHERE id = \$5 AND user_id = \$6/);
        assert.deepEqual(params.slice(4), [itemId, owner]);
        task.title = params[0] ?? task.title;
        task.completed = params[1] ?? task.completed;
        if (params[2]) task.due_date = params[3];
        return result([{ ...task }]);
    });
    const path = `/api/checklist-items/${itemId}`;
    const responses = await Promise.all([write("patch", path, { title: "After" }), write("patch", path, { completed: true })]);
    assert.ok(responses.every((response) => response.status === 200));
    assert.deepEqual(task, { id: itemId, title: "After", completed: true, due_date: "2027-04-01" });
    assert.equal((await write("patch", path, { completed: false, dueDate: null })).status, 200);
    assert.equal(task.completed, false);
    assert.equal(task.due_date, null);
    assert.ok(!calls.some(({ sql }) => sql.includes("SELECT title")));
    assert.equal((await fixture(() => result()).write("patch", path, { title: "Foreign" })).status, 404);
});

test("private API data and failures are no-store, while public videos keep their explicit policy", async () => {
    const { app, read } = fixture(() => result());
    for (const path of ["/api/saved-items", "/api/checklist-items", "/api/budget-plans"]) {
        const response = await read(path);
        assert.equal(response.status, 200);
        assert.match(response.headers["cache-control"], /private, no-store/);
        const anonymous = await request(app).get(path);
        assert.equal(anonymous.status, 401);
        assert.match(anonymous.headers["cache-control"], /no-store/);
    }
    const invalid = await request(app).post("/api/auth/login").set("Origin", config.appOrigin).send({});
    assert.equal(invalid.status, 400);
    assert.match(invalid.headers["cache-control"], /no-store/);
    const untrusted = await request(app).post("/api/saved-items").set("Origin", "https://untrusted.example").send({});
    assert.equal(untrusted.status, 403);
    assert.match(untrusted.headers["cache-control"], /no-store/);
    assert.equal((await request(app).get("/api/videos")).headers["cache-control"], "no-cache");
});

function collectionFixture(size) {
    const rows = Array.from({ length: size }, (_, i) => ({ item_type: "school", item_key: `school-${i}`, personal_note: "Private", progress_status: "chosen" }));
    let tail = Promise.resolve();
    const ctx = fixture((sql, params) => {
        if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") { assert.deepEqual(params, [owner]); return result([{ id: owner }]); }
        if (sql.startsWith("SELECT item_type, item_key")) { assert.deepEqual(params, [owner]); return result(rows.map((row) => ({ ...row }))); }
        assert.match(sql, /INSERT INTO saved_items/);
        assert.equal(params[0], owner);
        assert.doesNotMatch(sql, /personal_note\s*=|progress_status\s*=/);
        const existing = rows.find((row) => row.item_type === params[1] && row.item_key === params[2]);
        if (existing) { if (sql.includes("DO NOTHING")) return result(); existing.title = params[3]; return result([{ ...existing }]); }
        const row = { item_type: params[1], item_key: params[2], title: params[3] };
        rows.push(row); return result([row]);
    }, (db) => {
        let releaseLock;
        return { async query(sql, params) {
            if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") {
                const previous = tail;
                tail = new Promise((resolve) => { releaseLock = resolve; });
                await previous;
            }
            const value = await db.query(sql, params);
            if (["COMMIT", "ROLLBACK"].includes(sql)) releaseLock?.();
            return value;
        }, release() { releaseLock?.(); } };
    });
    return { ...ctx, rows };
}
const save = (key) => ({ itemType: "school", itemKey: key, title: "School", metadata: {} });

test("saved collection rejects overflow atomically, allows updates and preserves legacy records", async () => {
    for (const size of [500, 501]) {
        const { write, rows, calls } = collectionFixture(size);
        const rejected = await write("post", "/api/saved-items", save("new"));
        assert.equal(rejected.status, 409);
        assert.equal(rejected.body.error.code, "SAVED_LIMIT_REACHED");
        assert.ok(!calls.some(({ sql }) => sql.includes("INSERT")));
        assert.equal((await write("post", "/api/saved-items", save("school-0"))).status, 201);
        assert.equal(rows.length, size);
        assert.equal(rows[0].personal_note, "Private");
        assert.equal(rows[0].progress_status, "chosen");
        assert.equal((await write("post", "/api/saved-items/import", { items: [save("school-0"), save("new")] })).status, 409);
        assert.equal(rows.length, size);
        assert.equal((await write("post", "/api/saved-items/import", { items: [save("school-0")] })).body.imported, 0);
    }
});

test("imports count distinct new identities, and concurrent single/import writes share the account lock", async () => {
    const duplicates = collectionFixture(499);
    assert.equal((await duplicates.write("post", "/api/saved-items/import", { items: [save("new"), save("new"), save("school-0")] })).body.imported, 1);
    assert.equal(duplicates.rows.length, 500);
    const { write, rows } = collectionFixture(499);
    const responses = await Promise.all([
        write("post", "/api/saved-items", save("single")),
        write("post", "/api/saved-items/import", { items: [save("import")] })
    ]);
    assert.equal(responses.filter((response) => response.status === 409).length, 1);
    assert.equal(responses.filter((response) => response.status < 300).length, 1);
    assert.equal(rows.length, 500);
});

test("legacy pagination is owner-scoped, stable on timestamp ties and preserves microseconds", async () => {
    const stamp = "2026-09-21T01:02:03.123456Z";
    const rows = Array.from({ length: 501 }, (_, i) => ({ id: `22222222-2222-4222-8222-${String(501 - i).padStart(12, "0")}`, item_type: "school", item_key: `s-${i}`, cursor_created_at: stamp }));
    const { read } = fixture((sql, params) => {
        assert.match(sql, /FROM saved_items WHERE user_id = \$1/);
        assert.match(sql, /ORDER BY created_at DESC, id DESC LIMIT 501/);
        assert.match(sql, /SS.US/);
        assert.equal(params[0], owner);
        if (params.length === 1) return result(rows);
        assert.match(sql, /AND \(created_at, id\) < \(\$2::timestamptz, \$3::uuid\)/);
        assert.deepEqual(params, [owner, stamp, rows[499].id]);
        return result(rows.slice(500));
    });
    const first = await read("/api/saved-items");
    assert.equal(first.status, 200);
    assert.equal(first.body.savedItems.length, 500);
    assert.deepEqual(JSON.parse(Buffer.from(first.body.nextCursor, "base64url")), [stamp, rows[499].id]);
    const second = await read(`/api/saved-items?cursor=${first.body.nextCursor}`);
    assert.equal(second.status, 200);
    assert.equal(second.body.savedItems[0].id, rows[500].id);
    assert.equal(second.body.nextCursor, null);
    const invalid = fixture(() => { throw new Error("Cursor must validate before SQL"); });
    for (const cursor of ["bad!", "not-json", Buffer.from(JSON.stringify(["2026-01-01", itemId])).toString("base64url"), Buffer.from(JSON.stringify([stamp, "not-a-uuid"])).toString("base64url")]) {
        assert.equal((await invalid.read(`/api/saved-items?cursor=${encodeURIComponent(cursor)}`)).status, 400);
    }
});

test("saving a profile preserves the verified-email indicator", async () => {
    const { write } = fixture((sql, params) => {
        assert.match(sql, /RETURNING id, email, display_name, language, email_verified_at, created_at/);
        assert.deepEqual(params, ["Student", "en", owner]);
        return result([{ id: owner, display_name: "Student", language: "en", email_verified_at: "2026-01-01" }]);
    });
    const response = await write("patch", "/api/profile", { displayName: "Student", language: "en" });
    assert.equal(response.status, 200);
    assert.equal(response.body.user.emailVerified, true);
});

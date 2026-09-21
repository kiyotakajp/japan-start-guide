import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import request from "supertest";
import { createApp } from "../server/app.js";

const owner = "11111111-1111-4111-8111-111111111111";
const itemId = "22222222-2222-4222-8222-222222222222";
const token = "notes-test-csrf";
const config = { isProduction: false, trustProxy: 0, appOrigin: "http://localhost:3000", sessionDays: 30, bcryptRounds: 10 };
const input = { personalNote: "Уточнить общежитие\nИ срок подачи документов", progressStatus: "contacted", noteVersion: 0 };
function fixture(query) {
    const calls = [];
    const database = { async query(sql, params = []) {
        if (sql.includes("FROM sessions s")) return { rowCount: 1, rows: [{ user_id: owner, session_id: "session", csrf_token_hash: createHash("sha256").update(token).digest("hex"), last_seen_at: new Date().toISOString(), email_verified_at: new Date().toISOString() }] };
        if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rowCount: 0, rows: [] };
        calls.push({ sql, params });
        return query(sql, params);
    }, async connect() { return { query: (sql, params) => database.query(sql, params), release() {} }; } };
    const app = createApp({ database, config });
    const write = () => request(app).patch(`/api/saved-items/${itemId}`).set("Origin", config.appOrigin).set("Cookie", "jsg_session=test-session").set("X-CSRF-Token", token);
    return { app, calls, write };
}

test("notes PATCH updates only the owned version, keeps line breaks and returns mapped data", async () => {
    const { write } = fixture((sql, params) => {
        assert.match(sql, /WHERE id = \$3 AND user_id = \$4 AND note_version = \$5/);
        assert.doesNotMatch(sql, /SET metadata|SET title/);
        assert.deepEqual(params, [input.personalNote, input.progressStatus, itemId, owner, 0]);
        return { rowCount: 1, rows: [{ id: itemId, item_type: "school", item_key: "kyoto", title: "School", metadata: { note: "Catalogue terms" }, personal_note: params[0], progress_status: params[1], note_version: 1 }] };
    });
    const response = await write().send(input);
    assert.equal(response.status, 200);
    assert.equal(response.body.savedItem.personalNote, input.personalNote);
    assert.equal(response.body.savedItem.progressStatus, "contacted");
    assert.equal(response.body.savedItem.noteVersion, 1);
    assert.equal(response.body.savedItem.metadata.note, "Catalogue terms");
    assert.equal(response.body.savedItem.user_id, undefined);
});

test("notes validate length, version, status, types and unknown fields before SQL", async () => {
    const { write, calls } = fixture(() => { throw new Error("Must not query"); });
    for (const body of [
        {}, { ...input, personalNote: "a".repeat(2001) }, { ...input, personalNote: null },
        { ...input, progressStatus: "admitted" }, { ...input, noteVersion: -1 },
        { ...input, noteVersion: "0" }, { ...input, noteVersion: 1.2 }, { ...input, userId: owner }, { ...input, metadata: {} }
    ]) assert.equal((await write().send(body)).status, 400);
    assert.equal(calls.length, 0);
});

test("foreign or deleted saved items return 404, without exposing other users' notes", async () => {
    const { write, calls } = fixture((sql, params) => {
        if (sql.startsWith("UPDATE")) assert.deepEqual(params.slice(2), [itemId, owner, 0]);
        else { assert.match(sql, /WHERE id = \$1 AND user_id = \$2/); assert.deepEqual(params, [itemId, owner]); }
        return { rowCount: 0, rows: [] };
    });
    const response = await write().send(input);
    assert.equal(response.status, 404);
    assert.equal(response.body.savedItem, undefined);
    assert.equal(calls.length, 2);
});

test("stale edits return the owner's current version without overwriting it", async () => {
    const { write } = fixture((sql, params) => {
        if (sql.startsWith("UPDATE")) return { rowCount: 0, rows: [] };
        assert.deepEqual(params, [itemId, owner]);
        return { rowCount: 1, rows: [{ id: itemId, personal_note: "Already changed", progress_status: "replied", note_version: 3 }] };
    });
    const response = await write().send(input);
    assert.equal(response.status, 409);
    assert.equal(response.body.error.code, "SAVED_ITEM_CONFLICT");
    assert.equal(response.body.savedItem.personalNote, "Already changed");
    assert.equal(response.body.savedItem.noteVersion, 3);
});

test("notes writes require a verified session, trusted Origin and CSRF", async () => {
    const { app, calls } = fixture(() => { throw new Error("Must not query"); });
    const path = `/api/saved-items/${itemId}`;
    assert.equal((await request(app).patch(path).set("Origin", config.appOrigin).send(input)).status, 401);
    assert.equal((await request(app).patch(path).set("Origin", config.appOrigin).set("Cookie", "jsg_session=test-session").send(input)).status, 403);
    assert.equal((await request(app).patch(path).set("Origin", "https://other.example").set("Cookie", "jsg_session=test-session").set("X-CSRF-Token", token).send(input)).status, 403);
    assert.equal(calls.length, 0);
});

test("saved-items reads include annotations, while catalogue upserts cannot overwrite them", async () => {
    const { app } = fixture((sql, params) => {
        if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") return { rowCount: 1, rows: [{ id: owner }] };
        if (sql.startsWith("SELECT item_type, item_key")) return { rowCount: 1, rows: [{ item_type: "school", item_key: "kyoto" }] };
        if (sql.includes("FROM saved_items")) {
            assert.match(sql, /personal_note, progress_status, note_version/);
            assert.deepEqual(params, [owner]);
            return { rowCount: 1, rows: [{ id: itemId, personal_note: "My note", progress_status: "chosen", note_version: 2 }] };
        }
        assert.match(sql, /DO UPDATE SET title = EXCLUDED.title, metadata = EXCLUDED.metadata/);
        assert.doesNotMatch(sql, /personal_note\s*=|progress_status\s*=|note_version\s*=/);
        return { rowCount: 1, rows: [{ id: itemId }] };
    });
    const read = await request(app).get("/api/saved-items").set("Cookie", "jsg_session=test-session");
    assert.equal(read.body.savedItems[0].personalNote, "My note");
    const write = await request(app).post("/api/saved-items").set("Origin", config.appOrigin).set("Cookie", "jsg_session=test-session").set("X-CSRF-Token", token).send({ itemType: "school", itemKey: "kyoto", title: "Updated school", metadata: {} });
    assert.equal(write.status, 201);
});

test("annotation migration is additive with safe defaults and bounded fields", async () => {
    const sql = await readFile(new URL("../db/migrations/004_saved_item_notes.sql", import.meta.url), "utf8");
    assert.match(sql, /personal_note text NOT NULL DEFAULT '' CHECK \(char_length\(personal_note\) <= 2000\)/);
    assert.match(sql, /note_version integer NOT NULL DEFAULT 0/);
    assert.doesNotMatch(sql, /\bDROP\b|\bDELETE\b|\bUPDATE\b/i);
});

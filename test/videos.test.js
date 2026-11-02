import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import request from "supertest";
import { createApp } from "../server/app.js";
import { seedVideos, mergeVideos } from "../server/video-catalog.js";
import { loadConfig } from "../server/config.js";

const owner = "11111111-1111-4111-8111-111111111111";
const csrf = "test-editor-csrf";
const config = { isProduction: false, trustProxy: 0, appOrigin: "http://localhost:3000", sessionDays: 30, bcryptRounds: 10, videoEditorEmails: ["owner@example.com"] };
function apiFixture({ email = "owner@example.com", verified = true, overrides = [] } = {}) {
    const calls = [];
    const rows = new Map(overrides.map((item) => [item.id, item]));
    const database = {
        async query(sql, params = []) {
            calls.push({ sql, params });
            if (sql.includes("FROM sessions s")) {
                assert.match(sql, /u.email_verified_at IS NOT NULL/);
                return verified ? { rowCount: 1, rows: [{ user_id: owner, session_id: "session", email, email_verified_at: new Date().toISOString(), last_seen_at: new Date().toISOString(), csrf_token_hash: createHash("sha256").update(csrf).digest("hex") }] } : { rowCount: 0, rows: [] };
            }
            if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql) || sql.includes("pg_advisory_xact_lock")) return { rows: [], rowCount: 0 };
            if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") return { rowCount: 1, rows: [{ id: owner }] };
            if (sql.startsWith("SELECT item_type, item_key")) return { rowCount: 0, rows: [] };
            if (sql.includes("count(*)")) return { rows: [{ total: rows.size }], rowCount: 1 };
            if (sql.includes("INSERT INTO video_answers")) { rows.set(params[0], { id: params[0], content: params[1], published: params[2] }); return { rowCount: 1, rows: [] }; }
            if (sql.includes("FROM video_answers")) return { rows: [...rows.values()], rowCount: rows.size };
            if (sql.includes("INSERT INTO saved_items")) { assert.equal(params[0], owner); return { rows: [{ id: "save", item_type: params[1], item_key: params[2], title: params[3], metadata: params[4] }], rowCount: 1 }; }
            throw new Error(`Unexpected SQL: ${sql}`);
        },
        async connect() { return { query: (sql, params) => database.query(sql, params), release() {} }; }
    };
    const app = createApp({ database, config });
    const write = (id) => request(app).put(`/api/video-editor/${id}`).set("Origin", config.appOrigin).set("Cookie", "jsg_session=test").set("X-CSRF-Token", csrf);
    return { app, calls, write, rows };
}
const { id: seedId, ...seedContent } = seedVideos[0];
const validWrite = { ...seedContent, published: true };

test("public video catalogue needs no session, excludes drafts and shares a bounded server cache", async () => {
    const { app, calls } = apiFixture({ overrides: [{ id: seedId, content: seedContent, published: false }, { id: "secret", content: { question: "private draft" }, published: false }] });
    const response = await request(app).get("/api/videos");
    assert.equal(response.status, 200);
    assert.equal(response.body.items.length, seedVideos.length - 1);
    assert.doesNotMatch(response.text, /private draft|"secret"|"start-school"/);
    await request(app).get("/api/videos");
    assert.equal(calls.filter(({ sql }) => sql.includes("FROM video_answers")).length, 1);
    assert.match(calls[0].sql, /CASE WHEN published THEN content ELSE NULL/);
});
test("video editing requires a session, verified owner email, same-origin request and CSRF", async () => {
    const { app } = apiFixture();
    assert.equal((await request(app).get("/api/video-editor")).status, 401);
    assert.equal((await request(app).put("/api/video-editor/new").set("Origin", config.appOrigin).send(validWrite)).status, 401);
    assert.equal((await request(app).put("/api/video-editor/new").set("Origin", config.appOrigin).set("Cookie", "jsg_session=test").send(validWrite)).status, 403);
    assert.equal((await request(app).put("/api/video-editor/new").set("Origin", "https://attacker.example").set("Cookie", "jsg_session=test").set("X-CSRF-Token", csrf).send(validWrite)).status, 403);
    const ordinary = apiFixture({ email: "student@example.com" });
    assert.equal((await request(ordinary.app).get("/api/video-editor").set("Cookie", "jsg_session=test")).status, 403);
    assert.equal((await ordinary.write("new").send(validWrite)).status, 403);
    const unverified = apiFixture({ verified: false });
    assert.equal((await unverified.write("new").send(validWrite)).status, 401);
    assert.ok(!ordinary.calls.some(({ sql }) => sql.includes("INSERT")));
});
test("owner edits survive reload, invalidate public cache and can hide a seeded question", async () => {
    const { app, write, calls } = apiFixture();
    await request(app).get("/api/videos");
    const edited = { ...validWrite, question: "Изменённый вопрос о переезде?" };
    assert.equal((await write(seedId).send(edited)).status, 200);
    assert.equal((await request(app).get("/api/videos")).body.items[0].question, edited.question);
    assert.equal((await write(seedId).send({ ...edited, published: false })).status, 200);
    assert.ok(!(await request(app).get("/api/videos")).body.items.some((item) => item.id === seedId));
    const editor = await request(app).get("/api/video-editor").set("Cookie", "jsg_session=test");
    assert.equal(editor.headers["cache-control"], "no-store");
    assert.equal(editor.body.items.find((item) => item.id === seedId).question, edited.question);
    const writeCall = calls.find(({ sql }) => sql.includes("INSERT INTO video_answers"));
    assert.equal(writeCall.params[3], owner);
    assert.match(writeCall.sql, /ON CONFLICT/);
});
test("editor validates IDs, topic, lengths, chapters, links and rejects extra fields before writes", async () => {
    for (const patch of [{ videoId: "https://evil.example" }, { videoId: "x\"><script>" }, { question: "" }, { topic: "arbitrary" }, { nextStep: "https://evil.example" }, { publishedOn: "2026-02-31" }, { chapters: [{ seconds: -1, title: "bad" }] }, { chapters: [{ seconds: 1.5, title: "bad" }] }, { extra: "unexpected" }]) {
        const { write, calls } = apiFixture();
        assert.equal((await write("valid-key").send({ ...validWrite, ...patch })).status, 400);
        assert.ok(!calls.some(({ sql }) => sql.includes("INSERT")));
    }
    assert.equal((await apiFixture().write("bad%3Ckey").send(validWrite)).status, 400);
});
test("all published seed answers have complete English and Japanese editorial translations", () => {
    for (const video of mergeVideos([])) for (const language of ["en", "jp"]) {
        const pack = video.translations[language];
        assert.ok(pack.question && pack.title && pack.summary, `${video.id}/${language}`);
        assert.equal(pack.chapterTitles.length, video.chapters.length);
        assert.doesNotMatch(JSON.stringify(pack), /[А-Яа-яЁё]/);
    }
    const changed = mergeVideos([{ id: seedId, content: { ...seedContent, summary: "Изменённый ответ с другим содержанием" }, published: true }]);
    assert.deepEqual(changed.find((item) => item.id === seedId).translations, {});
    const unchanged = mergeVideos([{ id: seedId, content: seedContent, published: true }]);
    assert.ok(unchanged.find((item) => item.id === seedId).translations.jp);
});

test("video translations persist with strict locale, length and chapter validation", async () => {
    const translations = mergeVideos([])[0].translations;
    const { write, app } = apiFixture();
    assert.equal((await write(seedId).send({ ...validWrite, translations })).status, 200);
    const response = await request(app).get("/api/videos");
    assert.deepEqual(response.body.items.find((item) => item.id === seedId).translations, translations);
    for (const invalid of [{ fr: translations.en }, { en: { ...translations.en, question: "" } }, { en: { ...translations.en, chapterTitles: [] } }, { jp: { ...translations.jp, summary: "x".repeat(701) } }]) {
        assert.equal((await apiFixture().write(seedId).send({ ...validWrite, translations: invalid })).status, 400);
    }
});

test("authenticated saved videos use the existing owned collection", async () => {
    const { app } = apiFixture();
    const response = await request(app).post("/api/saved-items").set("Origin", config.appOrigin).set("Cookie", "jsg_session=test").set("X-CSRF-Token", csrf)
        .send({ itemType: "video", itemKey: seedId, title: seedContent.question, metadata: { videoId: seedContent.videoId } });
    assert.equal(response.status, 201);
    assert.equal(response.body.savedItem.item_type, "video");
});
test("owner configuration is explicit and can be disabled", () => {
    assert.deepEqual(loadConfig({ DATABASE_URL: "postgres://example.invalid/db" }).videoEditorEmails, ["khek.khek123@gmail.com"]);
    assert.deepEqual(loadConfig({ DATABASE_URL: "postgres://example.invalid/db", VIDEO_EDITOR_EMAILS: "" }).videoEditorEmails, []);
    assert.deepEqual(loadConfig({ DATABASE_URL: "postgres://example.invalid/db", VIDEO_EDITOR_EMAILS: " OWNER@example.com " }).videoEditorEmails, ["owner@example.com"]);
});
test("video page, Docker assets and CSP include only narrow player origins", async () => {
    const response = await request(apiFixture().app).get("/videos.html");
    assert.equal(response.status, 200);
    assert.match(response.headers["content-security-policy"], /frame-src https:\/\/www\.youtube-nocookie\.com;/);
    assert.doesNotMatch(response.text, /\bon(?:click|error|submit)\s*=/i);
    assert.doesNotMatch(response.text, /<script(?![^>]*\bsrc=)[^>]*>/i);
    assert.match(await readFile(new URL("../Dockerfile", import.meta.url), "utf8"), /account\.html videos\.html personal-route\.html/);
    for (const page of ["index", "move", "travel", "services", "account"]) assert.match(await readFile(new URL(`../${page}.html`, import.meta.url), "utf8"), /href="videos\.html"/);
    for (const page of ["index", "videos"]) {
        const html = await readFile(new URL(`../${page}.html`, import.meta.url), "utf8");
        assert.match(html, /property="og:image" content="https:\/\/japan-start-guide-ru\.onrender\.com\/og-glass\.png"/);
    }
});

test("new sharing card is served without exposing other public files and keeps the previous card", async () => {
    const { app } = apiFixture();
    for (const path of ["/og-glass.png", "/og.png"]) {
        const response = await request(app).get(path);
        assert.equal(response.status, 200);
        assert.match(response.headers["content-type"], /^image\/png/);
        assert.equal(response.body.subarray(1, 4).toString(), "PNG");
    }
    assert.equal((await request(app).get("/public/og-glass.png")).status, 404);
});

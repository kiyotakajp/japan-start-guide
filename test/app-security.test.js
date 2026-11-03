import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import request from "supertest";
import bcrypt from "bcryptjs";
import { createApp } from "../server/app.js";

const config = {
    isProduction: false,
    trustProxy: 0,
    appOrigin: "http://localhost:3000",
    sessionDays: 30,
    bcryptRounds: 10,
    verificationHours: 24,
    passwordResetMinutes: 30
};

test("frontend sources remain compatible with the script CSP", async () => {
    const sourceFiles = [
        "../index.html",
        "../move.html",
        "../travel.html",
        "../services.html",
        "../account.html",
        "../personal-route.html",
        "../assets/js/personal-route.js",
        "../assets/js/travel.js"
    ];

    for (const sourceFile of sourceFiles) {
        const source = await readFile(new URL(sourceFile, import.meta.url), "utf8");
        assert.doesNotMatch(source, /\bon(?:click|change|input|submit)\s*=/i, `${sourceFile} contains an inline event handler`);

        if (sourceFile.endsWith(".html")) {
            // Only the exact empty build-time data marker is inert; duplicate,
            // nonempty, differently typed or executable inline tags still fail.
            const executableSource = sourceFile === "../travel.html" ? source.replace('<script type="application/json" id="travelCatalogueData"></script>', '') : source;
            assert.doesNotMatch(executableSource, /<script(?![^>]*\bsrc=)[^>]*>/i, `${sourceFile} contains an inline script`);
            assert.doesNotMatch(source, /<style\b/i, `${sourceFile} contains an inline style block`);
        }
    }
});

function createDatabase(overrides = {}) {
    const database = {
        calls: [],
        async query(text, parameters = []) {
            this.calls.push({ text, parameters });
            if (overrides.query) return overrides.query.call(this, text, parameters);
            throw new Error(`Unexpected database query: ${text}`);
        },
        async connect() {
            return {
                query: (text, parameters = []) => database.query(text, parameters),
                release() {}
            };
        }
    };
    return database;
}

test("serves the account with a restrictive CSP and no framework disclosure", async () => {
    const database = createDatabase();
    const response = await request(createApp({ database, config })).get("/account.html");

    assert.equal(response.status, 200);
    assert.match(response.headers["content-security-policy"], /script-src 'self' https:\/\/unpkg\.com/);
    const scriptPolicy = response.headers["content-security-policy"].match(/script-src [^;]+/)?.[0] || "";
    assert.doesNotMatch(scriptPolicy, /unsafe-inline/);
    assert.equal(response.headers["x-powered-by"], undefined);
    assert.match(response.headers["x-content-type-options"], /nosniff/);
});

test("serves the personal route planner with the same security headers", async () => {
    const database = createDatabase();
    const response = await request(createApp({ database, config })).get("/personal-route.html");

    assert.equal(response.status, 200);
    assert.match(response.text, /id="routeForm"/);
    assert.match(response.headers["content-security-policy"], /script-src 'self'/);
    assert.equal(response.headers["x-powered-by"], undefined);
    assert.match(response.headers["x-content-type-options"], /nosniff/);
});

test("rejects state-changing requests from an untrusted origin before database access", async () => {
    const database = createDatabase();
    const response = await request(createApp({ database, config }))
        .post("/api/auth/register")
        .set("Origin", "https://attacker.example")
        .send({ displayName: "Student", email: "student@example.com", password: "correct-horse-battery" });

    assert.equal(response.status, 403);
    assert.equal(response.body.error.code, "ORIGIN_REJECTED");
    assert.equal(database.calls.length, 0);
});

test("validates registration input before executing SQL", async () => {
    const database = createDatabase();
    const response = await request(createApp({ database, config }))
        .post("/api/auth/register")
        .set("Origin", config.appOrigin)
        .send({ displayName: "X", email: "not-an-email", password: "short" });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, "VALIDATION_ERROR");
    assert.equal(database.calls.length, 0);
});

test("limits JSON request bodies", async () => {
    const database = createDatabase();
    const response = await request(createApp({ database, config }))
        .post("/api/auth/register")
        .set("Origin", config.appOrigin)
        .set("Content-Type", "application/json")
        .send(JSON.stringify({ payload: "x".repeat(40_000) }));

    assert.equal(response.status, 413);
    assert.equal(response.body.error.code, "PAYLOAD_TOO_LARGE");
    assert.equal(database.calls.length, 0);
});

test("issues an HttpOnly session cookie and enforces CSRF on authenticated writes", async () => {
    const passwordHash = await bcrypt.hash("correct-horse-battery", 10);
    let csrfHash = "";
    const database = createDatabase({
        async query(text, parameters) {
            if (["BEGIN", "COMMIT", "ROLLBACK"].includes(text)) return { rowCount: 0, rows: [] };
            if (text.includes("FROM users WHERE id") && text.includes("FOR UPDATE")) return { rowCount: 1, rows: [{ password_hash: passwordHash, email_verified_at: new Date().toISOString() }] };
            if (text.includes("FROM users WHERE email")) {
                return {
                    rowCount: 1,
                    rows: [{
                        id: "11111111-1111-4111-8111-111111111111",
                        email: "student@example.com",
                        password_hash: passwordHash,
                        display_name: "Student",
                        language: "en",
                        email_verified_at: new Date().toISOString(),
                        created_at: new Date().toISOString()
                    }]
                };
            }
            if (text.includes("INSERT INTO sessions")) {
                csrfHash = parameters[2];
                return { rowCount: 1, rows: [{ id: "22222222-2222-4222-8222-222222222222" }] };
            }
            if (text.includes("FROM sessions s")) {
                return {
                    rowCount: 1,
                    rows: [{
                        session_id: "22222222-2222-4222-8222-222222222222",
                        csrf_token_hash: csrfHash,
                        last_seen_at: new Date().toISOString(),
                        user_id: "11111111-1111-4111-8111-111111111111",
                        email: "student@example.com",
                        display_name: "Student",
                        language: "en",
                        email_verified_at: new Date().toISOString(),
                        created_at: new Date().toISOString()
                    }]
                };
            }
            if (text.includes("DELETE FROM sessions")) return { rowCount: 1, rows: [] };
            throw new Error(`Unexpected database query: ${text}`);
        }
    });
    const app = createApp({ database, config });
    const login = await request(app)
        .post("/api/auth/login")
        .set("Origin", config.appOrigin)
        .send({ email: "student@example.com", password: "correct-horse-battery" });

    assert.equal(login.status, 200);
    const cookie = login.headers["set-cookie"][0];
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);

    const rejectedLogout = await request(app)
        .post("/api/auth/logout")
        .set("Origin", config.appOrigin)
        .set("Cookie", cookie);
    assert.equal(rejectedLogout.status, 403);
    assert.equal(rejectedLogout.body.error.code, "CSRF_REJECTED");

    const logout = await request(app)
        .post("/api/auth/logout")
        .set("Origin", config.appOrigin)
        .set("Cookie", cookie)
        .set("X-CSRF-Token", login.body.csrfToken);
    assert.equal(logout.status, 204);
});

test("registration creates an unverified account and sends a one-time verification link without a session", async () => {
    let delivered;
    const database = createDatabase({
        async query(text) {
            if (text === "BEGIN" || text === "COMMIT") return { rowCount: 0, rows: [] };
            if (text.includes("INSERT INTO users")) {
                return {
                    rowCount: 1,
                    rows: [{
                        id: "11111111-1111-4111-8111-111111111111",
                        email: "new@example.com",
                        display_name: "New Student",
                        language: "en",
                        email_verified_at: null,
                        created_at: new Date().toISOString()
                    }]
                };
            }
            if (text.includes("INSERT INTO budget_plans")) return { rowCount: 1, rows: [] };
            if (text.includes("UPDATE auth_tokens")) return { rowCount: 0, rows: [] };
            if (text.includes("INSERT INTO auth_tokens")) return { rowCount: 1, rows: [] };
            throw new Error(`Unexpected database query: ${text}`);
        }
    });
    const mailer = {
        configured: true,
        async sendVerification(message) { delivered = message; }
    };

    const response = await request(createApp({ database, config, mailer }))
        .post("/api/auth/register")
        .set("Origin", config.appOrigin)
        .send({ displayName: "New Student", email: "new@example.com", password: "correct-horse-battery", language: "en" });

    assert.equal(response.status, 201);
    assert.equal(response.body.verificationRequired, true);
    assert.equal(response.headers["set-cookie"], undefined);
    assert.equal(delivered.email, "new@example.com");
    assert.match(delivered.token, /^[A-Za-z0-9_-]{43}$/);
    const tokenInsert = database.calls.find((call) => call.text.includes("INSERT INTO auth_tokens"));
    assert.equal(tokenInsert.parameters[2].length, 64);
    assert.notEqual(tokenInsert.parameters[2], delivered.token);
});

test("login rejects a valid password until the email address is confirmed", async () => {
    const passwordHash = await bcrypt.hash("correct-horse-battery", 10);
    const database = createDatabase({
        async query(text) {
            if (text.includes("FROM users WHERE email")) {
                return {
                    rowCount: 1,
                    rows: [{
                        id: "11111111-1111-4111-8111-111111111111",
                        email: "student@example.com",
                        password_hash: passwordHash,
                        display_name: "Student",
                        language: "en",
                        email_verified_at: null,
                        created_at: new Date().toISOString()
                    }]
                };
            }
            throw new Error(`Unexpected database query: ${text}`);
        }
    });

    const response = await request(createApp({ database, config }))
        .post("/api/auth/login")
        .set("Origin", config.appOrigin)
        .send({ email: "student@example.com", password: "correct-horse-battery" });

    assert.equal(response.status, 403);
    assert.equal(response.body.error.code, "EMAIL_NOT_VERIFIED");
    assert.equal(database.calls.some((call) => call.text.includes("INSERT INTO sessions")), false);
});

test("email verification tokens are single-use database records and never reach the redirect URL", async () => {
    const rawToken = "a".repeat(43);
    const database = createDatabase({
        async query(text) {
            if (text === "BEGIN" || text === "COMMIT") return { rowCount: 0, rows: [] };
            if (text.includes("FROM auth_tokens t")) {
                return {
                    rowCount: 1,
                    rows: [{ id: "33333333-3333-4333-8333-333333333333", user_id: "11111111-1111-4111-8111-111111111111" }]
                };
            }
            if (text.includes("UPDATE users SET email_verified_at")) return { rowCount: 1, rows: [] };
            if (text.includes("UPDATE auth_tokens SET used_at")) return { rowCount: 1, rows: [] };
            throw new Error(`Unexpected database query: ${text}`);
        }
    });

    const response = await request(createApp({ database, config }))
        .get(`/api/auth/verify-email?token=${rawToken}`);

    assert.equal(response.status, 303);
    assert.equal(response.headers.location, "/account.html?verified=1");
    assert.doesNotMatch(response.headers.location, new RegExp(rawToken));
    assert.match(response.headers["cache-control"], /no-store/);
});

test("a valid reset link moves the token into a short-lived HttpOnly cookie", async () => {
    const rawToken = "b".repeat(43);
    const database = createDatabase({
        async query(text) {
            if (text.includes("FROM auth_tokens") && text.includes("reset_password")) {
                return { rowCount: 1, rows: [{ id: "33333333-3333-4333-8333-333333333333" }] };
            }
            throw new Error(`Unexpected database query: ${text}`);
        }
    });

    const response = await request(createApp({ database, config }))
        .get(`/api/auth/password-reset/prepare?token=${rawToken}`);

    assert.equal(response.status, 303);
    assert.equal(response.headers.location, "/account.html?reset=1");
    assert.doesNotMatch(response.headers.location, new RegExp(rawToken));
    const cookie = response.headers["set-cookie"][0];
    assert.match(cookie, /jsg_password_reset=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.match(cookie, /Path=\/api\/auth\/password-reset/);
});

test("password reset is one-time, invalidates sessions, and clears the recovery cookie", async () => {
    const rawToken = "c".repeat(43);
    let notificationSent = false;
    const database = createDatabase({
        async query(text) {
            if (text === "BEGIN" || text === "COMMIT") return { rowCount: 0, rows: [] };
            if (text.includes("FROM auth_tokens t") && text.includes("reset_password")) {
                return {
                    rowCount: 1,
                    rows: [{
                        id: "33333333-3333-4333-8333-333333333333",
                        user_id: "11111111-1111-4111-8111-111111111111",
                        email: "student@example.com",
                        language: "en"
                    }]
                };
            }
            if (text.includes("UPDATE users SET password_hash")) return { rowCount: 1, rows: [] };
            if (text.includes("UPDATE auth_tokens SET used_at")) return { rowCount: 1, rows: [] };
            if (text.includes("DELETE FROM sessions WHERE user_id")) return { rowCount: 1, rows: [] };
            throw new Error(`Unexpected database query: ${text}`);
        }
    });
    const mailer = {
        configured: true,
        async sendPasswordChanged() { notificationSent = true; }
    };

    const response = await request(createApp({ database, config, mailer }))
        .post("/api/auth/password-reset/complete")
        .set("Origin", config.appOrigin)
        .set("Cookie", `jsg_password_reset=${rawToken}`)
        .send({ password: "new-correct-horse-password", passwordConfirm: "new-correct-horse-password" });

    assert.equal(response.status, 200);
    assert.equal(response.body.passwordReset, true);
    assert.equal(notificationSent, true);
    assert.equal(database.calls.some((call) => call.text.includes("DELETE FROM sessions WHERE user_id")), true);
    assert.match(response.headers["set-cookie"][0], /jsg_password_reset=;/);
});

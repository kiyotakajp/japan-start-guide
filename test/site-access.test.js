import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import request from "supertest";
import { JSDOM } from "jsdom";
import { createApp } from "../server/app.js";
import { siteAccessSettings, defaultSiteAccessMode, isSiteOwner } from "../server/site-access-policy.js";
import { privateAccessPage } from "../server/site-access-page.js";
import { loadConfig } from "../server/config.js";

const digest = token => createHash("sha256").update(token).digest("hex");
const password = "Private-preview-test-2026", ownerEmail = "owner@example.test";
const passwordHash = await bcrypt.hash(password, 10);
const csrf = "existing-owner-csrf";
const ownerToken = "o".repeat(43), guestToken = "g".repeat(43);
const resetToken = "r".repeat(43);
const row = rows => ({ rows, rowCount: rows.length });

test("React HTML and bundles stay behind the same owner gate, including HEAD and cache probes", async () => {
    const manifest = JSON.parse(await readFile(new URL('../dist/client/.vite/manifest.json', import.meta.url), 'utf8'));
    const bundlePaths = Object.values(manifest).flatMap(entry => [`/react-assets/${entry.file}`, ...(entry.css || []).map(file => `/react-assets/${file}`)]);
    const paths = [...new Set(['/', '/index.html', '/services.html', '/guide.html', '/map.html', '/assets/css/home-design.css', '/assets/images/home/japan-dusk-v1.webp', '/react-assets/map-catalog.json', '/react-assets/assets/route-languages.js', '/react-assets/assets/study-budget-model.js', '/react-assets/assets/journey-housing-model.js', '/react-assets/assets/journey-plan-model.js', '/react-assets/assets/planning-models.js', ...bundlePaths])];
    const privateSite = fixture('owner-only', true);
    for (const path of paths) {
        const owner = await request(privateSite.app).get(path).set('Cookie', `jsg_session=${ownerToken}`).expect(200);
        assert.match(owner.headers['cache-control'], /private, no-store/);
        for (const token of [null, guestToken]) for (const method of ['get', 'head']) {
            const req = request(privateSite.app)[method](path).set('If-None-Match', owner.headers.etag || '"owner-cache"');
            if (token) req.set('Cookie', `jsg_session=${token}`);
            const response = await req.expect(503);
            assert.match(response.headers['cache-control'], /private, no-store/);
            if (method === 'get') assert.doesNotMatch(response.text, /id="react-root"|hydrateRoot|serviceRequestFormElement/);
        }
    }
    const publicSite = fixture('public', true);
    for (const path of paths) await request(publicSite.app).get(path).expect(200);
    assert.equal(publicSite.calls.length, 0, 'public React pages must not read or write accounts');
    for (const path of ['/react-assets/.vite/manifest.json', '/dist/pages/index.html', '/dist/data/opportunity-catalog.json', '/frontend/map-main.tsx', '/frontend/main.tsx', '/server/typed/config.ts', '/react-assets/assets/../../server/config.js']) {
        await request(publicSite.app).get(path).expect(404);
    }
});

test("maintenance release stays closed by default until an explicit reopening", () => {
    assert.equal(defaultSiteAccessMode,"owner-only");
    assert.match(privateAccessPage,/<h1>Технические работы<\/h1>/);
});

test("Word guide downloads are real documents and cannot bypass maintenance", async () => {
    const privateSite = fixture('owner-only', true);
    const publicSite = fixture('public', true);
    for (const path of ['/assets/downloads/japan-resume-template-v1.docx', '/assets/downloads/japan-resume-example-v1.docx']) {
        const expected = await readFile(new URL('..' + path, import.meta.url));
        const owner = await request(privateSite.app).get(path).set('Cookie', `jsg_session=${ownerToken}`).expect(200);
        assert.match(owner.headers['content-type'], /application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document/);
        assert.match(owner.headers['cache-control'], /private, no-store/);
        assert.equal(Number(owner.headers['content-length']), expected.length);
        for (const token of [null, guestToken]) for (const method of ['get', 'head']) {
            const req = request(privateSite.app)[method](path).set('If-None-Match', owner.headers.etag || '"cached-word"');
            if (token) req.set('Cookie', `jsg_session=${token}`);
            const response = await req.expect(503);
            assert.match(response.headers['cache-control'], /private, no-store/);
        }
        await request(publicSite.app).head(path).expect(200);
    }
    assert.equal(publicSite.calls.length, 0, 'downloads must never read or write personal data');
});

test("normal map entry is public only in explicit public mode, with no account lookup", async () => {
    const f = fixture("public");
    const paths = ["/map.html", "/map-assets/map.js", "/map-assets/map.css", "/map-assets/model.js", "/map-assets/copy.js", "/map-assets/photos.js", "/map-assets/geography.json", "/map-assets/leaflet.js", "/map-assets/leaflet.css", "/map-assets/cities/nagano.jpg", "/api/map-access"];
    for (const path of paths) {
        for (const token of [null,guestToken]) {
            const req = request(f.app).get(path); if (token) req.set("Cookie",`jsg_session=${token}`);
            const res = await req.expect(200);
            assert.match(res.headers["cache-control"],/private, no-store/);
            assert.match(res.headers.vary,/Cookie/);
        }
        await request(f.app).head(path).expect(200);
    }
    assert.equal(f.calls.length,0,"map browsing must not depend on accounts or write data");
    const html = (await request(f.app).get("/map.html")).text;
    assert.match(html,/id="opportunityMap"/);
    assert.match(html,/data-page="map"/);
    assert.doesNotMatch(html, /<script[^>]+(?:map-assets\/|guide-catalog|institution-data|school-fees|english-programs)/);
    assert.doesNotMatch(html,/Черновик|только для тебя|\/owner\/map-assets/);
    assert.deepEqual((await request(f.app).get("/api/map-access")).body,{available:true});
});

test("maintenance protects the normal map and every asset even from existing subscriber sessions", async () => {
    const f = fixture("owner-only",true);
    const paths = ["/map.html", "/map.html?owner=true", "/map-assets/map.js", "/map-assets/model.js", "/map-assets/map.css", "/map-assets/geography.json", "/map-assets/photos.js", "/map-assets/cities/nagano.jpg", "/api/map-access", "/travel.html", "/assets/js/travel-map.js", "/assets/css/travel-map.css", "/map-assets/leaflet.js", "/map-assets/leaflet.css"];
    for(const path of paths) {
        const owner = await request(f.app).get(path).set("Cookie",`jsg_session=${ownerToken}`).expect(200);
        assert.match(owner.headers["cache-control"],/private, no-store/);
        for(const token of [null,guestToken]) {
            for(const method of ["get","head"]) {
                const req = request(f.app)[method](path).set("If-None-Match",owner.headers.etag || '"cached-owner"');
                if(token) req.set("Cookie",`jsg_session=${token}`);
                const res = await req.expect(503);
                assert.match(res.headers["cache-control"],/private, no-store/);
                if(method==="get") assert.doesNotMatch(res.text,/opportunityMap|JSGOpportunityMap|FeatureCollection/);
            }
        }
    }
    for(const path of ["/map-assets/../map.html","/map-assets/%2e%2e%2fmap.html","/MAP.html","/api/map-access?owner=true"]) await request(f.app).get(path).expect(503);
    f.sessions.delete(digest(ownerToken));
    await request(f.app).get("/map.html").set("Cookie",`jsg_session=${ownerToken}`).expect(503);
    await request(f.app).get("/api/map-access").set("Cookie",`jsg_session=${ownerToken}`).expect(503);
});

test("all main pages link to the normal map and the cabinet has no duplicate private tool link", async () => {
    const f = fixture("public");
    for(const page of ["index","move","travel","services","account","videos","personal-route"]) {
        const res = await request(f.app).get(`/${page}.html`).expect(200);
        const dom = new JSDOM(res.text);
        assert.equal(dom.window.document.querySelectorAll('#siteNavigation a[href="map.html"]').length,1,page);
        if(page==="account") assert.equal(dom.window.document.querySelectorAll('.planner-sidebar-bottom a[href="map.html"]').length,1);
        dom.window.close();
    }
    const source = await readFile(new URL("../assets/js/account.js",import.meta.url),"utf8");
    assert.doesNotMatch(source,/ownerMapLink|\/api\/owner-tools/);
});

test("owner map is protected independently while the public site remains open", async () => {
    const { app, sessions } = fixture("public");
    const paths = ["/owner/map.html", "/owner/map-assets/map.js", "/owner/map-assets/model.js", "/owner/map-assets/copy.js", "/owner/map-assets/map.css", "/owner/map-assets/geography.json", "/owner/map-assets/leaflet.js", "/owner/map-assets/photos.js", "/owner/map-assets/cities/nagano.jpg"];
    for (const path of paths) {
        for (const token of [null, guestToken, "expired", ownerEmail]) {
            let req = request(app).get(path);
            if (token) req = req.set("Cookie", `jsg_session=${token}`);
            const result = await req.expect(404);
            assert.match(result.headers["cache-control"], /private, no-store/);
            assert.match(result.headers.vary, /Cookie/);
            assert.doesNotMatch(result.text, /opportunityMap|JSGOpportunityMap|FeatureCollection/);
        }
        const result = await request(app).get(path).set("Cookie", `jsg_session=${ownerToken}`).expect(200);
        assert.match(result.headers["cache-control"], /private, no-store/);
        assert.match(result.headers["x-robots-tag"], /noindex/);
        await request(app).head(path).expect(404);
        await request(app).head(path).set("Cookie", `jsg_session=${ownerToken}`).expect(200);
    }
    await request(app).get("/index.html").expect(200);
    await request(app).get("/move.html").expect(200);
    sessions.delete(digest(ownerToken));
    await request(app).get("/owner/map.html").set("Cookie", `jsg_session=${ownerToken}`).expect(404);
});

test("owner-map links are a server capability, not an editor right or client-side email flag", async () => {
    const { app } = fixture("public");
    await request(app).get("/api/owner-tools").expect(401);
    const subscriber = await request(app).get("/api/owner-tools").set("Cookie", `jsg_session=${guestToken}`).expect(200);
    assert.deepEqual(subscriber.body.tools, []);
    const owner = await request(app).get("/api/owner-tools").set("Cookie", `jsg_session=${ownerToken}`).expect(200);
    assert.deepEqual(owner.body.tools, [{id:"opportunity-map",href:"/owner/map.html"}]);
    assert.match(owner.headers["cache-control"], /no-store/);
    const html = await request(app).get("/account.html").expect(200);
    assert.doesNotMatch(html.text, /href=["']\/owner\//);
});

test("owner preview cannot be reached through static paths, casing, spoofed roles or a cached owner response", async () => {
    const { app } = fixture("public", true);
    for (const path of ["/owner/map.html?owner=true", "/OWNER/map.html", "/owner/map-assets/../map.html", "/owner/map-assets/%2e%2e/map.html", "/owner/map-assets/%2e%2e%2fmap.html", "/server/owner-map/map.html", "/assets/server/owner-map/map.html", "/assets/%2e%2e/server/owner-map/map.html"]) {
        const result = await request(app).get(path).set("X-User-Role","owner").set("X-Owner-Email",ownerEmail);
        assert.ok([400,403,404].includes(result.status), `${path}: ${result.status}`);
        assert.doesNotMatch(result.text, /opportunityMap|JSGOpportunityMap/);
    }
    const result = await request(app).get("/owner/map.html").set("Cookie", `jsg_session=${ownerToken}`).expect(200);
    await request(app).get("/owner/map.html").set("If-None-Match", result.headers.etag || '"owner"').expect(404);
    const privateApp = fixture("owner-only").app;
    await request(privateApp).get("/owner/map.html").expect(503);
    await request(privateApp).get("/owner/map.html").set("Cookie", `jsg_session=${ownerToken}`).expect(200);
});

function fixture(mode = "owner-only", production = false, exchangeRates = async () => ({ available: true })) {
    const calls = [], emails = [], sessions = new Map();
    const owner = { id: "11111111-1111-4111-8111-111111111111", email: ownerEmail, email_verified_at: new Date().toISOString(), language: "ru", display_name: "Owner", password_hash: passwordHash };
    const subscriber = { ...owner, id: "22222222-2222-4222-8222-222222222222", email: "subscriber@example.test" };
    const unverified = { ...owner, id: "33333333-3333-4333-8333-333333333333", email: "unverified@example.test", email_verified_at: null };
    const users = [owner, subscriber, unverified];
    let recoveryAccount = owner;
    for (const [token, user] of [[ownerToken, owner], [guestToken, subscriber]]) sessions.set(digest(token), { ...user, user_id: user.id, session_id: user.id, last_seen_at: new Date().toISOString(), csrf_token_hash: digest(csrf) });
    const database = {
        async query(sql, params = []) {
            calls.push({ sql, params });
            if (["BEGIN", "COMMIT", "ROLLBACK", "SELECT 1"].includes(sql)) return row([]);
            if (sql.includes("FROM sessions s")) {
                assert.match(sql, /s.expires_at > now\(\)/); assert.match(sql, /u.email_verified_at IS NOT NULL/);
                const session = sessions.get(params[0]); return row(session?.email_verified_at ? [session] : []);
            }
            if (sql.includes("FROM users WHERE email")) return row(users.filter(user => user.email === params[0] && (!sql.includes("IS NOT NULL") || user.email_verified_at)));
            if (sql.includes("FROM users WHERE id") && sql.includes("FOR UPDATE")) return row(users.filter(user => user.id === params[0]));
            if (sql.includes("INSERT INTO sessions")) {
                const user = users.find(user => user.id === params[0]);
                const session = { ...user, user_id: user.id, session_id: user.id, last_seen_at: new Date().toISOString(), csrf_token_hash: params[2] };
                sessions.set(params[1], session); return row([{ id: user.id }]);
            }
            if (sql.includes("SELECT t.id FROM auth_tokens")) {
                assert.equal(params[1], ownerEmail); assert.match(sql, /u.email_verified_at IS NOT NULL/);
                return row(params[0] === digest(resetToken) && recoveryAccount.email === ownerEmail && recoveryAccount.email_verified_at ? [{ id: "recovery" }] : []);
            }
            if (sql.includes("SELECT t.id, t.user_id, u.email")) return row(params[0] === digest(resetToken) ? [{ ...recoveryAccount, user_id: recoveryAccount.id, id: "recovery" }] : []);
            if (sql.includes("UPDATE users SET password_hash")) return row([]);
            if (sql.includes("auth_tokens") && (sql.startsWith("UPDATE") || sql.includes("INSERT INTO"))) return row([]);
            if (sql.includes("DELETE FROM sessions")) { for (const [key, session] of sessions) if (session.user_id === params[0] || session.session_id === params[0]) sessions.delete(key); return row([]); }
            if (sql.includes("UPDATE sessions SET csrf_token_hash")) return row([]);
            if (sql.includes("FROM video_answers") || sql.includes("FROM budget_plans") || sql.includes("FROM saved_items") || sql.includes("FROM checklist_items")) return row([]);
            throw new Error(`Unexpected query: ${sql}`);
        },
        async connect() { return { query: (sql, params) => database.query(sql, params), release() {} }; }
    };
    const config = { isProduction: production, trustProxy: 0, appOrigin: "http://localhost:3000", sessionDays: 30, bcryptRounds: 10, passwordResetMinutes: 30,
        siteAccess: { mode, ownerEmail }, videoEditorEmails: [subscriber.email] };
    const mailer = { configured: true, async sendPasswordReset(data) { emails.push(data); }, async sendPasswordChanged(data) { emails.push(data); } };
    const app = createApp({ database, config, mailer, exchangeRates });
    const post = (path, body, token) => { const req = request(app).post(path).set("Origin", config.appOrigin); if (token) req.set("Cookie", `jsg_session=${token}`); return req.send(body); };
    return { app, config, calls, emails, sessions, owner, subscriber, post, setRecoveryAccount: value => { recoveryAccount = value; } };
}

test("access configuration follows the operational switch, rejects typos and never borrows video-editor rights", () => {
    assert.ok(["public", "owner-only"].includes(defaultSiteAccessMode));
    assert.equal(siteAccessSettings().mode, defaultSiteAccessMode);
    assert.equal(loadConfig({ DATABASE_URL: "postgresql://example.invalid/app" }).siteAccess.mode, defaultSiteAccessMode);
    assert.equal(siteAccessSettings({ SITE_ACCESS_MODE: "public" }).mode, "public");
    assert.equal(siteAccessSettings({ SITE_ACCESS_MODE: "owner-only", SITE_OWNER_EMAIL: " OWNER@EXAMPLE.TEST " }).ownerEmail, ownerEmail);
    for (const mode of ["", "false", "private", "PUBLIC"]) assert.throws(() => siteAccessSettings({ SITE_ACCESS_MODE: mode }));
    for (const email of ["", "wrong", "a@example.com,b@example.com"]) assert.throws(() => siteAccessSettings({ SITE_OWNER_EMAIL: email }));
    assert.equal(isSiteOwner({ email: ownerEmail, email_verified_at: null }, { ownerEmail }), false);
    assert.equal(isSiteOwner({ email: ownerEmail, email_verified_at: true }, { ownerEmail }), true);
});

test("private mode gates every public page, catalogue asset, API and old subscriber session", async () => {
    const f = fixture();
    const paths = ["/", "/index.html", "/move.html?school=language-17", "/personal-route.html", "/account.html", "/travel.html", "/services.html", "/videos.html", "/og.png", "/og-glass.png", "/assets/js/guide-catalog.js", "/assets/js/institution-data.js", "/assets/images/ui/home-kyoto.webp", "/api/videos", "/api/exchange-rates", "/api/auth/me", "/api/video-editor", "/api/budget-plans", "/api/saved-items", "/api/checklist-items", "/unknown.html"];
    for (const token of [null, guestToken, "invalid", "jsg-owner=true"]) for (const path of paths) {
        const req = request(f.app).get(path); if (token) req.set("Cookie", `jsg_session=${token}`);
        const res = await req;
        assert.equal(res.status, 503, `${path}/${token}`);
        assert.match(res.headers["cache-control"], /private, no-store/);
        assert.match(res.headers.vary, /Cookie/);
        assert.match(res.headers["x-robots-tag"], /noindex/);
        assert.doesNotMatch(res.text, /Yu Language Academy|id="routeForm"|password_hash|csrf_token_hash|owner@example.test/);
        if (path.startsWith("/api") || path.startsWith("/assets/")) assert.equal(res.body.error.code, "SITE_PRIVATE");
        else assert.match(res.text, /Спасибо за участие/);
    }
    assert.ok(!f.calls.some(({ sql }) => /INSERT|DELETE|FROM video_answers|FROM budget_plans|FROM saved_items/.test(sql)));
});

test("entry exceptions are exact, method-bound and do not allow encoded or query/header bypasses", async () => {
    const f = fixture();
    for (const path of ["/api/health", "/assets/css/site-access.css", "/assets/js/site-access.js"]) {
        for (const method of ["get", "head"]) { const res = await request(f.app)[method](path); assert.equal(res.status, 200); assert.match(res.headers["cache-control"], /no-store/); }
    }
    for (const path of ["/assets/js/site-access.js/../guide-catalog.js", "/assets/js/%67uide-catalog.js", "/api/health/videos", "/api/auth/login/", "/API/auth/login", "/assets/js/site-access.js.map", "/index.html?admin=1&owner=true&password=owner", "/server/site-access-policy.js"]) {
        const res = await request(f.app).get(path).set("X-Owner-Email", ownerEmail).set("X-Forwarded-User", ownerEmail);
        assert.equal(res.status, 503, path);
    }
    assert.equal((await request(f.app).head("/move.html")).status, 503);
    assert.equal((await request(f.app).options("/api/videos")).status, 503);
    assert.equal((await f.post("/api/health", {})).status, 503);
    for (const path of ["/api/auth/register", "/api/auth/verification/resend", "/api/saved-items", "/api/checklist-items"]) assert.equal((await f.post(path, {}, guestToken)).status, 503);
});

test("verified owner can read pages/assets/APIs without private cache leaks and loses access on session revocation", async () => {
    const f = fixture("owner-only", true);
    for (const path of ["/index.html", "/move.html", "/personal-route.html", "/account.html", "/assets/js/guide-catalog.js", "/api/videos", "/api/budget-plans"]) {
        const res = await request(f.app).get(path).set("Cookie", `jsg_session=${ownerToken}`);
        assert.equal(res.status, 200, path); assert.match(res.headers["cache-control"], /no-store/); assert.doesNotMatch(res.headers["cache-control"], /immutable|public/); assert.match(res.headers.vary, /Cookie/);
        if (res.headers.etag) { const guest = await request(f.app).get(path).set("If-None-Match", res.headers.etag); assert.equal(guest.status, 503); }
    }
    const count = f.calls.filter(({ sql }) => sql.includes("FROM sessions s")).length;
    await request(f.app).get("/api/checklist-items").set("Cookie", `jsg_session=${ownerToken}`);
    assert.equal(f.calls.filter(({ sql }) => sql.includes("FROM sessions s")).length, count + 1);
    f.sessions.delete(digest(ownerToken));
    assert.equal((await request(f.app).get("/index.html").set("Cookie", `jsg_session=${ownerToken}`)).status, 503);
});

test("currency converter uses the owner session through maintenance without exposing rates or sending amounts upstream", async t => {
    let providerCalls = 0;
    const f = fixture('owner-only', true, async (...args) => {
        providerCalls++;
        assert.equal(args.length, 0, 'the provider receives no amounts or account details');
        return {base:'JPY', rates:{USD:{rate:0.006, date:'2026-10-01'}}, stale:false};
    });
    for (const token of [null, guestToken]) {
        const req = request(f.app).get('/api/exchange-rates');
        if (token) req.set('Cookie', `jsg_session=${token}`);
        const response = await req.expect(503);
        assert.equal(response.body.error.code, 'SITE_PRIVATE');
    }
    assert.equal(providerCalls, 0);
    const dom = new JSDOM('<html lang="ru"><body><main><strong>2538441 JPY</strong></main></body></html>', {url:`${f.config.appOrigin}/personal-route.html`, runScripts:'outside-only'});
    t.after(() => { dom.window.dispatchEvent(new dom.window.PageTransitionEvent('pagehide', {persisted:false})); dom.window.close(); });
    const w = dom.window, d = w.document;
    w.localStorage.setItem('jsg-currency-v1', 'USD');
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; };
    let pending;
    const requests = [];
    // Bridge browser credential semantics to the real Express maintenance gate.
    w.fetch = (path, options) => pending = (async () => {
        requests.push({path, options});
        const url = new URL(path, w.location.href);
        assert.equal(url.origin, f.config.appOrigin);
        const req = request(f.app).get(url.pathname + url.search);
        if (options.credentials === 'same-origin' || options.credentials === 'include') req.set('Cookie', `jsg_session=${ownerToken}`);
        const response = await req;
        return {ok:response.status === 200, status:response.status, json:async () => response.body};
    })();
    w.eval(await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8'));
    w.eval(await readFile(new URL('../assets/js/visitor-tools.js', import.meta.url), 'utf8'));
    d.querySelector('.visitor-price').click();
    await pending; await new Promise(setImmediate);
    assert.equal(d.querySelector('[name=yen]').value, '2538441');
    const amount = new Intl.NumberFormat('ru-RU', {style:'currency', currency:'USD', maximumFractionDigits:2}).format(2538441 * 0.006);
    assert.equal(d.querySelector('.visitor-result').textContent, `≈ ${amount}`);
    assert.match(d.querySelector('.visitor-rate-status').textContent, /2026-10-01/);
    assert.equal(providerCalls, 1);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].path, '/api/exchange-rates');
    assert.equal(requests[0].options.credentials, 'same-origin');
    assert.equal(requests[0].options.body, undefined);
    assert.equal((await request(f.app).get('/personal-route.html')).status, 503);
});

test("only existing verified owner credentials can create a private-site session; Origin, CSRF and rate limits stay enforced", async () => {
    const f = fixture();
    for (const email of [f.subscriber.email, "missing@example.test", "unverified@example.test"]) {
        const result = await f.post("/api/auth/login", { email, password });
        assert.equal(result.status, 401); assert.equal(result.headers["set-cookie"], undefined);
    }
    const login = await f.post("/api/auth/login", { email: ownerEmail, password });
    assert.equal(login.status, 200); assert.match(login.headers["set-cookie"][0], /HttpOnly/);
    assert.equal(login.body.user.email, ownerEmail);
    const cookies = login.headers["set-cookie"].map(value => value.split(";")[0]).join("; ");
    assert.equal((await request(f.app).get("/index.html").set("Cookie", cookies)).status, 200);
    assert.equal((await request(f.app).post("/api/auth/login").set("Origin", "https://attacker.example").send({ email: ownerEmail, password })).status, 403);
    assert.equal((await request(f.app).post("/api/auth/logout").set("Origin", f.config.appOrigin).set("Cookie", cookies)).status, 403);
    assert.equal((await request(f.app).post("/api/auth/logout").set("Origin", f.config.appOrigin).set("Cookie", cookies).set("X-CSRF-Token", login.body.csrfToken)).status, 204);
    assert.equal((await request(f.app).get("/index.html").set("Cookie", cookies)).status, 503);
    const attempts = fixture();
    for (let i=0;i<12;i++) assert.equal((await attempts.post("/api/auth/login", {})).status, 400);
    assert.equal((await attempts.post("/api/auth/login", {})).status, 429);
});

test("owner password recovery works while closed but other users cannot request or reuse recovery tokens", async () => {
    const f = fixture();
    for (const email of [f.subscriber.email, "missing@example.test", ownerEmail]) assert.equal((await f.post("/api/auth/password-reset/request", { email })).status, 202);
    assert.equal(f.emails.length, 1); assert.equal(f.emails[0].email, ownerEmail);
    assert.equal(f.calls.filter(({ sql }) => sql.includes("INSERT INTO auth_tokens")).length, 1);
    const prepare = await request(f.app).get(`/api/auth/password-reset/prepare?token=${resetToken}`);
    assert.equal(prepare.status, 303); assert.equal(prepare.headers.location, "/account.html?reset=1");
    assert.match(prepare.headers["set-cookie"][0], /HttpOnly/);
    assert.match((await request(f.app).get(prepare.headers.location)).text, /id="accessReset"/);
    f.setRecoveryAccount(f.subscriber);
    assert.equal((await request(f.app).get(`/api/auth/password-reset/prepare?token=${resetToken}`)).headers.location, "/account.html?reset=invalid");
    const reset = () => request(f.app).post("/api/auth/password-reset/complete").set("Origin", f.config.appOrigin).set("Cookie", `jsg_password_reset=${resetToken}`).send({ password, passwordConfirm: password });
    assert.equal((await reset()).status, 400);
    assert.ok(!f.calls.some(({ sql }) => sql.includes("UPDATE users SET password_hash")));
    f.setRecoveryAccount(f.owner);
    assert.equal((await reset()).status, 200);
    assert.equal(f.calls.filter(({ sql }) => sql.includes("UPDATE users SET password_hash")).length, 1);
    assert.equal((await request(f.app).get("/index.html").set("Cookie", `jsg_session=${ownerToken}`)).status, 503);
});

test("public mode remains open and changing modes does not delete subscriber data or sessions", async () => {
    const f = fixture("public");
    for (const path of ["/index.html", "/move.html", "/personal-route.html", "/account.html", "/api/videos", "/assets/js/guide-catalog.js"]) assert.equal((await request(f.app).get(path)).status, 200, path);
    assert.equal((await request(f.app).get("/api/budget-plans").set("Cookie", `jsg_session=${guestToken}`)).status, 200);
    assert.equal((await f.post("/api/auth/login", { email: f.subscriber.email, password })).status, 200);
    assert.ok(!f.calls.some(({ sql }) => /DELETE|DROP|TRUNCATE/.test(sql)));
});

test("a session database failure cannot fall through to protected content", async t => {
    t.mock.method(console, "error", () => {});
    const app = createApp({ database: { async query() { throw new Error("simulated outage"); } }, config: {
        isProduction: false, trustProxy: 0, appOrigin: "http://localhost:3000", siteAccess: { mode: "owner-only", ownerEmail }
    } });
    const guest = await request(app).get("/index.html");
    assert.equal(guest.status, 503); assert.match(guest.text, /Спасибо за участие/);
    for (const path of ["/index.html", "/assets/js/guide-catalog.js", "/api/budget-plans"]) {
        const result = await request(app).get(path).set("Cookie", `jsg_session=${ownerToken}`);
        assert.equal(result.status, 500); assert.match(result.headers["cache-control"], /no-store/);
        assert.doesNotMatch(result.text, /simulated outage|Yu Language Academy|Подобрать личный маршрут/);
    }
});

test("the gate uses a separate minimal accessible shell without an owner email or inline scripts", async t => {
    const dom = new JSDOM(privateAccessPage, { url: "https://example.test/account.html?reset=invalid", runScripts: "outside-only" });
    t.after(() => dom.window.close());
    const { document } = dom.window;
    assert.doesNotMatch(privateAccessPage, /khek|owner@example|<script(?![^>]*src=)|\bon(?:click|submit)=/);
    for (const input of document.querySelectorAll("input")) assert.ok(input.closest("label"));
    assert.equal(document.querySelector("#ownerAccess").open, false);
    const js = await readFile(new URL("../assets/js/site-access.js", import.meta.url), "utf8");
    const requests = [];
    dom.window.fetch = async (url, options) => { requests.push({ url, options }); return { ok: true, status: 202, json: async () => ({ accepted: true }) }; };
    dom.window.eval(js);
    assert.equal(document.querySelector("#ownerAccess").open, true);
    assert.equal(document.querySelector("#accessRecovery").hidden, false);
    const form = document.querySelector("#accessRecovery"); form.elements.email.value = ownerEmail;
    form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requests[0].url, "/api/auth/password-reset/request"); assert.equal(requests[0].options.credentials, "same-origin");
    assert.match(document.querySelector("#accessStatus").textContent, /придёт ссылка/);
    document.querySelector("[data-show-login]").click();
    assert.equal(document.querySelector("#accessLogin").hidden, false);
    dom.window.fetch = async () => { throw new Error("offline"); };
    const login = document.querySelector("#accessLogin"); login.elements.email.value = ownerEmail; login.elements.password.value = password;
    login.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
    await new Promise(resolve => setImmediate(resolve));
    assert.match(document.querySelector("#accessStatus").textContent, /Нет связи/);
    assert.equal(login.querySelector("button").disabled, false); assert.equal(login.elements.password.value, "");
});

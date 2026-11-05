import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";

const source = await readFile(new URL("../assets/js/account-sync.js", import.meta.url), "utf8");
const renderer = await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8');
function fixture(t, query) {
    const dom = new JSDOM("<html><body></body></html>", { url: "https://guide.example/", runScripts: "outside-only" });
    t.after(() => dom.window.close());
    const w = dom.window;
    w.fetch = async (path, options) => path === "/api/auth/me" ? { ok: true, json: async () => ({ csrfToken: "test-csrf" }) } : query(path, options);
    w.eval(renderer);
    w.eval(source);
    return w;
}
test("full-account notice is translated, dismissible and never pretends a failed save succeeded", async (t) => {
    const w = fixture(t, async (_path, options) => {
        assert.equal(options.headers["X-CSRF-Token"], "test-csrf");
        return { ok: false, json: async () => ({ error: { code: "SAVED_LIMIT_REACHED" } }) };
    });
    let language = "ru";
    w.appI18n = { getLanguage: () => language };
    assert.equal(await w.JapanStartAccount.saveItem({}), false);
    const panel = w.document.querySelector('[role="alert"]');
    assert.match(panel.textContent, /500/);
    assert.equal(panel.querySelector("a").getAttribute("href"), "account.html#saved");
    for (language of ["en", "jp"]) {
        w.dispatchEvent(new w.Event("languageChanged"));
        assert.doesNotMatch(panel.textContent, /[А-Яа-яЁё]/);
    }
    panel.querySelector("button").click();
    assert.equal(w.document.querySelector('[role="alert"]'), null);
});
test("an older saved personal route is reachable past the first page", async (t) => {
    const paths = [];
    const w = fixture(t, async (path) => {
        paths.push(path);
        return { ok: true, json: async () => path.includes("?cursor=")
            ? { savedItems: [{ itemType: "route", itemKey: "personal:study", metadata: { answers: { city: "kyoto" } } }], nextCursor: null }
            : { savedItems: [], nextCursor: "older-page" } };
    });
    assert.equal((await w.JapanStartAccount.loadPersonalRoute("study")).city, "kyoto");
    assert.deepEqual(paths, ["/api/saved-items", "/api/saved-items?cursor=older-page"]);
});
test("limit feedback stays in the active modal's top layer and survives closing it", async (t) => {
    const w = fixture(t, async () => ({ ok: false, json: async () => ({ error: { code: "SAVED_LIMIT_REACHED" } }) }));
    const dialog = w.document.createElement("dialog");
    dialog.setAttribute("open", ""); w.document.body.append(dialog);
    await w.JapanStartAccount.saveItem({});
    const notice = dialog.querySelector('[role="alert"]');
    assert.ok(notice);
    dialog.removeAttribute("open"); dialog.dispatchEvent(new w.Event("close"));
    assert.equal(notice.parentElement, w.document.body);
});
test("a repeated pagination cursor cannot cause an endless fetch loop", async (t) => {
    let calls = 0;
    const w = fixture(t, async () => { calls++; return { ok: true, json: async () => ({ savedItems: [], nextCursor: "same" }) }; });
    assert.equal(await w.JapanStartAccount.loadPersonalRoute("study"), null);
    assert.equal(calls, 2);
});

test("confirmed trip saves send the reviewed record and preserve conflict errors", async t => {
    const prior={id:"route-id",title:"Trip",metadata:{answers:{goal:"travel"}}};
    const w=fixture(t,async(path,options)=>{
        if(!options?.method)return {ok:true,json:async()=>({savedItems:[{...prior,itemType:"route",itemKey:"personal:travel"}]})};
        assert.equal(path,"/api/saved-items");
        assert.equal(options.credentials,"same-origin");
        assert.equal(options.headers["X-CSRF-Token"],"test-csrf");
        assert.deepEqual(JSON.parse(options.body),{itemType:"route",itemKey:"personal:travel",expectedRoute:prior});
        return {ok:false,json:async()=>({error:{code:"SAVED_ROUTE_CONFLICT"}})};
    });
    assert.deepEqual(JSON.parse(JSON.stringify(await w.JapanStartAccount.findPersonalRoute("travel"))),{...prior,itemType:"route",itemKey:"personal:travel"});
    const result=await w.JapanStartAccount.saveConfirmedTrip({itemType:"route",itemKey:"personal:travel"},prior);
    assert.equal(result.ok,false);
    assert.equal(result.code,"SAVED_ROUTE_CONFLICT");
});

test("failure to read the saved trip is not treated as an empty account", async t=>{
    const w=fixture(t,async()=>({ok:false}));
    await assert.rejects(w.JapanStartAccount.findPersonalRoute("travel"),/unavailable/);
});

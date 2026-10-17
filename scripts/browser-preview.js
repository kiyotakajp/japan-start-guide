import { createApp } from "../server/app.js";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const state = { user: null, sessions: new Map(), plans: [], entries: [], savedItems: [], checklistItems: [] };
// Explicit local QA mode only; this script is not copied into the Docker image.
if (process.argv.includes("--account-fixture")) {
    state.user = { id: "11111111-1111-4111-8111-111111111111", email: "layout@example.test", password_hash: await bcrypt.hash("Local-preview-only-2026", 10), display_name: "ОченьДлинноеИмяДляПроверкиКарточек", language: "ru", email_verified_at: new Date().toISOString(), created_at: new Date().toISOString() };
    state.plans = [{ id: "22222222-2222-4222-8222-222222222222", user_id: state.user.id, name: "Учёба и переезд в Японию — проверка длинного названия", plan_type: "study", currency: "JPY", target_amount: 1250000, target_date: "2027-09-01", start_date: null, created_at: new Date().toISOString() }];
    state.entries = [{ id: "33333333-3333-4333-8333-333333333333", plan_id: "22222222-2222-4222-8222-222222222222", user_id: state.user.id, entry_type: "saving", amount: 150000, category: "Накопления", note: "Тестовая запись", occurred_on: "2026-09-01" }];
    state.checklistItems = [{ id: "44444444-4444-4444-8444-444444444444", user_id: state.user.id, title: "Подготовить документы для поступления в японскую языковую школу", completed: false, due_date: "2027-01-01" }];
    state.savedItems = [{ id: "55555555-5555-4555-8555-555555555555", user_id: state.user.id, item_type: "school", item_key: "55555555-5555-4555-8555-555555555555", title: "Очень длинное название сохранённой школы для проверки переноса", metadata: { city: "Kyoto" } }];
    // Reproduce the compact overview with no target and only one saved item.
    if (process.argv.includes("--account-empty-goal")) {
        state.plans[0].name = "План Японии";
        state.plans[0].target_amount = 0;
        state.plans[0].target_date = null;
        state.entries = [];
    }
    if (process.argv.includes("--account-journey")) {
        state.savedItems.unshift({ id:"66666666-6666-4666-8666-666666666666", user_id:state.user.id, item_type:"route", item_key:"personal:study", title:"Kyoto Minsai · 12 мес.", metadata:{goal:"study",planKey:"studyLanguage",answers:{goal:"study",studyPlan:{school:"language-5",city:"Kyoto",months:12,start:"2028-04",housing:"share",tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,funds:500000,reserve:15}}} });
        state.savedItems.push({ id:"77777777-7777-4777-8777-777777777777", user_id:state.user.id, item_type:"video", item_key:"start-school", title:"Как подготовиться к языковой школе", metadata:{} });
        Object.assign(state.savedItems[0].metadata.answers, { city: "kyoto", age: "20-29", education: "school", japanese: "n5", companions: "solo", budget: 500000, targetDate: "2028-04" });
    }
    if (process.argv.includes("--account-full-saved")) {
        while (state.savedItems.length < 500) state.savedItems.push({ id: randomUUID(), user_id: state.user.id, item_type: "school", item_key: `fixture-${state.savedItems.length}`, title: "Local quota fixture", metadata: {} });
    }
}

const executeQuery = async (sql, parameters = []) => {
    if (sql.includes("FROM video_answers")) return { rows: [], rowCount: 0 };
    if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rows: [], rowCount: 0 };
    if (sql === "SELECT id FROM users WHERE id = $1 FOR UPDATE") return {rows: state.user?.id === parameters[0] ? [state.user] : [], rowCount: state.user?.id === parameters[0] ? 1 : 0};
    if (sql.includes("INSERT INTO users")) {
        state.user = {
            id: randomUUID(), email: parameters[0], password_hash: parameters[1], display_name: parameters[2],
            language: parameters[3], created_at: new Date().toISOString()
        };
        return { rows: [state.user], rowCount: 1 };
    }
    if (sql.includes("FROM users WHERE email")) {
        return state.user?.email === parameters[0] ? { rows: [state.user], rowCount: 1 } : { rows: [], rowCount: 0 };
    }
    if (sql.includes("FROM users WHERE id")) return state.user?.id === parameters[0] ? { rows: [{...state.user}], rowCount: 1 } : { rows: [], rowCount: 0 };
    if (sql.includes("UPDATE users SET display_name")) {
        if (state.user?.id !== parameters[2]) return { rows: [], rowCount: 0 };
        Object.assign(state.user, {display_name:parameters[0], language:parameters[1]});
        return { rows: [{...state.user}], rowCount: 1 };
    }
    if (sql.includes("INSERT INTO sessions")) {
        const session = { id: randomUUID(), userId: parameters[0], tokenHash: parameters[1], csrfHash: parameters[2] };
        state.sessions.set(session.tokenHash, session);
        return { rows: [{ id: session.id }], rowCount: 1 };
    }
    if (sql.includes("FROM sessions s")) {
        const session = state.sessions.get(parameters[0]);
        if (!session || !state.user) return { rows: [], rowCount: 0 };
        return { rows: [{
            session_id: session.id, csrf_token_hash: session.csrfHash, last_seen_at: new Date().toISOString(),
            user_id: state.user.id, email: state.user.email, display_name: state.user.display_name,
            language: state.user.language, email_verified_at: state.user.email_verified_at, created_at: state.user.created_at
        }], rowCount: 1 };
    }
    if (sql.includes("UPDATE sessions SET csrf_token_hash")) {
        const session = [...state.sessions.values()].find((item) => item.id === parameters[1]);
        if (session) session.csrfHash = parameters[0];
        return { rows: [], rowCount: session ? 1 : 0 };
    }
    if (sql.includes("UPDATE sessions SET last_seen_at")) return { rows: [], rowCount: 1 };
    if (sql.includes("DELETE FROM sessions")) {
        for (const [key, session] of state.sessions) if (session.id === parameters[0]) state.sessions.delete(key);
        return { rows: [], rowCount: 1 };
    }
    if (sql.includes("INSERT INTO budget_plans") && sql.includes("'move', 'JPY', 0")) {
        state.plans.push({
            id: randomUUID(), user_id: parameters[0], name: parameters[1], plan_type: "move", currency: "JPY",
            target_amount: 0, start_date: null, target_date: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString()
        });
        return { rows: [], rowCount: 1 };
    }
    if (sql.includes("SELECT p.*") && sql.includes("FROM budget_plans")) {
        return { rows: state.plans.map((plan) => ({
            ...plan,
            income_total: state.entries.filter((entry) => entry.plan_id === plan.id && entry.entry_type === "income").reduce((sum, entry) => sum + Number(entry.amount), 0),
            expense_total: state.entries.filter((entry) => entry.plan_id === plan.id && entry.entry_type === "expense").reduce((sum, entry) => sum + Number(entry.amount), 0),
            saved_total: state.entries.filter((entry) => entry.plan_id === plan.id && entry.entry_type === "saving").reduce((sum, entry) => sum + Number(entry.amount), 0)
        })), rowCount: state.plans.length };
    }
    if (sql.startsWith("SELECT currency, route_key FROM budget_plans")) {
        const plan = state.plans.find(item => item.id === parameters[0] && item.user_id === parameters[1]);
        return {rows:plan ? [plan] : [], rowCount:plan ? 1 : 0};
    }
    if (sql.startsWith("SELECT id FROM saved_items WHERE user_id") && sql.includes("metadata->>'goal'")) {
        const rows = state.savedItems.filter(item => item.user_id === parameters[0] && item.item_type === "route" && item.item_key === parameters[1] && item.metadata.goal === parameters[2]);
        return {rows, rowCount:rows.length};
    }
    if (sql.startsWith("SELECT id FROM budget_plans WHERE user_id") && sql.includes("route_key")) {
        const rows = state.plans.filter(item => item.user_id === parameters[0] && item.route_key === parameters[1] && item.id !== parameters[2]);
        return {rows, rowCount:rows.length};
    }
    if (sql.startsWith("UPDATE budget_plans SET route_key")) {
        const plan = state.plans.find(item => item.id === parameters[1] && item.user_id === parameters[2]);
        if (plan) plan.route_key = parameters[0];
        return {rows:[], rowCount:plan ? 1 : 0};
    }
    if (sql.includes("UPDATE budget_plans SET")) {
        const plan = state.plans.find((item) => item.id === parameters[6] && item.user_id === parameters[7]);
        if (!plan) return { rows: [], rowCount: 0 };
        Object.assign(plan, { name: parameters[0], plan_type: parameters[1], currency: parameters[2], target_amount: parameters[3], start_date: parameters[4], target_date: parameters[5], updated_at: new Date().toISOString() });
        return { rows: [plan], rowCount: 1 };
    }
    if (sql.includes("INSERT INTO budget_entries")) {
        const entry = {
            id: randomUUID(), plan_id: parameters[0], user_id: parameters[1], entry_type: parameters[2], category: parameters[3],
            amount: parameters[4], occurred_on: parameters[5], note: parameters[6], created_at: new Date().toISOString()
        };
        state.entries.push(entry);
        return { rows: [entry], rowCount: 1 };
    }
    if (sql.includes("SELECT e.* FROM budget_entries")) {
        const rows = state.entries.filter((entry) => entry.plan_id === parameters[0] && entry.user_id === parameters[1]);
        return { rows, rowCount: rows.length };
    }
    if (sql.includes("INSERT INTO saved_items")) {
        let item = state.savedItems.find((saved) => saved.user_id === parameters[0] && saved.item_type === parameters[1] && saved.item_key === parameters[2]);
        if (item && sql.includes("DO NOTHING")) return { rows: [], rowCount: 0 };
        if (!item) {
            item = { id: randomUUID(), user_id: parameters[0], item_type: parameters[1], item_key: parameters[2], created_at: new Date().toISOString() };
            state.savedItems.push(item);
        }
        Object.assign(item, { title: parameters[3], metadata: parameters[4] });
        return { rows: [item], rowCount: 1 };
    }
    if (sql.includes("DELETE FROM saved_items WHERE user_id")) {
        state.savedItems = state.savedItems.filter((item) => !(item.user_id === parameters[0] && item.item_type === parameters[1] && item.item_key === parameters[2]));
        return { rows: [], rowCount: 1 };
    }
    if (sql.includes("DELETE FROM saved_items WHERE id")) {
        state.savedItems = state.savedItems.filter((item) => item.id !== parameters[0]);
        return { rows: [], rowCount: 1 };
    }
    if (sql.includes("UPDATE saved_items SET personal_note")) {
        const item = state.savedItems.find((item) => item.id === parameters[2] && item.user_id === parameters[3] && (item.note_version || 0) === parameters[4]);
        if (!item) return { rows: [], rowCount: 0 };
        Object.assign(item, { personal_note: parameters[0], progress_status: parameters[1], note_version: (item.note_version || 0) + 1 });
        return { rows: [item], rowCount: 1 };
    }
    if (sql.includes("FROM saved_items WHERE id")) {
        const rows = state.savedItems.filter((item) => item.id === parameters[0] && item.user_id === parameters[1]);
        return { rows, rowCount: rows.length };
    }
    if (sql.startsWith("SELECT id, title, metadata FROM saved_items WHERE")) {
        const rows = state.savedItems.filter(item => item.user_id === parameters[0] && item.item_type === parameters[1] && item.item_key === parameters[2]);
        return {rows, rowCount: rows.length};
    }
    if (sql.includes("FROM saved_items WHERE")) {
        let rows = state.savedItems.filter((item) => item.user_id === parameters[0]);
        if (sql.includes("LIMIT 501")) rows = rows.slice(0,501);
        return { rows, rowCount: rows.length };
    }
    if (sql.includes("INSERT INTO checklist_items")) {
        if (sql.includes("DO NOTHING") && state.checklistItems.some(item=>item.user_id===parameters[0]&&item.category===parameters[1]&&item.item_key===parameters[2])) return {rows:[],rowCount:0};
        const task = {
            id: randomUUID(), user_id: parameters[0], category: parameters[1], item_key: parameters[2], title: parameters[3],
            completed: parameters[4], due_date: parameters[5], created_at: new Date().toISOString(), updated_at: new Date().toISOString()
        };
        state.checklistItems.push(task);
        return { rows: [task], rowCount: 1 };
    }
    if (sql.includes("UPDATE checklist_items SET")) {
        const task = state.checklistItems.find((item) => item.id === parameters[4] && item.user_id === parameters[5]);
        if (!task) return { rows: [], rowCount: 0 };
        Object.assign(task, { title: parameters[0] ?? task.title, completed: parameters[1] ?? task.completed, due_date: parameters[2] ? parameters[3] : task.due_date, updated_at: new Date().toISOString() });
        return { rows: [task], rowCount: 1 };
    }
    if (sql.includes("DELETE FROM checklist_items")) {
        state.checklistItems = state.checklistItems.filter((item) => item.id !== parameters[0]);
        return { rows: [], rowCount: 1 };
    }
    if (sql.includes("FROM checklist_items WHERE")) return { rows: state.checklistItems, rowCount: state.checklistItems.length };
    throw new Error(`Unexpected preview query: ${sql}`);
};

const database = {
    query: executeQuery,
    async connect() {
        return { query: executeQuery, release() {} };
    }
};

const config = {
    isProduction: false,
    trustProxy: 0,
    appOrigin: "http://127.0.0.1:4173",
    sessionDays: 30,
    bcryptRounds: 10,
    videoEditorEmails: process.argv.includes("--account-fixture") ? ["layout@example.test"] : [],
    siteAccess: { mode: process.argv.includes("--private-access") ? "owner-only" : "public", ownerEmail: "layout@example.test" }
};

createApp({ database, config }).listen(4173, "127.0.0.1", () => {
    console.log("PREVIEW_READY");
});

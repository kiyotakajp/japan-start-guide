import { createApp } from "../server/app.js";
import { randomUUID } from "node:crypto";

const state = { user: null, sessions: new Map(), plans: [], entries: [], savedItems: [], checklistItems: [] };

const executeQuery = async (sql, parameters = []) => {
    if (sql.includes("FROM video_answers")) return { rows: [], rowCount: 0 };
    if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) return { rows: [], rowCount: 0 };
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
            language: state.user.language, created_at: state.user.created_at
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
    if (sql.includes("FROM saved_items WHERE")) return { rows: state.savedItems, rowCount: state.savedItems.length };
    if (sql.includes("INSERT INTO checklist_items")) {
        const task = {
            id: randomUUID(), user_id: parameters[0], category: parameters[1], item_key: parameters[2], title: parameters[3],
            completed: parameters[4], due_date: parameters[5], created_at: new Date().toISOString(), updated_at: new Date().toISOString()
        };
        state.checklistItems.push(task);
        return { rows: [task], rowCount: 1 };
    }
    if (sql.includes("UPDATE checklist_items SET")) {
        const task = state.checklistItems.find((item) => item.id === parameters[3] && item.user_id === parameters[4]);
        if (!task) return { rows: [], rowCount: 0 };
        Object.assign(task, { title: parameters[0], completed: parameters[1], due_date: parameters[2], updated_at: new Date().toISOString() });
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
    bcryptRounds: 10
};

createApp({ database, config }).listen(4173, "127.0.0.1", () => {
    console.log("PREVIEW_READY");
});

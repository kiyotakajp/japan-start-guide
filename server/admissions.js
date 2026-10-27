import { z } from "zod";
import { withTransaction } from "./db.js";
import { isDeepStrictEqual } from "node:util";

const uuid = z.string().uuid();
const text = (max) => z.string().max(max).transform(value => value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim());
const date = z.iso.date().nullable();
const url = z.union([z.literal(""), z.string().max(2048).url().refine(value => {
    try { const parsed = new URL(value); return parsed.protocol === "https:" && !parsed.username && !parsed.password; }
    catch { return false; }
}, "Use an HTTPS URL without credentials")]);
const details = z.object({
    schoolName: text(180).refine(value => value.length > 0, "School name required"),
    city: text(120), program: text(180), schoolUrl: url,
    stage: z.enum(["choosing", "contacted", "conditions", "submitted", "response"]),
    deadlineDate: date, deadlineSource: text(300), nextAction: text(240), nextActionDate: date,
    notes: text(2000)
}).strict().refine(value => !value.deadlineDate || value.deadlineSource.length > 0, "Record where the school confirmed the deadline")
    .refine(value => !value.nextActionDate || value.nextAction.length > 0, "Describe the next step before assigning its date");
const version = z.number().int().min(0).max(2147483646);
const create = z.object({ id: uuid, details }).strict();
const update = z.object({ details, version }).strict();
const remove = z.object({ version }).strict();
const map = row => ({id:row.id, details:row.details, version:row.version, createdAt:row.created_at, updatedAt:row.updated_at});

export function registerAdmissions(app, {database, requireAuth, protectWrite, asyncRoute, parseBody, HttpError}) {
    const missing = () => new HttpError(404, "NOT_FOUND", "Application not found");
    const conflict = () => new HttpError(409, "ADMISSION_CONFLICT", "Application changed; reload before saving");
    async function checkConflict(id, owner) {
        const result = await database.query("SELECT id FROM admissions WHERE id = $1 AND user_id = $2", [id, owner]);
        throw result.rowCount ? conflict() : missing();
    }
    app.get("/api/admissions", requireAuth, asyncRoute(async (req, res) => {
        const result = await database.query("SELECT * FROM admissions WHERE user_id = $1 ORDER BY created_at DESC, id LIMIT 100", [req.auth.user_id]);
        res.json({admissions:result.rows.map(map)});
    }));
    app.post("/api/admissions", ...protectWrite, asyncRoute(async (req, res) => {
        const value = parseBody(create, req.body), owner = req.auth.user_id;
        const result = await withTransaction(database, async client => {
            // Serialize capacity checks across devices. A retried create never overwrites a card.
            const user = await client.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [owner]);
            if (!user.rowCount) throw new HttpError(401, "AUTH_REQUIRED", "Authentication required");
            const existing = await client.query("SELECT * FROM admissions WHERE id = $1 AND user_id = $2", [value.id, owner]);
            if (existing.rowCount) {
                if (!isDeepStrictEqual(existing.rows[0].details,value.details)) throw conflict();
                return {row:existing.rows[0], created:false};
            }
            const count = await client.query("SELECT count(*)::int AS count FROM admissions WHERE user_id = $1", [owner]);
            if (count.rows[0].count >= 100) throw new HttpError(409, "ADMISSION_LIMIT", "Up to 100 applications per account");
            const inserted = await client.query("INSERT INTO admissions (id, user_id, details) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING RETURNING *", [value.id, owner, value.details]);
            if (!inserted.rowCount) throw conflict();
            return {row:inserted.rows[0], created:true};
        });
        res.status(result.created ? 201 : 200).json({admission:map(result.row)});
    }));
    app.patch("/api/admissions/:id", ...protectWrite, asyncRoute(async (req, res) => {
        const id = parseBody(uuid, req.params.id), value = parseBody(update, req.body);
        const result = await database.query("UPDATE admissions SET details = $1, version = version + 1, updated_at = now() WHERE id = $2 AND user_id = $3 AND version = $4 RETURNING *", [value.details, id, req.auth.user_id, value.version]);
        if (!result.rowCount) return checkConflict(id, req.auth.user_id);
        res.json({admission:map(result.rows[0])});
    }));
    app.delete("/api/admissions/:id", ...protectWrite, asyncRoute(async (req, res) => {
        const id = parseBody(uuid, req.params.id), value = parseBody(remove, req.body);
        const result = await database.query("DELETE FROM admissions WHERE id = $1 AND user_id = $2 AND version = $3", [id, req.auth.user_id, value.version]);
        if (!result.rowCount) return checkConflict(id, req.auth.user_id);
        res.status(204).end();
    }));
}

import { randomBytes, createHash, timingSafeEqual, randomUUID } from "node:crypto";
import { basename, dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import express from "express";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { withTransaction } from "./db.js";
import { videoChannel, videoTopics, videoNextSteps, mergeVideos } from "./video-catalog.js";
import { createExchangeService } from "./exchange-rates.js";
import { siteAccessSettings, isSiteOwner, isPrivateAccessEntry } from "./site-access-policy.js";
import { privateAccessPage } from "./site-access-page.js";
import { registerAdmissions } from "./admissions.js";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sessionCookieName = "jsg_session";
const csrfCookieName = "jsg_csrf";
const passwordResetCookieName = "jsg_password_reset";
const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const fakePasswordHash = "$2b$12$C6UzMDM.H6dfI/f/IKcEe.5qGS7kK44ui/TLnf7HlDka6pXzWmDjy";

const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const createToken = () => randomBytes(32).toString("base64url");
const safeEqual = (left, right) => {
    const leftBuffer = Buffer.from(String(left || ""));
    const rightBuffer = Buffer.from(String(right || ""));
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
};

const cleanText = (value) => String(value).replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();

const emailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const passwordSchema = z.string().min(12).max(128).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password is too long for the selected password hashing algorithm"
);
const uuidSchema = z.string().uuid();
const languageSchema = z.enum(["ru", "en", "jp"]);
const amountSchema = z.coerce.number().finite().positive().max(999_999_999_999.99);
const optionalDateSchema = z.union([z.iso.date(), z.literal(""), z.null()]).transform((value) => value || null);

const registerSchema = z.object({
    email: emailSchema,
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(80).transform(cleanText),
    language: languageSchema.default("ru")
}).strict();

const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).strict();
const recoveryRequestSchema = z.object({ email: emailSchema }).strict();
const verificationResendSchema = z.object({
    email: emailSchema,
    password: z.string().min(1).max(128)
}).strict();
const passwordResetSchema = z.object({
    password: passwordSchema,
    passwordConfirm: passwordSchema
}).strict().refine((value) => value.password === value.passwordConfirm, {
    message: "Passwords do not match",
    path: ["passwordConfirm"]
});
const profileSchema = z.object({
    displayName: z.string().trim().min(2).max(80).transform(cleanText),
    language: languageSchema
}).strict();

const planSchema = z.object({
    name: z.string().trim().min(2).max(100).transform(cleanText),
    planType: z.enum(["move", "study", "travel", "custom"]),
    currency: z.enum(["JPY", "RUB", "USD", "EUR"]),
    targetAmount: z.coerce.number().finite().min(0).max(999_999_999_999.99),
    startDate: optionalDateSchema,
    targetDate: optionalDateSchema
}).strict().refine(
    (value) => !value.startDate || !value.targetDate || value.targetDate >= value.startDate,
    { message: "Target date must not precede start date", path: ["targetDate"] }
);

const entrySchema = z.object({
    entryType: z.enum(["income", "expense", "saving"]),
    category: z.string().trim().min(1).max(60).transform(cleanText),
    amount: amountSchema,
    occurredOn: z.iso.date(),
    note: z.string().trim().max(300).transform(cleanText).default("")
}).strict();

const savedItemSchema = z.object({
    itemType: z.enum(["school", "city", "place", "route", "service", "study", "video"]),
    itemKey: z.string().trim().min(1).max(160).transform(cleanText),
    title: z.string().trim().min(1).max(180).transform(cleanText),
    metadata: z.record(z.string(), z.unknown()).default({})
}).strict();
const savedItemIdentitySchema = z.object({
    itemType: z.enum(["school", "city", "place", "route", "service", "study", "video"]),
    itemKey: z.string().trim().min(1).max(160).transform(cleanText)
}).strict();
// Optional compare-and-save for the calculator. Legacy save/import contracts stay unchanged.
const confirmedRouteSchema = savedItemSchema.extend({ expectedRoute: z.object({
    id: uuidSchema, title: z.string().max(180), metadata: z.record(z.string(), z.unknown())
}).strict().nullable().optional() }).refine(data => !Object.hasOwn(data, "expectedRoute") ||
    data.itemType === "route" && data.itemKey === "personal:travel" && data.metadata.goal === "travel", "Expected route is only supported for personal travel");

const savedItemNoteSchema = z.object({
    personalNote: z.string().max(2000).transform((value) => value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()),
    progressStatus: z.enum(["saved", "exploring", "contacted", "replied", "chosen"]),
    noteVersion: z.number().int().min(0).max(2147483646)
}).strict();

const arrivalText = (max) => z.string().max(max).transform(value => value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim());
const arrivalStateSchema = z.object({
    enabled: z.boolean(),
    arrivalDate: z.iso.date().nullable().refine(value => value === null || value <= new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()), "Arrival cannot be in the future"),
    accommodationAddress: arrivalText(400),
    schoolAddress: arrivalText(400),
    contactNote: arrivalText(600)
}).strict();
const arrivalUpdateSchema = z.object({
    arrivalState: arrivalStateSchema,
    arrivalVersion: z.number().int().min(0).max(2147483646)
}).strict();

function mapSavedItem(row) {
    return { id: row.id, itemType: row.item_type, itemKey: row.item_key, title: row.title,
        metadata: row.metadata, createdAt: row.created_at, personalNote: row.personal_note || "",
        progressStatus: row.progress_status || "saved", noteVersion: row.note_version || 0,
        arrivalState: row.arrival_state || {}, arrivalVersion: row.arrival_version || 0 };
}

const savedCollectionLimit = 500;
const savedIdentity = (type, key) => JSON.stringify([type, key]);
async function withSavedCapacity(database, userId, items, operation) {
    return withTransaction(database, async (client) => {
        // Serialize all collection writers for this account, including imports.
        const user = await client.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [userId]);
        if (!user.rowCount) throw new HttpError(401, "AUTH_REQUIRED", "Authentication required");
        const existing = await client.query("SELECT item_type, item_key FROM saved_items WHERE user_id = $1", [userId]);
        const keys = new Set(existing.rows.map((row) => savedIdentity(row.item_type, row.item_key)));
        const added = new Set(items.map((item) => savedIdentity(item.itemType, item.itemKey)).filter((key) => !keys.has(key)));
        if (added.size && keys.size + added.size > savedCollectionLimit) {
            throw new HttpError(409, "SAVED_LIMIT_REACHED", "Saved collection is full; remove an item before adding another");
        }
        return operation(client);
    });
}

const checklistCreateSchema = z.object({
    category: z.string().trim().min(1).max(40).transform(cleanText).default("personal"),
    itemKey: z.string().trim().min(1).max(160).transform(cleanText).nullable().optional(),
    title: z.string().trim().min(1).max(200).transform(cleanText),
    completed: z.boolean().default(false),
    dueDate: optionalDateSchema.optional().default(null)
}).strict();

const videoTranslationSchema = z.object({
    question: z.string().trim().min(3).max(180).transform(cleanText),
    title: z.string().trim().min(3).max(180).transform(cleanText),
    summary: z.string().trim().min(10).max(700).transform(cleanText),
    chapterTitles: z.array(z.string().trim().min(1).max(80).transform(cleanText)).max(12)
}).strict();
const videoAnswerSchema = z.object({
    question: z.string().trim().min(8).max(180).transform(cleanText),
    topic: z.enum(videoTopics),
    videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
    title: z.string().trim().min(3).max(180).transform(cleanText),
    publishedOn: z.iso.date(),
    summary: z.string().trim().min(15).max(700).transform(cleanText),
    nextStep: z.enum(Object.keys(videoNextSteps)),
    chapters: z.array(z.object({ seconds: z.number().int().min(0).max(86400), title: z.string().trim().min(1).max(80).transform(cleanText) }).strict()).max(12),
    published: z.boolean(),
    translations: z.object({ en: videoTranslationSchema.optional(), jp: videoTranslationSchema.optional() }).strict().optional()
}).strict().superRefine((value, ctx) => {
    for (const [language, translation] of Object.entries(value.translations || {})) {
        if (translation.chapterTitles.length !== value.chapters.length) ctx.addIssue({ code: "custom", path: ["translations", language, "chapterTitles"], message: "Translate every chapter in the same order" });
    }
});
const videoKeySchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/);

const checklistPatchSchema = z.object({
    title: z.string().trim().min(1).max(200).transform(cleanText).optional(),
    completed: z.boolean().optional(),
    dueDate: optionalDateSchema.optional()
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required");

class HttpError extends Error {
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

const parseBody = (schema, body) => {
    const result = schema.safeParse(body);
    if (!result.success) {
        throw new HttpError(400, "VALIDATION_ERROR", result.error.issues[0]?.message || "Invalid request");
    }
    return result.data;
};

const setSessionCookie = (res, token, config) => {
    res.cookie(sessionCookieName, token, {
        httpOnly: true,
        secure: config.isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: config.sessionDays * 86_400_000
    });
};

const setCsrfCookie = (res, token, config) => {
    res.cookie(csrfCookieName, token, {
        httpOnly: false,
        secure: config.isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: config.sessionDays * 86_400_000
    });
};

const clearSessionCookie = (res, config) => {
    res.clearCookie(sessionCookieName, {
        httpOnly: true,
        secure: config.isProduction,
        sameSite: "lax",
        path: "/"
    });
    res.clearCookie(csrfCookieName, {
        httpOnly: false,
        secure: config.isProduction,
        sameSite: "lax",
        path: "/"
    });
};

const setPasswordResetCookie = (res, token, config) => {
    res.cookie(passwordResetCookieName, token, {
        httpOnly: true,
        secure: config.isProduction,
        sameSite: "strict",
        path: "/api/auth/password-reset",
        maxAge: config.passwordResetMinutes * 60_000
    });
};

const clearPasswordResetCookie = (res, config) => {
    res.clearCookie(passwordResetCookieName, {
        httpOnly: true,
        secure: config.isProduction,
        sameSite: "strict",
        path: "/api/auth/password-reset"
    });
};

const validOpaqueToken = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
const waitForMinimumDuration = async (startedAt, minimumMs = 350) => {
    const remaining = minimumMs - (Date.now() - startedAt);
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
};

const dispatchEmail = (operation, requestId, failureMessage) => {
    Promise.resolve()
        .then(operation)
        .catch((error) => console.error(`[${requestId}] ${failureMessage}`, error));
};

async function replaceAuthToken(client, userId, purpose, amount, intervalUnit) {
    await client.query(
        "UPDATE auth_tokens SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL",
        [userId, purpose]
    );
    const token = createToken();
    await client.query(
        `INSERT INTO auth_tokens(user_id, purpose, token_hash, expires_at)
         VALUES ($1, $2, $3, now() + ($4 * ${intervalUnit === "hour" ? "interval '1 hour'" : "interval '1 minute'"}))`,
        [userId, purpose, hashToken(token), amount]
    );
    return token;
}

async function createSession(database, userId, config) {
    const sessionToken = createToken();
    const csrfToken = createToken();
    const result = await database.query(
        `INSERT INTO sessions(user_id, token_hash, csrf_token_hash, expires_at)
         VALUES ($1, $2, $3, now() + ($4 * interval '1 day')) RETURNING id`,
        [userId, hashToken(sessionToken), hashToken(csrfToken), config.sessionDays]
    );
    return { id: result.rows[0].id, sessionToken, csrfToken };
}

async function loadSession(req, database) {
    const sessionToken = req.cookies?.[sessionCookieName];
    if (!sessionToken || sessionToken.length > 100) return null;

    const result = await database.query(
        `SELECT s.id AS session_id, s.csrf_token_hash, s.last_seen_at,
                u.id AS user_id, u.email, u.display_name, u.language, u.email_verified_at, u.created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > now() AND u.email_verified_at IS NOT NULL`,
        [hashToken(sessionToken)]
    );
    const session = result.rows[0] || null;

    if (session && Date.now() - new Date(session.last_seen_at).getTime() > 15 * 60_000) {
        database.query("UPDATE sessions SET last_seen_at = now() WHERE id = $1", [session.session_id]).catch(() => {});
    }
    return session;
}

function publicUser(sessionOrUser) {
    return {
        id: sessionOrUser.user_id || sessionOrUser.id,
        email: sessionOrUser.email,
        displayName: sessionOrUser.display_name,
        language: sessionOrUser.language,
        emailVerified: Boolean(sessionOrUser.email_verified_at),
        createdAt: sessionOrUser.created_at
    };
}

function mapPlan(row) {
    return {
        id: row.id,
        name: row.name,
        planType: row.plan_type,
        currency: row.currency,
        routeKey: row.route_key || null,
        targetAmount: Number(row.target_amount),
        startDate: row.start_date,
        targetDate: row.target_date,
        incomeTotal: Number(row.income_total || 0),
        expenseTotal: Number(row.expense_total || 0),
        savedTotal: Number(row.saved_total || 0),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

function mapEntry(row) {
    return {
        id: row.id,
        planId: row.plan_id,
        entryType: row.entry_type,
        category: row.category,
        amount: Number(row.amount),
        occurredOn: row.occurred_on,
        note: row.note,
        createdAt: row.created_at
    };
}

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

export function createApp({ database, config, mailer = null, exchangeRates = createExchangeService() }) {
    const app = express();
    // Production always receives siteAccess from loadConfig. In-memory tests and
    // older embedders without it retain their explicit public-app contract.
    const siteAccess = siteAccessSettings({ SITE_ACCESS_MODE: config.siteAccess?.mode ?? "public", SITE_OWNER_EMAIL: config.siteAccess?.ownerEmail });
    const privateMode = siteAccess.mode === "owner-only";
    app.disable("x-powered-by");
    if (config.trustProxy > 0) app.set("trust proxy", config.trustProxy);

    app.use((req, res, next) => {
        req.requestId = randomUUID();
        res.setHeader("X-Request-Id", req.requestId);
        next();
    });
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "https://unpkg.com"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com"],
                imgSrc: ["'self'", "data:", "https://unpkg.com", "https://*.tile.openstreetmap.org", "https://i.ytimg.com"],
                frameSrc: ["https://www.youtube-nocookie.com"],
                connectSrc: ["'self'"],
                fontSrc: ["'self'"],
                objectSrc: ["'none'"],
                baseUri: ["'self'"],
                formAction: ["'self'", "mailto:"],
                frameAncestors: ["'none'"],
                upgradeInsecureRequests: config.isProduction ? [] : null
            }
        },
        crossOriginEmbedderPolicy: false,
        referrerPolicy: { policy: "strict-origin-when-cross-origin" },
        hsts: config.isProduction ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false
    }));
    app.use(compression());
    app.use(cookieParser());
    if (privateMode) app.use((_req, res, next) => {
        // Also applies to parser/limiter errors and owner responses. Never cache
        // an owner's page in a shared cache or return a guest's conditional 304.
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
        res.setHeader("Referrer-Policy", "no-referrer");
        res.vary("Cookie");
        next();
    });

    const commonLimiter = rateLimit({
        windowMs: 60_000,
        limit: 240,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: { code: "RATE_LIMITED", message: "Too many requests" } }
    });
    const loginLimiter = rateLimit({
        windowMs: 15 * 60_000,
        limit: 12,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        skipSuccessfulRequests: true,
        message: { error: { code: "AUTH_RATE_LIMITED", message: "Too many authentication attempts" } }
    });
    const registrationLimiter = rateLimit({
        windowMs: 60 * 60_000,
        limit: 5,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: { code: "AUTH_RATE_LIMITED", message: "Too many registration attempts" } }
    });
    const recoveryLimiter = rateLimit({
        windowMs: 15 * 60_000,
        limit: 5,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: { code: "AUTH_RATE_LIMITED", message: "Too many recovery attempts" } }
    });
    const writeLimiter = rateLimit({
        windowMs: 60_000,
        limit: 60,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: { code: "WRITE_RATE_LIMITED", message: "Too many changes" } }
    });

    app.use("/api", (_req, res, next) => {
        // Set before limiters, parsers and auth so errors cannot cache private responses either.
        res.setHeader("Cache-Control", "private, no-store");
        next();
    }, commonLimiter, express.json({ limit: "32kb", strict: true, inflate: false }));
    app.use("/api", (req, res, next) => {
        if (!unsafeMethods.has(req.method)) return next();
        const origin = req.get("origin");
        if (!origin || origin !== config.appOrigin) {
            return res.status(403).json({ error: { code: "ORIGIN_REJECTED", message: "Request origin rejected" } });
        }
        next();
    });

    // Before every API and static route. A previous subscriber session does not
    // confer private-site access; only a verified, live owner session does.
    if (privateMode) app.use(asyncRoute(async (req, res, next) => {
        if (isPrivateAccessEntry(req.method, req.path)) return next();
        req.auth = await loadSession(req, database);
        req.siteSessionChecked = true;
        if (isSiteOwner(req.auth, siteAccess)) return next();
        res.setHeader("Retry-After", "3600");
        if (req.path.startsWith("/api") || !["GET", "HEAD"].includes(req.method) || req.path.startsWith("/assets/")) {
            return res.status(503).json({ error: { code: "SITE_PRIVATE", message: "The site is temporarily open to its owner only" } });
        }
        res.status(503).type("html").send(privateAccessPage);
    }));

    const requireAuth = asyncRoute(async (req, _res, next) => {
        if (!req.siteSessionChecked) req.auth = await loadSession(req, database);
        if (!req.auth) throw new HttpError(401, "AUTH_REQUIRED", "Authentication required");
        next();
    });
    const requireCsrf = (req, _res, next) => {
        const supplied = req.get("x-csrf-token");
        if (!supplied || !safeEqual(hashToken(supplied), req.auth.csrf_token_hash)) {
            return next(new HttpError(403, "CSRF_REJECTED", "Security token rejected"));
        }
        next();
    };
    const protectWrite = [writeLimiter, requireAuth, requireCsrf];
    registerAdmissions(app, {database, requireAuth, protectWrite, asyncRoute, parseBody, HttpError});

    // Experimental pages live OUTSIDE /assets and the public HTML allowlist.
    // Every file, including the map data and JS, requires a live owner session.
    app.use("/owner", (_req, res, next) => {
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
        res.vary("Cookie");
        next();
    }, asyncRoute(async (req, res, next) => {
        if (!req.siteSessionChecked) req.auth = await loadSession(req, database);
        if (!isSiteOwner(req.auth, siteAccess)) return res.status(404).type("text/plain").send("Not found");
        next();
    }));
    app.get("/api/owner-tools", requireAuth, (req, res) => {
        res.vary("Cookie");
        res.json({ tools: isSiteOwner(req.auth, siteAccess) ? [{ id: "opportunity-map", href: "/owner/map.html" }] : [] });
    });
    const mapDocument = join(projectRoot, "dist", "pages", "map.html");
    if (config.isProduction && (!existsSync(mapDocument) || !existsSync(join(projectRoot, "dist", "data", "opportunity-catalog.json")))) throw new Error("React map is not built; run pnpm build");
    app.get("/owner/map.html", (_req, res) => res.sendFile(mapDocument, { cacheControl: false, etag: false, lastModified: false }));
    app.use("/owner/map-assets", express.static(join(projectRoot, "server", "owner-map", "assets"), {
        index: false, dotfiles: "deny", fallthrough: false, etag: false, lastModified: false, cacheControl: false
    }));

    // Normal site feature, still AFTER the whole-site maintenance gate above.
    // Public mode needs no account/DB lookup; maintenance still requires the owner.
    const mapNoStore = (_req, res, next) => {
        res.setHeader("Cache-Control", "private, no-store");
        res.vary("Cookie");
        next();
    };
    app.get("/api/map-access", mapNoStore, (_req, res) => res.json({ available: true }));
    app.get("/map.html", mapNoStore, (_req, res) => res.sendFile(mapDocument, { cacheControl: false, etag: false, lastModified: false }));
    app.get("/react-assets/map-catalog.json", mapNoStore, (_req, res) => res.sendFile(join(projectRoot, "dist", "data", "opportunity-catalog.json"), { cacheControl: false, etag: false, lastModified: false }));
    app.use("/map-assets", mapNoStore, express.static(join(projectRoot, "server", "owner-map", "assets"), {
        index: false, dotfiles: "deny", fallthrough: false, etag: false, lastModified: false, cacheControl: false
    }));

    app.get("/api/exchange-rates", async (_req, res) => {
        try { res.json(await exchangeRates()); }
        catch { res.status(503).json({ error: { code: "RATES_UNAVAILABLE", message: "Reference rates are temporarily unavailable" } }); }
    });

    const canEditVideos = (auth) => (config.videoEditorEmails || []).includes(String(auth?.email || "").toLowerCase());
    const requireVideoEditor = (req, _res, next) => canEditVideos(req.auth)
        ? next() : next(new HttpError(403, "EDITOR_REQUIRED", "Video editor access required"));
    let videoCache = null;
    let videoCacheUntil = 0;
    let videoPending = null;
    let videoVersion = 0;
    async function publicVideos() {
        if (videoCache && Date.now() < videoCacheUntil) return videoCache;
        if (videoPending) return videoPending;
        const version = videoVersion;
        const pending = database.query("SELECT id, published, CASE WHEN published THEN content ELSE NULL END AS content FROM video_answers ORDER BY updated_at DESC LIMIT 500")
            .then((result) => {
                const items = mergeVideos(result.rows);
                if (version === videoVersion) { videoCache = items; videoCacheUntil = Date.now() + 30000; }
                return items;
            }).finally(() => { if (videoPending === pending) videoPending = null; });
        videoPending = pending;
        return pending;
    }
    app.get("/api/videos", asyncRoute(async (_req, res) => {
        // Draft text is never selected or exposed through the public endpoint.
        const items = await publicVideos();
        res.setHeader("Cache-Control", privateMode ? "private, no-store" : "no-cache");
        res.json({ channel: videoChannel, items });
    }));
    app.get("/api/video-editor", requireAuth, requireVideoEditor, asyncRoute(async (_req, res) => {
        res.setHeader("Cache-Control", "no-store");
        const result = await database.query("SELECT id, content, published FROM video_answers ORDER BY updated_at DESC LIMIT 500");
        res.json({ items: mergeVideos(result.rows, true) });
    }));
    app.put("/api/video-editor/:videoKey", ...protectWrite, requireVideoEditor, asyncRoute(async (req, res) => {
        const id = parseBody(videoKeySchema, req.params.videoKey);
        const { published, ...content } = parseBody(videoAnswerSchema, req.body);
        await withTransaction(database, async (client) => {
            // Serialize edits and enforce a bounded catalogue without races.
            await client.query("SELECT pg_advisory_xact_lock(82736492)");
            const count = await client.query("SELECT count(*)::int AS total FROM video_answers");
            if (count.rows[0].total >= 500) {
                const existing = await client.query("SELECT id FROM video_answers WHERE id = $1", [id]);
                if (!existing.rowCount) throw new HttpError(409, "CATALOG_FULL", "Video catalogue limit reached");
            }
            await client.query(`INSERT INTO video_answers(id, content, published, updated_by) VALUES ($1, $2, $3, $4)
                ON CONFLICT (id) DO UPDATE SET content = EXCLUDED.content, published = EXCLUDED.published, updated_by = EXCLUDED.updated_by, updated_at = now()`,
            [id, content, published, req.auth.user_id]);
        });
        videoVersion++; videoCache = null; videoPending = null;
        res.setHeader("Cache-Control", "no-store");
        res.json({ item: { ...content, id, published } });
    }));

    app.get("/api/health", asyncRoute(async (_req, res) => {
        await database.query("SELECT 1");
        res.json({ status: "ok" });
    }));

    app.post("/api/auth/register", registrationLimiter, asyncRoute(async (req, res) => {
        const data = parseBody(registerSchema, req.body);
        const passwordHash = await bcrypt.hash(data.password, config.bcryptRounds);
        let account;
        let verificationToken;
        try {
            ({ account, verificationToken } = await withTransaction(database, async (client) => {
                const userResult = await client.query(
                    `INSERT INTO users(email, password_hash, display_name, language)
                     VALUES ($1, $2, $3, $4)
                     RETURNING id, email, display_name, language, email_verified_at, created_at`,
                    [data.email, passwordHash, data.displayName, data.language]
                );
                const user = userResult.rows[0];
                await client.query(
                    `INSERT INTO budget_plans(user_id, name, plan_type, currency, target_amount)
                     VALUES ($1, $2, 'move', 'JPY', 0)`,
                    [user.id, data.language === "jp" ? "日本への準備" : data.language === "en" ? "Japan plan" : "План Японии"]
                );
                const token = await replaceAuthToken(client, user.id, "verify_email", config.verificationHours, "hour");
                return { account: user, verificationToken: token };
            }));
        } catch (error) {
            if (error.code === "23505") {
                throw new HttpError(409, "ACCOUNT_UNAVAILABLE", "Account cannot be created with these details");
            }
            throw error;
        }
        try {
            if (!mailer?.configured) throw new Error("Email delivery is not configured");
            await mailer.sendVerification({
                email: account.email,
                language: account.language,
                token: verificationToken
            });
        } catch (error) {
            console.error(`[${req.requestId}] Could not send verification email`, error);
            throw new HttpError(503, "EMAIL_DELIVERY_FAILED", "Account created, but verification email could not be delivered");
        }
        res.status(201).json({ verificationRequired: true, email: account.email });
    }));

    app.post("/api/auth/login", loginLimiter, asyncRoute(async (req, res) => {
        const data = parseBody(loginSchema, req.body);
        const result = await database.query(
            "SELECT id, email, password_hash, display_name, language, email_verified_at, created_at FROM users WHERE email = $1",
            [data.email]
        );
        const account = result.rows[0];
        const validPassword = await bcrypt.compare(data.password, account?.password_hash || fakePasswordHash);
        if (!account || !validPassword || (privateMode && !isSiteOwner(account, siteAccess))) {
            throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
        }
        if (!account.email_verified_at) {
            throw new HttpError(403, "EMAIL_NOT_VERIFIED", "Email address is not verified");
        }
        const session = await withTransaction(database, async (client) => {
            // Password reset locks this same user row before changing the hash and deleting sessions.
            // Keep the expensive bcrypt comparison outside the lock, then reject stale credentials.
            const current = await client.query("SELECT password_hash, email_verified_at FROM users WHERE id = $1 FOR UPDATE", [account.id]);
            if (!current.rowCount || current.rows[0].password_hash !== account.password_hash) {
                throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
            }
            if (!current.rows[0].email_verified_at) throw new HttpError(403, "EMAIL_NOT_VERIFIED", "Email address is not verified");
            return createSession(client, account.id, config);
        });
        setSessionCookie(res, session.sessionToken, config);
        setCsrfCookie(res, session.csrfToken, config);
        res.json({ user: publicUser(account), csrfToken: session.csrfToken });
    }));

    app.post("/api/auth/verification/resend", recoveryLimiter, asyncRoute(async (req, res) => {
        const startedAt = Date.now();
        const data = parseBody(verificationResendSchema, req.body);
        const result = await database.query(
            "SELECT id, email, password_hash, language, email_verified_at FROM users WHERE email = $1",
            [data.email]
        );
        const account = result.rows[0];
        const validPassword = await bcrypt.compare(data.password, account?.password_hash || fakePasswordHash);
        if (account && validPassword && !account.email_verified_at) {
            const token = await withTransaction(database, (client) => replaceAuthToken(
                client,
                account.id,
                "verify_email",
                config.verificationHours,
                "hour"
            ));
            dispatchEmail(
                () => {
                    if (!mailer?.configured) throw new Error("Email delivery is not configured");
                    return mailer.sendVerification({ email: account.email, language: account.language, token });
                },
                req.requestId,
                "Could not resend verification email"
            );
        }
        await waitForMinimumDuration(startedAt);
        res.status(202).json({ accepted: true });
    }));

    app.get("/api/auth/verify-email", asyncRoute(async (req, res) => {
        const token = req.query.token;
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "no-referrer");
        if (!validOpaqueToken(token)) return res.redirect(303, "/account.html?verification=invalid");

        const verified = await withTransaction(database, async (client) => {
            const result = await client.query(
                `SELECT t.id, t.user_id
                 FROM auth_tokens t
                 WHERE t.token_hash = $1 AND t.purpose = 'verify_email'
                   AND t.used_at IS NULL AND t.expires_at > now()
                 FOR UPDATE`,
                [hashToken(token)]
            );
            const authToken = result.rows[0];
            if (!authToken) return false;
            await client.query("UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $1", [authToken.user_id]);
            await client.query("UPDATE auth_tokens SET used_at = now() WHERE id = $1", [authToken.id]);
            return true;
        });
        res.redirect(303, verified ? "/account.html?verified=1" : "/account.html?verification=invalid");
    }));

    app.post("/api/auth/password-reset/request", recoveryLimiter, asyncRoute(async (req, res) => {
        const startedAt = Date.now();
        const data = parseBody(recoveryRequestSchema, req.body);
        const result = await database.query(
            "SELECT id, email, language FROM users WHERE email = $1 AND email_verified_at IS NOT NULL",
            [data.email]
        );
        const account = result.rows[0];
        // The SQL above already restricts this result to verified accounts.
        if (account && (!privateMode || account.email.toLowerCase() === siteAccess.ownerEmail)) {
            const token = await withTransaction(database, (client) => replaceAuthToken(
                client,
                account.id,
                "reset_password",
                config.passwordResetMinutes,
                "minute"
            ));
            dispatchEmail(
                () => {
                    if (!mailer?.configured) throw new Error("Email delivery is not configured");
                    return mailer.sendPasswordReset({ email: account.email, language: account.language, token });
                },
                req.requestId,
                "Could not send password reset email"
            );
        }
        await waitForMinimumDuration(startedAt);
        res.status(202).json({ accepted: true });
    }));

    app.get("/api/auth/password-reset/prepare", asyncRoute(async (req, res) => {
        const token = req.query.token;
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Referrer-Policy", "no-referrer");
        if (!validOpaqueToken(token)) return res.redirect(303, "/account.html?reset=invalid");
        const result = privateMode ? await database.query(
            `SELECT t.id FROM auth_tokens t JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = $1 AND t.purpose = 'reset_password'
               AND t.used_at IS NULL AND t.expires_at > now()
               AND u.email = $2 AND u.email_verified_at IS NOT NULL`,
            [hashToken(token), siteAccess.ownerEmail]
        ) : await database.query(
            `SELECT id FROM auth_tokens
             WHERE token_hash = $1 AND purpose = 'reset_password'
               AND used_at IS NULL AND expires_at > now()`,
            [hashToken(token)]
        );
        if (!result.rowCount) return res.redirect(303, "/account.html?reset=invalid");
        setPasswordResetCookie(res, token, config);
        res.redirect(303, "/account.html?reset=1");
    }));

    app.post("/api/auth/password-reset/complete", recoveryLimiter, asyncRoute(async (req, res) => {
        const data = parseBody(passwordResetSchema, req.body);
        const token = req.cookies?.[passwordResetCookieName];
        if (!validOpaqueToken(token)) {
            clearPasswordResetCookie(res, config);
            throw new HttpError(400, "RESET_TOKEN_INVALID", "Password reset link is invalid or expired");
        }
        const passwordHash = await bcrypt.hash(data.password, config.bcryptRounds);
        const account = await withTransaction(database, async (client) => {
            const result = await client.query(
                `SELECT t.id, t.user_id, u.email, u.language, u.email_verified_at
                 FROM auth_tokens t
                 JOIN users u ON u.id = t.user_id
                 WHERE t.token_hash = $1 AND t.purpose = 'reset_password'
                   AND t.used_at IS NULL AND t.expires_at > now()
                 FOR UPDATE`,
                [hashToken(token)]
            );
            const recovery = result.rows[0];
            if (!recovery) throw new HttpError(400, "RESET_TOKEN_INVALID", "Password reset link is invalid or expired");
            if (privateMode && !isSiteOwner(recovery, siteAccess)) throw new HttpError(400, "RESET_TOKEN_INVALID", "Password reset link is invalid or expired");
            await client.query("UPDATE users SET password_hash = $1 WHERE id = $2", [passwordHash, recovery.user_id]);
            await client.query(
                "UPDATE auth_tokens SET used_at = now() WHERE user_id = $1 AND purpose = 'reset_password' AND used_at IS NULL",
                [recovery.user_id]
            );
            await client.query("DELETE FROM sessions WHERE user_id = $1", [recovery.user_id]);
            return recovery;
        });
        clearPasswordResetCookie(res, config);
        try {
            if (mailer?.configured) await mailer.sendPasswordChanged({ email: account.email, language: account.language });
        } catch (error) {
            console.error(`[${req.requestId}] Could not send password change notification`, error);
        }
        res.json({ passwordReset: true });
    }));

    app.get("/api/auth/me", asyncRoute(async (req, res) => {
        const auth = await loadSession(req, database);
        if (!auth) return res.status(401).json({ error: { code: "AUTH_REQUIRED", message: "Authentication required" } });
        let csrfToken = req.cookies?.[csrfCookieName];
        if (!csrfToken || !safeEqual(hashToken(csrfToken), auth.csrf_token_hash)) {
            csrfToken = createToken();
            await database.query("UPDATE sessions SET csrf_token_hash = $1 WHERE id = $2", [hashToken(csrfToken), auth.session_id]);
            setCsrfCookie(res, csrfToken, config);
        }
        res.setHeader("Cache-Control", "no-store");
        res.json({ user: publicUser(auth), csrfToken });
    }));

    app.post("/api/auth/logout", ...protectWrite, asyncRoute(async (req, res) => {
        await database.query("DELETE FROM sessions WHERE id = $1", [req.auth.session_id]);
        clearSessionCookie(res, config);
        res.status(204).end();
    }));

    app.patch("/api/profile", ...protectWrite, asyncRoute(async (req, res) => {
        const data = parseBody(profileSchema, req.body);
        const result = await database.query(
            `UPDATE users SET display_name = $1, language = $2 WHERE id = $3
             RETURNING id, email, display_name, language, email_verified_at, created_at`,
            [data.displayName, data.language, req.auth.user_id]
        );
        res.json({ user: publicUser(result.rows[0]) });
    }));

    app.get("/api/budget-plans", requireAuth, asyncRoute(async (req, res) => {
        const result = await database.query(
            `SELECT p.*,
                COALESCE(SUM(e.amount) FILTER (WHERE e.entry_type = 'income'), 0) AS income_total,
                COALESCE(SUM(e.amount) FILTER (WHERE e.entry_type = 'expense'), 0) AS expense_total,
                COALESCE(SUM(e.amount) FILTER (WHERE e.entry_type = 'saving'), 0) AS saved_total
             FROM budget_plans p
             LEFT JOIN budget_entries e ON e.plan_id = p.id AND e.user_id = p.user_id
             WHERE p.user_id = $1
             GROUP BY p.id
             ORDER BY p.updated_at DESC`,
            [req.auth.user_id]
        );
        res.json({ plans: result.rows.map(mapPlan) });
    }));

    app.post("/api/budget-plans", ...protectWrite, asyncRoute(async (req, res) => {
        const data = parseBody(planSchema, req.body);
        const result = await database.query(
            `INSERT INTO budget_plans(user_id, name, plan_type, currency, target_amount, start_date, target_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [req.auth.user_id, data.name, data.planType, data.currency, data.targetAmount, data.startDate, data.targetDate]
        );
        res.status(201).json({ plan: mapPlan(result.rows[0]) });
    }));

    app.patch("/api/budget-plans/:planId", ...protectWrite, asyncRoute(async (req, res) => {
        const planId = parseBody(uuidSchema, req.params.planId);
        const data = parseBody(planSchema, req.body);
        const result = await withTransaction(database, async (client) => {
            // Entry creation takes the same lock, so currency changes cannot race with it.
            const current = await client.query("SELECT currency, route_key FROM budget_plans WHERE id = $1 AND user_id = $2 FOR UPDATE", [planId, req.auth.user_id]);
            if (!current.rowCount) throw new HttpError(404, "NOT_FOUND", "Plan not found");
            if (current.rows[0].route_key && data.currency !== "JPY") throw new HttpError(409, "ROUTE_CURRENCY_MISMATCH", "Unlink the route before changing currency");
            if (current.rows[0].currency !== data.currency) {
                const entries = await client.query("SELECT 1 FROM budget_entries WHERE plan_id = $1 AND user_id = $2 LIMIT 1", [planId, req.auth.user_id]);
                if (entries.rowCount) throw new HttpError(409, "CURRENCY_LOCKED", "Create a separate plan for another currency");
            }
            return client.query(
                `UPDATE budget_plans SET name = $1, plan_type = $2, currency = $3, target_amount = $4,
                    start_date = $5, target_date = $6
                 WHERE id = $7 AND user_id = $8 RETURNING *`,
                [data.name, data.planType, data.currency, data.targetAmount, data.startDate, data.targetDate, planId, req.auth.user_id]
            );
        });
        res.json({ plan: mapPlan(result.rows[0]) });
    }));

    app.patch("/api/budget-plans/:planId/route", ...protectWrite, asyncRoute(async (req, res) => {
        const planId = parseBody(uuidSchema, req.params.planId);
        const { routeKey } = parseBody(z.object({ routeKey: z.enum(["personal:study", "personal:work", "personal:move", "personal:travel"]).nullable() }).strict(), req.body);
        await withTransaction(database, async client => {
            // Serialize associations per owner, including simultaneous links from two tabs.
            await client.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [req.auth.user_id]);
            const current = await client.query("SELECT currency, route_key FROM budget_plans WHERE id = $1 AND user_id = $2 FOR UPDATE", [planId, req.auth.user_id]);
            if (!current.rowCount) throw new HttpError(404, "NOT_FOUND", "Plan not found");
            if (routeKey) {
                if (current.rows[0].currency !== "JPY") throw new HttpError(409, "ROUTE_CURRENCY_MISMATCH", "Route estimates use JPY");
                if (current.rows[0].route_key && current.rows[0].route_key !== routeKey) throw new HttpError(409, "BUDGET_ALREADY_LINKED", "Unlink the existing route first");
                const route = await client.query("SELECT id FROM saved_items WHERE user_id = $1 AND item_type = 'route' AND item_key = $2 AND metadata->>'goal' = $3", [req.auth.user_id, routeKey, routeKey.slice(9)]);
                if (!route.rowCount) throw new HttpError(404, "NOT_FOUND", "Saved route not found");
                const linked = await client.query("SELECT id FROM budget_plans WHERE user_id = $1 AND route_key = $2 AND id <> $3", [req.auth.user_id, routeKey, planId]);
                if (linked.rowCount) throw new HttpError(409, "BUDGET_ALREADY_LINKED", "Route already has a budget");
            }
            await client.query("UPDATE budget_plans SET route_key = $1 WHERE id = $2 AND user_id = $3", [routeKey, planId, req.auth.user_id]);
        });
        res.json({ routeKey });
    }));

    app.delete("/api/budget-plans/:planId", ...protectWrite, asyncRoute(async (req, res) => {
        const planId = parseBody(uuidSchema, req.params.planId);
        const result = await database.query("DELETE FROM budget_plans WHERE id = $1 AND user_id = $2", [planId, req.auth.user_id]);
        if (!result.rowCount) throw new HttpError(404, "NOT_FOUND", "Plan not found");
        res.status(204).end();
    }));

    app.get("/api/budget-plans/:planId/entries", requireAuth, asyncRoute(async (req, res) => {
        const planId = parseBody(uuidSchema, req.params.planId);
        const result = await database.query(
            `SELECT e.* FROM budget_entries e
             JOIN budget_plans p ON p.id = e.plan_id AND p.user_id = e.user_id
             WHERE e.plan_id = $1 AND e.user_id = $2
             ORDER BY e.occurred_on DESC, e.created_at DESC LIMIT 250`,
            [planId, req.auth.user_id]
        );
        res.json({ entries: result.rows.map(mapEntry) });
    }));

    app.post("/api/budget-plans/:planId/entries", ...protectWrite, asyncRoute(async (req, res) => {
        const planId = parseBody(uuidSchema, req.params.planId);
        const data = parseBody(entrySchema, req.body);
        const result = await withTransaction(database, async (client) => {
            const plan = await client.query("SELECT id FROM budget_plans WHERE id = $1 AND user_id = $2 FOR UPDATE", [planId, req.auth.user_id]);
            if (!plan.rowCount) throw new HttpError(404, "NOT_FOUND", "Plan not found");
            return client.query(
                `INSERT INTO budget_entries(plan_id, user_id, entry_type, category, amount, occurred_on, note)
                 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
                [planId, req.auth.user_id, data.entryType, data.category, data.amount, data.occurredOn, data.note]
            );
        });
        res.status(201).json({ entry: mapEntry(result.rows[0]) });
    }));

    app.delete("/api/budget-entries/:entryId", ...protectWrite, asyncRoute(async (req, res) => {
        const entryId = parseBody(uuidSchema, req.params.entryId);
        const result = await database.query("DELETE FROM budget_entries WHERE id = $1 AND user_id = $2", [entryId, req.auth.user_id]);
        if (!result.rowCount) throw new HttpError(404, "NOT_FOUND", "Entry not found");
        res.status(204).end();
    }));

    app.get("/api/saved-items", requireAuth, asyncRoute(async (req, res) => {
        let cursor = null;
        if (req.query.cursor !== undefined) {
            const value = parseBody(z.string().max(240).regex(/^[A-Za-z0-9_-]+$/), req.query.cursor);
            let decoded;
            try { decoded = JSON.parse(Buffer.from(value, "base64url").toString("utf8")); }
            catch { throw new HttpError(400, "VALIDATION_ERROR", "Invalid saved-items cursor"); }
            cursor = parseBody(z.tuple([z.iso.datetime({ offset: true }), uuidSchema]), decoded);
        }
        const result = await database.query(
            `SELECT id, item_type, item_key, title, metadata, created_at, personal_note, progress_status, note_version, arrival_state, arrival_version,
                to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_created_at
             FROM saved_items WHERE user_id = $1 ${cursor ? "AND (created_at, id) < ($2::timestamptz, $3::uuid)" : ""}
             ORDER BY created_at DESC, id DESC LIMIT 501`,
            [req.auth.user_id, ...(cursor || [])]
        );
        const rows = result.rows.slice(0, savedCollectionLimit);
        const last = rows.at(-1);
        const nextCursor = result.rows.length > savedCollectionLimit
            ? Buffer.from(JSON.stringify([last.cursor_created_at, last.id])).toString("base64url") : null;
        res.json({ savedItems: rows.map(mapSavedItem), nextCursor });
    }));

    app.get("/api/saved-items/:itemId/arrival", requireAuth, asyncRoute(async (req, res) => {
        const itemId = parseBody(uuidSchema, req.params.itemId);
        const result = await database.query(
            "SELECT arrival_state, arrival_version FROM saved_items WHERE id = $1 AND user_id = $2 AND item_type = 'route' AND item_key IN ('personal:study', 'personal:work', 'personal:move', 'personal:travel') AND item_key = 'personal:' || (metadata->>'goal')",
            [itemId, req.auth.user_id]
        );
        if (!result.rowCount) throw new HttpError(404, "NOT_FOUND", "Personal route not found");
        res.json({ arrivalState: result.rows[0].arrival_state || {}, arrivalVersion: result.rows[0].arrival_version || 0 });
    }));

    app.patch("/api/saved-items/:itemId/arrival", ...protectWrite, asyncRoute(async (req, res) => {
        const itemId = parseBody(uuidSchema, req.params.itemId);
        const data = parseBody(arrivalUpdateSchema, req.body);
        // One indexed, owner-scoped compare-and-swap. No route, money, note or task is overwritten.
        const result = await database.query(
            `UPDATE saved_items SET arrival_state = $1, arrival_version = arrival_version + 1
             WHERE id = $2 AND user_id = $3 AND arrival_version = $4 AND item_type = 'route'
               AND item_key IN ('personal:study', 'personal:work', 'personal:move', 'personal:travel')
               AND item_key = 'personal:' || (metadata->>'goal')
             RETURNING *`,
            [data.arrivalState, itemId, req.auth.user_id, data.arrivalVersion]
        );
        if (result.rowCount) return res.json({ savedItem: mapSavedItem(result.rows[0]) });
        const current = await database.query(
            "SELECT * FROM saved_items WHERE id = $1 AND user_id = $2 AND item_type = 'route' AND item_key IN ('personal:study', 'personal:work', 'personal:move', 'personal:travel') AND item_key = 'personal:' || (metadata->>'goal')",
            [itemId, req.auth.user_id]
        );
        if (!current.rowCount) throw new HttpError(404, "NOT_FOUND", "Personal route not found");
        return res.status(409).json({ error: { code: "ARRIVAL_CONFLICT", message: "Arrival details changed in another session" } });
    }));

    app.patch("/api/saved-items/:itemId", ...protectWrite, asyncRoute(async (req, res) => {
        const itemId = parseBody(uuidSchema, req.params.itemId);
        const data = parseBody(savedItemNoteSchema, req.body);
        const result = await database.query(
            `UPDATE saved_items SET personal_note = $1, progress_status = $2, note_version = note_version + 1
             WHERE id = $3 AND user_id = $4 AND note_version = $5
             RETURNING *`,
            [data.personalNote, data.progressStatus, itemId, req.auth.user_id, data.noteVersion]
        );
        if (result.rowCount) return res.json({ savedItem: mapSavedItem(result.rows[0]) });
        const current = await database.query("SELECT * FROM saved_items WHERE id = $1 AND user_id = $2", [itemId, req.auth.user_id]);
        if (!current.rowCount) throw new HttpError(404, "NOT_FOUND", "Saved item not found");
        return res.status(409).json({ error: { code: "SAVED_ITEM_CONFLICT", message: "This note was changed in another session" }, savedItem: mapSavedItem(current.rows[0]) });
    }));

    app.post("/api/saved-items", ...protectWrite, asyncRoute(async (req, res) => {
        const data = parseBody(confirmedRouteSchema, req.body);
        const result = await withSavedCapacity(database, req.auth.user_id, [data], async (client) => {
            if (Object.hasOwn(data, "expectedRoute")) {
                const current = await client.query("SELECT id, title, metadata FROM saved_items WHERE user_id = $1 AND item_type = $2 AND item_key = $3 FOR UPDATE", [req.auth.user_id, data.itemType, data.itemKey]);
                const row = current.rows[0], expected = data.expectedRoute;
                if (expected === null ? Boolean(row) : !row || row.id !== expected.id || row.title !== expected.title || !isDeepStrictEqual(row.metadata, expected.metadata)) {
                    throw new HttpError(409, "SAVED_ROUTE_CONFLICT", "The saved trip changed; review it again before replacing it");
                }
            }
            return client.query(
            `INSERT INTO saved_items(user_id, item_type, item_key, title, metadata)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, item_type, item_key)
             DO UPDATE SET title = EXCLUDED.title, metadata = EXCLUDED.metadata
             RETURNING id, item_type, item_key, title, metadata, created_at`,
            [req.auth.user_id, data.itemType, data.itemKey, data.title, data.metadata]
            );
        });
        res.status(201).json({ savedItem: result.rows[0] });
    }));

    app.post("/api/saved-items/import", ...protectWrite, asyncRoute(async (req, res) => {
        const items = parseBody(z.array(savedItemSchema).max(250), req.body?.items);
        let imported = 0;
        await withSavedCapacity(database, req.auth.user_id, items, async (client) => {
            for (const item of items) {
                const result = await client.query(
                    `INSERT INTO saved_items(user_id, item_type, item_key, title, metadata)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (user_id, item_type, item_key)
                     DO NOTHING`,
                    [req.auth.user_id, item.itemType, item.itemKey, item.title, item.metadata]
                );
                imported += result.rowCount;
            }
        });
        res.json({ imported });
    }));

    app.delete("/api/saved-items", ...protectWrite, asyncRoute(async (req, res) => {
        const identity = parseBody(savedItemIdentitySchema, {
            itemType: req.query.itemType,
            itemKey: req.query.itemKey
        });
        await database.query(
            "DELETE FROM saved_items WHERE user_id = $1 AND item_type = $2 AND item_key = $3",
            [req.auth.user_id, identity.itemType, identity.itemKey]
        );
        res.status(204).end();
    }));

    app.delete("/api/saved-items/:itemId", ...protectWrite, asyncRoute(async (req, res) => {
        const itemId = parseBody(uuidSchema, req.params.itemId);
        const result = await database.query("DELETE FROM saved_items WHERE id = $1 AND user_id = $2", [itemId, req.auth.user_id]);
        if (!result.rowCount) throw new HttpError(404, "NOT_FOUND", "Saved item not found");
        res.status(204).end();
    }));

    app.get("/api/checklist-items", requireAuth, asyncRoute(async (req, res) => {
        const result = await database.query(
            `SELECT id, category, item_key, title, completed, due_date, created_at, updated_at
             FROM checklist_items WHERE user_id = $1
             ORDER BY completed ASC, due_date ASC NULLS LAST, created_at DESC LIMIT 500`,
            [req.auth.user_id]
        );
        res.json({ checklistItems: result.rows.map((row) => ({
            id: row.id,
            category: row.category,
            itemKey: row.item_key,
            title: row.title,
            completed: row.completed,
            dueDate: row.due_date,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        })) });
    }));

    app.post("/api/checklist-items", ...protectWrite, asyncRoute(async (req, res) => {
        const data = parseBody(checklistCreateSchema, req.body);
        const result = await database.query(
            `INSERT INTO checklist_items(user_id, category, item_key, title, completed, due_date)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (user_id, category, item_key) WHERE item_key IS NOT NULL
             DO UPDATE SET title = EXCLUDED.title, completed = EXCLUDED.completed, due_date = EXCLUDED.due_date
             RETURNING *`,
            [req.auth.user_id, data.category, data.itemKey || null, data.title, data.completed, data.dueDate]
        );
        res.status(201).json({ checklistItem: result.rows[0] });
    }));

    app.post("/api/checklist-items/import", ...protectWrite, asyncRoute(async (req, res) => {
        const items = parseBody(z.array(checklistCreateSchema).max(250), req.body?.items);
        let imported = 0;
        await withTransaction(database, async (client) => {
            for (const item of items) {
                const result = await client.query(
                    `INSERT INTO checklist_items(user_id, category, item_key, title, completed, due_date)
                     VALUES ($1, $2, $3, $4, $5, $6)
                     ON CONFLICT (user_id, category, item_key) WHERE item_key IS NOT NULL
                     DO NOTHING`,
                    [req.auth.user_id, item.category, item.itemKey || null, item.title, item.completed, item.dueDate]
                );
                imported += result.rowCount;
            }
        });
        res.json({ imported });
    }));

    app.patch("/api/checklist-items/:itemId", ...protectWrite, asyncRoute(async (req, res) => {
        const itemId = parseBody(uuidSchema, req.params.itemId);
        const data = parseBody(checklistPatchSchema, req.body);
        const result = await database.query(
            `UPDATE checklist_items SET title = COALESCE($1, title), completed = COALESCE($2, completed),
                due_date = CASE WHEN $3::boolean THEN $4::date ELSE due_date END
             WHERE id = $5 AND user_id = $6 RETURNING *`,
            [data.title ?? null, data.completed ?? null, data.dueDate !== undefined, data.dueDate ?? null, itemId, req.auth.user_id]
        );
        if (!result.rowCount) throw new HttpError(404, "NOT_FOUND", "Checklist item not found");
        res.json({ checklistItem: result.rows[0] });
    }));

    app.delete("/api/checklist-items/:itemId", ...protectWrite, asyncRoute(async (req, res) => {
        const itemId = parseBody(uuidSchema, req.params.itemId);
        const result = await database.query("DELETE FROM checklist_items WHERE id = $1 AND user_id = $2", [itemId, req.auth.user_id]);
        if (!result.rowCount) throw new HttpError(404, "NOT_FOUND", "Checklist item not found");
        res.status(204).end();
    }));

    // Deliberately AFTER the maintenance/session gate. A secret URL or a cached
    // bundle must never bypass owner-only access during the React migration.
    app.use("/react-assets/assets", express.static(join(projectRoot, "dist", "client", "assets"), {
        fallthrough: false,
        immutable: config.isProduction && !privateMode,
        maxAge: config.isProduction && !privateMode ? "1y" : 0,
        setHeaders: (res, file) => {
            if (privateMode) res.setHeader("Cache-Control", "private, no-store");
            // These legacy React islands have stable filenames, unlike Vite's hashed chunks.
            else if (["route-matcher-compat.js", "route-path-compat.js", "route-budget-compat.js", "visitor-tools-compat.js", "language-head-compat.js", "language-ready-compat.js", "site-ui-compat.js", "move-page-react.js", "route-languages.js", "travel-view.js", "study-context.js", "study-budget-model.js", "journey-housing-model.js", "journey-plan-model.js", "planning-models.js", "saved-journey-budget.js"].includes(basename(file))) res.setHeader("Cache-Control", "no-cache");
        },
        index: false,
        dotfiles: "deny"
    }));
    // Stable move URL, deliberately behind the same owner/session gate as every
    // other private asset. Never rewrite the user's retained native source.
    app.use("/assets", (req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        let path;
        try { path = posix.normalize(decodeURIComponent(req.path).replaceAll("\\", "/")).toLowerCase(); }
        catch { return next(); }
        // Cover URI-equivalent paths accepted by the static layer too, so an
        // encoded or repeated slash cannot accidentally serve the retained JS.
        if (path !== "/js/move.js") return next();
        res.setHeader("Cache-Control", privateMode ? "private, no-store" : "no-cache");
        return res.type("application/javascript").sendFile(join(projectRoot, "dist", "client", "assets", "move-page-react.js"));
    }, express.static(join(projectRoot, "assets"), {
        fallthrough: false,
        immutable: config.isProduction && !privateMode,
        maxAge: config.isProduction && !privateMode ? "7d" : 0,
        setHeaders: (res, file) => {
            if (privateMode) res.setHeader("Cache-Control", "private, no-store");
            // This preserved classic URL is generated, not content-addressed.
            else if (["route-matcher.js", "route-path.js", "route-budget.js", "visitor-tools.js", "site-ui.js", "theme-init.js", "language-ready.js"].includes(basename(file))) res.setHeader("Cache-Control", "no-cache");
        },
        index: false,
        dotfiles: "deny"
    }));
    app.get("/og.png", (_req, res) => res.sendFile(join(projectRoot, "public", "og.png")));
    app.get("/og-glass.png", (_req, res) => res.sendFile(join(projectRoot, "public", "og-glass.png")));

    const pages = new Map([
        ["/", "index.html"],
        ["/index.html", "index.html"],
        ["/life.html", "life.html"],
        ["/move.html", "move.html"],
        ["/travel.html", "travel.html"],
        ["/services.html", "services.html"],
        ["/guide.html", "guide.html"],
        ["/account.html", "account.html"],
        ["/videos.html", "videos.html"],
        ["/personal-route.html", "personal-route.html"]
    ]);
    const reactPages = new Set(["index.html", "services.html", "guide.html", "videos.html", "travel.html", "move.html", "account.html", "personal-route.html", "life.html"]);
    // Local source-only tooling may use the old documents until the first build.
    // Production must never silently deploy an unbuilt migration.
    if (config.isProduction && [...reactPages].some(page => !existsSync(join(projectRoot, "dist", "pages", page)))) {
        throw new Error("React pages are missing. Run pnpm build before starting production.");
    }
    app.get([...pages.keys()], (req, res) => {
        res.setHeader("Cache-Control", privateMode ? "private, no-store" : "no-cache");
        // Canonicalize aliases before serving HTML so relative assets keep the right base.
        const canonicalPath = req.path.toLowerCase().replace(/\/$/, "") || "/";
        if (req.path !== canonicalPath) {
            const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
            return res.redirect(308, canonicalPath + query);
        }
        const page = pages.get(canonicalPath);
        const builtPage = join(projectRoot, "dist", "pages", page);
        res.sendFile(reactPages.has(page) && existsSync(builtPage) ? builtPage : join(projectRoot, page));
    });
    app.get("/.well-known/security.txt", (_req, res) => {
        res.type("text/plain").send(`Contact: mailto:khek.khek123@gmail.com\nPreferred-Languages: ru, en, ja\nCanonical: ${config.appOrigin}/.well-known/security.txt\n`);
    });

    app.use((req, res) => {
        if (req.path.startsWith("/api/")) {
            return res.status(404).json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } });
        }
        res.status(404).type("text/plain").send("Not found");
    });

    app.use((error, req, res, next) => {
        const parserStatus = Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
            ? error.status
            : null;
        const status = error instanceof HttpError ? error.status : parserStatus || 500;
        const publicErrors = {
            400: ["INVALID_JSON", "Invalid request body"],
            403: ["FORBIDDEN", "Access denied"],
            404: ["NOT_FOUND", "Not found"],
            413: ["PAYLOAD_TOO_LARGE", "Request body is too large"],
            415: ["UNSUPPORTED_MEDIA_TYPE", "Unsupported request encoding or content type"]
        };
        // Parser/static-file errors may contain request fragments or absolute paths.
        const [code, message] = error instanceof HttpError ? [error.code, error.message]
            : publicErrors[status] || ["INTERNAL_ERROR", "Internal server error"];
        if (status >= 500) {
            console.error(`[${req.requestId}]`, error);
        }
        if (res.headersSent) return next(error);
        res.status(status).json({
            error: {
                code,
                message,
                requestId: req.requestId
            }
        });
    });

    return app;
}

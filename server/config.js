import { siteAccessSettings } from "./site-access-policy.js";

const asInteger = (value, fallback, minimum, maximum) => {
    const parsed = Number.parseInt(value ?? "", 10);
    if (!Number.isInteger(parsed)) return fallback;
    return Math.min(maximum, Math.max(minimum, parsed));
};

const asBoolean = (value) => ["1", "true", "yes"].includes(String(value ?? "").toLowerCase());

export function loadConfig(environment = process.env) {
    const nodeEnv = environment.NODE_ENV || "development";
    const port = asInteger(environment.PORT, 3000, 1, 65535);
    const databaseUrl = environment.DATABASE_URL;

    if (!databaseUrl) {
        throw new Error("DATABASE_URL is required. Copy .env.example to .env and set the database connection string.");
    }

    const renderOrigin = environment.RENDER_EXTERNAL_HOSTNAME
        ? `https://${environment.RENDER_EXTERNAL_HOSTNAME}`
        : "";
    const appOrigin = environment.APP_ORIGIN || renderOrigin || `http://localhost:${port}`;
    let normalizedOrigin;
    try {
        normalizedOrigin = new URL(appOrigin).origin;
    } catch {
        throw new Error("APP_ORIGIN must be a valid absolute URL.");
    }

    if (nodeEnv === "production" && !normalizedOrigin.startsWith("https://")) {
        throw new Error("APP_ORIGIN must use HTTPS in production.");
    }

    const smtp = {
        host: environment.SMTP_HOST || "",
        port: asInteger(environment.SMTP_PORT, 587, 1, 65535),
        secure: asBoolean(environment.SMTP_SECURE),
        user: environment.SMTP_USER || "",
        pass: environment.SMTP_PASS || "",
        from: environment.MAIL_FROM || ""
    };
    const mailEnabled = Boolean(smtp.host && smtp.user && smtp.pass && smtp.from);
    if (nodeEnv === "production" && !mailEnabled) {
        throw new Error("SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM are required in production.");
    }

    return {
        nodeEnv,
        isProduction: nodeEnv === "production",
        port,
        appOrigin: normalizedOrigin,
        databaseUrl,
        databaseSsl: asBoolean(environment.DATABASE_SSL),
        trustProxy: asInteger(environment.TRUST_PROXY, 0, 0, 10),
        sessionDays: asInteger(environment.SESSION_DAYS, 30, 1, 90),
        bcryptRounds: asInteger(environment.BCRYPT_ROUNDS, 12, 10, 14),
        verificationHours: asInteger(environment.VERIFICATION_HOURS, 24, 1, 168),
        passwordResetMinutes: asInteger(environment.PASSWORD_RESET_MINUTES, 30, 10, 120),
        // Owner explicitly approved this verified account for editorial access.
        // An explicitly empty variable disables all video editors.
        videoEditorEmails: (environment.VIDEO_EDITOR_EMAILS ?? "khek.khek123@gmail.com").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean),
        siteAccess: siteAccessSettings(environment),
        mailEnabled,
        smtp
    };
}

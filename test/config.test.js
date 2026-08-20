import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../server/config.js";

test("production derives its public HTTPS origin from Render", () => {
    const config = loadConfig({
        NODE_ENV: "production",
        DATABASE_URL: "postgresql://example.invalid/app",
        DATABASE_SSL: "true",
        RENDER_EXTERNAL_HOSTNAME: "japan-start-guide-ru.onrender.com",
        SMTP_HOST: "smtp-relay.brevo.com",
        SMTP_PORT: "2525",
        SMTP_USER: "smtp-user",
        SMTP_PASS: "smtp-secret",
        MAIL_FROM: "Japan Start Guide <sender@example.com>"
    });

    assert.equal(config.appOrigin, "https://japan-start-guide-ru.onrender.com");
    assert.equal(config.databaseSsl, true);
    assert.equal(config.smtp.port, 2525);
    assert.equal(config.mailEnabled, true);
});

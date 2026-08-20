import "dotenv/config";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { createMailer } from "./mailer.js";
import { runMigrations } from "./migrate.js";

const config = loadConfig();
const database = createPool(config);

await runMigrations(database);
const mailer = createMailer(config);
if (mailer.configured) await mailer.verify();

const app = createApp({ database, config, mailer });
const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`Japan Start Guide is running at ${config.appOrigin}`);
});

const dataCleanup = setInterval(() => {
    database.query("DELETE FROM sessions WHERE expires_at <= now(); DELETE FROM auth_tokens WHERE expires_at < now() - interval '7 days'").catch((error) => {
        console.error("Could not remove expired authentication data", error);
    });
}, 6 * 60 * 60_000);
dataCleanup.unref();

async function shutdown(signal) {
    console.log(`${signal} received, shutting down`);
    clearInterval(dataCleanup);
    server.close(async () => {
        await database.end();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

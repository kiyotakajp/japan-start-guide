import "dotenv/config";
import { fileURLToPath } from "node:url";
import { createPool } from "./db.js";
import { loadConfig } from "./config.js";
import { runMigrations } from "../dist/server/migrate.js";

export { runMigrations };

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMainModule) {
    const config = loadConfig();
    const pool = createPool(config);
    runMigrations(pool)
        .then(() => console.log("Database is up to date."))
        .finally(() => pool.end());
}

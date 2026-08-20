import "dotenv/config";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readdir, readFile } from "node:fs/promises";
import { createPool } from "./db.js";
import { loadConfig } from "./config.js";

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = join(currentDirectory, "..", "db", "migrations");

export async function runMigrations(pool) {
    const client = await pool.connect();
    try {
        await client.query("SELECT pg_advisory_lock($1)", [82736491]);
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename text PRIMARY KEY,
                applied_at timestamptz NOT NULL DEFAULT now()
            )
        `);

        const migrationFiles = (await readdir(migrationsDirectory))
            .filter((filename) => filename.endsWith(".sql"))
            .sort();

        for (const filename of migrationFiles) {
            const existing = await client.query(
                "SELECT 1 FROM schema_migrations WHERE filename = $1",
                [filename]
            );
            if (existing.rowCount) continue;

            const sql = await readFile(join(migrationsDirectory, filename), "utf8");
            await client.query("BEGIN");
            try {
                await client.query(sql);
                await client.query("INSERT INTO schema_migrations(filename) VALUES ($1)", [filename]);
                await client.query("COMMIT");
                console.log(`Applied migration ${filename}`);
            } catch (error) {
                await client.query("ROLLBACK");
                throw error;
            }
        }
    } finally {
        await client.query("SELECT pg_advisory_unlock($1)", [82736491]).catch(() => {});
        client.release();
    }
}

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMainModule) {
    const config = loadConfig();
    const pool = createPool(config);
    runMigrations(pool)
        .then(() => console.log("Database is up to date."))
        .finally(() => pool.end());
}

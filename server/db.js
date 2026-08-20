import pg from "pg";

const { Pool } = pg;

export function createPool(config) {
    const pool = new Pool({
        connectionString: config.databaseUrl,
        ssl: config.databaseSsl ? { rejectUnauthorized: true } : false,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
        statement_timeout: 8_000,
        query_timeout: 10_000,
        application_name: "japan-start-guide"
    });

    pool.on("error", (error) => {
        console.error("Unexpected PostgreSQL pool error", error);
    });

    return pool;
}
export async function withTransaction(pool, callback) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await callback(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

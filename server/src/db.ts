import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { config } from './config';

export const pool = mysql.createPool({
  host: config.DB_HOST,
  port: config.DB_PORT,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  database: config.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/** Run a parameterized query and return the rows cast to T. */
export async function query<T = unknown>(sql: string, params: unknown[] = []): Promise<T> {
  const [rows] = await pool.query(sql, params);
  return rows as T;
}

// Keep these statements in sync with sql/schema.sql.
const TABLE_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    device_id VARCHAR(64) NOT NULL UNIQUE,
    provider VARCHAR(16) NOT NULL DEFAULT 'anonymous',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_active_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS admins (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    password_hash VARCHAR(128) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type VARCHAR(32) NOT NULL,
    payload JSON NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_events_created (created_at),
    INDEX idx_events_user (user_id, created_at),
    INDEX idx_events_type_created (type, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS spins (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    cuisine VARCHAR(64) NOT NULL,
    mode VARCHAR(16) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_spins_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/**
 * Ensure the database and tables exist, and seed the initial admin account
 * when the admins table is empty. Throws (after logging a clear message)
 * when MySQL is unreachable or credentials are wrong.
 */
export async function initDb(): Promise<void> {
  try {
    // Bootstrap connection without a database so we can create it if missing.
    const bootstrap = await mysql.createConnection({
      host: config.DB_HOST,
      port: config.DB_PORT,
      user: config.DB_USER,
      password: config.DB_PASSWORD,
    });
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await bootstrap.end();

    for (const statement of TABLE_STATEMENTS) {
      await pool.query(statement);
    }

    const rows = await query<Array<{ cnt: number }>>('SELECT COUNT(*) AS cnt FROM admins');
    if (Number(rows[0]?.cnt ?? 0) === 0) {
      const hash = await bcrypt.hash(config.ADMIN_PASSWORD, 10);
      await query('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [
        config.ADMIN_USERNAME,
        hash,
      ]);
      console.log(`[db] seeded initial admin account "${config.ADMIN_USERNAME}"`);
    }

    console.log('[db] initialized');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      `[db] initialization failed: ${message}\n` +
        `[db] check that MySQL is running at ${config.DB_HOST}:${config.DB_PORT} ` +
        `and that the credentials in .env (DB_USER/DB_PASSWORD) are correct. ` +
        `For local development you can run "docker compose up -d" from the project root.`
    );
    throw err;
  }
}

import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', '..', 'data', 'sessions.db');

/** @type {import('better-sqlite3').Database} */
let db;

const MAX_HISTORY = 20;
const SESSION_TTL_HOURS = 24;

/**
 * Initialises the SQLite database and creates the sessions table.
 * Runs cleanup of stale sessions on startup.
 */
export function initSession() {
  // Ensure data/ directory exists (synchronous — must happen before new Database())
  mkdirSync(path.dirname(DB_PATH), { recursive: true });

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id  TEXT NOT NULL,
      role        TEXT NOT NULL,
      content     TEXT NOT NULL,
      timestamp   INTEGER NOT NULL DEFAULT (unixepoch())
    );
    CREATE INDEX IF NOT EXISTS idx_session ON sessions(session_id, timestamp);
  `);

  cleanupStaleSessions();
  console.log('[session] SQLite session store ready.');
}

/**
 * Returns the last MAX_HISTORY messages for a given session.
 * @param {string} sessionId
 * @returns {Array<{role: string, content: string}>}
 */
export function getHistory(sessionId) {
  if (!db) throw new Error('[session] DB not initialised. Call initSession() first.');

  const rows = db.prepare(`
    SELECT role, content FROM (
      SELECT role, content, timestamp
      FROM sessions
      WHERE session_id = ?
      ORDER BY timestamp DESC
      LIMIT ?
    ) ORDER BY timestamp ASC
  `).all(sessionId, MAX_HISTORY);

  return rows;
}

/**
 * Appends a message to the session history.
 * @param {string} sessionId
 * @param {'user'|'assistant'} role
 * @param {string} content
 */
export function addMessage(sessionId, role, content) {
  if (!db) throw new Error('[session] DB not initialised. Call initSession() first.');

  db.prepare(`
    INSERT INTO sessions (session_id, role, content)
    VALUES (?, ?, ?)
  `).run(sessionId, role, content);
}

/**
 * Wipes all history for a session (e.g. /clear command).
 * @param {string} sessionId
 */
export function clearSession(sessionId) {
  if (!db) throw new Error('[session] DB not initialised. Call initSession() first.');
  db.prepare('DELETE FROM sessions WHERE session_id = ?').run(sessionId);
}

/**
 * Deletes sessions that have had no activity for SESSION_TTL_HOURS.
 */
function cleanupStaleSessions() {
  const cutoff = Math.floor(Date.now() / 1000) - SESSION_TTL_HOURS * 3600;
  const result = db.prepare(`
    DELETE FROM sessions
    WHERE session_id IN (
      SELECT session_id FROM sessions
      GROUP BY session_id
      HAVING MAX(timestamp) < ?
    )
  `).run(cutoff);
  if (result.changes > 0) {
    console.log(`[session] Cleaned up ${result.changes} stale session rows.`);
  }
}

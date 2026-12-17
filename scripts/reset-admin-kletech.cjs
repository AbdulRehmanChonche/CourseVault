const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'data', 'coursevault.sqlite'));

db.pragma('foreign_keys = OFF');
db.pragma('journal_mode = WAL');

console.log('Users before:', db.prepare('SELECT id, name, role, email FROM users').all());

// Clear user-linked dependent tables
for (const table of [
  'messages',
  'notifications',
  'ratings',
  'saved_resources',
  'search_history',
  'reset_tokens',
  'notification_preferences',
  'audit_logs',
  'reports'
]) {
  try {
    db.prepare(`DELETE FROM ${table}`).run();
  } catch (e) {
    console.log(`Skipped ${table}: ${e.message}`);
  }
}

// Delete all users
const del = db.prepare('DELETE FROM users').run();
console.log(`Deleted ${del.changes} users`);

// Create single Admin user with @kletech.ac.in email
const passwordHash = bcrypt.hashSync('CourseVault@123', 12);
const adminId = db.prepare(
  'INSERT INTO users(name, email, password_hash, role, department_id, semester, active) VALUES (?, ?, ?, ?, NULL, NULL, 1)'
).run('Admin', 'admin@kletech.ac.in', passwordHash, 'Admin').lastInsertRowid;

db.prepare('INSERT OR IGNORE INTO notification_preferences(user_id, messages, resource_updates, ratings) VALUES (?, 1, 1, 1)').run(adminId);

// Point all existing resources & resource_versions to the new Admin id
const ru = db.prepare('UPDATE resources SET uploader_id = ?').run(adminId);
const rv = db.prepare('UPDATE resource_versions SET editor_id = ?').run(adminId);
console.log(`Reassigned ${ru.changes} resources and ${rv.changes} versions to Admin (id=${adminId})`);

db.pragma('foreign_keys = ON');

console.log('Users after:', db.prepare('SELECT id, name, role, email, active FROM users').all());
db.close();

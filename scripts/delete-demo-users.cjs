// Script to delete all non-admin users and their related data
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '..', 'data', 'coursevault.sqlite'));

db.pragma('foreign_keys = OFF');
db.pragma('journal_mode = WAL');

const IDS = [1, 2, 4, 5]; // ids to delete (keep id=3 Admin)
const placeholder = IDS.map(() => '?').join(',');

console.log('Users before:', db.prepare('SELECT id, name, role, email FROM users').all());

// Delete dependent rows first
const tables = [
  ['messages',                 `student_id IN (${placeholder})`],
  ['messages',                 `staff_id IN (${placeholder})`],
  ['messages',                 `sender_id IN (${placeholder})`],
  ['notifications',            `user_id IN (${placeholder})`],
  ['ratings',                  `student_id IN (${placeholder})`],
  ['saved_resources',          `user_id IN (${placeholder})`],
  ['search_history',           `user_id IN (${placeholder})`],
  ['reset_tokens',             `user_id IN (${placeholder})`],
  ['notification_preferences', `user_id IN (${placeholder})`],
  ['audit_logs',               `actor_id IN (${placeholder})`],
];

for (const [table, where] of tables) {
  try {
    const r = db.prepare(`DELETE FROM ${table} WHERE ${where}`).run(...IDS);
    if (r.changes > 0) console.log(`  Deleted ${r.changes} rows from ${table}`);
  } catch (e) {
    console.log(`  Skipped ${table}: ${e.message}`);
  }
}

// Re-assign resources uploaded by deleted users to Admin (id=3)
const ru = db.prepare(`UPDATE resources SET uploader_id=3 WHERE uploader_id IN (${placeholder})`).run(...IDS);
console.log(`  Reassigned ${ru.changes} resources to Admin`);

const rv = db.prepare(`UPDATE resource_versions SET editor_id=3 WHERE editor_id IN (${placeholder})`).run(...IDS);
console.log(`  Reassigned ${rv.changes} resource_versions to Admin`);

// Delete users
const du = db.prepare(`DELETE FROM users WHERE id IN (${placeholder})`).run(...IDS);
console.log(`  Deleted ${du.changes} users`);

db.pragma('foreign_keys = ON');

console.log('\nUsers after:', db.prepare('SELECT id, name, role, email FROM users').all());
db.close();
console.log('Done.');

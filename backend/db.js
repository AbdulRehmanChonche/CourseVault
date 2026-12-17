import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
try{process.loadEnvFile(path.resolve(here,'../.env'))}catch(error){if(error.code!=='ENOENT')throw error;}
export const dataDir = path.resolve(here, '../data');
export const uploadDir = path.join(dataDir, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
export const db = new Database(path.join(dataDir, 'coursevault.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 10000');
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('Student','Staff','Admin')),
 department_id INTEGER, semester INTEGER, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(department_id) REFERENCES departments(id)
);
CREATE TABLE IF NOT EXISTS departments(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS courses(id INTEGER PRIMARY KEY, department_id INTEGER NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL,
 semester INTEGER NOT NULL DEFAULT 1, description TEXT DEFAULT '', active INTEGER NOT NULL DEFAULT 1,
 UNIQUE(department_id,code), FOREIGN KEY(department_id) REFERENCES departments(id));
CREATE TABLE IF NOT EXISTS resources (
 id INTEGER PRIMARY KEY, title TEXT NOT NULL, subject TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '',
 unit TEXT NOT NULL DEFAULT '', department_id INTEGER NOT NULL, course_id INTEGER NOT NULL, semester INTEGER NOT NULL,
 type TEXT NOT NULL, file_path TEXT, original_name TEXT, external_url TEXT, mime_type TEXT, file_hash TEXT,
 uploader_id INTEGER NOT NULL, visibility TEXT NOT NULL DEFAULT 'department', active INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(department_id) REFERENCES departments(id), FOREIGN KEY(course_id) REFERENCES courses(id), FOREIGN KEY(uploader_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS ratings(id INTEGER PRIMARY KEY, resource_id INTEGER NOT NULL, student_id INTEGER NOT NULL,
 value INTEGER NOT NULL CHECK(value BETWEEN 1 AND 5), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(resource_id,student_id), FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE CASCADE,
 FOREIGN KEY(student_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, resource_id INTEGER NOT NULL, student_id INTEGER NOT NULL,
 staff_id INTEGER NOT NULL, sender_id INTEGER NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'sent' CHECK(status IN ('sent','delivered','read')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE CASCADE,
 FOREIGN KEY(student_id) REFERENCES users(id), FOREIGN KEY(staff_id) REFERENCES users(id), FOREIGN KEY(sender_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, type TEXT NOT NULL, title TEXT NOT NULL,
 body TEXT NOT NULL DEFAULT '', resource_id INTEGER, message_id INTEGER, read_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE SET NULL,
 FOREIGN KEY(message_id) REFERENCES messages(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS notification_preferences(user_id INTEGER PRIMARY KEY, messages INTEGER NOT NULL DEFAULT 1,
 resource_updates INTEGER NOT NULL DEFAULT 1, ratings INTEGER NOT NULL DEFAULT 1,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, resource_id INTEGER NOT NULL, reporter_id INTEGER NOT NULL,
 reason TEXT NOT NULL, details TEXT DEFAULT '', status TEXT NOT NULL DEFAULT 'open', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE CASCADE, FOREIGN KEY(reporter_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS resource_versions(id INTEGER PRIMARY KEY, resource_id INTEGER NOT NULL, version INTEGER NOT NULL,
 title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '', file_path TEXT, original_name TEXT,
 file_hash TEXT, editor_id INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(resource_id,version), FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE CASCADE, FOREIGN KEY(editor_id) REFERENCES users(id));
CREATE TABLE IF NOT EXISTS search_history(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, query TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS saved_resources(user_id INTEGER NOT NULL,resource_id INTEGER NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(user_id,resource_id),FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(resource_id) REFERENCES resources(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS reset_tokens(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, token_hash TEXT NOT NULL,
 expires_at TEXT NOT NULL, used_at TEXT, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY, actor_id INTEGER, action TEXT NOT NULL, entity_type TEXT NOT NULL,
 entity_id INTEGER, details TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(actor_id) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS activity_logs(id INTEGER PRIMARY KEY, level TEXT NOT NULL, event TEXT NOT NULL, details TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_courses_department ON courses(department_id,semester);
CREATE INDEX IF NOT EXISTS idx_resources_course ON resources(course_id,semester,unit);
CREATE INDEX IF NOT EXISTS idx_resources_uploader ON resources(uploader_id);
CREATE INDEX IF NOT EXISTS idx_resources_recent ON resources(active,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ratings_resource ON ratings(resource_id);
CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(resource_id,student_id,created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id,read_at,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status,created_at);
CREATE INDEX IF NOT EXISTS idx_history_user ON search_history(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_date ON audit_logs(created_at DESC);
`);
try{db.exec('ALTER TABLE users ADD COLUMN active INTEGER NOT NULL DEFAULT 1');}catch(error){if(!/duplicate column/i.test(error.message))throw error;}

function ensureSeed() {
  const insertDept = db.prepare('INSERT OR IGNORE INTO departments(name,code) VALUES (?,?)');
  for (const d of [['Computer Science','CSE'],['Electronics','ECE'],['Electrical Engineering','EEE'],['Mechanical Engineering','ME']]) insertDept.run(...d);
  const dept = db.prepare('SELECT id FROM departments WHERE code=?');
  const insertCourse = db.prepare('INSERT OR IGNORE INTO courses(department_id,name,code,semester,description) VALUES (?,?,?,?,?)');
  const cse = dept.get('CSE').id, ece = dept.get('ECE').id;
  for (const c of [
    [cse,'Operating Systems','CS301',5,'Processes, memory, synchronization and file systems'],
    [cse,'Design & Analysis of Algorithms','CS302',5,'Algorithm design and complexity'],
    [cse,'Discrete Mathematics','CS303',5,'Logic, sets, relations and graphs'],
    [cse,'Database Management Systems','CS304',5,'Relational databases, SQL and transactions'],
    [cse,'Computer Networks','CS305',5,'Network protocols and architecture'],
    [cse,'Data Structures & Algorithms','CS201',3,'Core data structures and graph algorithms'],
    [ece,'Digital Systems','EC301',5,'Digital logic and computer organization']
  ]) insertCourse.run(...c);
  if (!db.prepare('SELECT COUNT(*) n FROM users').get().n) {
    const hash = bcrypt.hashSync(process.env.COURSEVAULT_DEMO_PASSWORD || 'CourseVault@123', 12);
    const ins = db.prepare('INSERT INTO users(name,email,password_hash,role,department_id,semester) VALUES (?,?,?,?,?,?)');
    const admin = ins.run('Admin','admin@kletech.ac.in',hash,'Admin',null,null).lastInsertRowid;
    const course = name => db.prepare('SELECT id FROM courses WHERE name=?').get(name).id;
    const insert = db.prepare(`INSERT INTO resources(title,subject,description,content,unit,department_id,course_id,semester,type,external_url,uploader_id)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
    const samples = [
      ['Operating Systems — Process Synchronization','Operating Systems','Semaphores, mutexes, and classic synchronization problems.','process synchronization semaphores mutex critical section deadlock','Unit 3 · Processes & Threads','Notes',null],
      ['Dynamic Programming: Patterns & Practice','Design & Analysis of Algorithms','A worked introduction to dynamic programming.','algorithms dynamic programming optimization memoization','Unit 4 · Dynamic Programming','Video','https://www.youtube.com/'],
      ['Boolean Algebra — Previous Year Questions','Discrete Mathematics','Past questions on Boolean logic and set operations.','boolean logic sets algebra propositions','Unit 2 · Boolean Logic','Question paper',null],
      ['Database Normalization & SQL Queries','Database Management Systems','Normalization examples and practice SQL.','sql normalization database relational schema','Unit 3 · Relational Design','Notes',null],
      ['Computer Networks — Routing & Switching','Computer Networks','Network-layer routing and switching slides.','routing network tcp ip switching','Unit 5 · Network Layer','Slides',null],
      ['Graph Algorithms: BFS, DFS & Shortest Paths','Data Structures & Algorithms','Lab exercises for common graph traversals.','graphs bfs dfs shortest path','Unit 2 · Graphs','Lab material',null]
    ];
    for (const s of samples) {
      const co = course(s[1]);
      insert.run(s[0],s[1],s[2],s[3],s[4],cse,co,db.prepare('SELECT semester FROM courses WHERE id=?').get(co).semester,s[5],s[6],admin);
    }
    db.prepare('INSERT OR IGNORE INTO notification_preferences(user_id,messages,resource_updates,ratings) VALUES (?,?,?,?)').run(admin,1,1,1);
  }
}
ensureSeed();
db.prepare("UPDATE resources SET visibility='public' WHERE visibility='department'").run();
db.prepare(`UPDATE notification_preferences SET ratings=1 WHERE ratings=0 AND user_id IN (SELECT id FROM users WHERE role IN ('Staff','Admin'))`).run();
db.prepare(`DELETE FROM search_history WHERE created_at < datetime('now','-180 days')`).run();
db.prepare(`DELETE FROM activity_logs WHERE created_at < datetime('now','-365 days')`).run();
db.prepare(`DELETE FROM audit_logs WHERE created_at < datetime('now','-3 years')`).run();
db.prepare(`DELETE FROM notifications WHERE created_at < datetime('now','-365 days') AND read_at IS NOT NULL`).run();
db.prepare(`DELETE FROM reset_tokens WHERE expires_at < datetime('now','-7 days') OR used_at IS NOT NULL`).run();

export function logActivity(level,event,details='') {
  db.prepare('INSERT INTO activity_logs(level,event,details) VALUES (?,?,?)').run(level,event,String(details).slice(0,500));
}
export function audit(actor,action,type,id,details='') {
  db.prepare('INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)').run(actor||null,action,type,id||null,String(details).slice(0,500));
}
export function getIndexDocuments() {
  return db.prepare(`SELECT id,title,subject,description,content,unit,type,course_id,department_id,semester,active,file_path,original_name,mime_type
    FROM resources WHERE active=1`).all();
}

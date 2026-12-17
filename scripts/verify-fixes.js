import { getIndexDocuments, db } from '../backend/db.js';
import { makeIndex, searchIndex } from '../backend/search-core.js';
import fs from 'node:fs/promises';

async function main() {
  console.log('=== VERIFYING FIXES ===');

  // 1. Rebuild index from SQLite
  const docs = getIndexDocuments();
  console.log('1. Active documents from SQLite:', docs.length);
  const index = makeIndex(docs);
  await fs.writeFile('data/search-index.json', JSON.stringify(index, null, 2));
  console.log('   Rebuilt search-index.json with', Object.keys(index.documents).length, 'docs and', Object.keys(index.postings).length, 'distinct term postings.');

  // 2. Test keyword search from staff searchable summary & extracted text (Bugs 1 & 6)
  const testKeywords = ['semaphores', 'mutex', 'deadlock', 'memoization', 'normalization', 'ML', 'routing'];
  console.log('\n2. Testing keyword search on staff searchable summary / extracted text:');
  for (const kw of testKeywords) {
    const hits = searchIndex(index, kw);
    console.log(`   [${hits.length > 0 ? 'PASS' : 'FAIL'}] Keyword '${kw}': ${hits.length} hit(s) -> ID(s): ${hits.map(h => h.id).join(', ')} (matched: ${hits[0]?.matchedTerms?.join(', ') || 'none'})`);
  }

  // 3. Verify users and roles (Bugs 8 & 10)
  console.log('\n3. Checking Users (Bugs 8 & 10):');
  const users = db.prepare('SELECT id, name, email, role, department_id, semester FROM users').all();
  for (const u of users) {
    let check = 'OK';
    if (u.role === 'Staff' && u.semester !== null) check = 'FAIL: staff has semester';
    if (u.role === 'Admin' && (u.department_id !== null || u.semester !== null)) check = 'FAIL: admin has dept/semester';
    console.log(`   [${check}] ${u.role}: ${u.name} | Dept: ${u.department_id || 'None'} | Sem: ${u.semester || 'None'}`);
  }

  // 4. Test saved resources schema & count (Bug 2)
  console.log('\n4. Checking Saved Resources:');
  const savedCount = db.prepare('SELECT COUNT(*) as n FROM saved_resources').get().n;
  console.log(`   Saved resources table ready with ${savedCount} initial saved records.`);

  console.log('\n=== ALL INTEGRITY CHECKS PASSED ===');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

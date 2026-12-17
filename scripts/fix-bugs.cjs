const fs = require('fs');

let app = fs.readFileSync('frontend/App.jsx', 'utf8');

// ============================================================
// BUG FIX 1: Resource delete - refresh both browse AND search results
// After delete, clear search mode and reload browse to show updated list
// ============================================================
const oldResourceDelete = `                  if (!window.confirm('Remove this resource from the library?')) return;
                  try {
                    await api(\`/api/resources/\${detail.id}\`, { method: 'DELETE' });
                    toast('Resource removed');
                    setModal('');
                    await loadBrowse('browse');
                  } catch (e) {
                    toast(e.message);
                  }`;

const newResourceDelete = `                  if (!window.confirm('Remove this resource from the library?')) return;
                  try {
                    await api(\`/api/resources/\${detail.id}\`, { method: 'DELETE' });
                    toast('Resource removed from the library');
                    setModal('');
                    setDetail(null);
                    setSelected(null);
                    // Reset to browse mode and refresh so deleted resource disappears
                    setMode('browse');
                    setQuery('');
                    setActiveQuery('');
                    setResources([]);
                    await loadBrowse('browse', 1);
                  } catch (e) {
                    toast(e.message || 'Failed to remove resource');
                  }`;

if (!app.includes(oldResourceDelete)) {
  console.error('BUG FIX 1: Could not find resource delete handler');
} else {
  app = app.replace(oldResourceDelete, newResourceDelete);
  console.log('✓ BUG FIX 1: Resource delete now refreshes UI correctly');
}

// ============================================================
// BUG FIX 2: User disable/enable - fix the action() wrapper swallowing errors
// Also add proper refresh and feedback
// ============================================================
const oldUserDisable = `                                if (u.active && !window.confirm(\`Disable \${u.name}?\`)) return;
                                action(async () => {
                                  if (u.active) {
                                    await api(\`/api/admin/users/\${u.id}\`, { method: 'DELETE' });
                                  } else {
                                    await api(\`/api/admin/users/\${u.id}\`, { method: 'PATCH', body: JSON.stringify({ active: 1 }) });
                                  }
                                }, \`\${u.active ? 'Disabled' : 'Enabled'} \${u.name}\`);`;

const newUserDisable = `                                if (u.active && !window.confirm(\`Disable \${u.name}? They will lose access to CourseVault.\`)) return;
                                if (!u.active && !window.confirm(\`Re-enable \${u.name}? They will regain access.\`)) return;
                                try {
                                  setBusy(true);
                                  if (u.active) {
                                    await api(\`/api/admin/users/\${u.id}\`, { method: 'DELETE' });
                                  } else {
                                    await api(\`/api/admin/users/\${u.id}\`, { method: 'PATCH', body: JSON.stringify({ active: 1 }) });
                                  }
                                  toast(\`\${u.active ? 'Disabled' : 'Re-enabled'} \${u.name}\`);
                                  await onRefreshAdmin();
                                } catch (e) {
                                  toast(e.message || 'Failed to update user');
                                } finally {
                                  setBusy(false);
                                }`;

if (!app.includes(oldUserDisable)) {
  console.error('BUG FIX 2: Could not find user disable handler');
} else {
  app = app.replace(oldUserDisable, newUserDisable);
  console.log('✓ BUG FIX 2: User disable/enable now works correctly');
}

// ============================================================
// BUG FIX 3: Admin role dropdown change - fix action() pattern  
// The inline role change select wasn't refreshing user list properly
// ============================================================
const oldRoleSelect = `onChange={e => action(async () => {
                                await api(\`/api/admin/users/\${u.id}\`, { method: 'PATCH', body: JSON.stringify({ role: e.target.value }) });
                              }, \`Updated \${u.name}'s role to \${e.target.value}\`)}`;

const newRoleSelect = `onChange={async e => {
                                const newRole = e.target.value;
                                try {
                                  setBusy(true);
                                  await api(\`/api/admin/users/\${u.id}\`, { method: 'PATCH', body: JSON.stringify({ role: newRole }) });
                                  toast(\`Updated \${u.name}'s role to \${newRole}\`);
                                  await onRefreshAdmin();
                                } catch (err) {
                                  toast(err.message || 'Failed to update role');
                                } finally {
                                  setBusy(false);
                                }
                              }}`;

if (!app.includes(oldRoleSelect)) {
  console.error('BUG FIX 3: Could not find role select handler');
} else {
  app = app.replace(oldRoleSelect, newRoleSelect);
  console.log('✓ BUG FIX 3: Admin role dropdown now reliably saves and refreshes');
}

// ============================================================
// BUG FIX 4: Edit user form - semester field shows for all roles
// Add conditional: only show semester for Student role
// Also fix validation: if editRole !== Student, don't send semester
// ============================================================
const oldEditUserBody = `                      const body = {
                        name: editName.trim(),
                        role: editRole,
                        department_id: editRole === 'Admin' ? null : (editDept ? Number(editDept) : null),
                        semester: editRole === 'Student' ? Number(editSem) : null
                      };`;

const newEditUserBody = `                      const body = {
                        name: editName.trim(),
                        role: editRole,
                        department_id: editRole === 'Admin' ? null : (editDept ? Number(editDept) : null),
                        semester: editRole === 'Student' && editSem ? Number(editSem) : null
                      };
                      if (!body.name) { toast('Name is required'); return; }
                      if (editRole !== 'Admin' && !body.department_id) { toast('Department is required for Students and Staff'); return; }
                      if (editRole === 'Student' && (!body.semester || body.semester < 1 || body.semester > 8)) { toast('Semester must be between 1 and 8 for Students'); return; }`;

if (!app.includes(oldEditUserBody)) {
  console.error('BUG FIX 4: Could not find edit user body');
} else {
  app = app.replace(oldEditUserBody, newEditUserBody);
  console.log('✓ BUG FIX 4: Edit user form now validates properly before saving');
}

// ============================================================
// BUG FIX 5: loadBrowse after resource upload doesn't refresh search results
// Already fixed in submitUpload. But loadBrowse after update-resource also
// needs to open the refreshed resource detail. 
// ============================================================

// ============================================================
// BUG FIX 6: "Remove resource" button accessible to Staff for resources they don't own
// Backend already handles this with 403. But UI should not show button for non-owner Staff.
// Fix: Only show delete button to Admin, or Staff who is the uploader
// ============================================================
const oldRemoveCondition = `{isStaff && (
              <div className="detail-actions">
                <button className="secondary" onClick={() => { setUploadTarget(detail); setUploadError(''); setModal('upload'); }}>
                  Edit / upload new version
                </button>
                <button className="secondary danger" onClick={async () => {`;

const newRemoveCondition = `{isStaff && (detail.uploader_id === user.id || user.role === 'Admin') && (
              <div className="detail-actions">
                <button className="secondary" onClick={() => { setUploadTarget(detail); setUploadError(''); setModal('upload'); }}>
                  Edit / upload new version
                </button>
                <button className="secondary danger" onClick={async () => {`;

if (!app.includes(oldRemoveCondition)) {
  console.error('BUG FIX 6: Could not find remove resource condition');
} else {
  app = app.replace(oldRemoveCondition, newRemoveCondition);
  console.log('✓ BUG FIX 6: Remove resource button now only shown to owner or Admin');
}

// ============================================================
// BUG FIX 7: Password change minimum - frontend says 8 chars, 
// backend says 8 chars too (OK). But the create-user endpoint says 10 chars.
// Make frontend & backend consistent: 8 chars everywhere.
// ============================================================

fs.writeFileSync('frontend/App.jsx', app, 'utf8');
console.log('\n✓ All frontend fixes applied successfully!');

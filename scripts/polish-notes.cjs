const fs = require('fs');

// 1. Append css rules
const cssRule = `
/* Inline code & dividers for Study Notes */
.notes-inline-code {
  background: rgba(163, 72, 40, 0.08);
  color: #873c17;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.88em;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid rgba(163, 72, 40, 0.15);
}

.notes-hr {
  border: none;
  border-top: 1px dashed #dcd5c5;
  margin: 1.25rem 0;
}
`;

const cssPath = 'frontend/extended.css';
let css = fs.readFileSync(cssPath, 'utf8');
if (!css.includes('.notes-inline-code')) {
  css += cssRule;
  fs.writeFileSync(cssPath, css, 'utf8');
  console.log('Appended notes-inline-code to extended.css');
}

// 2. Update frontend/App.jsx
let app = fs.readFileSync('frontend/App.jsx', 'utf8');

const oldMarkdownNotesStart = '// Structured In-Browser Markdown Notes & Study Material Canvas';
const oldMarkdownNotesEnd = '// Resource Card component with Save / Unsave toggle (Bug 2)';

const startIdx = app.indexOf(oldMarkdownNotesStart);
const endIdx = app.indexOf(oldMarkdownNotesEnd);

if (startIdx === -1 || endIdx === -1) {
  console.error('Could not find MarkdownNotes boundaries in App.jsx', { startIdx, endIdx });
  process.exit(1);
}

const newMarkdownNotes = [
  '// Structured In-Browser Markdown Notes & Study Material Canvas',
  'function decodeHtmlEntities(str) {',
  '  if (!str) return \'\';',
  '  return str',
  '    .replace(/&lt;/g, \'<\')',
  '    .replace(/&gt;/g, \'>\')',
  '    .replace(/&amp;/g, \'&\')',
  '    .replace(/&quot;/g, \'"\')',
  '    .replace(/&#39;/g, "\'");',
  '}',
  '',
  'function InlineFormatted({ text, query = \'\' }) {',
  '  if (!text) return null;',
  '  const decoded = decodeHtmlEntities(text);',
  '  const parts = decoded.split(/(\\*\\*.*?\\*\\*|`.*?`)/g);',
  '  return (',
  '    <>',
  '      {parts.map((p, idx) => {',
  '        if (p.startsWith(\'**\') && p.endsWith(\'**\') && p.length >= 4) {',
  '          return <strong key={idx}><Marked text={p.slice(2, -2)} query={query} /></strong>;',
  '        }',
  '        if (p.startsWith(\'`\') && p.endsWith(\'`\') && p.length >= 2) {',
  '          return <code key={idx} className="notes-inline-code"><Marked text={p.slice(1, -1)} query={query} /></code>;',
  '        }',
  '        return <Marked key={idx} text={p} query={query} />;',
  '      })}',
  '    </>',
  '  );',
  '}',
  '',
  'function MarkdownNotes({ text, query = \'\' }) {',
  '  if (!text) return <p className="hint">No notes available.</p>;',
  '',
  '  const blocks = useMemo(() => {',
  '    const lines = text.split(\'\\n\');',
  '    const result = [];',
  '    let inCode = false;',
  '    let codeLang = \'\';',
  '    let codeBuffer = [];',
  '    let inTable = false;',
  '    let tableRows = [];',
  '',
  '    const flushTable = () => {',
  '      if (tableRows.length > 0) {',
  '        result.push({ type: \'table\', rows: tableRows });',
  '        tableRows = [];',
  '        inTable = false;',
  '      }',
  '    };',
  '',
  '    const flushCode = () => {',
  '      if (codeBuffer.length > 0) {',
  '        let rawCode = codeBuffer.join(\'\\n\');',
  '        if (codeLang && rawCode.startsWith(codeLang + \'\\n\')) {',
  '          rawCode = rawCode.slice(codeLang.length + 1);',
  '        }',
  '        result.push({ type: \'code\', lang: codeLang, code: decodeHtmlEntities(rawCode) });',
  '        codeBuffer = [];',
  '        inCode = false;',
  '        codeLang = \'\';',
  '      }',
  '    };',
  '',
  '    for (let i = 0; i < lines.length; i++) {',
  '      const line = lines[i];',
  '      const trimmed = line.trim();',
  '',
  '      if (trimmed.startsWith(\'```\')) {',
  '        if (inCode) {',
  '          flushCode();',
  '        } else {',
  '          flushTable();',
  '          inCode = true;',
  '          codeLang = trimmed.replace(\'```\', \'\').trim();',
  '          codeBuffer = [];',
  '        }',
  '        continue;',
  '      }',
  '',
  '      if (inCode) {',
  '        codeBuffer.push(line);',
  '        continue;',
  '      }',
  '',
  '      if (trimmed.startsWith(\'|\') && trimmed.endsWith(\'|\')) {',
  '        if (trimmed.includes(\'---\')) continue;',
  '        const cells = trimmed.split(\'|\').slice(1, -1).map(c => c.trim());',
  '        tableRows.push(cells);',
  '        inTable = true;',
  '        continue;',
  '      } else {',
  '        flushTable();',
  '      }',
  '',
  '      if (!trimmed) continue;',
  '',
  '      if (trimmed === \'---\' || trimmed === \'***\' || trimmed === \'___\') {',
  '        result.push({ type: \'hr\' });',
  '      } else if (trimmed.startsWith(\'# \')) {',
  '        result.push({ type: \'h1\', text: trimmed.slice(2).trim() });',
  '      } else if (trimmed.startsWith(\'## \')) {',
  '        result.push({ type: \'h2\', text: trimmed.slice(3).trim() });',
  '      } else if (trimmed.startsWith(\'### \')) {',
  '        result.push({ type: \'h3\', text: trimmed.slice(4).trim() });',
  '      } else if (trimmed.startsWith(\'• \') || trimmed.startsWith(\'- \') || /^\\d+\\.\\s/.test(trimmed)) {',
  '        result.push({ type: \'bullet\', text: trimmed.replace(/^[•\\-]\\s*/, \'\') });',
  '      } else if (trimmed.startsWith(\'> \')) {',
  '        result.push({ type: \'quote\', text: trimmed.slice(2).trim() });',
  '      } else {',
  '        result.push({ type: \'p\', text: trimmed });',
  '      }',
  '    }',
  '    flushTable();',
  '    flushCode();',
  '    return result;',
  '  }, [text]);',
  '',
  '  return (',
  '    <div className="markdown-notes-canvas">',
  '      {blocks.map((b, idx) => {',
  '        if (b.type === \'hr\') return <hr key={idx} className="notes-hr" />;',
  '        if (b.type === \'h1\') return <h1 key={idx} className="notes-h1"><InlineFormatted text={b.text} query={query} /></h1>;',
  '        if (b.type === \'h2\') return <h2 key={idx} className="notes-h2"><InlineFormatted text={b.text} query={query} /></h2>;',
  '        if (b.type === \'h3\') return <h3 key={idx} className="notes-h3"><InlineFormatted text={b.text} query={query} /></h3>;',
  '        if (b.type === \'p\') return <p key={idx} className="notes-p"><InlineFormatted text={b.text} query={query} /></p>;',
  '        if (b.type === \'bullet\') return (',
  '          <div key={idx} className="notes-bullet-row">',
  '            <span className="notes-bullet-icon">•</span>',
  '            <span><InlineFormatted text={b.text} query={query} /></span>',
  '          </div>',
  '        );',
  '        if (b.type === \'quote\') return (',
  '          <blockquote key={idx} className="notes-quote">',
  '            <InlineFormatted text={b.text} query={query} />',
  '          </blockquote>',
  '        );',
  '        if (b.type === \'code\') return (',
  '          <pre key={idx} className="notes-code-block">',
  '            {b.lang && <div className="code-lang-tag">{b.lang}</div>}',
  '            <code>{b.code}</code>',
  '          </pre>',
  '        );',
  '        if (b.type === \'table\') {',
  '          const header = b.rows[0];',
  '          const dataRows = b.rows.slice(1);',
  '          return (',
  '            <div key={idx} className="notes-table-wrap">',
  '              <table className="notes-table">',
  '                {header && (',
  '                  <thead>',
  '                    <tr>',
  '                      {header.map((cell, cidx) => <th key={cidx}><InlineFormatted text={cell} query={query} /></th>)}',
  '                    </tr>',
  '                  </thead>',
  '                )}',
  '                <tbody>',
  '                  {dataRows.map((row, ridx) => (',
  '                    <tr key={ridx}>',
  '                      {row.map((cell, cidx) => <td key={cidx}><InlineFormatted text={cell} query={query} /></td>)}',
  '                    </tr>',
  '                  ))}',
  '                </tbody>',
  '              </table>',
  '            </div>',
  '          );',
  '        }',
  '        return null;',
  '      })}',
  '    </div>',
  '  );',
  '}',
  '',
  ''
].join('\n');

app = app.slice(0, startIdx) + newMarkdownNotes + app.slice(endIdx);
fs.writeFileSync('frontend/App.jsx', app, 'utf8');
console.log('Successfully updated MarkdownNotes in App.jsx!');

const fs = require('fs');

let code = fs.readFileSync('frontend/App.jsx', 'utf8');

// 1. Add viewerTab state
const stateTarget = `const [fullscreenReader, setFullscreenReader] = useState(false);`;
const stateReplace = `const [fullscreenReader, setFullscreenReader] = useState(false);\n  const [viewerTab, setViewerTab] = useState('notes');`;
if (!code.includes(stateTarget)) {
  console.error('Failed to find stateTarget');
  process.exit(1);
}
code = code.replace(stateTarget, stateReplace);

// 2. Update openResource
const openResourceTarget = `  const openResource = async (r) => {
    setSelected(r);
    setDetail(r);
    setShowPdfEmbed(false);
    setModal('resource');
    setMessages([]);
    setStaffThreads([]);
    try {
      const d = await api(\`/api/resources/\${r.id}\`);
      setDetail(d.resource);
      setVersions(d.versions || []);
    } catch (e) {
      toast(e.message);
    }
  };`;

const openResourceReplace = `  const openResource = async (r) => {
    setSelected(r);
    setDetail(r);
    const isSlides = r.type === 'Slides' || (r.content && r.content.includes('=== SLIDE')) || r.original_name?.toLowerCase().endsWith('.pptx');
    const isPdf = r.original_name?.toLowerCase().endsWith('.pdf') || r.mime_type === 'application/pdf';
    const isVid = r.type === 'Video' || !!r.external_url;
    setViewerTab(isSlides ? 'slides' : isPdf ? 'pdf' : isVid ? 'video' : 'notes');
    setShowPdfEmbed(false);
    setModal('resource');
    setMessages([]);
    setStaffThreads([]);
    try {
      const d = await api(\`/api/resources/\${r.id}\`);
      setDetail(d.resource);
      setVersions(d.versions || []);
      const res = d.resource;
      const fullIsSlides = res.type === 'Slides' || (res.content && res.content.includes('=== SLIDE')) || res.original_name?.toLowerCase().endsWith('.pptx');
      const fullIsPdf = res.original_name?.toLowerCase().endsWith('.pdf') || res.mime_type === 'application/pdf';
      const fullIsVid = res.type === 'Video' || !!res.external_url;
      setViewerTab(fullIsSlides ? 'slides' : fullIsPdf ? 'pdf' : fullIsVid ? 'video' : 'notes');
    } catch (e) {
      toast(e.message);
    }
  };`;

if (!code.includes(openResourceTarget)) {
  console.error('Failed to find openResourceTarget');
  process.exit(1);
}
code = code.replace(openResourceTarget, openResourceReplace);

// 3. Update handleNotificationClick
const notifTarget = `      setSelected(d.resource);
      setDetail(d.resource);
      setVersions(d.versions || []);`;

const notifReplace = `      setSelected(d.resource);
      setDetail(d.resource);
      setVersions(d.versions || []);
      const notifIsSlides = d.resource.type === 'Slides' || (d.resource.content && d.resource.content.includes('=== SLIDE')) || d.resource.original_name?.toLowerCase().endsWith('.pptx');
      const notifIsPdf = d.resource.original_name?.toLowerCase().endsWith('.pdf') || d.resource.mime_type === 'application/pdf';
      const notifIsVid = d.resource.type === 'Video' || !!d.resource.external_url;
      setViewerTab(notifIsSlides ? 'slides' : notifIsPdf ? 'pdf' : notifIsVid ? 'video' : 'notes');`;

if (!code.includes(notifTarget)) {
  console.error('Failed to find notifTarget');
  process.exit(1);
}
code = code.replace(notifTarget, notifReplace);

// 4. Update modal resource body (tabs + conditional views)
const modalBodyTargetStart = `{/* 1. Video Lecture Preview */}`;
const modalBodyTargetEnd = `{/* Bug 2 Fix: Student can toggle Save/Unsave directly from Detail view */}`;

const startIdx = code.indexOf(modalBodyTargetStart);
const endIdx = code.indexOf(modalBodyTargetEnd);
if (startIdx === -1 || endIdx === -1) {
  console.error('Failed to find modalBody boundaries', { startIdx, endIdx });
  process.exit(1);
}

const modalBodyReplace = `{/* Multi-Format In-Browser Viewer Mode Tabs */}
            {(() => {
              const hasSlides = detail.type === 'Slides' || (detail.content && detail.content.includes('=== SLIDE')) || detail.original_name?.toLowerCase().endsWith('.pptx');
              const hasPdf = (detail.original_name?.toLowerCase().endsWith('.pdf') || detail.mime_type === 'application/pdf') && detail.file_path && detail.file_available;
              const hasNotes = !!detail.content || !!detail.description;
              const hasVid = detail.type === 'Video' || !!detail.external_url;

              return (
                <div className="viewer-mode-tabs">
                  {hasSlides && (
                    <button
                      type="button"
                      className={\`viewer-tab-btn \${viewerTab === 'slides' ? 'active' : ''}\`}
                      onClick={() => setViewerTab('slides')}
                    >
                      <Presentation size={15} /> <span>Slide Deck</span>
                    </button>
                  )}
                  {hasPdf && (
                    <button
                      type="button"
                      className={\`viewer-tab-btn \${viewerTab === 'pdf' ? 'active' : ''}\`}
                      onClick={() => setViewerTab('pdf')}
                    >
                      <FileText size={15} /> <span>PDF Document</span>
                    </button>
                  )}
                  {hasNotes && (
                    <button
                      type="button"
                      className={\`viewer-tab-btn \${viewerTab === 'notes' ? 'active' : ''}\`}
                      onClick={() => setViewerTab('notes')}
                    >
                      <BookOpen size={15} /> <span>Study Notes</span>
                    </button>
                  )}
                  {hasVid && (
                    <button
                      type="button"
                      className={\`viewer-tab-btn \${viewerTab === 'video' ? 'active' : ''}\`}
                      onClick={() => setViewerTab('video')}
                    >
                      <Play size={15} /> <span>Video Lecture</span>
                    </button>
                  )}
                </div>
              );
            })()}

            {/* In-Browser Multi-Format Viewer Content */}
            {viewerTab === 'slides' && (
              <div className="browser-slides-viewer">
                <InteractiveSlideDeck
                  content={detail.content || detail.description}
                  title={detail.title}
                  subject={detail.subject || detail.course}
                />
              </div>
            )}

            {viewerTab === 'pdf' && (detail.original_name?.toLowerCase().endsWith('.pdf') || detail.mime_type === 'application/pdf') && detail.file_path && detail.file_available && (
              <div className="browser-pdf-viewer">
                <div className="viewer-toolbar">
                  <span><FileText size={15} /> <b>PDF Document: {detail.original_name || 'Document'}</b></span>
                  <div className="viewer-toolbar-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => window.open(\`/api/resources/\${detail.id}/file\`, '_blank')}
                      title="Open PDF in a separate browser tab"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <ExternalLink size={13} /> Open in Tab
                    </button>
                  </div>
                </div>
                <iframe
                  title={\`PDF Notes: \${detail.title}\`}
                  src={\`/api/resources/\${detail.id}/file\`}
                  className="browser-pdf-frame"
                />
              </div>
            )}

            {viewerTab === 'video' && detail.external_url && (
              <div className="preview">
                <iframe
                  title="Video lecture preview"
                  src={detail.external_url.includes('youtu.be')
                    ? \`https://www.youtube-nocookie.com/embed/\${detail.external_url.split('/').pop()}\`
                    : detail.external_url.replace('youtube.com/watch?v=', 'youtube-nocookie.com/embed/')}
                  allow="encrypted-media; picture-in-picture"
                />
              </div>
            )}

            {viewerTab === 'notes' && (
              <div className="browser-notes-reader">
                <div className="notes-reader-header">
                  <div className="notes-title-bar">
                    <BookOpen size={17} />
                    <h3>{detail.subject || detail.course} — {detail.unit || 'Lecture Notes'}</h3>
                  </div>
                  {detail.original_name && (
                    <span className="source-file-pill">
                      Source document: {detail.original_name}
                    </span>
                  )}
                </div>

                {detail.description && (
                  <div className="notes-overview">
                    <b>Summary & Overview:</b>
                    <p>{detail.description}</p>
                  </div>
                )}

                <div className="notes-body-paper">
                  <MarkdownNotes text={detail.content || detail.description || 'No notes text available for this resource.'} query={activeQuery} />
                </div>
              </div>
            )}

            `;

code = code.slice(0, startIdx) + modalBodyReplace + code.slice(endIdx);

// 5. Add InteractiveSlideDeck and MarkdownNotes above ResourceCard
const resourceCardTarget = '// Resource Card component with Save / Unsave toggle (Bug 2)';
const componentsCode = `// Interactive In-Browser Slide Deck Viewer
function InteractiveSlideDeck({ content, title, subject }) {
  const slides = useMemo(() => {
    if (!content) return [];
    if (content.includes('=== SLIDE')) {
      const rawSlides = content.split(/===\\s*SLIDE\\s*\\d+\\s*:\\s*/i);
      const parsed = [];
      for (const piece of rawSlides) {
        if (!piece.trim() || piece.startsWith('#')) continue;
        const endTitle = piece.indexOf('===');
        if (endTitle !== -1) {
          const slideTitle = piece.slice(0, endTitle).trim();
          const slideBody = piece.slice(endTitle + 3).trim();
          parsed.push({ title: slideTitle, body: slideBody });
        } else {
          parsed.push({ title: 'Slide', body: piece.trim() });
        }
      }
      if (parsed.length > 0) return parsed;
    }
    if (content.includes('## ')) {
      const parts = content.split(/^##\\s+/m);
      const parsed = [];
      for (const p of parts) {
        if (!p.trim()) continue;
        const lines = p.split('\\n');
        const slideTitle = lines[0].trim();
        const slideBody = lines.slice(1).join('\\n').trim();
        if (slideTitle) parsed.push({ title: slideTitle, body: slideBody });
      }
      if (parsed.length > 0) return parsed;
    }
    const paragraphs = content.split(/\\n\\n+/).filter(Boolean);
    return paragraphs.map((p, idx) => ({
      title: \`Slide \${idx + 1}\`,
      body: p
    }));
  }, [content]);

  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    setCurrentSlide(0);
  }, [content]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setCurrentSlide(s => Math.min(slides.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setCurrentSlide(s => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length]);

  if (!slides.length) {
    return <div className="slide-deck-empty">No presentation slides available.</div>;
  }

  const cur = slides[currentSlide] || slides[0];

  return (
    <div className="slide-deck-container">
      <div className="slide-viewport">
        <div className="slide-card">
          <div className="slide-top-meta">
            <span className="slide-subject-chip">{subject || 'Presentation Slide'}</span>
            <span className="slide-counter">Slide {currentSlide + 1} of {slides.length}</span>
          </div>

          <h3 className="slide-heading">{cur.title}</h3>

          <div className="slide-body-bullets">
            {cur.body.split('\\n').map((line, idx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;
              if (trimmed.startsWith('•') || trimmed.startsWith('-') || /^\\d+\\./.test(trimmed)) {
                return (
                  <div key={idx} className="slide-bullet">
                    <span className="bullet-dot">•</span>
                    <span>{trimmed.replace(/^[•\\-]\\s*/, '')}</span>
                  </div>
                );
              }
              if (trimmed.startsWith('\`\`\`')) return null;
              return (
                <p key={idx} className="slide-para">
                  {trimmed}
                </p>
              );
            })}
          </div>
        </div>
      </div>

      <div className="slide-controls">
        <button
          type="button"
          className="slide-nav-btn"
          disabled={currentSlide === 0}
          onClick={() => setCurrentSlide(s => Math.max(0, s - 1))}
          title="Previous slide (Left Arrow)"
        >
          <ChevronLeft size={16} /> Prev Slide
        </button>

        <div className="slide-dots">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={\`slide-dot \${idx === currentSlide ? 'active' : ''}\`}
              onClick={() => setCurrentSlide(idx)}
              title={\`Jump to slide \${idx + 1}\`}
              aria-label={\`Jump to slide \${idx + 1}\`}
            />
          ))}
        </div>

        <button
          type="button"
          className="slide-nav-btn primary"
          disabled={currentSlide === slides.length - 1}
          onClick={() => setCurrentSlide(s => Math.min(slides.length - 1, s + 1))}
          title="Next slide (Right Arrow)"
        >
          Next Slide <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// Structured In-Browser Markdown Notes & Study Material Canvas
function MarkdownNotes({ text, query = '' }) {
  if (!text) return <p className="hint">No notes available.</p>;

  const blocks = useMemo(() => {
    const lines = text.split('\\n');
    const result = [];
    let inCode = false;
    let codeLang = '';
    let codeBuffer = [];
    let inTable = false;
    let tableRows = [];

    const flushTable = () => {
      if (tableRows.length > 0) {
        result.push({ type: 'table', rows: tableRows });
        tableRows = [];
        inTable = false;
      }
    };

    const flushCode = () => {
      if (codeBuffer.length > 0) {
        result.push({ type: 'code', lang: codeLang, code: codeBuffer.join('\\n') });
        codeBuffer = [];
        inCode = false;
        codeLang = '';
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed.startsWith('\`\`\`')) {
        if (inCode) {
          flushCode();
        } else {
          flushTable();
          inCode = true;
          codeLang = trimmed.replace('\`\`\`', '').trim();
          codeBuffer = [];
        }
        continue;
      }

      if (inCode) {
        codeBuffer.push(line);
        continue;
      }

      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        if (trimmed.includes('---')) continue;
        const cells = trimmed.split('|').slice(1, -1).map(c => c.trim());
        tableRows.push(cells);
        inTable = true;
        continue;
      } else {
        flushTable();
      }

      if (!trimmed) continue;

      if (trimmed.startsWith('# ')) {
        result.push({ type: 'h1', text: trimmed.slice(2).trim() });
      } else if (trimmed.startsWith('## ')) {
        result.push({ type: 'h2', text: trimmed.slice(3).trim() });
      } else if (trimmed.startsWith('### ')) {
        result.push({ type: 'h3', text: trimmed.slice(4).trim() });
      } else if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || /^\\d+\\.\\s/.test(trimmed)) {
        result.push({ type: 'bullet', text: trimmed.replace(/^[•\\-]\\s*/, '') });
      } else if (trimmed.startsWith('> ')) {
        result.push({ type: 'quote', text: trimmed.slice(2).trim() });
      } else {
        result.push({ type: 'p', text: trimmed });
      }
    }
    flushTable();
    flushCode();
    return result;
  }, [text]);

  return (
    <div className="markdown-notes-canvas">
      {blocks.map((b, idx) => {
        if (b.type === 'h1') return <h1 key={idx} className="notes-h1"><Marked text={b.text} query={query} /></h1>;
        if (b.type === 'h2') return <h2 key={idx} className="notes-h2"><Marked text={b.text} query={query} /></h2>;
        if (b.type === 'h3') return <h3 key={idx} className="notes-h3"><Marked text={b.text} query={query} /></h3>;
        if (b.type === 'p') return <p key={idx} className="notes-p"><Marked text={b.text} query={query} /></p>;
        if (b.type === 'bullet') return (
          <div key={idx} className="notes-bullet-row">
            <span className="notes-bullet-icon">•</span>
            <span><Marked text={b.text} query={query} /></span>
          </div>
        );
        if (b.type === 'quote') return (
          <blockquote key={idx} className="notes-quote">
            <Marked text={b.text} query={query} />
          </blockquote>
        );
        if (b.type === 'code') return (
          <pre key={idx} className="notes-code-block">
            {b.lang && <div className="code-lang-tag">{b.lang}</div>}
            <code>{b.code}</code>
          </pre>
        );
        if (b.type === 'table') {
          const header = b.rows[0];
          const dataRows = b.rows.slice(1);
          return (
            <div key={idx} className="notes-table-wrap">
              <table className="notes-table">
                {header && (
                  <thead>
                    <tr>
                      {header.map((cell, cidx) => <th key={cidx}><Marked text={cell} query={query} /></th>)}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {dataRows.map((row, ridx) => (
                    <tr key={ridx}>
                      {row.map((cell, cidx) => <td key={cidx}><Marked text={cell} query={query} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}\n\n` + resourceCardTarget;

if (!code.includes(resourceCardTarget)) {
  console.error('Failed to find resourceCardTarget');
  process.exit(1);
}
code = code.replace(resourceCardTarget, componentsCode);

fs.writeFileSync('frontend/App.jsx', code, 'utf8');
console.log('Successfully updated frontend/App.jsx!');

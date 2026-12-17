import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowUpRight, Bell, BookOpen, Bookmark, Check, ChevronDown, Clock3,
  Download, FileQuestion, FileText, FlaskConical, History,
  LayoutGrid, Library, LogOut, Menu, MessageCircle, MoreHorizontal,
  Play, RefreshCw, Search, Settings, ShieldAlert, SlidersHorizontal,
  Sparkles, Star, Upload, User, Users, X, Database, Shield, Lock, Trash2, Edit3, Archive, Eye, ExternalLink, Maximize2, Minimize2,
  Presentation, ChevronLeft, ChevronRight
} from 'lucide-react';
import './style.css';
import './extended.css';
import AuthScreen from './AuthScreen.jsx';

const api = async (url, options = {}) => {
  const r = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {})
    }
  });
  let data = {};
  try { data = await r.json(); } catch {}
  if (!r.ok) throw Object.assign(new Error(data.error || `Request failed (${r.status})`), { status: r.status, data });
  return data;
};

const icons = {
  Notes: FileText,
  Video: Play,
  'Question paper': FileQuestion,
  Slides: LayoutGrid,
  'Lab material': FlaskConical,
  Reference: BookOpen,
  Assignment: FileText
};

const cats = [
  ['All resources', Library],
  ['Notes', FileText],
  ['Video', Play],
  ['Question paper', FileQuestion],
  ['Lab material', FlaskConical]
];

const dateLabel = (v) => {
  const d = new Date(String(v || '').replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return '';
  const h = (Date.now() - d.getTime()) / 3600000;
  return h < 24 ? `${Math.max(1, Math.floor(h))}h ago` : h < 48 ? 'Yesterday' : `${Math.floor(h / 24)}d ago`;
};

function Marked({ text, query }) {
  if (!query) return text;
  const terms = query.split(/\s+/).filter(t => t.length > 1 && !['and', 'or', 'not'].includes(t.toLowerCase())).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!terms.length) return text;
  const re = new RegExp(`(${terms.join('|')})`, 'giu');
  return String(text || '').split(re).map((s, i) => terms.some(t => s.toLowerCase() === t.toLowerCase()) ? <mark key={i}>{s}</mark> : s);
}

function App() {
  const [user, setUser] = useState(null);
  const [boot, setBoot] = useState(true);
  const [notice, setNotice] = useState('');
  const [resources, setResources] = useState([]);
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [category, setCategory] = useState('All resources');
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [filters, setFilters] = useState({ departmentId: '', courseId: '', semester: '', unitId: '', type: '', from: '', to: '' });
  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [mode, setMode] = useState('browse');
  const [mobile, setMobile] = useState(false);
  const [modal, setModal] = useState('');
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [versions, setVersions] = useState([]);
  const [rankOpen, setRankOpen] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [history, setHistory] = useState([]);
  const [reportReason, setReportReason] = useState('incorrect');
  const [messageText, setMessageText] = useState('');
  const [messages, setMessages] = useState([]);
  const [staffThreads, setStaffThreads] = useState([]);
  const [chatStudent, setChatStudent] = useState('');
  const [uploadTarget, setUploadTarget] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [adminData, setAdminData] = useState({ reports: [], audit: [], users: [], resources: [] });
  const [metrics, setMetrics] = useState(null);
  const [profile, setProfile] = useState({});
  const [pref, setPref] = useState({});
  const [savedIds, setSavedIds] = useState(new Set());
  const [toastTimer, setToastTimer] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [showPdfEmbed, setShowPdfEmbed] = useState(false);
  const [fullscreenReader, setFullscreenReader] = useState(false);
  const [viewerTab, setViewerTab] = useState('notes');
  const [pwdCurrent, setPwdCurrent] = useState('');
  const [pwdNew, setPwdNew] = useState('');
  const [pwdConfirm, setPwdConfirm] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const messagesEndRef = React.useRef(null);

  const toast = useCallback((t) => {
    setNotice(t);
    if (toastTimer) clearTimeout(toastTimer);
    const tm = setTimeout(() => setNotice(''), 3000);
    setToastTimer(tm);
  }, [toastTimer]);

  const loadCourses = useCallback(async () => {
    try {
      const [d, c] = await Promise.all([api('/api/departments'), api('/api/courses')]);
      setDepartments(d.items);
      setCourses(c.items);
    } catch {}
  }, []);

  const loadSavedIds = useCallback(async () => {
    if (!user || user.role !== 'Student') return;
    try {
      const d = await api('/api/resources/saved/ids');
      setSavedIds(new Set(d.ids || []));
    } catch {}
  }, [user]);

  const categoryRef = React.useRef(category);
  categoryRef.current = category;
  const filtersRef = React.useRef(filters);
  filtersRef.current = filters;
  const queryRef = React.useRef(query);
  queryRef.current = query;
  const sortRef = React.useRef(sort);
  sortRef.current = sort;

  const loadBrowse = useCallback(async (which = 'browse', p = 1, currentCategory = null, currentFilters = null) => {
    try {
      const cat = currentCategory ?? categoryRef.current;
      const fil = currentFilters ?? filtersRef.current;
      const params = new URLSearchParams({ page: String(p), limit: '6' });
      const targetType = cat === 'All resources' ? (fil.type || '') : cat;
      if (targetType) params.set('type', targetType);
      if (fil.departmentId) params.set('departmentId', fil.departmentId);
      if (fil.courseId) params.set('courseId', fil.courseId);
      if (fil.semester) params.set('semester', fil.semester);
      const path = which === 'recent' ? `/api/resources/recent?${params}` : which === 'top' ? `/api/resources/top-rated?${params}` : `/api/resources?${params}`;
      const d = await api(path);
      setResources(d.items);
      setTotal(d.total);
      setPage(d.page || p);
      setPages(d.pages || 1);
      setMode(which);
    } catch (e) {
      toast(e.message);
    }
  }, [toast]);

  const submitSearch = useCallback(async (p = 1, overrides = {}, queryOverride = null) => {
    const next = { ...filtersRef.current, ...overrides };
    const searchQ = (queryOverride != null ? queryOverride : queryRef.current).trim();
    const params = new URLSearchParams({ page: String(p), limit: '6', sort: sortRef.current });
    if (searchQ) params.set('q', searchQ);
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, v);
    if (next.type) {
      params.set('type', next.type);
    } else if (categoryRef.current !== 'All resources') {
      const t = categoryRef.current === 'Notes' ? 'Notes' : categoryRef.current;
      params.set('type', t);
    }
    try {
      const d = await api(`/api/search?${params}`);
      setResources(d.items);
      setTotal(d.total);
      setPage(d.page);
      setPages(Math.max(1, d.pages));
      setActiveQuery(searchQ);
      setMode('search');
      setSuggestions([]);
    } catch (e) {
      toast(e.message);
    }
  }, [toast]);

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const d = await api('/api/notifications');
      setNotifications(d.items);
      setUnread(d.unread);
    } catch {}
  }, [user]);

  useEffect(() => {
    api('/api/auth/me')
      .then(d => setUser(d.user))
      .catch(() => {})
      .finally(() => setBoot(false));
    loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    if (!user) return;
    loadBrowse('browse');
    refreshNotifications();
    loadSavedIds();
    api('/api/users/me').then(d => setProfile(d.user)).catch(() => {});
    api('/api/notification-preferences').then(d => setPref(d.preferences)).catch(() => {});
    const t = setInterval(refreshNotifications, 30000);
    return () => clearInterval(t);
  }, [user, loadBrowse, refreshNotifications, loadSavedIds]);

  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api(`/api/search/suggestions?q=${encodeURIComponent(query)}`)
        .then(d => setSuggestions(d.items))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const login = async (email, password) => {
    const d = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setUser(d.user);
    toast(`Signed in as ${d.user.role}`);
  };

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setResources([]);
    setSavedIds(new Set());
    setModal('');
    toast('You have signed out');
  };

  const updateFilter = (key, value) => setFilters(s => ({ ...s, [key]: value }));

  const openResource = async (r) => {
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
      const d = await api(`/api/resources/${r.id}`);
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
  };

  const openConversation = async () => {
    if (!selected) return;
    if (user.role === 'Staff' || user.role === 'Admin') {
      try {
        const d = await api(`/api/resources/${selected.id}/conversations`);
        setStaffThreads(d.items);
        if (!chatStudent && d.items.length) setChatStudent(String(d.items[0].student_id));
      } catch (e) {
        toast(e.message);
      }
    } else {
      setChatStudent(String(user.id));
    }
    setModal('messages');
  };

  useEffect(() => {
    if (modal !== 'messages' || !selected || !chatStudent) return;
    api(`/api/resources/${selected.id}/messages?studentId=${chatStudent}`)
      .then(d => setMessages(d.items))
      .catch(e => toast(e.message));
  }, [modal, selected, chatStudent, toast]);

  useEffect(() => {
    if (modal === 'messages' && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, modal]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || isSendingMsg) return;
    setIsSendingMsg(true);
    try {
      await api(`/api/resources/${selected.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: messageText.trim(), studentId: Number(chatStudent) })
      });
      setMessageText('');
      const d = await api(`/api/resources/${selected.id}/messages?studentId=${chatStudent}`);
      setMessages(d.items);
      refreshNotifications();
      toast('Message sent');
    } catch (e) {
      toast(e.message);
    } finally {
      setIsSendingMsg(false);
    }
  };

  const markRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
    setUnread(prev => Math.max(0, prev - 1));
    try {
      await api(`/api/notifications/${id}/read`, { method: 'PATCH', body: '{}' });
      refreshNotifications();
    } catch (e) {
      toast(e.message);
    }
  };

  // Bug 3 Fix: Clicking notification navigates directly to course notes chat or resource
  const handleNotificationClick = async (n) => {
    markRead(n.id);
    setModal('');
    if (!n.resource_id) return;
    try {
      const d = await api(`/api/resources/${n.resource_id}`);
      setSelected(d.resource);
      setDetail(d.resource);
      setVersions(d.versions || []);
      const notifIsSlides = d.resource.type === 'Slides' || (d.resource.content && d.resource.content.includes('=== SLIDE')) || d.resource.original_name?.toLowerCase().endsWith('.pptx');
      const notifIsPdf = d.resource.original_name?.toLowerCase().endsWith('.pdf') || d.resource.mime_type === 'application/pdf';
      const notifIsVid = d.resource.type === 'Video' || !!d.resource.external_url;
      setViewerTab(notifIsSlides ? 'slides' : notifIsPdf ? 'pdf' : notifIsVid ? 'video' : 'notes');
      if (n.type === 'message' || n.message_id) {
        if (user.role === 'Staff' || user.role === 'Admin') {
          const conv = await api(`/api/resources/${n.resource_id}/conversations`);
          setStaffThreads(conv.items);
          if (conv.items.length) setChatStudent(String(conv.items[0].student_id));
        } else {
          setChatStudent(String(user.id));
        }
        setModal('messages');
      } else {
        setModal('resource');
      }
    } catch (e) {
      toast(e.message);
    }
  };

  // Bug 2 Fix: Student can save and unsave resources seamlessly
  const handleToggleSave = async (r) => {
    if (user.role !== 'Student') return;
    const isSaved = savedIds.has(r.id);
    try {
      if (isSaved) {
        await api(`/api/resources/${r.id}/saved`, { method: 'DELETE' });
        setSavedIds(prev => { const next = new Set(prev); next.delete(r.id); return next; });
        toast('Removed from saved library');
        if (mode === 'saved') {
          setResources(prev => prev.filter(x => x.id !== r.id));
          setTotal(prev => Math.max(0, prev - 1));
        }
      } else {
        await api(`/api/resources/${r.id}/saved`, { method: 'PUT', body: '{}' });
        setSavedIds(prev => { const next = new Set(prev); next.add(r.id); return next; });
        toast('Saved to your library');
      }
    } catch (e) {
      toast(e.message);
    }
  };

  const openAdmin = async () => {
    setModal('admin');
    try {
      const [r, a, u, m, res] = await Promise.all([
        api('/api/admin/reports'),
        api('/api/admin/audit'),
        api('/api/admin/users'),
        api('/api/admin/metrics'),
        api('/api/admin/resources'),
        loadCourses()
      ]);
      setAdminData({ reports: r.items, audit: a.items, users: u.items, resources: res.items });
      setMetrics(m);
    } catch (e) {
      toast(e.message);
    }
  };

  const openHistory = async () => {
    try {
      const d = await api('/api/search/history');
      setHistory(d.items);
      setModal('history');
    } catch (e) {
      toast(e.message);
    }
  };

  const runRebuild = async () => {
    try {
      const d = await api('/api/admin/search-index/rebuild', { method: 'POST', body: '{}' });
      toast(`Search index rebuilt from ${d.documents} resources`);
    } catch (e) {
      toast(e.message);
    }
  };

  const submitUpload = async (e) => {
    e.preventDefault();
    setIsUploading(true);
    setUploadError('');
    const form = new FormData(e.currentTarget);
    if (uploadTarget?.id) {
      try {
        await api(`/api/resources/${uploadTarget.id}`, { method: 'PATCH', body: form });
        toast('Resource updated; new version saved');
        setModal('resource');
        await loadBrowse('browse');
      } catch (x) {
        setUploadError(x.message);
      } finally {
        setIsUploading(false);
      }
      return;
    }
    const send = async (force = false) => {
      if (force) form.set('confirm_duplicate', '1');
      return fetch('/api/resources', { method: 'POST', body: form, credentials: 'same-origin' }).then(async r => {
        const d = await r.json();
        if (!r.ok) throw Object.assign(new Error(d.error || 'Upload failed'), { status: r.status, data: d });
        return d;
      });
    };
    try {
      await send();
      toast('Resource uploaded and queued for indexing');
      setModal('');
      setUploadTarget(null);
      setCategory('All resources');
      const resetFilters = { departmentId: '', courseId: '', semester: '', unitId: '', type: '', from: '', to: '' };
      setFilters(resetFilters);
      setQuery('');
      setActiveQuery('');
      await loadBrowse('browse', 1, 'All resources', resetFilters);
    } catch (x) {
      if (x.status === 409 && x.data?.duplicate && window.confirm(`${x.message}: “${x.data.duplicate.title}”. Upload another version anyway?`)) {
        try {
          await send(true);
          toast('Resource added');
          setModal('');
          setUploadTarget(null);
          setCategory('All resources');
          const resetFilters = { departmentId: '', courseId: '', semester: '', unitId: '', type: '', from: '', to: '' };
          setFilters(resetFilters);
          setQuery('');
          setActiveQuery('');
          await loadBrowse('browse', 1, 'All resources', resetFilters);
        } catch (e2) {
          setUploadError(e2.message);
        }
      } else {
        setUploadError(x.message);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const report = async (e) => {
    e.preventDefault();
    try {
      await api(`/api/resources/${selected.id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason, details: e.currentTarget.details.value })
      });
      toast('Thanks. The report was sent to CourseVault administrators.');
      setModal('resource');
    } catch (x) {
      toast(x.message);
    }
  };

  const saveRating = async (value) => {
    try {
      const d = await api(`/api/resources/${selected.id}/rating`, { method: 'PUT', body: JSON.stringify({ value }) });
      setDetail(s => ({ ...s, average_rating: d.average_rating }));
      setResources(prev => prev.map(r => r.id === selected.id ? { ...r, average_rating: d.average_rating } : r));
      toast(`Your ${value}-star rating was saved`);
    } catch (e) {
      toast(e.message);
    }
  };

  const loadSaved = async () => {
    try {
      const d = await api('/api/resources/saved?page=1&limit=6');
      setResources(d.items);
      setTotal(d.total);
      setPage(d.page || 1);
      setPages(d.pages || 1);
      setMode('saved');
    } catch (e) {
      toast(e.message);
    }
  };

  const uploadButton = () => {
    setUploadTarget(null);
    setUploadError('');
    setModal('upload');
  };

  const visibleCourses = useMemo(
    () => courses.filter(c => !filters.departmentId || String(c.department_id) === String(filters.departmentId)),
    [courses, filters.departmentId]
  );

  const doSearch = (p = 1) => {
    if (!query.trim() && !Object.values(filters).some(Boolean)) {
      setMode('browse');
      loadBrowse('browse', p, category);
    } else {
      submitSearch(p);
    }
  };

  if (boot) return <div className="loading-screen">Opening CourseVault…</div>;
  if (!user) return <AuthScreen onLogin={login} toast={toast} api={api} />;

  const topTitle = mode === 'saved' ? 'Saved resources' : mode === 'recent' ? 'Recently uploaded' : mode === 'top' ? 'Highly rated resources' : mode === 'search' ? (activeQuery ? `Search results for “${activeQuery}”` : 'Search results') : category === 'All resources' ? 'Explore your library' : category === 'Notes' ? 'Lecture notes' : category === 'Video' ? 'Video lectures' : category === 'Question paper' ? 'Question papers' : category === 'Lab material' ? 'Lab materials' : category;
  const isStaff = user.role === 'Staff' || user.role === 'Admin';
  const firstName = user.name.split(' ')[0];
  const welcomeTitle = `Welcome, ${firstName}`;

  return (
    <div className="shell">
      <aside className={`sidebar ${mobile ? 'show' : ''}`}>
        <div className="brand">
          <i><BookOpen size={20} /></i>course<span>vault</span>
          <button className="close" onClick={() => setMobile(false)} aria-label="Close menu"><X /></button>
        </div>

        <small className="label">YOUR WORKSPACE</small>
        {/* Bugs 8 & 10: Staff has no semester; Admin has no department or semester */}
        <button className="department" onClick={() => setFilterOpen(v => !v)}>
          <b>
            {user.role === 'Admin' ? 'ADM' : user.department_id ? departments.find(d => d.id === user.department_id)?.code || 'CV' : 'CV'}
          </b>
          <span>
            <strong>
              {user.role === 'Admin'
                ? 'System Administration'
                : user.department_id
                ? departments.find(d => d.id === user.department_id)?.name || 'Department'
                : 'All Departments'}
            </strong>
            <small>
              {user.role === 'Student'
                ? `Semester ${user.semester || '—'} · Student`
                : user.role === 'Staff'
                ? `${departments.find(d => d.id === user.department_id)?.code || 'Academic'} · Staff`
                : 'All Departments · Admin'}
            </small>
          </span>
          <ChevronDown size={16} />
        </button>

        <small className="label">LIBRARY</small>
        <nav>
          {cats.map(([name, Icon]) => (
            <button
              className={`nav ${category === name && mode !== 'recent' && mode !== 'top' && mode !== 'saved' ? 'selected' : ''}`}
              key={name}
              onClick={() => {
                setCategory(name);
                setMode('browse');
                setQuery('');
                setActiveQuery('');
                const newType = name === 'All resources' ? '' : name;
                const newFilters = { ...filters, type: newType };
                setFilters(newFilters);
                setMobile(false);
                loadBrowse('browse', 1, name, newFilters);
              }}
            >
              <Icon size={18} />
              <span>{name === 'All resources' ? 'All resources' : name === 'Notes' ? 'Lecture notes' : name === 'Video' ? 'Video lectures' : name === 'Question paper' ? 'Question papers' : 'Lab materials'}</span>
            </button>
          ))}
        </nav>

        <small className="label personal">DISCOVER</small>
        <button className={`nav ${mode === 'recent' ? 'selected' : ''}`} onClick={() => { setQuery(''); setActiveQuery(''); loadBrowse('recent'); }}>
          <Clock3 size={18} />
          <span>Recently uploaded</span>
        </button>
        <button className={`nav ${mode === 'top' ? 'selected' : ''}`} onClick={() => { setQuery(''); setActiveQuery(''); loadBrowse('top'); }}>
          <Star size={18} />
          <span>Highly rated</span>
        </button>
        <button className="nav" onClick={openHistory}>
          <History size={18} />
          <span>Search history</span>
        </button>
        {user.role === 'Student' && (
          <button className={`nav ${mode === 'saved' ? 'selected' : ''}`} onClick={() => { setQuery(''); setActiveQuery(''); loadSaved(); }}>
            <Bookmark size={18} />
            <span>Saved resources ({savedIds.size})</span>
          </button>
        )}
        {user.role === 'Staff' && (
          <button className="nav" onClick={uploadButton}>
            <Upload size={18} />
            <span>Upload resources</span>
          </button>
        )}
        {user.role === 'Admin' && (
          <>
            <button className="nav" onClick={openAdmin}>
              <Users size={18} />
              <span>Catalog & Accounts</span>
            </button>
            <button className="nav" onClick={uploadButton}>
              <Upload size={18} />
              <span>Manage resources</span>
            </button>
            <button className="nav" onClick={openAdmin}>
              <ShieldAlert size={18} />
              <span>Administration</span>
            </button>
          </>
        )}

        <div className="sidebottom">
          <button className="profile" onClick={() => setModal('profile')}>
            <i>{user.name.split(' ').map(x => x[0]).slice(0, 2).join('')}</i>
            <span>
              <b>{user.name}</b>
              <small>{user.role} account</small>
            </span>
            <Settings size={17} />
          </button>
        </div>
      </aside>

      {mobile && <button className="scrim" onClick={() => setMobile(false)} aria-label="Close navigation" />}

      <main>
        <header>
          <button className="hamb" onClick={() => setMobile(true)} aria-label="Open menu"><Menu /></button>
          <div className="crumb">Workspace <span>/</span> <b>{topTitle}</b></div>
          <div className="headright">
            <button className="bell" aria-label="Notifications" onClick={async () => { await refreshNotifications(); setModal('notifications'); }}>
              <Bell />
              <i className={unread ? '' : 'read-dot'} />
              {unread > 0 && <span className="unread-count">{unread > 99 ? '99+' : unread}</span>}
            </button>
            <button className="user" onClick={() => setModal('profile')}>
              {user.name.split(' ').map(x => x[0]).slice(0, 2).join('')}
            </button>
            <button className="logout" onClick={logout}>
              <LogOut size={15} /> <span>Sign out</span>
            </button>
          </div>
        </header>

        <section className="content">
          <div className="welcome">
            <div>
              <h1>{welcomeTitle}</h1>
            </div>
            {isStaff && (
              <button className="upload" onClick={uploadButton}>
                <Upload size={16} /> {user.role === 'Admin' ? 'Add resource' : 'Upload resource'}
              </button>
            )}
          </div>

          <div className="searchbox">
            <form className="searchinput" onSubmit={e => { e.preventDefault(); doSearch(1); }}>
              <Search size={18} />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'ArrowDown' && suggestions.length) {
                    e.preventDefault();
                    setQuery(suggestions[0]);
                  }
                }}
                placeholder="Search notes, slides, courses…"
                aria-label="Search CourseVault"
              />
              {query && (
                <button
                  type="button"
                  title="Clear search"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 6px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center' }}
                  onClick={() => {
                    setQuery('');
                    setActiveQuery('');
                    setSuggestions([]);
                    if (mode === 'search') loadBrowse('browse', 1, category);
                  }}
                >
                  <X size={16} />
                </button>
              )}
              <button className="search-submit">Search</button>
              {suggestions.length > 0 && (
                <div className="suggestions">
                  {suggestions.map(s => (
                    <button type="button" key={s} onClick={() => { setQuery(s); setSuggestions([]); submitSearch(1, {}, s); }}>
                      <Search size={13} />{s}
                    </button>
                  ))}
                </div>
              )}
            </form>
            <button className="filter" onClick={() => setFilterOpen(v => !v)} aria-expanded={filterOpen}>
              <SlidersHorizontal size={17} /> Filters
            </button>
          </div>

          {filterOpen && (
            <div className="filter-panel">
              <label>Department
                <select value={filters.departmentId} onChange={e => { updateFilter('departmentId', e.target.value); updateFilter('courseId', ''); }}>
                  <option value="">All departments</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </label>
              <label>Course
                <select value={filters.courseId} onChange={e => updateFilter('courseId', e.target.value)}>
                  <option value="">All courses</option>
                  {visibleCourses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>Semester
                <select value={filters.semester} onChange={e => updateFilter('semester', e.target.value)}>
                  <option value="">Any semester</option>
                  {Array.from({ length: 8 }, (_, i) => <option key={i + 1} value={i + 1}>Semester {i + 1}</option>)}
                </select>
              </label>
              <label>Unit<input placeholder="e.g. Unit 3" value={filters.unitId} onChange={e => updateFilter('unitId', e.target.value)} /></label>
              <label>Type
                <select value={filters.type} onChange={e => updateFilter('type', e.target.value)}>
                  <option value="">Any type</option>
                  {Object.keys(icons).map(t => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label>Uploaded after<input type="date" value={filters.from} onChange={e => updateFilter('from', e.target.value)} /></label>
              <label>Uploaded before<input type="date" value={filters.to} onChange={e => updateFilter('to', e.target.value)} /></label>
              <button className="primary" onClick={() => doSearch(1)}>Apply filters</button>
              <button className="linkbtn" onClick={() => {
                const resetFilters = { departmentId: '', courseId: '', semester: '', unitId: '', type: '', from: '', to: '' };
                setFilters(resetFilters);
                setCategory('All resources');
                loadBrowse('browse', 1, 'All resources', resetFilters);
              }}>Clear</button>
            </div>
          )}

          <div className="stats">
            <div>
              <i className="purple"><Library /></i>
              <span><b>{total.toLocaleString()}</b><small>resources shown</small></span>
            </div>
            <hr />
            <div>
              <i className="green"><BookOpen /></i>
              <span><b>{courses.length}</b><small>available courses</small></span>
            </div>
            <hr />
            <div>
              <i className="orange"><Star /></i>
              <span><b>{resources.length ? (resources.reduce((s, r) => s + (r.average_rating || 0), 0) / resources.length).toFixed(1) : '—'} <small>/ 5</small></b><small>page rating</small></span>
            </div>
            <label className="role-pill">{user.role}</label>
          </div>

          <div className="sectionhead">
            <div>
              <small>{mode === 'search' ? 'MATCHED TO YOUR KEYWORDS' : 'PICK UP WHERE YOU LEFT OFF'}</small>
              <h2>{topTitle}</h2>
            </div>
            <div className="head-controls">
              <label className="sort-select">Sort
                <select value={sort} onChange={e => {
                  setSort(e.target.value);
                  if (mode === 'search') setTimeout(() => doSearch(1), 0);
                  else if (e.target.value === 'rating') loadBrowse('top');
                  else if (e.target.value === 'recent') loadBrowse('recent');
                  else loadBrowse('browse');
                }}>
                  <option value="relevance">Recommended</option>
                  <option value="recent">Newest</option>
                  <option value="rating">Top rated</option>
                </select>
              </label>
              {user.role === 'Student' && (
                <button className={`textbutton ${mode === 'saved' ? 'active' : ''}`} onClick={loadSaved}>
                  <Bookmark size={14} /> Saved ({savedIds.size})
                </button>
              )}
            </div>
          </div>

          <div className="tabs">
            <button className={mode === 'browse' ? 'on' : ''} onClick={() => loadBrowse('browse')}>For you</button>
            <button className={mode === 'recent' ? 'on' : ''} onClick={() => loadBrowse('recent')}>Recently added</button>
            <button className={mode === 'top' ? 'on' : ''} onClick={() => loadBrowse('top')}>Top rated</button>
            <span>{total} resources</span>
          </div>

          {resources.length ? (
            <div className="grid">
              {resources.map(r => (
                <ResourceCard
                  key={r.id}
                  resource={r}
                  query={activeQuery}
                  isSaved={savedIds.has(r.id)}
                  rankOpen={rankOpen === r.id}
                  toggleRank={() => setRankOpen(rankOpen === r.id ? null : r.id)}
                  onOpen={() => openResource(r)}
                  onToggleSave={user.role === 'Student' ? () => handleToggleSave(r) : null}
                />
              ))}
            </div>
          ) : (
            <div className="empty">
              <Search />
              <h3>{mode === 'search' ? 'No matching resources found' : 'No resources to show'}</h3>
              <p>{mode === 'search' ? 'Try searching different keywords from the summary or titles, or clear filters.' : 'Staff uploads will appear here when available.'}</p>
              <button onClick={() => {
                const resetFilters = { departmentId: '', courseId: '', semester: '', unitId: '', type: '', from: '', to: '' };
                setQuery('');
                setActiveQuery('');
                setFilters(resetFilters);
                setCategory('All resources');
                loadBrowse('browse', 1, 'All resources', resetFilters);
              }}>
                Reset search & filters
              </button>
            </div>
          )}

          {pages > 1 && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => mode === 'search' ? doSearch(page - 1) : mode === 'saved' ? loadSaved() : loadBrowse(mode, page - 1)}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button disabled={page >= pages} onClick={() => mode === 'search' ? doSearch(page + 1) : mode === 'saved' ? loadSaved() : loadBrowse(mode, page + 1)}>Next</button>
            </div>
          )}

          <div className="banner">
            <i><MessageCircle size={18} /></i>
            <span>
              <b>Have a doubt or question about course materials?</b>
              <small>Click on any resource to view notes and message the staff member.</small>
            </span>
            <button onClick={() => resources[0] && openResource(resources[0])}>Ask your staff ↗</button>
          </div>

          <footer>
            <span>© 2026 CourseVault</span>
            <span>Academic Knowledge Sharing Engine <b>♥</b></span>
            <span>Signed in as {user.name} ({user.role})</span>
          </footer>
        </section>
      </main>

      {/* Modal: Resource Details & In-Browser Notes Viewer */}
      {modal === 'resource' && detail && (
        <Modal
          title={`Notes & Resource: ${detail.title}`}
          wide
          fullscreen={fullscreenReader}
          onToggleFullscreen={() => setFullscreenReader(s => !s)}
          close={() => { setModal(''); setFullscreenReader(false); }}
        >
          <div className="resource-detail">
            <span className="type-chip">{detail.type}</span>
            <h2>{detail.title}</h2>
            <p className="detail-meta">{detail.department} · {detail.course} · {detail.unit} {detail.semester ? `· Semester ${detail.semester}` : ''}</p>
            <div className="rating-line">
              <b><Star size={15} fill="currentColor" />{Number(detail.average_rating || 0).toFixed(1)}</b>
              <span>({detail.rating_count || 0} ratings)</span>
              <span className="date-line"><Clock3 size={13} />{dateLabel(detail.created_at)}</span>
            </div>

            {/* Quick Actions Bar */}
            <div className="reader-quick-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setFullscreenReader(s => !s)}
                title="Toggle fullscreen reader view"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                {fullscreenReader ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                <span>{fullscreenReader ? 'Exit Fullscreen' : 'Fullscreen Reader'}</span>
              </button>

              {detail.file_path && detail.file_available && (
                <a
                  className="download-link-btn"
                  href={`/api/resources/${detail.id}/file?download=1`}
                  download={detail.original_name || true}
                  title="Download a copy to your computer"
                  style={{ padding: '6px 12px' }}
                >
                  <Download size={13} /> Download File
                </a>
              )}
            </div>

            {/* Multi-Format In-Browser Viewer Mode Tabs */}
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
                      className={`viewer-tab-btn ${viewerTab === 'slides' ? 'active' : ''}`}
                      onClick={() => setViewerTab('slides')}
                    >
                      <Presentation size={15} /> <span>Slide Deck</span>
                    </button>
                  )}
                  {hasPdf && (
                    <button
                      type="button"
                      className={`viewer-tab-btn ${viewerTab === 'pdf' ? 'active' : ''}`}
                      onClick={() => setViewerTab('pdf')}
                    >
                      <FileText size={15} /> <span>PDF Document</span>
                    </button>
                  )}
                  {hasNotes && (
                    <button
                      type="button"
                      className={`viewer-tab-btn ${viewerTab === 'notes' ? 'active' : ''}`}
                      onClick={() => setViewerTab('notes')}
                    >
                      <BookOpen size={15} /> <span>Study Notes</span>
                    </button>
                  )}
                  {hasVid && (
                    <button
                      type="button"
                      className={`viewer-tab-btn ${viewerTab === 'video' ? 'active' : ''}`}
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
                      onClick={() => window.open(`/api/resources/${detail.id}/file`, '_blank')}
                      title="Open PDF in a separate browser tab"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <ExternalLink size={13} /> Open in Tab
                    </button>
                  </div>
                </div>
                <iframe
                  title={`PDF Notes: ${detail.title}`}
                  src={`/api/resources/${detail.id}/file`}
                  className="browser-pdf-frame"
                />
              </div>
            )}

            {viewerTab === 'video' && detail.external_url && (
              <div className="preview">
                <iframe
                  title="Video lecture preview"
                  src={detail.external_url.includes('youtu.be')
                    ? `https://www.youtube-nocookie.com/embed/${detail.external_url.split('/').pop()}`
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

            {/* Bug 2 Fix: Student can toggle Save/Unsave directly from Detail view */}
            {user.role === 'Student' && (
              <div className="detail-actions">
                <button
                  className={`secondary ${savedIds.has(detail.id) ? 'saved-active' : ''}`}
                  onClick={() => handleToggleSave(detail)}
                >
                  <Bookmark size={15} fill={savedIds.has(detail.id) ? 'currentColor' : 'none'} />
                  {savedIds.has(detail.id) ? 'Saved in library (click to unsave)' : 'Save to library'}
                </button>
              </div>
            )}

            {user.role === 'Student' && (
              <div className="rating-action">
                <b>Your rating</b>
                <div>
                  {[1, 2, 3, 4, 5].map(n => (
                    <button key={n} aria-label={`Rate ${n} stars`} onClick={() => saveRating(n)}>
                      <Star size={20} fill={Number(detail.average_rating) >= n ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="explain">
              <b>Why this resource ranks</b>
              <p>Relevance {Math.round((detail.explanation?.relevance || detail.relevance || 0) * 100)}% · Rating {Math.round((detail.explanation?.rating ?? (detail.average_rating || 0) / 5) * 100)}% · Recency {Math.round((detail.explanation?.recency ?? 0) * 100)}%</p>
              {detail.explanation?.matchedTerms?.length > 0 && <small>Matched terms: {detail.explanation.matchedTerms.join(', ')}</small>}
            </div>

            {isStaff && (detail.uploader_id === user.id || user.role === 'Admin') && (
              <div className="detail-actions">
                <button className="secondary" onClick={() => { setUploadTarget(detail); setUploadError(''); setModal('upload'); }}>
                  Edit / upload new version
                </button>
                <button className="secondary danger" onClick={async () => {
                  if (!window.confirm('Remove this resource from the library?')) return;
                  try {
                    await api(`/api/resources/${detail.id}`, { method: 'DELETE' });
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
                  }
                }}>
                  Remove resource
                </button>
              </div>
            )}

            <div className="detail-actions">
              <button className="primary" onClick={openConversation}>
                <MessageCircle size={15} /> {user.role === 'Student' ? 'Ask a doubt / Open notes chat' : 'View student questions'}
              </button>
              {user.role === 'Student' && (
                <button className="secondary" onClick={() => setModal('report')}>
                  <ShieldAlert size={15} /> Report resource
                </button>
              )}
            </div>

            <details className="versions">
              <summary>Version history ({versions.length})</summary>
              {versions.length ? versions.map(v => (
                <div key={v.id}>
                  <span>Version {v.version} · {v.title} · {dateLabel(v.created_at)}</span>
                  {isStaff && (
                    <button onClick={async () => {
                      try {
                        await api(`/api/resources/${detail.id}/restore/${v.version}`, { method: 'POST', body: '{}' });
                        toast('Version restored');
                        openResource(detail);
                      } catch (e) {
                        toast(e.message);
                      }
                    }}>Restore</button>
                  )}
                </div>
              )) : <small>No older versions yet.</small>}
            </details>
          </div>
        </Modal>
      )}

      {/* Modal: Messages / Doubts (Notes Chat) */}
      {modal === 'messages' && selected && (
        <Modal title="Course notes chat & doubts" close={() => setModal('')}>
          <p className="detail-meta">Discussion on “{selected.title}” · Messages alert the relevant student and staff</p>
          {(user.role === 'Staff' || user.role === 'Admin') && (
            <label className="field">
              Student thread
              <select value={chatStudent} onChange={e => setChatStudent(e.target.value)}>
                <option value="">Choose a student</option>
                {staffThreads.map(t => (
                  <option key={t.student_id} value={t.student_id}>
                    {t.student || t.name} {t.unread ? `(${t.unread} unread)` : ''}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="message-list">
            {messages.length ? messages.map(m => (
              <div className={`message ${m.sender_id === user.id ? 'mine' : ''}`} key={m.id}>
                <b>{m.sender}</b>
                <p>{m.body}</p>
                <small>{dateLabel(m.created_at)} · {m.sender_id === user.id ? m.status : 'received'}</small>
              </div>
            )) : <p className="hint">No messages yet. Send your question or note below.</p>}
            <div ref={messagesEndRef} />
          </div>

          <form className="inline-form" onSubmit={sendMessage}>
            <textarea
              value={messageText}
              onChange={e => setMessageText(e.target.value)}
              maxLength={3000}
              placeholder="Type your doubt or reply to the instructor…"
              required
            />
            <button className="primary" disabled={!chatStudent || isSendingMsg || !messageText.trim()}>
              {isSendingMsg ? <RefreshCw size={14} className="spin" /> : 'Send message'}
            </button>
          </form>
        </Modal>
      )}

      {/* Modal: Report */}
      {modal === 'report' && (
        <Modal title="Report resource" close={() => setModal('resource')}>
          <p>Tell the CourseVault admins what needs attention.</p>
          <form className="stack-form" onSubmit={report}>
            <label>Reason
              <select value={reportReason} onChange={e => setReportReason(e.target.value)}>
                <option value="incorrect">Incorrect information</option>
                <option value="duplicate">Duplicate</option>
                <option value="outdated">Outdated</option>
                <option value="inappropriate">Inappropriate</option>
              </select>
            </label>
            <label>Details<textarea name="details" maxLength={1000} placeholder="Add context to help us review…" /></label>
            <button className="primary">Submit report</button>
          </form>
        </Modal>
      )}

      {/* Modal: Upload Material */}
      {modal === 'upload' && (
        <Modal title={uploadTarget ? 'Update resource' : 'Upload study material'} close={() => setModal('')}>
          <form className="stack-form" onSubmit={submitUpload} encType="multipart/form-data">
            <label>Title<input name="title" required defaultValue={uploadTarget?.title || ''} maxLength={180} /></label>
            <label>Course
              <select name="course_id" required defaultValue={uploadTarget?.course_id || ''}>
                <option value="" disabled>Select a course</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name} {c.semester ? `· Semester ${c.semester}` : ''}</option>)}
              </select>
            </label>
            <label>Unit<input name="unit" required defaultValue={uploadTarget?.unit || ''} placeholder="Unit 3 · Processes" /></label>
            <label>Type
              <select name="type" defaultValue={uploadTarget?.type || 'Notes'}>
                {Object.keys(icons).map(t => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Description<textarea name="description" defaultValue={uploadTarget?.description || ''} maxLength={3000} /></label>
            <label>Searchable summary or extracted keywords
              <textarea
                name="content"
                defaultValue={uploadTarget?.content || ''}
                maxLength={50000}
                placeholder="Add searchable keywords, concepts, or summary (e.g. semaphores, mutex, synchronization, deadlock)"
              />
            </label>
            <label>File (PDF, PPT/PPTX, DOC/DOCX, TXT; up to 25 MB)<input type="file" name="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt" /></label>
            <label>Video HTTPS URL (YouTube/Vimeo)<input name="external_url" defaultValue={uploadTarget?.external_url || ''} type="url" placeholder="https://…" /></label>
            <label className="checkline"><input type="checkbox" name="notify_updates" value="1" /> Notify department members about this upload</label>
            {uploadError && <p className="form-error">{uploadError}</p>}
            <button className="primary" disabled={isUploading}>
              {isUploading ? (
                <>
                  <RefreshCw size={14} className="spin" style={{ marginRight: 6 }} />
                  <span>{uploadTarget ? 'Saving version…' : 'Uploading & indexing…'}</span>
                </>
              ) : (
                uploadTarget ? 'Save new version' : 'Upload and index'
              )}
            </button>
          </form>
        </Modal>
      )}

      {/* Modal: User Profile */}
      {/* Bugs 4, 7, 8, 10: Role-based restrictions on profile editing */}
      {modal === 'profile' && (
        <Modal title="Your Profile" close={() => setModal('')}>
          <form className="stack-form" onSubmit={async (e) => {
            e.preventDefault();
            if (user.role === 'Student' || user.role === 'Staff') {
              toast('Academic details are locked and managed by administration.');
              return;
            }
            try {
              const d = await api('/api/users/me', { method: 'PATCH', body: JSON.stringify({ name: profile.name }) });
              setUser(d.user);
              toast('Profile saved');
              setModal('');
            } catch (x) {
              toast(x.message);
            }
          }}>
            <label>
              Full name
              <input
                value={profile.name || user.name}
                onChange={e => setProfile(s => ({ ...s, name: e.target.value }))}
                disabled={user.role === 'Student' || user.role === 'Staff'}
                className={user.role === 'Student' || user.role === 'Staff' ? 'read-only-field' : ''}
                required
              />
              {(user.role === 'Student' || user.role === 'Staff') && (
                <span className="field-note"><Lock size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Name is locked. Contact administrator to update.</span>
              )}
            </label>

            {/* Department field: Shown for Student and Staff (read-only); Hidden for Admin (Bug 10) */}
            {user.role !== 'Admin' && (
              <label>
                Department
                <select
                  value={user.department_id || ''}
                  disabled
                  className="read-only-field"
                >
                  <option value="">No department</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <span className="field-note"><Lock size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Department is locked. Contact administrator to update.</span>
              </label>
            )}

            {/* Semester field: Shown for Student ONLY (read-only); Hidden for Staff (Bug 8) and Admin (Bug 10) */}
            {user.role === 'Student' && (
              <label>
                Semester
                <input
                  type="number"
                  value={user.semester || ''}
                  disabled
                  className="read-only-field"
                />
                <span className="field-note"><Lock size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Semester is locked. Contact administrator to update.</span>
              </label>
            )}

            {user.role === 'Admin' && (
              <button className="primary">Save profile</button>
            )}
          </form>

          <hr />
          <b>Notification Preferences</b>
          <label className="checkline">
            <input
              type="checkbox"
              checked={!!pref.messages}
              onChange={async e => {
                const d = await api('/api/notification-preferences', { method: 'PATCH', body: JSON.stringify({ messages: e.target.checked }) });
                setPref(d.preferences);
              }}
            />
            Message & doubt notifications
          </label>
          <label className="checkline">
            <input
              type="checkbox"
              checked={!!pref.resource_updates}
              onChange={async e => {
                const d = await api('/api/notification-preferences', { method: 'PATCH', body: JSON.stringify({ resource_updates: e.target.checked }) });
                setPref(d.preferences);
              }}
            />
            Course resource updates
          </label>
          <label className="checkline">
            <input
              type="checkbox"
              checked={!!pref.ratings}
              onChange={async e => {
                const d = await api('/api/notification-preferences', { method: 'PATCH', body: JSON.stringify({ ratings: e.target.checked }) });
                setPref(d.preferences);
              }}
            />
            Rating updates
          </label>

          <hr />
          <b>Change Your Password</b>
          <form className="stack-form" onSubmit={async e => {
            e.preventDefault();
            if (pwdNew !== pwdConfirm) {
              toast('New passwords do not match');
              return;
            }
            if (pwdNew.length < 8) {
              toast('New password must be at least 8 characters long');
              return;
            }
            setPwdLoading(true);
            try {
              const res = await api('/api/auth/change-password', {
                method: 'POST',
                body: JSON.stringify({ currentPassword: pwdCurrent, newPassword: pwdNew })
              });
              toast(res.message || 'Password changed successfully');
              setPwdCurrent('');
              setPwdNew('');
              setPwdConfirm('');
            } catch (x) {
              toast(x.message);
            } finally {
              setPwdLoading(false);
            }
          }} style={{ marginTop: '8px' }}>
            <label>
              Current password
              <input
                type="password"
                placeholder="Enter your current password"
                value={pwdCurrent}
                onChange={e => setPwdCurrent(e.target.value)}
                required
              />
            </label>
            <label>
              New password
              <input
                type="password"
                placeholder="At least 8 characters"
                value={pwdNew}
                onChange={e => setPwdNew(e.target.value)}
                required
                minLength={8}
              />
            </label>
            <label>
              Confirm new password
              <input
                type="password"
                placeholder="Re-enter your new password"
                value={pwdConfirm}
                onChange={e => setPwdConfirm(e.target.value)}
                required
                minLength={8}
              />
            </label>
            <button className="primary" disabled={pwdLoading} style={{ marginTop: '10px' }}>
              {pwdLoading ? 'Updating password…' : 'Update password'}
            </button>
          </form>
        </Modal>
      )}

      {/* Modal: Notifications */}
      {/* Bug 3 Fix: Clicking notification navigates directly to the chat or notes */}
      {modal === 'notifications' && (
        <Modal title={`Notifications${unread ? ` · ${unread} unread` : ''}`} close={() => setModal('')}>
          <div className="notification-list">
            {notifications.length ? notifications.map(n => (
              <button
                key={n.id}
                className={`notice-item ${n.read_at ? '' : 'unread'}`}
                onClick={() => handleNotificationClick(n)}
              >
                <b>{n.title}</b>
                <span>{n.body}</span>
                <small>{dateLabel(n.created_at)}{n.read_at ? ' · Read' : ' · Click to open'}</small>
                {n.resource_id && (
                  <span className="notice-action-badge">
                    {n.type === 'message' || n.message_id ? 'Go directly to notes chat ↗' : 'View resource notes ↗'}
                  </span>
                )}
              </button>
            )) : <p className="hint">You’re all caught up.</p>}
          </div>
          <button
            className="linkbtn"
            onClick={async () => {
              await api('/api/notifications/read-all', { method: 'PATCH', body: '{}' });
              refreshNotifications();
            }}
          >
            Mark all read
          </button>
        </Modal>
      )}

      {/* Modal: Search History */}
      {modal === 'history' && (
        <Modal title="Recent searches" close={() => setModal('')}>
          <div className="history-list">
            {history.length ? history.map(h => (
              <button key={h.id} onClick={() => { setQuery(h.query); setModal(''); setTimeout(() => submitSearch(1), 0); }}>
                <Search size={15} />
                <span>{h.query}</span>
                <small>{dateLabel(h.created_at)}</small>
              </button>
            )) : <p className="hint">Your searches will appear here when you search while signed in.</p>}
          </div>
          {history.length > 0 && (
            <button className="secondary" onClick={async () => { await api('/api/search/history', { method: 'DELETE' }); setHistory([]); }}>
              Clear history
            </button>
          )}
        </Modal>
      )}

      {/* Modal: Administration */}
      {modal === 'admin' && (
        <Modal title="Administration & System Control" close={() => setModal('')} wide>
          <AdminPanel
            adminData={adminData}
            courses={courses}
            departments={departments}
            metrics={metrics}
            onRefreshAdmin={openAdmin}
            onRebuildIndex={runRebuild}
            onOpenResource={openResource}
            toast={toast}
          />
        </Modal>
      )}

      {notice && <div className="toast"><Check size={16} />{notice}</div>}
    </div>
  );
}

// Interactive In-Browser Slide Deck Viewer
function InteractiveSlideDeck({ content, title, subject }) {
  const slides = useMemo(() => {
    if (!content) return [];
    if (content.includes('=== SLIDE')) {
      const rawSlides = content.split(/===\s*SLIDE\s*\d+\s*:\s*/i);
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
      const parts = content.split(/^##\s+/m);
      const parsed = [];
      for (const p of parts) {
        if (!p.trim()) continue;
        const lines = p.split('\n');
        const slideTitle = lines[0].trim();
        const slideBody = lines.slice(1).join('\n').trim();
        if (slideTitle) parsed.push({ title: slideTitle, body: slideBody });
      }
      if (parsed.length > 0) return parsed;
    }
    const paragraphs = content.split(/\n\n+/).filter(Boolean);
    return paragraphs.map((p, idx) => ({
      title: `Slide ${idx + 1}`,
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
            {cur.body.split('\n').map((line, idx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;
              if (trimmed.startsWith('•') || trimmed.startsWith('-') || /^\d+\./.test(trimmed)) {
                return (
                  <div key={idx} className="slide-bullet">
                    <span className="bullet-dot">•</span>
                    <span>{trimmed.replace(/^[•\-]\s*/, '')}</span>
                  </div>
                );
              }
              if (trimmed.startsWith('```')) return null;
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
              className={`slide-dot ${idx === currentSlide ? 'active' : ''}`}
              onClick={() => setCurrentSlide(idx)}
              title={`Jump to slide ${idx + 1}`}
              aria-label={`Jump to slide ${idx + 1}`}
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
function decodeHtmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function InlineFormatted({ text, query = '' }) {
  if (!text) return null;
  const decoded = decodeHtmlEntities(text);
  const parts = decoded.split(/(\*\*.*?\*\*|`.*?`)/g);
  return (
    <>
      {parts.map((p, idx) => {
        if (p.startsWith('**') && p.endsWith('**') && p.length >= 4) {
          return <strong key={idx}><Marked text={p.slice(2, -2)} query={query} /></strong>;
        }
        if (p.startsWith('`') && p.endsWith('`') && p.length >= 2) {
          return <code key={idx} className="notes-inline-code"><Marked text={p.slice(1, -1)} query={query} /></code>;
        }
        return <Marked key={idx} text={p} query={query} />;
      })}
    </>
  );
}

function MarkdownNotes({ text, query = '' }) {
  if (!text) return <p className="hint">No notes available.</p>;

  const blocks = useMemo(() => {
    const lines = text.split('\n');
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
        let rawCode = codeBuffer.join('\n');
        if (codeLang && rawCode.startsWith(codeLang + '\n')) {
          rawCode = rawCode.slice(codeLang.length + 1);
        }
        result.push({ type: 'code', lang: codeLang, code: decodeHtmlEntities(rawCode) });
        codeBuffer = [];
        inCode = false;
        codeLang = '';
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (trimmed.startsWith('```')) {
        if (inCode) {
          flushCode();
        } else {
          flushTable();
          inCode = true;
          codeLang = trimmed.replace('```', '').trim();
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

      if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
        result.push({ type: 'hr' });
      } else if (trimmed.startsWith('# ')) {
        result.push({ type: 'h1', text: trimmed.slice(2).trim() });
      } else if (trimmed.startsWith('## ')) {
        result.push({ type: 'h2', text: trimmed.slice(3).trim() });
      } else if (trimmed.startsWith('### ')) {
        result.push({ type: 'h3', text: trimmed.slice(4).trim() });
      } else if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
        result.push({ type: 'bullet', text: trimmed.replace(/^[•\-]\s*/, '') });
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
        if (b.type === 'hr') return <hr key={idx} className="notes-hr" />;
        if (b.type === 'h1') return <h1 key={idx} className="notes-h1"><InlineFormatted text={b.text} query={query} /></h1>;
        if (b.type === 'h2') return <h2 key={idx} className="notes-h2"><InlineFormatted text={b.text} query={query} /></h2>;
        if (b.type === 'h3') return <h3 key={idx} className="notes-h3"><InlineFormatted text={b.text} query={query} /></h3>;
        if (b.type === 'p') return <p key={idx} className="notes-p"><InlineFormatted text={b.text} query={query} /></p>;
        if (b.type === 'bullet') return (
          <div key={idx} className="notes-bullet-row">
            <span className="notes-bullet-icon">•</span>
            <span><InlineFormatted text={b.text} query={query} /></span>
          </div>
        );
        if (b.type === 'quote') return (
          <blockquote key={idx} className="notes-quote">
            <InlineFormatted text={b.text} query={query} />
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
                      {header.map((cell, cidx) => <th key={cidx}><InlineFormatted text={cell} query={query} /></th>)}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {dataRows.map((row, ridx) => (
                    <tr key={ridx}>
                      {row.map((cell, cidx) => <td key={cidx}><InlineFormatted text={cell} query={query} /></td>)}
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
}

// Resource Card component with Save / Unsave toggle (Bug 2)
function ResourceCard({ resource: r, query, isSaved, rankOpen, toggleRank, onOpen, onToggleSave }) {
  const Icon = icons[r.type] || FileText;
  return (
    <article className="card">
      <div className={`art ${['lavender', 'peach', 'mint', 'blue', 'pink', 'yellow'][r.id % 6]}`}>
        <div className="arttop">
          <span><Icon size={13} />{r.type}</span>
          <span className="resource-stars"><Star size={13} fill="currentColor" />{Number(r.average_rating || 0).toFixed(1)}</span>
          {onToggleSave && (
            <button
              className={`save-chip ${isSaved ? 'saved' : ''}`}
              onClick={e => { e.stopPropagation(); onToggleSave(); }}
              aria-label={isSaved ? 'Unsave resource' : 'Save resource'}
              title={isSaved ? 'Unsave from library' : 'Save to library'}
            >
              <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
        <Icon className="watermark" size={51} />
        <small>{r.course}</small>
      </div>
      <div className="cardbody">
        <small className="meta">{r.department} · {r.unit}</small>
        <h3 onClick={onOpen} style={{ cursor: 'pointer' }} title="Click to view notes"><Marked text={r.title} query={query} /></h3>
        <p className="card-desc" onClick={onOpen} style={{ cursor: 'pointer' }}><Marked text={r.description || r.content} query={query} /></p>
        <div className="rating">
          <b><Star size={14} fill="currentColor" />{Number(r.average_rating || 0).toFixed(1)}</b>
          <span>({r.rating_count || 0} ratings)</span>
          <small><Clock3 size={12} />{dateLabel(r.created_at)}</small>
        </div>
        {rankOpen && (
          <div className="card-explain">
            Relevance {Math.round((r.explanation?.relevance || r.relevance || 0) * 100)}% · Rating {Math.round((r.explanation?.rating ?? (r.average_rating || 0) / 5) * 100)}% · Recency {Math.round((r.explanation?.recency ?? 0) * 100)}%
            <br />
            {r.explanation?.matchedTerms?.length > 0 && `Matched: ${r.explanation.matchedTerms.join(', ')}`}
          </div>
        )}
        <div className="cardfoot">
          <span>
            <i>{(r.uploader || 'CourseVault').split(' ').map(s => s[0]).slice(-2).join('')}</i>
            {r.uploader || 'CourseVault'}
            {r.file_path && !r.file_available && <em>file unavailable</em>}
          </span>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <button onClick={toggleRank} aria-label="Explain search ranking" title="Why this result?"><MoreHorizontal size={15} /></button>
            <button className="card-view-btn" onClick={onOpen} aria-label={`View notes for ${r.title}`} title="Read notes in browser">
              <Eye size={13} /> <span>View</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function Modal({ title, close, children, wide, fullscreen, onToggleFullscreen }) {
  return (
    <div className="modal-backdrop" onClick={close}>
      <section className={`modal ${wide ? 'modal-wide' : ''} ${fullscreen ? 'modal-fullscreen' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={fullscreen ? 'Exit fullscreen' : 'Fullscreen reader'}
                style={{ padding: '6px', display: 'flex', alignItems: 'center' }}
              >
                {fullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
            )}
            <button type="button" onClick={close} aria-label="Close"><X size={18} /></button>
          </div>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}

// Bug 9 Fix: Redesigned Admin Catalog and Accounts Management UI
function AdminPanel({ adminData, courses, departments, metrics, onRefreshAdmin, onRebuildIndex, onOpenResource, toast }) {
  const [tab, setTab] = useState('users');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userSearch, setUserSearch] = useState('');
  const [newRole, setNewRole] = useState('Student');
  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('Student');
  const [editDept, setEditDept] = useState('');
  const [editSem, setEditSem] = useState(1);
  const [editingCourse, setEditingCourse] = useState(null);
  const [editCourseName, setEditCourseName] = useState('');
  const [editCourseCode, setEditCourseCode] = useState('');
  const [editCourseDept, setEditCourseDept] = useState('');
  const [editCourseSem, setEditCourseSem] = useState(1);
  const [editCourseDesc, setEditCourseDesc] = useState('');
  const [busy, setBusy] = useState(false);

  const startEditUser = (u) => {
    setEditingUser(u);
    setEditName(u.name || '');
    setEditRole(u.role || 'Student');
    setEditDept(u.department_id ? String(u.department_id) : '');
    setEditSem(u.semester ? Number(u.semester) : 1);
  };

  const startEditCourse = (c) => {
    setEditingCourse(c);
    setEditCourseName(c.name || '');
    setEditCourseCode(c.code || '');
    setEditCourseDept(c.department_id ? String(c.department_id) : '');
    setEditCourseSem(c.semester ? Number(c.semester) : 1);
    setEditCourseDesc(c.description || '');
  };
  const [statusMessage, setStatusMessage] = useState('');

  const action = async (fn, successMessage) => {
    setBusy(true);
    setStatusMessage('');
    try {
      await fn();
      if (successMessage) toast(successMessage);
      await onRefreshAdmin();
    } catch (e) {
      toast(e.message);
      setStatusMessage(e.message);
    } finally {
      setBusy(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return (adminData.users || []).filter(u => {
      const matchRole = userRoleFilter === 'All' || u.role === userRoleFilter;
      const matchSearch = !userSearch.trim() ||
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase());
      return matchRole && matchSearch;
    });
  }, [adminData.users, userRoleFilter, userSearch]);

  return (
    <div className="admin-container">
      {/* Tab Navigation */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          <Users size={15} /> User Accounts ({adminData.users?.length || 0})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'courses' ? 'active' : ''}`}
          onClick={() => setTab('courses')}
        >
          <BookOpen size={15} /> Courses Catalog ({courses.length})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'departments' ? 'active' : ''}`}
          onClick={() => setTab('departments')}
        >
          <LayoutGrid size={15} /> Departments ({departments.length})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          <ShieldAlert size={15} /> Reports ({adminData.reports?.length || 0})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'system' ? 'active' : ''}`}
          onClick={() => setTab('system')}
        >
          <Database size={15} /> System & Maintenance
        </button>
      </div>

      {statusMessage && <p className="hint">{statusMessage}</p>}

      {/* TAB 1: USERS & ACCOUNT MANAGEMENT */}
      {tab === 'users' && (
        <section>
          {/* Card: Create New Account (Bug 5, 8, 10) */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Create New User Account</h4>
              <small className="hint">Only administrators can provision accounts and assign roles</small>
            </div>
            <form
              className="admin-grid-form"
              onSubmit={e => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const payload = Object.fromEntries(f);
                action(async () => {
                  await api('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) });
                  toast(`Created ${payload.role} account for ${payload.name}`);
                  e.target.reset();
                  setNewRole('Student');
                });
              }}
            >
              <div className="form-group">
                <label>Full name</label>
                <input name="name" required placeholder="Dr. Jane Doe / John Smith" />
              </div>
              <div className="form-group">
                <label>Email address</label>
                <input
                  name="email"
                  required
                  type="email"
                  pattern="^[^\s@]+@kletech\.ac\.in$"
                  title="Email must end with @kletech.ac.in (e.g. example@kletech.ac.in)"
                  placeholder="example@kletech.ac.in"
                />
              </div>
              <div className="form-group">
                <label>Temporary password</label>
                <input name="password" required type="password" minLength={10} placeholder="Min 10 characters" />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select name="role" value={newRole} onChange={e => setNewRole(e.target.value)}>
                  <option value="Student">Student</option>
                  <option value="Staff">Staff</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              {/* Department field: Shown for Student and Staff; Hidden for Admin (Bug 10) */}
              {newRole !== 'Admin' && (
                <div className="form-group">
                  <label>Department</label>
                  <select name="department_id" required>
                    <option value="">Select department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                  </select>
                </div>
              )}

              {/* Semester field: Shown for Student ONLY; Hidden for Staff (Bug 8) and Admin (Bug 10) */}
              {newRole === 'Student' && (
                <div className="form-group">
                  <label>Semester (1–8)</label>
                  <select name="semester" required>
                    {Array.from({ length: 8 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>Semester {i + 1}</option>
                    ))}
                  </select>
                </div>
              )}

              {newRole === 'Admin' && (
                <div className="form-group full-row">
                  <small className="hint" style={{ color: '#2e7d32' }}>
                    Admin accounts operate system-wide across all departments with no semester assignment.
                  </small>
                </div>
              )}

              <div className="form-group">
                <button className="primary" disabled={busy} style={{ width: '100%', height: '38px' }}>
                  Create account
                </button>
              </div>
            </form>
          </div>

          {/* Card: Manage Existing Accounts */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>All Users ({filteredUsers.length})</h4>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="Filter by name or email…"
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '11px', border: '1px solid #e8e6ee', borderRadius: '6px' }}
                />
                <select
                  value={userRoleFilter}
                  onChange={e => setUserRoleFilter(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: '11px', border: '1px solid #e8e6ee', borderRadius: '6px' }}
                >
                  <option value="All">All roles</option>
                  <option value="Student">Students</option>
                  <option value="Staff">Staff</option>
                  <option value="Admin">Admins</option>
                </select>
              </div>
            </div>

            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Semester</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => {
                    const dept = departments.find(d => d.id === u.department_id);
                    return (
                      <tr key={u.id}>
                        <td>
                          <b>{u.name}</b>
                          <br />
                          <small style={{ color: '#888597' }}>{u.email}</small>
                        </td>
                        <td>
                          <span className={`role-badge role-${u.role.toLowerCase()}`}>{u.role}</span>
                        </td>
                        <td>
                          {u.role === 'Admin'
                            ? <small style={{ color: '#888597' }}>System-wide (All)</small>
                            : dept ? `${dept.name} (${dept.code})` : '—'}
                        </td>
                        <td>
                          {/* Staff and Admin have no semester (Bugs 8 & 10) */}
                          {u.role === 'Student' ? (u.semester ? `Semester ${u.semester}` : '—') : '—'}
                        </td>
                        <td>
                          <span className={`status-badge ${u.active ? 'status-active' : 'status-disabled'}`}>
                            {u.active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => startEditUser(u)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              title="Edit user details (name, role, department, semester)"
                            >
                              <Edit3 size={11} /> Edit
                            </button>
                            <select
                              value={u.role}
                              onChange={async e => {
                                const newRole = e.target.value;
                                try {
                                  setBusy(true);
                                  await api(`/api/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ role: newRole }) });
                                  toast(`Updated ${u.name}'s role to ${newRole}`);
                                  await onRefreshAdmin();
                                } catch (err) {
                                  toast(err.message || 'Failed to update role');
                                } finally {
                                  setBusy(false);
                                }
                              }}
                            >
                              <option value="Student">Student</option>
                              <option value="Staff">Staff</option>
                              <option value="Admin">Admin</option>
                            </select>
                            <button
                              className={`secondary ${u.active ? 'danger' : ''}`}
                              onClick={async () => {
                                if (u.active && !window.confirm(`Disable ${u.name}? They will lose access to CourseVault.`)) return;
                                if (!u.active && !window.confirm(`Re-enable ${u.name}? They will regain access.`)) return;
                                try {
                                  setBusy(true);
                                  if (u.active) {
                                    await api(`/api/admin/users/${u.id}`, { method: 'DELETE' });
                                  } else {
                                    await api(`/api/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: 1 }) });
                                  }
                                  toast(`${u.active ? 'Disabled' : 'Re-enabled'} ${u.name}`);
                                  await onRefreshAdmin();
                                } catch (e) {
                                  toast(e.message || 'Failed to update user');
                                } finally {
                                  setBusy(false);
                                }
                              }}
                            >
                              {u.active ? 'Disable' : 'Enable'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Edit User Modal */}
          {editingUser && (
            <div className="modal-backdrop" onClick={() => setEditingUser(null)} style={{ zIndex: 1200 }}>
              <section className="modal" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
                <header>
                  <h2>Edit User: {editingUser.name}</h2>
                  <button type="button" onClick={() => setEditingUser(null)} aria-label="Close"><X /></button>
                </header>
                <div className="modal-body">
                  <form onSubmit={e => {
                    e.preventDefault();
                    action(async () => {
                      const body = {
                        name: editName.trim(),
                        role: editRole,
                        department_id: editRole === 'Admin' ? null : (editDept ? Number(editDept) : null),
                        semester: editRole === 'Student' && editSem ? Number(editSem) : null
                      };
                      if (!body.name) { toast('Name is required'); return; }
                      if (editRole !== 'Admin' && !body.department_id) { toast('Department is required for Students and Staff'); return; }
                      if (editRole === 'Student' && (!body.semester || body.semester < 1 || body.semester > 8)) { toast('Semester must be between 1 and 8 for Students'); return; }
                      await api(`/api/admin/users/${editingUser.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify(body)
                      });
                      setEditingUser(null);
                    }, `Updated user ${editName} successfully!`);
                  }}>
                    <label>
                      Full Name
                      <input
                        type="text"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        required
                        maxLength={100}
                      />
                    </label>
                    <label>
                      Email Address (Read-only)
                      <input
                        type="email"
                        value={editingUser.email}
                        disabled
                        className="read-only-field"
                      />
                    </label>
                    <label>
                      Role
                      <select
                        value={editRole}
                        onChange={e => {
                          const r = e.target.value;
                          setEditRole(r);
                          if (r === 'Admin') setEditDept('');
                        }}
                      >
                        <option value="Student">Student</option>
                        <option value="Staff">Staff</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </label>
                    {editRole !== 'Admin' && (
                      <label>
                        Department
                        <select
                          value={editDept}
                          onChange={e => setEditDept(e.target.value)}
                          required
                        >
                          <option value="">Select department</option>
                          {departments.map(d => (
                            <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                          ))}
                        </select>
                      </label>
                    )}
                    {editRole === 'Student' && (
                      <label>
                        Semester (1–8)
                        <select
                          value={editSem}
                          onChange={e => setEditSem(Number(e.target.value))}
                          required
                        >
                          {Array.from({ length: 8 }, (_, i) => (
                            <option key={i + 1} value={i + 1}>Semester {i + 1}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                      <button type="submit" className="primary" disabled={busy}>Save Changes</button>
                      <button type="button" className="secondary" onClick={() => setEditingUser(null)}>Cancel</button>
                    </div>
                  </form>
                </div>
              </section>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: COURSE CATALOG */}
      {tab === 'courses' && (
        <section>
          {/* Card: Add Course */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Add New Academic Course</h4>
            </div>
            <form
              className="admin-grid-form"
              onSubmit={e => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                action(async () => {
                  await api('/api/admin/courses', { method: 'POST', body: JSON.stringify(Object.fromEntries(f)) });
                  toast('Course added to catalog');
                  e.target.reset();
                });
              }}
            >
              <div className="form-group">
                <label>Course name</label>
                <input name="name" required placeholder="e.g. Operating Systems" />
              </div>
              <div className="form-group">
                <label>Course code</label>
                <input name="code" required placeholder="e.g. CS301" />
              </div>
              <div className="form-group">
                <label>Department</label>
                <select name="department_id" required>
                  <option value="">Select department</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Semester (1–8)</label>
                <input name="semester" type="number" min={1} max={8} required placeholder="5" />
              </div>
              <div className="form-group full-row">
                <label>Description (optional)</label>
                <input name="description" placeholder="Brief overview of course syllabus…" />
              </div>
              <div className="form-group">
                <button className="primary" disabled={busy} style={{ width: '100%', height: '38px' }}>
                  Add Course
                </button>
              </div>
            </form>
          </div>

          {/* Card: Course List */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Active Courses ({courses.length})</h4>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Course Title</th>
                    <th>Department</th>
                    <th>Semester</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map(c => (
                    <tr key={c.id}>
                      <td><span className="role-badge role-student">{c.code}</span></td>
                      <td><b>{c.name}</b></td>
                      <td>{c.department}</td>
                      <td>Semester {c.semester}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => startEditCourse(c)}
                            title="Edit course details"
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            className="secondary danger"
                            onClick={() => {
                              if (window.confirm(`Delete course "${c.name}" (${c.code})?`)) {
                                action(() => api(`/api/admin/courses/${c.id}`, { method: 'DELETE' }), 'Course deleted');
                              }
                            }}
                            title="Delete course"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Edit Course Modal */}
          {editingCourse && (
            <div className="modal-backdrop" onClick={() => setEditingCourse(null)} style={{ zIndex: 1200 }}>
              <section className="modal" style={{ maxWidth: '480px' }} onClick={e => e.stopPropagation()}>
                <header>
                  <h2>Edit Course: {editingCourse.code}</h2>
                  <button type="button" onClick={() => setEditingCourse(null)} aria-label="Close"><X /></button>
                </header>
                <div className="modal-body">
                  <form onSubmit={e => {
                    e.preventDefault();
                    if (!editCourseName.trim() || !editCourseCode.trim()) {
                      toast('Course name and code are required');
                      return;
                    }
                    if (!editCourseDept) {
                      toast('Department is required');
                      return;
                    }
                    if (editCourseSem < 1 || editCourseSem > 8) {
                      toast('Semester must be between 1 and 8');
                      return;
                    }
                    action(async () => {
                      await api(`/api/admin/courses/${editingCourse.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({
                          name: editCourseName.trim(),
                          code: editCourseCode.trim().toUpperCase(),
                          department_id: Number(editCourseDept),
                          semester: Number(editCourseSem),
                          description: editCourseDesc
                        })
                      });
                      setEditingCourse(null);
                    }, `Updated course ${editCourseCode.trim().toUpperCase()}!`);
                  }}>
                    <label>
                      Course Name
                      <input
                        type="text"
                        value={editCourseName}
                        onChange={e => setEditCourseName(e.target.value)}
                        required
                        maxLength={120}
                      />
                    </label>
                    <label>
                      Course Code
                      <input
                        type="text"
                        value={editCourseCode}
                        onChange={e => setEditCourseCode(e.target.value)}
                        required
                        maxLength={30}
                      />
                    </label>
                    <label>
                      Department
                      <select
                        value={editCourseDept}
                        onChange={e => setEditCourseDept(e.target.value)}
                        required
                      >
                        <option value="">Select department</option>
                        {departments.map(d => (
                          <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Semester (1–8)
                      <select
                        value={editCourseSem}
                        onChange={e => setEditCourseSem(Number(e.target.value))}
                        required
                      >
                        {Array.from({ length: 8 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>Semester {i + 1}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Description (optional)
                      <textarea
                        value={editCourseDesc}
                        onChange={e => setEditCourseDesc(e.target.value)}
                        maxLength={2000}
                        rows={3}
                      />
                    </label>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                      <button type="submit" className="primary" disabled={busy}>Save Changes</button>
                      <button type="button" className="secondary" onClick={() => setEditingCourse(null)}>Cancel</button>
                    </div>
                  </form>
                </div>
              </section>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: DEPARTMENTS */}
      {tab === 'departments' && (
        <section>
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Add Academic Department</h4>
            </div>
            <form
              className="admin-grid-form"
              onSubmit={e => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                action(async () => {
                  await api('/api/admin/departments', { method: 'POST', body: JSON.stringify(Object.fromEntries(f)) });
                  toast('Department added');
                  e.target.reset();
                });
              }}
            >
              <div className="form-group">
                <label>Department name</label>
                <input name="name" required placeholder="e.g. Information Technology" />
              </div>
              <div className="form-group">
                <label>Department code</label>
                <input name="code" required placeholder="e.g. IT" />
              </div>
              <div className="form-group">
                <button className="primary" disabled={busy} style={{ width: '100%', height: '38px' }}>
                  Add Department
                </button>
              </div>
            </form>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Academic Departments ({departments.length})</h4>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Department Name</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map(d => (
                    <tr key={d.id}>
                      <td><span className="role-badge role-staff">{d.code}</span></td>
                      <td><b>{d.name}</b></td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="secondary"
                            onClick={() => {
                              const name = window.prompt('Department name:', d.name);
                              const code = name && window.prompt('Department code:', d.code);
                              if (name && code) {
                                action(() => api(`/api/admin/departments/${d.id}`, { method: 'PATCH', body: JSON.stringify({ name, code }) }), 'Department updated');
                              }
                            }}
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            className="secondary danger"
                            onClick={() => {
                              if (window.confirm(`Delete department "${d.name}"? Note: Departments with existing courses or accounts cannot be deleted.`)) {
                                action(() => api(`/api/admin/departments/${d.id}`, { method: 'DELETE' }), 'Department deleted');
                              }
                            }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: REPORTS */}
      {tab === 'reports' && (
        <section>
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Resource Quality & Content Reports ({adminData.reports?.length || 0})</h4>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Resource</th>
                    <th>Reason</th>
                    <th>Reporter</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {adminData.reports?.length ? adminData.reports.map(r => (
                    <tr key={r.id}>
                      <td><b>{r.resource}</b></td>
                      <td><span className="role-badge role-student">{r.reason}</span></td>
                      <td>{r.reporter}</td>
                      <td>
                        <span className={`status-badge ${r.status === 'open' ? 'status-disabled' : 'status-active'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        <select
                          value={r.status}
                          onChange={e => action(() => api(`/api/admin/reports/${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }), 'Report status updated')}
                        >
                          <option value="open">Open</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="resolved">Resolved</option>
                          <option value="dismissed">Dismissed</option>
                        </select>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: '#888597' }}>
                        No reports submitted.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: SYSTEM & MAINTENANCE */}
      {tab === 'system' && (
        <section>
          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Multi-Process & DBMS Health</h4>
              {metrics && (
                <small className="hint">
                  Indexer: <b style={{ color: metrics.workers.indexer ? '#2e7d32' : '#c53030' }}>{metrics.workers.indexer ? 'ONLINE' : 'OFFLINE'}</b> · Query handler: <b style={{ color: metrics.workers.query ? '#2e7d32' : '#c53030' }}>{metrics.workers.query ? 'ONLINE' : 'OFFLINE'}</b> · p95 search: <b>{metrics.p95Ms} ms</b>
                </small>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <button className="primary" onClick={onRebuildIndex}>
                <RefreshCw size={15} /> Rebuild Inverted Search Index
              </button>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action(async () => {
                  const d = await api('/api/admin/backups', { method: 'POST', body: '{}' });
                  toast(`Data backup created: ${d.id}`);
                })}
              >
                <Database size={15} /> Create Full Database Backup
              </button>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => action(async () => {
                  const d = await api('/api/admin/search-index/crash-check', { method: 'POST', body: '{}' });
                  toast(d.message);
                })}
              >
                <Shield size={15} /> Run OS Crash-Recovery Check
              </button>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h4>Recent Audit & System Logs</h4>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Actor</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {(adminData.audit || []).slice(0, 15).map(a => (
                    <tr key={a.id}>
                      <td><small>{dateLabel(a.created_at)}</small></td>
                      <td><b>{a.action}</b></td>
                      <td><span className="role-badge role-staff">{a.entity_type}</span></td>
                      <td>{a.actor || 'System'}</td>
                      <td><small style={{ color: '#888597' }}>{a.details}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);

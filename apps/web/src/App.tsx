import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, BookOpen, ChevronDown, CircleHelp, FileText, FolderOpen, Layers3, Menu, MessageSquare, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Sparkles, Upload, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

type AuthResponse = { user: { id: string; email: string; name: string }; accessToken: string };

function App() {
  const [question, setQuestion] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authToken, setAuthToken] = useState(localStorage.getItem('accessToken') ?? '');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [mobileNav, setMobileNav] = useState(false);
  const [activeNav, setActiveNav] = useState('Ask AI');
  const [sentQuestion, setSentQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  async function authenticate(event: FormEvent) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const response = await fetch(`${API}/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'register' ? { email, password, name } : { email, password }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? 'Authentication failed');
      const result = payload as AuthResponse;
      localStorage.setItem('accessToken', result.accessToken);
      setAuthToken(result.accessToken);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Could not connect to the API');
    } finally {
      setAuthBusy(false);
    }
  }

  async function ask(event: FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    setQuestion('');
    setSentQuestion(trimmed);
    setAnswer('Chat persistence and streaming are not connected in this foundation build yet. The AI service endpoint is available after configuring the database and Gemini key.');
  }

  if (!authToken) {
    return (
      <main className="auth-page">
        <section className="auth-aside">
          <div className="brand"><span className="brand-mark"><Sparkles size={18} /></span> northstar</div>
          <div className="auth-pitch">
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR KNOWLEDGE, IN FOCUS</div>
            <h1>Answers that<br />know where<br /><em>they came from.</em></h1>
            <p>A private, thoughtful space to ask questions across your team’s documents — with a source behind every answer.</p>
            <div className="trust-row"><ShieldCheck size={16} /> Private by design <span>·</span> Grounded in your files</div>
          </div>
          <div className="auth-aside-foot">BUILT FOR TEAMS THAT THINK DEEPLY <span>© 2026 NORTHSTAR</span></div>
        </section>
        <section className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-mark"><Sparkles size={17} /></span> northstar</div>
          <form className="auth-form" onSubmit={authenticate}>
            <div className="auth-step">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</div>
            <h2>{mode === 'login' ? 'Sign in to your workspace' : 'Create your workspace'}</h2>
            <p className="auth-subtitle">{mode === 'login' ? 'Your documents are right where you left them.' : 'Bring your documents. Find the answers inside.'}</p>
            {mode === 'register' && <label>Your name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Alex Morgan" /></label>}
            <label>Work email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@company.com" /></label>
            <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 12 : 1} placeholder={mode === 'register' ? 'At least 12 characters' : 'Enter your password'} /></label>
            {authError && <div role="alert" className="auth-error">{authError}</div>}
            <button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowDown size={16} className="button-arrow" /></button>
            <div className="auth-switch">{mode === 'login' ? 'New to Northstar?' : 'Already have a workspace?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setAuthError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></div>
            <div className="auth-legal">By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</div>
          </form>
          <div className="auth-form-foot"><CircleHelp size={15} /> Need a hand? <a href="mailto:support@example.com">Contact support</a><span>SECURE ACCESS <ShieldCheck size={14} /></span></div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {mobileNav && <button aria-label="Close navigation" className="mobile-backdrop" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand"><span className="brand-mark"><Sparkles size={17} /></span><span>northstar</span><button aria-label="Close menu" className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={17}/></button><button className="workspace-switch"><span>AC</span><ChevronDown size={14}/></button></div>
        <button className="new-chat" onClick={() => { setSentQuestion(''); setAnswer(''); setActiveNav('Ask AI'); }}><Plus size={16}/> New conversation <kbd>⌘ K</kbd></button>
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="main-nav">
          <button onClick={() => setActiveNav('Ask AI')} className={activeNav === 'Ask AI' ? 'active' : ''}><MessageSquare size={17}/> Ask AI</button>
          <button onClick={() => setActiveNav('Documents')} className={activeNav === 'Documents' ? 'active' : ''}><FileText size={17}/> Documents <span className="nav-count">0</span></button>
          <button onClick={() => setActiveNav('Collections')} className={activeNav === 'Collections' ? 'active' : ''}><FolderOpen size={17}/> Collections</button>
        </nav>
        <div className="history-heading"><span>RECENT</span><button className="icon-btn" aria-label="Search conversations"><Search size={15}/></button></div>
        <div className="history-empty">Your conversations will appear here.</div>
        <div className="sidebar-spacer"/>
        <div className="sidebar-bottom">
          <div className="storage-card"><div className="storage-top"><span>YOUR WORKSPACE</span><MoreHorizontal size={15}/></div><div className="storage-title">A little room to think.</div><div className="storage-caption">Upload a document to get started.</div><div className="storage-meter"><i/></div><div className="storage-foot">0 of 100 documents <span>0%</span></div></div>
          <button className="user-row" onClick={() => { localStorage.removeItem('accessToken'); setAuthToken(''); }}><div className="avatar">U</div><div className="user-meta"><strong>Your account</strong><small>Signed in · Sign out</small></div><MoreHorizontal size={17}/></button>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar"><button aria-label="Open navigation" className="icon-btn mobile-menu" onClick={() => setMobileNav(true)}><Menu size={19}/></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{activeNav}</strong></div><div className="topbar-right"><button className="help-button"><CircleHelp size={16}/> Help center</button><button className="avatar small">U</button></div></header>
        {activeNav === 'Ask AI' ? <section className="chat-area">
          {!sentQuestion ? <div className="welcome">
            <div className="welcome-icon"><Sparkles size={19}/></div><div className="welcome-overline">YOUR KNOWLEDGE, IN FOCUS</div>
            <h1>Good ideas start<br/>with a <em>better question.</em></h1>
            <p>Ask across your documents. Every answer comes back<br className="desktop-break"/> with the sources to help you go deeper.</p>
            <div className="suggestions">
              <button onClick={() => setQuestion('What are the key themes in my documents?')}><span className="suggestion-icon mint"><Layers3 size={16}/></span><span><b>Find the big picture</b><small>What themes appear across my docs?</small></span><ArrowUp size={15}/></button>
              <button onClick={() => setQuestion('Summarize the latest research I uploaded.')}><span className="suggestion-icon peach"><BookOpen size={16}/></span><span><b>Get up to speed</b><small>Summarize something I uploaded</small></span><ArrowUp size={15}/></button>
            </div>
          </div> : <div className="conversation">
            <div className="user-question"><div className="avatar tiny">U</div><p>{sentQuestion}</p></div>
            <div className="assistant-answer"><div className="assistant-icon"><Sparkles size={15}/></div><div><div className="answer-label">NORTHSTAR <span>·</span> JUST NOW</div><p>{answer}</p></div></div>
          </div>}
          <div className="composer-wrap"><form className="composer" onSubmit={ask}><textarea aria-label="Ask about your documents" value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} placeholder="Ask anything about your documents…" rows={2}/><div className="composer-actions"><button type="button" className="attach-button" onClick={() => setActiveNav('Documents')}><Plus size={16}/> Add sources <ChevronDown size={13}/></button><span className="composer-hint">↵ to send · ⇧↵ for new line</span><button className="send-button" aria-label="Send question" disabled={!question.trim()}><ArrowUp size={17}/></button></div></form><div className="privacy-note"><ShieldCheck size={13}/> Answers are grounded in your sources <span>·</span> Your data stays yours</div></div>
        </section> : <section className="workspace-placeholder"><div className="welcome-icon"><FileText size={19}/></div><div className="welcome-overline">{activeNav.toUpperCase()}</div><h1>Your library is<br/><em>ready to grow.</em></h1><p>Document management is the next integration milestone.<br/>The secure workspace foundation is in place.</p><button className="primary-button" onClick={() => setActiveNav('Ask AI')}><Upload size={16}/> Back to your workspace</button></section>}
        <footer className="main-footer"><span>MADE FOR THE WAY YOU THINK</span><div><button aria-label="Settings"><Settings2 size={15}/></button><span>Thoughtful AI, grounded in your knowledge.</span><span className="footer-version">EARLY ACCESS <i/></span></div></footer>
      </section>
    </main>
  );
}

export default App;

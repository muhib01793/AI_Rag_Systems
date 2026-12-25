import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { apiFetch, type ConversationItem } from '../lib/api';
import { useAuthStore } from '../store/authStore';

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, refreshToken, clearSession, theme, toggleTheme } = useAuthStore();
  const navigate = useNavigate();

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => apiFetch<ConversationItem[]>('/conversations'),
  });

  async function handleLogout() {
    try {
      if (refreshToken) {
        await apiFetch('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      clearSession();
      navigate('/login');
    }
  }

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/chat', label: 'Ask AI', icon: MessageSquare },
    { to: '/documents', label: 'Documents', icon: FileText },
    { to: '/collections', label: 'Collections', icon: FolderOpen },
    { to: '/usage', label: 'Usage', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const initials = (user?.name ?? 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#fbfcfb] text-[#202326] dark:bg-zinc-950 dark:text-zinc-100">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 flex flex-col border-r border-[#e9ece8] bg-[#f5f7f4] dark:border-zinc-800 dark:bg-zinc-900 transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <Link to="/dashboard" className="flex items-center gap-2.5 font-semibold tracking-tight text-base">
            <span className="w-8 h-8 rounded-lg bg-[#244f3d] text-[#eef8ed] grid place-items-center">
              <Sparkles size={16} />
            </span>
            <span>northstar</span>
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 lg:hidden"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-3 mb-4">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate('/chat');
            }}
            className="w-full h-9 rounded-lg border border-[#e3e8e2] bg-white dark:bg-zinc-800 dark:border-zinc-700 px-3 flex items-center gap-2 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-750"
          >
            <Plus size={15} className="text-[#55765d] dark:text-emerald-400" />
            <span>New conversation</span>
          </button>
        </div>

        <div className="px-4 mb-1.5 text-[10px] font-bold tracking-widest text-[#9ca39c]">WORKSPACE</div>
        <nav className="px-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#e8eee8] text-[#315840] font-semibold dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'text-[#616962] hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/5'
                  }`
                }
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="px-4 mt-6 mb-1.5 text-[10px] font-bold tracking-widest text-[#9ca39c]">RECENT CHATS</div>
        <div className="flex-1 overflow-y-auto px-3 space-y-0.5">
          {conversations.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#9ca39c]">Your conversations will appear here.</p>
          ) : (
            conversations.slice(0, 12).map((conv) => (
              <NavLink
                key={conv.id}
                to={`/chat/${conv.id}`}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block truncate px-3 py-1.5 rounded-md text-xs transition-colors ${
                    isActive
                      ? 'bg-[#e8eee8] text-[#315840] font-medium dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'text-[#616962] hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/5'
                  }`
                }
              >
                {conv.title}
              </NavLink>
            ))
          )}
        </div>

        <div className="p-3 border-t border-[#e9ece8] dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#dce7dc] text-[#315840] dark:bg-emerald-900 dark:text-emerald-200 grid place-items-center text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{user?.name ?? 'User'}</div>
                <div className="text-[11px] text-[#8c938c] truncate">{user?.email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-md text-[#727a73] hover:bg-black/5 dark:hover:bg-white/5"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-[#edf0ec] dark:border-zinc-800 px-4 lg:px-7 flex items-center justify-between bg-white/80 dark:bg-zinc-950/80 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 lg:hidden"
            >
              <Menu size={18} />
            </button>
            <span className="text-xs text-[#8c938c]">Enterprise Knowledge Workspace</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-300"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

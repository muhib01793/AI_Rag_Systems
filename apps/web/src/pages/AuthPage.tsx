import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { apiFetch, type AuthResponse } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../components/Toast';

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function AuthPage({ initialMode }: { initialMode: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useToastStore((s) => s.push);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'login' || mode === 'register') {
        const res = await apiFetch<AuthResponse>(`/auth/${mode}`, {
          method: 'POST',
          body: JSON.stringify(mode === 'register' ? { email, password, name } : { email, password }),
        });
        setSession(res.user, res.accessToken, res.refreshToken);
        pushToast('success', mode === 'login' ? 'Welcome back!' : 'Workspace created!');
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfo(res.message);
      } else {
        const res = await apiFetch<{ message: string }>('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token: resetToken, newPassword: password }),
        });
        pushToast('success', res.message);
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-white dark:bg-zinc-950">
      <section className="hidden lg:flex flex-col justify-between bg-[#f1f3ed] dark:bg-zinc-900 p-12">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-lg">
          <span className="w-8 h-8 rounded-lg bg-[#244f3d] text-[#eef8ed] grid place-items-center">
            <Sparkles size={17} />
          </span>
          <span>northstar</span>
        </Link>
        <div className="max-w-md">
          <p className="text-xs font-bold tracking-widest text-[#516c5a] dark:text-emerald-400 mb-4">
            YOUR KNOWLEDGE, IN FOCUS
          </p>
          <h1 className="font-serif text-5xl leading-[1.06] tracking-tight mb-5">
            Answers that know where <em className="text-[#668570]">they came from.</em>
          </h1>
          <p className="text-sm text-[#6b726b] dark:text-zinc-400 leading-relaxed mb-6">
            A private, enterprise workspace to search and converse with your documents — with verifiable citations
            behind every answer.
          </p>
          <div className="flex items-center gap-2 text-xs text-[#67736b] dark:text-zinc-400">
            <ShieldCheck size={16} className="text-[#28533f] dark:text-emerald-400" />
            Private by design · Grounded in your files
          </div>
        </div>
        <div className="text-[11px] tracking-wider text-[#889088]">© 2026 NORTHSTAR ENTERPRISE</div>
      </section>

      <section className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="text-[11px] font-bold tracking-widest text-[#709079] uppercase mb-2">
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Get started'}
            {mode === 'forgot' && 'Account recovery'}
            {mode === 'reset' && 'Set new password'}
          </div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">
            {mode === 'login' && 'Sign in to your workspace'}
            {mode === 'register' && 'Create your workspace'}
            {mode === 'forgot' && 'Reset your password'}
            {mode === 'reset' && 'Enter reset token'}
          </h2>
          <p className="text-xs text-[#898f8c] mb-6">
            {mode === 'login' && 'Your documents are right where you left them.'}
            {mode === 'register' && 'Bring your documents. Find the answers inside.'}
            {mode === 'forgot' && 'Enter your email to request a password reset token.'}
            {mode === 'reset' && 'Paste your reset token and choose a new password.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <label className="block text-xs font-semibold">
                Your name
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="mt-1.5 w-full rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none focus:border-[#28533f]"
                />
              </label>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <label className="block text-xs font-semibold">
                Work email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-1.5 w-full rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none focus:border-[#28533f]"
                />
              </label>
            )}

            {mode === 'reset' && (
              <label className="block text-xs font-semibold">
                Reset token
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="mt-1.5 w-full rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none focus:border-[#28533f]"
                />
              </label>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'reset') && (
              <label className="block text-xs font-semibold">
                {mode === 'reset' ? 'New password' : 'Password'}
                <input
                  type="password"
                  required
                  minLength={mode === 'login' ? 1 : 12}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 12 characters'}
                  className="mt-1.5 w-full rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm outline-none focus:border-[#28533f]"
                />
              </label>
            )}

            {error && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 text-rose-800 px-3 py-2 text-xs">
                {error}
              </div>
            )}
            {info && (
              <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2 text-xs">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 rounded-lg bg-[#28533f] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#204632] disabled:opacity-50"
            >
              <span>
                {busy
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Sign in'
                    : mode === 'register'
                      ? 'Create account'
                      : mode === 'forgot'
                        ? 'Send reset instructions'
                        : 'Update password'}
              </span>
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-2 text-center text-xs text-[#7c837c]">
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => setMode('forgot')} className="hover:underline">
                  Forgot your password?
                </button>
                <div>
                  New to Northstar?{' '}
                  <button type="button" onClick={() => setMode('register')} className="text-[#28533f] font-semibold">
                    Create an account
                  </button>
                </div>
              </>
            )}
            {mode === 'register' && (
              <div>
                Already have a workspace?{' '}
                <button type="button" onClick={() => setMode('login')} className="text-[#28533f] font-semibold">
                  Sign in
                </button>
              </div>
            )}
            {(mode === 'forgot' || mode === 'reset') && (
              <div className="flex justify-center gap-4">
                <button type="button" onClick={() => setMode('login')} className="text-[#28533f] font-semibold">
                  Back to sign in
                </button>
                {mode === 'forgot' && (
                  <button type="button" onClick={() => setMode('reset')} className="hover:underline">
                    Have a token?
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

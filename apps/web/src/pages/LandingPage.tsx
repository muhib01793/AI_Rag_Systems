import { Link } from 'react-router-dom';
import { ArrowRight, FileCheck2, Lock, MessageSquareText, Sparkles, Zap } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#202326] dark:bg-zinc-950 dark:text-zinc-100 flex flex-col">
      <header className="border-b border-[#e9ece8] dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold text-lg tracking-tight">
            <span className="w-8 h-8 rounded-lg bg-[#244f3d] text-[#eef8ed] grid place-items-center">
              <Sparkles size={17} />
            </span>
            <span>northstar</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#315840] dark:text-emerald-300 hover:bg-black/5 dark:hover:bg-white/5"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#28533f] text-white hover:bg-[#204632]"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-6 py-20 w-full">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#edf4ed] text-[#315840] dark:bg-emerald-950 dark:text-emerald-300 text-xs font-semibold tracking-wide mb-6">
            <Sparkles size={13} /> ENTERPRISE RAG KNOWLEDGE PLATFORM
          </div>
          <h1 className="text-4xl sm:text-6xl font-serif tracking-tight leading-[1.08] mb-6">
            Answers that know where <span className="text-[#668570] italic">they came from.</span>
          </h1>
          <p className="text-lg text-[#666d66] dark:text-zinc-400 leading-relaxed mb-10 max-w-2xl">
            Upload your PDFs and technical documents, organize them into collections, and ask questions with
            real-time Gemini streaming and verifiable page-level citations.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#28533f] text-white font-medium hover:bg-[#204632]"
            >
              Create workspace <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#dce2dc] dark:border-zinc-800 bg-white dark:bg-zinc-900 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Sign in to workspace
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-6 mt-20">
          <div className="p-6 rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <div className="w-10 h-10 rounded-lg bg-[#edf4ed] text-[#315840] dark:bg-emerald-950 dark:text-emerald-300 grid place-items-center mb-4">
              <FileCheck2 size={20} />
            </div>
            <h3 className="font-semibold mb-2">Automated Ingestion</h3>
            <p className="text-sm text-[#6d746d] dark:text-zinc-400 leading-relaxed">
              Background BullMQ pipelines extract text, preserve page numbers, chunk intelligently, and index
              embeddings into pgvector.
            </p>
          </div>
          <div className="p-6 rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <div className="w-10 h-10 rounded-lg bg-[#edf4ed] text-[#315840] dark:bg-emerald-950 dark:text-emerald-300 grid place-items-center mb-4">
              <MessageSquareText size={20} />
            </div>
            <h3 className="font-semibold mb-2">Grounded Streaming Chat</h3>
            <p className="text-sm text-[#6d746d] dark:text-zinc-400 leading-relaxed">
              Server-Sent Events stream Gemini responses token-by-token with clickable source citations and
              snippet previews.
            </p>
          </div>
          <div className="p-6 rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <div className="w-10 h-10 rounded-lg bg-[#edf4ed] text-[#315840] dark:bg-emerald-950 dark:text-emerald-300 grid place-items-center mb-4">
              <Lock size={20} />
            </div>
            <h3 className="font-semibold mb-2">Strict Ownership & Security</h3>
            <p className="text-sm text-[#6d746d] dark:text-zinc-400 leading-relaxed">
              Every query and vector lookup is strictly scoped to your user account, backed by Argon2id and
              rotating refresh tokens.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#e9ece8] dark:border-zinc-800 py-6 px-6 text-center text-xs text-[#8c938c] flex items-center justify-center gap-2">
        <Zap size={13} /> Powered by NestJS, FastAPI, pgvector &amp; Google Gemini
      </footer>
    </div>
  );
}

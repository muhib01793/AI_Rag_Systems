import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, FileText, FolderOpen, MessageSquare, Plus, Upload } from 'lucide-react';
import { apiFetch, type DocumentItem } from '../lib/api';

interface DashboardStats {
  documents: {
    total: number;
    completed: number;
    pending: number;
    queued: number;
    processing: number;
    failed: number;
    totalChunks: number;
  };
  conversations: { total: number };
  collections: { total: number };
  recentDocuments: DocumentItem[];
  recentActivity: Array<{
    id: string;
    action: string;
    resourceType: string;
    resourceId: string | null;
    createdAt: string;
  }>;
}

export function DashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => apiFetch<DashboardStats>('/dashboard/stats'),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950 p-6 text-sm text-rose-800 dark:text-rose-200">
        Failed to load dashboard statistics: {error instanceof Error ? error.message : 'Unknown error'}
      </div>
    );
  }

  const stats = data!;
  const cards = [
    { label: 'Total Documents', value: stats.documents.total, icon: FileText, sub: `${stats.documents.totalChunks} indexed chunks` },
    { label: 'Processed', value: stats.documents.completed, icon: CheckCircle2, sub: `${stats.documents.pending} pending` },
    { label: 'Failed', value: stats.documents.failed, icon: AlertTriangle, sub: 'Retryable from library' },
    { label: 'Conversations', value: stats.conversations.total, icon: MessageSquare, sub: `${stats.collections.total} collections` },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Workspace Overview</h1>
          <p className="text-xs text-[#7c837c] mt-1">Real-time status of your knowledge base and AI activity</p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/documents"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <Upload size={14} /> Upload Document
          </Link>
          <Link
            to="/chat"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#28533f] text-white text-xs font-medium hover:bg-[#204632]"
          >
            <Plus size={14} /> Ask AI
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-5 rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between text-xs text-[#7c837c] mb-3">
                <span>{card.label}</span>
                <Icon size={16} className="text-[#315840] dark:text-emerald-400" />
              </div>
              <div className="text-3xl font-semibold tracking-tight">{card.value}</div>
              <div className="text-[11px] text-[#8c938c] mt-1">{card.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Recent Documents</h2>
            <Link to="/documents" className="text-xs text-[#315840] dark:text-emerald-400 hover:underline">
              View all
            </Link>
          </div>
          {stats.recentDocuments.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8c938c]">
              No documents uploaded yet. Upload a PDF or TXT file to begin.
            </div>
          ) : (
            <div className="divide-y divide-[#edf0ec] dark:divide-zinc-800">
              {stats.recentDocuments.map((doc) => (
                <Link
                  key={doc.id}
                  to={`/documents/${doc.id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{doc.name}</div>
                    <div className="text-[11px] text-[#8c938c]">
                      {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.chunkCount} chunks
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      doc.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : doc.status === 'FAILED'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {doc.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Recent Activity</h2>
            <Clock size={15} className="text-[#8c938c]" />
          </div>
          {stats.recentActivity.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8c938c]">No recent activity recorded.</div>
          ) : (
            <div className="divide-y divide-[#edf0ec] dark:divide-zinc-800">
              {stats.recentActivity.map((act) => (
                <div key={act.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-medium">{act.action}</span>
                    <span className="text-[#8c938c] ml-2">{act.resourceType}</span>
                  </div>
                  <span className="text-[11px] text-[#8c938c]">
                    {new Date(act.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FolderOpen size={18} className="text-[#315840] dark:text-emerald-400" />
          <div>
            <div className="text-xs font-semibold">Organize with Collections</div>
            <div className="text-[11px] text-[#8c938c]">Group documents by project or department to scope AI answers.</div>
          </div>
        </div>
        <Link
          to="/collections"
          className="px-3.5 py-1.5 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          Manage Collections
        </Link>
      </div>
    </div>
  );
}

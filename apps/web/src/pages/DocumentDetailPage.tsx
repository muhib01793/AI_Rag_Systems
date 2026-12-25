import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, RefreshCw, Trash2 } from 'lucide-react';
import { API_BASE, apiFetch, type DocumentItem } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../components/Toast';

interface DocumentDetail extends DocumentItem {
  ingestionJobs: Array<{
    id: string;
    status: string;
    attempts: number;
    maxAttempts: number;
    error: string | null;
    createdAt: string;
  }>;
  chunks: Array<{
    id: string;
    pageNumber: number | null;
    content: string;
  }>;
}

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const accessToken = useAuthStore((s) => s.accessToken);

  const { data: doc, isLoading, isError, error } = useQuery({
    queryKey: ['document', id],
    queryFn: () => apiFetch<DocumentDetail>(`/documents/${id}`),
    enabled: Boolean(id),
  });

  const retryMutation = useMutation({
    mutationFn: () => apiFetch(`/documents/${id}/retry`, { method: 'POST' }),
    onSuccess: () => {
      pushToast('success', 'Ingestion re-queued');
      void queryClient.invalidateQueries({ queryKey: ['document', id] });
    },
    onError: (err) => pushToast('error', err instanceof Error ? err.message : 'Retry failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch(`/documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      pushToast('success', 'Document deleted');
      navigate('/documents');
    },
    onError: (err) => pushToast('error', err instanceof Error ? err.message : 'Delete failed'),
  });

  async function handleDownload() {
    if (!doc) return;
    const res = await fetch(`${API_BASE}/documents/${doc.id}/download`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      pushToast('error', 'Failed to download file');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) return <div className="p-8 text-xs text-[#8c938c]">Loading document details…</div>;
  if (isError || !doc) {
    return (
      <div className="p-6 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800">
        {error instanceof Error ? error.message : 'Document not found'}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/documents" className="p-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800">
            <ArrowLeft size={15} />
          </Link>
          <div>
            <h1 className="text-xl font-semibold">{doc.name}</h1>
            <p className="text-xs text-[#7c837c]">
              {doc.mimeType} · {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.pageCount ?? '?'} pages · {doc.chunkCount} chunks
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 text-xs font-medium"
          >
            <Download size={14} /> Download
          </button>
          <button
            type="button"
            onClick={() => retryMutation.mutate()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 text-xs font-medium"
          >
            <RefreshCw size={14} /> Re-ingest
          </button>
          <button
            type="button"
            onClick={() => deleteMutation.mutate()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {doc.failure && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950 p-4 text-xs text-rose-800 dark:text-rose-200">
          <strong>Ingestion error:</strong> {doc.failure}
        </div>
      )}

      <section className="rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold mb-3">Ingestion Jobs</h2>
        {doc.ingestionJobs.length === 0 ? (
          <p className="text-xs text-[#8c938c]">No ingestion jobs recorded.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {doc.ingestionJobs.map((job) => (
              <div key={job.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#f5f7f4] dark:bg-zinc-800/50">
                <div>
                  <span className="font-semibold">{job.status}</span>
                  <span className="text-[#8c938c] ml-2">
                    Attempts: {job.attempts}/{job.maxAttempts}
                  </span>
                  {job.error && <span className="text-rose-600 ml-2">{job.error}</span>}
                </div>
                <span className="text-[#8c938c]">{new Date(job.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold mb-3">Extracted Chunk Preview (First {doc.chunks.length})</h2>
        {doc.chunks.length === 0 ? (
          <p className="text-xs text-[#8c938c]">No indexed chunks available yet.</p>
        ) : (
          <div className="space-y-3">
            {doc.chunks.map((chunk, idx) => (
              <div key={chunk.id} className="p-3.5 rounded-lg border border-[#edf0ec] dark:border-zinc-800 text-xs leading-relaxed">
                <div className="text-[10px] font-bold text-[#709079] uppercase mb-1">
                  Chunk {idx + 1} {chunk.pageNumber ? `· Page ${chunk.pageNumber}` : ''}
                </div>
                <p className="text-[#4d554e] dark:text-zinc-300 whitespace-pre-wrap">{chunk.content}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

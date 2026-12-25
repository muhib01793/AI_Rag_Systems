import { useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FileText, RefreshCw, Search, Trash2, UploadCloud } from 'lucide-react';
import { API_BASE, apiFetch, type CollectionItem, type DocumentItem } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../components/Toast';

interface DocumentsResponse {
  items: DocumentItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function DocumentsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'sizeBytes'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const accessToken = useAuthStore((s) => s.accessToken);

  const params = new URLSearchParams({
    page: String(page),
    limit: '10',
    sortBy,
    sortOrder,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(status ? { status } : {}),
    ...(collectionId ? { collectionId } : {}),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['documents', search, status, collectionId, sortBy, sortOrder, page],
    queryFn: () => apiFetch<DocumentsResponse>(`/documents?${params.toString()}`),
    refetchInterval: (query) => {
      const hasPending = query.state.data?.items.some((d) => d.status === 'QUEUED' || d.status === 'PROCESSING');
      return hasPending ? 4000 : false;
    },
  });

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: () => apiFetch<CollectionItem[]>('/collections'),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return apiFetch<{ document: DocumentItem }>('/documents/upload', { method: 'POST', body: form });
    },
    onSuccess: () => {
      pushToast('success', 'Document uploaded and queued for ingestion');
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => pushToast('error', err instanceof Error ? err.message : 'Upload failed'),
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/documents/${id}/retry`, { method: 'POST' }),
    onSuccess: () => {
      pushToast('success', 'Document re-queued for processing');
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
    onError: (err) => pushToast('error', err instanceof Error ? err.message : 'Retry failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      pushToast('success', 'Document deleted');
      void queryClient.invalidateQueries({ queryKey: ['documents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => pushToast('error', err instanceof Error ? err.message : 'Delete failed'),
  });

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => uploadMutation.mutate(file));
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  async function handleDownload(doc: DocumentItem) {
    try {
      const res = await fetch(`${API_BASE}/documents/${doc.id}/download`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Download failed');
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
        <p className="text-xs text-[#7c837c] mt-1">Upload PDF or TXT files (up to 20 MiB) for RAG indexing</p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragging
            ? 'border-[#28533f] bg-[#edf4ed] dark:bg-emerald-950/30'
            : 'border-[#dce2dc] dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-[#86a18d]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.txt,application/pdf,text/plain"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <UploadCloud size={28} className="mx-auto mb-2 text-[#315840] dark:text-emerald-400" />
        <div className="text-sm font-medium">
          {uploadMutation.isPending ? 'Uploading…' : 'Drag and drop PDF or TXT files here, or click to browse'}
        </div>
        <div className="text-xs text-[#8c938c] mt-1">Maximum file size: 20 MiB · Stored securely in MinIO</div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8c938c]" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search documents by name…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs"
        >
          <option value="">All statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="PROCESSING">Processing</option>
          <option value="QUEUED">Queued</option>
          <option value="FAILED">Failed</option>
        </select>
        <select
          value={collectionId}
          onChange={(e) => {
            setCollectionId(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs"
        >
          <option value="">All collections</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [by, ord] = e.target.value.split(':') as ['createdAt' | 'name' | 'sizeBytes', 'asc' | 'desc'];
            setSortBy(by);
            setSortOrder(ord);
          }}
          className="px-3 py-2 rounded-lg border border-[#e4e8e4] dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs"
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="name:asc">Name (A-Z)</option>
          <option value="sizeBytes:desc">Largest first</option>
        </select>
      </div>

      <div className="rounded-xl border border-[#e6eae4] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-xs text-[#8c938c]">Loading documents…</div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={28} className="mx-auto mb-2 text-[#8c938c]" />
            <div className="text-sm font-medium">No documents found</div>
            <p className="text-xs text-[#8c938c] mt-1">Upload a document above or adjust your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f7f4] dark:bg-zinc-800/60 text-[#6d746d] dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Size</th>
                  <th className="px-4 py-3 font-semibold">Chunks</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Uploaded</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf0ec] dark:divide-zinc-800">
                {data.items.map((doc) => (
                  <tr key={doc.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <td className="px-4 py-3 font-medium">
                      <Link to={`/documents/${doc.id}`} className="hover:underline text-[#315840] dark:text-emerald-300">
                        {doc.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[#7c837c]">{(doc.sizeBytes / 1024).toFixed(1)} KB</td>
                    <td className="px-4 py-3 text-[#7c837c]">{doc.chunkCount}</td>
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3 text-[#7c837c]">{new Date(doc.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/documents/${doc.id}`}
                          title="View details"
                          className="p-1.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          <Eye size={14} />
                        </Link>
                        <button
                          type="button"
                          title="Download original"
                          onClick={() => handleDownload(doc)}
                          className="p-1.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          <Download size={14} />
                        </button>
                        {doc.status === 'FAILED' && (
                          <button
                            type="button"
                            title="Retry ingestion"
                            onClick={() => retryMutation.mutate(doc.id)}
                            className="p-1.5 rounded text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950"
                          >
                            <RefreshCw size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete document"
                          onClick={() => deleteMutation.mutate(doc.id)}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#7c837c]">
          <span>
            Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded border border-[#e4e8e4] dark:border-zinc-800 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded border border-[#e4e8e4] dark:border-zinc-800 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

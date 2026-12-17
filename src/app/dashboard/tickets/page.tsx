'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Ticket, RefreshCw, X, AlertCircle } from 'lucide-react';

interface ServiceTicket {
  id: string;
  title: string;
  client_name: string;
  priority: string;
  status: string;
  created_at?: string;
}

const initialForm = { title: '', client_name: '', priority: 'Medium', status: 'Open' };

export default function TicketsPage() {
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/tickets', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load tickets.');
      setTickets(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchTickets(); }, [fetchTickets]);

  const createTicket = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          title: formData.title.trim(),
          client_name: formData.client_name.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to create ticket.');
      setTickets((current) => [result.data, ...current]);
      setShowModal(false);
      setFormData(initialForm);
      setNotice('Service ticket created successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create ticket.');
    } finally {
      setSaving(false);
    }
  };

  const priorityClass = (priority: string) => {
    if (priority === 'Urgent') return 'border-rose-200 bg-rose-50 text-rose-700';
    if (priority === 'High') return 'border-amber-200 bg-amber-50 text-amber-700';
    if (priority === 'Low') return 'border-slate-200 bg-slate-100 text-slate-600';
    return 'border-indigo-200 bg-indigo-50 text-indigo-700';
  };

  return (
    <main className="min-h-screen bg-slate-50 p-3 text-slate-800 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 sm:text-2xl"><Ticket className="h-6 w-6 text-teal-600" /> IT Service Desk</h1>
            <p className="mt-1 text-sm text-slate-500">Create, track and prioritize customer support incidents.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void fetchTickets()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
            <button onClick={() => { setError(''); setShowModal(true); }} className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"><Plus className="h-4 w-4" /> Create ticket</button>
          </div>
        </header>

        {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><AlertCircle className="h-4 w-4 shrink-0" />{error}<button className="ml-auto" onClick={() => setError('')} aria-label="Dismiss error"><X className="h-4 w-4" /></button></div>}
        {notice && <div role="status" className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-900">{notice}</div>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading service tickets…</div>
            : tickets.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">No service tickets have been created yet.</div>
            : <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <tr><th className="px-5 py-3">Ticket</th><th className="px-5 py-3">Client</th><th className="px-5 py-3">Priority</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Created</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tickets.map((ticket) => <tr key={ticket.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-900">{ticket.title}</td>
                    <td className="px-5 py-4 text-slate-600">{ticket.client_name}</td>
                    <td className="px-5 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${priorityClass(ticket.priority)}`}>{ticket.priority}</span></td>
                    <td className="px-5 py-4 text-slate-600">{ticket.status === 'In_Progress' ? 'In Progress' : ticket.status}</td>
                    <td className="px-5 py-4 text-xs text-slate-500">{ticket.created_at ? new Date(ticket.created_at).toLocaleDateString() : '—'}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>}
        </section>
      </div>

      {showModal && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
        <form onSubmit={createTicket} className="my-auto w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3"><h2 className="text-lg font-extrabold text-slate-900">Create service ticket</h2><button type="button" onClick={() => setShowModal(false)} aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
          <label className="block space-y-1.5 text-xs font-bold text-slate-600">Ticket title<input required maxLength={180} value={formData.title} onChange={(event) => setFormData({ ...formData, title: event.target.value })} placeholder="Describe the issue" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:ring-2 focus:ring-teal-600" /></label>
          <label className="block space-y-1.5 text-xs font-bold text-slate-600">Client company<input required maxLength={160} value={formData.client_name} onChange={(event) => setFormData({ ...formData, client_name: event.target.value })} placeholder="Client company name" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:ring-2 focus:ring-teal-600" /></label>
          <label className="block space-y-1.5 text-xs font-bold text-slate-600">Priority<select value={formData.priority} onChange={(event) => setFormData({ ...formData, priority: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800"><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Urgent">Urgent</option></select></label>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4"><button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60">{saving ? 'Creating…' : 'Create ticket'}</button></div>
        </form>
      </div>}
    </main>
  );
}

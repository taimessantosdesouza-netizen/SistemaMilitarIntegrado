import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function NotificationCenter({ currentUser }) {
  const id = currentUser?.id;
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const root = useRef(null);

  const refresh = useCallback(async () => {
    if (!supabase || !id) return;
    const request = ++sequence.current;
    const [list, count] = await Promise.all([
      supabase.from('pm_notifications').select('id,title,message,type,is_read,created_at').eq('recipient_id', id).order('created_at', { ascending: false }).limit(50),
      supabase.from('pm_notifications').select('id', { count: 'exact', head: true }).eq('recipient_id', id).eq('is_read', false)
    ]);
    if (request !== sequence.current) return;
    setLoading(false);
    if (list.error || count.error) { setError('Não foi possível carregar as notificações.'); return; }
    setItems(list.data || []);
    setUnread(count.count || 0);
    setError('');
  }, [id]);

  useEffect(() => {
    setItems([]); setUnread(0); setLoading(true); setOpen(false);
    if (!supabase || !id) return;
    const channel = supabase.channel(`sigp-notifications-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pm_notifications', filter: `recipient_id=eq.${id}` }, refresh)
      .subscribe(status => { if (status === 'SUBSCRIBED') refresh(); });
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => { ++sequence.current; clearInterval(timer); supabase.removeChannel(channel); };
  }, [id, refresh]);

  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!root.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  async function markRead(notificationId) {
    if (!supabase || !id || busy) return;
    setBusy(true);
    try {
      let query = supabase.from('pm_notifications').update({ is_read: true, read_at: new Date().toISOString() }).eq('recipient_id', id).eq('is_read', false);
      if (notificationId) query = query.eq('id', notificationId);
      const { error } = await query;
      if (error) { setError('Não foi possível marcar como lida.'); return; }
      await refresh();
    } finally { setBusy(false); }
  }

  if (!id) return null;
  return (
    <div ref={root} className="relative">
      <button type="button" aria-label={`Notificações: ${unread} não lidas`} aria-expanded={open} onClick={() => { setOpen(!open); if (!open) refresh(); }} className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-blue-400">
        <Bell className="w-5 h-5" />
        {unread > 0 && <span className="absolute -top-2 -right-2 min-w-[20px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold text-center">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && <section aria-label="Central de notificações" className="fixed sm:absolute top-20 sm:top-full left-3 right-3 sm:left-auto sm:right-0 sm:w-96 sm:mt-3 z-50 bg-slate-950 border border-blue-500/40 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-blue-500/20">
          <div><h2 className="text-sm font-bold text-white">Notificações</h2><p className="text-xs text-slate-400">{unread} não lidas</p></div>
          <button type="button" aria-label="Fechar notificações" onClick={() => setOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        {error && <p role="alert" className="p-3 text-xs text-red-300">{error}</p>}
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-800">
          {loading ? <p className="p-6 text-center text-xs text-slate-400">Carregando...</p> : items.length === 0 ? <p className="p-6 text-center text-xs text-slate-400">Nenhuma notificação.</p> : items.map(item => (
            <button type="button" key={item.id} disabled={busy || item.is_read} onClick={() => markRead(item.id)} className={`w-full text-left p-4 flex gap-3 ${item.is_read ? 'bg-slate-950' : 'bg-blue-950/40 hover:bg-blue-900/40'}`}>
              <Bell className={`w-4 h-4 shrink-0 mt-1 ${item.is_read ? 'text-slate-500' : 'text-blue-400'}`} />
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-100 break-words">{item.title}</p><p className="text-xs text-slate-300 mt-1 break-words">{item.message}</p><p className="text-[10px] text-slate-500 mt-2">{new Date(item.created_at).toLocaleString('pt-BR')}</p></div>
              {!item.is_read && <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0 mt-2" />}
            </button>
          ))}
        </div>
        <button type="button" disabled={busy || !unread} onClick={() => markRead()} className="w-full flex items-center justify-center gap-2 p-3 border-t border-blue-500/20 text-xs text-blue-300 hover:bg-blue-950 disabled:opacity-40"><CheckCheck className="w-4 h-4" /> Marcar todas como lidas</button>
      </section>}
    </div>
  );
}


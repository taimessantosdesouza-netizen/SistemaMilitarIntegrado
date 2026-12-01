import React, { useEffect, useState } from 'react';
import { Code2, LogOut, ShieldCheck, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function DeveloperPortal({ profile, onLogout }) {
  const [verified, setVerified] = useState(profile);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    let pending = false;
    const check = async () => {
      if (pending) return;
      pending = true;
      try {
        const { data, error } = await supabase.rpc('sigp_developer_get_profile');
        if (!alive) return;
        if (error || !data) throw new Error('Não foi possível verificar o acesso.');
        if (data.id !== profile.id || data.authorized !== true || data.status !== 'ATIVO' || !['FUNDADOR','STAFF_PLUS','STAFF'].includes(data.role)) {
          setVerified(null); setError('Acesso administrativo bloqueado.');
          await supabase.auth.signOut({ scope: 'local' });
          return;
        }
        setVerified(data); setError('');
      } catch {
        if (alive) { setVerified(null); setError('Não foi possível verificar o acesso. Aguarde ou saia e entre novamente.'); }
      } finally { pending = false; }
    };
    check();
    const timer = setInterval(check, 30000);
    window.addEventListener('focus', check);
    return () => { alive = false; clearInterval(timer); window.removeEventListener('focus', check); };
  }, [profile.id]);
  const logout = async () => { if (busy) return; setBusy(true); try { await onLogout(); } finally { setBusy(false); } };
  const role = { FUNDADOR: 'Fundador', STAFF_PLUS: 'Staff+', STAFF: 'Staff' };
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-6xl mx-auto px-5 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3"><Code2 className="w-8 h-8 text-amber-400"/><div><h1 className="font-bold text-xl">Central do Desenvolvedor</h1><p className="text-xs text-slate-400">SIGP / Administração reservada</p></div></div>
          <button onClick={logout} disabled={busy} className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800 disabled:opacity-50"><LogOut className="w-4 h-4"/> Sair</button>
        </div>
      </header>
      <section className="max-w-6xl mx-auto p-5 sm:p-8">
        {error && <p role="alert" className="rounded-xl border border-rose-800 bg-rose-950/40 p-4 text-rose-200">{error}</p>}
        {verified && <>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6"><ShieldCheck className="w-8 h-8 text-amber-400 mb-4"/><p className="text-sm text-amber-400">{role[verified.role]}</p><h2 className="text-3xl font-bold mt-1">{verified.display_name}</h2><p className="text-slate-400 mt-3">Sessão administrativa independente da Polícia Militar.</p><p className="mt-5 text-sm">Permissões efetivas: <strong>{verified.permissions?.length ?? 0}</strong></p></div>
          <div className="mt-5 rounded-xl border border-slate-800 p-5 text-slate-400 flex gap-3"><RefreshCw className="w-5 h-5 shrink-0"/><div><h3 className="font-semibold text-slate-200">Integração inicial</h3><p className="text-sm mt-1">Os módulos administrativos serão disponibilizados nas próximas etapas.</p></div></div>
        </>}
      </section>
    </main>
  );
}

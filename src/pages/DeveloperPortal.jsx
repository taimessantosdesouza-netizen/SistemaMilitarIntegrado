import React, { useEffect, useState } from 'react';
import { Code2, LogOut, ShieldCheck, RefreshCw, LayoutDashboard, Users, KeyRound, Network, Clock, BarChart3, Car, Radio, FileText, Receipt, Scale, History, Settings, Lock, Menu, X, ChevronLeft, ChevronRight, Gavel } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function DeveloperPortal({ profile, onLogout }) {
  const [verified, setVerified] = useState(null);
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
  const [page, setPage] = useState('overview');
  const [mobile, setMobile] = useState(false);
  const permissions = Array.isArray(verified?.permissions) ? verified.permissions : [];
  const modules = [
    ['overview','Visão geral',LayoutDashboard,[]],
    ['officers','Efetivo policial',Users,['officers.view','officers.edit','officers.create','officers.rank','officers.status','officers.credentials','officers.delete']],
    ['admins','Administradores',ShieldCheck,['developers.manage']],
    ['permissions','Permissões',KeyRound,['permissions.manage']],
    ['hierarchy','Hierarquia',Network,['hierarchy.view']],
    ['duty','Controle de serviço',Clock,['duty.active','duty.history']],
    ['productivity','Produtividade',BarChart3,['productivity.view']],
    ['vehicles','RENAVAM',Car,['vehicles.view','vehicles.manage']],
    ['cad','Ocorrências CAD',Radio,['cad.view','cad.manage']],
    ['reports','Relatórios',FileText,['reports.view','reports.manage']],
    ['traffic','Autuações',Receipt,['traffic.view','traffic.manage']],
    ['arrests','Prisões',Gavel,['arrests.view','arrests.manage']],
    ['law','Legislação',Scale,['legislation.view','legislation.manage']],
    ['audit','Auditoria',History,['audit.view']],
    ['settings','Configurações',Settings,['settings.manage','system.monitor']],
  ];
  const visible = modules.filter(m => !m[3].length || m[3].some(k => permissions.includes(k)));
  const current = visible.find(m => m[0] === page) || visible[0];
  useEffect(() => { if (verified && current[0] !== page) setPage(current[0]); }, [verified, current[0], page]);
  return (
    <main className="min-h-screen bg-[#080c14] text-slate-100">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-800 bg-[#101622] px-4 py-4 lg:px-8">
        <div className="flex items-center gap-3"><button aria-label="Abrir menu" onClick={() => setMobile(!mobile)} className="lg:hidden p-2 rounded-lg border border-slate-700">{mobile ? <X size={20}/> : <Menu size={20}/>}</button><Code2 className="text-amber-400 hidden sm:block" size={30}/><div><h1 className="font-bold tracking-wide">SIGP DEVELOPER</h1><p className="text-xs text-slate-400">Central de administração</p></div></div>
        <div className="flex items-center gap-3"><div className="hidden sm:block text-right"><p className="text-sm font-semibold">{verified?.display_name}</p><p className="text-xs text-amber-400">{role[verified?.role]}</p></div><button onClick={logout} disabled={busy} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 hover:bg-slate-800 disabled:opacity-50"><LogOut size={16}/> Sair</button></div>
      </header>
      {!verified ? <section className="p-6 max-w-3xl mx-auto"><p role="status" className="border border-slate-800 rounded-xl p-5">{error || 'Verificando acesso administrativo...'}</p></section> : <div className="lg:flex">
        {mobile && <button aria-label="Fechar menu" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMobile(false)}/>}
        <aside className={`${mobile ? 'fixed inset-y-0 left-0 z-40 w-72' : 'hidden'} lg:sticky lg:top-[73px] lg:block lg:w-64 lg:shrink-0 lg:h-[calc(100vh-73px)] overflow-y-auto bg-[#101622] border-r border-slate-800 p-4`}>
          <div className="flex justify-between items-center mb-4"><p className="text-xs tracking-widest text-slate-400">GERENCIAMENTO</p><button className="lg:hidden" aria-label="Fechar menu" onClick={() => setMobile(false)}><X size={20}/></button></div>
          <nav aria-label="Menu administrativo" className="space-y-1">{visible.map(([id,label,Icon]) => <button key={id} aria-current={current[0] === id ? 'page' : undefined} onClick={() => {setPage(id);setMobile(false);}} className={`w-full flex items-center gap-3 text-left px-3 py-2.5 rounded-lg text-sm ${current[0]===id?'bg-amber-400/10 text-amber-300 border border-amber-400/20':'text-slate-300 hover:bg-slate-800 border border-transparent'}`}><Icon size={18}/>{label}</button>)}</nav>
          <p className="mt-6 text-xs text-slate-500 flex items-center gap-2"><Lock size={14}/> Ambiente reservado</p>
        </aside>
        <section className="min-w-0 flex-1 p-4 sm:p-7 lg:p-9 max-w-7xl">
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-3">Administração / {current[1]}</p>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2">{current[0]==='overview'?'Painel administrativo':current[1]}</h2>
          {current[0]==='overview' ? <><p className="text-slate-400 mb-6">Gerenciamento e fiscalização do SIGP.</p><div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{[['Perfil',role[verified.role],ShieldCheck],['Permissões',permissions.length,KeyRound],['Efetivo','—',Users],['Em serviço','—',Radio]].map(([label,value,Icon])=><div key={label} className="rounded-xl border border-slate-800 bg-[#111827] p-4"><Icon className="text-amber-400 mb-3" size={22}/><p className="text-xl font-bold break-words">{value}</p><p className="text-sm text-slate-400">{label}</p></div>)}</div><div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-5"><h3 className="font-semibold">Bem-vindo, {verified.display_name}</h3><p className="text-sm text-slate-400 mt-2">Sua sessão administrativa é independente da central policial. Os indicadores do efetivo serão disponibilizados após integração com o banco.</p></div>{permissions.includes('audit.view') && <div className="mt-6"><AuditPanel key={verified.id} compact/></div>}</> : current[0]==='audit' ? <AuditPanel key={verified.id}/> : <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-6"><Lock className="text-amber-400 mb-3"/><h3 className="font-semibold">Módulo em desenvolvimento</h3><p className="text-sm text-slate-400 mt-2">A integração administrativa deste módulo ainda não está disponível. Nenhuma operação policial será executada aqui.</p></div>}
        </section>
      </div>}
    </main>
  );
}

function AuditPanel({compact=false}) {
  const [filters,setFilters]=useState({module:'',action:'',start:'',end:''});
  const [query,setQuery]=useState({module:'',action:'',start:'',end:''});
  const [offset,setOffset]=useState(0);
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const limit=compact?5:20;
  useEffect(()=>{
    let alive=true;
    setResult(null);setError('');
    (async()=>{try{
      const {data,error}=await supabase.rpc('sigp_developer_list_audit',{p_module:query.module.trim()||null,p_action:query.action.trim()||null,p_start_date:query.start?new Date(query.start).toISOString():null,p_end_date:query.end?new Date(query.end).toISOString():null,p_limit:limit,p_offset:offset});
      if(error) throw error;
      if(alive) setResult(data);
    }catch(e){if(alive)setError(e.message||'Falha na consulta.');}})();
    return ()=>{alive=false;};
  },[query,offset,refresh,limit]);
  return <div className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
    <div className="flex items-center justify-between gap-2 mb-4"><h3 className="font-semibold flex items-center gap-2"><History size={19} className="text-amber-400"/> {compact?'Atividades recentes':'Histórico administrativo'}</h3><button aria-label="Atualizar auditoria" onClick={()=>setRefresh(v=>v+1)} className="p-2 rounded border border-slate-700"><RefreshCw size={16}/></button></div>
    {!compact && <form onSubmit={e=>{e.preventDefault();setOffset(0);setQuery({...filters});}} className="grid sm:grid-cols-2 gap-3 mb-5">{[['module','Módulo','text'],['action','Ação','text'],['start','Início (horário local)','datetime-local'],['end','Fim (horário local)','datetime-local']].map(([key,label,type])=><label key={key} className="text-xs text-slate-400">{label}<input type={type} value={filters[key]} onChange={e=>setFilters(f=>({...f,[key]:e.target.value}))} className="block w-full mt-1 rounded-lg bg-slate-950 border border-slate-700 p-2 text-sm text-slate-100"/></label>)}<button className="rounded-lg bg-amber-400 text-slate-950 font-semibold p-2 text-sm">Filtrar</button><button type="button" onClick={()=>{const empty={module:'',action:'',start:'',end:''};setFilters(empty);setQuery(empty);setOffset(0);}} className="rounded-lg border border-slate-700 p-2 text-sm">Limpar filtros</button></form>}
    {error ? <p role="alert" className="text-rose-300 text-sm">{error}</p> : !result ? <p role="status" className="text-slate-400 text-sm">Carregando histórico...</p> : <><p className="text-xs text-slate-400 mb-3">{result.total} registros encontrados</p>{!result.records?.length ? <p className="text-sm text-slate-400 py-6 text-center">Nenhuma atividade registrada.</p> : <div className="space-y-3">{result.records.map(r=><article key={r.id} className="border border-slate-800 rounded-lg p-3 break-words"><div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{r.action} · {r.module}</strong><span className="text-xs text-slate-400">{new Date(r.created_at).toLocaleString('pt-BR')}</span></div><p className="text-xs text-amber-300 mt-1">{r.actor_name} · {r.actor_role}</p><p className="text-sm mt-2">{r.reason}</p>{!compact && <details className="mt-2 text-xs text-slate-400"><summary className="cursor-pointer">Detalhes da alteração</summary><p className="mt-2">{r.target_table} / {r.target_id}</p><p className="mt-2">Antes</p><pre className="whitespace-pre-wrap break-all bg-slate-950 p-2 rounded">{JSON.stringify(r.previous_data,null,2)}</pre><p className="mt-2">Depois</p><pre className="whitespace-pre-wrap break-all bg-slate-950 p-2 rounded">{JSON.stringify(r.new_data,null,2)}</pre></details>}</article>)}</div>}{!compact && <div className="flex items-center justify-between mt-4"><button disabled={!offset} onClick={()=>setOffset(o=>Math.max(0,o-limit))} className="flex items-center gap-1 text-sm disabled:opacity-30"><ChevronLeft size={16}/> Anterior</button><span className="text-xs text-slate-400">Página {Math.floor(offset/limit)+1}</span><button disabled={!result.has_more} onClick={()=>setOffset(o=>o+limit)} className="flex items-center gap-1 text-sm disabled:opacity-30">Próxima <ChevronRight size={16}/></button></div>}</>}
  </div>;
}

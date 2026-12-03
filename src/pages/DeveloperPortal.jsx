import LegislationPanel from '../components/developer/LegislationPanel';
import FiscalPanel from '../components/developer/FiscalPanel';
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
          {current[0]==='overview' ? <><p className="text-slate-400 mb-6">Gerenciamento e fiscalização do SIGP.</p><div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{[['Perfil',role[verified.role],ShieldCheck],['Permissões',permissions.length,KeyRound],['Efetivo','—',Users],['Em serviço','—',Radio]].map(([label,value,Icon])=><div key={label} className="rounded-xl border border-slate-800 bg-[#111827] p-4"><Icon className="text-amber-400 mb-3" size={22}/><p className="text-xl font-bold break-words">{value}</p><p className="text-sm text-slate-400">{label}</p></div>)}</div><div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-5"><h3 className="font-semibold">Bem-vindo, {verified.display_name}</h3><p className="text-sm text-slate-400 mt-2">Sua sessão administrativa é independente da central policial. Os indicadores do efetivo serão disponibilizados após integração com o banco.</p></div>{permissions.includes('audit.view') && <div className="mt-6"><AuditPanel key={verified.id} compact/></div>}</> : current[0]==='officers' ? <OfficersPanel key={verified.id} profile={verified}/> : current[0]==='hierarchy' ? <HierarchyPanel key={verified.id}/> : ['admins','permissions'].includes(current[0]) ? <AdminPanel key={`${verified.id}-${current[0]}`} profile={verified} permissionsOnly={current[0]==='permissions'}/> : ['duty','productivity','vehicles','cad','reports','traffic','arrests'].includes(current[0]) ? <FiscalPanel key={`${verified.id}-${current[0]}`} page={current[0]} profile={verified}/> : current[0]==='law' ? <LegislationPanel key={verified.id+'-'+permissions.join(',')} profile={verified}/> : current[0]==='audit' ? <AuditPanel key={verified.id}/> : <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-6"><Lock className="text-amber-400 mb-3"/><h3 className="font-semibold">Módulo em desenvolvimento</h3><p className="text-sm text-slate-400 mt-2">A integração administrativa deste módulo ainda não está disponível. Nenhuma operação policial será executada aqui.</p></div>}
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

const fieldClass='w-full rounded-lg bg-slate-950 border border-slate-700 p-2 text-sm text-slate-100';
const btnClass='rounded-lg border border-slate-700 px-3 py-2 text-sm hover:bg-slate-800 disabled:opacity-40';
const goldClass='rounded-lg bg-amber-400 text-slate-950 font-semibold px-3 py-2 text-sm disabled:opacity-40';
const ranks=[[1,'Recruta'],[2,'Policial Militar'],[4,'Subcomandante'],[5,'Comandante-Geral']];
const statuses=['Ativo','Em Formação','Suspenso','Inativo'];
async function developerRpc(name,args={}) {
  const {data,error}=await supabase.rpc(name,args);
  if(error) throw new Error(error.message || 'Falha na operação.');
  return data;
}
async function developerInvoke(name,body) {
  const {data,error}=await supabase.functions.invoke(name,{body});
  if(error){
    let detail;
    try { detail=await error.context?.json(); } catch { /* resposta indisponível */ }
    throw new Error(detail?.error ? `${detail.error}${detail.request_id?' Referência: '+detail.request_id:''}` : 'Resultado não confirmado. Consulte a auditoria antes de repetir a operação.');
  }
  if(data?.success!==true) throw new Error(data?.error || 'Resultado não confirmado. Consulte a auditoria antes de repetir.');
  return data;
}
function OfficersPanel({profile}) {
  const can=k=>profile.permissions?.includes(k);
  const founder=profile.role==='FUNDADOR';
  const [filters,setFilters]=useState({search:'',status:'',rank:''});
  const [query,setQuery]=useState(filters);
  const [offset,setOffset]=useState(0);
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [dialog,setDialog]=useState(null);
  const limit=20;
  const view=can('officers.view');
  useEffect(()=>{
    let alive=true; setResult(null);setError('');
    if(view) developerRpc('sigp_developer_list_officers',{p_search:query.search.trim()||null,p_status:query.status||null,p_rank_level:query.rank?Number(query.rank):null,p_limit:limit,p_offset:offset}).then(d=>{if(alive)setResult(d);}).catch(e=>{if(alive)setError(e.message);});
    return ()=>{alive=false;};
  },[view,query,offset,refresh]);
  const allowed=(mode,p)=>mode==='create'?can('officers.create'):mode==='edit'?can('officers.edit'):mode==='credentials'?founder&&can('officers.credentials'):can('officers.'+mode)&&(founder||p.rank_level<4);
  return <div className="mt-6 space-y-4">
    <div className="flex flex-wrap justify-between gap-3 items-center"><p className="text-slate-400 text-sm">Gerenciamento administrativo de cadastros e situações funcionais.</p>{can('officers.create')&&<button className={goldClass} onClick={()=>setDialog({mode:'create',officer:null})}>+ Novo policial</button>}</div>
    {notice&&<p role="status" className="text-emerald-300 text-sm">{notice}</p>}
    {view?<div className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-4">
      <form className="grid sm:grid-cols-4 gap-2" onSubmit={e=>{e.preventDefault();setOffset(0);setQuery({...filters});}}>
        <input aria-label="Pesquisar policial" className={fieldClass} placeholder="Nome, nick ou matrícula" value={filters.search} onChange={e=>setFilters({...filters,search:e.target.value})}/>
        <select aria-label="Filtrar situação" className={fieldClass} value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">Todas as situações</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>
        <select aria-label="Filtrar patente" className={fieldClass} value={filters.rank} onChange={e=>setFilters({...filters,rank:e.target.value})}><option value="">Todas as patentes</option>{ranks.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>
        <button className={goldClass}>Pesquisar</button>
      </form>
      <div className="flex justify-between items-center"><p className="text-sm text-slate-400">{result?`${result.total} registros encontrados`:'Efetivo policial'}</p><button className={btnClass} onClick={()=>setRefresh(v=>v+1)} aria-label="Atualizar efetivo"><RefreshCw size={16}/></button></div>
      {error?<p role="alert" className="text-rose-300">{error}</p>:!result?<p role="status">Carregando efetivo...</p>:!result.records?.length?<p className="text-slate-400">Nenhum policial encontrado.</p>:result.records.map(p=><article key={p.id} className="rounded-lg border border-slate-700 p-4 space-y-3"><div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-semibold">{p.roblox_nick}</h3><p className="text-sm text-slate-300">{p.rp_name} · {p.badge_number}</p><p className="text-xs text-amber-300">{p.rank_name}</p></div><span className="text-sm text-slate-300">{p.status}</span></div><p className="text-xs text-slate-400">Advertências: {p.warnings??0} · Horas: {p.total_hours??0} · Conta Auth: {p.has_auth_account?'Vinculada':'Não vinculada'}</p><div className="flex flex-wrap gap-2">{[['edit','Editar'],['rank','Patente'],['status','Situação'],['credentials','Credenciais']].filter(([m])=>allowed(m,p)).map(([m,l])=><button key={m} className={btnClass} onClick={()=>{setNotice('');setDialog({mode:m,officer:p});}}>{l}</button>)}</div></article>)}
      <div className="flex justify-between items-center"><button className={btnClass} disabled={!offset} onClick={()=>setOffset(v=>Math.max(0,v-limit))}>Anterior</button><span className="text-xs">Página {Math.floor(offset/limit)+1}</span><button className={btnClass} disabled={!result?.has_more} onClick={()=>setOffset(v=>v+limit)}>Próxima</button></div>
    </div>:<p className="text-sm text-slate-400">Consulta do efetivo não autorizada.</p>}
    {dialog&&allowed(dialog.mode,dialog.officer)&&<OfficerDialog key={`${dialog.mode}-${dialog.officer?.id||'new'}`} {...dialog} founder={founder} onClose={()=>setDialog(null)} onSuccess={message=>{setDialog(null);setNotice(message);setRefresh(v=>v+1);}}/>}
  </div>;
}
function OfficerDialog({mode,officer,founder,onClose,onSuccess}) {
  const [form,setForm]=useState({badge_number:officer?.badge_number||'',roblox_nick:officer?.roblox_nick||'',rp_name:officer?.rp_name||'',rank_level:officer?.rank_level||1,status:officer?.status||'Ativo',email:'',password:'',reason:''});
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(mode==='credentials');
  const [blocked,setBlocked]=useState(false);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  useEffect(()=>{if(mode!=='credentials')return;let alive=true;developerRpc('sigp_developer_get_officer_credentials',{p_officer_id:officer.id}).then(d=>{if(!alive)return;if(!d?.officer?.has_auth_account)throw new Error('Conta Auth não vinculada.');setForm(f=>({...f,email:d.officer.email||''}));}).catch(e=>{if(alive){setError(e.message);setBlocked(true);}}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[mode,officer?.id]);
  const change=(k,v)=>{setForm(f=>({...f,[k]:v}));setConfirm(false);};
  const field=(k,label,type='text',maxLength=undefined,required=true)=><label className="block text-sm text-slate-300">{label}<input className={fieldClass} type={type} maxLength={maxLength} required={required} autoComplete={type==='password'?'new-password':undefined} value={form[k]} onChange={e=>change(k,e.target.value)}/></label>;
  async function submit(e){e.preventDefault();if(busy||blocked||loading||!confirm)return;setBusy(true);setError('');try{
    const reason=form.reason.trim();if(!reason)throw new Error('Informe a justificativa.');
    const base={p_officer_id:officer?.id,p_reason:reason};let data;
    if(mode==='create')data=await developerInvoke('developer-create-officer',{email:form.email,password:form.password,badge_number:form.badge_number,roblox_nick:form.roblox_nick,rp_name:form.rp_name,rank_level:Number(form.rank_level),reason});
    if(mode==='edit')data=await developerRpc('sigp_developer_update_officer',{...base,p_rp_name:form.rp_name,p_roblox_nick:form.roblox_nick,p_badge_number:form.badge_number});
    if(mode==='rank')data=await developerRpc('sigp_developer_update_officer_rank',{...base,p_rank_level:Number(form.rank_level)});
    if(mode==='status')data=await developerRpc('sigp_developer_update_officer_status',{...base,p_status:form.status});
    if(mode==='credentials')data=await developerInvoke('developer-update-officer-credentials',{officer_id:officer.id,...(form.email.trim()?{email:form.email}:{}),...(form.password?{password:form.password}:{}),reason});
    if(data?.success!==true)throw new Error('Operação não confirmada. Consulte a auditoria.');onSuccess(data.message||'Operação concluída.');
  }catch(e){setError(e.message);setConfirm(false);setForm(f=>({...f,password:''}));}finally{setBusy(false);}}
  return <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3"><section role="dialog" aria-modal="true" aria-label="Gerenciar policial" className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] p-5"><div className="flex justify-between items-center mb-4"><h3 className="text-lg font-semibold">{{create:'Novo policial',edit:'Editar cadastro',rank:'Alterar patente',status:'Alterar situação',credentials:'Gerenciar credenciais'}[mode]}</h3><button className={btnClass} disabled={busy} onClick={onClose} aria-label="Fechar"><X size={18}/></button></div>{officer&&<p className="text-sm text-amber-300 mb-3">{officer.roblox_nick} · {officer.badge_number}</p>}{loading?<p>Consultando credenciais...</p>:<form onSubmit={submit} className="space-y-3"><fieldset disabled={busy||blocked} className="space-y-3 disabled:opacity-60">
  {['create','edit'].includes(mode)&&<>{field('badge_number','Matrícula','text',30)}{field('roblox_nick','Nick Roblox','text',20)}{field('rp_name','Nome RP','text',100)}</>}
  {['create','rank'].includes(mode)&&<label className="block text-sm">Patente<select className={fieldClass} value={form.rank_level} onChange={e=>change('rank_level',e.target.value)}>{ranks.filter(([v])=>founder||v<4).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>}
  {mode==='status'&&<label className="block text-sm">Situação<select className={fieldClass} value={form.status} onChange={e=>change('status',e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select><span className="text-xs text-slate-400">Inativo preserva o histórico e restringe o acesso operacional.</span></label>}
  {['create','credentials'].includes(mode)&&<>{field('email','E-mail de autenticação','email',254,mode==='create')}{field('password',mode==='create'?'Senha inicial':'Nova senha (opcional)','password',72,mode==='create')}<p className="text-xs text-slate-400">Mínimo de 8 caracteres, máximo de 72 bytes. Não inclua senhas na justificativa.</p></>}
  <label className="block text-sm">Justificativa<textarea required maxLength={2000} className={fieldClass} rows={3} value={form.reason} onChange={e=>change('reason',e.target.value)}/></label><label className="flex gap-2 text-sm items-start"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> Confirmo a operação administrativa e seu registro na auditoria.</label></fieldset><button className={goldClass+' w-full'} disabled={busy||blocked||!confirm}>{busy?'Processando...':'Confirmar alteração'}</button></form>}{error&&<p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}</section></div>;
}
function HierarchyPanel(){
  const [result,setResult]=useState(null);const [error,setError]=useState('');const [refresh,setRefresh]=useState(0);
  useEffect(()=>{let alive=true;setResult(null);setError('');developerRpc('sigp_developer_list_hierarchy').then(d=>{if(alive)setResult(d);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[refresh]);
  return <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-4"><div className="flex justify-between items-center"><p className="text-sm text-slate-400">Efetivo ativo e em formação{result?` · ${result.total}`:''}</p><button className={btnClass} onClick={()=>setRefresh(v=>v+1)} aria-label="Atualizar hierarquia"><RefreshCw size={16}/></button></div>{error?<p role="alert" className="text-rose-300">{error}</p>:!result?<p>Carregando hierarquia...</p>:!result.records?.length?<p>Nenhum policial encontrado.</p>:ranks.slice().reverse().map(([v,n])=>{const people=result.records.filter(p=>p.rank_level===v);return <section key={v} className="border border-slate-700 rounded-lg p-3"><h3 className="text-amber-300 font-semibold">{n} · {people.length}</h3>{people.map(p=><p key={p.id} className="text-sm mt-2">{p.rp_name} <span className="text-slate-400">· {p.roblox_nick} · {p.badge_number}</span></p>)}</section>;})}</div>;
}

function AdminPanel({profile,permissionsOnly}) {
  const [records,setRecords]=useState(null), [error,setError]=useState(''), [notice,setNotice]=useState(''), [refresh,setRefresh]=useState(0), [dialog,setDialog]=useState(null);
  const [search,setSearch]=useState('');
  useEffect(()=>{let alive=true;setRecords(null);setError('');developerRpc('sigp_developer_list_users').then(d=>{const rows=Array.isArray(d)?d:d?.records??d?.users??d?.developers;if(!Array.isArray(rows))throw new Error('Formato da lista administrativa não reconhecido.');if(alive)setRecords(rows);}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[refresh]);
  const founder=profile.role==='FUNDADOR';
  const manage=founder&&profile.permissions.includes('developers.manage');
  const perms=founder&&profile.permissions.includes('permissions.manage');
  const open=(mode,target)=>{setNotice('');setDialog({mode,target});};
  return <div className="mt-6 space-y-4"><div className="flex flex-wrap gap-2 items-center"><input className={fieldClass+' sm:w-64'} aria-label="Pesquisar integrante" placeholder="Pesquisar nome ou cargo" value={search} onChange={e=>setSearch(e.target.value)}/><button className={btnClass} onClick={()=>setRefresh(x=>x+1)}>Atualizar</button>{manage&&!permissionsOnly&&<button className={goldClass} onClick={()=>open('create',null)}>+ Novo integrante</button>}</div>
  {notice&&<p role="status" className="text-emerald-300">{notice}</p>}{error?<p role="alert" className="text-rose-300">{error}</p>:!records?<p>Carregando integrantes...</p>:records.filter(r=>`${r.display_name} ${r.role}`.toLowerCase().includes(search.toLowerCase())).map(r=><article key={r.id} className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-3"><div className="flex justify-between gap-2"><div><h3 className="font-semibold">{r.display_name}</h3><p className="text-amber-300 text-sm">{r.role} {r.role==='FUNDADOR'?' · Protegido':''}</p></div><span>{r.status}</span></div><div className="flex flex-wrap gap-2">{!permissionsOnly&&manage&&(r.role!=='FUNDADOR'||r.id===profile.id)&&<button className={btnClass} onClick={()=>open('edit',r)}>Editar nome</button>}{!permissionsOnly&&manage&&r.role!=='FUNDADOR'&&[['role','Cargo'],['status','Situação'],['credentials','Credenciais']].map(([m,l])=><button key={m} className={btnClass} onClick={()=>open(m,r)}>{l}</button>)}{perms&&<button className={btnClass} onClick={()=>open('permissions',r)}>Permissões</button>}</div></article>)}{records?.length===0&&<p>Nenhum integrante encontrado.</p>}
  {dialog&&((dialog.mode==='permissions'&&perms)||(dialog.mode!=='permissions'&&manage))&&<AdminDialog key={`${dialog.mode}-${dialog.target?.id}`} {...dialog} onClose={()=>setDialog(null)} onSuccess={m=>{setDialog(null);setNotice(m);setRefresh(x=>x+1);}}/>}</div>;
}
function AdminDialog({mode,target,onClose,onSuccess}) {
  const [form,setForm]=useState({display_name:target?.display_name||'',role:target?.role||'STAFF',status:target?.status||'ATIVO',email:'',password:'',reason:''});
  const [currentEmail,setCurrentEmail]=useState(''), [records,setRecords]=useState(null), [key,setKey]=useState(''), [choice,setChoice]=useState('INHERIT');
  const [busy,setBusy]=useState(false), [loading,setLoading]=useState(['credentials','permissions'].includes(mode)), [blocked,setBlocked]=useState(false), [error,setError]=useState(''), [confirm,setConfirm]=useState(false);
  useEffect(()=>{if(!['credentials','permissions'].includes(mode))return;let alive=true;(async()=>{try{if(mode==='credentials'){const d=await developerRpc('sigp_developer_get_user_credentials',{p_developer_id:target.id});if(!d?.developer?.can_update_credentials)throw new Error('Conta protegida ou sem vínculo.');if(alive)setCurrentEmail(d.developer.email||'');}else{const d=await developerRpc('sigp_developer_get_user_permissions',{p_developer_id:target.id});if(!Array.isArray(d?.records))throw new Error('Catálogo individual indisponível.');if(alive)setRecords(d.records);}}catch(e){if(alive){setError(e.message);setBlocked(true);}}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[mode,target?.id]);
  const change=(k,v)=>{setForm(f=>({...f,[k]:v}));setConfirm(false);};
  const field=(k,label,type='text',maxLength,required=true)=><label className="block text-sm">{label}<input className={fieldClass} type={type} maxLength={maxLength} required={required} autoComplete={type==='password'?'new-password':undefined} value={form[k]} onChange={e=>change(k,e.target.value)}/></label>;
  const select=(k,label,values)=><label className="block text-sm">{label}<select className={fieldClass} value={form[k]} onChange={e=>change(k,e.target.value)}>{values.map(v=><option key={v}>{v}</option>)}</select></label>;
  const editable=records?.filter(r=>r.editable===true)||[];
  const readOnly=mode==='permissions'&&(!editable.length||target.role==='FUNDADOR');
  async function submit(e){e.preventDefault();if(busy||loading||blocked||!confirm||readOnly)return;setBusy(true);setError('');try{const reason=form.reason.trim();if(!reason)throw new Error('Informe a justificativa.');const base={p_developer_id:target?.id,p_reason:reason};let d;
    if(mode==='create')d=await developerInvoke('developer-create-user',{display_name:form.display_name,role:form.role,email:form.email,password:form.password,reason});
    if(mode==='edit')d=await developerRpc('sigp_developer_update_user',{...base,p_display_name:form.display_name});
    if(mode==='role')d=await developerRpc('sigp_developer_update_user_role',{...base,p_role:form.role});
    if(mode==='status')d=await developerRpc('sigp_developer_update_user_status',{...base,p_status:form.status});
    if(mode==='credentials'){if(!form.email.trim()&&!form.password)throw new Error('Informe o novo e-mail ou senha.');d=await developerInvoke('developer-update-user-credentials',{developer_id:target.id,...(form.email.trim()?{email:form.email}:{}),...(form.password?{password:form.password}:{}),reason});}
    if(mode==='permissions'){if(key==='*'){if(choice!=='INHERIT')throw new Error('Selecione restaurar padrão.');d=await developerRpc('sigp_developer_reset_user_permissions',{...base,p_permission_key:null});}else{if(!editable.some(r=>r.permission_key===key))throw new Error('Selecione uma permissão editável.');d=choice==='INHERIT'?await developerRpc('sigp_developer_reset_user_permissions',{...base,p_permission_key:key}):await developerRpc('sigp_developer_set_user_permission',{...base,p_permission_key:key,p_is_allowed:choice==='ALLOW'});}}
    if(d?.success!==true)throw new Error('Operação não confirmada. Consulte a auditoria.');onSuccess(d.message||'Operação concluída.');
  }catch(e){setError(e.message);setConfirm(false);setForm(f=>({...f,password:''}));}finally{setBusy(false);}}
  return <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3"><section role="dialog" aria-modal="true" aria-label="Gerenciar integrante" className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-700 bg-[#111827] p-5"><div className="flex justify-between mb-4"><h3 className="text-lg font-semibold">{{create:'Novo integrante',edit:'Editar nome',role:'Alterar cargo',status:'Alterar situação',credentials:'Credenciais',permissions:'Permissões individuais'}[mode]}</h3><button className={btnClass} disabled={busy} onClick={onClose}>Fechar</button></div>{target&&<p className="text-amber-300 mb-3">{target.display_name} · {target.role}</p>}{loading?<p>Consultando...</p>:<form onSubmit={submit} className="space-y-3"><fieldset disabled={busy||blocked} className="space-y-3">
  {['create','edit'].includes(mode)&&field('display_name','Nome administrativo','text',100)}{['create','role'].includes(mode)&&select('role','Cargo',['STAFF','STAFF_PLUS'])}{mode==='status'&&select('status','Situação',['ATIVO','SUSPENSO','INATIVO'])}
  {mode==='credentials'&&<p className="text-sm">E-mail atual: {currentEmail||'Não informado'}</p>}{['create','credentials'].includes(mode)&&<>{field('email',mode==='create'?'E-mail':'Novo e-mail (opcional)','email',254,mode==='create')}{field('password',mode==='create'?'Senha inicial':'Nova senha (opcional)','password',72,mode==='create')}<p className="text-xs text-slate-400">Mínimo de 8 caracteres e máximo de 72 bytes.</p></>}
  {mode==='permissions'&&<><div className="max-h-64 overflow-y-auto space-y-2">{records?.map(r=><div key={r.permission_key} className="border border-slate-700 rounded p-2 text-sm"><p>{r.display_name} · {r.effective_allowed?'Permitida':'Negada'}</p><p className="text-xs text-slate-400">{r.permission_key} · Padrão: {r.default_allowed?'Sim':'Não'} · {r.mode} {r.editable?'':'· Protegida'}</p></div>)}</div>{!readOnly&&<><label className="block text-sm">Permissão<select required className={fieldClass} value={key} onChange={e=>{setKey(e.target.value);setChoice('INHERIT');setConfirm(false);}}><option value="">Selecione</option><option value="*">Restaurar todas as permissões</option>{editable.map(r=><option key={r.permission_key} value={r.permission_key}>{r.display_name}</option>)}</select></label><label className="block text-sm">Ação<select className={fieldClass} value={choice} onChange={e=>{setChoice(e.target.value);setConfirm(false);}}><option value="INHERIT">Restaurar padrão</option>{key!=='*'&&<><option value="ALLOW">Conceder</option><option value="DENY">Negar</option></>}</select></label></>}</>}
  {!readOnly&&<><label className="block text-sm">Justificativa (sem credenciais)<textarea required maxLength={2000} className={fieldClass} value={form.reason} onChange={e=>change('reason',e.target.value)}/></label><label className="flex gap-2 text-sm"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> Confirmo a operação e seu registro na auditoria.</label></>}</fieldset>{!readOnly&&<button className={goldClass+' w-full'} disabled={busy||blocked||!confirm}>{busy?'Processando...':'Confirmar operação'}</button>}</form>}{error&&<p role="alert" className="mt-3 text-rose-300">{error}</p>}</section></div>;
}

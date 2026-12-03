import ArrestForm from '../components/arrests/ArrestForm';
import {CaseCitizens} from '../components/infopen/CriminalAutomation';
import React, { useState, useEffect, useCallback } from 'react';
import { Radio, Plus, Search, MapPin, Car, Clock, RefreshCw, X } from 'lucide-react';
import useOperationalStatus from '../hooks/useOperationalStatus';
import { statusLabels } from '../components/dashboard/OperationalStatus';
import { supabase } from '../lib/supabase';

const statuses = { AGUARDANDO:'Aguardando', DESPACHADA:'Despachada', EM_DESLOCAMENTO:'Em deslocamento', NO_LOCAL:'No local', FINALIZADA:'Finalizada', CANCELADA:'Cancelada' };
const priorities = { BAIXA:'Baixa', MEDIA:'Média', ALTA:'Alta', EMERGENCIA:'Emergência' };
const next = { DESPACHADA:'EM_DESLOCAMENTO', EM_DESLOCAMENTO:'NO_LOCAL', NO_LOCAL:'FINALIZADA' };
const closed = c => ['FINALIZADA','CANCELADA'].includes(c.status);
const field = 'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100';
const btn = 'rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50';
const panel = 'rounded-xl border border-slate-800 bg-slate-900/80 p-4';
const crimeTypes = {NAO_CLASSIFICADO:'Não classificado',ROUBO:'Roubo',FURTO:'Furto',HOMICIDIO:'Homicídio',TENTATIVA_HOMICIDIO:'Tentativa de homicídio',TRAFICO:'Tráfico de drogas',PORTE_ILEGAL:'Porte ilegal de arma',SEQUESTRO:'Sequestro',AGRESSAO:'Agressão',FUGA:'Fuga policial',TRANSITO:'Trânsito',PERTURBACAO:'Perturbação da ordem',OUTROS:'Outros'};
const crimeOptions = Object.entries(crimeTypes).map(([v,l])=><option key={v} value={v}>{l}</option>);
const empty = {title:'',location:'',description:'',crime_type:'NAO_CLASSIFICADO'};

export default function CAD({ currentUser, officers = [], activeShift, onOpenMap, onGenerateReport }) {
  const [places,setPlaces]=useState([]);
  useEffect(()=>{let alive=true;fetch('/mapa/greenville-locais.json').then(r=>{if(!r.ok)throw Error('Mapa indisponível');return r.json()}).then(d=>{if(alive)setPlaces(d.markers||[])}).catch(()=>{});return()=>{alive=false};},[]);
  const [calls,setCalls] = useState([]), [selected,setSelected] = useState(null);
  const [filter,setFilter] = useState('active'), [search,setSearch] = useState(''), [priorityFilter,setPriorityFilter] = useState('');
  const [crimeFilter,setCrimeFilter] = useState(''), [crimeDraft,setCrimeDraft] = useState('NAO_CLASSIFICADO');
  const [showNew,setShowNew] = useState(false), [draft,setDraft] = useState(empty);
  const [dispatch,setDispatch] = useState({officer:'',vtr:'',priority:'MEDIA'});
  const [resolution,setResolution] = useState(''), [error,setError] = useState(''), [busy,setBusy] = useState(false), [loading,setLoading] = useState(true);
  const high = currentUser?.rank_level >= 4 && currentUser?.status === 'Ativo';
  const operational = useOperationalStatus(currentUser, high);
  const own = operational.rows.find(o=>o.officer_id===currentUser?.id);
  const canAssume = own?.operational_status==='DISPONIVEL' && !!own?.vtr_prefix?.trim();
  const load = useCallback(async () => {
    const {data,error} = await supabase.from('pm_cad_calls').select('*').order('created_at',{ascending:false});
    if(error) setError(error.message); else setCalls(data || []);
    setLoading(false);
  },[]);
  useEffect(() => {
    if(!currentUser?.id) return;
    load();
    const channel = supabase.channel('cad-'+currentUser.id).on('postgres_changes',{event:'*',schema:'public',table:'pm_cad_calls'},load).subscribe();
    const timer = setInterval(load,30000);
    return () => { clearInterval(timer); supabase.removeChannel(channel); };
  },[currentUser?.id,load]);
  const call = calls.find(c=>c.id===selected);
  const eligible = operational.recommendations;
  const chosen = eligible.find(o=>o.officer_id===dispatch.officer);
  const name = id => officers.find(o=>o.id===id)?.rp_name || (id===currentUser?.id ? currentUser.rp_name : 'Policial designado');
  const selectCall = c => {setSelected(c.id);setCrimeDraft(c.crime_type||'NAO_CLASSIFICADO');setResolution('');setDispatch({officer:'',vtr:'',priority:c.priority});setError('');};
  const run = async action => {
    if(busy) return;
    setBusy(true);setError('');
    try { await action(); await Promise.all([load(),operational.refresh()]); } catch(e) {setError(e.message || 'Falha na operação.');} finally {setBusy(false);}
  };
  const create = e => {e.preventDefault();run(async()=>{
    const matches=places.filter(m=>m.popup?.title?.trim().toLowerCase()===draft.location.trim().toLowerCase());
    const pos=matches.length===1?matches[0].position:null;
    const {data,error} = await supabase.from('pm_cad_calls').insert({title:draft.title.trim(),location:draft.location.trim(),description:draft.description.trim(),created_by:currentUser.id,crime_type:draft.crime_type,map_x:pos?.[0]??null,map_y:pos?.[1]??null}).select().single();
    if(error) throw error; setDraft(empty);setShowNew(false);setFilter('active');selectCall(data);
  });};
  const send = e => {e.preventDefault();run(async()=>{
    const {error} = await supabase.rpc('sigp_cad_dispatch',{p_call_id:call.id,p_officer_id:dispatch.officer,p_vtr:chosen?.vtr_prefix || null,p_priority:dispatch.priority});if(error) throw error;
  });};
  const assume = () => run(async()=>{const {error}=await supabase.rpc('sigp_cad_self_assign',{p_call_id:call.id});if(error)throw error;});
  const transfer = e => {e.preventDefault();if(!window.confirm('Transferir esta ocorrência?'))return;run(async()=>{const {error}=await supabase.rpc('sigp_cad_transfer',{p_call_id:call.id,p_new_officer_id:dispatch.officer});if(error)throw error;setDispatch(d=>({...d,officer:''}));});};
  const update = status => run(async()=>{
    const {error} = await supabase.rpc('sigp_cad_update_status',{p_call_id:call.id,p_status:status,p_resolution:resolution.trim()||null});if(error) throw error;setResolution('');
  });
  const classify = confirmed => run(async()=>{
    const {error} = await supabase.rpc('sigp_classify_crime',{p_call_id:call.id,p_crime_type:crimeDraft,p_confirmed:confirmed});
    if(error) throw error;
  });
  const canClassify = call && call.status!=='CANCELADA' && (high || (call.assigned_officer_id===currentUser?.id && !call.crime_confirmed));
  const visible = calls.filter(c=>(filter==='all'||(filter==='active'&&!closed(c))||(filter==='mine'&&c.assigned_officer_id===currentUser?.id)||(filter==='closed'&&closed(c)))&&(!priorityFilter||c.priority===priorityFilter)&&(!crimeFilter||(c.crime_type||'NAO_CLASSIFICADO')===crimeFilter)&&`${c.call_number} ${c.title} ${c.location} ${c.assigned_vtr||''}`.toLowerCase().includes(search.toLowerCase()));
  return <section className="space-y-5 text-slate-100">
    <ArrestForm key={currentUser?.id} currentUser={currentUser} officers={officers} activeShift={activeShift}/>
    <header className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-blue-400 text-xs font-bold tracking-widest"><Radio size={18}/> CENTRAL OPERACIONAL</div><h1 className="text-2xl font-bold mt-1">Despacho de ocorrências</h1><p className="text-sm text-slate-400">São Paulo Roleplay • Greenville</p></div><div className="flex gap-2"><button className="rounded-lg border border-slate-700 p-2" onClick={()=>{load();operational.refresh();}} aria-label="Atualizar"><RefreshCw size={18}/></button><button className={btn} onClick={()=>setShowNew(!showNew)}><Plus className="inline mr-1" size={16}/> Novo chamado</button></div></header>
    {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/50 p-3 text-red-200">{error}</div>}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[['Aguardando',calls.filter(c=>c.status==='AGUARDANDO').length,'text-amber-400'],['Em atendimento',calls.filter(c=>!closed(c)&&c.status!=='AGUARDANDO').length,'text-blue-400'],['Minhas ativas',calls.filter(c=>!closed(c)&&c.assigned_officer_id===currentUser?.id).length,'text-cyan-400'],['Finalizadas',calls.filter(c=>c.status==='FINALIZADA').length,'text-emerald-400']].map(([label,n,color])=><div key={label} className={panel}><div className="text-xs text-slate-400">{label}</div><div className={'text-3xl font-bold '+color}>{n}</div></div>)}</div>
    {showNew && <form onSubmit={create} className={panel+' space-y-3'}><div className="flex justify-between"><h2 className="font-bold">Registrar chamado</h2><button type="button" onClick={()=>setShowNew(false)} aria-label="Fechar"><X size={18}/></button></div><label className="block text-sm">Título<input className={field} required maxLength={120} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label className="block text-sm">Local no mapa<input className={field} required maxLength={200} list="cad-places" placeholder="Selecione um estabelecimento ou digite o local" value={draft.location} onChange={e=>setDraft({...draft,location:e.target.value})}/><datalist id="cad-places">{places.map(m=><option key={m.id} value={m.popup?.title||''}/>)}</datalist><span className="text-xs text-slate-400">Selecione um local conhecido para alimentar o mapa de calor.</span></label><label className="block text-sm">Natureza do chamado<select className={field} value={draft.crime_type} onChange={e=>setDraft({...draft,crime_type:e.target.value})}>{crimeOptions}</select></label><label className="block text-sm">Descrição<textarea className={field} required rows={3} maxLength={3000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><button className={btn} disabled={busy||!draft.title.trim()||!draft.location.trim()||!draft.description.trim()}>Registrar chamado</button></form>}
    <div className="grid lg:grid-cols-2 gap-4 items-start"><div className={panel+' space-y-3'}><div className="flex flex-wrap gap-1">{[['active','Ativas'],['mine','Minhas'],['closed','Histórico'],['all','Todas']].map(([v,l])=><button key={v} onClick={()=>setFilter(v)} className={'px-3 py-2 rounded-lg text-xs font-semibold '+(filter===v?'bg-blue-600':'bg-slate-800 text-slate-300')}>{l}</button>)}</div><div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className={field+' pl-9'} placeholder="Buscar ocorrência..." value={search} onChange={e=>setSearch(e.target.value)}/></div><select className={field} value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)}><option value="">Todas as prioridades</option>{Object.entries(priorities).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select aria-label="Filtrar natureza" className={field} value={crimeFilter} onChange={e=>setCrimeFilter(e.target.value)}><option value="">Todas as naturezas</option>{crimeOptions}</select>{loading?<p>Carregando...</p>:visible.length===0?<p className="py-8 text-center text-sm text-slate-400">Nenhuma ocorrência encontrada.</p>:visible.map(c=><button key={c.id} onClick={()=>selectCall(c)} className={'w-full text-left rounded-lg border p-3 space-y-1 '+(selected===c.id?'border-blue-500 bg-blue-950/40':'border-slate-700 bg-slate-950/50')}><div className="flex justify-between gap-2 text-xs"><span className="text-slate-400">CAD-{c.call_number}</span><span className={closed(c)?'text-slate-400':'text-blue-300'}>{statuses[c.status]}</span></div><div className="font-semibold break-words">{c.title}</div><div className="text-xs text-cyan-300">{crimeTypes[c.crime_type]||crimeTypes.NAO_CLASSIFICADO}{c.crime_confirmed?" · Confirmada":""}</div><div className="text-xs text-slate-400 break-words"><MapPin size={13} className="inline mr-1"/>{c.location} · {priorities[c.priority]}</div></button>)}</div>
    <div className={panel+' space-y-4'}>{!call?<p className="py-12 text-center text-slate-400">Selecione uma ocorrência para acompanhar.</p>:<><div className="text-xs text-blue-400 font-bold">CAD-{call.call_number} · {statuses[call.status]}</div><h2 className="text-xl font-bold break-words">{call.title}</h2><p className="text-sm text-slate-300"><MapPin size={16} className="inline mr-1"/>{call.location}</p><p className="whitespace-pre-wrap break-words text-sm">{call.description}</p>{!closed(call)&&call.map_x!=null&&call.map_y!=null&&onOpenMap&&<button type="button" className={btn} onClick={()=>onOpenMap(call)}><MapPin size={16} className="inline mr-1"/> Ver inteligência criminal</button>}<div className="text-xs text-slate-400"><Clock size={14} className="inline mr-1"/>{new Date(call.created_at).toLocaleString('pt-BR')} · Prioridade {priorities[call.priority]}</div>{call.assigned_officer_id&&<div className="rounded-lg bg-slate-800 p-3 text-sm"><Car size={16} className="inline mr-2"/>{call.assigned_vtr} · {name(call.assigned_officer_id)}</div>}
    <div className="rounded-lg border border-slate-700 p-3 space-y-2">
      <h3 className="font-bold">Classificação da ocorrência</h3>
      <p className="text-sm text-slate-300">{crimeTypes[call.crime_type]||crimeTypes.NAO_CLASSIFICADO} · {call.crime_confirmed?'Confirmada':'Não confirmada'}</p>
      {canClassify&&<><select aria-label="Natureza da ocorrência" className={field} value={crimeDraft} onChange={e=>setCrimeDraft(e.target.value)}>{crimeOptions}</select>
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={busy|| (call.crime_confirmed && crimeDraft==='NAO_CLASSIFICADO')} onClick={()=>classify(!!call.crime_confirmed)}>Salvar classificação</button>
        {high&&call.status==='FINALIZADA'&&!call.crime_confirmed&&<button className="rounded-lg bg-emerald-700 px-3 py-2 text-sm disabled:opacity-50" disabled={busy||crimeDraft==='NAO_CLASSIFICADO'} onClick={()=>classify(true)}>Confirmar natureza</button>}
        {high&&call.crime_confirmed&&<button className="rounded-lg border border-amber-600 px-3 py-2 text-sm text-amber-300" disabled={busy} onClick={()=>{if(window.confirm('Revogar confirmação desta ocorrência?'))classify(false);}}>Revogar confirmação</button>}
      </div></>}
      <p className="text-xs text-slate-400">A confirmação é exclusiva do Alto Comando após a finalização. Atendimentos não criminais serão separados nas estatísticas.</p>
    </div>
    {call.status==='AGUARDANDO'&&<div className="space-y-2 border-t border-slate-700 pt-3"><h3 className="font-bold">Autoatribuição</h3><p className="text-sm text-slate-400">{operational.loading?'Consultando disponibilidade...':operational.error?'Disponibilidade não confirmada':`${statusLabels[own?.operational_status] || 'Indisponível'} · ${own?.vtr_prefix || 'Sem viatura'}`}</p><button className={btn} disabled={busy||!canAssume||!!operational.error} onClick={assume}>Assumir ocorrência</button></div>}
    {high&&!closed(call)&&<form onSubmit={call.status==='AGUARDANDO'?send:transfer} className="space-y-2 border-t border-slate-700 pt-3"><h3 className="font-bold">{call.status==='AGUARDANDO'?'Despacho inteligente':'Transferir atendimento'}</h3>{operational.error&&<p role="alert" className="text-red-300 text-sm">{operational.error}</p>}<select aria-label="Policial disponível" className={field} required value={dispatch.officer} onChange={e=>setDispatch({...dispatch,officer:e.target.value})}><option value="">{operational.loading?'Consultando...':eligible.length?'Selecione o policial':'Nenhum policial disponível'}</option>{eligible.map((o,i)=><option key={o.officer_id} value={o.officer_id}>{i===0?'Recomendado · ':''}{o.rp_name || o.roblox_nick} · {o.completed_calls} finalizadas</option>)}</select><p className="text-sm text-slate-300">Viatura automática: {chosen?.vtr_prefix || '—'}</p>{call.status==='AGUARDANDO'&&<select aria-label="Prioridade" className={field} value={dispatch.priority} onChange={e=>setDispatch({...dispatch,priority:e.target.value})}>{Object.entries(priorities).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>}<button className={btn} disabled={busy||!chosen||!!operational.error}>{call.status==='AGUARDANDO'?'Despachar viatura':'Transferir ocorrência'}</button></form>}
    {!closed(call)&&(high||call.assigned_officer_id===currentUser?.id)&&<div className="space-y-2 border-t border-slate-700 pt-3">{(high||next[call.status]==='FINALIZADA')&&<textarea className={field} rows={3} placeholder="Resultado ou motivo do cancelamento" value={resolution} onChange={e=>setResolution(e.target.value)}/>}<div className="flex flex-wrap gap-2">{next[call.status]&&<button className={btn} disabled={busy||(next[call.status]==='FINALIZADA'&&!resolution.trim())} onClick={()=>update(next[call.status])}>{({DESPACHADA:'Iniciar deslocamento',EM_DESLOCAMENTO:'Informar chegada',NO_LOCAL:'Finalizar ocorrência'})[call.status]}</button>}{high&&<button className="rounded-lg border border-red-800 px-3 py-2 text-red-300 text-sm disabled:opacity-50" disabled={busy||!resolution.trim()} onClick={()=>{if(window.confirm('Cancelar esta ocorrência?'))update('CANCELADA');}}>Cancelar ocorrência</button>}</div></div>}{call.status==='FINALIZADA'&&(high||call.assigned_officer_id===currentUser?.id||call.created_by===currentUser?.id)&&<button type="button" className={btn} onClick={()=>onGenerateReport(call.id)}>Gerar relatório do CAD</button>}<CaseCitizens key={call.id} callId={call.id} currentUser={currentUser} editable={call.status!=='CANCELADA'&&(high||call.assigned_officer_id===currentUser?.id||call.created_by===currentUser?.id)}/>{closed(call)&&<div className="rounded-lg bg-slate-800 p-3 text-sm whitespace-pre-wrap break-words">{call.resolution}</div>}</>}</div></div>
  </section>;
}

import React, { useEffect, useMemo, useState } from 'react';
import { Scale, Search, RefreshCw, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const severityLabels = { ADMINISTRATIVA: 'Administrativa', CONTRAVENCAO: 'Contravenção', LEVE: 'Leve', MEDIA: 'Média', MODERADA: 'Moderada', GRAVE: 'Grave', GRAVISSIMA: 'Gravíssima' };
const field = 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white';

export default function CodigoPenal() {
  const [articles, setArticles] = useState([]);
  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(''); setArticles([]); setSelected([]);
    async function load() {
      try {
        if (!supabase) throw new Error('Supabase não configurado.');
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
        const part = type => today.find(p => p.type === type).value;
        const date = `${part('year')}-${part('month')}-${part('day')}`;
        const { data, error } = await supabase.from('pm_infraction_catalog')
          .select('id,infraction_code,article,title,description,category,severity,fine_amount,prison_minutes,currency,legislation_version,valid_from,valid_until')
          .eq('legislation', 'SPGR').eq('is_active', true).eq('currency', 'BRL')
          .or(`valid_from.is.null,valid_from.lte.${date}`)
          .or(`valid_until.is.null,valid_until.gte.${date}`)
          .order('infraction_code').order('id');
        if (error) throw error;
        if (alive) setArticles(data ?? []);
      } catch (e) { if (alive) setError(e.message || 'Falha ao consultar o catálogo.'); }
      finally { if (alive) setLoading(false); }
    }
    load();
    return () => { alive = false; };
  }, [reload]);

  const categories = useMemo(() => [...new Set(articles.map(a => a.category))].sort(), [articles]);
  const severities = useMemo(() => [...new Set(articles.map(a => a.severity))], [articles]);
  const chosen = articles.filter(a => selected.includes(a.id));
  const minutes = chosen.reduce((sum, a) => sum + Number(a.prison_minutes), 0);
  const cents = chosen.reduce((sum, a) => sum + Math.round(Number(a.fine_amount) * 100), 0);
  const filtered = articles.filter(a => (!category || a.category === category) && (!severity || a.severity === severity) && (!onlySelected || selected.includes(a.id)) && normalize(`${a.article} ${a.infraction_code} ${a.title} ${a.description} ${a.category}`).includes(normalize(query.trim())));
  const toggle = id => setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  return <div className="space-y-5">
    <header className="rounded-2xl border border-blue-500/30 bg-gradient-to-r from-blue-950/80 to-slate-950 p-5 flex flex-wrap items-center gap-4">
      <Scale className="w-10 h-10 text-blue-400" />
      <div className="flex-1"><p className="text-xs text-blue-400 tracking-widest">SIGP / CENTRAL DE LEGISLAÇÃO</p><h1 className="text-2xl font-bold text-white">Código Penal SPGR</h1><p className="text-sm text-slate-400">Consulta oficial do catálogo do RP e simulação de penas</p></div>
      <button type="button" disabled={loading} onClick={() => setReload(n => n + 1)} className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-200 disabled:opacity-50"><RefreshCw size={16}/> Atualizar</button>
    </header>
    {error && <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-rose-200">Não foi possível carregar o Código Penal: {error}</div>}
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
      <section className="xl:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
        <div className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={18}/><input aria-label="Pesquisar artigos" className={`${field} pl-10`} placeholder="Pesquisar artigo, crime ou descrição..." value={query} onChange={e => setQuery(e.target.value)}/></div>
        <div className="grid sm:grid-cols-2 gap-2">
          <select aria-label="Categoria" className={field} value={category} onChange={e => setCategory(e.target.value)}><option value="">Todas as categorias</option>{categories.map(c => <option key={c}>{c}</option>)}</select>
          <select aria-label="Gravidade" className={field} value={severity} onChange={e => setSeverity(e.target.value)}><option value="">Todas as gravidades</option>{severities.map(s => <option key={s} value={s}>{severityLabels[s] || s}</option>)}</select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400"><span>{filtered.length} de {articles.length} artigos vigentes</span><label className="flex items-center gap-2"><input type="checkbox" checked={onlySelected} onChange={e => setOnlySelected(e.target.checked)}/> Apenas selecionados</label></div>
        {loading ? <p role="status" className="p-8 text-center text-slate-400">Carregando legislação...</p> : !error && filtered.length === 0 ? <p className="p-8 text-center text-slate-400">{articles.length ? 'Nenhum artigo corresponde aos filtros.' : 'Nenhum artigo ativo e vigente disponível para este perfil.'}</p> : null}
        <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {filtered.map(a => <label key={a.id} className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer ${selected.includes(a.id) ? 'border-blue-500 bg-blue-950/40' : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'}`}>
            <input className="mt-1 accent-blue-500" type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)}/>
            <div className="min-w-0 flex-1"><p className="text-xs text-blue-300">Art. {a.article} · {severityLabels[a.severity] || a.severity}</p><h3 className="font-bold text-white text-sm mt-1">{a.title}</h3><p className="text-xs text-slate-400 mt-1">{a.description}</p><p className="text-[10px] text-slate-500 mt-2">{a.category} · v{a.legislation_version}</p><div className="flex flex-wrap gap-4 mt-2 text-sm font-semibold"><span className="text-amber-300">{a.prison_minutes} min</span><span className="text-emerald-300">{money.format(Number(a.fine_amount))}</span></div></div>
          </label>)}
        </div>
      </section>
      <aside className="xl:sticky xl:top-4 rounded-2xl border border-blue-500/25 bg-slate-900 p-5 space-y-4">
        <h2 className="font-bold text-white">Calculadora penal</h2><p className="text-xs text-slate-400">{chosen.length} artigos selecionados</p>
        <div className="rounded-xl bg-slate-950 p-4 space-y-3"><div><p className="text-xs text-slate-400">Prisão base (limite de 90 min)</p><p className="text-3xl font-bold text-amber-300">{Math.min(minutes, 90)} min</p>{minutes > 90 && <p className="text-xs text-amber-200">Soma original: {minutes} min · Art. 104</p>}</div><div><p className="text-xs text-slate-400">Multa base</p><p className="text-2xl font-bold text-emerald-300 break-words">{money.format(cents / 100)}</p></div></div>
        <div className="space-y-2 max-h-64 overflow-y-auto">{chosen.map(a => <div key={a.id} className="flex items-center gap-2 text-xs text-slate-300"><span className="flex-1">{a.article} — {a.title}</span><button type="button" aria-label={`Remover artigo ${a.article}`} onClick={() => toggle(a.id)} className="p-1 text-slate-400 hover:text-white"><X size={16}/></button></div>)}</div>
        <p className="text-xs text-amber-200 border border-amber-500/20 rounded-lg p-3">Simulação base. Confira se os crimes são distintos e não se sobrepõem (arts. 105 e 106). Agravantes, atenuantes e registro definitivo ainda não estão disponíveis.</p>
        <button type="button" disabled={!chosen.length} onClick={() => setSelected([])} className="w-full rounded-xl bg-slate-800 py-2 text-sm text-white disabled:opacity-40">Limpar seleção</button>
      </aside>
    </div>
  </div>;
}

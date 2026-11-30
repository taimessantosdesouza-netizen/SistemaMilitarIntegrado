import {CriminalCommand} from '../components/infopen/CriminalAutomation';
import CommandCenter from '../components/dashboard/CommandCenter';
import OperationalStatus from '../components/dashboard/OperationalStatus';
import React, { useState } from 'react';
import { ShieldAlert, FolderOpen, Folder, ChevronUp, ChevronDown, Check, Copy, Trash2, Plus } from 'lucide-react';
const RECRUIT_RANKS = [{ level: 1, name: "Recruta" }, { level: 2, name: "Policial Militar" }, { level: 4, name: "Subcomandante" }];
import { formatDateTime } from '../utils/formatters';

export default function AltoComando({
  currentUser,
  activeShiftsAll,
  officers,
  pendingReportsCount,
  isHighRank,
  cmdReportsFolderOpen,
  setCmdReportsFolderOpen,
  reports,
  cmdReportFilterStatus,
  setCmdReportFilterStatus,
  copyDiscordFormat,
  formatReportForDiscord,
  copiedId,
  handleDeleteReport,
  cmdReviewNotesMap,
  setCmdReviewNotesMap,
  handleReviewReport,
  canRecruit,
  handleAddOfficer,
  newOfficer,
  setNewOfficer
}) {
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [showRecruit, setShowRecruit] = useState(false);
  const tabs = [['overview','Visão geral'], ['staff','Efetivo'], ...(isHighRank ? [['reports','Relatórios']] : [])];
  const openReports = () => { setTab('reports'); setCmdReportsFolderOpen(true); };
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-blue-900/70 bg-slate-950/80 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-xs text-blue-400 tracking-widest">SIGP / ADMINISTRAÇÃO</p><h2 className="text-xl font-bold text-white mt-1">Alto Comando</h2><p className="text-xs text-slate-400 mt-1">{currentUser.rank_name}</p></div>
          {canRecruit && <button type="button" onClick={() => { setTab('staff'); setShowRecruit(true); }} className="flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-bold text-white"><Plus className="w-4 h-4"/> Novo policial</button>}
        </div>
        <nav className="flex flex-wrap gap-2 mt-5 border-t border-slate-800 pt-3" aria-label="Seções do Alto Comando">
          {tabs.map(([id,label]) => <button key={id} type="button" aria-pressed={tab===id} onClick={() => id==='reports' ? openReports() : setTab(id)} className={`px-4 py-2 rounded-lg text-sm font-semibold ${tab===id ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40' : 'text-slate-400 hover:bg-slate-800'}`}>{label}{id==='reports' && pendingReportsCount>0 ? ` (${pendingReportsCount})` : ''}</button>)}
        </nav>
      </div>
      {tab==='overview' && <div className="space-y-4">
<OperationalStatus currentUser={currentUser}/>
<CommandCenter currentUser={currentUser}/>
<CriminalCommand currentUser={currentUser} reports={reports}/>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[[activeShiftsAll.length,'Em serviço','text-emerald-400'],[officers.length,'Efetivo total','text-blue-400'],[pendingReportsCount,'Relatórios pendentes','text-amber-400']].map(([count,label,color]) => <div key={label} className="rounded-xl border border-slate-800 bg-slate-900/80 p-5"><p className="text-sm text-slate-400">{label}</p><p className={`text-3xl font-bold mt-2 ${color}`}>{count}</p></div>)}
        </div>
        {isHighRank && <button type="button" onClick={openReports} className="w-full text-left rounded-xl border border-slate-800 bg-slate-900/80 hover:border-blue-500 p-5"><span className="font-bold text-white">Central de relatórios</span><p className="text-sm text-slate-400 mt-1">{pendingReportsCount ? `${pendingReportsCount} relatório(s) pendente(s)` : 'Nenhum relatório pendente'} · Abrir central</p></button>}
        <p className="text-xs text-slate-400">Comunicados e prontuários: Hierarquia &amp; Mural. Turnos: Ponto &amp; Patrulha.</p>
      </div>}
      {tab==='staff' && <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3"><h3 className="font-bold text-white">Efetivo</h3><input aria-label="Pesquisar policial" placeholder="Pesquisar nome, nick ou matrícula" value={search} onChange={e=>setSearch(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white w-full sm:w-72"/></div>
        <div className="divide-y divide-slate-800">{officers.filter(o=>[o.rp_name,o.roblox_nick,o.badge_number,o.rank_name].join(' ').toLowerCase().includes(search.toLowerCase())).map(o=><div key={o.id} className="flex flex-wrap justify-between gap-2 py-3"><div><p className="text-sm font-semibold text-white">{o.rp_name}</p><p className="text-xs text-slate-400">@{o.roblox_nick} · {o.badge_number}</p></div><div className="text-right"><p className="text-xs text-blue-300">{o.rank_name}</p><p className="text-xs text-slate-400">{o.status}</p></div></div>)}</div>
        <p className="text-xs text-slate-400">Alterações de prontuário continuam em Hierarquia &amp; Mural.</p>
      </section>}
            {tab === 'reports' && isHighRank && (
              <div className="bg-slate-900/75 backdrop-blur-xl border border-blue-500/30 rounded-2xl overflow-hidden shadow-lg">
                <button
                  type="button"
                  onClick={() => setCmdReportsFolderOpen((prev) => !prev)}
                  className="w-full p-5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                      {cmdReportsFolderOpen ? (
                        <FolderOpen className="w-5 h-5 text-amber-300" />
                      ) : (
                        <Folder className="w-5 h-5 text-amber-300" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-white tracking-tight">
                          PASTA DE RELATÓRIOS — APROVAÇÃO E REPROVAÇÃO
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {cmdReportsFolderOpen ? 'PASTA ABERTA' : 'PASTA RECOLHIDA'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Arquivo reservado de ocorrências enviadas pelas tropas. Clique para abrir ou recolher.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono font-bold">
                        {pendingReportsCount} pendentes
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950 text-slate-300 border border-slate-800 font-mono">
                        {reports.length} total
                      </span>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      {cmdReportsFolderOpen ? (
                        <>
                          Ocultar Pasta <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          Abrir Pasta <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </span>
                  </div>
                </button>

                {cmdReportsFolderOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-800/80 space-y-4 bg-slate-950/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        Filtre os relatórios para avaliar ou apagar ocorrências já encerradas.
                      </span>
                      <select
                        value={cmdReportFilterStatus}
                        onChange={(e) => setCmdReportFilterStatus(e.target.value)}
                        style={{ colorScheme: 'dark' }}
                        className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-1.5 text-xs text-slate-200"
                      >
                        <option value="PENDENTE">Somente Pendentes</option>
                        <option value="TODOS">Todos os Relatórios</option>
                        <option value="APROVADO">Aprovados</option>
                        <option value="REPROVADO">Reprovados</option>
                      </select>
                    </div>

                    {reports.filter((rep) => {
                      const status = rep.review_status || 'PENDENTE';
                      return cmdReportFilterStatus === 'TODOS' || status === cmdReportFilterStatus;
                    }).length === 0 ? (
                      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-400">
                        Nenhum relatório encontrado neste filtro dentro da pasta.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {reports
                          .filter((rep) => {
                            const status = rep.review_status || 'PENDENTE';
                            return cmdReportFilterStatus === 'TODOS' || status === cmdReportFilterStatus;
                          })
                          .map((rep) => {
                            const status = rep.review_status || 'PENDENTE';
                            return (
                              <div
                                key={rep.id}
                                className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[11px] font-bold">
                                      {rep.incident_code}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                                        status === 'APROVADO'
                                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                          : status === 'REPROVADO'
                                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                      }`}
                                    >
                                      {status}
                                    </span>
                                    <span className="font-bold text-white text-xs sm:text-sm">
                                      {rep.location}
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                      • Por <strong className="text-slate-200">@{rep.author_nick}</strong> ({rep.author_rank})
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => copyDiscordFormat(formatReportForDiscord(rep), `cmd-${rep.id}`)}
                                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1"
                                    >
                                      {copiedId === `cmd-${rep.id}` ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                      Discord
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteReport(rep)}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center gap-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Apagar
                                    </button>
                                  </div>
                                </div>

                                <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-800">
                                  {rep.description}
                                </p>

                                <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
                                  <span>Envolvidos: <strong className="text-slate-200">{rep.involved_citizens || 'N/A'}</strong></span>
                                  <span>Desfecho: <strong className="text-emerald-400">{rep.outcome}</strong></span>
                                  <span className="font-mono">{formatDateTime(rep.created_at)}</span>
                                </div>

                                {rep.author_nick !== currentUser.roblox_nick && status === 'PENDENTE' && <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="text"
                                    placeholder="Parecer do Comando..."
                                    value={cmdReviewNotesMap[rep.id] ?? rep.review_notes ?? ''}
                                    onChange={(e) =>
                                      setCmdReviewNotesMap((prev) => ({ ...prev, [rep.id]: e.target.value }))
                                    }
                                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleReviewReport(
                                          rep,
                                          'APROVADO',
                                          cmdReviewNotesMap[rep.id] ?? rep.review_notes
                                        )
                                      }
                                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                                    >
                                      Aprovar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleReviewReport(
                                          rep,
                                          'REPROVADO',
                                          cmdReviewNotesMap[rep.id] ?? rep.review_notes
                                        )
                                      }
                                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                                    >
                                      Reprovar
                                    </button>
                                  </div>
                                </div>}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'staff' && canRecruit && showRecruit && (
            <div className="bg-slate-900/75 backdrop-blur-xl border border-blue-500/30 rounded-2xl p-6 shadow-lg">
              <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
                <Plus className="w-5 h-5 text-emerald-400" />
                Cadastrar policial
                <button type="button" onClick={() => setShowRecruit(false)} className="ml-auto text-xs text-slate-400 hover:text-white">Fechar</button>
              </h3>
              <form onSubmit={handleAddOfficer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                <input
                  type="text"
                  required
                  placeholder="Matrícula (Ex: PM-007)"
                  value={newOfficer.badge_number}
                  onChange={(e) => setNewOfficer({ ...newOfficer, badge_number: e.target.value })}
                  className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-2 text-white font-mono"
                />
                <input
                  type="text"
                  required
                  placeholder="Nick Roblox"
                  value={newOfficer.roblox_nick}
                  onChange={(e) => setNewOfficer({ ...newOfficer, roblox_nick: e.target.value })}
                  className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-2 text-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Nome RP (Ex: Sd. Silva)"
                  value={newOfficer.rp_name}
                  onChange={(e) => setNewOfficer({ ...newOfficer, rp_name: e.target.value })}
                  className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-2 text-white"
                />
                <select
                  value={newOfficer.rank_level}
                  onChange={(e) => setNewOfficer({ ...newOfficer, rank_level: Number(e.target.value) })}
                  style={{ colorScheme: 'dark' }}
                  className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-2 py-2 text-white"
                >
                  {RECRUIT_RANKS.map((r) => (
                    <option key={r.level} value={r.level}>
                      {r.name} (Nível {r.level})
                    </option>
                  ))}
                </select>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  placeholder="E-mail de acesso"
                  value={newOfficer.email}
                  onChange={(e) => setNewOfficer({ ...newOfficer, email: e.target.value })}
                  className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-2 text-white"
                />
                <input
                  type="password"
                  minLength={6}
                  autoComplete="new-password"
                  required
                  placeholder="Senha inicial (mín. 6 caracteres)"
                  value={newOfficer.password}
                  onChange={(e) => setNewOfficer({ ...newOfficer, password: e.target.value })}
                  className="bg-slate-950/80 border border-blue-900/70 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-lg px-3 py-2 text-white font-mono"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-lg transition shadow-[0_0_20px_rgba(37,99,235,0.25)]"
                >
                  Cadastrar
                </button>
              </form>
            </div>
            )}
          </div>
  );
}


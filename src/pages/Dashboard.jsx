import OperationalStatus from '../components/dashboard/OperationalStatus';
import React, { useState, useEffect } from 'react';
import { Radio, CheckCircle2, Clock, Check, Copy, Activity, RadioTower, Map, FileText, Car, Scale, Megaphone, Users, Award, ClipboardList } from 'lucide-react';
import { formatDuration, formatDateTime } from '../utils/formatters';

export default function Dashboard({
  activeShift,
  vtrPrefix,
  setVtrPrefix,
  patrolArea,
  setPatrolArea,
  handleStartShift,
  elapsedSeconds,
  shiftSummary,
  setShiftSummary,
  activeShiftFines,
  handleEndShift,
  dutyLogs,
  currentUser,
  copyDiscordFormat,
  formatDutyForDiscord,
  copiedId,
  activeShiftsAll,
  isHighCommand,
  dutyFilterOfficer,
  setDutyFilterOfficer,
  officers,
  dutyFilterStatus,
  setDutyFilterStatus,
  filteredDutyLogs,
  nowTick,
  setActiveTab,
  globalSearch,
  setGlobalSearch
}) {
  const [mostrarControle, setMostrarControle] = useState(false);
  useEffect(() => { setMostrarControle(false); }, [activeShift?.id]);
  return (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-400">PMESP • São Paulo Roleplay</p>
                <h1 className="text-2xl font-bold text-white">Central operacional</h1>
                <p className="text-sm text-slate-300 mt-1">{currentUser.rp_name} · {currentUser.rank_name}</p>
              </div>
              <span className={`rounded-lg px-4 py-2 text-sm font-semibold ${activeShift ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-300'}`}>
                {activeShift ? 'Em serviço' : 'Fora de serviço'}
              </span>
            </section>
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Radio className={`w-6 h-6 shrink-0 ${activeShift ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <h2 className="font-bold text-white">{activeShift ? 'Serviço em andamento' : 'Controle de serviço'}</h2>
                    <p className="text-xs text-slate-400 break-words">{activeShift ? `${formatDuration(elapsedSeconds)} • ${activeShift.vtr_prefix} • ${activeShift.patrol_area}` : 'Fora de serviço'}</p>
                  </div>
                </div>
                <button type="button" aria-expanded={mostrarControle} aria-controls="controle-rapido" onClick={() => setMostrarControle(v => !v)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${activeShift ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}>
                  {mostrarControle ? 'Fechar formulário' : activeShift ? 'Encerrar serviço' : 'Iniciar serviço'}
                </button>
              </div>
              {mostrarControle && <div id="controle-rapido">
                {!activeShift ? (
                  <div className="bg-slate-950/80 border border-blue-500/20 rounded-xl p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Prefixo / Tipo de Viatura</label>
                        <select
                          value={vtrPrefix}
                          onChange={(e) => setVtrPrefix(e.target.value)}
                          style={{ colorScheme: 'dark' }}
                          className="w-full bg-slate-950/80 border border-blue-500/30 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3 py-2.5 text-sm text-white"
                        >
                          <option value="Caracterizada">Viatura Caracterizada</option>
                          <option value="VTR-01 Patrulha">VTR-01 Patrulha Ostensiva</option>
                          <option value="VTR-02 Tática">VTR-02 Tática / Choque</option>
                          <option value="GRAer / Águia">GRAer / Helicóptero</option>
                          <option value="Moto Patrulha">Moto Patrulha</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Área de Patrulhamento</label>
                        <input
                          type="text"
                          value={patrolArea}
                          onChange={(e) => setPatrolArea(e.target.value)}
                          placeholder="Ex: GV e Horton, Túnel de Brookmere..."
                          className="w-full bg-slate-950/80 border border-blue-500/30 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3 py-2.5 text-sm text-white"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleStartShift}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 hover:shadow-emerald-500/20"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      Entrar em serviço
                    </button>
                  </div>
                ) : (
                  <div className="bg-emerald-950/20 border border-emerald-500/40 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold uppercase text-emerald-400">Turno em Andamento</span>
                        <div className="text-4xl md:text-5xl font-mono font-extrabold text-emerald-300 tabular-nums mt-1">
                          {formatDuration(elapsedSeconds)}
                        </div>
                        <p className="text-xs text-slate-300 mt-1">
                          Iniciado em: <strong>{formatDateTime(activeShift.started_at)}</strong> • {activeShift.vtr_prefix} ({activeShift.patrol_area})
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        Resumo do Turno / Ocorrências Atendidas
                      </label>
                      <textarea
                        rows={3}
                        value={shiftSummary}
                        onChange={(e) => setShiftSummary(e.target.value)}
                        placeholder="Ex: Patrulhamento em GV e Horton, abordagem a suspeito, apoio em ocorrência..."
                        className="w-full bg-slate-950/80 border border-blue-500/20 rounded-xl p-3 text-xs text-white"
                      />
                    </div>

                    {activeShiftFines.length > 0 && (
                      <div className="bg-slate-950/90 border border-amber-500/35 rounded-xl p-3.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-amber-300 font-bold">
                          <span>Multas registradas neste turno ({activeShiftFines.length})</span>
                          <span className="font-mono text-emerald-400">
                            ${activeShiftFines.reduce((acc, f) => acc + f.fine, 0).toLocaleString()}
                          </span>
                        </div>
                        <ul className="space-y-1 text-slate-300">
                          {activeShiftFines.map((f) => (
                            <li key={f.id} className="flex justify-between gap-2 text-[11px]">
                              <span>
                                • <strong>{f.artCode}</strong> — {f.artName} (Alvo: {f.target})
                              </span>
                              <span className="font-mono text-emerald-400 shrink-0">
                                ${f.fine.toLocaleString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <p className="text-[11px] text-slate-400 pt-1">
                          Estas autuações serão anexadas automaticamente às observações ao encerrar o serviço.
                        </p>
                      </div>
                    )}

                    <button
                      onClick={handleEndShift}
                      className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-rose-950"
                    >
                      <Clock className="w-5 h-5" />
                      Encerrar serviço
                    </button>
                  </div>
                )}
              </div>}
            </section>
            <section aria-label="Aplicativos operacionais" className="space-y-3">
              <h2 className="text-base font-semibold text-white">Aplicativos operacionais</h2>
              <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); setActiveTab('veiculos'); }}>
                <input aria-label="Buscar veículo" value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} placeholder="Buscar veículo por placa ou proprietário..." className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                <button type="submit" className="rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">Buscar no RENAVAM</button>
              </form>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {[
                  ['servico', 'Meus turnos', Radio, 'Histórico de serviço', 'text-blue-400 bg-blue-500/10'],
                  ['cad', 'CAD', RadioTower, 'Ocorrências', 'text-orange-400 bg-orange-500/10'],
                  ['mapa', 'Mapa operacional', Map, 'Posição das unidades', 'text-emerald-400 bg-emerald-500/10'],
                  ['infopen', 'INFOPEN', Users, 'Em manutenção', 'text-violet-400 bg-violet-500/10'],
                  ['veiculos', 'RENAVAM', Car, 'Consulta veicular', 'text-cyan-400 bg-cyan-500/10'],
                  ['transito', 'Trânsito', ClipboardList, 'Abordagens e multas', 'text-amber-400 bg-amber-500/10'],
                  ['relatorios', 'Relatórios', FileText, 'Registros policiais', 'text-indigo-400 bg-indigo-500/10'],
                  ['codigo-penal', 'Código Penal', Scale, 'Legislação penal', 'text-rose-400 bg-rose-500/10'],
                  ['hierarquia', 'Hierarquia', Megaphone, 'Efetivo e comunicados', 'text-teal-400 bg-teal-500/10'],
                  ...(isHighCommand ? [['comando', 'Alto Comando', Award, 'Administração', 'text-yellow-400 bg-yellow-500/10']] : [])
                ].map(([id, label, Icon, description, color]) => (
                  <button key={id} type="button" onClick={() => id === 'servico' ? document.getElementById('controle-servico')?.scrollIntoView({ block: 'start' }) : setActiveTab(id)} className="min-w-0 min-h-[112px] rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-400 flex flex-col items-center justify-center gap-2 p-3 text-center">
                    <span className={`rounded-xl p-2.5 ${color}`}><Icon className="w-6 h-6" aria-hidden="true" /></span>
                    <span className="text-sm font-semibold text-white break-words">{label}</span>
                    <span className="text-xs text-slate-400">{description}</span>
                  </button>
                ))}
              </div>
            </section>
            <div id="controle-servico" className="scroll-mt-48 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-slate-900/80 backdrop-blur-sm border border-blue-500/25 shadow-xl shadow-blue-950/20 rounded-2xl p-6 space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-300 mb-3">Meus Últimos Turnos Registrados</h3>
                  <div className="space-y-2">
                    {dutyLogs
                      .filter((l) => l.officer_nick.toLowerCase() === currentUser.roblox_nick.toLowerCase())
                      .slice(0, 5)
                      .map((log) => (
                        <div
                          key={log.id}
                          className="bg-slate-950/80 border border-blue-500/20 rounded-xl p-3 space-y-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-white">
                                {log.vtr_prefix} • {log.patrol_area}
                              </div>
                              <div className="text-slate-400 font-mono text-[11px]">
                                Início: {formatDateTime(log.started_at)} | Fim: {log.ended_at ? formatDateTime(log.ended_at) : 'Ativo'}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-emerald-400">
                                {formatDuration(log.duration_seconds)}
                              </span>
                              <button
                                onClick={() => copyDiscordFormat(formatDutyForDiscord(log), log.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1"
                              >
                                {copiedId === log.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                Discord
                              </button>
                            </div>
                          </div>
                          {log.summary_notes && (
                            <div className="text-[11px] text-slate-300 bg-slate-900/90 border border-slate-800/80 rounded-lg px-2.5 py-1.5">
                              <strong className="text-slate-400">Observações:</strong> {log.summary_notes}
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/80 backdrop-blur-sm border border-blue-500/25 shadow-xl shadow-blue-950/20 rounded-2xl p-5">
                <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  Efetivo em Serviço Agora ({activeShiftsAll.length})
                </h3>

                {activeShiftsAll.length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-950 p-4 rounded-xl border border-slate-800">
                    Nenhum policial em serviço no momento. Inicie seu turno no topo da central.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activeShiftsAll.map((s) => (
                      <div key={s.id} className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{s.officer_rp_name}</span>
                          <span className="text-[10px] font-mono text-emerald-400 font-bold">EM SERVIÇO</span>
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          {s.officer_rank} • {s.vtr_prefix}
                        </div>
                        <div className="text-slate-500 font-mono text-[10px] mt-2">
                          Entrada: {formatDateTime(s.started_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <OperationalStatus currentUser={currentUser}/>

            {isHighCommand && (
              <div className="bg-slate-900/80 backdrop-blur-sm border border-amber-500/25 shadow-xl shadow-blue-950/20 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <Clock className="w-5 h-5 text-amber-400" />
                      Auditoria Completa de Turnos / Ponto ({dutyLogs.length} registros)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Acompanhe horários exatos de entrada, saída, tempo patrulhado e observações/multas de cada policial.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <select
                      value={dutyFilterOfficer}
                      onChange={(e) => setDutyFilterOfficer(e.target.value)}
                      style={{ colorScheme: 'dark' }}
                      className="bg-slate-950/80 border border-blue-500/20 rounded-lg px-3 py-1.5 text-xs text-slate-200"
                    >
                      <option value="TODOS">Todos os Policiais</option>
                      {officers.map((o) => (
                        <option key={o.id} value={o.roblox_nick}>
                          {o.badge_number} • {o.rp_name} (@{o.roblox_nick})
                        </option>
                      ))}
                    </select>

                    <select
                      value={dutyFilterStatus}
                      onChange={(e) => setDutyFilterStatus(e.target.value)}
                      style={{ colorScheme: 'dark' }}
                      className="bg-slate-950/80 border border-blue-500/20 rounded-lg px-3 py-1.5 text-xs text-slate-200"
                    >
                      <option value="TODOS">Todos os Status</option>
                      <option value="EM_SERVICO">Em Serviço</option>
                      <option value="FINALIZADO">Turnos Encerrados</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                        <th className="py-2.5 px-3">Policial / Matrícula</th>
                        <th className="py-2.5 px-3">Patente</th>
                        <th className="py-2.5 px-3">Viatura / Área</th>
                        <th className="py-2.5 px-3">Início do Turno</th>
                        <th className="py-2.5 px-3">Término do Turno</th>
                        <th className="py-2.5 px-3">Tempo Patrulhado</th>
                        <th className="py-2.5 px-3">Observações / Multas</th>
                        <th className="py-2.5 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs">
                      {filteredDutyLogs.map((log) => {
                        const liveSec =
                          log.status === 'EM_SERVICO'
                            ? Math.floor((nowTick - new Date(log.started_at).getTime()) / 1000)
                            : log.duration_seconds;
                        return (
                          <tr key={log.id} className="hover:bg-blue-950/40 transition-colors">
                            <td className="py-3 px-3">
                              <div className="font-bold text-white">{log.officer_rp_name}</div>
                              <div className="text-[11px] font-mono text-slate-400">
                                {log.badge_number} • @{log.officer_nick}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-slate-300">{log.officer_rank}</td>
                            <td className="py-3 px-3">
                              <div className="text-blue-400 font-semibold">{log.vtr_prefix}</div>
                              <div className="text-[11px] text-slate-400">{log.patrol_area}</div>
                            </td>
                            <td className="py-3 px-3 font-mono text-emerald-300">
                              {formatDateTime(log.started_at)}
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-300">
                              {log.ended_at ? (
                                formatDateTime(log.ended_at)
                              ) : (
                                <span className="text-emerald-400 italic">Em andamento...</span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-white">
                              {formatDuration(liveSec)}
                            </td>
                            <td className="py-3 px-3 text-slate-300 max-w-xs">
                              {log.summary_notes || '—'}
                            </td>
                            <td className="py-3 px-3">
                              {log.status === 'EM_SERVICO' ? (
                                <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  EM SERVIÇO
                                </span>
                              ) : (
                                <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                                  ENCERRADO
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
  );
}


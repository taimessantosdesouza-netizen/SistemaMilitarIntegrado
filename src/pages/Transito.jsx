
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo
} from 'react';

import {
  Car,
  ClipboardList,
  FileCheck,
  Wallet,
  Search,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Clock,
  BookOpen
} from 'lucide-react';

import transitoService from '../services/transitoService';
import AbordagemForm from '../components/transito/AbordagemForm';
import AutuacaoForm from '../components/transito/AutuacaoForm';
import InfracoesSelector from '../components/transito/InfracoesSelector';
import AutuacaoActions from '../components/transito/AutuacaoActions';
import AutuacaoHistorico from '../components/transito/AutuacaoHistorico';
const BTN = 'rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50';


const STATUS = {
  ABERTA: 'Aberta',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
  RASCUNHO: 'Rascunho',
  APLICADA: 'Aplicada'
};

const STATUS_COLORS = {
  ABERTA: 'bg-blue-500/10 text-blue-300',
  FINALIZADA: 'bg-emerald-500/10 text-emerald-300',
  CANCELADA: 'bg-red-500/10 text-red-300',
  RASCUNHO: 'bg-amber-500/10 text-amber-300',
  APLICADA: 'bg-emerald-500/10 text-emerald-300'
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-lg px-3 py-1
        text-xs font-semibold ${
          STATUS_COLORS[status] ||
          'bg-slate-800 text-slate-300'
        }`}
    >
      {STATUS[status] || status}
    </span>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-400">
          {title}
        </p>

        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-white break-words">
        {value}
      </p>
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <ClipboardList className="mb-4 h-12 w-12 text-slate-600" />

      <h3 className="font-semibold text-slate-200">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function Transito({
  currentUser,
  activeShift,
  isHighCommand = false
}) {
  const [aba, setAba] = useState('abordagens');
  const [abordagens, setAbordagens] = useState([]);
  const [autuacoes, setAutuacoes] = useState([]);
  const [catalogo, setCatalogo] = useState([]);

  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('TODOS');

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modal, setModal] = useState(null);
  const [selecionada, setSelecionada] = useState(null);
  const [painel, setPainel] = useState('itens');
  const [versao, setVersao] = useState(0);
  const [fechamento, setFechamento] = useState(null);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erroAcao, setErroAcao] = useState('');
  const trava = useRef(false);
  const autuacaoAtual = autuacoes.find(a => a.id === selecionada);
  const abordagemAtual = abordagens.find(a => a.id === autuacaoAtual?.traffic_stop_id);
  const propria = a => Boolean(activeShift?.id && currentUser?.id && a.officer_id === currentUser.id && a.duty_id === activeShift.id);
  const podeFechar = a => a.status === 'ABERTA' && (isHighCommand || propria(a));


  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErro('');

    try {
      const [
        dadosAbordagens,
        dadosAutuacoes,
        dadosCatalogo
      ] = await Promise.all([
        transitoService.listarAbordagens(),
        transitoService.listarAutuacoes(),
        transitoService.listarCatalogoCTB(isHighCommand)
      ]);

      setAbordagens(dadosAbordagens);
      setAutuacoes(dadosAutuacoes);
      setCatalogo(dadosCatalogo);

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível carregar os registros.'
      );
    } finally {
      setCarregando(false);
    }
  }, [isHighCommand]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados, currentUser?.id]);

  async function sincronizar() {
    await carregarDados();
    setVersao(v => v + 1);
  }
  function abrirAutuacao(id) {
    setSelecionada(id);
    setPainel('itens');
    trocarAba('autuacoes');
  }
  async function confirmarFechamento() {
    if (trava.current || !fechamento) return;
    const alvo = abordagens.find(a => a.id === fechamento.id);
    if (!alvo || !podeFechar(alvo)) return;
    if (fechamento.acao === 'CANCELAR' && !motivo.trim()) return;
    trava.current = true;
    setOcupado(true);
    setErroAcao('');
    try {
      await transitoService.encerrarAbordagem(alvo.id, fechamento.acao, motivo);
      setFechamento(null);
      await sincronizar();
    } catch (e) { setErroAcao(e.message); }
    finally { trava.current = false; setOcupado(false); }
  }
  function trocarAba(novaAba) {
    setAba(novaAba);
    setBusca('');
    setFiltroStatus('TODOS');
  }

  const indicadores = useMemo(() => {
    const aplicadas = autuacoes.filter(
      item => item.status === 'APLICADA'
    );

    return {
      abertas: abordagens.filter(
        item => item.status === 'ABERTA'
      ).length,

      pendentes: autuacoes.filter(
        item => item.status === 'RASCUNHO'
      ).length,

      aplicadas: aplicadas.length,

      valor: aplicadas.reduce(
        (total, item) =>
          total + Number(item.total_fine || 0),
        0
      )
    };
  }, [abordagens, autuacoes]);

  const registros = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    let dados = [];

    if (aba === 'abordagens') {
      dados = abordagens;
    } else if (aba === 'autuacoes') {
      dados = autuacoes;
    } else {
      dados = catalogo;
    }

    return dados.filter(item => {
      const campos = [
        item.stop_number,
        item.autuation_number,
        item.driver_name,
        item.driver_passport,
        item.offender_name,
        item.offender_passport,
        item.vehicle_plate,
        item.officer_nick,
        item.location,
        item.infraction_code,
        item.article,
        item.title,
        item.description
      ];

      const correspondeBusca =
        !termo ||
        campos.some(campo =>
          String(campo ?? '')
            .toLowerCase()
            .includes(termo)
        );

      const correspondeStatus =
        aba === 'catalogo' ||
        filtroStatus === 'TODOS' ||
        item.status === filtroStatus;

      return correspondeBusca && correspondeStatus;
    });
  }, [
    aba,
    busca,
    filtroStatus,
    abordagens,
    autuacoes,
    catalogo
  ]);

  const abas = [
    {
      id: 'abordagens',
      label: 'Abordagens',
      icon: Car
    },
    {
      id: 'autuacoes',
      label: 'Autuações',
      icon: ClipboardList
    },
    {
      id: 'catalogo',
      label: 'Catálogo CTB',
      icon: BookOpen
    }
  ];

  return (
    <div className="space-y-6">

      {/* CABEÇALHO */}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <div className="flex items-center gap-4">

          <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-3">
            <Car className="h-7 w-7 text-blue-400" />
          </div>

          <div>
            <p className="text-xs text-slate-400">
              PMESP • São Paulo Roleplay
            </p>

            <h1 className="text-2xl font-bold text-white">
              Central de Trânsito
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Controle de abordagens e autuações
            </p>
          </div>

        </div>

        <div className="flex flex-wrap items-center gap-2">

          <button type="button" disabled={!activeShift || carregando || Boolean(erro)} onClick={() => setModal({ tipo: 'abordagem' })} className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">+ Nova abordagem</button>
          {isHighCommand && (
            <span className="flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300">
              <ShieldCheck className="h-4 w-4" />
              Alto Comando
            </span>
          )}

          <span
            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
              activeShift
                ? 'bg-emerald-500/10 text-emerald-300'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {activeShift
              ? 'Em serviço'
              : 'Fora de serviço'}
          </span>

          <button
            type="button"
            onClick={carregarDados}
            disabled={carregando}
            aria-label="Atualizar registros"
            className="rounded-lg border border-slate-700 bg-slate-800 p-2.5 text-slate-300 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                carregando ? 'animate-spin' : ''
              }`}
            />
          </button>

        </div>
      </section>

      {/* AVISO OPERACIONAL */}

      {!activeShift && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">
          <Clock className="h-5 w-5 shrink-0" />

          <p>
            Você está fora de serviço. Inicie seu turno
            para registrar abordagens e autuações.
          </p>
        </div>
      )}

      {/* INDICADORES */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        <StatCard
          title="Abordagens abertas"
          value={carregando || erro ? '—' : indicadores.abertas}
          icon={Car}
          color="bg-blue-500/10 text-blue-400"
        />

        <StatCard
          title="Autuações pendentes"
          value={carregando || erro ? '—' : indicadores.pendentes}
          icon={ClipboardList}
          color="bg-amber-500/10 text-amber-400"
        />

        <StatCard
          title="Multas aplicadas"
          value={carregando || erro ? '—' : indicadores.aplicadas}
          icon={FileCheck}
          color="bg-emerald-500/10 text-emerald-400"
        />

        <StatCard
          title="Valor aplicado"
          value={
            carregando || erro
              ? '—'
              : transitoService.formatarMulta(
                  indicadores.valor
                )
          }
          icon={Wallet}
          color="bg-cyan-500/10 text-cyan-400"
        />

      </section>

      <p className="text-xs text-slate-500">
        {isHighCommand
          ? 'Indicadores dos registros acessíveis ao Alto Comando.'
          : 'Indicadores dos seus registros operacionais.'}
      </p>

      {/* ÁREA DE CONSULTAS */}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        {/* NAVEGAÇÃO INTERNA */}

        <div className="flex flex-wrap gap-2 border-b border-slate-800 p-3">

          {abas.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => trocarAba(item.id)}
                aria-pressed={aba === item.id}
                className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  aba === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}

        </div>

        {/* PESQUISA E FILTROS */}

        <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row">

          <div className="relative flex-1">

            <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />

            <input
              type="search"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder={
                aba === 'catalogo'
                  ? 'Buscar artigo, código ou infração...'
                  : 'Buscar nome, placa ou registro...'
              }
              aria-label="Pesquisar registros"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
            />

          </div>

          {aba !== 'catalogo' && (
            <select
              value={filtroStatus}
              onChange={e =>
                setFiltroStatus(e.target.value)
              }
              aria-label="Filtrar por status"
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
            >
              <option value="TODOS">
                Todos os status
              </option>

              {aba === 'abordagens' ? (
                <>
                  <option value="ABERTA">
                    Abertas
                  </option>
                  <option value="FINALIZADA">
                    Finalizadas
                  </option>
                </>
              ) : (
                <>
                  <option value="RASCUNHO">
                    Rascunhos
                  </option>
                  <option value="APLICADA">
                    Aplicadas
                  </option>
                </>
              )}

              <option value="CANCELADA">
                Canceladas
              </option>
            </select>
          )}

        </div>

        {/* ERROS */}

        {erro ? (
          <div className="m-4 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">

            <AlertCircle className="h-5 w-5 shrink-0" />

            <div>
              <p className="font-semibold">
                Falha ao carregar registros
              </p>

              <p className="mt-1">{erro}</p>

              <button
                type="button"
                onClick={carregarDados}
                className="mt-3 font-semibold underline"
              >
                Tentar novamente
              </button>
            </div>

          </div>

        ) : carregando ? (

          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Carregando registros...
          </div>

        ) : registros.length === 0 ? (

          <EmptyState
            title="Nenhum registro encontrado"
            description={
              aba === 'catalogo'
                ? 'Nenhuma infração disponível para esta consulta.'
                : 'Os registros operacionais aparecerão aqui.'
            }
          />

        ) : (

          <div className="space-y-3 p-4">

            {registros.map(item => (

              <article
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
              >

                {aba === 'abordagens' && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">

                      <div>
                        <p className="text-xs text-blue-400">
                          ABORDAGEM #{item.stop_number}
                        </p>

                        <h3 className="mt-1 font-semibold text-white">
                          {item.driver_name}
                        </h3>
                      </div>

                      <StatusBadge status={item.status} />

                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-400 md:grid-cols-4">

                      <div>
                        <p className="text-xs text-slate-500">
                          Placa
                        </p>
                        {item.vehicle_plate || 'Não informada'}
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Local
                        </p>
                        {item.location}
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Policial
                        </p>
                        {item.officer_nick}
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Registro
                        </p>
                        {transitoService.formatarDataTransito(
                          item.created_at
                        )}
                      </div>

                    </div>

                    <p className="mt-3 break-words border-t border-slate-800 pt-3 text-sm text-slate-400">
                      Motivo: {item.reason}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {item.status === 'ABERTA' && propria(item) && <button type="button" className={BTN} onClick={() => setModal({ tipo: 'autuacao', id: item.id })}>Nova autuação</button>}
                      {podeFechar(item) && ['FINALIZAR','CANCELAR'].map(acao => <button key={acao} type="button" className={BTN} onClick={() => {setFechamento({id:item.id, acao}); setMotivo(''); setErroAcao('');}}>{acao === 'FINALIZAR' ? 'Finalizar abordagem' : 'Cancelar abordagem'}</button>)}
                    </div>
                  </>
                )}

                {aba === 'autuacoes' && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">

                      <div>
                        <p className="text-xs text-blue-400">
                          AUTUAÇÃO #{item.autuation_number}
                        </p>

                        <h3 className="mt-1 font-semibold text-white">
                          {item.offender_name}
                        </h3>
                      </div>

                      <StatusBadge status={item.status} />

                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-400 md:grid-cols-4">

                      <div>
                        <p className="text-xs text-slate-500">
                          Placa
                        </p>
                        {item.vehicle_plate || 'Não informada'}
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Policial
                        </p>
                        {item.officer_nick}
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Valor da autuação
                        </p>

                        <p className="font-bold text-emerald-400">
                          {transitoService.formatarMulta(
                            item.total_fine
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Registro
                        </p>

                        {transitoService.formatarDataTransito(
                          item.created_at
                        )}
                      </div>

                    </div>

                    <button type="button" className={`${BTN} mt-4`} onClick={() => abrirAutuacao(item.id)}>Abrir autuação</button>
                    {item.cancellation_reason && (
                      <p className="mt-3 break-words rounded-lg bg-red-500/5 p-3 text-sm text-red-300">
                        Cancelamento: {item.cancellation_reason}
                      </p>
                    )}
                  </>
                )}

                {aba === 'catalogo' && (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">

                      <div>
                        <p className="text-xs font-semibold text-blue-400">
                          {item.infraction_code}
                        </p>

                        <h3 className="mt-1 font-semibold text-white">
                          {item.title}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {item.article}
                        </p>
                      </div>

                      <span
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          item.is_active
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.is_active
                          ? 'Ativa'
                          : 'Inativa'}
                      </span>

                    </div>

                    <p className="mt-3 break-words text-sm text-slate-400">
                      {item.description}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-3 md:grid-cols-3">

                      <div>
                        <p className="text-xs text-slate-500">
                          Valor
                        </p>

                        <p className="font-bold text-emerald-400">
                          {transitoService.formatarMulta(
                            item.fine_amount
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Gravidade
                        </p>

                        <p className="text-sm text-slate-200">
                          {item.severity}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Pontos de referência
                        </p>

                        <p className="text-sm text-slate-200">
                          {item.license_points ?? 0}
                        </p>
                      </div>

                    </div>
                  </>
                )}

              </article>

            ))}

          </div>
        )}

        {!carregando && !erro && (
          <footer className="border-t border-slate-800 px-4 py-3 text-xs text-slate-500">
            {registros.length} registro(s) encontrado(s)
          </footer>
        )}

      </section>

      {aba === 'autuacoes' && autuacaoAtual && !carregando && !erro && (
        <section className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-white">Autuação #{autuacaoAtual.autuation_number} — {autuacaoAtual.offender_name}</h2><button className={BTN} onClick={() => setSelecionada(null)}>Fechar detalhes</button></div>
          <div className="flex flex-wrap gap-2">{[['itens','Infrações'],['acoes','Aplicação e cancelamento'],...(isHighCommand ? [['historico','Histórico']] : [])].map(([id,label]) => <button key={id} className={`${BTN} ${painel === id ? 'bg-blue-600' : ''}`} onClick={() => setPainel(id)}>{label}</button>)}</div>
          {painel === 'itens' && <InfracoesSelector key={autuacaoAtual.id} autuacao={autuacaoAtual} abordagem={abordagemAtual} currentUser={currentUser} activeShift={activeShift} onChange={sincronizar} />}
          {painel === 'acoes' && <AutuacaoActions key={autuacaoAtual.id} autuacao={autuacaoAtual} abordagem={abordagemAtual} currentUser={currentUser} activeShift={activeShift} isHighCommand={isHighCommand} onChange={sincronizar} />}
          {painel === 'historico' && isHighCommand && <AutuacaoHistorico autuacao={autuacaoAtual} isHighCommand={isHighCommand} refreshKey={versao} />}
        </section>
      )}
      {modal?.tipo === 'abordagem' && <AbordagemForm activeShift={activeShift} onClose={() => setModal(null)} onSuccess={async () => {trocarAba('abordagens'); await sincronizar();}} />}
      {modal?.tipo === 'autuacao' && <AutuacaoForm abordagem={abordagens.find(a => a.id === modal.id)} currentUser={currentUser} activeShift={activeShift} onClose={() => setModal(null)} onSuccess={async a => {await sincronizar(); abrirAutuacao(a.id);}} />}
      {fechamento && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"><section role="dialog" aria-modal="true" aria-label="Encerrar abordagem" className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
        <h2 className="text-xl font-bold text-white">{fechamento.acao === 'FINALIZAR' ? 'Finalizar' : 'Cancelar'} abordagem</h2>
        <p className="text-sm text-slate-400">Resolva todas as autuações em rascunho antes de encerrar. Abordagens com autuações aplicadas não podem ser canceladas.</p>
        {fechamento.acao === 'CANCELAR' && <textarea aria-label="Justificativa" placeholder="Justificativa obrigatória" value={motivo} onChange={e => setMotivo(e.target.value)} disabled={ocupado} className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white" />}
        {erroAcao && <p role="alert" className="text-sm text-red-300">{erroAcao}</p>}
        <div className="flex justify-end gap-2"><button className={BTN} disabled={ocupado} onClick={() => setFechamento(null)}>Voltar</button><button className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50" disabled={ocupado || (fechamento.acao === 'CANCELAR' && !motivo.trim())} onClick={confirmarFechamento}>{ocupado ? 'Processando...' : 'Confirmar'}</button></div>
      </section></div>}
    </div>
  );
}

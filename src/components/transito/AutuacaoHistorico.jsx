
import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import {
  History,
  ShieldCheck,
  ClipboardList,
  PlusCircle,
  MinusCircle,
  CheckCircle2,
  Ban,
  Pencil,
  RefreshCw,
  AlertCircle,
  Lock,
  User,
  Clock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

import transitoService from '../../services/transitoService';

const EVENTOS = {
  CRIACAO: {
    label: 'Autuação criada',
    icon: ClipboardList,
    color: 'text-blue-400',
    background: 'bg-blue-500/10'
  },

  ATUALIZACAO: {
    label: 'Autuação atualizada',
    icon: Pencil,
    color: 'text-cyan-400',
    background: 'bg-cyan-500/10'
  },

  ITEM_ADICIONADO: {
    label: 'Infração adicionada',
    icon: PlusCircle,
    color: 'text-emerald-400',
    background: 'bg-emerald-500/10'
  },

  ITEM_REMOVIDO: {
    label: 'Infração removida',
    icon: MinusCircle,
    color: 'text-orange-400',
    background: 'bg-orange-500/10'
  },

  ITEM_ATUALIZADO: {
    label: 'Infração atualizada',
    icon: Pencil,
    color: 'text-cyan-400',
    background: 'bg-cyan-500/10'
  },

  APLICACAO: {
    label: 'Autuação aplicada',
    icon: CheckCircle2,
    color: 'text-emerald-400',
    background: 'bg-emerald-500/10'
  },

  CANCELAMENTO: {
    label: 'Autuação cancelada',
    icon: Ban,
    color: 'text-red-400',
    background: 'bg-red-500/10'
  }
};

const STATUS = {
  RASCUNHO: 'Rascunho',
  APLICADA: 'Aplicada',
  CANCELADA: 'Cancelada'
};

const FILTROS = [
  ['TODOS', 'Todos os eventos'],
  ...Object.entries(EVENTOS).map(
    ([value, config]) => [
      value,
      config.label
    ]
  )
];

function StatusBadge({ status }) {
  if (!status) return null;

  const cores = {
    RASCUNHO: 'bg-amber-500/10 text-amber-300',
    APLICADA: 'bg-emerald-500/10 text-emerald-300',
    CANCELADA: 'bg-red-500/10 text-red-300'
  };

  return (
    <span
      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
        cores[status] ||
        'bg-slate-800 text-slate-300'
      }`}
    >
      {STATUS[status] || status}
    </span>
  );
}

function DadosTecnicos({ title, data }) {
  if (data == null) return null;

  return (
    <div className="min-w-0 space-y-2">

      <p className="text-xs font-semibold text-slate-400">
        {title}
      </p>

      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-slate-300">
        {JSON.stringify(data, null, 2)}
      </pre>

    </div>
  );
}

function EventoCard({
  evento,
  expandido,
  onToggle
}) {
  const config =
    EVENTOS[evento.event_type] || {
      label: evento.event_type,
      icon: History,
      color: 'text-slate-400',
      background: 'bg-slate-800'
    };

  const Icon = config.icon;

  const possuiDados =
    evento.previous_data != null ||
    evento.new_data != null;

  return (
    <article className="relative rounded-xl border border-slate-800 bg-slate-950/60 p-4">

      {/* IDENTIFICACAO DO EVENTO */}

      <div className="flex items-start gap-3">

        <div
          className={`shrink-0 rounded-xl p-3 ${
            config.background
          }`}
        >
          <Icon
            className={`h-5 w-5 ${
              config.color
            }`}
          />
        </div>

        <div className="min-w-0 flex-1">

          <div className="flex flex-wrap items-center justify-between gap-2">

            <h4
              className={`font-semibold ${
                config.color
              }`}
            >
              {config.label}
            </h4>

            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />

              {transitoService.formatarDataTransito(
                evento.created_at
              )}
            </span>

          </div>

          <p className="mt-2 break-words text-sm leading-relaxed text-slate-300">
            {evento.description}
          </p>

        </div>

      </div>

      {/* AUTOR DO EVENTO */}

      <div className="mt-4 flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900 p-3">

        <User className="mt-1 h-4 w-4 shrink-0 text-blue-400" />

        <div className="min-w-0">

          <p className="text-xs text-slate-500">
            Responsável pela operação
          </p>

          <p className="mt-1 break-words text-sm font-semibold text-white">
            {evento.officer_nick}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {evento.officer_rank}
            {' • '}
            {evento.badge_number}
          </p>

        </div>

      </div>

      {/* ALTERACAO DE STATUS */}

      {(evento.previous_status ||
        evento.new_status) && (

        <div className="mt-4 flex flex-wrap items-center gap-2">

          <span className="text-xs text-slate-500">
            Status:
          </span>

          {evento.previous_status ? (

            <StatusBadge
              status={evento.previous_status}
            />

          ) : (

            <span className="text-xs text-slate-500">
              Registro inicial
            </span>

          )}

          <span className="text-slate-600">
            →
          </span>

          <StatusBadge
            status={evento.new_status}
          />

        </div>

      )}

      {/* JUSTIFICATIVA */}

      {evento.justification && (

        <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">

          <p className="text-xs font-semibold text-amber-300">
            Justificativa registrada
          </p>

          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-300">
            {evento.justification}
          </p>

        </div>

      )}

      {/* DADOS TECNICOS */}

      {possuiDados && (

        <div className="mt-4 border-t border-slate-800 pt-3">

          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expandido}
            className="flex w-full items-center justify-between gap-3 rounded-lg p-2 text-left text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"
          >

            Dados técnicos da operação

            {expandido ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}

          </button>

          {expandido && (

            <div className="mt-3 grid min-w-0 gap-3 lg:grid-cols-2">

              <DadosTecnicos
                title="Dados anteriores"
                data={evento.previous_data}
              />

              <DadosTecnicos
                title="Dados posteriores"
                data={evento.new_data}
              />

            </div>

          )}

        </div>

      )}

    </article>
  );
}

export default function AutuacaoHistorico({
  autuacao,
  isHighCommand = false,
  refreshKey = 0
}) {
  const [eventos, setEventos] = useState([]);
  const [filtro, setFiltro] = useState('TODOS');
  const [ordem, setOrdem] = useState('RECENTES');
  const [expandidos, setExpandidos] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const requisicao = useRef(0);

  const autuacaoId = autuacao?.id;

  // ==========================================
  // CONSULTAR HISTORICO
  // ==========================================

  const carregarHistorico = useCallback(async () => {
    const numero = ++requisicao.current;

    setErro('');

    if (!isHighCommand || !autuacaoId) {
      setEventos([]);
      setCarregando(false);
      return;
    }

    setCarregando(true);

    try {
      const dados =
        await transitoService.listarHistoricoAutuacao(
          autuacaoId
        );

      if (numero !== requisicao.current) return;

      setEventos(dados);

    } catch (error) {
      if (numero !== requisicao.current) return;

      setEventos([]);

      setErro(
        error.message ||
        'Não foi possível consultar o histórico.'
      );

    } finally {
      if (numero === requisicao.current) {
        setCarregando(false);
      }
    }

  }, [autuacaoId, isHighCommand]);

  useEffect(() => {
    setEventos([]);
    setExpandidos([]);
    setFiltro('TODOS');
    setOrdem('RECENTES');

    carregarHistorico();

    return () => {
      requisicao.current += 1;
    };

  }, [carregarHistorico, refreshKey]);

  function alternarEvento(id) {
    setExpandidos(anteriores =>
      anteriores.includes(id)
        ? anteriores.filter(item => item !== id)
        : [...anteriores, id]
    );
  }

  const registros = eventos
    .filter(evento =>
      filtro === 'TODOS' ||
      evento.event_type === filtro
    )
    .sort((a, b) => {
      const diferenca =
        new Date(a.created_at).getTime() -
        new Date(b.created_at).getTime();

      return ordem === 'RECENTES'
        ? -diferenca
        : diferenca;
    });

  if (!autuacaoId) return null;

  // ==========================================
  // ACESSO RESTRITO
  // ==========================================

  if (!isHighCommand) {
    return (
      <section className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900 p-5">

        <Lock className="h-5 w-5 shrink-0 text-slate-500" />

        <div>

          <p className="font-semibold text-slate-300">
            Histórico administrativo restrito
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            A auditoria detalhada das operações
            está disponível somente ao Alto Comando.
          </p>

        </div>

      </section>
    );
  }

  return (
    <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5">

      {/* CABECALHO */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3">
            <History className="h-6 w-6 text-blue-400" />
          </div>

          <div>

            <h3 className="text-lg font-bold text-white">
              Histórico administrativo
            </h3>

            <p className="text-xs text-slate-400">
              Autuação #{autuacao.autuation_number}
            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={carregarHistorico}
          disabled={carregando}
          aria-label="Atualizar histórico"
          className="rounded-xl border border-slate-700 p-3 text-slate-400 hover:text-white disabled:opacity-50"
        >

          <RefreshCw
            className={`h-4 w-4 ${
              carregando ? 'animate-spin' : ''
            }`}
          />

        </button>

      </div>

      {/* PROTECAO DE AUDITORIA */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

        <ShieldCheck className="h-5 w-5 shrink-0 text-blue-400" />

        <div>

          <p className="text-sm font-semibold text-blue-300">
            Registro protegido
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Os eventos são registrados pelo backend.
            A interface não permite editar ou excluir
            registros do histórico administrativo.
          </p>

        </div>

      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

        {[
          {
            label: 'Total de eventos',
            value: eventos.length
          },
          {
            label: 'Infrações adicionadas',
            value: eventos.filter(
              item =>
                item.event_type === 'ITEM_ADICIONADO'
            ).length
          },
          {
            label: 'Infrações removidas',
            value: eventos.filter(
              item =>
                item.event_type === 'ITEM_REMOVIDO'
            ).length
          }
        ].map(item => (

          <div
            key={item.label}
            className="rounded-xl border border-slate-800 bg-slate-950 p-4"
          >

            <p className="text-xs text-slate-500">
              {item.label}
            </p>

            <p className="mt-2 text-xl font-bold text-white">
              {carregando || erro
                ? '—'
                : item.value}
            </p>

          </div>

        ))}

      </div>

      {/* FILTROS */}

      <div className="grid gap-3 sm:grid-cols-2">

        <select
          value={filtro}
          onChange={event =>
            setFiltro(event.target.value)
          }
          aria-label="Filtrar eventos"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
        >

          {FILTROS.map(([value, label]) => (

            <option key={value} value={value}>
              {label}
            </option>

          ))}

        </select>

        <select
          value={ordem}
          onChange={event =>
            setOrdem(event.target.value)
          }
          aria-label="Ordenar eventos"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
        >

          <option value="RECENTES">
            Mais recentes primeiro
          </option>

          <option value="ANTIGOS">
            Mais antigos primeiro
          </option>

        </select>

      </div>

      {/* CONTEUDO */}

      {erro ? (

        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
        >

          <AlertCircle className="h-5 w-5 shrink-0" />

          <div>

            <p>{erro}</p>

            <button
              type="button"
              onClick={carregarHistorico}
              className="mt-3 font-semibold underline"
            >
              Tentar novamente
            </button>

          </div>

        </div>

      ) : carregando ? (

        <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400">

          <RefreshCw className="h-5 w-5 animate-spin" />

          Consultando histórico...

        </div>

      ) : registros.length === 0 ? (

        <div className="py-12 text-center">

          <History className="mx-auto mb-3 h-10 w-10 text-slate-600" />

          <p className="font-semibold text-slate-300">
            Nenhum evento encontrado
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Não há eventos disponíveis para esta consulta.
          </p>

        </div>

      ) : (

        <div className="space-y-3">

          {registros.map(evento => (

            <EventoCard
              key={evento.id}
              evento={evento}
              expandido={
                expandidos.includes(evento.id)
              }
              onToggle={() =>
                alternarEvento(evento.id)
              }
            />

          ))}

        </div>

      )}

      {!carregando && !erro && (

        <footer className="border-t border-slate-800 pt-3 text-xs text-slate-500">
          Exibindo {registros.length} de{' '}
          {eventos.length} evento(s) consultado(s).
        </footer>

      )}

    </section>
  );
}


import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef
} from 'react';

import {
  Search,
  Plus,
  Trash2,
  Calculator,
  AlertCircle,
  BookOpen,
  ShieldCheck,
  RefreshCw,
  ClipboardList,
  Wallet
} from 'lucide-react';

import transitoService from '../../services/transitoService';

const GRAVIDADES = {
  LEVE: {
    label: 'Leve',
    color: 'bg-blue-500/10 text-blue-300'
  },
  MEDIA: {
    label: 'Média',
    color: 'bg-yellow-500/10 text-yellow-300'
  },
  GRAVE: {
    label: 'Grave',
    color: 'bg-orange-500/10 text-orange-300'
  },
  GRAVISSIMA: {
    label: 'Gravíssima',
    color: 'bg-red-500/10 text-red-300'
  }
};

const RESPONSAVEIS = {
  CONDUTOR: 'Condutor',
  PROPRIETARIO: 'Proprietário',
  OUTRO: 'Outro responsável'
};

const INPUT_CLASS = `
  w-full rounded-xl border border-slate-700
  bg-slate-950 px-4 py-3 text-sm text-white
  outline-none focus:border-blue-500
  placeholder:text-slate-500
`;

function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function GravidadeBadge({ gravidade }) {
  const config = GRAVIDADES[gravidade];

  return (
    <span
      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
        config?.color ||
        'bg-slate-800 text-slate-300'
      }`}
    >
      {config?.label || gravidade}
    </span>
  );
}

export default function InfracoesSelector({
  autuacao,
  abordagem,
  currentUser,
  activeShift,
  onChange
}) {
  const [catalogo, setCatalogo] = useState([]);
  const [itens, setItens] = useState([]);

  const [busca, setBusca] = useState('');
  const [gravidade, setGravidade] = useState('TODAS');

  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState(false);

  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const [itemRemocao, setItemRemocao] = useState(null);
  const [justificativa, setJustificativa] = useState('');

  const bloqueio = useRef(false);
  const requisicao = useRef(0);

  const autuacaoId = autuacao?.id;

  const podeEditar = Boolean(
    autuacaoId &&
    autuacao.status === 'RASCUNHO' &&
    abordagem?.status === 'ABERTA' &&
    abordagem.id === autuacao.traffic_stop_id &&
    currentUser?.id &&
    activeShift?.id &&
    autuacao.officer_id === currentUser.id &&
    autuacao.duty_id === activeShift.id
  );

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const carregar = useCallback(async () => {
    const numero = ++requisicao.current;

    setCarregando(true);
    setErro('');

    try {
      if (!autuacaoId) {
        setItens([]);
        setCatalogo([]);
        return;
      }

      const [dadosItens, dadosCatalogo] =
        await Promise.all([
          transitoService.listarItensAutuacao(
            autuacaoId
          ),
          podeEditar
            ? transitoService.listarCatalogoCTB(false)
            : Promise.resolve([])
        ]);

      if (numero !== requisicao.current) return;

      setItens(dadosItens);
      setCatalogo(dadosCatalogo);

    } catch (error) {
      if (numero !== requisicao.current) return;

      setErro(
        error.message ||
        'Não foi possível carregar as infrações.'
      );

    } finally {
      if (numero === requisicao.current) {
        setCarregando(false);
      }
    }
  }, [autuacaoId, podeEditar]);

  useEffect(() => {
    setItens([]);
    setCatalogo([]);
    setBusca('');
    setGravidade('TODAS');
    setItemRemocao(null);
    setJustificativa('');
    setAviso('');

    carregar();

    return () => {
      requisicao.current += 1;
    };
  }, [carregar]);

  // ==========================================
  // FILTROS
  // ==========================================

  const idsAdicionados = useMemo(
    () => new Set(
      itens.map(item => item.catalog_id)
    ),
    [itens]
  );

  const catalogoCompativel = useMemo(() => {
    return catalogo.filter(item =>
      item.is_active === true &&
      item.responsible_party ===
        autuacao?.responsible_party &&
      typeof item.points_exempt === 'boolean'
    );
  }, [catalogo, autuacao?.responsible_party]);

  const resultados = useMemo(() => {
    const termo = normalizar(busca.trim());

    return catalogoCompativel.filter(item => {
      const correspondeBusca =
        !termo ||
        [
          item.infraction_code,
          item.article,
          item.title,
          item.description
        ].some(campo =>
          normalizar(campo).includes(termo)
        );

      const correspondeGravidade =
        gravidade === 'TODAS' ||
        item.severity === gravidade;

      return (
        correspondeBusca &&
        correspondeGravidade
      );
    });
  }, [
    catalogoCompativel,
    busca,
    gravidade
  ]);

  // ==========================================
  // RESUMO FINANCEIRO
  // ==========================================

  const resumo = useMemo(() => {
    const centavos = itens.reduce(
      (total, item) =>
        total + Math.round(
          Number(item.fine_amount ?? 0) * 100
        ),
      0
    );

    return {
      quantidade: itens.length,
      valor: centavos / 100,

      pontosReferencia: itens.reduce(
        (total, item) =>
          total + Number(
            item.reference_license_points ?? 0
          ),
        0
      ),

      pontosAplicados: itens.reduce(
        (total, item) =>
          total + Number(
            item.applied_license_points ?? 0
          ),
        0
      ),

      medidas: [
        ...new Set(
          itens.flatMap(item =>
            item.administrative_measures || []
          ).filter(Boolean)
        )
      ],

      penalidades: [
        ...new Set(
          itens.map(item =>
            item.additional_penalties
          ).filter(Boolean)
        )
      ]
    };
  }, [itens]);

  // ==========================================
  // ATUALIZAR INTERFACE APOS OPERACAO
  // ==========================================

  async function atualizarAposOperacao() {
    await carregar();

    try {
      await onChange?.();
    } catch {
      setAviso(
        'Operação registrada. Atualize a página para sincronizar os demais dados.'
      );
    }
  }

  // ==========================================
  // ADICIONAR INFRACAO
  // ==========================================

  async function adicionar(infracao) {
    if (
      !podeEditar ||
      bloqueio.current ||
      carregando ||
      erro ||
      idsAdicionados.has(infracao.id)
    ) return;

    bloqueio.current = true;
    setProcessando(true);
    setErro('');
    setAviso('');

    try {
      await transitoService.adicionarInfracao(
        autuacaoId,
        infracao.id
      );

      setAviso('Infração adicionada com sucesso.');

      await atualizarAposOperacao();

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível adicionar a infração.'
      );

    } finally {
      bloqueio.current = false;
      setProcessando(false);
    }
  }

  // ==========================================
  // REMOVER INFRACAO
  // ==========================================

  async function confirmarRemocao() {
    if (
      !podeEditar ||
      bloqueio.current ||
      carregando ||
      !itemRemocao
    ) return;

    if (!justificativa.trim()) {
      setErro('Informe a justificativa da remoção.');
      return;
    }

    bloqueio.current = true;
    setProcessando(true);
    setErro('');
    setAviso('');

    try {
      await transitoService.removerInfracao(
        autuacaoId,
        itemRemocao.id,
        justificativa.trim()
      );

      setItemRemocao(null);
      setJustificativa('');
      setAviso('Infração removida com sucesso.');

      await atualizarAposOperacao();

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível remover a infração.'
      );

    } finally {
      bloqueio.current = false;
      setProcessando(false);
    }
  }

  if (!autuacaoId) {
    return (
      <div className="rounded-xl border border-slate-800 p-6 text-sm text-slate-400">
        Selecione uma autuação para consultar suas infrações.
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* CABECALHO */}

      <section className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3">
            <Calculator className="h-6 w-6 text-blue-400" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Infrações da autuação
            </h3>

            <p className="text-xs text-slate-400">
              Autuação #{autuacao.autuation_number}
              {' • '}
              {RESPONSAVEIS[
                autuacao.responsible_party
              ] || autuacao.responsible_party}
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={carregar}
          disabled={carregando || processando}
          aria-label="Atualizar infrações"
          className="rounded-xl border border-slate-700 p-3 text-slate-400 hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              carregando ? 'animate-spin' : ''
            }`}
          />
        </button>

      </section>

      {/* MENSAGENS */}

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          {erro}
        </div>
      )}

      {aviso && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
        >
          {aviso}
        </div>
      )}

      {/* RESUMO */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        {[
          {
            label: 'Infrações',
            value: resumo.quantidade
          },
          {
            label: 'Valor total',
            value: transitoService.formatarMulta(
              resumo.valor
            )
          },
          {
            label: 'Pontos de referência',
            value: resumo.pontosReferencia
          },
          {
            label: 'Pontos registrados',
            value: resumo.pontosAplicados
          }
        ].map(item => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-800 bg-slate-950 p-4"
          >
            <p className="text-xs text-slate-400">
              {item.label}
            </p>

            <p className="mt-2 break-words text-xl font-bold text-white">
              {carregando || erro ? '—' : item.value}
            </p>
          </div>
        ))}

      </section>

      <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs leading-relaxed text-slate-400">

        <ShieldCheck className="h-5 w-5 shrink-0 text-blue-400" />

        <p>
          Os valores são definidos pelo catálogo e
          recalculados pelo Supabase. A pontuação de
          referência não representa lançamento efetivo
          na CNH. A implementação da pontuação definitiva
          permanece pendente.
        </p>

      </div>

      {/* INFRACOES ADICIONADAS */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">

        <div className="mb-4 flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-blue-400" />

          <h3 className="font-semibold text-white">
            Infrações registradas
          </h3>
        </div>

        {carregando ? (

          <p className="py-8 text-center text-sm text-slate-400">
            Carregando infrações...
          </p>

        ) : erro ? (

          <p className="py-8 text-center text-sm text-slate-400">
            Atualize os registros para conferir os dados.
          </p>

        ) : itens.length === 0 ? (

          <p className="py-8 text-center text-sm text-slate-500">
            Nenhuma infração adicionada.
          </p>

        ) : (

          <div className="space-y-3">

            {itens.map(item => (

              <article
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-950 p-4"
              >

                <div className="flex flex-wrap items-start justify-between gap-3">

                  <div className="min-w-0 flex-1">

                    <p className="text-xs font-semibold text-blue-400">
                      {item.infraction_code}
                    </p>

                    <h4 className="mt-1 font-semibold text-white">
                      {item.title}
                    </h4>

                    <p className="mt-1 text-xs text-slate-400">
                      {item.article}
                    </p>

                  </div>

                  <GravidadeBadge
                    gravidade={item.severity}
                  />

                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                  <div>
                    <p className="font-bold text-emerald-400">
                      {transitoService.formatarMulta(
                        item.fine_amount
                      )}
                    </p>

                    <p className="text-xs text-slate-500">
                      {item.reference_license_points ?? 0}
                      {' pontos de referência'}
                    </p>
                  </div>

                  {podeEditar && (
                    <button
                      type="button"
                      disabled={processando}
                      onClick={() => {
                        setItemRemocao(item);
                        setJustificativa('');
                        setErro('');
                      }}
                      className="flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remover
                    </button>
                  )}

                </div>

              </article>

            ))}

          </div>

        )}

      </section>

      {/* MEDIDAS ADMINISTRATIVAS */}

      {!carregando && !erro && (
        resumo.medidas.length > 0 ||
        resumo.penalidades.length > 0
      ) && (

        <section className="space-y-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

          <h3 className="font-semibold text-amber-300">
            Medidas e penalidades previstas
          </h3>

          {resumo.medidas.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-400">
                Medidas administrativas
              </p>

              <ul className="list-disc space-y-2 pl-5 text-sm text-slate-300">
                {resumo.medidas.map(medida => (
                  <li key={medida}>{medida}</li>
                ))}
              </ul>
            </div>
          )}

          {resumo.penalidades.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-400">
                Penalidades adicionais
              </p>

              <ul className="list-disc space-y-2 pl-5 text-sm text-slate-300">
                {resumo.penalidades.map(penalidade => (
                  <li key={penalidade}>
                    {penalidade}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-slate-500">
            Informações de referência do catálogo.
            Não representam execução automática no RP.
          </p>

        </section>

      )}

      {/* CATALOGO CTB */}

      {podeEditar && (

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">

          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-400" />

            <h3 className="font-semibold text-white">
              Selecionar infrações CTB
            </h3>
          </div>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row">

            <div className="relative flex-1">

              <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />

              <input
                type="search"
                value={busca}
                onChange={e => setBusca(e.target.value)}
                placeholder="Pesquisar artigo, código ou infração..."
                aria-label="Pesquisar infrações"
                className={`${INPUT_CLASS} pl-10`}
              />

            </div>

            <select
              value={gravidade}
              onChange={e => setGravidade(e.target.value)}
              aria-label="Filtrar gravidade"
              className={`${INPUT_CLASS} sm:w-auto`}
            >
              <option value="TODAS">
                Todas as gravidades
              </option>

              {Object.entries(GRAVIDADES).map(
                ([valor, config]) => (
                  <option key={valor} value={valor}>
                    {config.label}
                  </option>
                )
              )}
            </select>

          </div>

          {carregando ? (

            <p className="py-8 text-center text-sm text-slate-400">
              Carregando catálogo...
            </p>

          ) : erro ? (

            <p className="py-8 text-center text-sm text-slate-400">
              Atualize o catálogo antes de continuar.
            </p>

          ) : catalogoCompativel.length === 0 ? (

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5 text-center">

              <AlertCircle className="mx-auto mb-3 h-8 w-8 text-amber-400" />

              <p className="font-semibold text-amber-300">
                Nenhuma infração disponível
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Não existem infrações ativas e compatíveis
                com o responsável desta autuação.
              </p>

            </div>

          ) : resultados.length === 0 ? (

            <p className="py-8 text-center text-sm text-slate-500">
              Nenhuma infração corresponde aos filtros.
            </p>

          ) : (

            <div className="max-h-[450px] space-y-3 overflow-y-auto pr-1">

              {resultados.map(item => {

                const adicionado =
                  idsAdicionados.has(item.id);

                return (

                  <article
                    key={item.id}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                  >

                    <div className="flex flex-wrap items-start justify-between gap-3">

                      <div className="min-w-0 flex-1">

                        <p className="text-xs text-blue-400">
                          {item.infraction_code}
                          {' • '}
                          {item.article}
                        </p>

                        <h4 className="mt-1 font-semibold text-white">
                          {item.title}
                        </h4>

                      </div>

                      <GravidadeBadge
                        gravidade={item.severity}
                      />

                    </div>

                    <p className="mt-3 text-sm text-slate-400">
                      {item.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                      <div>

                        <p className="font-bold text-emerald-400">
                          {transitoService.formatarMulta(
                            item.fine_amount
                          )}
                        </p>

                        <p className="text-xs text-slate-500">
                          {item.license_points ?? 0}
                          {' pontos de referência'}
                        </p>

                      </div>

                      <button
                        type="button"
                        onClick={() => adicionar(item)}
                        disabled={
                          adicionado ||
                          processando ||
                          carregando ||
                          Boolean(itemRemocao)
                        }
                        className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                          adicionado
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-blue-600 text-white hover:bg-blue-500'
                        }`}
                      >
                        {!adicionado && (
                          <Plus className="h-4 w-4" />
                        )}

                        {adicionado
                          ? 'Adicionada'
                          : 'Adicionar'}
                      </button>

                    </div>

                  </article>

                );
              })}

            </div>

          )}

        </section>

      )}

      {/* CONFIRMACAO DE REMOCAO */}

      {itemRemocao && podeEditar && (

        <section className="space-y-4 rounded-xl border border-red-500/30 bg-red-500/5 p-5">

          <div className="flex items-center gap-2">

            <Trash2 className="h-5 w-5 text-red-400" />

            <h3 className="font-semibold text-red-300">
              Confirmar remoção
            </h3>

          </div>

          <p className="text-sm text-slate-300">
            {itemRemocao.infraction_code}
            {' — '}
            {itemRemocao.title}
          </p>

          <textarea
            value={justificativa}
            onChange={e =>
              setJustificativa(e.target.value)
            }
            placeholder="Informe a justificativa da remoção..."
            aria-label="Justificativa da remoção"
            rows={3}
            maxLength={1000}
            disabled={processando}
            className={INPUT_CLASS}
          />

          <div className="flex flex-wrap justify-end gap-3">

            <button
              type="button"
              disabled={processando}
              onClick={() => {
                setItemRemocao(null);
                setJustificativa('');
                setErro('');
              }}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 disabled:opacity-50"
            >
              Voltar
            </button>

            <button
              type="button"
              onClick={confirmarRemocao}
              disabled={
                processando ||
                carregando ||
                !justificativa.trim()
              }
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {processando
                ? 'Removendo...'
                : 'Confirmar remoção'}
            </button>

          </div>

        </section>

      )}

      {/* TOTAL FINAL */}

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">

        <div className="flex items-center gap-3">

          <Wallet className="h-6 w-6 text-emerald-400" />

          <div>
            <p className="text-xs text-slate-400">
              Valor total dos itens registrados
            </p>

            <p className="text-2xl font-bold text-emerald-400">
              {carregando || erro
                ? '—'
                : transitoService.formatarMulta(
                    resumo.valor
                  )}
            </p>
          </div>

        </div>

        {!podeEditar && (
          <span className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-400">
            Somente consulta
          </span>
        )}

      </section>

    </div>
  );
}

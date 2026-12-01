
import React, {
  useState,
  useRef,
  useEffect
} from 'react';

import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Ban,
  Lock,
  Loader2,
  Wallet,
  X
} from 'lucide-react';

import transitoService from '../../services/transitoService';

const STATUS = {
  RASCUNHO: 'Rascunho',
  APLICADA: 'Aplicada',
  CANCELADA: 'Cancelada'
};

export default function AutuacaoActions({
  autuacao,
  abordagem,
  currentUser,
  activeShift,
  isHighCommand = false,
  onChange
}) {
  const [acao, setAcao] = useState(null);
  const [confirmacao, setConfirmacao] = useState(false);
  const [justificativa, setJustificativa] = useState('');

  const [itens, setItens] = useState([]);
  const [carregandoItens, setCarregandoItens] =
    useState(false);

  const [processando, setProcessando] =
    useState(false);

  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const bloqueio = useRef(false);

  const autuacaoId = autuacao?.id;

  const mesmoTurno = Boolean(
    currentUser?.id &&
    activeShift?.id &&
    autuacao?.officer_id === currentUser.id &&
    autuacao?.duty_id === activeShift.id
  );

  const abordagemAberta = Boolean(
    abordagem?.id === autuacao?.traffic_stop_id &&
    abordagem?.status === 'ABERTA'
  );

  const podeAplicar = Boolean(
    autuacaoId &&
    autuacao.status === 'RASCUNHO' &&
    mesmoTurno &&
    abordagemAberta
  );

  const podeCancelar = Boolean(
    autuacaoId &&
    autuacao.status !== 'CANCELADA' &&
    (
      isHighCommand ||
      (
        autuacao.status === 'RASCUNHO' &&
        mesmoTurno &&
        abordagemAberta
      )
    )
  );

  useEffect(() => {
    setAcao(null);
    setConfirmacao(false);
    setJustificativa('');
    setItens([]);
    setErro('');
    setAviso('');
    setCarregandoItens(false);
  }, [autuacaoId, autuacao?.status]);

  const valorConferencia = itens.reduce(
    (total, item) =>
      total + Math.round(
        Number(item.fine_amount ?? 0) * 100
      ),
    0
  ) / 100;

  // ==========================================
  // PREPARAR APLICACAO
  // ==========================================

  async function prepararAplicacao() {
    if (
      !podeAplicar ||
      bloqueio.current
    ) return;

    bloqueio.current = true;

    setErro('');
    setAviso('');
    setConfirmacao(false);
    setCarregandoItens(true);
    setAcao('APLICAR');

    try {
      const dados =
        await transitoService.listarItensAutuacao(
          autuacaoId
        );

      setItens(dados);

      if (dados.length === 0) {
        setErro(
          'Adicione pelo menos uma infração antes de aplicar a autuação.'
        );
      }

    } catch (error) {
      setItens([]);

      setErro(
        error.message ||
        'Não foi possível conferir as infrações.'
      );

    } finally {
      bloqueio.current = false;
      setCarregandoItens(false);
    }
  }

  // ==========================================
  // PREPARAR CANCELAMENTO
  // ==========================================

  function prepararCancelamento() {
    if (
      !podeCancelar ||
      bloqueio.current
    ) return;

    setErro('');
    setAviso('');
    setJustificativa('');
    setConfirmacao(false);
    setAcao('CANCELAR');
  }

  function fecharConfirmacao() {
    if (bloqueio.current) return;

    setAcao(null);
    setConfirmacao(false);
    setJustificativa('');
    setErro('');
    setItens([]);
  }

  // ==========================================
  // ATUALIZAR INTERFACE
  // ==========================================

  async function finalizarOperacao(resultado, mensagem) {
    setAcao(null);
    setConfirmacao(false);
    setJustificativa('');
    setItens([]);
    setAviso(mensagem);

    try {
      await onChange?.(resultado);
    } catch {
      setAviso(
        `${mensagem} Atualize a página para sincronizar os registros.`
      );
    }
  }

  // ==========================================
  // APLICAR AUTUACAO
  // ==========================================

  async function aplicar() {
    if (
      !podeAplicar ||
      bloqueio.current ||
      carregandoItens ||
      erro ||
      itens.length === 0
    ) return;

    if (!confirmacao) {
      setErro(
        'Confirme que a penalidade foi aplicada dentro do RP.'
      );
      return;
    }

    bloqueio.current = true;
    setProcessando(true);
    setErro('');
    setAviso('');

    try {
      const resultado =
        await transitoService.aplicarAutuacao(
          autuacaoId,
          true
        );

      await finalizarOperacao(
        resultado,
        'Autuação aplicada com sucesso.'
      );

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível aplicar a autuação.'
      );

      setConfirmacao(false);

    } finally {
      bloqueio.current = false;
      setProcessando(false);
    }
  }

  // ==========================================
  // CANCELAR AUTUACAO
  // ==========================================

  async function cancelar() {
    if (
      !podeCancelar ||
      bloqueio.current
    ) return;

    if (!justificativa.trim()) {
      setErro(
        'Informe a justificativa do cancelamento.'
      );
      return;
    }

    bloqueio.current = true;
    setProcessando(true);
    setErro('');
    setAviso('');

    try {
      const resultado =
        await transitoService.cancelarAutuacao(
          autuacaoId,
          justificativa.trim()
        );

      await finalizarOperacao(
        resultado,
        'Autuação cancelada com sucesso.'
      );

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível cancelar a autuação.'
      );

    } finally {
      bloqueio.current = false;
      setProcessando(false);
    }
  }

  if (!autuacaoId) return null;

  return (
    <div className="space-y-4">

      {/* CABECALHO */}

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3">
            <ShieldCheck className="h-6 w-6 text-blue-400" />
          </div>

          <div>
            <h3 className="font-bold text-white">
              Ações operacionais
            </h3>

            <p className="text-xs text-slate-400">
              Autuação #{autuacao.autuation_number}
              {' • '}
              {STATUS[autuacao.status] ||
                autuacao.status}
            </p>
          </div>

        </div>

        {/* RESUMO */}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

            <p className="text-xs text-slate-500">
              Responsável
            </p>

            <p className="mt-1 font-semibold text-white">
              {autuacao.offender_name}
            </p>

          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

            <p className="text-xs text-slate-500">
              Valor registrado
            </p>

            <p className="mt-1 text-xl font-bold text-emerald-400">
              {transitoService.formatarMulta(
                autuacao.total_fine
              )}
            </p>

          </div>

        </div>

        {/* STATUS APLICADA */}

        {autuacao.status === 'APLICADA' && (

          <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

            <Lock className="h-5 w-5 shrink-0 text-emerald-400" />

            <div>

              <p className="font-semibold text-emerald-300">
                Autuação aplicada
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Registro protegido contra alterações.
                Somente o Alto Comando poderá
                realizar o cancelamento administrativo.
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Aplicada em:{' '}
                {transitoService.formatarDataTransito(
                  autuacao.applied_at
                )}
              </p>

            </div>

          </div>

        )}

        {/* STATUS CANCELADA */}

        {autuacao.status === 'CANCELADA' && (

          <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4">

            <Ban className="h-5 w-5 shrink-0 text-red-400" />

            <div>

              <p className="font-semibold text-red-300">
                Autuação cancelada
              </p>

              <p className="mt-2 break-words text-sm text-slate-300">
                {autuacao.cancellation_reason ||
                  'Justificativa não informada.'}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Cancelada em:{' '}
                {transitoService.formatarDataTransito(
                  autuacao.cancelled_at
                )}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Os dados originais permanecem
                preservados para auditoria.
              </p>

            </div>

          </div>

        )}

        {/* BOTOES OPERACIONAIS */}

        {!acao && (podeAplicar || podeCancelar) && (

          <div className="mt-5 flex flex-wrap gap-3">

            {podeAplicar && (

              <button
                type="button"
                onClick={prepararAplicacao}
                disabled={processando}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Aplicar autuação
              </button>

            )}

            {podeCancelar && (

              <button
                type="button"
                onClick={prepararCancelamento}
                disabled={processando}
                className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
              >
                <Ban className="h-4 w-4" />
                Cancelar autuação
              </button>

            )}

          </div>

        )}

        {!podeAplicar &&
          !podeCancelar &&
          autuacao.status === 'RASCUNHO' && (

          <p className="mt-4 text-sm text-slate-500">
            Você não possui permissão operacional
            para alterar esta autuação.
          </p>

        )}

      </section>

      {/* CONFIRMACAO DE APLICACAO */}

      {acao === 'APLICAR' && podeAplicar && (

        <section className="space-y-5 rounded-2xl border border-emerald-500/30 bg-slate-900 p-5">

          <div className="flex items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <ShieldCheck className="h-5 w-5 text-emerald-400" />

              <h3 className="font-bold text-white">
                Confirmar aplicação
              </h3>

            </div>

            <button
              type="button"
              onClick={fecharConfirmacao}
              disabled={processando || carregandoItens}
              aria-label="Fechar confirmação"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>

          </div>

          {carregandoItens ? (

            <div className="flex items-center justify-center gap-3 py-8 text-sm text-slate-400">

              <Loader2 className="h-5 w-5 animate-spin" />
              Conferindo infrações...

            </div>

          ) : (

            <>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

                <p className="mb-3 text-sm font-semibold text-white">
                  Infrações registradas
                </p>

                {itens.length === 0 ? (

                  <p className="text-sm text-slate-500">
                    Nenhuma infração disponível.
                  </p>

                ) : (

                  <div className="space-y-3">

                    {itens.map(item => (

                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3"
                      >

                        <div className="min-w-0 flex-1">

                          <p className="text-xs text-blue-400">
                            {item.infraction_code}
                          </p>

                          <p className="text-sm text-slate-300">
                            {item.title}
                          </p>

                        </div>

                        <p className="text-sm font-semibold text-white">
                          {transitoService.formatarMulta(
                            item.fine_amount
                          )}
                        </p>

                      </div>

                    ))}

                  </div>

                )}

                <div className="mt-4 flex items-center justify-between gap-3">

                  <div className="flex items-center gap-2">

                    <Wallet className="h-5 w-5 text-emerald-400" />

                    <p className="text-sm text-slate-400">
                      Total para conferência
                    </p>

                  </div>

                  <p className="text-xl font-bold text-emerald-400">
                    {transitoService.formatarMulta(
                      valorConferencia
                    )}
                  </p>

                </div>

              </div>

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />

                <div>

                  <p className="text-sm font-semibold text-amber-300">
                    Atenção
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    A aplicação definitiva bloqueará
                    a inclusão e a remoção de infrações.
                    O SIGP não executa multas
                    automaticamente dentro do Roblox.
                    A pontuação efetiva da CNH
                    ainda não está implementada.
                  </p>

                </div>

              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-700 bg-slate-950 p-4">

                <input
                  type="checkbox"
                  checked={confirmacao}
                  onChange={event =>
                    setConfirmacao(event.target.checked)
                  }
                  disabled={
                    processando ||
                    itens.length === 0 ||
                    Boolean(erro)
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-emerald-500"
                />

                <span className="text-sm leading-relaxed text-slate-300">
                  Confirmo que conferi as infrações
                  e apliquei a penalidade correspondente
                  dentro do RP.
                </span>

              </label>

              <div className="flex flex-wrap justify-end gap-3">

                <button
                  type="button"
                  onClick={fecharConfirmacao}
                  disabled={processando}
                  className="rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-300 disabled:opacity-50"
                >
                  Voltar
                </button>

                <button
                  type="button"
                  onClick={aplicar}
                  disabled={
                    processando ||
                    !confirmacao ||
                    itens.length === 0 ||
                    Boolean(erro)
                  }
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {processando ? (

                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Aplicando...
                    </>

                  ) : (

                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Confirmar aplicação
                    </>

                  )}

                </button>

              </div>

            </>

          )}

        </section>

      )}

      {/* CONFIRMACAO DE CANCELAMENTO */}

      {acao === 'CANCELAR' && podeCancelar && (

        <section className="space-y-4 rounded-2xl border border-red-500/30 bg-slate-900 p-5">

          <div className="flex items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <Ban className="h-5 w-5 text-red-400" />

              <h3 className="font-bold text-red-300">
                Cancelar autuação
              </h3>

            </div>

            <button
              type="button"
              onClick={fecharConfirmacao}
              disabled={processando}
              aria-label="Fechar cancelamento"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>

          </div>

          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm leading-relaxed text-slate-300">

            O cancelamento não excluirá a autuação.
            Os valores, as infrações e os dados originais
            permanecerão registrados no sistema.

            {autuacao.status === 'APLICADA' && (

              <p className="mt-3 font-semibold text-amber-300">
                Esta autuação já foi aplicada.
                O cancelamento administrativo não
                realiza estorno automático dentro do RP.
              </p>

            )}

          </div>

          <div className="space-y-2">

            <label
              htmlFor="justificativa-cancelamento"
              className="text-sm font-semibold text-slate-300"
            >
              Justificativa obrigatória
              <span className="ml-1 text-red-400">*</span>
            </label>

            <textarea
              id="justificativa-cancelamento"
              value={justificativa}
              onChange={event =>
                setJustificativa(event.target.value)
              }
              placeholder="Descreva o motivo do cancelamento..."
              rows={4}
              maxLength={2000}
              disabled={processando}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm text-white outline-none focus:border-red-500 disabled:opacity-50"
            />

            <p className="text-right text-xs text-slate-500">
              {justificativa.length}/2000
            </p>

          </div>

          <div className="flex flex-wrap justify-end gap-3">

            <button
              type="button"
              onClick={fecharConfirmacao}
              disabled={processando}
              className="rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-300 disabled:opacity-50"
            >
              Voltar
            </button>

            <button
              type="button"
              onClick={cancelar}
              disabled={
                processando ||
                !justificativa.trim()
              }
              className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {processando ? (

                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Cancelando...
                </>

              ) : (

                <>
                  <Ban className="h-4 w-4" />
                  Confirmar cancelamento
                </>

              )}

            </button>

          </div>

        </section>

      )}

      {/* MENSAGENS */}

      {erro && (

        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
        >

          <AlertCircle className="h-5 w-5 shrink-0" />
          <p>{erro}</p>

        </div>

      )}

      {aviso && (

        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
        >

          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p>{aviso}</p>

        </div>

      )}

    </div>
  );
}

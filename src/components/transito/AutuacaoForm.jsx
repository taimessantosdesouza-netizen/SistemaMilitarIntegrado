
import React, { useState, useRef } from 'react';

import {
  ClipboardList,
  User,
  Car,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Save,
  X
} from 'lucide-react';

import transitoService from '../../services/transitoService';

const INPUT_CLASS = `
  w-full rounded-xl border border-slate-700
  bg-slate-950 px-4 py-3 text-sm text-white
  outline-none placeholder:text-slate-600
  focus:border-blue-500 transition
  disabled:opacity-50
`;

const RESPONSAVEIS = [
  {
    value: 'CONDUTOR',
    label: 'Condutor',
    description: 'Pessoa que conduzia o veículo.'
  },
  {
    value: 'PROPRIETARIO',
    label: 'Proprietário',
    description: 'Responsável pela propriedade do veículo.'
  },
  {
    value: 'OUTRO',
    label: 'Outro responsável',
    description: 'Outra pessoa legalmente responsável.'
  }
];

function Campo({ label, required, children }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-300">
        {label}

        {required && (
          <span className="ml-1 text-red-400">
            *
          </span>
        )}
      </label>

      {children}
    </div>
  );
}

export default function AutuacaoForm({
  abordagem,
  activeShift,
  currentUser,
  onClose,
  onSuccess
}) {
  const [responsavel, setResponsavel] =
    useState('CONDUTOR');

  const [nome, setNome] = useState('');
  const [passaporte, setPassaporte] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const enviando = useRef(false);

  const podeRegistrar = Boolean(
    abordagem?.id &&
    abordagem.status === 'ABERTA' &&
    activeShift?.id &&
    currentUser?.id &&
    abordagem.officer_id === currentUser.id &&
    abordagem.duty_id === activeShift.id
  );

  const condutor = responsavel === 'CONDUTOR';

  const proprietarioVinculado =
    responsavel === 'PROPRIETARIO' &&
    Boolean(abordagem?.vehicle_id);

  function alterarResponsavel(valor) {
    setResponsavel(valor);
    setNome('');
    setPassaporte('');
    setErro('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (enviando.current) return;

    setErro('');

    if (!podeRegistrar) {
      setErro(
        'A abordagem precisa estar aberta e vinculada ao seu turno atual.'
      );
      return;
    }

    if (
      !condutor &&
      !proprietarioVinculado &&
      !nome.trim()
    ) {
      setErro('Informe o nome do responsável.');
      return;
    }

    enviando.current = true;
    setSalvando(true);

    let autuacao;

    try {
      autuacao =
        await transitoService.criarAutuacao({
          traffic_stop_id: abordagem.id,

          responsible_party: responsavel,

          offender_name: condutor
            ? null
            : nome.trim() || null,

          offender_passport: condutor
            ? null
            : passaporte.trim() || null,

          citizen_id: null,

          notes: observacoes.trim()
        });

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível criar a autuação.'
      );

      enviando.current = false;
      setSalvando(false);
      return;
    }

    // A autuacao ja foi criada no banco.
    // Evitar novo envio caso a interface falhe.

    try {
      await onSuccess?.(autuacao);
    } catch (error) {
      console.error(
        'Autuação criada, mas houve falha na atualização:',
        error
      );
    } finally {
      setSalvando(false);
      onClose?.();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="autuacao-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >

        {/* CABEÇALHO */}

        <header className="flex items-center justify-between gap-4 border-b border-slate-800 p-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-500/10 p-3">
              <ClipboardList className="h-6 w-6 text-blue-400" />
            </div>

            <div>

              <p className="text-xs text-blue-400">
                SIGP • CENTRAL DE TRÂNSITO
              </p>

              <h2
                id="autuacao-title"
                className="text-xl font-bold text-white"
              >
                Nova autuação
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Registro de infração de trânsito
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={salvando}
            aria-label="Fechar formulário"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </header>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >

          <div className="flex-1 space-y-5 overflow-y-auto p-5">

            {/* ABORDAGEM VINCULADA */}

            <section className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

              <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-semibold text-blue-300">
                  Abordagem #{abordagem?.stop_number ?? '—'}
                </p>

                <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
                  {abordagem?.status || 'Não identificada'}
                </span>

              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">

                <div className="flex items-center gap-3">

                  <User className="h-5 w-5 shrink-0 text-blue-400" />

                  <div>
                    <p className="text-xs text-slate-500">
                      Condutor
                    </p>

                    <p className="text-sm font-semibold text-white">
                      {abordagem?.driver_name || 'Não informado'}
                    </p>
                  </div>

                </div>

                <div className="flex items-center gap-3">

                  <Car className="h-5 w-5 shrink-0 text-blue-400" />

                  <div>
                    <p className="text-xs text-slate-500">
                      Veículo
                    </p>

                    <p className="text-sm font-semibold text-white">
                      {abordagem?.vehicle_plate || 'Sem placa informada'}
                    </p>

                    <p className="text-xs text-slate-400">
                      {abordagem?.vehicle_model || ''}
                    </p>
                  </div>

                </div>

                <div className="flex items-center gap-3 sm:col-span-2">

                  <MapPin className="h-5 w-5 shrink-0 text-blue-400" />

                  <div>
                    <p className="text-xs text-slate-500">
                      Local
                    </p>

                    <p className="text-sm text-white">
                      {abordagem?.location || 'Não informado'}
                    </p>
                  </div>

                </div>

              </div>

            </section>

            {/* RESPONSABILIDADE */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <h3 className="mb-4 font-semibold text-white">
                Responsável pela infração
              </h3>

              <div className="grid gap-3 sm:grid-cols-3">

                {RESPONSAVEIS.map(item => (

                  <button
                    key={item.value}
                    type="button"
                    disabled={salvando}
                    aria-pressed={
                      responsavel === item.value
                    }
                    onClick={() =>
                      alterarResponsavel(item.value)
                    }
                    className={`rounded-xl border p-4 text-left transition disabled:opacity-50 ${
                      responsavel === item.value
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-slate-800 bg-slate-950 hover:border-slate-600'
                    }`}
                  >

                    <div className="flex items-center gap-2">

                      <span
                        className={`h-3 w-3 rounded-full border ${
                          responsavel === item.value
                            ? 'border-blue-400 bg-blue-400'
                            : 'border-slate-600'
                        }`}
                      />

                      <p className="text-sm font-semibold text-white">
                        {item.label}
                      </p>

                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>

                  </button>

                ))}

              </div>

            </section>

            {/* IDENTIFICAÇÃO */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <div className="mb-4 flex items-center gap-2">

                <User className="h-5 w-5 text-blue-400" />

                <h3 className="font-semibold text-white">
                  Identificação do responsável
                </h3>

              </div>

              {condutor ? (

                <div className="grid gap-4 sm:grid-cols-2">

                  <Campo label="Nome do condutor">
                    <input
                      value={abordagem?.driver_name || ''}
                      readOnly
                      aria-label="Nome do condutor"
                      className={`${INPUT_CLASS} opacity-70`}
                    />
                  </Campo>

                  <Campo label="Passaporte">
                    <input
                      value={abordagem?.driver_passport || 'Não informado'}
                      readOnly
                      aria-label="Passaporte do condutor"
                      className={`${INPUT_CLASS} opacity-70`}
                    />
                  </Campo>

                  <p className="text-xs text-slate-500 sm:col-span-2">
                    Os dados serão identificados automaticamente
                    pelo backend a partir da abordagem.
                  </p>

                </div>

              ) : proprietarioVinculado ? (

                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-blue-300">

                  O proprietário será identificado automaticamente
                  pelo cadastro do veículo vinculado à abordagem.

                </div>

              ) : (

                <div className="grid gap-4 sm:grid-cols-2">

                  <Campo
                    label="Nome do responsável"
                    required
                  >
                    <input
                      type="text"
                      value={nome}
                      onChange={e => setNome(e.target.value)}
                      placeholder="Nome completo no RP"
                      aria-label="Nome do responsável"
                      maxLength={120}
                      required
                      disabled={salvando}
                      className={INPUT_CLASS}
                    />
                  </Campo>

                  <Campo label="Passaporte">
                    <input
                      type="text"
                      value={passaporte}
                      onChange={e =>
                        setPassaporte(e.target.value)
                      }
                      placeholder="Número de identificação"
                      aria-label="Passaporte do responsável"
                      maxLength={40}
                      disabled={salvando}
                      className={INPUT_CLASS}
                    />
                  </Campo>

                </div>

              )}

            </section>

            {/* OBSERVAÇÕES */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <Campo label="Observações complementares">

                <textarea
                  value={observacoes}
                  onChange={e =>
                    setObservacoes(e.target.value)
                  }
                  placeholder="Informações relevantes sobre a autuação..."
                  aria-label="Observações complementares"
                  rows={4}
                  maxLength={3000}
                  disabled={salvando}
                  className={`${INPUT_CLASS} resize-y`}
                />

              </Campo>

            </section>

            {/* RESUMO INICIAL */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <div className="grid grid-cols-2 gap-4">

                <div>
                  <p className="text-xs text-slate-500">
                    Valor inicial
                  </p>

                  <p className="mt-1 text-xl font-bold text-white">
                    R$ 0,00
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Status inicial
                  </p>

                  <p className="mt-1 font-semibold text-amber-400">
                    RASCUNHO
                  </p>
                </div>

              </div>

            </section>

            {/* AVISO */}

            <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

              <ShieldCheck className="h-5 w-5 shrink-0 text-blue-400" />

              <div>

                <p className="text-sm font-semibold text-blue-300">
                  Registro seguro
                </p>

                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  A autuação será criada como rascunho.
                  Nenhuma multa será aplicada nesta etapa.
                  As infrações deverão ser adicionadas
                  antes da confirmação definitiva.
                </p>

              </div>

            </div>

            {!podeRegistrar && (

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">

                <AlertCircle className="h-5 w-5 shrink-0" />

                Você precisa estar em serviço e ser o
                responsável pela abordagem aberta no turno atual.

              </div>

            )}

            {erro && (

              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
              >

                <AlertCircle className="h-5 w-5 shrink-0" />

                <p>{erro}</p>

              </div>

            )}

          </div>

          {/* RODAPÉ */}

          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 bg-slate-900 p-5">

            <button
              type="button"
              onClick={onClose}
              disabled={salvando}
              className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Voltar
            </button>

            <button
              type="submit"
              disabled={salvando || !podeRegistrar}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {salvando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Criando autuação...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Criar autuação
                </>
              )}

            </button>

          </footer>

        </form>

      </div>
    </div>
  );
}


import React, { useState } from 'react';

import {
  Car,
  User,
  MapPin,
  ClipboardList,
  X,
  Save,
  Loader2,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';

import transitoService from '../../services/transitoService';

const INITIAL_FORM = {
  driver_name: '',
  driver_passport: '',
  vehicle_plate: '',
  vehicle_model: '',
  vehicle_color: '',
  location: '',
  reason: '',
  notes: ''
};

const INPUT_CLASS = `
  w-full rounded-xl border border-slate-700
  bg-slate-950 px-4 py-3 text-sm text-white
  outline-none placeholder:text-slate-600
  focus:border-blue-500 transition
  disabled:opacity-50
`;

function Campo({
  label,
  required = false,
  children
}) {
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

function SectionTitle({ icon: Icon, title }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Icon className="h-5 w-5 text-blue-400" />

      <h3 className="font-semibold text-white">
        {title}
      </h3>
    </div>
  );
}

export default function AbordagemForm({
  activeShift,
  onClose,
  onSuccess
}) {
  const [form, setForm] = useState({
    ...INITIAL_FORM
  });

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  function atualizar(campo, valor) {
    setForm(anterior => ({
      ...anterior,
      [campo]: valor
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (salvando) return;

    setErro('');

    if (!activeShift) {
      setErro(
        'Você precisa estar em serviço para registrar uma abordagem.'
      );
      return;
    }

    if (!form.driver_name.trim()) {
      setErro('Informe o nome do condutor.');
      return;
    }

    if (!form.location.trim()) {
      setErro('Informe o local da abordagem.');
      return;
    }

    if (!form.reason.trim()) {
      setErro('Informe o motivo da abordagem.');
      return;
    }

    setSalvando(true);

    let abordagem;

    try {
      abordagem =
        await transitoService.criarAbordagem({
          ...form,
          driver_name: form.driver_name.trim(),
          driver_passport: form.driver_passport.trim(),
          vehicle_plate: form.vehicle_plate
            .trim()
            .toUpperCase(),
          vehicle_model: form.vehicle_model.trim(),
          vehicle_color: form.vehicle_color.trim(),
          location: form.location.trim(),
          reason: form.reason.trim(),
          notes: form.notes.trim()
        });

    } catch (error) {
      setErro(
        error.message ||
        'Não foi possível registrar a abordagem.'
      );
      setSalvando(false);
      return;
    }

    // O registro ja foi salvo.
    // A atualizacao da interface fica com a pagina principal.

    setForm({ ...INITIAL_FORM });

    try {
      await onSuccess?.(abordagem);
    } finally {
      setSalvando(false);
      onClose?.();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="abordagem-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >

        {/* CABEÇALHO */}

        <header className="flex items-center justify-between gap-4 border-b border-slate-800 p-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-blue-500/10 p-3">
              <Car className="h-6 w-6 text-blue-400" />
            </div>

            <div>
              <p className="text-xs text-blue-400">
                SIGP • CENTRAL DE TRÂNSITO
              </p>

              <h2
                id="abordagem-title"
                className="text-xl font-bold text-white"
              >
                Nova abordagem
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Registro operacional de trânsito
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

        {/* FORMULÁRIO */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >

          <div className="flex-1 space-y-6 overflow-y-auto p-5">

            {/* IDENTIFICAÇÃO AUTOMÁTICA */}

            <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

              <ShieldCheck className="h-5 w-5 shrink-0 text-blue-400" />

              <div>
                <p className="text-sm font-semibold text-blue-300">
                  Identificação automática
                </p>

                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Policial, graduação, matrícula,
                  viatura, turno e horário serão
                  registrados automaticamente pelo SIGP.
                </p>
              </div>

            </div>

            {/* DADOS DO CONDUTOR */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <SectionTitle
                icon={User}
                title="Dados do condutor"
              />

              <div className="grid gap-4 md:grid-cols-2">

                <Campo
                  label="Nome do condutor"
                  required
                >
                  <input
                    type="text"
                    aria-label="Nome do condutor"
                    value={form.driver_name}
                    onChange={e =>
                      atualizar(
                        'driver_name',
                        e.target.value
                      )
                    }
                    placeholder="Nome completo no RP"
                    maxLength={120}
                    required
                    disabled={salvando}
                    className={INPUT_CLASS}
                  />
                </Campo>

                <Campo label="Passaporte">
                  <input
                    type="text"
                    aria-label="Passaporte"
                    value={form.driver_passport}
                    onChange={e =>
                      atualizar(
                        'driver_passport',
                        e.target.value
                      )
                    }
                    placeholder="Número de identificação"
                    maxLength={40}
                    disabled={salvando}
                    className={INPUT_CLASS}
                  />
                </Campo>

              </div>
            </section>

            {/* DADOS DO VEÍCULO */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <SectionTitle
                icon={Car}
                title="Dados do veículo"
              />

              <div className="grid gap-4 md:grid-cols-3">

                <Campo label="Placa">
                  <input
                    type="text"
                    aria-label="Placa"
                    value={form.vehicle_plate}
                    onChange={e =>
                      atualizar(
                        'vehicle_plate',
                        e.target.value.toUpperCase()
                      )
                    }
                    placeholder="ABC1D23"
                    maxLength={20}
                    disabled={salvando}
                    className={INPUT_CLASS}
                  />
                </Campo>

                <Campo label="Modelo">
                  <input
                    type="text"
                    aria-label="Modelo"
                    value={form.vehicle_model}
                    onChange={e =>
                      atualizar(
                        'vehicle_model',
                        e.target.value
                      )
                    }
                    placeholder="Modelo do veículo"
                    maxLength={100}
                    disabled={salvando}
                    className={INPUT_CLASS}
                  />
                </Campo>

                <Campo label="Cor">
                  <input
                    type="text"
                    aria-label="Cor"
                    value={form.vehicle_color}
                    onChange={e =>
                      atualizar(
                        'vehicle_color',
                        e.target.value
                      )
                    }
                    placeholder="Cor predominante"
                    maxLength={60}
                    disabled={salvando}
                    className={INPUT_CLASS}
                  />
                </Campo>

              </div>
            </section>

            {/* LOCALIZAÇÃO */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <SectionTitle
                icon={MapPin}
                title="Localização"
              />

              <Campo
                label="Local da abordagem"
                required
              >
                <input
                  type="text"
                  aria-label="Local da abordagem"
                  value={form.location}
                  onChange={e =>
                    atualizar(
                      'location',
                      e.target.value
                    )
                  }
                  placeholder="Rua, rodovia, bairro ou estabelecimento"
                  maxLength={200}
                  required
                  disabled={salvando}
                  className={INPUT_CLASS}
                />
              </Campo>

            </section>

            {/* INFORMAÇÕES OPERACIONAIS */}

            <section className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

              <SectionTitle
                icon={ClipboardList}
                title="Informações operacionais"
              />

              <div className="space-y-4">

                <Campo
                  label="Motivo da abordagem"
                  required
                >
                  <textarea
                    aria-label="Motivo da abordagem"
                    value={form.reason}
                    onChange={e =>
                      atualizar(
                        'reason',
                        e.target.value
                      )
                    }
                    placeholder="Descreva o motivo que levou à abordagem..."
                    rows={3}
                    maxLength={1500}
                    required
                    disabled={salvando}
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </Campo>

                <Campo label="Observações complementares">
                  <textarea
                    aria-label="Observações complementares"
                    value={form.notes}
                    onChange={e =>
                      atualizar(
                        'notes',
                        e.target.value
                      )
                    }
                    placeholder="Informações adicionais, se necessário..."
                    rows={4}
                    maxLength={3000}
                    disabled={salvando}
                    className={`${INPUT_CLASS} resize-y`}
                  />
                </Campo>

              </div>
            </section>

            {/* AVISO FORA DE SERVIÇO */}

            {!activeShift && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-300">
                <AlertCircle className="h-5 w-5 shrink-0" />

                Você precisa estar em serviço
                para registrar uma abordagem.
              </div>
            )}

            {/* ERROS */}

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
              disabled={salvando || !activeShift}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {salvando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Registrar abordagem
                </>
              )}
            </button>

          </footer>

        </form>
      </div>
    </div>
  );
}


import React from 'react';
import useOperationalStatus from '../../hooks/useOperationalStatus';

export const statusLabels = {
  DISPONIVEL: 'Disponível',
  OCUPADO: 'Ocupado',
  FORA_DE_SERVICO: 'Fora de serviço',
  INDISPONIVEL: 'Indisponível'
};

export default function OperationalStatus({ currentUser }) {
  const { rows, error, loading, refresh } =
    useOperationalStatus(currentUser);

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">

      <div className="flex justify-between gap-2">
        <h3 className="font-bold text-white">
          Disponibilidade operacional
        </h3>

        <button
          type="button"
          onClick={refresh}
          className="text-xs text-blue-300"
        >
          Atualizar
        </button>
      </div>

      {loading ? (
        <p className="text-slate-400 text-sm">
          Consultando...
        </p>
      ) : error ? (
        <p role="alert" className="text-red-300 text-sm">
          {error}
        </p>
      ) : !rows.length ? (
        <p className="text-slate-400 text-sm">
          Nenhum policial visível.
        </p>
      ) : (
        rows.map(o => (
          <div
            key={o.officer_id}
            className="flex flex-wrap justify-between gap-2 border-t border-slate-800 pt-2 text-sm"
          >
            <div>
              <p className="text-white">
                {o.rp_name || o.roblox_nick}
              </p>

              <p className="text-xs text-slate-400">
                {o.rank_name} · {o.vtr_prefix || 'Sem viatura'}
              </p>
            </div>

            <span
              className={
                o.operational_status === 'DISPONIVEL'
                  ? 'text-emerald-400'
                  : o.operational_status === 'OCUPADO'
                  ? 'text-amber-400'
                  : 'text-slate-400'
              }
            >
              {statusLabels[o.operational_status] ||
                o.operational_status}
            </span>
          </div>
        ))
      )}

    </section>
  );
}

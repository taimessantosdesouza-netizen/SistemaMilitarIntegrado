
// SIGP - Sistema Integrado de Gestão Policial
// Serviço de operações de trânsito

import { supabase } from '../lib/supabase';

// ==================================================
// COMUNICAÇÃO COM O SUPABASE
// ==================================================

function verificarConexao() {
  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }
}

async function executarRPC(funcao, parametros = {}) {
  verificarConexao();

  const { data, error } = await supabase.rpc(
    funcao,
    parametros
  );

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

async function consultar(query) {
  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

function opcional(valor) {
  return typeof valor === 'string'
    ? valor.trim() || null
    : valor ?? null;
}

// ==================================================
// ABORDAGENS
// ==================================================

export async function listarAbordagens() {
  verificarConexao();

  return consultar(
    supabase
      .from('pm_traffic_stops')
      .select('*')
      .order('created_at', { ascending: false })
  );
}

export async function criarAbordagem(dados) {
  return executarRPC('sigp_create_traffic_stop', {
    p_driver_name: dados.driver_name,
    p_location: dados.location,
    p_reason: dados.reason,
    p_driver_passport: opcional(dados.driver_passport),
    p_vehicle_plate: opcional(dados.vehicle_plate),
    p_vehicle_model: opcional(dados.vehicle_model),
    p_vehicle_color: opcional(dados.vehicle_color),
    p_vehicle_id: opcional(dados.vehicle_id),
    p_citizen_id: opcional(dados.citizen_id),
    p_cad_call_id: opcional(dados.cad_call_id),
    p_notes: opcional(dados.notes),
  });
}

export async function encerrarAbordagem(
  abordagemId,
  acao = 'FINALIZAR',
  justificativa = null
) {
  return executarRPC('sigp_close_traffic_stop', {
    p_traffic_stop_id: abordagemId,
    p_action: acao,
    p_reason: opcional(justificativa),
  });
}

// ==================================================
// AUTUAÇÕES
// ==================================================

export async function listarAutuacoes(abordagemId = null) {
  verificarConexao();

  let query = supabase
    .from('pm_autuations')
    .select('*')
    .order('created_at', { ascending: false });

  if (abordagemId) {
    query = query.eq('traffic_stop_id', abordagemId);
  }

  return consultar(query);
}

export async function criarAutuacao(dados) {
  return executarRPC('sigp_create_autuation', {
    p_traffic_stop_id: dados.traffic_stop_id,
    p_responsible_party:
      dados.responsible_party || 'CONDUTOR',
    p_offender_name: opcional(dados.offender_name),
    p_offender_passport: opcional(dados.offender_passport),
    p_citizen_id: opcional(dados.citizen_id),
    p_notes: opcional(dados.notes),
  });
}

export async function aplicarAutuacao(
  autuacaoId,
  confirmacao = false
) {
  if (confirmacao !== true) {
    throw new Error(
      'Confirme que a penalidade foi aplicada dentro do RP.'
    );
  }

  return executarRPC('sigp_apply_autuation', {
    p_autuation_id: autuacaoId,
    p_confirmed_in_game: true,
  });
}

export async function cancelarAutuacao(
  autuacaoId,
  justificativa
) {
  if (!justificativa?.trim()) {
    throw new Error(
      'Informe a justificativa do cancelamento.'
    );
  }

  return executarRPC('sigp_cancel_autuation', {
    p_autuation_id: autuacaoId,
    p_reason: justificativa.trim(),
  });
}

// ==================================================
// INFRAÇÕES DA AUTUAÇÃO
// ==================================================

export async function listarItensAutuacao(autuacaoId) {
  verificarConexao();

  return consultar(
    supabase
      .from('pm_autuation_items')
      .select('*')
      .eq('autuation_id', autuacaoId)
      .order('created_at', { ascending: true })
  );
}

export async function adicionarInfracao(
  autuacaoId,
  catalogoId,
  observacoes = null
) {
  return executarRPC('sigp_add_autuation_item', {
    p_autuation_id: autuacaoId,
    p_catalog_id: catalogoId,
    p_notes: opcional(observacoes),
  });
}

export async function removerInfracao(
  autuacaoId,
  itemId,
  justificativa
) {
  if (!justificativa?.trim()) {
    throw new Error(
      'Informe a justificativa da remoção.'
    );
  }

  return executarRPC('sigp_remove_autuation_item', {
    p_autuation_id: autuacaoId,
    p_item_id: itemId,
    p_reason: justificativa.trim(),
  });
}

// ==================================================
// CATÁLOGO CTB
// ==================================================

export async function listarCatalogoCTB(
  incluirInativas = false
) {
  verificarConexao();

  let query = supabase
    .from('pm_infraction_catalog')
    .select('*')
    .eq('legislation', 'CTB')
    .order('infraction_code', { ascending: true });

  if (!incluirInativas) {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bahia',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const parte = tipo => partes.find(p => p.type === tipo).value;
    const hoje = `${parte('year')}-${parte('month')}-${parte('day')}`;

    query = query
      .eq('is_active', true)
      .or(`valid_from.is.null,valid_from.lte.${hoje}`)
      .or(`valid_until.is.null,valid_until.gte.${hoje}`);
  }

  return consultar(query);
}

// ==================================================
// HISTÓRICO ADMINISTRATIVO
// ==================================================

export async function listarHistoricoAutuacao(autuacaoId) {
  verificarConexao();

  return consultar(
    supabase
      .from('pm_autuation_events')
      .select('*')
      .eq('autuation_id', autuacaoId)
      .order('created_at', { ascending: true })
  );
}

// ==================================================
// FORMATAÇÃO
// ==================================================

export function formatarMulta(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatarDataTransito(data) {
  if (!data) return 'Não registrado';

  return new Date(data).toLocaleString('pt-BR', {
    timeZone: 'America/Bahia',
  });
}

// ==================================================
// EXPORTAÇÃO DO SERVIÇO
// ==================================================

export const transitoService = {
  listarAbordagens,
  criarAbordagem,
  encerrarAbordagem,
  listarAutuacoes,
  criarAutuacao,
  aplicarAutuacao,
  cancelarAutuacao,
  listarItensAutuacao,
  adicionarInfracao,
  removerInfracao,
  listarCatalogoCTB,
  listarHistoricoAutuacao,
  formatarMulta,
  formatarDataTransito,
};

export default transitoService;

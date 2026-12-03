import { supabase } from '../lib/supabase';
const contracts = {
  list_infractions: ['p_search','p_legislation','p_active','p_limit','p_offset'],
  get_infraction: ['p_infraction_id'],
  create_infraction: ['p_data','p_reason'],
  update_infraction: ['p_infraction_id','p_data','p_reason'],
  set_infraction_status: ['p_infraction_id','p_active','p_reason'],
  "list_active_duty": [],
  "list_duty_history": [
    "p_officer_id",
    "p_status",
    "p_start_date",
    "p_end_date",
    "p_limit",
    "p_offset"
  ],
  "officer_productivity": [
    "p_days"
  ],
  "list_vehicles": [
    "p_search",
    "p_status",
    "p_limit",
    "p_offset"
  ],
  "update_vehicle": [
    "p_vehicle_id",
    "p_plate",
    "p_model",
    "p_color",
    "p_owner_name",
    "p_owner_passport",
    "p_reason"
  ],
  "update_vehicle_status": [
    "p_vehicle_id",
    "p_status",
    "p_reason"
  ],
  "list_reports": [
    "p_search",
    "p_status",
    "p_report_type",
    "p_author_nick",
    "p_start_date",
    "p_end_date",
    "p_limit",
    "p_offset"
  ],
  "get_report": [
    "p_report_id"
  ],
  "update_report": [
    "p_report_id",
    "p_location",
    "p_vtr_prefix",
    "p_incident_code",
    "p_reason"
  ],
  "list_cad": [
    "p_search",
    "p_status",
    "p_priority",
    "p_officer_id",
    "p_start_date",
    "p_end_date",
    "p_limit",
    "p_offset"
  ],
  "get_cad": [
    "p_call_id"
  ],
  "update_cad": [
    "p_call_id",
    "p_title",
    "p_location",
    "p_reason"
  ],
  "list_traffic_stops": [
    "p_search",
    "p_status",
    "p_officer_id",
    "p_start_date",
    "p_end_date",
    "p_limit",
    "p_offset"
  ],
  "list_autuations": [
    "p_search",
    "p_status",
    "p_officer_id",
    "p_traffic_stop_id",
    "p_start_date",
    "p_end_date",
    "p_limit",
    "p_offset"
  ],
  "get_autuation": [
    "p_autuation_id"
  ],
  "cancel_autuation": [
    "p_autuation_id",
    "p_reason"
  ],
  "list_criminal_records": [
    "p_search",
    "p_status",
    "p_crime_type",
    "p_citizen_id",
    "p_start_date",
    "p_end_date",
    "p_limit",
    "p_offset"
  ],
  "get_criminal_record": [
    "p_record_id"
  ],
  "revoke_criminal_record": [
    "p_record_id",
    "p_reason"
  ]
};
export async function developerRPC(name, params = {}) {
 if (!Object.hasOwn(contracts,name) || !supabase) throw new Error('Operação indisponível.');
 const args = Object.fromEntries(Object.entries(params).filter(([k,v])=>contracts[name].includes(k)&&v!==undefined));
 const {data,error}=await supabase.rpc('sigp_developer_'+name,args);
 if(error) throw new Error(error.message);
 if(!data || data.success===false) throw new Error(data?.message || 'Resposta inválida.');
 return data;
}

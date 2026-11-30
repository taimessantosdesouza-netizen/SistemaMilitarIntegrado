
import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

export default function useOperationalStatus(user, recommend = false) {
  const [state, setState] = useState({
    rows: [],
    recommendations: [],
    error: '',
    loading: true
  });

  const seq = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++seq.current;

    if (!user?.id) return;

    try {
      const [status, rec] = await Promise.all([
        supabase.rpc('sigp_operational_status'),
        recommend
          ? supabase.rpc('sigp_cad_recommend_officers')
          : Promise.resolve({ data: [] })
      ]);

      if (request !== seq.current) return;

      if (status.error || rec.error) {
        throw status.error || rec.error;
      }

      setState({
        rows: status.data || [],
        recommendations: rec.data || [],
        error: '',
        loading: false
      });

    } catch (e) {
      if (request === seq.current) {
        setState({
          rows: [],
          recommendations: [],
          error: e.message || 'Falha na consulta operacional.',
          loading: false
        });
      }
    }
  }, [user?.id, recommend]);

  useEffect(() => {
    refresh();

    const timer = setInterval(refresh, 10000);

    return () => {
      clearInterval(timer);
      ++seq.current;
    };
  }, [refresh]);

  return { ...state, refresh };
}

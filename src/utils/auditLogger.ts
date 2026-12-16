import { supabase } from '../lib/supabaseClient';
import { AuthUser } from '../types';

export const writeAuditLog = async (
  user: Partial<AuthUser> | null,
  action: string,
  category: string,
  details: string,
  result: 'Éxito' | 'Fallo',
  ipAddress?: string
) => {
  try {
    const email = user?.email || 'sistema@campanaganadora.co';
    const name = user?.name || 'Usuario';
    const clientId = user?.clientId || null;
    const clientName = user?.clientName || 'Campaña Ganadora AI';

    const logEntry = {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      user_id_ref: user?.id || user?.role || 'anonimo',
      user_name: name,
      user_email: email,
      client_id: clientId,
      client_name: clientName,
      action,
      category,
      details,
      ip_address: ipAddress || 'client-web',
      result,
    };

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session?.access_token) return;

    const { error } = await (supabase.from('audit_logs' as any) as any).insert([logEntry]);
    if (error && !String(error.message || '').includes('does not exist')) {
      console.warn('No fue posible registrar auditoría en Supabase:', error.message);
    }
  } catch (error) {
    console.warn('Error al registrar evento de auditoría:', error);
  }
};

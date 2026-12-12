import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getLocalDateString } from '../lib/dates';
import { useToast } from '../components/toastContext';
import { t } from '../i18n';

// Which query fills which part of the state. Each table reloads on its own when it changes.
const SOURCES = {
  employees: { table: 'employees', query: (q) => q.order('created_at', { ascending: false }) },
  attendanceLogs: { table: 'attendance_logs', query: (q, today) => q.eq('work_date', today) },
  punchEvents: { table: 'punch_events', query: (q, today) => q.eq('work_date', today).order('punched_at', { ascending: false }) },
  leaveRequests: { table: 'leave_requests', query: (q) => q.order('created_at', { ascending: false }) },
  generalRequests: { table: 'general_requests', query: (q) => q.order('created_at', { ascending: false }) },
  events: { table: 'company_events', query: (q) => q.order('event_date', { ascending: true }) },
  officialDocs: { table: 'official_documents', query: (q) => q.order('created_at', { ascending: false }) }
};

const EMPTY = Object.fromEntries(Object.keys(SOURCES).map((key) => [key, []]));

export function useManagementData() {
  const showToast = useToast();
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (key) => {
      const { table, query } = SOURCES[key];
      const { data: rows, error } = await query(supabase.from(table).select('*'), getLocalDateString());
      if (error) {
        showToast(t("Couldn't load {v0}: {v1}", { v0: table.replace('_', ' '), v1: error.message }), 'error');
        return;
      }
      setData((prev) => ({ ...prev, [key]: rows || [] }));
    },
    [showToast]
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    await Promise.all(Object.keys(SOURCES).map(load));
    setLoading(false);
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    Promise.all(Object.keys(SOURCES).map(load)).then(() => !cancelled && setLoading(false));

    // Live updates: when a table changes, reload only that table (batched briefly).
    const timers = {};
    let channel = supabase.channel('management-sync');
    Object.entries(SOURCES).forEach(([key, { table }]) => {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(timers[key]);
        timers[key] = setTimeout(() => load(key), 300);
      });
    });
    channel.subscribe();

    return () => {
      cancelled = true;
      Object.values(timers).forEach(clearTimeout);
      supabase.removeChannel(channel);
    };
  }, [load]);

  const employeesById = useMemo(() => new Map(data.employees.map((e) => [String(e.id), e])), [data.employees]);

  return { ...data, employeesById, loading, refresh, reload: load };
}

// Send an in-app notification to one employee (shows in their bell).
export async function notifyEmployee(employeeId, title, message) {
  return supabase.from('employee_notifications').insert([{ employee_id: employeeId, title, message }]);
}

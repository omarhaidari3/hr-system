import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getLocalDateString } from '../lib/dates';
import { useToast } from '../components/toastContext';
import { t } from '../i18n';

// Everything the employee view needs, for one employee, kept live.
export function useEmployeeData(employeeId) {
  const showToast = useToast();
  const [attendanceToday, setAttendanceToday] = useState(null);
  const [punches, setPunches] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [generalRequests, setGeneralRequests] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [events, setEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [payslips, setPayslips] = useState([]);

  const loaders = useCallback(() => {
    const today = getLocalDateString();
    const mine = (table) => supabase.from(table).select('*').eq('employee_id', employeeId);
    return {
      attendance: () =>
        mine('attendance_logs')
          .eq('work_date', today)
          .maybeSingle()
          .then(({ data }) => setAttendanceToday(data || null)),
      punches: () =>
        mine('punch_events')
          .eq('work_date', today)
          .order('punched_at', { ascending: false })
          .then(({ data }) => setPunches(data || [])),
      leaves: () =>
        mine('leave_requests')
          .order('created_at', { ascending: false })
          .then(({ data }) => setLeaveRequests(data || [])),
      requests: () =>
        mine('general_requests')
          .order('created_at', { ascending: false })
          .then(({ data }) => setGeneralRequests(data || [])),
      documents: () =>
        mine('official_documents')
          .order('created_at', { ascending: false })
          .then(({ data }) => setDocuments(data || [])),
      // Missing before the payroll database update: then simply no payslips.
      payslips: () =>
        mine('payslips')
          .order('period', { ascending: false })
          .limit(24)
          .then(({ data }) => setPayslips(data || [])),
      notifications: () =>
        mine('employee_notifications')
          .order('created_at', { ascending: false })
          .limit(50)
          .then(({ data }) => setNotifications(data || [])),
      events: () =>
        supabase
          .from('company_events')
          .select('*')
          .gte('event_date', today)
          .order('event_date', { ascending: true })
          .then(({ data }) => setEvents(data || []))
    };
  }, [employeeId]);

  const reloadAll = useCallback(() => Promise.all(Object.values(loaders()).map((load) => load())), [loaders]);

  useEffect(() => {
    if (!employeeId) return;
    reloadAll();

    const load = loaders();
    const filter = `employee_id=eq.${employeeId}`;
    const watch = (channel, table, handler) =>
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter }, handler);

    let channel = supabase.channel(`employee-${employeeId}`);
    channel = watch(channel, 'attendance_logs', load.attendance);
    channel = watch(channel, 'punch_events', load.punches);
    channel = watch(channel, 'leave_requests', load.leaves);
    channel = watch(channel, 'general_requests', load.requests);
    channel = watch(channel, 'official_documents', load.documents);
    channel = watch(channel, 'payslips', load.payslips);
    channel = watch(channel, 'employee_notifications', (payload) => {
      load.notifications();
      if (payload.eventType === 'INSERT') showToast(payload.new.title || t("New notification from HR"), 'info');
    });
    channel.subscribe();

    return () => supabase.removeChannel(channel);
  }, [employeeId, loaders, reloadAll, showToast]);

  return {
    attendanceToday,
    setAttendanceToday,
    punches,
    leaveRequests,
    generalRequests,
    documents,
    events,
    notifications,
    setNotifications,
    payslips,
    reload: loaders,
    reloadAll
  };
}

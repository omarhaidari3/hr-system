import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { supabase } from './supabase';
import { DEFAULT_WEEKEND } from './workCalendar';

const fetchCalendar = () =>
  Promise.all([
    supabase.from('company_settings').select('*').maybeSingle(), // the database only returns your company's row
    supabase.from('public_holidays').select('*').order('holiday_date', { ascending: true })
  ]);

// The company's weekend and public holidays, kept live.
// Before the database update is run the tables don't exist yet: then it quietly
// falls back to a Saturday-Sunday weekend with no holidays (`ready` stays false).
export function useWorkCalendar() {
  const [weekend, setWeekend] = useState(DEFAULT_WEEKEND);
  const [holidays, setHolidays] = useState([]);
  const [ready, setReady] = useState(false);
  const channelId = useId(); // each copy of the hook gets its own live channel

  const apply = useCallback(([settings, days]) => {
    if (!settings.error && settings.data?.weekend_days) setWeekend(settings.data.weekend_days.map(Number));
    if (!days.error) setHolidays(days.data || []);
    setReady(!settings.error && !days.error);
  }, []);

  const load = useCallback(() => fetchCalendar().then(apply), [apply]);

  useEffect(() => {
    fetchCalendar().then(apply);
    const channel = supabase
      .channel(`work-calendar-${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_settings' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'public_holidays' }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [apply, load, channelId]);

  const holidaySet = useMemo(() => new Set(holidays.map((h) => String(h.holiday_date).slice(0, 10))), [holidays]);

  return { weekend, holidays, holidaySet, ready, reload: load };
}

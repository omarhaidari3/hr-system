import { useMemo } from 'react';
import { formatTime, getLocalDateString } from '../../lib/dates';
import { Avatar } from '../../components/ui';
import { t } from '../../i18n';

const STATUS = {
  on: { label: t("On shift"), className: 'bg-sage-50 text-sage-700 border-sage-200' },
  done: { label: t("Clocked out"), className: 'bg-ink-100 text-ink-600 border-ink-200' },
  absent: { label: t("Not clocked in"), className: 'bg-danger-50 text-danger-700 border-danger-200' }
};

export default function AttendanceTab({ data, onPerson }) {
  const { employees, attendanceLogs, punchEvents } = data;

  const rows = useMemo(() => {
    const logs = new Map(attendanceLogs.map((l) => [String(l.employee_id), l]));
    const punches = {};
    punchEvents.forEach((p) => {
      (punches[String(p.employee_id)] ||= []).push(p);
    });

    return employees
      .filter((e) => e.is_activated !== false)
      .map((emp) => {
        const id = String(emp.id);
        const log = logs.get(id);
        const list = (punches[id] || []).slice().sort((a, b) => new Date(a.punched_at) - new Date(b.punched_at));
        const firstIn = list.find((p) => p.punch_type === 'IN')?.punched_at || log?.clock_in;
        const lastOut = [...list].reverse().find((p) => p.punch_type === 'OUT')?.punched_at || log?.clock_out;
        const status = log?.clock_in && !log?.clock_out ? 'on' : log?.clock_in ? 'done' : 'absent';
        return { emp, status, firstIn, lastOut, punchCount: list.length };
      })
      .sort((a, b) => ['on', 'done', 'absent'].indexOf(a.status) - ['on', 'done', 'absent'].indexOf(b.status));
  }, [employees, attendanceLogs, punchEvents]);

  const counts = rows.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {});

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="px-3 py-1.5 bg-white border border-cream-300 rounded-xl font-semibold text-ink-600">{getLocalDateString()}</span>
        {Object.entries(STATUS).map(([key, s]) => (
          <span key={key} className={`px-3 py-1.5 rounded-xl border font-semibold ${s.className}`}>
            {s.label}: {counts[key] || 0}
          </span>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="card px-6 py-14 text-center text-sm text-ink-500">{t("No employees yet.")}</div>
      ) : (
        <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {rows.map(({ emp, status, firstIn, lastOut, punchCount }) => (
            <button
              key={emp.id}
              onClick={() => onPerson?.(emp)}
              className={`card spotlight text-start p-4 flex items-center gap-3.5 transition-transform duration-200 hover:-translate-y-px cursor-pointer ${status === 'absent' ? 'opacity-80' : ''}`}
            >
              <span className={`team-ring rounded-full p-[2px] shrink-0 ${status === 'on' ? 'is-lit' : ''}`}>
                <span className="block rounded-full p-[2px] bg-cream-50">
                  <Avatar url={emp.avatar} name={emp.name} className="h-11 w-11 rounded-full text-sm" />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink-900 truncate">{emp.name}</span>
                <span className="block text-[11px] text-ink-500 truncate">{t(emp.department)}</span>
                <span className="mt-1.5 flex items-center gap-2 text-[11px] tabular-nums text-ink-600">
                  <span className={`px-2 py-0.5 rounded-full font-semibold border ${STATUS[status].className}`}>{STATUS[status].label}</span>
                  {firstIn && <span>{formatTime(firstIn)}{status === 'done' && lastOut ? ` – ${formatTime(lastOut)}` : ''}</span>}
                </span>
              </span>
              {punchCount > 0 && <span className="self-start text-[10px] text-ink-400 tabular-nums" title={t("Punches")}>{punchCount}×</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

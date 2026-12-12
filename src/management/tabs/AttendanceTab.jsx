import { useMemo } from 'react';
import { formatTime, getLocalDateString } from '../../lib/dates';
import { EmptyRow, tableClass, theadRowClass } from '../../components/ui';
import { t } from '../../i18n';

const STATUS = {
  on: { label: t("On shift"), className: 'bg-sage-50 text-sage-700 border-sage-200' },
  done: { label: t("Clocked out"), className: 'bg-ink-100 text-ink-600 border-ink-200' },
  absent: { label: t("Not clocked in"), className: 'bg-danger-50 text-danger-700 border-danger-200' }
};

export default function AttendanceTab({ data }) {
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

      <div className="card overflow-x-auto text-xs">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3.5">{t("Employee")}</th>
              <th className="p-3.5">{t("Department")}</th>
              <th className="p-3.5">{t("Status")}</th>
              <th className="p-3.5">{t("First in")}</th>
              <th className="p-3.5">{t("Last out")}</th>
              <th className="p-3.5 text-end">{t("Punches")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.length === 0 ? (
              <EmptyRow colSpan={6}>{t("No employees yet.")}</EmptyRow>
            ) : (
              rows.map(({ emp, status, firstIn, lastOut, punchCount }) => (
                <tr key={emp.id} className="hover:bg-cream-50">
                  <td className="p-3.5 font-bold text-ink-900">{emp.name}</td>
                  <td className="p-3.5">{t(emp.department)}</td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS[status].className}`}>{STATUS[status].label}</span>
                  </td>
                  <td className="p-3.5 font-mono">{formatTime(firstIn)}</td>
                  <td className="p-3.5 font-mono">{status === 'on' ? '—' : formatTime(lastOut)}</td>
                  <td className="p-3.5 font-mono text-end">{punchCount}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

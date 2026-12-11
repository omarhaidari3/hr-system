import { CalendarCheck, Clock, Coins, FileText, PieChart, Users } from 'lucide-react';
import { DEPT_COLORS, can, formatMoney } from '../../lib/config';

const TONES = {
  brand: { bar: 'from-brand-500 to-brand-700', chip: 'bg-brand-50 text-brand-600 ring-brand-100', label: 'text-brand-700' },
  sage: { bar: 'from-sage-400 to-sage-600', chip: 'bg-sage-50 text-sage-600 ring-sage-100', label: 'text-sage-700' },
  sand: { bar: 'from-sand-300 to-sand-500', chip: 'bg-sand-50 text-sand-600 ring-sand-100', label: 'text-sand-700' },
  ink: { bar: 'from-ink-300 to-ink-500', chip: 'bg-cream-100 text-ink-600 ring-cream-300', label: 'text-ink-600' }
};

function Kpi({ label, value, note, icon, tone = 'brand', onClick }) {
  const t = TONES[tone];
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="group card relative overflow-hidden p-5 pt-6 flex items-start justify-between text-left transition enabled:hover:-translate-y-0.5 enabled:hover:shadow-lift enabled:cursor-pointer"
    >
      <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar}`} />
      <div className="min-w-0">
        <span className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${t.label}`}>{label}</span>
        <h3 className={`font-display font-semibold text-ink-900 mt-1.5 tabular-nums truncate ${String(value).length > 7 ? 'text-2xl' : 'text-3xl'}`} title={String(value)}>{value}</h3>
        <p className="text-[11px] text-ink-500 mt-1">{note}</p>
      </div>
      <div className={`p-2.5 rounded-xl ring-1 ring-inset ${t.chip}`}>{icon}</div>
    </button>
  );
}

export default function DashboardTab({ data, role, goTo }) {
  const { employees, attendanceLogs, leaveRequests, officialDocs } = data;
  const active = employees.filter((e) => e.is_activated !== false);
  const total = active.length;
  const present = new Set(attendanceLogs.filter((l) => l.clock_in && !l.clock_out).map((l) => String(l.employee_id))).size;
  const rate = total ? Math.round((present / total) * 100) : 0;
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending').length;
  const pendingDocs = officialDocs.filter((d) => d.status === 'Pending').length;
  const payroll = active.reduce((sum, e) => sum + (parseFloat(e.salary) || 0), 0);

  const counts = {};
  active.forEach((e) => {
    const dept = e.department || 'Other';
    counts[dept] = (counts[dept] || 0) + 1;
  });
  const slices = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .reduce((list, [dept, count]) => {
      const percent = (count / total) * 100;
      const offset = list.reduce((sum, s) => sum + s.rawPercent, 0);
      const color = DEPT_COLORS[dept] || DEPT_COLORS.Other;
      return [...list, { dept, count, color, rawPercent: percent, percent: Math.round(percent), dash: `${Math.max(percent - 0.8, 0.5)} ${100 - Math.max(percent - 0.8, 0.5)}`, offset: -offset }];
    }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Headcount" value={total} note="Active employees" icon={<Users className="w-5 h-5" />} tone="brand" onClick={() => goTo('employees')} />
        <Kpi label="On shift now" value={present} note={`${rate}% of the team`} icon={<Clock className="w-5 h-5" />} tone="sage" onClick={() => goTo('attendance')} />
        <Kpi
          label="Leave requests"
          value={pendingLeaves}
          note="Waiting for a decision"
          icon={<CalendarCheck className="w-5 h-5" />}
          tone="sand"
          onClick={can(role, 'approveLeave') ? () => goTo('leaves') : null}
        />
        {can(role, 'viewSalaries') ? (
          <Kpi label="Monthly payroll" value={formatMoney(payroll)} note="Total base salaries" icon={<Coins className="w-5 h-5" />} tone="ink" />
        ) : (
          <Kpi label="Document requests" value={pendingDocs} note="Waiting for HR" icon={<FileText className="w-5 h-5" />} tone="ink" />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-ink-100 pb-3">
            <h3 className="font-display font-semibold text-[15px] text-ink-900 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-brand-600" /> Team by department
            </h3>
            <span className="text-xs font-mono text-ink-400">{total} people</span>
          </div>
          {total === 0 ? (
            <p className="text-center text-xs text-ink-400 py-8">No employees yet.</p>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-around gap-6 pt-2">
              <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 36 36" className="w-36 h-36 -rotate-90" role="img" aria-label="Employees by department">
                  <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#F2EBE2" strokeWidth="4.5" />
                  {slices.map((s) => (
                    <circle key={s.dept} cx="18" cy="18" r="15.915" fill="transparent" stroke={s.color} strokeWidth="4.5" strokeLinecap="butt" strokeDasharray={s.dash} strokeDashoffset={s.offset} />
                  ))}
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="font-display text-3xl font-semibold text-ink-900">{total}</span>
                  <span className="text-[10px] text-ink-400 uppercase font-semibold">People</span>
                </div>
              </div>
              <div className="space-y-2 flex-1 w-full text-xs">
                {slices.map((s) => (
                  <div key={s.dept} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink-700 font-medium">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.dept}
                    </span>
                    <span className="font-mono text-ink-500">
                      <strong className="text-ink-800">{s.count}</strong> ({s.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-ink-100 pb-3">
            <h3 className="font-display font-semibold text-[15px] text-ink-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-sage-600" /> Attendance today
            </h3>
            <span className="text-xs font-mono text-sage-700 font-bold bg-sage-50 px-2.5 py-0.5 rounded-full">{rate}% on shift</span>
          </div>
          <div className="space-y-4 pt-2 text-xs">
            {[
              { label: 'On shift', value: present, pct: rate, color: 'bg-sage-500' },
              { label: 'Not clocked in / clocked out', value: Math.max(0, total - present), pct: 100 - rate, color: 'bg-sand-300' }
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-ink-600 mb-1 font-medium">
                  <span>{row.label}</span>
                  <span className="font-bold text-ink-900">
                    {row.value} / {total}
                  </span>
                </div>
                <div className="w-full h-2 bg-ink-100 rounded-full overflow-hidden">
                  <div className={`h-full ${row.color} rounded-full transition-all duration-500`} style={{ width: `${total ? row.pct : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import { formatMoney } from '../../lib/config';
import { tableClass, theadRowClass } from '../../components/ui';

export default function ReportsTab({ data }) {
  const rows = useMemo(() => {
    const byDept = {};
    data.employees
      .filter((e) => e.is_activated !== false)
      .forEach((e) => {
        const dept = e.department || 'Other';
        byDept[dept] ||= { dept, count: 0, payroll: 0 };
        byDept[dept].count += 1;
        byDept[dept].payroll += parseFloat(e.salary) || 0;
      });
    return Object.values(byDept).sort((a, b) => b.payroll - a.payroll);
  }, [data.employees]);

  const totals = rows.reduce((acc, r) => ({ count: acc.count + r.count, payroll: acc.payroll + r.payroll }), { count: 0, payroll: 0 });

  return (
    <div className="card p-6 space-y-4 text-xs">
      <h3 className="font-display font-semibold text-[15px] text-ink-900">Payroll by department</h3>
      <div className="overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3">Department</th>
              <th className="p-3 text-right">People</th>
              <th className="p-3 text-right">Average salary</th>
              <th className="p-3 text-right">Monthly payroll</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.map((r) => (
              <tr key={r.dept} className="hover:bg-cream-50">
                <td className="p-3 font-semibold text-ink-900">{r.dept}</td>
                <td className="p-3 font-mono text-right">{r.count}</td>
                <td className="p-3 font-mono text-right">{formatMoney(Math.round(r.payroll / r.count))}</td>
                <td className="p-3 font-mono font-bold text-ink-800 text-right">{formatMoney(r.payroll)}</td>
              </tr>
            ))}
            <tr className="bg-cream-100/60 font-bold text-ink-900">
              <td className="p-3">Total</td>
              <td className="p-3 font-mono text-right">{totals.count}</td>
              <td className="p-3 font-mono text-right">{totals.count ? formatMoney(Math.round(totals.payroll / totals.count)) : '—'}</td>
              <td className="p-3 font-mono text-right">{formatMoney(totals.payroll)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

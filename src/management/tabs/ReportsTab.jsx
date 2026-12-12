import { useMemo } from 'react';
import { formatMoney } from '../../lib/config';
import { tableClass, theadRowClass } from '../../components/ui';
import { t } from '../../i18n';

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
      <h3 className="font-display font-semibold text-[15px] text-ink-900">{t("Payroll by department")}</h3>
      <div className="overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3">{t("Department")}</th>
              <th className="p-3 text-end">{t("People")}</th>
              <th className="p-3 text-end">{t("Average salary")}</th>
              <th className="p-3 text-end">{t("Monthly payroll")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.map((r) => (
              <tr key={r.dept} className="hover:bg-cream-50">
                <td className="p-3 font-semibold text-ink-900">{t(r.dept)}</td>
                <td className="p-3 font-mono text-end">{r.count}</td>
                <td className="p-3 font-mono text-end">{formatMoney(Math.round(r.payroll / r.count))}</td>
                <td className="p-3 font-mono font-bold text-ink-800 text-end">{formatMoney(r.payroll)}</td>
              </tr>
            ))}
            <tr className="bg-cream-100/60 font-bold text-ink-900">
              <td className="p-3">{t("Total")}</td>
              <td className="p-3 font-mono text-end">{totals.count}</td>
              <td className="p-3 font-mono text-end">{totals.count ? formatMoney(Math.round(totals.payroll / totals.count)) : '—'}</td>
              <td className="p-3 font-mono text-end">{formatMoney(totals.payroll)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Search } from 'lucide-react';
import { can, formatMoney, roleLabel } from '../../lib/config';
import { useToast } from '../../components/toastContext';
import ProfileModal from '../../components/ProfileModal';
import { EmptyRow, tableClass, theadRowClass } from '../../components/ui';
import { sendInvite } from '../invite';
import { t } from '../../i18n';

const matches = (emp, query) =>
  [emp.name, emp.emp_code, emp.email, emp.department, emp.role].some((v) => String(v || '').toLowerCase().includes(query));

export default function DirectoryTab({ data, role, onEdit }) {
  const showToast = useToast();
  const [query, setQuery] = useState('');
  const [viewing, setViewing] = useState(null);
  const [inviting, setInviting] = useState(null);

  const onShift = new Set(data.attendanceLogs.filter((l) => l.clock_in && !l.clock_out).map((l) => String(l.employee_id)));
  const showSalary = can(role, 'viewSalaries');
  const canManage = can(role, 'manageEmployees');
  const q = query.trim().toLowerCase();
  const rows = q ? data.employees.filter((e) => matches(e, q)) : data.employees;

  const invite = async (emp) => {
    setInviting(emp.id);
    try {
      await sendInvite(emp.email);
      showToast(t("Invitation emailed to {v0}", { v0: emp.email }));
    } catch (err) {
      showToast(t("Invitation failed: {v0}", { v0: err.message }), 'error');
    } finally {
      setInviting(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 text-ink-400 absolute start-3 top-2.5" />
        <input
          type="search"
          aria-label={t("Search employees")}
          placeholder={t("Search by name, code, email, department...")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full ps-9 pe-4 py-2 text-xs bg-white border border-cream-300 rounded-xl text-ink-800 outline-none focus:border-brand-400"
        />
      </div>

      <div className="card overflow-x-auto text-xs">
        <table className={tableClass}>
          <thead>
            <tr className={theadRowClass}>
              <th className="p-3.5">{t("Employee")}</th>
              <th className="p-3.5">{t("Code")}</th>
              <th className="p-3.5">{t("Department")}</th>
              <th className="p-3.5">{t("Access")}</th>
              <th className="p-3.5">{t("Login")}</th>
              {showSalary && <th className="p-3.5">{t("Salary")}</th>}
              <th className="p-3.5 text-end">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-300">
            {rows.length === 0 ? (
              <EmptyRow colSpan={showSalary ? 7 : 6}>{q ? t("No one matches your search.") : t("No employees yet.")}</EmptyRow>
            ) : (
              rows.map((emp) => (
                <tr key={emp.id} className={`hover:bg-cream-50 ${emp.is_activated === false ? 'opacity-50' : ''}`}>
                  <td className="p-3.5">
                    <div className="flex items-center gap-2 font-bold text-ink-900">
                      <span
                        title={onShift.has(String(emp.id)) ? t("On shift") : t("Off shift")}
                        className={`h-2.5 w-2.5 rounded-full shrink-0 ${onShift.has(String(emp.id)) ? 'bg-sage-500' : 'bg-ink-300'}`}
                      />
                      {emp.name}
                    </div>
                    <span className="text-[10px] text-ink-400 ps-4.5">{emp.role}</span>
                  </td>
                  <td className="p-3.5 font-mono text-brand-600">{emp.emp_code}</td>
                  <td className="p-3.5">{t(emp.department)}</td>
                  <td className="p-3.5 font-bold uppercase text-[10px]">{roleLabel(emp.system_role)}</td>
                  <td className="p-3.5">
                    {emp.is_activated === false ? (
                      <span className="text-danger-600 font-semibold">{t("Deactivated")}</span>
                    ) : emp.user_id ? (
                      <span className="text-sage-700 font-semibold">{t("Invited / active")}</span>
                    ) : (
                      <span className="text-sand-700 font-semibold">{t("No login yet")}</span>
                    )}
                  </td>
                  {showSalary && <td className="p-3.5 font-mono text-ink-900 font-bold">{formatMoney(emp.salary)}</td>}
                  <td className="p-3.5 text-end whitespace-nowrap space-x-2">
                    <button onClick={() => setViewing(emp)} className="px-3 py-1.5 rounded-lg font-semibold text-ink-700 bg-cream-100 hover:bg-cream-200 border border-cream-300 transition cursor-pointer">
                      {t("Profile")}
                    </button>
                    {canManage && !emp.user_id && emp.is_activated !== false && (
                      <button
                        onClick={() => invite(emp)}
                        disabled={inviting === emp.id}
                        className="px-3 py-1.5 bg-sand-50 hover:bg-sand-100 text-sand-800 border border-sand-200 rounded-lg font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {inviting === emp.id ? t("Sending...") : t("Send invite")}
                      </button>
                    )}
                    {canManage && (
                      <button onClick={() => onEdit(emp)} className="px-3 py-1.5 rounded-lg font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-sm transition cursor-pointer">
                        {t("Edit")}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {viewing && <ProfileModal employee={viewing} showSalary={showSalary} onClose={() => setViewing(null)} />}
    </div>
  );
}

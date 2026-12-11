import { formatMoney, roleLabel } from '../lib/config';
import { Avatar, Modal } from './ui';

function Item({ label, value, mono }) {
  return (
    <div>
      <span className="text-ink-400 block text-[10px]">{label}</span>
      <span className={`font-medium text-ink-800 break-words ${mono ? 'font-mono' : ''}`}>{value || '--'}</span>
    </div>
  );
}

function Group({ children, cols = 2 }) {
  return <div className={`grid ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-3 bg-cream-50 p-3.5 rounded-2xl border border-cream-300`}>{children}</div>;
}

// Full employee record. Used by the employee ("My profile") and by HR ("Dossier").
export default function ProfileModal({ employee, onClose, showSalary = true, actions }) {
  const salary = Number(employee.salary || 0);
  return (
    <Modal
      title={employee.name}
      subtitle={`${employee.role || 'Staff'} • ${employee.department || '--'}`}
      onClose={onClose}
      size="lg"
      actions={actions}
    >
      <div className="flex items-center gap-3">
        <Avatar url={employee.avatar} name={employee.name} className="h-12 w-12 rounded-2xl" />
        <span className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-semibold text-[10px] uppercase">{roleLabel(employee.system_role)}</span>
        {employee.is_activated === false && <span className="px-2.5 py-1 rounded-lg bg-danger-50 text-danger-700 font-semibold text-[10px] uppercase">Deactivated</span>}
      </div>

      {showSalary && (
        <div className="p-3.5 bg-sand-50/60 border border-sand-200 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-sand-800 uppercase tracking-wider block">Monthly base salary</span>
            <span className="text-base font-bold font-mono text-ink-900">{formatMoney(salary)}</span>
          </div>
          <span className="text-[10px] text-sand-800 bg-sand-100 font-semibold px-2.5 py-1 rounded-lg">Daily: {formatMoney((salary / 30).toFixed(2))}</span>
        </div>
      )}

      <Group>
        <Item label="Employee code" value={employee.emp_code} mono />
        <Item label="Email" value={employee.email} />
        <Item label="Phone" value={employee.phone} />
        <Item label="Date of birth" value={employee.birth_date} />
      </Group>
      <Group>
        <Item label="National ID" value={employee.national_id} />
        <Item label="Passport no. (expiry)" value={employee.passport_number && `${employee.passport_number} (${employee.passport_expiry || '--'})`} />
        <Item label="Visa status (expiry)" value={employee.visa_status && `${employee.visa_status} (${employee.visa_expiry || '--'})`} />
        <Item label="Work location" value={employee.location} />
      </Group>
      <Group cols={3}>
        <Item label="Work schedule" value={employee.work_schedule} />
        <Item label="Annual leave left" value={`${employee.leave_annual ?? 0} days`} />
        <Item label="Sick leave left" value={`${employee.leave_sick ?? 0} days`} />
      </Group>
    </Modal>
  );
}

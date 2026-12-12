import { formatMoney, roleLabel } from '../lib/config';
import { allowancesOf, gratuity, serviceLabel } from '../lib/payroll';
import { Avatar, Modal } from './ui';

function Item({ label, value, mono }) {
  return (
    <div>
      <span className="text-ink-500 block text-[10.5px]">{label}</span>
      <span className={`font-medium text-ink-800 break-words ${mono ? 'font-mono' : ''}`}>{value || '--'}</span>
    </div>
  );
}

function Money({ label, value, strong, small }) {
  return (
    <div className={small ? 'px-3.5 py-2' : 'px-3.5 py-3'}>
      <span className="text-ink-500 block text-[10.5px]">{label}</span>
      <span className={`font-mono text-ink-900 ${strong ? 'text-base font-medium' : small ? 'text-[12px] text-ink-700' : 'text-sm'}`}>{formatMoney(value)}</span>
    </div>
  );
}

function Group({ children, cols = 2 }) {
  return <div className={`grid ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-3 bg-cream-50 p-3.5 rounded-md border border-ink-200`}>{children}</div>;
}

// Full employee record. Used by the employee ("My profile") and by HR ("Dossier").
export default function ProfileModal({ employee, onClose, showSalary = true, actions }) {
  const salary = Number(employee.salary || 0);
  const allowances = allowancesOf(employee);
  const eos = gratuity(employee);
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
        <span className="stamp bg-brand-50 text-brand-700 border-brand-500">{roleLabel(employee.system_role)}</span>
        {employee.is_activated === false && <span className="stamp bg-ink-100 text-ink-700 border-ink-400">Deactivated</span>}
      </div>

      {showSalary && (
        <div className="border border-ink-300 rounded-md bg-white">
          <div className="grid grid-cols-3 divide-x divide-ink-200">
            <Money label="Basic salary" value={salary} />
            <Money label="Allowances" value={allowances} />
            <Money label="Total monthly" value={salary + allowances} strong />
          </div>
          <div className="grid grid-cols-3 divide-x divide-ink-200 border-t border-ink-200">
            <Money label="Housing" value={employee.housing_allowance} small />
            <Money label="Transport" value={employee.transport_allowance} small />
            <Money label="Other" value={employee.other_allowance} small />
          </div>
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
        <Item label="Joined" value={employee.contract_start} />
        <Item label="Contract" value={employee.contract_type === 'Limited' ? `Limited, ends ${employee.contract_end || '--'}` : employee.contract_start ? 'Unlimited' : null} />
        <Item label="Probation ends" value={employee.probation_end} />
        <Item label="Length of service" value={eos ? serviceLabel(eos.years) : null} />
        {showSalary && <Item label="End-of-service pay (estimate)" value={eos ? (eos.eligible ? formatMoney(eos.amount) : 'After 1 year') : null} mono />}
        {showSalary && <Item label="Bank IBAN" value={employee.iban} mono />}
      </Group>
      <Group cols={3}>
        <Item label="Work schedule" value={employee.work_schedule} />
        <Item label="Annual leave left" value={`${employee.leave_annual ?? 0} days`} />
        <Item label="Sick leave left" value={`${employee.leave_sick ?? 0} days`} />
      </Group>
    </Modal>
  );
}

import { can } from '../lib/config';

// Everything waiting for this person's yes or no, newest first:
// leave, money requests (advances, loans, equipment) and letters.
export function waitingFor(data, role) {
  const { leaveRequests, generalRequests, officialDocs } = data;
  return [
    ...(can(role, 'approveLeave') ? leaveRequests.filter((r) => r.status === 'Pending').map((row) => ({ kind: 'leave', key: `l${row.id}`, row })) : []),
    ...(can(role, 'approveRequests') ? generalRequests.filter((r) => r.status === 'Pending').map((row) => ({ kind: 'money', key: `g${row.id}`, row })) : []),
    ...(can(role, 'certifyDocuments') ? officialDocs.filter((d) => d.status === 'Pending').map((row) => ({ kind: 'letter', key: `d${row.id}`, row })) : [])
  ].sort((a, b) => String(b.row.created_at).localeCompare(String(a.row.created_at)));
}

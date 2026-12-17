// A pretend Supabase for the demo: the same calls the app makes, answered from a
// sample company kept in memory. Every change shows on screen and is gone after
// a reload. No request ever leaves the browser.
import { t } from '../i18n';

const COMPANY_NAME = 'Wasl Demo';
const OWNER_ID = 'e01';
const USER = { id: 'demo-user', email: 'layla@demo.wasl.app', user_metadata: { company_name: COMPANY_NAME } };

// ---- Dates around today ----------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const NOW = new Date();
const TODAY = ymd(NOW);
const day = (offset) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() + offset);
  return ymd(d);
};
const at = (date, minutes) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 0, minutes).toISOString();
};
const PERIOD = TODAY.slice(0, 7);
const YEAR = NOW.getFullYear();

// The same "random" numbers on every visit, so the demo always looks the same.
let seed = 20261217;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const between = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

// ---- The sample company ----------------------------------------------------
const PEOPLE = [
  // name, job title, department, system role, salary, housing, transport, joined (days ago)
  ['Layla Haddad', 'General Manager', 'Executive Board', 'owner', 32000, 8000, 1500, 2400],
  ['Omar Farouk', 'HR Manager', 'Operations', 'hr_admin', 18000, 5000, 1000, 1500],
  ['Priya Nair', 'Accountant', 'Finance', 'employee', 14000, 4000, 800, 1100],
  ['Ahmed Al Mansoori', 'Operations Supervisor', 'Operations', 'manager', 16000, 4500, 1000, 1900],
  ['Sara Khalil', 'Product Designer', 'Design', 'employee', 15000, 4000, 800, 700],
  ['Rashid Khan', 'Software Engineer', 'Engineering', 'employee', 17000, 4500, 800, 620],
  ['Maria Santos', 'Customer Support Lead', 'Support', 'employee', 9500, 2500, 600, 980],
  ['Yousef Saleh', 'Logistics Coordinator', 'Logistics', 'employee', 8500, 2500, 600, 450],
  ['Noura Al Suwaidi', 'Finance Officer', 'Finance', 'employee', 12000, 3500, 800, 300],
  ['Daniel Okafor', 'Software Engineer', 'Engineering', 'employee', 16000, 4500, 800, 410],
  ['Fatima Zahra', 'Support Agent', 'Support', 'employee', 7000, 2000, 500, 25],
  ['Arjun Mehta', 'Driver', 'Logistics', 'employee', 5000, 1500, 0, 1300]
];

function buildDb() {
  const employees = PEOPLE.map(([name, role, department, system_role, salary, housing, transport, joinedAgo], i) => {
    const id = `e${pad(i + 1)}`;
    const first = name.split(' ')[0].toLowerCase();
    return {
      id,
      user_id: id === OWNER_ID ? USER.id : null,
      company_id: 'demo',
      name,
      email: `${first}@demo.wasl.app`,
      phone: `+971 5${between(0, 8)} ${between(100, 999)} ${between(1000, 9999)}`,
      emp_code: `WD-${pad(i + 1).padStart(3, '0')}`,
      role,
      department,
      system_role,
      salary,
      housing_allowance: housing,
      transport_allowance: transport,
      other_allowance: 0,
      leave_annual: between(8, 30),
      leave_sick: 15,
      contract_type: i % 3 === 0 ? 'Limited' : 'Unlimited',
      contract_start: day(-joinedAgo),
      join_date: day(-joinedAgo),
      contract_end: i % 3 === 0 ? day(between(60, 700)) : null,
      probation_end: joinedAgo < 180 ? day(180 - joinedAgo) : null,
      passport_number: `P${between(1000000, 9999999)}`,
      passport_expiry: day(between(200, 2400)),
      visa_status: 'Employment visa',
      visa_expiry: day(between(120, 900)),
      emirates_id_expiry: day(between(120, 900)),
      iban: `AE07 0331 ${between(1000, 9999)} ${between(1000, 9999)} ${between(1000, 9999)} ${between(100, 999)}`,
      location: 'Dubai',
      is_activated: true,
      created_at: at(day(-joinedAgo), 540)
    };
  });
  // A few dates that need attention, so the alerts have something to show.
  employees[11].passport_expiry = day(24);
  employees[6].visa_expiry = day(38);
  employees[10].iban = '';

  const byId = Object.fromEntries(employees.map((e) => [e.id, e]));
  const who = (id) => ({ employee_id: id, employee_name: byId[id].name });

  // Attendance: every weekday this month, and today.
  const attendance_logs = [];
  const punch_events = [];
  const nowMinutes = NOW.getHours() * 60 + NOW.getMinutes();
  for (let d = 1; d <= NOW.getDate(); d++) {
    const date = `${PERIOD}-${pad(d)}`;
    const isToday = date === TODAY;
    const weekday = new Date(YEAR, NOW.getMonth(), d).getDay();
    if (!isToday && (weekday === 0 || weekday === 6)) continue;
    employees.forEach((e, i) => {
      if (isToday ? i === 4 || i === 9 || i === 11 : rand() < 0.07) return; // on leave or absent
      let inAt = between(465, 555); // 7:45 to 9:15
      if (isToday && inAt > nowMinutes - 10) inAt = Math.max(0, nowMinutes - between(15, 140));
      const outAt = between(1010, 1110); // 16:50 to 18:30
      const out = isToday ? (i === 2 || i === 7) && nowMinutes > 16 * 60 + 50 : true;
      const row = { id: `a${attendance_logs.length + 1}`, ...who(e.id), work_date: date, clock_in: at(date, inAt), clock_out: out ? at(date, outAt) : null };
      attendance_logs.push(row);
      if (isToday) {
        punch_events.push({ id: `p${punch_events.length + 1}`, ...who(e.id), punch_type: 'IN', work_date: date, punched_at: row.clock_in });
        if (out) punch_events.push({ id: `p${punch_events.length + 1}`, ...who(e.id), punch_type: 'OUT', work_date: date, punched_at: row.clock_out });
      }
    });
  }

  const leave = (id, emp, type, start, days, status, reason, ago) => ({
    id, ...who(emp), type, start_date: day(start), end_date: day(start + days - 1), days, status, reason, created_at: at(day(-ago), 600)
  });
  const leave_requests = [
    leave('l1', 'e05', 'Annual Leave', 6, 5, 'Pending', 'Family visit', 1),
    leave('l2', 'e08', 'Annual Leave', 14, 3, 'Pending', 'Moving house', 2),
    leave('l3', 'e10', 'Sick Leave', 0, 2, 'Approved', 'Flu, medical report attached', 0),
    leave('l4', 'e12', 'Annual Leave', -2, 4, 'Approved', 'Travel home', 9),
    leave('l5', 'e07', 'Annual Leave', -40, 10, 'Approved', 'Summer holiday', 60),
    leave('l6', 'e03', 'Unpaid Leave', -12, 1, 'Rejected', 'Personal', 15)
  ];
  leave_requests[3].employee_name = byId.e12.name;

  const general_requests = [
    { id: 'g1', ...who('e06'), category: 'Salary Advance', amount: 3000, details: 'Rent due this month', status: 'Pending', created_at: at(day(-1), 650) },
    { id: 'g2', ...who('e05'), category: 'Equipment / Asset', amount: null, details: 'A second monitor for design work', status: 'Pending', created_at: at(day(-3), 700) },
    { id: 'g3', ...who('e12'), category: 'Personal Loan', amount: 5000, details: 'School fees, repaid over 5 months', status: 'Approved', created_at: at(day(-20), 560), decided_at: at(day(-19), 600) }
  ];

  const official_documents = [
    { id: 'd1', ...who('e03'), doc_type: 'Salary Certificate', addressed_to: 'Emirates NBD', status: 'Pending', created_at: at(day(-1), 620) },
    { id: 'd2', ...who('e04'), doc_type: 'No Objection Certificate (NOC)', addressed_to: 'To whom it may concern', status: 'Pending', created_at: at(day(-2), 610) },
    { id: 'd3', ...who('e07'), doc_type: 'Employment Certificate', addressed_to: 'Dubai Land Department', status: 'Approved', ref_number: `WD-EMP-007-${day(-6).replaceAll('-', '')}-K4P2`, approved_at: at(day(-6), 640), created_at: at(day(-7), 600) }
  ];

  const company_events = [
    { id: 'v1', title: 'Team lunch', event_date: day(3), event_type: 'Celebration' },
    { id: 'v2', title: 'Quarterly review', event_date: day(10), event_type: 'Meeting' },
    { id: 'v3', title: 'Fire safety training', event_date: day(17), event_type: 'Training' }
  ];

  const public_holidays = [YEAR, YEAR + 1].flatMap((y) => [
    { id: `h${y}a`, holiday_date: `${y}-01-01`, name: "New Year's Day" },
    { id: `h${y}b`, holiday_date: `${y}-12-02`, name: 'National Day' },
    { id: `h${y}c`, holiday_date: `${y}-12-03`, name: 'National Day holiday' }
  ]);

  const chat = (id, emp, sender, text, minutesAgo) => ({
    id, employee_id: emp, sender, sender_name: sender === 'HR' ? byId.e02.name : byId[emp].name, text, photo_url: null, is_deleted: false, is_edited: false,
    created_at: new Date(NOW.getTime() - minutesAgo * 60000).toISOString()
  });
  const chat_messages = [
    chat('m1', 'e07', 'EMPLOYEE', 'Hi Omar, can I swap my Thursday shift with Fatima?', 180),
    chat('m2', 'e07', 'HR', 'Yes, that works. I have updated the schedule.', 170),
    chat('m3', 'e07', 'EMPLOYEE', 'Thank you!', 168),
    chat('m4', 'e06', 'EMPLOYEE', 'I sent a salary advance request this morning.', 55)
  ];

  return {
    companies: [{ id: 'demo', name: COMPANY_NAME, address: 'Business Bay, Dubai', license: '', trn: '', country: 'United Arab Emirates', currency: 'AED', ref_prefix: 'WD', slug: null, logo_url: null, brand_color: null, theme: null, documents: null }],
    employees,
    attendance_logs,
    punch_events,
    leave_requests,
    general_requests,
    official_documents,
    company_events,
    company_settings: [{ id: 's1', company_id: 'demo', weekend_days: [6, 7] }],
    public_holidays,
    payroll_adjustments: [
      { id: 'x1', employee_id: 'e06', period: PERIOD, kind: 'bonus', amount: 1500, note: 'Project delivered early', created_at: at(day(-2), 600) },
      { id: 'x2', employee_id: 'e08', period: PERIOD, kind: 'overtime', amount: 400, note: 'Weekend delivery', created_at: at(day(-4), 600) }
    ],
    payslips: [],
    chat_messages,
    employee_notifications: [
      { id: 'n1', employee_id: OWNER_ID, title: t('Welcome to the Wasl demo'), message: t('Click around freely. Nothing you change here is saved.'), is_read: false, created_at: NOW.toISOString() }
    ],
    calls: [],
    meetings: [],
    meeting_invites: []
  };
}

const db = buildDb();
let nextId = 1;
const copy = (value) => (value == null ? value : structuredClone(value));

// ---- Live updates (what Supabase Realtime does) -----------------------------
const channels = new Set();
const matchesFilter = (filter, row) => {
  if (!filter) return true;
  const [column, rule] = filter.split('=');
  return String(row?.[column]) === rule.replace(/^eq\./, '');
};
function emit(table, eventType, newRow, oldRow) {
  setTimeout(() => {
    channels.forEach((ch) =>
      ch.handlers.forEach(({ type, filter, cb }) => {
        if (type !== 'postgres_changes' || filter.table !== table) return;
        if (filter.event !== '*' && filter.event !== eventType) return;
        if (!matchesFilter(filter.filter, eventType === 'DELETE' ? oldRow : newRow)) return;
        cb({ eventType, new: copy(newRow) || {}, old: copy(oldRow) || {} });
      })
    );
  }, 0);
}

function channel() {
  const ch = {
    handlers: [],
    on(type, filter, cb) {
      ch.handlers.push({ type, filter: filter || {}, cb });
      return ch;
    },
    subscribe(cb) {
      channels.add(ch);
      setTimeout(() => cb?.('SUBSCRIBED'), 0);
      return ch;
    },
    send: () => Promise.resolve('ok'),
    track: () => Promise.resolve('ok'),
    untrack: () => Promise.resolve('ok'),
    presenceState: () => ({}),
    unsubscribe() {
      channels.delete(ch);
      return Promise.resolve('ok');
    }
  };
  return ch;
}

// ---- Tables ----------------------------------------------------------------
const DEFAULTS = {
  leave_requests: { status: 'Pending' },
  general_requests: { status: 'Pending' },
  official_documents: { status: 'Pending' },
  employees: { is_activated: true, user_id: null, company_id: 'demo' },
  employee_notifications: { is_read: false },
  calls: { status: 'ringing', answered_at: null, ended_at: null },
  meetings: { cancelled: false, instant: false }
};
const KEYS = { meeting_invites: ['meeting_id', 'employee_id'] };

function query(table) {
  const s = { mode: 'select', payload: null, filters: [], orders: [], limit: null, single: null, cols: '*', conflict: null };
  const where = (test) => (column, value) => {
    s.filters.push((row) => test(row[column], value));
    return b;
  };
  const b = {
    select(cols) {
      if (s.mode === 'select' && cols) s.cols = cols;
      return b;
    },
    eq: where((a, v) => String(a) === String(v)),
    neq: where((a, v) => String(a) !== String(v)),
    gt: where((a, v) => a != null && String(a) > String(v)),
    gte: where((a, v) => a != null && String(a) >= String(v)),
    lt: where((a, v) => a != null && String(a) < String(v)),
    lte: where((a, v) => a != null && String(a) <= String(v)),
    in: where((a, list) => list.map(String).includes(String(a))),
    is: where((a, v) => (a ?? null) === v),
    ilike: where((a, v) => new RegExp(`^${String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`, 'i').test(String(a ?? ''))),
    order(column, { ascending = true } = {}) {
      s.orders.push([column, ascending]);
      return b;
    },
    limit(n) {
      s.limit = n;
      return b;
    },
    single() {
      s.single = 'one';
      return b;
    },
    maybeSingle() {
      s.single = 'maybe';
      return b;
    },
    insert(rows) {
      s.mode = 'insert';
      s.payload = [].concat(rows);
      return b;
    },
    upsert(rows, options) {
      s.mode = 'upsert';
      s.payload = [].concat(rows);
      s.conflict = options?.onConflict?.split(',').filter((c) => c !== 'company_id') || null;
      return b;
    },
    update(changes) {
      s.mode = 'update';
      s.payload = changes;
      return b;
    },
    delete() {
      s.mode = 'delete';
      return b;
    },
    then(resolve, reject) {
      return Promise.resolve()
        .then(() => run(table, s))
        .then(resolve, reject);
    }
  };
  return b;
}

function run(table, s) {
  const rows = (db[table] ||= []);
  const picked = () => rows.filter((row) => s.filters.every((f) => f(row)));
  let out;

  if (s.mode === 'insert') {
    out = s.payload.map((p) => ({ id: `n${nextId++}`, created_at: new Date().toISOString(), ...DEFAULTS[table], ...p }));
    rows.unshift(...out);
    out.forEach((row) => emit(table, 'INSERT', row));
  } else if (s.mode === 'upsert') {
    const keys = s.conflict || KEYS[table] || ['id'];
    out = s.payload.map((p) => {
      const hit = rows.find((row) => keys.every((k) => String(row[k]) === String(p[k])));
      if (hit) {
        Object.assign(hit, p);
        emit(table, 'UPDATE', hit);
        return hit;
      }
      const row = { id: `n${nextId++}`, created_at: new Date().toISOString(), ...p };
      rows.push(row);
      emit(table, 'INSERT', row);
      return row;
    });
  } else if (s.mode === 'update') {
    out = picked();
    out.forEach((row) => {
      Object.assign(row, s.payload);
      emit(table, 'UPDATE', row);
    });
  } else if (s.mode === 'delete') {
    out = picked();
    const keys = KEYS[table] || ['id'];
    db[table] = rows.filter((row) => !out.some((o) => keys.every((k) => o[k] === row[k])));
    out.forEach((row) => emit(table, 'DELETE', {}, row));
  } else {
    out = picked();
    for (const [column, ascending] of [...s.orders].reverse()) {
      out = [...out].sort((a, b) => {
        const x = a[column] ?? '';
        const y = b[column] ?? '';
        const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
        return ascending ? order : -order;
      });
    }
    if (s.limit != null) out = out.slice(0, s.limit);
    if (table === 'meetings' && s.cols.includes('meeting_invites(')) {
      out = out.map((m) => ({ ...m, meeting_invites: db.meeting_invites.filter((i) => i.meeting_id === m.id).map(({ employee_id, response }) => ({ employee_id, response })) }));
    }
  }

  const data = copy(out);
  if (s.single === 'one') return data.length ? { data: data[0], error: null } : { data: null, error: { message: 'No rows found', code: 'PGRST116' } };
  if (s.single === 'maybe') return { data: data[0] ?? null, error: null };
  return { data, error: null };
}

// ---- Database functions ------------------------------------------------------
function rpc(name, args = {}) {
  const ok = (data) => Promise.resolve({ data: copy(data), error: null });
  if (name === 'claim_employee_profile') return ok(db.employees.filter((e) => e.user_id === USER.id));
  if (name === 'staff_directory') return ok(db.employees.map((e) => ({ id: e.id, name: e.name, job_title: e.role, department: e.department })));
  if (name === 'company_by_slug') return ok([]);
  if (name === 'decide_leave_request') {
    const request = db.leave_requests.find((r) => String(r.id) === String(args.p_request_id));
    if (!request || request.status !== 'Pending') return Promise.resolve({ data: null, error: { message: t('This request was already decided.') } });
    request.status = args.p_decision;
    const person = db.employees.find((e) => e.id === request.employee_id);
    const balance = /annual/i.test(request.type) ? 'leave_annual' : /sick/i.test(request.type) ? 'leave_sick' : null;
    if (args.p_decision === 'Approved' && person && balance) {
      person[balance] = Math.max(0, Number(person[balance] || 0) - Number(request.days || 0));
      emit('employees', 'UPDATE', person);
    }
    emit('leave_requests', 'UPDATE', request);
    return ok(request);
  }
  return Promise.resolve({ data: null, error: { message: t('This is not available in the demo.') } });
}

// ---- Files: kept in the tab, shown from memory -------------------------------
const files = new Map();
const storage = {
  from: (bucket) => ({
    upload: (path, file) => {
      files.set(`${bucket}/${path}`, URL.createObjectURL(file));
      return Promise.resolve({ data: { path }, error: null });
    },
    getPublicUrl: (path) => ({ data: { publicUrl: files.get(`${bucket}/${path}`) || '' } }),
    createSignedUrl: (path) => Promise.resolve({ data: { signedUrl: files.get(`${bucket}/${path}`) || null }, error: null }),
    remove: () => Promise.resolve({ data: [], error: null })
  })
};

// ---- Server functions ----------------------------------------------------------
const functions = {
  invoke: (name) => {
    if (name === 'ai') return Promise.resolve({ data: { error: t('The AI assistant answers from your real data, so it works in your own company, not in the demo.') }, error: null });
    if (name === 'invite-employee') return Promise.resolve({ data: { ok: true }, error: null });
    return Promise.resolve({ data: null, error: { name: 'DemoError', message: t('This is not available in the demo.') } });
  }
};

// ---- Sign-in: the visitor is the demo company's owner ---------------------------
const session = { user: USER, access_token: 'demo' };
const notInDemo = () => Promise.resolve({ data: {}, error: { message: t('This is not available in the demo.') } });
const auth = {
  getSession: () => Promise.resolve({ data: { session }, error: null }),
  getUser: () => Promise.resolve({ data: { user: USER }, error: null }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  updateUser: () => Promise.resolve({ data: { user: USER }, error: null }),
  signOut: () => Promise.resolve({ error: null }),
  signInWithPassword: notInDemo,
  signUp: notInDemo,
  resetPasswordForEmail: notInDemo
};

export const demoClient = {
  from: query,
  rpc,
  channel,
  removeChannel: (ch) => ch?.unsubscribe?.(),
  realtime: { setAuth: async () => {} },
  storage,
  functions,
  auth
};

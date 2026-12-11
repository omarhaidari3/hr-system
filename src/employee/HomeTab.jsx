import { useEffect, useState } from 'react';
import { CalendarCheck, CalendarDays, ChevronRight, Clock, FileCheck2, FileText, HandCoins, Printer } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatMoney } from '../lib/config';
import { formatDate, formatDuration, formatTime, getLocalDateString } from '../lib/dates';
import { useToast } from '../components/toastContext';
import { Card, StatusBadge } from '../components/ui';

function QuickAction({ icon, color, title, subtitle, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group card p-5 flex items-center justify-between text-left transition hover:-translate-y-0.5 hover:shadow-lift hover:border-sand-300 cursor-pointer"
    >
      <div className="flex items-center gap-3.5">
        <div className={`p-3 rounded-xl ring-1 ring-inset ring-black/5 ${color}`}>{icon}</div>
        <div>
          <h3 className="font-display font-semibold text-[15px] text-ink-900">{title}</h3>
          <p className="text-xs text-ink-400">{subtitle}</p>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-ink-300 group-hover:text-brand-600 group-hover:translate-x-0.5 transition" />
    </button>
  );
}

function ShiftCard({ profile, data }) {
  const showToast = useToast();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const { attendanceToday, setAttendanceToday } = data;
  const isWorking = Boolean(attendanceToday?.clock_in && !attendanceToday?.clock_out);

  useEffect(() => {
    if (!isWorking) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isWorking]);

  const duration = isWorking ? formatDuration(now - new Date(attendanceToday.clock_in).getTime()) : '00:00:00';

  const handleClock = async () => {
    setBusy(true);
    const stamp = new Date().toISOString();
    const today = getLocalDateString();
    try {
      const { error: punchError } = await supabase.from('punch_events').insert([
        { employee_id: profile.id, employee_name: profile.name, punch_type: isWorking ? 'OUT' : 'IN', punched_at: stamp, work_date: today }
      ]);
      if (punchError) throw punchError;

      let result;
      if (isWorking) {
        result = await supabase.from('attendance_logs').update({ clock_out: stamp }).eq('id', attendanceToday.id).select().single();
      } else if (attendanceToday?.id) {
        result = await supabase
          .from('attendance_logs')
          .update({ clock_in: stamp, clock_out: null, status: 'Present' })
          .eq('id', attendanceToday.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from('attendance_logs')
          .insert([{ employee_id: profile.id, employee_name: profile.name, clock_in: stamp, work_date: today, status: 'Present' }])
          .select()
          .single();
      }
      if (result.error) throw result.error;
      setAttendanceToday(result.data);
      setNow(Date.now());
      showToast(isWorking ? 'Clocked out. Shift ended.' : 'Clocked in. Have a good shift!');
      data.reload().punches();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card rounded-3xl relative overflow-hidden p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div aria-hidden className={`pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border-[18px] ${isWorking ? 'border-sage-100' : 'border-cream-200'}`} />
      <div className="space-y-2 text-center sm:text-left">
        <div className="flex items-center gap-2 justify-center sm:justify-start">
          <span className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.12em] ring-1 ring-inset ${isWorking ? 'bg-sage-50 text-sage-700 ring-sage-200' : 'bg-cream-100 text-ink-500 ring-cream-300'}`}>
            <span className={`h-2 w-2 rounded-full ${isWorking ? 'bg-sage-500 animate-pulse' : 'bg-ink-300'}`} />
            {isWorking ? 'On shift' : 'Off duty'}
          </span>
        </div>
        <h2 className="font-display text-5xl sm:text-6xl font-semibold text-ink-900 tabular-nums tracking-tight">{duration}</h2>
        <p className="text-xs text-ink-400">
          {isWorking
            ? `Shift started at ${formatTime(attendanceToday.clock_in)}`
            : attendanceToday?.clock_out
              ? `Clocked out at ${formatTime(attendanceToday.clock_out)}`
              : 'Not clocked in today.'}
        </p>
      </div>
      <button
        disabled={busy}
        onClick={handleClock}
        className={`relative px-9 py-4 rounded-2xl font-semibold text-sm text-white ring-1 ring-inset ring-white/15 shadow-lg transition active:translate-y-px cursor-pointer flex items-center gap-2.5 disabled:opacity-60 bg-gradient-to-b ${
          isWorking
            ? 'from-brand-500 to-brand-700 hover:from-brand-600 hover:to-brand-800 shadow-brand-900/25'
            : 'from-sage-500 to-sage-700 hover:from-sage-600 hover:to-sage-800 shadow-sage-900/25'
        }`}
      >
        <Clock className="w-5 h-5" />
        {busy ? 'Saving...' : isWorking ? 'Clock out' : 'Clock in'}
      </button>
    </div>
  );
}

export default function HomeTab({ profile, data, onOpen, onPrint }) {
  const { documents, punches, leaveRequests, generalRequests, events } = data;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <ShiftCard profile={profile} data={data} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickAction
          icon={<CalendarCheck className="w-5 h-5" />}
          color="bg-sage-50 text-sage-700"
          title="Request leave"
          subtitle={`${profile.leave_annual ?? 0} annual days left`}
          onClick={() => onOpen('leave')}
        />
        <QuickAction
          icon={<HandCoins className="w-5 h-5" />}
          color="bg-sand-50 text-sand-700"
          title="Salary advance"
          subtitle="Advance, loan or equipment"
          onClick={() => onOpen('request')}
        />
        <QuickAction
          icon={<FileCheck2 className="w-5 h-5" />}
          color="bg-brand-50 text-brand-700"
          title="Request document"
          subtitle="Salary certificate, NOC, letters"
          onClick={() => onOpen('document')}
        />
      </div>

      <Card
        title="My official documents"
        icon={<FileText className="w-4 h-4 text-brand-600" />}
        right={
          <button onClick={() => onOpen('document')} className="text-xs text-brand-600 hover:text-brand-700 font-semibold cursor-pointer">
            + Request new
          </button>
        }
      >
        <div className="space-y-2 text-xs">
          {documents.length === 0 ? (
            <p className="text-center py-6 text-ink-400">No documents requested yet.</p>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="p-3.5 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-ink-800">{doc.doc_type}</p>
                  <span className="text-[10px] text-ink-400 block">
                    To: {doc.addressed_to} • Requested {formatDate(doc.created_at)}
                  </span>
                </div>
                {doc.status === 'Approved' ? (
                  <button
                    onClick={() => onPrint(doc)}
                    className="px-3.5 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print / PDF
                  </button>
                ) : (
                  <StatusBadge status={doc.status} label={doc.status === 'Pending' ? 'With HR' : doc.status} />
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Today's punches" icon={<Clock className="w-4 h-4 text-brand-600" />} right={<span className="text-[10px] font-mono text-ink-400">{punches.length} logged</span>}>
          <div className="space-y-2 text-xs">
            {punches.length === 0 ? (
              <p className="text-center py-6 text-ink-400">No punches today.</p>
            ) : (
              punches.map((p) => (
                <div key={p.id} className="p-3 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-md font-bold text-[10px] ${p.punch_type === 'IN' ? 'bg-sage-100 text-sage-700' : 'bg-danger-100 text-danger-700'}`}>
                    Clock {p.punch_type}
                  </span>
                  <span className="font-mono text-ink-700 font-semibold">{new Date(p.punched_at).toLocaleTimeString()}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card title="My requests" icon={<CalendarCheck className="w-4 h-4 text-sage-600" />}>
          <div className="space-y-2 text-xs">
            {leaveRequests.length === 0 && generalRequests.length === 0 ? (
              <p className="text-center py-6 text-ink-400">No leave or advance requests yet.</p>
            ) : (
              <>
                {leaveRequests.slice(0, 5).map((l) => (
                  <div key={`l-${l.id}`} className="p-3 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink-800">
                        {l.type || 'Leave'}: {l.start_date} → {l.end_date}
                        {l.days ? ` (${l.days}d)` : ''}
                      </p>
                      <span className="text-[10px] text-ink-400 italic">{l.reason}</span>
                    </div>
                    <StatusBadge status={l.status} />
                  </div>
                ))}
                {generalRequests.slice(0, 5).map((g) => (
                  <div key={`g-${g.id}`} className="p-3 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink-800">
                        {g.category}: {formatMoney(g.amount)}
                      </p>
                      <span className="text-[10px] text-ink-400">{g.details}</span>
                    </div>
                    <StatusBadge status={g.status} />
                  </div>
                ))}
              </>
            )}
          </div>
        </Card>
      </div>

      {events.length > 0 && (
        <Card title="Upcoming company events" icon={<CalendarDays className="w-4 h-4 text-brand-600" />}>
          <div className="space-y-2 text-xs">
            {events.slice(0, 5).map((ev) => (
              <div key={ev.id} className="p-3 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-800">{ev.title || ev.name}</p>
                  {ev.description && <span className="text-[10px] text-ink-400">{ev.description}</span>}
                </div>
                <span className="font-mono text-ink-500">{ev.event_date}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

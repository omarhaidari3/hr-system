import { useEffect, useState } from 'react';
import { CalendarCheck, CalendarDays, ChevronRight, Clock, FileCheck2, FileText, HandCoins, Printer, Wallet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatMoney, hasReceipt } from '../lib/config';
import { formatDate, formatDuration, formatTime, getLocalDateString } from '../lib/dates';
import { useToast } from '../components/toastContext';
import { Card, StatusBadge } from '../components/ui';
import { buttonClass } from '../components/styles';
import { periodLabel } from '../lib/workCalendar';
import { t } from '../i18n';

function QuickAction({ icon, color, title, subtitle, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group card p-5 flex items-center justify-between text-start transition-colors hover:bg-white hover:border-ink-400 cursor-pointer"
    >
      <div className="flex items-center gap-3.5">
        <div className={`p-2.5 rounded-md border border-current/20 ${color}`}>{icon}</div>
        <div>
          <h3 className="font-display font-semibold text-base text-ink-900">{title}</h3>
          <p className="text-xs text-ink-500">{subtitle}</p>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-ink-300 group-hover:text-brand-600 transition-colors" />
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
      showToast(isWorking ? t("Clocked out. Shift ended.") : t("Clocked in. Have a good shift!"));
      data.reload().punches();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`card ruled relative overflow-hidden p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-s-4 ${isWorking ? '!border-s-sage-600' : '!border-s-ink-300'}`}>
      <div className="space-y-2 text-center sm:text-start">
        <div className="flex items-center gap-2 justify-center sm:justify-start">
          <span className={`stamp ${isWorking ? 'bg-sage-50 text-sage-800 border-sage-500' : 'bg-cream-100 text-ink-600 border-ink-300'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isWorking ? 'bg-sage-600' : 'bg-ink-300'}`} />
            {isWorking ? t("On shift") : t("Off duty")}
          </span>
        </div>
        <h2 className="font-mono text-5xl sm:text-6xl font-medium text-ink-900 tabular-nums tracking-tight">{duration}</h2>
        <p className="text-xs text-ink-500">
          {isWorking
            ? t("Shift started at {v0}", { v0: formatTime(attendanceToday.clock_in) })
            : attendanceToday?.clock_out
              ? t("Clocked out at {v0}", { v0: formatTime(attendanceToday.clock_out) })
              : t("Not clocked in today.")}
        </p>
      </div>
      <button
        disabled={busy}
        onClick={handleClock}
        className={`${isWorking ? buttonClass.primary : buttonClass.success} !px-9 !py-4 text-sm`}
      >
        <Clock className="w-5 h-5" />
        {busy ? t("Saving...") : isWorking ? t("Clock out") : t("Clock in")}
      </button>
    </div>
  );
}

export default function HomeTab({ profile, data, onOpen, onPrint, onPayslip, onReceipt }) {
  const { documents, punches, leaveRequests, generalRequests, events, payslips = [] } = data;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <ShiftCard profile={profile} data={data} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <QuickAction
          icon={<CalendarCheck className="w-5 h-5" />}
          color="bg-sage-50 text-sage-700"
          title={t("Request leave")}
          subtitle={t("{v0} annual days left", { v0: profile.leave_annual ?? 0 })}
          onClick={() => onOpen('leave')}
        />
        <QuickAction
          icon={<HandCoins className="w-5 h-5" />}
          color="bg-sand-50 text-sand-700"
          title={t("Salary advance")}
          subtitle={t("Advance, loan or equipment")}
          onClick={() => onOpen('request')}
        />
        <QuickAction
          icon={<FileCheck2 className="w-5 h-5" />}
          color="bg-brand-50 text-brand-700"
          title={t("Request document")}
          subtitle={t("Salary certificate, NOC, letters")}
          onClick={() => onOpen('document')}
        />
      </div>

      <Card
        title={t("My official documents")}
        icon={<FileText className="w-4 h-4 text-brand-600" />}
        right={
          <button onClick={() => onOpen('document')} className="text-xs text-brand-600 hover:text-brand-700 font-semibold cursor-pointer">
            {t("+ Request new")}
          </button>
        }
      >
        <div className="space-y-2 text-xs">
          {documents.length === 0 ? (
            <p className="text-center py-6 text-ink-400">{t("No documents requested yet.")}</p>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="p-3.5 bg-cream-50 border border-ink-200 rounded-md flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-ink-800">{t(doc.doc_type)}</p>
                  <span className="text-[10px] text-ink-400 block">
                    {t("To:")}{' '}{doc.addressed_to}{' '}{t("• Requested")}{' '}{formatDate(doc.created_at)}
                  </span>
                </div>
                {doc.status === 'Approved' ? (
                  <button
                    onClick={() => onPrint(doc)}
                    className={`${buttonClass.primary} !px-3.5 !py-1.5 shrink-0`}
                  >
                    <Printer className="w-3.5 h-3.5" />{' '}{t("Print / PDF")}
                  </button>
                ) : (
                  <StatusBadge status={doc.status} label={doc.status === 'Pending' ? t("With HR") : doc.status} />
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      {payslips.length > 0 && (
        <Card title={t("My payslips")} icon={<Wallet className="w-4 h-4 text-brand-600" />} right={<span className="text-[10px] font-mono text-ink-500">{payslips.length}{' '}{t("issued")}</span>}>
          <ul className="divide-y divide-ink-200 text-xs">
            {payslips.map((slip) => (
              <li key={slip.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <span className="block font-semibold text-ink-900">{periodLabel(slip.period)}</span>
                  <span className="block text-[11px] text-ink-500">
                    {t("Net pay")}{' '}<span className="font-mono text-ink-800">{formatMoney(slip.net)}</span>
                    {Number(slip.deductions) > 0 && <>{' '}{t("· deductions")}{' '}{formatMoney(slip.deductions)}</>}
                  </span>
                </span>
                <button onClick={() => onPayslip(slip)} className={`${buttonClass.secondary} !py-1.5 text-xs shrink-0`}>
                  <Printer className="w-3.5 h-3.5" />{' '}{t("View")}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={t("Today's punches")} icon={<Clock className="w-4 h-4 text-brand-600" />} right={<span className="text-[10px] font-mono text-ink-400">{punches.length}{' '}{t("logged")}</span>}>
          <div className="space-y-2 text-xs">
            {punches.length === 0 ? (
              <p className="text-center py-6 text-ink-400">{t("No punches today.")}</p>
            ) : (
              punches.map((p) => (
                <div key={p.id} className="p-3 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-md font-bold text-[10px] ${p.punch_type === 'IN' ? 'bg-sage-100 text-sage-700' : 'bg-danger-100 text-danger-700'}`}>
                    {t("Clock")}{' '}{p.punch_type}
                  </span>
                  <span className="font-mono text-ink-700 font-semibold">{new Date(p.punched_at).toLocaleTimeString()}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card title={t("My requests")} icon={<CalendarCheck className="w-4 h-4 text-sage-600" />}>
          <div className="space-y-2 text-xs">
            {leaveRequests.length === 0 && generalRequests.length === 0 ? (
              <p className="text-center py-6 text-ink-400">{t("No leave or advance requests yet.")}</p>
            ) : (
              <>
                {leaveRequests.slice(0, 5).map((l) => (
                  <div key={`l-${l.id}`} className="p-3 bg-cream-50 border border-cream-300 rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink-800">
                        {t(l.type || 'Leave')}: {l.start_date} → {l.end_date}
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
                        {t(g.category)}: {formatMoney(g.amount)}
                      </p>
                      <span className="text-[10px] text-ink-400">{g.details}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {hasReceipt(g) && (
                        <button onClick={() => onReceipt(g)} className={`${buttonClass.secondary} !py-1 !px-2 text-[11px]`}>
                          <Printer className="w-3 h-3" /> {t("Receipt")}
                        </button>
                      )}
                      <StatusBadge status={g.status} />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </Card>
      </div>

      {events.length > 0 && (
        <Card title={t("Upcoming company events")} icon={<CalendarDays className="w-4 h-4 text-brand-600" />}>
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

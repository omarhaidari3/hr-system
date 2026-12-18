import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  House,
  Clock,
  Inbox,
  Languages,
  KeyRound,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PenLine,
  Phone,
  CalendarClock,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Sparkles,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  Building2
} from 'lucide-react';
import { COMPANY, EXPIRY_DOCS, can, roleLabel } from '../lib/config';
import { daysUntil, formatDate } from '../lib/dates';
import NotificationsPanel from '../components/NotificationsPanel';
import LanguageSwitch from '../i18n/LanguageSwitch';
import { useIsPhone } from '../mobile/useIsPhone';
import { MeHeader, Sheet, SheetItem, TopBar, TopIcon } from '../mobile/parts';
import ManagerFeed from '../mobile/ManagerFeed';
import { waitingFor } from '../mobile/waiting';
import SubTabs from '../components/SubTabs';
import { Avatar } from '../components/ui';
import PhoneTabBar from '../components/PhoneTabBar';
import { WaslMark } from '../components/WaslLogo';
import { useSpotlight } from '../lib/motion';
import { buttonClass } from '../components/styles';
import { useManagementData } from './useManagementData';
import EmployeeFormModal from './EmployeeFormModal';
import QuickSearch from './QuickSearch';
import ProfileModal from '../components/ProfileModal';
import ChangePasswordModal from '../components/ChangePasswordModal';
import BrandSetup from './BrandSetup';
import { needsBrandSetup } from '../lib/logo';
const CalendarTab = lazy(() => import('./tabs/CalendarTab'));
import DashboardTab from './tabs/DashboardTab';
const DirectoryTab = lazy(() => import('./tabs/DirectoryTab'));
const DocumentsTab = lazy(() => import('./tabs/DocumentsTab'));
const ChatTab = lazy(() => import('./tabs/ChatTab'));
import AttendanceTab from './tabs/AttendanceTab';
import LeavesTab from './tabs/LeavesTab';
import RequestsTab from './tabs/RequestsTab';
const ReportsTab = lazy(() => import('./tabs/ReportsTab'));
const PayrollTab = lazy(() => import('./tabs/PayrollTab'));
const AskDataTab = lazy(() => import('./tabs/AskDataTab'));
import { useAiEnabled } from '../ai/useAiEnabled';
const CallsTab = lazy(() => import('../calls/CallsTab'));
const MeetingsTab = lazy(() => import('../calls/MeetingsTab'));
import { useCalls } from '../calls/callContext';
const WriterTab = lazy(() => import('./tabs/WriterTab'));
const CompanyTab = lazy(() => import('./tabs/CompanyTab'));
import { t, LOCALE, LANGUAGES, lang, setLanguage } from '../i18n';

// Expiring documents and birthdays, shown in the bell.
function useAlerts(employees) {
  return useMemo(() => {
    const alerts = [];
    const today = new Date();
    const monthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    employees.filter((emp) => emp.is_activated !== false).forEach((emp) => {
      EXPIRY_DOCS.map(([field, label]) => [label, emp[field]]).forEach(([label, date]) => {
        const days = daysUntil(date);
        if (days !== null && days <= 30) {
          alerts.push({
            id: `${label}-${emp.id}-${date}`,
            employee: emp,
            tone: 'warning',
            sort: days,
            title: `${emp.name}: ${t(label)} ${days < 0 ? t("has expired") : t("expires soon")}`,
            message: days < 0 ? t("Expired on {v0}. Renew it and update the record.", { v0: formatDate(date) }) : t("Expires on {v0}.", { v0: formatDate(date) }),
            time: days < 0 ? t("{v0} d overdue", { v0: -days }) : days === 0 ? 'today' : `in ${days} d`
          });
        }
      });
      [
        [t("Contract"), emp.contract_end, 60, 'ends'],
        [t("Probation"), emp.probation_end, 14, 'ends']
      ].forEach(([label, date, window, verb]) => {
        const days = daysUntil(date);
        if (days !== null && days >= -7 && days <= window) {
          alerts.push({
            id: `${label}-${emp.id}-${date}`,
            employee: emp,
            tone: 'warning',
            sort: days,
            title: `${emp.name}: ${t(label)} ${days < 0 ? t('ended') : t(`${verb} soon`)}`,
            message: label === t('Contract') ? t("On {v0}. Renew it or plan the handover.", { v0: formatDate(date) }) : t("On {v0}. Confirm them or extend probation.", { v0: formatDate(date) }),
            time: days < 0 ? t("{v0} d ago", { v0: -days }) : days === 0 ? 'today' : `in ${days} d`
          });
        }
      });
      if (emp.birth_date && emp.birth_date.slice(5, 10) === monthDay) {
        alerts.push({ id: `bday-${emp.id}-${today.getFullYear()}`, employee: emp, tone: 'birthday', sort: -1000, title: t("{v0}'s birthday", { v0: emp.name }), message: t("It is their birthday today."), time: 'today' });
      }
    });
    return alerts.sort((x, y) => x.sort - y.sort);
  }, [employees]);
}

const SEEN_KEY = 'hr-alerts-seen';
const readSeen = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'));
  } catch {
    return new Set();
  }
};

// The bell in the top bar. Remembers what you have already seen on this device.
function AlertsBell({ alerts, onPerson, variant }) {
  const [seen, setSeen] = useState(readSeen);
  const items = alerts.map((a) => ({ ...a, unread: !seen.has(a.id), onClick: () => onPerson(a.employee) }));

  const markSeen = () => {
    const next = new Set(alerts.map((a) => a.id));
    localStorage.setItem(SEEN_KEY, JSON.stringify([...next]));
    setSeen(next);
  };

  return (
    <NotificationsPanel
      variant={variant}
      title={t("Alerts")}
      items={items}
      onOpen={markSeen}
      emptyText={t("Nothing needs your attention.")}
      footer={alerts.length ? t("Visas and passports (30 days), contracts (60 days), probation (14 days) and birthdays. Click one to open the person.") : null}
    />
  );
}

// Management view: owners, CEO, HR admins and managers.
export default function ManagementWorkspace({ profile, role, onSignOut, onSwitchToEmployeeView }) {
  const data = useManagementData();
  useSpotlight();
  const alerts = useAlerts(data.employees);
  const [tab, setTab] = useState('dashboard');
  const [sheet, setSheet] = useState(null); // phones: 'plus' or 'me'
  const isPhone = useIsPhone();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('hr-sidebar-collapsed') === '1');
  const [editing, setEditing] = useState(null); // null = closed, {} = new employee, row = edit
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [changingPassword, setChangingPassword] = useState(false);
  const [brandSetup, setBrandSetup] = useState(() => needsBrandSetup(role));

  // Ctrl+K (or Cmd+K) opens quick search from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleCollapsed = () => {
    localStorage.setItem('hr-sidebar-collapsed', collapsed ? '0' : '1');
    setCollapsed(!collapsed);
  };

  const aiOn = useAiEnabled();
  const { missed, pendingInvites } = useCalls();

  const waitingTotal = waitingFor(data, role).length;

  // Pages with tabs inside them. Old page names (leaves, chat, reports...) still work:
  // they open their parent page on that tab.
  const SUBS = {
    inbox: [
      { id: 'waiting', label: t("Waiting"), show: true, badge: waitingTotal },
      { id: 'leaves', label: t("Leave"), show: can(role, 'approveLeave') },
      { id: 'requests', label: t("Advances & loans"), show: can(role, 'approveRequests') },
      { id: 'documents', label: t("Letters"), show: can(role, 'certifyDocuments') }
    ],
    pay: [
      { id: 'payroll', label: t("Payroll"), show: can(role, 'viewSalaries') },
      { id: 'reports', label: t("Reports"), show: can(role, 'viewReports') }
    ],
    messages: [
      { id: 'chat', label: t("Chat"), show: can(role, 'chat') },
      { id: 'calls', label: t("Calls"), show: true, badge: missed },
      { id: 'meetings', label: t("Meetings"), show: true, badge: pendingInvites }
    ]
  };
  const subsOf = (id) => (SUBS[id] || []).filter((s) => s.show);

  const NAV = [
    { section: '', id: 'dashboard', label: t("Home"), icon: House, show: true },
    { section: '', id: 'inbox', label: t("Requests"), icon: Inbox, show: subsOf('inbox').length > 1, badge: waitingTotal },
    { section: '', id: 'employees', label: t("Team"), icon: Users, show: true, count: data.employees.length },
    { section: '', id: 'attendance', label: t("Attendance"), icon: Clock, show: true },
    { section: '', id: 'calendar', label: t("Calendar"), icon: CalendarDays, show: true },
    { section: '', id: 'pay', label: subsOf('pay').length > 1 ? t("Payroll & reports") : subsOf('pay')[0]?.label, icon: Wallet, show: subsOf('pay').length > 0 },
    { section: '', id: 'messages', label: t("Messages"), icon: MessageSquare, show: true, badge: missed + pendingInvites },
    { section: t("AI tools"), id: 'ask', label: t("Ask your data"), icon: Sparkles, show: aiOn && can(role, 'viewSalaries') },
    { section: t("AI tools"), id: 'writer', label: t("Writing helper"), icon: PenLine, show: aiOn },
    { section: t("Settings"), id: 'company', label: t("Company & branding"), icon: Building2, show: can(role, 'manageEmployees') }
  ].filter((item) => item.show);

  const sections = [...new Set(NAV.map((n) => n.section))];
  const parentOf = (id) => Object.keys(SUBS).find((page) => SUBS[page].some((s) => s.id === id));
  const current = NAV.find((n) => n.id === (parentOf(tab) || tab)) || NAV[0];
  const subs = subsOf(current.id);
  const sub = subs.find((s) => s.id === tab)?.id || subs[0]?.id;

  // Phones: icons along the bottom like social apps. Home, every request in one
  // feed, "+" to add something, the team, and your own photo for everything else.
  const has = (id) => NAV.some((n) => n.id === id) || Object.values(SUBS).flat().some((s) => s.id === id && s.show);
  const phoneTabs = [
    { id: 'dashboard', label: t("Home"), icon: House },
    { id: 'inbox', label: t("Requests"), icon: Inbox, badge: waitingTotal },
    { id: 'plus', label: t("Add"), kind: 'plus' },
    { id: 'employees', label: t("Team"), icon: Users },
    { id: 'me', label: t("Me"), kind: 'me', profile }
  ];
  const go = (id) => {
    setSheet(null);
    setTab(id);
  };
  const messages = has('chat') ? { id: 'chat', icon: MessageSquare, badge: 0 } : { id: 'calls', icon: Phone, badge: missed };
  // Pages reached from the "Me" panel: everything not already in the bottom bar.
  const morePages = NAV.filter((n) => !['dashboard', 'employees', 'inbox'].includes(n.id));
  const otherLang = LANGUAGES.find((l) => l.code !== lang);

  const today = new Date().toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const tabProps = { data, role, profile, onEdit: setEditing, goTo: setTab, onPerson: setViewing };
  // Collapsed (icons only) applies on desktop; the phone menu always shows labels.
  const mini = collapsed;
  const hideWhenMini = mini ? 'md:hidden' : '';

  return (
    <div className="flex h-dvh w-full font-sans text-ink-800 antialiased overflow-hidden">
      <aside
        className={`hidden md:flex w-72 ${mini ? 'md:w-20' : ''} flex-col text-cream-100 bg-brand-800 texture-linen brand-panel transition-all duration-200`}
      >
        <div className={`h-20 flex items-center justify-between border-b border-white/10 ${mini ? 'md:px-0 md:justify-center' : ''} px-6`}>
          <div className="flex items-center gap-3">
            {COMPANY.logo_url ? (
              <div className="h-10 w-10 shrink-0 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden">
                <img src={COMPANY.logo_url} alt="" className="max-h-full max-w-full object-contain" />
              </div>
            ) : (
              <WaslMark variant="light" interactive className="h-10 w-10 shrink-0" />
            )}
            <div className={`leading-tight ${hideWhenMini}`}>
              <span className="font-display text-[15px] font-semibold text-cream-50 block">{COMPANY.name}</span>
              <span className="text-[11px] text-white/60">{t("Staff office")}</span>
            </div>
          </div>
        </div>

        {mini ? (
          <div className="hidden md:flex flex-col items-center gap-2 py-4">
            <span title={`${profile.name} · ${roleLabel(role)}`}>
              <Avatar url={profile.avatar} name={profile.name} className="h-10 w-10 rounded-xl text-xs" />
            </span>
            <button onClick={() => setChangingPassword(true)} title={t("Change password")} aria-label={t("Change password")} className="p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
              <KeyRound className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-3.5 mx-4 my-4 rounded-md border border-white/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar url={profile.avatar} name={profile.name} className="h-10 w-10 rounded-xl text-xs" />
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-cream-50 truncate">{profile.name}</h4>
                  <p className="text-[10px] text-white/60 truncate">{roleLabel(role)}</p>
                </div>
              </div>
              <div className="flex">
                <button onClick={() => setChangingPassword(true)} title={t("Change password")} aria-label={t("Change password")} className="p-1.5 text-cream-200/70 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer">
                  <KeyRound className="w-4 h-4" />
                </button>
                <button onClick={onSignOut} title={t("Sign out")} aria-label={t("Sign out")} className="p-1.5 text-cream-200/70 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
            <button
              onClick={onSwitchToEmployeeView}
              className="w-full px-2.5 py-2 rounded-md bg-white/10 text-white border border-white/20 hover:bg-white/20 font-semibold text-[11px] cursor-pointer transition-colors"
            >
              {t("My employee view · clock in, leave →")}
            </button>
          </div>
        )}

        <nav className={`flex-1 overflow-y-auto py-1 space-y-5 text-xs font-medium ${mini ? 'md:px-3' : ''} px-4`}>
          {sections.map((section) => (
            <div key={section} className="space-y-1">
              {section && <span className={`px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-white/45 block ${hideWhenMini}`}>{section}</span>}
              {section && mini && <span className="hidden md:block mx-3 mb-2 border-t border-white/10" />}
              {NAV.filter((n) => n.section === section).map(({ id, label, icon: Icon, count, badge }) => (
                <button
                  key={id}
                  title={mini ? label : undefined}
                  onClick={() => setTab(id)}
                  className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-md transition-colors cursor-pointer ${mini ? 'md:justify-center md:px-0' : ''} ${
                    tab === id ? 'bg-cream-50 text-brand-800 font-semibold' : 'text-cream-200/85 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {tab === id && <span className={`absolute top-2 bottom-2 w-1 rounded-e-full bg-white ${mini ? '-start-3' : '-start-4'}`} />}
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${tab === id ? 'text-brand-600' : 'text-white/60'}`} /> <span className={hideWhenMini}>{label}</span>
                  </span>
                  {badge > 0 ? (
                    mini ? (
                      <span className="hidden md:block absolute top-1.5 end-2.5 h-2 w-2 rounded-full bg-white ring-2 ring-brand-900" />
                    ) : (
                      <span className="text-[10px] min-w-5 text-center bg-white/15 text-white px-1.5 py-0.5 rounded-full font-medium">{badge}</span>
                    )
                  ) : count !== undefined && !mini ? (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full tabular-nums ${tab === id ? 'bg-brand-50 text-brand-700' : 'bg-white/10 text-cream-200'}`}>{count}</span>
                  ) : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className={`py-3 border-t border-white/10 text-xs flex items-center gap-1 ${mini ? 'md:flex-col md:px-0' : ''} px-4`}>
          <span className={`text-[11px] text-cream-200/80 flex items-center gap-2 me-auto ps-1 ${hideWhenMini}`}>
            <span className="relative flex h-2 w-2">
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-sage-400" />
            </span>
            {t("Live updates on")}
          </span>
          {mini && (
            <button onClick={onSwitchToEmployeeView} title={t("My employee view")} aria-label={t("My employee view")} className="hidden md:block p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
              <UserRound className="w-4 h-4" />
            </button>
          )}
          <button onClick={data.refresh} title={t("Reload everything")} aria-label={t("Reload")} className="p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${data.loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={toggleCollapsed}
            title={collapsed ? t("Expand menu") : t("Collapse menu")}
            aria-label={collapsed ? t("Expand menu") : t("Collapse menu")}
            className="hidden md:block p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          {mini && (
            <button onClick={onSignOut} title={t("Sign out")} aria-label={t("Sign out")} className="hidden md:block p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        <TopBar title={current.id === 'dashboard' ? COMPANY.name : current.label}>
          <TopIcon icon={Search} label={t("Search")} onClick={() => setSearchOpen(true)} />
          <AlertsBell alerts={alerts} onPerson={setViewing} variant="plain" />
          <TopIcon icon={messages.icon} label={t("Messages")} badge={messages.badge} onClick={() => go(messages.id)} />
        </TopBar>

        <header className="max-md:hidden h-20 bg-cream-100 border-b border-ink-200 px-4 sm:px-8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] text-ink-500 truncate">{today}</p>
              <h1 className="font-display text-lg sm:text-2xl font-semibold text-ink-900 truncate leading-tight">
                <span className="hand-underline">{current.label}</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 p-2.5 xl:ps-3 xl:pe-2 xl:w-64 rounded-md bg-white border border-ink-300 text-ink-500 hover:border-ink-400 transition-colors cursor-pointer text-xs"
              aria-label={t("Search")}
            >
              <Search className="w-4 h-4" />
              <span className="hidden xl:inline flex-1 text-start">{t("Search people or pages...")}</span>
              <kbd className="hidden xl:inline text-[10px] font-mono border border-ink-300 border-b-2 rounded px-1.5 py-0.5 bg-cream-50">{t("Ctrl K")}</kbd>
            </button>
            <LanguageSwitch className="hidden sm:inline-flex" />
            <AlertsBell alerts={alerts} onPerson={setViewing} />
            {can(role, 'manageEmployees') && (
              <button onClick={() => setEditing({})} className={`${buttonClass.primary} text-xs py-2.5 whitespace-nowrap`}>
                <UserPlus className="w-4 h-4" /> <span className="hidden sm:inline">{t("Add member")}</span>
              </button>
            )}
          </div>
        </header>

        <main key={current.id} className="page-in flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {current.id === 'dashboard' &&
            (isPhone ? (
              <ManagerFeed {...tabProps} withTeam>
                <DashboardTab {...tabProps} compact />
              </ManagerFeed>
            ) : (
              <DashboardTab {...tabProps} />
            ))}
          {subs.length > 1 && <SubTabs items={subs} value={sub} onChange={setTab} />}
          <Suspense fallback={<div className="py-16 text-center text-sm text-ink-400">{t("Loading...")}</div>}>
            <div key={sub || current.id} className="page-in space-y-6">
              {sub === 'waiting' && <ManagerFeed {...tabProps} />}
              {sub === 'leaves' && <LeavesTab {...tabProps} />}
              {sub === 'requests' && <RequestsTab {...tabProps} />}
              {sub === 'documents' && <DocumentsTab {...tabProps} />}
              {sub === 'payroll' && <PayrollTab {...tabProps} />}
              {sub === 'reports' && <ReportsTab {...tabProps} />}
              {sub === 'chat' && <ChatTab {...tabProps} />}
              {sub === 'calls' && <CallsTab />}
              {sub === 'meetings' && <MeetingsTab />}
              {current.id === 'calendar' && <CalendarTab {...tabProps} />}
              {current.id === 'employees' && <DirectoryTab {...tabProps} />}
              {current.id === 'attendance' && <AttendanceTab {...tabProps} />}
              {current.id === 'ask' && <AskDataTab {...tabProps} />}
              {current.id === 'writer' && <WriterTab {...tabProps} />}
              {current.id === 'company' && <CompanyTab />}
            </div>
          </Suspense>
        </main>

        <PhoneTabBar items={phoneTabs} active={sheet || current.id} onSelect={(id) => (id === 'plus' || id === 'me' ? setSheet(id) : go(id))} />
      </div>

      {editing && (
        <EmployeeFormModal
          employees={data.employees}
          employee={editing.id ? editing : null}
          currentRole={role}
          currentEmployeeId={profile.id}
          onClose={() => setEditing(null)}
          onSaved={() => data.reload('employees')}
        />
      )}
      {searchOpen && <QuickSearch pages={NAV} employees={data.employees} onPage={setTab} onPerson={setViewing} onClose={() => setSearchOpen(false)} />}
      {viewing && (
        <ProfileModal
          employee={viewing}
          showSalary={can(role, 'viewSalaries')}
          onClose={() => setViewing(null)}
          actions={
            can(role, 'manageEmployees') && (
              <button
                onClick={() => {
                  setEditing(viewing);
                  setViewing(null);
                }}
                className={`${buttonClass.secondary} !py-1.5 text-xs`}
              >
                {t("Edit")}
              </button>
            )
          }
        />
      )}
      {sheet === 'plus' && (
        <Sheet title={t("Add")} onClose={() => setSheet(null)}>
          {can(role, 'manageEmployees') && (
            <SheetItem icon={UserPlus} label={t("Add member")} hint={t("Send an invite to a new employee")} onClick={() => { setSheet(null); setEditing({}); }} />
          )}
          <SheetItem icon={CalendarDays} label={t("Add to the calendar")} hint={t("A holiday, event or deadline")} onClick={() => go('calendar')} />
          <SheetItem icon={CalendarClock} label={t("Schedule a meeting")} hint={t("Video meeting with your team")} onClick={() => go('meetings')} />
          {has('writer') && <SheetItem icon={PenLine} label={t("Write a letter")} hint={t("Writing helper")} onClick={() => go('writer')} />}
          {has('payroll') && <SheetItem icon={Wallet} label={t("Run payroll")} hint={t("Payslips for this month")} onClick={() => go('payroll')} />}
        </Sheet>
      )}
      {sheet === 'me' && (
        <Sheet onClose={() => setSheet(null)}>
          <MeHeader profile={profile} role={roleLabel(role)} />
          <div className="grid grid-cols-3 gap-2 py-3">
            {morePages.map(({ id, label, icon: Icon, badge }) => (
              <button key={id} onClick={() => go(id)} className="relative flex flex-col items-center gap-2 rounded-2xl bg-white border border-ink-100 px-2 py-3.5 active:scale-95 transition-transform cursor-pointer">
                <Icon className="w-[22px] h-[22px] text-brand-700" strokeWidth={1.8} />
                <span className="text-[11.5px] leading-tight text-center text-ink-800">{label}</span>
                {badge > 0 && <span className="absolute top-2 end-2 min-w-4 px-1 rounded-full bg-brand-600 text-white text-[9.5px] leading-4 text-center">{badge}</span>}
              </button>
            ))}
          </div>
          <div className="border-t border-ink-100 pt-1">
            <SheetItem icon={UserRound} label={t("My employee view")} hint={t("Clock in, ask for leave, payslips")} onClick={() => { setSheet(null); onSwitchToEmployeeView(); }} />
            <SheetItem icon={Languages} label={otherLang.label} onClick={() => setLanguage(otherLang.code)} />
            <SheetItem icon={KeyRound} label={t("Change password")} onClick={() => { setSheet(null); setChangingPassword(true); }} />
            <SheetItem icon={LogOut} label={t("Sign out")} danger onClick={onSignOut} />
          </div>
        </Sheet>
      )}
      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
      {brandSetup && <BrandSetup onClose={() => setBrandSetup(false)} />}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarDays,
  Clock,
  FileCheck2,
  HandCoins,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Shield,
  TrendingUp,
  UserPlus,
  UserRound,
  Users,
  X
} from 'lucide-react';
import { COMPANY, can, roleLabel } from '../lib/config';
import { daysUntil } from '../lib/dates';
import { Avatar } from '../components/ui';
import { buttonClass } from '../components/styles';
import { useManagementData } from './useManagementData';
import EmployeeFormModal from './EmployeeFormModal';
import QuickSearch from './QuickSearch';
import ProfileModal from '../components/ProfileModal';
import ChangePasswordModal from '../components/ChangePasswordModal';
import CalendarTab from './tabs/CalendarTab';
import DashboardTab from './tabs/DashboardTab';
import DirectoryTab from './tabs/DirectoryTab';
import DocumentsTab from './tabs/DocumentsTab';
import ChatTab from './tabs/ChatTab';
import AttendanceTab from './tabs/AttendanceTab';
import LeavesTab from './tabs/LeavesTab';
import RequestsTab from './tabs/RequestsTab';
import ReportsTab from './tabs/ReportsTab';

// Expiring documents and birthdays, shown in the bell.
function useAlerts(employees) {
  return useMemo(() => {
    const alerts = [];
    const today = new Date();
    const monthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    employees.forEach((emp) => {
      [
        ['Visa', emp.visa_expiry],
        ['Passport', emp.passport_expiry]
      ].forEach(([label, date]) => {
        const days = daysUntil(date);
        if (days !== null && days <= 30) {
          alerts.push({
            id: `${label}-${emp.id}`,
            title: `${label} ${days < 0 ? 'expired' : 'expiring'}: ${emp.name}`,
            message: days < 0 ? `Expired on ${date}.` : `Expires in ${days} day(s), on ${date}.`
          });
        }
      });
      if (emp.birth_date && emp.birth_date.slice(5, 10) === monthDay) {
        alerts.push({ id: `bday-${emp.id}`, title: '🎂 Birthday today', message: `Today is ${emp.name}'s birthday!` });
      }
    });
    return alerts;
  }, [employees]);
}

function AlertsBell({ alerts }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const unread = Math.max(0, alerts.length - seen);

  return (
    <div className="relative">
      <button
        aria-label={`Alerts${unread ? `, ${unread} new` : ''}`}
        onClick={() => {
          setOpen(!open);
          setSeen(alerts.length);
        }}
        className="relative p-2.5 rounded-xl bg-white border border-cream-300 shadow-sm hover:bg-cream-100 text-ink-600 transition cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-brand-600 ring-2 ring-cream-50 text-[10px] font-bold text-white flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 card !bg-white shadow-lift z-40 p-4 space-y-3">
          <div className="flex justify-between items-center border-b border-ink-100 pb-2">
            <h4 className="font-bold text-xs text-ink-900">Alerts</h4>
            <span className="text-[10px] text-ink-400">{alerts.length} active</span>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2">
            {alerts.length === 0 ? (
              <p className="text-[11px] text-ink-400 text-center py-4">Nothing needs attention.</p>
            ) : (
              alerts.map((a) => (
                <div key={a.id} className="p-2.5 bg-cream-50 border border-cream-300 rounded-xl text-xs space-y-0.5">
                  <p className="font-bold text-sand-700 text-[11px] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> {a.title}
                  </p>
                  <p className="text-ink-600 text-[11px]">{a.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Management view: owners, CEO, HR admins and managers.
export default function ManagementWorkspace({ profile, role, onSignOut, onSwitchToEmployeeView }) {
  const data = useManagementData();
  const alerts = useAlerts(data.employees);
  const [tab, setTab] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('hr-sidebar-collapsed') === '1');
  const [editing, setEditing] = useState(null); // null = closed, {} = new employee, row = edit
  const [searchOpen, setSearchOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [changingPassword, setChangingPassword] = useState(false);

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

  const pending = (rows) => rows.filter((r) => r.status === 'Pending').length;

  const NAV = [
    { section: 'General', id: 'dashboard', label: 'Dashboard', icon: TrendingUp, show: true },
    { section: 'General', id: 'calendar', label: 'Company calendar', icon: CalendarDays, show: true },
    { section: 'Workforce', id: 'employees', label: 'Team directory', icon: Users, show: true, count: data.employees.length },
    { section: 'Workforce', id: 'documents', label: 'Official documents', icon: FileCheck2, show: can(role, 'certifyDocuments'), badge: pending(data.officialDocs) },
    { section: 'Workforce', id: 'chat', label: 'Chat with staff', icon: MessageSquare, show: can(role, 'chat') },
    { section: 'Attendance & leave', id: 'attendance', label: 'Attendance today', icon: Clock, show: true, count: data.punchEvents.length },
    { section: 'Attendance & leave', id: 'leaves', label: 'Leave requests', icon: CalendarCheck, show: can(role, 'approveLeave'), badge: pending(data.leaveRequests) },
    { section: 'Finance', id: 'requests', label: 'Advances & loans', icon: HandCoins, show: can(role, 'approveRequests'), badge: pending(data.generalRequests) },
    { section: 'Finance', id: 'reports', label: 'Reports', icon: BarChart3, show: can(role, 'viewReports') }
  ].filter((item) => item.show);

  const sections = [...new Set(NAV.map((n) => n.section))];
  const current = NAV.find((n) => n.id === tab) || NAV[0];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const tabProps = { data, role, profile, onEdit: setEditing, goTo: setTab };
  // Collapsed (icons only) applies on desktop; the phone menu always shows labels.
  const mini = collapsed && !menuOpen;
  const hideWhenMini = mini ? 'md:hidden' : '';

  return (
    <div className="flex h-screen w-full font-sans text-ink-800 antialiased overflow-hidden">
      {menuOpen && <div className="fixed inset-0 z-30 bg-ink-950/40 backdrop-blur-[2px] md:hidden" onClick={() => setMenuOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 ${mini ? 'md:w-20' : ''} flex flex-col text-cream-100 bg-gradient-to-b from-brand-800 via-brand-900 to-brand-950 texture-linen shadow-xl md:shadow-none transition-all duration-200 md:static md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className={`h-20 flex items-center justify-between border-b border-white/10 ${mini ? 'md:px-0 md:justify-center' : ''} px-6`}>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-full bg-cream-100 ring-2 ring-sand-300/70 ring-offset-2 ring-offset-brand-900 flex items-center justify-center text-brand-700 shadow-md">
              <Shield className="w-5 h-5" />
            </div>
            <div className={`leading-tight ${hideWhenMini}`}>
              <span className="font-display text-lg font-semibold text-cream-50 block">HR Workspace</span>
              <span className="text-[10px] text-sand-300/80 font-semibold tracking-[0.14em] uppercase">{COMPANY.name}</span>
            </div>
          </div>
          <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="md:hidden p-1.5 text-cream-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {mini ? (
          <div className="hidden md:flex flex-col items-center gap-2 py-4">
            <span title={`${profile.name} · ${roleLabel(role)}`}>
              <Avatar url={profile.avatar} name={profile.name} className="h-10 w-10 rounded-xl text-xs" />
            </span>
            <button onClick={() => setChangingPassword(true)} title="Change password" aria-label="Change password" className="p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
              <KeyRound className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-3.5 mx-4 my-4 rounded-2xl bg-white/[0.06] ring-1 ring-inset ring-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar url={profile.avatar} name={profile.name} className="h-10 w-10 rounded-xl text-xs" />
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-cream-50 truncate">{profile.name}</h4>
                  <p className="text-[10px] text-sand-300/80 truncate">{roleLabel(role)}</p>
                </div>
              </div>
              <div className="flex">
                <button onClick={() => setChangingPassword(true)} title="Change password" aria-label="Change password" className="p-1.5 text-cream-200/70 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer">
                  <KeyRound className="w-4 h-4" />
                </button>
                <button onClick={onSignOut} title="Sign out" aria-label="Sign out" className="p-1.5 text-cream-200/70 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
            <button
              onClick={onSwitchToEmployeeView}
              className="w-full px-2.5 py-2 rounded-lg bg-sand-300 text-brand-900 hover:bg-sand-200 font-semibold text-[11px] cursor-pointer transition"
            >
              My employee view · clock in, leave →
            </button>
          </div>
        )}

        <nav className={`flex-1 overflow-y-auto py-1 space-y-5 text-xs font-medium ${mini ? 'md:px-3' : ''} px-4`}>
          {sections.map((section) => (
            <div key={section} className="space-y-1">
              <span className={`px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-sand-300/60 block ${hideWhenMini}`}>{section}</span>
              {mini && <span className="hidden md:block mx-3 mb-2 border-t border-white/10" />}
              {NAV.filter((n) => n.section === section).map(({ id, label, icon: Icon, count, badge }) => (
                <button
                  key={id}
                  title={mini ? label : undefined}
                  onClick={() => {
                    setTab(id);
                    setMenuOpen(false);
                  }}
                  className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition cursor-pointer ${mini ? 'md:justify-center md:px-0' : ''} ${
                    tab === id ? 'bg-cream-100 text-brand-800 font-semibold shadow-md shadow-black/20' : 'text-cream-200/85 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {tab === id && <span className={`absolute top-2 bottom-2 w-1 rounded-r-full bg-sand-300 ${mini ? '-left-3' : '-left-4'}`} />}
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${tab === id ? 'text-brand-600' : 'text-sand-300/80'}`} /> <span className={hideWhenMini}>{label}</span>
                  </span>
                  {badge > 0 ? (
                    mini ? (
                      <span className="hidden md:block absolute top-1.5 right-2.5 h-2 w-2 rounded-full bg-sand-300 ring-2 ring-brand-900" />
                    ) : (
                      <span className="text-[10px] min-w-5 text-center bg-sand-300 text-brand-900 px-1.5 py-0.5 rounded-full font-bold">{badge}</span>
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
          <span className={`text-[11px] text-cream-200/80 flex items-center gap-2 mr-auto pl-1 ${hideWhenMini}`}>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-sage-400 opacity-60 animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sage-400" />
            </span>
            Live updates on
          </span>
          {mini && (
            <button onClick={onSwitchToEmployeeView} title="My employee view" aria-label="My employee view" className="hidden md:block p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
              <UserRound className="w-4 h-4" />
            </button>
          )}
          <button onClick={data.refresh} title="Reload everything" aria-label="Reload" className="p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
            <RefreshCw className={`w-3.5 h-3.5 ${data.loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={toggleCollapsed}
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            className="hidden md:block p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          {mini && (
            <button onClick={onSignOut} title="Sign out" aria-label="Sign out" className="hidden md:block p-2 hover:bg-white/10 text-cream-200 rounded-lg cursor-pointer">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        <header className="h-20 bg-cream-50/80 backdrop-blur border-b border-cream-300 px-4 sm:px-8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="md:hidden p-2 text-ink-600">
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-ink-400 truncate">{today}</p>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink-900 truncate leading-tight">
                {current.id === 'dashboard' ? `${greeting}, ${profile.name.split(' ')[0]}` : current.label}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 p-2.5 lg:pl-3 lg:pr-2 lg:w-64 rounded-xl bg-white border border-cream-300 shadow-sm text-ink-400 hover:border-sand-300 transition cursor-pointer text-xs"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
              <span className="hidden lg:inline flex-1 text-left">Search people or pages...</span>
              <kbd className="hidden lg:inline text-[10px] border border-cream-300 rounded px-1.5 py-0.5 bg-cream-50">Ctrl K</kbd>
            </button>
            <AlertsBell alerts={alerts} />
            {can(role, 'manageEmployees') && (
              <button onClick={() => setEditing({})} className={`${buttonClass.primary} text-xs py-2.5`}>
                <UserPlus className="w-4 h-4" /> <span className="hidden sm:inline">Add member</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {current.id === 'dashboard' && <DashboardTab {...tabProps} />}
          {current.id === 'calendar' && <CalendarTab {...tabProps} />}
          {current.id === 'employees' && <DirectoryTab {...tabProps} />}
          {current.id === 'documents' && <DocumentsTab {...tabProps} />}
          {current.id === 'chat' && <ChatTab {...tabProps} />}
          {current.id === 'attendance' && <AttendanceTab {...tabProps} />}
          {current.id === 'leaves' && <LeavesTab {...tabProps} />}
          {current.id === 'requests' && <RequestsTab {...tabProps} />}
          {current.id === 'reports' && <ReportsTab {...tabProps} />}
        </main>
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
                Edit
              </button>
            )
          }
        />
      )}
      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
    </div>
  );
}

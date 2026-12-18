import { useState } from 'react';
import { ArrowLeftRight, CalendarCheck, CalendarClock, FileText, HandCoins, Home, House, Info, KeyRound, Languages, LogOut, MessageSquare, Phone, Printer, Sparkles, UserRound } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Avatar, Modal } from '../components/ui';
import ChatPanel from '../components/ChatPanel';
import OfficialLetter from '../components/OfficialLetter';
import ProfileModal from '../components/ProfileModal';
import ChangePasswordModal from '../components/ChangePasswordModal';
import HomeTab from './HomeTab';
import Payslip from '../components/Payslip';
import AdvanceReceipt from '../components/AdvanceReceipt';
import { periodLabel } from '../lib/workCalendar';
import NotificationsPanel from '../components/NotificationsPanel';
import { timeAgo } from '../lib/dates';
import { DocumentRequestModal, GeneralRequestModal, LeaveRequestModal } from './RequestModals';
import { useEmployeeData } from './useEmployeeData';
import AiChat from '../ai/AiChat';
import { useAiEnabled } from '../ai/useAiEnabled';
import CallsTab from '../calls/CallsTab';
import MeetingsTab from '../calls/MeetingsTab';
import { useCalls } from '../calls/callContext';
import { COMPANY } from '../lib/config';
import { t, LANGUAGES, lang, setLanguage } from '../i18n';
import LanguageSwitch from '../i18n/LanguageSwitch';
import PhoneTabBar from '../components/PhoneTabBar';
import { MeHeader, Sheet, SheetItem, TeamRow, TopBar, TopIcon } from '../mobile/parts';

function NotificationBell({ notifications, onOpen, variant = 'dark' }) {
  const items = notifications.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    tone: 'info',
    unread: !n.is_read,
    time: timeAgo(n.created_at)
  }));
  return (
    <NotificationsPanel
      variant={variant}
      items={items}
      onOpen={() => items.some((i) => i.unread) && onOpen()}
      emptyText={t("No notifications yet. Replies from HR will show up here.")}
    />
  );
}

const TABS = [
  { id: 'home', label: t("My workspace"), icon: Home },
  { id: 'assistant', label: t("Ask AI"), icon: Sparkles },
  { id: 'chat', label: t("Chat with HR"), icon: MessageSquare },
  { id: 'calls', label: t("Calls"), icon: Phone },
  { id: 'meetings', label: t("Meetings"), icon: CalendarClock }
];

const STAFF_SUGGESTIONS = [
  t("How many annual leave days do I have left?"),
  t("If I take leave from next Thursday to Monday, how many days will it use?"),
  t("Explain my last payslip."),
  t("When does my visa expire?"),
  'كم يوم إجازة سنوية متبقية لي؟'
];

// The employee self-service view: what every employee sees after signing in.
export default function EmployeeWorkspace({ profile, onSignOut, onSwitchToManagement }) {
  const data = useEmployeeData(profile.id);
  const [tab, setTab] = useState('home');
  const aiOn = useAiEnabled();
  const { missed, pendingInvites, directory, online, me } = useCalls();
  const [sheet, setSheet] = useState(null); // phones: 'plus' or 'me'
  const badges = { calls: missed, meetings: pendingInvites };
  const tabs = TABS.filter((tab) => tab.id !== 'assistant' || aiOn);
  const [modal, setModal] = useState(null); // 'leave' | 'request' | 'document' | 'profile'
  const [printingDoc, setPrintingDoc] = useState(null);
  const [payslip, setPayslip] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("Good morning") : hour < 18 ? t("Good afternoon") : t("Good evening");
  const isWorking = Boolean(data.attendanceToday?.clock_in && !data.attendanceToday?.clock_out);
  const closeModal = () => setModal(null);

  // Phones: icons along the bottom like social apps. "+" asks HR for something,
  // your own photo opens everything else.
  const phoneTabs = [
    { id: 'home', label: t("Home"), icon: House },
    { id: 'chat', label: t("Chat with HR"), icon: MessageSquare },
    { id: 'plus', label: t("New request"), kind: 'plus' },
    { id: 'calls', label: t("Calls"), icon: Phone, badge: missed },
    { id: 'me', label: t("Me"), kind: 'me', profile }
  ];
  const go = (id) => {
    setSheet(null);
    setTab(id);
  };
  const ask = (what) => {
    setSheet(null);
    setModal(what);
  };
  // Colleagues across the top: a coloured ring means they have the app open now.
  const colleagues = (directory || []).filter((p) => p.id !== me).map((p) => ({ ...p, lit: online?.has(p.id) }));
  const onlineCount = colleagues.filter((p) => p.lit).length;
  const otherLang = LANGUAGES.find((l) => l.code !== lang);

  const markNotificationsRead = async () => {
    data.setNotifications((list) => list.map((n) => ({ ...n, is_read: true })));
    await supabase.from('employee_notifications').update({ is_read: true }).eq('employee_id', profile.id).eq('is_read', false);
  };

  return (
    <div className="flex h-dvh w-full font-sans text-ink-800 antialiased overflow-hidden">
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <TopBar title={COMPANY.name}>
          <NotificationBell notifications={data.notifications} onOpen={markNotificationsRead} variant="plain" />
          <TopIcon icon={MessageSquare} label={t("Chat with HR")} onClick={() => go('chat')} />
        </TopBar>

        <header className="max-md:hidden relative shrink-0 px-4 sm:px-10 text-cream-50 bg-brand-800 texture-linen brand-panel">
          <div className="max-w-5xl mx-auto pt-5 pb-5 md:pb-14 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <Avatar url={profile.avatar} name={profile.name} className="h-12 w-12 rounded-full ring-2 ring-white/30" />
              <div className="min-w-0">
                <p className="text-[11px] text-white/70 truncate">{greeting} · {COMPANY.name}</p>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-xl sm:text-2xl font-semibold truncate">{profile.name}</h1>
                  <span
                    title={isWorking ? t("On shift") : t("Off duty")}
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ring-2 ${isWorking ? 'bg-sage-400 ring-sage-400/30' : 'bg-cream-300/60 ring-white/10'}`}
                  />
                </div>
                <p className="text-xs text-cream-200/80 truncate">
                  {profile.role} · <span className="font-mono text-white/80">{profile.emp_code}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onSwitchToManagement && (
                <button
                  onClick={onSwitchToManagement}
                  title={t("Management")}
                  className="px-3 py-2 bg-white/10 text-white border border-white/20 hover:bg-white/20 text-xs font-semibold rounded-md cursor-pointer transition-colors"
                >
                  <span className="sm:hidden">{t("←")}</span><span className="hidden sm:inline">{t("← Management")}</span>
                </button>
              )}
              <LanguageSwitch onDark />
              <NotificationBell notifications={data.notifications} onOpen={markNotificationsRead} />
              <button
                onClick={() => setModal('password')}
                title={t("Change password")}
                aria-label={t("Change password")}
                className="hidden sm:block p-2.5 rounded-xl text-cream-200/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                onClick={onSignOut}
                title={t("Sign out")}
                aria-label={t("Sign out")}
                className="hidden sm:block p-2.5 rounded-xl text-cream-200/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <nav className="hidden md:block relative z-10 -mt-7 px-4 sm:px-10">
          <div className="max-w-5xl mx-auto flex overflow-x-auto pb-1 -mb-1">
            <div className="inline-flex shrink-0 rounded-md bg-cream-50 border border-ink-300 shadow-paper overflow-hidden divide-x divide-ink-200">
              {[...tabs, { id: 'profile', label: t("My profile"), icon: Info }].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => (id === 'profile' ? setModal('profile') : setTab(id))}
                  className={`px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                    tab === id ? 'bg-brand-600 text-cream-50' : 'text-ink-700 hover:bg-cream-200'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  {label}
                  {badges[id] > 0 && (
                    <span className="ms-0.5 min-w-4 px-1 rounded-full bg-danger-600 text-white text-[10px] leading-4 text-center">{badges[id]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </nav>

        <main key={tab} className="page-in flex-1 overflow-y-auto px-4 sm:px-10 pt-4 md:pt-6 pb-10">
          {tab === 'home' && (
            <div className="md:hidden -mx-4 -mt-4 mb-4">
              <TeamRow people={colleagues} onPick={() => go('calls')} litLabel={onlineCount > 0 ? t("{v0} online now", { v0: onlineCount }) : null} />
            </div>
          )}
          {tab === 'home' && <HomeTab profile={profile} data={data} onOpen={setModal} onPrint={setPrintingDoc} onPayslip={setPayslip} onReceipt={setReceipt} />}

          {tab === 'assistant' && aiOn && (
            <div className="flex h-[72vh] max-w-4xl mx-auto card overflow-hidden flex-col">
              <AiChat
                action="assistant"
                payload={{ company: COMPANY.name }}
                storageKey={`hr-ai-staff-${profile.id}`}
                title={t("HR assistant")}
                subtitle={t("Answers from your own records: leave, pay, attendance, documents")}
                suggestions={STAFF_SUGGESTIONS}
                placeholder={t("Ask about your leave, pay, visa… (any language)")}
                footnote={t("AI can make mistakes. For anything official, check with HR. Only you and HR can see your records.")}
              />
            </div>
          )}

          {tab === 'calls' && <CallsTab />}
          {tab === 'meetings' && <MeetingsTab />}

          {tab === 'chat' && (
            <div className="flex h-[72vh] max-w-4xl mx-auto card overflow-hidden flex-col">
              <ChatPanel
                key={profile.id}
                employeeId={profile.id}
                side={t("EMPLOYEE")}
                senderName={profile.name}
                emptyText={t("No messages yet. Send a message to contact HR.")}
                header={
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold text-xs">{t("HR")}</div>
                    <div>
                      <h3 className="font-display font-semibold text-[15px] text-ink-900">{t("Human Resources")}</h3>
                      <p className="text-[10px] text-ink-400">{t("Private conversation between you and HR")}</p>
                    </div>
                  </div>
                }
              />
            </div>
          )}
        </main>

        <PhoneTabBar items={phoneTabs} active={sheet || tab} onSelect={(id) => (id === 'plus' || id === 'me' ? setSheet(id) : go(id))} />
      </div>

      {sheet === 'plus' && (
        <Sheet title={t("New request")} onClose={() => setSheet(null)}>
          <SheetItem icon={CalendarCheck} label={t("Request leave")} hint={t("Annual, sick or other leave")} onClick={() => ask('leave')} />
          <SheetItem icon={HandCoins} label={t("Ask for an advance or loan")} hint={t("Salary advance, loan or equipment")} onClick={() => ask('request')} />
          <SheetItem icon={FileText} label={t("Ask for a letter")} hint={t("Salary certificate, NOC and more")} onClick={() => ask('document')} />
          {aiOn && <SheetItem icon={Sparkles} label={t("Ask AI")} hint={t("Questions about your leave and pay")} onClick={() => go('assistant')} />}
        </Sheet>
      )}
      {sheet === 'me' && (
        <Sheet onClose={() => setSheet(null)}>
          <MeHeader profile={profile} />
          <div className="pt-1">
            <SheetItem icon={UserRound} label={t("My profile")} hint={t("Your details and documents")} onClick={() => ask('profile')} />
            <SheetItem icon={CalendarClock} label={t("Meetings")} badge={pendingInvites} onClick={() => go('meetings')} />
            {aiOn && <SheetItem icon={Sparkles} label={t("Ask AI")} onClick={() => go('assistant')} />}
            {onSwitchToManagement && <SheetItem icon={ArrowLeftRight} label={t("Management")} hint={t("Back to the staff office")} onClick={() => { setSheet(null); onSwitchToManagement(); }} />}
          </div>
          <div className="border-t border-ink-100 mt-1 pt-1">
            <SheetItem icon={Languages} label={otherLang.label} onClick={() => setLanguage(otherLang.code)} />
            <SheetItem icon={KeyRound} label={t("Change password")} onClick={() => ask('password')} />
            <SheetItem icon={LogOut} label={t("Sign out")} danger onClick={onSignOut} />
          </div>
        </Sheet>
      )}
      {modal === 'leave' && <LeaveRequestModal profile={profile} onClose={closeModal} onSubmitted={() => data.reload().leaves()} />}
      {modal === 'request' && <GeneralRequestModal profile={profile} onClose={closeModal} onSubmitted={() => data.reload().requests()} />}
      {modal === 'document' && <DocumentRequestModal profile={profile} onClose={closeModal} onSubmitted={() => data.reload().documents()} />}
      {modal === 'profile' && (
        <ProfileModal
          employee={profile}
          onClose={closeModal}
        />
      )}
      {modal === 'password' && <ChangePasswordModal onClose={closeModal} />}

      {payslip && (
        <Modal
          title={t("Payslip · {v0}", { v0: periodLabel(payslip.period) })}
          subtitle={t("Issued by Human Resources")}
          onClose={() => setPayslip(null)}
          size="xl"
          actions={
            <button onClick={() => window.print()} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-cream-50 border border-brand-800 rounded-md font-semibold flex items-center gap-2 cursor-pointer">
              <Printer className="w-4 h-4" />{' '}{t("Print / Save PDF")}
            </button>
          }
        >
          <Payslip slip={payslip} />
        </Modal>
      )}

      {receipt && (
        <Modal
          title={t("Payment receipt")}
          subtitle={t("Issued by Human Resources")}
          onClose={() => setReceipt(null)}
          size="xl"
          actions={
            <button onClick={() => window.print()} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-cream-50 border border-brand-800 rounded-md font-semibold flex items-center gap-2 cursor-pointer">
              <Printer className="w-4 h-4" />{' '}{t("Print / Save PDF")}
            </button>
          }
        >
          <AdvanceReceipt req={receipt} employee={profile} />
        </Modal>
      )}

      {printingDoc && (
        <Modal
          title={printingDoc.doc_type}
          subtitle={t("Issued by Human Resources")}
          onClose={() => setPrintingDoc(null)}
          size="xl"
          actions={
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-cream-50 border border-brand-800 rounded-md font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />{' '}{t("Print / Save PDF")}
            </button>
          }
        >
          <OfficialLetter doc={printingDoc} employee={profile} />
        </Modal>
      )}
    </div>
  );
}

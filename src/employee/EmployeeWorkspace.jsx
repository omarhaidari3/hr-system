import { useState } from 'react';
import { Bell, Home, Info, KeyRound, LogOut, MessageSquare, Printer } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Avatar, Modal } from '../components/ui';
import ChatPanel from '../components/ChatPanel';
import OfficialLetter from '../components/OfficialLetter';
import ProfileModal from '../components/ProfileModal';
import ChangePasswordModal from '../components/ChangePasswordModal';
import HomeTab from './HomeTab';
import { DocumentRequestModal, GeneralRequestModal, LeaveRequestModal } from './RequestModals';
import { useEmployeeData } from './useEmployeeData';

function NotificationBell({ notifications, onOpen }) {
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <button
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        onClick={() => {
          setOpen(!open);
          if (!open && unread) onOpen();
        }}
        className="relative p-2.5 rounded-xl text-cream-100 hover:bg-white/10 transition cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-brand-600 ring-2 ring-cream-50 text-[10px] font-bold text-white flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 card !bg-white text-ink-800 shadow-lift z-40 p-4 space-y-3">
          <div className="flex justify-between items-center border-b border-ink-100 pb-2">
            <h4 className="font-bold text-xs text-ink-900">Notifications</h4>
            <span className="text-[10px] text-ink-400">{notifications.length} total</span>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2">
            {notifications.length === 0 ? (
              <p className="text-[11px] text-ink-400 text-center py-4">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-2.5 bg-cream-50 border border-cream-300 rounded-xl text-xs space-y-0.5">
                  <p className="font-bold text-brand-600 text-[11px] flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" /> {n.title}
                  </p>
                  <p className="text-ink-600 text-[11px]">{n.message}</p>
                  <span className="text-[9px] text-ink-400">
                    {new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const TABS = [
  { id: 'home', label: 'My workspace', icon: Home },
  { id: 'chat', label: 'Chat with HR', icon: MessageSquare }
];

// The employee self-service view: what every employee sees after signing in.
export default function EmployeeWorkspace({ profile, onSignOut, onSwitchToManagement }) {
  const data = useEmployeeData(profile.id);
  const [tab, setTab] = useState('home');
  const [modal, setModal] = useState(null); // 'leave' | 'request' | 'document' | 'profile'
  const [printingDoc, setPrintingDoc] = useState(null);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const isWorking = Boolean(data.attendanceToday?.clock_in && !data.attendanceToday?.clock_out);
  const closeModal = () => setModal(null);

  const markNotificationsRead = async () => {
    data.setNotifications((list) => list.map((n) => ({ ...n, is_read: true })));
    await supabase.from('employee_notifications').update({ is_read: true }).eq('employee_id', profile.id).eq('is_read', false);
  };

  return (
    <div className="flex h-screen w-full font-sans text-ink-800 antialiased overflow-hidden">
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="relative shrink-0 px-4 sm:px-10 text-cream-50 bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 texture-linen">
          <div className="max-w-5xl mx-auto pt-5 pb-14 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <Avatar url={profile.avatar} name={profile.name} className="h-12 w-12 rounded-2xl ring-2 ring-sand-300/60" />
              <div className="min-w-0">
                <p className="text-[11px] text-sand-200/80">{greeting}</p>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-xl sm:text-2xl font-semibold truncate">{profile.name}</h1>
                  <span
                    title={isWorking ? 'On shift' : 'Off duty'}
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ring-2 ${isWorking ? 'bg-sage-400 ring-sage-400/30' : 'bg-cream-300/60 ring-white/10'}`}
                  />
                </div>
                <p className="text-xs text-cream-200/80 truncate">
                  {profile.role} · <span className="font-mono text-sand-200">{profile.emp_code}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onSwitchToManagement && (
                <button
                  onClick={onSwitchToManagement}
                  className="px-3 py-2 bg-sand-300 text-brand-900 hover:bg-sand-200 text-xs font-semibold rounded-xl cursor-pointer transition"
                >
                  ← Management
                </button>
              )}
              <NotificationBell notifications={data.notifications} onOpen={markNotificationsRead} />
              <button
                onClick={() => setModal('password')}
                title="Change password"
                aria-label="Change password"
                className="p-2.5 rounded-xl text-cream-200/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-2.5 rounded-xl text-cream-200/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <nav className="relative z-10 -mt-7 px-4 sm:px-10">
          <div className="max-w-5xl mx-auto flex">
            <div className="inline-flex gap-1 p-1 rounded-2xl bg-cream-50 ring-1 ring-cream-300 shadow-card">
              {[...TABS, { id: 'profile', label: 'My profile', icon: Info }].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => (id === 'profile' ? setModal('profile') : setTab(id))}
                  className={`px-4 py-2 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer ${
                    tab === id ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-600 hover:bg-cream-200'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  {label}
                </button>
              ))}
            </div>
          </div>
        </nav>

        <main className="flex-1 overflow-y-auto px-4 sm:px-10 pt-6 pb-10">
          {tab === 'home' && <HomeTab profile={profile} data={data} onOpen={setModal} onPrint={setPrintingDoc} />}

          {tab === 'chat' && (
            <div className="flex h-[72vh] max-w-4xl mx-auto card rounded-3xl overflow-hidden flex-col">
              <ChatPanel
                key={profile.id}
                employeeId={profile.id}
                side="EMPLOYEE"
                senderName={profile.name}
                emptyText="No messages yet. Send a message to contact HR."
                header={
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold text-xs">HR</div>
                    <div>
                      <h3 className="font-display font-semibold text-[15px] text-ink-900">Human Resources</h3>
                      <p className="text-[10px] text-ink-400">Private conversation between you and HR</p>
                    </div>
                  </div>
                }
              />
            </div>
          )}
        </main>
      </div>

      {modal === 'leave' && <LeaveRequestModal profile={profile} onClose={closeModal} onSubmitted={() => data.reload().leaves()} />}
      {modal === 'request' && <GeneralRequestModal profile={profile} onClose={closeModal} onSubmitted={() => data.reload().requests()} />}
      {modal === 'document' && <DocumentRequestModal profile={profile} onClose={closeModal} onSubmitted={() => data.reload().documents()} />}
      {modal === 'profile' && <ProfileModal employee={profile} onClose={closeModal} />}
      {modal === 'password' && <ChangePasswordModal onClose={closeModal} />}

      {printingDoc && (
        <Modal
          title={printingDoc.doc_type}
          subtitle="Issued by Human Resources"
          onClose={() => setPrintingDoc(null)}
          size="xl"
          actions={
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
          }
        >
          <OfficialLetter doc={printingDoc} employee={profile} />
        </Modal>
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from './supabaseClient';
import {
  Users,
  UserPlus,
  CalendarCheck,
  TrendingUp,
  Clock,
  Shield,
  CheckCircle2,
  RefreshCw,
  X,
  Bell,
  Cake,
  MessageSquare,
  Send,
  Image as ImageIcon,
  HandCoins,
  Menu,
  Pencil,
  Trash2,
  Upload,
  Plus,
  Briefcase,
  Eraser,
  MoreVertical,
  Calendar as CalendarIcon,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Network,
  PieChart as PieIcon,
  LogOut,
  Lock,
  Mail,
  User,
  Coins,
  Info
} from 'lucide-react';

const DEPARTMENTS = [
  'Engineering',
  'Operations',
  'Finance',
  'Design',
  'Logistics',
  'Support'
];

const DEPT_COLORS = {
  Engineering: '#3B82F6',
  Operations: '#10B981',
  Finance: '#F59E0B',
  Design: '#8B5CF6',
  Logistics: '#EC4899',
  Support: '#06B6D4',
  Other: '#64748B'
};

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Navigation & Data
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [punchEvents, setPunchEvents] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [generalRequests, setGeneralRequests] = useState([]);
  const [events, setEvents] = useState([]);

  // Direct Chat
  const [selectedChatEmp, setSelectedChatEmp] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editInput, setEditInput] = useState('');
  const [activeMenuMessageId, setActiveMenuMessageId] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const messagesEndRef = useRef(null);
  const chatFileRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [timesheetMode, setTimesheetMode] = useState('summary');
  const [searchQuery, setSearchQuery] = useState('');

  // Calendar State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(new Date().toISOString().split('T')[0]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [viewingInfoEmployee, setViewingInfoEmployee] = useState(null);
  const [showEventModal, setShowEventModal] = useState(false);

  // Live Notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3800);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword.trim()
    });

    if (error) {
      setAuthError(error.message);
      setAuthLoading(false);
    } else {
      setCurrentUser(data.user);
      setAuthLoading(false);
      showToast('Welcome back, Administrator!');
    }
  };

  const handleAdminSignOut = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    showToast('Signed out successfully');
  };

  const checkExpiry = (dateStr) => {
    if (!dateStr) return null;
    const expiry = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { type: 'expired', label: 'Expired' };
    if (diffDays <= 30) return { type: 'warning', label: `${diffDays}d left` };
    return null;
  };

  const expiringList = useMemo(() => {
    return employees
        .map((emp) => {
          const visa = checkExpiry(emp.visa_expiry);
          const passport = checkExpiry(emp.passport_expiry);
          if (visa || passport) {
            return {
              ...emp,
              alertMsg: visa ? `Visa (${visa.label})` : `Passport (${passport.label})`
            };
          }
          return null;
        })
        .filter(Boolean);
  }, [employees]);

  const birthdaysToday = useMemo(() => {
    const today = new Date();
    const curMonthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    return employees.filter((emp) => {
      if (!emp.birth_date) return false;
      const parts = emp.birth_date.split('-');
      return parts.length >= 3 && `${parts[1]}-${parts[2]}` === curMonthDay;
    });
  }, [employees]);

  const fetchData = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];

      const [empRes, attRes, punchRes, leaveRes, genRes, evRes] = await Promise.all([
        supabase.from('employees').select('*').order('created_at', { ascending: false }),
        supabase.from('attendance_logs').select('*').eq('work_date', today),
        supabase.from('punch_events').select('*').eq('work_date', today).order('punched_at', { ascending: false }),
        supabase.from('leave_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('general_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('company_events').select('*').order('event_date', { ascending: true })
      ]);

      if (empRes.error) throw empRes.error;
      const empData = empRes.data || [];
      setEmployees(empData);
      setAttendanceLogs(attRes.data || []);
      setPunchEvents(punchRes.data || []);
      setLeaveRequests(leaveRes.data || []);
      setGeneralRequests(genRes.data || []);
      setEvents(evRes.data || []);

      if (empData.length > 0 && !selectedChatEmp) {
        setSelectedChatEmp(empData[0]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;
    fetchData();

    const channel = supabase
        .channel('hr-live-system')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'punch_events' }, () => {
          const today = new Date().toISOString().split('T')[0];
          supabase.from('punch_events').select('*').eq('work_date', today).order('punched_at', { ascending: false })
              .then(({ data }) => setPunchEvents(data || []));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs' }, () => {
          const today = new Date().toISOString().split('T')[0];
          supabase.from('attendance_logs').select('*').eq('work_date', today)
              .then(({ data }) => setAttendanceLogs(data || []));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' }, () => {
          supabase.from('leave_requests').select('*').order('created_at', { ascending: false })
              .then(({ data }) => setLeaveRequests(data || []));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'general_requests' }, () => {
          supabase.from('general_requests').select('*').order('created_at', { ascending: false })
              .then(({ data }) => setGeneralRequests(data || []));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'company_events' }, () => {
          supabase.from('company_events').select('*').order('event_date', { ascending: true })
              .then(({ data }) => setEvents(data || []));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, (payload) => {
          if (payload.eventType === 'INSERT') {
            const msg = payload.new;
            if (selectedChatEmp && msg.employee_id === selectedChatEmp.id) {
              setChatMessages((prev) => [...prev, msg]);
            }
            if (msg.sender === 'EMPLOYEE') {
              showToast(`New message from ${msg.sender_name}`, 'info');
            }
          } else if (payload.eventType === 'UPDATE') {
            setChatMessages((prev) => prev.map((m) => (m.id === payload.new.id ? payload.new : m)));
          } else if (payload.eventType === 'DELETE') {
            setChatMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
          }
        })
        .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedChatEmp, currentUser]);

  useEffect(() => {
    const alerts = [];

    expiringList.forEach((e) => {
      alerts.push({
        id: `exp-${e.id}`,
        title: `${e.name}'s document expiring`,
        message: `${e.name} has a ${e.alertMsg} ending soon.`,
        time: 'Action needed'
      });
    });

    birthdaysToday.forEach((b) => {
      alerts.push({
        id: `bday-${b.id}`,
        title: `🎂 Birthday Today!`,
        message: `Today is ${b.name}'s birthday! Wish them a great day!`,
        time: 'Celebration'
      });
    });

    if (alerts.length > 0) {
      setNotifications((prev) => {
        const otherNotes = prev.filter((n) => !n.id.startsWith('exp-') && !n.id.startsWith('bday-'));
        return [...alerts, ...otherNotes];
      });
      setUnreadCount(alerts.length);
    }
  }, [expiringList, birthdaysToday]);

  useEffect(() => {
    if (!selectedChatEmp || !currentUser) return;
    supabase
        .from('chat_messages')
        .select('*')
        .eq('employee_id', selectedChatEmp.id)
        .order('created_at', { ascending: true })
        .then(({ data, error }) => {
          if (!error) setChatMessages(data || []);
        });
  }, [selectedChatEmp, currentUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    const handleOutside = () => setActiveMenuMessageId(null);
    window.addEventListener('click', handleOutside);
    return () => window.removeEventListener('click', handleOutside);
  }, []);

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!selectedChatEmp || !chatInput.trim()) return;

    const payload = {
      employee_id: selectedChatEmp.id,
      sender: 'HR',
      sender_name: currentUser?.user_metadata?.name || 'Administrator',
      text: chatInput.trim(),
      photo_url: null,
      is_deleted: false,
      is_edited: false
    };

    const textToSend = chatInput;
    setChatInput('');

    const { error } = await supabase.from('chat_messages').insert([payload]);
    if (error) {
      setChatInput(textToSend);
      showToast(error.message, 'error');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChatEmp) return;

    setUploadingFile(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `hr_${selectedChatEmp.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
          .from('chat-attachments')
          .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
          .from('chat-attachments')
          .getPublicUrl(fileName);

      const payload = {
        employee_id: selectedChatEmp.id,
        sender: 'HR',
        sender_name: currentUser?.user_metadata?.name || 'Administrator',
        text: null,
        photo_url: publicUrlData.publicUrl,
        is_deleted: false,
        is_edited: false
      };

      const { error: insertError } = await supabase.from('chat_messages').insert([payload]);
      if (insertError) throw insertError;
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingFile(false);
      if (chatFileRef.current) chatFileRef.current.value = '';
    }
  };

  const handleStartEdit = (msg) => {
    setEditingMessageId(msg.id);
    setEditInput(msg.text || '');
    setActiveMenuMessageId(null);
  };

  const handleSaveEdit = async (id) => {
    if (!editInput.trim()) return;
    const { error } = await supabase
        .from('chat_messages')
        .update({ text: editInput.trim(), is_edited: true })
        .eq('id', id);

    if (error) {
      showToast(error.message, 'error');
    } else {
      setEditingMessageId(null);
      setEditInput('');
    }
  };

  const handleDeleteMessage = async (id) => {
    setActiveMenuMessageId(null);
    if (!confirm('Delete this message?')) return;

    const { error } = await supabase
        .from('chat_messages')
        .update({
          text: 'This message was deleted',
          photo_url: null,
          is_deleted: true
        })
        .eq('id', id);

    if (error) showToast(error.message, 'error');
    else showToast('Message deleted');
  };

  const handleClearChat = async () => {
    if (!selectedChatEmp) return;
    if (!confirm(`Clear all chat history with ${selectedChatEmp.name}?`)) return;

    const { error } = await supabase
        .from('chat_messages')
        .delete()
        .eq('employee_id', selectedChatEmp.id);

    if (error) {
      showToast(error.message, 'error');
    } else {
      setChatMessages([]);
      showToast('Chat history cleared');
    }
  };

  const handleDeleteLeaveRequest = async (id) => {
    if (!confirm('Delete this request?')) return;
    const { error } = await supabase.from('leave_requests').delete().eq('id', id);
    if (error) showToast(error.message, 'error');
    else {
      showToast('Request deleted');
      fetchData();
    }
  };

  const handleDeleteGeneralRequest = async (id) => {
    if (!confirm('Delete this request?')) return;
    const { error } = await supabase.from('general_requests').delete().eq('id', id);
    if (error) showToast(error.message, 'error');
    else {
      showToast('Request deleted');
      fetchData();
    }
  };

  const handleDeletePunch = async (punchId) => {
    if (!confirm('Delete punch entry?')) return;
    const { error } = await supabase.from('punch_events').delete().eq('id', punchId);
    if (error) {
      showToast(error.message, 'error');
    } else {
      setPunchEvents((prev) => prev.filter((p) => p.id !== punchId));
      showToast('Punch deleted');
      fetchData();
    }
  };

  const handleDeleteAttendanceSummary = async (logId, employeeId) => {
    if (!confirm("Delete this day's attendance record for this employee?")) return;
    const today = new Date().toISOString().split('T')[0];

    await supabase.from('attendance_logs').delete().eq('id', logId);
    await supabase.from('punch_events').delete().eq('employee_id', employeeId).eq('work_date', today);

    showToast('Attendance deleted');
    fetchData();
  };

  // Save changes and notify employee account
  const handleSaveEmployee = async (formData) => {
    try {
      const payload = {
        ...formData,
        emp_code: formData.emp_code.trim().toUpperCase(),
        email: formData.email.trim().toLowerCase(),
        salary: parseFloat(formData.salary) || 0,
        leave_annual: parseInt(formData.leave_annual, 10) || 21,
        leave_sick: parseInt(formData.leave_sick, 10) || 14,
        is_activated: true
      };

      if (editingEmployee) {
        const { error } = await supabase.from('employees').update(payload).eq('id', editingEmployee.id);
        if (error) throw error;

        // Send a notification to the employee's portal about the profile update
        await supabase.from('employee_notifications').insert([{
          employee_id: editingEmployee.id,
          title: 'Profile Updated',
          message: 'Your profile details and employment dossier have been updated by administration.'
        }]);

        showToast(`Saved & notified ${payload.name}`);
      } else {
        payload.leave_unpaid_taken = 0;
        payload.status = 'Active';
        const { error } = await supabase.from('employees').insert([payload]);
        if (error) throw error;
        showToast(`${payload.name} added!`);
      }

      setShowAddModal(false);
      setEditingEmployee(null);
      setViewingInfoEmployee(null);
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const { error } = await supabase.from('company_events').insert([{
      title: fd.get('title'),
      event_date: fd.get('event_date'),
      event_type: fd.get('event_type')
    }]);

    if (!error) {
      showToast('Event added');
      setShowEventModal(false);
      fetchData();
    }
  };

  const handleDeleteEvent = async (id) => {
    await supabase.from('company_events').delete().eq('id', id);
    showToast('Event removed');
    fetchData();
  };

  const changeMonth = (offset) => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
  };

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dayNumber: d, dateStr });
    }
    return days;
  }, [calendarDate]);

  // Determine who is currently punched in (clocked in today with no clock out yet)
  const activePunchedInSet = useMemo(() => {
    const inSet = new Set();
    attendanceLogs.forEach((log) => {
      if (log.clock_in && !log.clock_out) {
        inSet.add(log.employee_id);
      }
    });
    return inSet;
  }, [attendanceLogs]);

  const totalEmployees = employees.length;
  const presentToday = activePunchedInSet.size;
  const attendanceRate = totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;
  const pendingLeavesCount = leaveRequests.filter((l) => l.status === 'Pending').length;
  const pendingRequestsCount = generalRequests.filter((r) => r.status === 'Pending').length;
  const totalPayroll = employees.reduce((sum, e) => sum + (parseFloat(e.salary) || 0), 0);

  const deptCounts = useMemo(() => {
    const counts = {};
    employees.forEach((e) => {
      const dept = e.department || 'Other';
      counts[dept] = (counts[dept] || 0) + 1;
    });
    return counts;
  }, [employees]);

  const donutSlices = useMemo(() => {
    let cumulative = 0;
    const entries = Object.entries(deptCounts);
    if (totalEmployees === 0 || entries.length === 0) return [];

    return entries.map(([dept, count]) => {
      const percent = (count / totalEmployees) * 100;
      const strokeDasharray = `${percent} ${100 - percent}`;
      const strokeDashoffset = -cumulative;
      cumulative += percent;
      return {
        dept,
        count,
        percent: Math.round(percent),
        color: DEPT_COLORS[dept] || '#64748B',
        strokeDasharray,
        strokeDashoffset
      };
    });
  }, [deptCounts, totalEmployees]);

  const teamsGrouped = useMemo(() => {
    const groups = {};
    DEPARTMENTS.forEach((d) => (groups[d] = []));
    groups['Other'] = [];

    employees.forEach((emp) => {
      const dept = emp.department || 'Other';
      if (!groups[dept]) groups[dept] = [];
      groups[dept].push(emp);
    });
    return groups;
  }, [employees]);

  const upcomingEvents = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return events
        .filter((ev) => ev.event_date >= today)
        .slice(0, 5);
  }, [events]);

  const punchSummary = useMemo(() => {
    const summaryMap = {};
    punchEvents.forEach((ev) => {
      if (!summaryMap[ev.employee_id]) {
        summaryMap[ev.employee_id] = {
          employee_id: ev.employee_id,
          employee_name: ev.employee_name,
          count: 0,
          events: []
        };
      }
      summaryMap[ev.employee_id].count += 1;
      summaryMap[ev.employee_id].events.push(ev);
    });

    return Object.values(summaryMap).map((item) => {
      const sorted = [...item.events].sort((a, b) => new Date(a.punched_at) - new Date(b.punched_at));
      const firstIn = sorted.find((e) => e.punch_type === 'IN');
      const outs = sorted.filter((e) => e.punch_type === 'OUT');
      const lastOut = outs.length > 0 ? outs[outs.length - 1] : null;

      return {
        ...item,
        first_in: firstIn ? firstIn.punched_at : null,
        last_out: lastOut ? lastOut.punched_at : null
      };
    });
  }, [punchEvents]);

  const formatMessageDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }) + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const RenderAvatar = ({ url, name, className = "h-9 w-9 rounded-xl" }) => {
    if (url) {
      return <img src={url} alt={name || 'Avatar'} className={`${className} object-cover`} />;
    }
    const initial = name ? name.charAt(0).toUpperCase() : <User className="w-4 h-4" />;
    return (
        <div className={`${className} bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0 select-none shadow-sm`}>
          {initial}
        </div>
    );
  };

  // Sign In Screen
  if (!currentUser && !authLoading) {
    return (
        <div className="flex h-screen w-full bg-[#FBFBFA] font-sans text-stone-800 items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#EBE8E2] rounded-3xl p-8 shadow-xl space-y-6">
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Shield className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-stone-900">Administrator Sign In</h2>
              <p className="text-xs text-stone-500">Sign in with your administrator account to access the control center</p>
            </div>

            {authError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4 text-xs">
              <div>
                <label className="text-stone-600 font-semibold block mb-1.5">Email Address</label>
                <div className="relative">
                  <input
                      required
                      type="email"
                      placeholder="admin@company.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl text-stone-900 outline-none focus:border-indigo-500 transition"
                  />
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                </div>
              </div>

              <div>
                <label className="text-stone-600 font-semibold block mb-1.5">Password</label>
                <div className="relative">
                  <input
                      required
                      type="password"
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl text-stone-900 outline-none focus:border-indigo-500 transition"
                  />
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                </div>
              </div>

              <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md shadow-indigo-600/20 transition cursor-pointer"
              >
                {authLoading ? 'Verifying...' : 'Sign In as Administrator'}
              </button>
            </form>
          </div>
        </div>
    );
  }

  return (
      <div className="flex h-screen w-full bg-[#FBFBFA] font-sans text-stone-800 antialiased overflow-hidden select-none">
        {/* Sidebar */}
        <aside
            className={`fixed inset-y-0 left-0 z-40 w-72 lg:w-80 bg-[#F5F4F0] border-r border-[#EBE8E2] flex flex-col justify-between transition-transform duration-200 md:static md:translate-x-0 ${
                mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          <div className="flex flex-col h-full overflow-hidden">
            <div className="h-20 flex items-center justify-between px-6 border-b border-[#EBE8E2] bg-[#EFECE6]/50">
              <div className="flex items-center gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                <span className="text-base font-bold text-stone-900 tracking-tight flex items-center gap-1">
                  Executive<span className="text-indigo-600">HR</span>
                </span>
                  <span className="text-[10px] text-stone-500 font-semibold tracking-wider uppercase block">Workforce Platform</span>
                </div>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="md:hidden p-1.5 rounded-lg text-stone-500 hover:text-stone-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 mx-4 my-3 bg-white border border-[#EBE8E2] rounded-2xl flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3 truncate">
                <RenderAvatar
                    url={currentUser?.user_metadata?.avatar_url}
                    name={currentUser?.user_metadata?.name || currentUser?.email}
                    className="h-10 w-10 rounded-xl"
                />
                <div className="truncate">
                  <h4 className="text-xs font-bold text-stone-900 truncate">
                    {currentUser?.user_metadata?.name || 'Administrator'}
                  </h4>
                  <p className="text-[10px] text-stone-500 font-mono truncate">{currentUser?.email}</p>
                </div>
              </div>
              <button
                  onClick={handleAdminSignOut}
                  title="Sign Out"
                  className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0 ml-1"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Links */}
            <div className="flex-1 overflow-y-auto px-4 py-2 space-y-5 text-xs font-medium">
              <div className="space-y-1">
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-stone-400 block">General</span>
                <button
                    onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'dashboard'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Dashboard Overview</span>
                </button>

                <button
                    onClick={() => { setActiveTab('calendar'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'calendar'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>Calendar & Events</span>
                </button>
              </div>

              <div className="space-y-1">
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Organization</span>
                <button
                    onClick={() => { setActiveTab('employees'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'employees'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4" />
                    <span>Team Directory</span>
                  </div>
                  <span className="text-[10px] bg-stone-200/80 px-2 py-0.5 rounded-full font-mono text-stone-700">
                  {totalEmployees}
                </span>
                </button>

                <button
                    onClick={() => { setActiveTab('teams'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'teams'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Network className="w-4 h-4" />
                    <span>Org Teams</span>
                  </div>
                  <span className="text-[10px] bg-stone-200/80 text-stone-700 px-2 py-0.5 rounded-full font-bold">
                  {Object.keys(deptCounts).length}
                </span>
                </button>

                <button
                    onClick={() => { setActiveTab('chat'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'chat'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-4 h-4" />
                    <span>Direct Chat</span>
                  </div>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Live</span>
                </button>
              </div>

              <div className="space-y-1">
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Attendance & Leaves</span>
                <button
                    onClick={() => { setActiveTab('attendance'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'attendance'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4" />
                    <span>Check-in Logs</span>
                  </div>
                  <span className="text-[10px] bg-stone-200/80 px-2 py-0.5 rounded-full font-mono text-stone-700">
                  {punchEvents.length}
                </span>
                </button>

                <button
                    onClick={() => { setActiveTab('leaves'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'leaves'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <CalendarCheck className="w-4 h-4" />
                    <span>Time Off Requests</span>
                  </div>
                  {pendingLeavesCount > 0 && (
                      <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                    {pendingLeavesCount}
                  </span>
                  )}
                </button>
              </div>

              <div className="space-y-1">
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Compensation</span>
                <button
                    onClick={() => { setActiveTab('requests'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'requests'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <HandCoins className="w-4 h-4" />
                    <span>Money Inquiries</span>
                  </div>
                  {pendingRequestsCount > 0 && (
                      <span className="text-[10px] bg-stone-200/80 text-stone-700 px-2 py-0.5 rounded-full font-bold">
                    {pendingRequestsCount}
                  </span>
                  )}
                </button>

                <button
                    onClick={() => { setActiveTab('payroll'); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition font-medium ${
                        activeTab === 'payroll'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-[#EFECE6]'
                    }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>Salaries & Payout</span>
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-[#EBE8E2] bg-[#EFECE6]/50 text-xs text-stone-500 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[11px] font-medium text-stone-600">Database Synced</span>
              </div>
              <button onClick={fetchData} title="Refresh Data" className="p-1.5 hover:bg-stone-200 text-stone-600 rounded-lg transition">
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#FBFBFA]">
          <header className="h-20 bg-white border-b border-[#EBE8E2] px-6 sm:px-8 flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenuOpen(true)} className="md:hidden p-2 text-stone-600">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-stone-900 capitalize">
                  {activeTab === 'dashboard' ? 'Overview' : activeTab === 'teams' ? 'Organizational Teams' : activeTab}
                </h1>
                <p className="text-xs text-stone-400">Company operations & administrative management</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <button
                    onClick={() => { setShowNotifications(!showNotifications); setUnreadCount(0); }}
                    className="relative p-2.5 rounded-xl border border-[#EBE8E2] hover:bg-[#F5F4F0] text-stone-600 transition"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center shadow-sm animate-pulse">
                    {unreadCount}
                  </span>
                  )}
                </button>

                {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-[#EBE8E2] rounded-2xl shadow-xl z-50 p-4 space-y-3">
                      <div className="flex justify-between items-center border-b border-stone-100 pb-2">
                        <h4 className="font-bold text-xs text-stone-900">Alerts & Expirations</h4>
                        <button onClick={() => setNotifications([])} className="text-[10px] text-stone-400 hover:text-stone-700">Clear</button>
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-2">
                        {notifications.length === 0 ? (
                            <p className="text-[11px] text-stone-400 text-center py-4">No active notifications.</p>
                        ) : (
                            notifications.map((n, idx) => (
                                <div key={idx} className="p-2.5 bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl text-xs space-y-0.5">
                                  <p className="font-bold text-amber-700 text-[11px] flex items-center gap-1.5">
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> {n.title}
                                  </p>
                                  <p className="text-stone-600 text-[11px]">{n.message}</p>
                                  <span className="text-[9px] text-stone-400">{n.time}</span>
                                </div>
                            ))
                        )}
                      </div>
                    </div>
                )}
              </div>

              <button
                  onClick={() => { setEditingEmployee(null); setShowAddModal(true); }}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 transition cursor-pointer"
              >
                <UserPlus className="w-4 h-4" /> <span>Add Member</span>
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
            {/* TAB 1: DASHBOARD OVERVIEW */}
            {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-[#EBE8E2] p-5 rounded-2xl flex items-center justify-between shadow-sm hover:shadow-md transition">
                      <div>
                        <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">Total Staff</span>
                        <h3 className="text-2xl font-bold text-stone-900 mt-1">{totalEmployees}</h3>
                        <p className="text-[11px] text-stone-500 mt-0.5">Active team members</p>
                      </div>
                      <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Users className="w-5 h-5" /></div>
                    </div>

                    <div className="bg-white border border-[#EBE8E2] p-5 rounded-2xl flex items-center justify-between shadow-sm hover:shadow-md transition">
                      <div>
                        <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Working Today</span>
                        <h3 className="text-2xl font-bold text-emerald-700 mt-1">{presentToday}</h3>
                        <p className="text-[11px] text-stone-500 mt-0.5">Clocked in on shift</p>
                      </div>
                      <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Clock className="w-5 h-5" /></div>
                    </div>

                    <div className="bg-white border border-[#EBE8E2] p-5 rounded-2xl flex items-center justify-between shadow-sm hover:shadow-md transition">
                      <div>
                        <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Time Off Requests</span>
                        <h3 className="text-2xl font-bold text-amber-700 mt-1">{pendingLeavesCount}</h3>
                        <p className="text-[11px] text-stone-500 mt-0.5">Pending approvals</p>
                      </div>
                      <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><CalendarCheck className="w-5 h-5" /></div>
                    </div>

                    <div className="bg-white border border-[#EBE8E2] p-5 rounded-2xl flex items-center justify-between shadow-sm hover:shadow-md transition">
                      <div>
                        <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wider">Monthly Payroll</span>
                        <h3 className="text-2xl font-bold text-stone-900 mt-1">{totalPayroll > 0 ? (totalPayroll >= 1000 ? `${(totalPayroll / 1000).toFixed(1)}k AED` : `${totalPayroll.toLocaleString()} AED`) : '0 AED'}</h3>
                        <p className="text-[11px] text-stone-500 mt-0.5">Gross salaries</p>
                      </div>
                      <div className="p-3 bg-sky-50 text-sky-600 rounded-xl"><Coins className="w-5 h-5" /></div>
                    </div>
                  </div>

                  {/* Visual Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#EBE8E2] rounded-2xl p-6 shadow-sm space-y-4">
                      <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <PieIcon className="w-4 h-4 text-indigo-600" />
                          <h3 className="font-bold text-sm text-stone-900">Department Share</h3>
                        </div>
                        <span className="text-xs font-mono text-stone-400">{totalEmployees} total staff</span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center justify-around gap-6 pt-2">
                        <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                          <svg viewBox="0 0 36 36" className="w-36 h-36 -rotate-90">
                            <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#F5F4F0" strokeWidth="4.5" />
                            {donutSlices.map((slice, i) => (
                                <circle
                                    key={i}
                                    cx="18"
                                    cy="18"
                                    r="15.915"
                                    fill="transparent"
                                    stroke={slice.color}
                                    strokeWidth="4.5"
                                    strokeDasharray={slice.strokeDasharray}
                                    strokeDashoffset={slice.strokeDashoffset}
                                    className="transition-all duration-500 ease-out"
                                />
                            ))}
                          </svg>
                          <div className="absolute flex flex-col items-center justify-center">
                            <span className="text-2xl font-bold text-stone-900">{totalEmployees}</span>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase">Staff</span>
                          </div>
                        </div>

                        <div className="space-y-2 flex-1 w-full text-xs">
                          {donutSlices.length === 0 ? (
                              <p className="text-stone-400 text-center py-4">No department data recorded.</p>
                          ) : (
                              donutSlices.map((slice) => (
                                  <div key={slice.dept} className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
                                      <span className="text-stone-700 font-medium">{slice.dept}</span>
                                    </div>
                                    <div className="font-mono text-stone-500">
                                      <span className="font-bold text-stone-800">{slice.count}</span> ({slice.percent}%)
                                    </div>
                                  </div>
                              ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#EBE8E2] rounded-2xl p-6 shadow-sm space-y-4">
                      <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-emerald-600" />
                          <h3 className="font-bold text-sm text-stone-900">Today's Attendance Rate</h3>
                        </div>
                        <span className="text-xs font-mono text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {attendanceRate}% Present
                    </span>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center justify-around gap-6 pt-2">
                        <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                          <svg viewBox="0 0 36 36" className="w-36 h-36 -rotate-90">
                            <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#F5F4F0" strokeWidth="4.5" />
                            <circle
                                cx="18"
                                cy="18"
                                r="15.915"
                                fill="transparent"
                                stroke="#10B981"
                                strokeWidth="4.5"
                                strokeDasharray={`${attendanceRate} ${100 - attendanceRate}`}
                                strokeDashoffset="0"
                                strokeLinecap="round"
                                className="transition-all duration-700 ease-out"
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center justify-center">
                            <span className="text-2xl font-bold text-emerald-600">{attendanceRate}%</span>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase">Turnout</span>
                          </div>
                        </div>

                        <div className="space-y-3 flex-1 w-full text-xs">
                          <div>
                            <div className="flex justify-between text-stone-600 mb-1 font-medium">
                              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Present on Shift</span>
                              <span className="font-bold text-stone-900">{presentToday} / {totalEmployees}</span>
                            </div>
                            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${attendanceRate}%` }} />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-stone-600 mb-1 font-medium">
                              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-400" /> Absent / Not Clocked</span>
                              <span className="font-bold text-stone-900">{Math.max(0, totalEmployees - presentToday)} / {totalEmployees}</span>
                            </div>
                            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                              <div className="h-full bg-rose-400 rounded-full transition-all duration-500" style={{ width: `${100 - attendanceRate}%` }} />
                            </div>
                          </div>

                          <p className="text-[11px] text-stone-400 pt-1">Logs automatically sync from virtual employee punch terminals.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Upcoming Events + Punch Stream Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-[#EBE8E2] rounded-2xl p-5 space-y-4 shadow-sm">
                      <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <CalendarIcon className="w-4 h-4 text-indigo-600" />
                          <h3 className="font-bold text-sm text-stone-900">Upcoming Events (Next Days)</h3>
                        </div>
                        <button
                            onClick={() => setShowEventModal(true)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Event
                        </button>
                      </div>

                      <div className="space-y-2">
                        {upcomingEvents.length === 0 ? (
                            <p className="text-center py-8 text-stone-400 text-xs">No upcoming events scheduled. Click "+ Add Event" above to create one.</p>
                        ) : (
                            upcomingEvents.map((ev) => (
                                <div key={ev.id} className="p-3 bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl flex items-center justify-between text-xs hover:border-stone-300 transition">
                                  <div className="flex items-center gap-3">
                                    <div className="p-2 bg-sky-50 text-sky-700 rounded-lg">
                                      <CalendarIcon className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <p className="font-semibold text-stone-800">{ev.title}</p>
                                      <span className="text-[10px] text-stone-400">Date: {ev.event_date}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-sky-50 text-sky-700 border border-sky-200">
                              {ev.event_type}
                            </span>
                                    <button
                                        onClick={() => handleDeleteEvent(ev.id)}
                                        title="Delete Event"
                                        className="p-1 text-stone-400 hover:text-rose-600 rounded transition cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                            ))
                        )}
                      </div>
                    </div>

                    <div className="bg-white border border-[#EBE8E2] rounded-2xl p-5 space-y-4 shadow-sm">
                      <h3 className="font-bold text-sm text-stone-900 flex items-center gap-2 border-b border-stone-100 pb-3">
                        <Clock className="w-4 h-4 text-emerald-600" /> Recent Punch Stream
                      </h3>

                      <div className="space-y-2 text-xs">
                        {punchEvents.slice(0, 5).length === 0 ? (
                            <p className="text-center py-6 text-stone-400">No check-in actions recorded today.</p>
                        ) : (
                            punchEvents.slice(0, 5).map((ev) => (
                                <div key={ev.id} className="p-3 bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                            <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${ev.punch_type === 'IN' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                              Clock {ev.punch_type}
                            </span>
                                    <span className="font-semibold text-stone-800">{ev.employee_name}</span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="text-stone-400 font-mono text-[11px]">{new Date(ev.punched_at).toLocaleTimeString()}</span>
                                    <button
                                        onClick={() => handleDeletePunch(ev.id)}
                                        className="p-1 text-stone-400 hover:text-rose-600 rounded transition cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                            ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
            )}

            {/* TAB 2: CALENDAR */}
            {activeTab === 'calendar' && (
                <div className="space-y-6">
                  <div className="bg-white border border-[#EBE8E2] rounded-2xl p-6 shadow-sm">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-stone-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                          <CalendarIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-stone-900">Company Calendar</h3>
                          <p className="text-xs text-stone-400">Scheduled events, meetings, and annual birthdays</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                            onClick={() => setShowEventModal(true)}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Event
                        </button>

                        <div className="flex items-center gap-1 bg-[#F5F4F0] border border-[#EBE8E2] rounded-lg p-1">
                          <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-white text-stone-600 rounded transition cursor-pointer">
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-semibold text-stone-800 min-w-[110px] text-center">
                        {calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                      </span>
                          <button onClick={() => changeMonth(1)} className="p-1 hover:bg-white text-stone-600 rounded transition cursor-pointer">
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-2 mt-5 text-center text-xs">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                          <span key={d} className="font-semibold uppercase tracking-wider text-stone-400 text-[10px] pb-1">{d}</span>
                      ))}

                      {calendarDays.map((d, index) => {
                        if (!d) return <div key={`empty-${index}`} className="h-28 bg-[#FBFBFA]/50 rounded-xl" />;

                        const dayLeaves = leaveRequests.filter((l) => l.start_date <= d.dateStr && l.end_date >= d.dateStr && l.status === 'Approved');
                        const dayEvents = events.filter((ev) => ev.event_date === d.dateStr);

                        const dayMonthDay = d.dateStr.slice(5);
                        const dayBirthdays = employees.filter((e) => {
                          if (!e.birth_date) return false;
                          const parts = e.birth_date.split('-');
                          return parts.length >= 3 && `${parts[1]}-${parts[2]}` === dayMonthDay;
                        });

                        const isSelected = selectedCalendarDay === d.dateStr;

                        return (
                            <div
                                key={d.dateStr}
                                onClick={() => setSelectedCalendarDay(d.dateStr)}
                                className={`h-28 p-2 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${
                                    isSelected
                                        ? 'bg-indigo-50/40 border-indigo-600 ring-1 ring-indigo-600'
                                        : 'bg-white border-[#EBE8E2] hover:border-stone-300'
                                }`}
                            >
                        <span className={`text-[11px] font-bold ${isSelected ? 'text-indigo-600' : 'text-stone-500'}`}>
                          {d.dayNumber}
                        </span>

                              <div className="space-y-1 overflow-y-auto max-h-20 scrollbar-none">
                                {dayEvents.map((ev) => (
                                    <div key={ev.id} className="truncate text-[9px] bg-sky-50 text-sky-700 border border-sky-200 px-1 py-0.5 rounded font-bold flex items-center justify-between group">
                                      <span className="truncate">📅 {ev.title}</span>
                                      <button
                                          onClick={(e) => { e.stopPropagation(); handleDeleteEvent(ev.id); }}
                                          className="hidden group-hover:inline text-sky-400 hover:text-rose-600"
                                      >
                                        ×
                                      </button>
                                    </div>
                                ))}

                                {dayBirthdays.map((b) => (
                                    <div key={b.id} className="truncate text-[9px] bg-rose-50 text-rose-700 border border-rose-200 px-1 py-0.5 rounded font-bold flex items-center gap-1">
                                      <Cake className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate">{b.name}</span>
                                    </div>
                                ))}

                                {dayLeaves.map((l) => (
                                    <div key={l.id} className="truncate text-[9px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-1 py-0.5 rounded font-medium">
                                      Leave: {l.employee_name}
                                    </div>
                                ))}
                              </div>
                            </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
            )}

            {/* TAB 3: ORG TEAMS */}
            {activeTab === 'teams' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-5 rounded-2xl border border-[#EBE8E2] shadow-sm">
                    <div>
                      <h3 className="font-bold text-sm text-stone-900">Organizational Department Teams</h3>
                      <p className="text-xs text-stone-400">Team distribution and member listings</p>
                    </div>
                    <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg font-bold font-mono">
                  {totalEmployees} Members Total
                </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {Object.entries(teamsGrouped).map(([dept, members]) => {
                      if (members.length === 0) return null;
                      const deptColor = DEPT_COLORS[dept] || '#64748B';

                      return (
                          <div key={dept} className="bg-white border border-[#EBE8E2] rounded-2xl p-5 space-y-4 shadow-sm hover:shadow-md transition">
                            <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg" style={{ backgroundColor: `${deptColor}15`, color: deptColor }}>
                                  <Briefcase className="w-4 h-4" />
                                </div>
                                <div>
                                  <h4 className="font-bold text-sm text-stone-900">{dept}</h4>
                                  <span className="text-[10px] text-stone-400">{members.length} team members</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-2">
                              {members.map((m) => (
                                  <div key={m.id} className="p-2.5 bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl flex items-center justify-between text-xs hover:border-stone-300 transition">
                                    <div className="flex items-center gap-3 truncate">
                                      <RenderAvatar url={m.avatar} name={m.name} className="h-8 w-8 rounded-lg" />
                                      <div className="truncate">
                                        <p className="font-semibold text-stone-800 truncate">{m.name}</p>
                                        <span className="text-[10px] text-stone-400 block truncate">{m.role}</span>
                                      </div>
                                    </div>
                                    <span className="text-[10px] font-mono text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 shrink-0 ml-2">
                              {m.emp_code}
                            </span>
                                  </div>
                              ))}
                            </div>
                          </div>
                      );
                    })}
                  </div>
                </div>
            )}

            {/* TAB 4: ATTENDANCE */}
            {activeTab === 'attendance' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-[#EBE8E2] shadow-sm">
                    <div className="flex gap-2">
                      <button onClick={() => setTimesheetMode('summary')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${timesheetMode === 'summary' ? 'bg-indigo-600 text-white' : 'bg-[#F5F4F0] text-stone-600'}`}>Daily Summary</button>
                      <button onClick={() => setTimesheetMode('raw')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${timesheetMode === 'raw' ? 'bg-indigo-600 text-white' : 'bg-[#F5F4F0] text-stone-600'}`}>Raw Clock Stream</button>
                    </div>
                    <span className="text-xs text-stone-500">Today: <strong className="text-stone-900">{punchEvents.length} punches</strong></span>
                  </div>

                  {timesheetMode === 'summary' ? (
                      <div className="bg-white border border-[#EBE8E2] rounded-2xl overflow-x-auto text-xs shadow-sm">
                        <table className="w-full text-left border-collapse text-stone-600 min-w-[650px]">
                          <thead>
                          <tr className="border-b border-[#EBE8E2] bg-[#F5F4F0]/60 text-[11px] font-bold text-stone-500 uppercase">
                            <th className="p-3.5">Staff Member</th>
                            <th className="p-3.5">Total Punches</th>
                            <th className="p-3.5">First In</th>
                            <th className="p-3.5">Last Out</th>
                            <th className="p-3.5 text-right">Delete</th>
                          </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EBE8E2]">
                          {punchSummary.length === 0 ? (
                              <tr><td colSpan="5" className="text-center py-6 text-stone-400">No punches recorded today.</td></tr>
                          ) : (
                              punchSummary.map((item) => {
                                const log = attendanceLogs.find((a) => a.employee_id === item.employee_id);
                                return (
                                    <tr key={item.employee_id} className="hover:bg-[#FBFBFA]">
                                      <td className="p-3.5 font-bold text-stone-900">{item.employee_name}</td>
                                      <td className="p-3.5 font-mono text-indigo-600 font-semibold">{item.count} times</td>
                                      <td className="p-3.5 font-mono text-emerald-700 font-bold">{item.first_in ? new Date(item.first_in).toLocaleTimeString() : '--'}</td>
                                      <td className="p-3.5 font-mono text-rose-700 font-bold">{item.last_out ? new Date(item.last_out).toLocaleTimeString() : 'On Shift'}</td>
                                      <td className="p-3.5 text-right">
                                        <button
                                            onClick={() => handleDeleteAttendanceSummary(log?.id, item.employee_id)}
                                            className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" /> <span>Delete Day</span>
                                        </button>
                                      </td>
                                    </tr>
                                );
                              })
                          )}
                          </tbody>
                        </table>
                      </div>
                  ) : (
                      <div className="bg-white border border-[#EBE8E2] rounded-2xl overflow-x-auto text-xs shadow-sm">
                        <table className="w-full text-left border-collapse text-stone-600 min-w-[500px]">
                          <thead>
                          <tr className="border-b border-[#EBE8E2] bg-[#F5F4F0]/60 text-[11px] font-bold text-stone-500 uppercase">
                            <th className="p-3.5">Staff Member</th>
                            <th className="p-3.5">Action</th>
                            <th className="p-3.5">Timestamp</th>
                            <th className="p-3.5">Date</th>
                            <th className="p-3.5 text-right">Delete</th>
                          </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EBE8E2]">
                          {punchEvents.length === 0 ? (
                              <tr><td colSpan="5" className="text-center py-6 text-stone-400">No punch records found.</td></tr>
                          ) : (
                              punchEvents.map((ev) => (
                                  <tr key={ev.id} className="hover:bg-[#FBFBFA]">
                                    <td className="p-3.5 font-bold text-stone-900">{ev.employee_name}</td>
                                    <td className="p-3.5"><span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${ev.punch_type === 'IN' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>Clock {ev.punch_type}</span></td>
                                    <td className="p-3.5 font-mono text-stone-800">{new Date(ev.punched_at).toLocaleTimeString()}</td>
                                    <td className="p-3.5 text-stone-500">{ev.work_date}</td>
                                    <td className="p-3.5 text-right">
                                      <button
                                          onClick={() => handleDeletePunch(ev.id)}
                                          className="p-1 text-stone-400 hover:text-rose-600 rounded transition cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </td>
                                  </tr>
                              ))
                          )}
                          </tbody>
                        </table>
                      </div>
                  )}
                </div>
            )}

            {/* TAB 5: DIRECT CHAT */}
            {activeTab === 'chat' && (
                <div className="flex h-[75vh] bg-white border border-[#EBE8E2] rounded-2xl overflow-hidden shadow-sm">
                  <div className="w-72 border-r border-[#EBE8E2] flex flex-col bg-[#FBFBFA]">
                    <div className="p-3.5 border-b border-[#EBE8E2] text-xs font-bold text-stone-500 uppercase tracking-wider">Staff List</div>
                    <div className="flex-1 overflow-y-auto divide-y divide-[#EBE8E2]">
                      {employees.map((e) => {
                        const alertStatus = checkExpiry(e.visa_expiry) || checkExpiry(e.passport_expiry);
                        return (
                            <button
                                key={e.id}
                                onClick={() => setSelectedChatEmp(e)}
                                className={`w-full p-3.5 text-left flex items-center justify-between transition ${selectedChatEmp?.id === e.id ? 'bg-[#F5F4F0] border-l-4 border-indigo-600' : 'hover:bg-white'}`}
                            >
                              <div className="flex items-center gap-3 truncate">
                                <RenderAvatar url={e.avatar} name={e.name} className="h-8 w-8 rounded-lg" />
                                <div className="truncate">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <p className="text-xs font-bold text-stone-900 truncate">{e.name}</p>
                                    {alertStatus && (
                                        <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0 animate-pulse" title={`Document ${alertStatus.label}`} />
                                    )}
                                  </div>
                                  <span className="text-[10px] text-indigo-600 font-mono">{e.emp_code}</span>
                                </div>
                              </div>
                            </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col justify-between bg-white overflow-hidden">
                    {selectedChatEmp ? (
                        <>
                          <div className="p-4 border-b border-[#EBE8E2] flex justify-between items-center bg-[#FBFBFA]">
                            <div>
                              <h4 className="font-bold text-sm text-stone-900 flex items-center gap-2">
                                {selectedChatEmp.name}
                                {(checkExpiry(selectedChatEmp.visa_expiry) || checkExpiry(selectedChatEmp.passport_expiry)) && (
                                    <span className="text-[10px] bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Expiry Alert
                            </span>
                                )}
                              </h4>
                              <span className="text-[10px] text-stone-400 font-mono">{selectedChatEmp.emp_code}</span>
                            </div>
                            <button
                                onClick={handleClearChat}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F4F0] hover:bg-rose-50 text-stone-600 hover:text-rose-700 border border-[#EBE8E2] rounded-lg text-xs font-medium transition cursor-pointer"
                            >
                              <Eraser className="w-3.5 h-3.5" />
                              <span>Clear History</span>
                            </button>
                          </div>

                          <div className="flex-1 overflow-y-auto p-5 space-y-4">
                            {chatMessages.length === 0 ? (
                                <p className="text-center text-xs text-stone-400 py-10">No messages yet with {selectedChatEmp.name}.</p>
                            ) : (
                                chatMessages.map((m) => {
                                  const isHR = m.sender === 'HR';
                                  const isEditing = editingMessageId === m.id;
                                  const isMenuOpen = activeMenuMessageId === m.id;

                                  return (
                                      <div key={m.id} className={`flex flex-col group relative ${isHR ? 'items-end' : 'items-start'}`}>
                                        <div className={`relative max-w-xs sm:max-w-md p-3.5 rounded-2xl text-xs space-y-1.5 shadow-sm ${
                                            m.is_deleted
                                                ? 'bg-[#F5F4F0] text-stone-400 italic border border-[#EBE8E2]'
                                                : isHR
                                                    ? 'bg-indigo-600 text-white rounded-tr-none'
                                                    : 'bg-[#F5F4F0] text-stone-800 rounded-tl-none border border-[#EBE8E2]'
                                        }`}>
                                          {isEditing ? (
                                              <div className="space-y-2">
                                                <input
                                                    type="text"
                                                    value={editInput}
                                                    onChange={(e) => setEditInput(e.target.value)}
                                                    className="w-full bg-white text-stone-900 p-2 rounded-lg border border-stone-300 outline-none text-xs"
                                                />
                                                <div className="flex justify-end gap-2 text-[10px]">
                                                  <button onClick={() => setEditingMessageId(null)} className="px-2 py-1 bg-stone-200 text-stone-800 rounded">Cancel</button>
                                                  <button onClick={() => handleSaveEdit(m.id)} className="px-2 py-1 bg-indigo-600 text-white font-bold rounded">Save</button>
                                                </div>
                                              </div>
                                          ) : (
                                              <>
                                                <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                                                {m.photo_url && (
                                                    <a href={m.photo_url} target="_blank" rel="noreferrer" className="block mt-1">
                                                      <img
                                                          src={m.photo_url}
                                                          alt="Attachment"
                                                          className="rounded-xl max-h-52 w-auto object-cover border border-stone-200"
                                                      />
                                                    </a>
                                                )}
                                              </>
                                          )}

                                          {!m.is_deleted && !isEditing && (
                                              <div className={`absolute top-1.5 ${isHR ? '-left-8' : '-right-8'} hidden group-hover:block`}>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setActiveMenuMessageId(isMenuOpen ? null : m.id);
                                                    }}
                                                    className="p-1 rounded-lg bg-white border border-[#EBE8E2] text-stone-500 hover:text-stone-900 shadow-sm transition"
                                                >
                                                  <MoreVertical className="w-3.5 h-3.5" />
                                                </button>

                                                {isMenuOpen && (
                                                    <div
                                                        onClick={(e) => e.stopPropagation()}
                                                        className={`absolute z-30 top-6 ${isHR ? 'right-0' : 'left-0'} w-28 bg-white border border-[#EBE8E2] rounded-xl shadow-lg py-1 text-xs`}
                                                    >
                                                      {isHR && m.text && (
                                                          <button
                                                              onClick={() => handleStartEdit(m)}
                                                              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#F5F4F0] text-stone-700"
                                                          >
                                                            <Pencil className="w-3 h-3 text-indigo-600" />
                                                            <span>Edit</span>
                                                          </button>
                                                      )}
                                                      <button
                                                          onClick={() => handleDeleteMessage(m.id)}
                                                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-50 text-rose-700"
                                                      >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        <span>Delete</span>
                                                      </button>
                                                    </div>
                                                )}
                                              </div>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1.5 text-[9px] text-stone-400 mt-1 px-1">
                                          <span>{formatMessageDate(m.created_at)}</span>
                                          {m.is_edited && !m.is_deleted && <span className="italic text-indigo-600 font-medium">(edited)</span>}
                                        </div>
                                      </div>
                                  );
                                })
                            )}
                            <div ref={messagesEndRef} />
                          </div>

                          <form onSubmit={sendChatMessage} className="p-4 bg-[#FBFBFA] border-t border-[#EBE8E2] flex items-center gap-2">
                            <input type="file" accept="image/*" ref={chatFileRef} onChange={handleFileUpload} className="hidden" />
                            <button
                                type="button"
                                disabled={uploadingFile}
                                onClick={() => chatFileRef.current?.click()}
                                className="p-2.5 bg-white border border-[#EBE8E2] text-stone-600 rounded-xl hover:bg-[#F5F4F0] transition cursor-pointer"
                            >
                              <ImageIcon className={`w-4 h-4 ${uploadingFile ? 'animate-pulse text-indigo-600' : ''}`} />
                            </button>
                            <input
                                type="text"
                                placeholder={uploadingFile ? 'Uploading photo...' : 'Type message...'}
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                className="flex-1 bg-white border border-[#EBE8E2] rounded-xl px-4 py-2.5 text-xs text-stone-800 outline-none focus:border-indigo-400"
                            />
                            <button type="submit" className="p-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white font-bold transition cursor-pointer">
                              <Send className="w-4 h-4" />
                            </button>
                          </form>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-xs text-stone-400">Select member to message.</div>
                    )}
                  </div>
                </div>
            )}

            {/* TAB 6: TEAM DIRECTORY (GREEN/RED PUNCH CIRCLE, NO SALARY COLUMN, INFO BUTTON) */}
            {activeTab === 'employees' && (
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-2xl border border-[#EBE8E2] flex justify-between items-center gap-3 shadow-sm">
                    <input
                        type="text"
                        placeholder="Search by name, role, code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-80 px-4 py-2 text-xs bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl text-stone-800 outline-none focus:border-indigo-400"
                    />
                  </div>

                  <div className="bg-white border border-[#EBE8E2] rounded-2xl overflow-x-auto text-xs shadow-sm">
                    <table className="w-full text-left border-collapse text-stone-600 min-w-[700px]">
                      <thead>
                      <tr className="border-b border-[#EBE8E2] bg-[#F5F4F0]/60 text-[11px] font-bold text-stone-500 uppercase">
                        <th className="p-3.5">Member</th>
                        <th className="p-3.5">Code</th>
                        <th className="p-3.5">Department</th>
                        <th className="p-3.5">Visa Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBE8E2]">
                      {employees.map((emp) => {
                        const visaAlert = checkExpiry(emp.visa_expiry);
                        const passportAlert = checkExpiry(emp.passport_expiry);
                        const hasAlert = visaAlert || passportAlert;
                        const isPunchedIn = activePunchedInSet.has(emp.id);

                        return (
                            <tr key={emp.id} className="hover:bg-[#FBFBFA]">
                              <td className="p-3.5 flex items-center gap-3">
                                <RenderAvatar url={emp.avatar} name={emp.name} className="h-9 w-9 rounded-xl" />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-stone-900 block">{emp.name}</span>

                                    {/* Live Punch Status Dot: Green if IN, Red if OUT */}
                                    <span
                                        title={isPunchedIn ? 'Currently Clocked IN' : 'Clocked OUT / Off Shift'}
                                        className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                                            isPunchedIn ? 'bg-emerald-500 ring-2 ring-emerald-200' : 'bg-rose-500 ring-2 ring-rose-200'
                                        }`}
                                    />

                                    {hasAlert && (
                                        <span
                                            title={`Expires soon: ${visaAlert ? `Visa (${visaAlert.label})` : `Passport (${passportAlert.label})`}`}
                                            className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold shrink-0"
                                        >
                                    <span className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-pulse" />
                                    <span>{visaAlert ? 'Visa' : 'ID'} {visaAlert?.label || passportAlert?.label}</span>
                                  </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-stone-400">{emp.role}</span>
                                </div>
                              </td>
                              <td className="p-3.5 font-mono text-indigo-600 font-semibold">{emp.emp_code}</td>
                              <td className="p-3.5 text-stone-600">{emp.department}</td>
                              <td className="p-3.5">
                                <span className="text-stone-800 font-medium">{emp.visa_status || 'Citizen'}</span>
                                <span className="block text-[10px] text-stone-400">{emp.visa_expiry || 'Permanent'}</span>
                              </td>
                              <td className="p-3.5 text-right space-x-2">
                                {/* "Info" Button instead of Edit & without public salary */}
                                <button
                                    onClick={() => setViewingInfoEmployee(emp)}
                                    className="px-3 py-1.5 bg-[#F5F4F0] hover:bg-stone-200 text-stone-800 rounded-lg font-semibold transition cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Info className="w-3.5 h-3.5 text-stone-500" />
                                  <span>Info</span>
                                </button>
                                <button
                                    onClick={() => { setActiveTab('chat'); setSelectedChatEmp(emp); }}
                                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition cursor-pointer"
                                >
                                  Chat
                                </button>
                              </td>
                            </tr>
                        );
                      })}
                      </tbody>
                    </table>
                  </div>
                </div>
            )}

            {/* TAB 7: LEAVES */}
            {activeTab === 'leaves' && (
                <div className="bg-white border border-[#EBE8E2] rounded-2xl p-5 text-xs space-y-4 shadow-sm">
                  <h3 className="font-bold text-sm text-stone-900">Vacation & Medical Leave Requests</h3>
                  <table className="w-full text-left border-collapse text-stone-600">
                    <thead>
                    <tr className="border-b border-[#EBE8E2] bg-[#F5F4F0]/60 text-[11px] font-bold text-stone-500 uppercase">
                      <th className="p-3.5">Staff</th>
                      <th className="p-3.5">Dates</th>
                      <th className="p-3.5">Reason</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBE8E2]">
                    {leaveRequests.length === 0 ? (
                        <tr><td colSpan="5" className="text-center py-6 text-stone-400">No time off requests.</td></tr>
                    ) : (
                        leaveRequests.map((req) => (
                            <tr key={req.id} className="hover:bg-[#FBFBFA]">
                              <td className="p-3.5 font-bold text-stone-900">{req.employee_name}</td>
                              <td className="p-3.5">{req.start_date} → {req.end_date}</td>
                              <td className="p-3.5 italic text-stone-500">{req.reason}</td>
                              <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5F4F0] text-stone-700">{req.status}</span></td>
                              <td className="p-3.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {req.status === 'Pending' && (
                                      <>
                                        <button
                                            onClick={() => supabase.from('leave_requests').update({ status: 'Approved' }).eq('id', req.id).then(fetchData)}
                                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                                        >
                                          Approve
                                        </button>
                                        <button
                                            onClick={() => supabase.from('leave_requests').update({ status: 'Declined' }).eq('id', req.id).then(fetchData)}
                                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                                        >
                                          Decline
                                        </button>
                                      </>
                                  )}
                                  <button
                                      onClick={() => handleDeleteLeaveRequest(req.id)}
                                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded transition cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                        ))
                    )}
                    </tbody>
                  </table>
                </div>
            )}

            {/* TAB 8: REQUESTS */}
            {activeTab === 'requests' && (
                <div className="bg-white border border-[#EBE8E2] rounded-2xl p-5 text-xs space-y-4 shadow-sm">
                  <h3 className="font-bold text-sm text-stone-900">Salary Advances & Loan Inquiries</h3>
                  <table className="w-full text-left border-collapse text-stone-600">
                    <thead>
                    <tr className="border-b border-[#EBE8E2] bg-[#F5F4F0]/60 text-[11px] font-bold text-stone-500 uppercase">
                      <th className="p-3.5">Staff</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Amount</th>
                      <th className="p-3.5">Details</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBE8E2]">
                    {generalRequests.length === 0 ? (
                        <tr><td colSpan="6" className="text-center py-6 text-stone-400">No requests found.</td></tr>
                    ) : (
                        generalRequests.map((req) => (
                            <tr key={req.id} className="hover:bg-[#FBFBFA]">
                              <td className="p-3.5 font-bold text-stone-900">{req.employee_name}</td>
                              <td className="p-3.5 text-stone-700 font-medium">{req.category}</td>
                              <td className="p-3.5 font-mono font-bold text-emerald-700">{Number(req.amount).toLocaleString()} AED</td>
                              <td className="p-3.5 text-stone-500">{req.details}</td>
                              <td className="p-3.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5F4F0] text-stone-700">{req.status}</span></td>
                              <td className="p-3.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {req.status === 'Pending' && (
                                      <>
                                        <button
                                            onClick={() => supabase.from('general_requests').update({ status: 'Approved' }).eq('id', req.id).then(fetchData)}
                                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                                        >
                                          Approve
                                        </button>
                                        <button
                                            onClick={() => supabase.from('general_requests').update({ status: 'Declined' }).eq('id', req.id).then(fetchData)}
                                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                                        >
                                          Decline
                                        </button>
                                      </>
                                  )}
                                  <button
                                      onClick={() => handleDeleteGeneralRequest(req.id)}
                                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded transition cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                        ))
                    )}
                    </tbody>
                  </table>
                </div>
            )}

            {/* TAB 9: PAYROLL */}
            {activeTab === 'payroll' && (
                <div className="bg-white border border-[#EBE8E2] rounded-2xl p-5 text-xs shadow-sm">
                  <h3 className="font-bold text-sm text-stone-900 mb-1">Monthly Payroll Compensation</h3>
                  <p className="text-stone-400 mb-4">Formula: Daily Rate = Base Salary / 30. All values displayed in AED.</p>
                  <table className="w-full text-left border-collapse text-stone-600">
                    <thead>
                    <tr className="border-b border-[#EBE8E2] bg-[#F5F4F0]/60 text-[11px] font-bold text-stone-500 uppercase">
                      <th className="p-3.5">Staff</th>
                      <th className="p-3.5">Base Monthly</th>
                      <th className="p-3.5">Daily Rate</th>
                      <th className="p-3.5">Net Payout</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBE8E2]">
                    {employees.map((emp) => {
                      const base = parseFloat(emp.salary) || 0;
                      return (
                          <tr key={emp.id} className="hover:bg-[#FBFBFA]">
                            <td className="p-3.5 font-bold text-stone-900">{emp.name}</td>
                            <td className="p-3.5 font-mono">{base.toLocaleString()} AED</td>
                            <td className="p-3.5 font-mono text-stone-400">{(base / 30).toFixed(2)} AED/day</td>
                            <td className="p-3.5 font-mono font-bold text-emerald-700">{base.toLocaleString()} AED</td>
                          </tr>
                      );
                    })}
                    </tbody>
                  </table>
                </div>
            )}
          </main>
        </div>

        {/* MODAL 1: VIEW EMPLOYEE INFO DOSSIER */}
        {viewingInfoEmployee && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
              <div className="bg-white border border-[#EBE8E2] rounded-3xl w-full max-w-xl p-6 sm:p-8 space-y-5 my-8 text-xs max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-start border-b border-stone-100 pb-4">
                  <div className="flex items-center gap-3.5">
                    <RenderAvatar url={viewingInfoEmployee.avatar} name={viewingInfoEmployee.name} className="h-12 w-12 rounded-2xl" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-base text-stone-900">{viewingInfoEmployee.name}</h3>
                        <span
                            title={activePunchedInSet.has(viewingInfoEmployee.id) ? 'Currently Clocked IN' : 'Clocked OUT'}
                            className={`h-2.5 w-2.5 rounded-full ${
                                activePunchedInSet.has(viewingInfoEmployee.id) ? 'bg-emerald-500 ring-2 ring-emerald-200' : 'bg-rose-500 ring-2 ring-rose-200'
                            }`}
                        />
                      </div>
                      <p className="text-stone-400">{viewingInfoEmployee.role} • {viewingInfoEmployee.department}</p>
                    </div>
                  </div>
                  <button onClick={() => setViewingInfoEmployee(null)} className="p-1 rounded-lg hover:bg-stone-100 text-stone-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Confidential Compensation Badge */}
                <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Monthly Base Salary</span>
                    <span className="text-base font-bold font-mono text-stone-900">
                  {viewingInfoEmployee.salary ? `${Number(viewingInfoEmployee.salary).toLocaleString()} AED` : '0 AED'}
                </span>
                  </div>
                  <span className="text-[10px] text-amber-800 bg-amber-100 font-semibold px-2.5 py-1 rounded-lg">
                Daily: {viewingInfoEmployee.salary ? `${(Number(viewingInfoEmployee.salary) / 30).toFixed(2)} AED` : '0 AED'}
              </span>
                </div>

                {/* Employment & Identity Breakdown */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 bg-[#FBFBFA] p-3.5 rounded-2xl border border-[#EBE8E2]">
                    <div>
                      <span className="text-stone-400 block text-[10px]">Access Code</span>
                      <span className="font-mono font-bold text-indigo-600">{viewingInfoEmployee.emp_code}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Email</span>
                      <span className="font-medium text-stone-800">{viewingInfoEmployee.email}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Phone</span>
                      <span className="font-medium text-stone-800">{viewingInfoEmployee.phone || '--'}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Date of Birth</span>
                      <span className="font-medium text-stone-800">{viewingInfoEmployee.birth_date || '--'}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 bg-[#FBFBFA] p-3.5 rounded-2xl border border-[#EBE8E2]">
                    <div>
                      <span className="text-stone-400 block text-[10px]">National ID</span>
                      <span className="font-medium text-stone-800">{viewingInfoEmployee.national_id || '--'}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Passport No. & Expiry</span>
                      <span className="font-medium text-stone-800">
                    {viewingInfoEmployee.passport_number || '--'} ({viewingInfoEmployee.passport_expiry || 'Permanent'})
                  </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Visa Status & Expiry</span>
                      <span className="font-medium text-stone-800">
                    {viewingInfoEmployee.visa_status || 'Citizen'} ({viewingInfoEmployee.visa_expiry || 'Permanent'})
                  </span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Location</span>
                      <span className="font-medium text-stone-800">{viewingInfoEmployee.location || '--'}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 bg-[#FBFBFA] p-3.5 rounded-2xl border border-[#EBE8E2]">
                    <div>
                      <span className="text-stone-400 block text-[10px]">Work Schedule</span>
                      <span className="font-medium text-stone-800">{viewingInfoEmployee.work_schedule || '--'}</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Annual Leave Quota</span>
                      <span className="font-bold text-stone-800">{viewingInfoEmployee.leave_annual} Days</span>
                    </div>
                    <div>
                      <span className="text-stone-400 block text-[10px]">Sick Leave Quota</span>
                      <span className="font-bold text-stone-800">{viewingInfoEmployee.leave_sick} Days</span>
                    </div>
                  </div>
                </div>

                {/* Modal Bottom Actions */}
                <div className="flex justify-between items-center pt-3 border-t border-stone-100">
                  <button
                      type="button"
                      onClick={() => setViewingInfoEmployee(null)}
                      className="px-4 py-2 text-stone-500 hover:text-stone-900 font-medium cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                      type="button"
                      onClick={() => {
                        setEditingEmployee(viewingInfoEmployee);
                        setShowAddModal(true);
                        setViewingInfoEmployee(null);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Dossier</span>
                  </button>
                </div>
              </div>
            </div>
        )}

        {/* MODAL 2: ADD / EDIT EMPLOYEE ONBOARDING FORM */}
        {showAddModal && (
            <AddEditEmployeeModal
                employee={editingEmployee}
                onClose={() => { setShowAddModal(false); setEditingEmployee(null); }}
                onSave={handleSaveEmployee}
            />
        )}

        {/* MODAL 3: CREATE EVENT */}
        {showEventModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 text-xs">
              <div className="bg-white border border-[#EBE8E2] rounded-2xl w-full max-w-sm p-5 space-y-4 shadow-xl">
                <h3 className="font-bold text-sm text-stone-900">Add Company Event</h3>
                <form onSubmit={handleCreateEvent} className="space-y-3">
                  <div>
                    <label className="text-stone-500 block mb-1">Event Title</label>
                    <input required name="title" placeholder="e.g. Quarterly Sync..." className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-800 outline-none" />
                  </div>
                  <div>
                    <label className="text-stone-500 block mb-1">Date</label>
                    <input required type="date" name="event_date" className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-800 outline-none" />
                  </div>
                  <div>
                    <label className="text-stone-500 block mb-1">Type</label>
                    <select name="event_type" className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-800 outline-none">
                      <option value="Meeting">Meeting</option>
                      <option value="Review">Quarterly Review</option>
                      <option value="Team Event">Team Event</option>
                      <option value="Company Holiday">Company Holiday</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setShowEventModal(false)} className="px-3 py-1.5 text-stone-500">Cancel</button>
                    <button type="submit" className="px-4 py-1.5 bg-indigo-600 text-white font-semibold rounded-xl">Save</button>
                  </div>
                </form>
              </div>
            </div>
        )}

        {/* Toast Alert */}
        {toast && (
            <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl text-xs font-semibold shadow-lg bg-stone-900 text-white flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{toast.msg}</span>
            </div>
        )}
      </div>
  );
}

function AddEditEmployeeModal({ employee, onClose, onSave }) {
  const [form, setForm] = useState(
      employee || {
        emp_code: '',
        name: '',
        email: '',
        role: '',
        department: 'Engineering',
        location: '',
        phone: '',
        national_id: '',
        passport_number: '',
        passport_expiry: '',
        visa_status: '',
        visa_expiry: '',
        contract_type: '',
        work_schedule: '',
        weekends: '',
        salary: '',
        birth_date: '',
        avatar: '',
        leave_annual: 21,
        leave_sick: 14
      }
  );

  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarFileRef = useRef(null);

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `avatar_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName);

      setForm((prev) => ({ ...prev, avatar: publicUrlData.publicUrl }));
    } catch (err) {
      alert(err.message);
    } finally {
      setAvatarUploading(false);
    }
  };

  return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
        <div className="bg-white border border-[#EBE8E2] rounded-3xl w-full max-w-2xl p-6 sm:p-8 space-y-6 my-8 text-xs max-h-[90vh] overflow-y-auto shadow-2xl">
          <div className="flex justify-between items-center text-stone-900 border-b border-stone-100 pb-4">
            <div>
              <h3 className="font-bold text-base">{employee ? 'Edit Member Dossier' : 'New Member'}</h3>
              <p className="text-stone-400">Add New Member Information and Employment Terms</p>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-stone-100 text-stone-400"><X className="w-5 h-5" /></button>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="space-y-5">
            {/* Avatar Upload Container */}
            <div className="flex items-center gap-4 bg-[#FBFBFA] p-4 rounded-2xl border border-[#EBE8E2]">
              {form.avatar ? (
                  <img src={form.avatar} alt="Avatar" className="h-14 w-14 rounded-2xl object-cover ring-2 ring-indigo-500/20 shrink-0" />
              ) : (
                  <div className="h-14 w-14 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold flex items-center justify-center text-lg shrink-0">
                    {form.name ? form.name.charAt(0).toUpperCase() : <User className="w-6 h-6 text-indigo-400" />}
                  </div>
              )}
              <div>
                <input type="file" accept="image/*" ref={avatarFileRef} onChange={handleAvatarFile} className="hidden" />
                <button
                    type="button"
                    onClick={() => avatarFileRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#EBE8E2] text-stone-800 rounded-xl font-semibold shadow-sm hover:bg-[#F5F4F0] transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{avatarUploading ? 'Uploading...' : 'Choose photo from Device'}</span>
                </button>
                <p className="text-[10px] text-stone-400 mt-1">Accepts JPG, PNG, or WEBP photos</p>
              </div>
            </div>

            {/* Section: Personal Info */}
            <div>
              <span className="font-bold text-[11px] text-stone-400 uppercase tracking-wider block mb-2">Personal Identity</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Access Code</label>
                  <input required placeholder="employee code-101" value={form.emp_code} onChange={(e) => setForm({ ...form, emp_code: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 font-mono font-bold uppercase text-indigo-600 outline-none focus:border-indigo-400" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Full Legal Name</label>
                  <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none focus:border-indigo-400" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Email</label>
                  <input required type="email" placeholder="Email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none focus:border-indigo-400" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Date of Birth</label>
                  <input required type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none focus:border-indigo-400" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Phone Number</label>
                  <input type="text" placeholder="+971..." value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none focus:border-indigo-400" />
                </div>
              </div>
            </div>

            {/* Section: Legal Compliance & Travel */}
            <div className="border-t border-stone-100 pt-4">
              <span className="font-bold text-[11px] text-stone-400 uppercase tracking-wider block mb-2">Legal Information</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-stone-600 block mb-1">National ID</label>
                  <input placeholder="National ID No." value={form.national_id || ''} onChange={(e) => setForm({ ...form, national_id: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1">Passport Number</label>
                  <input placeholder="Passport No." value={form.passport_number || ''} onChange={(e) => setForm({ ...form, passport_number: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 font-mono outline-none" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1">Passport Expiry Date</label>
                  <input type="date" value={form.passport_expiry || ''} onChange={(e) => setForm({ ...form, passport_expiry: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="text-stone-600 block mb-1">Visa / Residence Permit</label>
                  <input placeholder="Visa Type / Citizen" value={form.visa_status || ''} onChange={(e) => setForm({ ...form, visa_status: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1">Visa Expiry Date</label>
                  <input type="date" value={form.visa_expiry || ''} onChange={(e) => setForm({ ...form, visa_expiry: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
              </div>
            </div>

            {/* Section: Employment Terms */}
            <div className="border-t border-stone-100 pt-4">
              <span className="font-bold text-[11px] text-stone-400 uppercase tracking-wider block mb-2">Employment Terms</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Job Role</label>
                  <input required placeholder="Software Engineer" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none focus:border-indigo-400" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Department</label>
                  <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none focus:border-indigo-400">
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 font-semibold">Monthly Salary (AED)</label>
                  <input required type="number" placeholder="50000" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 font-mono outline-none focus:border-indigo-400" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                <div>
                  <label className="text-stone-600 block mb-1">Location</label>
                  <input placeholder="Dubai, UAE" value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1">Work Schedule</label>
                  <input placeholder="09:00 - 18:00" value={form.work_schedule || ''} onChange={(e) => setForm({ ...form, work_schedule: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1">Contract Type</label>
                  <input placeholder="Full-Time Permanent" value={form.contract_type || ''} onChange={(e) => setForm({ ...form, contract_type: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
                </div>
              </div>
            </div>

            {/* Section: Leave Quotas */}
            <div className="grid grid-cols-2 gap-3 border-t border-stone-100 pt-4">
              <div>
                <label className="text-stone-600 block mb-1">Annual Leave (Days)</label>
                <input type="number" placeholder="21" value={form.leave_annual} onChange={(e) => setForm({ ...form, leave_annual: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
              </div>
              <div>
                <label className="text-stone-600 block mb-1">Sick Leave (Days)</label>
                <input type="number" placeholder="14" value={form.leave_sick} onChange={(e) => setForm({ ...form, leave_sick: e.target.value })} className="w-full bg-[#FBFBFA] border border-[#EBE8E2] rounded-xl p-2.5 text-stone-900 outline-none" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-stone-100">
              <button type="button" onClick={onClose} className="px-4 py-2.5 text-stone-500 hover:text-stone-900 font-medium cursor-pointer">Cancel</button>
              <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md shadow-indigo-600/20 transition cursor-pointer">
                Save Employee Information
              </button>
            </div>
          </form>
        </div>
      </div>
  );
}
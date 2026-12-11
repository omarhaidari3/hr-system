import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import {
    ShieldAlert,
    Key,
    UserPlus,
    Lock,
    Unlock,
    CheckCircle2,
    Trash2,
    Edit3,
    Search,
    Settings,
    RefreshCw,
    Coins,
    FileCheck2,
    Clock,
    MessageSquare,
    BarChart3,
    Users,
    Copy,
    Eye,
    X
} from 'lucide-react';

const DEPARTMENTS = ['Engineering', 'Operations', 'Finance', 'Design', 'Logistics', 'Support', 'Executive Board'];

const ROLE_PRESETS = {
    owner: {
        can_view_salaries: true,
        can_manage_team: true,
        can_approve_leaves: true,
        can_certify_documents: true,
        can_view_reports: true,
        can_access_chat: true,
        can_clock_shifts: true
    },
    ceo: {
        can_view_salaries: true,
        can_manage_team: true,
        can_approve_leaves: true,
        can_certify_documents: true,
        can_view_reports: true,
        can_access_chat: true,
        can_clock_shifts: false
    },
    hr_admin: {
        can_view_salaries: true,
        can_manage_team: true,
        can_approve_leaves: true,
        can_certify_documents: true,
        can_view_reports: true,
        can_access_chat: true,
        can_clock_shifts: true
    },
    manager: {
        can_view_salaries: false,
        can_manage_team: false,
        can_approve_leaves: true,
        can_certify_documents: false,
        can_view_reports: false,
        can_access_chat: true,
        can_clock_shifts: true
    },
    employee: {
        can_view_salaries: false,
        can_manage_team: false,
        can_approve_leaves: false,
        can_certify_documents: false,
        can_view_reports: false,
        can_access_chat: true,
        can_clock_shifts: true
    }
};

export default function MasterAdminPortal() {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingEmp, setEditingEmp] = useState(null);
    const [toast, setToast] = useState(null);

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(null), 3500);
    };

    const fetchRecords = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('employees')
            .select('*')
            .order('created_at', { ascending: false });

        if (!error) setEmployees(data || []);
        setLoading(false);
    };

    useEffect(() => {
        fetchRecords();
    }, []);

    const handleToggleActivation = async (id, currentStatus) => {
        const { error } = await supabase
            .from('employees')
            .update({ is_activated: !currentStatus })
            .eq('id', id);

        if (!error) {
            showToast(currentStatus ? 'Access code locked' : 'Access code reactivated');
            fetchRecords();
        }
    };

    const handleDelete = async (id, name) => {
        if (!confirm(`Permanently remove ${name} and revoke their code?`)) return;
        const { error } = await supabase.from('employees').delete().eq('id', id);
        if (!error) {
            showToast(`${name} deleted`);
            fetchRecords();
        }
    };

    const copyCode = (code) => {
        navigator.clipboard.writeText(code);
        showToast(`Access Code ${code} copied to clipboard!`);
    };

    const filtered = useMemo(() => {
        return employees.filter(
            (e) =>
                e.name.toLowerCase().includes(search.toLowerCase()) ||
                e.emp_code.toLowerCase().includes(search.toLowerCase()) ||
                e.email.toLowerCase().includes(search.toLowerCase()) ||
                e.department.toLowerCase().includes(search.toLowerCase())
        );
    }, [employees, search]);

    return (
        <div className="min-h-screen bg-[#F8F7F4] text-stone-800 antialiased font-sans p-6 sm:p-10">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Top Header */}
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-[#E8E5DF] p-6 rounded-3xl shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/20">
                            <ShieldAlert className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-black text-stone-900 tracking-tight">Provisioning & Permission Controller</h1>
                            <p className="text-xs text-stone-400">Generate unique employee access codes and configure portal visibility</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={fetchRecords}
                            className="p-2.5 bg-[#F8F7F4] hover:bg-stone-200 text-stone-600 rounded-xl transition cursor-pointer"
                            title="Refresh Records"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                        <button
                            onClick={() => { setEditingEmp(null); setShowModal(true); }}
                            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-indigo-600/20 transition cursor-pointer"
                        >
                            <UserPlus className="w-4 h-4" />
                            <span>Provision New User Code</span>
                        </button>
                    </div>
                </header>

                {/* Directory Controls */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white border border-[#E8E5DF] p-4 rounded-2xl shadow-sm">
                    <div className="relative w-full sm:w-96">
                        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                        <input
                            type="text"
                            placeholder="Search by code, legal name, email, department..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-[#F8F7F4] border border-[#E8E5DF] rounded-xl text-xs text-stone-800 outline-none focus:border-indigo-500"
                        />
                    </div>
                    <span className="text-xs font-mono text-stone-500">{filtered.length} Staff Keys Active</span>
                </div>

                {/* Main Permissions Matrix Table */}
                <div className="bg-white border border-[#E8E5DF] rounded-3xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse min-w-[950px]">
                            <thead>
                            <tr className="bg-[#FAF9F6] border-b border-[#E8E5DF] text-[11px] font-bold text-stone-500 uppercase">
                                <th className="p-4">Login Key (User Code)</th>
                                <th className="p-4">Staff Details</th>
                                <th className="p-4">System Tier</th>
                                <th className="p-4">Portal Visibility Matrix</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E8E5DF]">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-12 text-stone-400">
                                        No provisioned users found. Click "Provision New User Code" to add the first profile.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((emp) => {
                                    const p = emp.permissions || {};
                                    return (
                                        <tr key={emp.id} className="hover:bg-[#FAF9F6] transition">
                                            {/* Unique Access Code */}
                                            <td className="p-4">
                                                <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-xl text-xs">
                              {emp.emp_code}
                            </span>
                                                    <button
                                                        onClick={() => copyCode(emp.emp_code)}
                                                        className="p-1 text-stone-400 hover:text-stone-700 transition"
                                                        title="Copy Access Key"
                                                    >
                                                        <Copy className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>

                                            {/* Name & Dept */}
                                            <td className="p-4">
                                                <p className="font-bold text-stone-900">{emp.name}</p>
                                                <span className="text-[10px] text-stone-400">{emp.role} • {emp.department}</span>
                                            </td>

                                            {/* Tier */}
                                            <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                              emp.system_role === 'owner' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                                  emp.system_role === 'ceo' ? 'bg-purple-100 text-purple-900 border border-purple-300' :
                                      emp.system_role === 'hr_admin' ? 'bg-blue-100 text-blue-900 border border-blue-300' :
                                          emp.system_role === 'manager' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' :
                                              'bg-stone-100 text-stone-700'
                          }`}>
                            {emp.system_role}
                          </span>
                                            </td>

                                            {/* Visibility Feature Badges */}
                                            <td className="p-4">
                                                <div className="flex flex-wrap gap-1.5 max-w-sm">
                            <span className={`px-2 py-0.5 rounded text-[10px] flex items-center gap-1 ${p.can_view_salaries ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'bg-stone-100 text-stone-400'}`}>
                              <Coins className="w-3 h-3" /> Salaries
                            </span>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] flex items-center gap-1 ${p.can_certify_documents ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'bg-stone-100 text-stone-400'}`}>
                              <FileCheck2 className="w-3 h-3" /> Docs
                            </span>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] flex items-center gap-1 ${p.can_view_reports ? 'bg-purple-50 text-purple-700 font-semibold' : 'bg-stone-100 text-stone-400'}`}>
                              <BarChart3 className="w-3 h-3" /> Audits
                            </span>
                                                    <span className={`px-2 py-0.5 rounded text-[10px] flex items-center gap-1 ${p.can_manage_team ? 'bg-sky-50 text-sky-700 font-semibold' : 'bg-stone-100 text-stone-400'}`}>
                              <Users className="w-3 h-3" /> Team
                            </span>
                                                </div>
                                            </td>

                                            {/* Status */}
                                            <td className="p-4">
                                                <button
                                                    onClick={() => handleToggleActivation(emp.id, emp.is_activated)}
                                                    className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                                                        emp.is_activated
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                                                    }`}
                                                >
                                                    {emp.is_activated ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                                    <span>{emp.is_activated ? 'Active Key' : 'Locked'}</span>
                                                </button>
                                            </td>

                                            {/* Action Buttons */}
                                            <td className="p-4 text-right space-x-1.5">
                                                <button
                                                    onClick={() => { setEditingEmp(emp); setShowModal(true); }}
                                                    className="p-1.5 text-stone-500 hover:text-indigo-600 rounded-lg hover:bg-stone-100 transition"
                                                    title="Edit Permissions & Dossier"
                                                >
                                                    <Edit3 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(emp.id, emp.name)}
                                                    className="p-1.5 text-stone-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                                                    title="Revoke & Delete"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* PROVISIONING & PERMISSION CONFIGURATION MODAL */}
            {showModal && (
                <ProvisionModal
                    employee={editingEmp}
                    onClose={() => { setShowModal(false); setEditingEmp(null); }}
                    onSave={async (formData) => {
                        if (editingEmp) {
                            await supabase.from('employees').update(formData).eq('id', editingEmp.id);
                            showToast(`Updated permissions for ${formData.name}`);
                        } else {
                            await supabase.from('employees').insert([formData]);
                            showToast(`Generated access code for ${formData.name}`);
                        }
                        setShowModal(false);
                        setEditingEmp(null);
                        fetchRecords();
                    }}
                />
            )}

            {/* Toast Alert */}
            {toast && (
                <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl text-xs font-bold shadow-xl bg-stone-900 text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{toast}</span>
                </div>
            )}
        </div>
    );
}

function ProvisionModal({ employee, onClose, onSave }) {
    const generateCode = (tier = 'employee') => {
        const prefix = tier === 'owner' ? 'OWN' : tier === 'ceo' ? 'CEO' : tier === 'hr_admin' ? 'HR' : tier === 'manager' ? 'MGR' : 'EMP';
        const rand = Math.floor(1000 + Math.random() * 9000);
        return `${prefix}-${rand}`;
    };

    const [form, setForm] = useState(
        employee || {
            emp_code: generateCode('employee'),
            name: '',
            email: '',
            role: '',
            department: 'Engineering',
            system_role: 'employee',
            salary: '',
            is_activated: true,
            permissions: ROLE_PRESETS.employee
        }
    );

    const handleRoleChange = (role) => {
        setForm((prev) => ({
            ...prev,
            system_role: role,
            emp_code: employee ? prev.emp_code : generateCode(role),
            permissions: ROLE_PRESETS[role] || prev.permissions
        }));
    };

    const handleTogglePermission = (key) => {
        setForm((prev) => ({
            ...prev,
            permissions: {
                ...prev.permissions,
                [key]: !prev.permissions[key]
            }
        }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white border border-[#E8E5DF] rounded-3xl w-full max-w-xl p-6 sm:p-8 space-y-6 my-8 text-xs max-h-[92vh] overflow-y-auto shadow-2xl">
                <div className="flex justify-between items-center border-b border-stone-100 pb-4">
                    <div>
                        <h3 className="font-bold text-base text-stone-900">
                            {employee ? 'Edit Staff Permissions' : 'Provision User Access Key'}
                        </h3>
                        <p className="text-stone-400">Configure credentials and define what modules this user can see</p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-lg text-stone-400 hover:bg-stone-100"><X className="w-5 h-5" /></button>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); onSave(form); }} className="space-y-5">
                    {/* Key Code Display */}
                    <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-2xl flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 block">Assigned Portal Access Key</span>
                            <span className="font-mono text-lg font-black text-indigo-950">{form.emp_code}</span>
                        </div>
                        {!employee && (
                            <button
                                type="button"
                                onClick={() => setForm((prev) => ({ ...prev, emp_code: generateCode(prev.system_role) }))}
                                className="px-3 py-1.5 bg-white border border-indigo-200 text-indigo-700 rounded-xl font-bold shadow-sm"
                            >
                                Regenerate
                            </button>
                        )}
                    </div>

                    {/* Identity Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-stone-600 block mb-1 font-semibold">Full Legal Name</label>
                            <input
                                required
                                placeholder="e.g. John Doe"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="w-full bg-[#FAF9F6] border border-[#E8E5DF] rounded-xl p-2.5 text-stone-800 outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-stone-600 block mb-1 font-semibold">Official Email</label>
                            <input
                                required
                                type="email"
                                placeholder="name@company.com"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                className="w-full bg-[#FAF9F6] border border-[#E8E5DF] rounded-xl p-2.5 text-stone-800 outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="text-stone-600 block mb-1 font-semibold">Designation (Role)</label>
                            <input
                                required
                                placeholder="Software Engineer"
                                value={form.role}
                                onChange={(e) => setForm({ ...form, role: e.target.value })}
                                className="w-full bg-[#FAF9F6] border border-[#E8E5DF] rounded-xl p-2.5 text-stone-800 outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-stone-600 block mb-1 font-semibold">Department</label>
                            <select
                                value={form.department}
                                onChange={(e) => setForm({ ...form, department: e.target.value })}
                                className="w-full bg-[#FAF9F6] border border-[#E8E5DF] rounded-xl p-2.5 text-stone-800 outline-none"
                            >
                                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-stone-600 block mb-1 font-semibold">Monthly Salary (AED)</label>
                            <input
                                required
                                type="number"
                                placeholder="30000"
                                value={form.salary}
                                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                                className="w-full bg-[#FAF9F6] border border-[#E8E5DF] rounded-xl p-2.5 font-mono text-stone-800 outline-none"
                            />
                        </div>
                    </div>

                    {/* System Role Preset */}
                    <div>
                        <label className="text-stone-600 block mb-1 font-semibold">System Tier (Applies Preset Clearance)</label>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {['employee', 'manager', 'hr_admin', 'ceo', 'owner'].map((tier) => (
                                <button
                                    key={tier}
                                    type="button"
                                    onClick={() => handleRoleChange(tier)}
                                    className={`py-2 px-1 rounded-xl text-center font-bold uppercase text-[10px] border transition ${
                                        form.system_role === tier
                                            ? 'bg-indigo-600 border-indigo-600 text-white'
                                            : 'bg-[#FAF9F6] border-[#E8E5DF] text-stone-600 hover:border-stone-400'
                                    }`}
                                >
                                    {tier}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Granular Permission Toggles */}
                    <div className="border-t border-stone-100 pt-4 space-y-3">
            <span className="font-bold text-[11px] text-stone-400 uppercase tracking-wider block">
              Granular Feature Visibility Controls
            </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {[
                                { key: 'can_view_salaries', label: 'View All Staff Salaries', desc: 'Can inspect compensation numbers and totals' },
                                { key: 'can_certify_documents', label: 'Certify & Issue Letters', desc: 'Can sign and certify official NOCs and certificates' },
                                { key: 'can_approve_leaves', label: 'Approve Vacation Requests', desc: 'Can approve or decline leave submissions' },
                                { key: 'can_view_reports', label: 'Audit & Analytics Access', desc: 'Can view gross burn rate and department share' },
                                { key: 'can_manage_team', label: 'Edit Member Dossiers', desc: 'Can edit visas, passports, and employee details' },
                                { key: 'can_clock_shifts', label: 'Clock-in Terminal', desc: 'Enable shift punch recording terminal' }
                            ].map((item) => (
                                <div
                                    key={item.key}
                                    onClick={() => handleTogglePermission(item.key)}
                                    className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition select-none ${
                                        form.permissions?.[item.key]
                                            ? 'bg-indigo-50/50 border-indigo-300'
                                            : 'bg-[#FAF9F6] border-[#E8E5DF]'
                                    }`}
                                >
                                    <div className="pr-2">
                                        <p className={`font-bold ${form.permissions?.[item.key] ? 'text-indigo-900' : 'text-stone-700'}`}>
                                            {item.label}
                                        </p>
                                        <span className="text-[10px] text-stone-400 leading-tight block">{item.desc}</span>
                                    </div>
                                    <div className={`h-5 w-5 rounded-lg flex items-center justify-center shrink-0 border ${
                                        form.permissions?.[item.key] ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-stone-300 bg-white'
                                    }`}>
                                        {form.permissions?.[item.key] && <CheckCircle2 className="w-3.5 h-3.5" />}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-3 border-t border-stone-100">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-stone-500 font-semibold">Cancel</button>
                        <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md">
                            Save & Authorize Key
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
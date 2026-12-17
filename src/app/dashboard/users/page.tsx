'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  Users, UserPlus, Shield, CheckCircle2, Search, RefreshCw, Edit3,
  KeyRound, X, Trash2, Mail, Phone, Building2,
} from 'lucide-react';

type AccessRole = 'Employee' | 'DeptHead' | 'SuperAdmin';
type Department = 'HR' | 'Finance' | 'Marketing' | 'Sales' | 'Operations';

interface UserRecord {
  id: string;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  phone: string | null;
  department: string | null;
  department_type: string;
  role: string;
  user_role: AccessRole;
  status: string;
  created_at?: string;
}

const departments: Department[] = ['Sales', 'Marketing', 'Operations', 'HR', 'Finance'];
const displayRole = (role: string) => role === 'DeptHead' ? 'Department Lead' : role === 'SuperAdmin' ? 'Super Admin' : 'Employee';
const isActive = (user: UserRecord) => user.status === 'Active';

export default function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState<Department>('Sales');
  const [accessRole, setAccessRole] = useState<AccessRole>('Employee');
  const [password, setPassword] = useState('');

  const [editing, setEditing] = useState<UserRecord | null>(null);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDepartment, setEditDepartment] = useState<Department>('Sales');
  const [editAccessRole, setEditAccessRole] = useState<AccessRole>('Employee');
  const [editActive, setEditActive] = useState(true);

  const [passwordUser, setPasswordUser] = useState<UserRecord | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/users', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load users.');
      setUsers(Array.isArray(result.data) ? result.data : []);
      setIsAdmin(Boolean(result.currentUser?.isAdmin));
      setCurrentUserId(result.currentUser?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadUsers(); }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesDepartment = departmentFilter === 'ALL' || user.department_type === departmentFilter;
      const searchable = [user.name, user.email, user.department_type, displayRole(user.user_role)]
        .join(' ')
        .toLowerCase();
      return matchesDepartment && (!query || searchable.includes(query));
    });
  }, [users, search, departmentFilter]);

  const resetCreateForm = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setDepartment('Sales');
    setAccessRole('Employee');
    setPassword('');
  };

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || null,
          department,
          department_type: department,
          user_role: accessRole,
          role: accessRole === 'SuperAdmin' ? 'Admin' : accessRole === 'DeptHead' ? 'Manager' : 'Sales',
          password,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to create employee.');
      setShowCreate(false);
      resetCreateForm();
      setNotice('Employee account created successfully.');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create employee.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (user: UserRecord) => {
    setEditing(user);
    setEditFirstName(user.first_name);
    setEditLastName(user.last_name);
    setEditEmail(user.email);
    setEditPhone(user.phone || '');
    setEditDepartment((departments.includes(user.department_type as Department) ? user.department_type : 'Sales') as Department);
    setEditAccessRole(user.user_role);
    setEditActive(isActive(user));
    setError('');
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editing.id,
          first_name: editFirstName.trim(),
          last_name: editLastName.trim(),
          email: editEmail.trim().toLowerCase(),
          phone: editPhone.trim() || null,
          department: editDepartment,
          department_type: editDepartment,
          user_role: editAccessRole,
          role: editAccessRole === 'SuperAdmin' ? 'Admin' : editAccessRole === 'DeptHead' ? 'Manager' : 'Sales',
          status: editActive ? 'Active' : 'Terminated',
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update employee.');
      setEditing(null);
      setNotice('Employee account updated successfully.');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update employee.');
    } finally {
      setSaving(false);
    }
  };

  const updatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!passwordUser) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: passwordUser.id, password: newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update password.');
      setPasswordUser(null);
      setNewPassword('');
      setNotice('Password updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const deactivateUser = async (user: UserRecord) => {
    if (user.id === currentUserId) {
      setError('You cannot deactivate the account you are currently using.');
      return;
    }
    if (!window.confirm(`Deactivate ${user.name}? They will no longer be able to sign in.`)) return;
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to deactivate employee.');
      setNotice('Employee account deactivated.');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to deactivate employee.');
    }
  };

  const activeCount = users.filter(isActive).length;
  const departmentCount = new Set(users.map((user) => user.department_type)).size;
  const accessRoleCount = users.filter((user) => user.user_role !== 'Employee').length;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">People &amp; Permissions</h1>
            <p className="mt-1 text-sm text-slate-500">Manage employee accounts, departments and access roles.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void loadUsers()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button onClick={() => { setError(''); setNotice(''); setShowCreate(true); }} className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700">
              <UserPlus className="h-4 w-4" /> Add employee
            </button>
          </div>
        </header>

        {error && <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X className="h-4 w-4" /></button></div>}
        {notice && <div role="status" className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-900">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notice"><X className="h-4 w-4" /></button></div>}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard icon={<Users className="h-4 w-4" />} label="Total employees" value={users.length} />
          <SummaryCard icon={<CheckCircle2 className="h-4 w-4" />} label="Active accounts" value={activeCount} />
          <SummaryCard icon={<Shield className="h-4 w-4" />} label="Elevated access" value={accessRoleCount} />
          <SummaryCard icon={<Building2 className="h-4 w-4" />} label="Departments" value={departmentCount} />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, email, department or role" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-teal-600" />
            </div>
            <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
              <option value="ALL">All departments</option>
              {departments.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <span className="text-sm text-slate-500">{filteredUsers.length} records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Access</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-slate-500">Loading employee accounts…</td></tr>
                ) : filteredUsers.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-slate-500">No employee accounts match this view.</td></tr>
                ) : filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{user.name}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{user.email}</span>
                        {user.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{user.phone}</span>}
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-700">{user.department_type}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">{displayRole(user.user_role)}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${isActive(user) ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-600'}`}>{isActive(user) ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(user)} title="Edit employee" aria-label={`Edit ${user.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><Edit3 className="h-4 w-4" /></button>
                        <button onClick={() => { setError(''); setPasswordUser(user); }} title="Reset password" aria-label={`Reset password for ${user.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><KeyRound className="h-4 w-4" /></button>
                        {isAdmin && <button onClick={() => void deactivateUser(user)} disabled={user.id === currentUserId || !isActive(user)} title="Deactivate employee" aria-label={`Deactivate ${user.name}`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showCreate && (
        <Modal title="Create employee account" onClose={() => setShowCreate(false)}>
          <form onSubmit={createUser} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="First name"><input required value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" className={inputClass} /></FormField>
              <FormField label="Last name"><input required value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" className={inputClass} /></FormField>
            </div>
            <FormField label="Work email"><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className={inputClass} /></FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Department"><select value={department} onChange={(event) => setDepartment(event.target.value as Department)} className={inputClass}>{departments.map((value) => <option key={value}>{value}</option>)}</select></FormField>
              <FormField label="Access role"><select value={accessRole} onChange={(event) => setAccessRole(event.target.value as AccessRole)} className={inputClass}><option value="Employee">Employee</option>{isAdmin && <><option value="DeptHead">Department Lead</option><option value="SuperAdmin">Super Admin</option></>}</select></FormField>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Phone (optional)"><input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" className={inputClass} /></FormField>
              <FormField label="Initial password"><input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className={inputClass} /></FormField>
            </div>
            <ModalActions onCancel={() => setShowCreate(false)} saving={saving} submitLabel="Create account" />
          </form>
        </Modal>
      )}

      {editing && (
        <Modal title={`Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <form onSubmit={saveEdit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="First name"><input required value={editFirstName} onChange={(event) => setEditFirstName(event.target.value)} className={inputClass} /></FormField>
              <FormField label="Last name"><input required value={editLastName} onChange={(event) => setEditLastName(event.target.value)} className={inputClass} /></FormField>
            </div>
            <FormField label="Work email"><input required type="email" value={editEmail} onChange={(event) => setEditEmail(event.target.value)} className={inputClass} /></FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Department"><select value={editDepartment} onChange={(event) => setEditDepartment(event.target.value as Department)} className={inputClass}>{departments.map((value) => <option key={value}>{value}</option>)}</select></FormField>
              <FormField label="Access role"><select value={editAccessRole} onChange={(event) => setEditAccessRole(event.target.value as AccessRole)} className={inputClass}><option value="Employee">Employee</option>{isAdmin && <><option value="DeptHead">Department Lead</option><option value="SuperAdmin">Super Admin</option></>}</select></FormField>
            </div>
            <FormField label="Phone (optional)"><input value={editPhone} onChange={(event) => setEditPhone(event.target.value)} className={inputClass} /></FormField>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={editActive} onChange={(event) => setEditActive(event.target.checked)} className="h-4 w-4 rounded border-slate-300" /> Account active</label>
            <ModalActions onCancel={() => setEditing(null)} saving={saving} submitLabel="Save changes" />
          </form>
        </Modal>
      )}

      {passwordUser && (
        <Modal title={`Reset password · ${passwordUser.name}`} onClose={() => setPasswordUser(null)}>
          <form onSubmit={updatePassword} className="space-y-4">
            <FormField label="New password"><input required minLength={8} type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" className={inputClass} /></FormField>
            <p className="text-xs text-slate-500">Use at least 8 characters. The password is stored as a salted hash.</p>
            <ModalActions onCancel={() => setPasswordUser(null)} saving={saving} submitLabel="Update password" />
          </form>
        </Modal>
      )}
    </main>
  );
}

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100';

function SummaryCard({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-3 inline-flex rounded-lg bg-indigo-50 p-2 text-indigo-700">{icon}</div><div className="text-2xl font-extrabold text-slate-900">{value}</div><div className="mt-1 text-sm text-slate-500">{label}</div></div>;
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5 text-xs font-bold text-slate-600"><span>{label}</span>{children}</label>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"><div className="my-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl"><div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-3"><h2 className="text-lg font-extrabold text-slate-900">{title}</h2><button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"><X className="h-5 w-5" /></button></div>{children}</div></div>;
}

function ModalActions({ onCancel, saving, submitLabel }: { onCancel: () => void; saving: boolean; submitLabel: string }) {
  return <div className="flex justify-end gap-2 border-t border-slate-200 pt-4"><button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">{saving ? 'Saving…' : submitLabel}</button></div>;
}

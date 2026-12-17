'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Role, type RoleType } from '@/types/crm';
import {
  LayoutDashboard, Target, FolderKanban, Ticket, LogOut, Menu, X, User,
  Shield, Briefcase, Users, PanelLeftClose, PanelLeftOpen, Bell, Search,
  Megaphone, DollarSign, Cog, ListTodo, Building2,
} from 'lucide-react';

type Department = 'HR' | 'Finance' | 'Marketing' | 'Sales' | 'Operations';
interface ActiveUser {
  id: string | null;
  name: string;
  role: RoleType;
  department: Department;
}

function readCookie(name: string) {
  const prefix = `${name}=`;
  const entry = document.cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

function roleFromCookie(value: string | null): RoleType {
  const role = (value ?? '').toUpperCase().replace(/[\s-]/g, '_');
  if (role === 'SUPERADMIN' || role === 'SUPER_ADMIN' || role === 'ADMIN') return Role.ADMIN;
  if (role === 'DEPTHEAD' || role === 'DEPT_HEAD' || role === 'MANAGER') return Role.MANAGER;
  if (role === 'EMPLOYEE') return Role.EMPLOYEE;
  if (role === 'USER') return Role.USER;
  return Role.EMPLOYEE;
}

function departmentFromCookie(value: string | null): Department {
  return (['HR', 'Finance', 'Marketing', 'Sales', 'Operations'].includes(value ?? '')
    ? value
    : 'Sales') as Department;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<ActiveUser>({
    id: null,
    name: 'CRM User',
    role: Role.EMPLOYEE,
    department: 'Sales',
  });
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const MIN_WIDTH = 220;
  const MAX_WIDTH = 450;
  const COLLAPSED_WIDTH = 80;

  useEffect(() => {
    setIsMounted(true);
    const role = roleFromCookie(readCookie('user_role'));
    const department = departmentFromCookie(readCookie('user_department'));
    const id = readCookie('employee_id');
    setUser((current) => ({
      ...current,
      id,
      role,
      department,
      name: role === Role.ADMIN ? 'Super Admin' : current.name,
    }));
  }, []);

  const startResizing = useCallback((event: ReactMouseEvent) => {
    event.preventDefault();
    if (!isCollapsed) setIsResizing(true);
  }, [isCollapsed]);

  const stopResizing = useCallback(() => setIsResizing(false), []);

  const resize = useCallback((event: MouseEvent) => {
    if (isResizing) setSidebarWidth(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, event.clientX)));
  }, [isResizing]);

  useEffect(() => {
    if (!isResizing) return;
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing, resize, stopResizing]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const menuItems = [
    { name: 'Overview', path: '/dashboard/overview', icon: LayoutDashboard, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE, Role.USER] },
    { name: 'Department Center', path: '/dashboard/departments', icon: Building2, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Leads Management', path: '/dashboard/leads', icon: Target, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Marketing', path: '/dashboard/marketing', icon: Megaphone, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Sales Pipeline', path: '/dashboard/sales', icon: Target, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Finance', path: '/dashboard/finance', icon: DollarSign, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Operations', path: '/dashboard/operations', icon: Cog, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Department Tasks', path: '/dashboard/tasks', icon: ListTodo, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'HR & Staff', path: '/dashboard/hr', icon: Users, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'IT Projects', path: '/dashboard/projects', icon: FolderKanban, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE] },
    { name: 'Service Tickets', path: '/dashboard/tickets', icon: Ticket, roles: [Role.ADMIN, Role.MANAGER, Role.EMPLOYEE, Role.USER] },
    { name: 'User Management', path: '/dashboard/users', icon: Users, roles: [Role.ADMIN, Role.MANAGER] },
  ];

  const visibleMenuItems = menuItems.filter((item) => item.roles.includes(user.role));
  const roleInfo = user.role === Role.ADMIN
    ? { label: 'Super Admin', sub: 'Full System Control', icon: Shield }
    : user.role === Role.MANAGER
      ? { label: `${user.department} Lead`, sub: 'Department Head', icon: Briefcase }
      : { label: `${user.department} Employee`, sub: `${user.department} Staff`, icon: User };
  const RoleIcon = roleInfo.icon;
  const currentSidebarWidth = isCollapsed ? COLLAPSED_WIDTH : sidebarWidth;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-800 antialiased lg:flex-row">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="4Biz CRM" width={36} height={36} />
          <b>4Biz CRM</b>
        </div>
        <button onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Toggle navigation" className="rounded-lg p-2 hover:bg-slate-100">
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {mobileMenuOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />}

      <aside
        style={isMounted && typeof window !== 'undefined' && window.innerWidth >= 1024 ? { width: `${currentSidebarWidth}px` } : undefined}
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col border-r bg-white shadow-md transition-transform lg:sticky lg:translate-x-0 ${mobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'} ${isResizing ? 'select-none' : ''}`}
      >
        {!isCollapsed && <div onMouseDown={startResizing} className="absolute right-0 top-0 hidden h-full w-2 cursor-col-resize lg:block" />}
        <div className="flex items-center gap-3 border-b p-5">
          <Image src="/logo.png" alt="4Biz CRM" width={40} height={40} />
          {!isCollapsed && <div><b className="text-lg">4Biz <span className="text-teal-600">CRM</span></b><div className="text-[10px] uppercase text-teal-700">Enterprise Suite</div></div>}
          <button className="ml-auto hidden rounded-lg p-1 hover:bg-slate-100 lg:block" onClick={() => setIsCollapsed((value) => !value)} aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {isCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-3 rounded-xl border bg-slate-50 p-3">
            <RoleIcon className="h-5 w-5 shrink-0 text-teal-600" />
            {!isCollapsed && <div><b className="text-xs">{roleInfo.label}</b><div className="text-[10px] text-slate-500">{roleInfo.sub}</div></div>}
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {visibleMenuItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
            return <Link key={item.path} href={item.path} onClick={() => setMobileMenuOpen(false)} title={isCollapsed ? item.name : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold ${isCollapsed ? 'justify-center' : ''} ${active ? 'bg-teal-600 text-white' : 'hover:bg-slate-100'}`}>
              <Icon className="h-4 w-4 shrink-0" />{!isCollapsed && item.name}
            </Link>;
          })}
        </nav>

        <div className="border-t p-4">
          <button onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold hover:bg-slate-50">
            <LogOut className="h-4 w-4 text-rose-600" />{!isCollapsed && 'Sign Out Workspace'}
          </button>
        </div>
      </aside>

      <div className="min-h-screen min-w-0 flex-1">
        <header className="sticky top-0 z-30 hidden items-center border-b bg-white px-6 py-3 lg:flex">
          <div className="flex w-80 items-center rounded-xl bg-slate-100 px-3 py-2">
            <Search className="mr-2 h-4 w-4 text-slate-400" />
            <input placeholder="Search leads, departments, employees…" aria-label="Search CRM" className="w-full bg-transparent text-xs outline-none" />
          </div>
          <div className="ml-auto flex items-center gap-3 text-xs text-slate-500">
            <span>{roleInfo.label}</span><Bell className="h-5 w-5" />
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

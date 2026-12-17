import { NextResponse } from 'next/server';
import type { DepartmentType, EmployeeRole, EmployeeStatus, Prisma, UserRole } from '@prisma/client';
import { getAuthContext, isDepartmentHead } from '@/lib/department-auth';
import { hashPassword } from '@/lib/password';
import { prisma } from '@/lib/prisma';
import { databaseWriteErrorMessage } from '@/lib/database-error';

const publicFields = {
  id: true,
  first_name: true,
  last_name: true,
  email: true,
  phone: true,
  department: true,
  job_title: true,
  role: true,
  status: true,
  hire_date: true,
  user_role: true,
  department_type: true,
  avatar_url: true,
  reports_to_id: true,
  employee_code: true,
  work_location: true,
  joined_at: true,
  notes: true,
  created_at: true,
} as const;

const departments = ['HR', 'Finance', 'Marketing', 'Sales', 'Operations'] as const;
const userRoles = ['SuperAdmin', 'DeptHead', 'Employee'] as const;
const employeeRoles = ['Admin', 'Manager', 'Sales', 'Support', 'Developer'] as const;
const employeeStatuses = ['Active', 'OnLeave', 'Terminated'] as const;

function parseUserRole(value: unknown, fallback: UserRole = 'Employee'): UserRole | null {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toUpperCase().replace(/[\s-]/g, '_');
  if (['EMPLOYEE', 'USER'].includes(normalized)) return 'Employee';
  if (['DEPTHEAD', 'DEPT_HEAD', 'DEPARTMENT_LEAD', 'MANAGER', 'ADMIN'].includes(normalized)) return 'DeptHead';
  if (['SUPERADMIN', 'SUPER_ADMIN'].includes(normalized)) return 'SuperAdmin';
  return null;
}

function parseEmployeeRole(value: unknown, fallback: EmployeeRole): EmployeeRole | null {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim();
  return employeeRoles.includes(normalized as EmployeeRole) ? (normalized as EmployeeRole) : null;
}

function parseStatus(value: unknown, fallback: EmployeeStatus = 'Active'): EmployeeStatus | null {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'active') return 'Active';
  if (normalized === 'inactive' || normalized === 'terminated') return 'Terminated';
  if (normalized === 'onleave' || normalized === 'on leave') return 'OnLeave';
  return null;
}

function canManageTarget(ctx: Awaited<ReturnType<typeof getAuthContext>>, department: string | null) {
  return ctx.isAdmin || (isDepartmentHead(ctx) && !!ctx.department && ctx.department === department);
}

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function toPublicUser<T extends { first_name: string; last_name: string }>(user: T) {
  return { ...user, name: [user.first_name, user.last_name].filter(Boolean).join(' ').trim() };
}

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return jsonError('Unauthorized', 401);

  try {
    const users = await prisma.employees.findMany({
      where: ctx.isAdmin ? undefined : { department_type: ctx.department as DepartmentType },
      select: publicFields,
      orderBy: { created_at: 'desc' },
    });

    return NextResponse.json({
      data: users.map(toPublicUser),
      currentUser: { id: ctx.employeeId, role: ctx.userRole, department: ctx.department, isAdmin: ctx.isAdmin },
    });
  } catch (error) {
    console.error('Unable to load CRM users', error);
    return jsonError('Unable to load users.', 500);
  }
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return jsonError('Unauthorized', 401);

  const body = await readBody(request);
  if (!body) return jsonError('Invalid JSON body.');

  const department = String(body.department_type ?? body.department ?? ctx.department ?? '').trim();
  if (!departments.includes(department as (typeof departments)[number])) {
    return jsonError('Choose a valid department: HR, Finance, Marketing, Sales or Operations.');
  }
  if (!canManageTarget(ctx, department)) return jsonError('You can only manage users in your department.', 403);

  const userRole = parseUserRole(body.user_role ?? body.accessRole ?? body.role);
  if (!userRole) return jsonError('Choose a valid access role.');
  if (!ctx.isAdmin && userRole !== 'Employee') {
    return jsonError('Department leads can create employee accounts only.', 403);
  }

  const employeeRoleFallback: EmployeeRole = userRole === 'SuperAdmin' ? 'Admin' : userRole === 'DeptHead' ? 'Manager' : 'Sales';
  const employeeRole = parseEmployeeRole(body.employee_role ?? body.jobRole ?? body.role, employeeRoleFallback)
    ?? employeeRoleFallback;

  const firstName = String(body.first_name ?? '').trim();
  const lastName = String(body.last_name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const phone = String(body.phone ?? '').trim();
  const password = String(body.password ?? '');

  if (!firstName || !lastName) return jsonError('First name and last name are required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError('Enter a valid email address.');
  if (password.length < 8) return jsonError('Set an initial password with at least 8 characters.');

  const status = parseStatus(body.status);
  if (!status) return jsonError('Choose a valid account status.');

  try {
    const { hash, salt } = await hashPassword(password);
    const data = await prisma.employees.create({
      data: {
        first_name: firstName,
        last_name: lastName,
        email,
        phone: phone || null,
        department,
        department_type: department as DepartmentType,
        job_title: typeof body.job_title === 'string' ? body.job_title.trim() || null : null,
        role: employeeRole,
        user_role: userRole,
        status,
        password: null,
        password_hash: hash,
        password_salt: salt,
        reports_to_id: typeof body.reports_to_id === 'string' ? body.reports_to_id : ctx.employeeId,
        employee_code: typeof body.employee_code === 'string' ? body.employee_code.trim() || null : null,
        work_location: typeof body.work_location === 'string' ? body.work_location.trim() || null : null,
        notes: typeof body.notes === 'string' ? body.notes.trim() || null : null,
      } as unknown as Prisma.employeesCreateInput,
      select: publicFields,
    });
    return NextResponse.json({ data: toPublicUser(data) }, { status: 201 });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return jsonError('An account with this email address already exists.', 409);
    }
    console.error('Unable to create CRM user', error);
    return jsonError(databaseWriteErrorMessage(error, 'Unable to create user. Check the account details and try again.'), 400);
  }
}

export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return jsonError('Unauthorized', 401);

  const body = await readBody(request);
  if (!body) return jsonError('Invalid JSON body.');

  const id = String(body.id ?? '').trim();
  if (!id) return jsonError('User id is required.');

  try {
    const existing = await prisma.employees.findUnique({
      where: { id },
      select: { id: true, department_type: true, user_role: true, role: true },
    });
    if (!existing) return jsonError('User not found.', 404);

    const nextDepartment = String(body.department_type ?? body.department ?? existing.department_type);
    if (!departments.includes(nextDepartment as (typeof departments)[number])) return jsonError('Choose a valid department.');
    if (!canManageTarget(ctx, existing.department_type) || !canManageTarget(ctx, nextDepartment)) {
      return jsonError('You can only manage users in your department.', 403);
    }

    const updates: Record<string, unknown> = {};
    if (body.first_name !== undefined) updates.first_name = String(body.first_name).trim();
    if (body.last_name !== undefined) updates.last_name = String(body.last_name).trim();
    if (body.email !== undefined) {
      const email = String(body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError('Enter a valid email address.');
      updates.email = email;
    }
    if (body.phone !== undefined) updates.phone = String(body.phone).trim() || null;
    if (body.department !== undefined || body.department_type !== undefined) {
      updates.department = nextDepartment;
      updates.department_type = nextDepartment as DepartmentType;
    }
    if (body.job_title !== undefined) updates.job_title = String(body.job_title).trim() || null;
    if (body.role !== undefined || body.employee_role !== undefined) {
      const employeeRole = parseEmployeeRole(body.employee_role ?? body.role, existing.role);
      if (!employeeRole) return jsonError('Choose a valid job role.');
      updates.role = employeeRole;
    }
    if (body.user_role !== undefined || body.accessRole !== undefined) {
      const nextRole = parseUserRole(body.user_role ?? body.accessRole, existing.user_role);
      if (!nextRole) return jsonError('Choose a valid access role.');
      if (!ctx.isAdmin && nextRole !== 'Employee') return jsonError('Department leads cannot elevate account privileges.', 403);
      updates.user_role = nextRole;
    }
    if (body.status !== undefined || body.isActive !== undefined) {
      const statusValue = body.isActive === false ? 'Terminated' : body.isActive === true ? 'Active' : body.status;
      const status = parseStatus(statusValue, 'Active');
      if (!status) return jsonError('Choose a valid account status.');
      updates.status = status;
    }
    if (body.reports_to_id !== undefined) updates.reports_to_id = body.reports_to_id || null;
    if (body.employee_code !== undefined) updates.employee_code = String(body.employee_code).trim() || null;
    if (body.work_location !== undefined) updates.work_location = String(body.work_location).trim() || null;
    if (body.notes !== undefined) updates.notes = String(body.notes).trim() || null;

    if (body.password !== undefined && body.password !== '') {
      const password = String(body.password);
      if (password.length < 8) return jsonError('Password must contain at least 8 characters.');
      const { hash, salt } = await hashPassword(password);
      updates.password = null;
      updates.password_hash = hash;
      updates.password_salt = salt;
    }

    if (Object.keys(updates).length === 0) return jsonError('No changes were supplied.');
    const data = await prisma.employees.update({
      where: { id },
      data: updates as unknown as Prisma.employeesUpdateInput,
      select: publicFields,
    });
    return NextResponse.json({ data: toPublicUser(data) });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return jsonError('An account with this email address already exists.', 409);
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return jsonError('User not found.', 404);
    }
    console.error('Unable to update CRM user', error);
    return jsonError('Unable to update user. Check the account details and try again.', 400);
  }
}

export async function DELETE(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.isAdmin) return jsonError('Only Super Admin can deactivate users.', 403);

  const body = await readBody(request);
  if (!body) return jsonError('Invalid JSON body.');

  const id = String(body.id ?? '').trim();
  if (!id) return jsonError('User id is required.');
  if (id === ctx.employeeId) return jsonError('You cannot deactivate the account you are currently using.');

  try {
    const data = await prisma.employees.update({
      where: { id },
      data: { status: 'Terminated', password: null, password_hash: null, password_salt: null },
      select: publicFields,
    });
    return NextResponse.json({ data: toPublicUser(data) });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return jsonError('User not found.', 404);
    }
    console.error('Unable to deactivate CRM user', error);
    return jsonError('Unable to deactivate user.', 400);
  }
}

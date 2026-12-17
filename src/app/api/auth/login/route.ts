import { NextResponse } from 'next/server';
import { createSessionToken } from '@/lib/auth-session';
import { hashPassword, verifyPassword } from '@/lib/password';
import { prisma } from '@/lib/prisma';

function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set('crm_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  });
}

function setClientCookie(response: NextResponse, name: string, value: string) {
  response.cookies.set(name, value, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const normalizedEmail = String(body?.email ?? '').trim().toLowerCase();
    const plainPassword = String(body?.password ?? '');

    if (!normalizedEmail || !plainPassword) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminEmail && adminPassword && normalizedEmail === adminEmail && plainPassword === adminPassword) {
      const token = await createSessionToken({ sub: 'super-admin', role: 'SuperAdmin', department: null });
      const response = NextResponse.json({ success: true, role: 'SuperAdmin' });
      setSessionCookie(response, token);
      setClientCookie(response, 'user_role', 'SuperAdmin');
      response.cookies.delete('employee_id');
      response.cookies.delete('user_department');
      return response;
    }

    const employee = await prisma.employees.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        password: true,
        password_hash: true,
        password_salt: true,
        status: true,
        user_role: true,
        department_type: true,
      },
    });

    if (!employee || employee.status !== 'Active') {
      return NextResponse.json({ error: 'Invalid credentials or inactive account.' }, { status: 401 });
    }

    let valid = false;
    if (employee.password_hash && employee.password_salt) {
      valid = await verifyPassword(plainPassword, employee.password_hash, employee.password_salt);
    } else if (employee.password) {
      valid = employee.password === plainPassword;
      if (valid) {
        const { hash, salt } = await hashPassword(plainPassword);
        await prisma.employees.update({
          where: { id: employee.id },
          data: { password_hash: hash, password_salt: salt, password: null },
        });
      }
    }

    if (!valid) return NextResponse.json({ error: 'Invalid credentials or inactive account.' }, { status: 401 });

    const role = String(employee.user_role || 'Employee');
    const department = employee.department_type ? String(employee.department_type) : null;
    const token = await createSessionToken({ sub: employee.id, role, department });
    const response = NextResponse.json({
      success: true,
      role,
      employeeId: employee.id,
      department,
      name: [employee.first_name, employee.last_name].filter(Boolean).join(' '),
    });

    setSessionCookie(response, token);
    setClientCookie(response, 'user_role', role);
    setClientCookie(response, 'employee_id', employee.id);
    if (department) setClientCookie(response, 'user_department', department);
    else response.cookies.delete('user_department');

    return response;
  } catch (error) {
    console.error('CRM login error', error);
    return NextResponse.json({ error: 'Unable to authenticate right now.' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete('crm_session');
  response.cookies.delete('user_role');
  response.cookies.delete('employee_id');
  response.cookies.delete('user_department');
  return response;
}

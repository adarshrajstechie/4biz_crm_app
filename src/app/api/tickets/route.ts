import { NextResponse } from 'next/server';
import type { Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import { getAuthContext, isDepartmentHead } from '@/lib/department-auth';
import { prisma } from '@/lib/prisma';
import { databaseWriteErrorMessage } from '@/lib/database-error';

const priorities: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const statuses: Record<string, TicketStatus> = {
  Open: 'Open' as TicketStatus,
  Resolved: 'Resolved' as TicketStatus,
  Closed: 'Closed' as TicketStatus,
  'In Progress': 'In_Progress' as TicketStatus,
  In_Progress: 'In_Progress' as TicketStatus,
};

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return errorResponse('Unauthorized', 401);

  try {
    const tickets = await prisma.tickets.findMany({
      where: !ctx.isAdmin && !isDepartmentHead(ctx) ? { assigned_to: ctx.employeeId } : undefined,
      orderBy: { created_at: 'desc' },
    });
    return NextResponse.json({ data: tickets });
  } catch (error) {
    console.error('Unable to load service tickets', error);
    return errorResponse('Unable to load service tickets.', 500);
  }
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return errorResponse('Unauthorized', 401);

  const body = await readBody(request);
  if (!body) return errorResponse('Invalid JSON body.');

  const title = String(body.title ?? '').trim();
  const clientName = String(body.client_name ?? body.clientName ?? '').trim();
  if (!title || !clientName) return errorResponse('Ticket title and client name are required.');

  const priorityValue = String(body.priority ?? 'Medium');
  if (!priorities.includes(priorityValue as TicketPriority)) return errorResponse('Choose a valid ticket priority.');

  const statusValue = String(body.status ?? 'Open');
  const status = statuses[statusValue];
  if (!status) return errorResponse('Choose a valid ticket status.');

  const requestedAssignee = body.assigned_to ?? body.assignedTo;
  try {
    const data = await prisma.tickets.create({
      data: {
        title,
        client_name: clientName,
        assigned_to: typeof requestedAssignee === 'string' ? requestedAssignee : ctx.employeeId,
        priority: priorityValue as TicketPriority,
        status,
      } as Prisma.ticketsCreateInput,
    });
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error('Unable to create service ticket', error);
    return errorResponse(databaseWriteErrorMessage(error, 'Unable to create service ticket. Check the ticket details and try again.'));
  }
}

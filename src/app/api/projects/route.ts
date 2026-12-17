import { NextResponse } from 'next/server';
import type { Prisma, ProjectStatus } from '@prisma/client';
import { getAuthContext, isDepartmentHead } from '@/lib/department-auth';
import { prisma } from '@/lib/prisma';
import { databaseWriteErrorMessage } from '@/lib/database-error';
import { prismaJson } from '@/lib/prisma-json';

const projectStatuses: Record<string, ProjectStatus> = {
  Planning: 'Planning' as ProjectStatus,
  Testing: 'Testing' as ProjectStatus,
  Completed: 'Completed' as ProjectStatus,
  'In Progress': 'In_Progress' as ProjectStatus,
  In_Progress: 'In_Progress' as ProjectStatus,
  'On Hold': 'On_Hold' as ProjectStatus,
  On_Hold: 'On_Hold' as ProjectStatus,
};

function parseDate(value: unknown): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function clientProject(project: {
  start_date: Date;
  due_date: Date | null;
  status: ProjectStatus;
  [key: string]: unknown;
}) {
  const serialized = prismaJson(project);
  return {
    ...serialized,
    start_date: project.start_date.toISOString().slice(0, 10),
    due_date: project.due_date ? project.due_date.toISOString().slice(0, 10) : null,
    status: project.status === 'In_Progress' ? 'In Progress' : project.status === 'On_Hold' ? 'On Hold' : project.status,
  };
}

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
    const where: Prisma.projectsWhereInput = {};
    if (!ctx.isAdmin && !(ctx.department === 'Operations' && isDepartmentHead(ctx))) {
      where.assigned_to = ctx.employeeId;
    }
    const projects = await prisma.projects.findMany({
      where,
      orderBy: { due_date: { sort: 'asc', nulls: 'last' } },
    });
    return NextResponse.json({ data: projects.map(clientProject) });
  } catch (error) {
    console.error('Unable to load projects', error);
    return errorResponse('Unable to load projects.', 500);
  }
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return errorResponse('Unauthorized', 401);
  if (!ctx.isAdmin && (!isDepartmentHead(ctx) || ctx.department !== 'Operations')) {
    return errorResponse('Only Operations leads can create projects.', 403);
  }

  const body = await readBody(request);
  if (!body) return errorResponse('Invalid JSON body.');

  const projectName = String(body.projectName ?? body.project_name ?? '').trim();
  const clientName = String(body.clientName ?? body.client_name ?? '').trim();
  if (!projectName || !clientName) return errorResponse('Project name and client name are required.');

  const budget = Number(body.budget ?? 0);
  if (!Number.isFinite(budget) || budget < 0) return errorResponse('Budget must be a non-negative number.');

  const statusKey = String(body.status ?? 'Planning');
  const status = projectStatuses[statusKey];
  if (!status) return errorResponse('Choose a valid project status.');

  const startDate = parseDate(body.startDate ?? body.start_date);
  if (startDate === undefined) return errorResponse('Start date is invalid.');
  const dueDate = parseDate(body.dueDate ?? body.due_date);
  if (dueDate === undefined) return errorResponse('Due date is invalid.');

  try {
    const data = await prisma.projects.create({
      data: {
        project_name: projectName,
        client_name: clientName,
        budget,
        assigned_to: typeof (body.assignedTo ?? body.assigned_to) === 'string'
          ? String(body.assignedTo ?? body.assigned_to)
          : ctx.employeeId,
        ...(startDate ? { start_date: startDate } : {}),
        due_date: dueDate,
        description: typeof body.description === 'string' ? body.description.trim() || null : null,
        status,
      } as Prisma.projectsCreateInput,
    });
    return NextResponse.json({ data: clientProject(data) }, { status: 201 });
  } catch (error) {
    console.error('Unable to create project', error);
    return errorResponse(databaseWriteErrorMessage(error, 'Unable to create project. Check the project details and try again.'));
  }
}

export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx.employeeId && !ctx.isAdmin) return errorResponse('Unauthorized', 401);

  const body = await readBody(request);
  if (!body) return errorResponse('Invalid JSON body.');

  const projectId = String(body.projectId ?? body.id ?? '').trim();
  if (!projectId) return errorResponse('Project id is required.');

  try {
    const project = await prisma.projects.findUnique({ where: { id: projectId } });
    if (!project) return errorResponse('Project not found.', 404);
    if (!ctx.isAdmin && !(isDepartmentHead(ctx) && ctx.department === 'Operations') && project.assigned_to !== ctx.employeeId) {
      return errorResponse('You can only update projects assigned to you.', 403);
    }

    const updates: Record<string, unknown> = {};
    if (body.projectName !== undefined || body.project_name !== undefined) {
      const value = String(body.projectName ?? body.project_name).trim();
      if (!value) return errorResponse('Project name cannot be empty.');
      updates.project_name = value;
    }
    if (body.clientName !== undefined || body.client_name !== undefined) {
      const value = String(body.clientName ?? body.client_name).trim();
      if (!value) return errorResponse('Client name cannot be empty.');
      updates.client_name = value;
    }
    if (body.budget !== undefined) {
      const budget = Number(body.budget);
      if (!Number.isFinite(budget) || budget < 0) return errorResponse('Budget must be a non-negative number.');
      updates.budget = budget;
    }
    if (body.assignedTo !== undefined || body.assigned_to !== undefined) {
      const value = body.assignedTo ?? body.assigned_to;
      updates.assigned_to = value ? String(value) : null;
    }
    if (body.startDate !== undefined || body.start_date !== undefined) {
      const value = parseDate(body.startDate ?? body.start_date);
      if (value === undefined) return errorResponse('Start date is invalid.');
      if (value) updates.start_date = value;
    }
    if (body.dueDate !== undefined || body.due_date !== undefined) {
      const value = parseDate(body.dueDate ?? body.due_date);
      if (value === undefined) return errorResponse('Due date is invalid.');
      updates.due_date = value;
    }
    if (body.description !== undefined) updates.description = String(body.description).trim() || null;
    if (body.status !== undefined) {
      const status = projectStatuses[String(body.status)];
      if (!status) return errorResponse('Choose a valid project status.');
      updates.status = status;
    }
    if (Object.keys(updates).length === 0) return errorResponse('No project changes were supplied.');

    const data = await prisma.projects.update({ where: { id: project.id }, data: updates as unknown as Prisma.projectsUpdateInput });
    return NextResponse.json({ data: clientProject(data) });
  } catch (error) {
    console.error('Unable to update project', error);
    return errorResponse('Unable to update project. Check the project details and try again.');
  }
}

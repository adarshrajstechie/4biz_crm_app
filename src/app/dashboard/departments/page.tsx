'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Users,
  DollarSign,
  Megaphone,
  TrendingUp,
  Briefcase,
  ArrowRight,
} from 'lucide-react';

interface DepartmentModule {
  id: string;
  module_name: string;
  is_enabled: boolean;
}

interface Department {
  id: string;
  name: string;
  description?: string;
  department_modules?: DepartmentModule[];
}

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  HR: Users,
  Finance: DollarSign,
  Marketing: Megaphone,
  Sales: TrendingUp,
  Operations: Briefcase,
};

const routes: Record<string, string> = {
  HR: '/dashboard/users',
  Finance: '/dashboard/finance',
  Marketing: '/dashboard/marketing',
  Sales: '/dashboard/sales',
  Operations: '/dashboard/operations',
};

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/departments', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) return { data: [] };
        const text = await r.text();
        if (!text.trim()) return { data: [] };
        try {
          return JSON.parse(text);
        } catch {
          return { data: [] };
        }
      })
      .then((j) => {
        if (!active) return;
        const list = Array.isArray(j?.data) ? j.data : Array.isArray(j) ? j : [];
        setDepartments(list);
      })
      .catch(() => {
        if (active) setDepartments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="p-6 space-y-6 max-w-7xl mx-auto">
      <header>
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-teal-600" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Department Center</h1>
            <p className="text-sm text-slate-500">
              Centralized workspace for HR, Finance, Marketing, Sales and Operations.
            </p>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-xs font-semibold text-slate-500">
          Loading departments…
        </div>
      ) : departments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs font-semibold text-slate-500">
          No departments yet
        </div>
      ) : (
        <div className="grid xl:grid-cols-2 gap-5">
          {departments.map((d) => {
            const Icon = icons[d.name] ?? Building2;
            return (
              <section key={d.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-bold text-lg text-slate-900">{d.name}</h2>
                        <p className="text-xs text-slate-500 mt-1">{d.description || ''}</p>
                      </div>
                      {routes[d.name] && (
                        <Link
                          href={routes[d.name]}
                          className="flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline shrink-0"
                        >
                          Open <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                    <div className="grid md:grid-cols-3 gap-2 mt-4">
                      {(d.department_modules ?? [])
                        .filter((m) => m.is_enabled)
                        .map((m) => (
                          <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <b className="text-xs text-slate-800">{m.module_name}</b>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  TrendingUp, Briefcase, Headphones, ArrowUpRight, RefreshCw, Sparkles,
  Calendar, Activity, Layers, PieChart
} from 'lucide-react';

interface OverviewData {
  kpis: {
    totalLeads: number;
    newLeadsToday: number;
    unassignedLeads: number;
    activeProjects: number;
    openTickets: number;
    winRate: number;
    pipelineValue: number;
    avgResponseTime: string;
  };
  charts: {
    leadsBySource: Array<{ name: string; count: number }>;
    leadsByStatus: Array<{ name: string; count: number }>;
    ticketsByPriority: Array<{ name: string; count: number }>;
    tasksByStatus: Array<{ name: string; count: number }>;
  };
  recentActivities: Array<{
    id: string;
    type: string;
    title: string;
    subtitle: string;
    timestamp: string;
    status: string;
  }>;
}

const EMPTY_OVERVIEW: OverviewData = {
  kpis: {
    totalLeads: 0,
    newLeadsToday: 0,
    unassignedLeads: 0,
    activeProjects: 0,
    openTickets: 0,
    winRate: 0,
    pipelineValue: 0,
    avgResponseTime: '0m',
  },
  charts: {
    leadsBySource: [],
    leadsByStatus: [],
    ticketsByPriority: [],
    tasksByStatus: [],
  },
  recentActivities: [],
};

export default function OverviewDashboard() {
  const [data, setData] = useState<OverviewData>(EMPTY_OVERVIEW);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<'all' | 'weekly' | 'monthly' | 'annual' | 'custom'>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('timeframe', timeframe);
      if (timeframe === 'custom') {
        if (customStart) params.set('start', customStart);
        if (customEnd) params.set('end', customEnd);
      }

      const res = await fetch(`/api/overview?${params.toString()}`, { cache: 'no-store' });
      const text = await res.text();
      if (!res.ok || !text.trim()) {
        setData(EMPTY_OVERVIEW);
        return;
      }

      const json = JSON.parse(text) as { data?: OverviewData };
      if (!json?.data) {
        setData(EMPTY_OVERVIEW);
        return;
      }

      setData({
        kpis: { ...EMPTY_OVERVIEW.kpis, ...json.data.kpis },
        charts: {
          leadsBySource: Array.isArray(json.data.charts?.leadsBySource) ? json.data.charts.leadsBySource : [],
          leadsByStatus: Array.isArray(json.data.charts?.leadsByStatus) ? json.data.charts.leadsByStatus : [],
          ticketsByPriority: Array.isArray(json.data.charts?.ticketsByPriority) ? json.data.charts.ticketsByPriority : [],
          tasksByStatus: Array.isArray(json.data.charts?.tasksByStatus) ? json.data.charts.tasksByStatus : [],
        },
        recentActivities: Array.isArray(json.data.recentActivities) ? json.data.recentActivities : [],
      });
    } catch {
      setData(EMPTY_OVERVIEW);
    } finally {
      setLoading(false);
    }
  }, [timeframe, customStart, customEnd]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Just now';
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    } catch {
      return 'Just now';
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const maxSourceCount = useMemo(() => {
    return Math.max(1, ...data.charts.leadsBySource.map((i) => i.count || 0));
  }, [data.charts.leadsBySource]);

  const maxStatusCount = useMemo(() => {
    return Math.max(1, ...data.charts.leadsByStatus.map((i) => i.count || 0));
  }, [data.charts.leadsByStatus]);

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-800 bg-slate-50 min-h-screen font-sans leading-relaxed">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-slate-200 shadow-sm p-6 sm:p-8 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 mt-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-semibold mb-1">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Executive Command Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Sales & Operations Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Real-time performance tracking across leads, projects, staff, and SLAs.
          </p>
        </div>

        {/* Timeframe Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
            {([
              { id: 'all', label: 'All' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
              { id: 'annual', label: 'Annually' },
              { id: 'custom', label: 'Custom' },
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setTimeframe(item.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeframe === item.id
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchOverview}
            disabled={loading}
            className="p-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl transition-all cursor-pointer shadow-sm disabled:opacity-60"
            title="Refresh Overview"
          >
            <RefreshCw className={`w-4 h-4 text-teal-600 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Custom Date Range Picker */}
      {timeframe === 'custom' && (
        <div className="bg-white border border-slate-200 shadow-sm p-4 rounded-2xl flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-700">
            <Calendar className="w-4 h-4 text-teal-600" />
            <span>Custom Range:</span>
          </div>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl font-bold text-slate-800 bg-white"
          />
          <span className="text-slate-400 font-bold">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-xl font-bold text-slate-800 bg-white"
          />
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Pipeline Leads</span>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {data.kpis.totalLeads}
            </div>
            <div className="text-xs text-slate-500 font-semibold">
              {data.kpis.totalLeads === 0 ? 'No leads yet' : `${data.kpis.newLeadsToday} added today`}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
            <span className="text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
              {formatCurrency(data.kpis.pipelineValue)}
            </span>
            <Link href="/dashboard/leads" className="text-teal-600 hover:underline inline-flex items-center gap-1">
              View Leads <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Active Projects</span>
            <Briefcase className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {data.kpis.activeProjects}
            </div>
            <div className="text-xs text-slate-500 font-semibold">
              {data.kpis.activeProjects === 0 ? 'No projects yet' : 'In active delivery'}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
            <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
              Operations
            </span>
            <Link href="/dashboard/projects" className="text-indigo-600 hover:underline inline-flex items-center gap-1">
              Projects <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Open Support Desk</span>
            <Headphones className="w-4 h-4 text-amber-600" />
          </div>
          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {data.kpis.openTickets}
            </div>
            <div className="text-xs text-slate-500 font-semibold">
              {data.kpis.openTickets === 0 ? 'No tickets yet' : `Avg response: ${data.kpis.avgResponseTime}`}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
            <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              SLA Queue
            </span>
            <Link href="/dashboard/tickets" className="text-amber-600 hover:underline inline-flex items-center gap-1">
              Support <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Win & Close Rate</span>
            <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {data.kpis.winRate}%
            </div>
            <div className="text-xs text-slate-500 font-semibold pt-1">
              {data.kpis.unassignedLeads} unassigned leads
            </div>
          </div>
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="4"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-teal-600"
                strokeDasharray={`${data.kpis.winRate}, 100`}
                strokeWidth="4"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute text-xs font-extrabold text-slate-800">{data.kpis.winRate}%</span>
          </div>
        </div>
      </div>

      {/* Breakdown Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Source */}
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <PieChart className="w-4 h-4 text-teal-600" />
              Leads by Source
            </h2>
            <span className="text-xs font-semibold text-slate-500">{data.charts.leadsBySource.length} channels</span>
          </div>

          {data.charts.leadsBySource.length === 0 ? (
            <div className="py-10 text-center text-xs font-semibold text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No leads yet
            </div>
          ) : (
            <div className="space-y-3.5">
              {data.charts.leadsBySource.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">{item.name}</span>
                    <span className="text-slate-900">{item.count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all"
                      style={{ width: `${Math.min(100, ((item.count || 0) / maxSourceCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Leads by Pipeline Stage */}
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Pipeline Stage Breakdown
            </h2>
            <span className="text-xs font-semibold text-slate-500">{data.charts.leadsByStatus.length} stages</span>
          </div>

          {data.charts.leadsByStatus.length === 0 ? (
            <div className="py-10 text-center text-xs font-semibold text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No leads yet
            </div>
          ) : (
            <div className="space-y-3.5">
              {data.charts.leadsByStatus.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">{item.name}</span>
                    <span className="text-slate-900">{item.count}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${Math.min(100, ((item.count || 0) / maxStatusCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-600" />
            Recent Activity
          </h2>
          <span className="text-xs font-semibold text-slate-500">{data.recentActivities.length} items</span>
        </div>

        {data.recentActivities.length === 0 ? (
          <div className="py-10 text-center text-xs font-semibold text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No activity yet
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recentActivities.map((act) => (
              <div key={act.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-2">
                    <span>{act.title}</span>
                    {act.status && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-bold">
                        {act.status}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{act.subtitle}</div>
                </div>
                <div className="text-[11px] font-semibold text-slate-400 shrink-0">
                  {formatDate(act.timestamp)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

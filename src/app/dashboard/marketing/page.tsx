'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Megaphone, Users, Award, RefreshCw, Search, ArrowUpRight,
  Sparkles, UserCheck, Filter, CheckCircle2, Clock
} from 'lucide-react';

interface MarketingLead {
  id: string;
  name?: string;
  fullName?: string;
  company?: string;
  email?: string;
  phone?: string;
  source?: string;
  status?: string;
  score?: number;
  assignedTo?: string;
  assigneeName?: string;
  createdAt?: string;
}

export default function MarketingPage() {
  const [leads, setLeads] = useState<MarketingLead[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string; department?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'queue' | 'high-conversion'>('queue');
  const [searchQuery, setSearchQuery] = useState('');

  const loadMarketingData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, usersRes] = await Promise.all([
        fetch('/api/leads', { cache: 'no-store' }),
        fetch('/api/users', { cache: 'no-store' }),
      ]);

      if (leadsRes.ok) {
        const lJson = await leadsRes.json();
        const rawLeads = Array.isArray(lJson?.data)
          ? lJson.data
          : Array.isArray(lJson?.leads)
          ? lJson.leads
          : Array.isArray(lJson)
          ? lJson
          : [];
        setLeads(rawLeads);
      } else {
        setLeads([]);
      }

      if (usersRes.ok) {
        const uJson = await usersRes.json();
        const rawUsers = Array.isArray(uJson?.data)
          ? uJson.data
          : Array.isArray(uJson?.users)
          ? uJson.users
          : Array.isArray(uJson)
          ? uJson
          : [];
        setEmployees(rawUsers);
      } else {
        setEmployees([]);
      }
    } catch {
      setLeads([]);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMarketingData();
  }, [loadMarketingData]);

  const highConversionLeads = leads.filter((l) => {
    const score = Number(l.score ?? 0);
    const st = (l.status || '').toUpperCase();
    return score >= 70 || st === 'QUALIFIED' || st === 'HIGH_CONVERSION';
  });

  const marketingEmployeesCount = employees.filter(
    (e) => (e.department || '').toLowerCase().includes('market')
  ).length;

  const displayedLeads = (activeView === 'high-conversion' ? highConversionLeads : leads).filter((l) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const name = (l.fullName || l.name || '').toLowerCase();
    const company = (l.company || '').toLowerCase();
    const source = (l.source || '').toLowerCase();
    return name.includes(q) || company.includes(q) || source.includes(q);
  });

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-800 bg-slate-50 min-h-screen font-sans leading-relaxed">
      {/* Header */}
      <div className="bg-white border border-slate-200 shadow-sm p-6 sm:p-8 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 mt-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Marketing Workspace
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Shared lead intake, qualification, scoring, employee assignment and Sales handover.
          </p>
        </div>

        <button
          onClick={loadMarketingData}
          disabled={loading}
          className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm disabled:opacity-60 self-start lg:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{leads.length}</div>
          <div className="text-xs text-slate-500 font-semibold">Marketing leads</div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {highConversionLeads.length}
          </div>
          <div className="text-xs text-slate-500 font-semibold">High-conversion probable</div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{marketingEmployeesCount}</div>
          <div className="text-xs text-slate-500 font-semibold">Marketing employees</div>
        </div>
      </div>

      {/* View Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveView('queue')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeView === 'queue'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          All marketing leads
        </button>
        <button
          onClick={() => setActiveView('high-conversion')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeView === 'high-conversion'
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          High-conversion dashboard
        </button>
      </div>

      {/* Lead Qualification Queue */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-base font-extrabold text-slate-900">
            {activeView === 'high-conversion'
              ? 'High-Conversion Probable Leads'
              : 'Lead Qualification Queue'}
          </h2>
          {leads.length > 0 && (
            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter leads..."
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 bg-white"
              />
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-8 text-xs font-semibold text-slate-500">Loading...</div>
        ) : displayedLeads.length === 0 ? (
          <div className="p-8 text-xs font-semibold text-slate-500">No leads yet</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {displayedLeads.map((lead) => (
              <div
                key={lead.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">{lead.fullName || lead.name || 'Unnamed Lead'}</div>
                  <div className="text-[11px] text-slate-500">
                    {lead.company || 'Direct Lead'} · Source: {lead.source || 'Inbound'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {typeof lead.score === 'number' && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                      Score: {lead.score}
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {lead.status || 'NEW'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

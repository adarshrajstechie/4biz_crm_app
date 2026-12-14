'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, CheckCircle2, Clock, RefreshCw, Search, Calendar
} from 'lucide-react';

interface OpportunityLead {
  id: string;
  name?: string;
  fullName?: string;
  company?: string;
  stage?: string;
  status?: string;
  value?: number;
  estimatedValue?: number;
  ownerName?: string;
  followUpDate?: string;
}

export default function SalesPage() {
  const [opportunities, setOpportunities] = useState<OpportunityLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'opportunities' | 'tasks'>('opportunities');
  const [searchQuery, setSearchQuery] = useState('');

  const loadSalesData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leads', { cache: 'no-store' });
      if (!res.ok) {
        setOpportunities([]);
        return;
      }
      const json = await res.json();
      const list = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.leads)
        ? json.leads
        : Array.isArray(json)
        ? json
        : [];
      setOpportunities(list);
    } catch {
      setOpportunities([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSalesData();
  }, [loadSalesData]);

  const countStage = (names: string[]) =>
    opportunities.filter((item) => {
      const s = (item.stage || item.status || '').toUpperCase().replace(/\s+/g, '_');
      return names.some((n) => s.includes(n));
    }).length;

  const qualificationCount = countStage(['QUALIFICATION', 'QUALIFIED']);
  const discoveryCount = countStage(['DISCOVERY']);
  const proposalCount = countStage(['PROPOSAL']);
  const negotiationCount = countStage(['NEGOTIATION']);
  const closedWonCount = countStage(['CLOSED_WON', 'WON']);
  const closedLostCount = countStage(['CLOSED_LOST', 'LOST']);

  const filteredItems = opportunities.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const name = (item.fullName || item.name || '').toLowerCase();
    const company = (item.company || '').toLowerCase();
    return name.includes(q) || company.includes(q);
  });

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-800 bg-slate-50 min-h-screen font-sans leading-relaxed">
      {/* Header */}
      <div className="bg-white border border-slate-200 shadow-sm p-6 sm:p-8 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 mt-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Sales Pipeline
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Transferred high-conversion leads, ownership, pipeline activity and daily follow-ups.
          </p>
        </div>

        <button
          onClick={loadSalesData}
          disabled={loading}
          className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm disabled:opacity-60 self-start lg:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* View Switcher & Scheduled Count */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveView('opportunities')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeView === 'opportunities'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            All opportunities
          </button>
          <button
            onClick={() => setActiveView('tasks')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeView === 'tasks'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Today&apos;s tasks
          </button>
        </div>

        <span className="text-xs font-semibold text-slate-500">0 scheduled</span>
      </div>

      {/* Stage Counters Row 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-xs font-bold text-slate-700">Qualification</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{qualificationCount}</div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-xs font-bold text-slate-700">Discovery</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{discoveryCount}</div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-xs font-bold text-slate-700">Proposal</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{proposalCount}</div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-xs font-bold text-slate-700">Negotiation</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{negotiationCount}</div>
        </div>
      </div>

      {/* Stage Counters Row 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-xs font-bold text-slate-700">Closed Won</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{closedWonCount}</div>
        </div>

        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
          <div className="text-xs font-bold text-slate-700">Closed Lost</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{closedLostCount}</div>
        </div>
      </div>

      {/* Pipeline List Card */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-xs font-semibold text-slate-500">Loading...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-8 text-xs font-semibold text-slate-500">
            {activeView === 'tasks' ? 'No tasks scheduled today' : 'No opportunities yet'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((opp) => (
              <div
                key={opp.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">{opp.fullName || opp.name || 'Opportunity'}</div>
                  <div className="text-[11px] text-slate-500">{opp.company || 'Direct Client'}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200 self-start sm:self-auto">
                  {opp.stage || opp.status || 'QUALIFICATION'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

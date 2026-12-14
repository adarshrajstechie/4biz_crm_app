'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  DollarSign, FileText, CreditCard, TrendingUp, AlertCircle, Plus,
  Download, Search, RefreshCw, CheckCircle2, Clock, Send, Eye,
  ArrowUpRight, ArrowDownRight, Wallet, Receipt, BarChart3,
  Building2, User, Calendar, ShieldCheck, ChevronRight, X,
  BookOpen, Layers, Filter, Info, Check
} from 'lucide-react';

interface InvoiceItem {
  id?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerCompany?: string;
  customerAddress?: string;
  customerTrn?: string;
  projectId?: string;
  projectTitle?: string;
  leadId?: string;
  issueDate: string;
  dueDate: string;
  status: string;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  notes?: string;
  terms?: string;
  items: InvoiceItem[];
  payments?: Array<{
    id: string;
    amount: number;
    method: string;
    reference?: string;
    paidAt: string;
    notes?: string;
  }>;
}

interface Expense {
  id: string;
  expenseNumber: string;
  category: string;
  vendorName?: string;
  description: string;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  expenseDate: string;
  paymentMethod?: string;
  reference?: string;
  status: string;
  projectId?: string;
  projectTitle?: string;
  notes?: string;
}

interface JournalEntry {
  id: string;
  entryNumber: string;
  entryDate: string;
  referenceType?: string;
  referenceId?: string;
  description: string;
  lines: Array<{
    id: string;
    accountCode: string;
    accountName: string;
    debit: number;
    credit: number;
    description?: string;
  }>;
}

interface FinanceSummary {
  totalInvoiced: number;
  collectedRevenue: number;
  accountsReceivable: number;
  overdueAmount: number;
  totalExpenses: number;
  netCashMovement: number;
  invoiceCount: number;
  overdueCount: number;
  expenseCount: number;
}

const EMPTY_SUMMARY: FinanceSummary = {
  totalInvoiced: 0,
  collectedRevenue: 0,
  accountsReceivable: 0,
  overdueAmount: 0,
  totalExpenses: 0,
  netCashMovement: 0,
  invoiceCount: 0,
  overdueCount: 0,
  expenseCount: 0,
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-AE', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
};

const formatShortDate = (dateStr?: string) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
};

export default function FinancePage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'invoices' | 'expenses' | 'journal' | 'reports'>('overview');
  const [summary, setSummary] = useState<FinanceSummary>(EMPTY_SUMMARY);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionNotice, setActionNotice] = useState<string>('');

  // Modals
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null);

  // Invoice Form
  const [invCustomerName, setInvCustomerName] = useState('');
  const [invCustomerEmail, setInvCustomerEmail] = useState('');
  const [invCustomerPhone, setInvCustomerPhone] = useState('');
  const [invCustomerCompany, setInvCustomerCompany] = useState('');
  const [invCustomerTrn, setInvCustomerTrn] = useState('');
  const [invIssueDate, setInvIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [invDueDate, setInvDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [invVatRate, setInvVatRate] = useState(5);
  const [invNotes, setInvNotes] = useState('');
  const [invTerms, setInvTerms] = useState('Payment due within 14 days of invoice date. All amounts in AED.');
  const [invItems, setInvItems] = useState<InvoiceItem[]>([
    { description: '', quantity: 1, unitPrice: 0, amount: 0 },
  ]);
  const [submittingInvoice, setSubmittingInvoice] = useState(false);

  // Expense Form
  const [expCategory, setExpCategory] = useState('Software & Cloud');
  const [expVendorName, setExpVendorName] = useState('');
  const [expDescription, setExpDescription] = useState('');
  const [expAmount, setExpAmount] = useState<number>(0);
  const [expVatAmount, setExpVatAmount] = useState<number>(0);
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expMethod, setExpMethod] = useState('Bank Transfer');
  const [expReference, setExpReference] = useState('');
  const [expNotes, setExpNotes] = useState('');
  const [submittingExpense, setSubmittingExpense] = useState(false);

  // Payment Form
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payReference, setPayReference] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [payNotes, setPayNotes] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const loadFinanceData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, invRes, expRes, jrnRes] = await Promise.all([
        fetch('/api/finance/summary', { cache: 'no-store' }),
        fetch('/api/finance/invoices', { cache: 'no-store' }),
        fetch('/api/finance/expenses', { cache: 'no-store' }),
        fetch('/api/finance/journal', { cache: 'no-store' }),
      ]);

      if (sumRes.ok) {
        const sumJson = await sumRes.json();
        setSummary({ ...EMPTY_SUMMARY, ...(sumJson?.data || sumJson || {}) });
      } else {
        setSummary(EMPTY_SUMMARY);
      }

      if (invRes.ok) {
        const invJson = await invRes.json();
        const list = Array.isArray(invJson?.data) ? invJson.data : Array.isArray(invJson) ? invJson : [];
        setInvoices(list);
      } else {
        setInvoices([]);
      }

      if (expRes.ok) {
        const expJson = await expRes.json();
        const list = Array.isArray(expJson?.data) ? expJson.data : Array.isArray(expJson) ? expJson : [];
        setExpenses(list);
      } else {
        setExpenses([]);
      }

      if (jrnRes.ok) {
        const jrnJson = await jrnRes.json();
        const list = Array.isArray(jrnJson?.data) ? jrnJson.data : Array.isArray(jrnJson) ? jrnJson : [];
        setJournalEntries(list);
      } else {
        setJournalEntries([]);
      }
    } catch {
      setSummary(EMPTY_SUMMARY);
      setInvoices([]);
      setExpenses([]);
      setJournalEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinanceData();
  }, [loadFinanceData]);

  const handleAddItem = () => {
    setInvItems([...invItems, { description: '', quantity: 1, unitPrice: 0, amount: 0 }]);
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const updated = [...invItems];
    const item = { ...updated[index] };
    if (field === 'description') {
      item.description = String(value);
    } else if (field === 'quantity') {
      const q = Math.max(0, Number(value) || 0);
      item.quantity = q;
      item.amount = q * item.unitPrice;
    } else if (field === 'unitPrice') {
      const p = Math.max(0, Number(value) || 0);
      item.unitPrice = p;
      item.amount = item.quantity * p;
    }
    updated[index] = item;
    setInvItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    if (invItems.length <= 1) return;
    setInvItems(invItems.filter((_, i) => i !== index));
  };

  const invSubtotal = invItems.reduce((acc, i) => acc + (i.quantity || 0) * (i.unitPrice || 0), 0);
  const invVatAmount = (invSubtotal * (invVatRate || 0)) / 100;
  const invTotal = invSubtotal + invVatAmount;

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invCustomerName.trim()) return;
    setSubmittingInvoice(true);
    setActionNotice('');
    try {
      const res = await fetch('/api/finance/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: invCustomerName.trim(),
          customerEmail: invCustomerEmail.trim() || undefined,
          customerPhone: invCustomerPhone.trim() || undefined,
          customerCompany: invCustomerCompany.trim() || undefined,
          customerTrn: invCustomerTrn.trim() || undefined,
          issueDate: invIssueDate,
          dueDate: invDueDate,
          vatRate: invVatRate,
          notes: invNotes.trim() || undefined,
          terms: invTerms.trim() || undefined,
          items: invItems.map((it) => ({
            description: it.description || 'Service Item',
            quantity: it.quantity || 1,
            unitPrice: it.unitPrice || 0,
            amount: (it.quantity || 1) * (it.unitPrice || 0),
          })),
        }),
      });
      if (res.ok) {
        setShowInvoiceModal(false);
        setInvCustomerName('');
        setInvCustomerEmail('');
        setInvCustomerPhone('');
        setInvCustomerCompany('');
        setInvCustomerTrn('');
        setInvNotes('');
        setInvItems([{ description: '', quantity: 1, unitPrice: 0, amount: 0 }]);
        setActionNotice('Invoice created.');
        await loadFinanceData();
      } else {
        setActionNotice('Unable to save invoice right now. Please try again.');
      }
    } catch {
      setActionNotice('Unable to save invoice right now. Please try again.');
    } finally {
      setSubmittingInvoice(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expDescription.trim()) return;
    setSubmittingExpense(true);
    setActionNotice('');
    try {
      const res = await fetch('/api/finance/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: expCategory,
          vendorName: expVendorName.trim() || undefined,
          description: expDescription.trim(),
          amount: Number(expAmount) || 0,
          vatAmount: Number(expVatAmount) || 0,
          expenseDate: expDate,
          paymentMethod: expMethod,
          reference: expReference.trim() || undefined,
          notes: expNotes.trim() || undefined,
        }),
      });
      if (res.ok) {
        setShowExpenseModal(false);
        setExpVendorName('');
        setExpDescription('');
        setExpAmount(0);
        setExpVatAmount(0);
        setExpReference('');
        setExpNotes('');
        setActionNotice('Expense recorded.');
        await loadFinanceData();
      } else {
        setActionNotice('Unable to record expense right now. Please try again.');
      }
    } catch {
      setActionNotice('Unable to record expense right now. Please try again.');
    } finally {
      setSubmittingExpense(false);
    }
  };

  const openPaymentForInvoice = (inv: Invoice) => {
    setPaymentInvoice(inv);
    setPayAmount(inv.balanceDue > 0 ? inv.balanceDue : inv.totalAmount);
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayMethod('Bank Transfer');
    setPayReference('');
    setPayNotes('');
    setShowPaymentModal(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentInvoice) return;
    setSubmittingPayment(true);
    setActionNotice('');
    try {
      const res = await fetch(`/api/finance/invoices/${paymentInvoice.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(payAmount) || 0,
          method: payMethod,
          reference: payReference.trim() || undefined,
          paidAt: payDate,
          notes: payNotes.trim() || undefined,
        }),
      });
      if (res.ok) {
        setShowPaymentModal(false);
        setPaymentInvoice(null);
        setActionNotice('Payment recorded.');
        await loadFinanceData();
      } else {
        setActionNotice('Unable to record payment right now. Please try again.');
      }
    } catch {
      setActionNotice('Unable to record payment right now. Please try again.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleUpdateInvoiceStatus = async (id: string, nextStatus: string) => {
    setActionNotice('');
    try {
      const res = await fetch(`/api/finance/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setActionNotice(`Invoice marked as ${nextStatus}.`);
        await loadFinanceData();
      }
    } catch {
      // Silent fallback
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Invoice Number', 'Customer', 'Company', 'Issue Date', 'Due Date', 'Status', 'Total (AED)', 'Balance Due (AED)'],
      ...invoices.map((inv) => [
        inv.invoiceNumber,
        inv.customerName,
        inv.customerCompany || '',
        formatShortDate(inv.issueDate),
        formatShortDate(inv.dueDate),
        inv.status,
        String(inv.totalAmount ?? 0),
        String(inv.balanceDue ?? 0),
      ]),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-invoices-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchesStatus = statusFilter === 'ALL' || inv.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (inv.invoiceNumber || '').toLowerCase().includes(q) ||
      (inv.customerName || '').toLowerCase().includes(q) ||
      (inv.customerCompany || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredExpenses = expenses.filter((exp) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      !q ||
      (exp.expenseNumber || '').toLowerCase().includes(q) ||
      (exp.category || '').toLowerCase().includes(q) ||
      (exp.vendorName || '').toLowerCase().includes(q) ||
      (exp.description || '').toLowerCase().includes(q)
    );
  });

  const statusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PARTIALLY_PAID':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'SENT':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'OVERDUE':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'CANCELLED':
      case 'VOID':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-slate-800 bg-slate-50 min-h-screen font-sans leading-relaxed">
      {/* Header */}
      <div className="bg-white border border-slate-200 shadow-sm p-6 sm:p-8 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 mt-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-semibold mb-1">
            <Building2 className="w-3.5 h-3.5 text-teal-600" />
            <span>Finance Workspace</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Accounting & Finance
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Invoices, collections, expenses and financial visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadFinanceData}
            disabled={loading}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowExpenseModal(true)}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5 text-slate-700" />
            <span>Record Expense</span>
          </button>

          <button
            onClick={() => setShowInvoiceModal(true)}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New invoice</span>
          </button>
        </div>
      </div>

      {/* Friendly action notice if any */}
      {actionNotice && (
        <div className="bg-teal-50 border border-teal-200 text-teal-800 px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-between">
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice('')} className="text-teal-700 hover:text-teal-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center justify-start overflow-x-auto py-1">
        <div className="inline-flex items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-200 rounded-2xl min-w-max">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'invoices', label: 'Invoices', icon: FileText },
            { id: 'expenses', label: 'Expenses', icon: Receipt },
            { id: 'journal', label: 'Journal', icon: BookOpen },
            { id: 'reports', label: 'Reports', icon: TrendingUp },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white font-bold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 font-semibold'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">Total invoiced</span>
                <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {formatCurrency(summary.totalInvoiced)}
              </div>
              <div className="text-xs text-slate-500 font-medium">Excluding cancelled invoices</div>
            </div>

            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">Collected revenue</span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <ArrowDownRight className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {formatCurrency(summary.collectedRevenue)}
              </div>
              <div className="text-xs text-slate-500 font-medium">Recorded invoice payments</div>
            </div>

            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">Accounts receivable</span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {formatCurrency(summary.accountsReceivable)}
              </div>
              <div className="text-xs text-slate-500 font-medium">Outstanding customer balances</div>
            </div>

            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-bold">Net cash movement</span>
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {formatCurrency(summary.netCashMovement)}
              </div>
              <div className="text-xs text-slate-500 font-medium">Collections less expenses</div>
            </div>
          </div>

          {/* Cash Position & Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Cash position</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Collected revenue compared with recorded expenses
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">Collected revenue</span>
                    <span className="text-slate-900">{formatCurrency(summary.collectedRevenue)}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all"
                      style={{
                        width: `${
                          Math.max(summary.collectedRevenue, summary.totalExpenses) > 0
                            ? Math.min(
                                100,
                                (summary.collectedRevenue /
                                  Math.max(summary.collectedRevenue, summary.totalExpenses)) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">Recorded expenses</span>
                    <span className="text-slate-900">{formatCurrency(summary.totalExpenses)}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 rounded-full transition-all"
                      style={{
                        width: `${
                          Math.max(summary.collectedRevenue, summary.totalExpenses) > 0
                            ? Math.min(
                                100,
                                (summary.totalExpenses /
                                  Math.max(summary.collectedRevenue, summary.totalExpenses)) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Quick actions</h2>
                <p className="text-xs text-slate-500 font-medium">Create billing and expense records</p>
              </div>
              <div className="space-y-2.5">
                <button
                  onClick={() => setShowInvoiceModal(true)}
                  className="w-full px-4 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer"
                >
                  <span>Create customer invoice</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowExpenseModal(true)}
                  className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer"
                >
                  <span>Record business expense</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setActiveTab('invoices')}
                  className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer"
                >
                  <span>View all invoices</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Recent Invoices Preview */}
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">Recent invoices</h2>
              <button
                onClick={() => setActiveTab('invoices')}
                className="text-xs font-bold text-teal-600 hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs font-semibold text-slate-400">Loading invoices...</div>
            ) : invoices.length === 0 ? (
              <div className="py-10 text-center text-xs font-semibold text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No invoices yet
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {invoices.slice(0, 5).map((inv) => (
                  <div key={inv.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {inv.invoiceNumber} · {inv.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Due {formatShortDate(inv.dueDate)} · {inv.customerCompany || 'Direct Client'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge(
                          inv.status
                        )}`}
                      >
                        {inv.status}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">
                        {formatCurrency(inv.totalAmount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* INVOICES TAB */}
      {activeTab === 'invoices' && (
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div className="relative flex-1 max-w-md w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoice number, customer, or company..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white cursor-pointer"
            >
              <option value="ALL">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SENT">Sent</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
              <option value="OVERDUE">Overdue</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs font-semibold text-slate-500">Loading invoices...</div>
          ) : filteredInvoices.length === 0 ? (
            <div className="p-12 text-center text-xs font-semibold text-slate-500">No invoices yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3.5 px-5">Invoice</th>
                    <th className="py-3.5 px-5">Customer</th>
                    <th className="py-3.5 px-5">Dates</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Total</th>
                    <th className="py-3.5 px-5 text-right">Balance Due</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-bold text-slate-900">{inv.invoiceNumber}</td>
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-800">{inv.customerName}</div>
                        <div className="text-[11px] text-slate-500">{inv.customerCompany || '—'}</div>
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">
                        <div>Issued: {formatShortDate(inv.issueDate)}</div>
                        <div>Due: {formatShortDate(inv.dueDate)}</div>
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge(
                            inv.status
                          )}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-extrabold text-slate-900">
                        {formatCurrency(inv.totalAmount)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-bold text-slate-700">
                        {formatCurrency(inv.balanceDue)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {inv.status !== 'PAID' && inv.status !== 'CANCELLED' && (
                            <button
                              onClick={() => openPaymentForInvoice(inv)}
                              className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-[11px] font-bold cursor-pointer"
                            >
                              Record Payment
                            </button>
                          )}
                          {inv.status === 'DRAFT' && (
                            <button
                              onClick={() => handleUpdateInvoiceStatus(inv.id, 'SENT')}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
                            >
                              Mark Sent
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            title="View Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* EXPENSES TAB */}
      {activeTab === 'expenses' && (
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div className="relative flex-1 max-w-md w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category, vendor, or description..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
            <button
              onClick={() => setShowExpenseModal(true)}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Expense</span>
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs font-semibold text-slate-500">Loading expenses...</div>
          ) : filteredExpenses.length === 0 ? (
            <div className="p-12 text-center text-xs font-semibold text-slate-500">No expenses yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3.5 px-5">Expense</th>
                    <th className="py-3.5 px-5">Category</th>
                    <th className="py-3.5 px-5">Vendor</th>
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{exp.description}</div>
                        <div className="text-[11px] text-slate-500">{exp.expenseNumber || 'EXP'}</div>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-700">{exp.category}</td>
                      <td className="py-3.5 px-5 text-slate-600">{exp.vendorName || '—'}</td>
                      <td className="py-3.5 px-5 text-slate-600">{formatShortDate(exp.expenseDate)}</td>
                      <td className="py-3.5 px-5 text-right font-extrabold text-slate-900">
                        {formatCurrency(exp.totalAmount ?? exp.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* JOURNAL TAB */}
      {activeTab === 'journal' && (
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-extrabold text-slate-900">General Journal</h2>
            <span className="text-xs font-semibold text-slate-500">{journalEntries.length} entries</span>
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs font-semibold text-slate-500">Loading journal...</div>
          ) : journalEntries.length === 0 ? (
            <div className="py-10 text-center text-xs font-semibold text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No journal entries yet
            </div>
          ) : (
            <div className="space-y-4">
              {journalEntries.map((entry) => (
                <div key={entry.id} className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <span className="font-extrabold text-slate-900">
                      {entry.entryNumber} · {entry.description}
                    </span>
                    <span className="text-slate-500 font-semibold">{formatShortDate(entry.entryDate)}</span>
                  </div>
                  {Array.isArray(entry.lines) && entry.lines.length > 0 && (
                    <div className="divide-y divide-slate-200/70 text-xs pt-1">
                      {entry.lines.map((line, idx) => (
                        <div key={line.id || idx} className="py-1.5 flex items-center justify-between gap-2">
                          <span className="text-slate-700 font-medium">
                            {line.accountCode} — {line.accountName}
                          </span>
                          <span className="font-bold text-slate-900">
                            {line.debit > 0
                              ? `Dr ${formatCurrency(line.debit)}`
                              : `Cr ${formatCurrency(line.credit)}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REPORTS TAB */}
      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase">Gross Invoiced</div>
            <div className="text-2xl font-extrabold text-slate-900">{formatCurrency(summary.totalInvoiced)}</div>
            <div className="text-xs text-slate-500">{summary.invoiceCount} total invoices</div>
          </div>

          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase">Total Expenses</div>
            <div className="text-2xl font-extrabold text-slate-900">{formatCurrency(summary.totalExpenses)}</div>
            <div className="text-xs text-slate-500">{summary.expenseCount} recorded expenses</div>
          </div>

          <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase">Net Cash Movement</div>
            <div className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(summary.netCashMovement)}
            </div>
            <div className="text-xs text-slate-500">Collected revenue less expenses</div>
          </div>
        </div>
      )}

      {/* CREATE INVOICE MODAL */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleCreateInvoice}
            className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-5 text-slate-800"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-slate-900">Create Customer Invoice</h2>
              <button
                type="button"
                onClick={() => setShowInvoiceModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={invCustomerName}
                  onChange={(e) => setInvCustomerName(e.target.value)}
                  placeholder="Client full name"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Company</label>
                <input
                  type="text"
                  value={invCustomerCompany}
                  onChange={(e) => setInvCustomerCompany(e.target.value)}
                  placeholder="Company name"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Customer Email</label>
                <input
                  type="email"
                  value={invCustomerEmail}
                  onChange={(e) => setInvCustomerEmail(e.target.value)}
                  placeholder="billing@company.com"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">VAT / TRN</label>
                <input
                  type="text"
                  value={invCustomerTrn}
                  onChange={(e) => setInvCustomerTrn(e.target.value)}
                  placeholder="100XXXXXXXXXXXX"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Issue Date</label>
                <input
                  type="date"
                  value={invIssueDate}
                  onChange={(e) => setInvIssueDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Due Date</label>
                <input
                  type="date"
                  value={invDueDate}
                  onChange={(e) => setInvDueDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">Line Items</span>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="text-xs font-bold text-teal-600 hover:underline cursor-pointer"
                >
                  + Add item
                </button>
              </div>
              {invItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                    placeholder="Service or item description"
                    className="col-span-6 p-2 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                    className="col-span-2 p-2 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                    className="col-span-3 p-2 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="col-span-1 text-slate-400 hover:text-rose-600 flex justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
              <div className="flex justify-between font-semibold text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(invSubtotal)}</span>
              </div>
              <div className="flex justify-between font-semibold text-slate-600">
                <span>VAT ({invVatRate}%)</span>
                <span>{formatCurrency(invVatAmount)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-slate-900 text-sm pt-1.5 border-t border-slate-200">
                <span>Total</span>
                <span>{formatCurrency(invTotal)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowInvoiceModal(false)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingInvoice}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {submittingInvoice ? 'Saving...' : 'Create Invoice'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECORD EXPENSE MODAL */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleCreateExpense}
            className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 sm:p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 text-slate-800"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-slate-900">Record Expense</h2>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Description *</label>
                <input
                  type="text"
                  required
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="Expense description"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Category</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  >
                    <option value="Software & Cloud">Software & Cloud</option>
                    <option value="Marketing & Ads">Marketing & Ads</option>
                    <option value="Office & Operations">Office & Operations</option>
                    <option value="Payroll & Contractors">Payroll & Contractors</option>
                    <option value="Travel & Client">Travel & Client</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Vendor</label>
                  <input
                    type="text"
                    value={expVendorName}
                    onChange={(e) => setExpVendorName(e.target.value)}
                    placeholder="Vendor name"
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Amount (AED)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(Number(e.target.value) || 0)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Date</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingExpense}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {submittingExpense ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {showPaymentModal && paymentInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form
            onSubmit={handleRecordPayment}
            className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 sm:p-8 w-full max-w-md space-y-4 text-slate-800"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Record Payment · {paymentInvoice.invoiceNumber}
              </h2>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Amount (AED)</label>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Date</label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Reference</label>
                <input
                  type="text"
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  placeholder="Transfer or receipt reference"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-slate-800 bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingPayment}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {submittingPayment ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW INVOICE MODAL */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white border border-slate-200 shadow-xl rounded-2xl p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-5 text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">{selectedInvoice.invoiceNumber}</h2>
                <p className="text-xs text-slate-500 font-medium">{selectedInvoice.customerName}</p>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Status</span>
                <span className="font-extrabold text-slate-900">{selectedInvoice.status}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Issue Date</span>
                <span className="font-bold text-slate-800">{formatShortDate(selectedInvoice.issueDate)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Due Date</span>
                <span className="font-bold text-slate-800">{formatShortDate(selectedInvoice.dueDate)}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Total</span>
                <span className="font-extrabold text-slate-900">
                  {formatCurrency(selectedInvoice.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-200">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

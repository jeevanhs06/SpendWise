import { useCallback, useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiFetch, downloadFile } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/currency';

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [month, setMonth] = useState(getCurrentMonthKey);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/reports/monthly?month=${month}`);
      setReport(res.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [month, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Monthly Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Category breakdown, top 5 expenses, and month-over-month comparison
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            aria-label="Select month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="button"
            onClick={() =>
              downloadFile(`/reports/monthly/csv?month=${month}`, `spendwise-report-${month}.csv`).catch(
                (err) => toast.error(err.message || 'Export failed')
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
          >
            <Download className="h-4 w-4" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Printer className="h-4 w-4" />
            Print / PDF
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      ) : (
        <div className="space-y-6">
          {/* Summary + MoM */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium uppercase text-slate-500">Income</p>
              <p className="mt-2 text-2xl font-bold text-emerald-600">
                {formatCurrency(report.summary.totalIncome, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {report.monthOverMonth.incomeChangePct >= 0 ? '+' : ''}
                {report.monthOverMonth.incomeChangePct}% vs last month
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium uppercase text-slate-500">Expenses</p>
              <p className="mt-2 text-2xl font-bold text-rose-600">
                {formatCurrency(report.summary.totalExpense, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {report.monthOverMonth.expenseChangePct >= 0 ? '+' : ''}
                {report.monthOverMonth.expenseChangePct}% vs last month
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium uppercase text-slate-500">Net Savings</p>
              <p className="mt-2 text-2xl font-bold">
                {formatCurrency(report.summary.savings, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Savings rate: {report.summary.savingsRate}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium uppercase text-slate-500">Previous Month</p>
              <p className="mt-2 text-sm font-medium">
                Income: {formatCurrency(report.monthOverMonth.prevIncome, currency)}
              </p>
              <p className="mt-1 text-sm font-medium">
                Expense: {formatCurrency(report.monthOverMonth.prevExpense, currency)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Category Breakdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-base font-semibold">Category Breakdown</h2>
              {report.categoryBreakdown.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No expenses for {month}.</p>
              ) : (
                <div className="space-y-3">
                  {report.categoryBreakdown.map((c) => (
                    <div key={c.categoryId}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="font-medium">
                          {c.name} ({c.count})
                        </span>
                        <span className="font-semibold">
                          {formatCurrency(c.total, currency)} ({c.percentage}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${c.percentage}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top 5 Expenses */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-base font-semibold">Top 5 Expenses</h2>
              {report.top5Expenses.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No expenses for {month}.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.top5Expenses.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-medium">{tx.category?.name}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(tx.date).toLocaleDateString()}
                          {tx.notes ? ` • ${tx.notes}` : ''}
                        </p>
                      </div>
                      <span className="font-semibold text-rose-600">
                        {formatCurrency(tx.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

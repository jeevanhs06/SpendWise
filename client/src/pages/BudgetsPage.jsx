import { useCallback, useEffect, useState } from 'react';
import { Loader2, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/currency';
import Modal from '../components/Modal';

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function BudgetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [month, setMonth] = useState(getCurrentMonthKey);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        apiFetch(`/budgets?month=${month}`),
        apiFetch('/categories?type=EXPENSE'),
      ]);
      setBudgets(bRes.data);
      setCategories(cRes.data);
      if (!categoryId && cRes.data.length > 0) {
        setCategoryId(cRes.data[0].id);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month, categoryId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!categoryId || !amount) return;
    const [y, m] = month.split('-').map(Number);

    setSaving(true);
    try {
      await apiFetch('/budgets', {
        method: 'POST',
        body: { categoryId, month: m, year: y, amount: Number(amount) },
      });
      toast.success('Budget saved');
      setModalOpen(false);
      setAmount('');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/budgets/${id}`, { method: 'DELETE' });
      toast.success('Budget removed');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Monthly Budgets</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Set spending limits per category and get alerted at 80% & 100%
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="month"
            aria-label="Select month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Set Budget
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          <PiggyBank className="mb-2 h-9 w-9 opacity-40" />
          No budgets set for {month}. Click &ldquo;Set Budget&rdquo; to add one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {budgets.map((b) => {
            const pct = Math.min(100, b.percentage);
            const barColor =
              b.percentage >= 100
                ? 'bg-rose-600'
                : b.percentage >= 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-600';

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: b.category?.color || '#6366f1' }}
                    />
                    <h3 className="font-semibold">{b.category?.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    aria-label="Delete budget"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-baseline justify-between text-sm">
                  <span>
                    <strong className="text-base">{formatCurrency(b.spent, currency)}</strong> spent
                    of {formatCurrency(b.amount, currency)}
                  </span>
                  <span
                    className={`font-semibold ${
                      b.percentage >= 100
                        ? 'text-rose-600'
                        : b.percentage >= 80
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {b.percentage}%
                  </span>
                </div>

                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {b.spent > b.amount
                    ? `Over budget by ${formatCurrency(b.spent - b.amount, currency)}`
                    : `${formatCurrency(b.remaining, currency)} remaining`}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Set Monthly Budget" maxWidth="max-w-sm">
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <label htmlFor="budget-cat" className="mb-1 block text-sm font-medium">
              Expense Category
            </label>
            <select
              id="budget-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="budget-amt" className="mb-1 block text-sm font-medium">
              Monthly Limit
            </label>
            <input
              id="budget-amt"
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 10000"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Budget
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

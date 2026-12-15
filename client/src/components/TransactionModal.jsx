import { useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { z } from 'zod';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';

const txSchema = z.object({
  type: z.enum(['EXPENSE', 'INCOME']),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  categoryId: z.string().min(1, 'Please select a category'),
  date: z.string().min(1, 'Date is required'),
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK']),
  notes: z.string().max(300).optional(),
});

export default function TransactionModal({
  open,
  onClose,
  onSaved,
  initialTx = null,
  defaultType = 'EXPENSE',
  categories = [],
  onCategoryCreated,
}) {
  const toast = useToast();
  const isEdit = Boolean(initialTx);

  const [form, setForm] = useState({
    type: defaultType,
    amount: '',
    categoryId: '',
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: 'UPI',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#6366f1');
  const [creatingCat, setCreatingCat] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialTx) {
      setForm({
        type: initialTx.type,
        amount: String(initialTx.amount),
        categoryId: initialTx.categoryId,
        date: new Date(initialTx.date).toISOString().slice(0, 10),
        paymentMethod: initialTx.paymentMethod || 'UPI',
        notes: initialTx.notes || '',
      });
    } else {
      const filtered = categories.filter((c) => c.type === defaultType);
      setForm({
        type: defaultType,
        amount: '',
        categoryId: filtered[0]?.id || '',
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: 'UPI',
        notes: '',
      });
    }
    setErrors({});
    setShowNewCat(false);
  }, [open, initialTx, defaultType, categories]);

  const filteredCategories = categories.filter((c) => c.type === form.type);

  const handleTypeChange = (type) => {
    const firstCat = categories.find((c) => c.type === type);
    setForm((prev) => ({
      ...prev,
      type,
      categoryId: firstCat?.id || '',
    }));
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    try {
      const res = await apiFetch('/categories', {
        method: 'POST',
        body: { name: newCatName.trim(), type: form.type, color: newCatColor },
      });
      toast.success(`Added category "${res.data.name}"`);
      onCategoryCreated?.(res.data);
      setForm((prev) => ({ ...prev, categoryId: res.data.id }));
      setNewCatName('');
      setShowNewCat(false);
    } catch (err) {
      toast.error(err.message || 'Could not create category');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    const parsed = txSchema.safeParse(form);
    if (!parsed.success) {
      const errs = {};
      parsed.error.issues.forEach((i) => {
        if (!errs[i.path[0]]) errs[i.path[0]] = i.message;
      });
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await apiFetch(`/transactions/${initialTx.id}`, {
          method: 'PUT',
          body: parsed.data,
        });
        toast.success('Transaction updated');
      } else {
        await apiFetch('/transactions', {
          method: 'POST',
          body: parsed.data,
        });
        toast.success('Transaction added');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to save transaction');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Edit Transaction' : 'Add Transaction'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {['EXPENSE', 'INCOME'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeChange(t)}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                form.type === t
                  ? t === 'EXPENSE'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t === 'EXPENSE' ? 'Expense' : 'Income'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tx-amount" className="mb-1.5 block text-sm font-medium">
              Amount
            </label>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950"
              placeholder="0.00"
            />
            {errors.amount && <p className="mt-1 text-xs text-rose-500">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="tx-date" className="mb-1.5 block text-sm font-medium">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.date && <p className="mt-1 text-xs text-rose-500">{errors.date}</p>}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="tx-category" className="text-sm font-medium">
              Category
            </label>
            <button
              type="button"
              onClick={() => setShowNewCat((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              New category
            </button>
          </div>
          <select
            id="tx-category"
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">Select category</option>
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.categoryId && <p className="mt-1 text-xs text-rose-500">{errors.categoryId}</p>}

          {showNewCat && (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="color"
                value={newCatColor}
                onChange={(e) => setNewCatColor(e.target.value)}
                aria-label="Category color"
                className="h-8 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <button
                type="button"
                onClick={handleCreateCategory}
                disabled={creatingCat}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {creatingCat ? '...' : 'Add'}
              </button>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="tx-method" className="mb-1.5 block text-sm font-medium">
            Payment Method
          </label>
          <select
            id="tx-method"
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="BANK">Bank Transfer</option>
            <option value="CASH">Cash</option>
          </select>
        </div>

        <div>
          <label htmlFor="tx-notes" className="mb-1.5 block text-sm font-medium">
            Notes (optional)
          </label>
          <textarea
            id="tx-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="e.g., Groceries at BigBasket"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Add transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

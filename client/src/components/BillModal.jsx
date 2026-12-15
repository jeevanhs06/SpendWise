import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';

export const BILL_TYPE_OPTIONS = [
  { value: 'EMI', label: 'EMI / Loan' },
  { value: 'CREDIT_CARD', label: 'Credit Card Bill' },
  { value: 'ELECTRICITY', label: 'Electricity' },
  { value: 'WATER', label: 'Water' },
  { value: 'GAS', label: 'Gas' },
  { value: 'INTERNET_MOBILE', label: 'Internet / Mobile' },
  { value: 'RENT', label: 'Rent' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'SUBSCRIPTION', label: 'Subscription' },
  { value: 'CUSTOM', label: 'Custom' },
];

export default function BillModal({ open, onClose, onSaved, initialBill = null }) {
  const toast = useToast();
  const isEdit = Boolean(initialBill);

  const [form, setForm] = useState({
    name: '',
    billType: 'EMI',
    amount: '',
    isVariableAmount: false,
    dueDay: '5',
    frequency: 'MONTHLY',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    reminderLeadDays: '3',
    notes: '',
    // EMI
    loanName: '',
    totalTenure: '',
    installmentsPaid: '0',
    principal: '',
    interestRate: '',
    // Credit card
    cardName: '',
    cardLast4: '',
    statementDate: '',
    ccDueDate: '',
    minimumDue: '',
    totalDue: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialBill) {
      setForm({
        name: initialBill.name || '',
        billType: initialBill.billType || 'CUSTOM',
        amount: String(initialBill.amount ?? ''),
        isVariableAmount: Boolean(initialBill.isVariableAmount),
        dueDay: initialBill.dueDay ? String(initialBill.dueDay) : '',
        frequency: initialBill.frequency || 'MONTHLY',
        startDate: initialBill.startDate
          ? new Date(initialBill.startDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        endDate: initialBill.endDate
          ? new Date(initialBill.endDate).toISOString().slice(0, 10)
          : '',
        reminderLeadDays: String(initialBill.reminderLeadDays ?? 3),
        notes: initialBill.notes || '',
        loanName: initialBill.loanName || '',
        totalTenure: initialBill.totalTenure ? String(initialBill.totalTenure) : '',
        installmentsPaid: String(initialBill.installmentsPaid ?? 0),
        principal: initialBill.principal ? String(initialBill.principal) : '',
        interestRate: initialBill.interestRate ? String(initialBill.interestRate) : '',
        cardName: initialBill.cardName || '',
        cardLast4: initialBill.cardLast4 || '',
        statementDate: initialBill.statementDate ? String(initialBill.statementDate) : '',
        ccDueDate: initialBill.ccDueDate ? String(initialBill.ccDueDate) : '',
        minimumDue: initialBill.minimumDue ? String(initialBill.minimumDue) : '',
        totalDue: initialBill.totalDue ? String(initialBill.totalDue) : '',
      });
    } else {
      setForm({
        name: '',
        billType: 'EMI',
        amount: '',
        isVariableAmount: false,
        dueDay: '5',
        frequency: 'MONTHLY',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '',
        reminderLeadDays: '3',
        notes: '',
        loanName: '',
        totalTenure: '',
        installmentsPaid: '0',
        principal: '',
        interestRate: '',
        cardName: '',
        cardLast4: '',
        statementDate: '',
        ccDueDate: '',
        minimumDue: '',
        totalDue: '',
      });
    }
  }, [open, initialBill]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Bill name is required');
      return;
    }

    const payload = {
      name: form.name.trim(),
      billType: form.billType,
      amount: Number(form.amount || form.totalDue || 0),
      isVariableAmount: form.isVariableAmount,
      dueDay: form.dueDay ? Number(form.dueDay) : null,
      frequency: form.frequency,
      startDate: form.startDate,
      endDate: form.endDate || null,
      reminderLeadDays: Number(form.reminderLeadDays || 3),
      notes: form.notes || null,
    };

    if (form.billType === 'EMI') {
      payload.loanName = form.loanName || null;
      payload.totalTenure = form.totalTenure ? Number(form.totalTenure) : null;
      payload.installmentsPaid = Number(form.installmentsPaid || 0);
      payload.principal = form.principal ? Number(form.principal) : null;
      payload.interestRate = form.interestRate ? Number(form.interestRate) : null;
    }

    if (form.billType === 'CREDIT_CARD') {
      payload.cardName = form.cardName || null;
      payload.cardLast4 = form.cardLast4 || null;
      payload.statementDate = form.statementDate ? Number(form.statementDate) : null;
      payload.ccDueDate = form.ccDueDate ? Number(form.ccDueDate) : null;
      payload.minimumDue = form.minimumDue ? Number(form.minimumDue) : null;
      payload.totalDue = form.totalDue ? Number(form.totalDue) : null;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await apiFetch(`/bills/${initialBill.id}`, { method: 'PUT', body: payload });
        toast.success('Recurring bill updated');
      } else {
        await apiFetch('/bills', { method: 'POST', body: payload });
        toast.success('Recurring bill created');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to save bill');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Recurring Bill' : 'Add Recurring Bill'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bill-name" className="mb-1 block text-sm font-medium">
              Bill / Payment Name
            </label>
            <input
              id="bill-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Home Loan EMI, HDFC Credit Card"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="bill-type" className="mb-1 block text-sm font-medium">
              Bill Type
            </label>
            <select
              id="bill-type"
              value={form.billType}
              onChange={(e) => setForm({ ...form, billType: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            >
              {BILL_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bill-amount" className="mb-1 block text-sm font-medium">
              Amount
            </label>
            <input
              id="bill-amount"
              type="number"
              step="0.01"
              min="0"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="bill-freq" className="mb-1 block text-sm font-medium">
              Frequency
            </label>
            <select
              id="bill-freq"
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="MONTHLY">Monthly</option>
              <option value="QUARTERLY">Quarterly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>

          <div>
            <label htmlFor="bill-dueDay" className="mb-1 block text-sm font-medium">
              Due Day of Month (1-31)
            </label>
            <input
              id="bill-dueDay"
              type="number"
              min="1"
              max="31"
              value={form.dueDay}
              onChange={(e) => setForm({ ...form, dueDay: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="bill-lead" className="mb-1 block text-sm font-medium">
              Reminder Lead Days
            </label>
            <input
              id="bill-lead"
              type="number"
              min="0"
              max="30"
              value={form.reminderLeadDays}
              onChange={(e) => setForm({ ...form, reminderLeadDays: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="bill-start" className="mb-1 block text-sm font-medium">
              Start Date
            </label>
            <input
              id="bill-start"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="bill-end" className="mb-1 block text-sm font-medium">
              End Date (optional)
            </label>
            <input
              id="bill-end"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.isVariableAmount}
            onChange={(e) => setForm({ ...form, isVariableAmount: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          Variable amount (confirm actual amount when marking as paid)
        </label>

        {/* EMI Extra Fields */}
        {form.billType === 'EMI' && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
            <h3 className="mb-3 text-sm font-semibold text-indigo-900 dark:text-indigo-200">
              EMI & Loan Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Loan Name (e.g. Car Loan)"
                value={form.loanName}
                onChange={(e) => setForm({ ...form, loanName: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                placeholder="Total Tenure (months)"
                value={form.totalTenure}
                onChange={(e) => setForm({ ...form, totalTenure: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                placeholder="Installments Paid"
                value={form.installmentsPaid}
                onChange={(e) => setForm({ ...form, installmentsPaid: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                placeholder="Principal Amount"
                value={form.principal}
                onChange={(e) => setForm({ ...form, principal: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Interest Rate (% p.a.)"
                value={form.interestRate}
                onChange={(e) => setForm({ ...form, interestRate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        )}

        {/* Credit Card Extra Fields */}
        {form.billType === 'CREDIT_CARD' && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900 dark:bg-rose-950/30">
            <h3 className="mb-3 text-sm font-semibold text-rose-900 dark:text-rose-200">
              Credit Card Details
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Card Name (e.g. HDFC Regalia)"
                value={form.cardName}
                onChange={(e) => setForm({ ...form, cardName: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                maxLength={4}
                placeholder="Last 4 digits"
                value={form.cardLast4}
                onChange={(e) => setForm({ ...form, cardLast4: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Statement Day (1-31)"
                value={form.statementDate}
                onChange={(e) => setForm({ ...form, statementDate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                min="1"
                max="31"
                placeholder="Due Day (1-31)"
                value={form.ccDueDate}
                onChange={(e) => setForm({ ...form, ccDueDate: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Minimum Due"
                value={form.minimumDue}
                onChange={(e) => setForm({ ...form, minimumDue: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Total Due"
                value={form.totalDue}
                onChange={(e) => setForm({ ...form, totalDue: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="bill-notes" className="mb-1 block text-sm font-medium">
            Notes (optional)
          </label>
          <textarea
            id="bill-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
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
            {isEdit ? 'Save changes' : 'Create bill'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

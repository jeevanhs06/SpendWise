import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  CreditCard,
  Edit2,
  Landmark,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/currency';
import BillModal, { BILL_TYPE_OPTIONS } from '../components/BillModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';

const STATUS_BADGE = {
  OVERDUE: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  DUE_SOON: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  UPCOMING: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  PAID: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export default function BillsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const currency = user?.currency || 'INR';

  const [tab, setTab] = useState('instances'); // instances | schedules
  const [instances, setInstances] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('BANK');
  const [paying, setPaying] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [instRes, billsRes] = await Promise.all([
        apiFetch('/bills/instances'),
        apiFetch('/bills'),
      ]);
      setInstances(instRes.data);
      setBills(billsRes.data);

      const payId = searchParams.get('pay');
      if (payId) {
        const match = instRes.data.find((i) => i.id === payId && i.status !== 'PAID');
        if (match) {
          setPayTarget(match);
          setPayAmount(String(match.amount));
        }
        setSearchParams({}, { replace: true });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, [searchParams, setSearchParams, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await apiFetch(`/bills/instances/${payTarget.id}/pay`, {
        method: 'POST',
        body: {
          paidAmount: Number(payAmount || payTarget.amount),
          paymentMethod: payMethod,
        },
      });
      toast.success(
        res.data.isCompleted
          ? 'Final installment paid! EMI completed.'
          : 'Marked as paid & logged transaction!'
      );
      setPayTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleDeleteBill = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/bills/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Recurring bill deleted');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete bill');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Recurring Bills & EMIs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track EMIs, credit card statements, utilities, rent, and subscriptions
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingBill(null);
            setBillModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Recurring Bill
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab('instances')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'instances'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Due & Upcoming ({instances.filter((i) => i.status !== 'PAID').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('schedules')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'schedules'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          All Schedules ({bills.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : tab === 'instances' ? (
        instances.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No bill occurrences yet. Add a recurring bill to start tracking due dates!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {instances.map((inst) => (
              <div
                key={inst.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{inst.recurringBill?.name}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_BADGE[inst.status] || STATUS_BADGE.UPCOMING
                        }`}
                      >
                        {inst.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Due: {new Date(inst.dueDate).toLocaleDateString()} •{' '}
                      {BILL_TYPE_OPTIONS.find((b) => b.value === inst.recurringBill?.billType)?.label}
                    </p>
                  </div>
                  <p className="text-lg font-bold">{formatCurrency(inst.amount, currency)}</p>
                </div>

                {inst.status !== 'PAID' ? (
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setPayTarget(inst);
                        setPayAmount(String(inst.amount));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark as Paid
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Paid {formatCurrency(inst.paidAmount || inst.amount, currency)} on{' '}
                    {inst.paidAt ? new Date(inst.paidAt).toLocaleDateString() : ''}
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      ) : bills.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No recurring schedules configured yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bills.map((bill) => {
            const tenure = bill.totalTenure || 0;
            const paid = bill.installmentsPaid || 0;
            const emiPct = tenure > 0 ? Math.min(100, Math.round((paid / tenure) * 100)) : 0;

            return (
              <div
                key={bill.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      {bill.billType === 'EMI' && <Landmark className="h-4 w-4 text-indigo-600" />}
                      {bill.billType === 'CREDIT_CARD' && (
                        <CreditCard className="h-4 w-4 text-rose-600" />
                      )}
                      <h3 className="font-semibold">{bill.name}</h3>
                      {bill.isCompleted && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Completed
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatCurrency(bill.amount, currency)} • {bill.frequency} • Day{' '}
                      {bill.dueDay || bill.ccDueDate || new Date(bill.startDate).getDate()}
                      {bill.cardLast4 ? ` • Card •••• ${bill.cardLast4}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBill(bill);
                        setBillModalOpen(true);
                      }}
                      aria-label="Edit bill"
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(bill)}
                      aria-label="Delete bill"
                      className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* EMI Progress Bar */}
                {bill.billType === 'EMI' && tenure > 0 && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>
                        {bill.loanName ? `${bill.loanName} • ` : ''}
                        {paid} of {tenure} installments paid ({tenure - paid} remaining)
                      </span>
                      <span className="font-semibold">{emiPct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${emiPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Credit Card Summary */}
                {bill.billType === 'CREDIT_CARD' && (bill.minimumDue || bill.totalDue) && (
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400">
                    {bill.minimumDue != null && (
                      <span>Min Due: {formatCurrency(bill.minimumDue, currency)}</span>
                    )}
                    {bill.totalDue != null && (
                      <span>Total Due: {formatCurrency(bill.totalDue, currency)}</span>
                    )}
                    {bill.statementDate && <span>Statement Day: {bill.statementDate}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pay Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Pay ${payTarget?.recurringBill?.name || 'Bill'}`}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          <div>
            <label htmlFor="pay-amount" className="mb-1 block text-sm font-medium">
              Amount Paid
            </label>
            <input
              id="pay-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label htmlFor="pay-method" className="mb-1 block text-sm font-medium">
              Payment Method
            </label>
            <select
              id="pay-method"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="BANK">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="CASH">Cash</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={paying}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {paying && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Payment
            </button>
          </div>
        </form>
      </Modal>

      <BillModal
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        onSaved={loadData}
        initialBill={editingBill}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteBill}
        loading={deleting}
        title="Delete recurring bill"
        message={`Delete "${deleteTarget?.name}" and its scheduled occurrences?`}
        confirmText="Delete"
      />
    </div>
  );
}

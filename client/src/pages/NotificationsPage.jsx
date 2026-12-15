import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('center'); // center | settings
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const [settings, setSettings] = useState({
    emailEnabled: true,
    inAppEnabled: true,
    reminderDays: '7,3,1',
    quietHoursStart: '',
    quietHoursEnd: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [notifRes, setRes] = await Promise.all([
        apiFetch('/notifications'),
        apiFetch('/notifications/settings'),
      ]);
      setNotifications(notifRes.data.items);
      setUnreadCount(notifRes.data.unreadCount);
      setSettings({
        emailEnabled: setRes.data.emailEnabled,
        inAppEnabled: setRes.data.inAppEnabled,
        reminderDays: setRes.data.reminderDays || '7,3,1',
        quietHoursStart: setRes.data.quietHoursStart || '',
        quietHoursEnd: setRes.data.quietHoursEnd || '',
      });
    } catch (err) {
      toast.error(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkRead = async (id) => {
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleClearAll = async () => {
    try {
      await apiFetch('/notifications', { method: 'DELETE' });
      setNotifications([]);
      setUnreadCount(0);
      toast.success('Notifications cleared');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRunReminders = async () => {
    setChecking(true);
    try {
      const res = await apiFetch('/notifications/run-reminders', { method: 'POST' });
      toast.success(`Checked ${res.data.checked} bills, sent ${res.data.sent} new alert(s)`);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChecking(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiFetch('/notifications/settings', {
        method: 'PUT',
        body: settings,
      });
      toast.success('Notification preferences saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save preferences');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Alerts & Reminders</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunReminders}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            Check Dues Now
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab('center')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'center'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Notification Center
        </button>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            tab === 'settings'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Reminder Settings
        </button>
      </div>

      {tab === 'center' ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <span className="text-sm font-semibold">Recent Alerts</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={unreadCount === 0}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                disabled={notifications.length === 0}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear all
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2 p-5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center text-sm text-slate-500 dark:text-slate-400">
              <Bell className="mb-2 h-8 w-8 opacity-40" />
              You&apos;re all caught up! No notifications right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 px-5 py-4 ${
                    !n.isRead ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-indigo-600" />}
                      <p className="text-sm font-semibold">{n.title}</p>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                      {n.link && (
                        <Link
                          to={n.link}
                          className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          View / Pay
                        </Link>
                      )}
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      aria-label="Mark as read"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Email Alerts</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Receive payment reminders with a quick Mark as Paid link
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.emailEnabled}
              onChange={(e) => setSettings((s) => ({ ...s, emailEnabled: e.target.checked }))}
              className="h-5 w-5 rounded border-slate-300 text-indigo-600"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">In-App Notifications</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Show alerts in the SpendWise notification bell
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.inAppEnabled}
              onChange={(e) => setSettings((s) => ({ ...s, inAppEnabled: e.target.checked }))}
              className="h-5 w-5 rounded border-slate-300 text-indigo-600"
            />
          </div>

          <div>
            <label htmlFor="reminder-days" className="mb-1 block text-sm font-medium">
              Reminder Days Before Due Date (comma-separated)
            </label>
            <input
              id="reminder-days"
              type="text"
              value={settings.reminderDays}
              onChange={(e) => setSettings((s) => ({ ...s, reminderDays: e.target.value }))}
              placeholder="7,3,1"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="quiet-start" className="mb-1 block text-sm font-medium">
                Quiet Hours Start
              </label>
              <input
                id="quiet-start"
                type="time"
                value={settings.quietHoursStart}
                onChange={(e) => setSettings((s) => ({ ...s, quietHoursStart: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="quiet-end" className="mb-1 block text-sm font-medium">
                Quiet Hours End
              </label>
              <input
                id="quiet-end"
                type="time"
                value={settings.quietHoursEnd}
                onChange={(e) => setSettings((s) => ({ ...s, quietHoursEnd: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Preferences
          </button>
        </form>
      )}
    </div>
  );
}

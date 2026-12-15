import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDedupKey,
  evaluateReminderForBill,
  isWithinQuietHours,
  parseReminderDays,
} from '../src/services/reminder.service.js';

test('parseReminderDays parses comma-separated positive integers', () => {
  assert.deepEqual(parseReminderDays('7, 3, 1'), [7, 3, 1]);
  assert.deepEqual(parseReminderDays('5,abc,0,2'), [5, 2]);
});

test('evaluateReminderForBill triggers on X days before, due day, and overdue', () => {
  const today = new Date('2026-08-10T08:00:00Z');

  // 7 days before
  const in7Days = evaluateReminderForBill({
    dueDate: new Date('2026-08-17T09:00:00Z'),
    today,
    reminderDays: [7, 3, 1],
  });
  assert.equal(in7Days.shouldNotify, true);
  assert.equal(in7Days.reminderType, 'BEFORE_7');

  // 5 days before (not in [7,3,1])
  const in5Days = evaluateReminderForBill({
    dueDate: new Date('2026-08-15T09:00:00Z'),
    today,
    reminderDays: [7, 3, 1],
  });
  assert.equal(in5Days.shouldNotify, false);

  // Due today
  const dueToday = evaluateReminderForBill({
    dueDate: new Date('2026-08-10T09:00:00Z'),
    today,
    reminderDays: [7, 3, 1],
  });
  assert.equal(dueToday.shouldNotify, true);
  assert.equal(dueToday.reminderType, 'DUE_TODAY');

  // Overdue
  const overdue = evaluateReminderForBill({
    dueDate: new Date('2026-08-08T09:00:00Z'),
    today,
    reminderDays: [7, 3, 1],
  });
  assert.equal(overdue.shouldNotify, true);
  assert.equal(overdue.reminderType, 'OVERDUE');
  assert.equal(overdue.status, 'OVERDUE');
});

test('isWithinQuietHours handles overnight and daytime windows', () => {
  const lateNight = new Date(2026, 7, 10, 23, 30);
  const morning = new Date(2026, 7, 10, 8, 30);

  assert.equal(isWithinQuietHours(lateNight, '22:00', '07:00'), true);
  assert.equal(isWithinQuietHours(morning, '22:00', '07:00'), false);
  assert.equal(isWithinQuietHours(morning, '08:00', '09:00'), true);
});

test('buildDedupKey produces deterministic key per bill, day, and reminder type', () => {
  const day = new Date('2026-08-10T08:00:00Z');
  const k1 = buildDedupKey('inst_1', day, 'BEFORE_3');
  const k2 = buildDedupKey('inst_1', day, 'BEFORE_3');
  const k3 = buildDedupKey('inst_1', day, 'BEFORE_1');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

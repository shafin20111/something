/**
 * Payload-First Security TDD specification tests for Solace Firestore Rules.
 * Covers all "Dirty Dozen" adversarial payloads against the deployed ruleset.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read',
    operation: 'get',
    path: 'moodLogs/log_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email write',
    operation: 'create',
    path: 'moodLogs/log_1',
    auth: { uid: 'userA', email_verified: false },
    payload: { userId: 'userA', moodScore: 3 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing on create',
    operation: 'create',
    path: 'journalEntries/entry_1',
    auth: { uid: 'attacker', email_verified: true },
    payload: { userId: 'victim', title: 'Spoof', content: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-user list query scraping',
    operation: 'list',
    path: 'moodLogs',
    auth: { uid: 'attacker', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection',
    operation: 'create',
    path: 'moodLogs/log_shadow',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userA', moodScore: 4, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path variable ID poisoning',
    operation: 'create',
    path: 'moodLogs/bad$id',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userA', moodScore: 4 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client timestamp forgery',
    operation: 'create',
    path: 'journalEntries/entry_time',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable owner reassignment on update',
    operation: 'update',
    path: 'journalEntries/entry_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value poisoning on update (out-of-range moodScore)',
    operation: 'update',
    path: 'moodLogs/log_1',
    auth: { uid: 'userA', email_verified: true },
    payload: { moodScore: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Array exhaustion / invalid element type',
    operation: 'create',
    path: 'moodLogs/log_arr',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userA', triggers: [123, 456] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Safety plan / user profile cross-user enumeration',
    operation: 'get',
    path: 'safetyPlans/userB',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Breathing session invalid duration / range tampering',
    operation: 'create',
    path: 'breathingSessions/session_bad',
    auth: { uid: 'userA', email_verified: true },
    payload: { userId: 'userA', technique: 'box', durationSeconds: -10, calmBefore: 1, calmAfter: 5 },
    expected: 'PERMISSION_DENIED',
  },
];

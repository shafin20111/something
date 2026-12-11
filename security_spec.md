# Security Specification — Solace Emotional Well-Being App

## 1. Data Invariants
1. **Strict Ownership**: Every document in `users`, `moodLogs`, `checkIns`, `journalEntries`, `breathingSessions`, and `safetyPlans` belongs strictly to a single authenticated, email-verified user (`request.auth.uid`). No cross-user reads, lists, updates, or deletes are permitted.
2. **Immutable Identity & Creation Time**: `userId` and `createdAt` are set once on creation (`userId == request.auth.uid`, `createdAt == request.time`) and can never be changed on update.
3. **Strict Schema & Key Containment**: Every collection validates all required fields on create (`hasAll` + `hasOnly`) and restricts mutable fields on update (`affectedKeys().hasOnly(...)`) while running `isValid[Entity](incoming())`.
4. **Bounded Strings & Arrays**: Every string enforces `.size()` limits matching `firebase-blueprint.json`; every array enforces `.size() <= MAX` and checks the first element type when non-empty.
5. **Path Variable Hardening**: Every single-document operation validates document IDs with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
6. **PII Isolation**: `/users/{userId}` and `/safetyPlans/{userId}` forbid `list` queries entirely and restrict `get` to `isOwner(userId)`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read `/moodLogs/log1` with `auth == null`.
2. **Unverified Email Write**: Create `/moodLogs/log1` with `auth.uid = 'userA'` and `auth.token.email_verified = false`.
3. **Identity Spoofing on Create**: Create `/journalEntries/entry1` with `userId: 'victimUid'` while signed in as `'attackerUid'`.
4. **Cross-User Query Scraping**: `list` `/moodLogs` without `where('userId', '==', auth.uid)` or querying another user's `userId`.
5. **Shadow Field Injection**: Create `/moodLogs/log1` with all valid fields plus `"isAdmin": true`.
6. **ID Poisoning**: Create `/moodLogs/bad$id..with..slash` or a 300-character document ID.
7. **Timestamp Forgery**: Create `/journalEntries/entry1` with a backdated `createdAt` instead of `request.time`.
8. **Immutable Owner Reassignment**: Update `/journalEntries/entry1` changing `userId` from `'userA'` to `'userB'`.
9. **Value Poisoning on Update**: Update `/moodLogs/log1` setting `moodScore: 999` or `note` > 500 characters.
10. **Array Exhaustion**: Create `/moodLogs/log1` with 25 items in `triggers` (exceeding max 8) or non-string first element `[123]`.
11. **PII / Safety Plan Enumeration**: Attempt `list` on `/users` or `/safetyPlans`, or `get` `/safetyPlans/userB` as `userA`.
12. **Client-Side Breathing Session Tampering**: Attempt `update` or `delete` on `/breathingSessions/{sessionId}`? Wait—if a user wants to delete their own breathing history or delete a journal entry, `delete` by owner is allowed for their own records (`moodLogs`, `checkIns`, `journalEntries`, `breathingSessions`), whereas tampering with `durationSeconds: -50` or `calmAfter: 99` on create is rejected!

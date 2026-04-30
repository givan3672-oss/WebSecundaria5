# Security Specification - Secundaria Martin Rico

## Data Invariants
1. **Public Read Access**: Most content (news, events, projects, academic info) is publicly viewable.
2. **Admin-Only Write Access**: All CMS content and institutional configuration can only be modified by authenticated users with the 'admin' role.
3. **Contact Messages Integrity**: Anyone can submit a contact message (create), but only admins can read or delete them.
4. **User Profile Privacy**: Users can only read their own profile. Admins can read all profiles.
5. **No Self-Promotion**: Users cannot grant themselves the 'admin' role.

## The "Dirty Dozen" Payloads (Attack Scenarios)
1. **Shadow Admin**: Create a user doc with `role: 'admin'` as an unauthenticated/low-privilege user.
2. **Config Hijack**: Update `config/general` with a malicious `virtualTourUrl` as a guest.
3. **News Poisoning**: Post a false news item with a 2MB content string to exhaust storage/cost.
4. **Identity Spoofing**: Attempt to update a news item's `title` where the rule check relies on a field that doesn't exist.
5. **PII Scraping**: Attempting to list all documents in `contact_messages` as an unauthenticated user.
6. **Relational Orphan**: Create a `Subject` with a fake `gradeId` that doesn't exist.
7. **Terminal State Break**: (N/A for this app, but relevant for future status fields)
8. **Recursive Cost Attack**: Forcing the rule engine into infinite lookups (Recursion bug identified in current rules).
9. **ID Poisoning**: Creating documents with 1.5KB junk characters as IDs.
10. **Timestamp Spoofing**: Setting `createdAt` to a future date manually.
11. **Shadow Field Injection**: Adding `isVerified: true` to a news item doc.
12. **Blanket Query Scraping**: Attempting to query `contact_messages` without being an admin.

## Test Runner (Logic Definitions for `firestore.rules.test.ts`)
- `it('rejects guest writing to news')`
- `it('rejects user promoting themselves to admin')`
- `it('allows guest to read news')`
- `it('allows guest to submit contact message')`
- `it('rejects guest reading contact messages')`
- `it('allows superadmin to manage users')`

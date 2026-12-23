# Security Overview — Lifeline VET

## What Is Protected
- **Default Deny**: `firestore.rules` denies all reads and writes unless explicitly matched below.
- **Role & Verification Integrity**: Users can read/write only their own `users/{uid}` document and **cannot modify `role` or `verified`**. Doctors and shops always start with `verified: false` and cannot write to public `/vets` or `/shops` listings until an admin verifies them.
- **Private Animals & Reminders**: `animals/{id}` is readable and writable **only** by `ownerUid == request.auth.uid`. No wildcard reads of private collections.
- **Verified Public Listings**: Any signed-in user can read `/vets` and `/shops`. Only the matching **verified** doctor/shop can write their own document.
- **Appointment Isolation**: A client creates `/appts` only for themselves and only for a doctor that exists in `/vets`. Only the involved client and doctor can read. Doctors can update **only** `status`, `visit`, `shopUid`, `updatedAt` (`affectedKeys().hasOnly(...)`).
- **Prescription & Order Integrity**: Clients can create `/orders` only when `apptId` belongs to them AND `items == appt.visit.rx`. Only the involved client, vet, and shop can read. Shops can update **only** `status`, `reply`, `updatedAt`.
- **Admin Enforcement**: Only accounts with `role == "admin"` (set manually in Firebase Console) can verify/unverify users or create/edit/delete `/notices`. All admin actions append to `/auditLogs` (append-only; never editable/deletable).
- **XSS Prevention**: All untrusted user text is escaped via `esc()` before rendering. Medicine names strip ASCII control characters while preserving `/`, `%`, `.`, and `-`.
- **AI Safety & Privacy**: Chatbot uses Firebase AI Logic (no raw Gemini key in frontend), session-only history, 20 messages/hour cap, strict system instructions (no diagnosis, no drug doses, prompt-injection defense), and minimal animal context (species, age, vaccine status only).

## What Is Not Yet Done
- Enforcing **App Check** in production (placeholders included; requires your reCAPTCHA site key).
- **HTTP-referrer API key restriction** (configured by you in Google Cloud Console).
- True server-side **rate limiting** (Spark plan has no Cloud Functions; daily caps live in `/rateLimits` + UI checks).
- Professional **veterinary medical review** of `data/vaccines.json`, care tips, and rule-based photo guidance.
- Automated Firestore Rules Emulator testing inside CI.

## How to Verify a Doctor or Medicine Shop
**Preferred (Admin Portal):**
1. Sign in to `admin.html` using an account whose `users/{uid}.role` was set to `"admin"` in the Firebase Console.
2. Click **Verify** beside the pending doctor or medicine shop. This updates `verified: true` and writes an entry to `auditLogs`.

**Manual Fallback (Firebase Console):**
1. Open Cloud Firestore → `users` → select the target UID.
2. Change `verified` from `false` to `true` and save.

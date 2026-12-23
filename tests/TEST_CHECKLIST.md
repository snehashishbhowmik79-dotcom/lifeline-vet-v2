# Lifeline VET — Test Checklist

## Automated Tests (`tests/test-suite.mjs`)
Run with:
```bash
node tests/test-suite.mjs
```
Covers:
- `addDaysISO` & vaccine status calculation (`overdue`, `due_soon`, `ok`, `unset`)
- Straight-line Haversine distance sorting (unlocated doctors listed last)
- `esc()` XSS sanitization & `cleanMedicineName()` symbol handling (`Meloxicam inj 1.5 mg/ml`)
- `whatsappHref()` country code `91` prefixing for 10-digit numbers
- `parseStockCSV()` bulk medicine parsing
- `computeRatingSummary()` hides average until 3+ ratings
- `isNoticeActive()` hides expired notices
- `buildVaccineICS()` generates valid `.ics` calendar data
- `i18n.js` EN & BN key parity check
- `ai-chat.js` fallback checks: Bengali query, emergency redirect, drug-dose refusal, prompt-injection guard, off-topic reply
- `photo-check.js` emergency alert & non-diagnosis disclaimer
- `firestore.rules` static assertions (default deny, locked `role`/`verified`, `hasOnly`, `visit.rx` check, notices admin-only, audit log append-only)

## Manual End-to-End Checklist
- [ ] Sign up as Client, Doctor, and Medicine Shop; verify Doctors and Shops show **Waiting for verification** and do not appear in public lists.
- [ ] Open `admin.html` as admin, verify a doctor and a shop, confirm an entry appears in **Audit Log**.
- [ ] Add an animal (with optional Pashu Aadhaar / ear-tag) — verify its **Vaccine Chart** auto-opens with the past-dose hint.
- [ ] Record a past vaccine dose with 3m / 4m / 6m / 1y interval; verify `Next due = lastGiven + interval`; test Edit date & Mark as not given.
- [ ] Reload / log in again — verify **"Reminders for you"** dialog opens once (skip if 0 animals), is readable in **Dark Mode**, and "View alerts" navigates to notices.
- [ ] Click **Add to calendar (.ics)** and **Share on WhatsApp** on a due vaccine.
- [ ] In **Find Vet**, test geolocation permission grant & denial, **"Nearest doctor to you"** badge, straight-line note, unlocated doctor listed last, species/fee/"Available now" filters.
- [ ] Tap a doctor card to open the **Doctor Consultation Profile**: confirm full-bleed portrait hero, soft-yellow `<` back button, name/subtitle/rating/location, yellow **Book a service** button, **Call** & **Directions** (+ **WhatsApp**), **About** card with Reg. No., **Services** card with `₹` prices & chevrons, and tapping a service opens booking pre-selected!
- [ ] Book appointment, switch to Doctor dashboard, mark Seen, write visit + prescription (test Rx template), save & print Rx.
- [ ] Back in Client, open **Medicines**, filter shops by medicine name, select multiple shops via checkboxes, send prescription, verify duplicate pending order is blocked.
- [ ] Switch to Shop dashboard, add stock including `Meloxicam inj 1.5 mg/ml`, test bulk CSV paste & low-stock badge, send quote reply (one available, one unavailable).
- [ ] Back in Client, verify **Lowest price** chip, total per shop, **Partially available** chip, timeline (`Sent → Quoted → Ready → Done`), confirm order.
- [ ] In Shop dashboard, click **Mark Ready** and verify stock is deducted **only for available items**.
- [ ] Toggle **English / বাংলা** on every screen (including Print/PDF view and Ask Lifeline chatbot) and check Dark Mode + High Contrast + `A+` font size.
- [ ] Test **Ask Lifeline** chatbot: Bengali question, emergency question, drug-dose question (refused), prompt-injection attempt, off-topic question, offline FAQ fallback.
- [ ] Test **Check with photo**: confirm explicit "This is not a diagnosis. Please see a vet." and no AI claim.
- [ ] Verify no founder/developer names or copyright lines in the footer, and "Reset demo data" appears only inside demo mode.

## Firestore Rules Forbidden-Action Tests (run in Firebase Console Rules Playground / Emulator)
1. Regular user attempts `update` on own `users/{uid}` changing `role` to `'admin'` or `verified` to `true` → **DENY**.
2. User A attempts `read` on User B's `animals/{id}` → **DENY**.
3. Unverified doctor attempts `write` to `vets/{uid}` → **DENY**.
4. Regular user attempts `create` on `notices/{id}` → **DENY**.
5. Client attempts `create` on `orders/{id}` where `items` differs from `appt.visit.rx` → **DENY**.
6. Shop attempts `update` on `orders/{id}` modifying `items` or `clientUid` → **DENY**.
7. Admin attempts `update` or `delete` on `auditLogs/{id}` → **DENY**.

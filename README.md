# Lifeline VET

**Care, Cure, Protect** — A mobile-first web platform connecting animal owners, veterinary doctors, and medicine shops in Tripura, India. Designed for low-end phones, slow connections, and static hosting (GitHub Pages) on the Firebase **Spark (free)** plan.

## Try Immediately (Demo Mode)
Open `index.html` over any local static server (for example `npx serve .` or VS Code Live Server). Because `firebase-config.js` contains placeholders, the app starts cleanly in **localStorage Demo Mode** with realistic fake Tripura sample data (no internet or keys needed).

- Click **Try Demo Mode** for the animal owner view (includes the **Doctor Consultation Profile** card with hero portrait, yellow **Book a service** CTA, **Call**, **Directions**, **WhatsApp**, **About**, and **Services** list).
- Use the role switcher in the top demo banner to jump between **Animal Owner**, **Veterinary Doctor**, **Medicine Shop**, and **Admin**.

## Firebase Setup (Spark Plan Only)
1. **Create a Firebase project** in the Firebase Console.
2. **Enable Email/Password Authentication**: Build → Authentication → Sign-in method → Email/Password → Enable.
3. **Create Cloud Firestore**: Build → Firestore Database → Create database → select region **`asia-south1` (Mumbai)** → Start in production mode.
4. **Publish Security Rules**: Copy the entire contents of `firestore.rules` into Firestore → Rules → Publish (or deploy via `firebase deploy --only firestore:rules`).
5. **Paste Web App Config**: Project Settings → Your apps → Web app → copy the keys into `firebase-config.js`.
6. **Restrict the Firebase API Key by HTTP Referrer**:
   - Open Google Cloud Console → APIs & Services → Credentials → select your Browser API key.
   - Under *Application restrictions*, select **Websites (HTTP referrers)** and add:
     - `https://<your-username>.github.io/*`
     - `http://localhost:*/*` (only during local development)
   - Save.
7. **Enable App Check (reCAPTCHA v3)** *(required for AI Logic & recommended for Firestore/Auth)*:
   - Register your domain in Google reCAPTCHA Admin (v3).
   - Firebase Console → Build → App Check → Apps → Register web app with the reCAPTCHA site key.
   - Set `APP_CHECK_CONFIG.enabled = true` and paste `recaptchaSiteKey` in `firebase-config.js`.
   - Enforce App Check on Firestore & AI Logic once verified.
8. **Enable Firebase AI Logic (Gemini Developer API)**:
   - Firebase Console → Build → AI Logic → Get started → select **Gemini Developer API** (free Spark tier).
   - No raw Gemini API key is placed in frontend code.
   - Set `AI_LOGIC_CONFIG.enabled = true` in `firebase-config.js`.
9. **Create an Admin Account**:
   - Sign up normally via the app.
   - In Firestore → `users/{your-uid}`, manually change `role` to `"admin"` and `verified` to `true`.
   - Open `admin.html` to verify/unverify doctors & shops, manage campaign notices, view the append-only audit log, and inspect anonymous event counters.

## Updating Vaccine Schedules Without Changing Code
Edit `data/vaccines.json`. Each species lists vaccine entries with English & Bengali names, first-dose age, default repeat interval in days, and notes. The file is marked `pending_vet_review` until reviewed by a licensed veterinarian.

## Adding Kokborok Language Support
`js/i18n.js` exposes `registerLanguage('kok', { ... })`. Create a single dictionary file mapping the same keys as `en`/`bn` and register it at startup.

## Deploying to GitHub Pages
All paths are relative (`./`). Push this folder to a GitHub repository, open **Settings → Pages**, set the source to the branch root, and save.

## Limitations & Roadmap (Not Yet Implemented)
- Real SMS and push notifications when the app is closed (*coming soon — roadmap only*).
- Government Pashu Aadhaar server integration (ear-tag field is stored purely as a personal note).
- Automated server-side rate limiting beyond client checks and Firestore daily counters (no Cloud Functions on Spark plan).
- Formal veterinary review of `data/vaccines.json`, care tips, and rule-based photo guidance.
- Full automated Firestore Emulator security-rule CI suite (manual + Node logic tests provided in `tests/`).

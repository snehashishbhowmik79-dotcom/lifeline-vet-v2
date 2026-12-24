/**
 * Lifeline VET — Firebase Configuration
 * ---------------------------------------------------------------------------
 * Paste your Firebase web app config below.
 * Keep this file free of private admin keys or raw Gemini/OpenAI API keys.
 * Restrict your Firebase API key by HTTP referrer in Google Cloud Console
 * (see README.md for step-by-step instructions).
 *
 * When apiKey still holds a placeholder ("PASTE_..."), the app automatically
 * runs in localStorage Demo Mode so it can be tried offline immediately.
 */

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDLH06oZskQvOROeX7zX2Mk19LjVbaoBxk",
  authDomain: "lifeline-vet-new.firebaseapp.com",
  projectId: "lifeline-vet-new",
  storageBucket: "lifeline-vet-new.firebasestorage.app",
  messagingSenderId: "410955057046",
  appId: "1:410955057046:web:d976ebe247cedb55e87fb7"
};

/**
 * Firebase App Check (reCAPTCHA v3 or reCAPTCHA Enterprise site key).
 * Required for Firebase AI Logic and recommended to protect Firestore & Auth.
 */
export const APP_CHECK_CONFIG = {
  enabled: false,
  recaptchaSiteKey: "PASTE_YOUR_RECAPTCHA_SITE_KEY",
  // Set true only while testing on localhost with a registered debug token
  debugToken: false
};

/**
 * Firebase AI Logic (Gemini Developer API) settings.
 * No raw Gemini key is ever placed in client code — calls go through
 * Firebase AI Logic on the Spark plan, protected by App Check.
 */
export const AI_LOGIC_CONFIG = {
  enabled: false,
  model: "gemini-2.5-flash",
  maxMessagesPerHour: 20
};

/** Firestore region documented for setup: asia-south1 (Mumbai) */
export const FIRESTORE_REGION = "asia-south1";

/** Returns true when real Firebase credentials have been configured */
export function isFirebaseConfigured() {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    !FIREBASE_CONFIG.apiKey.startsWith("PASTE_") &&
    Boolean(FIREBASE_CONFIG.projectId) &&
    !FIREBASE_CONFIG.projectId.startsWith("PASTE_")
  );
}

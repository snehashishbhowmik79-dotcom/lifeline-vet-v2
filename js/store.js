/**
 * Lifeline VET — Unified Data Layer
 * Supports:
 * 1) Demo Mode (localStorage, zero network required)
 * 2) Firebase Mode (Auth Email/Password + Cloud Firestore + App Check + onSnapshot)
 */

import {
  APP_CHECK_CONFIG,
  FIREBASE_CONFIG,
  isFirebaseConfigured
} from '../firebase-config.js';
import { buildDemoSeed } from './demo-data.js';
import { cleanMedicineName, todayISO, uid } from './utils.js';

const DEMO_STORAGE_KEY = 'lifeline_vet_demo_db_v1';
const DEMO_MODE_FLAG = 'lifeline_vet_demo_mode';
const DEMO_USER_KEY = 'lifeline_vet_demo_user';

const listeners = new Set();

let mode = 'demo'; // 'demo' | 'firebase'
let demoDB = null;
let currentUser = null; // { uid, email, role, verified, name, phone, language }
let vaccineData = null;

// Firebase lazy handles
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbAppCheck = null;
let fbMod = null;
let fbUnsubs = [];

export function getFirebaseHandles() {
  return { app: fbApp, auth: fbAuth, db: fbDb, appCheck: fbAppCheck };
}

export function getMode() {
  return mode;
}

export function isFirebaseReady() {
  return isFirebaseConfigured();
}

export function getCurrentUser() {
  return currentUser;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) {
    try { fn(); } catch (err) { console.error(err); }
  }
}

export async function loadVaccineSchedules() {
  if (vaccineData) return vaccineData;
  try {
    const res = await fetch('./data/vaccines.json');
    if (res.ok) {
      vaccineData = await res.json();
      try { localStorage.setItem('lifeline_vet_vaccines_cache', JSON.stringify(vaccineData)); } catch {}
      return vaccineData;
    }
  } catch { /* offline fallback below */ }
  try {
    const cached = localStorage.getItem('lifeline_vet_vaccines_cache');
    if (cached) {
      vaccineData = JSON.parse(cached);
      return vaccineData;
    }
  } catch { /* ignore */ }
  vaccineData = { meta: { status: 'pending_vet_review' }, schedules: {} };
  return vaccineData;
}

export function getVaccineDataSync() {
  return vaccineData || { meta: { status: 'pending_vet_review' }, schedules: {} };
}

// ---------- Demo DB Helpers ----------
function ensureDemoDB() {
  if (demoDB) return demoDB;
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      demoDB = JSON.parse(raw);
      return demoDB;
    }
  } catch { /* reset below */ }
  demoDB = buildDemoSeed();
  saveDemoDB();
  return demoDB;
}

function saveDemoDB() {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoDB));
  } catch (err) {
    console.warn('Could not save demo DB:', err);
  }
  notify();
}

export function resetDemoData() {
  demoDB = buildDemoSeed();
  saveDemoDB();
  if (mode === 'demo' && currentUser && demoDB.users[currentUser.uid]) {
    currentUser = { ...demoDB.users[currentUser.uid] };
  }
  notify();
}

export function enterDemoMode(role = 'client') {
  mode = 'demo';
  try { localStorage.setItem(DEMO_MODE_FLAG, '1'); } catch {}
  ensureDemoDB();
  const uidMap = {
    client: 'demo_client',
    doctor: 'demo_vet_1',
    shop: 'demo_shop_1',
    admin: 'demo_admin'
  };
  const targetUid = uidMap[role] || 'demo_client';
  currentUser = { ...demoDB.users[targetUid] };
  try { localStorage.setItem(DEMO_USER_KEY, targetUid); } catch {}
  notify();
  return currentUser;
}

export function switchDemoRole(role) {
  if (mode !== 'demo') return;
  return enterDemoMode(role);
}

export function exitDemoMode() {
  try {
    localStorage.removeItem(DEMO_MODE_FLAG);
    localStorage.removeItem(DEMO_USER_KEY);
  } catch {}
  currentUser = null;
  if (isFirebaseConfigured()) {
    mode = 'firebase';
  }
  notify();
}

// ---------- Init Firebase (lazy, Spark-plan static ES modules) ----------
async function initFirebase() {
  if (fbApp) return true;
  const appMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js');
  const authMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
  const fsMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');

  fbMod = { ...appMod, ...authMod, ...fsMod };
  fbApp = appMod.initializeApp(FIREBASE_CONFIG);
  fbAuth = authMod.getAuth(fbApp);
  fbDb = fsMod.getFirestore(fbApp);

  // App Check (reCAPTCHA provider for web — protects Firestore, Auth & AI Logic)
  if (APP_CHECK_CONFIG.enabled && APP_CHECK_CONFIG.recaptchaSiteKey && !APP_CHECK_CONFIG.recaptchaSiteKey.startsWith('PASTE_')) {
    try {
      const acMod = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-check.js');
      if (APP_CHECK_CONFIG.debugToken) {
        self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      }
      fbAppCheck = acMod.initializeAppCheck(fbApp, {
        provider: new acMod.ReCaptchaV3Provider(APP_CHECK_CONFIG.recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true
      });
    } catch (err) {
      console.warn('App Check init skipped:', err);
    }
  }
  return true;
}

// Live Firestore cache for reactive UI rendering
const live = {
  users: {},
  vets: {},
  shops: {},
  animals: [],
  appts: [],
  orders: [],
  reviews: [],
  notices: [],
  auditLogs: [],
  counters: {}
};

function clearLiveListeners() {
  fbUnsubs.forEach((u) => { try { u(); } catch {} });
  fbUnsubs = [];
}

function attachFirebaseListeners(userProfile) {
  clearLiveListeners();
  if (!fbDb || !fbMod || !userProfile) return;
  const { collection, doc, onSnapshot, query, where } = fbMod;

  const watchDocList = (q, key, asMap = false) => {
    const unsub = onSnapshot(q, (snap) => {
      if (asMap) {
        const map = {};
        snap.forEach((d) => { map[d.id] = { uid: d.id, id: d.id, ...d.data() }; });
        live[key] = map;
      } else {
        live[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      notify();
    }, (err) => console.warn(`Snapshot error (${key}):`, err));
    fbUnsubs.push(unsub);
  };

  // Public listings for signed-in users
  watchDocList(collection(fbDb, 'vets'), 'vets', true);
  watchDocList(collection(fbDb, 'shops'), 'shops', true);
  watchDocList(collection(fbDb, 'notices'), 'notices', false);
  watchDocList(collection(fbDb, 'reviews'), 'reviews', false);

  if (userProfile.role === 'client') {
    watchDocList(query(collection(fbDb, 'animals'), where('ownerUid', '==', userProfile.uid)), 'animals');
    watchDocList(query(collection(fbDb, 'appts'), where('clientUid', '==', userProfile.uid)), 'appts');
    watchDocList(query(collection(fbDb, 'orders'), where('clientUid', '==', userProfile.uid)), 'orders');
  } else if (userProfile.role === 'doctor') {
    watchDocList(query(collection(fbDb, 'appts'), where('doctorUid', '==', userProfile.uid)), 'appts');
    watchDocList(query(collection(fbDb, 'orders'), where('vetUid', '==', userProfile.uid)), 'orders');
  } else if (userProfile.role === 'shop') {
    watchDocList(query(collection(fbDb, 'orders'), where('shopUid', '==', userProfile.uid)), 'orders');
  } else if (userProfile.role === 'admin') {
    watchDocList(collection(fbDb, 'users'), 'users', true);
    watchDocList(collection(fbDb, 'auditLogs'), 'auditLogs', false);
    watchDocList(collection(fbDb, 'counters'), 'counters', true);
    watchDocList(query(collection(fbDb, 'animals'), where('ownerUid', '==', userProfile.uid)), 'animals');
    watchDocList(query(collection(fbDb, 'appts'), where('clientUid', '==', userProfile.uid)), 'appts');
    watchDocList(query(collection(fbDb, 'orders'), where('clientUid', '==', userProfile.uid)), 'orders');
  }

  // Own profile listener (captures admin verification changes live)
  const unsubMe = onSnapshot(doc(fbDb, 'users', userProfile.uid), (snap) => {
    if (snap.exists()) {
      currentUser = { uid: snap.id, email: userProfile.email, ...snap.data() };
      notify();
    }
  });
  fbUnsubs.push(unsubMe);
}

export async function initStore() {
  await loadVaccineSchedules();
  const urlDemo = (() => {
    try { return new URLSearchParams(window.location.search).get('demo') === '1'; } catch { return false; }
  })();

  // When real Firebase config is present, only enter Demo Mode if ?demo=1 is explicitly in the URL.
  // Clear any stale localStorage demo flag so browsers never get stuck showing Demo buttons.
  if (isFirebaseConfigured() && !urlDemo) {
    try {
      localStorage.removeItem(DEMO_MODE_FLAG);
      localStorage.removeItem(DEMO_USER_KEY);
    } catch {}
    mode = 'firebase';
  } else {
    mode = 'demo';
    ensureDemoDB();
    const savedUid = (() => {
      try { return localStorage.getItem(DEMO_USER_KEY); } catch { return null; }
    })();
    if (savedUid && demoDB.users[savedUid]) {
      currentUser = { ...demoDB.users[savedUid] };
    }
    notify();
    return;
  }

  mode = 'firebase';
  await initFirebase();
  return new Promise((resolve) => {
    let resolved = false;
    fbMod.onAuthStateChanged(fbAuth, async (fbUser) => {
      if (!fbUser) {
        clearLiveListeners();
        currentUser = null;
        notify();
        if (!resolved) { resolved = true; resolve(); }
        return;
      }
      try {
        const snap = await fbMod.getDoc(fbMod.doc(fbDb, 'users', fbUser.uid));
        if (snap.exists()) {
          currentUser = { uid: fbUser.uid, email: fbUser.email, ...snap.data() };
          attachFirebaseListeners(currentUser);
        }
      } catch (err) {
        console.warn('Could not load user profile:', err);
      }
      notify();
      if (!resolved) { resolved = true; resolve(); }
    });
  });
}

// ---------- Data Getters ----------
function dbRef() {
  return mode === 'demo' ? ensureDemoDB() : live;
}

export function getVets() {
  return Object.values(dbRef().vets || {});
}

export function getVet(vetUid) {
  return (dbRef().vets || {})[vetUid] || null;
}

export function getShops() {
  return Object.values(dbRef().shops || {});
}

export function getShop(shopUid) {
  return (dbRef().shops || {})[shopUid] || null;
}

export function getMyAnimals() {
  if (!currentUser) return [];
  return (dbRef().animals || []).filter((a) => a.ownerUid === currentUser.uid);
}

export function getAppts() {
  if (!currentUser) return [];
  const list = dbRef().appts || [];
  if (currentUser.role === 'client' || currentUser.role === 'admin') return list.filter((a) => a.clientUid === currentUser.uid);
  if (currentUser.role === 'doctor') return list.filter((a) => a.doctorUid === currentUser.uid);
  return list;
}

export function getOrders() {
  if (!currentUser) return [];
  const list = dbRef().orders || [];
  if (currentUser.role === 'client' || currentUser.role === 'admin') return list.filter((o) => o.clientUid === currentUser.uid);
  if (currentUser.role === 'doctor') return list.filter((o) => o.vetUid === currentUser.uid);
  if (currentUser.role === 'shop') return list.filter((o) => o.shopUid === currentUser.uid);
  return list;
}

export function getReviewsForVet(vetUid) {
  return (dbRef().reviews || []).filter((r) => r.doctorUid === vetUid);
}

export function getNotices() {
  return dbRef().notices || [];
}

export function getAllUsersForAdmin() {
  return Object.values(dbRef().users || {});
}

export function getAuditLogs() {
  return [...(dbRef().auditLogs || [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getCounters() {
  const c = dbRef().counters || {};
  if (mode === 'demo') return c;
  return {
    remindersOpened: c.remindersOpened?.count || 0,
    apptsCompleted: c.apptsCompleted?.count || 0,
    ordersSent: c.ordersSent?.count || 0,
    shopReplies: c.shopReplies?.count || 0
  };
}

// ---------- Auth Actions ----------
export async function loginEmail(email, password) {
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const found = Object.values(db.users).find(
      (u) => String(u.email).toLowerCase() === String(email).trim().toLowerCase()
    );
    if (found) {
      currentUser = { ...found };
      try { localStorage.setItem(DEMO_USER_KEY, found.uid); } catch {}
      notify();
      return currentUser;
    }
    const err = new Error('Wrong email or password');
    err.code = 'auth/invalid-credential';
    throw err;
  }
  const cred = await fbMod.signInWithEmailAndPassword(fbAuth, email.trim(), password);
  const snap = await fbMod.getDoc(fbMod.doc(fbDb, 'users', cred.user.uid));
  currentUser = { uid: cred.user.uid, email: cred.user.email, ...(snap.exists() ? snap.data() : {}) };
  attachFirebaseListeners(currentUser);
  notify();
  return currentUser;
}

export async function signUpEmail({ email, password, name, phone, role, language, consentAccepted }) {
  const safeRole = ['client', 'doctor', 'shop'].includes(role) ? role : 'client';
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const newUid = uid('usr');
    db.users[newUid] = {
      uid: newUid,
      email: email.trim(),
      role: safeRole,
      verified: false, // doctors & shops start unverified; rule parity
      name: name.trim().slice(0, 100),
      phone: String(phone || '').trim().slice(0, 20),
      language: language || 'en',
      consentAccepted: Boolean(consentAccepted),
      createdAt: todayISO(),
      updatedAt: todayISO()
    };
    currentUser = { ...db.users[newUid] };
    try { localStorage.setItem(DEMO_USER_KEY, newUid); } catch {}
    saveDemoDB();
    return currentUser;
  }
  const cred = await fbMod.createUserWithEmailAndPassword(fbAuth, email.trim(), password);
  const profile = {
    role: safeRole,
    verified: false,
    name: name.trim().slice(0, 100),
    phone: String(phone || '').trim().slice(0, 20),
    language: ['en', 'bn', 'kok'].includes(language) ? language : 'en',
    consentAccepted: Boolean(consentAccepted),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  await fbMod.setDoc(fbMod.doc(fbDb, 'users', cred.user.uid), profile);
  currentUser = { uid: cred.user.uid, email: cred.user.email, ...profile };
  attachFirebaseListeners(currentUser);
  notify();
  return currentUser;
}

export async function sendPasswordReset(email) {
  if (mode === 'demo') return true;
  await fbMod.sendPasswordResetEmail(fbAuth, email.trim());
  return true;
}

export async function logout() {
  if (mode === 'demo') {
    currentUser = null;
    try { localStorage.removeItem(DEMO_USER_KEY); } catch {}
    notify();
    return;
  }
  clearLiveListeners();
  await fbMod.signOut(fbAuth);
  currentUser = null;
  notify();
}

export async function deleteAccountAndData() {
  if (!currentUser) return;
  const targetUid = currentUser.uid;
  if (mode === 'demo') {
    const db = ensureDemoDB();
    db.animals = db.animals.filter((a) => a.ownerUid !== targetUid);
    delete db.users[targetUid];
    delete db.vets[targetUid];
    delete db.shops[targetUid];
    currentUser = null;
    try { localStorage.removeItem(DEMO_USER_KEY); } catch {}
    saveDemoDB();
    return;
  }
  // Delete own animals & profile, then auth account
  const animalsSnap = await fbMod.getDocs(
    fbMod.query(fbMod.collection(fbDb, 'animals'), fbMod.where('ownerUid', '==', targetUid))
  );
  for (const d of animalsSnap.docs) {
    await fbMod.deleteDoc(fbMod.doc(fbDb, 'animals', d.id));
  }
  await fbMod.deleteDoc(fbMod.doc(fbDb, 'users', targetUid));
  if (fbAuth.currentUser) {
    await fbMod.deleteUser(fbAuth.currentUser);
  }
  clearLiveListeners();
  currentUser = null;
  notify();
}

// ---------- Anonymous Event Counters ----------
export async function bumpCounter(eventName) {
  const allowed = ['remindersOpened', 'apptsCompleted', 'ordersSent', 'shopReplies'];
  if (!allowed.includes(eventName)) return;
  if (mode === 'demo') {
    const db = ensureDemoDB();
    db.counters = db.counters || {};
    db.counters[eventName] = (db.counters[eventName] || 0) + 1;
    saveDemoDB();
    return;
  }
  if (!fbDb || !currentUser) return;
  try {
    const ref = fbMod.doc(fbDb, 'counters', eventName);
    const snap = await fbMod.getDoc(ref);
    if (!snap.exists()) {
      await fbMod.setDoc(ref, { count: 1, updatedAt: new Date().toISOString() });
    } else {
      await fbMod.updateDoc(ref, { count: (snap.data().count || 0) + 1, updatedAt: new Date().toISOString() });
    }
  } catch { /* non-critical */ }
}

// ---------- Client: Animals ----------
export async function saveAnimal(animal) {
  if (!currentUser) throw new Error('Not signed in');
  const payload = {
    ownerUid: currentUser.uid,
    name: String(animal.name || '').trim().slice(0, 80),
    species: animal.species,
    breed: String(animal.breed || '').trim().slice(0, 80),
    age: String(animal.age || '').trim().slice(0, 40),
    weight: String(animal.weight || '').trim().slice(0, 30),
    allergies: String(animal.allergies || '').trim().slice(0, 300),
    earTag: String(animal.earTag || '').trim().slice(0, 40),
    vaccines: Array.isArray(animal.vaccines) ? animal.vaccines : []
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    if (animal.id) {
      const idx = db.animals.findIndex((a) => a.id === animal.id && a.ownerUid === currentUser.uid);
      if (idx >= 0) db.animals[idx] = { ...db.animals[idx], ...payload };
    } else {
      const created = { id: uid('ani'), ...payload };
      db.animals.push(created);
      saveDemoDB();
      return created;
    }
    saveDemoDB();
    return { id: animal.id, ...payload };
  }
  if (animal.id) {
    await fbMod.updateDoc(fbMod.doc(fbDb, 'animals', animal.id), payload);
    return { id: animal.id, ...payload };
  }
  const ref = await fbMod.addDoc(fbMod.collection(fbDb, 'animals'), payload);
  return { id: ref.id, ...payload };
}

export async function deleteAnimal(animalId) {
  if (!currentUser) return;
  if (mode === 'demo') {
    const db = ensureDemoDB();
    db.animals = db.animals.filter((a) => !(a.id === animalId && a.ownerUid === currentUser.uid));
    saveDemoDB();
    return;
  }
  await fbMod.deleteDoc(fbMod.doc(fbDb, 'animals', animalId));
}

// ---------- Client: Appointments & Daily Rate Limit ----------
function dailyLimitKey() {
  return `${currentUser?.uid}_${todayISO()}`;
}

export async function createAppointment({ doctorUid, animalId, slot, serviceName, servicePrice }) {
  if (!currentUser) throw new Error('Not signed in');
  const todayCount = getAppts().filter((a) => (a.createdAt || '').startsWith(todayISO())).length;
  if (todayCount >= 10) {
    const err = new Error('booking_limit');
    err.code = 'rate_limit';
    throw err;
  }
  const payload = {
    clientUid: currentUser.uid,
    doctorUid,
    animalId,
    slot: String(slot || '').trim().slice(0, 100),
    serviceName: String(serviceName || 'Consultation').trim().slice(0, 100),
    servicePrice: Number(servicePrice) || 0,
    status: 'Pending',
    visit: null,
    shopUid: null,
    rating: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const docObj = { id: uid('appt'), ...payload };
    db.appts.unshift(docObj);
    saveDemoDB();
    return docObj;
  }
  const ref = await fbMod.addDoc(fbMod.collection(fbDb, 'appts'), payload);
  try {
    const rlRef = fbMod.doc(fbDb, 'rateLimits', dailyLimitKey());
    const snap = await fbMod.getDoc(rlRef);
    const prev = snap.exists() ? snap.data() : { bookings: 0, orders: 0 };
    await fbMod.setDoc(rlRef, { bookings: (prev.bookings || 0) + 1, orders: prev.orders || 0 });
  } catch { /* soft */ }
  return { id: ref.id, ...payload };
}

export async function updateAppointmentClient(apptId, updates) {
  const safe = {};
  if (updates.status && ['Pending', 'Cancelled'].includes(updates.status)) safe.status = updates.status;
  if (updates.slot) safe.slot = String(updates.slot).slice(0, 100);
  if (updates.rating) safe.rating = updates.rating;
  safe.updatedAt = new Date().toISOString();

  if (mode === 'demo') {
    const db = ensureDemoDB();
    const a = db.appts.find((x) => x.id === apptId && x.clientUid === currentUser.uid);
    if (!a) return;
    Object.assign(a, safe);
    if (updates.rating) {
      db.reviews.push({
        id: uid('rev'),
        doctorUid: a.doctorUid,
        clientUid: currentUser.uid,
        stars: updates.rating.stars,
        comment: String(updates.rating.comment || '').slice(0, 300),
        createdAt: todayISO()
      });
    }
    saveDemoDB();
    return;
  }
  await fbMod.updateDoc(fbMod.doc(fbDb, 'appts', apptId), safe);
  if (updates.rating) {
    const appt = getAppts().find((x) => x.id === apptId);
    if (appt) {
      await fbMod.setDoc(fbMod.doc(fbDb, 'reviews', apptId), {
        doctorUid: appt.doctorUid,
        clientUid: currentUser.uid,
        stars: Number(updates.rating.stars),
        comment: String(updates.rating.comment || '').slice(0, 300),
        createdAt: new Date().toISOString()
      });
    }
  }
}

// ---------- Client: Orders (multi-shop, duplicate blocked) ----------
export async function sendPrescriptionOrders(appt, shopUids = []) {
  if (!currentUser || !appt?.visit?.rx?.length) return { sent: 0, skipped: 0 };
  const existing = getOrders();
  let sent = 0;
  let skipped = 0;
  for (const shopUid of shopUids) {
    const duplicate = existing.some(
      (o) => o.apptId === appt.id && o.shopUid === shopUid && ['sent', 'quoted', 'ready'].includes(o.status)
    );
    if (duplicate) {
      skipped++;
      continue;
    }
    const payload = {
      clientUid: currentUser.uid,
      vetUid: appt.doctorUid,
      shopUid,
      apptId: appt.id,
      items: appt.visit.rx,
      status: 'sent',
      reply: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (mode === 'demo') {
      ensureDemoDB().orders.unshift({ id: uid('ord'), ...payload });
      sent++;
    } else {
      await fbMod.addDoc(fbMod.collection(fbDb, 'orders'), payload);
      sent++;
    }
  }
  if (sent > 0) {
    if (mode === 'demo') saveDemoDB();
    await bumpCounter('ordersSent');
  }
  return { sent, skipped };
}

export async function confirmOrderByClient(orderId) {
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const o = db.orders.find((x) => x.id === orderId && x.clientUid === currentUser.uid);
    if (o && o.status === 'quoted') {
      o.confirmed = true;
      o.updatedAt = new Date().toISOString();
      saveDemoDB();
    }
    return;
  }
  await fbMod.updateDoc(fbMod.doc(fbDb, 'orders', orderId), {
    confirmed: true,
    updatedAt: new Date().toISOString()
  });
}

// ---------- Doctor Actions ----------
export async function saveVetProfile(profile) {
  if (!currentUser || currentUser.role !== 'doctor' || !currentUser.verified) {
    throw new Error('Doctor must be verified to publish profile.');
  }
  const payload = {
    uid: currentUser.uid,
    name: String(profile.name || currentUser.name).slice(0, 100),
    subtitle: String(profile.subtitle || 'Solo vet').slice(0, 80),
    clinicName: String(profile.clinicName || '').slice(0, 120),
    city: String(profile.city || '').slice(0, 60),
    phone: String(profile.phone || '').slice(0, 20),
    fee: Math.max(0, Number(profile.fee) || 0),
    availableNow: Boolean(profile.availableNow),
    species: Array.isArray(profile.species) ? profile.species : [],
    slots: Array.isArray(profile.slots) ? profile.slots : [],
    services: Array.isArray(profile.services) ? profile.services : [],
    about: String(profile.about || '').slice(0, 1000),
    regNo: String(profile.regNo || '').slice(0, 60),
    photoUrl: profile.photoUrl || '',
    lat: typeof profile.lat === 'number' ? profile.lat : null,
    lng: typeof profile.lng === 'number' ? profile.lng : null,
    templates: Array.isArray(profile.templates) ? profile.templates : []
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    db.vets[currentUser.uid] = { ...(db.vets[currentUser.uid] || {}), ...payload };
    saveDemoDB();
    return;
  }
  await fbMod.setDoc(fbMod.doc(fbDb, 'vets', currentUser.uid), payload, { merge: true });
}

export async function updateAppointmentByDoctor(apptId, { status, visit }) {
  if (!currentUser || currentUser.role !== 'doctor' || !currentUser.verified) {
    throw new Error('Doctor must be verified.');
  }
  const updates = { status, updatedAt: new Date().toISOString() };
  if (visit !== undefined) updates.visit = visit;
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const a = db.appts.find((x) => x.id === apptId && x.doctorUid === currentUser.uid);
    if (a) Object.assign(a, updates);
    saveDemoDB();
  } else {
    await fbMod.updateDoc(fbMod.doc(fbDb, 'appts', apptId), updates);
  }
  if (status === 'Done') await bumpCounter('apptsCompleted');
}

// ---------- Shop Actions ----------
export async function saveShopProfile(profile) {
  if (!currentUser || currentUser.role !== 'shop' || !currentUser.verified) {
    throw new Error('Shop must be verified to publish profile.');
  }
  const existing = getShop(currentUser.uid) || {};
  const payload = {
    ...existing,
    uid: currentUser.uid,
    shopName: String(profile.shopName || currentUser.name).slice(0, 120),
    phone: String(profile.phone || '').slice(0, 20),
    address: String(profile.address || '').slice(0, 250),
    lat: typeof profile.lat === 'number' ? profile.lat : existing.lat ?? null,
    lng: typeof profile.lng === 'number' ? profile.lng : existing.lng ?? null,
    stock: Array.isArray(profile.stock)
      ? profile.stock.map((s) => ({ name: cleanMedicineName(s.name), qty: Math.max(0, Math.floor(Number(s.qty) || 0)) })).filter((s) => s.name)
      : existing.stock || []
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    db.shops[currentUser.uid] = payload;
    saveDemoDB();
    return;
  }
  await fbMod.setDoc(fbMod.doc(fbDb, 'shops', currentUser.uid), payload, { merge: true });
}

export async function replyToOrderByShop(orderId, replyItems) {
  if (!currentUser || currentUser.role !== 'shop' || !currentUser.verified) return;
  const updates = {
    status: 'quoted',
    reply: replyItems,
    updatedAt: new Date().toISOString()
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const o = db.orders.find((x) => x.id === orderId && x.shopUid === currentUser.uid);
    if (o) Object.assign(o, updates);
    saveDemoDB();
  } else {
    await fbMod.updateDoc(fbMod.doc(fbDb, 'orders', orderId), updates);
  }
  await bumpCounter('shopReplies');
}

export async function markOrderReadyAndDeductStock(orderId) {
  if (!currentUser || currentUser.role !== 'shop' || !currentUser.verified) return;
  const order = getOrders().find((o) => o.id === orderId && o.shopUid === currentUser.uid);
  const shop = getShop(currentUser.uid);
  if (!order || !shop) return;

  // Deduct stock ONLY for items marked available
  const nextStock = [...(shop.stock || [])].map((s) => ({ ...s }));
  for (const r of order.reply || []) {
    if (!r.available) continue;
    const reqItem = (order.items || []).find((i) => i.name === r.name);
    const qtyToDeduct = Math.max(0, Number(reqItem?.qty) || 0);
    const idx = nextStock.findIndex((s) => s.name.toLowerCase() === String(r.name).toLowerCase());
    if (idx >= 0) {
      nextStock[idx].qty = Math.max(0, nextStock[idx].qty - qtyToDeduct);
    }
  }

  await saveShopProfile({ ...shop, stock: nextStock });

  const updates = { status: 'ready', updatedAt: new Date().toISOString() };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    const o = db.orders.find((x) => x.id === orderId && x.shopUid === currentUser.uid);
    if (o) Object.assign(o, updates);
    saveDemoDB();
    return;
  }
  await fbMod.updateDoc(fbMod.doc(fbDb, 'orders', orderId), updates);
}

// ---------- Admin Actions (enforced by Firestore rules!) ----------
export async function adminSetVerified(targetUid, verified) {
  if (!currentUser || currentUser.role !== 'admin') throw new Error('Admin only');
  const logEntry = {
    adminUid: currentUser.uid,
    action: verified ? 'verify_account' : 'unverify_account',
    target: targetUid,
    createdAt: new Date().toISOString()
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    if (db.users[targetUid]) db.users[targetUid].verified = Boolean(verified);
    db.auditLogs.unshift({ id: uid('aud'), ...logEntry });
    saveDemoDB();
    return;
  }
  await fbMod.updateDoc(fbMod.doc(fbDb, 'users', targetUid), {
    verified: Boolean(verified),
    updatedAt: new Date().toISOString()
  });
  await fbMod.addDoc(fbMod.collection(fbDb, 'auditLogs'), logEntry);
}

export async function adminSaveNotice(notice) {
  if (!currentUser || currentUser.role !== 'admin') throw new Error('Admin only');
  const payload = {
    title: String(notice.title || '').trim().slice(0, 120),
    species: String(notice.species || 'All').trim().slice(0, 30),
    area: String(notice.area || 'All').trim().slice(0, 80),
    start: notice.start,
    end: notice.end,
    body: String(notice.body || '').trim().slice(0, 1000),
    contact: String(notice.contact || '').trim().slice(0, 120),
    source: String(notice.source || '').trim().slice(0, 120)
  };
  const logEntry = {
    adminUid: currentUser.uid,
    action: notice.id ? 'edit_notice' : 'create_notice',
    target: payload.title,
    createdAt: new Date().toISOString()
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    if (notice.id) {
      const idx = db.notices.findIndex((n) => n.id === notice.id);
      if (idx >= 0) db.notices[idx] = { ...db.notices[idx], ...payload };
    } else {
      db.notices.unshift({ id: uid('not'), ...payload });
    }
    db.auditLogs.unshift({ id: uid('aud'), ...logEntry });
    saveDemoDB();
    return;
  }
  if (notice.id) {
    await fbMod.updateDoc(fbMod.doc(fbDb, 'notices', notice.id), payload);
  } else {
    await fbMod.addDoc(fbMod.collection(fbDb, 'notices'), payload);
  }
  await fbMod.addDoc(fbMod.collection(fbDb, 'auditLogs'), logEntry);
}

export async function adminDeleteNotice(noticeId, title = '') {
  if (!currentUser || currentUser.role !== 'admin') throw new Error('Admin only');
  const logEntry = {
    adminUid: currentUser.uid,
    action: 'delete_notice',
    target: title || noticeId,
    createdAt: new Date().toISOString()
  };
  if (mode === 'demo') {
    const db = ensureDemoDB();
    db.notices = db.notices.filter((n) => n.id !== noticeId);
    db.auditLogs.unshift({ id: uid('aud'), ...logEntry });
    saveDemoDB();
    return;
  }
  await fbMod.deleteDoc(fbMod.doc(fbDb, 'notices', noticeId));
  await fbMod.addDoc(fbMod.collection(fbDb, 'auditLogs'), logEntry);
}

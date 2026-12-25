/**
 * Lifeline VET — Main App Controller
 * Auth, Demo mode switch, theme/font/contrast/lang toggles, privacy & delete account,
 * offline banner, PWA service worker, and "Ask Lifeline" chatbot drawer.
 */

import { askLifelineBot } from './ai-chat.js';
import {
  bindClientMain,
  bindClientNav,
  maybeShowRemindersPopup,
  renderClientMain,
  renderClientNav,
  resetRemindersFlag,
  setClientTab
} from './client-ui.js';
import { bindDoctorMain, bindDoctorNav, renderDoctorMain, renderDoctorNav } from './doctor-ui.js';
import { getLang, setLang, speciesLabel, t } from './i18n.js';
import { PORTAL_SVG } from './portal-icons.js';
import { bindShopMain, bindShopNav, renderShopMain, renderShopNav } from './shop-ui.js';
import {
  deleteAccountAndData,
  enterDemoMode,
  exitDemoMode,
  getCurrentUser,
  getMode,
  getMyAnimals,
  initStore,
  isFirebaseReady,
  loginEmail,
  logout,
  resetDemoData,
  sendPasswordReset,
  signUpEmail,
  subscribe,
  switchDemoRole
} from './store.js';
import { esc, showToast } from './utils.js';

let authMode = 'login'; // login | signup
let selectedPortal = null; // null (landing cards) | 'client' | 'doctor' | 'shop'
let signupRole = 'client';
let chatOpen = false;
let chatAnimalId = '';
let chatHistory = []; // session-only (never stored in Firestore)

// Display preferences
let theme = localStorage.getItem('lifeline_theme') || 'light';
let fontLarge = localStorage.getItem('lifeline_font') === 'large';
let highContrast = localStorage.getItem('lifeline_contrast') === 'high';

function applyPrefs() {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-font', fontLarge ? 'large' : 'normal');
  document.documentElement.setAttribute('data-contrast', highContrast ? 'high' : 'normal');
  document.documentElement.lang = getLang();
}

function updateOfflineBanner() {
  const el = document.getElementById('offline-banner');
  if (!el) return;
  el.textContent = t('offlineBanner');
  el.classList.toggle('hidden', navigator.onLine);
}

function mapAuthError(err) {
  const code = err?.code || '';
  if (code.includes('wrong-password') || code.includes('invalid-credential') || code.includes('user-not-found')) return t('errWrongPassword');
  if (code.includes('email-already-in-use')) return t('errEmailInUse');
  if (code.includes('weak-password')) return t('errWeakPassword');
  return t('errAuthGeneric');
}

function renderHeader() {
  const user = getCurrentUser();
  const h = document.getElementById('app-header');
  h.innerHTML = `
    <a class="brand" href="./index.html">
      <img class="brand-logo" src="./assets/icon.svg" alt="${esc(t('appName'))}" />
      <div class="brand-text">
        <span class="brand-name">${esc(t('appName'))}</span>
        <span class="brand-tag">${esc(t('tagline'))}</span>
      </div>
    </a>
    <div class="header-actions">
      <button type="button" class="pill-btn compact" id="btn-lang" aria-label="Switch language">${esc(t('langToggle'))}</button>
      <button type="button" class="icon-btn compact" id="btn-theme" title="Theme" aria-label="Toggle theme">${theme === 'dark' ? '☀️' : '🌙'}</button>
      <button type="button" class="icon-btn compact" id="btn-font" title="Text size" aria-label="Toggle font size">${esc(fontLarge ? t('fontNormal') : t('fontLarge'))}</button>
      <button type="button" class="icon-btn compact" id="btn-contrast" title="${esc(t('highContrast'))}" aria-label="${esc(t('highContrast'))}">◐</button>
      ${user ? `
        ${user.role === 'admin' ? `<a class="pill-btn compact" href="./admin.html" title="${esc(t('adminPortal'))}">🛡️ ${esc(t('adminPortal'))}</a>` : ''}
        <button type="button" class="icon-btn compact" id="btn-privacy" title="${esc(t('privacy'))}" aria-label="${esc(t('privacy'))}">🔒</button>
        <button type="button" class="pill-btn compact" id="btn-logout">${esc(t('logout'))}</button>
      ` : ''}
    </div>
  `;

  h.querySelector('#btn-lang').addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'bn' : 'en');
    applyPrefs();
    renderApp();
  });
  h.querySelector('#btn-theme').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('lifeline_theme', theme);
    applyPrefs();
    renderApp();
  });
  h.querySelector('#btn-font').addEventListener('click', () => {
    fontLarge = !fontLarge;
    localStorage.setItem('lifeline_font', fontLarge ? 'large' : 'normal');
    applyPrefs();
    renderApp();
  });
  h.querySelector('#btn-contrast').addEventListener('click', () => {
    highContrast = !highContrast;
    localStorage.setItem('lifeline_contrast', highContrast ? 'high' : 'normal');
    applyPrefs();
  });
  h.querySelector('#btn-privacy')?.addEventListener('click', openPrivacyModal);
  h.querySelector('#btn-logout')?.addEventListener('click', async () => {
    resetRemindersFlag();
    selectedPortal = null;
    await logout();
    renderApp();
  });
}

function renderDemoStrip() {
  const strip = document.getElementById('demo-strip');
  const user = getCurrentUser();
  if (getMode() !== 'demo' || !user) {
    strip.classList.add('hidden');
    return;
  }
  strip.classList.remove('hidden');
  strip.innerHTML = `
    <span><strong>${esc(t('demoBanner'))}</strong></span>
    <div class="row">
      <select id="demo-role-sel" class="select" style="min-height:34px;padding:2px 8px;width:auto;font-size:0.78rem;">
        <option value="client" ${user.role === 'client' ? 'selected' : ''}>${esc(t('roleClient'))}</option>
        <option value="doctor" ${user.role === 'doctor' ? 'selected' : ''}>${esc(t('roleDoctor'))}</option>
        <option value="shop" ${user.role === 'shop' ? 'selected' : ''}>${esc(t('roleShop'))}</option>
        <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>${esc(t('adminPortal'))}</option>
      </select>
      <button type="button" class="btn btn-sm" style="min-height:34px;" id="btn-reset-demo">${esc(t('resetDemo'))}</button>
      ${isFirebaseReady() ? `<button type="button" class="btn btn-sm" style="min-height:34px;" id="btn-exit-demo">${esc(t('exitDemo'))}</button>` : ''}
    </div>
  `;
  strip.querySelector('#demo-role-sel').addEventListener('change', (e) => {
    if (e.target.value === 'admin') {
      switchDemoRole('admin');
      window.location.href = './admin.html';
      return;
    }
    resetRemindersFlag();
    switchDemoRole(e.target.value);
  });
  strip.querySelector('#btn-reset-demo').addEventListener('click', () => {
    resetDemoData();
    showToast('Demo data reset');
  });
  strip.querySelector('#btn-exit-demo')?.addEventListener('click', () => {
    exitDemoMode();
    renderApp();
  });
}

function renderAuthScreen(main, nav) {
  nav.classList.add('hidden');

  const portals = [
    {
      id: 'client',
      title: t('roleClient'),
      sub: t('portalClientSub'),
      svg: PORTAL_SVG.client,
      ctaClass: 'btn-primary'
    },
    {
      id: 'doctor',
      title: t('roleDoctor'),
      sub: t('portalDoctorSub'),
      svg: PORTAL_SVG.doctor,
      ctaClass: 'btn-gold'
    },
    {
      id: 'shop',
      title: t('roleShop'),
      sub: t('portalShopSub'),
      svg: PORTAL_SVG.shop,
      ctaClass: 'btn-primary'
    },
    {
      id: 'admin',
      title: t('adminPortal'),
      sub: t('portalAdminSub'),
      svg: PORTAL_SVG.admin,
      ctaClass: 'btn'
    }
  ];

  const urlDemo = (() => {
    try { return new URLSearchParams(window.location.search).get('demo') === '1'; } catch { return false; }
  })();
  const showDemoControls = !isFirebaseReady() || urlDemo;

  // View 1: 4 separate illustrated portal sections (Client w/ man+dog, Doctor, Shop, Admin)
  if (!selectedPortal) {
    main.innerHTML = `
      <div class="landing-wrap">
        <div class="auth-hero">
          <img src="./assets/icon.svg" alt="${esc(t('appName'))}" />
          <h1>${esc(t('appName'))}</h1>
          <p>${esc(t('tagline'))}</p>
        </div>

        <div class="portal-section-head">
          <h2>${esc(t('portalHeading'))}</h2>
          <p>${esc(t('portalSubheading'))}</p>
        </div>

        <div class="portal-grid">
          ${portals.map((p) => `
            <section class="portal-card portal-${p.id}" aria-label="${esc(p.title)}">
              <div class="portal-art">${p.svg}</div>
              <div class="portal-badge">${esc(t('selectedPortal'))}</div>
              <h3 class="portal-title">${esc(p.title)}</h3>
              <p class="portal-desc">${esc(p.sub)}</p>
              <div class="portal-actions">
                ${p.id === 'admin' ? `
                  <a class="btn ${p.ctaClass} btn-block btn-sm" href="./admin.html">${esc(t('openAdminPortal'))}</a>
                ` : `
                  <button type="button" class="btn ${p.ctaClass} btn-block btn-sm" data-open-portal="${p.id}">${esc(t('enterPortal'))}</button>
                `}
                ${showDemoControls ? `
                  <button type="button" class="btn btn-gold-outline btn-block btn-sm" data-demo-portal="${p.id}">${esc(t('tryDemoBtn'))}</button>
                ` : ''}
              </div>
            </section>
          `).join('')}
        </div>
      </div>
    `;

    main.querySelectorAll('[data-open-portal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPortal = btn.getAttribute('data-open-portal');
        signupRole = selectedPortal;
        authMode = 'login';
        renderApp();
      });
    });

    main.querySelectorAll('[data-demo-portal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const role = btn.getAttribute('data-demo-portal');
        if (role === 'admin') {
          enterDemoMode('admin');
          window.location.href = './admin.html';
          return;
        }
        resetRemindersFlag();
        enterDemoMode(role);
      });
    });
    return;
  }

  // View 2: Selected Portal Login / Sign Up form
  const activePortal = portals.find((p) => p.id === selectedPortal) || portals[0];
  main.innerHTML = `
    <div class="auth-wrap">
      <div style="margin-bottom:10px;">
        <button type="button" class="btn btn-sm" id="btn-back-portals">‹ ${esc(t('backToPortals'))}</button>
      </div>

      <div class="card">
        <div class="portal-auth-header">
          <div class="portal-auth-thumb">${activePortal.svg}</div>
          <div>
            <div style="font-size:0.72rem;font-weight:800;color:var(--primary);text-transform:uppercase;">${esc(t('selectedPortal'))}</div>
            <h2 style="margin:0;font-size:1.15rem;font-weight:800;">${esc(activePortal.title)}</h2>
            <div class="help-text">${esc(activePortal.sub)}</div>
          </div>
        </div>

        <div class="row" style="margin-bottom:14px;">
          <button type="button" class="btn ${authMode === 'login' ? 'btn-primary' : ''}" style="flex:1;" id="tab-login">${esc(t('login'))}</button>
          <button type="button" class="btn ${authMode === 'signup' ? 'btn-primary' : ''}" style="flex:1;" id="tab-signup">${esc(t('signUp'))}</button>
        </div>

        <div id="auth-err" class="error-text hidden" style="margin-bottom:10px;"></div>

        <form id="auth-form">
          ${authMode === 'signup' ? `
            <div class="field">
              <label>${esc(t('chooseRole'))}</label>
              <div class="role-picker">
                <button type="button" class="role-opt ${signupRole === 'client' ? 'active' : ''}" data-role="client"><span>🐾</span><span>${esc(t('roleClient'))}</span></button>
                <button type="button" class="role-opt ${signupRole === 'doctor' ? 'active' : ''}" data-role="doctor"><span>🩺</span><span>${esc(t('roleDoctor'))}</span></button>
                <button type="button" class="role-opt ${signupRole === 'shop' ? 'active' : ''}" data-role="shop"><span>💊</span><span>${esc(t('roleShop'))}</span></button>
              </div>
            </div>
            <div class="field">
              <label for="au-name">${esc(t('fullName'))}</label>
              <input id="au-name" class="input" required maxlength="100" />
            </div>
            <div class="field">
              <label for="au-phone">${esc(t('phone'))}</label>
              <input id="au-phone" class="input" type="tel" maxlength="20" />
            </div>
          ` : ''}

          <div class="field">
            <label for="au-email">${esc(t('email'))}</label>
            <input id="au-email" class="input" type="email" required />
          </div>
          <div class="field">
            <label for="au-pass">${esc(t('password'))}</label>
            <input id="au-pass" class="input" type="password" required minlength="6" />
          </div>

          ${authMode === 'signup' ? `
            <label class="check-row" style="margin-bottom:12px;">
              <input type="checkbox" id="au-consent" required />
              <span style="font-size:0.8rem;">${esc(t('consentLabel'))}</span>
            </label>
          ` : ''}

          <button type="submit" class="btn btn-primary btn-block">${esc(authMode === 'login' ? t('login') : t('signUp'))}</button>
        </form>

        ${authMode === 'login' ? `
          <div style="text-align:center;margin-top:10px;">
            <button type="button" class="btn btn-ghost btn-sm" id="btn-forgot">${esc(t('forgotPassword'))}</button>
          </div>
        ` : ''}

        ${showDemoControls ? `
          <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;" />
          <button type="button" class="btn btn-gold btn-block" id="btn-try-demo">✨ ${esc(t('tryDemoBtn'))} — ${esc(activePortal.title)}</button>
        ` : ''}
      </div>
    </div>
  `;

  main.querySelector('#btn-back-portals').addEventListener('click', () => { selectedPortal = null; renderApp(); });
  main.querySelector('#tab-login').addEventListener('click', () => { authMode = 'login'; renderApp(); });
  main.querySelector('#tab-signup').addEventListener('click', () => { authMode = 'signup'; renderApp(); });
  main.querySelectorAll('[data-role]').forEach((b) => {
    b.addEventListener('click', () => {
      signupRole = b.getAttribute('data-role');
      selectedPortal = signupRole;
      renderApp();
    });
  });

  main.querySelector('#btn-try-demo')?.addEventListener('click', () => {
    resetRemindersFlag();
    enterDemoMode(selectedPortal);
  });

  main.querySelector('#btn-forgot')?.addEventListener('click', async () => {
    const email = main.querySelector('#au-email').value.trim();
    if (!email) return showToast('Enter your email first', true);
    try {
      await sendPasswordReset(email);
      showToast(t('resetPasswordSent'));
    } catch (err) {
      showToast(mapAuthError(err), true);
    }
  });

  main.querySelector('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = main.querySelector('#auth-err');
    errEl.classList.add('hidden');
    const email = main.querySelector('#au-email').value;
    const password = main.querySelector('#au-pass').value;
    try {
      if (authMode === 'login') {
        resetRemindersFlag();
        await loginEmail(email, password);
      } else {
        await signUpEmail({
          email,
          password,
          name: main.querySelector('#au-name').value,
          phone: main.querySelector('#au-phone').value,
          role: signupRole,
          language: getLang(),
          consentAccepted: main.querySelector('#au-consent').checked
        });
      }
      renderApp();
    } catch (err) {
      errEl.textContent = mapAuthError(err);
      errEl.classList.remove('hidden');
    }
  });
}

function openPrivacyModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">${esc(t('privacyTitle'))}</h3>
        <button type="button" class="icon-btn compact" id="pv-x">✕</button>
      </div>
      <p style="font-size:0.9rem;color:var(--text-muted);">${esc(t('privacyBody'))}</p>
      <div class="disclaimer">${esc(t('generalDisclaimer'))}</div>
      <button type="button" class="btn btn-danger btn-block" style="margin-top:12px;" id="pv-del">${esc(t('deleteAccount'))}</button>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#pv-x').addEventListener('click', () => modal.remove());
  modal.querySelector('#pv-del').addEventListener('click', async () => {
    if (!confirm(t('deleteConfirm'))) return;
    try {
      await deleteAccountAndData();
      modal.remove();
      showToast(t('deletedMsg'));
      renderApp();
    } catch (err) {
      showToast(err.message || 'Could not delete account', true);
    }
  });
}

// ---------- Chatbot "Ask Lifeline" ----------
function renderChatWidget() {
  const fab = document.getElementById('fab-chat');
  const panel = document.getElementById('chat-panel');
  const user = getCurrentUser();
  if (!user) {
    fab.classList.add('hidden');
    panel.classList.add('hidden');
    return;
  }
  fab.classList.remove('hidden');
  fab.innerHTML = `💬 <span>${esc(t('askLifeline'))}</span>`;
  panel.classList.toggle('hidden', !chatOpen);
  if (!chatOpen) return;

  const animals = (user.role === 'client' || user.role === 'admin') ? getMyAnimals() : [];
  panel.innerHTML = `
    <div class="chat-header">
      <div>
        <strong style="font-size:0.98rem;">${esc(t('askLifeline'))}</strong>
        <div style="font-size:0.7rem;opacity:0.9;">${esc(t('aiDisclaimer'))}</div>
      </div>
      <div class="row">
        <button type="button" class="btn btn-sm" style="min-height:32px;padding:2px 8px;background:rgba(255,255,255,0.2);color:#fff;border:none;" id="chat-clear">${esc(t('clearChat'))}</button>
        <button type="button" class="btn btn-sm" style="min-height:32px;padding:2px 8px;background:rgba(255,255,255,0.2);color:#fff;border:none;" id="chat-close">✕</button>
      </div>
    </div>
    ${animals.length ? `
      <div style="padding:6px 12px;background:var(--surface);border-bottom:1px solid var(--border);">
        <select id="chat-ani-ctx" class="select" style="min-height:34px;padding:2px 8px;font-size:0.8rem;">
          <option value="">${esc(t('selectAnimalContext'))}: ${esc(t('noAnimalContext'))}</option>
          ${animals.map((a) => `<option value="${esc(a.id)}" ${chatAnimalId === a.id ? 'selected' : ''}>${esc(a.name)} (${esc(speciesLabel(a.species))})</option>`).join('')}
        </select>
      </div>
    ` : ''}
    <div class="chat-messages" id="chat-msgs">
      <div class="chat-msg bot">${esc(getLang() === 'bn' ? 'নমস্কার! আমি লাইফলাইন। টিকা, যত্ন বা কাছের চিকিৎসক সম্পর্কে জিজ্ঞাসা করুন।\n\nআমি একটি AI সহায়ক, পশুচিকিৎসক নই।' : 'Hello! I am Ask Lifeline. Ask about vaccines, general care, or finding a vet.\n\nI am an AI assistant, not a vet.')}</div>
      ${chatHistory.map((m) => `
        <div class="chat-msg ${m.role === 'user' ? 'user' : 'bot'}">${esc(m.text)}${m.source === 'faq' ? `\n[${esc(t('chatOfflineFallback'))}]` : ''}</div>
      `).join('')}
    </div>
    <div class="chat-chips">
      <button type="button" class="chip" data-chip="${esc(t('chipNextVaccine'))}">${esc(t('chipNextVaccine'))}</button>
      <button type="button" class="chip" data-chip="${esc(t('chipNearestVet'))}">${esc(t('chipNearestVet'))}</button>
      <button type="button" class="chip" data-chip="${esc(t('chipCareTips'))}">${esc(t('chipCareTips'))}</button>
    </div>
    <form class="chat-input-row" id="chat-form">
      <input id="chat-input" class="input" style="min-height:42px;" placeholder="${esc(t('chatPlaceholder'))}" maxlength="500" autocomplete="off" />
      <button type="submit" class="btn btn-primary btn-sm" style="min-height:42px;">${esc(t('send'))}</button>
    </form>
  `;

  const msgs = panel.querySelector('#chat-msgs');
  msgs.scrollTop = msgs.scrollHeight;

  panel.querySelector('#chat-close').addEventListener('click', () => { chatOpen = false; renderChatWidget(); });
  panel.querySelector('#chat-clear').addEventListener('click', () => { chatHistory = []; renderChatWidget(); });
  panel.querySelector('#chat-ani-ctx')?.addEventListener('change', (e) => { chatAnimalId = e.target.value; });

  const sendMsg = async (text) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    chatHistory.push({ role: 'user', text: clean });
    renderChatWidget();
    const animal = animals.find((a) => a.id === chatAnimalId) || null;
    const res = await askLifelineBot({ text: clean, lang: getLang(), animal });
    chatHistory.push({ role: 'bot', text: res.reply, source: res.source });
    renderChatWidget();
  };

  panel.querySelectorAll('[data-chip]').forEach((c) => {
    c.addEventListener('click', () => {
      const txt = c.getAttribute('data-chip');
      if (txt === t('chipNearestVet') && (user.role === 'client' || user.role === 'admin')) {
        setClientTab('doctors');
        renderApp();
      }
      sendMsg(txt);
    });
  });

  panel.querySelector('#chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = panel.querySelector('#chat-input');
    sendMsg(inp.value);
  });
}

function renderApp() {
  applyPrefs();
  updateOfflineBanner();
  renderHeader();
  renderDemoStrip();

  const main = document.getElementById('main-container');
  const nav = document.getElementById('bottom-nav');
  const footer = document.getElementById('app-footer');
  footer.textContent = `${t('tagline')} • ${t('generalDisclaimer')}`;

  const user = getCurrentUser();
  if (!user) {
    renderAuthScreen(main, nav);
    renderChatWidget();
    return;
  }

  nav.classList.remove('hidden');
  if (user.role === 'doctor') {
    nav.innerHTML = renderDoctorNav();
    bindDoctorNav(nav, renderApp);
    main.innerHTML = renderDoctorMain();
    bindDoctorMain(main, renderApp);
  } else if (user.role === 'shop') {
    nav.innerHTML = renderShopNav();
    bindShopNav(nav, renderApp);
    main.innerHTML = renderShopMain();
    bindShopMain(main, renderApp);
  } else {
    // Both 'client' and 'admin' (pet owner) can manage animals, vaccines, vets & orders
    nav.innerHTML = renderClientNav();
    bindClientNav(nav, renderApp);
    main.innerHTML = renderClientMain();
    bindClientMain(main, renderApp);
    maybeShowRemindersPopup(false);
  }

  renderChatWidget();
}

// ---------- Boot ----------
window.addEventListener('online', updateOfflineBanner);
window.addEventListener('offline', updateOfflineBanner);
window.addEventListener('lifeline-rerender', renderApp);

document.getElementById('fab-chat').addEventListener('click', () => {
  chatOpen = !chatOpen;
  renderChatWidget();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

subscribe(renderApp);
initStore().then(() => renderApp());

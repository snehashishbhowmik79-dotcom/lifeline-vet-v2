/**
 * Lifeline VET — Admin Portal Controller (admin.html)
 * Strictly enforced by Firestore rules (role == 'admin').
 * Features: Verify/unverify doctors & shops, create/edit/delete notices,
 * audit log viewer, and anonymous aggregate counters.
 */

import { getLang, setLang, speciesLabel, t } from './i18n.js';
import {
  adminDeleteNotice,
  adminSaveNotice,
  adminSetVerified,
  enterDemoMode,
  getAllUsersForAdmin,
  getAuditLogs,
  getCounters,
  getCurrentUser,
  getMode,
  getNotices,
  initStore,
  loginEmail,
  logout,
  subscribe
} from './store.js';
import { SPECIES_LIST, esc, showToast, todayISO } from './utils.js';

let theme = localStorage.getItem('lifeline_theme') || 'light';

function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.lang = getLang();
}

function renderAdmin() {
  applyTheme();
  const root = document.getElementById('admin-root');
  const user = getCurrentUser();

  const headerHTML = `
    <header class="app-header">
      <a class="brand" href="./index.html">
        <img class="brand-logo" src="./assets/icon.svg" alt="Lifeline VET" />
        <div class="brand-text">
          <span class="brand-name">${esc(t('appName'))} — ${esc(t('adminPortal'))}</span>
          <span class="brand-tag">${esc(t('tagline'))}</span>
        </div>
      </a>
      <div class="header-actions">
        <button type="button" class="pill-btn compact" id="adm-lang">${esc(t('langToggle'))}</button>
        <button type="button" class="icon-btn compact" id="adm-theme">${theme === 'dark' ? '☀️' : '🌙'}</button>
        <a class="btn btn-sm" href="./index.html">← App</a>
        ${user ? `<button type="button" class="pill-btn compact" id="adm-logout">${esc(t('logout'))}</button>` : ''}
      </div>
    </header>
  `;

  if (!user) {
    root.innerHTML = headerHTML + `
      <main class="main-container">
        <div class="card" style="max-width:440px;margin:28px auto;">
          <div style="text-align:center;margin-bottom:14px;">
            <div style="font-size:2rem;">🛡️</div>
            <h2 style="margin:6px 0 4px;">${esc(t('adminPortal'))} ${esc(t('login'))}</h2>
            <p class="help-text">Sign in with your admin email & password (<code>role == "admin"</code>).</p>
          </div>
          <div id="adm-err" class="error-text hidden" style="margin-bottom:10px;"></div>
          <form id="adm-login-form">
            <div class="field">
              <label for="adm-email">${esc(t('email'))}</label>
              <input id="adm-email" class="input" type="email" required />
            </div>
            <div class="field">
              <label for="adm-pass">${esc(t('password'))}</label>
              <input id="adm-pass" class="input" type="password" required />
            </div>
            <button type="submit" class="btn btn-primary btn-block" id="adm-login-btn">${esc(t('login'))}</button>
          </form>
          ${getMode() === 'demo' ? `<button type="button" class="btn btn-gold btn-block" style="margin-top:10px;" id="adm-demo-btn">Enter Demo Admin</button>` : ''}
        </div>
      </main>
    `;
    bindHeader(root);
    root.querySelector('#adm-demo-btn')?.addEventListener('click', () => enterDemoMode('admin'));
    root.querySelector('#adm-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = root.querySelector('#adm-err');
      const btn = root.querySelector('#adm-login-btn');
      errEl.classList.add('hidden');
      btn.disabled = true;
      try {
        await loginEmail(root.querySelector('#adm-email').value, root.querySelector('#adm-pass').value);
        renderAdmin();
      } catch (err) {
        errEl.textContent = err?.message || t('errWrongPassword');
        errEl.classList.remove('hidden');
        btn.disabled = false;
      }
    });
    return;
  }

  if (user.role !== 'admin') {
    root.innerHTML = headerHTML + `
      <main class="main-container">
        <div class="card empty-state" style="max-width:460px;margin:28px auto;">
          <div class="emoji">🛡️</div>
          <h2>Admin Access Required</h2>
          <p class="help-text">
            Signed in as <strong>${esc(user.email || user.name || user.uid)}</strong>
            (role: <code>${esc(user.role || 'none')}</code>).<br/>
            Set <code>role == "admin"</code> in Firestore, or log out and sign in with your admin account.
          </p>
          <div class="row" style="justify-content:center;margin-top:12px;">
            <button type="button" class="btn btn-danger" id="adm-switch-logout">${esc(t('logout'))}</button>
            <a class="btn btn-primary" href="./index.html">← App</a>
          </div>
        </div>
      </main>
    `;
    bindHeader(root);
    root.querySelector('#adm-switch-logout')?.addEventListener('click', async () => {
      await logout();
      renderAdmin();
    });
    return;
  }

  const users = getAllUsersForAdmin().filter((u) => u.role === 'doctor' || u.role === 'shop');
  const notices = getNotices();
  const logs = getAuditLogs();
  const counters = getCounters();

  root.innerHTML = headerHTML + `
    <main class="main-container">
      <div class="grid-2" style="margin-bottom:14px;">
        <div class="card">
          <div class="help-text">Anonymous Event Counters (no personal data)</div>
          <div class="row" style="margin-top:8px;">
            <span class="chip chip-primary">Reminders: ${esc(counters.remindersOpened || 0)}</span>
            <span class="chip chip-ok">Completed visits: ${esc(counters.apptsCompleted || 0)}</span>
            <span class="chip chip-info">Orders sent: ${esc(counters.ordersSent || 0)}</span>
            <span class="chip chip-gold">Shop replies: ${esc(counters.shopReplies || 0)}</span>
          </div>
        </div>
        <div class="card">
          <div class="help-text">Signed in as</div>
          <strong>${esc(user.name || user.email)}</strong>
          <div class="help-text">Mode: ${esc(getMode())}</div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">Verify Doctors & Medicine Shops</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${users.map((u) => `
                <tr>
                  <td><strong>${esc(u.name)}</strong><div class="help-text">${esc(u.email || u.uid)}</div></td>
                  <td>${esc(u.role)}</td>
                  <td>${esc(u.phone || '—')}</td>
                  <td><span class="chip ${u.verified ? 'chip-ok' : 'chip-warn'}">${u.verified ? 'Verified' : 'Pending'}</span></td>
                  <td>
                    <button type="button" class="btn btn-sm ${u.verified ? 'btn-danger' : 'btn-primary'}" data-toggle-ver="${esc(u.uid)}" data-next-ver="${u.verified ? '0' : '1'}">
                      ${u.verified ? 'Unverify' : 'Verify'}
                    </button>
                  </td>
                </tr>
              `).join('') || `<tr><td colspan="5">No doctor or shop accounts found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">Create Campaign Notice</h2>
        <form id="adm-notice-form">
          <div class="grid-2">
            <div class="field"><label>Title</label><input id="nt-title" class="input" required maxlength="120" /></div>
            <div class="field"><label>Area</label><input id="nt-area" class="input" required placeholder="Agartala / All" maxlength="80" /></div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label>Species</label>
              <select id="nt-species" class="select">
                <option value="All">All</option>
                ${SPECIES_LIST.map((sp) => `<option value="${sp}">${esc(speciesLabel(sp))}</option>`).join('')}
              </select>
            </div>
            <div class="grid-2" style="gap:8px;">
              <div class="field"><label>Start</label><input id="nt-start" type="date" class="input" required value="${todayISO()}" /></div>
              <div class="field"><label>End</label><input id="nt-end" type="date" class="input" required value="${todayISO()}" /></div>
            </div>
          </div>
          <div class="field"><label>Body</label><textarea id="nt-body" class="textarea" required maxlength="1000"></textarea></div>
          <div class="grid-2">
            <div class="field"><label>Contact</label><input id="nt-contact" class="input" maxlength="120" /></div>
            <div class="field"><label>Source</label><input id="nt-source" class="input" maxlength="120" /></div>
          </div>
          <button type="submit" class="btn btn-primary">Publish Notice</button>
        </form>
      </div>

      <div class="card">
        <h2 class="card-title">Active & Past Notices</h2>
        <div class="stack">
          ${notices.map((n) => `
            <div class="row-between" style="border-bottom:1px solid var(--border);padding:8px 0;">
              <div>
                <strong>${esc(n.title)}</strong>
                <div class="help-text">${esc(n.species)} • ${esc(n.area)} • ${esc(n.start)} → ${esc(n.end)}</div>
              </div>
              <button type="button" class="btn btn-danger btn-sm" data-del-nt="${esc(n.id)}" data-del-title="${esc(n.title)}">${esc(t('delete'))}</button>
            </div>
          `).join('') || `<p class="help-text">${esc(t('noResults'))}</p>`}
        </div>
      </div>

      <div class="card">
        <h2 class="card-title">Audit Log (Append-Only)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>When</th><th>Action</th><th>Target</th><th>Admin</th></tr></thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td>${esc(String(l.createdAt).slice(0, 16).replace('T', ' '))}</td>
                  <td><span class="chip">${esc(l.action)}</span></td>
                  <td>${esc(l.target)}</td>
                  <td>${esc(l.adminUid)}</td>
                </tr>
              `).join('') || `<tr><td colspan="4">No entries yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  `;

  bindHeader(root);

  root.querySelectorAll('[data-toggle-ver]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await adminSetVerified(b.getAttribute('data-toggle-ver'), b.getAttribute('data-next-ver') === '1');
        showToast('Updated & logged');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  root.querySelector('#adm-notice-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await adminSaveNotice({
        title: root.querySelector('#nt-title').value,
        area: root.querySelector('#nt-area').value,
        species: root.querySelector('#nt-species').value,
        start: root.querySelector('#nt-start').value,
        end: root.querySelector('#nt-end').value,
        body: root.querySelector('#nt-body').value,
        contact: root.querySelector('#nt-contact').value,
        source: root.querySelector('#nt-source').value
      });
      showToast('Notice published & logged');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  root.querySelectorAll('[data-del-nt]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('Delete notice?')) return;
      await adminDeleteNotice(b.getAttribute('data-del-nt'), b.getAttribute('data-del-title'));
      showToast('Deleted & logged');
    });
  });
}

function bindHeader(root) {
  root.querySelector('#adm-lang')?.addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'bn' : 'en');
    renderAdmin();
  });
  root.querySelector('#adm-theme')?.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('lifeline_theme', theme);
    renderAdmin();
  });
  root.querySelector('#adm-logout')?.addEventListener('click', async () => {
    await logout();
    renderAdmin();
  });
}

subscribe(renderAdmin);
initStore().then(() => renderAdmin());

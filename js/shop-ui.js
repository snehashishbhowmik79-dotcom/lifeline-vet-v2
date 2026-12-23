/**
 * Lifeline VET — Medicine Shop Dashboard
 * Features: Profile + geolocation, stock management (search, filter, low-stock badge,
 * CSV bulk add, special-symbol-safe medicine names), orders inbox, quote reply,
 * and mark ready (deducts stock ONLY for items marked available).
 */

import { t } from './i18n.js';
import {
  getCurrentUser,
  getOrders,
  getShop,
  markOrderReadyAndDeductStock,
  replyToOrderByShop,
  saveShopProfile
} from './store.js';
import {
  cleanMedicineName,
  esc,
  formatINR,
  parseStockCSV,
  showToast
} from './utils.js';

let shopTab = 'inbox'; // inbox | stock | profile
let stockQuery = '';
let lowStockOnly = false;

export function renderShopNav() {
  return `
    <button type="button" class="nav-item ${shopTab === 'inbox' ? 'active' : ''}" data-shop-nav="inbox">
      <span class="nav-icon">📥</span><span>${esc(t('navShopInbox'))}</span>
    </button>
    <button type="button" class="nav-item ${shopTab === 'stock' ? 'active' : ''}" data-shop-nav="stock">
      <span class="nav-icon">📦</span><span>${esc(t('navShopStock'))}</span>
    </button>
    <button type="button" class="nav-item ${shopTab === 'profile' ? 'active' : ''}" data-shop-nav="profile">
      <span class="nav-icon">🏪</span><span>${esc(t('navShopProfile'))}</span>
    </button>
  `;
}

export function bindShopNav(container, onRerender) {
  container.querySelectorAll('[data-shop-nav]').forEach((b) => {
    b.addEventListener('click', () => {
      shopTab = b.getAttribute('data-shop-nav');
      onRerender();
    });
  });
}

export function renderShopMain() {
  const user = getCurrentUser();
  const unverifiedBanner = !user?.verified ? `
    <div class="warn-banner">
      <strong>${esc(t('waitingVerification'))}:</strong> ${esc(t('waitingVerificationMsg'))}
    </div>
  ` : '';
  if (shopTab === 'stock') return unverifiedBanner + renderShopStock(user);
  if (shopTab === 'profile') return unverifiedBanner + renderShopProfile(user);
  return unverifiedBanner + renderShopInbox(user);
}

function renderShopInbox(user) {
  const orders = getOrders();
  return `
    <div class="page-title-row">
      <h1 class="page-title">${esc(t('ordersInbox'))}</h1>
    </div>
    ${orders.length === 0 ? `
      <div class="card empty-state"><div class="emoji">📥</div><p>${esc(t('noResults'))}</p></div>
    ` : `
      <div class="stack">
        ${orders.map((o) => {
          const stClass = o.status === 'ready' || o.status === 'done' ? 'chip-ok' : o.status === 'quoted' ? 'chip-info' : 'chip-warn';
          return `
            <div class="card">
              <div class="row-between">
                <div>
                  <h3 class="card-title" style="margin:0;">Order #${esc(o.id.slice(-6))}</h3>
                  <div class="help-text">${esc((o.items || []).length)} items ${o.confirmed ? '• Client confirmed' : ''}</div>
                </div>
                <span class="chip ${stClass}">${esc(o.status)}</span>
              </div>
              <div class="stack" style="margin-top:10px;">
                ${(o.items || []).map((item, idx) => {
                  const prev = (o.reply || []).find((r) => r.name === item.name) || {};
                  return `
                    <div class="card" style="padding:10px;margin:0;background:var(--surface-2);">
                      <div class="row-between">
                        <strong>${esc(item.name)} × ${esc(item.qty)}</strong>
                        <select class="select" style="width:auto;min-height:38px;" data-r-avail="${esc(o.id)}_${idx}" data-item-name="${esc(item.name)}">
                          <option value="1" ${prev.available !== false ? 'selected' : ''}>${esc(t('available'))}</option>
                          <option value="0" ${prev.available === false ? 'selected' : ''}>${esc(t('notAvailable'))}</option>
                        </select>
                      </div>
                      <div class="grid-2" style="margin-top:6px;">
                        <input class="input" type="number" min="0" step="0.01" placeholder="${esc(t('pricePerUnit'))}" data-r-price="${esc(o.id)}_${idx}" value="${esc(prev.price ?? '')}" />
                        <input class="input" placeholder="${esc(t('shopReplyNote'))}" data-r-note="${esc(o.id)}_${idx}" value="${esc(prev.note || '')}" />
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="row" style="margin-top:10px;">
                ${user?.verified && o.status !== 'ready' ? `<button type="button" class="btn btn-primary btn-sm" data-send-quote="${esc(o.id)}">${esc(t('sendQuote'))}</button>` : ''}
                ${user?.verified && o.status === 'quoted' ? `<button type="button" class="btn btn-gold btn-sm" data-mark-ready="${esc(o.id)}">${esc(t('markReady'))}</button>` : ''}
                <span class="help-text">${esc(t('stockDeductedNote'))}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function renderShopStock(user) {
  const shop = getShop(user.uid) || { stock: [] };
  let items = (shop.stock || []).map((s, idx) => ({ ...s, idx }));
  if (stockQuery.trim()) {
    const q = stockQuery.trim().toLowerCase();
    items = items.filter((s) => s.name.toLowerCase().includes(q));
  }
  if (lowStockOnly) items = items.filter((s) => s.qty <= 5);

  return `
    <div class="page-title-row">
      <h1 class="page-title">${esc(t('stockTitle'))}</h1>
    </div>

    <div class="card">
      <form id="st-add-form" class="row">
        <input id="st-name" class="input" style="flex:2;" placeholder="e.g. Meloxicam inj 1.5 mg/ml" required />
        <input id="st-qty" type="number" min="0" class="input" style="flex:0 0 90px;" value="10" required />
        <button type="submit" class="btn btn-primary" ${!user?.verified ? 'disabled' : ''}>+ ${esc(t('add'))}</button>
      </form>
    </div>

    <div class="card">
      <h3 class="card-title">${esc(t('bulkAddTitle'))}</h3>
      <textarea id="st-bulk" class="textarea" placeholder="${esc(t('bulkPlaceholder'))}"></textarea>
      <button type="button" class="btn btn-gold-outline btn-sm" style="margin-top:8px;" id="st-bulk-btn" ${!user?.verified ? 'disabled' : ''}>${esc(t('bulkAddBtn'))}</button>
    </div>

    <div class="card" style="padding:12px;">
      <div class="row">
        <input id="st-search" class="input" style="flex:1;" placeholder="${esc(t('search'))}..." value="${esc(stockQuery)}" />
        <label class="check-row"><input type="checkbox" id="st-low" ${lowStockOnly ? 'checked' : ''} /><span>${esc(t('lowStockBadge'))} (≤5)</span></label>
      </div>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table>
          <thead><tr><th>${esc(t('medName'))}</th><th>${esc(t('medQty'))}</th><th></th></tr></thead>
          <tbody>
            ${items.map((s) => `
              <tr>
                <td>
                  <strong>${esc(s.name)}</strong>
                  ${s.qty <= 5 ? `<span class="chip chip-danger" style="margin-left:6px;">${esc(t('lowStockBadge'))}</span>` : ''}
                </td>
                <td>
                  <input type="number" min="0" class="input" style="width:90px;min-height:38px;" data-edit-qty="${s.idx}" value="${esc(s.qty)}" ${!user?.verified ? 'disabled' : ''} />
                </td>
                <td>
                  <button type="button" class="btn btn-danger btn-sm" data-del-stock="${s.idx}" ${!user?.verified ? 'disabled' : ''}>${esc(t('delete'))}</button>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="3">${esc(t('noResults'))}</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderShopProfile(user) {
  const shop = getShop(user.uid) || { shopName: user.name || '', phone: user.phone || '', address: '', lat: null, lng: null };
  return `
    <div class="page-title-row"><h1 class="page-title">${esc(t('shopProfileTitle'))}</h1></div>
    <div class="card">
      <form id="sp-form">
        <div class="field"><label for="sp-name">${esc(t('shopName'))}</label><input id="sp-name" class="input" required value="${esc(shop.shopName)}" /></div>
        <div class="field"><label for="sp-phone">${esc(t('phone'))}</label><input id="sp-phone" class="input" value="${esc(shop.phone || '')}" /></div>
        <div class="field"><label for="sp-addr">${esc(t('address'))}</label><input id="sp-addr" class="input" value="${esc(shop.address || '')}" /></div>
        <div class="row" style="margin-bottom:12px;">
          <button type="button" class="btn btn-gold-outline btn-sm" id="sp-loc-btn">📍 ${esc(t('setShopLocation'))}</button>
          <span class="help-text" id="sp-loc-txt">${shop.lat != null ? `${shop.lat.toFixed(4)}, ${shop.lng.toFixed(4)}` : esc(t('noLocationListed'))}</span>
        </div>
        <button type="submit" class="btn btn-primary btn-block" ${!user?.verified ? 'disabled' : ''}>${esc(t('save'))}</button>
      </form>
    </div>
  `;
}

export function bindShopMain(root, onRerender) {
  const user = getCurrentUser();
  const shop = getShop(user.uid) || { shopName: user.name, stock: [] };

  if (shopTab === 'inbox') {
    root.querySelectorAll('[data-send-quote]').forEach((b) => {
      b.addEventListener('click', async () => {
        const oid = b.getAttribute('data-send-quote');
        const order = getOrders().find((o) => o.id === oid);
        if (!order) return;
        const reply = (order.items || []).map((item, idx) => {
          const availEl = root.querySelector(`[data-r-avail="${oid}_${idx}"]`);
          const priceEl = root.querySelector(`[data-r-price="${oid}_${idx}"]`);
          const noteEl = root.querySelector(`[data-r-note="${oid}_${idx}"]`);
          return {
            name: item.name,
            available: availEl?.value === '1',
            price: Number(priceEl?.value) || 0,
            note: String(noteEl?.value || '').slice(0, 120)
          };
        });
        await replyToOrderByShop(oid, reply);
        showToast(t('sendQuote'));
        onRerender();
      });
    });

    root.querySelectorAll('[data-mark-ready]').forEach((b) => {
      b.addEventListener('click', async () => {
        await markOrderReadyAndDeductStock(b.getAttribute('data-mark-ready'));
        showToast(t('stockDeductedNote'));
        onRerender();
      });
    });
    return;
  }

  if (shopTab === 'stock') {
    root.querySelector('#st-search')?.addEventListener('change', (e) => { stockQuery = e.target.value; onRerender(); });
    root.querySelector('#st-low')?.addEventListener('change', (e) => { lowStockOnly = e.target.checked; onRerender(); });

    root.querySelector('#st-add-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = cleanMedicineName(root.querySelector('#st-name').value);
      const qty = Math.max(0, Math.floor(Number(root.querySelector('#st-qty').value) || 0));
      if (!name) return;
      const next = [...(shop.stock || []), { name, qty }];
      await saveShopProfile({ ...shop, stock: next });
      showToast(t('save'));
      onRerender();
    });

    root.querySelector('#st-bulk-btn')?.addEventListener('click', async () => {
      const parsed = parseStockCSV(root.querySelector('#st-bulk').value);
      if (!parsed.length) return showToast(t('noResults'), true);
      const next = [...(shop.stock || []), ...parsed];
      await saveShopProfile({ ...shop, stock: next });
      showToast(`${parsed.length} items added`);
      onRerender();
    });

    root.querySelectorAll('[data-edit-qty]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const idx = Number(inp.getAttribute('data-edit-qty'));
        const next = [...(shop.stock || [])].map((s) => ({ ...s }));
        if (next[idx]) {
          next[idx].qty = Math.max(0, Math.floor(Number(inp.value) || 0));
          await saveShopProfile({ ...shop, stock: next });
          showToast(t('save'));
        }
      });
    });

    root.querySelectorAll('[data-del-stock]').forEach((b) => {
      b.addEventListener('click', async () => {
        const idx = Number(b.getAttribute('data-del-stock'));
        const next = (shop.stock || []).filter((_, i) => i !== idx);
        await saveShopProfile({ ...shop, stock: next });
        showToast(t('delete'));
        onRerender();
      });
    });
    return;
  }

  let lat = shop.lat ?? null;
  let lng = shop.lng ?? null;
  root.querySelector('#sp-loc-btn')?.addEventListener('click', () => {
    if (!navigator.geolocation) return showToast(t('locationDenied'), true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        root.querySelector('#sp-loc-txt').textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        showToast(t('locationSaved'));
      },
      () => showToast(t('locationDenied'), true)
    );
  });

  root.querySelector('#sp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveShopProfile({
      ...shop,
      shopName: root.querySelector('#sp-name').value,
      phone: root.querySelector('#sp-phone').value,
      address: root.querySelector('#sp-addr').value,
      lat,
      lng
    });
    showToast(t('save'));
    onRerender();
  });
}

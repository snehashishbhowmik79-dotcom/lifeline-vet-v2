/**
 * Lifeline VET — Client (Animal Owner) Dashboard
 * Features: Animals, Vaccine Chart, Reminders Popup, Find Vet (+ Consultation Profile),
 * Appointments & Ratings, Multi-shop Medicine Orders & Comparison, Notices,
 * Basic Rule-Based Photo Check, Care Tips.
 */

import { openDoctorConsultationModal } from './doctor-profile-ui.js';
import { getLang, speciesLabel, t } from './i18n.js';
import { evaluatePhotoCheck } from './photo-check.js';
import { buildAnimalRecordHTML, buildPrescriptionHTML } from './print-view.js';
import {
  bumpCounter,
  confirmOrderByClient,
  deleteAnimal,
  getAppts,
  getMyAnimals,
  getNotices,
  getOrders,
  getReviewsForVet,
  getShop,
  getShops,
  getVaccineDataSync,
  getVet,
  getVets,
  saveAnimal,
  sendPrescriptionOrders,
  updateAppointmentClient
} from './store.js';
import {
  INTERVAL_OPTIONS,
  SPECIES_LIST,
  addDaysISO,
  buildVaccineICS,
  compressImageFile,
  computeRatingSummary,
  downloadICS,
  esc,
  formatINR,
  haversineKm,
  isNoticeActive,
  isNoticeNew,
  makeAvatarSvg,
  phoneHref,
  showToast,
  todayISO,
  vaccineStatus,
  whatsappHref
} from './utils.js';

let activeTab = 'animals'; // animals | doctors | appts | orders | more
let moreSubTab = 'notices'; // notices | photo | tips
let userLoc = null; // { lat, lng }
let selectedAnimalForChart = null;
let docFilters = { species: 'All', availableOnly: false, maxFee: '' };
let shopMedQuery = '';
let activeOrderApptId = null;
let noticeFilters = { species: 'All', area: 'All' };
let remindersShownForSession = false;

export function setClientTab(tab) {
  activeTab = tab;
}

export function getClientTab() {
  return activeTab;
}

/** Check and display login pop-up "Reminders for you" once per login (if user has animals) */
export function maybeShowRemindersPopup(force = false) {
  if (!force && remindersShownForSession) return;
  const animals = getMyAnimals();
  if (animals.length === 0) return;

  const dueItems = [];
  for (const a of animals) {
    for (const v of a.vaccines || []) {
      const st = vaccineStatus(v.nextDue);
      if (st === 'overdue' || st === 'due_soon') {
        dueItems.push({ animal: a, vaccine: v, status: st });
      }
    }
  }
  const activeNotices = getNotices().filter((n) => isNoticeActive(n));
  const speciesSet = new Set(animals.map((a) => a.species));
  const matchingNotices = activeNotices.filter((n) => n.species === 'All' || speciesSet.has(n.species));

  if (!force && dueItems.length === 0 && matchingNotices.length === 0) return;
  remindersShownForSession = true;
  bumpCounter('remindersOpened');

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">&#128276; ${esc(t('remindersTitle'))}</h3>
        <button type="button" class="icon-btn compact" id="rem-close" aria-label="${esc(t('close'))}">✕</button>
      </div>

      <h4 style="margin:6px 0 8px;font-size:0.94rem;">${esc(t('remindersVaccines'))}</h4>
      ${dueItems.length ? `
        <div class="stack" style="margin-bottom:14px;">
          ${dueItems.map((item) => `
            <div class="card" style="padding:10px 12px;margin:0;background:var(--surface-2);">
              <div class="row-between">
                <strong>${esc(item.animal.name)} — ${esc(item.vaccine.vaccine)}</strong>
                <span class="chip ${item.status === 'overdue' ? 'chip-danger' : 'chip-warn'}">${esc(item.status === 'overdue' ? t('statusOverdue') : t('statusDueSoon'))}</span>
              </div>
              <div class="help-text">${esc(t('nextDue'))}: ${esc(item.vaccine.nextDue)}</div>
            </div>
          `).join('')}
        </div>
      ` : `<p class="help-text">${esc(t('noDueReminders'))}</p>`}

      ${matchingNotices.length ? `
        <h4 style="margin:10px 0 8px;font-size:0.94rem;">${esc(t('remindersNotices'))}</h4>
        <div class="stack" style="margin-bottom:14px;">
          ${matchingNotices.slice(0, 3).map((n) => `
            <div class="info-banner" style="margin:0;">
              <strong>${esc(n.title)}</strong> (${esc(n.area)})<br/>
              <span style="font-size:0.78rem;">${esc(n.body.slice(0, 120))}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <p class="disclaimer">${esc(t('generalDisclaimer'))}</p>
      <div class="row" style="margin-top:12px;">
        <button type="button" class="btn btn-primary" style="flex:1;" id="rem-gotit">${esc(t('gotIt'))}</button>
        <button type="button" class="btn btn-gold" style="flex:1;" id="rem-alerts">${esc(t('viewAlerts'))}</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  const close = () => modal.remove();
  modal.querySelector('#rem-close').addEventListener('click', close);
  modal.querySelector('#rem-gotit').addEventListener('click', close);
  modal.querySelector('#rem-alerts').addEventListener('click', () => {
    close();
    activeTab = 'more';
    moreSubTab = 'notices';
    window.dispatchEvent(new CustomEvent('lifeline-rerender'));
  });
}

export function resetRemindersFlag() {
  remindersShownForSession = false;
}

export function renderClientNav() {
  const items = [
    { id: 'animals', icon: '🐾', label: t('navAnimals') },
    { id: 'doctors', icon: '🩺', label: t('navDoctors') },
    { id: 'appts', icon: '📅', label: t('navAppts') },
    { id: 'orders', icon: '💊', label: t('navOrders') },
    { id: 'more', icon: '✨', label: t('navMore') }
  ];
  return items.map((it) => `
    <button type="button" class="nav-item ${activeTab === it.id ? 'active' : ''}" data-client-nav="${it.id}">
      <span class="nav-icon" aria-hidden="true">${it.icon}</span>
      <span>${esc(it.label)}</span>
    </button>
  `).join('');
}

export function bindClientNav(container, onRerender) {
  container.querySelectorAll('[data-client-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-client-nav');
      onRerender();
    });
  });
}

export function renderClientMain() {
  if (activeTab === 'animals') return renderAnimalsTab();
  if (activeTab === 'doctors') return renderDoctorsTab();
  if (activeTab === 'appts') return renderApptsTab();
  if (activeTab === 'orders') return renderOrdersTab();
  return renderMoreTab();
}

export function bindClientMain(root, onRerender) {
  if (activeTab === 'animals') bindAnimalsTab(root, onRerender);
  else if (activeTab === 'doctors') bindDoctorsTab(root, onRerender);
  else if (activeTab === 'appts') bindApptsTab(root, onRerender);
  else if (activeTab === 'orders') bindOrdersTab(root, onRerender);
  else bindMoreTab(root, onRerender);
}

// ==================== ANIMALS & VACCINE CHART ====================
function renderAnimalsTab() {
  const animals = getMyAnimals();
  const activeAnimal = animals.find((a) => a.id === selectedAnimalForChart) || null;
  if (activeAnimal) return renderVaccineChartView(activeAnimal);

  return `
    <div class="page-title-row">
      <div>
        <h1 class="page-title">${esc(t('myAnimals'))}</h1>
        <p class="section-sub">${esc(t('generalDisclaimer'))}</p>
      </div>
      <div class="row">
        <button type="button" class="btn btn-sm" id="btn-show-reminders">🔔</button>
        <button type="button" class="btn btn-primary btn-sm" id="btn-add-animal">+ ${esc(t('addAnimal'))}</button>
      </div>
    </div>

    ${animals.length === 0 ? `
      <div class="card empty-state">
        <div class="emoji">🐾</div>
        <p>${esc(t('noAnimalsYet'))}</p>
        <button type="button" class="btn btn-primary" id="btn-add-animal-empty">+ ${esc(t('addAnimal'))}</button>
      </div>
    ` : `
      <div class="grid-2">
        ${animals.map((a) => {
          const overdue = (a.vaccines || []).filter((v) => vaccineStatus(v.nextDue) === 'overdue').length;
          const dueSoon = (a.vaccines || []).filter((v) => vaccineStatus(v.nextDue) === 'due_soon').length;
          return `
            <div class="card">
              <div class="row-between">
                <div>
                  <h3 class="card-title" style="margin:0;">${esc(a.name)}</h3>
                  <div class="help-text">${esc(speciesLabel(a.species))}${a.breed ? ` • ${esc(a.breed)}` : ''}${a.age ? ` • ${esc(a.age)}` : ''}</div>
                </div>
                <span class="chip ${overdue ? 'chip-danger' : dueSoon ? 'chip-warn' : 'chip-ok'}">
                  ${overdue ? `${overdue} ${esc(t('statusOverdue'))}` : dueSoon ? `${dueSoon} ${esc(t('statusDueSoon'))}` : esc(t('statusOk'))}
                </span>
              </div>
              ${a.earTag ? `<div class="help-text" style="margin-top:4px;">ID: ${esc(a.earTag)}</div>` : ''}
              <div class="row" style="margin-top:12px;">
                <button type="button" class="btn btn-gold btn-sm" data-open-chart="${esc(a.id)}">${esc(t('vaccineChart'))}</button>
                <button type="button" class="btn btn-sm" data-print-animal="${esc(a.id)}">🖨️ PDF</button>
                <button type="button" class="btn btn-sm" data-edit-animal="${esc(a.id)}">${esc(t('edit'))}</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-animal="${esc(a.id)}">${esc(t('delete'))}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function renderVaccineChartView(animal) {
  const schedData = getVaccineDataSync();
  const speciesSched = schedData.schedules?.[animal.species] || [];
  const bn = getLang() === 'bn';

  // Merge schedule items with saved records
  const merged = speciesSched.map((item) => {
    const rec = (animal.vaccines || []).find((v) => v.vaccineId === item.id || v.vaccine === item.name_en);
    return {
      vaccineId: item.id,
      name: bn ? item.name_bn : item.name_en,
      canonical: item.name_en,
      defaultInterval: item.intervalDays || 365,
      firstDoseAge: bn ? item.firstDoseAge_bn : item.firstDoseAge_en,
      note: bn ? item.notes_bn : item.notes_en,
      lastGiven: rec?.lastGiven || '',
      intervalDays: rec?.intervalDays || item.intervalDays || 365,
      nextDue: rec?.nextDue || ''
    };
  });

  return `
    <div class="page-title-row">
      <div class="row">
        <button type="button" class="btn btn-sm" id="btn-back-animals">‹ ${esc(t('myAnimals'))}</button>
        <h1 class="page-title">${esc(animal.name)} — ${esc(t('vaccineChart'))}</h1>
      </div>
      <button type="button" class="btn btn-sm" id="btn-print-this-animal">🖨️ ${esc(t('printRecord'))}</button>
    </div>

    <div class="info-banner">
      ${esc(t('recordPastHint'))}<br/>
      <small>${esc(t('pendingVetReview'))} ${esc(t('generalDisclaimer'))}</small>
    </div>

    <div class="stack">
      ${merged.map((v) => {
        const st = vaccineStatus(v.nextDue);
        const badgeClass = st === 'overdue' ? 'chip-danger' : st === 'due_soon' ? 'chip-warn' : st === 'ok' ? 'chip-ok' : '';
        const badgeText = st === 'overdue' ? t('statusOverdue') : st === 'due_soon' ? t('statusDueSoon') : st === 'ok' ? t('statusOk') : t('notGivenYet');
        const waShare = whatsappHref('', `${animal.name} (${speciesLabel(animal.species)}) — ${v.name}: ${t('nextDue')} ${v.nextDue || 'TBD'}. (${t('generalDisclaimer')})`);

        return `
          <div class="card">
            <div class="row-between">
              <div>
                <h3 class="card-title" style="margin:0;">${esc(v.name)}</h3>
                <div class="help-text">${esc(v.note)} (${esc(v.firstDoseAge)})</div>
              </div>
              <span class="chip ${badgeClass}">${esc(badgeText)}</span>
            </div>

            <div class="row" style="margin-top:8px;font-size:0.86rem;">
              <span><strong>${esc(t('lastGiven'))}:</strong> ${esc(v.lastGiven || '—')}</span>
              <span>•</span>
              <span><strong>${esc(t('nextDue'))}:</strong> ${esc(v.nextDue || '—')}</span>
            </div>

            <div class="row" style="margin-top:10px;">
              <button type="button" class="btn btn-primary btn-sm" data-rec-vax="${esc(v.vaccineId)}" data-rec-canon="${esc(v.canonical)}" data-rec-last="${esc(v.lastGiven)}" data-rec-int="${esc(v.intervalDays)}">
                ${v.lastGiven ? esc(t('editDate')) : esc(t('recordDose'))}
              </button>
              ${v.lastGiven ? `<button type="button" class="btn btn-danger btn-sm" data-clear-vax="${esc(v.vaccineId)}" data-clear-canon="${esc(v.canonical)}">${esc(t('markNotGiven'))}</button>` : ''}
              ${v.nextDue ? `
                <button type="button" class="btn btn-sm" data-ics-vax="${esc(v.name)}" data-ics-due="${esc(v.nextDue)}">📅 ${esc(t('addCalendar'))}</button>
                <a class="btn btn-sm" href="${esc(waShare)}" target="_blank" rel="noopener noreferrer">💬 ${esc(t('shareWhatsApp'))}</a>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function bindAnimalsTab(root, onRerender) {
  root.querySelector('#btn-show-reminders')?.addEventListener('click', () => maybeShowRemindersPopup(true));
  root.querySelector('#btn-add-animal')?.addEventListener('click', () => openAnimalFormModal(null, onRerender));
  root.querySelector('#btn-add-animal-empty')?.addEventListener('click', () => openAnimalFormModal(null, onRerender));
  root.querySelector('#btn-back-animals')?.addEventListener('click', () => {
    selectedAnimalForChart = null;
    onRerender();
  });

  root.querySelectorAll('[data-open-chart]').forEach((b) => {
    b.addEventListener('click', () => {
      selectedAnimalForChart = b.getAttribute('data-open-chart');
      onRerender();
    });
  });

  root.querySelectorAll('[data-edit-animal]').forEach((b) => {
    b.addEventListener('click', () => {
      const a = getMyAnimals().find((x) => x.id === b.getAttribute('data-edit-animal'));
      if (a) openAnimalFormModal(a, onRerender);
    });
  });

  root.querySelectorAll('[data-del-animal]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm(t('delete') + '?')) return;
      await deleteAnimal(b.getAttribute('data-del-animal'));
      showToast(t('delete'));
      onRerender();
    });
  });

  root.querySelectorAll('[data-print-animal]').forEach((b) => {
    b.addEventListener('click', () => {
      const a = getMyAnimals().find((x) => x.id === b.getAttribute('data-print-animal'));
      if (a) openPrintModal(buildAnimalRecordHTML(a, getAppts(), Object.fromEntries(getVets().map((v) => [v.uid, v]))));
    });
  });

  root.querySelector('#btn-print-this-animal')?.addEventListener('click', () => {
    const a = getMyAnimals().find((x) => x.id === selectedAnimalForChart);
    if (a) openPrintModal(buildAnimalRecordHTML(a, getAppts(), Object.fromEntries(getVets().map((v) => [v.uid, v]))));
  });

  root.querySelectorAll('[data-rec-vax]').forEach((b) => {
    b.addEventListener('click', () => {
      const animal = getMyAnimals().find((x) => x.id === selectedAnimalForChart);
      if (!animal) return;
      openRecordDoseModal(
        animal,
        b.getAttribute('data-rec-vax'),
        b.getAttribute('data-rec-canon'),
        b.getAttribute('data-rec-last'),
        Number(b.getAttribute('data-rec-int')) || 365,
        onRerender
      );
    });
  });

  root.querySelectorAll('[data-clear-vax]').forEach((b) => {
    b.addEventListener('click', async () => {
      const animal = getMyAnimals().find((x) => x.id === selectedAnimalForChart);
      if (!animal) return;
      const vid = b.getAttribute('data-clear-vax');
      const canon = b.getAttribute('data-clear-canon');
      const nextVaccines = (animal.vaccines || []).filter((v) => v.vaccineId !== vid && v.vaccine !== canon);
      await saveAnimal({ ...animal, vaccines: nextVaccines });
      showToast(t('save'));
      onRerender();
    });
  });

  root.querySelectorAll('[data-ics-vax]').forEach((b) => {
    b.addEventListener('click', () => {
      const animal = getMyAnimals().find((x) => x.id === selectedAnimalForChart);
      const name = b.getAttribute('data-ics-vax');
      const due = b.getAttribute('data-ics-due');
      const ics = buildVaccineICS(animal?.name || 'Animal', name, due);
      downloadICS(`vaccine-${due}.ics`, ics);
    });
  });
}

function openAnimalFormModal(existing, onRerender) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">${esc(existing ? t('editAnimal') : t('addAnimal'))}</h3>
        <button type="button" class="icon-btn compact" id="af-close">✕</button>
      </div>
      <form id="af-form">
        <div class="field">
          <label for="af-name">${esc(t('animalName'))}</label>
          <input id="af-name" class="input" required maxlength="80" value="${esc(existing?.name || '')}" />
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="af-species">${esc(t('species'))}</label>
            <select id="af-species" class="select">
              ${SPECIES_LIST.map((sp) => `<option value="${sp}" ${existing?.species === sp ? 'selected' : ''}>${esc(speciesLabel(sp))}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="af-breed">${esc(t('breed'))}</label>
            <input id="af-breed" class="input" maxlength="80" value="${esc(existing?.breed || '')}" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="af-age">${esc(t('age'))}</label>
            <input id="af-age" class="input" maxlength="40" value="${esc(existing?.age || '')}" />
          </div>
          <div class="field">
            <label for="af-weight">${esc(t('weight'))}</label>
            <input id="af-weight" class="input" maxlength="30" value="${esc(existing?.weight || '')}" />
          </div>
        </div>
        <div class="field">
          <label for="af-allergies">${esc(t('allergies'))}</label>
          <input id="af-allergies" class="input" maxlength="300" value="${esc(existing?.allergies || '')}" />
        </div>
        <div class="field">
          <label for="af-eartag">${esc(t('earTag'))}</label>
          <input id="af-eartag" class="input" maxlength="40" value="${esc(existing?.earTag || '')}" />
          <div class="help-text">${esc(t('earTagNote'))}</div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">${esc(t('save'))}</button>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#af-close').addEventListener('click', () => modal.remove());
  modal.querySelector('#af-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saved = await saveAnimal({
      id: existing?.id,
      name: modal.querySelector('#af-name').value,
      species: modal.querySelector('#af-species').value,
      breed: modal.querySelector('#af-breed').value,
      age: modal.querySelector('#af-age').value,
      weight: modal.querySelector('#af-weight').value,
      allergies: modal.querySelector('#af-allergies').value,
      earTag: modal.querySelector('#af-eartag').value,
      vaccines: existing?.vaccines || []
    });
    modal.remove();
    showToast(t('save'));
    // After adding a new animal, auto-open its vaccine chart with hint
    if (!existing && saved?.id) {
      selectedAnimalForChart = saved.id;
    }
    onRerender();
  });
}

function openRecordDoseModal(animal, vaccineId, canonicalName, lastGiven, intervalDays, onRerender) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">${esc(t('recordDose'))} — ${esc(canonicalName)}</h3>
        <button type="button" class="icon-btn compact" id="rd-close">✕</button>
      </div>
      <form id="rd-form">
        <div class="field">
          <label for="rd-date">${esc(t('lastGiven'))}</label>
          <input id="rd-date" type="date" class="input" required value="${esc(lastGiven || todayISO())}" />
        </div>
        <div class="field">
          <label for="rd-int">${esc(t('repeatEvery'))}</label>
          <select id="rd-int" class="select">
            ${INTERVAL_OPTIONS.map((o) => `<option value="${o.days}" ${Number(intervalDays) === o.days ? 'selected' : ''}>${esc(t(o.labelKey))}</option>`).join('')}
          </select>
        </div>
        <p class="help-text">${esc(t('nextDue'))}: <strong id="rd-preview">${esc(addDaysISO(lastGiven || todayISO(), intervalDays))}</strong></p>
        <button type="submit" class="btn btn-primary btn-block">${esc(t('save'))}</button>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
  const dateEl = modal.querySelector('#rd-date');
  const intEl = modal.querySelector('#rd-int');
  const prevEl = modal.querySelector('#rd-preview');
  const updatePrev = () => { prevEl.textContent = addDaysISO(dateEl.value, Number(intEl.value)); };
  dateEl.addEventListener('input', updatePrev);
  intEl.addEventListener('change', updatePrev);
  modal.querySelector('#rd-close').addEventListener('click', () => modal.remove());

  modal.querySelector('#rd-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const lg = dateEl.value;
    const days = Number(intEl.value);
    const nextDue = addDaysISO(lg, days);
    const list = [...(animal.vaccines || [])].filter((v) => v.vaccineId !== vaccineId && v.vaccine !== canonicalName);
    list.push({ vaccineId, vaccine: canonicalName, lastGiven: lg, intervalDays: days, nextDue });
    await saveAnimal({ ...animal, vaccines: list });
    modal.remove();
    showToast(t('save'));
    onRerender();
  });
}

// ==================== FIND A DOCTOR ====================
function getSortedVets() {
  let list = getVets().map((v) => ({
    ...v,
    distanceKm: userLoc ? haversineKm(userLoc.lat, userLoc.lng, v.lat, v.lng) : null
  }));
  if (docFilters.species !== 'All') {
    list = list.filter((v) => (v.species || []).includes(docFilters.species));
  }
  if (docFilters.availableOnly) {
    list = list.filter((v) => v.availableNow);
  }
  if (docFilters.maxFee !== '' && Number(docFilters.maxFee) >= 0) {
    const cap = Number(docFilters.maxFee);
    list = list.filter((v) => Number(v.fee || 0) <= cap);
  }
  list.sort((a, b) => {
    const aHas = a.distanceKm !== null;
    const bHas = b.distanceKm !== null;
    if (aHas && bHas) return a.distanceKm - b.distanceKm;
    if (aHas) return -1;
    if (bHas) return 1;
    return String(a.name).localeCompare(String(b.name));
  });
  return list;
}

function renderDoctorsTab() {
  const vets = getSortedVets();
  const nearestUid = vets.find((v) => v.distanceKm !== null)?.uid || null;

  return `
    <div class="page-title-row">
      <div>
        <h1 class="page-title">${esc(t('findDoctor'))}</h1>
        <p class="section-sub">${esc(t('straightLineNote'))}</p>
      </div>
      <button type="button" class="btn btn-gold btn-sm" id="btn-use-loc">📍 ${esc(t('useLocation'))}</button>
    </div>

    <div class="card" style="padding:12px;">
      <div class="grid-2">
        <select id="df-species" class="select" aria-label="${esc(t('species'))}">
          <option value="All">${esc(t('allSpecies'))}</option>
          ${SPECIES_LIST.map((sp) => `<option value="${sp}" ${docFilters.species === sp ? 'selected' : ''}>${esc(speciesLabel(sp))}</option>`).join('')}
        </select>
        <input id="df-fee" type="number" min="0" class="input" placeholder="${esc(t('maxFee'))}" value="${esc(docFilters.maxFee)}" />
      </div>
      <label class="check-row" style="margin-top:6px;">
        <input type="checkbox" id="df-avail" ${docFilters.availableOnly ? 'checked' : ''} />
        <span>${esc(t('availableNowOnly'))}</span>
      </label>
    </div>

    ${vets.length === 0 ? `
      <div class="card empty-state"><p>${esc(t('noResults'))}</p></div>
    ` : `
      <div class="stack">
        ${vets.map((v) => {
          const revSummary = computeRatingSummary(getReviewsForVet(v.uid));
          const portrait = v.photoUrl || makeAvatarSvg(v.name, 165, '#F8C936');
          const nextSlot = v.slots?.[0] || '—';
          return `
            <div class="card doc-card" data-open-doc="${esc(v.uid)}" role="button" tabindex="0">
              <img class="doc-thumb" src="${esc(portrait)}" alt="${esc(v.name)}" loading="lazy" />
              <div class="doc-card-body">
                <div class="row-between">
                  <h3 class="doc-name">${esc(v.name)}</h3>
                  <strong>${esc(formatINR(v.fee))}</strong>
                </div>
                <div class="doc-meta">${esc(v.subtitle || v.clinicName || t('soloVet'))} • ${esc(v.city || t('noLocationListed'))}</div>
                <div class="row" style="margin:6px 0;">
                  ${v.uid === nearestUid ? `<span class="chip chip-gold">★ ${esc(t('nearestBadge'))}</span>` : ''}
                  ${v.distanceKm !== null ? `<span class="chip chip-info">${v.distanceKm.toFixed(1)} km</span>` : `<span class="chip">${esc(t('noLocationListed'))}</span>`}
                  ${v.availableNow ? `<span class="chip chip-ok">● ${esc(t('availableNow'))}</span>` : ''}
                  <span class="chip">★ ${revSummary.showAvg ? `${revSummary.avg} (${revSummary.count})` : esc(t('noReviewsYet'))}</span>
                </div>
                <div class="help-text">${esc(t('nextSlot'))}: ${esc(nextSlot)} • ${(v.species || []).map(speciesLabel).join(', ')}</div>
                <div class="row" style="margin-top:10px;">
                  <button type="button" class="btn btn-gold btn-sm" data-view-doc="${esc(v.uid)}">${esc(t('viewProfileBook'))}</button>
                  <a class="btn btn-sm" href="${esc(phoneHref(v.phone))}" data-stop-card>${esc(t('call'))}</a>
                  <a class="btn btn-sm" href="${esc(whatsappHref(v.phone, `Hello ${v.name}`))}" target="_blank" rel="noopener noreferrer" data-stop-card>${esc(t('whatsapp'))}</a>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function bindDoctorsTab(root, onRerender) {
  root.querySelector('#btn-use-loc')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast(t('locationDenied'), true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        showToast(t('locationSaved'));
        onRerender();
      },
      () => showToast(t('locationDenied'), true),
      { enableHighAccuracy: false, timeout: 8000 }
    );
  });

  root.querySelector('#df-species')?.addEventListener('change', (e) => {
    docFilters.species = e.target.value;
    onRerender();
  });
  root.querySelector('#df-fee')?.addEventListener('change', (e) => {
    docFilters.maxFee = e.target.value;
    onRerender();
  });
  root.querySelector('#df-avail')?.addEventListener('change', (e) => {
    docFilters.availableOnly = e.target.checked;
    onRerender();
  });

  root.querySelectorAll('[data-stop-card]').forEach((a) => {
    a.addEventListener('click', (e) => e.stopPropagation());
  });

  const openProfile = (vetUid) => {
    const v = getSortedVets().find((x) => x.uid === vetUid);
    openDoctorConsultationModal(vetUid, userLoc, v?.distanceKm ?? null);
  };

  root.querySelectorAll('[data-open-doc]').forEach((card) => {
    card.addEventListener('click', () => openProfile(card.getAttribute('data-open-doc')));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProfile(card.getAttribute('data-open-doc'));
      }
    });
  });
  root.querySelectorAll('[data-view-doc]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openProfile(b.getAttribute('data-view-doc'));
    });
  });
}

// ==================== APPOINTMENTS & PRESCRIPTIONS ====================
function renderApptsTab() {
  const appts = getAppts();
  const animals = getMyAnimals();

  return `
    <div class="page-title-row">
      <h1 class="page-title">${esc(t('myAppointments'))}</h1>
    </div>

    ${appts.length === 0 ? `
      <div class="card empty-state"><div class="emoji">📅</div><p>${esc(t('noResults'))}</p></div>
    ` : `
      <div class="stack">
        ${appts.map((a) => {
          const vet = getVet(a.doctorUid);
          const ani = animals.find((x) => x.id === a.animalId);
          const stClass = a.status === 'Done' ? 'chip-ok' : a.status === 'Seen' ? 'chip-info' : a.status === 'Cancelled' ? 'chip-danger' : 'chip-warn';
          return `
            <div class="card">
              <div class="row-between">
                <div>
                  <h3 class="card-title" style="margin:0;">${esc(vet?.name || 'Doctor')} — ${esc(ani?.name || '')}</h3>
                  <div class="help-text">${esc(a.serviceName || 'Consultation')} ${a.servicePrice ? `(${esc(formatINR(a.servicePrice))})` : ''} • ${esc(a.slot)}</div>
                </div>
                <span class="chip ${stClass}">${esc(t(`status${a.status}`) || a.status)}</span>
              </div>

              ${a.visit ? `
                <div style="margin-top:10px;padding:10px;background:var(--surface-2);border-radius:12px;">
                  <div><strong>${esc(t('complaint'))}:</strong> ${esc(a.visit.complaint || '—')}</div>
                  <div class="help-text" style="margin-top:4px;"><strong>${esc(t('notes'))}:</strong> ${esc(a.visit.notes || '—')}</div>
                  ${(a.visit.rx?.length) ? `
                    <div style="margin-top:8px;">
                      <strong>${esc(t('prescription'))}:</strong>
                      <ul style="margin:4px 0 0;padding-left:18px;font-size:0.86rem;">
                        ${a.visit.rx.map((r) => `<li>${esc(r.name)} × ${esc(r.qty)} — ${esc(r.instr || '')}</li>`).join('')}
                      </ul>
                    </div>
                  ` : ''}
                </div>
              ` : ''}

              <div class="row" style="margin-top:10px;">
                ${a.status === 'Pending' ? `
                  <button type="button" class="btn btn-sm" data-resched="${esc(a.id)}">${esc(t('reschedule'))}</button>
                  <button type="button" class="btn btn-danger btn-sm" data-cancel-appt="${esc(a.id)}">${esc(t('cancelAppt'))}</button>
                ` : ''}
                ${a.visit?.rx?.length ? `
                  <button type="button" class="btn btn-primary btn-sm" data-buy-rx="${esc(a.id)}">💊 ${esc(t('whereToBuy'))}</button>
                  <button type="button" class="btn btn-sm" data-print-rx="${esc(a.id)}">🖨️ ${esc(t('printRx'))}</button>
                ` : ''}
                ${a.status === 'Done' && !a.rating ? `
                  <button type="button" class="btn btn-gold btn-sm" data-rate-appt="${esc(a.id)}">★ ${esc(t('rateVisit'))}</button>
                ` : a.rating ? `<span class="chip chip-gold">★ ${esc(a.rating.stars)}/5</span>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function bindApptsTab(root, onRerender) {
  root.querySelectorAll('[data-cancel-appt]').forEach((b) => {
    b.addEventListener('click', async () => {
      await updateAppointmentClient(b.getAttribute('data-cancel-appt'), { status: 'Cancelled' });
      showToast(t('statusCancelled'));
      onRerender();
    });
  });

  root.querySelectorAll('[data-resched]').forEach((b) => {
    b.addEventListener('click', () => {
      const a = getAppts().find((x) => x.id === b.getAttribute('data-resched'));
      const vet = a ? getVet(a.doctorUid) : null;
      if (!a || !vet) return;
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-box">
          <div class="modal-header"><h3 class="modal-title">${esc(t('reschedule'))}</h3><button type="button" class="icon-btn compact" id="rs-x">✕</button></div>
          <select id="rs-slot" class="select" style="margin-bottom:12px;">
            ${(vet.slots || ['Tomorrow 10:00 AM', 'Tomorrow 4:00 PM']).map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-primary btn-block" id="rs-save">${esc(t('save'))}</button>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('#rs-x').addEventListener('click', () => modal.remove());
      modal.querySelector('#rs-save').addEventListener('click', async () => {
        await updateAppointmentClient(a.id, { status: 'Pending', slot: modal.querySelector('#rs-slot').value });
        modal.remove();
        showToast(t('save'));
        onRerender();
      });
    });
  });

  root.querySelectorAll('[data-buy-rx]').forEach((b) => {
    b.addEventListener('click', () => {
      activeOrderApptId = b.getAttribute('data-buy-rx');
      activeTab = 'orders';
      onRerender();
    });
  });

  root.querySelectorAll('[data-print-rx]').forEach((b) => {
    b.addEventListener('click', () => {
      const a = getAppts().find((x) => x.id === b.getAttribute('data-print-rx'));
      if (!a) return;
      const ani = getMyAnimals().find((x) => x.id === a.animalId);
      openPrintModal(buildPrescriptionHTML(a, getVet(a.doctorUid), ani));
    });
  });

  root.querySelectorAll('[data-rate-appt]').forEach((b) => {
    b.addEventListener('click', () => {
      const apptId = b.getAttribute('data-rate-appt');
      openRatingModal(apptId, onRerender);
    });
  });
}

function openRatingModal(apptId, onRerender) {
  let stars = 5;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header"><h3 class="modal-title">${esc(t('rateVisit'))}</h3><button type="button" class="icon-btn compact" id="rt-x">✕</button></div>
      <div class="row" style="justify-content:center;margin:10px 0;" id="rt-stars">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn on" data-star="${n}">★</button>`).join('')}
      </div>
      <div class="field">
        <label for="rt-comment">${esc(t('notes'))}</label>
        <textarea id="rt-comment" class="textarea" maxlength="300"></textarea>
      </div>
      <button type="button" class="btn btn-gold btn-block" id="rt-save">${esc(t('save'))}</button>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#rt-x').addEventListener('click', () => modal.remove());
  const starBtns = modal.querySelectorAll('[data-star]');
  starBtns.forEach((sb) => {
    sb.addEventListener('click', () => {
      stars = Number(sb.getAttribute('data-star'));
      starBtns.forEach((el) => el.classList.toggle('on', Number(el.getAttribute('data-star')) <= stars));
    });
  });
  modal.querySelector('#rt-save').addEventListener('click', async () => {
    await updateAppointmentClient(apptId, { status: 'Done', rating: { stars, comment: modal.querySelector('#rt-comment').value } });
    modal.remove();
    showToast(t('ratingSaved'));
    onRerender();
  });
}

// ==================== SHOPS & COMPARE ORDERS ====================
function renderOrdersTab() {
  const rxAppts = getAppts().filter((a) => a.visit?.rx?.length);
  const selectedAppt = rxAppts.find((a) => a.id === activeOrderApptId) || rxAppts[0] || null;
  if (selectedAppt) activeOrderApptId = selectedAppt.id;

  let shops = getShops().map((s) => ({
    ...s,
    distanceKm: userLoc ? haversineKm(userLoc.lat, userLoc.lng, s.lat, s.lng) : null
  }));
  if (shopMedQuery.trim()) {
    const q = shopMedQuery.trim().toLowerCase();
    shops = shops.filter((s) => (s.stock || []).some((m) => m.qty > 0 && m.name.toLowerCase().includes(q)));
  }
  shops.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999));

  const orders = getOrders();
  const ordersForAppt = selectedAppt ? orders.filter((o) => o.apptId === selectedAppt.id) : orders;

  // Compute lowest quoted total
  const totals = ordersForAppt.map((o) => {
    if (!o.reply?.length) return null;
    let sum = 0;
    let availCount = 0;
    for (const r of o.reply) {
      if (!r.available) continue;
      const req = (o.items || []).find((i) => i.name === r.name);
      sum += (Number(r.price) || 0) * (Number(req?.qty) || 1);
      availCount++;
    }
    return { id: o.id, sum, availCount, totalItems: (o.items || []).length };
  }).filter((x) => x && x.availCount > 0);
  const lowestSum = totals.length ? Math.min(...totals.map((x) => x.sum)) : null;

  return `
    <div class="page-title-row">
      <div>
        <h1 class="page-title">${esc(t('nearbyShops'))}</h1>
        <p class="section-sub">${esc(t('straightLineNote'))}</p>
      </div>
      <button type="button" class="btn btn-gold btn-sm" id="btn-shop-loc">📍 ${esc(t('useLocation'))}</button>
    </div>

    ${selectedAppt ? `
      <div class="card">
        <div class="field" style="margin-bottom:8px;">
          <label for="ord-appt-sel">${esc(t('prescription'))}</label>
          <select id="ord-appt-sel" class="select">
            ${rxAppts.map((a) => `<option value="${esc(a.id)}" ${a.id === selectedAppt.id ? 'selected' : ''}>${esc(a.slot)} — ${esc(getVet(a.doctorUid)?.name || 'Vet')} (${a.visit.rx.length} items)</option>`).join('')}
          </select>
        </div>
        <div class="help-text">${selectedAppt.visit.rx.map((i) => `${esc(i.name)} × ${esc(i.qty)}`).join(' • ')}</div>
        <div class="field" style="margin-top:10px;">
          <input id="shop-med-filter" class="input" placeholder="${esc(t('filterByMedicine'))}" value="${esc(shopMedQuery)}" />
        </div>
        <div class="stack" id="shop-checklist">
          ${shops.map((s) => `
            <label class="check-row" style="border:1px solid var(--border);border-radius:12px;padding:8px 10px;">
              <input type="checkbox" class="shop-cb" value="${esc(s.uid)}" />
              <div style="flex:1;">
                <strong>${esc(s.shopName)}</strong>
                <div class="help-text">${esc(s.address || '')}${s.distanceKm !== null ? ` • ${s.distanceKm.toFixed(1)} km` : ''}</div>
              </div>
              <a class="btn btn-sm" href="${esc(phoneHref(s.phone))}" onclick="event.stopPropagation();">${esc(t('call'))}</a>
            </label>
          `).join('') || `<p class="help-text">${esc(t('noResults'))}</p>`}
        </div>
        <button type="button" class="btn btn-primary btn-block" style="margin-top:10px;" id="btn-send-shops">${esc(t('sendToSelected'))}</button>
      </div>
    ` : `<div class="info-banner">${esc(t('noPrescription'))}</div>`}

    <h2 style="font-size:1.05rem;margin:16px 0 8px;">${esc(t('compareReplies'))}</h2>
    ${ordersForAppt.length === 0 ? `
      <div class="card empty-state"><p>${esc(t('noResults'))}</p></div>
    ` : `
      <div class="stack">
        ${ordersForAppt.map((o) => {
          const shop = getShop(o.shopUid);
          const stat = totals.find((x) => x.id === o.id);
          const isLowest = lowestSum !== null && stat && stat.sum === lowestSum;
          const partial = stat && stat.availCount > 0 && stat.availCount < stat.totalItems;
          const tlIdx = o.status === 'done' ? 3 : o.status === 'ready' ? 2 : o.status === 'quoted' ? 1 : 0;
          return `
            <div class="card">
              <div class="row-between">
                <div>
                  <h3 class="card-title" style="margin:0;">${esc(shop?.shopName || 'Shop')}</h3>
                  <div class="help-text">${esc(shop?.address || '')}</div>
                </div>
                <div class="row">
                  ${isLowest ? `<span class="chip chip-ok">★ ${esc(t('lowestPrice'))}</span>` : ''}
                  ${partial ? `<span class="chip chip-warn">${esc(t('partiallyAvailable'))}</span>` : ''}
                </div>
              </div>

              <div class="timeline">
                ${[t('tlSent'), t('tlQuoted'), t('tlReady'), t('tlDone')].map((lbl, i) => `
                  <div class="tl-step ${i < tlIdx ? 'done' : i === tlIdx ? 'active' : ''}">${esc(lbl)}</div>
                `).join('')}
              </div>

              ${o.reply?.length ? `
                <div class="table-wrap">
                  <table>
                    <thead><tr><th>${esc(t('medName'))}</th><th>Status</th><th>${esc(t('pricePerUnit'))}</th><th>${esc(t('shopReplyNote'))}</th></tr></thead>
                    <tbody>
                      ${o.reply.map((r) => `
                        <tr>
                          <td>${esc(r.name)}</td>
                          <td><span class="chip ${r.available ? 'chip-ok' : 'chip-danger'}">${esc(r.available ? t('available') : t('notAvailable'))}</span></td>
                          <td>${r.available ? esc(formatINR(r.price)) : '—'}</td>
                          <td>${esc(r.note || '—')}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
                <div class="row-between" style="margin-top:10px;">
                  <strong>${esc(t('totalEstimate'))}: ${esc(formatINR(stat?.sum || 0))}</strong>
                  <div class="row">
                    <a class="btn btn-sm" href="${esc(phoneHref(shop?.phone))}">${esc(t('callShop'))}</a>
                    ${o.status === 'quoted' && !o.confirmed ? `<button type="button" class="btn btn-primary btn-sm" data-confirm-ord="${esc(o.id)}">${esc(t('confirmOrder'))}</button>` : ''}
                    ${o.confirmed ? `<span class="chip chip-ok">✓ ${esc(t('confirm'))}</span>` : ''}
                  </div>
                </div>
              ` : `<p class="help-text">${esc(t('waitingReply'))}</p>`}
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function bindOrdersTab(root, onRerender) {
  root.querySelector('#btn-shop-loc')?.addEventListener('click', () => {
    if (!navigator.geolocation) return showToast(t('locationDenied'), true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude }; showToast(t('locationSaved')); onRerender(); },
      () => showToast(t('locationDenied'), true)
    );
  });

  root.querySelector('#ord-appt-sel')?.addEventListener('change', (e) => {
    activeOrderApptId = e.target.value;
    onRerender();
  });

  root.querySelector('#shop-med-filter')?.addEventListener('change', (e) => {
    shopMedQuery = e.target.value;
    onRerender();
  });

  root.querySelector('#btn-send-shops')?.addEventListener('click', async () => {
    const checked = [...root.querySelectorAll('.shop-cb:checked')].map((el) => el.value);
    if (checked.length === 0) return showToast(t('selectAtLeastOneShop'), true);
    const appt = getAppts().find((a) => a.id === activeOrderApptId);
    if (!appt) return;
    const res = await sendPrescriptionOrders(appt, checked);
    if (res.sent > 0) showToast(t('orderSent'));
    if (res.skipped > 0) showToast(t('duplicateOrderBlocked'), true);
    onRerender();
  });

  root.querySelectorAll('[data-confirm-ord]').forEach((b) => {
    b.addEventListener('click', async () => {
      await confirmOrderByClient(b.getAttribute('data-confirm-ord'));
      showToast(t('orderConfirmed'));
      onRerender();
    });
  });
}

// ==================== MORE: NOTICES, PHOTO CHECK, CARE TIPS ====================
function renderMoreTab() {
  return `
    <div class="subtabs">
      <button type="button" class="subtab ${moreSubTab === 'notices' ? 'active' : ''}" data-more-sub="notices">📢 ${esc(t('noticesTitle'))}</button>
      <button type="button" class="subtab ${moreSubTab === 'photo' ? 'active' : ''}" data-more-sub="photo">📷 ${esc(t('photoCheckTitle'))}</button>
      <button type="button" class="subtab ${moreSubTab === 'tips' ? 'active' : ''}" data-more-sub="tips">💡 ${esc(t('careTipsTitle'))}</button>
    </div>
    ${moreSubTab === 'notices' ? renderNoticesSub() : moreSubTab === 'photo' ? renderPhotoSub() : renderTipsSub()}
  `;
}

function renderNoticesSub() {
  let list = getNotices().filter((n) => isNoticeActive(n));
  const areas = [...new Set(list.map((n) => n.area).filter(Boolean))];
  if (noticeFilters.species !== 'All') list = list.filter((n) => n.species === 'All' || n.species === noticeFilters.species);
  if (noticeFilters.area !== 'All') list = list.filter((n) => n.area === 'All' || n.area === noticeFilters.area);

  return `
    <div class="card" style="padding:12px;">
      <div class="grid-2">
        <select id="nf-species" class="select">
          <option value="All">${esc(t('allSpecies'))}</option>
          ${SPECIES_LIST.map((sp) => `<option value="${sp}" ${noticeFilters.species === sp ? 'selected' : ''}>${esc(speciesLabel(sp))}</option>`).join('')}
        </select>
        <select id="nf-area" class="select">
          <option value="All">${esc(t('allAreas'))}</option>
          ${areas.map((ar) => `<option value="${esc(ar)}" ${noticeFilters.area === ar ? 'selected' : ''}>${esc(ar)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="stack">
      ${list.map((n) => `
        <div class="card">
          <div class="row-between">
            <h3 class="card-title" style="margin:0;">${esc(n.title)}</h3>
            <div class="row">
              ${isNoticeNew(n) ? `<span class="chip chip-gold">${esc(t('newBadge'))}</span>` : ''}
              <span class="chip chip-primary">${esc(n.species === 'All' ? t('allSpecies') : speciesLabel(n.species))}</span>
            </div>
          </div>
          <div class="help-text">${esc(n.area)} • ${esc(n.start)} → ${esc(n.end)}</div>
          <p style="margin:8px 0;font-size:0.9rem;">${esc(n.body)}</p>
          <div class="help-text">${esc(t('sourceLabel'))}: ${esc(n.source || '—')} • ${esc(t('contactLabel'))}: ${esc(n.contact || '—')}</div>
          <div style="margin-top:10px;">
            <a class="btn btn-sm" href="${esc(whatsappHref('', `${n.title}\n${n.body}\n(${n.area}, ${n.start} - ${n.end})`))}" target="_blank" rel="noopener noreferrer">💬 ${esc(t('shareWhatsApp'))}</a>
          </div>
        </div>
      `).join('') || `<div class="card empty-state"><p>${esc(t('noResults'))}</p></div>`}
    </div>
  `;
}

function renderPhotoSub() {
  const bn = getLang() === 'bn';
  return `
    <div class="card">
      <div class="warn-banner">${esc(t('photoCheckNote'))}</div>
      <div class="field">
        <label for="pc-file">${esc(t('uploadPhoto'))}</label>
        <input id="pc-file" type="file" accept="image/*" capture="environment" class="input" />
        <img id="pc-preview" class="hidden" style="margin-top:8px;max-height:200px;border-radius:12px;" alt="Uploaded preview" />
      </div>
      <div class="field">
        <label for="pc-sign">${esc(t('photoSymptomQ'))}</label>
        <select id="pc-sign" class="select">
          <option value="skin">${esc(bn ? 'ত্বকের সমস্যা / ক্ষত' : 'Skin rash / wound')}</option>
          <option value="limp">${esc(bn ? 'খোঁড়ানো / পায়ে ব্যথা' : 'Limping / leg pain')}</option>
          <option value="eye">${esc(bn ? 'চোখ লাল বা জল পড়া' : 'Eye redness / discharge')}</option>
          <option value="fever">${esc(bn ? 'দুর্বলতা / জ্বরের ভাব' : 'Weakness / seems feverish')}</option>
          <option value="other">${esc(bn ? 'অন্যান্য' : 'Other')}</option>
        </select>
      </div>
      <div class="field">
        <label for="pc-eat">${esc(t('photoEatingQ'))}</label>
        <select id="pc-eat" class="select">
          <option value="yes">${esc(bn ? 'হ্যাঁ' : 'Yes')}</option>
          <option value="no">${esc(bn ? 'না / খুব কম' : 'No / very little')}</option>
        </select>
      </div>
      <div class="field">
        <label for="pc-urgent">${esc(t('photoBreathingQ'))}</label>
        <select id="pc-urgent" class="select">
          <option value="no">${esc(bn ? 'না' : 'No')}</option>
          <option value="yes">${esc(bn ? 'হ্যাঁ' : 'Yes')}</option>
        </select>
      </div>
      <button type="button" class="btn btn-primary btn-block" id="pc-run">${esc(t('getGuidance'))}</button>
      <div id="pc-result" style="margin-top:12px;"></div>
    </div>
  `;
}

function renderTipsSub() {
  const bn = getLang() === 'bn';
  const tips = [
    { sp: 'Cow', en: 'Keep clean water available, ensure dry shed flooring, and follow annual FMD & HS-BQ vaccination drives.', bn: 'সবসময় পরিষ্কার জল দিন, গোয়ালঘর শুকনো রাখুন এবং বার্ষিক খুরারোগ ও গলাফুলা টিকা নিশ্চিত করুন।' },
    { sp: 'Goat', en: 'Protect goats from rain and dampness; plan PPR and regular deworming with your vet.', bn: 'বৃষ্টি ও স্যাঁতসেঁতে পরিবেশ থেকে ছাগলকে বাঁচান; পিপিআর টিকা ও নিয়মিত কৃমিনাশক দিন।' },
    { sp: 'Dog', en: 'Keep Anti-Rabies and DHPPi boosters updated and avoid cooked chicken bones.', bn: 'অ্যান্টি-র‍্যাবিস ও মিশ্র টিকা সময়মতো দিন এবং রান্না করা মুরগির হাড় খাওয়াবেন না।' },
    { sp: 'Cat', en: 'Provide fresh water daily, keep litter clean, and maintain annual rabies/FVRCP checks.', bn: 'প্রতিদিন পরিষ্কার জল দিন, লিটার পরিষ্কার রাখুন এবং বার্ষিক টিকার খোঁজ রাখুন।' },
    { sp: 'Poultry', en: 'Keep bedding dry, separate new birds for a week, and review Ranikhet schedules.', bn: 'লিটার শুকনো রাখুন, নতুন পাখি আলাদা রাখুন এবং রানীক্ষেত টিকার সময়সূচি মেনে চলুন।' }
  ];
  return `
    <div class="disclaimer">${esc(t('generalDisclaimer'))}</div>
    <div class="grid-2">
      ${tips.map((tp) => `
        <div class="card">
          <h3 class="card-title">${esc(speciesLabel(tp.sp))}</h3>
          <p style="margin:0;font-size:0.9rem;color:var(--text-muted);">${esc(bn ? tp.bn : tp.en)}</p>
        </div>
      `).join('')}
    </div>
  `;
}

function bindMoreTab(root, onRerender) {
  root.querySelectorAll('[data-more-sub]').forEach((b) => {
    b.addEventListener('click', () => {
      moreSubTab = b.getAttribute('data-more-sub');
      onRerender();
    });
  });

  root.querySelector('#nf-species')?.addEventListener('change', (e) => { noticeFilters.species = e.target.value; onRerender(); });
  root.querySelector('#nf-area')?.addEventListener('change', (e) => { noticeFilters.area = e.target.value; onRerender(); });

  root.querySelector('#pc-file')?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await compressImageFile(f, 420, 0.7);
      const prev = root.querySelector('#pc-preview');
      prev.src = dataUrl;
      prev.classList.remove('hidden');
    } catch { /* ignore */ }
  });

  root.querySelector('#pc-run')?.addEventListener('click', () => {
    const res = evaluatePhotoCheck({
      sign: root.querySelector('#pc-sign').value,
      eating: root.querySelector('#pc-eat').value,
      urgentSigns: root.querySelector('#pc-urgent').value
    });
    const out = root.querySelector('#pc-result');
    const cls = res.level === 'danger' ? 'chip-danger' : res.level === 'warn' ? 'chip-warn' : 'chip-info';
    out.innerHTML = `
      <div class="card" style="background:var(--surface-2);margin:0;">
        <span class="chip ${cls}">${esc(res.disclaimer)}</span>
        <h4 style="margin:8px 0 6px;">${esc(res.headline)}</h4>
        <ul style="margin:0;padding-left:18px;font-size:0.9rem;">
          ${res.points.map((p) => `<li>${esc(p)}</li>`).join('')}
        </ul>
      </div>
    `;
  });
}

function openPrintModal(htmlContent) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box" style="max-width:740px;">
      <div class="modal-header no-print">
        <h3 class="modal-title">${esc(t('printRecord'))}</h3>
        <div class="row">
          <button type="button" class="btn btn-primary btn-sm" id="pr-now">🖨️ Print / PDF</button>
          <button type="button" class="icon-btn compact" id="pr-x">✕</button>
        </div>
      </div>
      ${htmlContent}
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#pr-x').addEventListener('click', () => modal.remove());
  modal.querySelector('#pr-now').addEventListener('click', () => window.print());
}

/**
 * Lifeline VET — Doctor Dashboard
 * Profile & Consultation Services editor, clinic geolocation, preview of the
 * consultation profile card, appointments, visit notes, Rx templates, and print Rx.
 */

import { openDoctorConsultationModal } from './doctor-profile-ui.js';
import { speciesLabel, t } from './i18n.js';
import { buildPrescriptionHTML } from './print-view.js';
import {
  getAppts,
  getCurrentUser,
  getVet,
  saveVetProfile,
  updateAppointmentByDoctor
} from './store.js';
import {
  SPECIES_LIST,
  cleanMedicineName,
  compressImageFile,
  esc,
  formatINR,
  formatServicesText,
  parseServicesText,
  showToast
} from './utils.js';

let docTab = 'dashboard'; // dashboard | profile

export function renderDoctorNav() {
  return `
    <button type="button" class="nav-item ${docTab === 'dashboard' ? 'active' : ''}" data-doc-nav="dashboard">
      <span class="nav-icon">📋</span><span>${esc(t('navDocHome'))}</span>
    </button>
    <button type="button" class="nav-item ${docTab === 'profile' ? 'active' : ''}" data-doc-nav="profile">
      <span class="nav-icon">🩺</span><span>${esc(t('navDocProfile'))}</span>
    </button>
  `;
}

export function bindDoctorNav(container, onRerender) {
  container.querySelectorAll('[data-doc-nav]').forEach((b) => {
    b.addEventListener('click', () => {
      docTab = b.getAttribute('data-doc-nav');
      onRerender();
    });
  });
}

export function renderDoctorMain() {
  const user = getCurrentUser();
  const unverifiedBanner = !user?.verified ? `
    <div class="warn-banner">
      <strong>${esc(t('waitingVerification'))}:</strong> ${esc(t('waitingVerificationMsg'))}
    </div>
  ` : '';

  if (docTab === 'profile') return unverifiedBanner + renderDocProfile(user);
  return unverifiedBanner + renderDocAppts(user);
}

function renderDocAppts(user) {
  const appts = getAppts();
  return `
    <div class="page-title-row">
      <h1 class="page-title">${esc(t('navDocHome'))}</h1>
      ${user?.verified ? `<button type="button" class="btn btn-gold btn-sm" id="doc-preview-card">👁️ ${esc(t('viewProfileBook'))}</button>` : ''}
    </div>

    ${appts.length === 0 ? `
      <div class="card empty-state"><div class="emoji">📅</div><p>${esc(t('noResults'))}</p></div>
    ` : `
      <div class="stack">
        ${appts.map((a) => {
          const stCls = a.status === 'Done' ? 'chip-ok' : a.status === 'Seen' ? 'chip-info' : a.status === 'Cancelled' ? 'chip-danger' : 'chip-warn';
          return `
            <div class="card">
              <div class="row-between">
                <div>
                  <h3 class="card-title" style="margin:0;">${esc(a.serviceName || 'Consultation')} — ${esc(a.slot)}</h3>
                  <div class="help-text">${esc(a.servicePrice ? formatINR(a.servicePrice) : '')} • Animal ID: ${esc(a.animalId)}</div>
                </div>
                <span class="chip ${stCls}">${esc(t(`status${a.status}`) || a.status)}</span>
              </div>
              ${a.visit ? `
                <div style="margin-top:8px;padding:8px 10px;background:var(--surface-2);border-radius:10px;font-size:0.86rem;">
                  <strong>${esc(t('complaint'))}:</strong> ${esc(a.visit.complaint || '')}<br/>
                  <strong>${esc(t('prescription'))}:</strong> ${(a.visit.rx || []).map((r) => `${esc(r.name)} × ${esc(r.qty)}`).join(', ') || '—'}
                </div>
              ` : ''}
              <div class="row" style="margin-top:10px;">
                ${user?.verified && a.status === 'Pending' ? `<button type="button" class="btn btn-sm" data-doc-seen="${esc(a.id)}">${esc(t('acceptMarkSeen'))}</button>` : ''}
                ${user?.verified && a.status !== 'Cancelled' ? `<button type="button" class="btn btn-primary btn-sm" data-doc-write="${esc(a.id)}">${esc(t('completeWriteVisit'))}</button>` : ''}
                ${a.visit?.rx?.length ? `<button type="button" class="btn btn-sm" data-doc-print="${esc(a.id)}">🖨️ ${esc(t('printRx'))}</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function renderDocProfile(user) {
  const vet = getVet(user.uid) || {
    name: user.name || '',
    subtitle: 'Solo vet',
    clinicName: '',
    city: 'Agartala',
    phone: user.phone || '',
    fee: 500,
    availableNow: false,
    species: ['Dog', 'Cat', 'Cow'],
    slots: ['Today 4:00 PM', 'Tomorrow 10:00 AM'],
    services: [
      { name: 'Online consultation', price: 500, note: '' },
      { name: 'Home visit', price: 800, note: '' },
      { name: 'Vaccination at home', price: 600, note: '' }
    ],
    about: '',
    regNo: '',
    lat: null,
    lng: null,
    photoUrl: '',
    templates: []
  };

  return `
    <div class="page-title-row">
      <h1 class="page-title">${esc(t('docProfileTitle'))}</h1>
      ${user?.verified ? `<button type="button" class="btn btn-gold btn-sm" id="doc-preview-card">👁️ ${esc(t('viewProfileBook'))}</button>` : ''}
    </div>

    <div class="card">
      <form id="doc-prof-form">
        <div class="grid-2">
          <div class="field">
            <label for="dp-name">${esc(t('fullName'))}</label>
            <input id="dp-name" class="input" required value="${esc(vet.name)}" />
          </div>
          <div class="field">
            <label for="dp-sub">${esc(t('practiceSubtitle'))}</label>
            <input id="dp-sub" class="input" value="${esc(vet.subtitle || 'Solo vet')}" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="dp-clinic">${esc(t('clinicName'))}</label>
            <input id="dp-clinic" class="input" value="${esc(vet.clinicName || '')}" />
          </div>
          <div class="field">
            <label for="dp-city">${esc(t('city'))}</label>
            <input id="dp-city" class="input" value="${esc(vet.city || '')}" />
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="dp-phone">${esc(t('phone'))}</label>
            <input id="dp-phone" class="input" value="${esc(vet.phone || '')}" />
          </div>
          <div class="field">
            <label for="dp-fee">${esc(t('fee'))}</label>
            <input id="dp-fee" type="number" min="0" class="input" value="${esc(vet.fee || 0)}" />
          </div>
        </div>
        <div class="field">
          <label for="dp-reg">${esc(t('regNoLabel'))}</label>
          <input id="dp-reg" class="input" placeholder="e.g. 657 (T.V.C.)" value="${esc(vet.regNo || '')}" />
        </div>
        <div class="field">
          <label for="dp-about">${esc(t('bioAbout'))}</label>
          <textarea id="dp-about" class="textarea" maxlength="1000">${esc(vet.about || '')}</textarea>
        </div>
        <div class="field">
          <label for="dp-services">${esc(t('servicesLabel'))}</label>
          <textarea id="dp-services" class="textarea" style="min-height:96px;">${esc(formatServicesText(vet.services || []))}</textarea>
        </div>
        <div class="field">
          <label for="dp-slots">${esc(t('slotsLabel'))}</label>
          <input id="dp-slots" class="input" value="${esc((vet.slots || []).join(', '))}" />
        </div>
        <div class="field">
          <label for="dp-photo">${esc(t('photoUpload'))}</label>
          <input id="dp-photo" type="file" accept="image/*" class="input" />
        </div>
        <div class="field">
          <label>${esc(t('species'))}</label>
          <div class="row">
            ${SPECIES_LIST.map((sp) => `
              <label class="check-row" style="min-height:36px;">
                <input type="checkbox" class="dp-sp" value="${sp}" ${(vet.species || []).includes(sp) ? 'checked' : ''} />
                <span>${esc(speciesLabel(sp))}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <label class="check-row" style="margin:6px 0 12px;">
          <input type="checkbox" id="dp-avail" ${vet.availableNow ? 'checked' : ''} />
          <strong>${esc(t('availableNow'))}</strong>
        </label>

        <div class="row" style="margin-bottom:12px;">
          <button type="button" class="btn btn-gold-outline btn-sm" id="dp-set-loc">📍 ${esc(t('setClinicLocation'))}</button>
          <span class="help-text" id="dp-loc-txt">${vet.lat != null ? `${vet.lat.toFixed(4)}, ${vet.lng.toFixed(4)}` : esc(t('noLocationListed'))}</span>
        </div>

        <button type="submit" class="btn btn-primary btn-block" ${!user?.verified ? 'disabled' : ''}>${esc(t('save'))}</button>
      </form>
    </div>
  `;
}

export function bindDoctorMain(root, onRerender) {
  const user = getCurrentUser();
  root.querySelector('#doc-preview-card')?.addEventListener('click', () => {
    openDoctorConsultationModal(user.uid, null, null);
  });

  if (docTab === 'dashboard') {
    root.querySelectorAll('[data-doc-seen]').forEach((b) => {
      b.addEventListener('click', async () => {
        await updateAppointmentByDoctor(b.getAttribute('data-doc-seen'), { status: 'Seen' });
        showToast(t('statusSeen'));
        onRerender();
      });
    });

    root.querySelectorAll('[data-doc-write]').forEach((b) => {
      b.addEventListener('click', () => {
        const appt = getAppts().find((x) => x.id === b.getAttribute('data-doc-write'));
        if (appt) openWriteVisitModal(appt, getVet(user.uid), onRerender);
      });
    });

    root.querySelectorAll('[data-doc-print]').forEach((b) => {
      b.addEventListener('click', () => {
        const appt = getAppts().find((x) => x.id === b.getAttribute('data-doc-print'));
        if (!appt) return;
        const modal = document.createElement('div');
        modal.className = 'modal-backdrop';
        modal.innerHTML = `
          <div class="modal-box" style="max-width:740px;">
            <div class="modal-header no-print">
              <h3 class="modal-title">${esc(t('printRx'))}</h3>
              <div class="row">
                <button type="button" class="btn btn-primary btn-sm" id="dp-pr-btn">🖨️ Print</button>
                <button type="button" class="icon-btn compact" id="dp-pr-x">✕</button>
              </div>
            </div>
            ${buildPrescriptionHTML(appt, getVet(user.uid), { name: appt.animalId, species: 'Other' })}
          </div>
        `;
        document.body.appendChild(modal);
        modal.querySelector('#dp-pr-x').addEventListener('click', () => modal.remove());
        modal.querySelector('#dp-pr-btn').addEventListener('click', () => window.print());
      });
    });
    return;
  }

  // Profile tab bindings
  const vet = getVet(user.uid) || {};
  let pendingLat = vet.lat ?? null;
  let pendingLng = vet.lng ?? null;
  let pendingPhoto = vet.photoUrl || '';

  root.querySelector('#dp-photo')?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      pendingPhoto = await compressImageFile(f, 480, 0.78);
      showToast(t('save'));
    } catch { /* ignore */ }
  });

  root.querySelector('#dp-set-loc')?.addEventListener('click', () => {
    if (!navigator.geolocation) return showToast(t('locationDenied'), true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pendingLat = pos.coords.latitude;
        pendingLng = pos.coords.longitude;
        root.querySelector('#dp-loc-txt').textContent = `${pendingLat.toFixed(4)}, ${pendingLng.toFixed(4)}`;
        showToast(t('locationSaved'));
      },
      () => showToast(t('locationDenied'), true)
    );
  });

  root.querySelector('#doc-prof-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const species = [...root.querySelectorAll('.dp-sp:checked')].map((el) => el.value);
      const slots = root.querySelector('#dp-slots').value.split(',').map((s) => s.trim()).filter(Boolean);
      const services = parseServicesText(root.querySelector('#dp-services').value);
      await saveVetProfile({
        name: root.querySelector('#dp-name').value,
        subtitle: root.querySelector('#dp-sub').value,
        clinicName: root.querySelector('#dp-clinic').value,
        city: root.querySelector('#dp-city').value,
        phone: root.querySelector('#dp-phone').value,
        fee: Number(root.querySelector('#dp-fee').value) || 0,
        regNo: root.querySelector('#dp-reg').value,
        about: root.querySelector('#dp-about').value,
        services,
        slots,
        species,
        availableNow: root.querySelector('#dp-avail').checked,
        lat: pendingLat,
        lng: pendingLng,
        photoUrl: pendingPhoto,
        templates: vet.templates || []
      });
      showToast(t('save'));
      onRerender();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function openWriteVisitModal(appt, vet, onRerender) {
  let rows = appt.visit?.rx?.length ? appt.visit.rx.map((x) => ({ ...x })) : [{ name: '', qty: 1, instr: '' }];
  const templates = vet?.templates || [];

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  const renderModal = () => {
    modal.innerHTML = `
      <div class="modal-box" style="max-width:600px;">
        <div class="modal-header">
          <h3 class="modal-title">${esc(t('completeWriteVisit'))}</h3>
          <button type="button" class="icon-btn compact" id="wv-x">✕</button>
        </div>

        ${templates.length ? `
          <div class="row" style="margin-bottom:10px;">
            <select id="wv-tpl" class="select" style="flex:1;">
              ${templates.map((tp, i) => `<option value="${i}">${esc(tp.title)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-sm" id="wv-apply-tpl">${esc(t('applyTemplate'))}</button>
          </div>
        ` : ''}

        <div class="field">
          <label for="wv-comp">${esc(t('complaint'))}</label>
          <input id="wv-comp" class="input" value="${esc(appt.visit?.complaint || '')}" />
        </div>
        <div class="field">
          <label for="wv-notes">${esc(t('notes'))}</label>
          <textarea id="wv-notes" class="textarea">${esc(appt.visit?.notes || '')}</textarea>
        </div>

        <h4 style="margin:8px 0 6px;">${esc(t('prescription'))}</h4>
        <div class="stack" id="wv-rows">
          ${rows.map((r, i) => `
            <div class="card" style="padding:8px;margin:0;background:var(--surface-2);">
              <div class="row">
                <input class="input wv-name" style="flex:2;" placeholder="${esc(t('medName'))}" value="${esc(r.name)}" data-i="${i}" />
                <input class="input wv-qty" type="number" min="1" style="flex:0 0 74px;" value="${esc(r.qty)}" data-i="${i}" />
                <button type="button" class="btn btn-danger btn-sm" data-rm="${i}">✕</button>
              </div>
              <input class="input wv-instr" style="margin-top:6px;" placeholder="${esc(t('medInstr'))}" value="${esc(r.instr || '')}" data-i="${i}" />
            </div>
          `).join('')}
        </div>
        <div class="row" style="margin:10px 0;">
          <button type="button" class="btn btn-sm" id="wv-add">+ ${esc(t('addMedicineRow'))}</button>
          <button type="button" class="btn btn-sm" id="wv-save-tpl">💾 ${esc(t('saveAsTemplate'))}</button>
        </div>
        <button type="button" class="btn btn-primary btn-block" id="wv-save">${esc(t('saveCompleteVisit'))}</button>
      </div>
    `;

    const syncRows = () => {
      modal.querySelectorAll('.wv-name').forEach((el) => { rows[el.dataset.i].name = el.value; });
      modal.querySelectorAll('.wv-qty').forEach((el) => { rows[el.dataset.i].qty = Number(el.value) || 1; });
      modal.querySelectorAll('.wv-instr').forEach((el) => { rows[el.dataset.i].instr = el.value; });
    };

    modal.querySelector('#wv-x').addEventListener('click', () => modal.remove());
    modal.querySelector('#wv-apply-tpl')?.addEventListener('click', () => {
      const idx = Number(modal.querySelector('#wv-tpl').value);
      if (templates[idx]) {
        rows = templates[idx].items.map((x) => ({ ...x }));
        renderModal();
      }
    });
    modal.querySelector('#wv-add').addEventListener('click', () => {
      syncRows();
      rows.push({ name: '', qty: 1, instr: '' });
      renderModal();
    });
    modal.querySelectorAll('[data-rm]').forEach((b) => {
      b.addEventListener('click', () => {
        syncRows();
        rows.splice(Number(b.dataset.rm), 1);
        renderModal();
      });
    });
    modal.querySelector('#wv-save-tpl').addEventListener('click', async () => {
      syncRows();
      const title = prompt('Template name:');
      if (!title) return;
      const cleanItems = rows.map((r) => ({ name: cleanMedicineName(r.name), qty: r.qty, instr: r.instr })).filter((r) => r.name);
      await saveVetProfile({ ...vet, templates: [...(vet.templates || []), { title: title.slice(0, 60), items: cleanItems }] });
      showToast(t('save'));
    });
    modal.querySelector('#wv-save').addEventListener('click', async () => {
      syncRows();
      const cleanRx = rows
        .map((r) => ({ name: cleanMedicineName(r.name), qty: Math.max(1, Number(r.qty) || 1), instr: String(r.instr || '').slice(0, 180) }))
        .filter((r) => r.name);
      await updateAppointmentByDoctor(appt.id, {
        status: 'Done',
        visit: {
          complaint: modal.querySelector('#wv-comp').value.slice(0, 200),
          notes: modal.querySelector('#wv-notes').value.slice(0, 600),
          rx: cleanRx
        }
      });
      modal.remove();
      showToast(t('statusDone'));
      onRerender();
    });
  };
  document.body.appendChild(modal);
  renderModal();
}

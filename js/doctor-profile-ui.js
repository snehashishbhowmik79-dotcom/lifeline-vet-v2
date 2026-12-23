/**
 * Lifeline VET — Doctor Consultation Profile & Booking Sheet
 * Modeled after the clean portrait-hero + overlapping card + yellow CTA
 * + Call/Directions + About + Services with ₹ prices & chevrons layout.
 */

import { speciesLabel, t } from './i18n.js';
import { createAppointment, getMyAnimals, getReviewsForVet, getVet } from './store.js';
import {
  computeRatingSummary,
  directionsHref,
  esc,
  formatINR,
  makeAvatarSvg,
  phoneHref,
  showToast,
  whatsappHref
} from './utils.js';

export function openDoctorConsultationModal(vetUid, userLoc = null, distanceKm = null) {
  const vet = getVet(vetUid);
  if (!vet) return;

  const reviews = getReviewsForVet(vetUid);
  const rating = computeRatingSummary(reviews);
  const ratingText = rating.showAvg
    ? `${rating.avg} (${rating.count})`
    : t('noReviewsYet');

  const locParts = [];
  if (vet.city) locParts.push(vet.city);
  if (distanceKm !== null) locParts.push(`${distanceKm.toFixed(1)} km`);
  const locDisplay = locParts.length ? locParts.join(' • ') : t('noLocationListed');

  const services = (vet.services && vet.services.length)
    ? vet.services
    : [{ name: t('bookAppt'), price: vet.fee || 0, note: vet.clinicName || '' }];

  const portrait = vet.photoUrl || makeAvatarSvg(vet.name, 165, '#F8C936');
  const waMsg = `Hello ${vet.name}, I found your profile on Lifeline VET and would like to ask about an appointment.`;

  const existing = document.getElementById('consult-profile-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'consult-profile-overlay';
  overlay.className = 'consult-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', vet.name);

  overlay.innerHTML = `
    <div class="consult-shell">
      <div class="consult-hero">
        <button type="button" class="consult-back" id="consult-back-btn" aria-label="${esc(t('close'))}">&#8249;</button>
        ${vet.availableNow ? `<span class="chip chip-ok consult-hero-badge">● ${esc(t('availableNow'))}</span>` : ''}
        <img src="${esc(portrait)}" alt="${esc(vet.name)}" loading="lazy" />
      </div>

      <div class="consult-body">
        <!-- Main Profile Card -->
        <div class="consult-card">
          <h2 class="consult-name">${esc(vet.name)}</h2>
          <p class="consult-subtitle">${esc(vet.subtitle || vet.clinicName || t('soloVet'))}</p>

          <div class="consult-meta-line">
            <span class="consult-star" aria-hidden="true">&#9733;</span>
            <span>${esc(ratingText)}</span>
          </div>

          <div class="consult-meta-line">
            <span aria-hidden="true">&#128205;</span>
            <span>${esc(locDisplay)}${distanceKm !== null ? ` <small>(${esc(t('straightLineNote'))})</small>` : ''}</span>
          </div>

          <button type="button" class="consult-book-btn" id="consult-main-book">
            <span aria-hidden="true">&#128197;</span>
            <span>${esc(t('bookService'))}</span>
          </button>

          <div class="consult-action-grid">
            <a class="btn" href="${esc(phoneHref(vet.phone))}">
              <span aria-hidden="true">&#128222;</span>
              <span>${esc(t('call'))}</span>
            </a>
            <a class="btn btn-gold-outline" href="${esc(directionsHref(vet.lat, vet.lng, `${vet.clinicName || ''} ${vet.city || ''}`))}" target="_blank" rel="noopener noreferrer">
              <span aria-hidden="true">&#128506;</span>
              <span>${esc(t('directions'))}</span>
            </a>
          </div>

          <div class="consult-wa-row">
            <a class="btn btn-sm btn-block" style="background:var(--ok-bg);color:var(--ok-text);border-color:transparent;" href="${esc(whatsappHref(vet.phone, waMsg))}" target="_blank" rel="noopener noreferrer">
              <span aria-hidden="true">&#128172;</span>
              <span>${esc(t('whatsapp'))}</span>
            </a>
          </div>
        </div>

        <!-- About Card -->
        <div class="consult-card">
          <h3 class="consult-section-title">${esc(t('aboutDoctor'))}</h3>
          <p class="consult-about-text">
            ${esc(vet.about || `${vet.name} — ${vet.clinicName || 'Veterinary practice'}`)}
            ${vet.regNo ? `<br/><strong>${esc(t('regNoLabel'))}:</strong> ${esc(vet.regNo)}` : ''}
          </p>
          ${(vet.species && vet.species.length) ? `
            <div class="row" style="margin-top:10px;">
              ${vet.species.map((s) => `<span class="chip chip-primary">${esc(speciesLabel(s))}</span>`).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Services Card -->
        <div class="consult-card">
          <h3 class="consult-section-title">${esc(t('servicesOffered'))}</h3>
          <div class="service-list">
            ${services.map((s, idx) => `
              <button type="button" class="service-row" data-service-idx="${idx}">
                <div>
                  <div class="service-row-title">${esc(s.name)}</div>
                  ${s.note ? `<div class="service-row-sub">${esc(s.note)}</div>` : ''}
                </div>
                <div class="service-row-price">
                  <span>${esc(formatINR(s.price))}</span>
                  <span class="service-chevron" aria-hidden="true">&#8250;</span>
                </div>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Reviews Card -->
        <div class="consult-card">
          <div class="row-between">
            <h3 class="consult-section-title" style="margin:0;">${esc(t('reviewsTitle'))}</h3>
            <span class="chip">${rating.showAvg ? `★ ${rating.avg}` : esc(t('min3RatingsNote'))}</span>
          </div>
          ${reviews.length ? `
            <div class="stack" style="margin-top:10px;">
              ${reviews.map((r) => `
                <div style="border-top:1px solid var(--border);padding-top:8px;">
                  <div style="color:#EAB308;font-size:0.86rem;">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</div>
                  ${r.comment ? `<div style="font-size:0.88rem;color:var(--text-muted);">${esc(r.comment)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : `<p class="help-text" style="margin:8px 0 0;">${esc(t('noReviewsYet'))}</p>`}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.querySelector('#consult-back-btn').addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

  overlay.querySelector('#consult-main-book').addEventListener('click', () => {
    openBookingModal(vet, services[0]);
  });

  overlay.querySelectorAll('.service-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-service-idx'));
      openBookingModal(vet, services[idx] || services[0]);
    });
  });
}

export function openBookingModal(vet, preselectedService = null) {
  const animals = getMyAnimals();
  const services = (vet.services && vet.services.length)
    ? vet.services
    : [{ name: t('bookAppt'), price: vet.fee || 0 }];
  const slots = (vet.slots && vet.slots.length)
    ? vet.slots
    : ['Tomorrow 10:00 AM', 'Tomorrow 4:00 PM'];

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');

  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3 class="modal-title">${esc(t('bookService'))} — ${esc(vet.name)}</h3>
        <button type="button" class="icon-btn compact" id="bk-close" aria-label="${esc(t('close'))}">✕</button>
      </div>
      ${animals.length === 0 ? `
        <div class="warn-banner">${esc(t('noAnimalsYet'))}</div>
      ` : `
        <form id="bk-form">
          <div class="field">
            <label for="bk-animal">${esc(t('selectAnimal'))}</label>
            <select id="bk-animal" class="select" required>
              ${animals.map((a) => `<option value="${esc(a.id)}">${esc(a.name)} (${esc(speciesLabel(a.species))})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="bk-service">${esc(t('selectService'))}</label>
            <select id="bk-service" class="select" required>
              ${services.map((s) => {
                const sel = preselectedService && preselectedService.name === s.name ? 'selected' : '';
                return `<option value="${esc(s.name)}" data-price="${esc(s.price)}" ${sel}>${esc(s.name)} — ${esc(formatINR(s.price))}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field">
            <label for="bk-slot">${esc(t('selectSlot'))}</label>
            <select id="bk-slot" class="select" required>
              ${slots.map((sl) => `<option value="${esc(sl)}">${esc(sl)}</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="btn btn-gold btn-block" id="bk-submit">${esc(t('confirmBooking'))}</button>
        </form>
      `}
    </div>
  `;

  document.body.appendChild(modal);
  const close = () => modal.remove();
  modal.querySelector('#bk-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

  const form = modal.querySelector('#bk-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = modal.querySelector('#bk-submit');
      submitBtn.disabled = true;
      try {
        const svcSelect = modal.querySelector('#bk-service');
        const selOpt = svcSelect.options[svcSelect.selectedIndex];
        await createAppointment({
          doctorUid: vet.uid,
          animalId: modal.querySelector('#bk-animal').value,
          slot: modal.querySelector('#bk-slot').value,
          serviceName: svcSelect.value,
          servicePrice: Number(selOpt?.getAttribute('data-price')) || 0
        });
        showToast(t('bookingSuccess'));
        close();
        document.getElementById('consult-profile-overlay')?.remove();
      } catch (err) {
        if (err.code === 'rate_limit') {
          showToast(t('bookingLimitHit'), true);
        } else {
          showToast(err.message || 'Could not book appointment', true);
        }
        submitBtn.disabled = false;
      }
    });
  }
}

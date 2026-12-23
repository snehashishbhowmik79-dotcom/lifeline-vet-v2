/**
 * Lifeline VET — Bilingual (EN / BN) Print / PDF Views
 * 1) Animal health record (profile, vaccines, visits)
 * 2) Doctor prescription sheet (with clinic name & registration no.)
 */

import { getLang, speciesLabel, t } from './i18n.js';
import { esc, formatINR, vaccineStatus } from './utils.js';

export function buildAnimalRecordHTML(animal, appts = [], vetsMap = {}) {
  const bn = getLang() === 'bn';
  const statusMap = {
    ok: t('statusOk'),
    due_soon: t('statusDueSoon'),
    overdue: t('statusOverdue'),
    unset: t('notGivenYet')
  };
  const vaxRows = (animal.vaccines || []).map((v) => `
    <tr>
      <td>${esc(v.vaccine)}</td>
      <td>${esc(v.lastGiven || '—')}</td>
      <td>${esc(v.nextDue || '—')}</td>
      <td>${esc(statusMap[vaccineStatus(v.nextDue)] || '—')}</td>
    </tr>
  `).join('') || `<tr><td colspan="4">${esc(t('notGivenYet'))}</td></tr>`;

  const visitRows = appts.filter((a) => a.animalId === animal.id).map((a) => {
    const vet = vetsMap[a.doctorUid];
    const rxText = (a.visit?.rx || []).map((r) => `${r.name} (x${r.qty}) — ${r.instr || ''}`).join('; ');
    return `
      <tr>
        <td>${esc(a.slot)}</td>
        <td>${esc(vet?.name || 'Vet')}</td>
        <td>${esc(a.visit?.complaint || a.status)}</td>
        <td>${esc(a.visit?.notes || '—')}</td>
        <td>${esc(rxText || '—')}</td>
      </tr>
    `;
  }).join('') || `<tr><td colspan="5">${esc(t('noResults'))}</td></tr>`;

  return `
    <div class="print-sheet">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #146C5A;padding-bottom:10px;margin-bottom:14px;">
        <div>
          <h2 style="margin:0;color:#146C5A;">${esc(t('appName'))} — ${esc(bn ? 'প্রাণীর স্বাস্থ্য রেকর্ড' : 'Animal Health Record')}</h2>
          <div style="font-size:12px;color:#4B5563;">${esc(t('tagline'))}</div>
        </div>
        <div style="font-size:12px;color:#4B5563;">${esc(new Date().toISOString().slice(0, 10))}</div>
      </div>

      <table style="margin-bottom:16px;">
        <tbody>
          <tr><th>${esc(t('animalName'))}</th><td>${esc(animal.name)}</td><th>${esc(t('species'))}</th><td>${esc(speciesLabel(animal.species))}</td></tr>
          <tr><th>${esc(t('breed'))}</th><td>${esc(animal.breed || '—')}</td><th>${esc(t('age'))} / ${esc(t('weight'))}</th><td>${esc(animal.age || '—')} / ${esc(animal.weight || '—')}</td></tr>
          <tr><th>${esc(t('allergies'))}</th><td>${esc(animal.allergies || '—')}</td><th>${esc(bn ? 'ইয়ার-ট্যাগ / পশু আধার' : 'Ear-tag / Pashu Aadhaar')}</th><td>${esc(animal.earTag || '—')}</td></tr>
        </tbody>
      </table>

      <h3 style="margin:12px 0 6px;">${esc(t('vaccineChart'))}</h3>
      <table style="margin-bottom:16px;">
        <thead><tr><th>Vaccine</th><th>${esc(t('lastGiven'))}</th><th>${esc(t('nextDue'))}</th><th>Status</th></tr></thead>
        <tbody>${vaxRows}</tbody>
      </table>

      <h3 style="margin:12px 0 6px;">${esc(t('myAppointments'))}</h3>
      <table>
        <thead><tr><th>Date/Slot</th><th>Vet</th><th>${esc(t('complaint'))}</th><th>${esc(t('notes'))}</th><th>${esc(t('prescription'))}</th></tr></thead>
        <tbody>${visitRows}</tbody>
      </table>

      <p style="margin-top:16px;font-size:11px;color:#4B5563;">${esc(t('generalDisclaimer'))}</p>
    </div>
  `;
}

export function buildPrescriptionHTML(appt, vet, animal) {
  const bn = getLang() === 'bn';
  const rxRows = (appt.visit?.rx || []).map((r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${esc(r.name)}</strong></td>
      <td>${esc(r.qty)}</td>
      <td>${esc(r.instr || '—')}</td>
    </tr>
  `).join('');

  return `
    <div class="print-sheet">
      <div style="border-bottom:2px solid #146C5A;padding-bottom:10px;margin-bottom:12px;display:flex;justify-content:space-between;gap:12px;">
        <div>
          <h2 style="margin:0;color:#146C5A;">${esc(vet?.clinicName || vet?.name || t('appName'))}</h2>
          <div style="font-size:13px;font-weight:700;">${esc(vet?.name || '')}</div>
          ${vet?.regNo ? `<div style="font-size:12px;color:#4B5563;">${esc(t('regNoLabel'))}: ${esc(vet.regNo)}</div>` : ''}
          ${vet?.city ? `<div style="font-size:12px;color:#4B5563;">${esc(vet.city)} • ${esc(vet.phone || '')}</div>` : ''}
        </div>
        <div style="text-align:right;font-size:12px;color:#4B5563;">
          <div><strong>${esc(bn ? 'প্রেসক্রিপশন' : 'Prescription')}</strong></div>
          <div>${esc(appt.slot || '')}</div>
          ${appt.servicePrice ? `<div>${esc(appt.serviceName || '')}: ${esc(formatINR(appt.servicePrice))}</div>` : ''}
        </div>
      </div>

      <div style="margin-bottom:12px;font-size:13px;">
        <strong>${esc(t('animalName'))}:</strong> ${esc(animal?.name || '—')} (${esc(animal ? speciesLabel(animal.species) : '—')}, ${esc(animal?.age || '—')}, ${esc(animal?.weight || '—')})<br/>
        <strong>${esc(t('complaint'))}:</strong> ${esc(appt.visit?.complaint || '—')}<br/>
        <strong>${esc(t('notes'))}:</strong> ${esc(appt.visit?.notes || '—')}
      </div>

      <h3 style="margin:10px 0 6px;">Rx — ${esc(t('prescription'))}</h3>
      <table>
        <thead><tr><th>#</th><th>${esc(t('medName'))}</th><th>${esc(t('medQty'))}</th><th>${esc(t('medInstr'))}</th></tr></thead>
        <tbody>${rxRows || `<tr><td colspan="4">${esc(t('noPrescription'))}</td></tr>`}</tbody>
      </table>

      <p style="margin-top:20px;font-size:11px;color:#4B5563;">${esc(t('generalDisclaimer'))}</p>
    </div>
  `;
}

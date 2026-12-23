/**
 * Lifeline VET — Safe Utilities
 * Zero raw HTML interpolation; sanitize all user text before rendering.
 */

export const SPECIES_LIST = [
  'Dog', 'Cat', 'Cow', 'Buffalo', 'Goat', 'Pig', 'Poultry', 'Horse', 'Other'
];

export const INTERVAL_OPTIONS = [
  { days: 90, labelKey: 'm3' },
  { days: 120, labelKey: 'm4' },
  { days: 180, labelKey: 'm6' },
  { days: 365, labelKey: 'y1' }
];

/** Escape untrusted text strictly for safe HTML text nodes/attributes */
export function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Strip ASCII control chars while keeping letters, digits, spaces, /, %, ., - */
export function cleanMedicineName(str) {
  if (!str) return '';
  return String(str).replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, 120);
}

/** Validate safe phone string and build tel: href */
export function phoneHref(phone) {
  const digits = String(phone || '').replace(/[^0-9+]/g, '');
  return digits ? `tel:${digits}` : '#';
}

/** Build WhatsApp wa.me link — prefixes 91 to 10-digit Indian numbers */
export function whatsappHref(phone, text = '') {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return digits ? `https://wa.me/${digits}${query}` : `https://wa.me/${query}`;
}

/** Build Google Maps Directions URL */
export function directionsHref(lat, lng, fallbackQuery = '') {
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  if (fallbackQuery) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`;
  }
  return '#';
}

/** Straight-line distance in km (Haversine formula) */
export function haversineKm(lat1, lon1, lat2, lon2) {
  if (
    typeof lat1 !== 'number' || typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' || typeof lon2 !== 'number'
  ) return null;
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Add days to an ISO YYYY-MM-DD date string (timezone-safe UTC) */
export function addDaysISO(dateStr, days) {
  if (!dateStr || !Number.isFinite(Number(days))) return '';
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + Number(days));
  return d.toISOString().slice(0, 10);
}

/** Return today's YYYY-MM-DD string */
export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Determine vaccine status from nextDue date.
 * - overdue: nextDue < today
 * - due_soon: within next 30 days
 * - ok: more than 30 days away
 * - unset: no date recorded
 */
export function vaccineStatus(nextDue, refDate = todayISO()) {
  if (!nextDue) return 'unset';
  const due = new Date(`${nextDue}T00:00:00Z`).getTime();
  const now = new Date(`${refDate}T00:00:00Z`).getTime();
  if (Number.isNaN(due)) return 'unset';
  const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'overdue';
  if (diffDays <= 30) return 'due_soon';
  return 'ok';
}

/** Build an .ics calendar file for a due vaccine and trigger download */
export function buildVaccineICS(animalName, vaccineName, dueDateISO) {
  const compact = String(dueDateISO || todayISO()).replace(/-/g, '');
  const uid = `lifeline-${compact}-${Math.random().toString(36).slice(2, 8)}@lifeline-vet`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lifeline VET//Vaccine Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART;VALUE=DATE:${compact}`,
    `SUMMARY:${vaccineName} — ${animalName} (Lifeline VET)`,
    `DESCRIPTION:General vaccine reminder for ${animalName}. Confirm with your veterinarian.`,
    'END:VEVENT',
    'END:VCALENDAR'
  ];
  return lines.join('\r\n');
}

export function downloadICS(filename, icsText) {
  const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Generate a tiny, ultra-lightweight SVG portrait data URL for doctors without uploaded photo */
export function makeAvatarSvg(name = 'Dr', hue = 165, accent = '#F8C936') {
  const clean = String(name).replace(/^(Dr\.?\s*)/i, '').trim();
  const initials = clean.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'DR';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320">
    <rect width="400" height="320" fill="#F8FAFC"/>
    <circle cx="200" cy="140" r="108" fill="hsl(${hue}, 38%, 90%)"/>
    <path d="M108 320 C108 232 146 196 200 196 C254 196 292 232 292 320 Z" fill="hsl(${hue}, 42%, 22%)"/>
    <path d="M174 196 L200 264 L226 196 Z" fill="#FFFFFF"/>
    <path d="M192 214 L200 250 L208 214 Z" fill="${accent}"/>
    <circle cx="200" cy="132" r="56" fill="hsl(${hue}, 48%, 30%)"/>
    <text x="200" y="148" text-anchor="middle" font-family="system-ui, sans-serif" font-size="40" font-weight="800" fill="#FFFFFF">${esc(initials)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/** Parse CSV/paste lines "Medicine Name, qty" into validated stock objects */
export function parseStockCSV(rawText) {
  const items = [];
  const lines = String(rawText || '').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(',');
    const name = cleanMedicineName(parts[0]);
    const qtyRaw = parts.length > 1 ? Number(parts[1].trim()) : 1;
    const qty = Number.isFinite(qtyRaw) && qtyRaw >= 0 ? Math.floor(qtyRaw) : 0;
    if (name) items.push({ name, qty });
  }
  return items;
}

/** Compress an uploaded image to a small JPEG data URL (cheap-phone friendly) */
export function compressImageFile(file, maxSize = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/** Average rating returned ONLY when 3+ reviews exist */
export function computeRatingSummary(reviews = []) {
  const valid = reviews.filter((r) => typeof r.stars === 'number' && r.stars >= 1 && r.stars <= 5);
  if (valid.length < 3) {
    return { count: valid.length, avg: null, showAvg: false };
  }
  const sum = valid.reduce((acc, r) => acc + r.stars, 0);
  return { count: valid.length, avg: Number((sum / valid.length).toFixed(1)), showAvg: true };
}

/** Determine whether a notice is currently active based on end date */
export function isNoticeActive(notice, today = todayISO()) {
  if (!notice || !notice.end) return true;
  return notice.end >= today;
}

/** Return true if a notice started within the last 7 days */
export function isNoticeNew(notice, today = todayISO()) {
  if (!notice || !notice.start) return false;
  const s = new Date(`${notice.start}T00:00:00Z`).getTime();
  const n = new Date(`${today}T00:00:00Z`).getTime();
  const diff = (n - s) / (1000 * 60 * 60 * 24);
  return diff >= -1 && diff <= 7;
}

/** Format INR currency cleanly */
export function formatINR(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

/** Check whether a date string YYYY-MM-DD is valid */
export function isValidDateISO(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(str || ''));
}

/** Generate compact unique ID */
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Notice/Error toast helper */
export function showToast(msg, isError = false) {
  let box = document.getElementById('toast-container');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-container';
    box.className = 'toast-container';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = isError ? 'toast error' : 'toast';
  el.setAttribute('role', isError ? 'alert' : 'status');
  el.textContent = String(msg);
  box.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

/** Parse textarea "Service Name | 600" lines into service objects */
export function parseServicesText(rawText) {
  const out = [];
  for (const line of String(rawText || '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [namePart, pricePart, notePart] = trimmed.split('|').map((s) => s.trim());
    const name = namePart.slice(0, 80);
    const price = Math.max(0, Math.min(50000, Number(pricePart) || 0));
    if (name) {
      out.push({ name, price, note: (notePart || '').slice(0, 120) });
    }
  }
  return out;
}

export function formatServicesText(services = []) {
  return services.map((s) => `${s.name} | ${s.price}${s.note ? ` | ${s.note}` : ''}`).join('\n');
}

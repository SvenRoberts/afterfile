// Gedeelde basis: verbinding, toestand en kleine hulpfuncties.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
export { SUPABASE_URL, SUPABASE_KEY };

export const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
export const PLANS = [{
  key: 'compleet', name: 'Compleet', price: '€3,95', period: '/ maand', billing: 'Jaarlijks gefactureerd: €39,95, bespaar 16%',
  features: ['Al je accounts, wensen, instructies en brieven', 'Tot 5 vertrouwde contacten', 'Versleuteld met jouw persoonlijke code', 'Overzicht om te printen'],
}];

// Alles in het geheugen. Leesbare inhoud wordt nooit in localStorage of de database gezet.
export const emptyData = () => ({ account: null, personalInfo: { fullName: '', birthDate: '' }, contacts: [], cards: [], keyring: null, rows: [], items: [], openReport: null, legacy: null });
export const state = { view: 'landing', key: null, loaded: false, ...emptyData() };
export const ui = {
  openFaqIndex: null, selectedPlanKey: 'compleet', billingPeriod: 'year', signupEmailError: null, signupSubmitting: false, signupDraftEmail: '', signupDraftName: '', signupDraftRef: '',
  accountMenuOpen: false, checkoutRedirecting: false, checkoutSuccess: false, partnerFormSent: false, partnerFormError: null, cancelConfirming: false, billingPeriodSwitching: false,
  loginEmailSent: null, loginEmailError: null, loginSubmitting: false, inviteFriendEmail: '', inviteFriendSubmitting: false, inviteFriendSent: false, inviteFriendError: null,
  edit: null, error: null, busy: false, code: null, confirm: null, contactForm: null, card: null, report: {}, open: {}, admin: {}, migrate: null,
};
export const app = { render() {}, navigate() {}, reload() {} }; // gevuld door app.js

// Roept een serverfunctie aan. Geeft altijd { ok, status, data } terug.
export async function callFunction(name, body) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const isForm = body instanceof FormData;
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, { method: 'POST', body: isForm ? body : JSON.stringify(body),
      headers: { apikey: SUPABASE_KEY, ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}), ...(isForm ? {} : { 'Content-Type': 'application/json' }) } });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } catch { return { ok: false, status: 0, data: { error: 'network' } }; }
}

export function flashToast(msg, ms = 4000) {
  let t = document.getElementById('af-toast');
  if (!t) { t = document.createElement('div'); t.id = 'af-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('show'), ms);
}

const ICON_PATHS = {
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>',
  'shield-check': '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"></path><path d="M9 12l2 2 4-4"></path>',
  'eye-off': '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"></path><circle cx="12" cy="12" r="2.5"></circle><path d="M4 4l16 16"></path>',
  'key-off': '<circle cx="8" cy="14.5" r="3.2"></circle><path d="M10.3 12.2 19 3.5"></path><path d="M15.5 7 18 9.5M13 9.5l2 2"></path><path d="M4 4l16 16"></path>',
  key: '<circle cx="8" cy="14.5" r="3.2"></circle><path d="M10.3 12.2 19 3.5"></path><path d="M15.5 7 18 9.5M13 9.5l2 2"></path>',
  ban: '<circle cx="12" cy="12" r="8.5"></circle><path d="M6.5 6.5l11 11"></path>',
  'file-text': '<path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"></path><path d="M14 3v4h4"></path><path d="M9 13h6M9 16.5h6"></path>',
  bank: '<path d="M3 10l9-5 9 5"></path><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"></path><path d="M3 20h18"></path>',
  diamond: '<path d="M4 9l4-5h8l4 5-8 11-8-11z"></path><path d="M4 9h16M9.5 4 7 9l5 11 5-11-2.5-5"></path>',
  'trending-up': '<path d="M4 16l5-5 4 4 7-7"></path><path d="M16 7h4v4"></path>',
  umbrella: '<path d="M3 12a9 9 0 0 1 18 0H3z"></path><path d="M12 12v7a2 2 0 0 1-3.5 1.3"></path><path d="M12 3v2"></path>',
  globe: '<circle cx="12" cy="12" r="8.5"></circle><path d="M3.5 12h17M12 3.5c2.2 2.3 3.5 5.3 3.5 8.5s-1.3 6.2-3.5 8.5c-2.2-2.3-3.5-5.3-3.5-8.5S9.8 5.8 12 3.5z"></path>',
  link: '<path d="M9.5 14.5l5-5"></path><path d="M8 16l-2 2a3.5 3.5 0 0 1-5-5l2-2"></path><path d="M16 8l2-2a3.5 3.5 0 0 1 5 5l-2 2"></path>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9 5.5 5.5 0 0 1 10.7-1.7A4 4 0 0 1 17 18H7z"></path>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 7l9 6 9-6"></path>',
  safe: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="12" cy="12" r="3.2"></circle><path d="M9 6h.01M15 6h.01M9 18h.01M15 18h.01"></path>',
  document: '<path d="M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"></path><path d="M14 3v4h4"></path>',
  folder: '<path d="M3 7a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7z"></path>',
  phone: '<path d="M6.5 3h3l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L17 13l4 1.5v3C21 19.3 19 21 17.5 21 9 21 3 15 3 6.5 3 5 5 3 6.5 3z"></path>',
  laptop: '<rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M1 21h22"></path>',
  download: '<path d="M12 4v11"></path><path d="M7.5 11 12 15.5 16.5 11"></path><path d="M5 19h14"></path>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"></path>',
  users: '<circle cx="9" cy="8" r="3"></circle><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"></path><circle cx="17.5" cy="9" r="2.3"></circle><path d="M15.3 19c.2-2.1 1.7-3.8 3.6-4.4"></path>',
  'chevron-down': '<path d="M6 9l6 6 6-6"></path>',
  'chevron-right': '<path d="M9 6l6 6-6 6"></path>',
  info: '<circle cx="12" cy="12" r="9"></circle><path d="M12 11v5"></path><path d="M12 7.6h.01"></path>',
  x: '<path d="M6 6l12 12M18 6 6 18"></path>',
};
export function iconSvg(name, size) {
  size = size || 20;
  const inner = ICON_PATHS[name] || '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}

// Wordmark glyph: a shield with a key , the AfterFile mark.
// Refined shield proportions, a soft drop shadow and a subtle top sheen,
// with a simple line-art key (access/legacy) instead of a checkmark.
let _logoGradSeq = 0;
export function logoMark(size) {
  size = size || 28;
  const n = _logoGradSeq++;
  const gid = 'logoGrad' + n;
  const sid = 'logoShadow' + n;
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${gid}" x1="6" y1="2" x2="26" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#3D63E6"></stop>
        <stop offset="100%" stop-color="#2747C2"></stop>
      </linearGradient>
      <filter id="${sid}" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-color="#1B2C6B" flood-opacity="0.22"></feDropShadow>
      </filter>
    </defs>
    <path filter="url(#${sid})" d="M16 2.5L27 7.1V15.3C27 22.9 22 28.1 16 30.2C10 28.1 5 22.9 5 15.3V7.1L16 2.5Z" fill="url(#${gid})"></path>
    <path d="M9.2 10.6C11.2 9.3 13.5 8.6 16 8.6C18.5 8.6 20.8 9.3 22.8 10.6" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"></path>
    <circle cx="16" cy="15.6" r="2.9" fill="none" stroke="#ffffff" stroke-width="2.2"></circle>
    <rect x="14.7" y="18.5" width="2.6" height="6.8" fill="#ffffff"></rect>
    <rect x="17.3" y="21.5" width="2.2" height="1.5" fill="#ffffff"></rect>
    <rect x="17.3" y="23.9" width="2.8" height="1.5" fill="#ffffff"></rect>
  </svg>`;
}

export function toNlDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return (y && m && d) ? `${d}-${m}-${y}` : iso;
}
// Geboortedatum als drie keuzelijsten: niets te typen, dus ook geen streepjes nodig.
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export function dateField(iso = '') {
  const [y, m, d] = String(iso).split('-'), now = new Date().getFullYear();
  const pick = (id, name, label, auto, value, options) => `<select id="${id}" name="${name}" aria-label="${label}" autocomplete="${auto}"><option value="">${label}</option>${options.map(([v, t]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const two = (n) => String(n).padStart(2, '0');
  return `<div class="af-date" role="group" aria-labelledby="birth-label">${pick('b-day', 'day', 'Dag', 'bday-day', d, Array.from({ length: 31 }, (_, i) => [two(i + 1), i + 1]))}${pick('b-month', 'month', 'Maand', 'bday-month', m, MONTHS.map((t, i) => [two(i + 1), t]))}${pick('b-year', 'year', 'Jaar', 'bday-year', y, Array.from({ length: now - 1904 }, (_, i) => [String(now - i), now - i]))}</div>`;
}
// Invulveld voor een code. Bij 20 cijfers opent de telefoon het cijfertoetsenbord en zetten we zelf de spaties.
export function codeField(id, label, digits, hint = '') {
  return `<div class="field"><label for="${id}">${label}</label>
    <input id="${id}" name="code" class="af-code-input" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" ${digits ? 'inputmode="numeric" data-digits placeholder="0000 0000 0000 0000 0000"' : ''}>
    <div class="field-hint" id="${id}-hint">${digits ? '20 cijfers. De spaties komen vanzelf.' : 'De letters en cijfers op je kaart. Hoofdletters en streepjes maken niet uit.'}${hint ? ` ${hint}` : ''}</div></div>`;
}
export function groupDigits(el) {
  if (/[a-z]/i.test(el.value)) return; // een oude code met letters: niets aan veranderen
  const digits = el.value.replace(/\D/g, ''), atEnd = el.selectionStart === el.value.length;
  const before = el.value.slice(0, el.selectionStart).replace(/\D/g, '').length, next = digits.slice(0, 28).replace(/(.{4})(?=.)/g, '$1 ');
  if (next !== el.value) { el.value = next; const at = atEnd ? next.length : before + Math.floor(Math.max(0, before - 1) / 4); el.setSelectionRange(at, at); }
  const hint = document.getElementById(`${el.id}-hint`); if (hint) hint.textContent = digits.length === 20 ? 'Alle 20 cijfers zijn ingevuld.' : `${digits.length} van de 20 cijfers.`;
}

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function formatDate(d) { return d.toLocaleDateString('nl-NL', { year: 'numeric', month: 'long', day: 'numeric' }); }

// Kleine helper zodat elke ingelogde pagina dezelfde pagina-header layout deelt.
export function pageHeader(opts) {
  const { kicker, title, sub } = opts;
  return `
    <div class="page-header">
      <span class="kicker">${esc(kicker)}</span>
      <h1>${title}</h1>
      ${sub ? `<p>${sub}</p>` : ''}
    </div>
  `;
}

export function renderSiteFooter() {
  return `<footer class="site-footer">
    <div class="site-footer-inner">
      <span class="site-footer-brand">
        <span class="brand-mark" style="display:inline-flex;vertical-align:middle;">${logoMark(20)}</span>
        <span>AfterFile</span>
      </span>
      <span class="site-footer-tagline">${esc('Je digitale nalatenschap, duidelijk geregeld.')}</span>
      <nav class="site-footer-links">
        <a href="#" data-nav="melden">Voor naasten</a>
        <span class="site-footer-divider">·</span>
        <a href="#" data-nav="voorwaarden">Algemene voorwaarden</a>
        <span class="site-footer-divider">·</span>
        <a href="#" data-nav="privacyverklaring">Privacyverklaring</a>
      </nav>
    </div>
  </footer>`;
}
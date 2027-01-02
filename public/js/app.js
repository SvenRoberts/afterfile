// Start van de app: sessie, navigatie en het koppelen van knoppen en formulieren.
import { app, emptyData, esc, flashToast, iconSvg, logoMark, pageHeader, renderSiteFooter, state, supabase, ui, groupDigits } from './core.js';
import * as pub from './public.js';
import { renderLanding, wireLanding } from './landing.js';
import * as sub from './subscription.js';
import * as content from './content.js';
import * as release from './release.js';
import { partnerActions, partnerForms, renderPartner, toCode, wirePartner } from './partners.js';

const actions = { ...pub.actions, ...content.actions, ...release.actions, ...partnerActions };
const forms = { ...pub.forms, ...content.forms, ...release.forms, ...partnerForms };
const PUBLIC = { landing: renderLanding, login: pub.renderLogin, signup: pub.renderSignup, partner: renderPartner, privacy: pub.renderPrivacy, melden: release.renderReport, openen: release.renderOpen, herroepen: pub.renderWithdraw, voorwaarden: pub.renderLegal, privacyverklaring: pub.renderLegal, contact: pub.renderContact };
const PRIVATE = {
  dashboard: content.renderDashboard, gegevens: content.renderPersonalInfo, contacten: content.renderContacts, code: content.renderCodePage, overzicht: content.renderOverview,
  faq: pub.renderFaqPage, privacy: pub.renderPrivacy, subscription: sub.renderSubscription, invite: sub.renderInvite, admin: release.renderAdmin,
  ...Object.fromEntries(Object.entries(content.KINDS).map(([k, v]) => [v.view, () => content.renderKind(k)])),
};

function shell(body) {
  const link = (key, label) => `<a href="#" class="nav-link ${state.view === key ? 'active' : ''}" data-nav="${key}">${label}</a>`;
  const item = (key, label) => `<a href="#" class="account-menu-link ${state.view === key ? 'active' : ''}" data-nav="${key}">${label}</a>`;
  const kinds = Object.values(content.KINDS);
  return `
    <nav class="topnav af-noprint"><div class="topnav-inner">
      <a href="#" class="brand" data-nav="dashboard"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
      <div class="nav-links">${kinds.map((k) => link(k.view, k.plural)).join('')}${link('contacten', 'Contacten')}</div>
      <div class="account-menu ${ui.accountMenuOpen ? 'open' : ''}">
        <button type="button" class="account-menu-trigger" data-action="toggle-account-menu" aria-expanded="${ui.accountMenuOpen}"><span class="nav-account-name">${esc((state.personalInfo.fullName || state.account.name).split(' ')[0])}</span>${iconSvg('chevron-down', 16)}</button>
        ${ui.accountMenuOpen ? `<div class="account-menu-overlay" data-action="toggle-account-menu"></div><div class="account-menu-panel">
          ${item('gegevens', 'Mijn gegevens')}${item('code', 'Persoonlijke code')}${item('overzicht', 'Overzicht printen')}${item('subscription', 'Mijn abonnement')}
          ${state.account.refCode && state.account.plan !== 'basis' ? item('invite', 'Vrienden uitnodigen') : ''}${item('faq', 'Veelgestelde vragen')}${item('contact', 'Contact')}
          ${state.account.role === 'owner' ? item('admin', 'Beheer') : ''}<div class="account-menu-divider"></div>
          <button type="button" class="account-menu-link account-menu-logout" data-action="logout">Uitloggen</button></div>` : ''}
      </div></div></nav>
    <main class="page"><div class="container">${body}</div></main><div class="af-noprint">${renderSiteFooter()}</div>`;
}

app.render = () => {
  const root = document.getElementById('app');
  const special = ['melden', 'openen', 'herroepen', 'voorwaarden', 'privacyverklaring', 'contact'].includes(state.view);
  let html;
  if (!state.account || special) html = ui.checkoutSuccess && !special ? pub.renderCheckoutSuccess() : (PUBLIC[state.view] || PUBLIC.landing)();
  else if (!state.loaded) html = shell(ui.loadError ? `${pageHeader({ kicker: 'Storing', title: 'Je gegevens laden niet.' })}<p>Controleer je internet. Er is niets verwijderd.</p><button class="btn btn-primary" data-action="retry">Opnieuw proberen</button>` : '<p>Even laden…</p>');
  else html = shell((PRIVATE[state.view] || PRIVATE.dashboard)());
  root.innerHTML = html;
  pub.wirePublic(); wireLanding(); wirePartner(); if (state.account) sub.wireSubscription();
  content.touchIdle();
};
app.navigate = (view) => {
  if (!content.editSafe()) return;
  Object.assign(ui, { edit: null, error: null, confirm: null, code: null, contactForm: null, card: null, contactRemoved: false, accountMenuOpen: false, open: {}, checkoutSuccess: false, justDone: null, infoDraft: null, step: null, stepsDone: false });
  if (view === 'admin') ui.admin = {};
  if (view === 'melden') ui.report = {};
  if (view === 'herroepen') ui.withdraw = {};
  if (view === 'login') Object.assign(ui, { loginEmailSent: null, loginEmailError: null });
  state.view = view; app.render(); window.scrollTo(0, 0);
};

// ---------- klikken en formulieren ----------
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-nav],[data-act],[data-action]');
  if (el === null) return;
  if (el.dataset.nav) {
    e.preventDefault();
    if (el.dataset.nav === 'signup') { ui.selectedPlanKey = 'compleet'; if (el.dataset.billing) ui.billingPeriod = el.dataset.billing; ui.signupEmailError = null; }
    return app.navigate(el.dataset.nav);
  }
  if (el.dataset.act && actions[el.dataset.act]) { e.preventDefault(); return actions[el.dataset.act](el); }
  const a = el.dataset.action;
  if (a === 'toggle-account-menu') { ui.accountMenuOpen = !ui.accountMenuOpen; app.render(); }
  if (a === 'toggle-faq') { const i = Number(el.dataset.index); ui.openFaqIndex = ui.openFaqIndex === i ? null : i; app.render(); }
  if (a === 'retry') startSession(state.account);
  if (a === 'logout') { if (!content.editSafe()) return; ui.edit = null; content.lock(); await supabase.auth.signOut({ scope: 'local' }); }
});
document.addEventListener('submit', (e) => {
  const fn = forms[e.target.dataset.form];
  if (!fn) return;
  e.preventDefault();
  if (ui.busy) return;
  fn(e.target);
});
document.addEventListener('input', (e) => { // bewaar wat je typt, ook als het scherm opnieuw wordt opgebouwd
  if (ui.edit && e.target.closest('[data-form="item"]')) { ui.edit.data[e.target.name] = e.target.value; ui.edit.dirty = true; }
  const step = e.target.closest('[data-form="step"]');
  if (step) ui.step = { type: step.dataset.type, data: { ...(ui.step?.data ?? {}), [e.target.name]: e.target.value }, dirty: true };
  if (e.target.matches('[data-digits]')) groupDigits(e.target);
  content.touchIdle();
});
document.addEventListener('toggle', (e) => { if (ui.edit && e.target.matches?.('.af-more')) ui.edit.more = e.target.open; }, true);
document.addEventListener('change', (e) => { if (ui.edit && e.target.matches('[data-reshape]')) content.changeShape(e.target); });
window.addEventListener('beforeunload', (e) => { if (ui.edit?.dirty || ui.step?.dirty || ui.code || (ui.card?.code && !ui.card.saved)) e.preventDefault(); });

// ---------- sessie ----------
async function startSession(user) {
  ui.loadError = false;
  const { data: p, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error || !p) { state.account = { id: user.id, email: user.email, name: user.email.split('@')[0] }; ui.loadError = true; return app.render(); }
  const { data: pay } = await supabase.from('payments').select('paid_at').eq('account_id', user.id).eq('status', 'paid').order('paid_at', { ascending: false }).limit(1);
  state.account = { id: user.id, email: p.email || user.email, name: p.name || user.email.split('@')[0], plan: p.plan, role: p.role, createdAt: p.created_at, oldInstructions: p.instructions || '',
    subscriptionStatus: p.subscription_status, currentPeriodEnd: p.current_period_end, lastPaymentAt: pay?.[0]?.paid_at ?? null, billingPeriod: p.billing_period || 'year', refCode: p.ref_code,
    referralDiscountPct: p.referral_discount_pct || 0, referralNames: Array.isArray(p.active_referral_names) ? p.active_referral_names : [], pendingBillingPeriod: p.pending_billing_period };
  state.personalInfo = { fullName: p.full_name || '', birthDate: p.birth_date || '' };
  try { await content.loadContent(); state.loaded = true; } catch (e) { console.error(e); ui.loadError = true; }
  if (['landing', 'login', 'signup'].includes(state.view)) state.view = 'dashboard';
  app.render();
}
function endSession() {
  Object.assign(state, emptyData(), { key: null, loaded: false });
  Object.assign(ui, { edit: null, code: null, admin: {}, open: {}, migrate: null, accountMenuOpen: false, remembered: false });
  if (!PUBLIC[state.view]) state.view = 'landing';
  app.render();
}

// ---------- links en start ----------
localStorage.removeItem('afterfile_demo_extra_v1'); // leesbare kopie die de vorige versie achterliet
['af_v_fragC', 'af_v_blobId', 'af_v_data', 'af_v_contact', 'af_v_fragA'].forEach((k) => localStorage.removeItem(k));
sessionStorage.removeItem('af_v_fragA');

const query = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
const view = hash.get('view'), token = hash.get('token');
if (query.get('ref')) localStorage.setItem('af_ref', query.get('ref').toUpperCase().slice(0, 20));
const partnerCode = toCode(query.get('partner')); // link van een partner, bijvoorbeeld ?partner=uitvaart-jansen
if (partnerCode.length >= 3) localStorage.setItem('af_ref', partnerCode);
if (query.get('checkout') === 'success' || query.get('payment') === 'success') ui.checkoutSuccess = true;
if (query.get('checkout') === 'cancelled') flashToast('Betaling geannuleerd.');
if (view && (PUBLIC[view] || PRIVATE[view])) state.view = view;
const login = query.get('login');
if (location.search || location.hash) history.replaceState(null, '', location.pathname); // tokens meteen uit de adresbalk
app.render();

let current = null;
supabase.auth.onAuthStateChange((event, session) => setTimeout(() => { // buiten de lock van supabase-js
  const id = session?.user?.id ?? null;
  if (id === current) return; // ververste sessie: scherm en ingevulde tekst laten staan
  const had = current; current = id;
  if (id) startSession(session.user); else if (had) endSession();
}, 0));
if (login) supabase.auth.verifyOtp({ token_hash: login, type: 'magiclink' }).then(({ error }) => { if (error) { flashToast('De inloglink is verlopen of al gebruikt. Vraag een nieuwe aan.', 8000); app.navigate('login'); } });
if (view === 'melden' && token) release.openReportLink(token);
if (view === 'openen') release.openReleaseLink(token || '');

// Persoonlijke code, versleutelde onderdelen, contacten, overzicht en het overzetten van oude gegevens.
import * as cr from './crypto.js';
import { STEPS, accountFields, reshape, stepFields } from './accounts.js';
import { checkFields } from './guard.js';
import { renderHouse, renderMiniHouse } from './house.js';
import { app, callFunction, codeField, dateField, emptyData, esc, flashToast, formatDate, iconSvg, pageHeader, state, supabase, ui } from './core.js';

const WISH_TYPES = ['Uitvaart', 'Huisdieren', 'Persoonlijke spullen', 'Donatie', 'Sociale media', 'Overig'];

// Eén beschrijving per soort: de lijst, het formulier en het overzicht worden hieruit opgebouwd.
export const KINDS = {
  account: { view: 'accounts', plural: 'Accounts', one: 'account', icon: 'globe', title: 'Je digitale accounts.', sub: 'Eén vraag per keer. Stoppen en later verdergaan kan altijd.',
    tip: 'Geen wachtwoorden, pincodes of herstelzinnen. Schrijf liever op waar iemand toegang vindt, bijvoorbeeld "staat in 1Password, noodkit ligt bij de notaris".',
    empty: 'Nog geen accounts.', head: (d) => d.name, badge: (d) => d.type,
    fields: accountFields },
  wish: { view: 'wensen', plural: 'Wensen', one: 'wens', icon: 'check', title: 'Je persoonlijke wensen.', sub: 'Wat vind jij belangrijk?',
    tip: 'Dit is geen testament. Wie wat erft, leg je vast bij de notaris.', empty: 'Denk aan je uitvaart, je huisdieren of een goed doel.', head: (d) => d.title, badge: (d) => d.type,
    fields: [
      { key: 'title', label: 'Onderwerp', placeholder: 'bijv. Muziek bij mijn afscheid', required: true, max: 120 },
      { key: 'type', label: 'Soort', options: WISH_TYPES },
      { key: 'text', label: 'Je wens', long: true, required: true, max: 20000 },
    ] },
  instruction: { view: 'instructies', plural: 'Instructies', one: 'instructie', icon: 'file-text', title: 'Instructies voor nabestaanden.', sub: 'Wat moeten zij regelen, en in welke volgorde?',
    tip: 'Schrijf alsof de lezer niets weet: wie bellen, waar ligt iets, wat heeft haast.', empty: 'Begin met wat er in de eerste week moet gebeuren.', head: (d) => d.title, badge: (d) => d.when,
    fields: [
      { key: 'title', label: 'Wat moet er gebeuren?', placeholder: 'bijv. Bel de uitvaartverzekeraar', required: true, max: 120 },
      { key: 'when', label: 'Wanneer?', options: ['Eerste week', 'Eerste maand', 'Later'] },
      { key: 'text', label: 'Uitleg', long: true, required: true, max: 20000 },
    ] },
  letter: { view: 'brieven', plural: 'Brieven', one: 'brief', icon: 'mail', title: 'Persoonlijke brieven.', sub: 'Woorden voor later.',
    tip: 'Let op: iedereen met een codekaart kan na de vrijgave alle brieven lezen, niet alleen de persoon aan wie een brief gericht is.', empty: 'Schrijf je eerste brief. Je kunt hem altijd aanpassen.', head: (d) => `Aan ${d.to}`, badge: (d) => d.title,
    fields: [
      { key: 'to', label: 'Aan', placeholder: 'bijv. Anna', required: true, max: 120 },
      { key: 'title', label: 'Onderwerp', placeholder: 'bijv. Voor je trouwdag', max: 120 },
      { key: 'text', label: 'Je brief', long: true, tall: true, required: true, max: 60000 },
    ] },
};
const fieldsOf = (kind, data) => { const x = KINDS[kind].fields; return typeof x === 'function' ? x(data) : x; };
export const kindOfView = (view) => Object.keys(KINDS).find((k) => KINDS[k].view === view);
// Voorzetjes: één tik en het formulier staat klaar.
const STARTERS = {
  wish: [['Mijn afscheid', { type: 'Uitvaart' }], ['Zorg voor mijn huisdier', { type: 'Huisdieren' }], ['Dit is voor jou', { type: 'Persoonlijke spullen' }], ['Een goed doel', { type: 'Donatie' }]].map(([title, d]) => [title, { title, ...d }]),
  instruction: [['Deze mensen eerst bellen', { when: 'Eerste week' }], ['Hier liggen mijn papieren', { when: 'Eerste week' }], ['Vaste lasten en abonnementen', { when: 'Eerste maand' }], ['Wat er met het huis moet', { when: 'Later' }]].map(([title, d]) => [title, { title, ...d }]),
  letter: ['Mijn partner', 'Mijn kinderen', 'Mijn ouders', 'Een goede vriend'].map((to) => [to, { to }]),
};
const startersHtml = (kind) => {
  const key = kind === 'letter' ? 'to' : 'title', used = new Set(ofKind(kind).map((i) => i.data?.[key]));
  const list = STARTERS[kind].map(([label], i) => [label, i]).filter(([label]) => !used.has(label));
  return list.length ? `<div class="starters"><span>${kind === 'letter' ? 'Begin met een brief aan' : 'Begin met'}</span>${list.map(([label, i]) => `<button type="button" data-act="item-start" data-kind="${kind}" data-i="${i}">${esc(label)}</button>`).join('')}</div>` : '';
};
const ofKind = (kind, items = state.items) => items.filter((i) => i.kind === kind);
const uid = () => state.account.id;

// ---------- laden en ontgrendelen ----------
const CARD_COLUMNS = 'contact_id, key_version, wrapped_key, sealed_kek, created_at';
export const cardOf = (id) => state.cards.find((c) => c.contact_id === id);
export async function loadContent() {
  const id = uid();
  const [ring, items, contacts, open, cards, assets, oldContacts] = await Promise.all([
    supabase.from('keyrings').select('version, wrapped_key').maybeSingle(),
    supabase.from('items').select('id, kind, key_version, ciphertext, updated_at').order('created_at'),
    supabase.from('trusted_contacts').select('id, name, email, relationship, invited_at').order('created_at'),
    supabase.rpc('my_open_report'),
    supabase.from('contact_keys').select(CARD_COLUMNS),
    supabase.from('assets').select('*').eq('account_id', id), // oude tabellen; na stap 3 bestaan ze niet meer
    supabase.from('contacts').select('name, email, relationship').eq('account_id', id),
  ]);
  const failed = [ring, items, contacts, open, cards].find((r) => r.error);
  if (failed) throw failed.error;
  if (!state.account || state.account.id !== id) return; // intussen uitgelogd
  state.keyring = ring.data; state.rows = items.data; state.contacts = contacts.data; state.cards = cards.data; state.openReport = open.data?.[0] ?? null;
  const instructions = state.account.oldInstructions;
  state.legacy = (assets.data?.length || instructions || (oldContacts.data?.length && !contacts.data.length))
    ? { assets: assets.data ?? [], contacts: oldContacts.data ?? [], instructions } : null;
  if (state.keyring && !state.key) {
    const saved = await cr.recallKey(id);
    if (saved?.version === state.keyring.version) { state.key = saved.key; ui.remembered = true; }
  }
  await decryptAll();
}
async function decryptAll() {
  if (!state.key) { state.items = []; return; }
  state.items = await Promise.all(state.rows.map(async (r) => {
    try { return { ...r, data: await cr.decryptItem(state.key, uid(), r) }; } catch { return { ...r, data: null }; }
  }));
}
export function lock() { state.key = null; state.items = []; ui.edit = null; ui.card = null; ui.open = {}; cr.forgetKeys(); }

let idle;
export function touchIdle() { // na 30 minuten zonder activiteit vergrendelen, tenzij het apparaat is onthouden
  clearTimeout(idle);
  if (!state.key || ui.remembered || ui.edit || ui.card) return;
  idle = setTimeout(() => { lock(); flashToast('Vergrendeld na 30 minuten zonder activiteit.'); app.render(); }, 30 * 60 * 1000);
}

// ---------- persoonlijke code ----------
const tail = (code) => code.slice(-4);
function renderCodeSetup() {
  const c = ui.code;
  if (!c) return `
    ${roomHeader('code', { kicker: 'Persoonlijke code', title: 'Maak je persoonlijke code.' })}
    <div class="af-card af-narrow">
      <p>Alles wat je opschrijft, gaat op slot. Met jouw code van 20 cijfers open je het.</p>
      <ul class="af-list">
        <li>Leg pen en papier klaar. Je schrijft de cijfers zo over.</li>
        <li>Je vult hem maar één keer in op elk apparaat. Daarna pas weer als je uitlogt.</li>
        <li><strong>AfterFile bewaart de code niet.</strong> Ben je hem kwijt, dan kunnen we je teksten niet meer openen.</li>
      </ul>
      <button class="btn btn-primary" data-act="code-new">Maak mijn code</button>
    </div>`;
  return `
    ${roomHeader('code', { kicker: c.mode === 'rotate' ? 'Nieuwe code' : 'Persoonlijke code', title: 'Schrijf deze code over.' })}
    <div class="af-card af-narrow">
      <div class="af-codecard" id="codecard">
        <div class="af-codecard-top">AfterFile codekaart</div>
        <div class="af-code" id="the-code">${esc(c.code)}</div>
        <p>Van: ${esc(state.personalInfo.fullName || state.account.name)}<br>Gemaakt op: ${esc(formatDate(new Date()))}</p>
        <p class="af-codecard-help">Voor naasten: ga naar afterfile.nl, kies "Voor naasten" en meld het overlijden. Na controle ontvang je een link. Met deze code open je de gegevens. AfterFile vraagt nooit om deze code.</p>
      </div>
      <div class="af-row"><button class="btn btn-secondary btn-sm" data-act="code-print">Printen</button><button class="btn btn-secondary btn-sm" data-act="code-copy">Kopiëren</button></div>
      <p class="af-note">Geen printer? Overschrijven op papier is prima. Bewaar het bij je belangrijke papieren, het liefst op twee plekken. Mail de code niet.</p>
      <form data-form="code-confirm" novalidate>
        <div class="field"><label for="cc">Heb je hem opgeschreven? Vul de laatste 4 cijfers in</label>
          <input id="cc" name="cc" class="af-code-input af-short" inputmode="numeric" autocomplete="off" maxlength="24"></div>
        ${sharedBox()}
        ${errorHtml()}
        <div class="af-row"><button class="btn btn-primary" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Bezig…' : 'Klaar, ik heb de code bewaard'}</button>
        <button type="button" class="btn btn-ghost" data-act="code-cancel">Annuleren</button></div>
      </form>
    </div>`;
}
// Eén keer de code per apparaat is genoeg: daarna blijft alles open tot je uitlogt. Alleen op een gedeelde computer kies je anders.
const sharedBox = () => `<label class="af-check"><input type="checkbox" name="shared" ${ui.shared ? 'checked' : ''}> <span>Dit is een gedeelde computer. Vraag de code elke keer.</span></label>`;
const errorHtml = () => (ui.error ? `<p class="field-error" role="alert">${esc(ui.error)}</p>` : '');

function renderUnlock() {
  return `
    ${roomHeader('code', { kicker: 'Vergrendeld', title: 'Vul één keer je code in.', sub: 'Daarna hoeft dat op dit apparaat niet meer, tot je uitlogt.' })}
    <div class="af-card af-narrow">
      <form data-form="unlock" novalidate>
        ${codeField('uc', 'De code die je hebt opgeschreven', cr.hasDigitCode(state.keyring.wrapped_key))}
        ${sharedBox()}
        ${errorHtml()}
        <button class="btn btn-primary">Openen</button>
      </form>
      <p class="af-note"><a href="#" data-nav="code">Code kwijt?</a></p>
    </div>`;
}
// Geeft de pagina terug die eerst nodig is, of null als alles open staat.
export function gate() { return !state.keyring || ui.code ? renderCodeSetup() : !state.key ? renderUnlock() : null; }

export function renderCodePage() {
  if (ui.code) return renderCodeSetup();
  if (!state.keyring) return renderCodeSetup();
  return `
    ${roomHeader('code', { kicker: 'Persoonlijke code', title: 'Jouw code.', sub: state.key ? 'Je gegevens staan open op dit apparaat.' : 'Je gegevens zijn vergrendeld.' })}
    ${state.key ? `<div class="af-card af-narrow"><h3>Nieuwe code maken</h3>
      <p>Kaart kwijt, of mag iemand er niet meer bij? Maak een nieuwe code. Alles wordt opnieuw versleuteld en de oude code werkt niet meer. De codekaarten van je contacten blijven werken.</p>
      ${errorHtml()}
      <div class="af-row"><button class="btn btn-primary btn-sm" data-act="code-rotate">Nieuwe code maken</button><button class="btn btn-secondary btn-sm" data-act="lock">Nu vergrendelen</button></div></div>`
    : `<div class="af-card af-narrow"><h3>Heb je de code nog ergens?</h3>
      <p>Kijk eerst of je op een ander apparaat nog bent ingelogd met geopende gegevens. Daar kun je een nieuwe code maken.</p>
      <a href="#" class="btn btn-secondary btn-sm" data-nav="accounts">Code invullen</a></div>`}
    <div class="af-card af-narrow af-danger"><h3>Opnieuw beginnen</h3>
      <p>Is de code echt kwijt? Dan kun je alleen alles wissen en opnieuw beginnen. ${state.rows.length ? `Er worden ${state.rows.length} onderdelen definitief verwijderd.` : ''} Je contacten blijven staan.</p>
      <form data-form="reset" novalidate><div class="field"><label for="rs">Typ WISSEN om te bevestigen</label><input id="rs" name="word" autocomplete="off"></div>
      <button class="btn btn-danger-ghost btn-sm">Alles definitief wissen</button></form></div>`;
}

async function finishCode(form) {
  const c = ui.code;
  if (!form.cc.value.replace(/\D/g, '').endsWith(tail(c.code))) { ui.shared = form.shared.checked; ui.error = 'Dat klopt niet. Kijk naar het laatste blokje van 4 cijfers in je code.'; return app.render(); }
  const remember = !(ui.shared = form.shared.checked);
  ui.busy = true; ui.error = null; app.render();
  try {
    let version = 1, key;
    if (c.mode === 'rotate') {
      // Haal eerst de laatste stand op, zodat er niets verloren gaat dat op een ander apparaat is toegevoegd.
      const [{ data: rows, error }, cards] = await Promise.all([supabase.from('items').select('id, kind, key_version, ciphertext, updated_at').order('created_at'), supabase.from('contact_keys').select(CARD_COLUMNS)]);
      if (error || cards.error) throw error || cards.error;
      version = state.keyring.version + 1;
      const next = await cr.createKeyring(c.code, uid(), version, { key: state.key, cards: cards.data });
      const items = await Promise.all(rows.map(async (r) => ({ id: r.id, ciphertext: await cr.encryptItem(next.key, uid(), { ...r, key_version: version }, await cr.decryptItem(state.key, uid(), r)) })));
      const res = await supabase.rpc('rotate_keyring', { p_wrapped: next.wrapped, p_from: state.keyring.version, p_items: items, p_cards: next.cards });
      if (res.error) throw res.error;
      key = next.key;
    } else {
      const next = await cr.createKeyring(c.code, uid(), 1);
      const res = await supabase.rpc('create_keyring', { p_wrapped: next.wrapped });
      if (res.error) throw res.error;
      key = next.key;
    }
    state.key = key; ui.code = null; ui.remembered = remember;
    await cr.forgetKeys();
    if (remember) await cr.rememberKey(uid(), version, key).catch(() => { ui.remembered = false; });
    await loadContent();
    flashToast('Je code is actief.');
    if (state.view === 'code') state.view = 'dashboard';
  } catch (e) { console.error(e); ui.error = 'Opslaan is niet gelukt. Er is niets gewijzigd. Probeer het opnieuw.'; }
  ui.busy = false; app.render();
}

// ---------- onderdelen: lijst en formulier ----------
const val = (d, f) => d?.[f.key] ?? '';
function renderEditor(kind) {
  const k = KINDS[kind], e = ui.edit;
  const field = (f) => `
    <div class="field ${e.bad === f.key ? 'invalid' : ''}"><label for="f-${f.key}">${f.label}${f.required || (f.options && f.options[0]) ? '' : ' <span class="af-opt">(optioneel)</span>'}</label>
    ${f.options ? `<select id="f-${f.key}" name="${f.key}" ${f.reshape ? 'data-reshape' : ''}>${f.options.map((o) => `<option value="${esc(o)}" ${val(e.data, f) === o ? 'selected' : ''}>${esc(o || 'Maak een keuze')}</option>`).join('')}</select>`
      : f.long ? `<textarea id="f-${f.key}" name="${f.key}" rows="${f.tall ? 16 : 6}" maxlength="${f.max}" placeholder="${esc(f.placeholder || '')}">${esc(val(e.data, f))}</textarea>`
      : `<input id="f-${f.key}" name="${f.key}" maxlength="${f.max}" placeholder="${esc(f.placeholder || '')}" value="${esc(val(e.data, f))}" autocomplete="off">`}${f.hint ? `<div class="field-hint">${esc(f.hint)}</div>` : ''}</div>`;
  // Accounts hebben veel vragen. De belangrijkste staan er meteen, de rest zit achter één knop.
  const all = fieldsOf(kind, e.data), first = kind === 'account' ? new Set(['type', 'name', all[2].key, 'action', 'notes']) : null;
  const shown = first ? all.filter((f) => first.has(f.key)) : all, more = all.filter((f) => !shown.includes(f));
  const open = ui.edit.more || more.some((f) => e.bad === f.key || val(e.data, f));
  return `
    <div class="af-card">
      <h3>${e.id ? 'Aanpassen' : `Nieuwe ${k.one}`.replace('Nieuwe account', 'Nieuw account')}</h3>
      <form data-form="item" data-kind="${kind}" novalidate>
        ${shown.map(field).join('')}
        ${more.length ? `<details class="af-more" ${open ? 'open' : ''}><summary>Meer invullen <span class="af-opt">(hoeft niet)</span>${iconSvg('chevron-down', 18)}</summary>${more.map(field).join('')}</details>` : ''}
        ${errorHtml()}
        <div class="af-row"><button class="btn btn-primary" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Bezig…' : 'Opslaan'}</button>
        <button type="button" class="btn btn-ghost" data-act="item-cancel">Annuleren</button></div>
      </form>
    </div>`;
}
function details(kind, d) {
  return fieldsOf(kind, d).filter((f) => d[f.key] && KINDS[kind].head(d) !== d[f.key]).map((f) => `<div class="af-detail"><dt>${f.label}</dt><dd>${esc(d[f.key])}</dd></div>`).join('');
}
// ---------- accounts: één vraag per keer ----------
const skipKey = () => `af_skip_${uid()}`; // alleen op dit apparaat, zodat een overgeslagen vraag niet terugkomt
const skipped = () => { try { return JSON.parse(localStorage.getItem(skipKey())) || []; } catch { return []; } };
const nextStep = () => { const have = new Set(ofKind('account').map((i) => i.data?.type)), skip = skipped(); return STEPS.find((x) => !have.has(x.type) && !skip.includes(x.type)); };
function renderStep(step) {
  const at = STEPS.indexOf(step), s = ui.step?.type === step.type ? ui.step : { data: {} }, have = new Set(ofKind('account').map((i) => i.data?.type));
  const field = (f) => `<div class="field ${s.bad === f.key ? 'invalid' : ''}"><label for="s-${f.key}">${f.label}</label>${f.options
    ? `<select id="s-${f.key}" name="${f.key}">${f.options.map((o) => `<option ${s.data[f.key] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
    : `<input id="s-${f.key}" name="${f.key}" maxlength="${f.max}" placeholder="${esc(f.placeholder || '')}" value="${esc(s.data[f.key])}" autocomplete="off" ${step.mode && f.required ? `inputmode="${step.mode}" autocapitalize="none"` : ''}>`}${f.hint && f.required ? `<div class="field-hint">${esc(f.hint)}</div>` : ''}</div>`;
  return `<section class="step" aria-labelledby="step-title"><div class="step-bar" role="img" aria-label="Vraag ${at + 1} van ${STEPS.length}">${STEPS.map((x, i) => `<i class="${have.has(x.type) ? 'done' : i === at ? 'now' : i < at ? 'skip' : ''}"></i>`).join('')}</div>
    <div class="step-text"><p class="step-count">Vraag ${at + 1} van ${STEPS.length}</p><h2 id="step-title" tabindex="-1">${step.title}</h2><p class="step-why">${step.why}</p></div>
    <form data-form="step" data-type="${step.type}" novalidate>${stepFields(step).map(field).join('')}${errorHtml()}
      <div class="step-go"><button class="btn btn-primary" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Bezig…' : 'Opslaan en verder'}</button><button type="button" class="btn btn-secondary" data-act="step-skip" data-type="${step.type}">Heb ik niet</button></div></form>
    <p class="step-safe">${iconSvg('info', 16)}<span>Schrijf nooit een wachtwoord of pincode op.</span></p></section>`;
}
function renderStepsDone() {
  const next = goals().find((g) => !g.done);
  return `<section class="step step-done"><div class="step-bar" aria-hidden="true">${STEPS.map(() => '<i class="done"></i>').join('')}</div><h2 id="step-title" tabindex="-1">Mooi, dit staat er goed bij.</h2>
    <p class="step-why">Je kunt altijd nog iets toevoegen of aanpassen.</p><div class="step-go"><a href="#" class="btn btn-primary" data-nav="${next ? next.nav : 'dashboard'}">${next ? `Verder met ${HINT[next.key]}` : 'Terug naar het huis'}</a></div></section>`;
}
function toStep() { app.render(); window.scrollTo(0, 0); const first = matchMedia('(pointer: fine)').matches && document.querySelector('[data-form="step"] input'); (first || document.getElementById('step-title'))?.focus({ preventScroll: true }); }
async function saveStep(form) {
  const step = STEPS.find((x) => x.type === form.dataset.type), fields = stepFields(step);
  const answers = Object.fromEntries(fields.map((f) => [f.key, form.elements[f.key].value.trim()]).filter(([, v]) => v)), data = { type: step.type, name: '', ...step.set, ...answers };
  ui.step = { type: step.type, data: answers, dirty: true }; ui.error = null;
  if (!data[fields[0].key]) { ui.step.bad = fields[0].key; ui.error = 'Vul dit nog in, of kies "Heb ik niet".'; return app.render(); }
  data.name = step.name(data).slice(0, 120);
  const secret = checkFields(data);
  if (secret) { ui.step.bad = secret.field; ui.error = `${secret.message} Dat slaan we bewust niet op. Schrijf alleen op waar iemand het kan vinden.`; return app.render(); }
  ui.busy = true; app.render();
  try { await putItem('account', data); ui.step = null; ui.stepsDone = !nextStep(); flashToast('Veilig opgeslagen.'); }
  catch (err) { ui.error = /STALE_KEY/.test(err.message) ? 'Je code is op een ander apparaat vernieuwd. Vergrendel en open opnieuw met de nieuwe code.' : 'Opslaan is niet gelukt. Je antwoord staat hier nog. Probeer het opnieuw.'; }
  ui.busy = false; if (ui.error) app.render(); else toStep();
}

export function renderKind(kind) {
  const g = gate(); if (g) return g;
  const k = KINDS[kind], items = ofKind(kind), editing = ui.edit?.kind === kind, step = kind === 'account' && !editing ? nextStep() : null;
  const row = (i) => {
    if (!i.data) return `<div class="af-item"><div class="af-item-head"><strong>Dit onderdeel kan niet worden geopend</strong></div></div>`;
    const open = ui.open[i.id];
    return `<div class="af-item ${open ? 'open' : ''}">
      <button type="button" class="af-item-head" data-act="toggle" data-id="${i.id}" aria-expanded="${!!open}"><strong>${esc(k.head(i.data))}</strong>
        ${k.badge(i.data) ? `<span class="af-badge">${esc(k.badge(i.data))}</span>` : ''}${iconSvg(open ? 'chevron-down' : 'chevron-right', 16)}</button>
      ${open ? `<div class="af-item-body"><dl>${details(kind, i.data)}</dl><div class="af-row">
        <button class="btn btn-secondary btn-sm" data-act="item-edit" data-id="${i.id}">Aanpassen</button>
        <button class="btn btn-danger-ghost btn-sm" data-act="item-delete" data-id="${i.id}">${ui.confirm === i.id ? 'Zeker weten? Klik nogmaals' : 'Verwijderen'}</button></div></div>` : ''}
    </div>`;
  };
  return `
    ${roomHeader(k.view, { kicker: k.plural, title: k.title, sub: kind === 'account' && !step ? 'Wat heb je, en wat moet ermee gebeuren?' : k.sub })}
    ${kind === 'account' && !editing ? (step ? renderStep(step) : ui.stepsDone ? renderStepsDone() : guide(kind)) : `${guide(kind)}<div class="af-tip">${iconSvg('info', 16)}<span>${esc(k.tip)}</span></div>`}
    ${kind === 'account' && !editing ? `${items.length ? `<h2 class="af-h2">Dit staat er al</h2>${items.map(row).join('')}` : ''}<p class="step-other"><button class="btn ${step || ui.stepsDone ? 'btn-secondary' : 'btn-primary'}" data-act="item-new" data-kind="account">${step ? 'Iets anders toevoegen' : 'Account toevoegen'}</button></p>` : editing ? renderEditor(kind) : `<p><button class="btn btn-primary" data-act="item-new" data-kind="${kind}">${k.one[0].toUpperCase()}${k.one.slice(1)} toevoegen</button></p>${startersHtml(kind)}`}
    ${kind === 'account' && !editing ? '' : items.length ? items.map(row).join('') : ui.edit ? '' : `<div class="empty-state">${esc(k.empty)}</div>`}`;
}

async function putItem(kind, data, id) {
  const row = { id: id || crypto.randomUUID(), kind, key_version: state.keyring.version };
  row.ciphertext = await cr.encryptItem(state.key, uid(), row, data);
  if (row.ciphertext.length > 200000) throw new Error('TOO_LONG');
  const q = id ? supabase.from('items').update({ ciphertext: row.ciphertext, key_version: row.key_version }).eq('id', id)
    : supabase.from('items').insert({ ...row, account_id: uid() });
  const { data: saved, error } = await q.select('id, kind, key_version, ciphertext, updated_at').single();
  if (error) throw error;
  state.rows = [...state.rows.filter((r) => r.id !== saved.id), saved];
  const at = state.items.findIndex((i) => i.id === saved.id), item = { ...saved, data };
  if (at >= 0) state.items[at] = item; else state.items.push(item);
  return saved.id;
}
const readForm = (form, kind) => Object.fromEntries(fieldsOf(kind, ui.edit.data).map((f) => [f.key, form.elements[f.key].value.trim()]).filter(([k, v]) => v || k === 'name'));

// Andere soort gekozen: het formulier krijgt de vragen die daarbij horen.
export function changeShape(el) {
  ui.edit.data = reshape({ ...ui.edit.data, type: el.value }); ui.edit.bad = null; ui.error = null; app.render(); document.getElementById(el.id)?.focus();
}
async function saveItem(form) {
  const kind = form.dataset.kind, data = readForm(form, kind), e = ui.edit;
  e.data = data; e.bad = null; ui.error = null;
  const missing = fieldsOf(kind, data).find((f) => f.required && !data[f.key]);
  if (missing) { e.bad = missing.key; ui.error = `Vul "${missing.label}" in.`; return app.render(); }
  const secret = checkFields(data);
  if (secret) { e.bad = secret.field; ui.error = `${secret.message} Dat slaan we bewust niet op. Haal het weg en schrijf op waar iemand het kan vinden. Klopt dit niet, formuleer het dan iets anders.`; return app.render(); }
  ui.busy = true; app.render();
  const before = litCount();
  try { const id = await putItem(kind, data, e.id); ui.edit = null; ui.open = { [id]: true }; const now = litCount(); if (now > before) { ui.justDone = kind; window.scrollTo(0, 0); } flashToast('Veilig opgeslagen.'); }
  catch (err) {
    if (/STALE_KEY/.test(err.message)) { ui.error = 'Je code is op een ander apparaat vernieuwd. Kopieer je tekst, vergrendel en open opnieuw met de nieuwe code.'; }
    else ui.error = err.message === 'TOO_LONG' ? 'Deze tekst is te lang. Verdeel hem over meerdere onderdelen.' : 'Opslaan is niet gelukt. Je tekst staat hier nog. Probeer het opnieuw.';
  }
  ui.busy = false; app.render();
}

// ---------- contacten ----------
const ownName = () => state.personalInfo.fullName || state.account.name;
function renderCard() {
  const c = ui.card, name = esc(c.contact.name);
  if (!c.code && !cr.canMakeCard(state.key)) return `
    ${roomHeader('contacten', { kicker: 'Codekaart', title: `Een kaart voor ${name}.` })}
    <div class="af-card af-narrow"><p>Open eerst je gegevens met je eigen persoonlijke code. Dat hoeft maar één keer. Daarna maken we de kaart vanzelf.</p>
      <form data-form="card-unlock" novalidate>${codeField('ck', 'Jouw persoonlijke code', cr.hasDigitCode(state.keyring.wrapped_key))}
        ${errorHtml()}<div class="af-row"><button class="btn btn-primary">Openen en kaart maken</button><button type="button" class="btn btn-ghost" data-act="card-cancel">Later</button></div></form>
    </div>`;
  if (!c.code) return `
    ${roomHeader('contacten', { kicker: 'Codekaart', title: `Een nieuwe kaart voor ${name}?` })}
    <div class="af-card af-narrow"><p>De vorige kaart van ${name} werkt daarna niet meer.</p>${errorHtml()}
      <div class="af-row"><button class="btn btn-primary" data-act="card-make">Maak een nieuwe kaart</button><button class="btn btn-ghost" data-act="card-cancel">Annuleren</button></div></div>`;
  return `
    ${roomHeader('contacten', { kicker: 'Codekaart', title: `Geef deze kaart aan ${name}.` })}
    <div class="af-card af-narrow">
      <div class="af-codecard" id="codecard">
        <div class="af-codecard-top">AfterFile codekaart voor ${name}</div>
        <div class="af-code" id="the-code">${esc(c.code)}</div>
        <p>Voor de gegevens van: ${esc(ownName())}<br>Gemaakt op: ${esc(formatDate(new Date()))}</p>
        <p class="af-codecard-help">Bewaar deze kaart goed. Is ${esc(ownName())} overleden? Ga naar afterfile.nl, kies "Voor naasten" en meld het overlijden met het e-mailadres ${esc(c.contact.email)}. Na controle krijg je een link. Met die link en deze code open je de gegevens. AfterFile vraagt nooit om deze code.</p>
      </div>
      <div class="af-row"><button class="btn btn-primary" data-act="card-send" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Bezig…' : `Verstuur naar ${name}`}</button>
        <button class="btn btn-secondary" data-act="card-print" ${ui.busy ? 'disabled' : ''}>Kaart printen</button></div>
      <p class="af-note">We mailen de kaart naar <strong>${esc(c.contact.email)}</strong>. Klopt dat adres? De code gaat dan via ons mailbedrijf, dat een kopie van de mail bewaart. Met alleen de code kan niemand iets openen. Wil je dat niemand anders de code ziet, print de kaart dan en geef hem zelf.</p>
      ${errorHtml()}
      <div class="af-row"><button class="btn btn-secondary" data-act="card-done" ${ui.busy ? 'disabled' : ''}>${c.saved ? 'Klaar' : 'Ik geef hem zelf'}</button>
      ${c.saved ? '' : '<button class="btn btn-ghost" data-act="card-cancel">Annuleren</button>'}</div>
    </div>`;
}
const printCard = () => { document.body.classList.add('print-card'); window.print(); document.body.classList.remove('print-card'); };
// Eerst vastleggen, dan pas mailen, printen of delen: zo wordt er nooit een kaart uitgedeeld die niet werkt.
async function useCard(then) {
  const c = ui.card;
  if (!c.saved) {
    ui.busy = true; ui.error = null; app.render();
    const { data, error } = await supabase.rpc('set_contact_card', { p_contact: c.contact.id, p_version: c.version, p_wrapped: c.sealed.wrapped_key, p_kek: c.sealed.sealed_kek });
    ui.busy = false;
    if (error) { ui.error = /STALE_KEY/.test(error.message) ? 'Je eigen code is op een ander apparaat vernieuwd. Vernieuw de pagina en maak de kaart opnieuw. Gebruik deze code niet.' : 'Opslaan is niet gelukt. Deze kaart werkt nog niet, dus geef hem nog niet door. Probeer het opnieuw.'; return app.render(); }
    state.cards = [...state.cards.filter((x) => x.contact_id !== c.contact.id), { ...c.sealed, key_version: c.version, created_at: data }]; if (state.cards.length === 1) ui.justDone = 'contact'; c.saved = true; app.render();
  }
  return then(c);
}
async function makeCard() { // de code wordt hier gemaakt en ingevuld; de accounthouder hoeft niets te typen
  const c = ui.card; ui.error = null;
  try { const code = await cr.generateCode(), version = state.keyring.version; Object.assign(c, { sealed: await cr.createCard(state.key, code, uid(), c.contact.id, version), version, code }); }
  catch (e) { console.error(e); ui.card = null; flashToast('De kaart kon niet worden gemaakt. Vernieuw de pagina en probeer het opnieuw.'); }
  app.render(); window.scrollTo(0, 0);
}
// Eerste kaart: meteen maken. Is er al een kaart, dan eerst waarschuwen dat de oude vervalt.
async function startCard(contact) {
  ui.card = { contact }; ui.error = null;
  if (cr.canMakeCard(state.key) && !cardOf(contact.id)) return makeCard();
  app.render(); window.scrollTo(0, 0);
}
function cardStatus(c) {
  const card = cardOf(c.id);
  return card ? `<p class="af-cardstate ok">${iconSvg('check', 15)} Codekaart gemaakt op ${esc(formatDate(new Date(card.created_at)))}</p>` : `<p class="af-cardstate">${iconSvg('info', 15)} Heeft nog geen codekaart</p>`;
}
export function renderContacts() {
  if (ui.card) return renderCard();
  const list = state.contacts, f = ui.contactForm;
  return `
    ${roomHeader('contacten', { kicker: 'Contacten', title: 'Vertrouwde contacten.', sub: 'Zij kunnen na je overlijden een melding doen en de gegevens opvragen.' })}
    ${guide('contact')}
    <div class="af-tip">${iconSvg('key', 16)}<span>Geef elk contact een eigen codekaart. Die werkt alleen samen met de link die wij sturen nadat een overlijden is gecontroleerd. Kies bij voorkeur minstens twee contacten.</span></div>
    ${list.map((c) => `<div class="af-item"><div class="af-item-head"><strong>${esc(c.name)}</strong><span class="af-badge">${esc(c.relationship || 'Contact')}</span></div>
      <div class="af-item-body"><p>${esc(c.email)}${c.invited_at ? '' : ' · nog geen e-mail ontvangen'}</p>${cardStatus(c)}<div class="af-row">
      <button class="btn ${cardOf(c.id) ? 'btn-secondary' : 'btn-primary'} btn-sm" data-act="card-new" data-id="${c.id}">${cardOf(c.id) ? 'Nieuwe kaart maken' : 'Codekaart maken'}</button>
      ${c.invited_at ? '' : `<button class="btn btn-secondary btn-sm" data-act="contact-invite" data-id="${c.id}">E-mail sturen</button>`}
      <button class="btn btn-danger-ghost btn-sm" data-act="contact-delete" data-id="${c.id}">${ui.confirm === c.id ? 'Zeker weten? Klik nogmaals' : 'Verwijderen'}</button></div></div></div>`).join('')}
    ${ui.contactRemoved ? `<div class="af-tip af-warn">${iconSvg('info', 16)}<span>De codekaart van deze persoon werkt niet meer. Kent deze persoon ook jouw eigen code? Maak dan een <a href="#" data-nav="code">nieuwe code</a>.</span></div>` : ''}
    ${list.length >= 5 ? '<p class="af-note">Je hebt het maximum van 5 contacten bereikt.</p>' : f || !list.length ? `
    <div class="af-card"><h3>Contact toevoegen</h3><form data-form="contact" novalidate>
      <div class="field"><label for="c-name">Naam</label><input id="c-name" name="name" maxlength="120" value="${esc(f?.name)}" autocomplete="off"></div>
      <div class="field"><label for="c-email">E-mailadres</label><input id="c-email" name="email" type="email" maxlength="254" value="${esc(f?.email)}" autocomplete="off"></div>
      <div class="field"><label for="c-rel">Wie is dit van jou? <span class="af-opt">(optioneel)</span></label><select id="c-rel" name="relationship"><option value="">Maak een keuze</option>${RELATIONS.map((x) => `<option ${f?.relationship === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      ${errorHtml()}<p class="af-note">In de volgende stap maken we de codekaart en kun je hem meteen versturen.</p>
      <div class="af-row"><button class="btn btn-primary" ${ui.busy ? 'disabled' : ''}>Contact opslaan</button>${list.length ? '<button type="button" class="btn btn-ghost" data-act="contact-cancel">Annuleren</button>' : ''}</div></form></div>`
    : '<p><button class="btn btn-primary" data-act="contact-new">Contact toevoegen</button></p>'}`;
}
const RELATIONS = ['Partner', 'Kind', 'Ouder', 'Broer of zus', 'Ander familielid', 'Vriend of vriendin', 'Executeur', 'Notaris of adviseur'];
const markInvited = (id) => { const c = state.contacts.find((x) => x.id === id); if (c) c.invited_at = new Date().toISOString(); };
async function invite(id) { // uitleg zonder code
  const r = await callFunction('invite-contact', { contact_id: id });
  if (r.ok) markInvited(id);
  return r.ok;
}
async function saveContact(form) {
  const f = ui.contactForm = { name: form.name.value.trim(), email: form.email.value.trim().toLowerCase(), relationship: form.relationship.value.trim() };
  ui.error = null;
  if (!form.elements.name.value.trim()) ui.error = 'Vul een naam in.';
  else if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(f.email)) ui.error = 'Vul een geldig e-mailadres in.';
  else if (f.email === state.account.email.toLowerCase()) ui.error = 'Dit is je eigen e-mailadres. Kies iemand anders.';
  if (ui.error) return app.render();
  ui.busy = true; app.render();
  const { data, error } = await supabase.from('trusted_contacts').insert({ account_id: uid(), ...f }).select('id, name, email, relationship, invited_at').single();
  ui.busy = false;
  if (error) { ui.error = error.code === '23505' ? 'Dit e-mailadres staat er al bij.' : 'Opslaan is niet gelukt. Probeer het opnieuw.'; return app.render(); }
  state.contacts.push(data); ui.contactForm = null; app.render();
  if (state.keyring && cr.canMakeCard(state.key) && state.view === 'contacten') { flashToast(`${data.name} is toegevoegd.`); return startCard(data); } // uitleg en kaart gaan samen in één mail
  flashToast(await invite(data.id) ? `${data.name} is toegevoegd en heeft een e-mail gekregen.` : `${data.name} is toegevoegd, maar de e-mail is niet verstuurd.`);
  if (state.keyring && state.view === 'contacten') await startCard(data); else app.render();
}

// ---------- mijn gegevens ----------
export const infoComplete = () => !!(state.personalInfo.fullName && state.personalInfo.birthDate);
export function renderPersonalInfo() {
  const p = ui.infoDraft ?? state.personalInfo;
  return `${roomHeader('gegevens', { kicker: 'Mijn gegevens', title: 'Wie ben je?', sub: 'We gebruiken dit alleen om een akte van overlijden met jouw account te vergelijken.' })}
    <div class="af-card af-narrow"><form data-form="info" novalidate>
      <div class="field"><label for="pi-n">Volledige naam, zoals in je paspoort</label><input id="pi-n" name="fullName" maxlength="160" value="${esc(p.fullName)}" autocomplete="name"></div>
      <div class="field"><label id="birth-label" for="b-day">Geboortedatum</label>${dateField(p.birthDate)}</div>
      ${errorHtml()}<button class="btn btn-primary">Opslaan</button></form>
      <p class="af-note">Deze twee gegevens kan AfterFile lezen. Een kopie van je paspoort vragen we niet.</p></div>`;
}
async function saveInfo(form) {
  const fullName = form.fullName.value.trim(), part = (n) => form.elements[n].value, iso = `${part('year')}-${part('month')}-${part('day')}`;
  const d = new Date(`${iso}T00:00:00Z`); ui.error = null;
  ui.infoDraft = { fullName, birthDate: iso };
  if (!fullName) ui.error = 'Vul je volledige naam in.';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || isNaN(d) || d.toISOString().slice(0, 10) !== iso || d > new Date() || d.getUTCFullYear() < 1900) ui.error = part('year') && part('month') && part('day') ? 'Deze datum bestaat niet. Kijk de dag en de maand nog eens na.' : 'Kies een dag, een maand en een jaar.';
  if (ui.error) return app.render();
  const { error } = await supabase.from('profiles').update({ full_name: fullName, birth_date: iso }).eq('id', uid());
  if (error) { ui.error = 'Opslaan is niet gelukt.'; return app.render(); }
  state.personalInfo = ui.infoDraft; ui.infoDraft = null;
  flashToast('Opgeslagen.'); state.view = 'dashboard'; app.render();
}

// ---------- dashboard ----------
const count = (k) => state.rows.filter((i) => i.kind === k).length;
const goals = () => [
  { key: 'gegevens', nav: 'gegevens', done: infoComplete(), window: 'Wie ik ben', label: 'Vul je naam en geboortedatum in', why: 'Zo weten we zeker dat een akte bij jou hoort.', go: 'Invullen' },
  { key: 'code', nav: 'code', done: !!state.keyring, window: 'Persoonlijke code', label: 'Maak je persoonlijke code', why: 'Dit is de sleutel van de voordeur. Daarna kun je alles veilig vastleggen.', go: 'Naar mijn code' },
  { key: 'account', nav: 'accounts', done: count('account') > 0, window: 'Accounts', label: 'Voeg je eerste account toe', why: 'Begin met je e-mail. Daar komt vaak alles binnen.', go: 'Naar accounts' },
  { key: 'contact', nav: 'contacten', done: state.contacts.some((c) => cardOf(c.id)), window: 'Contacten', label: state.contacts.length ? 'Geef je contact een codekaart' : 'Kies een vertrouwd contact', why: state.contacts.length ? 'Zonder kaart kan je contact straks niets openen.' : 'Zonder contact kan niemand straks bij je gegevens.', go: 'Naar contacten' },
  { key: 'instruction', nav: 'instructies', extra: true, done: count('instruction') > 0, window: 'Instructies', label: 'Schrijf op wie ze als eerste moeten bellen', why: 'In de eerste week scheelt dit je naasten het meeste zoekwerk.', go: 'Naar instructies' },
  { key: 'wish', nav: 'wensen', extra: true, done: count('wish') > 0, window: 'Wensen', label: 'Leg één wens vast', why: 'Een lied, een plek, een kledingstuk. Klein mag ook.', go: 'Naar wensen' },
  { key: 'letter', nav: 'brieven', extra: true, done: count('letter') > 0, window: 'Brieven', label: 'Schrijf een brief aan iemand', why: 'Drie zinnen zijn genoeg. Je kunt hem altijd aanpassen.', go: 'Naar brieven' },
];
// Eén regel met een suggestie, alleen vlak nadat iemand iets voor het eerst heeft afgerond. Geen verplichte route.
const HINT = { gegevens: 'je gegevens', code: 'je code', account: 'je accounts', contact: 'een vertrouwd contact', instruction: 'instructies voor je naasten', wish: 'een wens', letter: 'een brief' };
function guide(key) {
  if (ui.justDone !== key || ui.edit || ui.contactForm || ui.card) return '';
  const all = goals(), next = all.find((g) => !g.done), basis = all.every((g) => g.done || g.extra);
  const text = !next ? 'Alles is geregeld.' : basis ? 'Je basis staat. De rest mag wanneer je wilt.' : 'Goed bezig.';
  return `<p class="guide">${iconSvg('check', 16)}<span>${text} <a href="#" data-nav="${next ? next.nav : 'overzicht'}">${next ? `${basis ? 'Misschien nog' : 'Verder met'} ${HINT[next.key]}` : 'Bekijk je overzicht'}${iconSvg('chevron-right', 14)}</a></span></p>`;
}
const part = (g) => ({ label: g.window, lit: g.done, nav: g.nav });
// Kop van een onderdeel, met het kleine huis ernaast om je te oriënteren.
function roomHeader(nav, opts) {
  const all = goals(), door = all.find((g) => g.key === 'code');
  return `<div class="room-head">${pageHeader(opts)}${renderMiniHouse(all.filter((g) => g !== door).map(part), part(door), nav)}</div>`;
}
const litCount = () => goals().filter((g) => g.done).length;
export function renderDashboard() {
  const r = state.openReport, all = goals(), door = all.find((g) => g.key === 'code'), rooms = all.filter((g) => g !== door);
  const lit = all.filter((g) => g.done).length, next = all.find((g) => !g.done), basis = all.every((g) => g.done || g.extra);
  const card = (icon, title, text, nav) => `<a href="#" class="af-tile" data-nav="${nav}">${iconSvg(icon, 20)}<strong>${title}</strong><span>${text}</span></a>`;
  const first = (state.personalInfo.fullName || state.account.name).split(' ')[0];
  const last = state.rows.map((i) => i.updated_at).filter(Boolean).sort().at(-1);
  return `
    ${r ? `<div class="af-alert" role="alert"><h3>Er loopt een overlijdensmelding voor jouw account</h3>
      <p>${esc(r.reporter_name)} deed deze melding op ${esc(formatDate(new Date(r.created_at)))}. Zonder reactie kunnen je versleutelde gegevens vanaf ${esc(formatDate(new Date(r.earliest_release_at)))} worden gedeeld.</p>
      <button class="btn btn-primary" data-act="report-cancel">Dit klopt niet, stop de melding</button></div>` : ''}
    <section class="home">
      <div class="home-text">
        <h1>Welkom, ${esc(first)}.</h1>
        <p class="home-sub">${!next ? 'Alle lampen branden. Je basis staat, en meer dan dat.' : basis ? 'Je basis staat. Wat je nu toevoegt, maakt het persoonlijk.' : lit ? `${lit} van de 7 lampen ${lit === 1 ? 'brandt' : 'branden'}. Zo weten je naasten straks de weg.` : 'Steek de eerste lamp aan. Zo weten je naasten straks de weg.'}</p>
        ${next ? `<div class="next"><span class="next-kicker">Volgende stap</span><h2>${next.label}</h2><p>${next.why}</p><a href="#" class="btn btn-light" data-nav="${next.nav}">${next.go}</a></div>`
      : `<div class="next"><span class="next-kicker">Eens per jaar</span><h2>Loop alles nog eens na</h2><p>${last ? `Je paste voor het laatst iets aan op ${esc(formatDate(new Date(last)))}.` : 'Kijk of alles nog klopt.'}</p><a href="#" class="btn btn-light" data-nav="overzicht">Bekijk mijn overzicht</a></div>`}
      </div>
      ${renderHouse(rooms.map(part), part(door))}
    </section>
    ${renderMigration()}
    ${!basis ? `<div class="af-card"><h3>Nog te doen</h3><ol class="af-steps">${all.filter((g) => !g.extra).map((g) => `<li class="${g.done ? 'done' : ''}">${g.done ? `${iconSvg('check', 16)}<span>${g.label}</span>` : `<a href="#" data-nav="${g.nav}">${g.label}</a>`}</li>`).join('')}</ol></div>` : ''}
    <div class="af-tiles">
      ${Object.entries(KINDS).map(([key, k]) => card(k.icon, k.plural, count(key) ? `${count(key)} vastgelegd` : 'Nog leeg', k.view)).join('')}
      ${card('users', 'Contacten', state.contacts.length ? `${state.contacts.length} van 5` : 'Nog leeg', 'contacten')}
      ${card('key', 'Persoonlijke code', !state.keyring ? 'Nog niet gemaakt' : state.key ? 'Geopend op dit apparaat' : 'Vergrendeld', 'code')}
    </div>`;
}

// ---------- overzicht (ook gebruikt door nabestaanden) ----------
export function overviewHtml(items) {
  const bad = items.filter((i) => !i.data).length;
  const order = { 'Eerste week': 0, 'Eerste maand': 1, Later: 2 };
  return ['instruction', 'wish', 'account', 'letter'].map((kind) => {
    let list = ofKind(kind, items).filter((i) => i.data);
    if (kind === 'instruction') list = [...list].sort((a, b) => (order[a.data.when] ?? 3) - (order[b.data.when] ?? 3));
    return list.length ? `<section class="af-ov ${kind === 'letter' ? 'af-letters' : ''}"><h2>${KINDS[kind].plural}</h2>${list.map((i) => `<article><h3>${esc(KINDS[kind].head(i.data))}</h3><dl>${details(kind, i.data)}</dl></article>`).join('')}</section>` : '';
  }).join('') + (bad ? `<p class="field-error">${bad} onderdeel/onderdelen konden niet worden geopend.</p>` : '');
}
export function renderOverview() {
  const g = gate(); if (g) return g;
  return `<div class="af-noprint">${pageHeader({ kicker: 'Overzicht', title: 'Alles op een rij.', sub: 'Een geprint overzicht is voor iedereen leesbaar. Bewaar het zorgvuldig.' })}
    <p><button class="btn btn-primary" data-act="print">Printen of als PDF bewaren</button></p></div>
    <div class="af-card"><p>Overzicht van <strong>${esc(state.personalInfo.fullName || state.account.name)}</strong>, ${esc(formatDate(new Date()))}</p>${overviewHtml(state.items) || '<p>Nog niets vastgelegd.</p>'}</div>`;
}

// ---------- oude gegevens overzetten ----------
const isSecret = (key) => /password|pin/i.test(key);
function convert(a) {
  const x = a.extra || {}, rest = Object.entries(x).filter(([k]) => !isSecret(k) && !['loginEmail', 'url', 'provider', 'platform', 'bankName', 'registrar', 'app'].includes(k)).map(([, v]) => v);
  const types = { email: 'E-mail', bank: 'Bank', crypto: 'Crypto', broker: 'Beleggen', pension: 'Pensioen', website: 'Website of domein', domain: 'Website of domein', cloud: 'Cloudopslag', 'password-manager': 'Wachtwoordmanager', phone: 'Telefoon of computer', laptop: 'Telefoon of computer' };
  return { name: (a.name || a.type_label || 'Zonder naam').slice(0, 120), type: types[a.type_key] || 'Overig', username: (x.loginEmail || '').slice(0, 200), where: (x.url || x.provider || x.platform || x.bankName || x.registrar || x.app || '').slice(0, 200), action: 'Nog niet besloten',
    notes: [a.description, a.location && `Locatie: ${a.location}`, ...rest, a.notes].filter(Boolean).join('\n').slice(0, 4000) };
}
function renderMigration() {
  const l = state.legacy; if (!l) return '';
  const secrets = l.assets.filter((a) => Object.entries(a.extra || {}).some(([k, v]) => isSecret(k) && v));
  const stuck = ui.migrate?.stuck ?? [];
  return `<div class="af-card af-attention"><h3>Zet je oude gegevens over</h3>
    <p>Je hebt nog gegevens uit de vorige versie (${[l.assets.length && `${l.assets.length} bezitting(en)`, l.instructions && 'je instructies', l.contacts.length && !state.contacts.length && `${l.contacts.length} contact(en)`].filter(Boolean).join(', ')}). Die staan nog leesbaar opgeslagen. Na het overzetten zijn ze versleuteld en verwijderen we de oude versie.</p>
    ${secrets.length ? `<p><strong>Wachtwoorden en codes gaan niet mee</strong> en worden verwijderd bij: ${secrets.map((a) => esc(a.name)).join(', ')}. Zet ze eerst in een wachtwoordmanager: ${secrets.map((a) => `<button class="af-link" data-act="legacy-show" data-id="${a.id}">toon ${esc(a.name)}</button>`).join(' ')}</p>
      ${ui.migrate?.show ? `<p class="af-code-input">${secrets.filter((a) => a.id === ui.migrate.show).flatMap((a) => Object.entries(a.extra).filter(([k]) => isSecret(k)).map(([, v]) => esc(v))).join('<br>')}</p>` : ''}
      <label class="af-check"><input type="checkbox" id="mig-ok"> <span>Ik heb deze wachtwoorden ergens anders bewaard of niet meer nodig.</span></label>` : ''}
    ${stuck.length ? `<p class="field-error">Niet overgezet, omdat er een geheim in de tekst lijkt te staan: ${stuck.map((s) => esc(s.name)).join(', ')}.</p>${stuck.map((s) => s.id ? `<button class="btn btn-danger-ghost btn-sm" data-act="legacy-delete" data-id="${s.id}">${ui.confirm === s.id ? 'Zeker weten? Klik nogmaals' : `Verwijder ${esc(s.name)}`}</button>` : `<button class="btn btn-danger-ghost btn-sm" data-act="legacy-delete" data-id="instructions">${ui.confirm === 'instructions' ? 'Zeker weten? Klik nogmaals' : 'Verwijder oude instructies'}</button><pre class="af-old">${esc(l.instructions)}</pre>`).join('')}` : ''}
    ${errorHtml()}
    ${state.key ? `<button class="btn btn-primary" data-act="legacy-move" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'Bezig…' : 'Nu overzetten'}</button>` : `<a href="#" class="btn btn-primary" data-nav="${state.keyring ? 'accounts' : 'code'}">${state.keyring ? 'Open eerst je gegevens' : 'Maak eerst je persoonlijke code'}</a>`}</div>`;
}
async function migrate() {
  const l = state.legacy, box = document.getElementById('mig-ok');
  if (box && !box.checked) { ui.error = 'Bevestig eerst dat je de wachtwoorden hebt bewaard of niet meer nodig hebt.'; return app.render(); }
  ui.busy = true; ui.error = null; const stuck = []; app.render();
  try {
    for (const a of [...l.assets]) { // per stuk: eerst versleuteld opslaan, dan pas de oude versie verwijderen
      const data = convert(a);
      if (checkFields(data)) { stuck.push({ id: a.id, name: a.name }); continue; }
      await putItem('account', data);
      const { error } = await supabase.from('assets').delete().eq('id', a.id); if (error) throw error;
      l.assets = l.assets.filter((x) => x.id !== a.id);
    }
    const clear = { street: '', postal_code: '', city: '', phone: '' };
    if (l.instructions) {
      const data = { title: 'Instructies uit de vorige versie', when: 'Eerste week', text: l.instructions };
      if (checkFields(data)) stuck.push({ name: 'je oude instructies' });
      else { await putItem('instruction', data); clear.instructions = ''; }
    }
    const up = await supabase.from('profiles').update(clear).eq('id', uid()); if (up.error) throw up.error;
    if (clear.instructions === '') { l.instructions = ''; state.account.oldInstructions = ''; }
    // Contacten: een oude regel gaat pas weg als het contact echt is overgezet of er al stond.
    const have = new Set(state.contacts.map((c) => c.email.toLowerCase())); let left = 0;
    for (const c of l.contacts) {
      const email = (c.email || '').trim().toLowerCase();
      if (!email || have.has(email)) continue;
      if (state.contacts.length >= 5) { left++; continue; }
      const { data, error } = await supabase.from('trusted_contacts').insert({ account_id: uid(), name: (c.name || email).slice(0, 120), email, relationship: (c.relationship || '').slice(0, 80) }).select('id, name, email, relationship, invited_at').single();
      if (error) throw error;
      have.add(email); state.contacts.push(data);
    }
    if (!left) { const del = await supabase.from('contacts').delete().eq('account_id', uid()); if (del.error) throw del.error; }
    l.contacts = [];
    if (!l.assets.length && !l.instructions) { await supabase.from('vault_data').delete().eq('user_id', uid()); state.legacy = null; }
    flashToast(stuck.length ? 'Deels overgezet. Kijk hieronder wat nog aandacht vraagt.' : 'Alles is versleuteld overgezet.');
  } catch (e) { console.error(e); ui.error = 'Niet alles is overgezet. Wat al klaar is, is veilig bewaard. Probeer het opnieuw.'; }
  ui.migrate = { stuck }; ui.busy = false; app.render();
}

// ---------- handelingen ----------
const twice = (id, fn) => { if (ui.confirm === id) { ui.confirm = null; return fn(); } ui.confirm = id; app.render(); };
const editSafe = () => (ui.card?.code && !ui.card.saved ? window.confirm('Deze codekaart is nog niet opgeslagen en werkt dan niet. Toch verdergaan?') : !(ui.edit?.dirty || ui.step?.dirty) || window.confirm('Je hebt niet-opgeslagen tekst. Toch verdergaan?'));
export { editSafe };
const leaveEditor = () => !ui.edit?.dirty || window.confirm('Je hebt niet-opgeslagen tekst. Toch verdergaan?'); // een half ingevulde vraag blijft gewoon staan

export const actions = {
  'code-new': async () => { ui.error = null; ui.code = { mode: 'setup', code: await cr.generateCode() }; app.render(); },
  'code-rotate': async () => { ui.error = null; if (state.items.some((i) => !i.data)) { ui.error = 'Een onderdeel kan niet worden geopend. Verwijder dat eerst, of neem contact op.'; return app.render(); } ui.code = { mode: 'rotate', code: await cr.generateCode() }; app.render(); },
  'code-cancel': () => { ui.code = null; ui.error = null; app.render(); },
  'code-copy': () => navigator.clipboard.writeText(ui.code.code).then(() => flashToast('Gekopieerd. Wis je klembord als je hem hebt opgeslagen.'), () => flashToast('Kopiëren lukt niet. Schrijf de code over.')),
  'code-print': () => printCard(),
  'card-new': (el) => { ui.error = null; if (!state.keyring) { state.view = 'code'; flashToast('Maak eerst je eigen persoonlijke code.'); return app.render(); } return startCard(state.contacts.find((c) => c.id === el.dataset.id)); },
  'card-make': () => makeCard(),
  'card-cancel': () => { ui.card = null; ui.error = null; app.render(); },
  'card-print': () => useCard(printCard),
  'card-send': () => useCard(async (c) => {
    ui.busy = true; app.render();
    const r = await callFunction('invite-contact', { contact_id: c.contact.id, code: c.code });
    ui.busy = false;
    if (r.ok) { markInvited(c.contact.id); ui.card = null; flashToast(`De codekaart is verstuurd naar ${c.contact.email}.`); }
    else ui.error = r.data?.error === 'rate' ? 'Je hebt vandaag al veel mails verstuurd. Print de kaart, of maak morgen een nieuwe.' : 'De mail is niet verstuurd. De kaart zelf werkt wel. Probeer het opnieuw of print hem.';
    app.render();
  }),
  'card-done': () => useCard(async (c) => { ui.card = null; app.render(); if (!c.contact.invited_at) await invite(c.contact.id); app.render(); flashToast(`De codekaart voor ${c.contact.name} is actief.`); }),
  lock: () => { lock(); ui.remembered = false; app.render(); },
  print: () => window.print(),
  toggle: (el) => { ui.open[el.dataset.id] = !ui.open[el.dataset.id]; ui.confirm = null; app.render(); },
  'step-skip': (el) => { try { localStorage.setItem(skipKey(), JSON.stringify([...new Set([...skipped(), el.dataset.type])])); } catch { /* privévenster: dan komt de vraag later terug */ } ui.step = null; ui.error = null; ui.stepsDone = !nextStep(); toStep(); },
  'item-new': (el) => { ui.error = null; ui.edit = { kind: el.dataset.kind, id: null, data: {} }; app.render(); },
  'item-start': (el) => { const kind = el.dataset.kind; ui.error = null; ui.edit = { kind, id: null, data: { ...STARTERS[kind][Number(el.dataset.i)][1] } }; app.render();
    [...document.querySelectorAll('[data-form="item"] input, [data-form="item"] textarea')].find((x) => !x.value)?.focus(); },
  'item-edit': (el) => { if (!leaveEditor()) return; const i = state.items.find((x) => x.id === el.dataset.id); ui.error = null; ui.edit = { kind: i.kind, id: i.id, data: { ...i.data } }; app.render(); window.scrollTo(0, 0); },
  'item-cancel': () => { if (!leaveEditor()) return; ui.edit = null; ui.error = null; app.render(); },
  'item-delete': (el) => twice(el.dataset.id, async () => {
    const { error } = await supabase.from('items').delete().eq('id', el.dataset.id);
    if (error) return flashToast('Verwijderen is niet gelukt.');
    state.rows = state.rows.filter((r) => r.id !== el.dataset.id); state.items = state.items.filter((r) => r.id !== el.dataset.id); app.render(); flashToast('Verwijderd.');
  }),
  'contact-new': () => { ui.contactForm = {}; ui.error = null; app.render(); },
  'contact-cancel': () => { ui.contactForm = null; ui.error = null; app.render(); },
  'contact-invite': async (el) => { el.disabled = true; flashToast(await invite(el.dataset.id) ? 'E-mail verstuurd.' : 'Versturen is niet gelukt.'); app.render(); },
  'contact-delete': (el) => twice(el.dataset.id, async () => {
    const { error } = await supabase.from('trusted_contacts').delete().eq('id', el.dataset.id);
    if (error) return flashToast('Verwijderen is niet gelukt.');
    state.contacts = state.contacts.filter((c) => c.id !== el.dataset.id); state.cards = state.cards.filter((c) => c.contact_id !== el.dataset.id); ui.contactRemoved = !!state.keyring; app.render();
  }),
  'report-cancel': async () => { const { data, error } = await supabase.rpc('cancel_my_report'); if (error || !data) return flashToast('Stoppen is niet gelukt. Mail direct naar info@afterfile.nl.', 10000); state.openReport = null; app.render(); flashToast('De melding is gestopt. Er wordt niets gedeeld.'); },
  'legacy-move': migrate,
  'legacy-show': (el) => { ui.migrate = { ...ui.migrate, show: ui.migrate?.show === el.dataset.id ? null : el.dataset.id }; app.render(); },
  'legacy-delete': (el) => twice(el.dataset.id, async () => {
    const id = el.dataset.id, l = state.legacy;
    const { error } = id === 'instructions' ? await supabase.from('profiles').update({ instructions: '' }).eq('id', uid()) : await supabase.from('assets').delete().eq('id', id);
    if (error) return flashToast('Verwijderen is niet gelukt.');
    if (id === 'instructions') { l.instructions = ''; state.account.oldInstructions = ''; } else l.assets = l.assets.filter((a) => a.id !== id);
    ui.migrate = { stuck: (ui.migrate?.stuck ?? []).filter((s) => (s.id || 'instructions') !== id) };
    if (!l.assets.length && !l.instructions && !l.contacts.length) { await supabase.from('vault_data').delete().eq('user_id', uid()); state.legacy = null; }
    app.render();
  }),
};
export const forms = {
  'card-unlock': async (form) => {
    const input = form.code.value; ui.error = null;
    try {
      state.key = await cr.openKeyring(input, uid(), state.keyring);
      if (await cr.recallKey(uid())) await cr.rememberKey(uid(), state.keyring.version, state.key).catch(() => {}); // was dit apparaat onthouden, dan blijft dat zo
      await decryptAll();
    } catch (e) { ui.error = e instanceof cr.CodeError ? e.message : 'Openen is niet gelukt. Vernieuw de pagina en probeer het opnieuw.'; return app.render(); }
    if (cardOf(ui.card.contact.id)) app.render(); else await makeCard();
  },
  'code-confirm': finishCode, item: saveItem, step: saveStep, contact: saveContact, info: saveInfo,
  unlock: async (form) => {
    const input = form.code.value, remember = !(ui.shared = form.shared.checked); ui.error = null;
    try {
      state.key = await cr.openKeyring(input, uid(), state.keyring); ui.remembered = remember;
      if (remember) await cr.rememberKey(uid(), state.keyring.version, state.key).catch(() => { ui.remembered = false; });
      await decryptAll();
    } catch (e) { state.key = null; ui.error = e instanceof cr.CodeError ? e.message : 'Openen is niet gelukt. Vernieuw de pagina en probeer het opnieuw.'; }
    app.render();
  },
  reset: async (form) => {
    if (form.word.value.trim().toUpperCase() !== 'WISSEN') return flashToast('Typ het woord WISSEN om te bevestigen.');
    const { error } = await supabase.rpc('reset_content');
    if (error) return flashToast('Wissen is niet gelukt.');
    lock(); Object.assign(state, { keyring: null, cards: [], rows: [], items: emptyData().items }); flashToast('Alles is gewist.'); app.render();
  },
};

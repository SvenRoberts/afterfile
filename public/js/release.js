// Voor naasten (melden en openen) en voor beheer (controleren en vrijgeven).
import * as cr from './crypto.js';
import { app, callFunction, codeField, esc, flashToast, formatDate, pageHeader, renderSiteFooter, state, supabase, toNlDate, ui } from './core.js';
import { publicNav } from './public.js';
import { overviewHtml } from './content.js';
import { renderBusiness, renderFigures } from './admin.js';
import { renderPartners } from './partners.js';

const wrap = (body) => `<div class="af-noprint">${publicNav()}</div><main class="page"><div class="container af-public">${body}</div></main><div class="af-noprint">${renderSiteFooter()}</div>`;
const err = (r) => (r.error ? `<p class="field-error" role="alert">${esc(r.error)}</p>` : '');
const REASONS = { rate: 'Er zijn te veel pogingen gedaan. Probeer het over een uur opnieuw.', token: 'Deze link is verlopen of al gebruikt. Vraag een nieuwe aan.', file: 'Kies een foto of een PDF van de akte, van maximaal 5 MB.',
  exists: 'Er loopt al een melding voor deze persoon. Je hoeft niets meer te doen.', network: 'Geen verbinding. Controleer je internet en probeer het opnieuw.' };
const reason = (res) => REASONS[res.data?.error] || 'Er ging iets mis. Probeer het later opnieuw of mail info@afterfile.nl.';

// ---------- melden ----------
export function renderReport() {
  const r = ui.report;
  if (r.done) return wrap(`${pageHeader({ kicker: 'Voor naasten', title: 'Je melding is ontvangen.' })}<div class="af-card">
    <p>Twee medewerkers controleren de melding en de akte. De gegevens kunnen op zijn vroegst op <strong>${esc(formatDate(new Date(r.done)))}</strong> beschikbaar komen. Je krijgt dan een e-mail.</p>
    <p>Zoek intussen je codekaart op. Die kreeg je van de overledene. Je hebt hem straks nodig om de gegevens te lezen. AfterFile bewaart de code niet.</p></div>`);
  if (r.token && r.people) return wrap(`${pageHeader({ kicker: 'Voor naasten', title: 'Overlijden melden.', sub: 'We leven met je mee. Dit duurt ongeveer drie minuten.' })}
    ${r.people.length ? `<div class="af-card"><form data-form="report-submit" novalidate>
      <div class="field"><label for="r-who">Wie is er overleden?</label><select id="r-who" name="contact_id">${r.people.length > 1 ? '<option value="">Kies een naam</option>' : ''}${r.people.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="r-name">Jouw volledige naam</label><input id="r-name" name="name" maxlength="120" value="${esc(r.reporter)}" autocomplete="name"></div>
      <div class="field"><label for="r-file">Akte van overlijden</label><input id="r-file" name="certificate" type="file" accept="image/*,application/pdf">
        <div class="field-hint">Maak met je telefoon een foto van de akte, of kies een bestand. We verwijderen de akte 30 dagen na de beslissing. Stuur geen paspoort mee.</div></div>
      <div class="field"><label for="r-msg">Toelichting <span class="af-opt">(optioneel)</span></label><textarea id="r-msg" name="message" rows="3" maxlength="2000"></textarea></div>
      ${err(r)}<button class="btn btn-primary" ${r.busy ? 'disabled' : ''}>${r.busy ? 'Bezig met versturen…' : 'Melding versturen'}</button></form></div>` : '<div class="af-card"><p>Dit e-mailadres is niet meer als contact aangewezen. Mail info@afterfile.nl als je vragen hebt.</p></div>'}`);
  if (r.token && !r.error) return wrap('<p>Even laden…</p>');
  return wrap(`${pageHeader({ kicker: 'Voor naasten', title: 'Overlijden melden.', sub: 'Voor wie door iemand als vertrouwd contact is aangewezen.' })}
    <div class="af-card">${r.sent ? `<h3>Kijk in je e-mail</h3><p>Is ${esc(r.sent)} bij ons bekend als vertrouwd contact, dan ontvang je binnen enkele minuten een link. Kijk ook bij ongewenste e-mail.</p>` : `
    <form data-form="report-start" novalidate><div class="field"><label for="r-mail">Jouw e-mailadres</label><input id="r-mail" name="email" type="email" autocomplete="email" placeholder="naam@voorbeeld.nl"></div>
    <p class="af-note">Gebruik het adres waarop je bent uitgenodigd. We sturen je een link om verder te gaan.</p>${err(r)}<button class="btn btn-primary" ${r.busy ? 'disabled' : ''}>Stuur mij de link</button></form>`}</div>
    <div class="af-card"><h3>Zo gaat het verder</h3><ol class="af-list"><li>Je stuurt de akte van overlijden mee.</li><li>Twee medewerkers controleren de melding.</li><li>Na minimaal een week krijg je een link.</li><li>Met die link en de code op jouw codekaart open je de gegevens.</li></ol><p class="af-note">De kaart is de sleutel, de link laat je binnen. Zo kan niemand met alleen een gevonden kaart iets lezen. Je hebt de kaart van je naaste gekregen. Vind je hem niet, dan werkt ook diens eigen codekaart.</p></div>`);
}
export async function openReportLink(token) {
  ui.report = { token }; app.render();
  const res = await callFunction('report', { action: 'open', token });
  ui.report = res.ok ? { token, people: res.data.people, reporter: res.data.reporter } : { error: reason(res) };
  app.render();
}

// ---------- openen na vrijgave ----------
export function renderOpen() {
  const o = ui.report;
  if (o.items) return wrap(`<div class="af-noprint">${pageHeader({ kicker: 'Voor naasten', title: `De gegevens van ${esc(o.name)}.`, sub: 'Bewaar of print wat je nodig hebt. De link werkt 90 dagen.' })}
    <p><button class="btn btn-primary" data-act="print">Printen of als PDF bewaren</button></p></div><div class="af-card">${overviewHtml(o.items) || '<p>Er zijn geen gegevens vastgelegd.</p>'}</div>`);
  if (o.sealed) return wrap(`${pageHeader({ kicker: 'Voor naasten', title: `De gegevens van ${esc(o.name)}.` })}<div class="af-card af-narrow">${o.sealed.keyring ? `
    <form data-form="open-code" novalidate>${codeField('o-code', 'De code op je codekaart', [o.sealed.keyring, ...(o.sealed.cards ?? [])].every((x) => cr.hasDigitCode(x.wrapped_key)))}${err(o)}<button class="btn btn-primary" ${o.busy ? 'disabled' : ''}>${o.busy ? 'Even geduld…' : 'Openen'}</button></form>
      <p class="af-note">Kaart kwijt? Met de kaart van een ander vertrouwd contact lukt het ook, of met de eigen codekaart van ${esc(o.name)}. Kijk bij persoonlijke papieren, in een kluis of vraag het de notaris. Kreeg je de code per mail? Zoek dan op "codekaart". Wij bewaren de code niet.</p>` : '<p>Er zijn geen gegevens vastgelegd.</p>'}</div>`);
  return wrap(`<div class="af-card">${o.error ? `${err(o)}<p>Mail info@afterfile.nl voor een nieuwe link.</p>` : '<p>Even laden…</p>'}</div>`);
}
export async function openReleaseLink(token) {
  ui.report = {}; app.render();
  const res = await callFunction('release-open', { token });
  ui.report = res.ok ? { name: res.data.name, sealed: res.data } : { error: reason(res) };
  app.render();
}

// ---------- beheer ----------
const MSG = { WAITING_PERIOD: 'De wachttijd is nog niet voorbij.', TWO_APPROVALS_REQUIRED: 'Er zijn twee goedkeuringen van verschillende beheerders nodig.', WARNINGS_NOT_SENT: 'De accounthouder heeft nog geen drie waarschuwingen gekregen.',
  NO_CERTIFICATE: 'Er is geen akte.', NOT_OPEN: 'Deze melding staat niet meer open.', CONFLICT_OF_INTEREST: 'Je bent zelf betrokken bij dit account en mag niet goedkeuren.', FORBIDDEN: 'Je sessie heeft geen tweede factor. Log opnieuw in.', REASON_REQUIRED: 'Geef een reden van minimaal 5 tekens.' };
const adminMsg = (m) => MSG[Object.keys(MSG).find((k) => String(m).includes(k))] || 'Dit is niet gelukt.';

export async function loadAdmin() {
  const a = ui.admin = { loading: true };
  const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (level?.currentLevel !== 'aal2') {
    const { data: f } = await supabase.auth.mfa.listFactors();
    const totp = f?.totp?.[0];
    if (totp) Object.assign(a, { loading: false, mfa: 'verify', factorId: totp.id });
    else {
      for (const old of (f?.all ?? []).filter((x) => x.status === 'unverified')) await supabase.auth.mfa.unenroll({ factorId: old.id });
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `AfterFile beheer ${Date.now()}` });
      Object.assign(a, { loading: false, mfa: 'enroll', factorId: data?.id, qr: data?.totp?.qr_code, secret: data?.totp?.secret, error: error ? 'Tweefactorauthenticatie kan niet worden gestart. Staat TOTP aan in Supabase?' : null });
    }
    return app.render();
  }
  const [rep, acc, par] = await Promise.all([supabase.rpc('admin_list_reports'), supabase.rpc('admin_overview'), supabase.rpc('admin_partners')]);
  const failed = rep.error || acc.error;
  Object.assign(a, { loading: false, mfa: null, reports: rep.data ?? [], overview: acc.data, partners: par.error ? null : par.data, error: failed ? adminMsg(failed.message) : null });
  app.render();
}
export function renderAdmin() {
  const a = ui.admin;
  const head = pageHeader({ kicker: 'Beheer', title: 'Je overzicht.' });
  if (!a.loading && !a.mfa && !a.reports && !a.error) { loadAdmin(); }
  if (a.mfa) return `${head}<div class="af-card af-narrow"><h3>${a.mfa === 'enroll' ? 'Stel eerst een tweede factor in' : 'Bevestig met je tweede factor'}</h3>
    ${a.mfa === 'enroll' && a.qr ? `<p>Scan de QR-code met een authenticator-app.</p><img class="af-qr" alt="QR-code" src="${esc(a.qr)}"><p class="af-note">Of vul in: <code>${esc(a.secret)}</code></p>` : ''}
    <form data-form="mfa" novalidate><div class="field"><label for="mfa">Code van 6 cijfers</label><input id="mfa" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>${err(a)}<button class="btn btn-primary">Bevestigen</button></form></div>`;
  if (!a.reports) return `${head}${err(a)}<p>Laden…</p>`;
  const label = { open: 'Open', cancelled: 'Gestopt', rejected: 'Afgewezen', released: 'Vrijgegeven' };
  const card = (r) => {
    const wait = new Date(r.earliest_release_at) > new Date(), ready = !wait && r.approvals >= 2 && r.warnings_sent >= 3;
    const check = (ok, t) => `<li class="${ok ? 'done' : ''}">${ok ? '✓' : '○'} ${t}</li>`;
    return `<div class="af-card" data-report="${r.id}"><div class="af-item-head"><h3>${esc(r.owner_name)}</h3><span class="af-badge">${label[r.status]}</span></div>
      <dl><div class="af-detail"><dt>Accounthouder</dt><dd>${esc(r.owner_name)}, geboren ${esc(toNlDate(r.owner_birth_date) || 'onbekend')}, ${esc(r.owner_email)}</dd></div>
      <div class="af-detail"><dt>Melder</dt><dd>${esc(r.reporter_name)}, ${esc(r.reporter_email)}</dd></div>${r.message ? `<div class="af-detail"><dt>Toelichting</dt><dd>${esc(r.message)}</dd></div>` : ''}
      ${r.decision_reason ? `<div class="af-detail"><dt>Reden</dt><dd>${esc(r.decision_reason)}</dd></div>` : ''}</dl>
      ${r.status === 'open' ? `<ul class="af-checks">${check(!!r.certificate_path, 'Akte ontvangen')}${check(r.approvals >= 2, `${r.approvals} van 2 goedkeuringen`)}${check(!wait, `Wachttijd tot ${esc(formatDate(new Date(r.earliest_release_at)))}`)}${check(r.warnings_sent >= 3, `${r.warnings_sent} van minimaal 3 waarschuwingen verstuurd`)}</ul>` : ''}
      <div class="af-row">${r.certificate_path ? `<button class="btn btn-secondary btn-sm" data-act="adm-cert" data-path="${esc(r.certificate_path)}">Akte bekijken</button>` : ''}
      ${r.status === 'open' ? `<button class="btn btn-primary btn-sm" data-act="adm-approve" data-id="${r.id}" ${r.i_approved ? 'disabled' : ''}>${r.i_approved ? 'Door jou goedgekeurd' : ui.confirm === r.id ? 'Naam en geboortedatum kloppen met de akte?' : 'Goedkeuren'}</button>
        <button class="btn btn-secondary btn-sm" data-act="adm-release" data-id="${r.id}" ${ready ? '' : 'disabled'}>Vrijgeven</button>` : ''}
      ${r.status === 'released' ? `<button class="btn btn-secondary btn-sm" data-act="adm-release" data-id="${r.id}">Nieuwe link sturen</button>` : ''}</div>
      ${r.status === 'open' ? `<form class="af-row" data-form="adm-reject" data-id="${r.id}" novalidate><input name="reason" class="af-inline" placeholder="Reden van afwijzing" maxlength="1000" aria-label="Reden van afwijzing"><button class="btn btn-danger-ghost btn-sm">Afwijzen</button></form>` : ''}</div>`;
  };
  return `${head}${err(a)}${a.overview ? renderFigures(a.overview, a.reports) : ''}
    <h2 class="af-h2">Overlijdensmeldingen (${a.reports.length})</h2>${a.reports.map(card).join('') || '<div class="empty-state">Geen meldingen.</div>'}
    ${renderPartners(a.partners)}
    ${a.overview ? renderBusiness(a.overview) : ''}
    <p class="af-note">Beheer ziet alleen aantallen, nooit wat er in accounts, wensen, instructies of brieven staat.</p>`;
}

// Een foto van een telefoon is vaak te groot of een onbekend soort. We maken er vooraf een gewone, kleinere foto van.
async function smaller(file) {
  if (!file?.size || !/^image\//.test(file.type) || (file.size < 2e6 && /\.(jpe?g|png)$/i.test(file.name))) return file;
  try {
    const img = await createImageBitmap(file), k = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'akte.jpg', { type: 'image/jpeg' }) : file;
  } catch { return file; }
}

export const actions = {
  'adm-cert': async (el) => {
    const { data, error } = await supabase.storage.from('certificates').createSignedUrl(el.dataset.path, 60);
    if (error) return flashToast('De akte kan niet worden geopend.');
    window.open(data.signedUrl, '_blank', 'noopener');
  },
  'adm-approve': async (el) => {
    if (ui.confirm !== el.dataset.id) { ui.confirm = el.dataset.id; return app.render(); }
    ui.confirm = null; el.disabled = true;
    const { error } = await supabase.rpc('admin_approve_report', { p_report: el.dataset.id });
    flashToast(error ? adminMsg(error.message) : 'Goedgekeurd.'); await loadAdmin();
  },
  'adm-withdrawal': async (el) => {
    const { error } = await supabase.rpc('admin_handle_withdrawal', { p_id: el.dataset.id, p_done: !!el.dataset.done });
    flashToast(error ? adminMsg(error.message) : 'Bijgewerkt.'); await loadAdmin();
  },
  'adm-release': async (el) => {
    el.disabled = true;
    const r = await callFunction('release', { report_id: el.dataset.id });
    flashToast(r.ok ? 'Vrijgegeven. De melder heeft een link gekregen.' : adminMsg(r.data?.error)); await loadAdmin();
  },
};
export const forms = {
  'report-start': async (form) => {
    const email = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { ui.report = { error: 'Vul een geldig e-mailadres in.' }; return app.render(); }
    ui.report = { busy: true }; app.render();
    const res = await callFunction('report', { action: 'start', email });
    ui.report = res.ok ? { sent: email } : { error: reason(res) }; app.render();
  },
  'report-submit': async (form) => {
    const r = ui.report, fd = new FormData(form); let f = fd.get('certificate'); const btn = form.querySelector('button');
    const show = (m) => { form.querySelector('.field-error')?.remove(); btn.insertAdjacentHTML('beforebegin', `<p class="field-error" role="alert">${esc(m)}</p>`); btn.disabled = false; btn.textContent = 'Melding versturen'; };
    if (!fd.get('contact_id')) return show('Kies wie er is overleden.');
    if (!fd.get('name').trim()) return show('Vul je naam in.');
    f = await smaller(f); if (f?.size) fd.set('certificate', f);
    if (!f?.size || f.size > 5 * 1024 * 1024 || !/\.(pdf|jpe?g|png)$/i.test(f.name)) return show(REASONS.file);
    btn.disabled = true; btn.textContent = 'Bezig met versturen…'; fd.set('token', r.token);
    const res = await callFunction('report', fd); // het formulier blijft staan als het misgaat
    if (!res.ok) return show(reason(res));
    ui.report = { done: res.data.earliest }; app.render();
  },
  'open-code': async (form) => {
    const o = ui.report, s = o.sealed, code = form.code.value, button = form.querySelector('button'); o.error = null;
    button.disabled = true; button.textContent = 'Even geduld…'; // de code controleren duurt op een oudere telefoon een paar tellen
    try {
      const key = await cr.openWithAnyCode(code, s.account_id, s.cards, s.keyring);
      o.items = await Promise.all(s.items.map(async (i) => { try { return { ...i, data: await cr.decryptItem(key, s.account_id, i) }; } catch { return { ...i, data: null }; } }));
    } catch (e) { o.error = e instanceof cr.CodeError ? e.message : 'Openen is niet gelukt.'; }
    app.render();
  },
  mfa: async (form) => {
    const a = ui.admin;
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: a.factorId, code: form.code.value.trim() });
    if (error) { a.error = 'De code klopt niet. Probeer de nieuwste code.'; return app.render(); }
    await loadAdmin();
  },
  'adm-reject': async (form) => {
    const { error } = await supabase.rpc('admin_reject_report', { p_report: form.dataset.id, p_reason: form.reason.value });
    flashToast(error ? adminMsg(error.message) : 'Afgewezen.'); if (!error) await loadAdmin();
  },
};

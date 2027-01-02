// Partners: de openbare partnerpagina en het onderdeel Partners in beheer.
import { app, esc, flashToast, logoMark, renderSiteFooter, supabase, ui } from './core.js';

const HOME = 'https://afterfile.nl';
const KINDS = { uitvaart: 'Uitvaartondernemer', vereniging: 'Vereniging', adviseur: 'Adviseur of coach', notaris: 'Notariskantoor', advocaat: 'Advocatenkantoor', anders: 'Anders' };
const NO_FEE = ['notaris', 'advocaat'];
const REGIONS = ['Zuid-Limburg', 'Midden-Limburg', 'Noord-Limburg', 'Noord-Brabant', 'Zeeland', 'Zuid-Holland', 'Noord-Holland', 'Utrecht', 'Flevoland', 'Gelderland', 'Overijssel', 'Drenthe', 'Groningen', 'Friesland', 'Heel Nederland'];
const euro = (cents) => `€ ${(cents / 100).toFixed(2).replace('.', ',')}`;
const options = (list) => list.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');

// Maakt van een naam of link een geldige code, bijvoorbeeld "Uitvaart Jansen" wordt UITVAART-JANSEN.
export const toCode = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30).replace(/-+$/, '');
export const partnerLink = (code) => `${HOME}/?partner=${code.toLowerCase()}`;
export const partnerText = (p) => `Weten uw naasten welke accounts en abonnementen u heeft, en wat ermee moet gebeuren? Met AfterFile legt u dat vast, samen met uw wensen en persoonlijke brieven.${p.fee_cents ? ' Via deze link ontvangen wij een vergoeding als u klant wordt.' : ''}\n\n${partnerLink(p.code)}`;

// ---------- openbare pagina ----------
export function renderPartner() {
  const sent = ui.partnerFormSent;
  return `
    <nav class="publicnav"><div class="publicnav-inner">
      <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
      <div class="publicnav-links"><a href="#" data-nav="landing">Home</a><a href="#" class="nav-active" data-nav="partner">Voor partners</a></div>
    </div></nav>
    <main class="page"><div class="container pt-page">
      <div class="pt-intro"><h1>Help mensen hun digitale zaken te regelen.</h1>
        <p>U krijgt een eigen link naar AfterFile. Wordt iemand via die link klant, dan ontvangt u eenmalig € 10. Meedoen is gratis.</p></div>
      <div class="pt-grid">
        <div>
          <h2>Zo werkt het</h2>
          <ol class="pt-steps">
            <li><strong>U meldt zich aan.</strong> Dat duurt één minuut.</li>
            <li><strong>U krijgt per e-mail uw link,</strong> een QR-code en een korte tekst.</li>
            <li><strong>U deelt de link</strong> op uw website, in een e-mail of op een kaartje.</li>
            <li><strong>Elk kwartaal maken wij de vergoeding over,</strong> met een overzicht van het aantal klanten.</li>
          </ol>
          <h2>De afspraken</h2>
          <ul class="pt-terms">
            <li>De vergoeding is € 10 per nieuwe klant, eenmalig.</li>
            <li>Kiest de klant voor betalen per jaar, dan telt de vergoeding na 30 dagen. Bij betalen per maand na 6 betaalde maanden.</li>
            <li>U vermeldt bij de link dat u een vergoeding krijgt.</li>
            <li>U ziet hoeveel klanten via u komen, niet wie dat zijn.</li>
            <li>U kunt op elk moment stoppen.</li>
          </ul>
          <p class="pt-note"><strong>Notaris of advocaat?</strong> Dan betalen we geen vergoeding, vanwege uw beroepsregels. U kunt wel gratis een eigen link en materiaal voor uw cliënten krijgen.</p>
        </div>
        <div class="af-card pt-form">${sent ? `<h2>Uw aanmelding is binnen</h2><p role="status">Bedankt. U krijgt binnen twee werkdagen een e-mail met uw link, de QR-code en de tekst.</p>` : `
          <h2>Partner worden</h2>
          <form id="partner-form" novalidate>
            <div class="field"><label for="pf-kantoor">Naam van uw bedrijf of vereniging</label><input id="pf-kantoor" name="kantoor" type="text" autocomplete="organization" maxlength="120" required></div>
            <div class="field"><label for="pf-contactpersoon">Uw naam</label><input id="pf-contactpersoon" name="contactpersoon" type="text" autocomplete="name" maxlength="120" required></div>
            <div class="field"><label for="pf-email">Uw e-mailadres</label><input id="pf-email" name="email" type="email" autocomplete="email" maxlength="254" required></div>
            <div class="field"><label for="pf-type">Wat doet u?</label><select id="pf-type" name="type" required><option value="">Kies…</option>${options(Object.entries(KINDS))}</select></div>
            <div class="field"><label for="pf-regio">In welke regio?</label><select id="pf-regio" name="regio" required><option value="">Kies…</option>${options(REGIONS.map((r) => [r, r]))}</select></div>
            <p class="field-error" id="pf-error" role="alert" hidden></p>
            <button type="submit" class="btn btn-primary btn-lg btn-block">Aanmelden als partner</button>
          </form>`}</div>
      </div></div></main>${renderSiteFooter()}`;
}
export function wirePartner() {
  const form = document.getElementById('partner-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = document.getElementById('pf-error'), button = form.querySelector('button');
    const fail = (m) => { box.textContent = m; box.hidden = false; button.disabled = false; button.textContent = 'Aanmelden als partner'; }; // wat is ingevuld blijft staan
    const empty = [...form.elements].find((el) => el.required && !el.value.trim());
    if (empty) { fail('Vul alle velden in.'); return empty.focus(); }
    if (!form.checkValidity()) { fail('Vul een geldig e-mailadres in.'); return form.email.focus(); }
    box.hidden = true; button.disabled = true; button.textContent = 'Bezig…';
    const fd = new FormData(form); fd.set('form-name', 'partner-aanvraag');
    const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fd).toString() }).catch(() => null);
    if (!res?.ok) return fail('Versturen is niet gelukt. Mail ons via info@afterfile.nl.');
    ui.partnerFormSent = true; app.render(); window.scrollTo(0, 0);
  });
}

// ---------- beheer ----------
export function renderPartners(list) {
  if (!list) return '';
  const due = list.reduce((s, p) => s + p.due * p.fee_cents, 0);
  const card = (p) => `<div class="af-card"><div class="af-item-head"><h3>${esc(p.name)}</h3><span class="af-badge">${p.stopped_at ? 'Gestopt' : esc(KINDS[p.kind] ?? p.kind)}</span></div>
    <p>${p.customers} ${p.customers === 1 ? 'betalende klant' : 'betalende klanten'}. ${p.fee_cents ? `Nu uit te betalen: <strong>${euro(p.due * p.fee_cents)}</strong>. Al uitbetaald: ${euro(p.paid_cents)}.` : 'Geen vergoeding.'}</p>
    <p class="pt-link">${esc(partnerLink(p.code))}</p>
    <div class="af-row"><button class="btn btn-primary btn-sm" data-act="pt-mail" data-id="${esc(p.id)}">Mail met link maken</button>
      <button class="btn btn-secondary btn-sm" data-act="pt-qr" data-id="${esc(p.id)}">QR-code downloaden</button>
      ${p.due && p.fee_cents ? `<button class="btn btn-secondary btn-sm" data-act="pt-settle" data-id="${esc(p.id)}">${ui.confirm === p.id ? `Is ${euro(p.due * p.fee_cents)} overgemaakt?` : 'Markeer als uitbetaald'}</button>` : ''}
      <button class="btn btn-ghost btn-sm" data-act="pt-stop" data-id="${esc(p.id)}">${p.stopped_at ? 'Weer starten' : 'Stoppen'}</button></div></div>`;
  return `<h2 class="af-h2">Partners (${list.length})</h2>
    ${due ? `<p>Totaal uit te betalen: <strong>${euro(due)}</strong>.</p>` : ''}
    ${list.map(card).join('') || '<div class="empty-state">Nog geen partners.</div>'}
    <details class="af-card pt-add"><summary>Partner toevoegen</summary><form data-form="pt-add" novalidate>
      <div class="field"><label for="pt-name">Naam van het bedrijf of de vereniging</label><input id="pt-name" name="name" maxlength="120"></div>
      <div class="field"><label for="pt-email">E-mailadres</label><input id="pt-email" name="email" type="email" maxlength="254"></div>
      <div class="field"><label for="pt-kind">Soort</label><select id="pt-kind" name="kind">${options(Object.entries(KINDS))}</select><div class="field-hint">Notarissen en advocaten krijgen geen vergoeding.</div></div>
      <button class="btn btn-primary">Toevoegen</button></form></details>`;
}
const find = (el) => ui.admin.partners.find((p) => p.id === el.dataset.id);
const MSG = { CODE_TAKEN: 'Er is al een partner met deze naam.', CHANGED: 'Het aantal is intussen veranderd. Controleer het bedrag opnieuw.', FORBIDDEN: 'Je sessie heeft geen tweede factor. Log opnieuw in.' };
const call = async (name, args, done) => {
  const { error } = await supabase.rpc(name, args);
  flashToast(error ? MSG[Object.keys(MSG).find((k) => error.message.includes(k))] ?? 'Dit is niet gelukt.' : done);
  const { data } = await supabase.rpc('admin_partners'); if (data) ui.admin.partners = data;
  app.render(); return !error;
};
export const partnerActions = {
  'pt-mail': (el) => { // opent je eigen mailprogramma; jij verstuurt
    const p = find(el);
    const body = `Beste partner,\n\nFijn dat u meedoet. Dit is uw eigen link:\n${partnerLink(p.code)}\n\nDeze tekst kunt u op uw website of in een e-mail zetten:\n\n${partnerText(p)}\n\nDe QR-code vindt u in de bijlage.${p.fee_cents ? `\n\nU ontvangt eenmalig ${euro(p.fee_cents)} per nieuwe klant. Elk kwartaal krijgt u een overzicht en de betaling.` : ''}\n\nMet vriendelijke groet,\n\nSven Roberts\nAfterFile, een handelsnaam van Boxfi\ninfo@afterfile.nl`;
    location.href = `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent('Uw partnerlink van AfterFile')}&body=${encodeURIComponent(body)}`;
    flashToast('Voeg de QR-code zelf toe als bijlage.', 7000);
  },
  'pt-qr': async (el) => {
    const p = find(el), { default: qrcode } = await import('../vendor/qrcode-2.0.4.mjs');
    const qr = qrcode(0, 'M'); qr.addData(partnerLink(p.code)); qr.make();
    const n = qr.getModuleCount(), cell = 20, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = (n + 8) * cell; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect((k + 4) * cell, (r + 4) * cell, cell, cell);
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `qr-afterfile-${p.code.toLowerCase()}.png`; a.click();
  },
  'pt-settle': async (el) => {
    const p = find(el);
    if (ui.confirm !== p.id) { ui.confirm = p.id; return app.render(); }
    ui.confirm = null; await call('admin_settle_partner', { p_id: p.id, p_count: p.due }, 'Vastgelegd als uitbetaald.');
  },
  'pt-stop': async (el) => { const p = find(el); await call('admin_stop_partner', { p_id: p.id, p_stop: !p.stopped_at }, p.stopped_at ? 'Partner is weer actief.' : 'Partner is gestopt.'); },
};
export const partnerForms = {
  'pt-add': async (form) => {
    const name = form.elements.name.value.trim(), email = form.email.value.trim(), code = toCode(name);
    if (code.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return flashToast('Vul een naam en een geldig e-mailadres in.');
    await call('admin_add_partner', { p_name: name, p_email: email, p_kind: form.kind.value, p_code: code }, 'Partner toegevoegd.');
  },
};

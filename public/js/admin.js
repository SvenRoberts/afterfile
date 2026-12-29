// Cijfers, aandachtspunten, herroepingen en klanten voor beheer. Alleen aantallen: inhoud van klanten is hier niet beschikbaar.
import { esc, formatDate } from './core.js';

const DAY = 86400_000;
const euro = (cents) => `€ ${(cents / 100).toFixed(2).replace('.', ',')}`;
const date = (v) => (v ? esc(formatDate(new Date(v))) : '–');
const count = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const LIVE = ['active', 'canceling', 'past_due'];
const STATUS = { active: 'Actief', canceling: 'Opgezegd, loopt af', past_due: 'Betaling mislukt', canceled: 'Gestopt', unpaid: 'Niet betaald', suspended: 'Gepauzeerd', trialing: 'Proefperiode' };
const mail = (c) => `<a href="mailto:${esc(c.email)}">${esc(c.name || c.email)}</a>`;

export function figures(o, now = Date.now()) {
  const live = o.customers.filter((c) => LIVE.includes(c.status) && c.plan !== 'basis' && c.paid > 0);
  const month = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit' }).format(new Date(d));
  return { live, year: live.filter((c) => c.period === 'year').length, month: live.filter((c) => c.period === 'month').length,
    fresh: live.filter((c) => now - new Date(c.created_at) < 30 * DAY).length, leaving: live.filter((c) => c.status === 'canceling').length,
    thisMonth: o.revenue.find((r) => r.month === month(now))?.amount ?? 0, total: o.revenue.reduce((s, r) => s + r.amount, 0) };
}
// Wat vandaag om een handeling vraagt, belangrijkste eerst.
export function attention(o, reports, now = Date.now()) {
  const age = (c) => (now - new Date(c.created_at)) / DAY, live = figures(o, now).live.filter((c) => c.role !== 'owner'), open = reports.filter((r) => r.status === 'open').length;
  return [
    ...(open ? [`<strong>${count(open, 'overlijdensmelding', 'overlijdensmeldingen')}</strong> wacht op controle. Zie hieronder.`] : []),
    ...o.withdrawals.filter((w) => !w.handled_at).map((w) => `<strong>Herroeping:</strong> stop het abonnement van ${mail(w)} en betaal terug vóór ${date(new Date(w.created_at).getTime() + 14 * DAY)}.`),
    ...live.filter((c) => c.status === 'past_due').map((c) => `<strong>Betaling mislukt</strong> bij ${mail(c)}. Stripe probeert het opnieuw.`),
    ...live.filter((c) => !c.has_code && age(c) > 2).map((c) => `${mail(c)} betaalt, maar heeft nog geen code gemaakt.`),
    ...live.filter((c) => c.has_code && !c.cards && age(c) > 7).map((c) => `${mail(c)} heeft nog geen contact met een codekaart. Naasten kunnen dan niets openen.`),
  ];
}
const tile = (value, label, sub) => `<div class="adm-tile"><span>${label}</span><strong>${value}</strong><small>${sub}</small></div>`;
const table = (head, rows) => `<div class="af-table-wrap"><table class="af-table"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const row = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;

export function renderFigures(o, reports) {
  const f = figures(o), todo = attention(o, reports);
  return `<div class="adm-tiles">
      ${tile(f.live.length, 'Betalende klanten', `${f.year} per jaar, ${f.month} per maand`)}
      ${tile(euro(f.thisMonth), 'Ontvangen deze maand', `${euro(f.total)} in 12 maanden`)}
      ${tile(f.fresh, 'Nieuw in 30 dagen', 'met een betaald abonnement')}
      ${tile(f.leaving, 'Opgezegd', 'loopt nog tot het einde van de periode')}</div>
    <h2 class="af-h2">Vraagt aandacht</h2>
    ${todo.length ? `<ul class="adm-todo">${todo.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<div class="empty-state">Niets. Alles loopt.</div>'}`;
}
export function renderBusiness(o) {
  const progress = (c) => [c.has_code ? '✓ code' : '○ geen code', count(c.items, 'onderdeel', 'onderdelen'), count(c.contacts, 'contact', 'contacten'), count(c.cards, 'codekaart', 'codekaarten')].join('<br>');
  return `<h2 class="af-h2">Herroepingen (${o.withdrawals.length})</h2>
    ${o.withdrawals.length ? table(['Klant', 'Ontvangen', 'Terugbetalen vóór', ''], o.withdrawals.map((w) => row([`${mail(w)}<br><small>${esc(w.email)}</small>`, date(w.created_at), date(new Date(w.created_at).getTime() + 14 * DAY),
      `<button class="btn btn-secondary btn-sm" data-act="adm-withdrawal" data-id="${esc(w.id)}" data-done="${w.handled_at ? '' : '1'}">${w.handled_at ? 'Afgehandeld, heropenen' : 'Markeer als afgehandeld'}</button>`]))) : '<div class="empty-state">Geen herroepingen.</div>'}
    <h2 class="af-h2">Klanten (${o.customers.length})</h2>
    ${table(['Klant', 'Abonnement', 'Betaald', 'Voortgang', 'Laatst ingelogd', 'Klant sinds'], o.customers.map((c) => row([
      `<strong>${esc(c.name)}</strong>${c.role === 'owner' ? ' <span class="af-badge">Beheerder</span>' : ''}<br><small>${esc(c.email)}</small>`,
      c.status ? `${STATUS[c.status] ?? esc(c.status)}${LIVE.includes(c.status) ? `<br><small>${c.period === 'month' ? 'per maand' : 'per jaar'}, ${c.status === 'canceling' ? 'stopt' : 'verlengt'} ${date(c.period_end)}</small>` : ''}` : 'Geen abonnement',
      `${euro(c.paid)}${c.referrals ? `<br><small>bracht ${count(c.referrals, 'vriend', 'vrienden')} aan</small>` : ''}`, `<small>${progress(c)}</small>`, date(c.last_login), date(c.created_at)])))}
    <h2 class="af-h2">Ontvangen per maand</h2>
    ${o.revenue.length ? table(['Maand', 'Bedrag', 'Betalingen'], o.revenue.map((r) => row([esc(new Date(`${r.month}-15T12:00:00Z`).toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })), euro(r.amount), r.payments]))) : '<div class="empty-state">Nog geen betalingen.</div>'}
    <p class="af-note">Bedragen zijn inclusief terugbetaalde aankopen en zonder de kosten van Stripe. Gebruik voor je boekhouding de cijfers uit Stripe.</p>`;
}

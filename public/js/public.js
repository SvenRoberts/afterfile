// Openbare pagina's: landing, inloggen, aanmelden, partners, veelgestelde vragen en privacy.
import { LEGAL } from './legal.js';
import { app, callFunction, esc, iconSvg, logoMark, pageHeader, PLANS, renderSiteFooter, state, SUPABASE_KEY, SUPABASE_URL, ui } from './core.js';

export const FAQS = [
  { q: 'Wat is AfterFile?', a: 'Een persoonlijke plek om vast te leggen welke digitale accounts je hebt, wat je wensen zijn, wat naasten moeten regelen en wat je hun nog wilt zeggen.' },
  { q: 'Hoe worden mijn gegevens beveiligd?', a: 'Je accounts, wensen, instructies en brieven worden in je browser versleuteld en daarna in onze database bewaard. Jij opent ze met je persoonlijke code. Je vertrouwde contact heeft een eigen codekaart, die pas werkt na onze controle. Wij bewaren die codes niet en openen je teksten niet. Laat je ons een codekaart mailen, dan gaat die ene code via ons mailbedrijf, dat een kopie van de mail bewaart. Wil je dat niet, print de kaart dan. Wel zichtbaar voor ons zijn je naam, geboortedatum en e-mailadres, je contacten, je abonnement en hoeveel onderdelen je hebt opgeslagen. Geen enkel systeem is volledig waterdicht.' },
  { q: 'Wat als ik mijn persoonlijke code kwijtraak?', a: 'Ben je nog ingelogd op een apparaat waar je gegevens open staan, dan maak je daar een nieuwe code. Anders kun jij je teksten niet meer openen, en wij ook niet. Je contact kan ze na je overlijden nog wel openen met zijn eigen codekaart. Bewaar de codekaart daarom op minstens twee veilige plekken.' },
  { q: 'Waarom kan ik geen wachtwoorden opslaan?', a: 'Bewust. Wachtwoorden, pincodes, DigiD-gegevens en crypto-herstelzinnen zijn te gevoelig om hier te bewaren. Gebruik een wachtwoordmanager en leg bij AfterFile vast welke je gebruikt en waar de noodtoegang ligt.' },
  { q: 'Hoe krijgen mijn naasten toegang?', a: 'Een vertrouwd contact meldt het overlijden via "Voor naasten" en stuurt de akte van overlijden mee. Twee medewerkers controleren de melding. Na minimaal een week krijgt het contact een link. Samen met de codekaart die jij aan je contact hebt gegeven, gaan de gegevens open. Die kaart heeft een eigen code en werkt alleen met onze link.' },
  { q: 'Wat als iemand ten onrechte een overlijden meldt?', a: 'Je krijgt direct en daarna om de dag een waarschuwing per e-mail. Log in en stop de melding met één klik. Zonder link van ons kan de melder bovendien niets lezen, ook niet met een codekaart.' },
  { q: 'Kan ik op elk moment opzeggen?', a: 'Ja. Je kunt je abonnement op elk moment stopzetten.' },
  { q: 'Welke betaalmethoden worden ondersteund?', a: 'We ondersteunen iDEAL, Visa en Mastercard.' },
  { q: 'Worden mijn gegevens verkocht of gebruikt voor advertenties?', a: 'Nee. We verkopen je gegevens niet en gebruiken ze niet voor advertenties.' },
];

const publicNav = (link = 'Home') => `
  <nav class="publicnav"><div class="publicnav-inner">
    <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
    <div class="publicnav-links"><a href="#" data-nav="landing">${link}</a></div>
  </div></nav>`;
export { publicNav };

export function renderFaqPage() {
  return `${pageHeader({ kicker: 'FAQ', title: 'Veelgestelde vragen.' })}
    <div class="faq-list" style="max-width:680px;margin-left:0;">${FAQS.map((f, i) => `
      <div class="faq-item ${ui.openFaqIndex === i ? 'open' : ''}">
        <button type="button" class="faq-question" data-action="toggle-faq" data-index="${i}"><span>${esc(f.q)}</span>${iconSvg('chevron-down', 18)}</button>
        <div class="faq-answer"><p>${esc(f.a)}</p></div>
      </div>`).join('')}</div>`;
}

// Juridische teksten: voor iedereen hetzelfde, met of zonder inlog.
export function renderLegal() {
  const terms = state.view === 'voorwaarden';
  return `<div class="af-noprint">${publicNav()}</div><main class="page"><div class="container af-public af-legal">
    ${pageHeader({ kicker: 'AfterFile, een handelsnaam van Boxfi', title: terms ? 'Algemene voorwaarden.' : 'Privacyverklaring.' })}
    <div class="af-row af-noprint">${terms ? '<button class="btn btn-primary btn-sm" data-nav="herroepen">Aankoop ongedaan maken</button>' : '<button class="btn btn-secondary btn-sm" data-nav="privacy">Kort overzicht</button>'}
      <button class="btn btn-secondary btn-sm" data-nav="contact">Contact</button><button class="btn btn-secondary btn-sm" data-act="print">Printen of als PDF bewaren</button></div>
    ${LEGAL[state.view]}</div></main><div class="af-noprint">${renderSiteFooter()}</div>`;
}
// De wet vraagt dat deze gegevens makkelijk te vinden zijn. Links: accountmenu en bovenaan de voorwaarden en privacyverklaring.
export function renderContact() {
  const row = (k, v) => `<div class="af-detail"><dt>${k}</dt><dd>${v}</dd></div>`;
  return `${publicNav()}<main class="page"><div class="container af-public">
    ${pageHeader({ kicker: 'Contact', title: 'Heb je een vraag?', sub: 'Mail of bel ons gerust.' })}
    <div class="af-card"><dl>${row('E-mail', '<a href="mailto:info@afterfile.nl">info@afterfile.nl</a>')}${row('Telefoon', '<a href="tel:+31612259704">06 1225 9704</a>')}</dl>
      <p class="af-note">Wil je een overlijden melden? Dat doe je via <a href="#" data-nav="melden">Voor naasten</a>. We vragen nooit om je persoonlijke code.</p></div>
    <div class="af-card"><h3>Bedrijfsgegevens</h3><dl>${row('Bedrijf', 'AfterFile, een handelsnaam van Boxfi')}${row('Adres', 'Pythagorasstraat 2, 6446 BC Brunssum')}${row('KVK-nummer', '99074508')}${row('Btw-identificatienummer', 'NL005370633B58')}</dl></div>
  </div></main>${renderSiteFooter()}`;
}
export const legalNote = (verb) => `<p class="payment-note" style="text-align:left;">Door ${verb} ga je akkoord met de <a href="/#view=voorwaarden" target="_blank" rel="noopener">algemene voorwaarden</a>. Je hebt 14 dagen bedenktijd. In de <a href="/#view=privacyverklaring" target="_blank" rel="noopener">privacyverklaring</a> lees je hoe we met je gegevens omgaan.</p>`;
export function renderPrivacy() {
  const row = (a, b, c) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`;
  const body = `${pageHeader({ kicker: 'Privacy en beveiliging', title: 'Wat we bewaren, en wat niet.' })}
    <div class="af-table-wrap"><table class="af-table">
      <thead><tr><th>Gegeven</th><th>Bewaren we dit?</th><th>Kunnen wij het lezen?</th></tr></thead><tbody>
      ${row('Accounts, wensen, instructies, brieven', 'Ja, versleuteld in onze database', 'Nee')}
      ${row('Je persoonlijke code', 'Nee', 'Nee')}
      ${row('De code van een contact', 'Nee. Laat je hem mailen, dan staat hij wel in die mail', 'Alleen als je hem laat mailen')}
      ${row('Naam, geboortedatum, e-mailadres', 'Ja', 'Ja, nodig om een akte te controleren')}
      ${row('Naam en e-mailadres van contacten', 'Ja', 'Ja, nodig om contact op te nemen')}
      ${row('Akte van overlijden', 'Tot 30 dagen na de beslissing', 'Ja, alleen voor controle')}
      ${row('Wachtwoorden, pincodes, DigiD, crypto-herstelzinnen', 'Nee, niet invoeren', 'Niet van toepassing')}
      ${row('Kopieën van paspoorten en andere documenten', 'Nee', 'Niet van toepassing')}
    </tbody></table></div>
    <p>Lees ook de volledige <a href="#" data-nav="privacyverklaring">privacyverklaring</a>.</p>
    <p class="af-note">Vragen of een verzoek tot inzage of verwijdering? Mail naar <a href="mailto:info@afterfile.nl">info@afterfile.nl</a>.</p>`;
  return state.account ? body : `${publicNav()}<main class="page"><div class="container">${body}</div></main>${renderSiteFooter()}`;
}

// ---------- render ----------
export function renderLogin() {
  return `
    <nav class="publicnav">
      <div class="publicnav-inner">
        <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
        <div class="publicnav-links"><a href="#" data-nav="landing">Home</a></div>
      </div>
    </nav>
    <main class="page">
      <div class="container" style="max-width:440px;margin:80px auto;">
        <div style="background:#fff;border:1px solid rgba(47,93,217,.18);border-radius:12px;padding:36px 32px;">
          <div style="font-size:22px;font-weight:700;color:#0f172a;margin-bottom:4px;">Inloggen</div>
          <p style="color:#555;margin:0 0 24px;font-size:15px;">${ui.loginEmailSent ? '' : 'Alleen voor wie al een abonnement heeft. Je krijgt een inloglink per e-mail, zonder wachtwoord.'}</p>
          ${ui.loginEmailSent
            ? `<div class="login-sent" role="status">
                <h3>Kijk in je e-mail</h3>
                <p>Heb je een abonnement met <strong>${esc(ui.loginEmailSent)}</strong>? Dan krijg je binnen enkele minuten een inloglink. Kijk ook bij ongewenste e-mail.</p>
                <p><strong>Nog geen abonnement?</strong> Dan sturen we geen link. Je krijgt pas een account als je een abonnement afsluit.</p>
                <div class="af-row"><button class="btn btn-secondary btn-sm" data-nav="login">Ander e-mailadres</button><button class="btn btn-primary btn-sm" data-nav="signup">Abonnement afsluiten</button></div>
                <p class="af-note">Om privacyredenen laten we niet zien of een e-mailadres bij ons bekend is.</p>
              </div>`
            : `<form id="login-form" novalidate>
                <div class="field${ui.loginEmailError ? ' invalid' : ''}">
                  <input id="login-email" name="email" type="email" placeholder="E-mailadres" autocomplete="email" autofocus required>
                </div>
                ${ui.loginEmailError ? `<p class="field-error">${esc(ui.loginEmailError)}</p>` : ''}
                <button type="submit" class="btn btn-primary btn-block" style="margin-top:16px;"${ui.loginSubmitting ? ' disabled' : ''}>${ui.loginSubmitting ? 'Even geduld...' : 'Stuur inloglink'}</button>
              </form>`
          }
        </div>
        <p style="text-align:center;margin-top:20px;font-size:13px;color:#888;">${ui.loginEmailSent ? '' : 'Nog geen abonnement? <a href="#" data-nav="signup" style="color:#2F5DD9;font-weight:600;">Abonneer je hier</a>'}</p>
      </div>
    </main>
    ${renderSiteFooter()}
  `;
}

export function renderCheckoutSuccess() {
  return `
    <nav class="publicnav">
      <div class="publicnav-inner">
        <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
      </div>
    </nav>
    <main class="page">
      <div class="container" style="max-width:520px;margin:80px auto;text-align:center;">
        <div style="font-size:48px;margin-bottom:16px;">${iconSvg('check', 48)}</div>
        <h2 style="margin:0 0 12px;">Betaling gelukt!</h2>
        <p style="color:#555;margin:0 0 24px;">Je ontvangt binnen een minuut een e-mail met een inloglink. Klik op die link om je AfterFile-account te openen, er is geen wachtwoord nodig.</p>
        <p style="color:#888;font-size:14px;">Geen e-mail ontvangen? Check je spammap, of neem contact op via <a href="mailto:info@afterfile.nl">info@afterfile.nl</a>.</p>
      </div>
    </main>
  `;
}


export function renderWithdraw() {
  const w = ui.withdraw || {};
  const inner = w.done ? `<div class="af-card"><h3>Je verzoek is ontvangen</h3><p>Ontvangen op <strong>${esc(w.done.at)}</strong>, kenmerk <strong>${esc(w.done.ref)}</strong>.</p>
      <p>${w.done.sent ? `We hebben een bevestiging gestuurd naar ${esc(w.email)}.` : 'De bevestiging per e-mail is niet gelukt. Maak een schermafbeelding van deze pagina. Je verzoek is wel vastgelegd.'}</p>
      <p>Is je aankoop hooguit 14 dagen oud, dan stoppen we het abonnement en krijg je het hele bedrag binnen 14 dagen terug.</p></div>`
    : `<div class="af-card af-narrow"><form data-form="withdraw" novalidate>
      ${w.check ? `<p>Je maakt de aankoop van je AfterFile-abonnement ongedaan voor:</p><p><strong>${esc(w.name)}</strong><br>${esc(w.email)}</p>`
      : `<div class="field"><label for="w-name">Je naam</label><input id="w-name" name="name" maxlength="120" autocomplete="name" value="${esc(w.name)}"></div>
      <div class="field"><label for="w-mail">E-mailadres van je abonnement</label><input id="w-mail" name="email" type="email" maxlength="254" autocomplete="email" value="${esc(w.email)}"></div>`}
      ${w.error ? `<p class="field-error" role="alert">${esc(w.error)}</p>` : ''}
      <div class="af-row"><button class="btn btn-primary" ${w.busy ? 'disabled' : ''}>${w.busy ? 'Bezig…' : w.check ? 'Ja, maak mijn aankoop ongedaan' : 'Verder'}</button>${w.check ? '<button type="button" class="btn btn-ghost" data-act="withdraw-back">Terug</button>' : ''}</div></form></div>
      <p class="af-note">Je hoeft geen reden te geven en niet in te loggen. Is je aankoop ouder dan 14 dagen? Zeg dan op in je account bij "Mijn abonnement". Dit verwijdert je opgeslagen gegevens niet.</p>`;
  return `${publicNav()}<main class="page"><div class="container af-public">${pageHeader({ kicker: 'Bedenktijd', title: 'Aankoop ongedaan maken.', sub: 'Binnen 14 dagen na je aankoop krijg je het hele bedrag terug.' })}${inner}</div></main>${renderSiteFooter()}`;
}
export const actions = { 'withdraw-back': () => { ui.withdraw = { ...ui.withdraw, check: false, error: null }; app.render(); } };
export const forms = {
  withdraw: async (form) => {
    const w = ui.withdraw || {};
    if (!w.check) {
      const name = form.elements.name.value.trim(), email = form.email.value.trim();
      const ok = name && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(email);
      ui.withdraw = { name, email, check: !!ok, error: ok ? null : 'Vul je naam en een geldig e-mailadres in.' }; return app.render();
    }
    if (w.busy) return;
    ui.withdraw = { ...w, busy: true, error: null }; app.render();
    const res = await callFunction('withdraw', { name: w.name, email: w.email });
    ui.withdraw = res.ok ? { email: w.email, done: res.data } : { ...w, busy: false, error: res.data?.error === 'rate' ? 'Er zijn te veel pogingen gedaan. Mail naar info@afterfile.nl, dan regelen we het.' : 'Versturen is niet gelukt. Probeer het opnieuw of mail naar info@afterfile.nl.' };
    app.render();
  },
};

export function renderSignup() {
  const planKey = ui.selectedPlanKey || 'compleet';
  const plan = PLANS.find(p => p.key === planKey) || PLANS[0];
  const emailError = ui.signupEmailError;
  const betalingOpen = !!ui.betalingOpen;
  const pendingRef = (() => { try { return localStorage.getItem('af_ref'); } catch(_) { return null; } })();


  const paymentBadgesHtml = ['Visa', 'Mastercard', 'iDEAL'].map(m => `<span class="payment-badge">${esc(m)}</span>`).join('');
  const planOptionsHtml = `
    <option value="year"  ${ui.billingPeriod === 'year'  ? 'selected' : ''}>Compleet, €39,95 / jaar</option>
    <option value="month" ${ui.billingPeriod === 'month' ? 'selected' : ''}>Compleet, €3,95 / maand</option>
  `;

  return `
    <nav class="publicnav">
      <div class="publicnav-inner">
        <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
        <div class="publicnav-links"><a href="#" data-nav="landing">Home</a></div>
      </div>
    </nav>
    <main class="page">
      <div class="container checkout-container">
        <div class="checkout-grid">
          <div class="checkout-main">
            <form id="signup-form" novalidate>
              <div class="checkout-step">
                <h2 class="checkout-step-title">1. Je e-mailadres <span class="info-dot" title="Je e-mailadres wordt gebruikt om in te loggen en voor herinneringen.">${iconSvg('info', 17)}</span></h2>
                <div class="field ${emailError ? 'invalid' : ''}">
                  <input id="su-email" name="email" type="email" placeholder="E-mailadres" autocomplete="email" autofocus value="${esc(ui.signupDraftEmail)}">
                </div>
                ${emailError ? `<p class="field-error">${esc(emailError)}</p>` : ''}
              </div>
              <div class="field" style="margin-top:10px"><label for="su-ref" style="font-size:13px;color:#888;">Referral-code <span style="font-weight:400">(optioneel)</span></label><input id="su-ref" name="ref" type="text" placeholder="Code" autocomplete="off" style="text-transform:uppercase" value="${esc(ui.signupDraftRef || pendingRef || '')}"></div>

              <div class="section-divider checkout-divider"></div>

              <div class="checkout-step betaling open">
                <div class="checkout-step-toggle" style="cursor:default;">
                  <span class="checkout-step-title">2. Betaling <span class="lock-ico">${iconSvg('lock', 15)}</span></span>
                  <span class="payment-badges">${paymentBadgesHtml}</span>
                </div>
                <div class="checkout-betaling-body">
                  <div class="field">
                    <label for="su-name">Je naam</label>
                    <input id="su-name" name="name" type="text" placeholder="Sven Bakker" autocomplete="name" value="${esc(ui.signupDraftName)}">
                  </div>
                  ${plan.key !== 'basis' ? `
                  <div class="field">
                    <label>Betaalperiode</label>
                    <div class="billing-period-options">
                      <label class="billing-period-option ${ui.billingPeriod === 'year' ? 'selected' : ''}">
                        <input type="radio" name="billing-period" value="year" ${ui.billingPeriod === 'year' ? 'checked' : ''}>
                        <span class="billing-period-label">
                          <span class="billing-period-name">Jaarlijks</span>
                          <span class="billing-period-price">€39,95 / jaar</span>
                          <span class="billing-period-save">Bespaar 16%</span>
                        </span>
                      </label>
                      <label class="billing-period-option ${ui.billingPeriod === 'month' ? 'selected' : ''}">
                        <input type="radio" name="billing-period" value="month" ${ui.billingPeriod === 'month' ? 'checked' : ''}>
                        <span class="billing-period-label">
                          <span class="billing-period-name">Maandelijks</span>
                          <span class="billing-period-price">€3,95 / maand</span>
                        </span>
                      </label>
                    </div>
                  </div>
                  ` : ''}
                  <p class="payment-note" style="text-align:left; margin-top:0;">Klik op "Doorgaan" om naar de betaalpagina te gaan. Na betaling ontvang je een inloglink per e-mail. Je abonnement wordt automatisch verlengd tot je opzegt.</p>
                </div>
              </div>

              ${legalNote('een abonnement af te sluiten')}
              <div class="checkout-actions">
                <button id="su-submit" type="submit" class="btn btn-primary btn-lg" disabled ${ui.signupSubmitting ? 'disabled' : ''}>${ui.signupSubmitting ? 'Bezig…' : 'Doorgaan'}</button>
              </div>
            </form>
          </div>

          <aside class="checkout-summary">
            <div class="summary-card">
              <div class="summary-plan-row">
                <div>
                  <h3>${esc(plan.name)}</h3>
                  <p class="summary-billing">${ui.billingPeriod === 'month' ? 'Maandelijks opzegbaar' : 'Jaarlijks gefactureerd, bespaar 16%'}</p>
                </div>
                <div class="summary-price-col">
                  <div class="summary-price">${ui.billingPeriod === 'month' ? '€3,95' : '€39,95'}<span>${ui.billingPeriod === 'month' ? '/ maand' : '/ jaar'}</span></div>
                </div>
              </div>
              <div class="summary-plan-features">
                <h4>Inbegrepen bij ${esc(plan.name)}</h4>
                <ul>
                  ${plan.features.map(f => `<li>${iconSvg('check', 13)}<span>${esc(f)}</span></li>`).join('')}
                </ul>
              </div>

              <div class="summary-divider"></div>

              <div class="summary-terms">
                <h4>Over je abonnement</h4>
                <ul>
                  <li>Je kunt je abonnement op elk moment stopzetten via je dashboard.</li>
                  <li>Je hebt 14 dagen bedenktijd. Je aankoop ongedaan maken kan in je account of via de algemene voorwaarden.</li>
                  <li>Niet tevreden? Binnen 30 dagen na je eerste aankoop krijg je het volledige bedrag terug.</li>
                </ul>
              </div>

              <div class="summary-divider"></div>

              <div style="background:rgba(47,93,217,.05);border:1px solid rgba(47,93,217,.14);border-radius:7px;padding:10px 13px;font-size:12px;color:#2F5DD9;line-height:1.5;">
                ${iconSvg('check', 13)} <strong>Bespaar extra via referrals.</strong> Nodig een vriend uit met jouw persoonlijke code en ontvang 5% korting, en 5% extra bij elke 5 vrienden.
              </div>

              <div class="summary-divider"></div>

              <div class="summary-subtotal-row">
                <span>Subtotaal (incl. btw)</span>
                <strong>${ui.billingPeriod === 'month' ? '€3,95' : '€39,95'}</strong>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  `;
}

// Vóór de lancering vervangt deze pagina de volledige betaalflow: alleen naam + e-mail,
// geen plan- of betaalstap. De bestaande renderSignup()/checkout-code hierboven blijft

const PARTNER_REGIO_OPTIES = [
  "Amsterdam","Rotterdam","Den Haag","Utrecht Stad en Omgeving",
  "Amersfoort en Heuvelrug","Gooi, Flevoland en Almere","Zaanstreek en Waterland",
  "Kennemerland","Noord-Holland Noord","Leiden en Bollenstreek",
  "Haaglanden","Rijnmond","Dordrecht en Drechtsteden","Zeeland",
  "West-Brabant","Breda en Tilburg","'s-Hertogenbosch en Land van Cuijk",
  "Eindhoven en De Kempen","Noord-Limburg en Peelland","Nijmegen en Rivierenland",
  "Arnhem en Veluwe","Achterhoek","Stedendriehoek en Salland","Twente",
  "Zwolle en Vechtdal","Drenthe","Groningen","Friesland",
  "Midden-Limburg","Zuid-Limburg",
];

export function renderPartner() {
  return `
    <nav class="publicnav">
      <div class="publicnav-inner">
        <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
        <div class="publicnav-links">
          <a href="#" data-nav="landing">Home</a>
          <a href="#" class="nav-active" data-nav="partner">Voor partners</a>
        </div>
      </div>
    </nav>
    <main class="page">
      <div class="container checkout-container">
        <div class="checkout-grid">
          <div class="checkout-main">
            ${ui.partnerFormSent ? `
              <div class="checkin-card status-ok">
                <div class="checkin-card-top">
                  <h3>Aanvraag ontvangen</h3>
                  <span class="status-pill status-ok">Verstuurd</span>
                </div>
                <p>Bedankt voor uw interesse. We nemen binnen twee werkdagen contact met u op om de mogelijkheden voor uw regio te bespreken.</p>
              </div>
            ` : `
              <div class="checkout-step">
                <h2 class="checkout-step-title">Partner worden</h2>
                <p style="color:var(--color-text-muted);margin-top:-4px;margin-bottom:20px;">Als notariskantoor of advocatenkantoor kunt u exclusief partner worden van AfterFile in uw regio.</p>
              </div>
              ${ui.partnerFormError ? `<p class="field-error" style="margin-bottom:12px;">${esc(ui.partnerFormError)}</p>` : ''}
              <form id="partner-form" novalidate>
                <div class="field">
                  <label for="pf-kantoor">Naam kantoor</label>
                  <input id="pf-kantoor" name="kantoor" type="text" placeholder="bijv. Notariskantoor Jansen" required>
                </div>
                <div class="field">
                  <label for="pf-contactpersoon">Contactpersoon</label>
                  <input id="pf-contactpersoon" name="contactpersoon" type="text" placeholder="Voor- en achternaam" required>
                </div>
                <div class="field">
                  <label for="pf-email">E-mailadres</label>
                  <input id="pf-email" name="email" type="email" placeholder="naam@kantoor.nl" required>
                </div>
                <div class="field">
                  <label for="pf-type">Type kantoor</label>
                  <select id="pf-type" name="type" required>
                    <option value="" disabled selected>Kies type...</option>
                    <option value="notaris">Notariskantoor</option>
                    <option value="advocaat">Advocatenkantoor (erfrecht / familierecht)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="pf-regio">Gewenste regio</label>
                  <select id="pf-regio" name="regio" required>
                    <option value="" disabled selected>Kies regio...</option>
                    ${PARTNER_REGIO_OPTIES.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
                  </select>
                </div>
                <div class="checkout-actions">
                  <button type="submit" class="btn btn-primary btn-lg">Meer informatie ontvangen</button>
                </div>
              </form>
            `}
          </div>
        </div>
      </div>
    </main>
  `;
}

export function wirePublic() {
  const signupForm = document.getElementById('signup-form');
  if (signupForm) signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(signupForm);
    const email = (fd.get('email') || '').trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      ui.signupEmailError = 'Vul een geldig e-mailadres in.';
      app.render();
      const el = document.getElementById('su-email');
      if (el) el.focus();
      return;
    }
    const name = (fd.get('name') || '').trim() || email.split('@')[0];
    ui.signupEmailError = null;
    ui.signupSubmitting = true;
    app.render();
    // Roep de Edge Function aan zonder authenticatie (nieuwe gebruiker bestaat nog niet).
    // De Edge Function maakt een Stripe Checkout Session aan; na geslaagde betaling
    // maakt de stripe-webhook automatisch het Supabase-account aan en stuurt een magic link.
    try {
      const refInput = (document.getElementById('su-ref')?.value || '').trim().toUpperCase();
      const referredBy = refInput || localStorage.getItem('af_ref') || '';
      if (referredBy) localStorage.setItem('af_ref', referredBy);
      const { ok, data } = await callFunction('create-checkout-session', { email, name, billingPeriod: ui.billingPeriod || 'year', referredBy });
      if (!ok || !data.url) throw new Error(data?.error || 'server');
      window.location.href = data.url;
      // geen render nodig, we redirecten
    } catch (e) {
      ui.signupSubmitting = false;
      ui.signupEmailError = { active: 'Voor dit e-mailadres loopt al een abonnement. Klik bovenaan op Home en daarna op Inloggen.', email: 'Vul een geldig e-mailadres in.', rate: 'Te veel pogingen. Probeer het over een uur opnieuw.' }[e.message] || 'De betaalpagina kon niet worden geopend. Probeer het later opnieuw.';
      app.render();
    }
  });

  // Activeer Doorgaan-knop pas als e-mail, naam én betaalperiode zijn ingevuld
  if (signupForm) {
    function checkSignupReady() {
      const emailEl = document.getElementById('su-email');
      const nameEl  = document.getElementById('su-name');
      const btn     = document.getElementById('su-submit');
      if (!btn) return;
      const emailOk   = emailEl && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((emailEl.value || '').trim());
      const nameOk    = nameEl && (nameEl.value || '').trim().length > 0;
      const billingOk = !!document.querySelector('[name="billing-period"]:checked');
      btn.disabled = !(emailOk && nameOk && billingOk) || !!ui.signupSubmitting;
    }
    document.getElementById('su-email')?.addEventListener('input', checkSignupReady);
    document.getElementById('su-name')?.addEventListener('input', checkSignupReady);
    document.querySelectorAll('[name="billing-period"]').forEach(r => r.addEventListener('change', checkSignupReady));
    checkSignupReady();
  }

  function saveSignupDraft() {
    const emailEl = document.getElementById('su-email');
    const nameEl  = document.getElementById('su-name');
    const refEl   = document.getElementById('su-ref');
    if (emailEl) ui.signupDraftEmail = emailEl.value;
    if (nameEl)  ui.signupDraftName  = nameEl.value;
    if (refEl)   ui.signupDraftRef   = refEl.value;
  }


  document.querySelectorAll('[name="billing-period"]').forEach(radio => {
    radio.addEventListener('change', () => {
      saveSignupDraft();
      ui.billingPeriod = radio.value;
      app.render();
    });
  });

  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ((document.getElementById('login-email')?.value) || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      ui.loginEmailError = 'Vul een geldig e-mailadres in.';
      app.render();
      return;
    }
    ui.loginEmailError = null;
    ui.loginSubmitting = true;
    app.render();
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/login-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error('Server error');
      ui.loginEmailSent = email;
    } catch(_) {
      ui.loginEmailError = 'Er ging iets mis. Probeer het opnieuw.';
    }
    ui.loginSubmitting = false;
    app.render();
  });


  const partnerForm = document.getElementById('partner-form');
  if (partnerForm) partnerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(partnerForm);
    if ([...partnerForm.elements].some((el) => el.required && !el.value.trim()) || !partnerForm.checkValidity()) { flashError('Vul alle velden in met een geldig e-mailadres.'); return; }
    fd.set('form-name', 'partner-aanvraag');
    const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fd).toString() }).catch(() => null);
    if (!res || !res.ok) { flashError('Versturen is niet gelukt. Mail ons via info@afterfile.nl.'); return; }
    ui.partnerFormSent = true; app.render();
  });
}
function flashError(msg) { ui.partnerFormError = msg; app.render(); }

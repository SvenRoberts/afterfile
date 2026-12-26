// Openbare pagina's: landing, inloggen, aanmelden, partners, veelgestelde vragen en privacy.
import { app, esc, iconSvg, logoMark, pageHeader, PLANS, renderSiteFooter, state, SUPABASE_KEY, SUPABASE_URL, ui } from './core.js';

export const FAQS = [
  { q: 'Wat is AfterFile?', a: 'Een persoonlijke plek om vast te leggen welke digitale accounts je hebt, wat je wensen zijn, wat naasten moeten regelen en wat je hun nog wilt zeggen.' },
  { q: 'Hoe worden mijn gegevens beveiligd?', a: 'Je accounts, wensen, instructies en brieven worden in je browser versleuteld met een sleutel die alleen met jouw persoonlijke code opengaat. Wij bewaren die code niet en kunnen de opgeslagen teksten niet lezen. Wel zichtbaar voor ons zijn je naam, geboortedatum en e-mailadres, je contacten, je abonnement en hoeveel onderdelen je hebt opgeslagen. Geen enkel systeem is volledig waterdicht.' },
  { q: 'Wat als ik mijn persoonlijke code kwijtraak?', a: 'Ben je nog ingelogd op een apparaat waar je gegevens open staan, dan maak je daar een nieuwe code. Anders zijn je teksten niet meer te openen, ook niet door ons. Bewaar de codekaart daarom op minstens twee veilige plekken.' },
  { q: 'Waarom kan ik geen wachtwoorden opslaan?', a: 'Bewust. Wachtwoorden, pincodes, DigiD-gegevens en crypto-herstelzinnen zijn te gevoelig om hier te bewaren. Gebruik een wachtwoordmanager en leg bij AfterFile vast welke je gebruikt en waar de noodtoegang ligt.' },
  { q: 'Hoe krijgen mijn naasten toegang?', a: 'Een vertrouwd contact meldt het overlijden via "Voor naasten" en stuurt de akte van overlijden mee. Twee medewerkers controleren de melding. Na minimaal 30 dagen krijgt het contact een link. Samen met jouw persoonlijke code gaan de gegevens open. Zorg dus dat je contact weet waar de codekaart ligt.' },
  { q: 'Wat als iemand ten onrechte een overlijden meldt?', a: 'Je krijgt direct en daarna wekelijks een waarschuwing per e-mail. Log in en stop de melding met één klik. Zonder jouw persoonlijke code kan de melder bovendien niets lezen.' },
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

export function renderPrivacy() {
  const row = (a, b, c) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`;
  const body = `${pageHeader({ kicker: 'Privacy en beveiliging', title: 'Wat we bewaren, en wat niet.' })}
    <div class="af-table-wrap"><table class="af-table">
      <thead><tr><th>Gegeven</th><th>Bewaren we dit?</th><th>Kunnen wij het lezen?</th></tr></thead><tbody>
      ${row('Accounts, wensen, instructies, brieven', 'Ja, versleuteld op jouw apparaat', 'Nee')}
      ${row('Je persoonlijke code', 'Nee', 'Nee')}
      ${row('Naam, geboortedatum, e-mailadres', 'Ja', 'Ja, nodig om een akte te controleren')}
      ${row('Naam en e-mailadres van contacten', 'Ja', 'Ja, nodig om contact op te nemen')}
      ${row('Akte van overlijden', 'Tot 30 dagen na de beslissing', 'Ja, alleen voor controle')}
      ${row('Wachtwoorden, pincodes, DigiD, crypto-herstelzinnen', 'Nee, niet invoeren', 'Niet van toepassing')}
      ${row('Kopieën van paspoorten en andere documenten', 'Nee', 'Niet van toepassing')}
    </tbody></table></div>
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
          <p style="color:#555;margin:0 0 24px;font-size:15px;">Vul je e-mailadres in. We sturen je een inloglink, geen wachtwoord nodig.</p>
          ${ui.loginEmailSent
            ? `<div style="background:rgba(47,93,217,.06);border:1px solid rgba(47,93,217,.18);border-radius:8px;padding:20px;text-align:center;">
                ${iconSvg('check', 20)}
                <div style="font-weight:700;color:#0f172a;margin:10px 0 6px;font-size:16px;">Check je e-mail!</div>
                <div style="color:#555;font-size:14px;">We hebben een inloglink verstuurd naar <strong>${esc(ui.loginEmailSent)}</strong>. Klik op de link om direct in te loggen.</div>
                <p style="color:#888;font-size:12px;margin-top:14px;">Niet in je inbox? Controleer ook de map Ongewenste e-mail of Spam.</p>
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
        <p style="text-align:center;margin-top:20px;font-size:13px;color:#888;">Nog geen account? <a href="#" data-nav="signup" style="color:#2F5DD9;font-weight:600;">Abonneer je hier</a></p>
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


export function renderLanding() {
  const checks = [
    'Overzicht van je digitale accounts',
    'Persoonlijke wensen en duidelijke instructies',
    'Brieven voor wie je lief is',
    'Versleuteld met een code die alleen jij hebt',
    'Vrijgave pas na controle door twee mensen',
    'Geen wachtwoorden: die horen in een wachtwoordmanager',
  ];
  const checkListHtml = checks.map(c => `<li>${iconSvg('check', 16)}<span>${esc(c)}</span></li>`).join('');

  const sharedFeatures = PLANS[0].features;
  const featureListHtml = sharedFeatures.map(f => `<li>${iconSvg('check', 14)}<span>${esc(f)}</span></li>`).join('');
  const plansHtml = `
    <div class="plan-card">
      <h3>Maandelijks</h3>
      <div class="plan-price-row"><span class="plan-price">€3,95</span><span class="plan-period">/ maand</span></div>
      <p class="plan-billing">Maandelijks opzegbaar</p>
      <ul class="plan-features">${featureListHtml}</ul>
      <button class="btn btn-secondary btn-block" data-nav="signup" data-plan="compleet" data-billing="month">Aan de slag</button>
    </div>
    <div class="plan-card plan-card--featured">
      <span class="plan-badge">Meest gekozen</span>
      <h3>Jaarlijks</h3>
      <div class="plan-price-row"><span class="plan-price">€39,95</span><span class="plan-period">/ jaar</span></div>
      <p class="plan-billing" style="display:flex;align-items:center;gap:6px;">
        Jaarlijks gefactureerd
        <span style="background:#2F5DD9;color:#fff;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:20px;letter-spacing:.03em;">BESPAAR 16%</span>
      </p>
      <ul class="plan-features">${featureListHtml}</ul>
      <button class="btn btn-primary btn-block" data-nav="signup" data-plan="compleet" data-billing="year">Aan de slag</button>
    </div>`;

  const faqs = FAQS;
  const faqHtml = faqs.map((f, i) => `
    <div class="faq-item ${ui.openFaqIndex === i ? 'open' : ''}">
      <button type="button" class="faq-question" data-action="toggle-faq" data-index="${i}">
        <span>${esc(f.q)}</span>
        ${iconSvg('chevron-down', 18)}
      </button>
      <div class="faq-answer"><p>${esc(f.a)}</p></div>
    </div>
  `).join('');

  return `
    <nav class="publicnav">
      <div class="publicnav-inner">
        <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
        <div class="publicnav-links">
          <a href="#" data-nav="melden">Voor naasten</a>
          <a href="#" data-nav="partner" style="font-weight:500;">Voor partners</a>
          <button class="btn btn-secondary btn-sm" data-nav="login" style="margin-right:6px;">Inloggen</button>
          <button class="btn btn-primary btn-sm" data-nav="signup" data-plan="compleet">Nu abonneren</button>
        </div>
      </div>
    </nav>
    <main class="page">
      <div class="container">
        <div class="hero-split">
          <div class="hero-photo">
            <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80" alt="Een glimlachend persoon, gerustgesteld dat alles geregeld is" loading="lazy">
            <div class="photo-callout">${iconSvg('check', 14)} Alles is geregeld</div>
          </div>
          <div class="hero-content">
            <div class="hero-kicker"><span class="brand-mark">${logoMark(27)}</span> AfterFile</div>
            <h1>Als jou iets overkomt, weten je dierbaren dan wat belangrijk is?</h1>
            <p class="hero-sub">Leg vast welke accounts je hebt, wat je wensen zijn en wat je nog wilt zeggen. Voor de mensen die je vertrouwt.</p>
            <ul class="check-list">${checkListHtml}</ul>
            <div class="hero-cta-row">
              <button class="btn btn-primary btn-lg" data-nav="signup" data-plan="compleet">Aan de slag</button>
              <span class="hero-cta-note">Kies jaarlijks en bespaar 16%, of begin maandelijks en pas later aan.</span>
            </div>
          </div>
        </div>

        <div class="section-divider"></div>

        <section class="security-section">
          <div class="section-heading">
            <span class="kicker">Beveiliging</span>
            <h2>Wij kunnen je opgeslagen teksten niet lezen.</h2>
            <p>Zo werkt het, zonder kleine lettertjes.</p>
          </div>
          <div class="security-grid">
            <div class="security-card">
              <div class="card-icon">${iconSvg('shield-check', 18)}</div>
              <h3>Versleuteld, altijd</h3>
              <p>Je accounts, wensen, instructies en brieven worden op je eigen apparaat versleuteld, voordat ze naar ons gaan.</p>
            </div>
            <div class="security-card">
              <div class="card-icon">${iconSvg('lock', 18)}</div>
              <h3>Eén persoonlijke code</h3>
              <p>Alleen met jouw code zijn je gegevens te lezen. Wij bewaren die code niet. Raak je hem kwijt, dan kunnen we hem niet herstellen.</p>
            </div>
            <div class="security-card">
              <div class="card-icon">${iconSvg('eye-off', 18)}</div>
              <h3>Strikte toegangscontrole</h3>
              <p>Na een overlijdensmelding controleren twee medewerkers de akte. Er geldt een wachttijd van minimaal 30 dagen en je krijgt waarschuwingen.</p>
            </div>
          </div>
        </section>

        <div class="section-divider"></div>

        <section class="pricing-section">
          <div class="section-heading">
            <span class="kicker">Pakketten</span>
            <h2>Compleet geregeld, voor iedereen</h2>
            <p>Één pakket, alles inbegrepen. Kies jaarlijks voor de beste prijs, of begin maandelijks.</p>
          </div>
          <div class="pricing-grid">${plansHtml}</div>
          <p class="control-line">${iconSvg('lock', 13)} Overzicht voor jezelf. Rust voor wie je lief is. Dat is AfterFile.</p>
          <p class="payment-row">Visa · Mastercard · iDEAL</p>
        </section>

        <div class="section-divider"></div>

        <section class="partner-landing-section">
          <div class="partner-landing-inner">
            <div class="partner-landing-left">
              <span class="kicker">Voor professionals</span>
              <h2>Werkt u in de financiële of juridische sector?</h2>
              <p>Word exclusief partner van AfterFile in uw regio.</p>
              <a href="#" class="btn btn-secondary" data-nav="partner" style="display:inline-flex;align-items:center;gap:6px;margin-top:4px;">Meer informatie voor partners ${iconSvg('chevron-right', 15)}</a>
            </div>
            <div class="partner-landing-right">
              <div class="partner-usp">${iconSvg('shield-check', 16)} <span><strong>Exclusief per regio</strong>, maximaal één partner per beroepsgroep</span></div>
              <div class="partner-usp">${iconSvg('shield-check', 16)} <span><strong>Gratis in de startfase</strong>, in ruil voor promotie bij uw cliënten</span></div>
              <div class="partner-usp">${iconSvg('shield-check', 16)} <span><strong>Eigen verwijslink</strong>, direct inzetbaar in nieuwsbrief of op website</span></div>
            </div>
          </div>
        </section>

        <div class="section-divider"></div>

        <section class="faq-section">
          <div class="section-heading">
            <span class="kicker">Veelgestelde vragen</span>
            <h2>Nog vragen?</h2>
          </div>
          <div class="faq-list">${faqHtml}</div>
        </section>
      </div>
    </main>
    ${renderSiteFooter()}
  `;
}

// Statuspaneel onder het meldformulier op de landingspagina: toont het resultaat van de
// laatst ingediende melding (gevonden/al lopend/al gedeeld/niet gevonden). Hergebruikt
// bewust de .checkin-card/.status-pill stijlen die eerder voor de (nu verwijderde)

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
                <h2 class="checkout-step-title">1. Uw e-mailadres <span class="info-dot" title="Je e-mailadres wordt gebruikt om in te loggen en voor herinneringen.">${iconSvg('info', 17)}</span></h2>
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
                  <li>Niet tevreden? Binnen 30 dagen na aankoop krijg je het volledige bedrag terug.</li>
                </ul>
              </div>

              <div class="summary-divider"></div>

              <div style="background:rgba(47,93,217,.05);border:1px solid rgba(47,93,217,.14);border-radius:7px;padding:10px 13px;font-size:12px;color:#2F5DD9;line-height:1.5;">
                ${iconSvg('check', 13)} <strong>Bespaar extra via referrals.</strong> Nodig een vriend uit met jouw persoonlijke code en ontvang 5% korting per actief lid, tot 100%.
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
  document.querySelector('.hero-photo img')?.addEventListener('error', (e) => { e.target.parentElement.classList.add('photo-fallback'); e.target.remove(); });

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
    const planKey = ui.selectedPlanKey || 'compleet';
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
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/create-checkout-session`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_KEY,
          },
          body: JSON.stringify({ email, name, plan: planKey, billingPeriod: ui.billingPeriod || 'year', referredBy }),
        },
      );
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Geen betaallink ontvangen');
      window.location.href = data.url;
      // geen render nodig, we redirecten
    } catch (e) {
      ui.signupSubmitting = false;
      ui.signupEmailError = 'Betaalpagina kon niet worden geopend: ' + (e && e.message ? e.message : 'onbekende fout');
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

// De startpagina, met het filmpje en de versleuteling om zelf te proberen.
import { esc, iconSvg, logoMark, PLANS, renderSiteFooter, ui } from './core.js';
import { FAQS } from './public.js';

const EXAMPLES = [
  { tab: 'Accounts', head: 'Gmail privé', badge: 'E-mail', rows: [['Wat moet ermee gebeuren?', 'Bewaren'], ['Toelichting', 'Hier komen alle rekeningen binnen. Toegang staat in mijn wachtwoordmanager, de noodkit ligt bij de notaris.']] },
  { tab: 'Wensen', head: 'Muziek bij mijn afscheid', badge: 'Uitvaart', rows: [['Je wens', 'Niets zwaars. Begin met iets waar oma op zou dansen, en laat de kinderen het laatste nummer kiezen.']] },
  { tab: 'Instructies', head: 'Bel de uitvaartverzekeraar', badge: 'Eerste week', rows: [['Uitleg', 'De polis ligt in de blauwe map, tweede plank in de werkkamer. Noem het polisnummer, dan regelen zij de rest.']] },
  { tab: 'Brieven', head: 'Aan Noor', badge: 'Voor je trouwdag', rows: [['Je brief', 'Lieve Noor, als je dit leest, ben ik er niet bij. Maar ik heb deze dag al honderd keer voor me gezien.']] },
];
const example = (i) => { const x = EXAMPLES[i]; return `<div class="ex-head"><strong>${esc(x.head)}</strong><span class="af-badge">${esc(x.badge)}</span></div><dl>${x.rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><p class="ex-note">Voorbeeld</p>`; };

export function renderLanding() {
  const features = PLANS[0].features.map((f) => `<li>${iconSvg('check', 16)}<span>${esc(f)}</span></li>`).join('');
  const steps = [
    ['Een contact meldt het', 'Alleen iemand die jij hebt aangewezen kan een melding doen, met de akte van overlijden.'],
    ['Twee mensen controleren', 'Twee medewerkers bekijken de akte, los van elkaar. Jij krijgt om de dag een waarschuwing.'],
    ['Een week wachttijd', 'Klopt het niet? Dan stop jij de melding met één klik en wordt er niets gedeeld.'],
    ['Hun codekaart opent alles', 'Je contact krijgt een link. Samen met de codekaart die jij hebt gegeven, gaat het open.'],
  ];
  return `
    <nav class="publicnav"><div class="publicnav-inner">
      <a href="#" class="brand" data-nav="landing"><span class="brand-mark">${logoMark(34)}</span> AfterFile</a>
      <div class="publicnav-links">
        <a href="#" class="nav-extra" data-nav="melden">Voor naasten</a><a href="#" class="nav-extra" data-nav="partner">Voor partners</a>
        <button class="btn btn-ghost btn-sm" data-nav="login">Inloggen</button>
        <button class="btn btn-primary btn-sm" data-nav="signup">Nu abonneren</button>
      </div></div></nav>
    <main class="lp">
      <section class="lp-hero"><div class="lp-wrap"><div class="hb" id="hb">
        <div class="hb-media">
          <video id="film-v" preload="none" playsinline tabindex="-1" aria-label="Filmpje van AfterFile: in een huis gaan één voor één de lampen aan. Alles is geregeld, dat geeft rust."></video>
          <picture><source media="(max-width: 860px)" srcset="media/start-staand.jpg"><img src="media/start-breed.jpg" alt="Een huis in de avond waar alle lampen branden. In de tuin zit een vrouw rustig met een kop thee, de hond slaapt." fetchpriority="high"></picture>
        </div>
        <h1>Alles is geregeld.</h1>
        <p>Leg vast welke accounts je hebt, wat je wensen zijn en wat je nog wilt zeggen. Voor de mensen die je vertrouwt.</p>
        <button class="btn hb-go" data-nav="signup">Aan de slag</button>
        <button type="button" class="btn hb-play" id="film-play"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>Bekijk het filmpje</button>
      </div></div></section>

      <section class="lp-sec"><div class="lp-wrap lp-show">
        <div><h2>Vier dingen die niemand anders kan opschrijven</h2>
          <div class="ex-tabs" role="tablist" aria-label="Voorbeelden">${EXAMPLES.map((x, i) => `<button type="button" role="tab" id="ex-t${i}" aria-controls="ex-panel" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}" data-ex="${i}">${x.tab}</button>`).join('')}</div></div>
        <div class="ex-card" id="ex-panel" role="tabpanel" aria-labelledby="ex-t0">${example(0)}</div>
      </div></section>

      <section class="lp-dark"><div class="lp-wrap">
        <h2>Je teksten gaan op slot voordat wij ze krijgen. Probeer maar.</h2>
        <div class="lock-grid">
          <div><label for="lock-in">Typ een zin</label><textarea id="lock-in" rows="4" maxlength="160" spellcheck="false">Lieve Anna, de sleutel ligt onder de tweede plank.</textarea></div>
          <div><span class="lock-label">Dit is wat wij ontvangen</span><output id="lock-out" for="lock-in"></output></div>
        </div>
        <p>Je accounts, wensen, instructies en brieven gaan op slot voordat ze je apparaat verlaten. Daarna bewaren wij ze, zodat je er overal bij kunt. Alleen jouw persoonlijke code opent ze, en na de vrijgave ook de codekaart van je contact. Wij bewaren die codes niet en kunnen ze dus ook niet herstellen. Wat je hier typt, blijft in je browser.</p>
      </div></section>

      <section class="lp-sec"><div class="lp-wrap">
        <h2>Wat er gebeurt als jij er niet meer bent</h2>
        <ol class="lp-steps">${steps.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
      </div></section>

      <section class="lp-sec lp-tint"><div class="lp-wrap lp-price">
        <div><h2>Eén pakket, alles erin</h2><ul class="lp-feats">${features}</ul><p class="lp-pay">Betalen met iDEAL, Visa of Mastercard.</p></div>
        <div class="price-pair">
          <div class="price main"><h3>Per jaar</h3><p class="amount">€39,95</p><p>Je bespaart 16% ten opzichte van per maand.</p><button class="btn btn-primary btn-block" data-nav="signup" data-billing="year">Kies per jaar</button></div>
          <div class="price"><h3>Per maand</h3><p class="amount">€3,95</p><p>Maandelijks opzegbaar.</p><button class="btn btn-secondary btn-block" data-nav="signup" data-billing="month">Kies per maand</button></div>
        </div>
      </div></section>

      <section class="lp-sec"><div class="lp-wrap lp-faq"><h2>Veelgestelde vragen</h2>
        <div>${FAQS.map((f) => `<details><summary>${esc(f.q)}${iconSvg('chevron-down', 18)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></div></section>

      <section class="lp-sec lp-partner"><div class="lp-wrap"><div><h2>Helpt u mensen met later?</h2><p>Bijvoorbeeld als uitvaartondernemer, vereniging of adviseur. Word gratis partner en ontvang € 10 per nieuwe klant via uw eigen link.</p></div>
        <button class="btn btn-secondary" data-nav="partner">Meer voor partners</button></div></section>
    </main>
    ${renderSiteFooter()}`;
}

export function wireLanding() {
  const root = document.querySelector('.lp'); if (!root) return;
  // Het filmpje wordt pas opgehaald en afgespeeld als iemand op de knop drukt.
  const banner = document.getElementById('hb'), film = document.getElementById('film-v');
  const stop = () => { banner.classList.remove('playing'); film.controls = false; film.tabIndex = -1; };
  document.getElementById('film-play').addEventListener('click', () => {
    film.src = `media/film-${matchMedia('(max-width: 860px)').matches ? 'staand' : 'breed'}.mp4`;
    banner.classList.add('playing'); film.controls = true; film.tabIndex = 0; film.focus({ preventScroll: true }); film.play().catch(stop);
  });
  film.addEventListener('ended', stop);

  const tabs = [...root.querySelectorAll('[data-ex]')], panel = document.getElementById('ex-panel');
  const pick = (i, focus) => { tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; }); panel.innerHTML = example(i); panel.setAttribute('aria-labelledby', `ex-t${i}`); if (focus) tabs[i].focus(); };
  tabs.forEach((t, i) => { t.addEventListener('click', () => pick(i)); t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });

  // Echte versleuteling (AES-256-GCM) met een wegwerpsleutel die alleen in dit tabblad bestaat.
  const box = document.getElementById('lock-in'), out = document.getElementById('lock-out');
  const key = crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']); let turn = 0;
  const seal = async () => {
    const mine = ++turn; if (!box.value) { out.textContent = 'Niets.'; return; }
    const bytes = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: crypto.getRandomValues(new Uint8Array(12)) }, await key, new TextEncoder().encode(box.value)));
    if (mine === turn) out.textContent = btoa(String.fromCharCode(...bytes));
  };
  box.addEventListener('input', seal); seal();
}

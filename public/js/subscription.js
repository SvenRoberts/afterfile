// Abonnement en vrienden uitnodigen. Gebruikt de bestaande Stripe-functies.
import { legalNote } from './public.js';
import { app, callFunction, esc, flashToast, iconSvg, pageHeader, PLANS, state, supabase, ui } from './core.js';

const CHECKOUT_ERRORS = { active: 'Er loopt al een abonnement voor dit account. Ververs de pagina.', rate: 'Te veel pogingen. Probeer het over een uur opnieuw.' };
async function startCheckout(billingPeriod) {
  if (!state.account || ui.checkoutRedirecting) return;
  ui.checkoutRedirecting = true; app.render();
  const res = await callFunction('create-checkout-session', { name: state.account.name, billingPeriod, referredBy: localStorage.getItem('af_ref') || '' });
  if (res.ok && res.data.url) { window.location.href = res.data.url; return; }
  ui.checkoutRedirecting = false; app.render();
  flashToast(CHECKOUT_ERRORS[res.data?.error] || 'De betaalpagina kon niet worden geopend. Probeer het later opnieuw.');
}

export function renderSubscription() {
  const plan = state.account ? state.account.plan : 'basis';
  const isBasis = plan === 'basis';
  const subStatus = state.account && state.account.subscriptionStatus;
  const isCanceling = subStatus === 'canceling';
  const isTrialing = subStatus === 'trialing';
  const billingPeriod = state.account && state.account.billingPeriod || 'year';
  const planData = PLANS.find(p => p.key === plan) || PLANS[0];
  const compleetData = PLANS.find(p => p.key === 'compleet');

  const fmtDate = (iso) => iso
    ? new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })
    : '–';

  const since = fmtDate(state.account && state.account.createdAt);
  const periodEnd = fmtDate(state.account && state.account.currentPeriodEnd);
  const hasEnd = !!(state.account && state.account.currentPeriodEnd);
  const lastPaymentIso = state.account && state.account.lastPaymentAt;
  const isPastDue = subStatus === 'past_due';

  const dateRows = [];
  if (plan !== 'basis') {
    if (lastPaymentIso) dateRows.push({ label: 'Laatste betaling', val: fmtDate(lastPaymentIso) });
    if (hasEnd && !isPastDue) dateRows.push({ label: isCanceling ? 'Toegang tot en met' : isTrialing ? 'Proefperiode tot' : 'Volgende verlenging', val: periodEnd });
  }

  const metaRowStyle = 'display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(47,93,217,.08);';
  const metaRows = [
    { label: 'Lid sinds', val: since },
    ...dateRows,
  ].map(r => `
    <div style="${metaRowStyle}">
      <span style="font-size:15px;color:var(--color-text-muted);">${r.label}</span>
      <span style="font-size:15px;font-weight:600;color:#0F1222;">${r.val}</span>
    </div>`).join('');

  const statusBadge = isCanceling
    ? `<span style="display:inline-flex;align-items:center;gap:5px;background:#FFF3CD;color:#92640A;font-size:14.5px;font-weight:700;padding:3px 10px;border-radius:20px;margin-left:10px;">Opgezegd</span>`
    : '';

  // Facturatiemethode rij (met schakeloptie)
  const billingLabel = billingPeriod === 'month' ? 'Maandelijks gefactureerd' : 'Jaarlijks gefactureerd';
  const switchTarget = billingPeriod === 'month' ? 'year' : 'month';
  const switchLabel = billingPeriod === 'month' ? 'Omzetten naar jaarlijks' : 'Omzetten naar maandelijks';
  const pendingBillingPeriod = state.account && state.account.pendingBillingPeriod;
  const canSwitch = !isCanceling && plan !== 'basis';
  const pendingLabel = pendingBillingPeriod === 'month' ? 'maandelijks' : 'jaarlijks';
  const switchRow = canSwitch ? `
    <div style="${metaRowStyle}">
      <span style="display:flex;flex-direction:column;gap:3px;">
        <span style="display:flex;align-items:center;gap:7px;">
          <span style="font-size:15px;color:var(--color-text-muted);">${billingLabel}</span>
          ${isTrialing ? `<span style="font-size:14.5px;font-weight:700;background:rgba(47,93,217,.1);color:#2F5DD9;padding:2px 7px;border-radius:20px;">Proefperiode</span>` : ''}
        </span>
        ${ui.confirm === 'periode' ? `<span style="font-size:14.5px;color:var(--color-text-muted);">${switchTarget === 'year' ? 'We schrijven direct het jaarbedrag af, min wat je voor deze maand nog tegoed hebt.' : 'Je tegoed van dit jaar verrekenen we met de komende maanden.'}</span>` : ''}
        ${pendingBillingPeriod ? `<span style="font-size:14.5px;color:var(--color-text-muted);">Wordt ${pendingLabel} na volgende verlenging</span>` : ''}
      </span>
      ${!pendingBillingPeriod ? `<button class="btn btn-secondary btn-sm" data-action="switch-billing-period" data-period="${switchTarget}"
        style="font-size:14.5px;padding:3px 10px;border-radius:5px;" ${ui.billingPeriodSwitching ? 'disabled' : ''}>
        ${ui.billingPeriodSwitching ? 'Bezig…' : ui.confirm === 'periode' ? 'Zeker weten? Klik nogmaals' : switchLabel}
      </button>` : `<button class="btn btn-secondary btn-sm" data-action="cancel-billing-switch"
        style="font-size:14.5px;padding:3px 10px;border-radius:5px;">Annuleren</button>`}
    </div>` : `
    <div style="${metaRowStyle}">
      <span style="font-size:15px;color:var(--color-text-muted);">${billingLabel}</span>
    </div>`;

  const refDiscount = (state.account && state.account.referralDiscountPct) || 0;
  const baseMonthly = 3.95;
  const baseYearly  = 39.95;
  const discountedMonthly = refDiscount > 0 ? (baseMonthly * (1 - refDiscount / 100)).toFixed(2).replace('.', ',') : null;
  const discountedYearly  = refDiscount > 0 ? (baseYearly  * (1 - refDiscount / 100)).toFixed(2).replace('.', ',') : null;

  const priceDisplay = plan === 'basis'
    ? `<div style="font-size:24px;font-weight:700;color:#2F5DD9;letter-spacing:-.02em;">${esc(planData.price)}</div>
       <div style="font-size:14.5px;color:var(--color-text-muted);">${esc(planData.period)}</div>`
    : refDiscount > 0
      ? `<div style="font-size:15px;color:var(--color-text-muted);text-decoration:line-through;line-height:1;">${billingPeriod === 'month' ? '€3,95' : '€39,95'}</div>
         <div style="font-size:24px;font-weight:700;color:#2F5DD9;letter-spacing:-.02em;">€${billingPeriod === 'month' ? discountedMonthly : discountedYearly}</div>
         <div style="font-size:14.5px;color:var(--color-text-muted);">${billingPeriod === 'month' ? '/ maand' : '/ jaar'}</div>
         <div style="font-size:14.5px;font-weight:700;color:#22C55E;margin-top:2px;">${refDiscount}% ref korting</div>`
      : `<div style="font-size:24px;font-weight:700;color:#2F5DD9;letter-spacing:-.02em;">${billingPeriod === 'month' ? '€3,95' : '€39,95'}</div>
         <div style="font-size:14.5px;color:var(--color-text-muted);">${billingPeriod === 'month' ? '/ maand' : '/ jaar'}</div>`;

  const planCard = `
    <div style="background:#fff;border:1px solid rgba(47,93,217,.22);border-radius:8px;padding:24px 28px;margin-bottom:20px;max-width:520px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px;">
        <div>
          <div style="font-size:14.5px;font-weight:700;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;">Huidig pakket</div>
          <div style="display:flex;align-items:center;gap:0;">
            <span style="font-size:22px;font-weight:700;color:#0F1222;letter-spacing:-.02em;">${esc(planData.name)}</span>
            ${statusBadge}
          </div>
          <div style="font-size:15px;color:var(--color-text-muted);margin-top:2px;">${billingPeriod === 'month' ? 'Maandelijks gefactureerd' : 'Jaarlijks gefactureerd, bespaar 16%'}</div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          ${priceDisplay}
        </div>
      </div>
      ${metaRows}
      ${plan !== 'basis' ? switchRow : ''}
    </div>`;

  if (isBasis) {
    const upgradeCard = `
      <div style="background:linear-gradient(135deg,#2F5DD9 0%,#7A4DF0 100%);border-radius:8px;padding:24px 28px;max-width:520px;color:#fff;">
        <div style="font-size:16px;font-weight:700;margin-bottom:4px;">Upgrade naar Compleet</div>
        <div style="font-size:15px;opacity:.8;margin-bottom:18px;">${esc(compleetData.billing)}</div>
        <ul style="list-style:none;margin:0 0 22px;padding:0;display:flex;flex-direction:column;gap:7px;">
          ${compleetData.features.map(f => `<li style="font-size:15px;display:flex;align-items:flex-start;gap:8px;opacity:.92;">${iconSvg('check', 13)}<span>${esc(f)}</span></li>`).join('')}
        </ul>
        <div class="af-row">${[['year', '€39,95 per jaar'], ['month', '€3,95 per maand']].map(([k, label]) => `<button class="btn" style="background:#fff;color:#2F5DD9;" data-action="upgrade-plan" data-period="${k}" ${ui.checkoutRedirecting ? 'disabled' : ''}>${ui.checkoutRedirecting ? 'Bezig…' : `Kies ${label}`}</button>`).join('')}</div>
      </div>
      <div style="max-width:520px;margin-top:14px;">${legalNote('een abonnement te kiezen')}</div>`;
    return `
      ${pageHeader({ kicker: 'Abonnement', title: 'Mijn abonnement.' })}
      ${planCard}
      ${upgradeCard}`;
  }

  // Cancel sectie
  let cancelSection;
  if (isCanceling) {
    cancelSection = `
      <div style="background:#FFF9EC;border:1px solid #F5C842;border-radius:8px;padding:20px 24px;max-width:520px;">
        <div style="font-size:15px;font-weight:700;color:#92640A;margin-bottom:6px;">Je abonnement is opgezegd</div>
        <div style="font-size:15px;color:#A07830;line-height:1.65;">
          ${hasEnd ? `Je houdt toegang tot en met <strong>${periodEnd}</strong>.` : 'Je houdt toegang tot het einde van de betaalde periode.'}
        </div>
      </div>`;
  } else if (ui.cancelConfirming) {
    cancelSection = `
      <div style="background:#fff;border:1px solid rgba(232,72,72,.3);border-radius:8px;padding:24px 28px;max-width:520px;">
        <div style="font-size:16px;font-weight:700;color:#0F1222;margin-bottom:10px;">Weet je het zeker?</div>
        <div style="font-size:15px;color:#4A5568;line-height:1.7;margin-bottom:22px;">
          Je abonnement stopt aan het einde van de betaalde periode${hasEnd ? ` (<strong>${periodEnd}</strong>)` : ''}.
          Je behoudt tot die datum gewoon toegang tot al je gegevens.
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-sm" data-action="cancel-subscription"
            style="background:#E53E3E;color:#fff;border:none;font-weight:700;">
            Ja, definitief opzeggen
          </button>
          <button class="btn btn-secondary btn-sm" data-action="back-from-cancel">Terug</button>
        </div>
      </div>`;
  } else {
    cancelSection = `
      <div style="max-width:520px;padding-top:4px;">
        <button class="btn btn-secondary btn-sm" data-action="open-cancel-confirm">
          Abonnement opzeggen
        </button>
      </div>`;
  }

  return `
    ${pageHeader({ kicker: 'Abonnement', title: 'Mijn abonnement.' })}
    ${isPastDue ? `<div class="af-alert" role="alert" style="max-width:520px"><h3>Je laatste betaling is niet gelukt</h3><p>We proberen het automatisch nog een keer. Mail <a href="mailto:info@afterfile.nl">info@afterfile.nl</a> als je wilt weten hoe je dit oplost.</p></div>` : ''}
    ${planCard}
    ${cancelSection}
    <p class="af-note" style="max-width:520px;margin-top:22px;">Net een abonnement afgesloten? Binnen 14 dagen krijg je alles terug. <a href="#" data-nav="herroepen">Aankoop ongedaan maken</a></p>`;
}

export function renderInvite() {
  const plan = state.account ? state.account.plan : 'basis';
  const refCode = state.account && state.account.refCode;
  const refLink = refCode ? `https://afterfile.nl/?ref=${refCode}` : '';

  const referralNames = (state.account && state.account.referralNames) || [];
  const referralNamesHtml = referralNames.length > 0
    ? `<div style="margin-top:16px;border-top:1px solid rgba(47,93,217,.12);padding-top:14px;">
        <div style="font-size:14.5px;font-weight:700;color:var(--color-text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;">Mijn refs</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${referralNames.map(n => `<span style="background:rgba(47,93,217,.07);border:1px solid rgba(47,93,217,.18);border-radius:20px;padding:3px 10px;font-size:14.5px;color:#0F1222;">${esc(n)}</span>`).join('')}
        </div>
      </div>`
    : '';

  const inviteForm = ui.inviteFriendSent
    ? `<div style="background:rgba(34,197,94,.07);border:1px solid rgba(34,197,94,.28);border-radius:8px;padding:14px 16px;display:flex;align-items:center;gap:10px;margin-top:16px;">
        ${iconSvg('check', 16)}
        <span style="font-size:15px;color:#166534;font-weight:600;">Uitnodiging verstuurd!</span>
      </div>`
    : `<form id="invite-friend-form" novalidate style="margin-top:16px;">
        <div style="font-size:14.5px;font-weight:600;color:#0F1222;margin-bottom:8px;">Vriend uitnodigen via e-mail</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="invite-friend-email" type="email" placeholder="E-mailadres van je vriend" autocomplete="off"
            value="${esc(ui.inviteFriendEmail || '')}"
            style="flex:1;min-width:180px;height:36px;padding:0 12px;border:1px solid rgba(47,93,217,.22);border-radius:6px;font-size:15px;color:#0F1222;outline:none;">
          <button type="submit" class="btn btn-primary btn-sm"
            style="font-size:14.5px;padding:0 16px;height:36px;flex-shrink:0;"
            ${ui.inviteFriendSubmitting ? 'disabled' : ''}>
            ${ui.inviteFriendSubmitting ? 'Bezig...' : 'Uitnodigen'}
          </button>
        </div>
        ${ui.inviteFriendError ? `<p style="font-size:14.5px;color:#E53E3E;margin:6px 0 0;">${esc(ui.inviteFriendError)}</p>` : ''}
      </form>`;

  if (!refCode || plan === 'basis') {
    return `
      ${pageHeader({ kicker: 'Vrienden uitnodigen', title: 'Vrienden uitnodigen.' })}
      <div style="background:#fff;border:1px solid rgba(47,93,217,.18);border-radius:8px;padding:24px 28px;max-width:520px;color:#555;font-size:15px;">
        Vrienden uitnodigen is beschikbaar zodra je een actief abonnement hebt.
      </div>`;
  }

  return `
    ${pageHeader({ kicker: 'Vrienden uitnodigen', title: 'Vrienden uitnodigen.' })}
    <div style="background:#fff;border:1px solid rgba(47,93,217,.22);border-radius:8px;padding:22px 28px;max-width:520px;margin-bottom:20px;">
      <p style="font-size:15px;color:#4A5568;margin:0 0 14px;">Nodig iemand uit via e-mail, hun referral-code is al ingevuld. Je krijgt 5% korting zodra één vriend een abonnement neemt, en 5% extra bij elke 5 vrienden.</p>
      <div style="background:rgba(47,93,217,.04);border:1px solid rgba(47,93,217,.14);border-radius:6px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px;flex-wrap:wrap;">
        <span style="font-size:14.5px;font-family:monospace;color:#0F1222;word-break:break-all;">${esc(refLink)}</span>
        <button class="btn btn-secondary btn-sm" data-action="copy-ref-link" data-link="${esc(refLink)}" style="font-size:14.5px;padding:3px 10px;flex-shrink:0;">Kopiëren</button>
      </div>
      ${inviteForm}
      <a href="#" data-nav="faq" style="font-size:14.5px;color:#2F5DD9;text-decoration:none;font-weight:600;display:inline-block;margin-top:12px;">Meer informatie →</a>
      ${referralNamesHtml}
    </div>`;
}

export function wireSubscription() {
  document.querySelectorAll('[data-action="upgrade-plan"]').forEach(btn => {
    btn.addEventListener('click', () => startCheckout(btn.dataset.period));
  });


  document.querySelectorAll('[data-action="copy-ref-link"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const link = btn.getAttribute('data-link') || '';
      navigator.clipboard.writeText(link).then(() => {
        btn.textContent = 'Gekopieerd!';
        setTimeout(() => { btn.textContent = 'Kopiëren'; }, 2000);
      }).catch(() => {
        flashToast('Kopiëren mislukt. Kopieer de link handmatig.');
      });
    });
  });

  const openCancelBtn = document.querySelector('[data-action="open-cancel-confirm"]');
  if (openCancelBtn) {
    openCancelBtn.addEventListener('click', () => {
      ui.cancelConfirming = true;
      app.render();
    });
  }

  const backFromCancelBtn = document.querySelector('[data-action="back-from-cancel"]');
  if (backFromCancelBtn) {
    backFromCancelBtn.addEventListener('click', () => {
      ui.cancelConfirming = false;
      app.render();
    });
  }

  const cancelSubBtn = document.querySelector('[data-action="cancel-subscription"]');
  if (cancelSubBtn) {
    cancelSubBtn.addEventListener('click', async () => {
      cancelSubBtn.disabled = true;
      cancelSubBtn.textContent = 'Bezig...';
      const res = await callFunction('cancel-subscription', {});
      if (res.ok) {
        Object.assign(state.account, { subscriptionStatus: res.data.status, currentPeriodEnd: res.data.end || state.account.currentPeriodEnd });
        ui.cancelConfirming = false; app.render();
        flashToast('Je abonnement is opgezegd.');
      } else {
        cancelSubBtn.disabled = false; cancelSubBtn.textContent = 'Ja, definitief opzeggen';
        flashToast('Opzeggen is niet gelukt. Probeer het opnieuw of mail info@afterfile.nl.');
      }
    });
  }

  const switchBillingBtn = document.querySelector('[data-action="switch-billing-period"]');
  if (switchBillingBtn) {
    switchBillingBtn.addEventListener('click', async () => {
      const targetPeriod = switchBillingBtn.dataset.period;
      if (ui.confirm !== 'periode') { ui.confirm = 'periode'; return app.render(); }
      ui.confirm = null;
      ui.billingPeriodSwitching = true;
      app.render();
      try {
        const { data, error } = await supabase.functions.invoke('change-billing-period', {
          body: { billing_period: targetPeriod },
        });
        if (error) throw error;
        if (data && data.ok) {
          state.account.billingPeriod = targetPeriod;
          state.account.pendingBillingPeriod = null;
          const label = targetPeriod === 'year' ? 'jaarlijks' : 'maandelijks';
          flashToast(`Abonnement omgezet naar ${label}.`);
        } else {
          flashToast((data && data.error) || 'Er ging iets mis. Probeer het opnieuw.');
        }
      } catch (e) {
        console.error('change-billing-period fout:', e);
        flashToast('Er ging iets mis. Probeer het opnieuw.');
      }
      ui.billingPeriodSwitching = false;
      app.render();
    });
  }

  const cancelBillingSwitchBtn = document.querySelector('[data-action="cancel-billing-switch"]');
  if (cancelBillingSwitchBtn) {
    cancelBillingSwitchBtn.addEventListener('click', async () => {
      try {
        const { error } = await supabase.functions.invoke('change-billing-period', {
          body: { billing_period: state.account.billingPeriod },
        });
        if (error) throw error;
        state.account.pendingBillingPeriod = null;
        flashToast('Geplande wijziging geannuleerd.');
      } catch (e) {
        flashToast('Er ging iets mis. Probeer opnieuw.');
      }
      app.render();
    });
  }

  const inviteFriendForm = document.getElementById('invite-friend-form');
  if (inviteFriendForm) inviteFriendForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const friendEmail = (document.getElementById('invite-friend-email')?.value || '').trim().toLowerCase();
    ui.inviteFriendEmail = friendEmail;
    ui.inviteFriendError = null;
    if (!friendEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(friendEmail)) {
      ui.inviteFriendError = 'Vul een geldig e-mailadres in.';
      app.render();
      return;
    }
    const refCode = (state.account && state.account.refCode) || '';
    if (!refCode) { ui.inviteFriendError = 'Jouw referral-code kon niet worden opgehaald.'; app.render(); return; }
    ui.inviteFriendSubmitting = true;
    app.render();
    try {
      const res = await callFunction('send-referral-invite', { friendEmail });
      if (!res.ok) throw new Error(res.data?.error || 'server');
      ui.inviteFriendSent = true;
      ui.inviteFriendEmail = '';
      setTimeout(() => { ui.inviteFriendSent = false; app.render(); }, 5000);
    } catch (err) {
      ui.inviteFriendError = { rate: 'Je kunt maximaal 5 uitnodigingen per dag versturen. Probeer het morgen weer.', recent: 'Dit adres heeft deze week al een uitnodiging gekregen.' }[err.message] || 'Er ging iets mis. Probeer het opnieuw.';
    }
    ui.inviteFriendSubmitting = false;
    app.render();
  });
}

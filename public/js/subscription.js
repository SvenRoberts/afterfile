// Abonnement en vrienden uitnodigen. Gebruikt de bestaande Stripe-functies.
import { app, esc, flashToast, iconSvg, pageHeader, PLANS, state, supabase, SUPABASE_KEY, SUPABASE_URL, ui } from './core.js';

async function startCheckout(planKey) {
  if (!supabase || !state.account || ui.checkoutRedirecting) return;
  ui.checkoutRedirecting = true;
  app.render();
  try {
    const referredBy = localStorage.getItem('af_ref') || null;
    const { data, error } = await supabase.functions.invoke('create-checkout-session', { body: { email: state.account.email, name: state.account.name, plan: planKey, billingPeriod: ui.billingPeriod || 'year', referredBy } });
    // Lees de foutmelding uit de response zodat we precies weten wat er mis gaat
    const errMsg = (data && data.error) ? data.error : (error && (error.message || JSON.stringify(error))) || null;
    if (errMsg || !data || !data.url) throw new Error(errMsg || 'Geen checkout-url ontvangen');
    window.location.href = data.url;
  } catch (e) {
    console.error('Stripe checkout starten mislukt:', e);
    ui.checkoutRedirecting = false;
    flashToast('Betaalpagina mislukt: ' + (e && e.message ? e.message : 'onbekende fout'));
    app.render();
  }
}

// Echte upgrade voor klanten die al een betaald abonnement hebben (Compleet -> Premium): past
// de BESTAANDE Stripe-subscription aan (prijs wijzigen met proration) via de
// change-subscription-plan Edge Function, in plaats van een nieuwe Checkout Session/subscription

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

  // Bereken verlengingsdatum vanuit laatste betaling + facturatietermijn
  const computeNextRenewal = (lastPaymentIso, period) => {
    if (!lastPaymentIso) return null;
    const d = new Date(lastPaymentIso);
    if (period === 'month') d.setMonth(d.getMonth() + 1);
    else d.setFullYear(d.getFullYear() + 1);
    return d.toISOString();
  };

  const since = fmtDate(state.account && state.account.createdAt);
  const lastPaymentIso = state.account && state.account.lastPaymentAt;
  const lastPayment = fmtDate(lastPaymentIso);
  const currentPeriodEndIso = state.account && state.account.currentPeriodEnd;
  const periodEnd = fmtDate(currentPeriodEndIso);

  // Volgende verlenging = laatste betaling + termijn (zelf berekend)
  const nextRenewalIso = computeNextRenewal(lastPaymentIso, billingPeriod);
  const nextRenewal = fmtDate(nextRenewalIso);

  // Datumrijen afhankelijk van status
  let dateRows = [];
  if (plan !== 'basis') {
    if (isCanceling) {
      dateRows = [
        { label: 'Laatste betaling', val: lastPayment },
        { label: 'Toegang tot en met', val: periodEnd },
      ];
    } else if (isTrialing) {
      dateRows = [
        { label: 'Proefperiode tot', val: periodEnd },
      ];
    } else if (lastPaymentIso) {
      dateRows = [
        { label: 'Laatste betaling', val: lastPayment },
        { label: 'Volgende verlenging', val: nextRenewal },
      ];
    } else if (currentPeriodEndIso) {
      // Geen betaling geregistreerd (bijv. net omgezet van proefperiode) , gebruik Stripe's period end als fallback
      dateRows = [
        { label: 'Volgende verlenging', val: periodEnd },
      ];
    }
  }

  const metaRowStyle = 'display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(47,93,217,.08);';
  const metaRows = [
    { label: 'Lid sinds', val: since },
    ...dateRows,
  ].map(r => `
    <div style="${metaRowStyle}">
      <span style="font-size:13px;color:#9AAAC8;">${r.label}</span>
      <span style="font-size:13px;font-weight:600;color:#0F1222;">${r.val}</span>
    </div>`).join('');

  const statusBadge = isCanceling
    ? `<span style="display:inline-flex;align-items:center;gap:5px;background:#FFF3CD;color:#92640A;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;margin-left:10px;">Opgezegd</span>`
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
          <span style="font-size:13px;color:#9AAAC8;">${billingLabel}</span>
          ${isTrialing ? `<span style="font-size:10px;font-weight:700;background:rgba(47,93,217,.1);color:#2F5DD9;padding:2px 7px;border-radius:20px;">Proefperiode</span>` : ''}
        </span>
        ${pendingBillingPeriod ? `<span style="font-size:11px;color:#9AAAC8;">Wordt ${pendingLabel} na volgende verlenging</span>` : ''}
      </span>
      ${!pendingBillingPeriod ? `<button class="btn btn-secondary btn-sm" data-action="switch-billing-period" data-period="${switchTarget}"
        style="font-size:11px;padding:3px 10px;border-radius:5px;" ${ui.billingPeriodSwitching ? 'disabled' : ''}>
        ${ui.billingPeriodSwitching ? 'Bezig…' : switchLabel}
      </button>` : `<button class="btn btn-secondary btn-sm" data-action="cancel-billing-switch"
        style="font-size:11px;padding:3px 10px;border-radius:5px;">Annuleren</button>`}
    </div>` : `
    <div style="${metaRowStyle}">
      <span style="font-size:13px;color:#9AAAC8;">${billingLabel}</span>
    </div>`;

  const refDiscount = (state.account && state.account.referralDiscountPct) || 0;
  const baseMonthly = 3.95;
  const baseYearly  = 39.95;
  const discountedMonthly = refDiscount > 0 ? (baseMonthly * (1 - refDiscount / 100)).toFixed(2).replace('.', ',') : null;
  const discountedYearly  = refDiscount > 0 ? (baseYearly  * (1 - refDiscount / 100)).toFixed(2).replace('.', ',') : null;

  const priceDisplay = plan === 'basis'
    ? `<div style="font-size:24px;font-weight:700;color:#2F5DD9;letter-spacing:-.02em;">${esc(planData.price)}</div>
       <div style="font-size:12px;color:#9AAAC8;">${esc(planData.period)}</div>`
    : refDiscount > 0
      ? `<div style="font-size:14px;color:#9AAAC8;text-decoration:line-through;line-height:1;">${billingPeriod === 'month' ? '€3,95' : '€39,95'}</div>
         <div style="font-size:24px;font-weight:700;color:#2F5DD9;letter-spacing:-.02em;">€${billingPeriod === 'month' ? discountedMonthly : discountedYearly}</div>
         <div style="font-size:12px;color:#9AAAC8;">${billingPeriod === 'month' ? '/ maand' : '/ jaar'}</div>
         <div style="font-size:11px;font-weight:700;color:#22C55E;margin-top:2px;">${refDiscount}% ref korting</div>`
      : `<div style="font-size:24px;font-weight:700;color:#2F5DD9;letter-spacing:-.02em;">${billingPeriod === 'month' ? '€3,95' : '€39,95'}</div>
         <div style="font-size:12px;color:#9AAAC8;">${billingPeriod === 'month' ? '/ maand' : '/ jaar'}</div>`;

  const planCard = `
    <div style="background:#fff;border:1px solid rgba(47,93,217,.22);border-radius:8px;padding:24px 28px;margin-bottom:20px;max-width:520px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px;">
        <div>
          <div style="font-size:11px;font-weight:700;color:#9AAAC8;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;">Huidig pakket</div>
          <div style="display:flex;align-items:center;gap:0;">
            <span style="font-size:22px;font-weight:700;color:#0F1222;letter-spacing:-.02em;">${esc(planData.name)}</span>
            ${statusBadge}
          </div>
          <div style="font-size:13px;color:#9AAAC8;margin-top:2px;">${billingPeriod === 'month' ? 'Maandelijks gefactureerd' : 'Jaarlijks gefactureerd, bespaar 16%'}</div>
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
        <div style="font-size:13px;opacity:.8;margin-bottom:18px;">${esc(compleetData.billing)}</div>
        <ul style="list-style:none;margin:0 0 22px;padding:0;display:flex;flex-direction:column;gap:7px;">
          ${compleetData.features.map(f => `<li style="font-size:13px;display:flex;align-items:flex-start;gap:8px;opacity:.92;">${iconSvg('check', 13)}<span>${esc(f)}</span></li>`).join('')}
        </ul>
        <button class="btn" style="background:#fff;color:#2F5DD9;font-weight:700;font-size:14px;" data-action="upgrade-plan" data-plan="compleet" ${ui.checkoutRedirecting ? 'disabled' : ''}>${ui.checkoutRedirecting ? 'Bezig...' : `Upgraden naar Compleet, ${esc(compleetData.price)}${esc(compleetData.period)}`}</button>
      </div>`;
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
        <div style="font-size:14px;font-weight:700;color:#92640A;margin-bottom:6px;">Je abonnement is opgezegd</div>
        <div style="font-size:13px;color:#A07830;line-height:1.65;">
          Je houdt toegang tot en met <strong>${periodEnd}</strong>.
        </div>
      </div>`;
  } else if (ui.cancelConfirming) {
    const endDate = currentPeriodEndIso ? periodEnd : nextRenewal;
    cancelSection = `
      <div style="background:#fff;border:1px solid rgba(232,72,72,.3);border-radius:8px;padding:24px 28px;max-width:520px;">
        <div style="font-size:16px;font-weight:700;color:#0F1222;margin-bottom:10px;">Weet je het zeker?</div>
        <div style="font-size:13px;color:#4A5568;line-height:1.7;margin-bottom:22px;">
          Je abonnement wordt per einde van de lopende betaalperiode (<strong>${endDate}</strong>) beëindigd.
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
    ${planCard}
    ${cancelSection}`;
}

export function renderInvite() {
  const plan = state.account ? state.account.plan : 'basis';
  const refCode = state.account && state.account.refCode;
  const refLink = refCode ? `https://afterfile.nl/?ref=${refCode}` : '';

  const referralNames = (state.account && state.account.referralNames) || [];
  const referralNamesHtml = referralNames.length > 0
    ? `<div style="margin-top:16px;border-top:1px solid rgba(47,93,217,.12);padding-top:14px;">
        <div style="font-size:11px;font-weight:700;color:#9AAAC8;text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px;">Mijn refs</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${referralNames.map(n => `<span style="background:rgba(47,93,217,.07);border:1px solid rgba(47,93,217,.18);border-radius:20px;padding:3px 10px;font-size:12px;color:#0F1222;">${esc(n)}</span>`).join('')}
        </div>
      </div>`
    : '';

  const inviteForm = ui.inviteFriendSent
    ? `<div style="background:rgba(34,197,94,.07);border:1px solid rgba(34,197,94,.28);border-radius:8px;padding:14px 16px;display:flex;align-items:center;gap:10px;margin-top:16px;">
        ${iconSvg('check', 16)}
        <span style="font-size:13px;color:#166534;font-weight:600;">Uitnodiging verstuurd!</span>
      </div>`
    : `<form id="invite-friend-form" novalidate style="margin-top:16px;">
        <div style="font-size:12px;font-weight:600;color:#0F1222;margin-bottom:8px;">Vriend uitnodigen via e-mail</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="invite-friend-email" type="email" placeholder="E-mailadres van je vriend" autocomplete="off"
            value="${esc(ui.inviteFriendEmail || '')}"
            style="flex:1;min-width:180px;height:36px;padding:0 12px;border:1px solid rgba(47,93,217,.22);border-radius:6px;font-size:13px;color:#0F1222;outline:none;">
          <button type="submit" class="btn btn-primary btn-sm"
            style="font-size:12px;padding:0 16px;height:36px;flex-shrink:0;"
            ${ui.inviteFriendSubmitting ? 'disabled' : ''}>
            ${ui.inviteFriendSubmitting ? 'Bezig...' : 'Uitnodigen'}
          </button>
        </div>
        ${ui.inviteFriendError ? `<p style="font-size:12px;color:#E53E3E;margin:6px 0 0;">${esc(ui.inviteFriendError)}</p>` : ''}
      </form>`;

  if (!refCode || plan === 'basis') {
    return `
      ${pageHeader({ kicker: 'Vrienden uitnodigen', title: 'Vrienden uitnodigen.' })}
      <div style="background:#fff;border:1px solid rgba(47,93,217,.18);border-radius:8px;padding:24px 28px;max-width:520px;color:#555;font-size:14px;">
        Vrienden uitnodigen is beschikbaar zodra je een actief abonnement hebt.
      </div>`;
  }

  return `
    ${pageHeader({ kicker: 'Vrienden uitnodigen', title: 'Vrienden uitnodigen.' })}
    <div style="background:#fff;border:1px solid rgba(47,93,217,.22);border-radius:8px;padding:22px 28px;max-width:520px;margin-bottom:20px;">
      <p style="font-size:13px;color:#4A5568;margin:0 0 14px;">Nodig iemand uit via e-mail, hun referral-code is al ingevuld. Ontvang 5% korting per betalende vriend.</p>
      <div style="background:rgba(47,93,217,.04);border:1px solid rgba(47,93,217,.14);border-radius:6px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px;flex-wrap:wrap;">
        <span style="font-size:12px;font-family:monospace;color:#0F1222;word-break:break-all;">${esc(refLink)}</span>
        <button class="btn btn-secondary btn-sm" data-action="copy-ref-link" data-link="${esc(refLink)}" style="font-size:11px;padding:3px 10px;flex-shrink:0;">Kopiëren</button>
      </div>
      ${inviteForm}
      <a href="#" data-nav="faq" style="font-size:12px;color:#2F5DD9;text-decoration:none;font-weight:600;display:inline-block;margin-top:12px;">Meer informatie →</a>
      ${referralNamesHtml}
    </div>`;
}

export function wireSubscription() {
  document.querySelectorAll('[data-action="upgrade-plan"]').forEach(btn => {
    btn.addEventListener('click', () => startCheckout(btn.getAttribute('data-plan')));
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
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch(`${SUPABASE_URL}/functions/v1/cancel-subscription`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        });
        const json = await res.json();
        if (json.ok) {
          state.account.subscriptionStatus = 'canceling';
          ui.cancelConfirming = false;
          flashToast('Abonnement opgezegd. Je behoudt toegang tot het einde van je betaalperiode.');
          app.render();
        } else {
          cancelSubBtn.disabled = false;
          cancelSubBtn.textContent = 'Ja, definitief opzeggen';
          flashToast(json.error || 'Er ging iets mis. Probeer opnieuw.');
        }
      } catch (e) {
        cancelSubBtn.disabled = false;
        cancelSubBtn.textContent = 'Ja, definitief opzeggen';
        flashToast('Er ging iets mis. Probeer opnieuw.');
      }
    });
  }

  const switchBillingBtn = document.querySelector('[data-action="switch-billing-period"]');
  if (switchBillingBtn) {
    switchBillingBtn.addEventListener('click', async () => {
      const targetPeriod = switchBillingBtn.dataset.period;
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
      const res = await fetch(`${SUPABASE_URL}/functions/v1/send-referral-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
        body: JSON.stringify({
          friendEmail,
          refCode,
          inviterName: (state.account && state.account.name) || '',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || 'Versturen mislukt');
      ui.inviteFriendSent = true;
      ui.inviteFriendEmail = '';
      setTimeout(() => { ui.inviteFriendSent = false; app.render(); }, 5000);
    } catch (err) {
      ui.inviteFriendError = 'Er ging iets mis. Probeer het opnieuw.';
    }
    ui.inviteFriendSubmitting = false;
    app.render();
  });
}

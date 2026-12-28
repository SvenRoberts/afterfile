// Houdt geheimen buiten AfterFile: wachtwoorden, pincodes, DigiD, BSN en crypto-herstelzinnen.
// De controle draait in de browser, omdat de server de versleutelde tekst niet kan lezen.
// Het is een hulpmiddel tegen vergissingen, geen waterdicht filter.

const LABEL = '(?:is|=|:|luidt)';

function bsnValid(d) {
  const n = d.padStart(9, '0');
  if (!/^\d{9}$/.test(n) || /^0+$/.test(n)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(n[i]) * (9 - i);
  return (sum - Number(n[8])) % 11 === 0;
}

function looksLikeSeedPhrase(text) {
  // 12, 15, 18, 21 of 24 losse Engelse woorden achter elkaar: eventueel genummerd of op losse regels.
  // Gewone zinnen bevatten vrijwel altijd leestekens of korte woorden als "de", "is" en "to".
  const cleaned = text.replace(/\b\d{1,2}[.):]\s*/g, ' ');
  for (const part of cleaned.split(/[.!?;:()"]/)) {
    const words = part.split(/[\s,]+/).filter(Boolean);
    let run = 0;
    for (const w of [...words, '']) {
      if (/^[a-z]{3,8}$/.test(w) && !STOP.has(w)) { run++; continue; }
      if (run >= 12) return true;
      run = 0;
    }
  }
  return false;
}
const STOP = new Set(('de het een en van in op te dat die voor met zijn haar niet aan ook als bij maar dan nog wel naar uit door over '
  + 'mijn jouw jullie onze hun wil graag moet kan mag staat ligt zit alle wat waar wie hoe omdat want deze dit daar hier heb hebt heeft '
  + 'worden wordt geen veel meer eerst daarna zodat zoals the and for you are with that this have from').split(' '));

export function findSecret(value) {
  const text = String(value || '');
  if (!text.trim()) return null;
  const lower = text.toLowerCase();

  // "wachtwoord: Zomer2024!" wel, "het wachtwoord is bekend bij Jan" niet.
  const pw = lower.match(new RegExp(`(?:wachtwoord|password|passwoord|ww|pw|toegangscode|masterpassword)\\s*${LABEL}\\s*["']?(\\S{4,})`));
  if (pw && /[\d!@#$%^&*_+=]/.test(pw[1].replace(/[.,;:!?"')]+$/, ''))) return { type: 'wachtwoord', message: 'Dit lijkt op een wachtwoord.' };

  if (/(?:pin|pincode|pin-code|cijfercode|kluiscode|toegangscode)\s*(?:is|=|:|luidt)?\s*\d[\d\s-]{2,7}\b/.test(lower)) {
    return { type: 'pincode', message: 'Dit lijkt op een pincode.' };
  }
  if (/digid[^.\n]{0,40}(?:wachtwoord|code|gebruikersnaam|inlog\w*)\s*(?:is|=|:)\s*\S+/.test(lower)) {
    return { type: 'digid', message: 'Dit lijkt op DigiD-gegevens.' };
  }
  const bsn = lower.match(/(?:bsn|burgerservicenummer|sofinummer)\D{0,12}(\d[\d .]{7,11}\d)/);
  if (bsn && bsnValid(bsn[1].replace(/\D/g, ''))) return { type: 'bsn', message: 'Dit lijkt op een burgerservicenummer.' };

  if (/\b[0-9a-f]{64}\b/.test(lower) || /\b[5KL][1-9A-HJ-NP-Za-km-z]{50,51}\b/.test(text) || /\bxprv[1-9A-HJ-NP-Za-km-z]{50,}/.test(text)) {
    return { type: 'crypto', message: 'Dit lijkt op een crypto-sleutel.' };
  }
  if (looksLikeSeedPhrase(text)) return { type: 'crypto', message: 'Dit lijkt op een herstelzin van een crypto-wallet.' };
  return null;
}

export function checkFields(obj) {
  for (const [field, value] of Object.entries(obj)) {
    // Bij "Hoe krijgt iemand toegang?" is één los woord met een cijfer erin vrijwel zeker de code zelf.
    const bare = field === 'access' && /^\S*\d\S*$/.test(String(value).trim()) && !/^1password$/i.test(String(value).trim());
    const hit = findSecret(value) ?? (bare ? { type: 'wachtwoord', message: 'Dit lijkt op een code of wachtwoord.' } : null);
    if (hit) return { field, ...hit };
  }
  return null;
}

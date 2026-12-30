// AfterFile: versleuteling met één persoonlijke code.
//
// - Alle inhoud wordt in de browser versleuteld (AES-256-GCM) met een willekeurige inhoudssleutel.
// - De inhoudssleutel is ingepakt met een sleutel die uit de persoonlijke code wordt afgeleid.
// - De code (20 cijfers) verlaat de browser nooit en wordt nergens opgeslagen.
//   Zonder code is de inhoud niet te herstellen, ook niet door AfterFile.
// - Cijfers zijn makkelijk over te nemen, maar bevatten minder toeval dan letters. Daarom is elke gok bewust traag (PBKDF2).
// - Codes van vóór 30 december 2026 hebben 28 letters en cijfers. Die blijven gewoon werken.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // oude codes: Crockford base32, geen I, L, O en U
const OLD_CHARS = 26, OLD_LENGTH = 28;
const DIGITS = 18;
export const CODE_LENGTH = 20; // 18 willekeurige cijfers en 2 controlecijfers
const ROUNDS = 600000; // hoort bij merk 'p2'. Andere waarde? Dan ook een nieuw merk.
const PAD_BLOCK = 256;
const te = new TextEncoder();
const td = new TextDecoder();

export class CodeError extends Error {}

export function toB64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(b64) { return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); }

async function checksum(chars) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('afterfile-code|' + chars)));
  return chars.length === DIGITS ? String((h[0] * 256 + h[1]) % 100).padStart(2, '0') : ALPHABET[h[0] & 31] + ALPHABET[h[1] & 31];
}

export function formatCode(chars) { return chars.match(/.{1,4}/g).join(' '); }

export async function generateCode() {
  let digits = '';
  while (digits.length < DIGITS) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 250 && digits.length < DIGITS) digits += b % 10; // onder 250: elk cijfer even waarschijnlijk
  return formatCode(digits + await checksum(digits));
}

// Accepteert spaties, streepjes, punten en kleine letters, en de gebruikelijke leesfouten (O=0, I/L=1).
export async function normalizeCode(input) {
  const raw = String(input || '').toUpperCase().replace(/[^0-9A-Z]/g, ''), s = raw.replace(/O/g, '0').replace(/[IL]/g, '1');
  const old = s.length === OLD_LENGTH || /[A-Z]/.test(s), size = old ? OLD_LENGTH : CODE_LENGTH;
  if (s.length !== size) throw new CodeError(old ? `Een code met letters heeft ${size} tekens. Je hebt er ${s.length} ingevuld.` : `De code heeft ${size} cijfers. Je hebt er ${s.length} ingevuld.`);
  if ([...s].some((c) => !ALPHABET.includes(c))) throw new CodeError('De code bevat een teken dat niet kan voorkomen.');
  const body = s.slice(0, old ? OLD_CHARS : DIGITS);
  if (await checksum(body) !== s.slice(body.length)) throw new CodeError('Er zit een typefout in de code. Vergelijk hem blokje voor blokje met je kaart.');
  return s;
}

// Een slot is 'merk.zout.inhoud' (oude code) of 'merk.p2.zout.inhoud' (code van 20 cijfers).
const lockParts = (wrapped) => { const p = String(wrapped).split('.'); return { brand: p[0], slow: p[1] === 'p2', head: p.slice(1, -1).join('.'), salt: p.at(-2), sealed: p.at(-1) }; };
export const hasDigitCode = (wrapped) => lockParts(wrapped).slow;
async function codeMaterial(code, salt, slow, use) {
  let bytes = te.encode(await normalizeCode(code));
  if (slow) bytes = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits']), 256);
  return crypto.subtle.importKey('raw', bytes, 'HKDF', false, [use]);
}

// Deze sleutel uit de code van een contact is een ander slot dan dat van de persoonlijke code.
async function cardKek(code, salt, slow) {
  const material = await codeMaterial(code, salt, slow, 'deriveBits');
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('afterfile/v2/card') }, material, 256));
}
async function keyFromCode(code, salt, slow) {
  const material = await codeMaterial(code, salt, slow, 'deriveKey');
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('afterfile/v2/wrap') },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

const wrapAad = (accountId, version) => te.encode(`af2|wrap|${accountId}|${version}`);
const itemAad = (accountId, item) => te.encode(`af2|item|${accountId}|${item.id}|${item.kind}|${item.key_version}`);

async function seal(key, plain, additionalData) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key, plain));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv); out.set(ct, 12);
  return out;
}
async function unseal(key, buf, additionalData) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(0, 12), additionalData }, key, buf.subarray(12)));
}

// 'own': de sleutel van de accounthouder zelf. Die mag de app inpakken voor een codekaart, zonder opnieuw om de code te vragen.
const importContentKey = (raw, own = false) => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, own, ['encrypt', 'decrypt']);

// ---- codekaarten van contacten: hetzelfde slot op de inhoud, maar met een eigen code per contact ----
const cardAad = (what, accountId, contactId, version) => te.encode(`af2|${what}|${accountId}|${contactId}|${version}`);
async function sealCard(raw, contentKey, kek, head, accountId, contactId, version) {
  return { contact_id: contactId, wrapped_key: `af2c.${head}.${toB64(await seal(await importContentKey(kek), raw, cardAad('card', accountId, contactId, version)))}`,
    sealed_kek: toB64(await seal(contentKey, kek, cardAad('kek', accountId, contactId, version))) };
}
// Kan zodra de gegevens open staan. Op apparaten van vóór de codekaarten is de onthouden sleutel nog niet in te pakken (canMakeCard).
export const canMakeCard = (key) => !!key?.extractable;
export async function createCard(key, cardCode, accountId, contactId, version) {
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key)), salt = crypto.getRandomValues(new Uint8Array(16));
  const kek = await cardKek(cardCode, salt, true);
  const card = await sealCard(raw, key, kek, `p2.${toB64(salt)}`, accountId, contactId, version);
  raw.fill(0); kek.fill(0);
  return card;
}
// Opent met de kaart van een contact. Past geen kaart, dan proberen we de persoonlijke code zelf.
export async function openWithAnyCode(code, accountId, cards, keyring) {
  const digits = (await normalizeCode(code)).length === CODE_LENGTH;
  for (const c of cards ?? []) {
    const { brand, slow, salt, sealed } = lockParts(c.wrapped_key);
    if (brand !== 'af2c' || slow !== digits) continue;
    let raw;
    try { raw = await unseal(await importContentKey(await cardKek(code, fromB64(salt), slow)), fromB64(sealed), cardAad('card', accountId, c.contact_id, c.key_version)); } catch { continue; }
    const key = await importContentKey(raw);
    raw.fill(0);
    return key;
  }
  try { return await openKeyring(code, accountId, keyring); }
  catch (e) { throw e instanceof CodeError ? new CodeError('Deze code past niet bij deze gegevens, of de kaart is vervangen door een nieuwe.') : e; }
}

// Maakt een nieuwe inhoudssleutel, ingepakt met de code.
// Bij een nieuwe code gaan de bestaande kaarten van contacten mee, zodat die blijven werken.
export async function createKeyring(code, accountId, version, old = { cards: [] }) {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const sealed = await seal(await keyFromCode(code, salt, true), raw, wrapAad(accountId, version));
  const key = await importContentKey(raw, true);
  const cards = [];
  for (const c of old.cards) {
    const kek = await unseal(old.key, fromB64(c.sealed_kek), cardAad('kek', accountId, c.contact_id, c.key_version));
    cards.push(await sealCard(raw, key, kek, lockParts(c.wrapped_key).head, accountId, c.contact_id, version));
    kek.fill(0);
  }
  raw.fill(0);
  return { key, wrapped: `af2.p2.${toB64(salt)}.${toB64(sealed)}`, cards };
}

async function openRaw(code, accountId, keyring) {
  const { brand, slow, salt, sealed } = lockParts(keyring.wrapped_key);
  if (brand !== 'af2') throw new Error('Onbekende versleutelingsversie.');
  const wrapKey = await keyFromCode(code, fromB64(salt), slow);
  try { return await unseal(wrapKey, fromB64(sealed), wrapAad(accountId, keyring.version)); }
  catch { throw new CodeError('Deze code hoort niet bij dit account, of is vervangen door een nieuwe.'); }
}
export async function openKeyring(code, accountId, keyring) {
  const raw = await openRaw(code, accountId, keyring);
  const key = await importContentKey(raw, true);
  raw.fill(0);
  return key;
}

// Vult de tekst aan tot blokken, zodat de lengte van de versleutelde tekst minder verraadt.
export async function encryptItem(key, accountId, item, data) {
  const body = te.encode(JSON.stringify(data));
  const padded = new Uint8Array(Math.ceil((body.length + 4) / PAD_BLOCK) * PAD_BLOCK);
  new DataView(padded.buffer).setUint32(0, body.length);
  padded.set(body, 4);
  return toB64(await seal(key, padded, itemAad(accountId, item)));
}
export async function decryptItem(key, accountId, item) {
  const padded = await unseal(key, fromB64(item.ciphertext), itemAad(accountId, item));
  const len = new DataView(padded.buffer, padded.byteOffset).getUint32(0);
  return JSON.parse(td.decode(padded.subarray(4, 4 + len)));
}

// ---- "Onthoud op dit apparaat": de sleutel in IndexedDB, nooit de code ----
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('afterfile', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('keys', mode);
      const req = fn(tx.objectStore('keys'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = () => { open.result.close(); reject(tx.error); };
    };
  });
}
export const rememberKey = (accountId, version, key) => idb('readwrite', (s) => s.put({ version, key }, accountId));
export const recallKey = (accountId) => idb('readonly', (s) => s.get(accountId)).catch(() => null);
export const forgetKeys = () => idb('readwrite', (s) => s.clear()).catch(() => {});

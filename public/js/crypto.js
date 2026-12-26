// AfterFile: versleuteling met één persoonlijke code.
//
// - Alle inhoud wordt in de browser versleuteld (AES-256-GCM) met een willekeurige inhoudssleutel.
// - De inhoudssleutel is ingepakt met een sleutel die uit de persoonlijke code wordt afgeleid.
// - De code (130 willekeurige bits) verlaat de browser nooit en wordt nergens opgeslagen.
//   Zonder code is de inhoud niet te herstellen, ook niet door AfterFile.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32: geen I, L, O en U
const RANDOM_CHARS = 26;
const CHECK_CHARS = 2;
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
  return ALPHABET[h[0] & 31] + ALPHABET[h[1] & 31];
}

export function formatCode(chars) { return chars.match(/.{1,4}/g).join('-'); }

export async function generateCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(RANDOM_CHARS));
  const chars = Array.from(bytes, (b) => ALPHABET[b & 31]).join(''); // 256 is deelbaar door 32: geen afwijking
  return formatCode(chars + await checksum(chars));
}

// Accepteert kleine letters, spaties, streepjes en de gebruikelijke leesfouten (O=0, I/L=1).
export async function normalizeCode(input) {
  const s = String(input || '').toUpperCase().replace(/[\s\-–—_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (s.length !== RANDOM_CHARS + CHECK_CHARS) {
    throw new CodeError(`De code heeft ${RANDOM_CHARS + CHECK_CHARS} tekens. Je hebt er ${s.length} ingevuld.`);
  }
  if ([...s].some((c) => !ALPHABET.includes(c))) throw new CodeError('De code bevat een teken dat niet kan voorkomen.');
  const body = s.slice(0, RANDOM_CHARS);
  if (await checksum(body) !== s.slice(RANDOM_CHARS)) throw new CodeError('Er zit een typefout in de code. Controleer hem teken voor teken.');
  return s;
}

async function keyFromCode(code, salt) {
  const material = await crypto.subtle.importKey('raw', te.encode(await normalizeCode(code)), 'HKDF', false, ['deriveKey']);
  // HKDF volstaat: de code is willekeurig en 130 bits sterk, dus niet te raden zoals een zelfgekozen wachtwoord.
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

const importContentKey = (raw) => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);

// Maakt een nieuwe inhoudssleutel, ingepakt met de code. De sleutel zelf is niet uitleesbaar.
export async function createKeyring(code, accountId, version) {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const sealed = await seal(await keyFromCode(code, salt), raw, wrapAad(accountId, version));
  const key = await importContentKey(raw);
  raw.fill(0);
  return { key, wrapped: `af2.${toB64(salt)}.${toB64(sealed)}` };
}

export async function openKeyring(code, accountId, keyring) {
  const [v, salt, sealed] = String(keyring.wrapped_key).split('.');
  if (v !== 'af2') throw new Error('Onbekende versleutelingsversie.');
  const wrapKey = await keyFromCode(code, fromB64(salt));
  let raw;
  try { raw = await unseal(wrapKey, fromB64(sealed), wrapAad(accountId, keyring.version)); }
  catch { throw new CodeError('Deze code hoort niet bij dit account, of is vervangen door een nieuwe.'); }
  const key = await importContentKey(raw);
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

// ---- "Onthoud op dit apparaat": de niet-uitleesbare sleutel in IndexedDB ----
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

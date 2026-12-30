// Het huis op het dashboard, in dezelfde stijl als de voorpagina en het filmpje.
// Elk verlicht raam is iets dat geregeld is. Hoe meer lampen branden, hoe lichter en warmer het hele beeld wordt.
import { esc } from './core.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const WARM = 0.7; // niet helemaal tot daglicht: zo blijft de witte tekst ernaast goed leesbaar

// windows: 6x { label, lit, nav }, door: { label, lit, nav }
export function renderHouse(windows, door) {
  const all = [...windows, door], day = (all.filter((w) => w.lit).length / all.length) * WARM;
  const c = (dusk, light) => { const a = rgb(dusk), b = rgb(light); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * day)).join(',')})`; };
  const wall = c('#B9C3F0', '#F4E9DC'), frame = c('#D3DAF8', '#E3D6C9'), sill = c('#E4E9FC', '#FBF3E9'), glass = c('#2B4499', '#6F83B8'), roof = c('#213A8A', '#2B4283'), leaf = c('#3B5F86', '#4C756F'), leaf2 = c('#4A7194', '#5B857B'), wood = c('#4A3E57', '#5E4A48');
  const link = (w, cls, body) => `<a href="#" class="${cls} ${w.lit ? 'lit' : ''}" data-nav="${w.nav}" aria-label="${esc(w.label)}: ${w.lit ? 'geregeld' : 'nog niet geregeld'}">${body}</a>`;
  const win = (w, i) => {
    const x = 92 + (i % 3) * 163, y = 212 + Math.floor(i / 3) * 160, W = 130, H = 98;
    return link(w, 'win', `<rect x="${x - 14}" y="${y - 12}" width="${W + 28}" height="${H + 54}" fill="transparent"/>${w.lit ? `<ellipse cx="${x + W / 2}" cy="${y + H / 2}" rx="118" ry="96" fill="url(#h-glow)"/>` : ''}
      <rect class="frame" x="${x - 7}" y="${y - 7}" width="${W + 14}" height="${H + 14}" rx="9" fill="${frame}"/><rect class="glass" x="${x}" y="${y}" width="${W}" height="${H}" rx="4" fill="${w.lit ? '#FFD07A' : glass}"/>
      ${w.lit ? `<path d="M${x} ${y + 3}h25q0 54-25 80zM${x + W} ${y + 3}h-25q0 54 25 80z" fill="#FFFDF6" opacity=".8"/>` : `<path d="M${x + 14} ${y + H - 12}L${x + 60} ${y + 12}h22L${x + 36} ${y + H - 12}z" fill="#fff" opacity=".16"/>`}
      <path d="M${x + W / 2} ${y}v${H}M${x} ${y + H * 0.42}h${W}" stroke="${w.lit ? '#FBF3E9' : frame}" stroke-width="6"/><rect x="${x - 11}" y="${y + H + 5}" width="${W + 22}" height="9" rx="2" fill="${sill}"/>
      <text x="${x + W / 2}" y="${y + H + 38}">${esc(w.label)}</text>`);
  };
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-90" width="18" height="96" rx="6" fill="${wood}"/><g fill="${leaf}"><circle cy="-165" r="82"/><circle cx="-46" cy="-122" r="54"/><circle cx="48" cy="-118" r="56"/></g><g fill="${leaf2}"><circle cx="-22" cy="-186" r="40"/><circle cx="34" cy="-152" r="26"/></g></g>`;
  const flower = (x, k) => `<g transform="translate(${x} ${694 + (k % 2) * 6})"><path d="M0 0v-26" stroke="${leaf}" stroke-width="4"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(Math.cos(a / 57.3) * 8).toFixed(1)}" cy="${(-32 + Math.sin(a / 57.3) * 8).toFixed(1)}" r="6.5" fill="${[c('#B87F9C', '#D98F86'), c('#CBCDF2', '#EFE6EE'), c('#BFA58F', '#E8C48A')][k % 3]}"/>`).join('')}<circle cy="-32" r="5" fill="#FFD873"/></g>`;
  const fur = c('#8A6F72', '#A9805F'), fur2 = c('#7C6268', '#9A7152'), ear = c('#665061', '#80583F');
  const dog = `<g transform="translate(468 758) scale(.82)"><ellipse cx="80" cy="26" rx="112" ry="11" fill="#1B3550" opacity=".28"/><path class="dog-tail" d="M150 0q34-6 40-34" fill="none" stroke="${fur2}" stroke-width="15" stroke-linecap="round"/><path class="dog-body" d="M20 24Q14-34 82-38Q164-34 164 24Z" fill="${fur}"/><path d="M40 24h-46q-12-2-10-12t16-9h50" fill="${fur}"/><path d="M130 24h40q10 0 8-9t-16-8" fill="${fur2}"/><g class="dog-head"><circle cx="24" cy="-24" r="33" fill="${fur}"/><path d="M-20-8q-8-18 14-22l18 4v24q-22 8-32-6z" fill="${c('#A99AA6', '#CDAA8A')}"/><ellipse cx="-16" cy="-20" rx="8" ry="6.5" fill="#3B2418"/><path class="dog-ear" d="M34-50q28 4 24 40q-14 12-24-6z" fill="${ear}"/><path class="dog-shut" d="M5-31q7 6 14 0" fill="none" stroke="#3B2418" stroke-width="4.5" stroke-linecap="round"/><g class="dog-open"><circle cx="12" cy="-32" r="5" fill="#3B2418"/><circle cx="10.4" cy="-33.8" r="1.6" fill="#fff"/></g></g></g>`;
  return `<svg class="house" viewBox="0 0 640 810" role="group" aria-label="Wat is er al geregeld?">
    <defs><linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c('#1F3C93', '#2F4A8C')}"/><stop offset=".45" stop-color="${c('#3A5CC4', '#5F78B8')}"/><stop offset=".72" stop-color="${c('#6B7BD6', '#A9A9D0')}"/><stop offset=".88" stop-color="${c('#B596CF', '#F0C1A4')}"/><stop offset="1" stop-color="${c('#EDB3AE', '#FBD9A8')}"/></linearGradient>
      <linearGradient id="h-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c('#4F8F96', '#7FA488')}"/><stop offset="1" stop-color="${c('#2F6478', '#4C776B')}"/></linearGradient><radialGradient id="h-glow"><stop offset="0" stop-color="#FFD064" stop-opacity=".8"/><stop offset="1" stop-color="#FFD064" stop-opacity="0"/></radialGradient></defs>
    <g aria-hidden="true"><rect x="-3000" y="-1400" width="6640" height="600" fill="${c('#1F3C93', '#2F4A8C')}"/><rect x="-3000" y="-801" width="6640" height="1480" fill="url(#h-sky)"/>
      <g fill="#fff" opacity=".14"><rect x="-210" y="150" width="230" height="14" rx="7"/><rect x="-120" y="176" width="150" height="11" rx="5"/><rect x="560" y="96" width="260" height="14" rx="7"/></g>
      <g fill="${c('#5B70AC', '#7F93A6')}"><ellipse cx="-430" cy="705" rx="560" ry="92"/><ellipse cx="800" cy="705" rx="480" ry="110"/></g>${tree(-420, 694, 0.55)}${tree(-300, 694, 0.4)}${tree(18, 694, 1.02)}${tree(640, 690, 1.25)}
      <path d="M-3000 690Q320 664 3640 690V2400H-3000Z" fill="url(#h-grass)"/><path d="M276 680h88Q392 760 430 830H190Q262 750 276 680Z" fill="${c('#A49BB8', '#D8C7B0')}"/>
      <path d="M456 190V66h50v150z" fill="${c('#8B6180', '#B7776A')}"/><rect x="449" y="58" width="64" height="15" rx="4" fill="${c('#B4B2D2', '#E9DDCE')}"/><rect x="56" y="180" width="528" height="504" rx="4" fill="${wall}"/><rect x="56" y="650" width="528" height="34" fill="${c('#A2AEE2', '#DCCFC4')}"/>
      <path d="M22 184L320 30L618 184Z" fill="${roof}" stroke="${roof}" stroke-width="20" stroke-linejoin="round"/><circle cx="320" cy="122" r="27" fill="${wall}"/><circle cx="320" cy="122" r="20" fill="${door.lit ? '#FFD07A' : glass}"/><path d="M320 102v40M300 122h40" stroke="${wall}" stroke-width="5"/></g>
    ${windows.map(win).join('')}
    ${link(door, 'door', `<rect x="250" y="546" width="140" height="146" fill="transparent"/>${door.lit ? '<ellipse cx="320" cy="640" rx="150" ry="110" fill="url(#h-glow)"/>' : ''}
      <rect x="268" y="554" width="104" height="13" rx="5" fill="${roof}"/><rect class="frame" x="276" y="564" width="88" height="120" rx="6" fill="${c('#8C5F7E', '#B7776A')}"/><rect class="glass" x="292" y="580" width="56" height="38" rx="5" fill="${door.lit ? '#FFD991' : glass}"/><circle cx="350" cy="640" r="6" fill="#FFE2A3"/><rect x="262" y="680" width="116" height="12" rx="5" fill="${c('#9A9CC8', '#CDBFB3')}"/>`)}
    <g aria-hidden="true">${[90, 126, 162, 198, 440, 476, 512, 548].map(flower).join('')}${dog}</g></svg>`;
}

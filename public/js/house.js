// Het huis op het dashboard, in dezelfde stijl als de voorpagina en het filmpje.
// Elk verlicht raam is iets dat geregeld is. Hoe meer lampen branden, hoe lichter en warmer het hele beeld wordt.
import { esc } from './core.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const WARM = 0.7; // niet helemaal tot daglicht: zo blijft de witte tekst ernaast goed leesbaar

// windows: 6x { label, lit, nav }, door: { label, lit, nav }
export function renderHouse(windows, door) {
  const all = [...windows, door], day = (all.filter((w) => w.lit).length / all.length) * WARM;
  const c = (dusk, light) => { const a = rgb(dusk), b = rgb(light); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * day)).join(',')})`; };
  const wall = c('#B9C3F0', '#F4E9DC'), frame = c('#D3DAF8', '#E3D6C9'), glass = c('#2B4499', '#6F83B8'), roof = c('#213A8A', '#2B4283'), leaf = c('#3B5F86', '#4C756F'), leaf2 = c('#4A7194', '#5B857B'), wood = c('#4A3E57', '#5E4A48');
  const link = (w, cls, body) => `<a href="#" class="${cls} ${w.lit ? 'lit' : ''}" data-nav="${w.nav}" aria-label="${esc(w.label)}: ${w.lit ? 'geregeld' : 'nog niet geregeld'}">${body}</a>`;
  const win = (w, i) => {
    const x = 92 + (i % 3) * 163, y = 212 + Math.floor(i / 3) * 160, W = 130, H = 98;
    return link(w, 'win', `<rect x="${x - 14}" y="${y - 12}" width="${W + 28}" height="${H + 54}" fill="transparent"/>${w.lit ? `<ellipse cx="${x + W / 2}" cy="${y + H / 2}" rx="118" ry="96" fill="url(#h-glow)"/>` : ''}
      <rect class="frame" x="${x - 7}" y="${y - 7}" width="${W + 14}" height="${H + 14}" rx="9" fill="${frame}"/><rect class="glass" x="${x}" y="${y}" width="${W}" height="${H}" rx="4" fill="${w.lit ? '#FFD07A' : glass}"/>
      ${w.lit ? `<path d="M${x} ${y + 3}h25q0 54-25 80zM${x + W} ${y + 3}h-25q0 54 25 80z" fill="#FFFDF6" opacity=".8"/>` : `<path d="M${x + 14} ${y + H - 12}L${x + 60} ${y + 12}h22L${x + 36} ${y + H - 12}z" fill="#fff" opacity=".16"/>`}
      <path d="M${x + W / 2} ${y}v${H}M${x} ${y + H * 0.42}h${W}" stroke="${w.lit ? '#FBF3E9' : frame}" stroke-width="6"/>
      <rect x="${x - 10}" y="${y + H - 9}" width="${W + 20}" height="42" rx="13" fill="#1B2A5E" opacity=".16"/><rect class="tag" x="${x - 10}" y="${y + H - 13}" width="${W + 20}" height="42" rx="13" fill="#fff"/>
      <text x="${x + W / 2}" y="${y + H + 16}">${esc(w.label)}</text>`);
  };
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-90" width="18" height="96" rx="6" fill="${wood}"/><g fill="${leaf}"><circle cy="-165" r="82"/><circle cx="-46" cy="-122" r="54"/><circle cx="48" cy="-118" r="56"/></g><g fill="${leaf2}"><circle cx="-22" cy="-186" r="40"/><circle cx="34" cy="-152" r="26"/></g></g>`;
  const flower = (x, k) => `<g transform="translate(${x} ${694 + (k % 2) * 6})"><path d="M0 0v-26" stroke="${leaf}" stroke-width="4"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(Math.cos(a / 57.3) * 8).toFixed(1)}" cy="${(-32 + Math.sin(a / 57.3) * 8).toFixed(1)}" r="6.5" fill="${[c('#B87F9C', '#D98F86'), c('#CBCDF2', '#EFE6EE'), c('#BFA58F', '#E8C48A')][k % 3]}"/>`).join('')}<circle cy="-32" r="5" fill="#FFD873"/></g>`;
  // De vrouw uit het filmpje. Zolang er nog iets te doen is, kijkt ze op haar telefoon. Is alles geregeld, dan heeft ze een kop thee.
  const p = (h) => { const [r, g, b] = rgb(h); return `rgb(${[[r, r * 0.8 + 3], [g, g * 0.8 + 6], [b, Math.min(255, b * 0.87 + 26)]].map(([light, dusk]) => Math.round(dusk + (light - dusk) * Math.min(1, day / WARM))).join(',')})`; };
  const rest = all.every((w) => w.lit), [hx, hy, ex, ey] = rest ? [842, 1088, 796, 1122] : [846, 1052, 792, 1112], skin = p('#E9AE86'), hair = p('#5B3A29'), knit = p('#C97B6B'), knit2 = p('#B96B5C'), shoe = p('#FFFFFF');
  const line = (d, color, width, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const woman = `<g class="woman" transform="translate(-100 -144) scale(.74)"><ellipse cx="820" cy="1262" rx="205" ry="16" fill="#1B3550" opacity=".28"/>
    ${line('M668 992L872 1256M930 1160L716 1256', p('#8A6650'), 15)}${line('M676 1002Q716 1138 806 1186Q858 1196 926 1164', p('#EFE3D4'), 22)}${line('M818 1150L925 1108L984 1218', p('#2A3A63'), 44)}
    <path d="M972 1232q-2-20 20-22q34 6 42 22q2 8-8 8h-46q-8 0-8-8z" fill="${shoe}"/>
    <g class="woman-top"><path d="M742 1064Q716 1100 752 1150Q786 1180 826 1172Q848 1140 812 1090Q780 1044 742 1064Z" fill="${knit}"/>${line('M728 1040l30 34', p('#E2A47C'), 26)}${line('M738 1060q18 14 38 2', knit2, 12)}
      <g class="woman-head"><circle cx="722" cy="1000" r="41" fill="${skin}"/><path d="M684 1012Q672 948 722 948Q766 950 764 984Q742 990 722 978Q712 1004 700 1006Q700 1030 690 1034Q674 1034 684 1012Z" fill="${hair}"/><circle cx="682" cy="966" r="20" fill="${hair}"/><ellipse cx="705" cy="1010" rx="6" ry="8" fill="${p('#DD9C73')}"/>
        ${line('M734 1001q6.5 5.5 13 0', '#6B4536', 3.6)}<circle cx="735" cy="1015" r="7" fill="#E08B73" opacity=".35"/>${line('M743 1022q5.5 4 11.5 .5', '#B4614F', 3)}</g></g>
    ${line('M818 1156L912 1092L1000 1122', p('#384C7C'), 44)}<path d="M996 1104q12-18 28-10q8 26 24 40q2 12-10 14q-34 0-44-18z" fill="${shoe}"/>
    ${rest ? `<g transform="translate(${hx} ${hy})"><path d="M-6-34h42v34q0 14-14 14h-14q-14 0-14-14z" fill="#fff"/><path d="M36-26q18 0 16 14t-18 10" fill="none" stroke="#fff" stroke-width="7"/><path d="M-6-20h42" stroke="#FFC861" stroke-width="8"/>${line('M6-46q6-8 0-16q-6-8 0-16', '#fff', 5, 'class="steam" opacity=".6"')}${line('M22-46q6-8 0-16q-6-8 0-16', '#fff', 5, 'class="steam late" opacity=".6"')}</g>`
    : `<g transform="rotate(14 ${hx} ${hy})"><rect x="${hx - 6}" y="${hy - 46}" width="34" height="62" rx="7" fill="#101B42"/><rect x="${hx - 2}" y="${hy - 41}" width="26" height="50" rx="3" fill="#DCE7FF"/></g>`}
    ${line(`M756 1084Q770 1120 ${ex} ${ey}L${hx} ${hy}`, knit2, 30)}<circle cx="${hx}" cy="${hy}" r="16" fill="${skin}"/></g>`;
  const fur = c('#8A6F72', '#A9805F'), fur2 = c('#7C6268', '#9A7152'), ear = c('#665061', '#80583F');
  const dog = `<g transform="translate(66 762) scale(.82)"><ellipse cx="80" cy="26" rx="112" ry="11" fill="#1B3550" opacity=".28"/><path class="dog-tail" d="M150 0q34-6 40-34" fill="none" stroke="${fur2}" stroke-width="15" stroke-linecap="round"/><path class="dog-body" d="M20 24Q14-34 82-38Q164-34 164 24Z" fill="${fur}"/><path d="M40 24h-46q-12-2-10-12t16-9h50" fill="${fur}"/><path d="M130 24h40q10 0 8-9t-16-8" fill="${fur2}"/><g class="dog-head"><circle cx="24" cy="-24" r="33" fill="${fur}"/><path d="M-20-8q-8-18 14-22l18 4v24q-22 8-32-6z" fill="${c('#A99AA6', '#CDAA8A')}"/><ellipse cx="-16" cy="-20" rx="8" ry="6.5" fill="#3B2418"/><path class="dog-ear" d="M34-50q28 4 24 40q-14 12-24-6z" fill="${ear}"/><path class="dog-shut" d="M5-31q7 6 14 0" fill="none" stroke="#3B2418" stroke-width="4.5" stroke-linecap="round"/><g class="dog-open"><circle cx="12" cy="-32" r="5" fill="#3B2418"/><circle cx="10.4" cy="-33.8" r="1.6" fill="#fff"/></g></g></g>`;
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
    <g aria-hidden="true">${[90, 126, 162, 198, 440, 476, 512, 548].map(flower).join('')}${dog}${woman}</g></svg>`;
}

// Het kleine huis boven elk onderdeel: laat zien waar je bent en brengt je terug naar het grote huis.
export function renderMiniHouse(windows, door, here) {
  const all = [...windows, door], now = all.find((w) => w.nav === here), done = all.filter((w) => w.lit).length;
  const ring = (x, y, w, h) => `<rect class="here" x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="6"/>`;
  const win = (w, i) => { const x = 58 + (i % 3) * 32, y = 68 + Math.floor(i / 3) * 29; return `<rect x="${x}" y="${y}" width="22" height="18" rx="2.5" fill="${w.lit ? '#FFD07A' : '#2B4499'}"/><path d="M${x + 11} ${y}v18M${x} ${y + 8}h22" stroke="${w.lit ? '#FBF3E9' : '#B9C3F0'}" stroke-width="1.6"/>${w === now ? ring(x, y, 22, 18) : ''}`; };
  return `<a href="#" class="minihouse" data-nav="dashboard" aria-label="Je bent bij ${esc(now.label)}. ${done} van de ${all.length} lampen branden. Terug naar het huis."><svg viewBox="0 0 200 212" aria-hidden="true">
    <defs><linearGradient id="m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A4BAE"/><stop offset=".55" stop-color="#6B7BD6"/><stop offset=".85" stop-color="#E0A9B8"/></linearGradient></defs>
    <rect width="200" height="168" fill="url(#m-sky)"/><g fill="#3F668C"><circle cx="24" cy="112" r="21"/><circle cx="178" cy="106" r="25"/></g><path d="M24 120v28M178 118v28" stroke="#4A3E57" stroke-width="5"/><path d="M0 146Q100 139 200 146V212H0Z" fill="#4F8F96"/><path d="M90 144h20Q122 178 140 212H60Q78 178 90 144Z" fill="#B5A9C0"/>
    <path d="M131 52V24h11v30z" fill="#A06A78"/><rect x="46" y="54" width="108" height="92" fill="#D5DBF7"/><path d="M36 56L100 20L164 56Z" fill="#213A8A" stroke="#213A8A" stroke-width="5" stroke-linejoin="round"/>
    ${windows.map(win).join('')}<rect x="90" y="121" width="20" height="25" rx="2" fill="#9A6478"/><rect x="94" y="125" width="12" height="8" rx="1.5" fill="${door.lit ? '#FFD991' : '#2B4499'}"/>${door === now ? ring(90, 121, 20, 25) : ''}</svg><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Terug</span></a>`;
}

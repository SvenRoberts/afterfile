// Het huis: elk verlicht raam is iets dat geregeld is. Gebruikt op de startpagina en op het dashboard.
import { esc, iconSvg } from './core.js';

// windows: [{ label, lit, attrs, tag }], door: { label, lit, attrs, tag }
export function renderHouse(windows, door) {
  const part = (w, cls) => `<${w.tag} class="${cls} ${w.lit ? 'lit' : ''}" ${w.attrs}><span class="pane" aria-hidden="true">${cls === 'door' ? iconSvg('key', 18) : ''}</span><span class="cap">${esc(w.label)}</span></${w.tag}>`;
  return `<div class="house"><div class="roof" aria-hidden="true"></div><div class="facade">
    <div class="wins">${windows.map((w) => part(w, 'win')).join('')}</div>${door ? part(door, 'door') : ''}</div><div class="ground" aria-hidden="true"></div></div>`;
}

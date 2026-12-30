'use strict';
/* Décor d'automne : feuilles, guirlande et feuilles qui tombent. Purement visuel, jamais lu ni cliquable, et immobile si l'iPad demande moins d'animations. */

/* Chaque feuille pend de sa tige, posée en 0,0. */
const tige = '<path d="M0 0V13" fill="none" stroke="#8a5a3c" stroke-width="2"/>';
const feuille = (teinte, d, nervure) => `<g class="feuille-a">${tige}<path d="${d}" fill="${teinte}" stroke="${teinte}" stroke-width="2.500" stroke-linejoin="round"/><path d="${nervure}" fill="none" stroke="#fff6ea" stroke-width="1.400" stroke-linecap="round" opacity=".6"/></g>`;
const FORMES = {
  erable: ['M0 10L7 7L8 11L17 9L15.500 14L21 18L12 22.500L13 27L6.500 26L0 37L-6.500 26L-13 27L-12 22.500L-21 18L-15.500 14L-17 9L-8 11L-7 7Z', 'M0 12V30M0 16L12 14M0 16L-12 14M0 20L9 24M0 20L-9 24'],
  ginkgo: ['M0 11C6 13 20 15 21 26C16 35 6 36 1.500 31L0 25L-1.500 31C-6 36 -16 35 -21 26C-20 15 -6 13 0 11Z', 'M0 14L-14 26M0 14L-7 30M0 14L7 30M0 14L14 26'],
  chene: ['M0 9C6 8 9 12 6 15C12 14 14 20 8 22.500C13 23 13 30 7.500 30.500C7 36 3 39 0 40C-3 39 -7 36 -7.500 30.500C-13 30 -13 23 -8 22.500C-14 20 -12 14 -6 15C-9 12 -6 8 0 9Z', 'M0 12V35M0 19L6 17.500M0 19L-6 17.500M0 27L6 25.500M0 27L-6 25.500'],
  hetre: ['M0 9C10 12 13 22 0 38C-13 22 -10 12 0 9Z', 'M0 12V33M0 18L5 15M0 18L-5 15M0 24L5.500 21M0 24L-5.500 21']
};
const FEUILLES = { erable: feuille('#cf6a45', ...FORMES.erable), ginkgo: feuille('#e3a63f', ...FORMES.ginkgo), chene: feuille('#a8663a', ...FORMES.chene) };
const TEINTES_A = ['#cf6a45', '#e3a63f', '#c0566c', '#94a052', '#a8663a', '#d98a4f'];
const GLAND = '<g><path d="M0 0V6" stroke="#8a5a3c" stroke-width="2" fill="none"/><path d="M-6.500 11C-6.500 20 -3 24 0 26C3 24 6.500 20 6.500 11Z" fill="#c98a4b"/><path d="M-8 12C-8 3 8 3 8 12Z" fill="#8a5a3c"/></g>';

/* Une guirlande : un fil en arc et des feuilles suspendues. Les positions sont fixes, pour que l'écran ne change pas à chaque affichage. */
function guirlande(c, n = 7) {
  const L = 380, y = x => 4 + 34 * (1 - Math.pow((x - L / 2) / (L / 2), 2)), noms = Object.keys(FORMES);
  const pieces = Array.from({ length: n }, (_, i) => { const x = (i + .5) / n * L, a = ((i * 37) % 26) - 13; return `<g transform="translate(${x.toFixed(1)} ${y(x).toFixed(1)}) rotate(${a}) scale(${(.72 + (i * 5 % 4) * .08).toFixed(2)})">${i % 4 === 2 ? GLAND : feuille(TEINTES_A[(i * 5 + 1) % 6], ...FORMES[noms[i * 3 % 4]])}</g>`; }).join('');
  return `<svg class="guirlande ${c}" viewBox="0 0 ${L} 76" aria-hidden="true"><path d="M0 4Q${L / 2} 72 ${L} 4" fill="none" stroke="#a87a5a" stroke-width="1.600"/>${pieces}</svg>`;
}

/* Quelques feuilles tombent à l'ouverture et quand un effort se termine, puis disparaissent. */
function pluieFeuilles(n = 9) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden || $('.pluie-f')) return;
  const z = document.createElement('div'), noms = Object.keys(FORMES), hasard = (a, b) => a + Math.random() * (b - a);
  z.className = 'pluie-f'; z.setAttribute('aria-hidden', 'true');
  z.innerHTML = Array.from({ length: n }, (_, i) => `<svg viewBox="-24 0 48 42" style="left:${((i + hasard(.1, .9)) / n * 100).toFixed(1)}%;width:${Math.round(hasard(22, 38))}px;--dx:${Math.round(hasard(-90, 90))}px;--tour:${Math.round(hasard(-300, 300))}deg;animation-duration:${hasard(4.5, 7).toFixed(1)}s;animation-delay:${hasard(0, 1.4).toFixed(1)}s">${feuille(TEINTES_A[i % 6], ...FORMES[noms[i % 4]])}</svg>`).join('');
  document.body.append(z); setTimeout(() => z.remove(), 8800);
}

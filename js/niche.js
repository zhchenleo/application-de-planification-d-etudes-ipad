'use strict';
/* Le coin de Pibble : ses sousous, ses repas et ses jeux.
   Une minute d'étude rapporte un sousou. Rien ne se perd : Pibble n'a jamais faim au point d'être triste, et il dort pendant que l'étudiant révise. */

/* ---------- Dessins ---------- */
const bol = (teinte, dedans) => `${dedans}<path class="a-trait" fill="${teinte}" d="M5 27h38c0 10-7 15-19 15S5 37 5 27z"/>`;
const ALIMENTS = {
  croquettes: { nom: 'Croquettes', prix: 10, cale: 20, mot: 'Crounch, crounch. Le bol est déjà vide.', dessin: bol('#c0566c', '<g fill="#a8663a" class="a-trait"><circle cx="15" cy="24" r="5"/><circle cx="33" cy="24" r="5"/><circle cx="24" cy="20" r="5.500"/><circle cx="20" cy="26" r="4"/><circle cx="29" cy="26" r="4"/></g>') },
  pomme: { nom: 'Pomme du verger', prix: 15, cale: 20, mot: 'Bien croquante. Il en a jusque sur la truffe.', dessin: '<path class="a-trait" fill="#cf5148" d="M24 16C19 11 7 13 7 26C7 36 14 43 19 43C21 43 22 42 24 42S27 43 29 43C34 43 41 36 41 26C41 13 29 11 24 16Z"/><path class="a-trait" fill="none" d="M24 16C24 11 25 8 28 5"/><path class="a-trait" fill="#94a052" d="M28 11C31 6 37 6 40 8C38 13 32 14 28 11Z"/><path d="M13 24c0-4 2-6 5-6" fill="none" stroke="#fff" stroke-width="2.500" opacity=".6"/>' },
  os: { nom: 'Os à mâcher', prix: 20, cale: 25, mot: 'Il l’emporte dans son panier, très fier.', dessin: '<path class="a-trait" fill="#fff1df" d="M14 19C9 13 1 20 7 25C1 30 9 37 14 31H34C39 37 47 30 41 25C47 20 39 13 34 19Z"/>' },
  crepes: { nom: 'Crêpes à l’érable', prix: 30, cale: 30, mot: 'Il lèche l’assiette deux fois, pour être sûr.', dessin: '<g class="a-trait" fill="#eebd78"><rect x="6" y="33" width="36" height="9" rx="4.500"/><rect x="8" y="25" width="32" height="9" rx="4.500"/><rect x="6" y="17" width="36" height="9" rx="4.500"/></g><path class="a-trait" fill="#a85a2c" d="M12 18C12 12 36 12 36 18V25C36 28 32 28 32 25V23C32 21 29 21 29 23V30C29 33 25 33 25 30V24C25 22 21 22 21 24C21 27 17 27 17 24C16 21 12 22 12 18Z"/><rect class="a-trait" x="20" y="9" width="9" height="7" rx="1.500" fill="#ffe9a8"/>' },
  soupe: { nom: 'Soupe de potiron', prix: 35, cale: 30, mot: 'Bien chaude. Il a des moustaches orange.', dessin: bol('#8f6a84', '<ellipse class="a-trait" cx="24" cy="26" rx="19" ry="6" fill="#e58f3f"/><path d="M17 26c3-3 7 2 14-1" fill="none" stroke="#fff1df" stroke-width="2.500"/><path class="a-trait" fill="none" opacity=".5" d="M17 15c-3-4 3-5 0-9M25 14c-3-4 3-5 0-9M33 15c-3-4 3-5 0-9"/>') },
  tarte: { nom: 'Tarte à la citrouille', prix: 50, cale: 40, mot: 'Sa préférée. Il remue tout le derrière de joie.', dessin: '<path class="a-trait" fill="#e58f3f" d="M4 32L37 17C42 20 45 26 45 32Z"/><path class="a-trait" fill="#dba468" d="M4 32H45V38C45 40 44 41 42 41H8C5 41 4 40 4 38Z"/><path class="a-trait" fill="#fffaf3" d="M20 24C17 20 21 17 23 18C23 13 31 12 32 17C37 16 38 22 33 23C30 26 24 27 20 24Z"/>' }
};
const dessinAliment = (id, c = '') => `<svg class="aliment ${c}" viewBox="0 0 48 48" aria-hidden="true">${ALIMENTS[id].dessin}</svg>`;
Object.assign(POSES, {
  mange: () => `<g class="p-mache">${POSES.assis('rieurs', { gueule: true, y: 64 })}</g>`,
  calin: () => `${POSES.assis('rieurs', { incline: -8 })}<path class="p-coeur" d="M112 34c-6-9 6-13 8-5 2-8 14-4 8 5l-8 9z"/><path class="p-coeur" d="M20 22c-4-6 4-9 6-4 2-5 10-2 6 4l-6 7z"/>`,
  joue: () => `<g class="p-saut">${POSES.assis('ouverts', { gueule: true })}</g><g class="p-balle"><circle class="p-boule" cx="120" cy="34" r="9"/><path class="p-trait" d="M112 31q8 6 16 0"/></g>`
});
const dessinDecor = nuit => `<svg class="decor-n" viewBox="0 0 728 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect class="d-mur" width="728" height="260"/><rect class="d-sol" y="200" width="728" height="60"/><path class="d-plinthe" d="M0 200h728"/>
  <g transform="translate(112 22)"><path class="d-ciel${nuit ? ' nuit' : ''}" d="M0 140V60a60 60 0 0 1 120 0v80z"/><path fill="#d99a4e" d="M0 118c30-22 60-20 120-4v26H0z"/><path fill="#8a5238" d="M56 126V78h7v48z"/><circle cx="46" cy="74" r="17" fill="#cf6a45"/><circle cx="72" cy="70" r="19" fill="#c0566c"/><circle cx="59" cy="54" r="18" fill="#e3a63f"/>${nuit ? '<path fill="#ffeec4" d="M98 26a11 11 0 1 0 8 18 9 9 0 0 1-8-18z"/>' : '<circle cx="98" cy="38" r="10" fill="#fff3cf"/>'}<path class="d-cadre" d="M0 140V60a60 60 0 0 1 120 0v80zM60 0v140M0 82h120"/></g>
  <path class="d-fil" d="M262 -4q170 52 340 0"/>${[[312, 7, 10, 'erable'], [372, 17, -6, 'ginkgo'], [432, 21, 8, 'chene'], [492, 17, -10, 'erable'], [552, 7, 6, 'ginkgo']].map(([x, y, a, f]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.86)">${FEUILLES[f]}</g>`).join('')}
  <ellipse class="d-tapis" cx="364" cy="232" rx="176" ry="24"/><ellipse class="d-tapis2" cx="364" cy="232" rx="144" ry="17"/>
  <g transform="translate(566 150)"><path fill="#b98350" d="M0 40h96l-10 40H10z"/><path d="M4 54h88M8 68h80" stroke="#9a6538" stroke-width="3"/><path fill="#c0566c" d="M-4 42c0-16 104-16 104 0 0 8-104 8-104 0z"/></g>
  <g transform="translate(76 194)"><path fill="#7c8a45" d="M34-4c0-8 4-10 10-11l2 5c-4 1-5 3-5 7z"/><ellipse cx="38" cy="16" rx="34" ry="21" fill="#e58f3f"/><ellipse cx="38" cy="16" rx="18" ry="21" fill="#ee9f52"/><ellipse cx="38" cy="16" rx="6" ry="21" fill="#e58f3f"/></g></svg>`;

/* ---------- Porte-monnaie ---------- */
const PRIMES = { lecon: 10, erreur: 5, parcours: 10, qcm: 5 }, REPU = 85, DIGERE = 12;      // DIGERE : ce que Pibble digère en une heure
const niche = () => { const n = S.reglages.get('niche') || {}; return { gains: n.gains || {}, depense: n.depense || 0, mange: n.mange || {}, ventre: n.ventre || { v: 0, t: 0 } }; };
const minutesGagnees = s => Math.max(s.etat === 'faite' ? s.minutes ?? s.duree : s.minutes || 0, mn?.seanceId === s.id ? Math.floor(msTravail() / 60000) : 0);
/* Tout ce qui rapporte, avec sa clé : chaque séance, leçon ou erreur ne compte qu'une fois, même si elle change de jour. */
function sourcesGains() {
  const p = S.reglages.get('parcours')?.date === auj() ? parcours().map(etatEtape) : [];
  return [
    ...seances().map(s => ['s-' + s.id, s.date, minutesGagnees(s)]), ...tempsLibre().map(t => [`t-${t.date}-${t.matiere}`, t.date, t.minutes]),
    ...lecons().filter(l => l.etat === 'terminee').map(l => ['l-' + l.id, l.fini, PRIMES.lecon]), ...erreurs(e => e.etat === 'corrigee').map(e => ['e-' + e.id, e.corrigee, PRIMES.erreur]),
    ...[...S.chats.values()].flatMap(c => c.tours || []).filter(t => t.qcm?.fini).map(t => ['q-' + t.qcm.id, t.qcm.fini, PRIMES.qcm]),
    ...(parcoursGagne(p) ? [['p-' + auj(), auj(), PRIMES.parcours]] : [])
  ].filter(([, , n]) => n > 0);
}
const parcoursGagne = etats => etats.includes('faite') && !etats.includes('a_faire');
/* Un gain reste acquis, même si une séance est supprimée ensuite. */
function gainsAcquis() { const a = { ...niche().gains }; sourcesGains().forEach(([k, , n]) => { if (n > (a[k] || 0)) a[k] = n; }); return a; }
const gainsDuJour = () => sourcesGains().reduce((t, [, d, n]) => t + (d === auj() ? n : 0), 0);
const sousous = () => Math.max(0, Object.values(gainsAcquis()).reduce((t, n) => t + n, 0) - niche().depense);
const direSousous = n => pluriel(n, 'sousou', 'sousous');
const prime = n => pibbleFait('sousous') && n > 0 ? ` +${direSousous(n)}.` : '';
const suivreSousous = attendre(() => {
  if (!magasin.pret() || !pibbleFait('sousous')) return;
  const g = gainsAcquis(), avant = niche().gains; if (Object.keys(g).some(k => g[k] !== avant[k])) magasin.ecrire('reglages', 'niche', { ...niche(), gains: g });
}, 1500);
const ventre = () => { const { v, t } = niche().ventre; return Math.max(0, v - Math.max(0, Date.now() - t) / 3600000 * DIGERE); };
const boutonSousous = () => pibbleFait('sousous') ? bouton('ouvrir', direSousous(sousous()), { i: 'sousou', d: { n: 'niche' }, label: `${direSousous(sousous())}, voir le coin de Pibble` }) : '';

/* ---------- Le coin de Pibble ---------- */
const etudeEnCours = () => !!mn?.marche && mn.phase === 'travail';
const CALINS = ['Il ferme les yeux et soupire de bonheur.', 'Il pose sa patte sur ta main.', 'Il se roule dans les feuilles mortes.', 'Il ronfle un petit peu, tout content.'], JEUX = ['Attrapée au vol !', 'Il la rapporte, toute baveuse.', 'Raté, mais il fait comme si c’était voulu.'];
let moment = null, finMoment;      // ce que Pibble est en train de faire
function humeurPibble() {
  const h = new Date().getHours(), v = ventre();
  if (etudeEnCours()) return { pose: 'dort', texte: 'Chut, il dort pendant que tu révises. Il se réveille à ta pause.' };
  if (moment) return moment;
  if (h >= 22 || h < 6) return { pose: 'dort', texte: 'Il dort déjà. Tu peux le caresser sans le réveiller.' };
  if (etatJour().difficile) return { pose: 'doux', texte: 'Il reste contre toi aujourd’hui. Rien à faire de plus.' };
  return v >= REPU ? { pose: 'doux', texte: 'Il a bien mangé. Il digère tranquillement.' } : v > 25 ? { pose: 'assis', texte: 'Il est en pleine forme.' } : { pose: 'assis', texte: pibbleFait('sousous') ? 'Il goûterait bien quelque chose.' : 'Il est content de te voir.' };
}
function contenuNiche() {
  const h = humeurPibble(), dort = etudeEnCours(), heure = new Date().getHours(), s = sousous(), gagne = gainsDuJour();
  return `<div class="scene-p">${dessinDecor(heure >= 19 || heure < 7)}<button type="button" class="p-scene" data-a="caresser" data-cle="p" aria-label="Caresser Pibble" ${dort ? 'disabled' : ''}>${dessinPibble(h.pose)}${h.aliment ? dessinAliment(h.aliment, 'servi') : ''}</button></div>
    <p class="bulle-p" aria-live="polite">${h.texte}</p>
    ${dort ? '' : `<div class="outils centre">${bouton('caresser', 'Caresser', { i: 'coeur' })}${bouton('jouerPibble', 'Lancer la balle', { i: 'balle' })}</div>`}
    ${pibbleFait('sousous') ? `<div class="bourse">${ico('sousou')}<p><strong>${direSousous(s)}</strong><span>${gagne ? `${direSousous(gagne)} aujourd'hui. ` : ''}1 minute d'étude = 1 sousou.</span></p></div>
      <div class="menu-p" role="group" aria-label="Menu de Pibble">${Object.entries(ALIMENTS).map(([k, a]) => `<button type="button" data-a="nourrir" data-k="${k}" data-cle="${k}" ${dort ? 'disabled' : ''} class="${a.prix > s ? 'cher' : ''}">${dessinAliment(k)}<strong>${a.nom}</strong><span>${ico('sousou')}${a.prix}</span></button>`).join('')}</div>
      <p class="note">Une leçon terminée rapporte ${PRIMES.lecon} sousous de plus, un parcours fini ${PRIMES.parcours}, un QCM fait avec ton agent ${PRIMES.qcm} et une erreur corrigée ${PRIMES.erreur}.</p>` : ''}`;
}
function peindreNiche() {
  const z = $('#niche'); if (!z) return;
  const cle = document.activeElement?.closest?.('#niche [data-cle],#niche [data-a]'), qui = cle && (cle.dataset.cle ? `[data-cle="${cle.dataset.cle}"]` : `.outils [data-a="${cle.dataset.a}"]`);
  z.innerHTML = contenuNiche(); typo(z); if (qui) $(qui, z)?.focus({ preventScroll: true });
}
function vivre(m, duree = 2800) { clearTimeout(finMoment); moment = m; peindreNiche(); $('#dlg .corps-d')?.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); finMoment = setTimeout(() => { moment = null; peindreNiche(); }, duree); }
const auHasard = l => { const x = l.filter(t => t !== moment?.texte); return x[Math.floor(Math.random() * x.length)]; };
const caresser = () => vivre({ pose: 'calin', texte: auHasard(CALINS) }), jouerPibble = () => vivre({ pose: 'joue', texte: auHasard(JEUX) });
function nourrir(k) {
  const a = ALIMENTS[k], n = niche(), s = sousous(), v = ventre(); if (!a || etudeEnCours()) return;
  if (v >= REPU) return vivre({ pose: 'doux', texte: 'Il n’a plus faim. Garde tes sousous pour plus tard.' }, 4000);
  if (a.prix > s) return vivre({ pose: 'doux', texte: `Il manque ${direSousous(a.prix - s)}, soit ${pluriel(a.prix - s, 'minute', 'minutes')} d'étude.` }, 4500);
  if (!magasin.ecrire('reglages', 'niche', { gains: gainsAcquis(), depense: n.depense + a.prix, mange: { ...n.mange, [k]: (n.mange[k] || 0) + 1 }, ventre: { v: Math.min(100, v + a.cale), t: Date.now() } })) return;
  vivre({ pose: 'mange', texte: a.mot, aliment: k }, 4200);
}
Object.assign(D, {
  niche: {
    titre: () => 'Le coin de Pibble', large: true,
    corps: () => `<div id="niche">${contenuNiche()}</div>`,
    plus: () => bouton('ouvrir', 'Régler Pibble', { d: { n: 'pibble' } }), valider: () => 'Fermer', envoi: () => true
  }
});

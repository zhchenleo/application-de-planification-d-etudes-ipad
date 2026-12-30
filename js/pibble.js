'use strict';
/* Pibble : le chiot bouledogue français blanc qui accompagne l'étudiant.
   Dessiné ici en SVG. Chacun de ses rôles se coupe séparément, et il peut disparaître partout. */

/* ---------- Dessin ---------- */
const YEUX = {
  ouverts: '<g class="p-yeux"><circle class="p-noir" cx="-17" cy="0" r="6"/><circle class="p-noir" cx="17" cy="0" r="6"/><circle class="p-eclat" cx="-15" cy="-2.300" r="2"/><circle class="p-eclat" cx="19" cy="-2.300" r="2"/></g>',
  baisses: '<g class="p-yeux"><circle class="p-noir" cx="-16" cy="3" r="5.500"/><circle class="p-noir" cx="16" cy="3" r="5.500"/><circle class="p-eclat" cx="-14.500" cy="1" r="1.600"/><circle class="p-eclat" cx="17.500" cy="1" r="1.600"/></g><path class="p-fin" d="M-22-6q6-3 11 0M11-6q5-3 11 0"/>',
  fermes: '<path class="p-trait" d="M-23 0q6 5 12 0M11 0q6 5 12 0"/>',
  rieurs: '<path class="p-trait" d="M-23 2q6-7.500 12 0M11 2q6-7.500 12 0"/>'
};
/* Tête vue de face : oreilles droites de chauve-souris, front large, babines, truffe plate. */
function tete(yeux, { gueule = false, x = 0, y = 0, incline = 0 } = {}) {
  const oreille = c => `<g class="p-oreille ${c}"><path class="p-corps" d="M-33-6C-44-24-44-44-34-48C-23-51-9-39-4-23Z"/><path class="p-oreille-in" d="M-29-14C-37-27-37-38-31-41C-24-43-15-34-11-25Z"/></g>`;
  return `<g transform="translate(${x} ${y}) rotate(${incline})"><g class="p-tete">${oreille('g')}<g transform="scale(-1 1)">${oreille('d')}</g>
    <path class="p-corps" d="M0-29C21-29 34-18 34 2C34 20 23 29 0 29C-23 29-34 20-34 2C-34-18-21-29 0-29Z"/><path class="p-ombre" d="M-3.500-27C-2-19-2-14-3-9H3C2-14 2-19 3.500-27Z"/>
    ${gueule ? '<path class="p-noir" d="M-9 16h18c0 8-4 12-9 12s-9-4-9-12z"/><path class="p-langue" d="M-5 21.500q5-3 10 0c0 7-2 9.500-5 9.500s-5-2.500-5-9.500z"/>' : ''}
    <path class="p-museau" d="M0 7C-5 5-20 6-21 14.500C-21.500 21-12 23.500-6 20.500Q-1.500 18 0 14Q1.500 18 6 20.500C12 23.500 21.500 21 21 14.500C20 6 5 5 0 7Z"/>
    <path class="p-noir" d="M-8 4.500C-8 1 8 1 8 4.500C8 8.500 3.500 11 0 11S-8 8.500-8 4.500Z"/><path class="p-eclat" d="M-4 4.200q4-1.500 7 0-3 1.300-7 0z" opacity=".55"/>${YEUX[yeux]}</g></g>`;
}
const POSES = {
  /* Assis, de face */
  assis: (y = 'ouverts', o = {}) => `<g class="p-buste"><path class="p-corps" d="M42 82C32 94 29 110 33 126H107C111 110 108 94 98 82Z"/><path class="p-ombre" d="M58 96C56 108 57 118 58 126H82C83 118 84 108 82 96C76 101 64 101 58 96Z"/>
    <path class="p-corps" d="M34 112C26 112 22 118 22 123C22 127 25 128 30 128H46C49 122 45 112 34 112ZM106 112C114 112 118 118 118 123C118 127 115 128 110 128H94C91 122 95 112 106 112Z"/>
    <path class="p-corps" d="M50 98C48 108 48 114 47 120C46 126 49 128 55 128H61C65 128 66 125 65 121C64 113 65 106 65 100M90 98C92 108 92 114 93 120C94 126 91 128 85 128H79C75 128 74 125 75 121C76 113 75 106 75 100"/>
    <path class="p-collier" d="M46 82Q70 97 94 82L96 88Q70 104 44 88Z"/><circle class="p-medaille" cx="70" cy="99" r="5"/></g>${tete(y, { x: 70, y: 58, ...o })}`,
  /* Couché derrière un livre ouvert */
  lit: () => `<g class="p-buste"><path class="p-corps" d="M28 118C20 96 34 80 70 80S120 96 112 118Z"/></g>${tete('baisses', { x: 70, y: 70 })}
    <path class="p-livre" d="M70 108C56 101 38 101 26 105V130C38 126 56 126 70 132C84 126 102 126 114 130V105C102 101 84 101 70 108Z"/><path class="p-ligne" d="M70 108V132M36 112Q50 109 62 113M36 119Q50 116 62 120M78 113Q90 109 104 112M78 120Q90 116 104 119"/>
    <path class="p-corps" d="M31 109C24 108 21 101 26 98C31 95 40 98 41 104C41 108 37 110 31 109ZM109 109C116 108 119 101 114 98C109 95 100 98 99 104C99 108 103 110 109 109Z"/>`,
  /* Endormi, la tête posée sur les pattes */
  dort: () => `<g class="p-buste"><path class="p-corps" d="M22 128C12 100 40 74 78 76C112 78 130 102 122 128Z"/><path class="p-corps" d="M118 118c8-2 10 4 7 7-2 3-8 3-11 3"/></g><path class="p-corps" d="M20 128C12 128 12 117 21 117H44C52 117 52 128 44 128ZM84 128C76 128 76 117 84 117H104C113 117 113 128 105 128Z"/>${tete('fermes', { x: 63, y: 98 })}
    <g class="p-z"><path class="p-trait" d="M104 52h10l-10 12h10"/><path class="p-trait" d="M120 32h7l-7 9h7"/></g>`,
  fete: () => `<g class="p-saut">${POSES.assis('rieurs', { gueule: true })}</g><path class="p-trait p-etincelles" d="M20 42l-10-5M18 60H6M120 42l10-5M122 60h12M70 12V1"/>`,
  doux: () => POSES.assis('ouverts', { incline: 9 }),
  tete: () => tete('ouverts', { x: 70, y: 82 }), pense: () => tete('ouverts', { x: 70, y: 82, incline: 11 })
};
const VUES_P = { tete: '26 30 88 84', pense: '22 26 94 92' };
const dessinPibble = (pose, c = '') => `<svg class="pibble ${pose} ${c}" viewBox="${VUES_P[pose] || '0 0 140 134'}" aria-hidden="true">${POSES[pose]()}</svg>`;

/* Un clignement de temps en temps, plutôt qu'une animation continue qui userait la batterie. */
setInterval(() => { if (!document.hidden) $$('.pibble').forEach(e => { e.classList.add('cligne'); setTimeout(() => e.classList.remove('cligne'), 300); }); }, 5200);

/* ---------- Réglages ---------- */
const ROLES = {
  commencer: ["M'aider à commencer", "Sur l'écran Aujourd'hui, il propose un premier pas facile."],
  seance: ["M'accompagner en séance", 'Il dort pendant que tu révises et se réveille à tes pauses.'],
  sousous: ['Gagner des sousous', 'Chaque minute d’étude lui rapporte de quoi s’acheter à manger.'],
  feter: ['Fêter mes progrès', 'Il est là quand tu finis un quiz, une leçon, une séance ou ton parcours.'],
  visage: ["Donner un visage à l'agent", 'Il apparaît dans la discussion et pendant que ton agent prépare quelque chose.']
};
/* Pibble ne s'installe qu'avec l'accord de l'étudiant : avant son choix, il se présente une seule fois, sur l'accueil. */
const reglagePibble = () => { const r = S.reglages.get('pibble'); return { choisi: !!r, actif: !!r?.actif, roles: Object.fromEntries(Object.keys(ROLES).map(k => [k, r?.roles?.[k] !== false])) }; };
const pibbleFait = role => { const r = reglagePibble(); return r.actif && r.roles[role]; };
const pibble = (role, pose, c) => pibbleFait(role) ? dessinPibble(pose, c) : '';
const texteReglagePibble = () => { const r = reglagePibble(), n = Object.values(r.roles).filter(Boolean).length; return !r.actif ? 'Masqué' : n === Object.keys(ROLES).length ? 'Actif, avec tous ses rôles' : n ? `Actif, avec ${pluriel(n, 'rôle', 'rôles')} sur ${Object.keys(ROLES).length}` : 'Actif, sans aucun rôle'; };
function reglerPibble(actif, roles = reglagePibble().roles) {
  const avant = S.reglages.get('pibble'); if (!magasin.ecrire('reglages', 'pibble', { actif, roles })) return false;
  if (ui.seance) { dernierAffichage = ''; peindreMinuteur(); }
  if (!actif && avant?.actif !== false) toast('Pibble est masqué partout. Tu le retrouves dans Agent, onglet Personnaliser.');
  return true;
}
/* À côté du minuteur : il dort pendant le travail et joue pendant la pause. On peut toujours le toucher. */
const pibbleSeance = () => { const dort = mn.marche && mn.phase === 'travail', pose = dort ? 'dort' : mn.phase === 'pause' ? 'joue' : 'assis'; return pibbleFait('seance') ? `<button type="button" class="p-btn" data-a="ouvrir" data-n="niche" aria-label="${dort ? 'Pibble dort. Voir son coin' : 'Voir le coin de Pibble'}">${dessinPibble(pose)}</button>` : ''; };
/* Pendant une attente : Pibble lit, ou trois points s'il est masqué. */
const visuelAttente = () => pibble('visage', 'lit') || '<div class="charge"><i></i><i></i><i></i></div>';

Object.assign(D, {
  pibble: {
    titre: () => 'Pibble',
    corps: () => { const r = reglagePibble(); return `<div class="fiche-p">${dessinPibble(r.actif || !r.choisi ? 'assis' : 'dort')}<p>Pibble t'accompagne à ton rythme. Change ses rôles ou masque-le quand tu veux.</p></div>
      <label class="bascule"><input type="checkbox" name="actif" ${r.actif || !r.choisi ? 'checked' : ''}><span>Afficher Pibble</span></label>
      <div class="roles-p">${Object.entries(ROLES).map(([k, [nom, texte]]) => `<label class="act"><input type="checkbox" name="${k}" ${r.roles[k] ? 'checked' : ''}><span><strong>${nom}</strong><em>${texte}</em></span></label>`).join('')}</div>`; },
    envoi: v => reglerPibble('actif' in v, Object.fromEntries(Object.keys(ROLES).map(k => [k, k in v])))
  }
});

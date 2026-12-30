'use strict';
/* Énergie du jour et journée difficile. L'énergie règle l'ordre et la longueur du parcours, le rythme des séances et la taille des leçons.
   Une journée difficile allège la journée : rien ne bouge avant que l'étudiant ait choisi où va chaque séance. */

const ENERGIES = { haute: 'Haute', normale: 'Normale', basse: 'Basse' };
const etatJour = () => { const j = S.reglages.get('jour'), jours = j?.difficiles || []; return j?.date === auj() ? { date: j.date, energie: j.energie || '', difficile: j.difficile || '', difficiles: jours } : { date: auj(), energie: '', difficile: '', difficiles: jours }; };
const energie = () => { const j = etatJour(); return j.difficile ? 'basse' : j.energie || 'normale'; };
const limiteErreurs = () => energie() === 'basse' ? 4 : PAR_REPRISE;
const limiteCartes = () => energie() === 'basse' ? 10 : 20;
const nbExercices = () => energie() === 'haute' ? 3 : 2;
/* Rythme proposé à l'ouverture d'une séance. Un rythme choisi à la main l'emporte, jusqu'au prochain changement d'énergie. */
function rythmeDuJour() {
  const c = memoire.lire('cycle-jour'), j = etatJour();
  return c?.date === auj() && c.cycle in CYCLES ? c.cycle : (j.energie || j.difficile) && { haute: '50/10', basse: '15/5' }[energie()] || memoire.lire('cycle') || '25/5';
}

function reglerEnergie(v) {
  const j = etatJour(); if (!(v in ENERGIES) || (j.energie === v && !j.difficile)) return;
  const avant = garderJour(); if (!magasin.ecrire('reglages', 'jour', { ...j, energie: v, difficile: '', difficiles: j.difficiles.filter(d => d !== auj()) })) return;
  memoire.ecrire('cycle-jour', null); recomposerParcours();
  toast({ haute: 'Ton parcours commence par le plus exigeant. Séances en 50 / 10.', normale: 'Parcours habituel.', basse: 'Ton parcours est raccourci. Séances en 15 / 5.' }[v], 'Annuler', avant);
}
/* Retient l'état du jour et du parcours, et retourne la fonction qui les rétablit. */
function garderJour() {
  const l = ['jour', 'parcours'].map(k => [k, S.reglages.get(k)]);
  return () => l.forEach(([k, v]) => v ? magasin.ecrire('reglages', k, v) : S.reglages.has(k) && magasin.effacer('reglages', k));
}
/* Un parcours déjà commencé garde ce qui est fait et recompose seulement le reste. */
function recomposerParcours() {
  if (S.reglages.get('parcours')?.date !== auj() && !etatJour().difficile) return;
  const faits = parcours().map(e => ({ ...e, etat: etatEtape(e) })).filter(e => e.etat !== 'a_faire');
  const reste = composerParcours().filter(e => !faits.some(f => f.type === e.type && (['erreurs', 'cartes'].includes(e.type) || f.sujet === e.sujet)));
  ecrireParcours([...faits, ...reste].map((e, i) => ({ ...e, id: String(i + 1) })));
}

/* ---------- Bloc de l'accueil : Pibble, un premier pas et l'énergie ---------- */
function motDuJour() {
  const j = etatJour(), p = parcours(), reste = p.filter(e => etatEtape(e) === 'a_faire'), fait = minutesFaites(s => s.date === auj()), h = new Date().getHours(), ex = matieres().find(m => m.examDate === auj()), en = energie();
  if (j.difficile === 'repos') return { pose: 'dort', texte: 'Repos aujourd’hui. Ton parcours reprend demain.', bouton: 'Faire quand même 5 minutes' };
  if (j.difficile) return { pose: reste.length ? 'doux' : 'fete', texte: reste.length ? 'Une seule petite étape aujourd’hui. Le reste attendra.' : 'Ta petite étape est faite. Prends soin de toi.', bouton: reste.length && 'Juste 5 minutes' };
  if (ex) return { pose: 'assis', texte: `C'est le jour de ton examen de ${esc(ex.nom)}. Relis l'essentiel, puis fais-toi confiance.`, bouton: reste.length && 'Relire 5 minutes' };
  if (!p.length) return { pose: 'assis', texte: 'Rien d’urgent pour le moment.' };
  if (!reste.length) return { pose: 'fete', texte: 'Ton parcours est fini. Le reste de la journée est à toi.' };
  if (h >= 22 || h < 5) return { pose: 'dort', texte: 'Il est tard. Une petite révision, puis au lit ?', bouton: 'Juste 5 minutes' };
  if (reste.length < p.length || fait >= 5) return { pose: 'assis', texte: fait >= 1 ? `Déjà ${fDuree(fait)} d'étude aujourd'hui. On continue doucement ?` : 'C’est bien parti. On continue ?', bouton: 'Encore 5 minutes' };
  return { pose: 'assis', texte: { haute: 'Tu as de l’énergie : on attaque le plus exigeant ? Sinon, un échauffement.', normale: 'Pas besoin de tout faire d’un coup. On commence par cinq minutes ?', basse: 'On fait léger aujourd’hui. Cinq minutes, puis tu décides.' }[en], bouton: 'Juste 5 minutes' };
}
function blocJour() {
  const j = etatJour(), r = reglagePibble(), presente = !r.choisi && magasin.pret(), avec = presente || pibbleFait('commencer'), m = motDuJour(), souvent = j.difficiles.filter(d => d > plus(auj(), -7)).length >= 3;
  const mot = presente ? `<p>Bonjour, moi c'est Pibble. Je peux t'aider à commencer, rester près de toi pendant tes séances et fêter tes progrès.</p><div class="outils">${bouton('garderPibble', 'Garder Pibble', { c: 'plein' })}${bouton('ouvrir', 'Choisir ses rôles', { d: { n: 'pibble' } })}${bouton('masquerPibble', 'Non merci', { c: 'subtile' })}</div>`
    : avec || j.difficile ? `<p>${m.texte}</p>${m.bouton || boutonSousous() ? `<div class="outils">${m.bouton ? bouton('cinqMinutes', m.bouton, { i: 'lire' }) : ''}${boutonSousous()}</div>` : ''}${j.difficile && souvent ? '<p class="note">Plusieurs journées difficiles cette semaine. En parler à une personne de confiance, ou au service d’aide de ton école, peut vraiment aider.</p>' : ''}` : '';
  return `<section class="etat-jour ${avec ? 'avec-p' : ''} ${mot ? '' : 'seul'}" aria-label="Ta journée">${avec ? `<button type="button" class="p-btn" data-a="ouvrir" data-n="${presente ? 'pibble' : 'niche'}" aria-label="${presente ? 'Choisir les rôles de Pibble' : 'Voir le coin de Pibble'}">${dessinPibble(presente ? 'assis' : m.pose)}</button>` : ''}${mot ? `<div class="mot">${mot}</div>` : ''}
    <div class="energie"><span id="t-energie">Ton énergie aujourd'hui</span><div class="seg" role="group" aria-labelledby="t-energie">${Object.entries(ENERGIES).map(([k, t]) => `<button type="button" data-a="reglerEnergie" data-v="${k}" aria-pressed="${!j.difficile && j.energie === k}">${t}</button>`).join('')}</div>${j.difficile ? bouton('reglerEnergie', 'Reprendre une journée normale', { c: 'subtile', d: { v: 'normale' } }) : bouton('ouvrir', 'Journée difficile', { c: 'subtile', i: 'nuage', d: { n: 'difficile' } })}</div></section>`;
}

/* ---------- Cinq minutes pour se lancer ---------- */
let cinq = 0;      // heure de fin, tant que l'étudiant est encore dans l'étape
function cinqMinutes() {
  if (!magasin.peutEcrire()) return;
  if (etatJour().difficile === 'repos') { magasin.ecrire('reglages', 'jour', { ...etatJour(), difficile: 'petite' }); recomposerParcours(); }
  const e = parcours().filter(x => etatEtape(x) === 'a_faire').sort((a, b) => minutesEtape(a) - minutesEtape(b))[0];
  if (!e) return toast('Rien à revoir pour le moment. Profite de ta pause.');
  cinq = Date.now() + 300000; lancerEtape(e);
}
function verifierCinq() {
  if (!cinq || Date.now() < cinq) return; cinq = 0;
  if ((quiz && carteEnCours()) || lc) toast('Cinq minutes, c’est fait. Tu peux t’arrêter là ou continuer.', "M'arrêter", () => aller('jour'), pibble('feter', 'fete') || pibble('commencer', 'fete'));
}
setInterval(verifierCinq, 5000);

/* ---------- Journée difficile ---------- */
const COURTE = 25;
const seHeurtent = (a, b) => a.date === b.date && enMin(a.debut) < enMin(b.debut) + b.duree && enMin(b.debut) < enMin(a.debut) + a.duree;
const seancesAAlleger = () => seances().filter(s => s.date === auj() && s.etat !== 'faite' && mn?.seanceId !== s.id);
/* Créneaux libres pour une séance avant l'examen de sa matière, deux par jour au plus, sur deux semaines.
   Quand le planning est plein, une séance plus courte peut encore tenir. */
function placesPour(s, occupees) {
  const m = S.matieres.get(s.matiere), limite = plus(auj(), 14), fin = m?.examDate && plus(m.examDate, -1) < limite ? plus(m.examDate, -1) : limite, parJour = {};
  const l = [s.duree, 45, 30].filter((d, i) => !i || d < s.duree).map(duree => creneaux(plus(auj(), 1), fin, occupees, { ...dispos(), duree })).find(x => x.length) || [];
  return l.filter(c => (parJour[c.date] = (parJour[c.date] || 0) + 1) <= 2).slice(0, 10).map(c => ({ ...c, v: `${c.date}|${c.debut}|${c.duree}` }));
}
/* Propose une place à chaque séance : une par jour si possible, pour ne pas alourdir le lendemain. */
function planAllege(mode) {
  const l = seancesAAlleger(), autres = seances().filter(s => !l.includes(s)), p = priorites(), rang = s => { const i = p.findIndex(x => x.matiere === s.matiere && (!s.sujet || x.sujet === s.sujet)); return i < 0 ? 999 : i; };
  const gardee = mode === 'petite' ? [...l].sort((a, b) => rang(a) - rang(b))[0] : null, pris = [], sinon = s => s !== gardee && mode === 'repos' ? 'retirer' : s.duree > COURTE ? 'court' : 'garder';
  return l.map(s => {
    const places = placesPour(s, autres), libre = c => !pris.some(x => seHeurtent(x, c));
    if (s === gardee || !places.length) return { s, places, choix: sinon(s) };
    const c = places.find(x => !pris.some(y => y.date === x.date)) || places.find(libre);
    if (c) pris.push(c);
    return { s, places, choix: c ? c.v : sinon(s) };
  });
}
Object.assign(D, {
  difficile: {
    titre: () => 'Alléger ma journée', large: true,
    corps: a => {
      const mode = a.mode || 'petite', l = planAllege(mode);
      return `<div class="tete-d">${pibble('commencer', 'doux')}<p>Ça arrive à tout le monde. ${l.length ? 'Choisis ce que tu gardes aujourd’hui et où va le reste.' : 'Aucune séance n’est prévue aujourd’hui : seul ton parcours change.'}</p></div>
      <div class="seg" role="radiogroup" aria-label="Aujourd'hui">${[['petite', l.length ? 'Garder une petite séance' : 'Garder une petite étape'], ['repos', 'Me reposer']].map(([k, t]) => `<label><input type="radio" name="mode" value="${k}" data-c="modeDifficile" ${k === mode ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      ${l.length ? `<div class="places">${l.map(({ s, places, choix }) => `<label><span><strong>${pastille(S.matieres.get(s.matiere))}${esc(nomMatiere(s.matiere))}</strong><em>${esc(s.objectif || s.sujet || 'Séance libre')}${places.length ? '' : '. Aucun créneau libre avant l’examen.'}</em></span><select name="p-${esc(s.id)}" id="p-${esc(s.id)}">${options([...(s.duree > COURTE ? [['court', `Aujourd'hui, ${COURTE} min`]] : []), ['garder', `Aujourd'hui, ${fDuree(s.duree)}`], ...places.map(c => [c.v, `${capitale(fCourt(c.date))}, ${c.debut}${c.duree < s.duree ? ` (${fDuree(c.duree)})` : ''}`]), ['retirer', 'Retirer du planning']], choix)}</select></label>`).join('')}</div>` : ''}
      <p class="note">${mode === 'repos' ? 'Ton parcours reprend demain. Tes cartes et tes erreurs t’attendent, rien n’est perdu.' : 'Ton parcours se réduit à une seule étape courte.'}</p>`;
    },
    valider: () => 'Alléger ma journée',
    envoi(v) {
      const actions = [], pris = [];
      for (const s of seancesAAlleger()) {
        const c = v['p-' + s.id]; if (!c || c === 'garder') continue;
        if (c === 'retirer') { actions.push({ op: 'supprimer', id: s.id }); continue; }
        if (c === 'court') { actions.push({ op: 'deplacer', id: s.id, date: s.date, debut: finDe(s) < maintenantMin() ? enHeure(Math.min(1410, Math.ceil((maintenantMin() + 5) / 15) * 15)) : s.debut, duree: COURTE }); continue; }
        const [date, debut, d] = c.split('|'), x = { op: 'deplacer', id: s.id, date, debut, duree: +d }, choc = pris.some(y => seHeurtent(x, y));
        if (choc) { toast(`Deux séances tombent en même temps, ${fCourt(date)}. Choisis un autre moment pour l'une d'elles.`); return false; }
        pris.push(x); actions.push(x);
      }
      if (!magasin.peutEcrire()) return false;
      const j = etatJour(), retablir = garderJour(), annuler = appliquer(actions), mode = v.mode === 'repos' ? 'repos' : 'petite';
      magasin.ecrire('reglages', 'jour', { date: auj(), energie: j.energie, difficile: mode, difficiles: [...new Set([...j.difficiles, auj()])].filter(d => d > plus(auj(), -30)) });
      recomposerParcours(); fermer(); aller('jour');
      const n = actions.filter(x => x.date > auj()).length, r = actions.filter(x => x.op === 'supprimer').length;
      toast(`Journée allégée.${n ? ` ${pluriel(n, 'séance replacée', 'séances replacées')}.` : ''}${r ? ` ${pluriel(r, 'séance retirée', 'séances retirées')}.` : ''}`, 'Annuler', () => { annuler(); retablir(); });
      return 'garder';
    }
  }
});

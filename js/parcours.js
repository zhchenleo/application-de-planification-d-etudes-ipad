'use strict';
/* Parcours du jour : erreurs à reprendre, cartes à revoir, leçon, puis exercice, choisis selon les examens, le planning et les points faibles.
   Il est calculé sur l'appareil, sans demande à l'agent. Il n'est enregistré qu'une fois commencé ou modifié. */

/* Sujets à travailler, du plus urgent au moins urgent. */
function priorites() {
  const t0 = auj(), prevus = seances().filter(s => s.date === t0 && s.etat !== 'faite'), er = erreursActives(), out = [];
  for (const m of matieres()) {
    if (m.examDate && m.examDate < t0) continue;
    const jours = m.examDate ? ecart(t0, m.examDate) : 30, su = (m.sujets || []).length ? m.sujets : [{ nom: m.nom, maitrise: m.maitrise }];
    for (const s of su) {
      const faite = lecons().find(l => l.etat === 'terminee' && l.matiere === m.id && l.sujet === s.nom);
      if (faite?.fini === t0) continue;
      const prevu = prevus.some(x => x.matiere === m.id && x.sujet === s.nom), n = er.filter(e => e.matiere === m.id && e.sujet === s.nom).length;
      out.push({ matiere: m.id, sujet: s.nom, maitrise: s.maitrise || 0, erreurs: n, jours, prevu, score: (m.difficulte || 3) * (6 - (s.maitrise || 1.5)) * (1 + 5 / (jours + 1)) * (1 + Math.min(n, 4) * .15) * (prevu ? 3 : 1) * (faite ? .35 : 1) });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
const raisonDe = x => `${x.prevu ? 'prévu aujourd’hui' : x.maitrise ? 'niveau ' + MAITRISE[x.maitrise].toLowerCase() : 'pas encore évalué'}${S.matieres.get(x.matiere)?.examDate ? `, examen ${dansJours(x.jours)}` : ''}${x.erreurs ? `, ${pluriel(x.erreurs, 'erreur', 'erreurs')} à corriger` : ''}`;

/* L'énergie du jour change l'ordre et la longueur. Un jour difficile garde l'étape la plus courte, un jour de repos n'en garde aucune. */
function selonEnergie(l) {
  const j = etatJour(), en = energie(), rang = t => ['lecon', 'exercice', 'erreurs', 'cartes'].indexOf(t);
  if (j.difficile === 'repos') return [];
  if (j.difficile) return [...l].sort((a, b) => minutesEtape(a) - minutesEtape(b)).slice(0, 1);
  if (en === 'haute') return [...l].sort((a, b) => rang(a.type) - rang(b.type));
  if (en === 'basse') { const court = l.filter(e => e.type === 'erreurs' || e.type === 'cartes'); return [...court, ...l.filter(e => e.type === (court.length ? 'lecon' : 'exercice'))].slice(0, 2); }
  return l;
}
function composerParcours() {
  const out = [], p = priorites(), ouverte = lecons().find(l => l.etat !== 'terminee' && S.matieres.has(l.matiere) && !(S.matieres.get(l.matiere).examDate < auj() && S.matieres.get(l.matiere).examDate));
  if (erreursDues().length) out.push({ type: 'erreurs', matiere: '', sujet: '' });
  if (cartesDues().length) out.push({ type: 'cartes', matiere: '', sujet: '' });
  const l = ouverte ? { matiere: ouverte.matiere, sujet: ouverte.sujet, lecon: ouverte.id } : p[0];
  if (l) out.push({ type: 'lecon', matiere: l.matiere, sujet: l.sujet, ...(l.lecon ? { lecon: l.lecon } : {}) });
  /* L'exercice revient de préférence sur une leçon d'un jour précédent : c'est ce rappel espacé qui aide à retenir. */
  const deja = lecons().filter(x => x.etat === 'terminee' && x.fini < auj()).map(x => p.find(y => y.matiere === x.matiere && y.sujet === x.sujet)).filter(Boolean).sort((a, b) => a.maitrise - b.maitrise || a.jours - b.jours)[0], e = deja || l;
  if (e) out.push({ type: 'exercice', matiere: e.matiere, sujet: e.sujet });
  return selonEnergie(out).map((x, i) => ({ id: String(i + 1), etat: 'a_faire', ...x }));
}
function parcours() {
  const p = S.reglages.get('parcours'), l = p?.date === auj() && Array.isArray(p.etapes) ? p.etapes : null;
  return (l || composerParcours()).filter(e => !e.matiere || S.matieres.has(e.matiere));
}
const ecrireParcours = etapes => magasin.ecrire('reglages', 'parcours', { date: auj(), etapes });
const majEtapeP = (id, champs) => ecrireParcours(parcours().map(e => e.id === id ? { ...e, ...champs } : e));
const cartesDuParcours = e => cartesDues(c => !e.matiere || c.matiere === e.matiere).sort((a, b) => (S.matieres.get(a.matiere)?.examDate || '9').localeCompare(S.matieres.get(b.matiere)?.examDate || '9')).slice(0, limiteCartes());
/* Une étape finie autrement (depuis l'écran Cartes ou Leçons) compte aussi. */
function etatEtape(e) {
  if (e.etat !== 'a_faire') return e.etat;
  if (e.type === 'cartes') return cartesDuParcours(e).length ? 'a_faire' : 'faite';
  if (e.type === 'erreurs') return erreursDues(e.matiere).length ? 'a_faire' : 'faite';
  if (e.type === 'lecon') return lecons().some(l => l.etat === 'terminee' && (l.id === e.lecon || (l.fini === auj() && l.matiere === e.matiere && l.sujet === e.sujet))) ? 'faite' : 'a_faire';
  return 'a_faire';
}
const prochaineEtape = () => parcours().find(e => etatEtape(e) === 'a_faire');
/* Suite du parcours après cette leçon, si la leçon en fait partie. */
const etapeSuivante = l => { const p = parcours(), e = p.find(x => x.type === 'lecon' && x.lecon === l.id); return e && S.reglages.get('parcours')?.date === auj() ? p.find(x => x.id !== e.id && etatEtape(x) === 'a_faire') || null : null; };
const minutesEtape = e => { if (e.type === 'erreurs') return Math.max(2, Math.ceil(Math.min(erreursDues(e.matiere).length, limiteErreurs()) * 1.5)); if (e.type === 'cartes') return Math.max(2, Math.ceil(cartesDuParcours(e).length / 2)); if (e.type === 'exercice') return 5 * nbExercices(); const l = S.lecons.get(e.lecon); return l?.etapes.length ? Math.max(3, 3 * (nbEtapes(l) - premiereAFaire(l))) : energie() === 'basse' ? 12 : 20; };

function direEtape(e) {
  const m = S.matieres.get(e.matiere), nom = m ? `${pastille(m)}${esc(m.nom)}` : 'Toutes tes matières', min = fDuree(minutesEtape(e));
  if (e.type === 'cartes') { const n = cartesDuParcours(e).length; return [n ? pluriel(n, 'carte à revoir', 'cartes à revoir') : 'Cartes revues', nom, min]; }
  if (e.type === 'erreurs') { const n = Math.min(erreursDues(e.matiere).length, limiteErreurs()); return [n ? pluriel(n, 'erreur à reprendre', 'erreurs à reprendre') : 'Erreurs reprises', nom, min]; }
  if (e.type === 'exercice') return [`Exercice : ${esc(e.sujet)}`, nom, min];
  const l = S.lecons.get(e.lecon); return [`Leçon : ${esc(e.sujet)}`, nom, l?.etapes.length ? ouEnEst(l).toLowerCase() : min];
}
function blocParcours() {
  const p = parcours(); if (!p.length || etatJour().difficile === 'repos') return '';
  const reste = p.filter(e => etatEtape(e) === 'a_faire'), ici = reste[0], fait = minutesFaites(s => s.date === auj());
  const difficile = etatJour().difficile, comment = difficile ? 'Une seule étape, et c’est assez pour aujourd’hui.' : { haute: 'Le plus exigeant d’abord, tant que tu as de l’énergie.', normale: 'Choisi selon tes examens et tes points faibles.', basse: 'Version légère, choisie selon tes examens et tes points faibles.' }[energie()];
  if (!ici) return `<section class="parcours fini"><header>${pibbleFait('commencer') ? '' : pibble('feter', 'fete')}<div><h2>Parcours terminé</h2><p>${fait >= 1 ? `${fDuree(fait)} d'étude aujourd'hui.` : 'Tu peux t’arrêter là pour aujourd’hui.'}${parcoursGagne(p.map(etatEtape)) ? prime(PRIMES.parcours) : ''}</p></div>${difficile ? '' : bouton('nouveauParcours', 'En composer un autre')}</header></section>`;
  return `<section class="parcours" aria-labelledby="t-parcours"><header><div><h2 id="t-parcours">Ton parcours du jour</h2><p>Environ ${fDuree(reste.reduce((t, e) => t + minutesEtape(e), 0))}. ${comment}</p></div>${bouton('parcours', reste.length < p.length ? 'Continuer' : 'Commencer', { c: 'plein grand', i: 'lire' })}</header>
    <ol class="${p.length > 3 ? 'quatre' : ''}" style="--np:${p.length}">${p.map((e, i) => { const etat = etatEtape(e), [t, d, x] = direEtape(e); return `<li class="${etat} ${e === ici ? 'ici' : ''}"><i>${etat === 'faite' ? ico('coche') : i + 1}</i><div><strong>${t}</strong><span>${d}</span><small>${etat === 'faite' ? 'Fait' : etat === 'passee' ? 'Passé' : capitale(x)}</small></div>${etat === 'a_faire' ? `<div class="outils">${bouton('ouvrir', 'Remplacer', { c: 'subtile', label: `Remplacer : ${t.replace(/<[^>]*>/g, '')}`, d: { n: 'etapeParcours', etape: e.id } })}${bouton('passerEtape', 'Passer', { c: 'subtile', d: { id: e.id } })}</div>` : ''}</li>`; }).join('')}</ol></section>`;
}

/* ---------- Déroulé ---------- */
function lancerEtape(e) {
  if (!e) { aller('jour'); rendre(true); scrollTo(0, 0); return; }
  if (!magasin.peutEcrire()) return;
  if (S.reglages.get('parcours')?.date !== auj()) ecrireParcours(parcours());
  if (e.type === 'erreurs') reprendreErreurs({ matiere: e.matiere, etape: e.id });
  if (e.type === 'cartes') { const ids = cartesDuParcours(e).map(c => c.id); aller('cartes'); lancerQuiz(ids, 'cartes', { titre: 'Cartes du jour', parcours: e.id }); rendre(true); scrollTo(0, 0); }
  if (e.type === 'lecon') { const id = S.lecons.has(e.lecon) ? (ouvrirLecon(e.lecon, 'lecons', 'jour'), e.lecon) : commencerLecon(e, 'lecons', 'jour'); if (id && id !== e.lecon) majEtapeP(e.id, { lecon: id }); }
  if (e.type === 'exercice') lancerExercice(e);
}
/* Deux questions d'examen corrigées par l'agent, trois les jours d'énergie haute. Celles déjà écrites et encore à travailler passent en premier. */
function lancerExercice(e) {
  const n = nbExercices(), pretes = cartes(c => genreDe(c) === 'ouverte' && c.matiere === e.matiere && c.sujet === e.sujet && (!c.vues || estDue(c))).slice(0, n).map(c => c.id);
  const jouer = ids => { fermer(); aller('cartes'); lancerQuiz(ids, 'cartes', { titre: `Exercice : ${e.sujet}`, parcours: e.id }); rendre(true); scrollTo(0, 0); };
  if (pretes.length === n) return jouer(pretes);
  dlg = null;
  patienter('Ton agent prépare ton exercice', async signal => { const l = await cartesAgent({ matieres: [e.matiere], sujet: e.sujet, nombre: n, genres: ['ouverte'] }, signal); jouer([...pretes, ...ajouterCartes(l.map(c => ({ ...c, sujet: e.sujet })))].slice(0, n)); });
}
const finirEtape = id => { if (parcours().some(e => e.id === id && e.etat === 'a_faire')) majEtapeP(id, { etat: 'faite' }); };

Object.assign(D, {
  etapeParcours: {
    titre: () => "Remplacer l'étape",
    corps: a => {
      const e = parcours().find(x => x.id === a.etape) || {}, type = a.type || e.type, toutes = ['cartes', 'erreurs'].includes(type), id = a.matiere ?? e.matiere, m = S.matieres.get(id || (toutes ? '' : matieres()[0]?.id));
      return `<div class="seg" role="radiogroup" aria-label="Genre d'étape">${[['erreurs', 'Erreurs'], ['cartes', 'Cartes'], ['lecon', 'Leçon'], ['exercice', 'Exercice']].map(([k, t]) => `<label><input type="radio" name="type" value="${k}" data-c="majEtapeP" ${k === type ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
      ${ch('Matière', `<select id="e-mat" name="matiere" data-c="majEtapeP">${optMatieres(m?.id, toutes ? 'Toutes les matières' : '')}</select>`)}
      ${type === 'erreurs' ? `<p class="note">${pluriel(erreursDues(m?.id).length, 'erreur à reprendre', 'erreurs à reprendre')} aujourd'hui.</p>` : type === 'cartes' ? `<p class="note">${pluriel(cartesDuParcours({ matiere: m?.id || '' }).length, 'carte à revoir', 'cartes à revoir')} aujourd'hui.</p>` : ch('Sujet', (m?.sujets || []).length ? `<select id="e-sujet" name="sujet">${options([...m.sujets].sort((x, y) => (x.maitrise || 0) - (y.maitrise || 0)).map(s => [esc(s.nom), `${esc(s.nom)} (${MAITRISE[s.maitrise || 0].toLowerCase()})`]), esc(e.sujet))}</select>` : `<input id="e-sujet" name="sujet" maxlength="120" required value="${esc(m?.nom || '')}">`)}`;
    },
    valider: () => 'Remplacer',
    envoi(v, a) {
      if (v.type === 'cartes' && !cartesDuParcours({ matiere: v.matiere }).length) { toast('Aucune carte à revoir dans ce choix.'); return false; }
      if (v.type === 'erreurs' && !erreursDues(v.matiere).length) { toast('Aucune erreur à reprendre dans ce choix.'); return false; }
      const l = v.type === 'lecon' && leconEnCours(v.matiere, v.sujet.trim());
      return ecrireParcours(parcours().map(e => e.id === a.etape ? { id: e.id, etat: 'a_faire', type: v.type, matiere: v.matiere, sujet: v.sujet?.trim() || '', ...(l ? { lecon: l.id } : {}) } : e));
    }
  }
});

/* ---------- Temps d'étude hors séance ---------- */
/* Compte le temps passé dans une leçon ou une révision, tant que l'écran est visible et utilisé. Une séance a déjà son minuteur. */
let dernierGeste = Date.now(); const cumul = {};
for (const g of ['pointerdown', 'keydown', 'input', 'scroll']) addEventListener(g, () => { dernierGeste = Date.now(); }, { passive: true, capture: true });
const matiereEtudiee = () => ui.seance || mn?.marche ? '' : lc?.lieu === 'lecons' && leconOuverte()?.etapes[lc.k] ? leconOuverte().matiere : quiz?.lieu === 'cartes' ? carteEnCours()?.matiere : ui.vue === 'qcm' ? chapitreOuvert()?.matiere || '' : qcmEnCours()?.matiere || '';
function compterTemps(ms) {
  const m = matiereEtudiee(); if (!m || document.hidden || Date.now() - dernierGeste > 180000) return;
  cumul[m] = (cumul[m] || 0) + ms; const min = Math.floor(cumul[m] / 60000); if (!min || !magasin.pret()) return;
  cumul[m] -= min * 60000;
  const jours = Object.fromEntries(Object.entries(S.reglages.get('temps')?.jours || {}).filter(([j]) => j > plus(auj(), -120))), t = jours[auj()] || {};
  magasin.ecrire('reglages', 'temps', { jours: { ...jours, [auj()]: { ...t, [m]: (t[m] || 0) + min } } });
}
setInterval(() => compterTemps(10000), 10000);

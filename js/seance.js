'use strict';
/* Séance d'étude : minuteur, étapes, quiz, notes, bilan. */

const CYCLES = { '15/5': [15, 5], '25/5': [25, 5], '50/10': [50, 10], '90/15': [90, 15], libre: [0, 0] };
let mn = memoire.lire('minuterie');     // minuterie en cours, retrouvée après un rechargement
let audio = null, verrou = null;

const ecoule = () => mn.acc + (mn.marche ? Date.now() - mn.depuis : 0);
const longueur = () => (mn.phase === 'travail' ? mn.travail : mn.pause) * 60000;
const msTravail = () => mn.fait + (mn.phase === 'travail' ? (mn.travail ? Math.min(ecoule(), longueur()) : ecoule()) : 0);
const garderMn = () => memoire.ecrire('minuterie', magasin.mode === 'demo' ? null : mn);

function regler(cycle) {
  const [t, p] = CYCLES[cycle] || CYCLES['25/5'];
  mn = { ...mn, fait: msTravail(), cycle, travail: t, pause: p, phase: 'travail', marche: false, acc: 0 };
  memoire.ecrire('cycle', cycle); memoire.ecrire('cycle-jour', { date: auj(), cycle }); garderMn(); peindreMinuteur();
}
function demarrerSeance(id) {
  const s = S.seances.get(id); if (!s) return;
  if (mn && mn.seanceId !== id) { const autre = S.seances.get(mn.seanceId); if (autre && msTravail() > 60000) magasin.modifier('seances', autre.id, { minutes: Math.round(msTravail() / 60000) }); mn = null; }
  if (!mn) { const c = rythmeDuJour(), [t, p] = CYCLES[c] || CYCLES['25/5']; mn = { seanceId: id, cycle: c, travail: t, pause: p, phase: 'travail', marche: false, acc: 0, depuis: 0, fait: (s.etat === 'faite' ? 0 : s.minutes || 0) * 60000 }; garderMn(); }
  fermerLecon(); ui.seance = id; ui.panneau = 'etapes'; quiz = null; rendreSeance();
}
function basculer() {
  if (!audio) try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* sans son */ }
  audio?.resume?.();
  if (mn.marche) { mn.acc = ecoule(); mn.marche = false; verrou?.release?.().catch(() => {}); verrou = null; }
  else { mn.marche = true; mn.depuis = Date.now(); navigator.wakeLock?.request('screen').then(v => { verrou = v; }).catch(() => {}); }
  garderMn(); peindreMinuteur();
}
function sonner() {
  if (memoire.lire('muet') || !audio) return;
  try { [0, .22, .44].forEach((d, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.frequency.value = [523, 659, 784][i]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .55); }); } catch { /* sans son */ }
}
/* Fin de phase : la pause démarre seule, mais le travail attend un geste, pour ne compter que du temps réel. */
function finPhase() {
  const fin = mn.depuis + longueur() - mn.acc;
  if (mn.phase === 'travail') { mn.fait += longueur(); Object.assign(mn, { phase: 'pause', acc: 0, depuis: fin, marche: true }); const p = pibbleFait('seance'); toast(`${mn.travail} minutes de travail terminées.${prime(mn.travail)} ${p ? 'Pibble se réveille pour ta pause.' : 'Fais une pause.'}`, p ? 'Le voir' : '', () => ouvrir('niche'), pibble('seance', 'assis')); if (ui.seance) pluieFeuilles(); }
  else { Object.assign(mn, { phase: 'travail', acc: 0, marche: false }); toast('Pause terminée. On reprend quand tu veux.', '', null, pibble('seance', 'assis')); }
  garderMn(); sonner(); peindreNiche();
}
setInterval(() => {
  if (!mn) return;
  if (mn.marche && mn.travail && ecoule() >= longueur()) finPhase();
  peindreMinuteur();
}, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden && mn?.marche && ui.seance) navigator.wakeLock?.request('screen').then(v => { verrou = v; }).catch(() => {}); });

const enChiffres = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + p2(Math.floor(s % 3600 / 60)) : p2(Math.floor(s / 60))) + ':' + p2(s % 60); };
let dernierAffichage = '', dernierTitre = 'Pibble study';
function majTitreOnglet() {
  const s = mn?.marche ? S.seances.get(mn.seanceId) : null;
  const titre = s ? `${mn.phase === 'pause' ? 'Pause ' : ''}${enChiffres(mn.travail ? Math.max(0, longueur() - ecoule()) : ecoule())} · ${nomMatiere(s.matiere)}` : 'Pibble study';
  if (titre !== dernierTitre) { dernierTitre = titre; document.title = titre; }
}
function peindreMinuteur() {
  majTitreOnglet();
  const pt = $('#rappel-seance');
  if (pt) { const v = !!mn && !ui.seance && S.seances.has(mn.seanceId); pt.hidden = !v; if (v) { const t = mn.travail ? longueur() - ecoule() : ecoule(); pt.lastElementChild.textContent = enChiffres(t); } }
  const z = $('#minuteur'); if (!z || !mn) return;
  const ms = mn.travail ? longueur() - ecoule() : ecoule(), txt = enChiffres(ms), cle = [txt, mn.marche, mn.phase, mn.cycle, Math.floor(msTravail() / 60000), memoire.lire('muet')].join();
  if (cle === dernierAffichage && z.childElementCount) return;
  const memes = z.childElementCount && dernierAffichage.split(',').slice(1).join() === cle.split(',').slice(1).join();
  dernierAffichage = cle;
  const chiffres = [...txt].map(c => `<b class="${c === ':' ? 'dp' : ''}">${c}</b>`).join(''), av = mn.travail ? borne(ecoule() / longueur() * 100, 0, 100) : 0;
  if (memes) { $('.chiffres', z).innerHTML = chiffres; const u = $('.avance u', z); if (u) u.style.width = av + '%'; return; }
  z.dataset.phase = mn.phase;
  z.innerHTML = `${pibbleSeance()}<div class="chiffres ${txt.length > 5 ? 'long' : ''}" role="timer" aria-label="Temps">${chiffres}</div>
    ${mn.travail ? `<i class="avance"><u style="width:${av}%"></u></i>` : ''}
    <p class="phase">${mn.phase === 'pause' ? 'Pause' : mn.marche ? 'Concentration' : ecoule() ? 'En attente' : 'Prêt'} · ${fDuree(msTravail() / 60000)} de travail${pibbleFait('sousous') && msTravail() >= 60000 ? ` · ${ico('sousou')}+${direSousous(Math.floor(msTravail() / 60000))}` : ''}</p>
    <div class="cmd"><button type="button" class="b plein grand" data-a="minuterie" aria-keyshortcuts="Space" title="Démarrer ou mettre en pause (Espace)">${ico(mn.marche ? 'pause' : 'lire')}<span>${mn.marche ? 'Mettre en pause' : mn.phase === 'pause' ? 'Lancer la pause' : ecoule() || mn.fait ? 'Reprendre' : 'Démarrer'}</span></button>${mn.phase === 'pause' ? '<button type="button" class="b fantom" data-a="passerPause"><span>Passer la pause</span></button>' : ''}<button type="button" class="b fantom rond" data-a="muet" aria-label="${memoire.lire('muet') ? 'Activer le son' : 'Couper le son'}">${ico(memoire.lire('muet') ? 'muet' : 'son')}</button></div>
    <div class="seg sombre" role="group" aria-label="Rythme">${Object.keys(CYCLES).map(c => `<button type="button" data-a="cycle" data-v="${c}" aria-pressed="${mn.cycle === c}">${c === 'libre' ? 'Libre' : c.replace('/', ' / ')}</button>`).join('')}</div>`;
  typo(z);
}

function rendreSeance() {
  const z = $('#seance'), s = S.seances.get(ui.seance);
  document.body.classList.toggle('en-seance', !!s);
  if (!s && lc?.lieu === 'seance') fermerLecon();
  if (!s) { ui.seance = null; z.hidden = true; z.innerHTML = ''; peindreMinuteur(); return; }
  z.hidden = false; dernierAffichage = '';
  const m = S.matieres.get(s.matiere);
  z.innerHTML = `<div class="focus">${guirlande('g-seance', 5)}<div class="barre">${bouton('quitterSeance', 'Quitter', { c: 'fantom', i: 'gauche', k: 'Escape', title: 'Quitter la séance (Échap)' })}<span></span>${bouton('zen', '', { c: 'fantom rond', i: 'panneau', id: 'btn-zen', label: 'Afficher ou masquer le panneau', pressed: !!ui.zen })}${bouton('ouvrir', 'Terminer', { c: 'fantom', i: 'coche', d: { n: 'bilan', id: s.id } })}</div>
      <div class="coeur"><p class="mat">${pastille(m)}${esc(nomMatiere(s.matiere))}${s.sujet ? `, ${esc(s.sujet)}` : ''}</p><h1>${esc(s.objectif || 'Séance libre')}</h1><div id="minuteur"></div>
        <div class="notes-zen"><div class="notes-zen-tete"><label for="notes-zen">Points flous (notes rapides)</label>${etatSaveHtml()}${boutonMicro('notes-zen')}</div><textarea id="notes-zen" data-i="notes" rows="3" placeholder="Note vite un point flou ou une question sans quitter ton chrono…">${esc(s.notes || '')}</textarea></div></div></div>
    <div class="travail"><div class="onglets" role="tablist">${[['etapes', 'Étapes'], ['lecon', 'Leçon'], ['tester', 'Se tester'], ['notes', 'Notes'], ['agent', agent().nom]].map(([k, t]) => `<button type="button" role="tab" aria-selected="${ui.panneau === k}" data-a="panneau" data-p="${k}">${esc(t)}</button>`).join('')}</div><div id="panneau" role="tabpanel"></div></div>`;
  z.classList.toggle('zen', !!ui.zen);
  typo(z); peindreMinuteur(); peindrePanneau();
}

const TYPES_ETAPE = { reviser: 'Réviser', pratiquer: 'Pratiquer', tester: 'Se tester' };
function peindrePanneau() {
  const z = $('#panneau'), s = S.seances.get(ui.seance); if (!z || !s) return;
  $$('#seance .onglets [data-p]').forEach(b => b.setAttribute('aria-selected', b.dataset.p === ui.panneau));
  z.className = 'p-' + ui.panneau;
  if (ui.panneau === 'etapes') {
    const e = s.etapes || [], f = e.filter(x => x.fait).length;
    z.innerHTML = ui.attente === 'etapes' ? attente('Ton agent prépare la séance') : !e.length
      ? `<div class="vide"><p>Découpe ta séance de ${fDuree(s.duree)} en étapes courtes à cocher.</p>${bouton('etapesAgent', "Préparer avec l'agent", { c: 'plein' })}${bouton('etapesSimples', 'Utiliser un plan simple')}</div>`
      : `<ol class="etapes">${e.map((x, i) => `<li class="${x.fait ? 'fait' : ''}"><button type="button" data-a="cocher" data-i="${i}" aria-pressed="${!!x.fait}"><i>${x.fait ? ico('coche') : ''}</i><span><strong>${esc(x.titre)}</strong><em>${esc(x.detail || '')}</em></span><small>${x.minutes} min<br>${TYPES_ETAPE[x.type] || ''}</small></button></li>`).join('')}</ol>
        <div class="outils">${f === e.length ? bouton('ouvrir', 'Faire le bilan', { c: 'plein', d: { n: 'bilan', id: s.id } }) : ''}${bouton('etapesAgent', 'Refaire le plan', { i: 'refaire' })}</div>`;
  }
  if (ui.panneau === 'lecon') { z.innerHTML = panneauLecon(s); peindreLecon(); }
  if (ui.panneau === 'tester') {
    const d = cartesDues(c => c.matiere === s.matiere), er = erreursDues(s.matiere).length;
    z.innerHTML = quiz?.lieu === 'seance' ? '<div data-quiz></div>' : ui.attente === 'cartes' ? attente('Ton agent écrit tes cartes')
      : `<div class="vide"><p>${d.length ? `${pluriel(d.length, 'carte', 'cartes')} de ${esc(nomMatiere(s.matiere))} à revoir maintenant.` : 'Aucune carte à revoir pour cette matière.'}</p>${d.length ? bouton('quizSeance', `Réviser (${d.length})`, { c: 'plein' }) : ''}${er ? bouton('reprendreErreurs', `Reprendre ${er > 1 ? `mes ${er} erreurs` : 'mon erreur'}`, { d: { m: s.matiere, lieu: 'seance' } }) : ''}</div>
        <div class="creer-seance"><h3>Créer 5 cartes sur ce sujet</h3><div class="seg" role="group" aria-label="Genre de cartes">${Object.entries(GENRES).map(([g, x]) => `<button type="button" data-a="genreSeance" data-g="${g}" aria-pressed="${ui.genreSeance === g}">${x.nom}</button>`).join('')}</div>${bouton('quizAgent', "Demander à l'agent", { c: d.length ? '' : 'plein' })}</div>`;
    peindreQuiz();
  }
  if (ui.panneau === 'notes') z.innerHTML = `<textarea id="notes-seance" data-i="notes" placeholder="Résume avec tes mots, note ce qui bloque." aria-label="Notes de séance">${esc(s.notes || '')}</textarea><div class="pied-notes">${boutonMicro('notes-seance', 'Dicter mes notes')}${etatSaveHtml()}</div>`;
  if (ui.panneau === 'agent') { z.innerHTML = coquilleFil('s-' + s.id); peindreFil('s-' + s.id); }
  typo(z);
}
const attente = t => `<div class="attente"><p class="reflechit">${t}…</p>${bouton('annulerAttente', 'Annuler', { i: 'stop' })}</div>`;

